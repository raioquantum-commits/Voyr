"use client";

import React, { useState, useRef, useCallback } from "react";
import {
  PiPaperPlaneRightFill,
  PiPlusBold,
  PiChatCircleDotsFill,
  PiBriefcaseFill,
  PiCalendarBlankFill,
  PiBookmarkSimpleFill,
  PiBellFill,
  PiMagicWandFill,
  PiPencilSimpleFill,
  PiShareFatFill,
  PiDownloadSimpleFill,
  PiShieldCheckFill,
  PiUsersFill,
  PiCheckCircleFill,
  PiArrowRightBold,
  PiPaperclipBold,
  PiMicrophoneFill,
  PiGiftFill,
  PiCaretDownBold,
  PiCaretRightBold,
} from "react-icons/pi";

// ─── Types ───────────────────────────────────────────────────────────────────

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  tripCard?: TripCard | null;
}

interface TripCard {
  title: string;
  image: string;
  duration: string;
  travelers: string;
  highlights: string[];
  estimatedBudget: string;
  budgetNote: string;
  tripType: string;
}

interface ItineraryDay {
  day: string;
  text: string;
  img: string;
}

interface CostItem {
  label: string;
  value: string;
}

// ─── Sidebar nav icon mapping ────────────────────────────────────────────────

const navIcons: Record<string, React.ReactNode> = {
  chat: <PiChatCircleDotsFill className="h-5 w-5" />,
  suitcase: <PiBriefcaseFill className="h-5 w-5" />,
  calendar: <PiCalendarBlankFill className="h-5 w-5" />,
  bookmark: <PiBookmarkSimpleFill className="h-5 w-5" />,
  bell: <PiBellFill className="h-5 w-5" />,
};

// ─── Static Data ─────────────────────────────────────────────────────────────

const recentChats = [
  { title: "Bali 5 Nights Trip", time: "Just now", img: "https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=80&q=80" },
  { title: "Switzerland Family Trip", time: "2 hours ago", img: "https://images.unsplash.com/photo-1531366936337-7c912a4589a7?auto=format&fit=crop&w=80&q=80" },
  { title: "Dubai Adventure", time: "Yesterday", img: "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=80&q=80" },
  { title: "Kerala Honeymoon", time: "2 days ago", img: "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=80&q=80" },
];

