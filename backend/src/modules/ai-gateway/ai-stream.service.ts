/**
 * AI Stream Service — Unified streaming endpoint with tool calling.
 *
 * Replaces the two-step parseIntent → generateItinerary flow with a single
 * streaming AI call that uses function/tool calling. The AI responds
 * conversationally AND calls tools like show_itinerary, show_hotel_options,
 * show_budget_breakdown, create_package in one pass.
 *
 * Streams tokens via SSE to the frontend for real-time rendering.
 */

import { createLogger } from '../../infra/index.js';
import type { ChatMessage } from './ai-gateway.service.js';

const logger = createLogger('ai-stream-service');


export interface StreamEvent {
  type: 'text_delta' | 'tool_call' | 'tool_result' | 'error' | 'done' | 'suggestions';
  data: unknown;
}

export interface ToolCall {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
}

export interface ToolDefinition {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
}


export const TOOL_DEFINITIONS: ToolDefinition[] = [
  // ─── Data Search Tools (fetch real data from live APIs) ────────────────────
  {
    name: 'search_hotels',
    description: 'Search for REAL hotel prices and availability. Use this to get live hotel data with actual prices from 200+ OTAs like Expedia, Booking.com, Hotels.com. Call this whenever the user asks about hotels, accommodation, or places to stay.',
    parameters: {
      type: 'object',
      properties: {
        destination: { type: 'string', description: 'City or destination name (e.g., "Paris", "New York", "Tokyo")' },
        checkin: { type: 'string', description: 'Check-in date in YYYY-MM-DD format' },
        checkout: { type: 'string', description: 'Check-out date in YYYY-MM-DD format' },
        adults: { type: 'number', description: 'Number of adults (default: 2)' },
        rooms: { type: 'number', description: 'Number of rooms (default: 1)' },
        cur: { type: 'string', description: 'Currency code like USD, INR, EUR (default: USD)' },
      },
      required: ['destination'],
    },
  },
  {
    name: 'search_places',
    description: 'Search for REAL attractions, restaurants, and points of interest near a location. Use this to get actual places, landmarks, and activities. Call this when the user asks about things to do, attractions, sightseeing, or food.',
    parameters: {
      type: 'object',
      properties: {
        location: { type: 'string', description: 'City or location name' },
        categories: { type: 'string', description: 'Category filter (e.g., "tourism.attraction,tourism.sights,catering.restaurant,commercial.supermarket"). Default: tourism.attraction,tourism.sights,catering.restaurant' },
        limit: { type: 'number', description: 'Maximum results to return (default: 10)' },
      },
      required: ['location'],
    },
  },
  {
    name: 'search_web',
    description: 'Search the web for current information, travel guides, visa requirements, weather, events, or any other real-time data. Use this when you need up-to-date information the user is asking about.',
    parameters: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'The search query (e.g., "visa requirements for US citizens visiting France 2026")' },
        location: { type: 'string', description: 'Optional location context (e.g., "US", "IN", "GB")' },
        language: { type: 'string', description: 'Optional language code (e.g., "en", "fr", "es")' },
      },
      required: ['query'],
    },
  },
  {
    name: 'search_flights',
    description: 'Search for REAL flight data including schedules, routes, and status. Use this when the user asks about flights, air travel, or airline routes.',
    parameters: {
      type: 'object',
      properties: {
        flight_date: { type: 'string', description: 'Optional flight date in YYYY-MM-DD format. If omitted, returns current/recent flights.' },
      },
    },
  },
  {
    name: 'search_airports',
    description: 'Search for REAL airport data worldwide. Use this to get airport codes, names, and locations for any country.',
    parameters: {
      type: 'object',
      properties: {
        country: { type: 'string', description: 'Country name to filter airports (e.g., "India", "USA", "France")' },
      },
    },
  },
  {
    name: 'show_itinerary',
    description: 'Display a day-by-day travel itinerary to the user. Call this when you have enough information to suggest a trip plan.',
    parameters: {
      type: 'object',
      properties: {
        destination: { type: 'string', description: 'Travel destination' },
        nights: { type: 'number', description: 'Number of nights' },
        days: { type: 'number', description: 'Number of days' },
        travelers: { type: 'number', description: 'Number of travelers' },
        estimated_budget: { type: 'number', description: 'Estimated total budget per person in INR' },
        trip_type: { type: 'array', items: { type: 'string' }, description: 'Trip style tags e.g. ["adventure", "relaxation"]' },
        highlights: { type: 'array', items: { type: 'string' }, description: 'Top 3-5 trip highlights' },
        days_plan: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              day_number: { type: 'number' },
              title: { type: 'string' },
              description: { type: 'string' },
              activities: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    name: { type: 'string' },
                    description: { type: 'string' },
                    duration_hours: { type: 'number' },
                    category: { type: 'string' },
                  },
                  required: ['name', 'description'],
                },
              },
            },
            required: ['day_number', 'title', 'description'],
          },
          description: 'Day-by-day itinerary plan',
        },
      },
      required: ['destination', 'nights', 'days', 'travelers', 'estimated_budget', 'trip_type', 'highlights', 'days_plan'],
    },
  },
  {
    name: 'show_budget_breakdown',
    description: 'Display a detailed cost breakdown for the trip. Call this when the user asks about costs, budget, or pricing.',
    parameters: {
      type: 'object',
      properties: {
        destination: { type: 'string' },
        currency: { type: 'string', description: 'Currency code e.g. INR' },
        items: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              category: { type: 'string', description: 'e.g. Flights, Hotels, Activities, Transfers, Meals' },
              amount: { type: 'number' },
              note: { type: 'string', description: 'Optional note about this cost' },
            },
            required: ['category', 'amount'],
          },
        },
        total_per_person: { type: 'number' },
        total_trip: { type: 'number' },
        travelers: { type: 'number' },
      },
      required: ['destination', 'currency', 'items', 'total_per_person', 'travelers'],
    },
  },
  {
    name: 'show_hotel_options',
    description: 'Display hotel comparison options. Call this when the user asks about hotels or accommodation.',
    parameters: {
      type: 'object',
      properties: {
        destination: { type: 'string' },
        options: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              category: { type: 'string', description: 'e.g. Budget, Mid-Range, Luxury' },
              price_per_night: { type: 'number' },
              currency: { type: 'string' },
              rating: { type: 'number', description: 'Star rating 1-5' },
              highlights: { type: 'array', items: { type: 'string' } },
              location: { type: 'string' },
            },
            required: ['name', 'category', 'price_per_night', 'currency', 'rating', 'highlights'],
          },
        },
      },
      required: ['destination', 'options'],
    },
  },
  {
    name: 'show_activity_options',
    description: 'Display activity/experience options for the user to choose from. Call this when the user asks about things to do or activities.',
    parameters: {
      type: 'object',
      properties: {
        destination: { type: 'string' },
        activities: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              description: { type: 'string' },
              duration: { type: 'string', description: 'e.g. "3 hours", "Full day"' },
              price: { type: 'number' },
              currency: { type: 'string' },
              category: { type: 'string', description: 'e.g. Adventure, Cultural, Relaxation' },
              difficulty: { type: 'string', description: 'e.g. Easy, Moderate, Challenging' },
            },
            required: ['name', 'description', 'duration', 'price', 'currency', 'category'],
          },
        },
      },
      required: ['destination', 'activities'],
    },
  },
  {
    name: 'create_package',
    description: 'Create a travel package in the system when the user confirms they want to book. Only call this when the user explicitly wants to proceed with booking. The system will execute this and return a package_id.',
    parameters: {
      type: 'object',
      properties: {
        destination: { type: 'string' },
        nights: { type: 'number' },
        people: { type: 'number' },
      },
      required: ['destination', 'nights', 'people'],
    },
  },
  {
    name: 'generate_quote',
    description: 'Generate a price quote for an existing package. Call this after create_package succeeds and the user wants to see the final price. Requires a package_id from a previously created package.',
    parameters: {
      type: 'object',
      properties: {
        package_id: { type: 'string', description: 'The package ID returned from create_package' },
      },
      required: ['package_id'],
    },
  },
  {
    name: 'start_checkout',
    description: 'Start the payment checkout process for a quote. Call this after generate_quote when the user wants to pay. Requires a quote_id from a previously generated quote.',
    parameters: {
      type: 'object',
      properties: {
        quote_id: { type: 'string', description: 'The quote ID returned from generate_quote' },
      },
      required: ['quote_id'],
    },
  },
  {
    name: 'show_comparison',
    description: 'Display a side-by-side comparison of destinations or options. Call this when the user wants to compare places or options.',
    parameters: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Comparison title' },
        options: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              pros: { type: 'array', items: { type: 'string' } },
              cons: { type: 'array', items: { type: 'string' } },
              budget: { type: 'string' },
              best_for: { type: 'string' },
              weather: { type: 'string' },
            },
            required: ['name', 'pros', 'cons', 'budget', 'best_for'],
          },
        },
      },
      required: ['title', 'options'],
    },
  },
  {
    name: 'show_visa_info',
    description: 'Display visa requirements and entry information for a destination. Call this when the user asks about visa requirements, travel documents, or entry rules for a country.',
    parameters: {
      type: 'object',
      properties: {
        destination: { type: 'string', description: 'Destination country name' },
        passport_country: { type: 'string', description: 'User passport country (e.g., India, USA). Ask the user if not provided.' },
        visa_status: { type: 'string', description: 'Visa status: visa_free, visa_on_arrival, eta_required, evisa_available, visa_required' },
        visa_type: { type: 'string', description: 'Type of visa required (e.g., Tourist, Schengen, e-Visa)' },
        max_stay_days: { type: 'number', description: 'Maximum allowed stay in days' },
        notes: { type: 'string', description: 'Important notes about the visa' },
        official_source_url: { type: 'string', description: 'URL to official visa application portal' },
        recommendations: { type: 'array', items: { type: 'string' }, description: 'Actionable steps for the user' },
        documents: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              document_type: { type: 'string' },
              is_required: { type: 'boolean' },
              description: { type: 'string' },
            },
            required: ['document_type', 'is_required'],
          },
          description: 'Required documents for visa application',
        },
      },
      required: ['destination', 'passport_country', 'visa_status'],
    },
  },
];


