"use client";

import React from "react";
import type { ToolCallData } from "../useStreamChat";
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
 * Generative UI — maps AI tool calls to React components.
 * When the AI calls a tool, this component renders the corresponding
 * visual component inline in the chat.
 */
export default function ToolCallRenderer({ toolCall }: ToolCallRendererProps) {
  const args = toolCall.arguments;

  switch (toolCall.name) {
    case "show_itinerary":
      return (
        <ItineraryCard
          destination={args.destination as string}
          nights={args.nights as number}
          days={args.days as number}
          travelers={args.travelers as number}
          estimated_budget={args.estimated_budget as number}
          trip_type={args.trip_type as string[]}
          highlights={args.highlights as string[]}
          days_plan={args.days_plan as Array<{
            day_number: number;
            title: string;
            description: string;
            activities?: Array<{
              name: string;
              description: string;
              duration_hours?: number;
              category?: string;
            }>;
          }>}
        />
      );

    case "show_budget_breakdown":
      return (
        <BudgetCard
          destination={args.destination as string}
          currency={args.currency as string}
          items={args.items as Array<{ category: string; amount: number; note?: string }>}
          total_per_person={args.total_per_person as number}
          total_trip={args.total_trip as number | undefined}
          travelers={args.travelers as number}
        />
      );

    case "show_hotel_options":
      return (
        <HotelOptionsCard
          destination={args.destination as string}
          options={args.options as Array<{
            name: string;
            category: string;
            price_per_night: number;
            currency: string;
            rating: number;
            highlights: string[];
            location?: string;
          }>}
        />
      );

    case "show_activity_options":
      return (
        <ActivityOptionsCard
          destination={args.destination as string}
          activities={args.activities as Array<{
            name: string;
            description: string;
            duration: string;
            price: number;
            currency: string;
            category: string;
            difficulty?: string;
          }>}
        />
      );

    case "show_comparison":
      return (
        <ComparisonCard
          title={args.title as string}
          options={args.options as Array<{
            name: string;
            pros: string[];
            cons: string[];
            budget: string;
            best_for: string;
            weather?: string;
          }>}
        />
      );

    case "create_package":
      return (
        <PackageCreatedCard
          destination={args.destination as string}
          nights={args.nights as number}
          people={args.people as number}
          package_id={args.package_id as string | undefined}
        />
      );

    case "generate_quote":
      return (
        <QuoteCard
          package_id={args.package_id as string}
          quote_id={args.quote_id as string | undefined}
          final_amount={args.final_amount as number | undefined}
          valid_until={args.valid_until as string | undefined}
        />
      );

    case "start_checkout":
      return (
        <CheckoutCard
          quote_id={args.quote_id as string}
          checkout_url={args.checkout_url as string | undefined}
          payment_id={args.payment_id as string | undefined}
        />
      );

    case "show_visa_info":
      return (
        <VisaInfoCard
          destination={args.destination as string}
          passport_country={args.passport_country as string}
          visa_status={args.visa_status as string}
          visa_type={args.visa_type as string | undefined}
          max_stay_days={args.max_stay_days as number | undefined}
          notes={args.notes as string | undefined}
          official_source_url={args.official_source_url as string | undefined}
          recommendations={args.recommendations as string[] | undefined}
          documents={args.documents as Array<{ document_type: string; is_required: boolean; description?: string }> | undefined}
        />
      );

    default:
      return (
        <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-500">
          <span className="font-mono text-xs">{toolCall.name}</span> — Tool result rendered
        </div>
      );
  }
}
