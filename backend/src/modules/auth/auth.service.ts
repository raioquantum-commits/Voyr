/**
 * Auth Service — Email OTP login, JWT access tokens, refresh tokens.
 *
 * Implements the AuthService interface from the design document.
 * - sendOtp(email): generate 6-digit OTP, store with expiry, send via email provider
 * - verifyOtp(email, otp): validate OTP, return JWT access + refresh tokens
 * - refreshToken(refreshToken): validate refresh token, issue new access token
 * - validateJwt(token): decode and verify JWT, return payload
 */

import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';
import { query, queryOne, transaction } from '../../db/index.js';
import { createLogger } from '../../infra/index.js';
import { UnauthorizedError } from '../../infra/error-handler.js';

const logger = createLogger('auth-service');

// ─── Types ───────────────────────────────────────────────────────────────────

export interface LoginResponse {
  success: boolean;
  message: string;
}

export interface VerifyResponse {
  access_token: string;
  refresh_token: string;
}

export interface RefreshResponse {
  access_token: string;
}

export interface JwtPayload {
  sub: string; // user id
  email: string;
  iat: number;
  exp: number;
}

export interface AuthService {
  sendOtp(email: string): Promise<LoginResponse>;
  verifyOtp(email: string, otp: string): Promise<VerifyResponse>;
  refreshToken(refreshToken: string): Promise<RefreshResponse>;
  validateJwt(token: string): Promise<JwtPayload>;
}

// ─── Configuration ───────────────────────────────────────────────────────────

const JWT_SECRET = process.env.JWT_SECRET || (() => {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET must be set in production');
  }
  return 'dev-jwt-secret-change-in-production';
})();
const JWT_ACCESS_EXPIRY = process.env.JWT_ACCESS_EXPIRY || '15m';
const JWT_REFRESH_EXPIRY = process.env.JWT_REFRESH_EXPIRY || '7d';
const OTP_EXPIRY_MINUTES = parseInt(process.env.OTP_EXPIRY_MINUTES || '10', 10);

// ─── Helpers ─────────────────────────────────────────────────────────────────

/**
 * Generate a cryptographically random 6-digit OTP.
 */
function generateOtp(): string {
  const num = crypto.randomInt(0, 1_000_000);
  return num.toString().padStart(6, '0');
}

/**
 * Hash an OTP for storage (we don't store plaintext OTPs).
 */
function hashOtp(otp: string): string {
  return crypto.createHash('sha256').update(otp).digest('hex');
}

/**
 * Sign a JWT access token.
 */
function signAccessToken(userId: string, email: string): string {
  return jwt.sign(
    { sub: userId, email },
    JWT_SECRET,
    { expiresIn: JWT_ACCESS_EXPIRY },
  );
}

/**
 * Sign a JWT refresh token (longer-lived).
 */
function signRefreshToken(userId: string, email: string): string {
  return jwt.sign(
    { sub: userId, email, type: 'refresh' },
    JWT_SECRET,
    { expiresIn: JWT_REFRESH_EXPIRY },
  );
}

// ─── Email Provider (Resend) ─────────────────────────────────────────────────

/**
 * Send OTP email via Resend.
 * In development/test mode, logs the OTP instead of sending.
 */
async function sendOtpEmail(email: string, otp: string): Promise<void> {
  const resendApiKey = process.env.RESEND_API_KEY;

  if (!resendApiKey || process.env.NODE_ENV === 'test') {
    logger.info(`[DEV] OTP for ${email}: ${otp}`);
    return;
  }

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${resendApiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM || 'Tripora <noreply@tripora.com>',
      to: [email],
      subject: 'Your Tripora Login Code',
      html: `<p>Your verification code is: <strong>${otp}</strong></p><p>This code expires in ${OTP_EXPIRY_MINUTES} minutes.</p>`,
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    logger.error('Failed to send OTP email', { email, status: response.status, body: errorBody });
    throw new Error('Failed to send OTP email');
  }

  logger.info('OTP email sent', { email });
}

// ─── Service Implementation ──────────────────────────────────────────────────

