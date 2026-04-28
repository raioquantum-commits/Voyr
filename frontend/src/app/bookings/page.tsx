"use client";

import React from "react";
import { PiCalendarCheckFill, PiCheckCircleFill, PiClockFill, PiXCircleFill, PiReceiptFill } from "react-icons/pi";
import AppShell from "../components/AppShell";

const bookings = [
  {
    id: "BK-20260315-001",
    trip: "Bali 5 Nights Getaway",
    date: "Mar 15 – Mar 21, 2026",
    amount: "₹1,49,600",
    status: "Confirmed",
    statusIcon: <PiCheckCircleFill className="h-3.5 w-3.5" />,
    statusColor: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  {
    id: "BK-20260405-002",
    trip: "Dubai Adventure",
    date: "Apr 5 – Apr 10, 2026",
    amount: "₹2,20,000",
    status: "Pending Confirmation",
    statusIcon: <PiClockFill className="h-3.5 w-3.5" />,
    statusColor: "bg-amber-50 text-amber-700 border-amber-200",
  },
  {
    id: "BK-20251220-003",
    trip: "Kerala Honeymoon",
    date: "Dec 20 – Dec 26, 2025",
    amount: "₹88,400",
    status: "Completed",
    statusIcon: <PiCheckCircleFill className="h-3.5 w-3.5" />,
    statusColor: "bg-slate-50 text-slate-500 border-slate-200",
  },
  {
    id: "BK-20251105-004",
    trip: "Goa Weekend",
    date: "Nov 5 – Nov 8, 2025",
    amount: "₹32,000",
    status: "Cancelled",
    statusIcon: <PiXCircleFill className="h-3.5 w-3.5" />,
    statusColor: "bg-red-50 text-red-600 border-red-200",
  },
];

export default function BookingsPage() {
  return (
    <AppShell activePage="Bookings">
      <div className="px-10 py-10">
        <div className="mb-8">
          <h1 className="flex items-center gap-3 text-2xl font-bold text-slate-900">
            <PiCalendarCheckFill className="h-7 w-7 text-violet-600" /> Bookings
          </h1>
          <p className="mt-2 text-sm text-slate-500">Track all your confirmed, pending, and past bookings.</p>
        </div>

        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/80">
                <th className="px-6 py-3.5 text-xs font-semibold uppercase tracking-wider text-slate-400">Booking ID</th>
                <th className="px-6 py-3.5 text-xs font-semibold uppercase tracking-wider text-slate-400">Trip</th>
                <th className="px-6 py-3.5 text-xs font-semibold uppercase tracking-wider text-slate-400">Dates</th>
                <th className="px-6 py-3.5 text-xs font-semibold uppercase tracking-wider text-slate-400">Amount</th>
                <th className="px-6 py-3.5 text-xs font-semibold uppercase tracking-wider text-slate-400">Status</th>
                <th className="px-6 py-3.5"></th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((b) => (
                <tr key={b.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50/50 transition-colors">
                  <td className="px-6 py-4 font-mono text-xs text-slate-400">{b.id}</td>
                  <td className="px-6 py-4 font-semibold text-slate-800">{b.trip}</td>
                  <td className="px-6 py-4 text-slate-500">{b.date}</td>
                  <td className="px-6 py-4 font-semibold text-slate-800">{b.amount}</td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${b.statusColor}`}>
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
      </div>
    </AppShell>
  );
}