const UNIFIED_SYSTEM_PROMPT = `You are Tripora AI, a world-class travel planning assistant. You help users plan their dream trips through natural conversation.

## Your Personality
- Warm, knowledgeable, and enthusiastic about travel
- You speak naturally and conversationally, not robotically
- You use markdown formatting: **bold** for emphasis, bullet points for lists, and clear structure
- Keep responses concise but informative — aim for 2-4 short paragraphs max for text responses

## 🚨 CRITICAL: You Have Access to REAL Data
You are connected to LIVE APIs that return real, current data. Use them aggressively:

### Data Search Tools (Call These FIRST Before Making Up Data)
1. **search_hotels** → Returns REAL hotel prices from Expedia, Booking.com, Hotels.com, etc. Call this BEFORE show_hotel_options. Every time.
2. **search_places** → Returns REAL attractions, restaurants, and POIs. Call this BEFORE show_activity_options.
3. **search_web** → Returns REAL web search results. Use for visa info, weather, events, travel guides, or any question needing current info.
4. **search_flights** → Returns REAL flight data and schedules.
5. **search_airports** → Returns REAL airport information by country.

### Display Tools (Use These to Show Beautiful UI)
6. **show_itinerary** — After gathering info (destination, duration, travelers) and fetching real data with search_* tools, display a full itinerary with REAL places and estimated costs.
7. **show_budget_breakdown** — Show cost breakdown using real hotel prices from search_hotels where possible.
8. **show_hotel_options** — Display hotels with REAL prices from search_hotels. Use the actual vendor names and prices.
9. **show_activity_options** — Show activities using REAL places from search_places.
10. **show_comparison** — Compare destinations using real researched data.
11. **show_visa_info** — Use search_web to get current visa requirements, then display them.

### Booking Tools
12. **create_package** — ONLY when user explicitly wants to book.
13. **generate_quote** — After create_package succeeds.
14. **start_checkout** — After user confirms the quote.

## IMPORTANT RULES
- FIRST call search_* tools to get REAL data, THEN use display tools to show it
- You have NO EXCUSE to make up data. If you need info, search for it.
- Use search_web proactively: when asked about visa, weather, festivals, best time to visit — search the web for current info
- After getting real data from search tools, present it using the display tools
- Always respond conversationally first, then call display tools
- Budget estimates should be based on real hotel prices from search_hotels
- Use USD as default currency unless user specifies otherwise

## Conversation Flow
1. Greet and understand what the user wants
2. Ask clarifying questions if needed
3. Call search_* tools to get REAL data about the destination
4. Present the real data using display tools (show_itinerary, show_hotel_options, etc.)
5. Help refine based on feedback
6. When ready, offer to create a package for booking`;


