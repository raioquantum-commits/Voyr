import { queryOne } from '../../db/index.js';
import type { CuratedListingsService } from '../curated-listings/curated-listings.service.js';
import type { CustomerSegment } from '../curated-listings/curated-listings.types.js';
import type { SupplyLineSnapshot } from '../pricing/pricing.types.js';
import type { TripPlan } from './trip-plan.types.js';

export interface PlanPackageLine {
  option_id: string;
  quantity: number;
  selected_date: string;
  broker: SupplyLineSnapshot & { name: string; listing_id?: string };
}

function defaultStartDate(offsetDays = 30): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().split('T')[0];
}

async function resolveInventoryOptionId(
  curatedListings: CuratedListingsService,
  listingId?: string,
): Promise<string | null> {
  if (!listingId) return null;
  try {
    const listing = await curatedListings.getById(listingId);
    return listing.inventory_option_id;
  } catch {
    return null;
  }
}

function marginBetween(sell: number, cost: number): number {
  return Math.round((sell - cost) * 100) / 100;
}

export async function planToPackageItems(
  plan: TripPlan,
  deps: { curatedListings: CuratedListingsService },
): Promise<PlanPackageLine[]> {
  const lines: PlanPackageLine[] = [];
  const segment: CustomerSegment = plan.customer_segment ?? 'b2c';
  const selectedDate = plan.checkin || defaultStartDate();

  if (plan.selected_hotel) {
    const hotel = plan.selected_hotel;
    const optionId = await resolveInventoryOptionId(deps.curatedListings, hotel.listing_id);
    if (optionId) {
      const sell = hotel.sell_amount ?? hotel.price_per_night;
      const cost = hotel.cost_amount ?? sell;
      lines.push({
        option_id: optionId,
        quantity: Math.max(1, plan.nights),
        selected_date: selectedDate,
        broker: {
          name: hotel.name,
          listing_id: hotel.listing_id,
          supply_source: hotel.supply_source ?? (hotel.source === 'curated' ? 'curated' : 'makcorps'),
          supply_product: 'hotel',
          cost_amount: cost,
          sell_amount: sell,
          margin_amount: marginBetween(sell, cost),
          margin_rule_id: null,
          customer_segment: segment,
          curated_listing_id: hotel.listing_id,
          currency: hotel.currency,
        },
      });
    }
  }

  for (const activity of plan.selected_activities) {
    const optionId = await resolveInventoryOptionId(deps.curatedListings, activity.listing_id);
    if (!optionId) continue;
    const sell = activity.sell_amount ?? activity.price ?? 0;
    const cost = activity.cost_amount ?? sell;
    lines.push({
      option_id: optionId,
      quantity: 1,
      selected_date: selectedDate,
      broker: {
        name: activity.name,
        listing_id: activity.listing_id,
        supply_source: activity.source === 'curated' ? 'curated' : 'geoapify',
        supply_product: 'activity',
        cost_amount: cost,
        sell_amount: sell,
        margin_amount: marginBetween(sell, cost),
        margin_rule_id: null,
        customer_segment: segment,
        curated_listing_id: activity.listing_id,
        currency: activity.currency ?? 'USD',
      },
    });
  }

  if (plan.selected_flight) {
    const flight = plan.selected_flight;
    const optionId = await resolveInventoryOptionId(deps.curatedListings, flight.listing_id);
    if (optionId) {
      const sell = flight.sell_amount ?? 0;
      const cost = flight.cost_amount ?? sell;
      lines.push({
        option_id: optionId,
        quantity: 1,
        selected_date: selectedDate,
        broker: {
          name: flight.label,
          listing_id: flight.listing_id,
          supply_source: flight.source === 'curated' ? 'curated' : 'aviation_stack',
          supply_product: 'flight',
          cost_amount: cost,
          sell_amount: sell,
          margin_amount: marginBetween(sell, cost),
          margin_rule_id: null,
          customer_segment: segment,
          curated_listing_id: flight.listing_id,
          currency: 'USD',
        },
      });
    }
  }

  if (plan.selected_ticket) {
    const ticket = plan.selected_ticket;
    const optionId = await resolveInventoryOptionId(deps.curatedListings, ticket.listing_id);
    if (optionId) {
      lines.push({
        option_id: optionId,
        quantity: 1,
        selected_date: selectedDate,
        broker: {
          name: ticket.name,
          listing_id: ticket.listing_id,
          supply_source: 'curated',
          supply_product: 'ticket',
          cost_amount: ticket.cost_amount,
          sell_amount: ticket.sell_amount,
          margin_amount: marginBetween(ticket.sell_amount, ticket.cost_amount),
          margin_rule_id: null,
          customer_segment: segment,
          curated_listing_id: ticket.listing_id,
          currency: ticket.currency,
        },
      });
    }
  }

  return lines;
}

/** Merge broker economics onto service_options.metadata for quote snapshots. */
export async function attachBrokerMetadataToOption(
  optionId: string,
  broker: PlanPackageLine['broker'],
): Promise<void> {
  await queryOne(
    `UPDATE service_options SET metadata = COALESCE(metadata, '{}'::jsonb) || $1::jsonb WHERE id = $2 RETURNING id`,
    [
      JSON.stringify({
        supply_source: broker.supply_source,
        supply_product: broker.supply_product,
        cost_amount: broker.cost_amount,
        sell_amount: broker.sell_amount,
        margin_amount: broker.margin_amount,
        margin_rule_id: broker.margin_rule_id,
        customer_segment: broker.customer_segment,
        curated_listing_id: broker.curated_listing_id,
        currency: broker.currency,
        broker_name: broker.name,
      }),
      optionId,
    ],
  );
}
