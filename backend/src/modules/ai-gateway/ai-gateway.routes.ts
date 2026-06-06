import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express';
import { createAIGatewayService } from './ai-gateway.service.js';
import { streamChat } from './ai-stream.service.js';
import type { StreamEvent } from './ai-stream.service.js';
import { ValidationError } from '../../infra/error-handler.js';
import { createLogger, redisClient } from '../../infra/index.js';
import { createHash } from 'crypto';
import { createPackageService } from '../package/package.service.js';
import { createQuoteService } from '../quote/quote.service.js';
import { createPaymentService } from '../payment/payment.service.js';
import { createGeoapifyService } from '../geoapify/geoapify.service.js';
import { createMakcorpsService } from '../makcorps/makcorps.service.js';
import { createAviationStackService } from '../aviation-stack/aviation-stack.service.js';
import { createTinyFishService } from '../tinyfish/tinyfish.service.js';
import { createConversationService } from '../conversation/conversation.service.js';
import { createTripPlanService } from '../trip-plan/trip-plan.service.js';
import { emptyTripPlan, type TripPlan } from '../trip-plan/trip-plan.types.js';
import type { ChatMessage, UserPreferences } from './ai-gateway.service.js';
import {
  buildDisplayToolsFromPlan,
  buildFollowUpToolsFromPlan,
  DISPLAY_SUGGESTIONS,
  DISPLAY_TOOL_NAMES,
  followUpIntroText,
  planDataGapMessage,
  ACTIVITY_FOLLOW_UP_SUGGESTIONS,
} from './display-tools-builder.js';
import { createCuratedListingsService } from '../curated-listings/curated-listings.service.js';
import { createPricingService } from '../pricing/pricing.service.js';
import { createContextBuilderService } from '../conversation/context-builder.service.js';
import { routeBrokerFlow } from './broker-flow.router.js';
import { guardAssistantResponse } from './response-guard.service.js';
import { buildBrokerSystemBlock } from './system-prompt.js';
import { planToPackageItems, attachBrokerMetadataToOption } from '../trip-plan/plan-to-package.js';
import {
  detectFollowUpIntent,
  detectDestination,
  parseTripIntentFromHistory,
} from './trip-intent.js';

