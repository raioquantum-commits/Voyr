"use client";

import React from "react";
import {
  PiPaperPlaneRightFill,
  PiPlusBold,
  PiChatCircleDotsFill,
  PiBriefcaseFill,
  PiCalendarBlankFill,
  PiBookmarkSimpleFill,
  PiBellFill,
  PiGiftFill,
  PiCaretDownBold,
  PiMapPinFill,
} from "react-icons/pi";

// ─── Types ───────────────────────────────────────────────────────────────────

export interface SidebarConversation {
  id: string;
  title: string;
  destination: string | null;
  updated_at: string;
}

// ─── Constants ───────────────────────────────────────────────────────────────

const navItems: { icon: React.ReactNode; label: string; href: string }[] = [
  { icon: <PiChatCircleDotsFill className="h-[18px] w-[18px]" />, label: "Chat", href: "/chat" },
  { icon: <PiBriefcaseFill className="h-[18px] w-[18px]" />, label: "My Trips", href: "/trips" },
  { icon: <PiCalendarBlankFill className="h-[18px] w-[18px]" />, label: "Bookings", href: "/bookings" },
  { icon: <PiBookmarkSimpleFill className="h-[18px] w-[18px]" />, label: "Saved", href: "/saved" },
  { icon: <PiBellFill className="h-[18px] w-[18px]" />, label: "Notifications", href: "/notifications" },
];

const DESTINATION_IMAGES: Record<string, string> = {
  Bali: "https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=80&q=80",
  Switzerland: "https://images.unsplash.com/photo-1531366936337-7c912a4589a7?auto=format&fit=crop&w=80&q=80",
  Dubai: "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=80&q=80",
  Thailand: "https://images.unsplash.com/photo-1528181304800-259b08848526?auto=format&fit=crop&w=80&q=80",
  Japan: "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=80&q=80",
  Europe: "https://images.unsplash.com/photo-1467269204594-9661b134dd2b?auto=format&fit=crop&w=80&q=80",
};

const DEFAULT_CHAT_IMG = "https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?auto=format&fit=crop&w=80&q=80";

