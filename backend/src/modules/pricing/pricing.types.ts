import type { CustomerSegment, ListingType, SupplySource } from '../curated-listings/curated-listings.types.js';

export interface MarginRule {
  id: string;
  provider: string;
  listing_type: string | null;
  destination_slug: string | null;
  customer_segment: CustomerSegment;
  margin_type: 'percent' | 'flat';
  margin_value: number;
  min_margin_amount: number | null;
  is_active: boolean;
}

export interface ApplyMarginInput {
  provider: SupplySource | string;
  listingType?: ListingType | string;
  destinationSlug?: string;
  customerSegment?: CustomerSegment;
  basePrice: number;
}

export interface ApplyMarginResult {
  displayPrice: number;
  marginAmount: number;
  ruleId: string | null;
  costPrice: number;
}

export interface CreateMarginRuleDto {
  provider: string;
  listing_type?: string;
  destination_slug?: string;
  customer_segment?: CustomerSegment;
  margin_type?: 'percent' | 'flat';
  margin_value: number;
  min_margin_amount?: number;
  is_active?: boolean;
}

export type UpdateMarginRuleDto = Partial<CreateMarginRuleDto>;

export interface SupplyLineSnapshot {
  supply_source: string;
  supply_product: string;
  cost_amount: number;
  sell_amount: number;
  margin_amount: number;
  margin_rule_id: string | null;
  customer_segment: CustomerSegment;
  curated_listing_id?: string;
  provider_search_ref?: string;
  currency?: string;
}
