// AI Gateway Module — Intent parsing, itinerary generation, content enrichment, recommendations
export { aiGatewayRoutes } from './ai-gateway.routes.js';
export { createAIGatewayService } from './ai-gateway.service.js';
export type {
  AIGatewayService,
  ChatMessage,
  TripIntent,
  Itinerary,
  ItineraryDay,
  Activity,
  ContentEnrichment,
  UserPreferences,
  Recommendation,
} from './ai-gateway.service.js';
