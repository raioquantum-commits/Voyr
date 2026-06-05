import type { MakcorpsHotel } from '../makcorps/makcorps.service.js';
import type { GeoapifyPlace } from '../geoapify/geoapify.service.js';
import type { Route } from '../aviation-stack/aviation-stack.service.js';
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

function buildHotelOptionsFromLive(plan: TripPlan): Record<string, unknown> | null {
  const hotels = plan.live_data.hotels;
  if (hotels.length === 0) return null;

  const sorted = [...hotels].sort((a, b) => b.reviews.rating - a.reviews.rating);
  const picks: MakcorpsHotel[] = [];
  const seenCategories = new Set<string>();

  for (const hotel of sorted) {
    const price = parsePrice(hotel.price1 || hotel.price2);
    const category = categorizeHotel(price, hotel.reviews.rating);
    if (seenCategories.has(category)) continue;
    seenCategories.add(category);
    picks.push(hotel);
    if (picks.length >= 3) break;
  }

  if (picks.length === 0) picks.push(...sorted.slice(0, 3));

  return {
    destination: capitalize(plan.destination || 'Trip'),
    options: picks.map((hotel) => {
      const price = parsePrice(hotel.price1 || hotel.price2);
      const vendor = hotel.vendor1 || hotel.vendor2 || 'OTA';
      return {
        name: hotel.name,
        category: categorizeHotel(price, hotel.reviews.rating),
        price_per_night: Math.round(price),
        currency: 'USD',
        rating: Math.min(5, Math.max(1, Math.round(hotel.reviews.rating))),
        highlights: [
          `${hotel.reviews.rating}/5 from ${hotel.reviews.count} reviews`,
          `Live rate via ${vendor}`,
        ],
        location: plan.destination,
        hotel_id: hotel.hotelId,
        vendor,
      };
    }),
  };
}

function buildActivityOptionsFromLive(plan: TripPlan): Record<string, unknown> | null {
  const places = plan.live_data.places;
  if (places.length === 0) return null;

  return {
    destination: capitalize(plan.destination || 'Trip'),
    activities: places.slice(0, 8).map((place, index) => ({
      name: place.name,
      description: place.address || `Attraction in ${plan.destination}`,
      duration: index % 2 === 0 ? '2-3 hours' : 'Half day',
      price: 0,
      currency: 'USD',
      category: placeCategory(place),
      difficulty: 'Easy',
      place_id: place.id,
      address: place.address,
      price_note: 'Entry fees vary — confirm locally',
    })),
  };
}

function buildFlightOptionsFromLive(plan: TripPlan): Record<string, unknown> | null {
  const routes = plan.live_data.routes;
  if (routes.length === 0) return null;

  return {
    destination: capitalize(plan.destination || 'Trip'),
    note: 'Published airline routes (live reference). Fares require a separate quote.',
    options: routes.map((route) => ({
      route_id: route.route_id,
      airline_iata: route.airline_iata,
      departure_iata: route.departure_airport_iata,
      arrival_iata: route.arrival_airport_iata,
      label: `${route.airline_iata} ${route.departure_airport_iata} → ${route.arrival_airport_iata}`,
    })),
  };
}

