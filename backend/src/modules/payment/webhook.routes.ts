/**
 * Webhook Routes — Dedicated router for payment provider webhooks.
 *
 * POST /webhook/payment — Process payment provider webhook
 *
 * This is separated from the main payment routes so that mounting
 * at /webhook produces the correct path /webhook/payment, matching
 * the gateway's public endpoint configuration.
 */

import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express';
import { createPaymentService } from './payment.service.js';
import { createBookingService } from '../booking/booking.service.js';
import { ValidationError } from '../../infra/error-handler.js';

const router = Router();
const bookingService = createBookingService();
const paymentService = createPaymentService(
  bookingService.createBooking,
  bookingService.createPaymentTrackingBooking
);

function requireString(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new ValidationError(`${field} is required and must be a non-empty string`);
  }
  return value.trim();
}

/**
 * POST /webhook/payment
 * Headers: x-signature (HMAC signature from payment provider)
 *          x-idempotency-key or idempotency-key
 * Body: PaymentWebhookPayload
 */
router.post('/payment', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const signature = requireString(req.headers['x-signature'] as string, 'x-signature header');

    // For webhooks, derive idempotency key from the payload if not provided
    const idempotencyKey =
      (req.headers['x-idempotency-key'] as string) ||
      (req.headers['idempotency-key'] as string) ||
      `webhook_${req.body.payment_id}_${req.body.event}`;

    const payload = req.body;

    if (!payload || !payload.payment_id || !payload.status) {
      throw new ValidationError('Webhook payload must include payment_id and status');
    }

    await paymentService.processWebhook(signature, payload, idempotencyKey);
    res.status(200).json({ received: true });
  } catch (err) {
    next(err);
  }
});

export { router as webhookRoutes };
