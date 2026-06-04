import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express';
import { createAIGatewayService } from './ai-gateway.service.js';
import { streamChat } from './ai-stream.service.js';
import type { StreamEvent } from './ai-stream.service.js';
import { ValidationError } from '../../infra/error-handler.js';
import { createLogger, redisClient } from '../../infra/index.js';
import crypto from 'crypto';
import { createPackageService } from '../package/package.service.js';
import { createQuoteService } from '../quote/quote.service.js';
import { createPaymentService } from '../payment/payment.service.js';
import { createGeoapifyService } from '../geoapify/geoapify.service.js';
import { createMakcorpsService } from '../makcorps/makcorps.service.js';
import { createAviationStackService } from '../aviation-stack/aviation-stack.service.js';
import { createTinyFishService } from '../tinyfish/tinyfish.service.js';
import { createConversationService } from '../conversation/conversation.service.js';
import type { ChatMessage, UserPreferences } from './ai-gateway.service.js';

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

function requireString(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new ValidationError(`${field} is required and must be a non-empty string`);
  }
  return value.trim();
}

const KNOWN_DESTINATIONS: Record<string, { cityid: string; country: string; keywords: string[] }> = {
  'new york': { cityid: '60763', country: 'USA', keywords: ['new york', 'nyc', 'manhattan', 'brooklyn'] },
  'paris': { cityid: '60745', country: 'France', keywords: ['paris', 'france'] },
  'london': { cityid: '60783', country: 'UK', keywords: ['london', 'england', 'uk'] },
  'tokyo': { cityid: '60732', country: 'Japan', keywords: ['tokyo', 'japan'] },
  'dubai': { cityid: '60716', country: 'UAE', keywords: ['dubai', 'uae'] },
  'bali': { cityid: '126995', country: 'Indonesia', keywords: ['bali', 'indonesia', 'ubud'] },
  'bangkok': { cityid: '60760', country: 'Thailand', keywords: ['bangkok', 'thailand'] },
  'singapore': { cityid: '60746', country: 'Singapore', keywords: ['singapore'] },
  'sydney': { cityid: '60748', country: 'Australia', keywords: ['sydney', 'australia'] },
  'mumbai': { cityid: '125250', country: 'India', keywords: ['mumbai', 'bombay', 'india'] },
  'delhi': { cityid: '125180', country: 'India', keywords: ['delhi', 'new delhi'] },
  'goa': { cityid: '125136', country: 'India', keywords: ['goa'] },
  'jaipur': { cityid: '125209', country: 'India', keywords: ['jaipur', 'rajasthan'] },
  'kochi': { cityid: '125124', country: 'India', keywords: ['kochi', 'cochin', 'kerala'] },
  'shanghai': { cityid: '60766', country: 'China', keywords: ['shanghai', 'china'] },
  'hong kong': { cityid: '60764', country: 'China', keywords: ['hong kong'] },
  'seoul': { cityid: '60771', country: 'South Korea', keywords: ['seoul', 'korea'] },
  'rome': { cityid: '60768', country: 'Italy', keywords: ['rome', 'italy'] },
  'barcelona': { cityid: '60747', country: 'Spain', keywords: ['barcelona', 'spain'] },
  'amsterdam': { cityid: '60753', country: 'Netherlands', keywords: ['amsterdam', 'netherlands'] },
  'istanbul': { cityid: '60765', country: 'Turkey', keywords: ['istanbul', 'turkey'] },
  'los angeles': { cityid: '60762', country: 'USA', keywords: ['los angeles', 'la', 'california'] },
  'san francisco': { cityid: '60759', country: 'USA', keywords: ['san francisco', 'sf', 'bay area'] },
  'chicago': { cityid: '60758', country: 'USA', keywords: ['chicago'] },
  'las vegas': { cityid: '60772', country: 'USA', keywords: ['las vegas', 'vegas'] },
  'phuket': { cityid: '128618', country: 'Thailand', keywords: ['phuket', 'thailand'] },
  'kuala lumpur': { cityid: '60733', country: 'Malaysia', keywords: ['kuala lumpur', 'malaysia'] },
  'ho chi minh': { cityid: '129112', country: 'Vietnam', keywords: ['ho chi minh', 'saigon', 'vietnam'] },
  'hanoi': { cityid: '129148', country: 'Vietnam', keywords: ['hanoi', 'vietnam'] },
};

