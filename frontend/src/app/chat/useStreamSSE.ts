"use client";

/**
 * useStreamSSE — SSE streaming connection for AI chat.
 *
 * Manages:
 * - Connection to POST /ai/stream with SSE parsing
 * - Streaming abort via AbortController
 * - Error state
 * - Text delta, tool call, and suggestion extraction from SSE events
 */

import { useState, useRef, useCallback } from "react";
import { getAuthHeaders } from "../lib/utils";
import type { ToolCallData, StreamEvent, ChatMessage } from "@/types/chat";

export interface SSEStreamCallbacks {
  onTextDelta: (text: string) => void;
  onToolCall: (tc: ToolCallData) => void;
  onToolResult: (result: StreamEvent & { type: "tool_result" }) => void;
  onSuggestions: (suggestions: string[]) => void;
  onError: (message: string) => void;
  onDone: () => void;
}

export interface UseStreamSSEReturn {
  isStreaming: boolean;
  error: string | null;
  sendMessage: (
    fullContent: string,
    conversationHistory: { role: string; content: string }[],
    callbacks: SSEStreamCallbacks,
    options?: { conversationId?: string; assistantId?: string },
  ) => Promise<void>;
  stopStreaming: () => void;
  clearError: () => void;
}

export function useStreamSSE(apiBaseUrl: string): UseStreamSSEReturn {
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const currentAssistantIdRef = useRef<string>("");

  const stopStreaming = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsStreaming(false);
  }, []);

  const clearError = useCallback(() => setError(null), []);

  const sendMessage = useCallback(
    async (
      fullContent: string,
      conversationHistory: { role: string; content: string }[],
      callbacks: SSEStreamCallbacks,
    ): Promise<void> => {
      setError(null);
      setIsStreaming(true);

      const abortController = new AbortController();
      abortControllerRef.current = abortController;

      try {
        const response = await fetch(`${apiBaseUrl}/ai/stream`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...getAuthHeaders(),
          },
          body: JSON.stringify({
            message: fullContent,
            conversation_history: conversationHistory,
          }),
          signal: abortController.signal,
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(
            (errorData as { message?: string }).message ||
              `Request failed with status ${response.status}`,
          );
        }

        const reader = response.body?.getReader();
        if (!reader) throw new Error("No response body");

        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() || "";

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed || !trimmed.startsWith("data: ")) continue;
            const data = trimmed.slice(6);

            try {
              const event: StreamEvent = JSON.parse(data);

              switch (event.type) {
                case "text_delta":
                  callbacks.onTextDelta((event.data as { text: string }).text);
                  break;

                case "tool_call":
                  callbacks.onToolCall(event.data as ToolCallData);
                  break;

                case "tool_result":
                  callbacks.onToolResult(event as StreamEvent & { type: "tool_result" });
                  break;

                case "suggestions":
                  callbacks.onSuggestions(event.data as string[]);
                  break;

                case "error":
                  callbacks.onError((event.data as { message: string }).message);
                  break;

                case "done":
                  callbacks.onDone();
                  break;
              }
            } catch {
              // Skip malformed JSON
            }
          }
        }
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          const errorMessage =
            err instanceof Error
              ? err.message
              : "Something went wrong. Please try again.";
          setError(errorMessage);
          callbacks.onError(errorMessage);
        }
      } finally {
        setIsStreaming(false);
        abortControllerRef.current = null;
      }
    },
    [apiBaseUrl],
  );

  return {
    isStreaming,
    error,
    sendMessage,
    stopStreaming,
    clearError,
  };
}
