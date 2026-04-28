"use client";

import React from "react";
import { PiSuitcaseRollingFill, PiMapPinFill, PiCalendarBlankFill, PiUsersFill, PiArrowRightBold } from "react-icons/pi";
import AppShell from "../components/AppShell";

const trips = [
  {
    id: "1",
    title: "Bali 5 Nights Getaway",
    destination: "Bali, Indonesia",
    dates: "Mar 15 – Mar 21, 2026",
    travelers: "2 Adults",
    status: "Planning",
    statusColor: "bg-violet-100 text-violet-700",
    image: "https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=400&q=80",
    budget: "₹74,800",
  },
  {
    id: "2",
    title: "Switzerland Family Trip",
    destination: "Zurich, Switzerland",
    dates: "Jun 10 – Jun 18, 2026",
    travelers: "4 Adults, 2 Kids",
    status: "Draft",
    statusColor: "bg-slate-100 text-slate-600",
    image: "https://images.unsplash.com/photo-1531366936337-7c912a4589a7?auto=format&fit=crop&w=400&q=80",
    budget: "₹2,40,000",
  },
  {
    id: "3",
    title: "Dubai Adventure",
    destination: "Dubai, UAE",
    dates: "Apr 5 – Apr 10, 2026",
    travelers: "2 Adults",
    status: "Quoted",
    statusColor: "bg-amber-100 text-amber-700",
    image: "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=400&q=80",
    budget: "₹1,10,000",
  },
];

export default function TripsPage() {
  return (
    <AppShell activePage="My Trips">
      <div className="px-10 py-10">
        <div className="mb-8">
          <h1 className="flex items-center gap-3 text-2xl font-bold text-slate-900">
            <PiSuitcaseRollingFill className="h-7 w-7 text-violet-600" /> My Trips
          </h1>
          <p className="mt-2 text-sm text-slate-500">All your planned and upcoming trips in one place.</p>
        </div>

        <div className="grid gap-5">
          {trips.map((trip) => (
            <a
              key={trip.id}
              href="/chat"
              className="group flex overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm hover:shadow-md transition-shadow"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={trip.image} alt={trip.destination} className="h-40 w-52 object-cover" />
              <div className="flex flex-1 items-center justify-between px-6 py-4">
                <div>
                  <div className="flex items-center gap-3">
                    <h2 className="text-lg font-bold text-slate-900">{trip.title}</h2>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${trip.statusColor}`}>{trip.status}</span>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-slate-500">
                    <span className="flex items-center gap-1.5"><PiMapPinFill className="h-4 w-4" /> {trip.destination}</span>
                    <span className="flex items-center gap-1.5"><PiCalendarBlankFill className="h-4 w-4" /> {trip.dates}</span>
                    <span className="flex items-center gap-1.5"><PiUsersFill className="h-4 w-4" /> {trip.travelers}</span>
                  </div>
                  <div className="mt-3 text-sm font-semibold text-violet-600">Est. {trip.budget} per person</div>
                </div>
                <PiArrowRightBold className="h-5 w-5 text-slate-300 group-hover:text-violet-600 transition-colors" />
              </div>
            </a>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
