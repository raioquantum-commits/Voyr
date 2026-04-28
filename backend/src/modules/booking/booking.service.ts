/**
 * Booking Service — State machine, admin-first confirmation, supplier coordination.
 *
 * Implements the BookingService interface from the design document.
 *
 * Key behaviors:
 * - Creates bookings from paid quotes with idempotency protection
 * - Snapshots all quote items into booking_items
 * - Admin-first confirmation workflow (manual confirmation required)
 * - State machine transitions for all status changes
 * - Rejection triggers cancel/refund flow
 * - Audit logging on all critical operations
 */

import { queryOne, queryRows, transaction } from '../../db/index.js';
import {
  createIdempotencyService,
  createStateMachineEngine,
  createLogger,
  ValidationError,
  NotFoundError,
  getMetricsService,
} from '../../infra/index.js';
import type { BookingState } from '../../infra/index.js';
import { logAudit } from '../../infra/audit.service.js';

const logger = createLogger('booking-service');
const idempotencyService = createIdempotencyService();
const stateMachine = createStateMachineEngine();

// ─── Types ───────────────────────────────────────────────────────────────────

export interface Booking {
  id: string;
  quote_id: string;
  status: BookingState;
  created_at: string;
}

export interface BookingItem {
  id: string;
  booking_id: string;
  snapshot: Record<string, unknown>;
}

export interface BookingEvent {
  id: string;
  booking_id: string;
  event: string;
  created_at: string;
}

export interface BookingService {
  createBooking(quoteId: string, idempotencyKey: string): Promise<Booking>;
  confirmBooking(bookingId: string, adminId: string): Promise<Booking>;
  rejectBooking(bookingId: string, adminId: string, reason: string): Promise<Booking>;
  getBooking(bookingId: string): Promise<Booking>;
}

// ─── Service Implementation ──────────────────────────────────────────────────

