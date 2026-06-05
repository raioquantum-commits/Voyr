/**
 * Payment Routes — Express router for payment endpoints.
 *
 * POST /payment/session   — Create a payment session (checkout URL)
 * POST /webhook/payment   — Process payment provider webhook
 * GET  /payment/:id       — Get a payment by ID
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

function requireIdempotencyKey(req: Request): string {
  const key = req.headers['x-idempotency-key'] || req.headers['idempotency-key'];
  if (typeof key !== 'string' || key.trim().length === 0) {
    throw new ValidationError('Idempotency-Key header is required');
  }
  return key.trim();
}


/**
 * POST /payment/session
 * Body: { quote_id: string }
 * Headers: Idempotency-Key or X-Idempotency-Key
 */
router.post('/session', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const quote_id = requireString(req.body.quote_id, 'quote_id');
    const idempotencyKey = requireIdempotencyKey(req);

    const result = await paymentService.createSession({ quote_id }, idempotencyKey);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

/**
 * POST /webhook/payment
 * Headers: x-signature (HMAC signature from payment provider)
 *          x-idempotency-key or idempotency-key
 * Body: PaymentWebhookPayload
 */
router.post('/webhook', async (req: Request, res: Response, next: NextFunction) => {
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

/**
 * POST /payment/mock/complete
 * Body: { payment_id: string, status?: 'paid' | 'failed' }
 * Only when PAYMENT_MODE=mock — simulates provider webhook.
 */
router.post('/mock/complete', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const payment_id = requireString(req.body.payment_id, 'payment_id');
    const status = req.body.status === 'failed' ? 'failed' : 'paid';
    await paymentService.completeMockPayment(payment_id, status);
    res.status(200).json({ ok: true, payment_id, status });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /payment/:id
 * Returns the payment record.
 */
router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const paymentId = requireString(req.params.id, 'id');
    const payment = await paymentService.getPayment(paymentId);
    res.status(200).json(payment);
  } catch (err) {
    next(err);
  }
});

export { router as paymentRoutes };
