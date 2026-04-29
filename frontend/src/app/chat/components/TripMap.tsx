"use client";

import React from "react";
import { PiMapPinFill, PiNavigationArrowFill } from "react-icons/pi";

interface DayLocation {
  day_number: number;
  title: string;
  description: string;
}

interface TripMapProps {
  destination: string;
  days_plan: DayLocation[];
}

/**
 * Simple trip map visualization.
 * Shows a styled map placeholder with day-by-day location pins.
 * In production, this would integrate with Mapbox/Google Maps.
 */
export default function TripMap({ destination, days_plan }: TripMapProps) {
  return (
    <div className="space-y-4">
      {/* Map placeholder */}
      <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-gradient-to-br from-blue-50 via-cyan-50 to-emerald-50">
        <div className="flex h-48 items-center justify-center">
          <div className="text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-violet-100">
              <PiNavigationArrowFill className="h-6 w-6 text-violet-500" />
            </div>
            <p className="mt-2 text-sm font-bold text-slate-700">{destination}</p>
            <p className="mt-1 text-xs text-slate-400">
              {days_plan.length} locations across your trip
            </p>
          </div>
        </div>

        {/* Decorative map dots */}
        <div className="absolute inset-0 opacity-20">
          {days_plan.slice(0, 6).map((_, idx) => {
            const positions = [
              { top: "20%", left: "30%" },
              { top: "35%", left: "55%" },
              { top: "50%", left: "40%" },
              { top: "30%", left: "70%" },
              { top: "60%", left: "60%" },
              { top: "45%", left: "25%" },
            ];
            const pos = positions[idx % positions.length];
            return (
              <div
                key={idx}
                className="absolute h-3 w-3 rounded-full bg-violet-500"
                style={{ top: pos.top, left: pos.left }}
              />
            );
          })}
        </div>
      </div>

      {/* Day-by-day route */}
      <div className="space-y-0">
        {days_plan.map((day, idx) => (
          <div key={day.day_number} className="flex gap-3">
            {/* Timeline */}
            <div className="flex flex-col items-center">
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-violet-100 text-xs font-bold text-violet-600">
                {day.day_number}
              </div>
              {idx < days_plan.length - 1 && (
                <div className="h-full w-0.5 bg-violet-100" />
              )}
            </div>

            {/* Content */}
            <div className="pb-4">
              <div className="flex items-center gap-1.5">
                <PiMapPinFill className="h-3 w-3 text-violet-400" />
                <span className="text-xs font-bold text-slate-800">{day.title}</span>
              </div>
              <p className="mt-0.5 text-xs text-slate-500">{day.description}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
