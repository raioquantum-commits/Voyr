/**
 * Admin Ops Routes — Express router for admin dashboard endpoints.
 *
 * GET /admin/pending-bookings   — Bookings awaiting manual confirmation
 * GET /admin/failed-payments    — Payments with FAILED status
 * GET /admin/expired-quotes     — Quotes with EXPIRED status
 * GET /admin/supplier-pending   — Bookings awaiting supplier confirmation
 * GET /admin/document-failures  — Document generation jobs that failed
 * GET /admin/refund-requests    — Bookings with REFUND_PENDING status
 */

import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express';
import { createAdminOpsService } from './admin-ops.service.js';
import { requireAdmin } from '../../infra/admin.middleware.js';

const router = Router();
const adminOpsService = createAdminOpsService();

// All admin routes require admin authorization
router.use(requireAdmin);

// ─── Routes ──────────────────────────────────────────────────────────────────

/**
 * GET /admin/pending-bookings
 * Returns all bookings in BOOKING_PENDING_MANUAL_CONFIRMATION status.
 */
router.get('/pending-bookings', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const bookings = await adminOpsService.getPendingBookings();
    res.status(200).json(bookings);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /admin/failed-payments
 * Returns all payments in FAILED status.
 */
router.get('/failed-payments', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const payments = await adminOpsService.getFailedPayments();
    res.status(200).json(payments);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /admin/expired-quotes
 * Returns all quotes in EXPIRED status.
 */
router.get('/expired-quotes', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const quotes = await adminOpsService.getExpiredQuotes();
    res.status(200).json(quotes);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /admin/supplier-pending
 * Returns all bookings in SUPPLIER_CONFIRMATION_PENDING status.
 */
router.get('/supplier-pending', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const bookings = await adminOpsService.getSupplierPending();
    res.status(200).json(bookings);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /admin/document-failures
 * Returns all document generation jobs in FAILED status.
 */
router.get('/document-failures', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const jobs = await adminOpsService.getDocumentFailures();
    res.status(200).json(jobs);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /admin/refund-requests
 * Returns all bookings in REFUND_PENDING status.
 */
router.get('/refund-requests', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const bookings = await adminOpsService.getRefundRequests();
    res.status(200).json(bookings);
  } catch (err) {
    next(err);
  }
});

export { router as adminOpsRoutes };
