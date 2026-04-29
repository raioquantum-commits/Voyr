"use client";

import React, { useState, useEffect } from "react";
import {
  PiBookmarkSimpleFill,
  PiHeartFill,
  PiMapPinFill,
  PiTrashFill,
  PiPlusBold,
} from "react-icons/pi";
import AppShell from "../components/AppShell";
import ProtectedRoute from "../auth/ProtectedRoute";

// ─── Types ───────────────────────────────────────────────────────────────────

interface SavedItem {
  id: string;
  title: string;
  type: "Hotel" | "Activity" | "Experience" | "Destination";
  location: string;
  price: string;
  image: string;
  savedAt: string;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

const STORAGE_KEY = "tripora_saved_items";

const DEFAULT_ITEMS: SavedItem[] = [
  {
    id: "1",
    title: "Overwater Villa, Maldives",
    type: "Hotel",
    location: "Maldives",
    price: "₹18,500 / night",
    image: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=400&q=80",
    savedAt: new Date().toISOString(),
  },
  {
    id: "2",
    title: "Ubud Rice Terrace Tour",
    type: "Activity",
    location: "Bali, Indonesia",
    price: "₹2,800 / person",
    image: "https://images.unsplash.com/photo-1558005530-a7958896ec60?auto=format&fit=crop&w=400&q=80",
    savedAt: new Date().toISOString(),
  },
  {
    id: "3",
    title: "Desert Safari with BBQ Dinner",
    type: "Activity",
    location: "Dubai, UAE",
    price: "₹4,200 / person",
    image: "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=400&q=80",
    savedAt: new Date().toISOString(),
  },
  {
    id: "4",
    title: "Swiss Alps Scenic Train",
    type: "Experience",
    location: "Interlaken, Switzerland",
    price: "₹6,500 / person",
    image: "https://images.unsplash.com/photo-1531366936337-7c912a4589a7?auto=format&fit=crop&w=400&q=80",
    savedAt: new Date().toISOString(),
  },
  {
    id: "5",
    title: "Houseboat Stay, Alleppey",
    type: "Hotel",
    location: "Kerala, India",
    price: "₹8,900 / night",
    image: "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=400&q=80",
    savedAt: new Date().toISOString(),
  },
  {
    id: "6",
    title: "Sunset Cruise, Santorini",
    type: "Experience",
    location: "Santorini, Greece",
    price: "₹5,400 / person",
    image: "https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?auto=format&fit=crop&w=400&q=80",
    savedAt: new Date().toISOString(),
  },
];

function loadSavedItems(): SavedItem[] {
  if (typeof window === "undefined") return DEFAULT_ITEMS;
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch {
      return DEFAULT_ITEMS;
    }
  }
  // First visit — seed with defaults
  localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_ITEMS));
  return DEFAULT_ITEMS;
}

function persistItems(items: SavedItem[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

const TYPE_COLORS: Record<string, string> = {
  Hotel: "bg-blue-50 text-blue-600",
  Activity: "bg-emerald-50 text-emerald-600",
  Experience: "bg-amber-50 text-amber-600",
  Destination: "bg-violet-50 text-violet-600",
};

// ─── Component ───────────────────────────────────────────────────────────────

function SavedContent() {
  const [items, setItems] = useState<SavedItem[]>([]);
  const [filter, setFilter] = useState<string>("All");

  useEffect(() => {
    setItems(loadSavedItems());
  }, []);

  const removeItem = (id: string) => {
    const updated = items.filter((item) => item.id !== id);
    setItems(updated);
    persistItems(updated);
  };

  const types = ["All", ...new Set(items.map((i) => i.type))];
  const filtered = filter === "All" ? items : items.filter((i) => i.type === filter);

  return (
    <AppShell activePage="Saved">
      <div className="px-10 py-10">
        <div className="mb-8">
          <h1 className="flex items-center gap-3 text-2xl font-bold text-slate-900">
            <PiBookmarkSimpleFill className="h-7 w-7 text-violet-600" /> Saved
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Hotels, activities, and experiences you&apos;ve bookmarked.
          </p>
        </div>

        {/* Filter tabs */}
        {items.length > 0 && (
          <div className="mb-6 flex gap-2">
            {types.map((type) => (
              <button
                key={type}
                onClick={() => setFilter(type)}
                className={`rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${
                  filter === type
                    ? "bg-violet-600 text-white shadow-sm"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {type}
                {type !== "All" && (
                  <span className="ml-1.5 text-xs opacity-70">
                    ({items.filter((i) => i.type === type).length})
                  </span>
                )}
              </button>
            ))}
          </div>
        )}

        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-50">
              <PiBookmarkSimpleFill className="h-8 w-8 text-violet-300" />
            </div>
            <h3 className="mt-4 font-bold text-slate-500">
              {filter === "All" ? "Nothing saved yet" : `No saved ${filter.toLowerCase()}s`}
            </h3>
            <p className="mt-2 text-sm text-slate-400">
              Ask the AI to suggest hotels or activities, then save your favorites.
            </p>
            <a
              href="/chat"
              className="mt-6 flex items-center gap-2 rounded-lg bg-violet-600 px-6 py-3 text-sm font-semibold text-white shadow-md hover:bg-violet-700"
            >
              <PiPlusBold className="h-4 w-4" /> Explore with AI
            </a>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((item) => (
              <div
                key={item.id}
                className="group overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.image}
                    alt={item.title}
                    className="h-40 w-full object-cover"
                  />
                  <button
                    onClick={() => removeItem(item.id)}
                    className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-red-500 shadow-sm hover:bg-white transition-colors"
                    title="Remove from saved"
                  >
                    <PiHeartFill className="h-4 w-4" />
                  </button>
                  <span
                    className={`absolute left-3 top-3 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider shadow-sm ${
                      TYPE_COLORS[item.type] || "bg-slate-50 text-slate-600"
                    }`}
                  >
                    {item.type}
                  </span>
                </div>
                <div className="p-4">
                  <h3 className="font-semibold text-slate-900">{item.title}</h3>
                  <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                    <PiMapPinFill className="h-3 w-3" /> {item.location}
                  </p>
                  <div className="mt-3 flex items-center justify-between">
                    <span className="text-sm font-bold text-violet-600">{item.price}</span>
                    <a
                      href="/chat"
                      className="text-xs font-semibold text-slate-500 hover:text-violet-600 transition-colors"
                    >
                      Add to trip
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}

export default function SavedPage() {
  return (
    <ProtectedRoute>
      <SavedContent />
    </ProtectedRoute>
  );
}
