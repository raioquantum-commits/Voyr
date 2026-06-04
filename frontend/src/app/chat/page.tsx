"use client";

import { Suspense, useRef, useEffect, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import AppShell from "../components/AppShell";
import type { SidebarConversation } from "../components/AppShell";
import { useStreamChat } from "./useStreamChat";
import { getAuthHeaders } from "../lib/utils";
import ChatArea from "./components/ChatArea";
import RightPanel from "./components/RightPanel";
import { extractTripState } from "./components/chat-types";


function ChatPageContent() {
  const searchParams = useSearchParams();
  const {
    messages,
    isStreaming,
    error,
    suggestions,
    conversations,
    activeConversationId,
    bookingState,
    sendMessage,
    stopStreaming,
    resetChat,
    loadConversation,
    startBooking,
    regenerateMessage,
  } = useStreamChat();

  // Auto-send message from query param (from landing page form)
  const autoSentRef = useRef(false);
  useEffect(() => {
    const prefillMessage = searchParams.get("message");
    if (prefillMessage && !autoSentRef.current && !isStreaming) {
      autoSentRef.current = true;
      // Small delay to let the UI render first
      const timer = setTimeout(() => sendMessage(prefillMessage), 300);
      return () => clearTimeout(timer);
    }
  }, [searchParams, sendMessage, isStreaming]);

  // Load specific conversation from query param
  const loadedIdRef = useRef<string | null>(null);
  useEffect(() => {
    const idParam = searchParams.get("id");
    if (idParam && idParam !== loadedIdRef.current) {
      loadedIdRef.current = idParam;
      loadConversation(idParam);
    }
  }, [searchParams, loadConversation]);

  // Derive trip state from messages (reactive right panel)
  const tripState = extractTripState(messages);

  // Map conversations to sidebar format
  const sidebarConversations: SidebarConversation[] = conversations.map((c) => ({
    id: c.id,
    title: c.title,
    destination: c.destination,
    updated_at: c.updated_at,
  }));

  // Share handler — generates share link via API
  const handleShare = useCallback(async () => {
    const fallbackCopy = () => {
      navigator.clipboard.writeText(window.location.href).catch((e) => console.error('Clipboard write failed:', e));
    };

    if (!activeConversationId) {
      fallbackCopy();
      return;
    }
    try {
      const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL || "/api";
      const res = await fetch(`${apiBaseUrl}/conversations/${activeConversationId}/share`, {
        method: "POST",
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        const data = await res.json();
        navigator.clipboard.writeText(data.share_url).catch((e) => console.error('Clipboard write failed:', e));
      } else {
        fallbackCopy();
      }
    } catch (err) {
      console.error('Share link generation failed:', err);
      fallbackCopy();
    }
  }, [activeConversationId]);

  return (
    <AppShell
      activePage="Chat"
      conversations={sidebarConversations}
      activeConversationId={activeConversationId}
      onConversationClick={loadConversation}
      onNewChat={resetChat}
    >
      <div className="flex h-full">
        <ChatArea
          messages={messages}
          isStreaming={isStreaming}
          error={error}
          suggestions={suggestions}
          onSendMessage={sendMessage}
          onStopStreaming={stopStreaming}
          onShare={handleShare}
          onBook={startBooking}
          onRegenerate={regenerateMessage}
          tripState={tripState}
        />
        <RightPanel tripState={tripState} bookingState={bookingState} />
      </div>
    </AppShell>
  );
}

export default function ChatPage() {
  return (
    <Suspense fallback={<div className="flex h-screen items-center justify-center text-sm font-semibold text-slate-400">Loading chat...</div>}>
      <ChatPageContent />
    </Suspense>
  );
}
