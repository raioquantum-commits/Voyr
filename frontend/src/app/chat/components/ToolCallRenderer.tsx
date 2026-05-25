"use client";

import type { ToolCallData } from "@/types/chat";
import ItineraryCard from "./ItineraryCard";
import BudgetCard from "./BudgetCard";
import HotelOptionsCard from "./HotelOptionsCard";
import ActivityOptionsCard from "./ActivityOptionsCard";
import ComparisonCard from "./ComparisonCard";
import PackageCreatedCard from "./PackageCreatedCard";
import QuoteCard from "./QuoteCard";
import CheckoutCard from "./CheckoutCard";
import VisaInfoCard from "./VisaInfoCard";

interface ToolCallRendererProps {
  toolCall: ToolCallData;
}

/**
 * Registry mapping tool names to their React components.
 * Adding a new tool-bound component is a single entry here.
 */
/**
 * Registry mapping tool names to their React components.
 * Each component receives its typed props at runtime from the AI response.
 * The `as` casts are safe because the AI tool definition guarantees the shape.
 */
const TOOL_COMPONENT_MAP: Record<string, React.ComponentType<Record<string, unknown>>> = {
  show_itinerary: ItineraryCard as unknown as React.ComponentType<Record<string, unknown>>,
  show_budget_breakdown: BudgetCard as unknown as React.ComponentType<Record<string, unknown>>,
  show_hotel_options: HotelOptionsCard as unknown as React.ComponentType<Record<string, unknown>>,
  show_activity_options: ActivityOptionsCard as unknown as React.ComponentType<Record<string, unknown>>,
  show_comparison: ComparisonCard as unknown as React.ComponentType<Record<string, unknown>>,
  create_package: PackageCreatedCard as unknown as React.ComponentType<Record<string, unknown>>,
  generate_quote: QuoteCard as unknown as React.ComponentType<Record<string, unknown>>,
  start_checkout: CheckoutCard as unknown as React.ComponentType<Record<string, unknown>>,
  show_visa_info: VisaInfoCard as unknown as React.ComponentType<Record<string, unknown>>,
};

/**
 * Generative UI — maps AI tool calls to React components.
 * When the AI calls a tool, this component renders the corresponding
 * visual component inline in the chat.
 */
export default function ToolCallRenderer({ toolCall }: ToolCallRendererProps) {
  const Component = TOOL_COMPONENT_MAP[toolCall.name];
  if (!Component) {
    return (
      <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-500">
        <span className="font-mono text-xs">{toolCall.name}</span> — Tool result rendered
      </div>
    );
  }
  return <Component {...toolCall.arguments} />;
}
