import { describe, it, expect, vi } from 'vitest';
import {
  createMakcorpsAdapter,
  createRiyaConnectAdapter,
} from './travel-supply.adapters.js';
import { NotImplementedSupplyError } from './travel-supply.types.js';

describe('travel-supply adapters', () => {
  it('makcorps adapter maps hotel search offers', async () => {
    const makcorps = {
      searchHotels: vi.fn().mockResolvedValue({
        hotels: [
          {
            hotelId: 1,
            name: 'Test Hotel',
            geocode: { latitude: 0, longitude: 0 },
            reviews: { rating: 4, count: 10 },
            vendor1: 'OTA',
            price1: '$99',
          },
        ],
      }),
    };
    const adapter = createMakcorpsAdapter(makcorps as never);
    const offers = await adapter.search({
      product: 'hotel',
      cityid: '123',
      checkin: '2026-07-01',
      checkout: '2026-07-04',
      travelers: 2,
    });
    expect(offers).toHaveLength(1);
    expect(offers[0].provider).toBe('makcorps');
    expect((offers[0].raw as { name: string }).name).toBe('Test Hotel');
  });

  it('riya_connect book throws NotImplementedSupplyError', async () => {
    const adapter = createRiyaConnectAdapter();
    await expect(adapter.book('ref', [{ name: 'A', type: 'adult' }])).rejects.toBeInstanceOf(
      NotImplementedSupplyError,
    );
  });
});
