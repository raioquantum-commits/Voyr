"use client";

import React, { useState } from "react";
import { PiBellFill } from "react-icons/pi";
import AppShell from "../components/AppShell";

interface Notification {
  id: string;
  title: string;
  body: string;
  time: string;
  read: boolean;
  accent: string;
}

const initialNotifications: Notification[] = [
  {
    id: "1",
    title: "Booking Confirmed",
    body: "Your Bali 5 Nights Getaway has been confirmed. Travel documents will be sent to your email shortly.",
    time: "2 hours ago",
    read: false,
    accent: "bg-emerald-500",
  },
  {
    id: "2",
    title: "Payment Received",
    body: "Payment of ₹1,49,600 for booking BK-20260315-001 has been successfully processed.",
    time: "3 hours ago",
    read: false,
    accent: "bg-blue-500",
  },
  {
    id: "3",
    title: "Quote Expiring Soon",
    body: "Your quote for Dubai Adventure expires in 12 hours. Complete payment to secure your booking.",
    time: "5 hours ago",
    read: true,
    accent: "bg-amber-500",
  },
  {
    id: "4",
    title: "Refer & Earn: ₹2,000 Credit",
    body: "Your friend Priya just booked a trip! You've earned ₹2,000 in travel credits.",
    time: "1 day ago",
    read: true,
    accent: "bg-violet-500",
  },
  {
    id: "5",
    title: "Documents Ready",
    body: "Your travel documents for Kerala Honeymoon are ready for download.",
    time: "3 days ago",
    read: true,
    accent: "bg-emerald-500",
  },
  {
    id: "6",
    title: "New Destination: Vietnam",
    body: "We've added Vietnam packages starting from ₹24,999.",
    time: "5 days ago",
    read: true,
    accent: "bg-blue-500",
  },
];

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
    <AppShell activePage="Notifications">
      <div className="px-10 py-10">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="flex items-center gap-3 text-2xl font-bold text-slate-900">
              <PiBellFill className="h-7 w-7 text-violet-600" /> Notifications
              {unreadCount > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-violet-600 px-1.5 text-[10px] font-bold text-white">{unreadCount}</span>
              )}
            </h1>
            <p className="mt-2 text-sm text-slate-500">Stay updated on your bookings, payments, and offers.</p>
          </div>
          {unreadCount > 0 && (
            <button onClick={markAllRead} className="text-sm font-semibold text-violet-600 hover:text-violet-700 transition-colors">
              Mark all as read
            </button>
          )}
        </div>

        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          {notifications.map((n, i) => (
            <button
              key={n.id}
              onClick={() => markRead(n.id)}
              className={`flex w-full items-start gap-4 px-6 py-4 text-left transition-colors ${
                i !== notifications.length - 1 ? "border-b border-slate-100" : ""
              } ${n.read ? "hover:bg-slate-50/50" : "bg-violet-50/30 hover:bg-violet-50/50"}`}
            >
              {/* Left accent bar */}
              <div className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.read ? "bg-slate-200" : n.accent}`} />

              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-4">
                  <h3 className={`text-sm ${n.read ? "font-medium text-slate-600" : "font-semibold text-slate-900"}`}>
                    {n.title}
                  </h3>
                  <span className="shrink-0 text-xs text-slate-400">{n.time}</span>
                </div>
                <p className="mt-1 text-sm leading-relaxed text-slate-500">{n.body}</p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
