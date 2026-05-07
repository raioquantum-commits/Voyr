"use client";

import React, { Suspense, useState, useRef, useEffect, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import {
  PiMagicWandFill,
  PiPencilSimpleFill,
  PiShareFatFill,
  PiDownloadSimpleFill,
  PiShieldCheckFill,
  PiUsersFill,
  PiMicrophoneFill,
  PiPaperPlaneRightFill,
  PiCalendarBlankFill,
  PiCaretRightBold,
  PiStopFill,
  PiCopySimpleFill,
  PiSunFill,
  PiMapPinFill,
  PiImageFill,
  PiXBold,
} from "react-icons/pi";
import AppShell from "../components/AppShell";
import type { SidebarConversation } from "../components/AppShell";
import { useStreamChat } from "./useStreamChat";
import type { ChatMessage } from "./useStreamChat";
import ToolCallRenderer from "./components/ToolCallRenderer";
import MarkdownContent from "./components/MarkdownContent";
import TripMap from "./components/TripMap";

// ─── Types for Right Panel ───────────────────────────────────────────────────

interface TripState {
  destination: string | null;
  nights: number | null;
  days: number | null;
  travelers: number | null;
  estimated_budget: number | null;
  trip_type: string[];
  highlights: string[];
  days_plan: Array<{
    day_number: number;
    title: string;
    description: string;
  }>;
  budget_items: Array<{
    category: string;
    amount: number;
  }>;
}

// ─── Extract trip state from tool calls ──────────────────────────────────────

function extractTripState(messages: ChatMessage[]): TripState {
  const state: TripState = {
    destination: null,
    nights: null,
    days: null,
    travelers: null,
    estimated_budget: null,
    trip_type: [],
    highlights: [],
    days_plan: [],
    budget_items: [],
  };

  for (const msg of messages) {
    if (!msg.toolCalls) continue;
    for (const tc of msg.toolCalls) {
      const args = tc.arguments;
      if (tc.name === "show_itinerary") {
        state.destination = args.destination as string;
        state.nights = args.nights as number;
        state.days = args.days as number;
        state.travelers = args.travelers as number;
        state.estimated_budget = args.estimated_budget as number;
        state.trip_type = (args.trip_type as string[]) || [];
        state.highlights = (args.highlights as string[]) || [];
        state.days_plan = (args.days_plan as TripState["days_plan"]) || [];
      }
      if (tc.name === "show_budget_breakdown") {
        state.budget_items = (args.items as TripState["budget_items"]) || [];
        if (!state.destination) state.destination = args.destination as string;
        if (!state.travelers) state.travelers = args.travelers as number;
      }
    }
  }

  return state;
}

// ─── Header Component ────────────────────────────────────────────────────────

function ChatHeader({
  tripState,
  onShare,
  onBook,
}: {
  tripState: TripState;
  onShare: () => void;
  onBook: () => void;
}) {
  const [shareToast, setShareToast] = useState(false);
  const [exportToast, setExportToast] = useState(false);

  const handleShare = () => {
    onShare();
    setShareToast(true);
    setTimeout(() => setShareToast(false), 2000);
  };

  const handleExport = () => {
    setExportToast(true);
    setTimeout(() => setExportToast(false), 2000);
  };

  const title = tripState.destination
    ? `${tripState.destination} Trip`
    : "New Trip";

  const subtitle = [
    tripState.travelers
      ? `${tripState.travelers} ${tripState.travelers === 1 ? "Traveler" : "Travelers"}`
      : null,
    tripState.nights ? `${tripState.nights} Nights` : null,
    tripState.estimated_budget
      ? `Budget ₹${tripState.estimated_budget.toLocaleString("en-IN")}`
      : null,
  ]
    .filter(Boolean)
    .join(" • ");

  return (
    <header className="flex h-[72px] items-center justify-between border-b border-slate-200 bg-white px-8">
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-100">
          <PiMapPinFill className="h-4 w-4 text-violet-600" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-bold tracking-tight text-slate-950">{title}</h1>
            <button
              className="text-slate-300 hover:text-slate-500 transition-colors"
              title="Edit trip name"
            >
              <PiPencilSimpleFill className="h-3.5 w-3.5" />
            </button>
          </div>
          {subtitle && <p className="text-xs font-medium text-slate-400">{subtitle}</p>}
        </div>
      </div>
      <div className="flex items-center gap-2">
        <div className="relative">
          <button
            onClick={handleShare}
            className="btn-press flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 shadow-sm transition-all duration-200 hover:bg-slate-50 hover:shadow-md"
          >
            <PiShareFatFill className="h-3.5 w-3.5" /> Share
          </button>
          {shareToast && (
            <div className="absolute -bottom-9 left-1/2 -translate-x-1/2 animate-toast-in whitespace-nowrap rounded-lg bg-slate-800 px-2.5 py-1 text-xs font-medium text-white shadow-lg">
              Share link copied!
            </div>
          )}
        </div>
        <div className="relative">
          <button
            onClick={handleExport}
            className="btn-press flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 shadow-sm transition-all duration-200 hover:bg-slate-50 hover:shadow-md"
          >
            <PiDownloadSimpleFill className="h-3.5 w-3.5" /> Export
          </button>
          {exportToast && (
            <div className="absolute -bottom-9 left-1/2 -translate-x-1/2 animate-toast-in whitespace-nowrap rounded-lg bg-slate-800 px-2.5 py-1 text-xs font-medium text-white shadow-lg">
              Export coming soon
            </div>
          )}
        </div>
        {tripState.destination && (
          <button
            onClick={onBook}
            className="btn-press flex items-center gap-1.5 rounded-lg bg-violet-600 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-violet-200 transition-all duration-200 hover:bg-violet-700 hover:shadow-lg hover:shadow-violet-300"
          >
            <PiShieldCheckFill className="h-3.5 w-3.5" /> Book Trip
          </button>
        )}
      </div>
    </header>
  );
}

// ─── Right Panel Component ───────────────────────────────────────────────────

const DAY_IMAGES = [
  "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=160&q=80",
  "https://images.unsplash.com/photo-1558005530-a7958896ec60?auto=format&fit=crop&w=160&q=80",
  "https://images.unsplash.com/photo-1502680390469-be75c86b636f?auto=format&fit=crop&w=160&q=80",
  "https://images.unsplash.com/photo-1518548419970-58e3b4079ab2?auto=format&fit=crop&w=160&q=80",
  "https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?auto=format&fit=crop&w=160&q=80",
  "https://images.unsplash.com/photo-1436491865332-7a61a109cc05?auto=format&fit=crop&w=160&q=80",
];

function RightPanel({ tripState, bookingState }: { tripState: TripState; bookingState: import("./useStreamChat").BookingState }) {
  const [activeTab, setActiveTab] = useState<"itinerary" | "details" | "map">("itinerary");
  const [expanded, setExpanded] = useState(false);

  const hasTrip = !!tripState.destination;
  const visibleDays = expanded ? tripState.days_plan : tripState.days_plan.slice(0, 4);

  if (!hasTrip) {
    return (
      <aside className="w-[340px] shrink-0 border-l border-slate-100 bg-white px-5 py-8 overflow-y-auto">
        <div className="flex h-full flex-col items-center justify-center text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-50">
            <PiMagicWandFill className="h-8 w-8 text-violet-300" />
          </div>
          <h3 className="mt-4 font-bold text-slate-400">No trip yet</h3>
          <p className="mt-2 text-sm text-slate-300">
            Start chatting to plan your trip. Your itinerary and details will appear here.
          </p>
        </div>
      </aside>
    );
  }

  return (
    <aside className="w-[340px] shrink-0 border-l border-slate-100 bg-white px-5 py-6 overflow-y-auto">
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="grid grid-cols-3 border-b border-slate-200 text-center text-sm font-bold">
          <button
            onClick={() => setActiveTab("itinerary")}
            className={`py-4 transition-colors ${
              activeTab === "itinerary"
                ? "border-b-2 border-violet-600 text-violet-600"
                : "text-slate-400 hover:text-slate-600"
            }`}
          >
            Itinerary
          </button>
          <button
            onClick={() => setActiveTab("details")}
            className={`py-4 transition-colors ${
              activeTab === "details"
                ? "border-b-2 border-violet-600 text-violet-600"
                : "text-slate-400 hover:text-slate-600"
            }`}
          >
            Details
          </button>
          <button
            onClick={() => setActiveTab("map")}
            className={`py-4 transition-colors ${
              activeTab === "map"
                ? "border-b-2 border-violet-600 text-violet-600"
                : "text-slate-400 hover:text-slate-600"
            }`}
          >
            Map
          </button>
        </div>
        <div className="p-4">
          {activeTab === "itinerary" ? (
            <>
              <div className="mb-4 flex items-center justify-between">
                <h3 className="font-bold text-slate-950">Itinerary Overview</h3>
                {tripState.days_plan.length > 4 && (
                  <button
                    onClick={() => setExpanded(!expanded)}
                    className="flex items-center gap-1 text-xs font-bold text-violet-600 hover:text-violet-700 transition-colors"
                  >
                    {expanded ? "Show less" : "View all"}{" "}
                    <PiCaretRightBold
                      className={`h-3 w-3 transition-transform duration-300 ${expanded ? "rotate-90" : ""}`}
                    />
                  </button>
                )}
              </div>
              <div className="mb-4 flex items-center gap-4 text-sm font-semibold text-slate-500">
                <span className="flex items-center gap-1.5">
                  <PiCalendarBlankFill className="h-4 w-4" /> {tripState.nights} Nights /{" "}
                  {tripState.days} Days
                </span>
                <span className="flex items-center gap-1.5">
                  <PiUsersFill className="h-4 w-4" /> {tripState.travelers}
                </span>
              </div>
              <div className="space-y-3">
                {visibleDays.map((day, idx) => (
                  <div key={day.day_number} className="grid grid-cols-[72px_1fr] gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={DAY_IMAGES[idx % DAY_IMAGES.length]}
                      alt=""
                      className="h-[64px] w-[72px] rounded-lg object-cover"
                    />
                    <div>
                      <div className="flex items-center gap-1.5">
                        <PiSunFill className="h-3 w-3 text-amber-400" />
                        <span className="text-xs font-bold text-slate-900">
                          Day {day.day_number} — {day.title}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                        {day.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
              {!expanded && tripState.days_plan.length > 4 && (
                <button
                  onClick={() => setExpanded(true)}
                  className="mt-3 w-full rounded-lg border border-slate-200 py-1.5 text-xs font-semibold text-slate-500 hover:bg-slate-50 transition-colors"
                >
                  +{tripState.days_plan.length - 4} more days
                </button>
              )}
            </>
          ) : activeTab === "details" ? (
            <div className="space-y-4">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Destination
                </div>
                <div className="mt-1 text-sm font-semibold text-slate-900">
                  {tripState.destination}
                </div>
              </div>
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Duration
                </div>
                <div className="mt-1 text-sm font-semibold text-slate-900">
                  {tripState.nights} Nights / {tripState.days} Days
                </div>
              </div>
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Travelers
                </div>
                <div className="mt-1 text-sm font-semibold text-slate-900">
                  {tripState.travelers}{" "}
                  {tripState.travelers === 1 ? "Traveler" : "Travelers"}
                </div>
              </div>
              {tripState.estimated_budget && (
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Est. Budget
                  </div>
                  <div className="mt-1 text-sm font-semibold text-violet-600">
                    ₹{tripState.estimated_budget.toLocaleString("en-IN")} per person
                  </div>
                </div>
              )}
              {tripState.trip_type.length > 0 && (
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Trip Style
                  </div>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {tripState.trip_type.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full bg-violet-100 px-2.5 py-0.5 text-xs font-semibold text-violet-600"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Status
                </div>
                <div className="mt-1 flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  <span className="text-sm font-semibold text-emerald-600">Planning</span>
                </div>
              </div>

              {/* Visa Check Link */}
              <a
                href={`/travel-visa?destination=${encodeURIComponent(tripState.destination || "")}`}
                className="mt-4 flex items-center gap-2 rounded-xl border border-violet-200 bg-violet-50 px-4 py-3 text-sm font-semibold text-violet-700 hover:bg-violet-100 transition-colors"
              >
                <span>🛂</span>
                <span>Check Visa Requirements</span>
                <span className="ml-auto text-violet-400">→</span>
              </a>
            </div>
          ) : activeTab === "map" ? (
            <TripMap
              destination={tripState.destination || ""}
              days_plan={tripState.days_plan}
            />
          ) : null}
        </div>
      </div>

      {/* Cost Summary */}
      {tripState.budget_items.length > 0 && (
        <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <h3 className="mb-3 font-bold text-slate-950">Cost Summary</h3>
          <div className="space-y-2.5 text-sm">
            {tripState.budget_items.map((item) => (
              <div key={item.category} className="flex justify-between text-slate-600">
                <span>{item.category}</span>
                <span className="font-semibold">₹{item.amount.toLocaleString("en-IN")}</span>
              </div>
            ))}
          </div>
          {tripState.estimated_budget && (
            <div className="mt-3 border-t border-slate-200 pt-3">
              <div className="flex justify-between">
                <span className="font-bold text-slate-900">Per Person</span>
                <span className="text-lg font-extrabold text-violet-600">
                  ₹{tripState.estimated_budget.toLocaleString("en-IN")}
                </span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Booking Status */}
      {bookingState.status !== "idle" && (
        <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <h3 className="mb-3 font-bold text-slate-950">Booking Status</h3>
          <div className="space-y-3">
            {/* Package step */}
            <div className="flex items-center gap-3">
              <div className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                bookingState.packageId ? "bg-emerald-100 text-emerald-600" : "bg-slate-100 text-slate-400"
              }`}>
                {bookingState.packageId ? "✓" : "1"}
              </div>
              <div className="flex-1">
                <div className="text-xs font-semibold text-slate-700">Package Created</div>
                {bookingState.packageId && (
                  <div className="text-[10px] text-slate-400 font-mono">{bookingState.packageId.slice(0, 8)}...</div>
                )}
              </div>
            </div>

            {/* Quote step */}
            <div className="flex items-center gap-3">
              <div className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                bookingState.quoteId ? "bg-emerald-100 text-emerald-600" : "bg-slate-100 text-slate-400"
              }`}>
                {bookingState.quoteId ? "✓" : "2"}
              </div>
              <div className="flex-1">
                <div className="text-xs font-semibold text-slate-700">Quote Generated</div>
                {bookingState.finalAmount != null && (
                  <div className="text-xs font-bold text-violet-600">₹{bookingState.finalAmount.toLocaleString("en-IN")}</div>
                )}
              </div>
            </div>

            {/* Payment step */}
            <div className="flex items-center gap-3">
              <div className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                bookingState.checkoutUrl ? "bg-emerald-100 text-emerald-600" : "bg-slate-100 text-slate-400"
              }`}>
                {bookingState.checkoutUrl ? "✓" : "3"}
              </div>
              <div className="flex-1">
                <div className="text-xs font-semibold text-slate-700">Payment</div>
                {bookingState.checkoutUrl && (
                  <a
                    href={bookingState.checkoutUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-semibold text-violet-600 hover:text-violet-700 underline"
                  >
                    Go to checkout →
                  </a>
                )}
              </div>
            </div>

            {/* Error */}
            {bookingState.error && (
              <div className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600">
                {bookingState.error}
              </div>
            )}
          </div>
        </div>
      )}
    </aside>
  );
}

// ─── Message Actions ─────────────────────────────────────────────────────────

function MessageActions({
  message,
  onRegenerate,
}: {
  message: ChatMessage;
  onRegenerate?: () => void;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(message.content).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="mt-2 flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
      <button
        onClick={handleCopy}
        className="flex items-center gap-1 rounded-md px-2 py-1 text-xs text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
        title="Copy message"
      >
        <PiCopySimpleFill className="h-3 w-3" />
        {copied ? "Copied!" : "Copy"}
      </button>
      {onRegenerate && (
        <button
          onClick={onRegenerate}
          className="flex items-center gap-1 rounded-md px-2 py-1 text-xs text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
          title="Regenerate response"
        >
          ↻ Retry
        </button>
      )}
    </div>
  );
}

// ─── Streaming Cursor ────────────────────────────────────────────────────────

function StreamingCursor() {
  return <span className="ml-0.5 inline-block h-4 w-0.5 animate-pulse bg-violet-500" />;
}

// ─── Image Preview ───────────────────────────────────────────────────────────

function ImagePreview({
  url,
  onRemove,
}: {
  url: string;
  onRemove?: () => void;
}) {
  return (
    <div className="relative mb-2 inline-block">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={url}
        alt="Attached"
        className="h-20 w-20 rounded-lg border border-slate-200 object-cover"
      />
      {onRemove && (
        <button
          onClick={onRemove}
          className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-slate-800 text-white shadow-md hover:bg-slate-700"
        >
          <PiXBold className="h-3 w-3" />
        </button>
      )}
    </div>
  );
}

// ─── Chat Area Component ─────────────────────────────────────────────────────

function ChatArea({
  messages,
  isStreaming,
  error,
  suggestions,
  onSendMessage,
  onStopStreaming,
  onShare,
  onBook,
  onRegenerate,
  tripState,
}: {
  messages: ChatMessage[];
  isStreaming: boolean;
  error: string | null;
  suggestions: string[];
  onSendMessage: (message: string, imageUrl?: string) => void;
  onStopStreaming: () => void;
  onShare: () => void;
  onBook: () => void;
  onRegenerate: (messageId: string) => void;
  tripState: TripState;
}) {
  const [inputValue, setInputValue] = useState("");
  const [pendingImage, setPendingImage] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const scrollAnchorRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    if (scrollAnchorRef.current) {
      scrollAnchorRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isStreaming]);

  const handleSend = useCallback(() => {
    const trimmed = inputValue.trim();
    if ((!trimmed && !pendingImage) || isStreaming) return;
    onSendMessage(trimmed || "What is this place?", pendingImage || undefined);
    setInputValue("");
    setPendingImage(null);
    inputRef.current?.focus();
  }, [inputValue, pendingImage, isStreaming, onSendMessage]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) return;

    const reader = new FileReader();
    reader.onload = () => {
      setPendingImage(reader.result as string);
    };
    reader.readAsDataURL(file);
    // Reset file input
    e.target.value = "";
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of items) {
      if (item.type.startsWith("image/")) {
        e.preventDefault();
        const file = item.getAsFile();
        if (!file) continue;
        const reader = new FileReader();
        reader.onload = () => {
          setPendingImage(reader.result as string);
        };
        reader.readAsDataURL(file);
        break;
      }
    }
  };

  return (
    <section className="flex min-w-0 flex-1 flex-col bg-white">
      <ChatHeader tripState={tripState} onShare={onShare} onBook={onBook} />

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-8 py-6">
        <div className="mx-auto max-w-[800px]">
          {messages.map((msg) => (
            <div key={msg.id}>
              {msg.role === "assistant" ? (
                <div className="group mb-6 flex gap-4 animate-slide-up-sm">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-violet-200 bg-violet-50 text-violet-600">
                    <PiMagicWandFill className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 max-w-[680px]">
                    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                      <div className="text-[15px] leading-relaxed text-slate-700">
                        <MarkdownContent content={msg.content} />
                        {msg.isStreaming && !msg.content && (
                          <div className="flex items-center gap-2 text-sm text-slate-400">
                            <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-violet-400" />
                            <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-violet-400 [animation-delay:0.2s]" />
                            <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-violet-400 [animation-delay:0.4s]" />
                          </div>
                        )}
                        {msg.isStreaming && msg.content && <StreamingCursor />}
                      </div>

                      {/* Render tool call components (Generative UI) */}
                      {msg.toolCalls && msg.toolCalls.length > 0 && (
                        <div className="mt-2">
                          {msg.toolCalls.map((tc) => (
                            <ToolCallRenderer key={tc.id} toolCall={tc} />
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="mt-1 flex items-center justify-between px-1">
                      <span className="text-xs text-slate-300">{msg.timestamp}</span>
                      {!msg.isStreaming && (
                        <MessageActions
                          message={msg}
                          onRegenerate={() => onRegenerate(msg.id)}
                        />
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="mb-6 flex justify-end animate-slide-up-sm">
                  <div>
                    <div className="max-w-[600px] rounded-2xl border border-violet-100 bg-violet-50 p-5 shadow-sm">
                      {/* Image attachment */}
                      {msg.imageUrl && (
                        <div className="mb-3">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={msg.imageUrl}
                            alt="Attached"
                            className="max-h-48 rounded-lg border border-violet-200 object-cover"
                          />
                        </div>
                      )}
                      <p className="text-[15px] leading-relaxed text-slate-800 whitespace-pre-wrap">
                        {msg.content}
                      </p>
                    </div>
                    <div className="mt-1 px-1 text-right text-xs text-slate-300">
                      {msg.timestamp} <span className="ml-1 text-blue-400">✓✓</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}

          {/* Error display */}
          {error && (
            <div className="mb-6 flex justify-center animate-shake">
              <div className="rounded-xl border border-red-200 bg-red-50 px-5 py-3 text-sm text-red-600">
                {error}
                <button
                  onClick={() =>
                    onSendMessage(
                      messages.filter((m) => m.role === "user").pop()?.content || "",
                    )
                  }
                  className="ml-3 font-semibold text-red-700 underline hover:text-red-800"
                >
                  Retry
                </button>
              </div>
            </div>
          )}

          {/* Suggestion buttons */}
          {suggestions.length > 0 && !isStreaming && (
            <div className="mt-4 flex flex-wrap justify-center gap-2 animate-fade-in">
              {suggestions.map((btn, idx) => (
                <button
                  key={btn}
                  onClick={() => onSendMessage(btn)}
                  className="btn-press flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-violet-600 shadow-sm transition-all duration-200 hover:border-violet-200 hover:bg-violet-50 hover:shadow-md hover:-translate-y-0.5 animate-slide-up-sm"
                  style={{ animationDelay: `${idx * 60}ms` }}
                >
                  <PiMagicWandFill className="h-3.5 w-3.5" /> {btn}
                </button>
              ))}
            </div>
          )}

          {/* Scroll anchor */}
          <div ref={scrollAnchorRef} />
        </div>
      </div>

      {/* Input bar */}
      <div className="px-8 pb-5">
        <div className="mx-auto max-w-[800px]">
          {/* Stop button */}
          {isStreaming && (
            <div className="mb-3 flex justify-center animate-fade-in">
              <button
                onClick={onStopStreaming}
                className="btn-press flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 shadow-sm transition-all duration-200 hover:bg-slate-50 hover:shadow-md"
              >
                <PiStopFill className="h-3.5 w-3.5" /> Stop generating
              </button>
            </div>
          )}

          {/* Image preview */}
          {pendingImage && (
            <div className="mb-2 px-5">
              <ImagePreview url={pendingImage} onRemove={() => setPendingImage(null)} />
            </div>
          )}

          <div className="rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-lg shadow-slate-100">
            <div className="flex items-center gap-3">
              {/* Image upload button */}
              <button
                onClick={() => fileInputRef.current?.click()}
                className="shrink-0 text-slate-300 hover:text-violet-500 transition-colors"
                title="Attach image"
              >
                <PiImageFill className="h-5 w-5" />
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleImageUpload}
              />

              <input
                ref={inputRef}
                className="min-w-0 flex-1 border-0 bg-transparent text-[15px] text-slate-700 outline-none placeholder:text-slate-400"
                placeholder="Plan a trip, ask about hotels, compare destinations..."
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                onPaste={handlePaste}
                disabled={isStreaming}
                aria-label="Chat message input"
              />
              <PiMicrophoneFill className="h-5 w-5 shrink-0 text-slate-300" />
              <button
                onClick={handleSend}
                disabled={isStreaming || (!inputValue.trim() && !pendingImage)}
                className="btn-press flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-violet-600 text-white shadow-md shadow-violet-200 transition-all duration-200 disabled:opacity-40 hover:bg-violet-700 hover:shadow-lg hover:shadow-violet-300 hover:scale-105"
                aria-label="Send message"
              >
                <PiPaperPlaneRightFill className="h-4 w-4" />
              </button>
            </div>
          </div>
          <p className="mt-3 text-center text-xs text-slate-300">
            AI estimates are approximate. Verify details before booking.
          </p>
        </div>
      </div>
    </section>
  );
}

// ─── Main Page Component ─────────────────────────────────────────────────────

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
    if (!activeConversationId) {
      navigator.clipboard.writeText(window.location.href).catch(() => {});
      return;
    }
    try {
      const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL || "/api";
      const res = await fetch(`${apiBaseUrl}/conversations/${activeConversationId}/share`, {
        method: "POST",
        headers: { "x-user-id": "demo-user" },
      });
      if (res.ok) {
        const data = await res.json();
        navigator.clipboard.writeText(data.share_url).catch(() => {});
      } else {
        navigator.clipboard.writeText(window.location.href).catch(() => {});
      }
    } catch {
      navigator.clipboard.writeText(window.location.href).catch(() => {});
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