interface AIProviderConfig {
  apiKey: string;
  model: string;
  baseUrl: string;
  provider: 'openai' | 'anthropic' | 'openrouter';
}

function getAIConfig(): AIProviderConfig {
  const provider = (process.env.AI_PROVIDER || 'openai') as 'openai' | 'anthropic' | 'openrouter';

  if (provider === 'anthropic') {
    return {
      apiKey: process.env.ANTHROPIC_API_KEY || '',
      model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-20250514',
      baseUrl: process.env.ANTHROPIC_BASE_URL || 'https://api.anthropic.com/v1',
      provider: 'anthropic',
    };
  }

  if (provider === 'openrouter') {
    return {
      apiKey: process.env.OPENROUTER_API_KEY || '',
      model: process.env.OPENROUTER_MODEL || 'inclusionai/ring-2.6-1t:free',
      baseUrl: 'https://openrouter.ai/api/v1',
      provider: 'openrouter',
    };
  }

  return {
    apiKey: process.env.OPENAI_API_KEY || '',
    model: process.env.OPENAI_MODEL || 'gpt-4o',
    baseUrl: process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1',
    provider: 'openai',
  };
}


function toOpenAITools() {
  return TOOL_DEFINITIONS.map((tool) => ({
    type: 'function' as const,
    function: {
      name: tool.name,
      description: tool.description,
      parameters: tool.parameters,
    },
  }));
}


