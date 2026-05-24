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
import { TOOL_DEFINITIONS } from './tool-definitions.js';
import { UNIFIED_SYSTEM_PROMPT } from './system-prompt.js';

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

// Tool definitions and system prompt are imported from separate files.
// tool-definitions.ts — all tool definitions for AI function calling
// system-prompt.ts — the UNIFIED_SYSTEM_PROMPT string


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
