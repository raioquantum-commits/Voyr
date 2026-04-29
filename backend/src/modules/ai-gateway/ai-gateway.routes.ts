/**
 * AI Gateway Routes — Express router for AI-assisted trip planning endpoints.
 *
 * POST /ai/chat       — Parse user intent from a chat message (legacy)
 * POST /ai/itinerary  — Generate a structured itinerary from trip intent (legacy)
 * POST /ai/stream     — Unified streaming endpoint with tool calling (SSE)
 * POST /ai/enrich     — Enrich content for a destination
 * POST /ai/recommend  — Get personalized travel recommendations
 *
 * IMPORTANT: AI is assistive only — never used for pricing, availability, or booking confirmation.
 */

import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express';
import { createAIGatewayService } from './ai-gateway.service.js';
import { streamChat } from './ai-stream.service.js';
import type { StreamEvent } from './ai-stream.service.js';
import { ValidationError } from '../../infra/error-handler.js';
import { createLogger } from '../../infra/index.js';
import { createPackageService } from '../package/package.service.js';
import { createQuoteService } from '../quote/quote.service.js';
import { createPaymentService } from '../payment/payment.service.js';
import type { ChatMessage, TripIntent, UserPreferences } from './ai-gateway.service.js';

const router = Router();
const aiGatewayService = createAIGatewayService();
const streamLogger = createLogger('ai-stream-route');
const packageService = createPackageService();
const quoteService = createQuoteService();
const paymentService = createPaymentService();

// ─── Validation Helpers ──────────────────────────────────────────────────────

function requireString(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new ValidationError(`${field} is required and must be a non-empty string`);
  }
  return value.trim();
}

// ─── Routes ──────────────────────────────────────────────────────────────────

/**
 * POST /ai/stream
 * Body: { message: string, conversation_history?: ChatMessage[] }
 * Returns: Server-Sent Events stream with text deltas, tool calls, and suggestions
 *
 * SSE event format:
 *   data: {"type":"text_delta","data":{"text":"Hello"}}
 *   data: {"type":"tool_call","data":{"id":"...","name":"show_itinerary","arguments":{...}}}
 *   data: {"type":"suggestions","data":["suggestion1","suggestion2"]}
 *   data: {"type":"done","data":{}}
 */
router.post('/stream', async (req: Request, res: Response, _next: NextFunction) => {
  const message = typeof req.body.message === 'string' ? req.body.message.trim() : '';
  if (!message) {
    res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'message is required' } });
    return;
  }

  const conversationHistory: ChatMessage[] = Array.isArray(req.body.conversation_history)
    ? req.body.conversation_history.filter(
        (entry: ChatMessage) =>
          entry.role &&
          ['user', 'assistant', 'system'].includes(entry.role) &&
          typeof entry.content === 'string',
      )
    : [];

  // Set SSE headers
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
    'X-Accel-Buffering': 'no', // Disable nginx buffering
  });

  // Handle client disconnect
  let clientDisconnected = false;
  req.on('close', () => {
    clientDisconnected = true;
  });

  const userId = (req.headers['x-user-id'] as string) || 'demo-user';

  /**
   * Server-side tool execution for booking tools.
   * When the AI calls create_package, generate_quote, or start_checkout,
   * we execute them against the real backend services and emit tool_result events.
   */
  async function executeBookingTool(
    toolName: string,
    args: Record<string, unknown>,
  ): Promise<{ success: boolean; data: Record<string, unknown> }> {
    try {
      switch (toolName) {
        case 'create_package': {
          const result = await packageService.createPackage(userId, {
            destination: args.destination as string,
            nights: args.nights as number,
            people: args.people as number,
          });
          streamLogger.info('Package created via AI tool', { packageId: result.package_id });
          return { success: true, data: { package_id: result.package_id } };
        }
        case 'generate_quote': {
          const result = await quoteService.generateQuote({
            package_id: args.package_id as string,
          });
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
          streamLogger.info('Checkout started via AI tool', { paymentId: result.payment_id });
          return {
            success: true,
            data: {
              checkout_url: result.checkout_url,
              payment_id: result.payment_id,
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

  const BOOKING_TOOLS = new Set(['create_package', 'generate_quote', 'start_checkout']);

  try {
    await streamChat(message, conversationHistory, async (event: StreamEvent) => {
      if (clientDisconnected) return;

      // Intercept booking tool calls and execute them server-side
      if (event.type === 'tool_call') {
        const toolData = event.data as { id: string; name: string; arguments: Record<string, unknown> };
        if (BOOKING_TOOLS.has(toolData.name)) {
          // First emit the tool call so the frontend shows the UI
          try { res.write(`data: ${JSON.stringify(event)}\n\n`); } catch { /* */ }

          // Execute the tool server-side
          const result = await executeBookingTool(toolData.name, toolData.arguments);

          // Emit the tool result with real data
          try {
            res.write(`data: ${JSON.stringify({
              type: 'tool_result',
              data: {
                tool_call_id: toolData.id,
                tool_name: toolData.name,
                ...result,
              },
            })}\n\n`);
          } catch { /* */ }
          return;
        }
      }

      try {
        res.write(`data: ${JSON.stringify(event)}\n\n`);
      } catch {
        // Client disconnected mid-write
      }
    });
  } catch (error) {
    streamLogger.error('Stream handler error', { error: (error as Error).message });
    if (!clientDisconnected) {
      try {
        res.write(`data: ${JSON.stringify({ type: 'error', data: { message: 'Internal server error' } })}\n\n`);
        res.write(`data: ${JSON.stringify({ type: 'done', data: {} })}\n\n`);
      } catch {
        // ignore
      }
    }
  } finally {
    if (!clientDisconnected) {
      res.end();
    }
  }
});

/**
 * POST /ai/chat (legacy)
 * Body: { message: string, conversation_history?: ChatMessage[] }
 * Returns: TripIntent parsed from the user's message
 */
router.post('/chat', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const message = requireString(req.body.message, 'message');
    const conversationHistory: ChatMessage[] = Array.isArray(req.body.conversation_history)
      ? req.body.conversation_history
      : [];

    // Validate conversation history entries
    for (const entry of conversationHistory) {
      if (!entry.role || !['user', 'assistant', 'system'].includes(entry.role)) {
        throw new ValidationError('Each conversation_history entry must have a valid role (user, assistant, or system)');
      }
      if (typeof entry.content !== 'string') {
        throw new ValidationError('Each conversation_history entry must have a string content field');
      }
    }

    const intent = await aiGatewayService.parseIntent(message, conversationHistory);
    res.status(200).json({ intent });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /ai/itinerary
 * Body: { intent: TripIntent }
 * Returns: Itinerary with day-by-day activities, highlights, estimated budget, and trip type
 */
router.post('/itinerary', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const intent = req.body.intent as TripIntent | undefined;

    if (!intent || typeof intent !== 'object') {
      throw new ValidationError('intent is required and must be an object');
    }

    if (!intent.destination) {
      throw new ValidationError('intent.destination is required to generate an itinerary');
    }

    const itinerary = await aiGatewayService.generateItinerary(intent);
    res.status(200).json({ itinerary });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /ai/enrich
 * Body: { destination: string }
 * Returns: ContentEnrichment with descriptions, highlights, images, and local tips
 */
router.post('/enrich', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const destination = requireString(req.body.destination, 'destination');

    const enrichment = await aiGatewayService.enrichContent(destination);
    res.status(200).json({ enrichment });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /ai/recommend
 * Body: { preferences: UserPreferences }
 * Returns: Recommendation[] with personalized destination suggestions
 */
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
