/**
 * Travel Visa Types
 * Types for tourist/travel visa checking and information
 */

// Visa status types from passport-index dataset
export type VisaStatus =
  | 'visa_free'           // No visa required
  | 'visa_on_arrival'     // Visa issued at border
  | 'eta_required'        // Electronic Travel Authorization needed
  | 'evisa_available'     // Electronic visa available
  | 'visa_required'       // Must obtain visa before travel
  | 'visa_free_restricted'// Visa-free with restrictions
  | 'admission_refused'   // Entry not allowed
  | 'covid_ban'           // COVID-related restrictions
  | 'unknown';            // Data not available

// Country metadata
export interface Country {
  iso_code: string;
  name: string;
  flag_emoji: string | null;
  region: string | null;
  subregion: string | null;
  is_popular_destination: boolean;
  requires_eta: boolean;
  eta_url: string | null;
  official_visa_url: string | null;
  currency: string | null;
  languages: string[] | null;
}

// Visa requirement between two countries
export interface VisaRequirement {
  id: number;
  passport_country: string;
  destination_country: string;
  visa_status: VisaStatus;
  visa_type: string | null;
  max_stay_days: number | null;
  notes: string | null;
  official_source_url: string | null;
  last_verified: string | null;
}

// Document required for visa application
export interface VisaDocument {
  id: number;
  destination_country: string;
  visa_type: string;
  document_type: string;
  is_required: boolean;
  description: string | null;
  notes: string | null;
  sort_order: number;
}

// Visa fee information
export interface VisaFee {
  id: number;
  destination_country: string;
  visa_type: string;
  fee_amount: number | null;
  fee_currency: string;
  processing_time_days_min: number | null;
  processing_time_days_max: number | null;
  notes: string | null;
}

// API Request types
export interface VisaCheckRequest {
  passport_country: string;  // ISO 2-letter code
  destination_country: string; // ISO 2-letter code
  purpose?: 'tourism' | 'business' | 'transit';
}

export interface MultiVisaCheckRequest {
  passport_country: string;
  destinations: string[]; // Array of ISO codes
  purpose?: 'tourism' | 'business' | 'transit';
}

// API Response types
export interface VisaCheckResponse {
  passport_country: Country;
  destination_country: Country;
  visa_status: VisaStatus;
  visa_status_label: string;
  visa_type: string | null;
  max_stay_days: number | null;
  max_stay_label: string | null;
  notes: string | null;
  official_source_url: string | null;
  last_verified: string | null;
  documents: VisaDocument[];
  fees: VisaFee[];
  recommendations: string[];
}

export interface MultiVisaCheckResponse {
  passport_country: Country;
  results: Array<{
    destination_country: Country;
    visa_status: VisaStatus;
    visa_status_label: string;
    max_stay_days: number | null;
    requires_action: boolean;
  }>;
  summary: {
    visa_free_count: number;
    visa_required_count: number;
    eta_required_count: number;
    visa_on_arrival_count: number;
    action_needed: string[];
  };
}

// Visa status labels for display
export const VISA_STATUS_LABELS: Record<VisaStatus, string> = {
  visa_free: 'Visa Free',
  visa_on_arrival: 'Visa on Arrival',
  eta_required: 'eTA Required',
  evisa_available: 'e-Visa Available',
  visa_required: 'Visa Required',
  visa_free_restricted: 'Visa Free (Restricted)',
  admission_refused: 'Entry Not Allowed',
  covid_ban: 'COVID Restrictions',
  unknown: 'Information Unavailable',
};

// Visa status colors for UI
export const VISA_STATUS_COLORS: Record<VisaStatus, { bg: string; text: string; border: string }> = {
  visa_free: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' },
  visa_on_arrival: { bg: 'bg-sky-50', text: 'text-sky-700', border: 'border-sky-200' },
  eta_required: { bg: 'bg-violet-50', text: 'text-violet-700', border: 'border-violet-200' },
  evisa_available: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' },
  visa_required: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' },
  visa_free_restricted: { bg: 'bg-lime-50', text: 'text-lime-700', border: 'border-lime-200' },
  admission_refused: { bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200' },
  covid_ban: { bg: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-200' },
  unknown: { bg: 'bg-slate-50', text: 'text-slate-700', border: 'border-slate-200' },
};

// Priority tourist destinations
export const PRIORITY_DESTINATIONS = [
  'TH', // Thailand
  'VN', // Vietnam
  'MY', // Malaysia
  'AE', // UAE (Dubai)
  'SG', // Singapore
  'IN', // India
  'ID', // Indonesia (Bali)
  'TR', // Turkey
  'AU', // Australia
  'NZ', // New Zealand
  'JP', // Japan
  'KR', // South Korea
  'EG', // Egypt
  'ZA', // South Africa
  'RU', // Russia
  'BR', // Brazil
  'MA', // Morocco
  'FR', // France
  'DE', // Germany
  'IT', // Italy
  'ES', // Spain
  'GB', // UK
  'US', // USA
  'CA', // Canada
  'MX', // Mexico
];

// Common passport countries for users
export const COMMON_PASSPORT_COUNTRIES = [
  'IN', // India
  'US', // USA
  'GB', // UK
  'AE', // UAE
  'SA', // Saudi Arabia
  'PK', // Pakistan
  'BD', // Bangladesh
  'CN', // China
  'RU', // Russia
  'DE', // Germany
  'FR', // France
  'AU', // Australia
  'CA', // Canada
  'JP', // Japan
  'KR', // South Korea
];
