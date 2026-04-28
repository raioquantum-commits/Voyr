import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import ChatPage from './page';

// Mock fetch to prevent API calls during tests
globalThis.fetch = vi.fn(() =>
  Promise.resolve({ ok: false, json: () => Promise.resolve({}) } as Response)
);

describe('Chat Interface', () => {
  // ── Sidebar Tests ──────────────────────────────────────────────────────────

  describe('Sidebar', () => {
    it('renders Tripora logo and AI Travel Planner subtitle', () => {
      render(<ChatPage />);
      expect(screen.getByText('Tripora')).toBeDefined();
      expect(screen.getByText('AI Travel Planner')).toBeDefined();
    });

    it('renders all navigation items', () => {
      render(<ChatPage />);
      expect(screen.getByText('Chat')).toBeDefined();
      expect(screen.getByText('My Trips')).toBeDefined();
      expect(screen.getByText('Bookings')).toBeDefined();
      expect(screen.getByText('Saved')).toBeDefined();
      expect(screen.getByText('Notifications')).toBeDefined();
    });

    it('renders New Trip button', () => {
      render(<ChatPage />);
      expect(screen.getByText('New Trip')).toBeDefined();
    });

    it('renders recent chats list', () => {
      render(<ChatPage />);
      expect(screen.getByText('Recent Chats')).toBeDefined();
      expect(screen.getByText('Bali 5 Nights Trip')).toBeDefined();
      expect(screen.getByText('Switzerland Family Trip')).toBeDefined();
      expect(screen.getByText('Dubai Adventure')).toBeDefined();
      expect(screen.getByText('Kerala Honeymoon')).toBeDefined();
      expect(screen.getByText('View all chats')).toBeDefined();
    });

    it('renders Refer & Earn card with Invite Now button', () => {
      render(<ChatPage />);
      expect(screen.getByText('Refer & Earn')).toBeDefined();
      expect(screen.getByText('Invite Now')).toBeDefined();
    });

    it('renders user profile section', () => {
      render(<ChatPage />);
      expect(screen.getByText('Ananya Sharma')).toBeDefined();
      expect(screen.getByText('Premium Member')).toBeDefined();
    });

    it('renders notification badge with count 2', () => {
      render(<ChatPage />);
      expect(screen.getByText('2')).toBeDefined();
    });
  });

  // ── Chat Messages Tests ────────────────────────────────────────────────────

  describe('Chat Messages', () => {
    it('renders AI welcome message', () => {
      render(<ChatPage />);
      expect(screen.getByText(/I'm your AI travel assistant/)).toBeDefined();
    });

    it('renders user message', () => {
      render(<ChatPage />);
      expect(screen.getByText(/I want a 5 nights trip to Bali/)).toBeDefined();
    });

    it('renders AI response message', () => {
      render(<ChatPage />);
      expect(screen.getByText(/I've crafted a 5-night Bali trip/)).toBeDefined();
    });
  });

  // ── Trip Summary Card Tests ────────────────────────────────────────────────

  describe('Trip Summary Card', () => {
    it('renders trip card title and recommended badge', () => {
      render(<ChatPage />);
      expect(screen.getByText('Bali 5 Nights Getaway')).toBeDefined();
      expect(screen.getByText('Recommended')).toBeDefined();
    });

    it('renders trip card duration and travelers', () => {
      render(<ChatPage />);
      const durationElements = screen.getAllByText('5 Nights / 6 Days');
      expect(durationElements.length).toBeGreaterThanOrEqual(1);
    });

    it('renders trip card highlights', () => {
      render(<ChatPage />);
      expect(screen.getByText('Stay in a prime location near the beach')).toBeDefined();
      expect(screen.getByText('Ubud day tour with waterfalls & rice terraces')).toBeDefined();
      expect(screen.getByText('Water sports, temple visits & sunset cruise')).toBeDefined();
      expect(screen.getByText('Private airport transfers')).toBeDefined();
    });

    it('renders estimated budget and trip type', () => {
      render(<ChatPage />);
      expect(screen.getByText('Estimated Budget')).toBeDefined();
      expect(screen.getByText('per person')).toBeDefined();
      expect(screen.getByText('Trip Type')).toBeDefined();
      expect(screen.getByText(/Relaxation, Adventure/)).toBeDefined();
    });
  });

  // ── Quick-Action Suggestion Buttons ────────────────────────────────────────

  describe('Quick-Action Suggestions', () => {
    it('renders all suggestion buttons', () => {
      render(<ChatPage />);
      expect(screen.getByText('Show full itinerary')).toBeDefined();
      expect(screen.getByText('Change budget')).toBeDefined();
      expect(screen.getByText('More adventure')).toBeDefined();
      expect(screen.getByText('Add spa experience')).toBeDefined();
    });
  });

  // ── Message Input Bar ──────────────────────────────────────────────────────

  describe('Message Input', () => {
    it('renders message input with placeholder and send button', () => {
      render(<ChatPage />);
      expect(screen.getByLabelText('Chat message input')).toBeDefined();
      expect(screen.getByLabelText('Send message')).toBeDefined();
    });
  });

  // ── Header Tests ───────────────────────────────────────────────────────────

  describe('Chat Header', () => {
    it('renders trip name and trip details', () => {
      render(<ChatPage />);
      expect(screen.getByText('Bali Getaway')).toBeDefined();
      expect(screen.getByText('2 Adults • 5 Nights • Budget ₹60,000 - ₹80,000')).toBeDefined();
    });

    it('renders action buttons', () => {
      render(<ChatPage />);
      expect(screen.getByText('Share')).toBeDefined();
      expect(screen.getByText('Export')).toBeDefined();
      expect(screen.getByText('Book This Trip')).toBeDefined();
    });
  });

  // ── Right Panel Tests ──────────────────────────────────────────────────────

  describe('Right Panel', () => {
    it('renders itinerary tab and overview heading', () => {
      render(<ChatPage />);
      expect(screen.getByText('Itinerary')).toBeDefined();
      expect(screen.getByText('Trip Details')).toBeDefined();
      expect(screen.getByText('Itinerary Overview')).toBeDefined();
    });

    it('renders day-by-day itinerary items', () => {
      render(<ChatPage />);
      expect(screen.getByText(/Day 1/)).toBeDefined();
      expect(screen.getByText(/Day 2/)).toBeDefined();
      expect(screen.getByText(/Day 3/)).toBeDefined();
      expect(screen.getByText(/Day 4/)).toBeDefined();
      expect(screen.getByText(/Day 5/)).toBeDefined();
      expect(screen.getByText(/Day 6/)).toBeDefined();
    });

    it('renders estimated cost summary with line items and total', () => {
      render(<ChatPage />);
      expect(screen.getByText('Estimated Cost Summary')).toBeDefined();
      expect(screen.getByText('Flights (Est.)')).toBeDefined();
      expect(screen.getByText('Hotels (5 Nights)')).toBeDefined();
      expect(screen.getByText('Activities')).toBeDefined();
      expect(screen.getByText('Transfers')).toBeDefined();
      expect(screen.getByText('Meals')).toBeDefined();
    });
  });
});
