/**
 * AI Gateway Routes — Express router for AI-assisted trip planning endpoints.
 *
 * POST /ai/chat       — Parse user intent from a chat message
 * POST /ai/itinerary  — Generate a structured itinerary from trip intent
 * POST /ai/enrich     — Enrich content for a destination
 * POST /ai/recommend  — Get personalized travel recommendations
 *
 * IMPORTANT: AI is assistive only — never used for pricing, availability, or booking confirmation.
 */

import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express';
import { createAIGatewayService } from './ai-gateway.service.js';
import { ValidationError } from '../../infra/error-handler.js';
import type { ChatMessage, TripIntent, UserPreferences } from './ai-gateway.service.js';

const router = Router();
const aiGatewayService = createAIGatewayService();

// ─── Validation Helpers ──────────────────────────────────────────────────────

function requireString(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new ValidationError(`${field} is required and must be a non-empty string`);
  }
  return value.trim();
}

// ─── Routes ──────────────────────────────────────────────────────────────────

/**
 * POST /ai/chat
 * Body: { message: string, conversation_history?: ChatMessage[] }
 * Returns: TripIntent parsed from the user's message
 */
router.post('/chat', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const message = requireString(req.body.message, 'message');
    const conversationHistory: ChatMessage[] = Array.isArray(req.body.conversation_history)
      ? req.body.conversation_history
      : [];

    // Validate conversation history entries
    for (const entry of conversationHistory) {
      if (!entry.role || !['user', 'assistant', 'system'].includes(entry.role)) {
        throw new ValidationError('Each conversation_history entry must have a valid role (user, assistant, or system)');
      }
      if (typeof entry.content !== 'string') {
        throw new ValidationError('Each conversation_history entry must have a string content field');
      }
    }

    const intent = await aiGatewayService.parseIntent(message, conversationHistory);
    res.status(200).json({ intent });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /ai/itinerary
 * Body: { intent: TripIntent }
 * Returns: Itinerary with day-by-day activities, highlights, estimated budget, and trip type
 */
router.post('/itinerary', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const intent = req.body.intent as TripIntent | undefined;

    if (!intent || typeof intent !== 'object') {
      throw new ValidationError('intent is required and must be an object');
    }

    if (!intent.destination) {
      throw new ValidationError('intent.destination is required to generate an itinerary');
    }

    const itinerary = await aiGatewayService.generateItinerary(intent);
    res.status(200).json({ itinerary });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /ai/enrich
 * Body: { destination: string }
 * Returns: ContentEnrichment with descriptions, highlights, images, and local tips
 */
router.post('/enrich', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const destination = requireString(req.body.destination, 'destination');

    const enrichment = await aiGatewayService.enrichContent(destination);
    res.status(200).json({ enrichment });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /ai/recommend
 * Body: { preferences: UserPreferences }
 * Returns: Recommendation[] with personalized destination suggestions
 */
router.post('/recommend', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const preferences = req.body.preferences as UserPreferences | undefined;

    if (!preferences || typeof preferences !== 'object') {
      throw new ValidationError('preferences is required and must be an object');
    }

    const recommendations = await aiGatewayService.getRecommendations(preferences);
    res.status(200).json({ recommendations });
  } catch (err) {
    next(err);
  }
});

export { router as aiGatewayRoutes };
