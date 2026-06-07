import type { Request, Response, NextFunction } from 'express';
import { createLogger } from '../../infra/logger.js';
import { createPartnerService } from './partner.service.js';

const logger = createLogger('partner-middleware');
const partnerService = createPartnerService();

/**
 * Requires the authenticated user to have active B2B partner access.
 */
export async function requirePartner(req: Request, res: Response, next: NextFunction): Promise<void> {
  const userId = ((req.headers['x-user-id'] as string) || '').trim();
  const email = ((req.headers['x-user-email'] as string) || '').trim().toLowerCase();

  if (!userId) {
    res.status(401).json({
      error: { code: 'UNAUTHORIZED', message: 'Authentication required', statusCode: 401 },
    });
    return;
  }

  try {
    const access = await partnerService.getPartnerAccess(userId, email || null);
    if (!access.has_access) {
      logger.warn('B2B partner access denied', { userId, email, path: req.path });
      res.status(403).json({
        error: {
          code: 'FORBIDDEN',
          message: 'B2B partner access required. Contact your Voyr account manager.',
          statusCode: 403,
        },
      });
      return;
    }
    next();
  } catch (err) {
    next(err);
  }
}