export function createAuthService(): AuthService {
  return {
    /**
     * Send a 6-digit OTP to the given email.
     * Creates the user if they don't exist (upsert).
     * Stores hashed OTP with expiry timestamp.
     */
    async sendOtp(email: string): Promise<LoginResponse> {
      const otp = generateOtp();
      const otpHash = hashOtp(otp);
      const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

      await transaction(async (client) => {
        // Upsert user — create if not exists
        await client.query(
          `INSERT INTO users (email) VALUES ($1)
           ON CONFLICT (email) DO NOTHING`,
          [email],
        );

        // Store OTP (upsert into otp_codes table)
        await client.query(
          `INSERT INTO otp_codes (email, otp_hash, expires_at)
           VALUES ($1, $2, $3)
           ON CONFLICT (email) DO UPDATE SET otp_hash = $2, expires_at = $3, attempts = 0`,
          [email, otpHash, expiresAt.toISOString()],
        );
      });

      // Send email (outside transaction — side effect)
      await sendOtpEmail(email, otp);

      logger.info('OTP sent', { email });
      return { success: true, message: 'Verification code sent to your email' };
    },

    /**
     * Verify OTP and issue JWT tokens.
     * Returns generic error on failure to avoid revealing email existence.
     */
    async verifyOtp(email: string, otp: string): Promise<VerifyResponse> {
      const otpHash = hashOtp(otp);

      const record = await queryOne<{
        email: string;
        otp_hash: string;
        expires_at: Date;
        attempts: number;
      }>(
        `SELECT email, otp_hash, expires_at, attempts FROM otp_codes WHERE email = $1`,
        [email],
      );

      // Generic error — do not reveal whether email exists
      if (!record) {
        throw new UnauthorizedError('Invalid credentials');
      }

      // Check max attempts (prevent brute force)
      if (record.attempts >= 5) {
        throw new UnauthorizedError('Too many attempts. Please request a new code.');
      }

      // Increment attempts
      await query(
        `UPDATE otp_codes SET attempts = attempts + 1 WHERE email = $1`,
        [email],
      );

      // Check expiry
      if (new Date() > new Date(record.expires_at)) {
        throw new UnauthorizedError('Code expired. Please request a new one.');
      }

      // Validate OTP hash
      if (record.otp_hash !== otpHash) {
        throw new UnauthorizedError('Invalid credentials');
      }

      // OTP valid — fetch user and issue tokens
      const user = await queryOne<{ id: string; email: string }>(
        `SELECT id, email FROM users WHERE email = $1`,
        [email],
      );

      if (!user) {
        throw new UnauthorizedError('Invalid credentials');
      }

      // Clean up used OTP
      await query(`DELETE FROM otp_codes WHERE email = $1`, [email]);

      const accessToken = signAccessToken(user.id, user.email);
      const refreshToken = signRefreshToken(user.id, user.email);

      logger.info('User authenticated', { userId: user.id });

      return {
        access_token: accessToken,
        refresh_token: refreshToken,
      };
    },

    /**
     * Validate a refresh token and issue a new access token.
     */
    async refreshToken(refreshToken: string): Promise<RefreshResponse> {
      try {
        const payload = jwt.verify(refreshToken, JWT_SECRET) as jwt.JwtPayload & { type?: string };

        if (payload.type !== 'refresh') {
          throw new UnauthorizedError('Invalid refresh token');
        }

        // Verify user still exists
        const user = await queryOne<{ id: string; email: string }>(
          `SELECT id, email FROM users WHERE id = $1`,
          [payload.sub],
        );

        if (!user) {
          throw new UnauthorizedError('Invalid refresh token');
        }

        const accessToken = signAccessToken(user.id, user.email);

        return { access_token: accessToken };
      } catch (err) {
        if (err instanceof UnauthorizedError) throw err;
        throw new UnauthorizedError('Invalid or expired refresh token');
      }
    },

    /**
     * Decode and verify a JWT access token.
     */
    async validateJwt(token: string): Promise<JwtPayload> {
      try {
        const payload = jwt.verify(token, JWT_SECRET) as JwtPayload;
        return payload;
      } catch {
        throw new UnauthorizedError('Invalid or expired token');
      }
    },
  };
}