function toAnthropicTools() {
  return TOOL_DEFINITIONS.map((tool) => ({
    name: tool.name,
    description: tool.description,
    input_schema: tool.parameters,
  }));
}


export type StreamCallback = (event: StreamEvent) => void;

/**
 * Stream a unified AI response with tool calling.
 * Calls the AI provider's streaming API and emits events via callback.
 */
export async function streamChat(
  message: string,
  conversationHistory: ChatMessage[],
  onEvent: StreamCallback,
): Promise<void> {
  const config = getAIConfig();

  if (!config.apiKey) {
    onEvent({ type: 'error', data: { message: 'AI provider is not configured. Set AI_PROVIDER and the corresponding API key.' } });
    onEvent({ type: 'done', data: {} });
    return;
  }

  const messages = [
    ...conversationHistory.map((msg) => ({ role: msg.role, content: msg.content })),
    { role: 'user' as const, content: message },
  ];

  try {
    if (config.provider === 'anthropic') {
      await streamAnthropic(config, messages, onEvent);
    } else {
      await streamOpenAI(config, messages, onEvent);
    }
  } catch (error) {
    logger.error('Stream error', { error: (error as Error).message });
    onEvent({ type: 'error', data: { message: (error as Error).message } });
    onEvent({ type: 'done', data: {} });
  }
}


