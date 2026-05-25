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
import { TRANSITION_TABLE } from '../../infra/state-machine.engine.js';
import type { BookingState } from '../../infra/state-machine.engine.js';
import {
  createIdempotencyService,
  createStateMachineEngine,
  createLogger,
  ValidationError,
  NotFoundError,
  getMetricsService,
} from '../../infra/index.js';
import { logAudit } from '../../infra/audit.service.js';

const logger = createLogger('booking-service');
const idempotencyService = createIdempotencyService();
const stateMachine = createStateMachineEngine();

// ─── Type-safe state helpers ──────────────────────────────────────────────
// Derived from TRANSITION_TABLE — single source of truth for state names.
// TypeScript validates usage against the BookingState union.

const BS = Object.fromEntries(
  (Object.keys(TRANSITION_TABLE) as BookingState[]).map((k) => [k, k]),
) as Record<BookingState, BookingState>;

function toBS(s: string | undefined | null, field = 'status'): BookingState {
  if (!s) throw new NotFoundError(`Booking ${field} not found`);
  if (!TRANSITION_TABLE[s as BookingState]) {
    throw new ValidationError(`Invalid booking ${field}: "${s}"`);
  }
  return s as BookingState;
}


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
  createPaymentTrackingBooking(quoteId: string): Promise<{ id: string }>;
  confirmBooking(bookingId: string, adminId: string): Promise<Booking>;
  rejectBooking(bookingId: string, adminId: string, reason: string): Promise<Booking>;
  getBooking(bookingId: string): Promise<Booking>;
}


