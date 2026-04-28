"use client";

import React, { useState } from "react";
import { PiBellFill, PiCheckCircleFill, PiInfoFill, PiWarningFill, PiGiftFill, PiPaperPlaneRightFill } from "react-icons/pi";

interface Notification {
  id: string;
  title: string;
  body: string;
  time: string;
  read: boolean;
  type: "success" | "info" | "warning" | "promo";
}

const initialNotifications: Notification[] = [
  {
    id: "1",
    title: "Booking Confirmed",
    body: "Your Bali 5 Nights Getaway has been confirmed. Travel documents will be sent to your email shortly.",
    time: "2 hours ago",
    read: false,
    type: "success",
  },
  {
    id: "2",
    title: "Payment Received",
    body: "Payment of ₹1,49,600 for booking BK-20260315-001 has been successfully processed.",
    time: "3 hours ago",
    read: false,
    type: "info",
  },
  {
    id: "3",
    title: "Quote Expiring Soon",
    body: "Your quote for Dubai Adventure expires in 12 hours. Complete payment to secure your booking.",
    time: "5 hours ago",
    read: true,
    type: "warning",
  },
  {
    id: "4",
    title: "Refer & Earn: ₹2,000 Credit",
    body: "Your friend Priya just booked a trip! You've earned ₹2,000 in travel credits.",
    time: "1 day ago",
    read: true,
    type: "promo",
  },
  {
    id: "5",
    title: "Documents Ready",
    body: "Your travel documents for Kerala Honeymoon are ready for download — invoice, itinerary, and vouchers.",
    time: "3 days ago",
    read: true,
    type: "success",
  },
  {
    id: "6",
    title: "New Destination: Vietnam",
    body: "We've added Vietnam packages starting from ₹24,999. Check out Hanoi, Ha Long Bay, and Ho Chi Minh City.",
    time: "5 days ago",
    read: true,
    type: "info",
  },
];

const typeConfig = {
  success: { icon: <PiCheckCircleFill className="h-5 w-5" />, color: "text-emerald-500", bg: "bg-emerald-50" },
  info: { icon: <PiInfoFill className="h-5 w-5" />, color: "text-blue-500", bg: "bg-blue-50" },
  warning: { icon: <PiWarningFill className="h-5 w-5" />, color: "text-amber-500", bg: "bg-amber-50" },
  promo: { icon: <PiGiftFill className="h-5 w-5" />, color: "text-violet-500", bg: "bg-violet-50" },
};

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState(initialNotifications);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const markRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => n.id === id ? { ...n, read: true } : n));
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white px-8 py-6">
        <div className="mx-auto max-w-3xl flex items-center justify-between">
          <a href="/chat" className="flex items-center gap-2">
            <PiPaperPlaneRightFill className="h-5 w-5 text-violet-600" />
            <span className="text-lg font-bold text-slate-900">Tripora</span>
          </a>
          <a href="/chat" className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-700 transition-colors">
            + New Trip
          </a>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-8 py-10">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="flex items-center gap-3 text-2xl font-bold text-slate-900">
              <PiBellFill className="h-7 w-7 text-violet-600" /> Notifications
              {unreadCount > 0 && (
                <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-violet-600 px-1.5 text-xs font-bold text-white">{unreadCount}</span>
              )}
            </h1>
          </div>
          {unreadCount > 0 && (
            <button onClick={markAllRead} className="text-sm font-semibold text-violet-600 hover:text-violet-700 transition-colors">
              Mark all as read
            </button>
          )}
        </div>

        <div className="space-y-2">
          {notifications.map((n) => {
            const config = typeConfig[n.type];
            return (
              <button
                key={n.id}
                onClick={() => markRead(n.id)}
                className={`flex w-full items-start gap-4 rounded-xl border p-4 text-left transition-colors ${
                  n.read
                    ? "border-slate-100 bg-white hover:bg-slate-50"
                    : "border-violet-200 bg-violet-50/50 hover:bg-violet-50"
                }`}
              >
                <div className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${config.bg} ${config.color}`}>
                  {config.icon}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className={`text-sm font-semibold ${n.read ? "text-slate-700" : "text-slate-900"}`}>{n.title}</h3>
                    {!n.read && <span className="h-2 w-2 rounded-full bg-violet-600" />}
                  </div>
                  <p className="mt-1 text-sm leading-relaxed text-slate-500">{n.body}</p>
                  <p className="mt-2 text-xs text-slate-400">{n.time}</p>
                </div>
              </button>
            );
          })}
        </div>
      </main>
    </div>
  );
}
