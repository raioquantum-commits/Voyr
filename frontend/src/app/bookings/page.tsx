"use client";

import React from "react";
import { PiCalendarCheckFill, PiCheckCircleFill, PiClockFill, PiXCircleFill, PiPaperPlaneRightFill, PiReceiptFill } from "react-icons/pi";

const bookings = [
  {
    id: "BK-20260315-001",
    trip: "Bali 5 Nights Getaway",
    date: "Mar 15 – Mar 21, 2026",
    amount: "₹1,49,600",
    status: "Confirmed",
    statusIcon: <PiCheckCircleFill className="h-4 w-4" />,
    statusColor: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  {
    id: "BK-20260405-002",
    trip: "Dubai Adventure",
    date: "Apr 5 – Apr 10, 2026",
    amount: "₹2,20,000",
    status: "Pending Confirmation",
    statusIcon: <PiClockFill className="h-4 w-4" />,
    statusColor: "bg-amber-50 text-amber-700 border-amber-200",
  },
  {
    id: "BK-20251220-003",
    trip: "Kerala Honeymoon",
    date: "Dec 20 – Dec 26, 2025",
    amount: "₹88,400",
    status: "Completed",
    statusIcon: <PiCheckCircleFill className="h-4 w-4" />,
    statusColor: "bg-slate-50 text-slate-500 border-slate-200",
  },
  {
    id: "BK-20251105-004",
    trip: "Goa Weekend",
    date: "Nov 5 – Nov 8, 2025",
    amount: "₹32,000",
    status: "Cancelled",
    statusIcon: <PiXCircleFill className="h-4 w-4" />,
    statusColor: "bg-red-50 text-red-600 border-red-200",
  },
];

export default function BookingsPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white px-8 py-6">
        <div className="mx-auto max-w-5xl flex items-center justify-between">
          <a href="/chat" className="flex items-center gap-2">
            <PiPaperPlaneRightFill className="h-5 w-5 text-violet-600" />
            <span className="text-lg font-bold text-slate-900">Tripora</span>
          </a>
          <a href="/chat" className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-700 transition-colors">
            + New Trip
          </a>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-8 py-10">
        <div className="mb-8">
          <h1 className="flex items-center gap-3 text-2xl font-bold text-slate-900">
            <PiCalendarCheckFill className="h-7 w-7 text-violet-600" /> Bookings
          </h1>
          <p className="mt-2 text-sm text-slate-500">Track all your confirmed, pending, and past bookings.</p>
        </div>

        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50">
                <th className="px-6 py-4 font-semibold text-slate-500">Booking ID</th>
                <th className="px-6 py-4 font-semibold text-slate-500">Trip</th>
                <th className="px-6 py-4 font-semibold text-slate-500">Dates</th>
                <th className="px-6 py-4 font-semibold text-slate-500">Amount</th>
                <th className="px-6 py-4 font-semibold text-slate-500">Status</th>
                <th className="px-6 py-4 font-semibold text-slate-500"></th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((b) => (
                <tr key={b.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4 font-mono text-xs text-slate-500">{b.id}</td>
                  <td className="px-6 py-4 font-semibold text-slate-900">{b.trip}</td>
                  <td className="px-6 py-4 text-slate-600">{b.date}</td>
                  <td className="px-6 py-4 font-semibold text-slate-900">{b.amount}</td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${b.statusColor}`}>
                      {b.statusIcon} {b.status}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <button className="flex items-center gap-1 text-xs font-semibold text-violet-600 hover:text-violet-700">
                      <PiReceiptFill className="h-3.5 w-3.5" /> View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}
