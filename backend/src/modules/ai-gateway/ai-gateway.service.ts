/**
 * AI Gateway Service — Intent parsing, itinerary generation, content enrichment, recommendations.
 *
 * Implements the AIGatewayService interface from the design document.
 *
 * Key behaviors:
 * - AI is assistive only — never used for pricing, availability, or booking confirmation
 * - Calls AI provider (OpenAI/Anthropic) for natural language understanding
 * - Extracts structured TripIntent from user messages
 * - Generates day-by-day itineraries with activities and highlights
 * - Enriches destination content with descriptions and images
 * - Provides personalized recommendations based on preferences
 */

import { createLogger, ValidationError, withRetryOrThrow, RETRY_EXTERNAL_API, isHttpRetryable } from '../../infra/index.js';

const logger = createLogger('ai-gateway-service');

// ─── Types ───────────────────────────────────────────────────────────────────

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface TripIntent {
  destination: string | null;
  dates: { start: string; end: string } | null;
  nights: number | null;
  people: number | null;
  budget: { min: number; max: number; currency: string } | null;
  preferences: string[];
  travel_style: string[];
}

export interface Activity {
  name: string;
  description: string;
  duration_hours: number;
  category: string;
}

export interface ItineraryDay {
  day_number: number;
  title: string;
  description: string;
  activities: Activity[];
  image_url: string;
}

export interface Itinerary {
  destination: string;
  duration: { nights: number; days: number };
  travelers: number;
  highlights: string[];
  estimated_budget: number;
  trip_type: string[];
  days: ItineraryDay[];
}

export interface ContentEnrichment {
  destination: string;
  description: string;
  highlights: string[];
  best_time_to_visit: string;
  image_urls: string[];
  local_tips: string[];
}

export interface UserPreferences {
  travel_style: string[];
  budget_range: { min: number; max: number; currency: string };
  interests: string[];
  past_destinations: string[];
}

export interface Recommendation {
  destination: string;
  reason: string;
  estimated_budget: number;
  trip_type: string[];
  image_url: string;
}

export interface AIGatewayService {
  parseIntent(message: string, conversationHistory: ChatMessage[]): Promise<TripIntent>;
  generateItinerary(intent: TripIntent): Promise<Itinerary>;
  enrichContent(destination: string): Promise<ContentEnrichment>;
  getRecommendations(preferences: UserPreferences): Promise<Recommendation[]>;
}

// ─── AI Provider Configuration ───────────────────────────────────────────────

interface AIProviderConfig {
  apiKey: string;
  model: string;
  baseUrl: string;
  provider: 'openai' | 'anthropic';
}

function getAIConfig(): AIProviderConfig {
  const provider = (process.env.AI_PROVIDER || 'openai') as 'openai' | 'anthropic';

  if (provider === 'anthropic') {
    return {
      apiKey: process.env.ANTHROPIC_API_KEY || '',
      model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-20250514',
      baseUrl: process.env.ANTHROPIC_BASE_URL || 'https://api.anthropic.com/v1',
      provider: 'anthropic',
    };
  }

  return {
    apiKey: process.env.OPENAI_API_KEY || '',
    model: process.env.OPENAI_MODEL || 'gpt-4o',
    baseUrl: process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1',
    provider: 'openai',
  };
}

// ─── AI Provider Call ────────────────────────────────────────────────────────

async function callAI(
  systemPrompt: string,
  userMessage: string,
  conversationHistory: ChatMessage[] = [],
): Promise<string> {
  const config = getAIConfig();

  if (!config.apiKey) {
    logger.warn('AI provider API key not configured, returning mock response');
    throw new ValidationError('AI provider is not configured. Set AI_PROVIDER and the corresponding API key.');
  }

  const messages = [
    { role: 'system' as const, content: systemPrompt },
    ...conversationHistory.map((msg) => ({ role: msg.role, content: msg.content })),
    { role: 'user' as const, content: userMessage },
  ];

  return withRetryOrThrow(
    async () => {
      try {
        if (config.provider === 'anthropic') {
          return await callAnthropic(config, systemPrompt, messages.slice(1));
        }
        return await callOpenAI(config, messages);
      } catch (error) {
        logger.error('AI provider call failed', {
          provider: config.provider,
          error: (error as Error).message,
        });
        throw error;
      }
    },
    {
      ...RETRY_EXTERNAL_API,
      operationName: `ai-${config.provider}`,
      isRetryable: isHttpRetryable,
    },
  );
}