const router = Router();
const aiGatewayService = createAIGatewayService();
const streamLogger = createLogger('ai-stream-route');
const packageService = createPackageService();
const quoteService = createQuoteService();
const paymentService = createPaymentService();
const geoapifyService = createGeoapifyService();
const makcorpsService = createMakcorpsService();
const aviationStackService = createAviationStackService();
const tinyfishService = createTinyFishService();
const conversationService = createConversationService();
const curatedListingsService = createCuratedListingsService();
const pricingService = createPricingService();
const contextBuilder = createContextBuilderService();
const tripPlanService = createTripPlanService({
  makcorps: makcorpsService,
  geoapify: geoapifyService,
  aviationStack: aviationStackService,
  curatedListings: curatedListingsService,
  pricing: pricingService,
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

async function persistAssistantTurn(
  conversationId: string,
  content: string,
  toolCalls: unknown[],
): Promise<void> {
  await conversationService.appendMessage(conversationId, {
    role: 'assistant',
    content,
    tool_calls: toolCalls,
  });
  await conversationService.compactRollingSummary(conversationId);
}

function emitPlanCards(
  plan: TripPlan,
  write: (event: StreamEvent) => void,
  mode: 'full' | 'followup',
  followUp?: ReturnType<typeof detectFollowUpIntent>,
): boolean {
  const tools = mode === 'followup' && followUp
    ? buildFollowUpToolsFromPlan(plan, followUp, pricingService)
    : buildDisplayToolsFromPlan(plan, pricingService);

  if (tools.length === 0) return false;
  for (const tool of tools) {
    write({ type: 'tool_call', data: tool });
  }
  write({
    type: 'suggestions',
    data: followUp === 'activities' ? ACTIVITY_FOLLOW_UP_SUGGESTIONS : DISPLAY_SUGGESTIONS,
  });
  return true;
}

async function executeBookingTool(
  userId: string,
  conversationId: string | undefined,
  toolName: string,
  args: Record<string, unknown>,
  plan: TripPlan,
): Promise<{ success: boolean; data: Record<string, unknown> }> {
  try {
    switch (toolName) {
      case 'create_package': {
        const result = await packageService.createPackage(userId, {
          destination: (args.destination as string) || plan.destination || 'trip',
          nights: (args.nights as number) || plan.nights || 3,
          people: (args.people as number) || plan.travelers || 2,
        });
        const packageLines = await planToPackageItems(plan, { curatedListings: curatedListingsService });
        for (const line of packageLines) {
          await attachBrokerMetadataToOption(line.option_id, line.broker);
          await packageService.addItem(result.package_id, {
            option_id: line.option_id,
            quantity: line.quantity,
            selected_date: line.selected_date,
          });
        }
        if (conversationId) {
          await conversationService.linkPackage(conversationId, result.package_id);
          await conversationService.updateStatus(conversationId, 'package_created');
        }
        streamLogger.info('Package created via AI tool', { packageId: result.package_id });
        return { success: true, data: { package_id: result.package_id } };
      }
      case 'generate_quote': {
        const result = await quoteService.generateQuote({
          package_id: args.package_id as string,
        });
        if (conversationId) {
          await conversationService.updateStatus(conversationId, 'quote_ready');
        }
        streamLogger.info('Quote generated via AI tool', { quoteId: result.quote_id });
        return {
          success: true,
          data: {
            quote_id: result.quote_id,
            final_amount: result.final_amount,
            valid_until: result.valid_until,
          },
        };
      }
      case 'start_checkout': {
        const idempotencyKey = `checkout-${args.quote_id}-${Date.now()}`;
        const result = await paymentService.createSession(
          { quote_id: args.quote_id as string },
          idempotencyKey,
        );
        if (conversationId) {
          await conversationService.updateStatus(conversationId, 'checkout_ready');
        }
        streamLogger.info('Checkout started via AI tool', { paymentId: result.payment_id });
        return {
          success: true,
          data: {
            checkout_url: result.checkout_url,
            payment_id: result.payment_id,
            return_url: result.return_url,
          },
        };
      }
      default:
        return { success: false, data: { error: `Unknown booking tool: ${toolName}` } };
    }
  } catch (error) {
    streamLogger.error('Booking tool execution failed', {
      tool: toolName,
      error: (error as Error).message,
    });
    return { success: false, data: { error: (error as Error).message } };
  }
}

function getDefaultDates(): { checkin: string; checkout: string } {
  const today = new Date();
  const checkin = new Date(today);
  checkin.setDate(checkin.getDate() + 30);
  const checkout = new Date(checkin);
  checkout.setDate(checkout.getDate() + 3);
  const fmt = (d: Date) => d.toISOString().split('T')[0];
  return { checkin: fmt(checkin), checkout: fmt(checkout) };
}

async function executeDataTool(
  toolName: string,
  args: Record<string, unknown>,
): Promise<{ success: boolean; data: unknown }> {
  try {
    switch (toolName) {
      case 'search_hotels': {
        const cityid = (args.cityid || args.destination || '') as string;
        const destination = detectDestination(cityid);
        const dates = getDefaultDates();
        const result = await makcorpsService.searchHotels({
          cityid: destination?.cityid || cityid,
          checkin: (args.checkin as string) || dates.checkin,
          checkout: (args.checkout as string) || dates.checkout,
          adults: (args.adults as number) || 2,
          rooms: (args.rooms as number) || 1,
          cur: (args.cur as string) || 'USD',
        });
        streamLogger.info('Real hotel data fetched', { count: result.hotels.length });
        return { success: true, data: result.hotels.slice(0, 10) };
      }

      case 'search_places': {
        const location = (args.location || args.destination || '') as string;
        const dest = detectDestination(location);
        const places = await geoapifyService.searchPlaces({
          text: dest?.name || location,
          categories: (args.categories as string) || 'tourism.attraction,tourism.sights,catering.restaurant',
          limit: (args.limit as number) || 10,
        });
        return { success: true, data: places };
      }

      case 'search_web': {
        const query = args.query as string;
        const result = await tinyfishService.searchWeb({
          query,
          location: (args.location as string) || undefined,
          language: (args.language as string) || undefined,
        });
        return { success: true, data: result.results.slice(0, 8) };
      }

      case 'search_flights': {
        const flightDate = args.flight_date as string | undefined;
        const result = await aviationStackService.getFlights(flightDate, 10, 0);
        return { success: true, data: result.data };
      }

      case 'search_airports': {
        const result = await aviationStackService.getAirports(20, 0);
        const country = (args.country as string)?.toLowerCase();
        const filtered = country
          ? result.data.filter((a) => a.country_name.toLowerCase().includes(country))
          : result.data;
        return { success: true, data: filtered };
      }

      default:
        return { success: false, data: { error: `Unknown data tool: ${toolName}` } };
    }
  } catch (error) {
    streamLogger.error('Data tool execution failed', {
      tool: toolName,
      error: (error as Error).message,
    });
    return { success: false, data: { error: (error as Error).message } };
  }
}

const DATA_TOOLS = new Set(['search_hotels', 'search_places', 'search_web', 'search_flights', 'search_airports']);
const BOOKING_TOOLS = new Set(['create_package', 'generate_quote', 'start_checkout']);

function writeSSE(res: Response, event: StreamEvent): void {
  try { res.write(`data: ${JSON.stringify(event)}\n\n`); } catch { /* */ }
}

router.post('/stream', async (req: Request, res: Response, _next: NextFunction) => {
  const message = typeof req.body.message === 'string' ? req.body.message.trim() : '';
  if (!message) {
    res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'message is required' } });
    return;
  }
  
  const conversationId = req.body.conversation_id as string | undefined;

  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
    'X-Accel-Buffering': 'no',
  });

  let clientDisconnected = false;
  req.on('close', () => { clientDisconnected = true; });

  const userId = req.headers['x-user-id'] as string;
  const cacheKey = conversationId
    ? `ai:stream:${conversationId}:${createHash('sha256').update(message).digest('hex').slice(0, 16)}`
    : null;

  try {
    await pricingService.ensureRulesLoaded();

    if (conversationId) {
      await contextBuilder.assertConversationOwnership(conversationId, userId);
      await conversationService.appendMessage(conversationId, { role: 'user', content: message });
    }

    let conversationHistory: ChatMessage[] = [];
    if (conversationId) {
      const rawPlanForCtx = await conversationService.getPlanData(conversationId);
      const planForCtx = parseStoredPlan(rawPlanForCtx);
      const brokerCtx = await contextBuilder.buildBrokerContext({
        userId,
        userEmail: req.headers['x-user-email'] as string,
        conversationId,
        planSummary: tripPlanService.buildPlanSummary(planForCtx),
        plan: planForCtx,
      });
      conversationHistory = contextBuilder.contextToHistory(brokerCtx);
    } else if (Array.isArray(req.body.conversation_history)) {
      conversationHistory = req.body.conversation_history.filter(
        (entry: ChatMessage) =>
          entry.role &&
          ['user', 'assistant', 'system'].includes(entry.role) &&
          typeof entry.content === 'string',
      );
    }

    const tripIntent = parseTripIntentFromHistory(conversationHistory, message);
    let activePlan: TripPlan = emptyTripPlan();

    if (conversationId) {
      const rawPlan = await conversationService.getPlanData(conversationId);
      activePlan = parseStoredPlan(rawPlan);
    }

    const brokerAction = routeBrokerFlow(message, conversationHistory, activePlan);

    if (tripIntent) {
      activePlan = await tripPlanService.ensureFreshPlan(activePlan, tripIntent);
      activePlan.customer_segment =
        (await contextBuilder.getTravelProfile(userId))?.customer_segment ?? 'b2c';
      if (conversationId) {
        await conversationService.savePlanData(conversationId, activePlan as unknown as Record<string, unknown>);
        if (tripIntent.destination) {
          await contextBuilder.upsertDestinationHint(userId, tripIntent.destination);
        }
      }

      if (brokerAction.type === 'followup_cards' && brokerAction.followUp) {
        const events: StreamEvent[] = [];
        const write = (event: StreamEvent) => {
          events.push(event);
          writeSSE(res, event);
        };
        const intro = followUpIntroText(brokerAction.followUp, activePlan);
        const introText = intro + (planDataGapMessage(activePlan) || '');
        write({ type: 'text_delta', data: { text: introText } });
        emitPlanCards(activePlan, write, 'followup', brokerAction.followUp);
        write({ type: 'done', data: {} });
        if (conversationId) {
          await persistAssistantTurn(
            conversationId,
            introText,
            events.filter((e) => e.type === 'tool_call').map((e) => e.data),
          );
        }
        return;
      }

      if (brokerAction.type === 'full_plan_cards') {
        const events: StreamEvent[] = [];
        const write = (event: StreamEvent) => {
          events.push(event);
          writeSSE(res, event);
        };
        const intro = brokerAction.intro + (planDataGapMessage(activePlan) || '');
        write({ type: 'text_delta', data: { text: intro } });
        emitPlanCards(activePlan, write, 'full');
        write({ type: 'done', data: {} });
        if (conversationId) {
          await persistAssistantTurn(
            conversationId,
            intro,
            events.filter((e) => e.type === 'tool_call').map((e) => e.data),
          );
        }
        return;
      }

      conversationHistory = [
        ...conversationHistory,
        {
          role: 'system',
          content: buildBrokerSystemBlock({
            planSummary: tripPlanService.buildPlanSummary(activePlan),
            bookingStage: 'planning',
          }),
        },
      ];
    }

    async function streamWithRoundtrip(
      msgText: string,
      history: ChatMessage[],
      plan: TripPlan,
      maxRounds: number = 2,
    ): Promise<{ events: StreamEvent[]; hasBookingTools: boolean; hasDisplayTools: boolean; plan: TripPlan }> {
      if (maxRounds <= 0) {
        return { events: [], hasBookingTools: false, hasDisplayTools: false, plan };
      }

      const pendingDataTools: Array<{ id: string; name: string; arguments: Record<string, unknown> }> = [];
      let streamComplete = false;
      const emittedEvents: StreamEvent[] = [];
      let hasBookingTools = false;
      let hasDisplayTools = false;
      let workingPlan = plan;
      let pendingDone: StreamEvent | null = null;

      function interceptSSE(event: StreamEvent) {
        if (event.type === 'tool_call') {
          const toolName = (event.data as { name: string }).name;
          if (BOOKING_TOOLS.has(toolName)) hasBookingTools = true;
          if (DISPLAY_TOOL_NAMES.has(toolName)) hasDisplayTools = true;
        }
        emittedEvents.push(event);
        writeSSE(res, event);
      }

      await streamChat(msgText, history, async (event: StreamEvent) => {
        if (clientDisconnected) return;

        if (event.type === 'tool_call') {
          const toolData = event.data as { id: string; name: string; arguments: Record<string, unknown> };

          if (DATA_TOOLS.has(toolData.name)) {
            pendingDataTools.push(toolData);
            streamLogger.info('Data tool requested, will execute after stream', { tool: toolData.name });
            return;
          }

          if (BOOKING_TOOLS.has(toolData.name)) {
            interceptSSE(event);
            const result = await executeBookingTool(
              userId,
              conversationId,
              toolData.name,
              toolData.arguments,
              workingPlan,
            );
            interceptSSE({
              type: 'tool_result',
              data: { tool_call_id: toolData.id, tool_name: toolData.name, ...result },
            } as unknown as StreamEvent);
            return;
          }
        }

        if (event.type === 'done') {
          streamComplete = true;
          pendingDone = event;
          return;
        }

        interceptSSE(event);
      });

      if (clientDisconnected) {
        return { events: emittedEvents, hasBookingTools, hasDisplayTools, plan: workingPlan };
      }

      if (pendingDataTools.length > 0 && streamComplete) {
        const dataResults = await Promise.all(
          pendingDataTools.map(async (tool) => {
            const result = await executeDataTool(tool.name, tool.arguments);
            return { toolName: tool.name, data: result.data };
          }),
        );

        for (const result of dataResults) {
          if (result.toolName === 'search_hotels' && Array.isArray(result.data)) {
            workingPlan.live_data.hotels = result.data as TripPlan['live_data']['hotels'];
          }
          if (result.toolName === 'search_places' && Array.isArray(result.data)) {
            workingPlan.live_data.places = result.data as TripPlan['live_data']['places'];
          }
        }
        workingPlan.live_data.fetched_at = new Date().toISOString();
      }

      if (tripIntent && streamComplete && !hasDisplayTools && !hasDisplayToolsInEvents(emittedEvents)) {
        hasDisplayTools = emitPlanCards(workingPlan, interceptSSE, 'full');
        const gap = planDataGapMessage(workingPlan);
        if (gap) {
          interceptSSE({ type: 'text_delta', data: { text: gap } });
        }
      }

      if (pendingDone) {
        interceptSSE(pendingDone);
      }

      if (conversationId) {
        await conversationService.savePlanData(conversationId, workingPlan as unknown as Record<string, unknown>);
      }

      return { events: emittedEvents, hasBookingTools, hasDisplayTools, plan: workingPlan };
    }

    function hasDisplayToolsInEvents(events: StreamEvent[]): boolean {
      return events.some(
        (event) =>
          event.type === 'tool_call'
          && DISPLAY_TOOL_NAMES.has((event.data as { name: string }).name),
      );
    }

    const { events, hasBookingTools, hasDisplayTools, plan: finalPlan } = await streamWithRoundtrip(
      message,
      conversationHistory,
      activePlan,
    );

    if (conversationId && events.length > 0) {
      const rawText = events
        .filter((e) => e.type === 'text_delta')
        .map((e) => (e.data as { text: string }).text)
        .join('');
      const guarded = guardAssistantResponse(rawText, finalPlan);
      await persistAssistantTurn(
        conversationId,
        guarded.text || '(Responded with interactive cards)',
        events.filter((e) => e.type === 'tool_call').map((e) => e.data),
      );
    }

    if (!hasBookingTools && hasDisplayTools && events.length > 0 && !clientDisconnected && cacheKey) {
      try {
        await redisClient.setEx(cacheKey, 3600, JSON.stringify(events));
      } catch (err) {
        streamLogger.warn('Redis cache write failed', { error: (err as Error).message });
      }
    }
  } catch (error) {
    streamLogger.error('Stream handler error', { error: (error as Error).message });
    if (!clientDisconnected) {
      writeSSE(res, { type: 'error', data: { message: 'Internal server error' } });
      writeSSE(res, { type: 'done', data: {} });
    }
  } finally {
    if (!clientDisconnected) {
      res.end();
    }
  }
});

router.post('/enrich', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const destination = requireString(req.body.destination, 'destination');
    const enrichment = await aiGatewayService.enrichContent(destination);
    res.status(200).json({ enrichment });
  } catch (err) {
    next(err);
  }
});

router.post('/recommend', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const preferences = req.body.preferences as UserPreferences | undefined;
    if (!preferences || typeof preferences !== 'object') {
      throw new ValidationError('preferences is required and must be an object');
    }
    const recommendations = await aiGatewayService.getRecommendations(preferences);
    res.status(200).json({ recommendations });
  } catch (err) {
    next(err);
  }
});

export { router as aiGatewayRoutes };
