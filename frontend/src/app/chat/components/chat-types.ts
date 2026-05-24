import type { ChatMessage } from "@/types/chat";

export interface DayPlan {
  day_number: number;
  title: string;
  description: string;
}

export interface TripState {
  destination: string | null;
  travelers: number | null;
  nights: number | null;
  days: number;
  estimated_budget: number | null;
  days_plan: DayPlan[];
  trip_type: string[];
  budget_items: { category: string; amount: number }[];
}

export const DAY_IMAGES = [
  "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=200&q=80",
  "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=200&q=80",
  "https://images.unsplash.com/photo-1469474968028-56623f02e42e?w=200&q=80",
  "https://images.unsplash.com/photo-1500530855697-b586d89ba3f4?w=200&q=80",
];

export function extractTripState(messages: ChatMessage[]): TripState {
  const lastAssistant = [...messages].reverse().find((m) => m.role === "assistant");
  if (!lastAssistant) {
    return {
      destination: null,
      travelers: null,
      nights: null,
      days: 0,
      estimated_budget: null,
      days_plan: [],
      trip_type: [],
      budget_items: [],
    };
  }

  // Simple heuristic extraction from assistant message content
  const content = lastAssistant.content;
  const destinationMatch = content.match(/(?:visiting?|trip to|travel to|heading to|going to)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)/i);
  const travelersMatch = content.match(/(\d+)\s*(?:travelers?|people|persons?|pax)/i);
  const daysMatch = content.match(/(\d+)\s*(?:days?|nights?)/i);
  const budgetMatch = content.match(/(?:budget|cost|rs\.?|inr)\s*[:\s]*([\d,]+)/i);

  const budget = budgetMatch ? parseInt(budgetMatch[1].replace(/,/g, ""), 10) : null;
  const nights = daysMatch ? parseInt(daysMatch[1], 10) : null;

  return {
    destination: destinationMatch?.[1] ?? null,
    travelers: travelersMatch ? parseInt(travelersMatch[1], 10) : null,
    nights,
    days: nights ? nights + 1 : 0,
    estimated_budget: budget,
    days_plan: [],
    trip_type: [],
    budget_items: budget
      ? [{ category: "Estimated Total", amount: budget }]
      : [],
  };
}
