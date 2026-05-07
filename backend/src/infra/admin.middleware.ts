import type { Request, Response, NextFunction } from 'express';
import { createLogger } from './logger.js';

const logger = createLogger('admin-middleware');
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
