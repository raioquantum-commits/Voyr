import type { MakcorpsHotel } from '../makcorps/makcorps.service.js';
import type { GeoapifyPlace } from '../geoapify/geoapify.service.js';
import type { Route } from '../aviation-stack/aviation-stack.service.js';

export interface SelectedHotel {
  name: string;
  price_per_night: number;
  currency: string;
  category: string;
  rating: number;
  location?: string;
  hotel_id?: number;
  vendor?: string;
}

export interface SelectedActivity {
  name: string;
  description: string;
  duration: string;
  category: string;
  place_id?: string;
  address?: string;
}

export interface SelectedFlightRoute {
  route_id: string;
  airline_iata: string;
  departure_iata: string;
  arrival_iata: string;
  label: string;
}

export interface TripPlanLiveData {
  hotels: MakcorpsHotel[];
  places: GeoapifyPlace[];
  routes: Route[];
  fetched_at: string | null;
}

export interface TripPlan {
  destination: string | null;
  nights: number;
  days: number;
  travelers: number;
  checkin: string | null;
  checkout: string | null;
  cityid: string | null;
  country: string | null;
  selected_hotel: SelectedHotel | null;
  selected_activities: SelectedActivity[];
  selected_flight: SelectedFlightRoute | null;
  live_data: TripPlanLiveData;
  api_errors: string[];
}

export function emptyTripPlan(): TripPlan {
  return {
    destination: null,
    nights: 3,
    days: 4,
    travelers: 2,
    checkin: null,
    checkout: null,
    cityid: null,
    country: null,
    selected_hotel: null,
    selected_activities: [],
    selected_flight: null,
    live_data: {
      hotels: [],
      places: [],
      routes: [],
      fetched_at: null,
    },
    api_errors: [],
  };
}

export type PlanSelectionType = 'hotel' | 'activity' | 'flight' | 'remove_activity';

export interface PlanSelectionRequest {
  type: PlanSelectionType;
  item: Record<string, unknown>;
}
