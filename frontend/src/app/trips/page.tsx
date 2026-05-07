"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  PiSuitcaseRollingFill,
  PiMapPinFill,
  PiCalendarBlankFill,
  PiUsersFill,
  PiArrowRightBold,
  PiPlusBold,
  PiTrashFill,
} from "react-icons/pi";
import AppShell from "../components/AppShell";
import ProtectedRoute from "../auth/ProtectedRoute";

// ─── Types ───────────────────────────────────────────────────────────────────

interface Trip {
  id: string;
  title: string;
  destination: string | null;
  status: string;
  updated_at: string;
  last_message: string | null;
  message_count: number;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "/api";

const DESTINATION_IMAGES: Record<string, string> = {
  bali: "https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=400&q=80",
  maldives: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=400&q=80",
  dubai: "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=400&q=80",
  switzerland: "https://images.unsplash.com/photo-1531366936337-7c912a4589a7?auto=format&fit=crop&w=400&q=80",
  thailand: "https://images.unsplash.com/photo-1528181304800-259b08848526?auto=format&fit=crop&w=400&q=80",
  japan: "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=400&q=80",
  europe: "https://images.unsplash.com/photo-1467269204594-9661b134dd2b?auto=format&fit=crop&w=400&q=80",
  default: "https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?auto=format&fit=crop&w=400&q=80",
};

function getImage(destination: string | null): string {
  if (!destination) return DESTINATION_IMAGES.default;
  const key = Object.keys(DESTINATION_IMAGES).find((k) =>
    destination.toLowerCase().includes(k),
  );
  return key ? DESTINATION_IMAGES[key] : DESTINATION_IMAGES.default;
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

const STATUS_STYLES: Record<string, string> = {
  active: "bg-violet-100 text-violet-700",
  archived: "bg-slate-100 text-slate-600",
  deleted: "bg-red-100 text-red-600",
};

// ─── Component ───────────────────────────────────────────────────────────────

function TripsContent() {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchTrips = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/conversations?limit=50`, {
        headers: { "x-user-id": "demo-user" },
      });
      if (res.ok) {
        const data = await res.json();
        setTrips(data);
      } else {
        setError("Failed to load trips");
      }
    } catch {
      setError("Unable to connect to server");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTrips();
  }, [fetchTrips]);

  const handleDelete = async (id: string) => {
    try {
      await fetch(`${API_BASE}/conversations/${id}`, {
        method: "DELETE",
        headers: { "x-user-id": "demo-user" },
      });
      setTrips((prev) => prev.filter((t) => t.id !== id));
    } catch {
      // Silently fail
    }
  };

  return (
    <AppShell activePage="My Trips">
      <div className="px-10 py-10">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="flex items-center gap-3 text-2xl font-bold text-slate-900">
              <PiSuitcaseRollingFill className="h-7 w-7 text-violet-600" /> My Trips
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              All your planned and upcoming trips in one place.
            </p>
          </div>
          <a
            href="/chat"
            className="flex items-center gap-2 rounded-lg bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-violet-200 hover:bg-violet-700 transition-colors"
          >
            <PiPlusBold className="h-4 w-4" /> New Trip
          </a>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="text-center">
              <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-violet-200 border-t-violet-600" />
              <p className="mt-4 text-sm text-slate-400">Loading your trips...</p>
            </div>
          </div>
        ) : error ? (
          <div className="rounded-xl border border-red-200 bg-red-50 px-6 py-4 text-sm text-red-600">
            {error}
            <button
              onClick={fetchTrips}
              className="ml-3 font-semibold underline hover:text-red-700"
            >
              Retry
            </button>
          </div>
        ) : trips.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-50">
              <PiSuitcaseRollingFill className="h-8 w-8 text-violet-300" />
            </div>
            <h3 className="mt-4 font-bold text-slate-500">No trips yet</h3>
            <p className="mt-2 text-sm text-slate-400">
              Start planning your first trip with our AI assistant.
            </p>
            <a
              href="/chat"
              className="mt-6 flex items-center gap-2 rounded-lg bg-violet-600 px-6 py-3 text-sm font-semibold text-white shadow-md hover:bg-violet-700"
            >
              <PiPlusBold className="h-4 w-4" /> Plan a Trip
            </a>
          </div>
        ) : (
          <div className="grid gap-5">
            {trips.map((trip) => (
              <div
                key={trip.id}
                className="group flex overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm hover:shadow-md transition-shadow"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={getImage(trip.destination)}
                  alt={trip.destination || "Trip"}
                  className="h-36 w-48 object-cover"
                />
                <div className="flex flex-1 items-center justify-between px-6 py-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-3">
                      <h2 className="truncate text-lg font-bold text-slate-900">
                        {trip.title}
                      </h2>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          STATUS_STYLES[trip.status] || STATUS_STYLES.active
                        }`}
                      >
                        {trip.status === "active" ? "Planning" : trip.status}
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-slate-500">
                      {trip.destination && (
                        <span className="flex items-center gap-1.5">
                          <PiMapPinFill className="h-4 w-4" /> {trip.destination}
                        </span>
                      )}
                      <span className="flex items-center gap-1.5">
                        <PiCalendarBlankFill className="h-4 w-4" /> {formatDate(trip.updated_at)}
                      </span>
                      <span className="text-xs text-slate-400">
                        {trip.message_count} messages
                      </span>
                    </div>
                    {trip.last_message && (
                      <p className="mt-2 truncate text-sm text-slate-400">
                        {trip.last_message.slice(0, 80)}
                        {trip.last_message.length > 80 ? "..." : ""}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {trip.destination && (
                      <a
                        href={`/travel-visa?destination=${encodeURIComponent(trip.destination)}`}
                        className="rounded-lg p-2 text-slate-300 opacity-0 transition-all hover:bg-violet-50 hover:text-violet-600 group-hover:opacity-100"
                        title="Check visa"
                      >
                        <span className="text-lg">🛂</span>
                      </a>
                    )}
                    <button
                      onClick={() => handleDelete(trip.id)}
                      className="rounded-lg p-2 text-slate-300 opacity-0 transition-all hover:bg-red-50 hover:text-red-500 group-hover:opacity-100"
                      title="Delete trip"
                    >
                      <PiTrashFill className="h-4 w-4" />
                    </button>
                    <a
                      href="/chat"
                      className="rounded-lg p-2 text-slate-300 transition-colors hover:text-violet-600"
                    >
                      <PiArrowRightBold className="h-5 w-5" />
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

export default function TripsPage() {
  return (
    <ProtectedRoute>
      <TripsContent />
    </ProtectedRoute>
  );
}
