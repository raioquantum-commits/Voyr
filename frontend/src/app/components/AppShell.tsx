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
} from "react-icons/pi";

const navItems: { icon: React.ReactNode; label: string; href: string }[] = [
  { icon: <PiChatCircleDotsFill className="h-[18px] w-[18px]" />, label: "Chat", href: "/chat" },
  { icon: <PiBriefcaseFill className="h-[18px] w-[18px]" />, label: "My Trips", href: "/trips" },
  { icon: <PiCalendarBlankFill className="h-[18px] w-[18px]" />, label: "Bookings", href: "/bookings" },
  { icon: <PiBookmarkSimpleFill className="h-[18px] w-[18px]" />, label: "Saved", href: "/saved" },
  { icon: <PiBellFill className="h-[18px] w-[18px]" />, label: "Notifications", href: "/notifications" },
];

const recentChats = [
  { title: "Bali 5 Nights Trip", time: "Just now", img: "https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=80&q=80" },
  { title: "Switzerland Family Trip", time: "2 hours ago", img: "https://images.unsplash.com/photo-1531366936337-7c912a4589a7?auto=format&fit=crop&w=80&q=80" },
  { title: "Dubai Adventure", time: "Yesterday", img: "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=80&q=80" },
];

export default function AppShell({
  children,
  activePage,
}: {
  children: React.ReactNode;
  activePage: string;
}) {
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
        <a
          href="/chat"
          className="mb-4 flex w-full items-center justify-center gap-2 rounded-lg bg-violet-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-violet-700 transition-colors"
        >
          <PiPlusBold className="h-3.5 w-3.5" /> New Trip
        </a>

        {/* Nav */}
        <nav className="space-y-0.5">
          {navItems.map((item) => {
            const isActive = item.label === activePage;
            return (
              <a
                key={item.label}
                href={item.href}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-semibold transition-colors ${
                  isActive
                    ? "bg-violet-100 text-violet-600"
                    : "text-slate-500 hover:bg-slate-50 hover:text-slate-700"
                }`}
              >
                {item.icon}
                <span className="flex-1">{item.label}</span>
                {item.label === "Notifications" && (
                  <span className="flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-violet-600 px-1 text-[10px] font-bold text-white">
                    2
                  </span>
                )}
              </a>
            );
          })}
        </nav>

        {/* Divider */}
        <div className="my-5 border-t border-slate-100" />

        {/* Recent Chats */}
        <div className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">Recent Chats</div>
        <div className="space-y-1">
          {recentChats.map((chat) => (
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
      <main className="flex-1 overflow-y-auto">
        {children}
      </main>
    </div>
  );
}