export function createBookingService(): BookingService {
  return {
    async createBooking(quoteId: string, idempotencyKey: string): Promise<Booking> {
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

        const payment = await queryOne<{ id: string; status: string }>(
          `SELECT id, status FROM payments WHERE quote_id = $1 ORDER BY created_at DESC LIMIT 1`,
          [quoteId],
        );

        if (!payment || payment.status !== 'PAID') {
          throw new ValidationError(`Quote ${quoteId} does not have a completed payment`);
        }

        const existingBooking = await queryOne<{ id: string; status: string }>(
          `SELECT id, status FROM bookings WHERE quote_id = $1`,
          [quoteId],
        );

        if (existingBooking && toBS(existingBooking.status) === BS.PAYMENT_PAID) {
          await stateMachine.transition(
            existingBooking.id,
            BS.PAYMENT_PAID,
            BS.BOOKING_PENDING_MANUAL_CONFIRMATION,
            'system_auto',
          );

          await snapshotQuoteItems(existingBooking.id, quoteId);

          const booking = await queryOne<Booking>(
            `SELECT id, quote_id, status, created_at FROM bookings WHERE id = $1`,
            [existingBooking.id],
          );

          await idempotencyService.complete(idempotencyKey, booking);
          await logAudit('system', 'booking.created', 'booking', existingBooking.id, {
            quote_id: quoteId,
            transitioned_from: BS.PAYMENT_PAID,
          });

          logger.info('Booking transitioned to pending confirmation', {
            booking_id: existingBooking.id,
            quote_id: quoteId,
          });

          return booking!;
        }

        if (existingBooking && toBS(existingBooking.status) !== BS.PAYMENT_PENDING) {
          const booking = await queryOne<Booking>(
            `SELECT id, quote_id, status, created_at FROM bookings WHERE id = $1`,
            [existingBooking.id],
          );
          await idempotencyService.complete(idempotencyKey, booking);
          return booking!;
        }

        const bookingId = await transaction(async (client) => {
          const bookingResult = await client.query<{ id: string }>(
            `INSERT INTO bookings (quote_id, status)
             VALUES ($1, 'BOOKING_PENDING_MANUAL_CONFIRMATION')
             RETURNING id`,
            [quoteId],
          );
          const newBookingId = bookingResult.rows[0].id;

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

          await client.query(
            `INSERT INTO booking_events (booking_id, event, created_at)
             VALUES ($1, $2, NOW())`,
            [newBookingId, JSON.stringify({
              from: BS.PAYMENT_PAID,
              to: BS.BOOKING_PENDING_MANUAL_CONFIRMATION,
              trigger: 'system_auto',
            })],
          );

          return newBookingId;
        });

        const booking = await queryOne<Booking>(
          `SELECT id, quote_id, status, created_at FROM bookings WHERE id = $1`,
          [bookingId],
        );

        await idempotencyService.complete(idempotencyKey, booking);
        await logAudit('system', 'booking.created', 'booking', bookingId, {
          quote_id: quoteId,
          status: BS.BOOKING_PENDING_MANUAL_CONFIRMATION,
        });

        logger.info('Booking created', {
          booking_id: bookingId,
          quote_id: quoteId,
          status: BS.BOOKING_PENDING_MANUAL_CONFIRMATION,
        });

        return booking!;
      } catch (error) {
        await idempotencyService.fail(idempotencyKey);
        throw error;
      }
    },

    async confirmBooking(bookingId: string, adminId: string): Promise<Booking> {
      const booking = await queryOne<Booking>(
        `SELECT id, quote_id, status, created_at FROM bookings WHERE id = $1`,
        [bookingId],
      );

      if (!booking) {
        throw new NotFoundError(`Booking ${bookingId} not found`);
      }

      await stateMachine.transition(
        bookingId,
        toBS(booking.status),
        BS.BOOKING_CONFIRMED,
        'admin_confirm',
      );

      await transaction(async (client) => {
        await client.query(
          `INSERT INTO booking_events (booking_id, event, created_at)
           VALUES ($1, $2, NOW())`,
          [bookingId, JSON.stringify({
            from: booking.status,
            to: BS.BOOKING_CONFIRMED,
            trigger: 'admin_confirm',
            admin_id: adminId,
          })],
        );
      });

      await logAudit(adminId, 'booking.confirmed', 'booking', bookingId, {
        previous_status: booking.status,
        new_status: BS.BOOKING_CONFIRMED,
      });

      try {
        await stateMachine.transition(
          bookingId,
          BS.BOOKING_CONFIRMED,
          BS.DOCUMENTS_GENERATING,
          'system_auto',
        );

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
              from: BS.BOOKING_CONFIRMED,
              to: BS.DOCUMENTS_GENERATING,
              trigger: 'system_auto',
            })],
          );
        });

        logger.info('Document generation enqueued', { booking_id: bookingId });
      } catch (docError) {
        logger.error('Failed to enqueue document generation', {
          booking_id: bookingId,
          error: (docError as Error).message,
        });
      }

      const updatedBooking = await queryOne<Booking>(
        `SELECT id, quote_id, status, created_at FROM bookings WHERE id = $1`,
        [bookingId],
      );

      logger.info('Booking confirmed by admin', {
        booking_id: bookingId,
        admin_id: adminId,
      });

      getMetricsService().recordBookingEvent('CONFIRMED');
      return updatedBooking!;
    },

    async rejectBooking(bookingId: string, adminId: string, reason: string): Promise<Booking> {
      const booking = await queryOne<Booking>(
        `SELECT id, quote_id, status, created_at FROM bookings WHERE id = $1`,
        [bookingId],
      );

      if (!booking) {
        throw new NotFoundError(`Booking ${bookingId} not found`);
      }

      await stateMachine.transition(
        bookingId,
        toBS(booking.status),
        BS.CANCEL_REQUESTED,
        'admin_reject',
      );

      await transaction(async (client) => {
        await client.query(
          `INSERT INTO booking_events (booking_id, event, created_at)
           VALUES ($1, $2, NOW())`,
          [bookingId, JSON.stringify({
            from: booking.status,
            to: BS.CANCEL_REQUESTED,
            trigger: 'admin_reject',
            admin_id: adminId,
            reason,
          })],
        );
      });

      await logAudit(adminId, 'booking.rejected', 'booking', bookingId, {
        previous_status: booking.status,
        new_status: BS.CANCEL_REQUESTED,
        reason,
      });

      try {
        await stateMachine.transition(
          bookingId,
          BS.CANCEL_REQUESTED,
          BS.REFUND_PENDING,
          'refund_initiated',
        );

        await transaction(async (client) => {
          await client.query(
            `INSERT INTO booking_events (booking_id, event, created_at)
             VALUES ($1, $2, NOW())`,
            [bookingId, JSON.stringify({
              from: BS.CANCEL_REQUESTED,
              to: BS.REFUND_PENDING,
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
        logger.error('Failed to initiate refund flow', {
          booking_id: bookingId,
          error: (refundError as Error).message,
        });
      }

      const updatedBooking = await queryOne<Booking>(
        `SELECT id, quote_id, status, created_at FROM bookings WHERE id = $1`,
        [bookingId],
      );

      logger.info('Booking rejected by admin', {
        booking_id: bookingId,
        admin_id: adminId,
        reason,
      });

      getMetricsService().recordBookingEvent('FAILED');
      return updatedBooking!;
    },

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

    async createPaymentTrackingBooking(quoteId: string): Promise<{ id: string }> {
      return transaction(async (client) => {
        const result = await client.query<{ id: string }>(
          `INSERT INTO bookings (quote_id, status)
           VALUES ($1, 'PAYMENT_PENDING')
           RETURNING id`,
          [quoteId],
        );
        const bookingId = result.rows[0].id;

        await client.query(
          `INSERT INTO booking_events (booking_id, event, created_at)
           VALUES ($1, $2, NOW())`,
          [bookingId, JSON.stringify({
            from: 'QUOTE_GENERATED' satisfies BookingState,
            to: 'PAYMENT_PENDING' satisfies BookingState,
            trigger: 'checkout_initiated',
          })],
        );

        return { id: bookingId };
      });
    },
  };
}


async function snapshotQuoteItems(bookingId: string, quoteId: string): Promise<void> {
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
