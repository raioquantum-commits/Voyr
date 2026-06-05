import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express';
import { createConversationService } from '../conversation/conversation.service.js';
import { createGeoapifyService } from '../geoapify/geoapify.service.js';
import { createMakcorpsService } from '../makcorps/makcorps.service.js';
import { createAviationStackService } from '../aviation-stack/aviation-stack.service.js';
import { createTripPlanService } from '../trip-plan/trip-plan.service.js';
import { emptyTripPlan, type PlanSelectionRequest, type TripPlan } from '../trip-plan/trip-plan.types.js';
import { ValidationError } from '../../infra/error-handler.js';

const router = Router({ mergeParams: true });
const conversationService = createConversationService();
const tripPlanService = createTripPlanService({
  makcorps: createMakcorpsService(),
  geoapify: createGeoapifyService(),
  aviationStack: createAviationStackService(),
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
      fetched_at: live.fetched_at ?? null,
    },
    selected_activities: (raw.selected_activities as TripPlan['selected_activities']) ?? [],
    api_errors: (raw.api_errors as string[]) ?? [],
  } as TripPlan;
}

/**
 * GET /conversations/:id/plan
 */
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const conversationId = requireString(req.params.id, 'id');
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
    const type = req.body.type as PlanSelectionRequest['type'];
    if (!['hotel', 'activity', 'flight', 'remove_activity'].includes(type)) {
      throw new ValidationError('type must be hotel, activity, flight, or remove_activity');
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
