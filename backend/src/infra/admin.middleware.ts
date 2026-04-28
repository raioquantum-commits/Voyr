/**
 * Admin Authorization Middleware — Restricts access to admin-only endpoints.
 *
 * Checks for the x-admin-id header (set by the gateway or a future RBAC system).
 * In the current phase, admin access is determined by the presence of this header.
 *
 * TODO: Replace with proper RBAC once user roles are implemented in the database.
 */

import type { Request, Response, NextFunction } from 'express';
import { createLogger } from './logger.js';

const logger = createLogger('admin-middleware');

/**
 * Express middleware that requires x-admin-id header for admin routes.
 * Apply this to admin route groups (e.g., /admin/*, /booking/confirm, /booking/reject).
 */
export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const adminId = (req.headers['x-admin-id'] as string) || '';

  if (!adminId || adminId.trim().length === 0) {
    logger.warn('Admin access denied — missing x-admin-id header', {
      path: req.path,
      method: req.method,
      userId: req.headers['x-user-id'] as string,
      requestId: req.headers['x-request-id'] as string,
    });
    res.status(403).json({
      error: {
        code: 'FORBIDDEN',
        message: 'Admin access required',
        statusCode: 403,
      },
    });
    return;
  }

  next();
}