function detectDestination(message: string): { name: string; cityid?: string; country?: string } | null {
  const lower = message.toLowerCase();
  for (const [name, info] of Object.entries(KNOWN_DESTINATIONS)) {
    if (info.keywords.some((kw) => lower.includes(kw))) {
      return { name, cityid: info.cityid, country: info.country };
    }
  }
  return null;
}

async function fetchContextData(message: string): Promise<string> {
  const destination = detectDestination(message);
  if (!destination) return '';

  const contextParts: string[] = [];

  if (destination.cityid) {
    try {
      const today = new Date();
      const checkin = new Date(today);
      checkin.setDate(checkin.getDate() + 30);
      const checkout = new Date(checkin);
      checkout.setDate(checkout.getDate() + 3);
      const fmtDate = (d: Date) => d.toISOString().split('T')[0];

      const hotelResult = await makcorpsService.searchHotels({
        cityid: destination.cityid,
        checkin: fmtDate(checkin),
        checkout: fmtDate(checkout),
        adults: 2,
        rooms: 1,
        cur: 'USD',
        pagination: 0,
      });

      if (hotelResult.hotels.length > 0) {
        const topHotels = hotelResult.hotels.slice(0, 8).map((h) => {
          const prices = [h.price1, h.price2, h.price3, h.price4].filter(Boolean).join(' | ');
          const vendors = [h.vendor1, h.vendor2, h.vendor3, h.vendor4].filter(Boolean).join(', ');
          return `${h.name} (Rating: ${h.reviews.rating}/5, ${h.reviews.count} reviews) — ${vendors}: ${prices}`;
        });
        contextParts.push(`--- REAL HOTEL DATA for ${destination.name} ---\n${topHotels.join('\n')}\n--- END HOTEL DATA ---`);
      }
    } catch (err) {
      streamLogger.warn('Failed to fetch hotel data for context', { destination: destination.name, error: (err as Error).message });
    }
  }

  try {
    const airportData = await aviationStackService.getAirports(50, 0);
    const relevantAirports = airportData.data.filter(
      (a) => destination.country
        ? a.country_name.toLowerCase() === destination.country.toLowerCase()
        : a.city_name.toLowerCase() === destination.name.toLowerCase(),
    );
    if (relevantAirports.length > 0) {
      const airportLines = relevantAirports.map(
        (a) => `${a.airport_name} (${a.iata_code}/${a.icao_code}) — ${a.city_name}, ${a.country_name}`,
      );
      contextParts.push(`--- REAL AIRPORT DATA for ${destination.name} ---\n${airportLines.join('\n')}\n--- END AIRPORT DATA ---`);
    }
  } catch (err) {
    streamLogger.warn('Failed to fetch airport data', { error: (err as Error).message });
  }

  try {
    const places = await geoapifyService.searchPlaces({
      text: destination.name,
      categories: 'tourism.attraction,tourism.sights,catering.restaurant',
      limit: 10,
    });
    if (places.length > 0) {
      const placeLines = places.map((p) => `${p.name} — ${p.address} [${p.categories.join(', ')}]`);
      contextParts.push(`--- REAL PLACES/ATTRACTIONS in ${destination.name} ---\n${placeLines.join('\n')}\n--- END PLACES ---`);
    }
  } catch (err) {
    streamLogger.warn('Failed to fetch places data', { error: (err as Error).message });
  }

  try {
    const webData = await tinyfishService.searchWeb({
      query: `best time to visit ${destination.name} travel guide ${new Date().getFullYear()}`,
    });
    if (webData.results.length > 0) {
      const webLines = webData.results.slice(0, 5).map((r) => `${r.title}: ${r.snippet} (${r.url})`);
      contextParts.push(`--- TRAVEL GUIDE INFO for ${destination.name} ---\n${webLines.join('\n')}\n--- END TRAVEL GUIDE ---`);
    }
  } catch (err) {
    streamLogger.warn('Failed to fetch web data', { error: (err as Error).message });
  }

  return contextParts.join('\n\n');
}

