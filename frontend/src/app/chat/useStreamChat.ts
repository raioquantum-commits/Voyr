"use client";

/**
 * useStreamChat — Orchestrator hook for SSE-based AI chat with generative UI and booking flow.
 *
 * Wires together three focused hooks:
 * - useConversations: conversation CRUD, persistence
 * - useStreamSSE: SSE streaming connection
 * - useBooking: booking state machine
 *
 * Manages:
 * - Messages state (user + assistant messages)
 * - Suggestion state (context-aware follow-ups)
 * - Message regeneration
 * - Chat reset
 */

import { useState, useCallback, useEffect } from "react";
import type { ToolCallData, ChatMessage, BookingState, ConversationListItem } from "@/types/chat";
import { useAuth } from "../auth/context";
import { useConversations } from "./useConversations";
import { useStreamSSE, type SSEStreamCallbacks } from "./useStreamSSE";
import { useBooking } from "./useBooking";
import {
  EMPTY_PLAN_SELECTIONS,
  EMPTY_SELECTED_IDS,
  type PlanSelections,
  type SelectedPlanIds,
} from "./components/chat-types";
import { optionKey } from "./components/cards/option-utils";

const WELCOME_MESSAGE: ChatMessage = {
  id: "welcome",
  role: "assistant",
  content:
    "Hi there! 👋\n\nI'm your **Tripora AI** travel assistant. Tell me about your dream trip — where you want to go, how long, your budget, what kind of experiences you're after — and I'll craft the perfect plan for you.\n\nOr just say hi and we'll figure it out together!",
  timestamp: new Date().toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }),
  toolCalls: [],
};

const DEFAULT_SUGGESTIONS = [
  "Plan a 5-night Bali trip for 2",
  "Suggest adventure destinations in Asia",
  "Help me plan a family trip to Europe",
  "Compare Bali vs Thailand vs Vietnam",
];

