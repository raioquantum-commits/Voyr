/**
 * Booking Routes — Express router for booking endpoints.
 *
 * POST /booking/confirm   — Admin confirms a booking
 * POST /booking/reject    — Admin rejects a booking
 * GET  /booking/:id       — Get a booking by ID
 */

import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express';
import { createBookingService } from './booking.service.js';
import { createDocumentService } from '../documents/document.service.js';
import { ValidationError } from '../../infra/error-handler.js';
import { requireAdmin } from '../../infra/admin.middleware.js';

const router = Router();
const documentService = createDocumentService();
const bookingService = createBookingService(
  (bookingId, idempotencyKey) => documentService.enqueueGeneration(bookingId, idempotencyKey)
);


function requireString(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new ValidationError(`${field} is required and must be a non-empty string`);
  }
  return value.trim();
}


/**
 * POST /booking/confirm
 * Body: { booking_id: string }
 * Headers: x-admin-id (admin performing the action)
 */
router.post('/confirm', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const bookingId = requireString(req.body.booking_id, 'booking_id');
    const adminId = requireString(
      req.headers['x-admin-id'] as string || req.body.admin_id,
      'admin_id (via x-admin-id header or body)',
    );

    const booking = await bookingService.confirmBooking(bookingId, adminId);
    res.status(200).json(booking);
  } catch (err) {
    next(err);
  }
});

/**
 * POST /booking/reject
 * Body: { booking_id: string, reason: string }
 * Headers: x-admin-id (admin performing the action)
 */
router.post('/reject', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const bookingId = requireString(req.body.booking_id, 'booking_id');
    const adminId = requireString(
      req.headers['x-admin-id'] as string || req.body.admin_id,
      'admin_id (via x-admin-id header or body)',
    );
    const reason = requireString(req.body.reason, 'reason');

    const booking = await bookingService.rejectBooking(bookingId, adminId, reason);
    res.status(200).json(booking);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /booking/:id
 * Returns the booking record.
 */
router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const bookingId = requireString(req.params.id, 'id');
    const booking = await bookingService.getBooking(bookingId);
    res.status(200).json(booking);
  } catch (err) {
    next(err);
  }
});

export { router as bookingRoutes };
