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
  PiPaperPlaneRightFill,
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
    <main className="min-h-screen bg-white text-slate-950">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-slate-100 bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4 lg:px-10">
          <a href="/" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-violet-600 text-white shadow-lg shadow-violet-200">
              <PiPaperPlaneRightFill className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xl font-bold tracking-tight text-slate-950">Tripora</div>
              <div className="text-xs font-medium text-slate-500">Travel Visa Assistant</div>
            </div>
          </a>
          <nav className="hidden items-center gap-8 text-sm font-medium text-slate-700 lg:flex">
            <a className="text-violet-600" href="/travel-visa">Single Check</a>
            <a className="hover:text-violet-600" href="/travel-visa/compare">Compare</a>
            <a className="hover:text-violet-600" href="/chat">AI Planner</a>
            <a className="hover:text-violet-600" href="/trips">My Trips</a>
          </nav>
        </div>
      </header>

      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-violet-50 via-white to-white" />
        <div className="relative mx-auto max-w-7xl px-6 pb-12 pt-16 lg:px-10 lg:pt-20">
          <div className="mx-auto max-w-3xl text-center">
            <p className="mb-4 text-sm font-bold uppercase tracking-[0.25em] text-violet-600">
              Free Visa Checker
            </p>
            <h1 className="text-2xl font-extrabold leading-tight tracking-tight text-slate-950 md:text-3xl lg:text-4xl">
               Check Your Visa Requirements Instantly
             </h1>
             <p className="mt-4 text-base leading-relaxed text-slate-600">
              Select your passport and destination to see visa requirements, processing times, and official sources.
            </p>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="mx-auto max-w-7xl px-6 pb-20 lg:px-10">
        <div className="grid gap-8 lg:grid-cols-[400px_1fr]">
           {/* Left Panel - Selection */}
           <div className="space-y-5">
             {/* Passport Selection */}
             <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
               <div className="flex items-center gap-3 mb-3">
                 <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-100 text-violet-600">
                   <PiIdentificationCardFill className="h-4 w-4" />
                 </div>
                 <div>
                   <h2 className="text-base font-semibold text-slate-950">Your Passport</h2>
                   <p className="text-xs text-slate-500">Select your citizenship</p>
                 </div>
               </div>
               <div className="grid grid-cols-2 gap-2">
                 {COMMON_PASSPORTS.map((country) => (
                   <button
                     key={country.code}
                     onClick={() => setPassportCountry(country.code)}
                     className={`flex items-center gap-2 rounded-lg border px-3 py-2.5 text-left text-sm font-medium transition-all ${
                       passportCountry === country.code
                         ? "border-violet-300 bg-violet-50 text-violet-700"
                         : "border-slate-200 hover:border-violet-200 hover:bg-slate-50"
                     }`}
                   >
                     <span className="text-xs font-bold text-slate-400 w-6 text-center">{country.code}</span>
                     <span className="text-sm">{country.name}</span>
                   </button>
                 ))}
              </div>
            </div>

             {/* Destination Selection */}
             <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
               <div className="flex items-center gap-3 mb-3">
                 <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-100 text-sky-600">
                   <PiGlobeFill className="h-4 w-4" />
                 </div>
                 <div>
                   <h2 className="text-base font-semibold text-slate-950">Destination</h2>
                   <p className="text-xs text-slate-500">Where are you traveling?</p>
                 </div>
               </div>
               
               {/* Search */}
               <div className="relative mb-3">
                 <PiMagnifyingGlassBold className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                 <input
                   type="text"
                   value={searchQuery}
                   onChange={(e) => setSearchQuery(e.target.value)}
                   placeholder="Search destinations..."
                   className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-violet-500 focus:bg-white focus:ring-2 focus:ring-violet-200"
                 />
               </div>

               {/* Destination Grid */}
               <div className="grid grid-cols-2 gap-2 max-h-[280px] overflow-y-auto">
                 {filteredDestinations.map((country) => (
                   <button
                     key={country.code}
                     onClick={() => handleCheckVisa(country.code)}
                     disabled={isLoading}
                     className={`flex items-center gap-2 rounded-lg border px-3 py-2.5 text-left text-sm font-medium transition-all ${
                       destinationCountry === country.code
                         ? "border-violet-300 bg-violet-50 text-violet-700"
                         : "border-slate-200 hover:border-violet-200 hover:bg-slate-50"
                     } ${isLoading ? "opacity-50 cursor-wait" : ""}`}
                   >
                     <span className="text-xs font-bold text-slate-400 w-6 text-center">{country.code}</span>
                     <span className="truncate text-sm">{country.name}</span>
                   </button>
                 ))}
              </div>
            </div>
          </div>

           {/* Right Panel - Results */}
           <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
             {isLoading ? (
               <div className="flex h-[300px] items-center justify-center">
                 <div className="text-center">
                   <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-violet-200 border-t-violet-600" />
                   <p className="mt-3 text-sm text-slate-500">Checking visa requirements...</p>
                 </div>
               </div>
             ) : error ? (
               <div className="flex h-[300px] items-center justify-center p-6">
                 <div className="text-center">
                   <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-rose-100">
                     <PiSealWarningFill className="h-5 w-5 text-rose-600" />
                   </div>
                   <h3 className="mt-3 text-base font-bold text-slate-950">Unable to Check</h3>
                   <p className="mt-1.5 text-sm text-slate-500">{error}</p>
                 </div>
               </div>
             ) : visaResult ? (
               <div className="p-5 lg:p-6">
                 {/* Status Header */}
                 <div className={`rounded-xl ${statusStyle?.bg} ${statusStyle?.border} border p-5`}>
                   <div className="flex items-start gap-3">
                     <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${statusStyle?.text}`}>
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
               <div className="flex h-[300px] items-center justify-center p-6">
                 <div className="text-center">
                   <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-lg bg-violet-100">
                     <PiGlobeFill className="h-5 w-5 text-violet-600" />
                   </div>
                   <h3 className="mt-3 text-base font-bold text-slate-950">Select a Destination</h3>
                   <p className="mt-1.5 text-sm text-slate-500 max-w-xs mx-auto">
                     Choose your destination country to see visa requirements for your passport
                   </p>
                 </div>
               </div>
             )}
          </div>
        </div>
      </section>
    </main>
  );
}
