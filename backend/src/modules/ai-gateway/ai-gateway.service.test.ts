/**
 * Unit tests for the AI Gateway Service.
 *
 * Tests:
 * - Intent parsing returns structured TripIntent (Req 11.1)
 * - Itinerary generation returns valid Itinerary structure (Req 11.2)
 * - AI is not called for pricing or booking operations (Req 11.3, 11.4)
 * - Itinerary is presented with trip summary fields (Req 11.5)
 *
 * Strategy: Mock the global `fetch` to intercept AI provider calls and return
 * controlled JSON responses. This isolates the service logic from external APIs.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createAIGatewayService } from './ai-gateway.service.js';
import type {
  AIGatewayService,
  TripIntent,
  Itinerary,
  ContentEnrichment,
  Recommendation,
  ChatMessage,
  UserPreferences,
} from './ai-gateway.service.js';

// ─── Mocks ───────────────────────────────────────────────────────────────────

vi.mock('../../infra/index.js', () => ({
  createLogger: () => ({
    info: vi.fn(),
    error: vi.fn(),
    warn: vi.fn(),
    debug: vi.fn(),
  }),
  ValidationError: class ValidationError extends Error {
    constructor(message: string) {
      super(message);
      this.name = 'ValidationError';
    }
  },
  withRetryOrThrow: async (fn: () => Promise<unknown>) => fn(),
  RETRY_EXTERNAL_API: { maxRetries: 3, baseDelayMs: 100, operationName: 'test' },
  isHttpRetryable: () => false,
}));

// ─── Helpers ─────────────────────────────────────────────────────────────────

const MOCK_OPENAI_KEY = 'sk-test-key-for-unit-tests';

function mockOpenAIResponse(content: unknown): Response {
  return new Response(
    JSON.stringify({
      choices: [{ message: { content: JSON.stringify(content) } }],
    }),
    { status: 200, headers: { 'Content-Type': 'application/json' } },
  );
}

function buildTripIntentResponse(overrides: Partial<TripIntent> = {}): TripIntent {
  return {
    destination: 'Bali',
    dates: { start: '2026-06-01', end: '2026-06-07' },
    nights: 6,
    people: 2,
    budget: { min: 2000, max: 5000, currency: 'USD' },
    preferences: ['beach', 'adventure'],
    travel_style: ['relaxation', 'cultural'],
    ...overrides,
  };
}

function buildItineraryResponse(overrides: Partial<Itinerary> = {}): Itinerary {
  return {
    destination: 'Bali',
    duration: { nights: 6, days: 7 },
    travelers: 2,
    highlights: ['Ubud Rice Terraces', 'Uluwatu Temple', 'Seminyak Beach'],
    estimated_budget: 3500,
    trip_type: ['relaxation', 'cultural'],
    days: [
      {
        day_number: 1,
        title: 'Arrival & Beach Exploration',
        description: 'Arrive in Bali and explore Seminyak Beach.',
        activities: [
          {
            name: 'Seminyak Beach',
            description: 'Relax on the beach and enjoy the sunset.',
            duration_hours: 3,
            category: 'beach',
          },
        ],
        image_url: 'https://images.tripora.com/destinations/Bali/day-1.jpg',
      },
    ],
    ...overrides,
  };
}

function buildContentEnrichmentResponse(overrides: Partial<ContentEnrichment> = {}): ContentEnrichment {
  return {
    destination: 'Bali',
    description: 'Bali is a tropical paradise known for its temples and beaches.',
    highlights: ['Ubud Rice Terraces', 'Tanah Lot Temple', 'Kuta Beach'],
    best_time_to_visit: 'April to October for dry season',
    image_urls: ['https://images.tripora.com/destinations/Bali/1.jpg'],
    local_tips: ['Bargain at local markets', 'Rent a scooter for easy transport'],
    ...overrides,
  };
}

function buildRecommendationsResponse(): Recommendation[] {
  return [
    {
      destination: 'Bali',
      reason: 'Perfect for beach lovers and cultural exploration.',
      estimated_budget: 3000,
      trip_type: ['beach', 'cultural'],
      image_url: 'https://images.tripora.com/destinations/Bali/cover.jpg',
    },
    {
      destination: 'Maldives',
      reason: 'Ideal for luxury relaxation and water activities.',
      estimated_budget: 5000,
      trip_type: ['luxury', 'beach'],
      image_url: 'https://images.tripora.com/destinations/Maldives/cover.jpg',
    },
  ];
}

// ─── Tests ───────────────────────────────────────────────────────────────────

describe('AI Gateway Service — Unit Tests', () => {
  let service: AIGatewayService;
  let fetchSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    vi.stubEnv('AI_PROVIDER', 'openai');
    vi.stubEnv('OPENAI_API_KEY', MOCK_OPENAI_KEY);
    vi.stubEnv('OPENAI_MODEL', 'gpt-4o');
    vi.stubEnv('OPENAI_BASE_URL', 'https://api.openai.com/v1');

    fetchSpy = vi.spyOn(globalThis, 'fetch');
    service = createAIGatewayService();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  // ─── parseIntent (Req 11.1) ──────────────────────────────────────────────

  describe('parseIntent', () => {
    it('should return a structured TripIntent from a user message', async () => {
      const mockIntent = buildTripIntentResponse();
      fetchSpy.mockResolvedValueOnce(mockOpenAIResponse(mockIntent));

      const result = await service.parseIntent(
        'I want to go to Bali for 6 nights with my partner, budget around $2000-$5000',
        [],
      );

      expect(result).toEqual(mockIntent);
    });

    it('should include destination, dates, nights, people, budget, preferences, and travel_style', async () => {
      const mockIntent = buildTripIntentResponse();
      fetchSpy.mockResolvedValueOnce(mockOpenAIResponse(mockIntent));

      const result = await service.parseIntent('Plan a trip to Bali', []);

      expect(result).toHaveProperty('destination');
      expect(result).toHaveProperty('dates');
      expect(result).toHaveProperty('nights');
      expect(result).toHaveProperty('people');
      expect(result).toHaveProperty('budget');
      expect(result).toHaveProperty('preferences');
      expect(result).toHaveProperty('travel_style');
    });

    it('should handle null fields gracefully when AI returns partial intent', async () => {
      const partialIntent = {
        destination: 'Bali',
        dates: null,
        nights: null,
        people: null,
        budget: null,
        preferences: [],
        travel_style: [],
      };
      fetchSpy.mockResolvedValueOnce(mockOpenAIResponse(partialIntent));

      const result = await service.parseIntent('I want to go to Bali', []);

      expect(result.destination).toBe('Bali');
      expect(result.dates).toBeNull();
      expect(result.nights).toBeNull();
      expect(result.people).toBeNull();
      expect(result.budget).toBeNull();
      expect(result.preferences).toEqual([]);
      expect(result.travel_style).toEqual([]);
    });

    it('should ensure preferences and travel_style are always arrays', async () => {
      // AI might return non-array values; the service should normalize them
      const malformedIntent = {
        destination: 'Bali',
        preferences: 'beach', // string instead of array
        travel_style: null,   // null instead of array
      };
      fetchSpy.mockResolvedValueOnce(mockOpenAIResponse(malformedIntent));

      const result = await service.parseIntent('Beach trip to Bali', []);

      expect(Array.isArray(result.preferences)).toBe(true);
      expect(Array.isArray(result.travel_style)).toBe(true);
    });

    it('should pass conversation history to the AI provider', async () => {
      const mockIntent = buildTripIntentResponse();
      fetchSpy.mockResolvedValueOnce(mockOpenAIResponse(mockIntent));

      const history: ChatMessage[] = [
        { role: 'user', content: 'I want a beach vacation' },
        { role: 'assistant', content: 'Great! Where would you like to go?' },
      ];

      await service.parseIntent('Bali sounds nice', history);

      expect(fetchSpy).toHaveBeenCalledTimes(1);
      const requestBody = JSON.parse((fetchSpy.mock.calls[0][1] as RequestInit).body as string);
      // System prompt + 2 history messages + 1 user message = 4 messages
      expect(requestBody.messages).toHaveLength(4);
      expect(requestBody.messages[1].content).toBe('I want a beach vacation');
      expect(requestBody.messages[2].content).toBe('Great! Where would you like to go?');
    });

    it('should throw ValidationError for empty message', async () => {
      await expect(service.parseIntent('', []))
        .rejects.toThrow(/required/i);
    });

    it('should throw ValidationError when AI returns unparseable JSON', async () => {
      fetchSpy.mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            choices: [{ message: { content: 'This is not JSON' } }],
          }),
          { status: 200 },
        ),
      );

      await expect(service.parseIntent('Plan a trip', []))
        .rejects.toThrow(/failed to parse/i);
    });
  });

  // ─── generateItinerary (Req 11.2, 11.5) ─────────────────────────────────

  describe('generateItinerary', () => {
    it('should return a valid Itinerary structure', async () => {
      const mockItinerary = buildItineraryResponse();
      fetchSpy.mockResolvedValueOnce(mockOpenAIResponse(mockItinerary));

      const intent = buildTripIntentResponse();
      const result = await service.generateItinerary(intent);

      expect(result.destination).toBe('Bali');
      expect(result.duration).toEqual({ nights: 6, days: 7 });
      expect(result.travelers).toBe(2);
      expect(Array.isArray(result.highlights)).toBe(true);
      expect(result.highlights.length).toBeGreaterThan(0);
      expect(typeof result.estimated_budget).toBe('number');
      expect(Array.isArray(result.trip_type)).toBe(true);
      expect(Array.isArray(result.days)).toBe(true);
    });

    it('should include day-by-day activities with required fields', async () => {
      const mockItinerary = buildItineraryResponse();
      fetchSpy.mockResolvedValueOnce(mockOpenAIResponse(mockItinerary));

      const intent = buildTripIntentResponse();
      const result = await service.generateItinerary(intent);

      expect(result.days.length).toBeGreaterThan(0);
      const day = result.days[0];
      expect(day).toHaveProperty('day_number');
      expect(day).toHaveProperty('title');
      expect(day).toHaveProperty('description');
      expect(day).toHaveProperty('activities');
      expect(day).toHaveProperty('image_url');
      expect(Array.isArray(day.activities)).toBe(true);
    });

    it('should include activities with name, description, duration, and category', async () => {
      const mockItinerary = buildItineraryResponse();
      fetchSpy.mockResolvedValueOnce(mockOpenAIResponse(mockItinerary));

      const intent = buildTripIntentResponse();
      const result = await service.generateItinerary(intent);

      const activity = result.days[0].activities[0];
      expect(activity).toHaveProperty('name');
      expect(activity).toHaveProperty('description');
      expect(activity).toHaveProperty('duration_hours');
      expect(activity).toHaveProperty('category');
    });

    it('should include trip summary fields: destination, duration, travelers, highlights, estimated_budget, trip_type', async () => {
      const mockItinerary = buildItineraryResponse();
      fetchSpy.mockResolvedValueOnce(mockOpenAIResponse(mockItinerary));

      const intent = buildTripIntentResponse();
      const result = await service.generateItinerary(intent);

      // Req 11.5: itinerary presented with trip summary card fields
      expect(result).toHaveProperty('destination');
      expect(result).toHaveProperty('duration');
      expect(result).toHaveProperty('travelers');
      expect(result).toHaveProperty('highlights');
      expect(result).toHaveProperty('estimated_budget');
      expect(result).toHaveProperty('trip_type');
    });

    it('should use fallback values when AI returns incomplete itinerary', async () => {
      const incompleteItinerary = {
        destination: 'Bali',
        // Missing duration, travelers, highlights, etc.
        days: [],
      };
      fetchSpy.mockResolvedValueOnce(mockOpenAIResponse(incompleteItinerary));

      const intent = buildTripIntentResponse({ nights: 5, people: 3 });
      const result = await service.generateItinerary(intent);

      expect(result.destination).toBe('Bali');
      // Should fall back to intent values
      expect(result.duration).toEqual({ nights: 5, days: 6 });
      expect(result.travelers).toBe(3);
      expect(Array.isArray(result.highlights)).toBe(true);
      expect(Array.isArray(result.trip_type)).toBe(true);
    });

    it('should throw ValidationError when destination is missing from intent', async () => {
      const intent = buildTripIntentResponse({ destination: null });

      await expect(service.generateItinerary(intent))
        .rejects.toThrow(/destination.*required/i);
    });

    it('should throw ValidationError when AI returns unparseable JSON', async () => {
      fetchSpy.mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            choices: [{ message: { content: 'not valid json' } }],
          }),
          { status: 200 },
        ),
      );

      const intent = buildTripIntentResponse();
      await expect(service.generateItinerary(intent))
        .rejects.toThrow(/failed to generate/i);
    });
  });

  // ─── enrichContent ───────────────────────────────────────────────────────

  describe('enrichContent', () => {
    it('should return ContentEnrichment with all required fields', async () => {
      const mockEnrichment = buildContentEnrichmentResponse();
      fetchSpy.mockResolvedValueOnce(mockOpenAIResponse(mockEnrichment));

      const result = await service.enrichContent('Bali');

      expect(result.destination).toBe('Bali');
      expect(typeof result.description).toBe('string');
      expect(Array.isArray(result.highlights)).toBe(true);
      expect(typeof result.best_time_to_visit).toBe('string');
      expect(Array.isArray(result.image_urls)).toBe(true);
      expect(Array.isArray(result.local_tips)).toBe(true);
    });

    it('should throw ValidationError for empty destination', async () => {
      await expect(service.enrichContent(''))
        .rejects.toThrow(/required/i);
    });

    it('should handle incomplete AI response with defaults', async () => {
      const partial = { destination: 'Bali' };
      fetchSpy.mockResolvedValueOnce(mockOpenAIResponse(partial));

      const result = await service.enrichContent('Bali');

      expect(result.destination).toBe('Bali');
      expect(result.description).toBe('');
      expect(result.highlights).toEqual([]);
      expect(result.image_urls).toEqual([]);
      expect(result.local_tips).toEqual([]);
    });
  });

  // ─── getRecommendations ──────────────────────────────────────────────────

  describe('getRecommendations', () => {
    it('should return an array of Recommendation objects', async () => {
      const mockRecs = buildRecommendationsResponse();
      fetchSpy.mockResolvedValueOnce(mockOpenAIResponse(mockRecs));

      const preferences: UserPreferences = {
        travel_style: ['beach', 'luxury'],
        budget_range: { min: 2000, max: 5000, currency: 'USD' },
        interests: ['snorkeling', 'spa'],
        past_destinations: ['Thailand'],
      };

      const result = await service.getRecommendations(preferences);

      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBeGreaterThan(0);

      const rec = result[0];
      expect(rec).toHaveProperty('destination');
      expect(rec).toHaveProperty('reason');
      expect(rec).toHaveProperty('estimated_budget');
      expect(rec).toHaveProperty('trip_type');
      expect(rec).toHaveProperty('image_url');
    });

    it('should throw ValidationError when preferences are not provided', async () => {
      await expect(service.getRecommendations(null as unknown as UserPreferences))
        .rejects.toThrow(/required/i);
    });
  });

  // ─── AI is assistive only (Req 11.3, 11.4) ──────────────────────────────

  describe('AI is assistive only — no pricing, availability, or booking', () => {
    it('should NOT expose any method for pricing decisions', () => {
      const serviceKeys = Object.keys(service);

      // The service should only have these four assistive methods
      expect(serviceKeys).toContain('parseIntent');
      expect(serviceKeys).toContain('generateItinerary');
      expect(serviceKeys).toContain('enrichContent');
      expect(serviceKeys).toContain('getRecommendations');

      // Should NOT have methods for pricing, availability, or booking
      const forbiddenPatterns = [
        /price/i, /pricing/i, /availability/i, /booking/i,
        /confirm/i, /payment/i, /checkout/i, /reserve/i,
      ];

      for (const key of serviceKeys) {
        for (const pattern of forbiddenPatterns) {
          expect(key).not.toMatch(pattern);
        }
      }
    });

    it('should only have exactly 4 methods: parseIntent, generateItinerary, enrichContent, getRecommendations', () => {
      const serviceKeys = Object.keys(service);
      expect(serviceKeys).toHaveLength(4);
      expect(new Set(serviceKeys)).toEqual(
        new Set(['parseIntent', 'generateItinerary', 'enrichContent', 'getRecommendations']),
      );
    });

    it('should send system prompts that instruct AI to be assistive only', async () => {
      const mockIntent = buildTripIntentResponse();
      fetchSpy.mockResolvedValueOnce(mockOpenAIResponse(mockIntent));

      await service.parseIntent('Plan a trip to Bali', []);

      const requestBody = JSON.parse((fetchSpy.mock.calls[0][1] as RequestInit).body as string);
      const systemMessage = requestBody.messages.find((m: { role: string }) => m.role === 'system');

      expect(systemMessage).toBeDefined();
      expect(systemMessage.content).toMatch(/assistive only/i);
      expect(systemMessage.content).toMatch(/never/i);
    });

    it('should include assistive-only instruction in itinerary generation prompt', async () => {
      const mockItinerary = buildItineraryResponse();
      fetchSpy.mockResolvedValueOnce(mockOpenAIResponse(mockItinerary));

      const intent = buildTripIntentResponse();
      await service.generateItinerary(intent);

      const requestBody = JSON.parse((fetchSpy.mock.calls[0][1] as RequestInit).body as string);
      const systemMessage = requestBody.messages.find((m: { role: string }) => m.role === 'system');

      expect(systemMessage.content).toMatch(/assistive only/i);
      expect(systemMessage.content).toMatch(/not a binding price/i);
    });

    it('should include assistive-only instruction in content enrichment prompt', async () => {
      const mockEnrichment = buildContentEnrichmentResponse();
      fetchSpy.mockResolvedValueOnce(mockOpenAIResponse(mockEnrichment));

      await service.enrichContent('Bali');

      const requestBody = JSON.parse((fetchSpy.mock.calls[0][1] as RequestInit).body as string);
      const systemMessage = requestBody.messages.find((m: { role: string }) => m.role === 'system');

      expect(systemMessage.content).toMatch(/assistive only/i);
      expect(systemMessage.content).toMatch(/not pricing or availability/i);
    });

    it('should include assistive-only instruction in recommendations prompt', async () => {
      const mockRecs = buildRecommendationsResponse();
      fetchSpy.mockResolvedValueOnce(mockOpenAIResponse(mockRecs));

      const preferences: UserPreferences = {
        travel_style: ['adventure'],
        budget_range: { min: 1000, max: 3000, currency: 'USD' },
        interests: ['hiking'],
        past_destinations: [],
      };

      await service.getRecommendations(preferences);

      const requestBody = JSON.parse((fetchSpy.mock.calls[0][1] as RequestInit).body as string);
      const systemMessage = requestBody.messages.find((m: { role: string }) => m.role === 'system');

      expect(systemMessage.content).toMatch(/assistive only/i);
      expect(systemMessage.content).toMatch(/not binding prices/i);
    });
  });

  // ─── AI provider configuration ──────────────────────────────────────────

  describe('AI provider configuration', () => {
    it('should throw ValidationError when API key is not configured', async () => {
      vi.stubEnv('OPENAI_API_KEY', '');

      const unconfiguredService = createAIGatewayService();

      await expect(unconfiguredService.parseIntent('Plan a trip', []))
        .rejects.toThrow(/not configured/i);
    });

    it('should call the OpenAI endpoint when provider is openai', async () => {
      const mockIntent = buildTripIntentResponse();
      fetchSpy.mockResolvedValueOnce(mockOpenAIResponse(mockIntent));

      await service.parseIntent('Plan a trip to Bali', []);

      expect(fetchSpy).toHaveBeenCalledTimes(1);
      const url = fetchSpy.mock.calls[0][0] as string;
      expect(url).toContain('openai.com');
      expect(url).toContain('/chat/completions');
    });

    it('should call the Anthropic endpoint when provider is anthropic', async () => {
      vi.stubEnv('AI_PROVIDER', 'anthropic');
      vi.stubEnv('ANTHROPIC_API_KEY', 'sk-ant-test-key');

      const anthropicService = createAIGatewayService();
      const mockIntent = buildTripIntentResponse();

      fetchSpy.mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            content: [{ type: 'text', text: JSON.stringify(mockIntent) }],
          }),
          { status: 200 },
        ),
      );

      await anthropicService.parseIntent('Plan a trip to Bali', []);

      expect(fetchSpy).toHaveBeenCalledTimes(1);
      const url = fetchSpy.mock.calls[0][0] as string;
      expect(url).toContain('anthropic.com');
      expect(url).toContain('/messages');
    });
  });
});
