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

export interface ToolRenderContext {
  conversationId?: string | null;
}

interface ToolCallRendererProps {
  toolCall: ToolCallData;
  conversationId?: string | null;
}

type ToolFactory = (
  props: Record<string, unknown>,
  ctx: ToolRenderContext,
) => React.ReactElement;

const TOOL_COMPONENTS: Record<string, React.ComponentType<Record<string, unknown>>> = {
  show_itinerary: ItineraryCard as unknown as React.ComponentType<Record<string, unknown>>,
  show_budget_breakdown: BudgetCard as unknown as React.ComponentType<Record<string, unknown>>,
  show_hotel_options: HotelOptionsCard as unknown as React.ComponentType<Record<string, unknown>>,
  show_activity_options: ActivityOptionsCard as unknown as React.ComponentType<Record<string, unknown>>,
  show_comparison: ComparisonCard as unknown as React.ComponentType<Record<string, unknown>>,
  create_package: PackageCreatedCard as unknown as React.ComponentType<Record<string, unknown>>,
  generate_quote: QuoteCard as unknown as React.ComponentType<Record<string, unknown>>,
  show_visa_info: VisaInfoCard as unknown as React.ComponentType<Record<string, unknown>>,
};

const TOOL_FACTORIES: Record<string, ToolFactory> = {
  start_checkout: (props, ctx) => (
    <CheckoutCard
      quote_id={props.quote_id as string}
      checkout_url={props.checkout_url as string | undefined}
      payment_id={props.payment_id as string | undefined}
      return_url={props.return_url as string | undefined}
      conversation_id={ctx.conversationId ?? undefined}
      success={props.success as boolean | undefined}
      error={props.error as string | undefined}
    />
  ),
};

export default function ToolCallRenderer({ toolCall, conversationId }: ToolCallRendererProps) {
  const ctx: ToolRenderContext = { conversationId };
  const factory = TOOL_FACTORIES[toolCall.name];

  if (factory) {
    return factory(toolCall.arguments, ctx);
  }

  const Component = TOOL_COMPONENTS[toolCall.name];
  if (!Component) {
    return (
      <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-500">
        <span className="font-mono text-xs">{toolCall.name}</span> — Tool result rendered
      </div>
    );
  }

  return <Component {...toolCall.arguments} />;
}
