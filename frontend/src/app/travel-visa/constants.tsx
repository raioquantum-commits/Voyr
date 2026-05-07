import React from "react"
import {
  PiAirplaneTiltFill,
  PiCheckCircleFill,
  PiClockFill,
  PiGlobeFill,
  PiIdentificationCardFill,
  PiSealWarningFill,
  PiWarningCircleFill,
} from "react-icons/pi"
import type { VisaStatus } from "@/types/visa"

export const VISA_STATUS_STYLES: Record<VisaStatus, { bg: string; text: string; border: string; icon: React.ReactNode }> = {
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

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "/api";

export const POPULAR_DESTINATIONS = [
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

export const COMMON_PASSPORTS = [
  { code: "IN", name: "India", emoji: "🇮🇳" },
  { code: "US", name: "USA", emoji: "🇺🇸" },
  { code: "GB", name: "UK", emoji: "🇬🇧" },
  { code: "AE", name: "UAE", emoji: "🇦🇪" },
  { code: "SA", name: "Saudi Arabia", emoji: "🇸🇦" },
];
