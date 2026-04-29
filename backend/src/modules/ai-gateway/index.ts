// AI Gateway Module — Intent parsing, itinerary generation, content enrichment, recommendations, streaming
export { aiGatewayRoutes } from './ai-gateway.routes.js';
export { createAIGatewayService } from './ai-gateway.service.js';
export { streamChat } from './ai-stream.service.js';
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
export type { StreamEvent, ToolCall, ToolDefinition } from './ai-stream.service.js';
