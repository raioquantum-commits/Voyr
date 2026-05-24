"use client";

import React, { useState } from "react";
import {
  PiPencilSimpleFill,
  PiShareFatFill,
  PiDownloadSimpleFill,
  PiShieldCheckFill,
  PiMapPinFill,
} from "react-icons/pi";
import type { TripState } from "./chat-types";

interface ChatHeaderProps {
  tripState: TripState;
  onShare: () => void;
  onBook: () => void;
}

export default function ChatHeader({ tripState, onShare, onBook }: ChatHeaderProps) {
  const [shareToast, setShareToast] = useState(false);
  const [exportToast, setExportToast] = useState(false);

  const handleShare = () => {
    onShare();
    setShareToast(true);
    setTimeout(() => setShareToast(false), 2000);
  };

  const handleExport = () => {
    setExportToast(true);
    setTimeout(() => setExportToast(false), 2000);
  };

  const title = tripState.destination
    ? `${tripState.destination} Trip`
    : "New Trip";

  const subtitle = [
    tripState.travelers
      ? `${tripState.travelers} ${tripState.travelers === 1 ? "Traveler" : "Travelers"}`
      : null,
    tripState.nights ? `${tripState.nights} Nights` : null,
    tripState.estimated_budget
      ? `Budget ₹${tripState.estimated_budget.toLocaleString("en-IN")}`
      : null,
  ]
    .filter(Boolean)
    .join(" • ");

  return (
    <header className="flex h-[72px] items-center justify-between border-b border-slate-200 bg-white px-8">
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-100">
          <PiMapPinFill className="h-4 w-4 text-violet-600" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-bold tracking-tight text-slate-950">{title}</h1>
            <button
              className="text-slate-300 hover:text-slate-500 transition-colors"
              title="Edit trip name"
            >
              <PiPencilSimpleFill className="h-3.5 w-3.5" />
            </button>
          </div>
          {subtitle && <p className="text-xs font-medium text-slate-400">{subtitle}</p>}
        </div>
      </div>
      <div className="flex items-center gap-2">
        <div className="relative">
          <button
            onClick={handleShare}
            className="btn-press flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 shadow-sm transition-all duration-200 hover:bg-slate-50 hover:shadow-md"
          >
            <PiShareFatFill className="h-3.5 w-3.5" /> Share
          </button>
          {shareToast && (
            <div className="absolute -bottom-9 left-1/2 -translate-x-1/2 animate-toast-in whitespace-nowrap rounded-lg bg-slate-800 px-2.5 py-1 text-xs font-medium text-white shadow-lg">
              Share link copied!
            </div>
          )}
        </div>
        <div className="relative">
          <button
            onClick={handleExport}
            className="btn-press flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 shadow-sm transition-all duration-200 hover:bg-slate-50 hover:shadow-md"
          >
            <PiDownloadSimpleFill className="h-3.5 w-3.5" /> Export
          </button>
          {exportToast && (
            <div className="absolute -bottom-9 left-1/2 -translate-x-1/2 animate-toast-in whitespace-nowrap rounded-lg bg-slate-800 px-2.5 py-1 text-xs font-medium text-white shadow-lg">
              Export coming soon
            </div>
          )}
        </div>
        {tripState.destination && (
          <button
            onClick={onBook}
            className="btn-press flex items-center gap-1.5 rounded-lg bg-violet-600 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-violet-200 transition-all duration-200 hover:bg-violet-700 hover:shadow-lg hover:shadow-violet-300"
          >
            <PiShieldCheckFill className="h-3.5 w-3.5" /> Book Trip
          </button>
        )}
      </div>
    </header>
  );
}