// Fallback static chats when no DB conversations are available
const fallbackChats = [
  { title: "Bali 5 Nights Trip", time: "Just now", img: DESTINATION_IMAGES.Bali },
  { title: "Switzerland Family Trip", time: "2 hours ago", img: DESTINATION_IMAGES.Switzerland },
  { title: "Dubai Adventure", time: "Yesterday", img: DESTINATION_IMAGES.Dubai },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getImageForConversation(conv: SidebarConversation): string {
  if (conv.destination) {
    for (const [key, url] of Object.entries(DESTINATION_IMAGES)) {
      if (conv.destination.toLowerCase().includes(key.toLowerCase())) return url;
    }
  }
  return DEFAULT_CHAT_IMG;
}

function formatRelativeTime(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

// ─── Component ───────────────────────────────────────────────────────────────

export default function AppShell({
  children,
  activePage,
  conversations,
  activeConversationId,
  onConversationClick,
  onNewChat,
}: {
  children: React.ReactNode;
  activePage: string;
  conversations?: SidebarConversation[];
  activeConversationId?: string | null;
  onConversationClick?: (id: string) => void;
  onNewChat?: () => void;
}) {
  const hasDbConversations = conversations && conversations.length > 0;

  return (
    <div className="flex h-screen w-full overflow-hidden bg-slate-50 font-sans text-slate-950">
      {/* Sidebar */}
      <aside className="flex h-screen w-[260px] shrink-0 flex-col border-r border-slate-200 bg-white px-5 py-6">
        {/* Logo */}
        <a href="/" className="mb-8 flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-violet-600 text-white shadow-md shadow-violet-200">
            <PiPaperPlaneRightFill className="h-4 w-4" />
          </div>
          <div>
            <div className="text-lg font-bold leading-none text-slate-950">Tripora</div>
            <div className="mt-0.5 text-[10px] font-medium text-slate-400">AI Travel Planner</div>
          </div>
        </a>

        {/* New Trip */}
        <button
          onClick={onNewChat}
          className="btn-press mb-4 flex w-full items-center justify-center gap-2 rounded-lg bg-violet-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm shadow-violet-200 transition-all duration-200 hover:bg-violet-700 hover:shadow-md hover:shadow-violet-200"
        >
          <PiPlusBold className="h-3.5 w-3.5 transition-transform duration-200 group-hover:rotate-90" /> New Trip
        </button>

        {/* Nav */}
        <nav className="space-y-0.5">
          {navItems.map((item) => {
            const isActive = item.label === activePage;
            return (
              <a
                key={item.label}
                href={item.href}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-semibold transition-all duration-200 ${
                  isActive
                    ? "bg-violet-100 text-violet-600 shadow-sm"
                    : "text-slate-500 hover:bg-slate-50 hover:text-slate-700 hover:translate-x-0.5"
                }`}
              >
                {item.icon}
                <span className="flex-1">{item.label}</span>
                {item.label === "Notifications" && (
                  <span className="flex h-[18px] min-w-[18px] animate-bounce-in items-center justify-center rounded-full bg-violet-600 px-1 text-[10px] font-bold text-white">
                    2
                  </span>
                )}
              </a>
            );
          })}
        </nav>

        {/* Divider */}
        <div className="my-5 border-t border-slate-100" />

        {/* Recent Chats — dynamic from DB or fallback */}
        <div className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">Recent Chats</div>
        <div className="flex-1 space-y-1 overflow-y-auto">
          {hasDbConversations
            ? conversations.map((conv, idx) => (
                <button
                  key={conv.id}
                  onClick={() => onConversationClick?.(conv.id)}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left transition-all duration-200 animate-slide-up-sm ${
                    activeConversationId === conv.id
                      ? "bg-violet-50 ring-1 ring-violet-200 shadow-sm"
                      : "hover:bg-slate-50 hover:translate-x-0.5"
                  }`}
                  style={{ animationDelay: `${idx * 50}ms` }}
                >
                  {conv.destination ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={getImageForConversation(conv)}
                      alt=""
                      className="h-8 w-8 rounded-md object-cover"
                    />
                  ) : (
                    <div className="flex h-8 w-8 items-center justify-center rounded-md bg-slate-100">
                      <PiMapPinFill className="h-4 w-4 text-slate-400" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold text-slate-700">{conv.title}</div>
                    <div className="text-[10px] text-slate-400">{formatRelativeTime(conv.updated_at)}</div>
                  </div>
                </button>
              ))
            : fallbackChats.map((chat) => (
                <a
                  key={chat.title}
                  href="/chat"
                  className="flex items-center gap-2.5 rounded-lg px-2 py-2 hover:bg-slate-50 transition-colors"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={chat.img} alt="" className="h-8 w-8 rounded-md object-cover" />
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold text-slate-700">{chat.title}</div>
                    <div className="text-[10px] text-slate-400">{chat.time}</div>
                  </div>
                </a>
              ))}
        </div>

        {/* Refer card */}
        <div className="mt-5 rounded-lg border border-violet-200 bg-violet-50 p-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-500 text-white">
              <PiGiftFill className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-800">Refer & Earn</div>
              <a href="#" className="text-[10px] font-semibold text-violet-600 hover:text-violet-700">Invite Now &rarr;</a>
            </div>
          </div>
        </div>

        {/* User */}
        <div className="mt-auto border-t border-slate-100 pt-4">
          <div className="flex items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=80&q=80"
              alt="User"
              className="h-9 w-9 rounded-full object-cover"
            />
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-bold text-slate-800">Ananya Sharma</div>
              <div className="text-[10px] font-semibold text-violet-600">Premium Member</div>
            </div>
            <button className="text-slate-400 hover:text-slate-600 transition-colors">
              <PiCaretDownBold className="h-3 w-3" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 animate-fade-in overflow-y-auto">
        {children}
      </main>
    </div>
  );
}