const defaultItinerary: ItineraryDay[] = [
  { day: "Day 1 • Arrival in Bali", text: "Airport pickup, hotel check-in, beach relaxation", img: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=160&q=80" },
  { day: "Day 2 • Ubud Tour", text: "Rice terraces, waterfalls, temple visit", img: "https://images.unsplash.com/photo-1558005530-a7958896ec60?auto=format&fit=crop&w=160&q=80" },
  { day: "Day 3 • Adventure Day", text: "Water sports, ATV ride, beach club", img: "https://images.unsplash.com/photo-1502680390469-be75c86b636f?auto=format&fit=crop&w=160&q=80" },
  { day: "Day 4 • Nusa Penida", text: "Island tour, Kelingking beach, snorkeling", img: "https://images.unsplash.com/photo-1518548419970-58e3b4079ab2?auto=format&fit=crop&w=160&q=80" },
  { day: "Day 5 • Sunset Cruise", text: "Relaxed morning, sunset cruise with dinner", img: "https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?auto=format&fit=crop&w=160&q=80" },
  { day: "Day 6 • Departure", text: "Leisure time, airport drop", img: "https://images.unsplash.com/photo-1436491865332-7a61a109cc05?auto=format&fit=crop&w=160&q=80" },
];

const defaultCosts: CostItem[] = [
  { label: "Flights (Est.)", value: "₹18,000" },
  { label: "Hotels (5 Nights)", value: "₹28,000" },
  { label: "Activities", value: "₹12,000" },
  { label: "Transfers", value: "₹6,800" },
  { label: "Meals", value: "₹10,000" },
];

// ─── Sidebar Component ───────────────────────────────────────────────────────

function Sidebar() {
  const [activeNav, setActiveNav] = useState("Chat");
  const nav: [string, string][] = [
    ["chat", "Chat"],
    ["suitcase", "My Trips"],
    ["calendar", "Bookings"],
    ["bookmark", "Saved"],
    ["bell", "Notifications"],
  ];

  const handleNewTrip = () => {
    window.location.reload();
  };

  return (
    <aside className="flex h-screen w-[300px] shrink-0 flex-col border-r border-slate-200 bg-white px-7 py-7">
      <div className="mb-10 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-violet-600 text-white shadow-lg shadow-violet-200">
          <PiPaperPlaneRightFill className="h-5 w-5" />
        </div>
        <div>
          <div className="text-2xl font-bold leading-none text-slate-950">Tripora</div>
          <div className="mt-1 text-xs font-medium text-slate-500">AI Travel Planner</div>
        </div>
      </div>

      <button
        onClick={handleNewTrip}
        className="mb-4 flex w-full items-center justify-center gap-2 rounded-lg bg-violet-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-violet-700 transition-colors"
      >
        <PiPlusBold className="h-4 w-4" /> New Trip
      </button>

      <nav className="space-y-1">
        {nav.map(([icon, label]) => (
          <button
            key={label}
            onClick={() => setActiveNav(label)}
            className={`flex w-full items-center gap-4 rounded-xl px-3 py-3 text-left text-[14px] font-semibold transition-colors ${activeNav === label ? "bg-violet-100 text-violet-600" : "text-slate-500 hover:bg-slate-50 hover:text-slate-700"}`}
          >
            {navIcons[icon]}
            <span className="flex-1">{label}</span>
            {label === "Notifications" && (
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-violet-600 text-[10px] font-bold text-white">2</span>
            )}
          </button>
        ))}
      </nav>

      <div className="my-6 border-t border-slate-200" />
      <div className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">Recent Chats</div>
      <div className="space-y-3">
        {recentChats.map((chat) => (
          <button key={chat.title} className="flex w-full items-center gap-3 rounded-lg p-1.5 text-left hover:bg-slate-50 transition-colors">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={chat.img} alt="" className="h-10 w-10 rounded-lg object-cover" />
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold text-slate-800">{chat.title}</div>
              <div className="mt-0.5 text-xs text-slate-400">{chat.time}</div>
            </div>
          </button>
        ))}
      </div>
      <button className="mt-3 text-xs font-bold text-violet-600 hover:text-violet-700 transition-colors">View all chats →</button>

      <div className="mt-6 rounded-xl border border-violet-200 bg-violet-50 p-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm font-bold text-slate-900">Refer &amp; Earn</div>
            <p className="mt-1 text-xs leading-4 text-slate-600">Invite friends and earn rewards!</p>
            <button className="mt-2 text-xs font-bold text-violet-600 hover:text-violet-700 transition-colors">Invite Now →</button>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-500 text-white">
            <PiGiftFill className="h-6 w-6" />
          </div>
        </div>
      </div>

      <div className="mt-auto border-t border-slate-200 pt-5">
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=80&q=80"
            alt="Ananya Sharma"
            className="h-10 w-10 rounded-full object-cover"
          />
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-bold text-slate-900">Ananya Sharma</div>
            <div className="mt-0.5 text-xs font-semibold text-violet-600">Premium Member</div>
          </div>
          <button className="text-slate-400 hover:text-slate-600 transition-colors"><PiCaretDownBold className="h-4 w-4" /></button>
        </div>
      </div>
    </aside>
  );
}

// ─── Header Component ────────────────────────────────────────────────────────

function ChatHeader() {
  const [shareToast, setShareToast] = useState(false);
  const [exportToast, setExportToast] = useState(false);

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href).catch(() => {});
    setShareToast(true);
    setTimeout(() => setShareToast(false), 2000);
  };

  const handleExport = () => {
    setExportToast(true);
    setTimeout(() => setExportToast(false), 2000);
  };

  const handleBook = () => {
    alert("Booking flow coming soon! This will create a package from your itinerary and generate a quote.");
  };

  return (
    <header className="flex h-[116px] items-center justify-between border-b border-slate-200 bg-white px-10">
      <div>
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold tracking-tight text-slate-950">Bali Getaway</h1>
          <button className="text-slate-400 hover:text-slate-600 transition-colors" title="Edit trip name">
            <PiPencilSimpleFill className="h-4 w-4" />
          </button>
        </div>
        <p className="mt-3 text-sm font-medium text-slate-500">2 Adults • 5 Nights • Budget ₹60,000 - ₹80,000</p>
      </div>
      <div className="flex items-center gap-3">
        <div className="relative">
          <button
            onClick={handleShare}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 transition-colors"
          >
            <PiShareFatFill className="h-4 w-4" /> Share
          </button>
          {shareToast && (
            <div className="absolute -bottom-10 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-white shadow-lg">
              Link copied!
            </div>
          )}
        </div>
        <div className="relative">
          <button
            onClick={handleExport}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 transition-colors"
          >
            <PiDownloadSimpleFill className="h-4 w-4" /> Export
          </button>
          {exportToast && (
            <div className="absolute -bottom-10 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-white shadow-lg">
              Export coming soon
            </div>
          )}
        </div>
        <button
          onClick={handleBook}
          className="flex items-center gap-2 rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-200 hover:bg-violet-700 transition-colors"
        >
          <PiShieldCheckFill className="h-4 w-4" /> Book This Trip
        </button>
      </div>
    </header>
  );
}