export function createBookingService(): BookingService {
  return {
    /**
     * Create a booking from a paid quote.
     * - Checks idempotency to prevent duplicate bookings from retried webhooks
     * - Snapshots all quote items into booking_items
     * - Transitions booking to BOOKING_PENDING_MANUAL_CONFIRMATION
     * - Inserts booking event and audit log
     */
    async createBooking(quoteId: string, idempotencyKey: string): Promise<Booking> {
      // 1. Check idempotency
      const requestHash = JSON.stringify({ quoteId });
      const idempotencyResult = await idempotencyService.start(
        idempotencyKey,
        'booking.create',
        requestHash,
      );

      if (idempotencyResult.alreadyCompleted) {
        logger.info('Returning cached booking', { idempotencyKey, quoteId });
        return idempotencyResult.response as Booking;
      }

      try {
        // 2. Validate quote exists and payment is completed
        const quote = await queryOne<{
          id: string;
          package_id: string;
          status: string;
          final_amount: number;
          currency: string;
        }>(
          `SELECT id, package_id, status, final_amount, currency
           FROM quotes WHERE id = $1`,
          [quoteId],
        );

        if (!quote) {
          throw new NotFoundError(`Quote ${quoteId} not found`);
        }

        // Verify payment is PAID for this quote
        const payment = await queryOne<{ id: string; status: string }>(
          `SELECT id, status FROM payments WHERE quote_id = $1 ORDER BY created_at DESC LIMIT 1`,
          [quoteId],
        );

        if (!payment || payment.status !== 'PAID') {
          throw new ValidationError(`Quote ${quoteId} does not have a completed payment`);
        }

        // 3. Check if a booking already exists for this quote (defense-in-depth)
        const existingBooking = await queryOne<{ id: string; status: string }>(
          `SELECT id, status FROM bookings WHERE quote_id = $1`,
          [quoteId],
        );

        // If a booking already exists in PAYMENT_PAID state, transition it
        if (existingBooking && existingBooking.status === 'PAYMENT_PAID') {
          // Transition from PAYMENT_PAID → BOOKING_PENDING_MANUAL_CONFIRMATION
          await stateMachine.transition(
            existingBooking.id,
            'PAYMENT_PAID',
            'BOOKING_PENDING_MANUAL_CONFIRMATION',
            'system_auto',
          );

          // Snapshot quote items into booking_items
          await snapshotQuoteItems(existingBooking.id, quoteId);

          const booking = await queryOne<Booking>(
            `SELECT id, quote_id, status, created_at FROM bookings WHERE id = $1`,
            [existingBooking.id],
          );

          await idempotencyService.complete(idempotencyKey, booking);

          await logAudit('system', 'booking.created', 'booking', existingBooking.id, {
            quote_id: quoteId,
            transitioned_from: 'PAYMENT_PAID',
          });

          logger.info('Booking transitioned to pending confirmation', {
            booking_id: existingBooking.id,
            quote_id: quoteId,
          });

          return booking!;
        }

        // If a booking already exists in BOOKING_PENDING_MANUAL_CONFIRMATION or later, return it
        if (existingBooking && existingBooking.status !== 'PAYMENT_PENDING') {
          const booking = await queryOne<Booking>(
            `SELECT id, quote_id, status, created_at FROM bookings WHERE id = $1`,
            [existingBooking.id],
          );
          await idempotencyService.complete(idempotencyKey, booking);
          return booking!;
        }

        // 4. Create new booking in a transaction
        const bookingId = await transaction(async (client) => {
          // Insert booking with BOOKING_PENDING_MANUAL_CONFIRMATION status
          const bookingResult = await client.query<{ id: string }>(
            `INSERT INTO bookings (quote_id, status)
             VALUES ($1, 'BOOKING_PENDING_MANUAL_CONFIRMATION')
             RETURNING id`,
            [quoteId],
          );
          const newBookingId = bookingResult.rows[0].id;

          // Snapshot quote items into booking_items
          const quoteItems = await queryRows<{ id: string; service_snapshot: Record<string, unknown> }>(
            `SELECT id, service_snapshot FROM quote_items WHERE quote_id = $1`,
            [quoteId],
          );

          for (const item of quoteItems) {
            await client.query(
              `INSERT INTO booking_items (booking_id, snapshot)
               VALUES ($1, $2)`,
              [newBookingId, JSON.stringify(item.service_snapshot)],
            );
          }

          // Insert booking event
          await client.query(
            `INSERT INTO booking_events (booking_id, event, created_at)
             VALUES ($1, $2, NOW())`,
            [newBookingId, JSON.stringify({
              from: 'PAYMENT_PAID',
              to: 'BOOKING_PENDING_MANUAL_CONFIRMATION',
              trigger: 'system_auto',
            })],
          );

          return newBookingId;
        });

        // 5. Fetch the created booking
        const booking = await queryOne<Booking>(
          `SELECT id, quote_id, status, created_at FROM bookings WHERE id = $1`,
          [bookingId],
        );

        // 6. Complete idempotency
        await idempotencyService.complete(idempotencyKey, booking);

        // 7. Audit log
        await logAudit('system', 'booking.created', 'booking', bookingId, {
          quote_id: quoteId,
          status: 'BOOKING_PENDING_MANUAL_CONFIRMATION',
        });

        logger.info('Booking created', {
          booking_id: bookingId,
          quote_id: quoteId,
          status: 'BOOKING_PENDING_MANUAL_CONFIRMATION',
        });

        return booking!;
      } catch (error) {
        await idempotencyService.fail(idempotencyKey);
        throw error;
      }
    },

    /**
     * Admin confirms a booking.
     * - Transitions to BOOKING_CONFIRMED via state machine
     * - Inserts booking event and audit log
     * - Triggers document generation enqueue (BOOKING_CONFIRMED → DOCUMENTS_GENERATING)
     */
    async confirmBooking(bookingId: string, adminId: string): Promise<Booking> {
      // 1. Fetch current booking
      const booking = await queryOne<Booking>(
        `SELECT id, quote_id, status, created_at FROM bookings WHERE id = $1`,
        [bookingId],
      );

      if (!booking) {
        throw new NotFoundError(`Booking ${bookingId} not found`);
      }

      // 2. Transition via state machine: BOOKING_PENDING_MANUAL_CONFIRMATION → BOOKING_CONFIRMED
      await stateMachine.transition(
        bookingId,
        booking.status,
        'BOOKING_CONFIRMED',
        'admin_confirm',
      );

      // 3. Insert booking event
      await transaction(async (client) => {
        await client.query(
          `INSERT INTO booking_events (booking_id, event, created_at)
           VALUES ($1, $2, NOW())`,
          [bookingId, JSON.stringify({
            from: booking.status,
            to: 'BOOKING_CONFIRMED',
            trigger: 'admin_confirm',
            admin_id: adminId,
          })],
        );
      });

      // 4. Audit log
      await logAudit(adminId, 'booking.confirmed', 'booking', bookingId, {
        previous_status: booking.status,
        new_status: 'BOOKING_CONFIRMED',
      });

      // 5. Trigger document generation: BOOKING_CONFIRMED → DOCUMENTS_GENERATING
      try {
        await stateMachine.transition(
          bookingId,
          'BOOKING_CONFIRMED',
          'DOCUMENTS_GENERATING',
          'system_auto',
        );

        // Enqueue document generation job
        await transaction(async (client) => {
          await client.query(
            `INSERT INTO document_jobs (booking_id, status)
             VALUES ($1, 'QUEUED')`,
            [bookingId],
          );

          await client.query(
            `INSERT INTO booking_events (booking_id, event, created_at)
             VALUES ($1, $2, NOW())`,
            [bookingId, JSON.stringify({
              from: 'BOOKING_CONFIRMED',
              to: 'DOCUMENTS_GENERATING',
              trigger: 'system_auto',
            })],
          );
        });

        logger.info('Document generation enqueued', { booking_id: bookingId });
      } catch (docError) {
        // Log but don't fail the confirmation — document generation can be retried
        logger.error('Failed to enqueue document generation', {
          booking_id: bookingId,
          error: (docError as Error).message,
        });
      }

      // 6. Return updated booking
      const updatedBooking = await queryOne<Booking>(
        `SELECT id, quote_id, status, created_at FROM bookings WHERE id = $1`,
        [bookingId],
      );

      logger.info('Booking confirmed by admin', {
        booking_id: bookingId,
        admin_id: adminId,
      });

      // Record booking confirmation metric
      getMetricsService().recordBookingEvent('CONFIRMED');

      return updatedBooking!;
    },

    /**
     * Admin rejects a booking.
     * - Transitions to CANCEL_REQUESTED via state machine
     * - Initiates refund flow (CANCEL_REQUESTED → REFUND_PENDING)
     * - Inserts booking event and audit log
     */
    async rejectBooking(bookingId: string, adminId: string, reason: string): Promise<Booking> {
      // 1. Fetch current booking
      const booking = await queryOne<Booking>(
        `SELECT id, quote_id, status, created_at FROM bookings WHERE id = $1`,
        [bookingId],
      );

      if (!booking) {
        throw new NotFoundError(`Booking ${bookingId} not found`);
      }

      // 2. Transition via state machine: BOOKING_PENDING_MANUAL_CONFIRMATION → CANCEL_REQUESTED
      await stateMachine.transition(
        bookingId,
        booking.status,
        'CANCEL_REQUESTED',
        'admin_reject',
      );

      // 3. Insert booking event
      await transaction(async (client) => {
        await client.query(
          `INSERT INTO booking_events (booking_id, event, created_at)
           VALUES ($1, $2, NOW())`,
          [bookingId, JSON.stringify({
            from: booking.status,
            to: 'CANCEL_REQUESTED',
            trigger: 'admin_reject',
            admin_id: adminId,
            reason,
          })],
        );
      });

      // 4. Audit log
      await logAudit(adminId, 'booking.rejected', 'booking', bookingId, {
        previous_status: booking.status,
        new_status: 'CANCEL_REQUESTED',
        reason,
      });

      // 5. Initiate refund flow: CANCEL_REQUESTED → REFUND_PENDING
      try {
        await stateMachine.transition(
          bookingId,
          'CANCEL_REQUESTED',
          'REFUND_PENDING',
          'refund_initiated',
        );

        await transaction(async (client) => {
          await client.query(
            `INSERT INTO booking_events (booking_id, event, created_at)
             VALUES ($1, $2, NOW())`,
            [bookingId, JSON.stringify({
              from: 'CANCEL_REQUESTED',
              to: 'REFUND_PENDING',
              trigger: 'refund_initiated',
              admin_id: adminId,
              reason,
            })],
          );
        });

        await logAudit(adminId, 'booking.refund_initiated', 'booking', bookingId, {
          reason,
        });

        logger.info('Refund flow initiated', { booking_id: bookingId, reason });
      } catch (refundError) {
        // Log but don't fail the rejection — refund can be retried
        logger.error('Failed to initiate refund flow', {
          booking_id: bookingId,
          error: (refundError as Error).message,
        });
      }

      // 6. Return updated booking
      const updatedBooking = await queryOne<Booking>(
        `SELECT id, quote_id, status, created_at FROM bookings WHERE id = $1`,
        [bookingId],
      );

      logger.info('Booking rejected by admin', {
        booking_id: bookingId,
        admin_id: adminId,
        reason,
      });

      // Record booking failure metric
      getMetricsService().recordBookingEvent('FAILED');

      return updatedBooking!;
    },

    /**
     * Get a booking by ID.
     */
    async getBooking(bookingId: string): Promise<Booking> {
      const booking = await queryOne<Booking>(
        `SELECT id, quote_id, status, created_at FROM bookings WHERE id = $1`,
        [bookingId],
      );

      if (!booking) {
        throw new NotFoundError(`Booking ${bookingId} not found`);
      }

      return booking;
    },
  };
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

/**
 * Snapshot quote items into booking_items for an existing booking.
 */
async function snapshotQuoteItems(bookingId: string, quoteId: string): Promise<void> {
  // Check if booking items already exist
  const existingItems = await queryRows<{ id: string }>(
    `SELECT id FROM booking_items WHERE booking_id = $1`,
    [bookingId],
  );

  if (existingItems.length > 0) {
    logger.info('Booking items already exist, skipping snapshot', { booking_id: bookingId });
    return;
  }

  const quoteItems = await queryRows<{ id: string; service_snapshot: Record<string, unknown> }>(
    `SELECT id, service_snapshot FROM quote_items WHERE quote_id = $1`,
    [quoteId],
  );

  await transaction(async (client) => {
    for (const item of quoteItems) {
      await client.query(
        `INSERT INTO booking_items (booking_id, snapshot)
         VALUES ($1, $2)`,
        [bookingId, JSON.stringify(item.service_snapshot)],
      );
    }
  });

  logger.info('Quote items snapshotted into booking', {
    booking_id: bookingId,
    quote_id: quoteId,
    item_count: quoteItems.length,
  });
}
