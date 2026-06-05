"use client";

import { PiClockFill, PiTagFill, PiCrosshairFill, PiMountainsFill, PiBuildingsFill, PiHeartFill, PiTreeFill, PiForkKnifeFill, PiMoonFill, PiShoppingBagFill, PiDropFill } from "react-icons/pi";
import { formatPrice } from "./chat-types";

interface ActivityOption {
  name: string;
  description: string;
  duration: string;
  price: number;
  currency: string;
  category: string;
  difficulty?: string;
  place_id?: string;
  address?: string;
}

interface ActivityOptionsCardProps {
  destination: string;
  activities: ActivityOption[];
  onSelect?: (activity: ActivityOption) => void;
}

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  Adventure: <PiMountainsFill className="h-5 w-5" />,
  Cultural: <PiBuildingsFill className="h-5 w-5" />,
  Relaxation: <PiHeartFill className="h-5 w-5" />,
  Nature: <PiTreeFill className="h-5 w-5" />,
  Food: <PiForkKnifeFill className="h-5 w-5" />,
  Nightlife: <PiMoonFill className="h-5 w-5" />,
  Shopping: <PiShoppingBagFill className="h-5 w-5" />,
  Water: <PiDropFill className="h-5 w-5" />,
};

export default function ActivityOptionsCard({ destination, activities, onSelect }: ActivityOptionsCardProps) {
  return (
    <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm animate-scale-in">
      <div className="border-b border-slate-100 px-5 py-4">
        <h3 className="font-bold text-slate-900"><PiCrosshairFill className="mr-1.5 inline-block h-5 w-5 -mt-0.5 text-violet-500" /> Activities — {destination}</h3>
      </div>

      <div className="divide-y divide-slate-100">
        {activities.map((activity, idx) => (
          <div
            key={activity.name}
            className="flex items-start gap-4 px-5 py-3.5 transition-all duration-200 hover:bg-slate-50 hover:translate-x-0.5 animate-slide-up-sm"
            style={{ animationDelay: `${idx * 60}ms` }}
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
              {CATEGORY_ICONS[activity.category] || <PiTagFill className="h-5 w-5" />}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <h4 className="font-semibold text-slate-900">{activity.name}</h4>
                <span className="shrink-0 font-bold text-violet-600">
                  {formatPrice(activity.price, activity.currency)}
                </span>
              </div>
              <p className="mt-0.5 text-sm text-slate-500">{activity.description}</p>
              <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-400">
                <span className="flex items-center gap-1">
                  <PiClockFill className="h-3 w-3" /> {activity.duration}
                </span>
                <span className="flex items-center gap-1">
                  <PiTagFill className="h-3 w-3" /> {activity.category}
                </span>
                {activity.difficulty && (
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500">
                    {activity.difficulty}
                  </span>
                )}
              </div>
              {onSelect && (
                <button
                  type="button"
                  onClick={() => onSelect(activity)}
                  className="mt-2 rounded-lg border border-violet-200 bg-violet-50 px-3 py-1.5 text-xs font-semibold text-violet-700 transition hover:bg-violet-100"
                >
                  Add to my trip
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
