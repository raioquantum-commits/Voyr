import { describe, it, expect } from 'vitest';
import fc from 'fast-check';

describe('Testing framework smoke test', () => {
  it('vitest works', () => {
    expect(1 + 1).toBe(2);
  });

  it('fast-check property-based testing works', () => {
    fc.assert(
      fc.property(fc.integer(), fc.integer(), (a, b) => {
        // Addition is commutative
        expect(a + b).toBe(b + a);
      })
    );
  });
});