async function callOpenAI(
  config: AIProviderConfig,
  messages: { role: string; content: string }[],
): Promise<string> {
  const response = await fetch(`${config.baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      model: config.model,
      messages,
      temperature: 0.7,
      response_format: { type: 'json_object' },
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`OpenAI API error (${response.status}): ${errorBody}`);
  }

  const data = await response.json() as {
    choices: { message: { content: string } }[];
  };

  return data.choices[0]?.message?.content || '';
}

async function callAnthropic(
  config: AIProviderConfig,
  systemPrompt: string,
  messages: { role: string; content: string }[],
): Promise<string> {
  const response = await fetch(`${config.baseUrl}/messages`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': config.apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: config.model,
      max_tokens: 4096,
      system: systemPrompt,
      messages: messages.map((msg) => ({
        role: msg.role === 'system' ? 'user' : msg.role,
        content: msg.content,
      })),
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`Anthropic API error (${response.status}): ${errorBody}`);
  }

  const data = await response.json() as {
    content: { type: string; text: string }[];
  };

  return data.content[0]?.text || '';
}

// ─── System Prompts ──────────────────────────────────────────────────────────

const INTENT_PARSING_PROMPT = `You are a travel intent parser for Tripora, an AI travel planning platform.
Extract structured trip intent from the user's message. Return a JSON object with these fields:
- destination: string or null (the travel destination mentioned)
- dates: { start: string, end: string } or null (ISO 8601 date strings if mentioned)
- nights: number or null (number of nights)
- people: number or null (number of travelers)
- budget: { min: number, max: number, currency: string } or null (budget range if mentioned)
- preferences: string[] (list of preferences like "beach", "adventure", "luxury", "family-friendly")
- travel_style: string[] (list of travel styles like "relaxation", "adventure", "cultural", "romantic")

IMPORTANT: You are assistive only. Never make pricing decisions, check availability, or confirm bookings.
Only extract intent from the user's natural language message.

Return ONLY valid JSON, no additional text.`;

const ITINERARY_GENERATION_PROMPT = `You are an itinerary generator for Tripora, an AI travel planning platform.
Generate a detailed day-by-day travel itinerary based on the trip intent provided.

Return a JSON object with these fields:
- destination: string (the destination)
- duration: { nights: number, days: number }
- travelers: number
- highlights: string[] (top 3-5 trip highlights)
- estimated_budget: number (estimated total budget in the intent's currency)
- trip_type: string[] (e.g., ["adventure", "cultural"])
- days: array of day objects, each with:
  - day_number: number
  - title: string (e.g., "Arrival & Beach Exploration")
  - description: string (brief day overview)
  - activities: array of { name: string, description: string, duration_hours: number, category: string }
  - image_url: string (a placeholder URL like "https://images.tripora.com/destinations/{destination}/day-{n}.jpg")

IMPORTANT: You are assistive only. The estimated_budget is a rough guide, not a binding price.
Never confirm bookings or check real-time availability.

Return ONLY valid JSON, no additional text.`;

const CONTENT_ENRICHMENT_PROMPT = `You are a content enrichment service for Tripora, an AI travel planning platform.
Provide rich content about the given destination.

Return a JSON object with these fields:
- destination: string
- description: string (2-3 paragraph description of the destination)
- highlights: string[] (top 5-8 things to do/see)
- best_time_to_visit: string (e.g., "November to March for dry season")
- image_urls: string[] (placeholder URLs like "https://images.tripora.com/destinations/{destination}/{n}.jpg")
- local_tips: string[] (3-5 local tips for travelers)

IMPORTANT: You are assistive only. This is informational content, not pricing or availability data.

Return ONLY valid JSON, no additional text.`;

const RECOMMENDATIONS_PROMPT = `You are a travel recommendation engine for Tripora, an AI travel planning platform.
Based on the user's preferences, suggest personalized travel destinations.

Return a JSON array of recommendation objects, each with:
- destination: string
- reason: string (why this destination matches their preferences)
- estimated_budget: number (rough estimate, not a binding price)
- trip_type: string[] (e.g., ["beach", "luxury"])
- image_url: string (placeholder URL like "https://images.tripora.com/destinations/{destination}/cover.jpg")

Provide 3-5 recommendations. IMPORTANT: You are assistive only. Estimated budgets are rough guides, not binding prices.

Return ONLY valid JSON, no additional text.`;

// ─── Service Implementation ──────────────────────────────────────────────────

export function createAIGatewayService(): AIGatewayService {
  return {
    /**
     * Parse user intent from a chat message.
     * Extracts structured TripIntent (destination, dates, nights, people, budget, preferences, travel_style).
     */
    async parseIntent(message: string, conversationHistory: ChatMessage[]): Promise<TripIntent> {
      if (!message || message.trim().length === 0) {
        throw new ValidationError('Message is required for intent parsing');
      }

      logger.info('Parsing intent from message', { messageLength: message.length });

      const response = await callAI(INTENT_PARSING_PROMPT, message, conversationHistory);

      try {
        const parsed = JSON.parse(response) as TripIntent;

        // Ensure arrays are always present
        const intent: TripIntent = {
          destination: parsed.destination || null,
          dates: parsed.dates || null,
          nights: parsed.nights || null,
          people: parsed.people || null,
          budget: parsed.budget || null,
          preferences: Array.isArray(parsed.preferences) ? parsed.preferences : [],
          travel_style: Array.isArray(parsed.travel_style) ? parsed.travel_style : [],
        };

        logger.info('Intent parsed successfully', {
          destination: intent.destination,
          hasDate: !!intent.dates,
          hasBudget: !!intent.budget,
        });

        return intent;
      } catch (parseError) {
        logger.error('Failed to parse AI response as TripIntent', {
          response: response.substring(0, 200),
          error: (parseError as Error).message,
        });
        throw new ValidationError('Failed to parse trip intent from AI response');
      }
    },

    /**
     * Generate a structured itinerary from a TripIntent.
     * Produces day-by-day activities, highlights, estimated budget, and trip type.
     */
    async generateItinerary(intent: TripIntent): Promise<Itinerary> {
      if (!intent.destination) {
        throw new ValidationError('Destination is required to generate an itinerary');
      }

      logger.info('Generating itinerary', {
        destination: intent.destination,
        nights: intent.nights,
        people: intent.people,
      });

      const intentDescription = JSON.stringify(intent);
      const response = await callAI(
        ITINERARY_GENERATION_PROMPT,
        `Generate an itinerary for this trip intent: ${intentDescription}`,
      );

      try {
        const parsed = JSON.parse(response) as Itinerary;

        // Validate required fields
        const itinerary: Itinerary = {
          destination: parsed.destination || intent.destination,
          duration: parsed.duration || {
            nights: intent.nights || 3,
            days: (intent.nights || 3) + 1,
          },
          travelers: parsed.travelers || intent.people || 2,
          highlights: Array.isArray(parsed.highlights) ? parsed.highlights : [],
          estimated_budget: parsed.estimated_budget || 0,
          trip_type: Array.isArray(parsed.trip_type) ? parsed.trip_type : intent.travel_style,
          days: Array.isArray(parsed.days) ? parsed.days.map((day, idx) => ({
            day_number: day.day_number || idx + 1,
            title: day.title || `Day ${idx + 1}`,
            description: day.description || '',
            activities: Array.isArray(day.activities) ? day.activities : [],
            image_url: day.image_url || `https://images.tripora.com/destinations/${intent.destination}/day-${idx + 1}.jpg`,
          })) : [],
        };

        logger.info('Itinerary generated successfully', {
          destination: itinerary.destination,
          days: itinerary.days.length,
          estimated_budget: itinerary.estimated_budget,
        });

        return itinerary;
      } catch (parseError) {
        logger.error('Failed to parse AI response as Itinerary', {
          response: response.substring(0, 200),
          error: (parseError as Error).message,
        });
        throw new ValidationError('Failed to generate itinerary from AI response');
      }
    },

    /**
     * Enrich content for a destination with descriptions, highlights, and images.
     */
    async enrichContent(destination: string): Promise<ContentEnrichment> {
      if (!destination || destination.trim().length === 0) {
        throw new ValidationError('Destination is required for content enrichment');
      }

      logger.info('Enriching content for destination', { destination });

      const response = await callAI(
        CONTENT_ENRICHMENT_PROMPT,
        `Provide rich content about: ${destination}`,
      );

      try {
        const parsed = JSON.parse(response) as ContentEnrichment;

        const enrichment: ContentEnrichment = {
          destination: parsed.destination || destination,
          description: parsed.description || '',
          highlights: Array.isArray(parsed.highlights) ? parsed.highlights : [],
          best_time_to_visit: parsed.best_time_to_visit || '',
          image_urls: Array.isArray(parsed.image_urls) ? parsed.image_urls : [],
          local_tips: Array.isArray(parsed.local_tips) ? parsed.local_tips : [],
        };

        logger.info('Content enriched successfully', {
          destination: enrichment.destination,
          highlightCount: enrichment.highlights.length,
        });

        return enrichment;
      } catch (parseError) {
        logger.error('Failed to parse AI response as ContentEnrichment', {
          response: response.substring(0, 200),
          error: (parseError as Error).message,
        });
        throw new ValidationError('Failed to enrich content from AI response');
      }
    },

    /**
     * Get personalized travel recommendations based on user preferences.
     */
    async getRecommendations(preferences: UserPreferences): Promise<Recommendation[]> {
      if (!preferences) {
        throw new ValidationError('Preferences are required for recommendations');
      }

      logger.info('Getting recommendations', {
        interests: preferences.interests?.length || 0,
        travelStyle: preferences.travel_style?.length || 0,
      });

      const preferencesDescription = JSON.stringify(preferences);
      const response = await callAI(
        RECOMMENDATIONS_PROMPT,
        `Provide travel recommendations for these preferences: ${preferencesDescription}`,
      );

      try {
        const parsed = JSON.parse(response) as Recommendation[];

        const recommendations: Recommendation[] = (Array.isArray(parsed) ? parsed : []).map((rec) => ({
          destination: rec.destination || '',
          reason: rec.reason || '',
          estimated_budget: rec.estimated_budget || 0,
          trip_type: Array.isArray(rec.trip_type) ? rec.trip_type : [],
          image_url: rec.image_url || `https://images.tripora.com/destinations/${rec.destination}/cover.jpg`,
        }));

        logger.info('Recommendations generated', {
          count: recommendations.length,
        });

        return recommendations;
      } catch (parseError) {
        logger.error('Failed to parse AI response as Recommendations', {
          response: response.substring(0, 200),
          error: (parseError as Error).message,
        });
        throw new ValidationError('Failed to generate recommendations from AI response');
      }
    },
  };
}
