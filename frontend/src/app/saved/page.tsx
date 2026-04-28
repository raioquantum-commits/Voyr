"use client";

import React from "react";
import { PiBookmarkSimpleFill, PiHeartFill, PiMapPinFill, PiPaperPlaneRightFill } from "react-icons/pi";

const savedItems = [
  {
    id: "1",
    title: "Overwater Villa, Maldives",
    type: "Hotel",
    location: "Maldives",
    price: "₹18,500 / night",
    image: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=400&q=80",
  },
  {
    id: "2",
    title: "Ubud Rice Terrace Tour",
    type: "Activity",
    location: "Bali, Indonesia",
    price: "₹2,800 / person",
    image: "https://images.unsplash.com/photo-1558005530-a7958896ec60?auto=format&fit=crop&w=400&q=80",
  },
  {
    id: "3",
    title: "Desert Safari with BBQ Dinner",
    type: "Activity",
    location: "Dubai, UAE",
    price: "₹4,200 / person",
    image: "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=400&q=80",
  },
  {
    id: "4",
    title: "Swiss Alps Scenic Train",
    type: "Experience",
    location: "Interlaken, Switzerland",
    price: "₹6,500 / person",
    image: "https://images.unsplash.com/photo-1531366936337-7c912a4589a7?auto=format&fit=crop&w=400&q=80",
  },
  {
    id: "5",
    title: "Houseboat Stay, Alleppey",
    type: "Hotel",
    location: "Kerala, India",
    price: "₹8,900 / night",
    image: "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=400&q=80",
  },
  {
    id: "6",
    title: "Sunset Cruise, Santorini",
    type: "Experience",
    location: "Santorini, Greece",
    price: "₹5,400 / person",
    image: "https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?auto=format&fit=crop&w=400&q=80",
  },
];

export default function SavedPage() {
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
            <PiBookmarkSimpleFill className="h-7 w-7 text-violet-600" /> Saved
          </h1>
          <p className="mt-2 text-sm text-slate-500">Hotels, activities, and experiences you&apos;ve bookmarked.</p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {savedItems.map((item) => (
            <div key={item.id} className="group overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm hover:shadow-md transition-shadow">
              <div className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.image} alt={item.title} className="h-44 w-full object-cover" />
                <button className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-red-500 shadow-sm hover:bg-white transition-colors">
                  <PiHeartFill className="h-4 w-4" />
                </button>
                <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-0.5 text-xs font-semibold text-slate-700 shadow-sm">{item.type}</span>
              </div>
              <div className="p-4">
                <h3 className="font-semibold text-slate-900">{item.title}</h3>
                <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                  <PiMapPinFill className="h-3 w-3" /> {item.location}
                </p>
                <div className="mt-3 flex items-center justify-between">
                  <span className="text-sm font-bold text-violet-600">{item.price}</span>
                  <button className="text-xs font-semibold text-slate-500 hover:text-violet-600 transition-colors">Add to trip</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