function formatTime(date?: string): string {
  const d = date ? new Date(date) : new Date();
  return d.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

/**
 * Pure function: compute the rollback state for message regeneration.
 * Returns new history and messages arrays without mutating the inputs.
 */
function computeRegenerationRollback(
  history: { role: string; content: string }[],
  messages: ChatMessage[],
  messageId: string,
  userMessage: string,
): { newHistory: { role: string; content: string }[]; newMessages: ChatMessage[] } {
  const newHistory = [...history];
  // Remove the last assistant response
  if (newHistory.length > 0 && newHistory[newHistory.length - 1].role === "assistant") {
    newHistory.pop();
  }
  // Remove the user message that triggered it
  if (newHistory.length > 0 && newHistory[newHistory.length - 1].role === "user") {
    newHistory.pop();
  }

  // Remove the target assistant message from display messages
  const newMessages = messages.filter((m) => m.id !== messageId);
  // Remove the corresponding user message too
  const userMsgIndex = [...newMessages].reverse().findIndex(
    (m) => m.role === "user" && m.content === userMessage,
  );
  if (userMsgIndex >= 0) {
    const actualIndex = newMessages.length - 1 - userMsgIndex;
    newMessages.splice(actualIndex, 1);
  }

  return { newHistory, newMessages };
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
  selectPlanItem: (
    type: "hotel" | "activity" | "flight" | "ticket",
    item: Record<string, unknown>,
  ) => Promise<void>;
  planSelections: PlanSelections;
  selectedPlanIds: SelectedPlanIds;
  selectingPlanId: string | null;
  planToast: { message: string; type: "success" | "error" } | null;
  clearPlanToast: () => void;
  authRequired: boolean;
  clearAuthRequired: () => void;
}

export function useStreamChat(): UseStreamChatReturn {
  const { isAuthenticated, apiFetch } = useAuth();
  const [authRequired, setAuthRequired] = useState(false);

  // ─── Messages & Suggestions state ───
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [suggestions, setSuggestions] = useState<string[]>(DEFAULT_SUGGESTIONS);
  const [planSelections, setPlanSelections] = useState<PlanSelections>(EMPTY_PLAN_SELECTIONS);
  const [selectedPlanIds, setSelectedPlanIds] = useState<SelectedPlanIds>(EMPTY_SELECTED_IDS);
  const [selectingPlanId, setSelectingPlanId] = useState<string | null>(null);
  const [planToast, setPlanToast] = useState<{ message: string; type: "success" | "error" } | null>(
    null,
  );

  useEffect(() => {
    if (!planToast) return;
    const timer = setTimeout(() => setPlanToast(null), 4000);
    return () => clearTimeout(timer);
  }, [planToast]);

  // ─── Sub-hooks ───
  const conv = useConversations();
  const sse = useStreamSSE();
  const booking = useBooking();

  // ─── SSE callbacks builder ───
  const buildSSECallbacks = useCallback(
    (assistantId: string): SSEStreamCallbacks => {
      let fullText = "";
      const toolCalls: ToolCallData[] = [];

      return {
        onTextDelta: (text: string) => {
          fullText += text;
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === assistantId ? { ...msg, content: fullText } : msg,
            ),
          );
        },
        onToolCall: (tc: ToolCallData) => {
          toolCalls.push(tc);
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === assistantId ? { ...msg, toolCalls: [...toolCalls] } : msg,
            ),
          );
        },
        onToolResult: (event) => {
          booking.handleToolResult(event.data, toolCalls, assistantId, (tc) => {
            setMessages((prev) =>
              prev.map((msg) =>
                msg.id === assistantId ? { ...msg, toolCalls: tc as ToolCallData[] } : msg,
              ),
            );
          });
        },
        onSuggestions: (newSuggestions: string[]) => {
          setSuggestions(newSuggestions);
        },
        onError: (_message: string) => {
          // Error is also set in useStreamSSE
        },
        onDone: () => {
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === assistantId
                ? { ...msg, isStreaming: false, timestamp: formatTime() }
                : msg,
            ),
          );
          // Persist assistant message
          conv.persistMessage(conv.activeConversationId || "", "assistant", fullText, toolCalls);

          // Update conversation history
          conv.updateConversationHistory((prev) => [
            ...prev,
            { role: "assistant", content: fullText || "(tool calls only)" },
          ]);

          // Refresh sidebar
          conv.refreshConversations();
        },
      };
    },
    [conv, booking],
  );

  // ─── Core actions ───
  const sendMessage = useCallback(
    async (message: string, imageUrl?: string) => {
      if (!message.trim() || sse.isStreaming) return;

      if (!isAuthenticated) {
        setAuthRequired(true);
        return;
      }

      // Ensure conversation
      const convId = await conv.ensureConversation();

      // Build content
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
      conv.updateConversationHistory((prev) => [
        ...prev,
        { role: "user", content: fullContent },
      ]);

      // Persist user message (best-effort)
      conv.persistMessage(convId, "user", fullContent);

      // Create assistant placeholder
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
      setSuggestions([]);

      // Stream
      const callbacks = buildSSECallbacks(assistantId);
      await sse.sendMessage(
        fullContent,
        conv.conversationHistoryRef.current.slice(0, -1),
        callbacks,
        { conversationId: convId }
      );
    },
    [conv, sse, buildSSECallbacks, isAuthenticated],
  );

  const stopStreaming = useCallback(() => {
    sse.stopStreaming();
    setMessages((prev) =>
      prev.map((msg, idx) =>
        idx === prev.length - 1 && msg.role === "assistant"
          ? { ...msg, isStreaming: false }
          : msg,
      ),
    );
    conv.updateConversationHistory((prev) => [
      ...prev,
      { role: "assistant", content: "(response stopped by user)" },
    ]);
  }, [sse, conv]);

  const clearError = sse.clearError;

  const resetChat = useCallback(() => {
    setMessages([WELCOME_MESSAGE]);
    setSuggestions(DEFAULT_SUGGESTIONS);
    setPlanSelections(EMPTY_PLAN_SELECTIONS);
    setSelectedPlanIds(EMPTY_SELECTED_IDS);
    setSelectingPlanId(null);
    setPlanToast(null);
    conv.resetConversation();
    booking.resetBooking();
  }, [conv, booking]);

  const loadConversation = useCallback(
    async (conversationId: string) => {
      const loaded = await conv.loadConversation(conversationId);
      if (loaded) {
        setMessages(loaded.length > 0 ? loaded : [WELCOME_MESSAGE]);
        conv.setActiveConversationId(conversationId);
        setSuggestions(DEFAULT_SUGGESTIONS);
        setPlanSelections(EMPTY_PLAN_SELECTIONS);
        setSelectedPlanIds(EMPTY_SELECTED_IDS);
        setSelectingPlanId(null);
        sse.clearError();
        booking.resetBooking();
      }
    },
    [conv, sse, booking],
  );

  const refreshConversations = conv.refreshConversations;

  const startBooking = useCallback(() => {
    if (!isAuthenticated) {
      setAuthRequired(true);
      return;
    }
    booking.startBooking(sendMessage);
  }, [booking, sendMessage, isAuthenticated]);

  const regenerateMessage = useCallback(
    (messageId: string) => {
      const msgIndex = messages.findIndex((m) => m.id === messageId);
      if (msgIndex <= 0) return;

      // Find the user message that preceded the target assistant message
      let userMessage = "";
      for (let i = msgIndex - 1; i >= 0; i--) {
        if (messages[i].role === "user") {
          userMessage = messages[i].content;
          break;
        }
      }
      if (!userMessage) return;

      // Pure computation: compute rollback state without mutation
      const { newHistory, newMessages } = computeRegenerationRollback(
        conv.conversationHistoryRef.current,
        messages,
        messageId,
        userMessage,
      );

      // Apply the computed state immutably
      conv.updateConversationHistory(() => newHistory);
      setMessages(newMessages);

      sendMessage(userMessage);
    },
    [messages, conv, sendMessage],
  );

  const selectPlanItem = useCallback(
    async (type: "hotel" | "activity" | "flight" | "ticket", item: Record<string, unknown>) => {
      if (!isAuthenticated) {
        setAuthRequired(true);
        return;
      }
      const itemId = optionKey({
        listing_id: item.listing_id as string | undefined,
        route_id: item.route_id as string | undefined,
        name: item.name as string | undefined,
      });
      setSelectingPlanId(itemId);

      const convId = conv.activeConversationId || (await conv.ensureConversation());
      try {
        const response = await apiFetch(`/conversations/${convId}/plan/select`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type, item }),
        });
        if (!response.ok) {
          const err = await response.json().catch(() => ({}));
          throw new Error(err.message || err.error?.message || "Failed to update plan");
        }
        const data = (await response.json()) as {
          message: string;
          tool_calls: ToolCallData[];
        };

        setSelectedPlanIds((prev) => {
          if (type === "hotel") return { ...prev, hotel: itemId };
          if (type === "flight") return { ...prev, flight: itemId };
          if (type === "ticket") return { ...prev, ticket: itemId };
          if (type === "activity" && !prev.activities.includes(itemId)) {
            return { ...prev, activities: [...prev.activities, itemId] };
          }
          return prev;
        });

        setPlanSelections((prev) => {
          const name = String(item.name || item.label || "Selected");
          if (type === "hotel") return { ...prev, hotel: { id: itemId, name } };
          if (type === "flight") {
            return { ...prev, flight: { id: itemId, label: String(item.label || name) } };
          }
          if (type === "ticket") return { ...prev, ticket: { id: itemId, name } };
          if (type === "activity") {
            const exists = prev.activities.some((a) => a.id === itemId);
            if (exists) return prev;
            return { ...prev, activities: [...prev.activities, { id: itemId, name }] };
          }
          return prev;
        });

        const assistantMsg: ChatMessage = {
          id: `ai-plan-${Date.now()}`,
          role: "assistant",
          content: data.message,
          timestamp: formatTime(),
          toolCalls: data.tool_calls ?? [],
        };
        setMessages((prev) => [...prev, assistantMsg]);
        conv.updateConversationHistory((prev) => [
          ...prev,
          { role: "assistant", content: data.message },
        ]);
        setSuggestions([
          "Show flight routes",
          "Show ticket options",
          "Adjust my itinerary",
          "Update budget",
          "I am ready to book",
        ]);
        setPlanToast({ message: data.message, type: "success" });
      } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to update plan";
        setPlanToast({ message, type: "error" });
        console.error("Plan selection failed:", err);
      } finally {
        setSelectingPlanId(null);
      }
    },
    [apiFetch, conv, isAuthenticated],
  );

  return {
    messages,
    isStreaming: sse.isStreaming,
    error: sse.error,
    suggestions,
    conversations: conv.conversations,
    activeConversationId: conv.activeConversationId,
    bookingState: booking.bookingState,
    sendMessage,
    stopStreaming,
    clearError,
    resetChat,
    loadConversation,
    refreshConversations,
    startBooking,
    regenerateMessage,
    selectPlanItem,
    planSelections,
    selectedPlanIds,
    selectingPlanId,
    planToast,
    clearPlanToast: () => setPlanToast(null),
    authRequired,
    clearAuthRequired: () => setAuthRequired(false),
  };
}
