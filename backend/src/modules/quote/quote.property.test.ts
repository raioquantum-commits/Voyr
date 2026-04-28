/**
 * Property-based test for the Quote Service.
 *
 * Property 3: Round-trip consistency — serializing a Quote to JSON then
 * deserializing back produces an equivalent object.
 *
 * Validates: Requirement 5.7
 *
 * Strategy: We generate arbitrary Quote objects using fast-check arbitraries
 * that match the Quote interface (valid UUIDs, numeric amounts, ISO date strings,
 * and valid status values). For each generated Quote, we call serializeQuote()
 * then deserializeQuote() and verify the result is deeply equal to the original.
 *
 * No database mocking is needed — serialize/deserialize are pure functions.
 */

import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import type { Quote } from './quote.service.js';
import { createQuoteService } from './quote.service.js';

// ─── Arbitraries ─────────────────────────────────────────────────────────────

/**
 * Arbitrary UUID v4 string.
 */
function arbUuid(): fc.Arbitrary<string> {
  return fc.uuid();
}

/**
 * Arbitrary non-negative finite number with at most 2 decimal places,
 * representing a monetary amount.
 */
function arbAmount(): fc.Arbitrary<number> {
  return fc.double({ min: 0, max: 1_000_000, noNaN: true, noDefaultInfinity: true })
    .map((n) => Math.round(n * 100) / 100);
}

/**
 * Arbitrary ISO 8601 date string (UTC).
 */
function arbIsoDate(): fc.Arbitrary<string> {
  return fc.date({
    min: new Date('2020-01-01T00:00:00.000Z'),
    max: new Date('2030-12-31T23:59:59.999Z'),
  }).map((d) => d.toISOString());
}

/**
 * Arbitrary currency code (3-letter uppercase).
 */
function arbCurrency(): fc.Arbitrary<string> {
  return fc.constantFrom('INR', 'USD', 'EUR', 'GBP', 'AED', 'CHF', 'AUD');
}

/**
 * Arbitrary Quote status.
 */
function arbStatus(): fc.Arbitrary<'ACTIVE' | 'EXPIRED'> {
  return fc.constantFrom('ACTIVE' as const, 'EXPIRED' as const);
}

/**
 * Arbitrary Quote object matching the Quote interface.
 */
function arbQuote(): fc.Arbitrary<Quote> {
  return fc.record({
    id: arbUuid(),
    package_id: arbUuid(),
    currency: arbCurrency(),
    base_amount: arbAmount(),
    tax_amount: arbAmount(),
    markup_amount: arbAmount(),
    fee_amount: arbAmount(),
    discount_amount: arbAmount(),
    final_amount: arbAmount(),
    valid_until: arbIsoDate(),
    status: arbStatus(),
    created_at: arbIsoDate(),
  });
}

// ─── Mock database module (serialize/deserialize don't use DB, but import requires it) ─

vi.mock('../../db/index.js', () => ({
  queryRows: vi.fn(),
  queryOne: vi.fn(),
  transaction: vi.fn(),
}));

vi.mock('../../infra/index.js', () => ({
  createLogger: () => ({ info: vi.fn(), error: vi.fn(), warn: vi.fn(), debug: vi.fn() }),
  ValidationError: class ValidationError extends Error { constructor(msg: string) { super(msg); this.name = 'ValidationError'; } },
  NotFoundError: class NotFoundError extends Error { constructor(msg: string) { super(msg); this.name = 'NotFoundError'; } },
}));

vi.mock('../../infra/audit.service.js', () => ({
  logAudit: vi.fn(),
}));

// ─── Tests ───────────────────────────────────────────────────────────────────

describe('Quote Service — Property-Based Tests', () => {
  const service = createQuoteService();

  it('Property 3: serializing a Quote to JSON then deserializing back produces an equivalent object', () => {
    fc.assert(
      fc.property(
        arbQuote(),
        (quote) => {
          const serialized = service.serializeQuote(quote);
          const deserialized = service.deserializeQuote(serialized);

          // The deserialized quote must be deeply equal to the original
          expect(deserialized).toEqual(quote);
        },
      ),
      { numRuns: 500 },
    );
  });

  it('Property 3b: serialization produces valid JSON', () => {
    fc.assert(
      fc.property(
        arbQuote(),
        (quote) => {
          const serialized = service.serializeQuote(quote);

          // Must be a valid JSON string
          expect(() => JSON.parse(serialized)).not.toThrow();

          // Must be a non-empty string
          expect(serialized.length).toBeGreaterThan(0);
        },
      ),
      { numRuns: 200 },
    );
  });

  it('Property 3c: deserialization preserves numeric types (not strings)', () => {
    fc.assert(
      fc.property(
        arbQuote(),
        (quote) => {
          const serialized = service.serializeQuote(quote);
          const deserialized = service.deserializeQuote(serialized);

          // All amount fields must be numbers, not strings
          expect(typeof deserialized.base_amount).toBe('number');
          expect(typeof deserialized.tax_amount).toBe('number');
          expect(typeof deserialized.markup_amount).toBe('number');
          expect(typeof deserialized.fee_amount).toBe('number');
          expect(typeof deserialized.discount_amount).toBe('number');
          expect(typeof deserialized.final_amount).toBe('number');
        },
      ),
      { numRuns: 200 },
    );
  });

  it('Property 3d: double round-trip is stable (serialize → deserialize → serialize → deserialize)', () => {
    fc.assert(
      fc.property(
        arbQuote(),
        (quote) => {
          const first = service.deserializeQuote(service.serializeQuote(quote));
          const second = service.deserializeQuote(service.serializeQuote(first));

          expect(second).toEqual(first);
          expect(second).toEqual(quote);
        },
      ),
      { numRuns: 200 },
    );
  });

  it('Property 3e: serialization is deterministic (same input always produces same output)', () => {
    fc.assert(
      fc.property(
        arbQuote(),
        (quote) => {
          const serialized1 = service.serializeQuote(quote);
          const serialized2 = service.serializeQuote(quote);

          expect(serialized1).toBe(serialized2);
        },
      ),
      { numRuns: 200 },
    );
  });
});
