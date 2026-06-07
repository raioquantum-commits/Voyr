/** Shared chat message types — used by conversation, AI gateway, and context builder. */

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface StoredToolCall {
  id?: string;
  name: string;
  arguments?: Record<string, unknown>;
}
