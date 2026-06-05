/**
 * Booking Routes — Express router for booking endpoints.
 *
 * GET /booking/:id — Get a booking by ID
 */

import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express';
import { createBookingService } from './booking.service.js';
import { createDocumentService } from '../documents/document.service.js';
import { ValidationError } from '../../infra/error-handler.js';

const router = Router();
const documentService = createDocumentService();
const bookingService = createBookingService((bookingId, idempotencyKey) =>
  documentService.enqueueGeneration(bookingId, idempotencyKey),
);

function requireString(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new ValidationError(`${field} is required and must be a non-empty string`);
  }
  return value.trim();
}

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