function buildItineraryFromPlan(plan: TripPlan): Record<string, unknown> | null {
  if (!plan.destination) return null;

  const activityPool = plan.selected_activities.length > 0
    ? plan.selected_activities.map((a) => ({
        name: a.name,
        description: a.description,
        category: a.category,
      }))
    : plan.live_data.places.map((p) => ({
        name: p.name,
        description: p.address || p.name,
        category: placeCategory(p),
      }));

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
      : 0);
  const estimatedBudget = Math.round(
    hotelNightly * plan.nights
    + plan.selected_activities.length * 40
    + (plan.selected_flight ? 500 : 450),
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
    ?? (() => {
      const prices = plan.live_data.hotels
        .map((h) => parsePrice(h.price1 || h.price2))
        .filter((p) => p > 0);
      return prices.length > 0
        ? prices.reduce((sum, p) => sum + p, 0) / prices.length
        : 0;
    })();

  if (nightly <= 0 && !plan.selected_hotel) return null;

  const hotelTotal = Math.round((nightly || 0) * plan.nights);
  const activityTotal = plan.selected_activities.length * 40;
  const flightNote = plan.selected_flight
    ? `Route ${plan.selected_flight.label} — fare on request`
    : 'Estimate — select a route for a tailored quote';
  const flights = plan.selected_flight ? 500 : 0;
  const meals = Math.round(plan.days * 35);
  const transfers = 80;
  const totalPerPerson = hotelTotal + flights + activityTotal + meals + transfers;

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

export function buildDisplayToolsFromPlan(plan: TripPlan, idPrefix = 'plan'): DisplayToolCall[] {
  const tools: DisplayToolCall[] = [];
  let counter = 0;

  const itinerary = buildItineraryFromPlan(plan);
  if (itinerary) {
    tools.push({ id: nextToolId(idPrefix, 'show_itinerary', counter++), name: 'show_itinerary', arguments: itinerary });
  }

  const hotels = buildHotelOptionsFromLive(plan);
  if (hotels) {
    tools.push({ id: nextToolId(idPrefix, 'show_hotel_options', counter++), name: 'show_hotel_options', arguments: hotels });
  }

  const activities = buildActivityOptionsFromLive(plan);
  if (activities) {
    tools.push({ id: nextToolId(idPrefix, 'show_activity_options', counter++), name: 'show_activity_options', arguments: activities });
  }

  const flights = buildFlightOptionsFromLive(plan);
  if (flights) {
    tools.push({ id: nextToolId(idPrefix, 'show_flight_options', counter++), name: 'show_flight_options', arguments: flights });
  }

  const budget = buildBudgetFromPlan(plan);
  if (budget) {
    tools.push({ id: nextToolId(idPrefix, 'show_budget_breakdown', counter++), name: 'show_budget_breakdown', arguments: budget });
  }

  return tools;
}

export function buildFollowUpToolsFromPlan(
  plan: TripPlan,
  followUp: 'activities' | 'hotels' | 'budget' | 'itinerary' | 'flights',
  idPrefix = 'followup',
): DisplayToolCall[] {
  let counter = 0;
  const tools: DisplayToolCall[] = [];

  const push = (name: string, args: Record<string, unknown> | null) => {
    if (!args) return;
    tools.push({ id: nextToolId(idPrefix, name, counter++), name, arguments: args });
  };

  if (followUp === 'activities') push('show_activity_options', buildActivityOptionsFromLive(plan));
  if (followUp === 'hotels') push('show_hotel_options', buildHotelOptionsFromLive(plan));
  if (followUp === 'budget') push('show_budget_breakdown', buildBudgetFromPlan(plan));
  if (followUp === 'itinerary') push('show_itinerary', buildItineraryFromPlan(plan));
  if (followUp === 'flights') push('show_flight_options', buildFlightOptionsFromLive(plan));

  return tools;
}

export const DISPLAY_TOOL_NAMES = new Set([
  'show_itinerary',
  'show_budget_breakdown',
  'show_hotel_options',
  'show_activity_options',
  'show_flight_options',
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
  followUp: 'activities' | 'hotels' | 'budget' | 'itinerary' | 'flights',
  plan: TripPlan,
): string {
  const dest = capitalize(plan.destination || 'your trip');
  switch (followUp) {
    case 'activities':
      return plan.live_data.places.length > 0
        ? `Here are **live attractions and experiences** in ${dest} — select any to add to your plan:`
        : `I couldn't load live activities for ${dest} right now. ${plan.api_errors[0] || 'Please try again in a moment.'}`;
    case 'hotels':
      return plan.live_data.hotels.length > 0
        ? `These **live hotel rates** are available for ${dest} — tap to choose your stay:`
        : `Live hotel rates aren't available for ${dest} yet. ${plan.api_errors.find((e) => e.includes('Hotel')) || plan.api_errors[0] || ''}`;
    case 'flights':
      return plan.live_data.routes.length > 0
        ? `**Published routes** serving ${dest} (live airline route data):`
        : `Flight route data isn't available. ${plan.api_errors.find((e) => e.includes('Flight')) || ''}`;
    case 'budget':
      return `Updated **budget breakdown** for ${dest} based on your current selections:`;
    case 'itinerary':
      return `Your **day-by-day plan** for ${dest}:`;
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
