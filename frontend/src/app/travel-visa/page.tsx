"use client";

import React, { useState, useEffect, useMemo, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import {
  PiAirplaneTiltFill,
  PiArrowRightBold,
  PiCheckCircleFill,
  PiClockFill,
  PiGlobeFill,
  PiMagnifyingGlassBold,
  PiIdentificationCardFill,
  PiSealWarningFill,
  PiShieldCheckFill,
  PiWarningCircleFill,
} from "react-icons/pi";
import CorrectionForm from "../components/CorrectionForm";

import type { VisaStatus, Country, VisaCheckResponse } from "@/types/visa";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "/api";

// Visa status styling
const VISA_STATUS_STYLES: Record<VisaStatus, { bg: string; text: string; border: string; icon: React.ReactNode }> = {
  visa_free: {
    bg: "bg-emerald-50",
    text: "text-emerald-700",
    border: "border-emerald-200",
    icon: <PiCheckCircleFill className="h-5 w-5" />,
  },
  visa_on_arrival: {
    bg: "bg-sky-50",
    text: "text-sky-700",
    border: "border-sky-200",
    icon: <PiAirplaneTiltFill className="h-5 w-5" />,
  },
  eta_required: {
    bg: "bg-violet-50",
    text: "text-violet-700",
    border: "border-violet-200",
    icon: <PiClockFill className="h-5 w-5" />,
  },
  evisa_available: {
    bg: "bg-blue-50",
    text: "text-blue-700",
    border: "border-blue-200",
    icon: <PiGlobeFill className="h-5 w-5" />,
  },
  visa_required: {
    bg: "bg-amber-50",
    text: "text-amber-700",
    border: "border-amber-200",
    icon: <PiIdentificationCardFill className="h-5 w-5" />,
  },
  visa_free_restricted: {
    bg: "bg-lime-50",
    text: "text-lime-700",
    border: "border-lime-200",
    icon: <PiCheckCircleFill className="h-5 w-5" />,
  },
  admission_refused: {
    bg: "bg-rose-50",
    text: "text-rose-700",
    border: "border-rose-200",
    icon: <PiSealWarningFill className="h-5 w-5" />,
  },
  covid_ban: {
    bg: "bg-orange-50",
    text: "text-orange-700",
    border: "border-orange-200",
    icon: <PiWarningCircleFill className="h-5 w-5" />,
  },
  unknown: {
    bg: "bg-slate-50",
    text: "text-slate-700",
    border: "border-slate-200",
    icon: <PiWarningCircleFill className="h-5 w-5" />,
  },
};

// Popular destinations for quick selection
const POPULAR_DESTINATIONS = [
  { code: "TH", name: "Thailand", emoji: "🇹🇭" },
  { code: "VN", name: "Vietnam", emoji: "🇻🇳" },
  { code: "MY", name: "Malaysia", emoji: "🇲🇾" },
  { code: "SG", name: "Singapore", emoji: "🇸🇬" },
  { code: "ID", name: "Indonesia", emoji: "🇮🇩" },
  { code: "AE", name: "UAE", emoji: "🇦🇪" },
  { code: "JP", name: "Japan", emoji: "🇯🇵" },
  { code: "KR", name: "South Korea", emoji: "🇰🇷" },
  { code: "TR", name: "Turkey", emoji: "🇹🇷" },
  { code: "AU", name: "Australia", emoji: "🇦🇺" },
  { code: "NZ", name: "New Zealand", emoji: "🇳🇿" },
  { code: "US", name: "USA", emoji: "🇺🇸" },
  { code: "GB", name: "UK", emoji: "🇬🇧" },
  { code: "FR", name: "France", emoji: "🇫🇷" },
  { code: "DE", name: "Germany", emoji: "🇩🇪" },
  { code: "IT", name: "Italy", emoji: "🇮🇹" },
];

const COMMON_PASSPORTS = [
  { code: "IN", name: "India", emoji: "🇮🇳" },
  { code: "US", name: "USA", emoji: "🇺🇸" },
  { code: "GB", name: "UK", emoji: "🇬🇧" },
  { code: "AE", name: "UAE", emoji: "🇦🇪" },
  { code: "SA", name: "Saudi Arabia", emoji: "🇸🇦" },
];

export default function TravelVisaPage() {
  return (
    <Suspense fallback={<div className="flex h-screen items-center justify-center text-sm font-semibold text-slate-400">Loading visa checker...</div>}>
      <TravelVisaContent />
    </Suspense>
  );
}

function TravelVisaContent() {
  const searchParams = useSearchParams();
  const [passportCountry, setPassportCountry] = useState("IN");
  const [destinationCountry, setDestinationCountry] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [countries, setCountries] = useState<Country[]>([]);
  const [visaResult, setVisaResult] = useState<VisaCheckResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Auto-check visa when destination param is passed via URL
  useEffect(() => {
    const destParam = searchParams.get("destination");
    if (destParam) {
      handleCheckVisa(destParam);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Fetch countries on mount
  useEffect(() => {
    fetch(`${API_BASE_URL}/travel-visa/countries`)
      .then((res) => res.json())
      .then((data) => setCountries(data.countries || []))
      .catch(() => {
        // Use fallback countries if API fails
        setCountries([]);
      });
  }, []);

  // Filter countries based on search
  const filteredDestinations = useMemo(() => {
    if (!searchQuery) return POPULAR_DESTINATIONS;
    const query = searchQuery.toLowerCase();
    return POPULAR_DESTINATIONS.filter(
      (c) => c.name.toLowerCase().includes(query) || c.code.toLowerCase().includes(query)
    );
  }, [searchQuery]);

  const handleCheckVisa = async (destination: string) => {
    if (!passportCountry || !destination) {
      setError("Please select both passport and destination countries");
      return;
    }

    setIsLoading(true);
    setError(null);
    setDestinationCountry(destination);

    try {
      const res = await fetch(`${API_BASE_URL}/travel-visa/check`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-user-id": "demo-user" },
        body: JSON.stringify({
          passport_country: passportCountry,
          destination_country: destination,
          purpose: "tourism",
        }),
      });

      if (!res.ok) {
        const payload = await res.json().catch(() => ({}));
        throw new Error(payload.error?.message || "Visa check failed");
      }

      setVisaResult(await res.json());
    } catch (err) {
      setError((err as Error).message);
      setVisaResult(null);
    } finally {
      setIsLoading(false);
    }
  };

  const statusStyle = visaResult ? VISA_STATUS_STYLES[visaResult.visa_status] : null;

  return (
    <main className="flex h-screen flex-col bg-white text-slate-950">
      {/* Header */}
      <header className="shrink-0 border-b border-slate-100 bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-2 lg:px-10">
          <a href="/" className="flex items-center gap-2">
            <img src="/images/Tripora-logo.png" alt="Tripora" className="h-8 w-auto" />
            <span className="text-base font-bold tracking-tight text-slate-950">Tripora</span>
          </a>
          <nav className="hidden items-center gap-6 text-xs font-medium text-slate-700 lg:flex">
            <a className="text-violet-600" href="/travel-visa">Single Check</a>
            <a className="hover:text-violet-600" href="/travel-visa/compare">Compare</a>
            <a className="hover:text-violet-600" href="/chat">AI Planner</a>
            <a className="hover:text-violet-600" href="/trips">My Trips</a>
          </nav>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col overflow-hidden px-6 lg:px-10">
        <div className="shrink-0 py-4">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-violet-600">Free Visa Checker</p>
          <h1 className="mt-1 text-lg font-extrabold tracking-tight text-slate-950 md:text-xl">
            Check Your Visa Requirements Instantly
          </h1>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            Select your passport and destination to see visa requirements, processing times, and official sources.
          </p>
        </div>

        <div className="flex flex-1 gap-4 overflow-hidden">
           <div className="flex w-[340px] shrink-0 flex-col gap-3 overflow-y-auto pb-2">
              {/* Passport Selection */}
              <div className="rounded-lg border border-slate-200 bg-white p-3 shadow-sm">
                <h2 className="mb-2 text-xs font-semibold text-slate-950">Your Passport</h2>
                <div className="grid grid-cols-2 gap-1.5">
                  {COMMON_PASSPORTS.map((country) => (
                    <button
                      key={country.code}
                      onClick={() => setPassportCountry(country.code)}
                      className={`flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-left text-xs font-medium transition-all ${
                        passportCountry === country.code
                          ? "border-violet-300 bg-violet-50 text-violet-700"
                          : "border-slate-200 hover:border-violet-200 hover:bg-slate-50"
                      }`}
                    >
                      <span className="text-base">{country.emoji}</span>
                      <span className="text-xs">{country.name}</span>
                    </button>
                  ))}
               </div>
             </div>

              {/* Destination Selection */}
              <div className="rounded-lg border border-slate-200 bg-white p-3 shadow-sm flex-1 flex flex-col min-h-0">
                <h2 className="mb-2 text-xs font-semibold text-slate-950">Destination</h2>
                
                {/* Search */}
                <div className="relative mb-2">
                  <PiMagnifyingGlassBold className="absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search destinations..."
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs outline-none transition focus:border-violet-500 focus:bg-white focus:ring-2 focus:ring-violet-200"
                  />
                </div>

                {/* Destination Grid */}
                <div className="grid grid-cols-2 gap-1.5 overflow-y-auto">
                  {filteredDestinations.map((country) => (
                    <button
                      key={country.code}
                      onClick={() => handleCheckVisa(country.code)}
                      disabled={isLoading}
                      className={`flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-left text-xs font-medium transition-all ${
                        destinationCountry === country.code
                          ? "border-violet-300 bg-violet-50 text-violet-700"
                          : "border-slate-200 hover:border-violet-200 hover:bg-slate-50"
                      } ${isLoading ? "opacity-50 cursor-wait" : ""}`}
                    >
                      <span className="text-sm">{country.emoji}</span>
                      <span className="truncate text-xs">{country.name}</span>
                    </button>
                  ))}
                </div>
            </div>
          </div>

           {/* Right Panel - Results */}
           <div className="flex flex-1 flex-col overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-sm">
              {isLoading ? (
                <div className="flex flex-1 items-center justify-center">
                  <div className="text-center">
                    <div className="mx-auto h-6 w-6 animate-spin rounded-full border-3 border-violet-200 border-t-violet-600" />
                    <p className="mt-2 text-xs text-slate-500">Checking visa requirements...</p>
                  </div>
                </div>
             ) : error ? (
                <div className="flex flex-1 items-center justify-center p-4">
                  <div className="text-center">
                    <div className="mx-auto flex h-8 w-8 items-center justify-center rounded-full bg-rose-100">
                      <PiSealWarningFill className="h-4 w-4 text-rose-600" />
                    </div>
                    <h3 className="mt-2 text-sm font-bold text-slate-950">Unable to Check</h3>
                    <p className="mt-1 text-xs text-slate-500">{error}</p>
                  </div>
                </div>
              ) : visaResult ? (
                <div className="flex flex-col gap-3 p-4 overflow-y-auto">
                  {/* Status Header */}
                  <div className={`rounded-lg ${statusStyle?.bg} ${statusStyle?.border} border p-3`}>
                    <div className="flex items-start gap-2">
                      <div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${statusStyle?.text}`}
                      >
                        {statusStyle?.icon}
                     </div>
                     <div className="flex-1 min-w-0">
                       <div className="flex items-center gap-2 flex-wrap">
                         <span className="text-xl">{visaResult.destination_country.flag_emoji}</span>
                         <h2 className="text-xl font-bold text-slate-950 truncate">
                           {visaResult.destination_country.name}
                         </h2>
                       </div>
                       <div className="mt-2 flex flex-wrap items-center gap-2">
                         <span className={`rounded-full ${statusStyle?.bg} ${statusStyle?.text} ${statusStyle?.border} border px-3 py-1 text-xs font-bold`}>
                          {visaResult.visa_status_label}
                        </span>
                        {visaResult.max_stay_label && (
                          <span className="text-sm text-slate-600">
                            Up to <strong>{visaResult.max_stay_label}</strong>
                          </span>
                        )}
                        {visaResult.visa_type && (
                          <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-600 border border-slate-200">
                            {visaResult.visa_type}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                 {/* Notes */}
                 {visaResult.notes && (
                   <div className="mt-4 rounded-lg bg-slate-50 p-3">
                     <p className="text-sm text-slate-600">{visaResult.notes}</p>
                   </div>
                 )}

                 {/* Recommendations */}
                 <div className="mt-4">
                   <h3 className="text-base font-semibold text-slate-950 mb-2">What You Need to Do</h3>
                  <ul className="space-y-2">
                    {visaResult.recommendations.map((rec, idx) => (
                      <li key={idx} className="flex items-start gap-3 text-sm text-slate-600">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-violet-100 text-xs font-bold text-violet-600 mt-0.5">
                          {idx + 1}
                        </span>
                        <span>{rec}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                 {/* Official Source */}
                 {visaResult.official_source_url && (
                   <div className="mt-4">
                     <a
                       href={visaResult.official_source_url}
                       target="_blank"
                       rel="noreferrer"
                       className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-5 py-2.5 text-sm font-bold text-white shadow-md transition-all hover:bg-violet-700"
                     >
                      Visit Official Portal
                      <PiArrowRightBold className="h-4 w-4" />
                    </a>
                  </div>
                )}

                 {/* Last Verified */}
                 {visaResult.last_verified && (
                   <div className="mt-4 flex items-center gap-2 text-xs text-slate-400">
                    <PiShieldCheckFill className="h-4 w-4" />
                    Last verified: {new Date(visaResult.last_verified).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}
                  </div>
                )}

                {/* Correction Form */}
                <div className="mt-4 border-t border-slate-100 pt-4">
                  <CorrectionForm
                    passportCountry={visaResult.passport_country.iso_code}
                    destinationCountry={visaResult.destination_country.iso_code}
                  />
                </div>
              </div>
             ) : (
                <div className="flex flex-1 items-center justify-center p-4">
                  <div className="text-center">
                    <div className="mx-auto flex h-8 w-8 items-center justify-center rounded-lg bg-violet-100">
                      <PiGlobeFill className="h-4 w-4 text-violet-600" />
                    </div>
                    <h3 className="mt-2 text-sm font-bold text-slate-950">Select a Destination</h3>
                    <p className="mt-1 text-xs text-slate-500 max-w-xs mx-auto">
                      Choose your destination country to see visa requirements for your passport
                    </p>
                  </div>
                </div>
              )}
           </div>
          </div>
        </div>
      </main>
    );
  }