async function executeBookingTool(
  userId: string,
  conversationId: string | undefined,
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

  let conversationHistory: ChatMessage[] = Array.isArray(req.body.conversation_history)
    ? req.body.conversation_history.filter(
        (entry: ChatMessage) =>
          entry.role &&
          ['user', 'assistant', 'system'].includes(entry.role) &&
          typeof entry.content === 'string',
      )
    : [];

  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
    'X-Accel-Buffering': 'no',
  });

  let clientDisconnected = false;
  req.on('close', () => { clientDisconnected = true; });

  const userId = req.headers['x-user-id'] as string;

  try {
    if (conversationId) {
      const userMessageCount = await conversationService.getMessageCount(conversationId, 'user');
      if (userMessageCount >= 20) {
        res.status(403).json({ message: 'You have reached the maximum of 20 messages for this trip. Please upgrade your plan to continue.' });
        return;
      }
    }

    const cacheKey = `ai_response:${crypto.createHash('sha256').update(JSON.stringify({ message, history: conversationHistory })).digest('hex')}`;
    
    try {
      const cachedStr = await redisClient.get(cacheKey);
      if (cachedStr) {
        streamLogger.info('Serving AI response from cache', { cacheKey });
        const cachedEvents = JSON.parse(cachedStr) as StreamEvent[];
        for (const event of cachedEvents) {
          writeSSE(res, event);
        }
        return;
      }
    } catch (err) {
      streamLogger.warn('Redis cache read failed', { error: (err as Error).message });
    }

    const contextData = await fetchContextData(message);
    if (contextData) {
      conversationHistory = [
        ...conversationHistory,
        {
          role: 'system',
          content: `## Pre-fetched Real Travel Data\n\nThe following REAL data was fetched from live travel APIs. Use specific names, prices, ratings, and details from this data in your response.\n\n${contextData}\n\nIf you need additional real data beyond what's provided here, use the search_* tools to get it. If you already have everything you need, just use the display tools (show_itinerary, show_hotel_options, etc.) to present it.`,
        },
      ];
    }

    async function streamWithRoundtrip(
      msgText: string,
      history: ChatMessage[],
      maxRounds: number = 3,
    ): Promise<{ events: StreamEvent[]; hasBookingTools: boolean }> {
      if (maxRounds <= 0) return { events: [], hasBookingTools: false };

      const pendingDataTools: Array<{ id: string; name: string; arguments: Record<string, unknown> }> = [];
      let streamComplete = false;
      const emittedEvents: StreamEvent[] = [];
      let hasBookingTools = false;

      function interceptSSE(event: StreamEvent) {
        if (event.type === 'tool_call' && BOOKING_TOOLS.has((event.data as any).name)) {
          hasBookingTools = true;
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
            );
            interceptSSE({
              type: 'tool_result',
              data: { tool_call_id: toolData.id, tool_name: toolData.name, ...result },
            } as unknown as StreamEvent);
            return;
          }
        }

        interceptSSE(event);
        if (event.type === 'done') {
          streamComplete = true;
        }
      });

      if (clientDisconnected) return { events: emittedEvents, hasBookingTools };

      if (pendingDataTools.length > 0 && streamComplete) {
        interceptSSE({
          type: 'text_delta',
          data: { text: `\n\n*Got real data from ${pendingDataTools.map((t) => t.name.replace('search_', '')).join(', ')}...*\n\n` },
        });

        const dataResults = await Promise.all(
          pendingDataTools.map(async (tool) => {
            const result = await executeDataTool(tool.name, tool.arguments);
            return { toolName: tool.name, data: result.data };
          }),
        );

        const dataContext = dataResults
          .map((r) => `--- ${r.toolName} returned ---\n${JSON.stringify(r.data, null, 2)}\n--- END ---`)
          .join('\n\n');

        const roundtripHistory: ChatMessage[] = [
          ...history,
          {
            role: 'system' as const,
            content: `The following REAL data was fetched from live travel APIs:\n\n${dataContext}\n\nNow incorporate this real data into your response. Use the display tools (show_itinerary, show_hotel_options, show_activity_options, show_budget_breakdown, etc.) to present this real data beautifully. Be specific — use actual hotel names, real prices, and real place names.`,
          },
        ];

        const childResult = await streamWithRoundtrip(msgText, roundtripHistory, maxRounds - 1);
        return {
          events: [...emittedEvents, ...childResult.events],
          hasBookingTools: hasBookingTools || childResult.hasBookingTools,
        };
      }

      return { events: emittedEvents, hasBookingTools };
    }

    const { events, hasBookingTools } = await streamWithRoundtrip(message, conversationHistory);
    
    if (!hasBookingTools && events.length > 0 && !clientDisconnected) {
      try {
        await redisClient.setEx(cacheKey, 86400, JSON.stringify(events));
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
