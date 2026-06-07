import { createGeoapifyService } from '../geoapify/geoapify.service.js';
import { createMakcorpsService } from '../makcorps/makcorps.service.js';
import { createAviationStackService } from '../aviation-stack/aviation-stack.service.js';
import { createCuratedListingsService } from '../curated-listings/curated-listings.service.js';
import { createPricingService } from '../pricing/pricing.service.js';
import { createTripPlanService, type TripPlanService, type TripPlanServiceDeps } from './trip-plan.service.js';

export interface TripPlanModule {
  tripPlanService: TripPlanService;
  curatedListings: ReturnType<typeof createCuratedListingsService>;
  pricing: ReturnType<typeof createPricingService>;
}

export function createDefaultTripPlanModule(overrides?: Partial<TripPlanServiceDeps>): TripPlanModule {
  const curatedListings = overrides?.curatedListings ?? createCuratedListingsService();
  const pricing = overrides?.pricing ?? createPricingService();
  const deps: TripPlanServiceDeps = {
    makcorps: overrides?.makcorps ?? createMakcorpsService(),
    geoapify: overrides?.geoapify ?? createGeoapifyService(),
    aviationStack: overrides?.aviationStack ?? createAviationStackService(),
    curatedListings,
    pricing,
  };
  return {
    tripPlanService: createTripPlanService(deps),
    curatedListings,
    pricing,
  };
}
