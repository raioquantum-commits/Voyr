import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express';
import { createConversationService } from '../conversation/conversation.service.js';
import { createGeoapifyService } from '../geoapify/geoapify.service.js';
import { createMakcorpsService } from '../makcorps/makcorps.service.js';
import { createAviationStackService } from '../aviation-stack/aviation-stack.service.js';
import { createCuratedListingsService } from '../curated-listings/curated-listings.service.js';
import { createPricingService } from '../pricing/pricing.service.js';
import { createContextBuilderService } from '../conversation/context-builder.service.js';
import { createTripPlanService } from './trip-plan.service.js';
import { emptyTripPlan, type PlanSelectionRequest, type TripPlan } from '../trip-plan/trip-plan.types.js';
import { ValidationError } from '../../infra/error-handler.js';

const router = Router({ mergeParams: true });
const conversationService = createConversationService();
const contextBuilder = createContextBuilderService();
const tripPlanService = createTripPlanService({
  makcorps: createMakcorpsService(),
  geoapify: createGeoapifyService(),
  aviationStack: createAviationStackService(),
  curatedListings: createCuratedListingsService(),
  pricing: createPricingService(),
});

function requireString(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new ValidationError(`${field} is required and must be a non-empty string`);
  }
  return value.trim();
}

function parseStoredPlan(raw: Record<string, unknown>): TripPlan {
  const base = emptyTripPlan();
  const live = (raw.live_data as TripPlan['live_data']) || base.live_data;
  return {
    ...base,
    ...raw,
    live_data: {
      hotels: live.hotels ?? [],
      places: live.places ?? [],
      routes: live.routes ?? [],
      curated: live.curated ?? [],
      fetched_at: live.fetched_at ?? null,
    },
    selected_activities: (raw.selected_activities as TripPlan['selected_activities']) ?? [],
    selected_ticket: (raw.selected_ticket as TripPlan['selected_ticket']) ?? null,
    customer_segment: (raw.customer_segment as TripPlan['customer_segment']) ?? 'b2c',
    api_errors: (raw.api_errors as string[]) ?? [],
  } as TripPlan;
}

/**
 * GET /conversations/:id/plan
 */
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const conversationId = requireString(req.params.id, 'id');
    const userId = requireString(req.headers['x-user-id'] as string, 'x-user-id header');
    await contextBuilder.assertConversationOwnership(conversationId, userId);
    const raw = await conversationService.getPlanData(conversationId);
    res.status(200).json(parseStoredPlan(raw));
  } catch (err) {
    next(err);
  }
});

/**
 * POST /conversations/:id/plan/select
 * Body: { type: 'hotel'|'activity'|'flight'|'remove_activity', item: {...} }
 */
router.post('/select', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const conversationId = requireString(req.params.id, 'id');
    const userId = requireString(req.headers['x-user-id'] as string, 'x-user-id header');
    await contextBuilder.assertConversationOwnership(conversationId, userId);

    const type = req.body.type as PlanSelectionRequest['type'];
    if (!['hotel', 'activity', 'flight', 'ticket', 'remove_activity'].includes(type)) {
      throw new ValidationError('type must be hotel, activity, flight, ticket, or remove_activity');
    }
    const item = req.body.item;
    if (!item || typeof item !== 'object') {
      throw new ValidationError('item is required');
    }

    const raw = await conversationService.getPlanData(conversationId);
    let plan = parseStoredPlan(raw);
    if (!plan.destination) {
      throw new ValidationError('No active trip plan for this conversation yet');
    }

    plan = tripPlanService.applySelection(plan, { type, item });
    plan = await tripPlanService.ensureFreshPlan(plan);
    await conversationService.savePlanData(conversationId, plan as unknown as Record<string, unknown>);

    const message = tripPlanService.selectionConfirmationMessage(plan, { type, item });
    const tool_calls = tripPlanService.buildDisplayTools(plan);

    const assistantMessage = await conversationService.appendMessage(conversationId, {
      role: 'assistant',
      content: message,
      tool_calls,
    });

    res.status(200).json({
      plan,
      message,
      tool_calls,
      assistant_message: assistantMessage,
    });
  } catch (err) {
    next(err);
  }
});

export { router as tripPlanRoutes };
