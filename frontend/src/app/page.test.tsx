import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import Home from './page';

describe('Landing Page', () => {
  it('renders the header with Tripora logo and navigation', () => {
    render(<Home />);
    expect(screen.getByText('Tripora')).toBeDefined();
    expect(screen.getByText('Travel Beyond Limits')).toBeDefined();
    expect(screen.getByText('Destinations')).toBeDefined();
    expect(screen.getByText('Experiences')).toBeDefined();
    expect(screen.getByText('Packages')).toBeDefined();
    expect(screen.getByText('About Us')).toBeDefined();
    expect(screen.getByText('Support')).toBeDefined();
  });

  it('renders Log in and Sign up buttons', () => {
    render(<Home />);
    expect(screen.getByText('Log in')).toBeDefined();
    expect(screen.getByText('Sign up')).toBeDefined();
  });

  it('renders the hero section with headline', () => {
    render(<Home />);
    const heading = screen.getByRole('heading', { level: 1 });
    expect(heading).toBeDefined();
    expect(heading.textContent).toContain('Your Dream Trip,');
    expect(heading.textContent).toContain('Designed');
    expect(heading.textContent).toContain('by AI');
  });

  it('renders the trip creation form with all fields', () => {
    render(<Home />);
    expect(screen.getByText('Where to?')).toBeDefined();
    expect(screen.getByText('When?')).toBeDefined();
    expect(screen.getByText('Travelers')).toBeDefined();
    expect(screen.getByText('Budget')).toBeDefined();
    expect(screen.getByText('Create My Trip')).toBeDefined();
  });

  it('renders the features section with 4 cards', () => {
    render(<Home />);
    expect(screen.getByText('AI-Powered Itineraries')).toBeDefined();
    expect(screen.getByText('Best Price Guarantee')).toBeDefined();
    expect(screen.getByText('Secure Payments')).toBeDefined();
    expect(screen.getByText('24/7 Support')).toBeDefined();
  });

  it('renders the destinations section with 4 destination cards', () => {
    render(<Home />);
    expect(screen.getByText('Explore Top Destinations')).toBeDefined();
    expect(screen.getByText('Bali, Indonesia')).toBeDefined();
    expect(screen.getByText('Maldives')).toBeDefined();
    expect(screen.getByText('Dubai, UAE')).toBeDefined();
    expect(screen.getByText('Switzerland')).toBeDefined();
  });

  it('renders destination starting prices', () => {
    render(<Home />);
    expect(screen.getByText('Starting from ₹29,999')).toBeDefined();
    expect(screen.getByText('Starting from ₹49,999')).toBeDefined();
    expect(screen.getByText('Starting from ₹33,999')).toBeDefined();
    expect(screen.getByText('Starting from ₹79,999')).toBeDefined();
  });

  it('renders the how-it-works section with 4 steps', () => {
    render(<Home />);
    expect(screen.getByText('How It Works')).toBeDefined();
    expect(screen.getByText('Tell Us Your Preferences')).toBeDefined();
    expect(screen.getByText('AI Builds Your Itinerary')).toBeDefined();
    expect(screen.getByText('Review & Book')).toBeDefined();
    expect(screen.getByText('Pack Your Bags')).toBeDefined();
  });

  it('renders the CTA section with buttons', () => {
    render(<Home />);
    expect(screen.getByText('Ready to plan your next adventure?')).toBeDefined();
    expect(screen.getByText('Start Planning with AI')).toBeDefined();
    expect(screen.getByText('Explore Packages')).toBeDefined();
  });

  it('renders the currency selector', () => {
    render(<Home />);
    expect(screen.getByText('INR')).toBeDefined();
  });
});
