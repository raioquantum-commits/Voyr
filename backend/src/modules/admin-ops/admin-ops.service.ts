/**
 * Admin Ops Service — Dashboard queries for operational management.
 *
 * Implements the AdminOpsService interface from the design document.
 *
 * Provides filtered views of:
 * - Pending bookings (awaiting manual confirmation)
 * - Failed payments
 * - Expired quotes
 * - Supplier-pending bookings
 * - Document generation failures
 * - Refund requests
 */

import { queryRows } from '../../db/index.js';
import { createLogger } from '../../infra/index.js';

const logger = createLogger('admin-ops-service');

// ─── Types ───────────────────────────────────────────────────────────────────

export interface Booking {
  id: string;
  quote_id: string;
  status: string;
  created_at: string;
}

export interface Payment {
  id: string;
  quote_id: string;
  provider: string;
  provider_ref: string | null;
  amount: number;
  status: string;
  created_at: string;
}

export interface Quote {
  id: string;
  package_id: string;
  currency: string;
  final_amount: number;
  valid_until: string;
  status: string;
  created_at: string;
}

export interface DocumentJob {
  id: string;
  booking_id: string;
  status: string;
}

export interface AdminOpsService {
  getPendingBookings(): Promise<Booking[]>;
  getFailedPayments(): Promise<Payment[]>;
  getExpiredQuotes(): Promise<Quote[]>;
  getSupplierPending(): Promise<Booking[]>;
  getDocumentFailures(): Promise<DocumentJob[]>;
  getRefundRequests(): Promise<Booking[]>;
}

// ─── Service Implementation ──────────────────────────────────────────────────

export function createAdminOpsService(): AdminOpsService {
  return {
    /**
     * Get all bookings awaiting manual admin confirmation.
     */
    async getPendingBookings(): Promise<Booking[]> {
      logger.info('Fetching pending bookings');
      const bookings = await queryRows<Booking>(
        `SELECT id, quote_id, status, created_at
         FROM bookings
         WHERE status = $1
         ORDER BY created_at ASC`,
        ['BOOKING_PENDING_MANUAL_CONFIRMATION'],
      );
      logger.info('Pending bookings fetched', { count: bookings.length });
      return bookings;
    },

    /**
     * Get all payments with FAILED status.
     */
    async getFailedPayments(): Promise<Payment[]> {
      logger.info('Fetching failed payments');
      const payments = await queryRows<Payment>(
        `SELECT id, quote_id, provider, provider_ref, amount, status, created_at
         FROM payments
         WHERE status = $1
         ORDER BY created_at DESC`,
        ['FAILED'],
      );
      logger.info('Failed payments fetched', { count: payments.length });
      return payments;
    },

    /**
     * Get all quotes with EXPIRED status.
     */
    async getExpiredQuotes(): Promise<Quote[]> {
      logger.info('Fetching expired quotes');
      const quotes = await queryRows<Quote>(
        `SELECT id, package_id, currency, final_amount, valid_until, status, created_at
         FROM quotes
         WHERE status = $1
         ORDER BY valid_until DESC`,
        ['EXPIRED'],
      );
      logger.info('Expired quotes fetched', { count: quotes.length });
      return quotes;
    },

    /**
     * Get all bookings awaiting supplier confirmation.
     */
    async getSupplierPending(): Promise<Booking[]> {
      logger.info('Fetching supplier-pending bookings');
      const bookings = await queryRows<Booking>(
        `SELECT id, quote_id, status, created_at
         FROM bookings
         WHERE status = $1
         ORDER BY created_at ASC`,
        ['SUPPLIER_CONFIRMATION_PENDING'],
      );
      logger.info('Supplier-pending bookings fetched', { count: bookings.length });
      return bookings;
    },

    /**
     * Get all document generation jobs that have failed.
     */
    async getDocumentFailures(): Promise<DocumentJob[]> {
      logger.info('Fetching document failures');
      const jobs = await queryRows<DocumentJob>(
        `SELECT id, booking_id, status
         FROM document_jobs
         WHERE status = $1
         ORDER BY booking_id`,
        ['FAILED'],
      );
      logger.info('Document failures fetched', { count: jobs.length });
      return jobs;
    },

    /**
     * Get all bookings with a pending refund.
     */
    async getRefundRequests(): Promise<Booking[]> {
      logger.info('Fetching refund requests');
      const bookings = await queryRows<Booking>(
        `SELECT id, quote_id, status, created_at
         FROM bookings
         WHERE status = $1
         ORDER BY created_at ASC`,
        ['REFUND_PENDING'],
      );
      logger.info('Refund requests fetched', { count: bookings.length });
      return bookings;
    },
  };
}
