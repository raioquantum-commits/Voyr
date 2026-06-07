import type { Response } from 'express';
import type { ChatMessage } from '../conversation/chat.types.js';
import type { ConversationService } from '../conversation/conversation.service.js';
import type { CuratedListingsService } from '../curated-listings/curated-listings.service.js';
import type { PricingService } from '../pricing/pricing.service.js';
import type { TripPlanService } from '../trip-plan/trip-plan.service.js';
import type { TripPlan } from '../trip-plan/trip-plan.types.js';
import { streamChat } from './ai-stream.service.js';
import type { StreamEvent } from './ai-stream.service.js';
import { BOOKING_TOOLS, executeBookingTool } from './booking-tool-executor.js';
import {
  emitPlanCards,
  executeBrokerCardAction,
  planNeedsSupplyRefresh,
  writeSSE,
} from './broker-action.handler.js';
import { DISPLAY_TOOL_NAMES, planDataGapMessage } from './display-tools-builder.js';
import { buildBrokerSystemBlock } from './system-prompt.js';
import type { TripIntent } from './trip-intent.js';
import { routeBrokerFlow } from './broker-flow.router.js';
import { StreamingResponseGuard } from './streaming-response-guard.js';
import { createLogger } from '../../infra/index.js';

const logger = createLogger('ai-stream-handler');

export const DATA_TOOLS = new Set([
  'search_hotels',
  'search_places',
  'search_web',
  'search_flights',
  'search_airports',
]);

function hasDisplayToolsInEvents(events: StreamEvent[]): boolean {
  return events.some(
    (event) =>
      event.type === 'tool_call'
      && DISPLAY_TOOL_NAMES.has((event.data as { name: string }).name),
  );
}

export interface StreamRoundtripParams {
  res: Response;
  message: string;
  conversationHistory: ChatMessage[];
  activePlan: TripPlan;
  tripIntent: TripIntent | null;
  userId: string;
  conversationId?: string;
  clientDisconnected: () => boolean;
  tripPlanService: TripPlanService;
  pricingService: PricingService;
  curatedListings: CuratedListingsService;
  conversationService: ConversationService;
  responseGuard: StreamingResponseGuard;
}

export interface StreamRoundtripResult {
  events: StreamEvent[];
  hasBookingTools: boolean;
  hasDisplayTools: boolean;
  plan: TripPlan;
  assistantText: string;
}

export async function runStreamRoundtrip(
  params: StreamRoundtripParams,
  maxRounds = 2,
): Promise<StreamRoundtripResult> {
  if (maxRounds <= 0) {
    return {
      events: [],
      hasBookingTools: false,
      hasDisplayTools: false,
      plan: params.activePlan,
      assistantText: '',
    };
  }

  const pendingDataTools: Array<{ id: string; name: string; arguments: Record<string, unknown> }> = [];
  let streamComplete = false;
  const emittedEvents: StreamEvent[] = [];
  let hasBookingTools = false;
  let hasDisplayTools = false;
  let workingPlan = params.activePlan;
  let pendingDone: StreamEvent | null = null;

  function interceptSSE(event: StreamEvent) {
    if (event.type === 'tool_call') {
      const toolName = (event.data as { name: string }).name;
      if (BOOKING_TOOLS.has(toolName)) hasBookingTools = true;
      if (DISPLAY_TOOL_NAMES.has(toolName)) hasDisplayTools = true;
    }

    if (event.type === 'text_delta') {
      const chunk = (event.data as { text: string }).text;
      const guardedChunk = params.responseGuard.append(chunk);
      if (!guardedChunk) return;
      const guardedEvent: StreamEvent = { type: 'text_delta', data: { text: guardedChunk } };
      emittedEvents.push(guardedEvent);
      writeSSE(params.res, guardedEvent);
      return;
    }

    emittedEvents.push(event);
    writeSSE(params.res, event);
  }

  await streamChat(params.message, params.conversationHistory, async (event: StreamEvent) => {
    if (params.clientDisconnected()) return;

    if (event.type === 'tool_call') {
      const toolData = event.data as { id: string; name: string; arguments: Record<string, unknown> };

      if (DATA_TOOLS.has(toolData.name)) {
        pendingDataTools.push(toolData);
        logger.info('Data tool requested, will refresh plan via supply registry', { tool: toolData.name });
        return;
      }

      if (BOOKING_TOOLS.has(toolData.name)) {
        interceptSSE(event);
        const result = await executeBookingTool(
          params.userId,
          params.conversationId,
          toolData.name,
          toolData.arguments,
          workingPlan,
          params.curatedListings,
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

  if (params.clientDisconnected()) {
    return {
      events: emittedEvents,
      hasBookingTools,
      hasDisplayTools,
      plan: workingPlan,
      assistantText: params.responseGuard.finalText(),
    };
  }

  if (pendingDataTools.length > 0 && streamComplete && workingPlan.destination) {
    const toolNames = pendingDataTools.map((t) => t.name);
    if (planNeedsSupplyRefresh(toolNames)) {
      workingPlan = await params.tripPlanService.fetchLiveData(workingPlan);
    }
  }

  if (params.tripIntent && streamComplete && !hasDisplayTools && !hasDisplayToolsInEvents(emittedEvents)) {
    hasDisplayTools = emitPlanCards(workingPlan, interceptSSE, params.pricingService, 'full');
    const gap = planDataGapMessage(workingPlan);
    if (gap) {
      interceptSSE({ type: 'text_delta', data: { text: gap } });
    }
  }

  if (pendingDone) {
    interceptSSE(pendingDone);
  }

  if (params.conversationId) {
    await params.conversationService.savePlanData(params.conversationId, workingPlan);
  }

  return {
    events: emittedEvents,
    hasBookingTools,
    hasDisplayTools,
    plan: workingPlan,
    assistantText: params.responseGuard.finalText(),
  };
}

export async function handleBrokerCardShortcut(params: {
  res: Response;
  message: string;
  brokerAction: ReturnType<typeof routeBrokerFlow>;
  plan: TripPlan;
  pricingService: PricingService;
  conversationId?: string;
  conversationService: ConversationService;
}): Promise<boolean> {
  const events: StreamEvent[] = [];
  const write = (event: StreamEvent) => {
    events.push(event);
    writeSSE(params.res, event);
  };

  const cardResult = await executeBrokerCardAction({
    action: params.brokerAction,
    message: params.message,
    plan: params.plan,
    pricing: params.pricingService,
    write,
  });

  if (!cardResult.handled) return false;

  write({ type: 'done', data: {} });

  if (params.conversationId && cardResult.introText) {
    await params.conversationService.appendMessage(params.conversationId, {
      role: 'assistant',
      content: cardResult.introText,
      tool_calls: events.filter((e) => e.type === 'tool_call').map((e) => e.data),
    });
    await params.conversationService.compactRollingSummary(params.conversationId);
  }

  return true;
}

export function injectBrokerSystemBlock(
  history: ChatMessage[],
  tripPlanService: TripPlanService,
  plan: TripPlan,
): ChatMessage[] {
  return [
    ...history,
    {
      role: 'system',
      content: buildBrokerSystemBlock({
        planSummary: tripPlanService.buildPlanSummary(plan),
        bookingStage: 'planning',
      }),
    },
  ];
}
