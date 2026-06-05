import type { MakcorpsService } from '../makcorps/makcorps.service.js';
import type { GeoapifyService } from '../geoapify/geoapify.service.js';
import type { AviationStackService } from '../aviation-stack/aviation-stack.service.js';
import type { TripIntent } from '../ai-gateway/trip-intent.js';
import {
  buildDisplayToolsFromPlan,
  buildFollowUpToolsFromPlan,
  type DisplayToolCall,
} from '../ai-gateway/display-tools-builder.js';
import {
  emptyTripPlan,
  type PlanSelectionRequest,
  type SelectedActivity,
  type SelectedFlightRoute,
  type SelectedHotel,
  type TripPlan,
} from './trip-plan.types.js';

/** Primary airport IATA for Makcorps/Aviation Stack routing (real reference data, not mock content). */
export const DESTINATION_AIRPORT_IATA: Record<string, string> = {
  bali: 'DPS',
  dubai: 'DXB',
  bangkok: 'BKK',
  singapore: 'SIN',
  tokyo: 'NRT',
  paris: 'CDG',
  london: 'LHR',
  sydney: 'SYD',
  phuket: 'HKT',
  'kuala lumpur': 'KUL',
  mumbai: 'BOM',
  delhi: 'DEL',
  goa: 'GOI',
};

export interface TripPlanServiceDeps {
  makcorps: MakcorpsService;
  geoapify: GeoapifyService;
  aviationStack: AviationStackService;
}

function getTripDates(nights: number): { checkin: string; checkout: string } {
  const today = new Date();
  const checkin = new Date(today);
  checkin.setDate(checkin.getDate() + 30);
  const checkout = new Date(checkin);
  checkout.setDate(checkout.getDate() + nights);
  const fmt = (d: Date) => d.toISOString().split('T')[0];
  return { checkin: fmt(checkin), checkout: fmt(checkout) };
}

function parsePrice(priceStr?: string): number {
  if (!priceStr) return 0;
  const num = parseFloat(priceStr.replace(/[^0-9.]/g, ''));
  return Number.isNaN(num) ? 0 : num;
}

function categorizeHotel(price: number, rating: number): string {
  if (price >= 200 || rating >= 4.5) return 'Luxury';
  if (price >= 80 || rating >= 4) return 'Mid-Range';
  return 'Budget';
}

function placeCategory(categories: string[]): string {
  const cats = categories.join(' ').toLowerCase();
  if (cats.includes('catering') || cats.includes('restaurant')) return 'Food';
  if (cats.includes('beach') || cats.includes('water')) return 'Water';
  if (cats.includes('park') || cats.includes('nature')) return 'Nature';
  if (cats.includes('museum') || cats.includes('heritage') || cats.includes('sights')) return 'Cultural';
  return 'Adventure';
}

function isStale(plan: TripPlan): boolean {
  if (!plan.live_data.fetched_at) return true;
  const ageMs = Date.now() - new Date(plan.live_data.fetched_at).getTime();
  return ageMs > 60 * 60 * 1000;
}

export function mergeIntentIntoPlan(plan: TripPlan, intent: TripIntent): TripPlan {
  const dates = getTripDates(intent.nights);
  return {
    ...plan,
    destination: intent.destination,
    nights: intent.nights,
    days: intent.days,
    travelers: intent.travelers,
    cityid: intent.cityid ?? plan.cityid,
    country: intent.country ?? plan.country,
    checkin: dates.checkin,
    checkout: dates.checkout,
  };
}

