"use client";

import { PiAirplaneTiltFill, PiArrowRightBold } from "react-icons/pi";

interface FlightRouteOption {
  route_id: string;
  airline_iata: string;
  departure_iata: string;
  arrival_iata: string;
  label: string;
}

interface FlightOptionsCardProps {
  destination: string;
  note?: string;
  options: FlightRouteOption[];
  onSelect?: (route: FlightRouteOption) => void;
}

export default function FlightOptionsCard({
  destination,
  note,
  options,
  onSelect,
}: FlightOptionsCardProps) {
  return (
    <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm animate-scale-in">
      <div className="border-b border-slate-100 px-5 py-4">
        <h3 className="font-bold text-slate-900">
          <PiAirplaneTiltFill className="mr-1.5 inline-block h-5 w-5 -mt-0.5 text-violet-500" />
          Flight Routes — {destination}
        </h3>
        {note && <p className="mt-1 text-xs text-slate-500">{note}</p>}
      </div>

      <div className="divide-y divide-slate-100">
        {options.map((route) => (
          <div key={route.route_id} className="flex items-center justify-between gap-4 px-5 py-3.5">
            <div>
              <div className="flex items-center gap-2 font-semibold text-slate-900">
                <span>{route.departure_iata}</span>
                <PiArrowRightBold className="h-3.5 w-3.5 text-slate-400" />
                <span>{route.arrival_iata}</span>
              </div>
              <p className="mt-0.5 text-sm text-slate-500">
                Airline {route.airline_iata} · {route.label}
              </p>
            </div>
            {onSelect && (
              <button
                type="button"
                onClick={() => onSelect(route)}
                className="shrink-0 rounded-lg border border-violet-200 bg-violet-50 px-3 py-1.5 text-xs font-semibold text-violet-700 transition hover:bg-violet-100"
              >
                Select route
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
