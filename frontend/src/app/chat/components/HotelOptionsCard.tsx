"use client";

import { PiStarFill, PiMapPinFill, PiBuildingsFill } from "react-icons/pi";
import { formatPrice } from "./chat-types";

interface HotelOption {
  name: string;
  category: string;
  price_per_night: number;
  currency: string;
  rating: number;
  highlights: string[];
  location?: string;
  hotel_id?: number;
  vendor?: string;
}

interface HotelOptionsCardProps {
  destination: string;
  options: HotelOption[];
  onSelect?: (hotel: HotelOption) => void;
}

const CATEGORY_STYLES: Record<string, { bg: string; border: string; badge: string }> = {
  Budget: { bg: "bg-emerald-50", border: "border-emerald-200", badge: "bg-emerald-100 text-emerald-700" },
  "Mid-Range": { bg: "bg-blue-50", border: "border-blue-200", badge: "bg-blue-100 text-blue-700" },
  Luxury: { bg: "bg-amber-50", border: "border-amber-200", badge: "bg-amber-100 text-amber-700" },
  Premium: { bg: "bg-violet-50", border: "border-violet-200", badge: "bg-violet-100 text-violet-700" },
};

function getStyle(category: string) {
  return CATEGORY_STYLES[category] || { bg: "bg-slate-50", border: "border-slate-200", badge: "bg-slate-100 text-slate-700" };
}

export default function HotelOptionsCard({ destination, options, onSelect }: HotelOptionsCardProps) {
  return (
    <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm animate-scale-in">
      <div className="border-b border-slate-100 px-5 py-4">
        <h3 className="font-bold text-slate-900"><PiBuildingsFill className="mr-1.5 inline-block h-5 w-5 -mt-0.5 text-violet-500" /> Hotel Options — {destination}</h3>
      </div>

      <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
        {options.map((hotel, idx) => {
          const style = getStyle(hotel.category);
          return (
            <div
              key={hotel.name}
              className={`rounded-lg border ${style.border} ${style.bg} p-4 transition-all duration-200 hover:shadow-md hover:-translate-y-0.5 animate-slide-up-sm`}
              style={{ animationDelay: `${idx * 80}ms` }}
            >
              <div className="flex items-start justify-between">
                <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${style.badge}`}>
                  {hotel.category}
                </span>
                <div className="flex items-center gap-0.5">
                  {Array.from({ length: Math.round(hotel.rating) }).map((_, i) => (
                    <PiStarFill key={i} className="h-3.5 w-3.5 text-amber-400" />
                  ))}
                </div>
              </div>

              <h4 className="mt-2 font-bold text-slate-900">{hotel.name}</h4>

              {hotel.location && (
                <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                  <PiMapPinFill className="h-3 w-3" /> {hotel.location}
                </p>
              )}

              <div className="mt-3">
                <span className="text-lg font-extrabold text-slate-900">
                  {formatPrice(hotel.price_per_night, hotel.currency)}
                </span>
                <span className="text-xs text-slate-400"> / night</span>
              </div>

              {hotel.highlights.length > 0 && (
                <ul className="mt-2 space-y-1">
                  {hotel.highlights.slice(0, 3).map((h) => (
                    <li key={h} className="text-xs text-slate-600">
                      • {h}
                    </li>
                  ))}
                </ul>
              )}

              {onSelect && (
                <button
                  type="button"
                  onClick={() => onSelect(hotel)}
                  className="mt-3 w-full rounded-lg border border-violet-200 bg-white px-3 py-2 text-xs font-semibold text-violet-700 transition hover:bg-violet-50"
                >
                  Choose this hotel
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
