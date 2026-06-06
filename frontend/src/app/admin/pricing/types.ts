export interface MarginRuleRow {
  id: string;
  provider: string;
  listing_type: string | null;
  destination_slug: string | null;
  customer_segment: "b2c" | "b2b" | "all";
  margin_type: "percent" | "flat";
  margin_value: number;
  min_margin_amount: number | null;
  is_active: boolean;
}

export interface MarginPreviewResult {
  displayPrice: number;
  marginAmount: number;
  ruleId: string | null;
  costPrice: number;
}

export const EMPTY_RULE = {
  provider: "all",
  listing_type: "",
  destination_slug: "",
  customer_segment: "b2c" as const,
  margin_type: "percent" as const,
  margin_value: 10,
  min_margin_amount: "",
  is_active: true,
};