// ─── Right Panel Component ───────────────────────────────────────────────────

function RightPanel({
  itinerary,
  costs,
  total,
}: {
  itinerary: ItineraryDay[];
  costs: CostItem[];
  total: string;
}) {
  const [activeTab, setActiveTab] = useState<"itinerary" | "details">("itinerary");
  const [expanded, setExpanded] = useState(false);

  const visibleItinerary = expanded ? itinerary : itinerary.slice(0, 4);

  return (
    <aside className="w-[360px] shrink-0 border-l border-slate-100 bg-white px-5 py-8 overflow-y-auto">
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="grid grid-cols-2 border-b border-slate-200 text-center text-sm font-bold">
          <button
            onClick={() => setActiveTab("itinerary")}
            className={`py-5 transition-colors ${activeTab === "itinerary" ? "border-b-2 border-violet-600 text-violet-600" : "text-slate-400 hover:text-slate-600"}`}
          >
            Itinerary
          </button>
          <button
            onClick={() => setActiveTab("details")}
            className={`py-5 transition-colors ${activeTab === "details" ? "border-b-2 border-violet-600 text-violet-600" : "text-slate-400 hover:text-slate-600"}`}
          >
            Trip Details
          </button>
        </div>
        <div className="p-5">
          {activeTab === "itinerary" ? (
            <>
              <div className="mb-5 flex items-center justify-between">
                <h3 className="font-bold text-slate-950">Itinerary Overview</h3>
                <button
                  onClick={() => setExpanded(!expanded)}
                  className="flex items-center gap-1 text-xs font-bold text-violet-600 hover:text-violet-700 transition-colors"
                >
                  {expanded ? "Show less" : "View full itinerary"} <PiCaretRightBold className={`h-3 w-3 transition-transform ${expanded ? "rotate-90" : ""}`} />
                </button>
              </div>
              <div className="mb-5 flex items-center gap-5 text-sm font-semibold text-slate-600">
                <span className="flex items-center gap-2">
                  <PiCalendarBlankFill className="h-4 w-4" /> 5 Nights / 6 Days
                </span>
                <span className="flex items-center gap-2">
                  <PiUsersFill className="h-4 w-4" /> 2 Adults
                </span>
              </div>
              <div className="space-y-4">
                {visibleItinerary.map((item) => (
                  <div key={item.day} className="grid grid-cols-[82px_1fr] gap-4">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={item.img} alt="" className="h-[74px] w-[82px] rounded-lg object-cover" />
                    <div>
                      <div className="text-sm font-bold text-slate-900">{item.day}</div>
                      <p className="mt-1 text-sm leading-5 text-slate-500">{item.text}</p>
                    </div>
                  </div>
                ))}
              </div>
              {!expanded && itinerary.length > 4 && (
                <button
                  onClick={() => setExpanded(true)}
                  className="mt-4 w-full rounded-lg border border-slate-200 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-50 transition-colors"
                >
                  +{itinerary.length - 4} more days
                </button>
              )}
            </>
          ) : (
            <div className="space-y-5">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-400">Destination</div>
                <div className="mt-1 text-sm font-semibold text-slate-900">Bali, Indonesia</div>
              </div>
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-400">Duration</div>
                <div className="mt-1 text-sm font-semibold text-slate-900">5 Nights / 6 Days</div>
              </div>
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-400">Travelers</div>
                <div className="mt-1 text-sm font-semibold text-slate-900">2 Adults</div>
              </div>
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-400">Budget Range</div>
                <div className="mt-1 text-sm font-semibold text-slate-900">₹60,000 - ₹80,000</div>
              </div>
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-400">Trip Style</div>
                <div className="mt-1 flex flex-wrap gap-2">
                  {["Relaxation", "Adventure", "Nature", "Culture"].map((tag) => (
                    <span key={tag} className="rounded-full bg-violet-100 px-3 py-1 text-xs font-semibold text-violet-600">{tag}</span>
                  ))}
                </div>
              </div>
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-400">Status</div>
                <div className="mt-1 flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  <span className="text-sm font-semibold text-emerald-600">Draft — Planning</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="mb-5 font-bold text-slate-950">Estimated Cost Summary</h3>
        <div className="space-y-4 text-sm">
          {costs.map((item) => (
            <div key={item.label} className="flex justify-between text-slate-600">
              <span>{item.label}</span>
              <span className="font-semibold">{item.value}</span>
            </div>
          ))}
        </div>
        <div className="mt-5 border-t border-slate-200 pt-5">
          <div className="flex justify-between">
            <span className="font-bold text-slate-900">Total (Per Person)</span>
            <span className="text-xl font-extrabold text-violet-600">{total}</span>
          </div>
        </div>
      </div>
    </aside>
  );
}

// ─── Chat Area Component ─────────────────────────────────────────────────────

function ChatArea({
  messages,
  isLoading,
  error,
  onSendMessage,
  onSuggestionClick,
}: {
  messages: ChatMessage[];
  isLoading: boolean;
  error: string | null;
  onSendMessage: (message: string) => void;
  onSuggestionClick: (suggestion: string) => void;
}) {
  const [inputValue, setInputValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSend = () => {
    const trimmed = inputValue.trim();
    if (!trimmed || isLoading) return;
    onSendMessage(trimmed);
    setInputValue("");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <section className="flex min-w-0 flex-1 flex-col bg-white">
      <ChatHeader />
      <div className="flex-1 overflow-y-auto px-12 py-8">
        <div className="mx-auto max-w-[1060px]">
          {messages.map((msg) => (
            <div key={msg.id}>
              {msg.role === "assistant" ? (
                <div className="mb-8 flex gap-5">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-violet-200 bg-violet-50 text-violet-600">
                    <PiMagicWandFill className="h-6 w-6" />
                  </div>
                  <div className="max-w-[620px] rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                    <div className="text-[15px] leading-6 text-slate-800 whitespace-pre-wrap">{msg.content}</div>
                    {msg.tripCard && (
                      <div className="mt-5 grid grid-cols-[220px_1fr] gap-8 rounded-xl border border-slate-100 bg-white p-0">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={msg.tripCard.image}
                          alt={msg.tripCard.title}
                          className="h-[320px] w-[220px] rounded-xl object-cover"
                        />
                        <div className="py-4 pr-4">
                          <div className="flex items-center gap-3">
                            <h2 className="text-2xl font-bold text-slate-950">{msg.tripCard.title}</h2>
                            <span className="rounded-full bg-violet-100 px-3 py-1 text-xs font-bold text-violet-600">
                              Recommended
                            </span>
                          </div>
                          <div className="mt-4 flex items-center gap-7 text-sm font-medium text-slate-600">
                            <span className="flex items-center gap-2">
                              <PiCalendarBlankFill className="h-4 w-4" /> {msg.tripCard.duration}
                            </span>
                            <span className="flex items-center gap-2">
                              <PiUsersFill className="h-4 w-4" /> {msg.tripCard.travelers}
                            </span>
                          </div>
                          <h3 className="mt-7 font-bold text-slate-900">Highlights</h3>
                          <ul className="mt-4 space-y-3 text-sm text-slate-700">
                            {msg.tripCard.highlights.map((item) => (
                              <li key={item} className="flex items-center gap-3">
                                <PiCheckCircleFill className="h-5 w-5 text-emerald-500" /> {item}
                              </li>
                            ))}
                          </ul>
                          <div className="mt-7 border-t border-slate-200 pt-6">
                            <div className="grid grid-cols-2 gap-8">
                              <div>
                                <div className="text-sm font-bold text-slate-700">Estimated Budget</div>
                                <div className="mt-2 text-2xl font-extrabold text-violet-600">
                                  {msg.tripCard.estimatedBudget}
                                </div>
                                <div className="mt-2 text-sm text-slate-500">{msg.tripCard.budgetNote}</div>
                              </div>
                              <div>
                                <div className="text-sm font-bold text-slate-700">Trip Type</div>
                                <div className="mt-2 text-sm leading-6 text-slate-600">{msg.tripCard.tripType}</div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                    <div className="mt-3 text-right text-xs text-slate-400">{msg.timestamp}</div>
                  </div>
                </div>
              ) : (
                <div className="mb-8 flex justify-end">
                  <div className="max-w-[640px] rounded-2xl border border-violet-100 bg-violet-50 p-6 shadow-sm">
                    <p className="text-[15px] leading-6 text-slate-800 whitespace-pre-wrap">{msg.content}</p>
                    <div className="mt-3 text-right text-xs text-slate-400">
                      {msg.timestamp} <span className="ml-2 text-blue-500">✓✓</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}

          {isLoading && (
            <div className="mb-8 flex gap-5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-violet-200 bg-violet-50 text-violet-600">
                <PiMagicWandFill className="h-6 w-6" />
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex items-center gap-2 text-sm text-slate-500">
                  <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-violet-400" />
                  <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-violet-400 [animation-delay:0.2s]" />
                  <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-violet-400 [animation-delay:0.4s]" />
                  <span className="ml-2">Thinking...</span>
                </div>
              </div>
            </div>
          )}

          {error && (
            <div className="mb-8 flex justify-center">
              <div className="rounded-xl border border-red-200 bg-red-50 px-6 py-3 text-sm text-red-600">
                {error}
              </div>
            </div>
          )}

          {/* Quick-action suggestion buttons */}
          {messages.length > 0 && !isLoading && (
            <div className="mt-6 flex flex-wrap justify-center gap-4">
              {["Show full itinerary", "Change budget", "More adventure", "Add spa experience"].map((btn) => (
                <button
                  key={btn}
                  onClick={() => onSuggestionClick(btn)}
                  className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-bold text-violet-600 shadow-sm hover:bg-slate-50"
                >
                  <PiMagicWandFill className="h-4 w-4" /> {btn}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Message input bar */}
      <div className="px-14 pb-6">
        <div className="mx-auto max-w-[1030px] rounded-2xl border border-slate-200 bg-white px-7 py-5 shadow-xl shadow-slate-200">
          <div className="flex items-center gap-4">
            <PiPaperclipBold className="h-5 w-5 text-slate-400" />
            <input
              ref={inputRef}
              className="min-w-0 flex-1 border-0 bg-transparent text-[15px] text-slate-700 outline-none placeholder:text-slate-400"
              placeholder="Ask anything... (e.g., add Uluwatu temple, change hotel, reduce budget)"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isLoading}
              aria-label="Chat message input"
            />
            <PiMicrophoneFill className="h-5 w-5 text-slate-400" />
            <button
              onClick={handleSend}
              disabled={isLoading || !inputValue.trim()}
              className="flex h-14 w-14 items-center justify-center rounded-full bg-violet-600 text-white shadow-lg shadow-violet-200 disabled:opacity-50"
              aria-label="Send message"
            >
              <PiPaperPlaneRightFill className="h-5 w-5" />
            </button>
          </div>
        </div>
        <p className="mt-4 text-center text-xs text-slate-400">AI can make mistakes. Please verify important details.</p>
      </div>
    </section>
  );
}

// ─── API Integration ─────────────────────────────────────────────────────────

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "/api";

interface AIIntentResponse {
  intent: {
    destination: string | null;
    dates: { start: string; end: string } | null;
    nights: number | null;
    people: number | null;
    budget: { min: number; max: number; currency: string } | null;
    preferences: string[];
    travel_style: string[];
  };
}

interface AIItineraryResponse {
  itinerary: {
    destination: string;
    duration: { nights: number; days: number };
    travelers: number;
    highlights: string[];
    estimated_budget: number;
    trip_type: string[];
    days: {
      day_number: number;
      title: string;
      description: string;
      activities: { name: string; description: string }[];
      image_url: string;
    }[];
  };
}

async function sendChatMessage(
  message: string,
  conversationHistory: { role: string; content: string }[]
): Promise<AIIntentResponse> {
  const res = await fetch(`${API_BASE_URL}/ai/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, conversation_history: conversationHistory }),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || `Request failed with status ${res.status}`);
  }
  return res.json();
}

async function generateItinerary(intent: AIIntentResponse["intent"]): Promise<AIItineraryResponse> {
  const res = await fetch(`${API_BASE_URL}/ai/itinerary`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ intent }),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || `Request failed with status ${res.status}`);
  }
  return res.json();
}

// ─── Main Page Component ─────────────────────────────────────────────────────

const initialMessages: ChatMessage[] = [
  {
    id: "welcome",
    role: "assistant",
    content: "Hi Ananya! 👋\n\nI'm your AI travel assistant. Tell me what kind of trip you have in mind.",
    timestamp: "10:30 AM",
  },
  {
    id: "user-1",
    role: "user",
    content: "I want a 5 nights trip to Bali for 2 people in a relaxed budget.\nWe love beaches, adventure activities and good food.",
    timestamp: "10:31 AM",
  },
  {
    id: "ai-response-1",
    role: "assistant",
    content: "Perfect! I've crafted a 5-night Bali trip for you and your partner with a mix of beach relaxation, adventure, and amazing food experiences.",
    timestamp: "10:31 AM",
    tripCard: {
      title: "Bali 5 Nights Getaway",
      image: "https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=600&q=90",
      duration: "5 Nights / 6 Days",
      travelers: "2 Adults",
      highlights: [
        "Stay in a prime location near the beach",
        "Ubud day tour with waterfalls & rice terraces",
        "Water sports, temple visits & sunset cruise",
        "Private airport transfers",
      ],
      estimatedBudget: "₹74,800",
      budgetNote: "per person",
      tripType: "Relaxation, Adventure,\nNature, Culture",
    },
  },
];

export default function ChatPage() {
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [itinerary, setItinerary] = useState<ItineraryDay[]>(defaultItinerary);
  const [costs, setCosts] = useState<CostItem[]>(defaultCosts);
  const [total, setTotal] = useState("₹74,800");

  const conversationHistoryRef = useRef<{ role: string; content: string }[]>([
    { role: "assistant", content: "Hi Ananya! 👋\n\nI'm your AI travel assistant. Tell me what kind of trip you have in mind." },
    { role: "user", content: "I want a 5 nights trip to Bali for 2 people in a relaxed budget.\nWe love beaches, adventure activities and good food." },
    { role: "assistant", content: "Perfect! I've crafted a 5-night Bali trip for you and your partner with a mix of beach relaxation, adventure, and amazing food experiences." },
  ]);

  const formatTime = () => {
    const now = new Date();
    return now.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true });
  };

  const handleSendMessage = useCallback(async (message: string) => {
    setError(null);

    // Add user message to chat
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: message,
      timestamp: formatTime(),
    };
    setMessages((prev) => [...prev, userMsg]);
    conversationHistoryRef.current.push({ role: "user", content: message });

    setIsLoading(true);

    try {
      // Step 1: Parse intent
      const intentResponse = await sendChatMessage(message, conversationHistoryRef.current);
      const intent = intentResponse.intent;

      // Step 2: If we have enough data, generate itinerary
      let tripCard: TripCard | null = null;
      let responseText = "I've noted your preferences. Could you tell me more about what you're looking for?";

      if (intent.destination) {
        try {
          const itineraryResponse = await generateItinerary(intent);
          const itin = itineraryResponse.itinerary;

          responseText = `Great choice! I've put together a ${itin.destination} itinerary for you with ${itin.duration.nights} nights of ${itin.trip_type.join(", ").toLowerCase()}.`;

          tripCard = {
            title: `${itin.destination} ${itin.duration.nights} Nights Getaway`,
            image: itin.days[0]?.image_url || "https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=600&q=90",
            duration: `${itin.duration.nights} Nights / ${itin.duration.days} Days`,
            travelers: `${itin.travelers} Adults`,
            highlights: itin.highlights.slice(0, 4),
            estimatedBudget: `₹${itin.estimated_budget.toLocaleString()}`,
            budgetNote: "per person",
            tripType: itin.trip_type.join(", "),
          };

          // Update right panel itinerary
          const newItinerary: ItineraryDay[] = itin.days.map((day) => ({
            day: `Day ${day.day_number} • ${day.title}`,
            text: day.description,
            img: day.image_url || defaultItinerary[0].img,
          }));
          setItinerary(newItinerary);

          // Update cost total
          setTotal(`₹${itin.estimated_budget.toLocaleString()}`);
        } catch {
          // If itinerary generation fails, still show intent acknowledgment
          responseText = `I understand you're interested in ${intent.destination}. Let me work on your itinerary. Could you share more details about your preferences?`;
        }
      }

      const aiMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        role: "assistant",
        content: responseText,
        timestamp: formatTime(),
        tripCard,
      };
      setMessages((prev) => [...prev, aiMsg]);
      conversationHistoryRef.current.push({ role: "assistant", content: responseText });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Something went wrong. Please try again.";
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleSuggestionClick = useCallback(
    (suggestion: string) => {
      handleSendMessage(suggestion);
    },
    [handleSendMessage]
  );

  return (
    <div className="h-screen w-full overflow-hidden bg-white font-sans text-slate-950">
      <div className="flex h-full">
        <Sidebar />
        <ChatArea
          messages={messages}
          isLoading={isLoading}
          error={error}
          onSendMessage={handleSendMessage}
          onSuggestionClick={handleSuggestionClick}
        />
        <RightPanel itinerary={itinerary} costs={costs} total={total} />
      </div>
    </div>
  );
}