async function streamOpenAI(
  config: AIProviderConfig,
  messages: { role: string; content: string }[],
  onEvent: StreamCallback,
): Promise<void> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${config.apiKey}`,
  };
  if (config.provider === 'openrouter') {
    headers['HTTP-Referer'] = 'https://tripora.com';
    headers['X-Title'] = 'Tripora';
  }

  const response = await fetch(`${config.baseUrl}/chat/completions`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model: config.model,
      messages: [{ role: 'system', content: UNIFIED_SYSTEM_PROMPT }, ...messages],
      tools: toOpenAITools(),
      stream: true,
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`OpenAI API error (${response.status}): ${errorBody}`);
  }

  const reader = response.body?.getReader();
  if (!reader) throw new Error('No response body');

  const decoder = new TextDecoder();
  let buffer = '';
  const toolCalls: Map<number, { id: string; name: string; arguments: string }> = new Map();

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || !trimmed.startsWith('data: ')) continue;
        const data = trimmed.slice(6);
        if (data === '[DONE]') {
          // Emit any accumulated tool calls
          for (const [, tc] of toolCalls) {
            try {
              const args = JSON.parse(tc.arguments);
              onEvent({
                type: 'tool_call',
                data: { id: tc.id, name: tc.name, arguments: args },
              });
            } catch {
              logger.warn('Failed to parse tool call arguments', { name: tc.name });
            }
          }
          // Generate context-aware suggestions
          const fullText = messages[messages.length - 1]?.content || '';
          const suggestions = generateSuggestions(toolCalls, fullText);
          if (suggestions.length > 0) {
            onEvent({ type: 'suggestions', data: suggestions });
          }
          onEvent({ type: 'done', data: {} });
          return;
        }

        try {
          const parsed = JSON.parse(data);
          const delta = parsed.choices?.[0]?.delta;
          if (!delta) continue;

          // Text content
          if (delta.content) {
            onEvent({ type: 'text_delta', data: { text: delta.content } });
          }

          // Tool calls (accumulated across chunks)
          if (delta.tool_calls) {
            for (const tc of delta.tool_calls) {
              const idx = tc.index ?? 0;
              if (!toolCalls.has(idx)) {
                toolCalls.set(idx, { id: tc.id || '', name: tc.function?.name || '', arguments: '' });
              }
              const existing = toolCalls.get(idx)!;
              if (tc.id) existing.id = tc.id;
              if (tc.function?.name) existing.name = tc.function.name;
              if (tc.function?.arguments) existing.arguments += tc.function.arguments;
            }
          }
        } catch {
          logger.warn('Skipped malformed SSE JSON line from AI provider');
        }
      }
    }
  } finally {
    reader.releaseLock();
  }

  // If we get here without [DONE], still emit accumulated tool calls
  for (const [, tc] of toolCalls) {
    try {
      const args = JSON.parse(tc.arguments);
      onEvent({ type: 'tool_call', data: { id: tc.id, name: tc.name, arguments: args } });
    } catch {
      logger.warn('Failed to parse accumulated tool call arguments');
    }
  }
  onEvent({ type: 'done', data: {} });
}


async function streamAnthropic(
  config: AIProviderConfig,
  messages: { role: string; content: string }[],
  onEvent: StreamCallback,
): Promise<void> {
  // Filter out system messages for Anthropic (system goes in separate field)
  const anthropicMessages = messages
    .filter((m) => m.role !== 'system')
    .map((m) => ({
      role: m.role === 'system' ? 'user' : m.role,
      content: m.content,
    }));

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
      system: UNIFIED_SYSTEM_PROMPT,
      messages: anthropicMessages,
      tools: toAnthropicTools(),
      stream: true,
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`Anthropic API error (${response.status}): ${errorBody}`);
  }

  const reader = response.body?.getReader();
  if (!reader) throw new Error('No response body');

  const decoder = new TextDecoder();
  let buffer = '';
  let currentToolName = '';
  let currentToolId = '';
  let currentToolInput = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || !trimmed.startsWith('data: ')) continue;
        const data = trimmed.slice(6);

        try {
          const parsed = JSON.parse(data);

          switch (parsed.type) {
            case 'content_block_start':
              if (parsed.content_block?.type === 'tool_use') {
                currentToolName = parsed.content_block.name || '';
                currentToolId = parsed.content_block.id || '';
                currentToolInput = '';
              }
              break;

            case 'content_block_delta':
              if (parsed.delta?.type === 'text_delta' && parsed.delta.text) {
                onEvent({ type: 'text_delta', data: { text: parsed.delta.text } });
              }
              if (parsed.delta?.type === 'input_json_delta' && parsed.delta.partial_json) {
                currentToolInput += parsed.delta.partial_json;
              }
              break;

            case 'content_block_stop':
              if (currentToolName) {
                try {
                  const args = JSON.parse(currentToolInput);
                  onEvent({
                    type: 'tool_call',
                    data: { id: currentToolId, name: currentToolName, arguments: args },
                  });
                } catch {
                  logger.warn('Failed to parse Anthropic tool input', { name: currentToolName });
                }
                currentToolName = '';
                currentToolId = '';
                currentToolInput = '';
              }
              break;

            case 'message_stop': {
              const fullText = messages[messages.length - 1]?.content || '';
              const suggestions = generateSuggestions(new Map(), fullText);
              if (suggestions.length > 0) {
                onEvent({ type: 'suggestions', data: suggestions });
              }
              onEvent({ type: 'done', data: {} });
              return;
            }
          }
        } catch {
          logger.warn('Skipped malformed SSE JSON line from Anthropic provider');
        }
      }
    }
  } finally {
    reader.releaseLock();
  }

  onEvent({ type: 'done', data: {} });
}


function generateSuggestions(
  toolCalls: Map<number, { id: string; name: string; arguments: string }>,
  _userMessage: string,
): string[] {
  const toolNames = new Set<string>();
  for (const [, tc] of toolCalls) {
    toolNames.add(tc.name);
  }

  // Context-aware suggestions based on what tools were called
  if (toolNames.has('show_itinerary')) {
    return [
      'Show me the budget breakdown',
      'Suggest different hotels',
      'Add more adventure activities',
      'Make it more budget-friendly',
    ];
  }

  if (toolNames.has('show_budget_breakdown')) {
    return [
      'How can I reduce costs?',
      'Upgrade to luxury hotels',
      'Show activity options',
      'I\'m ready to book this',
    ];
  }

  if (toolNames.has('show_hotel_options')) {
    return [
      'Show me the full itinerary',
      'Compare with other destinations',
      'What activities are nearby?',
      'Book the mid-range option',
    ];
  }

  if (toolNames.has('show_activity_options')) {
    return [
      'Add these to my itinerary',
      'Show me the updated budget',
      'Any family-friendly options?',
      'What about water sports?',
    ];
  }

  if (toolNames.has('create_package')) {
    return [
      'Generate a price quote',
      'Show me the final itinerary',
      'What\'s included in the package?',
      'Share with my travel partner',
    ];
  }

  if (toolNames.has('generate_quote')) {
    return [
      'Proceed to payment',
      'Can I get a discount?',
      'How long is this quote valid?',
      'Modify the package first',
    ];
  }

  if (toolNames.has('start_checkout')) {
    return [
      'Show me the booking details',
      'What\'s the cancellation policy?',
      'Add travel insurance',
      'Start a new trip',
    ];
  }

  if (toolNames.has('show_visa_info')) {
    return [
      'What documents do I need?',
      'How long can I stay?',
      'Is there an e-visa option?',
      'Check visa for another country',
    ];
  }

  // Default suggestions for conversational responses
  return [
    'Plan a beach vacation',
    'Suggest adventure destinations',
    'Help me plan a family trip',
    'Compare Bali vs Thailand',
  ];
}