export function createTripPlanService(deps: TripPlanServiceDeps) {
  async function fetchLiveData(plan: TripPlan): Promise<TripPlan> {
    const next: TripPlan = {
      ...plan,
      live_data: { hotels: [], places: [], routes: [], fetched_at: new Date().toISOString() },
      api_errors: [],
    };

    if (plan.cityid && plan.checkin && plan.checkout) {
      try {
        const hotelResult = await deps.makcorps.searchHotels({
          cityid: plan.cityid,
          checkin: plan.checkin,
          checkout: plan.checkout,
          adults: plan.travelers,
          rooms: 1,
          cur: 'USD',
          pagination: 0,
        });
        next.live_data.hotels = hotelResult.hotels.slice(0, 12);
        if (next.live_data.hotels.length === 0) {
          next.api_errors.push('No live hotel rates returned for this destination and dates.');
        }
      } catch (err) {
        next.api_errors.push(`Hotel search unavailable: ${(err as Error).message}`);
      }
    } else if (plan.destination) {
      next.api_errors.push('Hotel search needs a supported destination with a mapped city ID.');
    }

    if (plan.destination) {
      try {
        const searchText = plan.country ? `${plan.destination}, ${plan.country}` : plan.destination;
        const places = await deps.geoapify.searchPlaces({
          text: searchText,
          categories: 'tourism.attraction,tourism.sights,entertainment,catering.restaurant',
          limit: 12,
        });
        next.live_data.places = places;
        if (places.length === 0) {
          next.api_errors.push('No attractions or activities found for this destination.');
        }
      } catch (err) {
        next.api_errors.push(`Activity search unavailable: ${(err as Error).message}`);
      }
    }

    const arrivalIata = plan.destination
      ? DESTINATION_AIRPORT_IATA[plan.destination.toLowerCase()]
      : undefined;

    if (arrivalIata) {
      try {
        const routesResult = await deps.aviationStack.getRoutes(100, 0);
        next.live_data.routes = routesResult.data
          .filter((route) => route.arrival_airport_iata === arrivalIata)
          .slice(0, 8);
        if (next.live_data.routes.length === 0) {
          next.api_errors.push(`No published airline routes found to ${arrivalIata}.`);
        }
      } catch (err) {
        next.api_errors.push(`Flight route data unavailable: ${(err as Error).message}`);
      }
    }

    return next;
  }

  async function ensureFreshPlan(plan: TripPlan, intent?: TripIntent | null): Promise<TripPlan> {
    let merged = intent ? mergeIntentIntoPlan(plan, intent) : plan;
    if (isStale(merged) && merged.destination) {
      merged = await fetchLiveData(merged);
    }
    return merged;
  }

  function applySelection(plan: TripPlan, selection: PlanSelectionRequest): TripPlan {
    switch (selection.type) {
      case 'hotel': {
        const hotel: SelectedHotel = {
          name: selection.item.name as string,
          price_per_night: selection.item.price_per_night as number,
          currency: (selection.item.currency as string) || 'USD',
          category: selection.item.category as string,
          rating: selection.item.rating as number,
          location: selection.item.location as string | undefined,
          hotel_id: selection.item.hotel_id as number | undefined,
          vendor: selection.item.vendor as string | undefined,
        };
        return { ...plan, selected_hotel: hotel };
      }
      case 'activity': {
        const activity: SelectedActivity = {
          name: selection.item.name as string,
          description: selection.item.description as string,
          duration: selection.item.duration as string,
          category: selection.item.category as string,
          place_id: selection.item.place_id as string | undefined,
          address: selection.item.address as string | undefined,
        };
        const exists = plan.selected_activities.some((a) => a.name === activity.name);
        if (exists) return plan;
        return { ...plan, selected_activities: [...plan.selected_activities, activity] };
      }
      case 'remove_activity': {
        const name = selection.item.name as string;
        return {
          ...plan,
          selected_activities: plan.selected_activities.filter((a) => a.name !== name),
        };
      }
      case 'flight': {
        const flight: SelectedFlightRoute = {
          route_id: selection.item.route_id as string,
          airline_iata: selection.item.airline_iata as string,
          departure_iata: selection.item.departure_iata as string,
          arrival_iata: selection.item.arrival_iata as string,
          label: selection.item.label as string,
        };
        return { ...plan, selected_flight: flight };
      }
      default:
        return plan;
    }
  }

  function buildPlanSummary(plan: TripPlan): string {
    const lines: string[] = [];
    if (plan.destination) {
      lines.push(`Destination: ${plan.destination} (${plan.nights} nights, ${plan.travelers} travelers)`);
    }
    if (plan.selected_hotel) {
      lines.push(`Selected hotel: ${plan.selected_hotel.name} at ${plan.selected_hotel.currency} ${plan.selected_hotel.price_per_night}/night`);
    }
    if (plan.selected_activities.length > 0) {
      lines.push(`Selected activities: ${plan.selected_activities.map((a) => a.name).join(', ')}`);
    }
    if (plan.selected_flight) {
      lines.push(`Selected flight route: ${plan.selected_flight.label}`);
    }
    if (plan.live_data.hotels.length > 0) {
      lines.push(`Live hotels available: ${plan.live_data.hotels.slice(0, 3).map((h) => h.name).join(', ')}`);
    }
    if (plan.live_data.places.length > 0) {
      lines.push(`Live activities available: ${plan.live_data.places.slice(0, 4).map((p) => p.name).join(', ')}`);
    }
    if (plan.api_errors.length > 0) {
      lines.push(`Data gaps: ${plan.api_errors.join('; ')}`);
    }
    return lines.join('\n');
  }

  function hotelFromMakcorps(hotel: import('../makcorps/makcorps.service.js').MakcorpsHotel): SelectedHotel {
    const price = parsePrice(hotel.price1 || hotel.price2);
    return {
      name: hotel.name,
      price_per_night: Math.round(price) || 0,
      currency: 'USD',
      category: categorizeHotel(price, hotel.reviews.rating),
      rating: Math.min(5, Math.max(1, Math.round(hotel.reviews.rating))),
      location: undefined,
      hotel_id: hotel.hotelId,
      vendor: hotel.vendor1 || hotel.vendor2,
    };
  }

  function activityFromPlace(place: import('../geoapify/geoapify.service.js').GeoapifyPlace, index: number): SelectedActivity {
    return {
      name: place.name,
      description: place.address || place.name,
      duration: index % 2 === 0 ? '2-3 hours' : 'Half day',
      category: placeCategory(place.categories),
      place_id: place.id,
      address: place.address,
    };
  }

  return {
    emptyTripPlan,
    mergeIntentIntoPlan,
    ensureFreshPlan,
    fetchLiveData,
    applySelection,
    buildPlanSummary,
    buildDisplayTools(plan: TripPlan): DisplayToolCall[] {
      return buildDisplayToolsFromPlan(plan);
    },
    buildFollowUpTools(plan: TripPlan, followUp: 'activities' | 'hotels' | 'budget' | 'itinerary' | 'flights'): DisplayToolCall[] {
      return buildFollowUpToolsFromPlan(plan, followUp);
    },
    hotelFromMakcorps,
    activityFromPlace,
    selectionConfirmationMessage(plan: TripPlan, selection: PlanSelectionRequest): string {
      switch (selection.type) {
        case 'hotel':
          return `Got it — **${plan.selected_hotel?.name}** is now your hotel. I've updated your itinerary and budget below.`;
        case 'activity':
          return `Added **${selection.item.name}** to your trip. You can keep selecting or ask me to adjust the schedule.`;
        case 'remove_activity':
          return `Removed **${selection.item.name}** from your plan.`;
        case 'flight':
          return `Noted your preferred route: **${plan.selected_flight?.label}**. I can help compare alternatives or move to booking when you're ready.`;
        default:
          return 'Your plan has been updated.';
      }
    },
  };
}

export type TripPlanService = ReturnType<typeof createTripPlanService>;
