import type { MakcorpsHotel } from '../makcorps/makcorps.service.js';
import type { GeoapifyPlace } from '../geoapify/geoapify.service.js';
import type { Route } from '../aviation-stack/aviation-stack.service.js';
import type { CuratedListingSnapshot } from '../curated-listings/curated-listings.types.js';
import type { PricingService } from '../pricing/pricing.service.js';
import type { TripPlan } from '../trip-plan/trip-plan.types.js';

export interface DisplayToolCall {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
}

export interface TripDataBundle {
  hotels?: MakcorpsHotel[];
  places?: GeoapifyPlace[];
  routes?: Route[];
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

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function placeCategory(place: GeoapifyPlace): string {
  const cats = place.categories.join(' ').toLowerCase();
  if (cats.includes('catering') || cats.includes('restaurant')) return 'Food';
  if (cats.includes('beach') || cats.includes('water')) return 'Water';
  if (cats.includes('park') || cats.includes('nature')) return 'Nature';
  if (cats.includes('museum') || cats.includes('heritage') || cats.includes('sights')) return 'Cultural';
  return 'Adventure';
}

function nextToolId(prefix: string, name: string, counter: number): string {
  return `${prefix}-${name}-${Date.now()}-${counter++}`;
}

function curatedByType(plan: TripPlan, type: CuratedListingSnapshot['listing_type']): CuratedListingSnapshot[] {
  return plan.live_data.curated.filter((c) => c.listing_type === type);
}

function applyHotelMargin(
  pricing: PricingService | undefined,
  plan: TripPlan,
  basePrice: number,
): { sell: number; cost: number } {
  if (!pricing || basePrice <= 0) return { sell: basePrice, cost: basePrice };
  const result = pricing.applyMarginSync({
    provider: 'makcorps',
    listingType: 'hotel',
    destinationSlug: plan.destination ?? undefined,
    customerSegment: plan.customer_segment,
    basePrice,
  });
  return { sell: result.displayPrice, cost: result.costPrice };
}

function buildHotelOptionsFromLive(plan: TripPlan, pricing?: PricingService): Record<string, unknown> | null {
  const curatedHotels = curatedByType(plan, 'hotel');
  const hotels = plan.live_data.hotels;
  if (curatedHotels.length === 0 && hotels.length === 0) return null;

  const curatedOptions = curatedHotels.map((c) => {
    const payload = c.payload as Record<string, unknown>;
    const rating = Number(payload.rating ?? 4.5);
    return {
      name: c.title,
      category: (payload.category as string) || 'Tripora Pick',
      price_per_night: Math.round(c.sell_price),
      currency: c.currency,
      rating: Math.min(5, Math.max(1, Math.round(rating))),
      highlights: [
        c.description || 'Hand-picked by Tripora',
        ...(Array.isArray(payload.highlights) ? (payload.highlights as string[]) : []),
      ],
      location: (payload.address as string) || plan.destination,
      source: 'curated',
      featured: true,
      listing_id: c.listing_id,
      badges: c.badges,
      cost_amount: c.cost_price,
      sell_amount: c.sell_price,
      supply_source: 'curated',
    };
  });

  const sorted = [...hotels].sort((a, b) => b.reviews.rating - a.reviews.rating);
  const apiOptions = sorted.slice(0, 6).map((hotel) => {
    const base = parsePrice(hotel.price1 || hotel.price2);
    const { sell, cost } = applyHotelMargin(pricing, plan, base);
    const vendor = hotel.vendor1 || hotel.vendor2 || 'OTA';
    return {
      name: hotel.name,
      category: categorizeHotel(sell, hotel.reviews.rating),
      price_per_night: Math.round(sell),
      currency: 'USD',
      rating: Math.min(5, Math.max(1, Math.round(hotel.reviews.rating))),
      highlights: [
        `${hotel.reviews.rating}/5 from ${hotel.reviews.count} reviews`,
        `Live rate via ${vendor}`,
      ],
      location: plan.destination,
      hotel_id: hotel.hotelId,
      vendor,
      source: 'api',
      featured: false,
      cost_amount: cost,
      sell_amount: sell,
      supply_source: 'makcorps',
    };
  });

  const options = [...curatedOptions, ...apiOptions].slice(0, 8);
  if (options.length === 0) return null;

  return {
    destination: capitalize(plan.destination || 'Trip'),
    options,
  };
}

function buildActivityOptionsFromLive(plan: TripPlan, pricing?: PricingService): Record<string, unknown> | null {
  const curatedActivities = curatedByType(plan, 'activity');
  const places = plan.live_data.places;
  if (curatedActivities.length === 0 && places.length === 0) return null;

  const curatedItems = curatedActivities.map((c) => {
    const payload = c.payload as Record<string, unknown>;
    return {
      name: c.title,
      description: c.description || (payload.address as string) || c.title,
      duration: (payload.duration as string) || 'Half day',
      price: Math.round(c.sell_price),
      currency: c.currency,
      category: (payload.category as string) || 'Experience',
      difficulty: (payload.difficulty as string) || 'Easy',
      source: 'curated',
      featured: true,
      listing_id: c.listing_id,
      badges: c.badges,
      cost_amount: c.cost_price,
      sell_amount: c.sell_price,
      address: payload.address as string | undefined,
    };
  });

  const apiItems = places.slice(0, 8).map((place, index) => {
    let sell = 0;
    if (pricing) {
      sell = pricing.applyMarginSync({
        provider: 'geoapify',
        listingType: 'activity',
        destinationSlug: plan.destination ?? undefined,
        customerSegment: plan.customer_segment,
        basePrice: 0,
      }).displayPrice;
    }
    return {
      name: place.name,
      description: place.address || `Attraction in ${plan.destination}`,
      duration: index % 2 === 0 ? '2-3 hours' : 'Half day',
      price: sell,
      currency: 'USD',
      category: placeCategory(place),
      difficulty: 'Easy',
      place_id: place.id,
      address: place.address,
      price_note: 'Entry fees vary — confirm locally',
      source: 'api',
      featured: false,
      supply_source: 'geoapify',
    };
  });

  return {
    destination: capitalize(plan.destination || 'Trip'),
    activities: [...curatedItems, ...apiItems].slice(0, 10),
  };
}

function buildFlightOptionsFromLive(plan: TripPlan): Record<string, unknown> | null {
  const curatedFlights = curatedByType(plan, 'flight');
  const routes = plan.live_data.routes;
  if (curatedFlights.length === 0 && routes.length === 0) return null;

  const curatedOptions = curatedFlights.map((c) => {
    const payload = c.payload as Record<string, unknown>;
    return {
      route_id: c.listing_id,
      airline_iata: (payload.airline as string) || 'XX',
      departure_iata: (payload.dep_iata as string) || '',
      arrival_iata: (payload.arr_iata as string) || '',
      label: (payload.label as string) || c.title,
      source: 'curated',
      featured: true,
      listing_id: c.listing_id,
      badges: c.badges,
      sell_amount: c.sell_price,
      cost_amount: c.cost_price,
      currency: c.currency,
    };
  });

  const apiOptions = routes.map((route) => ({
    route_id: route.route_id,
    airline_iata: route.airline_iata,
    departure_iata: route.departure_airport_iata,
    arrival_iata: route.arrival_airport_iata,
    label: `${route.airline_iata} ${route.departure_airport_iata} → ${route.arrival_airport_iata}`,
    source: 'api',
    featured: false,
    supply_source: 'aviation_stack',
  }));

  return {
    destination: capitalize(plan.destination || 'Trip'),
    note: 'Published airline routes (live reference). Fares require a separate quote.',
    options: [...curatedOptions, ...apiOptions].slice(0, 8),
  };
}

function buildTicketOptionsFromLive(plan: TripPlan): Record<string, unknown> | null {
  const tickets = curatedByType(plan, 'ticket');
  if (tickets.length === 0) return null;

  return {
    destination: capitalize(plan.destination || 'Trip'),
    tickets: tickets.map((c) => {
      const payload = c.payload as Record<string, unknown>;
      return {
        name: c.title,
        venue: payload.venue as string | undefined,
        event_date: payload.event_date as string | undefined,
        seat_class: payload.seat_class as string | undefined,
        listing_id: c.listing_id,
        price: Math.round(c.sell_price),
        currency: c.currency,
        source: 'curated',
        featured: true,
        badges: c.badges,
        cost_amount: c.cost_price,
        sell_amount: c.sell_price,
        description: c.description,
      };
    }),
  };
}

function buildItineraryFromPlan(plan: TripPlan): Record<string, unknown> | null {
  if (!plan.destination) return null;

  const curatedItinerary = curatedByType(plan, 'itinerary')[0];
  if (curatedItinerary) {
    const payload = curatedItinerary.payload as Record<string, unknown>;
    const daysPlan = payload.days as unknown[] | undefined;
    if (Array.isArray(daysPlan) && daysPlan.length > 0) {
      return {
        destination: capitalize(plan.destination),
        nights: plan.nights,
        days: plan.days,
        travelers: plan.travelers,
        estimated_budget: Math.round(curatedItinerary.sell_price),
        trip_type: ['Recommended by Tripora'],
        highlights: daysPlan.slice(0, 4).map((d) => (d as Record<string, unknown>).title as string),
        days_plan: daysPlan,
        curated: true,
        listing_id: curatedItinerary.listing_id,
      };
    }
  }

  const activityPool = plan.selected_activities.length > 0
    ? plan.selected_activities.map((a) => ({
        name: a.name,
        description: a.description,
        category: a.category,
      }))
    : [
        ...curatedByType(plan, 'activity').map((c) => ({
          name: c.title,
          description: c.description,
          category: (c.payload.category as string) || 'Experience',
        })),
        ...plan.live_data.places.map((p) => ({
          name: p.name,
          description: p.address || p.name,
          category: placeCategory(p),
        })),
      ];

  if (activityPool.length === 0) return null;

  const highlights = activityPool.slice(0, 4).map((a) => a.name);

  const daysPlan = Array.from({ length: plan.days }, (_, index) => {
    const dayNumber = index + 1;
    const activity = activityPool[index % activityPool.length];

    if (dayNumber === 1) {
      return {
        day_number: 1,
        title: plan.selected_hotel
          ? `Arrival — ${plan.selected_hotel.name}`
          : 'Arrival & check-in',
        description: plan.selected_hotel
          ? `Check in at ${plan.selected_hotel.name} and explore the area nearby.`
          : `Arrive in ${capitalize(plan.destination || 'your destination')}, check in, and ease into the trip.`,
        activities: [
          {
            name: plan.selected_hotel?.name || 'Airport transfer & check-in',
            description: plan.selected_hotel
              ? `Stay at ${plan.selected_hotel.name}`
              : 'Transfer to hotel and settle in',
            duration_hours: 2,
            category: 'Transfer',
          },
        ],
      };
    }

    return {
      day_number: dayNumber,
      title: activity.name,
      description: activity.description,
      activities: [
        {
          name: activity.name,
          description: activity.description,
          duration_hours: 3,
          category: activity.category,
        },
      ],
    };
  });

  const hotelNightly = plan.selected_hotel?.price_per_night
    ?? (plan.live_data.hotels[0]
      ? parsePrice(plan.live_data.hotels[0].price1)
      : curatedByType(plan, 'hotel')[0]?.sell_price
      ?? 0);
  const estimatedBudget = Math.round(
    hotelNightly * plan.nights
    + plan.selected_activities.length * 40
    + (plan.selected_flight ? 500 : 450)
    + (plan.selected_ticket?.sell_amount ?? 0),
  );

  return {
    destination: capitalize(plan.destination),
    nights: plan.nights,
    days: plan.days,
    travelers: plan.travelers,
    estimated_budget: estimatedBudget,
    trip_type: ['Sightseeing', 'Culture', 'Relaxation'],
    highlights,
    days_plan: daysPlan,
    selected_hotel: plan.selected_hotel?.name ?? null,
    selected_flight: plan.selected_flight?.label ?? null,
  };
}

function buildBudgetFromPlan(plan: TripPlan): Record<string, unknown> | null {
  if (!plan.destination) return null;

  const nightly = plan.selected_hotel?.price_per_night
    ?? curatedByType(plan, 'hotel')[0]?.sell_price
    ?? (() => {
      const prices = plan.live_data.hotels
        .map((h) => parsePrice(h.price1 || h.price2))
        .filter((p) => p > 0);
      return prices.length > 0
        ? prices.reduce((sum, p) => sum + p, 0) / prices.length
        : 0;
    })();

  if (nightly <= 0 && !plan.selected_hotel && !plan.selected_ticket) return null;

  const hotelTotal = Math.round((nightly || 0) * plan.nights);
  const activityTotal = plan.selected_activities.reduce((sum, a) => sum + (a.sell_amount ?? a.price ?? 40), 0);
  const ticketTotal = plan.selected_ticket?.sell_amount ?? 0;
  const flightNote = plan.selected_flight
    ? `Route ${plan.selected_flight.label} — fare on request`
    : 'Estimate — select a route for a tailored quote';
  const flights = plan.selected_flight?.sell_amount ?? (plan.selected_flight ? 500 : 0);
  const meals = Math.round(plan.days * 35);
  const transfers = 80;
  const totalPerPerson = hotelTotal + flights + activityTotal + ticketTotal + meals + transfers;

  const items = [
    ...(flights > 0
      ? [{ category: 'Flights (est.)', amount: flights, note: flightNote }]
      : [{ category: 'Flights', amount: 0, note: flightNote }]),
    ...(hotelTotal > 0
      ? [{ category: 'Hotels', amount: hotelTotal, note: `${plan.nights} nights${plan.selected_hotel ? ` at ${plan.selected_hotel.name}` : ''}` }]
      : []),
    ...(activityTotal > 0
      ? [{ category: 'Activities', amount: activityTotal, note: `${plan.selected_activities.length} selected experiences` }]
      : []),
    ...(ticketTotal > 0
      ? [{ category: 'Tickets', amount: ticketTotal, note: plan.selected_ticket?.name }]
      : []),
    { category: 'Meals', amount: meals, note: 'Mix of local & mid-range dining' },
    { category: 'Transfers', amount: transfers, note: 'Airport & local transport' },
  ];

  return {
    destination: capitalize(plan.destination),
    currency: 'USD',
    travelers: plan.travelers,
    items,
    total_per_person: totalPerPerson,
    total_trip: totalPerPerson * plan.travelers,
  };
}

export function buildDisplayToolsFromPlan(
  plan: TripPlan,
  pricing?: PricingService,
  idPrefix = 'plan',
): DisplayToolCall[] {
  const tools: DisplayToolCall[] = [];
  let counter = 0;

  const itinerary = buildItineraryFromPlan(plan);
  if (itinerary) {
    tools.push({ id: nextToolId(idPrefix, 'show_itinerary', counter++), name: 'show_itinerary', arguments: itinerary });
  }

  const hotels = buildHotelOptionsFromLive(plan, pricing);
  if (hotels) {
    tools.push({ id: nextToolId(idPrefix, 'show_hotel_options', counter++), name: 'show_hotel_options', arguments: hotels });
  }

  const activities = buildActivityOptionsFromLive(plan, pricing);
  if (activities) {
    tools.push({ id: nextToolId(idPrefix, 'show_activity_options', counter++), name: 'show_activity_options', arguments: activities });
  }

  const flights = buildFlightOptionsFromLive(plan);
  if (flights) {
    tools.push({ id: nextToolId(idPrefix, 'show_flight_options', counter++), name: 'show_flight_options', arguments: flights });
  }

  const tickets = buildTicketOptionsFromLive(plan);
  if (tickets) {
    tools.push({ id: nextToolId(idPrefix, 'show_ticket_options', counter++), name: 'show_ticket_options', arguments: tickets });
  }

  const budget = buildBudgetFromPlan(plan);
  if (budget) {
    tools.push({ id: nextToolId(idPrefix, 'show_budget_breakdown', counter++), name: 'show_budget_breakdown', arguments: budget });
  }

  return tools;
}

export function buildFollowUpToolsFromPlan(
  plan: TripPlan,
  followUp: 'activities' | 'hotels' | 'budget' | 'itinerary' | 'flights' | 'tickets',
  pricing?: PricingService,
  idPrefix = 'followup',
): DisplayToolCall[] {
  let counter = 0;
  const tools: DisplayToolCall[] = [];

  const push = (name: string, args: Record<string, unknown> | null) => {
    if (!args) return;
    tools.push({ id: nextToolId(idPrefix, name, counter++), name, arguments: args });
  };

  if (followUp === 'activities') push('show_activity_options', buildActivityOptionsFromLive(plan, pricing));
  if (followUp === 'hotels') push('show_hotel_options', buildHotelOptionsFromLive(plan, pricing));
  if (followUp === 'budget') push('show_budget_breakdown', buildBudgetFromPlan(plan));
  if (followUp === 'itinerary') push('show_itinerary', buildItineraryFromPlan(plan));
  if (followUp === 'flights') push('show_flight_options', buildFlightOptionsFromLive(plan));
  if (followUp === 'tickets') push('show_ticket_options', buildTicketOptionsFromLive(plan));

  return tools;
}

export const DISPLAY_TOOL_NAMES = new Set([
  'show_itinerary',
  'show_budget_breakdown',
  'show_hotel_options',
  'show_activity_options',
  'show_flight_options',
  'show_ticket_options',
  'show_comparison',
  'show_visa_info',
]);

export const DISPLAY_SUGGESTIONS = [
  'Show flight routes to this destination',
  'Compare hotel options',
  'Add another activity',
  'I am ready to book this trip',
];

export const ACTIVITY_FOLLOW_UP_SUGGESTIONS = [
  'Add this to my day 2 schedule',
  'Show hotel options',
  'Show flight routes',
  'Update my budget',
];

export function followUpIntroText(
  followUp: 'activities' | 'hotels' | 'budget' | 'itinerary' | 'flights' | 'tickets',
  plan: TripPlan,
): string {
  const dest = capitalize(plan.destination || 'your trip');
  const hasCurated = plan.live_data.curated.length > 0;
  switch (followUp) {
    case 'activities':
      return plan.live_data.places.length > 0 || curatedByType(plan, 'activity').length > 0
        ? `Here are **experiences in ${dest}**${hasCurated ? ' — Tripora Picks shown first' : ''}:`
        : `I couldn't load activities for ${dest} right now. ${plan.api_errors[0] || 'Please try again in a moment.'}`;
    case 'hotels':
      return plan.live_data.hotels.length > 0 || curatedByType(plan, 'hotel').length > 0
        ? `These **hotels** are available for ${dest}${hasCurated ? ' — our picks are listed first' : ''}:`
        : `Live hotel rates aren't available for ${dest} yet. ${plan.api_errors.find((e) => e.includes('Hotel')) || plan.api_errors[0] || ''}`;
    case 'flights':
      return plan.live_data.routes.length > 0 || curatedByType(plan, 'flight').length > 0
        ? `**Routes** serving ${dest}:`
        : `Flight route data isn't available. ${plan.api_errors.find((e) => e.includes('Flight')) || ''}`;
    case 'tickets':
      return curatedByType(plan, 'ticket').length > 0
        ? `**Tickets and events** for ${dest}:`
        : `No ticket listings for ${dest} yet.`;
    case 'budget':
      return `Updated **budget breakdown** for ${dest} based on your current selections:`;
    case 'itinerary':
      return curatedByType(plan, 'itinerary').length > 0
        ? `Your **recommended itinerary** for ${dest}:`
        : `Your **day-by-day plan** for ${dest}:`;
    default:
      return '';
  }
}

export function planDataGapMessage(plan: TripPlan): string | null {
  if (plan.api_errors.length === 0) return null;
  return `\n\n*Some live data is temporarily unavailable: ${plan.api_errors.join(' · ')}*`;
}

/** @deprecated Use buildDisplayToolsFromPlan */
export function buildDisplayToolsFromData(): DisplayToolCall[] {
  return [];
}

export function buildFollowUpDisplayTools(): DisplayToolCall[] {
  return [];
}

export function enrichTripData(): TripDataBundle {
  return { hotels: [], places: [] };
}
