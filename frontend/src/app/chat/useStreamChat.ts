"use client";

import { useState, useRef, useCallback, useEffect } from "react";

// ─── Types ───────────────────────────────────────────────────────────────────

export interface ToolCallData {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  toolCalls?: ToolCallData[];
  isStreaming?: boolean;
  imageUrl?: string;
}

export interface StreamEvent {
  type: "text_delta" | "tool_call" | "tool_result" | "error" | "done" | "suggestions";
  data: unknown;
}

export interface ToolResultData {
  tool_call_id: string;
  tool_name: string;
  success: boolean;
  data: Record<string, unknown>;
}

export interface ConversationListItem {
  id: string;
  title: string;
  destination: string | null;
  status: string;
  updated_at: string;
  last_message: string | null;
  message_count: number;
}

interface UseStreamChatOptions {
  apiBaseUrl?: string;
  conversationId?: string | null;
}

export interface BookingState {
  packageId: string | null;
  quoteId: string | null;
  finalAmount: number | null;
  validUntil: string | null;
  checkoutUrl: string | null;
  paymentId: string | null;
  status: "idle" | "package_created" | "quote_generated" | "checkout_ready" | "error";
  error: string | null;
}

interface UseStreamChatReturn {
  messages: ChatMessage[];
  isStreaming: boolean;
  error: string | null;
  suggestions: string[];
  conversations: ConversationListItem[];
  activeConversationId: string | null;
  bookingState: BookingState;
  sendMessage: (message: string, imageUrl?: string) => Promise<void>;
  stopStreaming: () => void;
  clearError: () => void;
  resetChat: () => void;
  loadConversation: (conversationId: string) => Promise<void>;
  refreshConversations: () => Promise<void>;
  startBooking: () => void;
  regenerateMessage: (messageId: string) => void;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatTime(date?: string): string {
  const d = date ? new Date(date) : new Date();
  return d.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

const WELCOME_MESSAGE: ChatMessage = {
  id: "welcome",
  role: "assistant",
  content:
    "Hi there! 👋\n\nI'm your **Tripora AI** travel assistant. Tell me about your dream trip — where you want to go, how long, your budget, what kind of experiences you're after — and I'll craft the perfect plan for you.\n\nOr just say hi and we'll figure it out together!",
  timestamp: formatTime(),
  toolCalls: [],
};

const DEFAULT_SUGGESTIONS = [
  "Plan a 5-night Bali trip for 2",
  "Suggest adventure destinations in Asia",
  "Help me plan a family trip to Europe",
  "Compare Bali vs Thailand vs Vietnam",
];

// ─── Hook ────────────────────────────────────────────────────────────────────

export function useStreamChat(options: UseStreamChatOptions = {}): UseStreamChatReturn {
  const { apiBaseUrl = process.env.NEXT_PUBLIC_API_URL || "/api" } = options;

  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<string[]>(DEFAULT_SUGGESTIONS);
  const [conversations, setConversations] = useState<ConversationListItem[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [bookingState, setBookingState] = useState<BookingState>({
    packageId: null,
    quoteId: null,
    finalAmount: null,
    validUntil: null,
    checkoutUrl: null,
    paymentId: null,
    status: "idle",
    error: null,
  });

  const abortControllerRef = useRef<AbortController | null>(null);
  const conversationHistoryRef = useRef<{ role: string; content: string }[]>([
    {
      role: "assistant",
      content:
        "Hi there! I'm your Tripora AI travel assistant. Tell me about your dream trip and I'll craft the perfect plan for you.",
    },
  ]);

  // ─── Conversation Persistence ────────────────────────────────────────────

  const refreshConversations = useCallback(async () => {
    try {
      const res = await fetch(`${apiBaseUrl}/conversations`, {
        headers: { "x-user-id": "demo-user" },
      });
      if (res.ok) {
        const data = await res.json();
        setConversations(data);
      }
    } catch {
      // Silently fail — conversations are optional enhancement
    }
  }, [apiBaseUrl]);

  // Load conversations on mount
  useEffect(() => {
    refreshConversations();
  }, [refreshConversations]);

  const ensureConversation = useCallback(async (): Promise<string> => {
    if (activeConversationId) return activeConversationId;

    try {
      const res = await fetch(`${apiBaseUrl}/conversations`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-id": "demo-user",
        },
        body: JSON.stringify({ title: "New Trip" }),
      });
      if (res.ok) {
        const data = await res.json();
        setActiveConversationId(data.id);
        return data.id;
      }
    } catch {
      // Fall through — persistence is best-effort
    }
    return "";
  }, [apiBaseUrl, activeConversationId]);

  const persistMessage = useCallback(
    async (
      conversationId: string,
      role: "user" | "assistant",
      content: string,
      toolCalls?: ToolCallData[],
    ) => {
      if (!conversationId) return;
      try {
        await fetch(`${apiBaseUrl}/conversations/${conversationId}/messages`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-user-id": "demo-user",
          },
          body: JSON.stringify({ role, content, tool_calls: toolCalls || [] }),
        });
      } catch {
        // Best-effort persistence
      }
    },
    [apiBaseUrl],
  );

  const loadConversation = useCallback(
    async (conversationId: string) => {
      try {
        const res = await fetch(`${apiBaseUrl}/conversations/${conversationId}/messages`, {
          headers: { "x-user-id": "demo-user" },
        });
        if (!res.ok) return;

        const dbMessages = await res.json();
        const loaded: ChatMessage[] = dbMessages.map(
          (m: { id: string; role: string; content: string; tool_calls: unknown[]; created_at: string }) => ({
            id: m.id,
            role: m.role as "user" | "assistant",
            content: m.content,
            timestamp: formatTime(m.created_at),
            toolCalls: (m.tool_calls || []) as ToolCallData[],
            isStreaming: false,
          }),
        );

        // Rebuild conversation history
        conversationHistoryRef.current = loaded.map((m) => ({
          role: m.role,
          content: m.content,
        }));

        setMessages(loaded.length > 0 ? loaded : [WELCOME_MESSAGE]);
        setActiveConversationId(conversationId);
        setSuggestions(DEFAULT_SUGGESTIONS);
        setError(null);
      } catch {
        setError("Failed to load conversation");
      }
    },
    [apiBaseUrl],
  );

  // ─── Streaming ───────────────────────────────────────────────────────────

  const stopStreaming = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsStreaming(false);
    setMessages((prev) =>
      prev.map((msg, idx) =>
        idx === prev.length - 1 && msg.role === "assistant"
          ? { ...msg, isStreaming: false }
          : msg,
      ),
    );
  }, []);

  const clearError = useCallback(() => setError(null), []);

  const resetChat = useCallback(() => {
    setMessages([WELCOME_MESSAGE]);
    conversationHistoryRef.current = [
      {
        role: "assistant",
        content:
          "Hi there! I'm your Tripora AI travel assistant. Tell me about your dream trip and I'll craft the perfect plan for you.",
      },
    ];
    setSuggestions(DEFAULT_SUGGESTIONS);
    setError(null);
    setIsStreaming(false);
    setActiveConversationId(null);
    setBookingState({
      packageId: null,
      quoteId: null,
      finalAmount: null,
      validUntil: null,
      checkoutUrl: null,
      paymentId: null,
      status: "idle",
      error: null,
    });
  }, []);

  const sendMessage = useCallback(
    async (message: string, imageUrl?: string) => {
      if (!message.trim() || isStreaming) return;

      setError(null);

      // Ensure we have a conversation for persistence
      const convId = await ensureConversation();

      // Build content with optional image reference
      let fullContent = message.trim();
      if (imageUrl) {
        fullContent = `[Image attached: ${imageUrl}]\n\n${fullContent}`;
      }

      // Add user message
      const userMsg: ChatMessage = {
        id: `user-${Date.now()}`,
        role: "user",
        content: message.trim(),
        timestamp: formatTime(),
        imageUrl,
      };
      setMessages((prev) => [...prev, userMsg]);
      conversationHistoryRef.current.push({ role: "user", content: fullContent });

      // Persist user message
      persistMessage(convId, "user", fullContent);

      // Create placeholder assistant message
      const assistantId = `ai-${Date.now()}`;
      const assistantMsg: ChatMessage = {
        id: assistantId,
        role: "assistant",
        content: "",
        timestamp: formatTime(),
        toolCalls: [],
        isStreaming: true,
      };
      setMessages((prev) => [...prev, assistantMsg]);

      setIsStreaming(true);
      setSuggestions([]);

      const abortController = new AbortController();
      abortControllerRef.current = abortController;

      try {
        const response = await fetch(`${apiBaseUrl}/ai/stream`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-user-id": "demo-user",
          },
          body: JSON.stringify({
            message: fullContent,
            conversation_history: conversationHistoryRef.current.slice(0, -1),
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
        let fullText = "";
        const toolCalls: ToolCallData[] = [];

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
                case "text_delta": {
                  const { text } = event.data as { text: string };
                  fullText += text;
                  setMessages((prev) =>
                    prev.map((msg) =>
                      msg.id === assistantId ? { ...msg, content: fullText } : msg,
                    ),
                  );
                  break;
                }

                case "tool_call": {
                  const tc = event.data as ToolCallData;
                  toolCalls.push(tc);
                  setMessages((prev) =>
                    prev.map((msg) =>
                      msg.id === assistantId
                        ? { ...msg, toolCalls: [...toolCalls] }
                        : msg,
                    ),
                  );
                  break;
                }

                case "tool_result": {
                  const result = event.data as ToolResultData;
                  if (result.success) {
                    switch (result.tool_name) {
                      case "create_package":
                        setBookingState((prev) => ({
                          ...prev,
                          packageId: result.data.package_id as string,
                          status: "package_created",
                          error: null,
                        }));
                        // Update the tool call with the real package_id
                        const pkgIdx = toolCalls.findIndex((tc) => tc.name === "create_package");
                        if (pkgIdx >= 0) {
                          toolCalls[pkgIdx] = {
                            ...toolCalls[pkgIdx],
                            arguments: {
                              ...toolCalls[pkgIdx].arguments,
                              package_id: result.data.package_id as string,
                            },
                          };
                          setMessages((prev) =>
                            prev.map((msg) =>
                              msg.id === assistantId
                                ? { ...msg, toolCalls: [...toolCalls] }
                                : msg,
                            ),
                          );
                        }
                        break;
                      case "generate_quote":
                        setBookingState((prev) => ({
                          ...prev,
                          quoteId: result.data.quote_id as string,
                          finalAmount: result.data.final_amount as number,
                          validUntil: result.data.valid_until as string,
                          status: "quote_generated",
                          error: null,
                        }));
                        break;
                      case "start_checkout":
                        setBookingState((prev) => ({
                          ...prev,
                          checkoutUrl: result.data.checkout_url as string,
                          paymentId: result.data.payment_id as string,
                          status: "checkout_ready",
                          error: null,
                        }));
                        break;
                    }
                  } else {
                    setBookingState((prev) => ({
                      ...prev,
                      status: "error",
                      error: result.data.error as string,
                    }));
                  }
                  break;
                }

                case "suggestions": {
                  const newSuggestions = event.data as string[];
                  setSuggestions(newSuggestions);
                  break;
                }

                case "error": {
                  const { message: errMsg } = event.data as { message: string };
                  setError(errMsg);
                  break;
                }

                case "done": {
                  setMessages((prev) =>
                    prev.map((msg) =>
                      msg.id === assistantId
                        ? { ...msg, isStreaming: false, timestamp: formatTime() }
                        : msg,
                    ),
                  );
                  break;
                }
              }
            } catch {
              // Skip malformed JSON
            }
          }
        }

        // Update conversation history
        conversationHistoryRef.current.push({
          role: "assistant",
          content: fullText || "(tool calls only)",
        });

        // Persist assistant message
        persistMessage(convId, "assistant", fullText, toolCalls);

        // Refresh sidebar conversations
        refreshConversations();
      } catch (err) {
        if ((err as Error).name === "AbortError") {
          conversationHistoryRef.current.push({
            role: "assistant",
            content: "(response stopped by user)",
          });
        } else {
          const errorMessage =
            err instanceof Error
              ? err.message
              : "Something went wrong. Please try again.";
          setError(errorMessage);
          setMessages((prev) => prev.filter((msg) => msg.id !== assistantId));
        }
      } finally {
        setIsStreaming(false);
        abortControllerRef.current = null;
      }
    },
    [apiBaseUrl, isStreaming, ensureConversation, persistMessage, refreshConversations],
  );

  const startBooking = useCallback(() => {
    sendMessage("I'm ready to book this trip. Please create a package for me.");
  }, [sendMessage]);

  const regenerateMessage = useCallback(
    (messageId: string) => {
      // Find the user message that preceded this assistant message
      const msgIndex = messages.findIndex((m) => m.id === messageId);
      if (msgIndex <= 0) return;

      // Walk backwards to find the preceding user message
      let userMessage = "";
      for (let i = msgIndex - 1; i >= 0; i--) {
        if (messages[i].role === "user") {
          userMessage = messages[i].content;
          break;
        }
      }
      if (!userMessage) return;

      // Remove the assistant message we're regenerating
      setMessages((prev) => prev.filter((m) => m.id !== messageId));

      // Also remove it from conversation history
      const histIdx = conversationHistoryRef.current.length - 1;
      if (histIdx >= 0 && conversationHistoryRef.current[histIdx].role === "assistant") {
        conversationHistoryRef.current.pop();
      }
      // Also remove the user message from history so sendMessage re-adds it
      if (conversationHistoryRef.current.length > 0) {
        const lastUser = conversationHistoryRef.current[conversationHistoryRef.current.length - 1];
        if (lastUser.role === "user") {
          conversationHistoryRef.current.pop();
        }
      }

      // Remove the user message too so sendMessage re-adds it
      setMessages((prev) => {
        const filtered = prev.filter((m) => m.id !== messageId);
        // Remove the last user message
        for (let i = filtered.length - 1; i >= 0; i--) {
          if (filtered[i].role === "user" && filtered[i].content === userMessage) {
            filtered.splice(i, 1);
            break;
          }
        }
        return filtered;
      });

      // Re-send the message
      sendMessage(userMessage);
    },
    [messages, sendMessage],
  );

  return {
    messages,
    isStreaming,
    error,
    suggestions,
    conversations,
    activeConversationId,
    bookingState,
    sendMessage,
    stopStreaming,
    clearError,
    resetChat,
    loadConversation,
    refreshConversations,
    startBooking,
    regenerateMessage,
  };
}
