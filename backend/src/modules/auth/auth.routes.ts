/**
 * Auth Routes — Express router for authentication endpoints.
 *
 * POST /auth/login   — Send OTP to email
 * POST /auth/verify  — Verify OTP and get tokens
 * POST /auth/refresh — Refresh access token
 */

import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express';
import { createAuthService } from './auth.service.js';
import { ValidationError } from '../../infra/error-handler.js';

const router = Router();
const authService = createAuthService();

// ─── Validation Helpers ──────────────────────────────────────────────────────

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const OTP_REGEX = /^\d{6}$/;

function validateEmail(email: unknown): string {
  if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
    throw new ValidationError('Invalid email format');
  }
  return email.trim().toLowerCase();
}

function validateOtp(otp: unknown): string {
  if (typeof otp !== 'string' || !OTP_REGEX.test(otp.trim())) {
    throw new ValidationError('OTP must be a 6-digit number');
  }
  return otp.trim();
}

function validateRefreshToken(token: unknown): string {
  if (typeof token !== 'string' || token.trim().length === 0) {
    throw new ValidationError('Refresh token is required');
  }
  return token.trim();
}

// ─── Routes ──────────────────────────────────────────────────────────────────

/**
 * POST /auth/login
 * Body: { email: string }
 * Response: { success: boolean, message: string }
 */
router.post('/login', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const email = validateEmail(req.body.email);
    const result = await authService.sendOtp(email);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
});

/**
 * POST /auth/verify
 * Body: { email: string, otp: string }
 * Response: { access_token: string, refresh_token: string }
 */
router.post('/verify', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const email = validateEmail(req.body.email);
    const otp = validateOtp(req.body.otp);
    const result = await authService.verifyOtp(email, otp);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
});

/**
 * POST /auth/refresh
 * Body: { refresh_token: string }
 * Response: { access_token: string }
 */
router.post('/refresh', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const refreshToken = validateRefreshToken(req.body.refresh_token);
    const result = await authService.refreshToken(refreshToken);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
});

export { router as authRoutes };
