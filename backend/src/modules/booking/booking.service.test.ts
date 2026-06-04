/**
 * Unit tests for the Booking Service.
 *
 * Tests:
 * - Booking creation from a paid quote with idempotency
 * - Admin confirmation flow
 * - Admin rejection / cancellation flow
 * - State machine transitions (PAYMENT_PAID → BOOKING_PENDING_MANUAL_CONFIRMATION)
 * - Audit logging on all critical operations
 *
 * Strategy: Mock the database layer, infra services, and state machine
 * to isolate BookingService logic. Verify correct SQL calls, idempotency,
 * state transitions, and error handling.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Booking } from './booking.service.js';


const {
  mockQuery,
  mockQueryOne,
  mockQueryRows,
  mockTransaction,
  mockIdempotencyStart,
  mockIdempotencyComplete,
  mockIdempotencyFail,
  mockStateMachineTransition,
  mockLogAudit,
  mockMetricsRecordBookingEvent,
} = vi.hoisted(() => ({
  mockQuery: vi.fn(),
  mockQueryOne: vi.fn(),
  mockQueryRows: vi.fn(),
  mockTransaction: vi.fn(),
  mockIdempotencyStart: vi.fn(),
  mockIdempotencyComplete: vi.fn(),
  mockIdempotencyFail: vi.fn(),
  mockStateMachineTransition: vi.fn(),
  mockLogAudit: vi.fn(),
  mockMetricsRecordBookingEvent: vi.fn(),
}));


vi.mock('../../db/index.js', () => ({
  query: (...args: unknown[]) => mockQuery(...args),
  queryOne: (...args: unknown[]) => mockQueryOne(...args),
  queryRows: (...args: unknown[]) => mockQueryRows(...args),
  transaction: (fn: unknown) => mockTransaction(fn),
}));

vi.mock('../../infra/index.js', () => ({
  createLogger: () => ({
    info: vi.fn(),
    error: vi.fn(),
    warn: vi.fn(),
    debug: vi.fn(),
  }),
  createIdempotencyService: () => ({
    check: vi.fn(),
    start: (...args: unknown[]) => mockIdempotencyStart(...args),
    complete: (...args: unknown[]) => mockIdempotencyComplete(...args),
    fail: (...args: unknown[]) => mockIdempotencyFail(...args),
  }),
  createStateMachineEngine: () => ({
    transition: (...args: unknown[]) => mockStateMachineTransition(...args),
    validTransitions: vi.fn(),
    isValidTransition: vi.fn(),
  }),
  ValidationError: class ValidationError extends Error {
    public readonly statusCode = 400;
    public readonly code = 'VALIDATION_ERROR';
    constructor(message: string) {
      super(message);
      Object.setPrototypeOf(this, new.target.prototype);
    }
  },
  NotFoundError: class NotFoundError extends Error {
    public readonly statusCode = 404;
    public readonly code = 'NOT_FOUND';
    constructor(message = 'Resource not found') {
      super(message);
      Object.setPrototypeOf(this, new.target.prototype);
    }
  },
  ConflictError: class ConflictError extends Error {
    public readonly statusCode = 409;
    public readonly code = 'CONFLICT';
    constructor(message = 'Operation already in progress') {
      super(message);
      Object.setPrototypeOf(this, new.target.prototype);
    }
  },
  getMetricsService: () => ({
    recordBookingEvent: (...args: unknown[]) => mockMetricsRecordBookingEvent(...args),
    recordPaymentEvent: vi.fn(),
    recordWebhookEvent: vi.fn(),
    recordLatency: vi.fn(),
    getSummary: vi.fn(),
    getPaymentSuccessRate: vi.fn(),
    getBookingSuccessRate: vi.fn(),
    reset: vi.fn(),
  }),
}));

vi.mock('../../infra/audit.service.js', () => ({
  logAudit: (...args: unknown[]) => mockLogAudit(...args),
}));

import { createBookingService } from './booking.service.js';
import type { BookingService } from './booking.service.js';


const TEST_QUOTE_ID = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
const TEST_PACKAGE_ID = 'dddddddd-dddd-dddd-dddd-dddddddddddd';
const TEST_BOOKING_ID = 'cccccccc-cccc-cccc-cccc-cccccccccccc';
const TEST_PAYMENT_ID = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
const TEST_IDEMPOTENCY_KEY = 'idem-booking-key-123';
const TEST_ADMIN_ID = 'admin-123';


function createMockClient() {
  return { query: vi.fn() };
}

function validQuote(overrides: Record<string, unknown> = {}) {
  return {
    id: TEST_QUOTE_ID,
    package_id: TEST_PACKAGE_ID,
    status: 'ACTIVE',
    final_amount: 1500,
    currency: 'USD',
    ...overrides,
  };
}

function completedPayment() {
  return { id: TEST_PAYMENT_ID, status: 'PAID' };
}

function existingBooking(overrides: Record<string, unknown> = {}): Booking {
  return {
    id: TEST_BOOKING_ID,
    quote_id: TEST_QUOTE_ID,
    status: 'PAYMENT_PAID' as const,
    created_at: new Date().toISOString(),
    ...overrides,
  };
}

function quoteItems() {
  return [
    { id: 'item-1', service_snapshot: { name: 'Hotel', price: 500 } as unknown as Record<string, unknown> },
    { id: 'item-2', service_snapshot: { name: 'Tour', price: 300 } as unknown as Record<string, unknown> },
  ];
}


describe('Booking Service — Unit Tests', () => {
  let service: BookingService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = createBookingService();
  });


  describe('createBooking — booking creation from paid quote with idempotency', () => {
    it('should create a booking from a valid paid quote', async () => {
      // Idempotency: new operation
      mockIdempotencyStart.mockResolvedValueOnce({ alreadyCompleted: false });

      // Quote lookup: exists
      mockQueryOne.mockResolvedValueOnce(validQuote());

      // Payment lookup: exists and PAID
      mockQueryOne.mockResolvedValueOnce(completedPayment());

      // Existing booking lookup: none found (null means no existing booking)
      mockQueryOne.mockResolvedValueOnce(null);

      // Quote items lookup (inside transaction, before items are inserted)
      mockQueryRows.mockResolvedValueOnce(quoteItems());

      // Transaction: create booking + snapshot items + insert event
      const mockClient = createMockClient();
      mockClient.query
        .mockResolvedValueOnce({ rows: [{ id: TEST_BOOKING_ID }] }) // INSERT booking
        .mockResolvedValueOnce({ rows: [] }) // INSERT booking_items (item 1)
        .mockResolvedValueOnce({ rows: [] }) // INSERT booking_items (item 2)
        .mockResolvedValueOnce({ rows: [] }); // INSERT booking_events
      mockTransaction.mockImplementationOnce(async (fn: (client: unknown) => Promise<unknown>) => fn(mockClient));

      // Final booking lookup after transaction
      mockQueryOne.mockResolvedValueOnce(existingBooking({ status: 'BOOKING_PENDING_MANUAL_CONFIRMATION' }));

      // Idempotency complete
      mockIdempotencyComplete.mockResolvedValueOnce(undefined);

      // Audit log
      mockLogAudit.mockResolvedValueOnce(undefined);

      const result = await service.createBooking(TEST_QUOTE_ID, TEST_IDEMPOTENCY_KEY);

      expect(result).toBeDefined();
      expect(result.id).toBe(TEST_BOOKING_ID);
      expect(result.quote_id).toBe(TEST_QUOTE_ID);
      expect(result.status).toBe('BOOKING_PENDING_MANUAL_CONFIRMATION');

      // Verify idempotency was started
      expect(mockIdempotencyStart).toHaveBeenCalledWith(
        TEST_IDEMPOTENCY_KEY,
        'booking.create',
        expect.any(String),
      );
      expect(mockIdempotencyComplete).toHaveBeenCalledWith(
        TEST_IDEMPOTENCY_KEY,
        expect.objectContaining({ id: TEST_BOOKING_ID }),
      );
    });

    it('should return cached booking on duplicate request with same idempotency key', async () => {
      const cachedBooking = existingBooking();
      mockIdempotencyStart.mockResolvedValueOnce({
        alreadyCompleted: true,
        response: cachedBooking,
      });

      const result = await service.createBooking(TEST_QUOTE_ID, TEST_IDEMPOTENCY_KEY);

      expect(result).toEqual(cachedBooking);
      expect(mockQueryOne).not.toHaveBeenCalled();
      expect(mockTransaction).not.toHaveBeenCalled();
    });

    it('should throw NotFoundError when quote does not exist', async () => {
      mockIdempotencyStart.mockResolvedValueOnce({ alreadyCompleted: false });
      mockQueryOne.mockResolvedValueOnce(null); // quote not found
      mockIdempotencyFail.mockResolvedValueOnce(undefined);

      await expect(service.createBooking(TEST_QUOTE_ID, TEST_IDEMPOTENCY_KEY))
        .rejects.toThrow(/not found/i);
      expect(mockIdempotencyFail).toHaveBeenCalledWith(TEST_IDEMPOTENCY_KEY);
    });

    it('should throw ValidationError when payment is not found', async () => {
      mockIdempotencyStart.mockResolvedValueOnce({ alreadyCompleted: false });
      mockQueryOne.mockResolvedValueOnce(validQuote());
      mockQueryOne.mockResolvedValueOnce(null); // payment not found
      mockIdempotencyFail.mockResolvedValueOnce(undefined);

      await expect(service.createBooking(TEST_QUOTE_ID, TEST_IDEMPOTENCY_KEY))
        .rejects.toThrow(/does not have a completed payment/i);
    });

    it('should throw ValidationError when payment is not PAID', async () => {
      mockIdempotencyStart.mockResolvedValueOnce({ alreadyCompleted: false });
      mockQueryOne.mockResolvedValueOnce(validQuote());
      mockQueryOne.mockResolvedValueOnce({ id: TEST_PAYMENT_ID, status: 'PENDING' }); // not PAID
      mockIdempotencyFail.mockResolvedValueOnce(undefined);

      await expect(service.createBooking(TEST_QUOTE_ID, TEST_IDEMPOTENCY_KEY))
        .rejects.toThrow(/does not have a completed payment/i);
    });

    it('should transition existing PAYMENT_PAID booking to pending confirmation', async () => {
      mockIdempotencyStart.mockResolvedValueOnce({ alreadyCompleted: false });
      mockQueryOne.mockResolvedValueOnce(validQuote());
      mockQueryOne.mockResolvedValueOnce(completedPayment());

      // Existing booking in PAYMENT_PAID state
      mockQueryOne.mockResolvedValueOnce(existingBooking({ status: 'PAYMENT_PAID' }));

      // State machine transition
      mockStateMachineTransition.mockResolvedValueOnce('BOOKING_PENDING_MANUAL_CONFIRMATION');

      // Check for existing booking items (none)
      mockQueryRows.mockResolvedValueOnce([]);

      // Snapshot items: fetch quote items
      mockQueryRows.mockResolvedValueOnce(quoteItems());

      // Transaction: insert items
      const mockClient = createMockClient();
      mockClient.query
        .mockResolvedValueOnce({ rows: [] }) // INSERT item 1
        .mockResolvedValueOnce({ rows: [] }); // INSERT item 2
      mockTransaction.mockImplementationOnce(async (fn: (client: unknown) => Promise<unknown>) => fn(mockClient));

      // Final booking lookup
      mockQueryOne.mockResolvedValueOnce(existingBooking({ status: 'BOOKING_PENDING_MANUAL_CONFIRMATION' }));

      // Idempotency complete
      mockIdempotencyComplete.mockResolvedValueOnce(undefined);
      mockLogAudit.mockResolvedValueOnce(undefined);

      const result = await service.createBooking(TEST_QUOTE_ID, TEST_IDEMPOTENCY_KEY);

      expect(result.status).toBe('BOOKING_PENDING_MANUAL_CONFIRMATION');
      expect(mockStateMachineTransition).toHaveBeenCalledWith(
        TEST_BOOKING_ID,
        'PAYMENT_PAID',
        'BOOKING_PENDING_MANUAL_CONFIRMATION',
        'system_auto',
      );
    });
  });


  describe('confirmBooking — admin confirmation flow', () => {
    it('should confirm a booking and enqueue document generation', async () => {
      // Booking lookup
      mockQueryOne.mockResolvedValueOnce(existingBooking({ status: 'BOOKING_PENDING_MANUAL_CONFIRMATION' }));

      // State machine transition: BOOKING_PENDING_MANUAL_CONFIRMATION → BOOKING_CONFIRMED
      mockStateMachineTransition.mockResolvedValueOnce('BOOKING_CONFIRMED');

      // Transaction: insert booking event
      const mockClient = createMockClient();
      mockClient.query.mockResolvedValueOnce({ rows: [] });
      mockTransaction.mockImplementationOnce(async (fn: (client: unknown) => Promise<unknown>) => fn(mockClient));

      // Audit log
      mockLogAudit.mockResolvedValueOnce(undefined);

      // State machine transition: BOOKING_CONFIRMED → DOCUMENTS_GENERATING
      mockStateMachineTransition.mockResolvedValueOnce('DOCUMENTS_GENERATING');

      // Transaction: insert document_jobs + booking event
      const mockClient2 = createMockClient();
      mockClient2.query
        .mockResolvedValueOnce({ rows: [] }) // INSERT document_jobs
        .mockResolvedValueOnce({ rows: [] }); // INSERT booking_events
      mockTransaction.mockImplementationOnce(async (fn: (client: unknown) => Promise<unknown>) => fn(mockClient2));

      // Final booking lookup
      mockQueryOne.mockResolvedValueOnce(existingBooking({ status: 'BOOKING_CONFIRMED' }));

      const result = await service.confirmBooking(TEST_BOOKING_ID, TEST_ADMIN_ID);

      expect(result.status).toBe('BOOKING_CONFIRMED');
      expect(mockStateMachineTransition).toHaveBeenCalledWith(
        TEST_BOOKING_ID,
        'BOOKING_PENDING_MANUAL_CONFIRMATION',
        'BOOKING_CONFIRMED',
        'admin_confirm',
        { admin_id: TEST_ADMIN_ID },
      );
      expect(mockLogAudit).toHaveBeenCalledWith(
        TEST_ADMIN_ID,
        'booking.confirmed',
        'booking',
        TEST_BOOKING_ID,
        expect.objectContaining({ new_status: 'BOOKING_CONFIRMED' }),
      );
    });

    it('should throw NotFoundError when booking does not exist', async () => {
      mockQueryOne.mockResolvedValueOnce(null);

      await expect(service.confirmBooking('nonexistent', TEST_ADMIN_ID))
        .rejects.toThrow(/not found/i);
    });

    it('should still confirm even if document generation enqueue fails', async () => {
      mockQueryOne.mockResolvedValueOnce(existingBooking({ status: 'BOOKING_PENDING_MANUAL_CONFIRMATION' }));
      mockStateMachineTransition.mockResolvedValueOnce('BOOKING_CONFIRMED');

      const mockClient = createMockClient();
      mockClient.query.mockResolvedValueOnce({ rows: [] });
      mockTransaction.mockImplementationOnce(async (fn: (client: unknown) => Promise<unknown>) => fn(mockClient));

      mockLogAudit.mockResolvedValueOnce(undefined);

      // Document generation fails
      mockStateMachineTransition.mockRejectedValueOnce(new Error('Doc gen failed'));

      // Final booking lookup
      mockQueryOne.mockResolvedValueOnce(existingBooking({ status: 'BOOKING_CONFIRMED' }));

      const result = await service.confirmBooking(TEST_BOOKING_ID, TEST_ADMIN_ID);
      expect(result.status).toBe('BOOKING_CONFIRMED');
    });

    it('should record a CONFIRMED metric event', async () => {
      mockQueryOne.mockResolvedValueOnce(existingBooking({ status: 'BOOKING_PENDING_MANUAL_CONFIRMATION' }));
      mockStateMachineTransition.mockResolvedValueOnce('BOOKING_CONFIRMED');

      const mockClient = createMockClient();
      mockClient.query.mockResolvedValueOnce({ rows: [] });
      mockTransaction.mockImplementationOnce(async (fn: (client: unknown) => Promise<unknown>) => fn(mockClient));

      mockLogAudit.mockResolvedValueOnce(undefined);

      // Document generation transition fails but we still get final booking
      mockStateMachineTransition.mockRejectedValueOnce(new Error('fail'));
      mockQueryOne.mockResolvedValueOnce(existingBooking({ status: 'BOOKING_CONFIRMED' }));

      await service.confirmBooking(TEST_BOOKING_ID, TEST_ADMIN_ID);

      expect(mockMetricsRecordBookingEvent).toHaveBeenCalledWith('CONFIRMED');
    });
  });


  describe('rejectBooking — admin rejection / cancellation flow', () => {
    it('should reject a booking and initiate refund flow', async () => {
      // Booking lookup
      mockQueryOne.mockResolvedValueOnce(existingBooking({ status: 'BOOKING_PENDING_MANUAL_CONFIRMATION' }));

      // State machine: → CANCEL_REQUESTED
      mockStateMachineTransition.mockResolvedValueOnce('CANCEL_REQUESTED');

      // Transaction: insert booking event
      const mockClient = createMockClient();
      mockClient.query.mockResolvedValueOnce({ rows: [] });
      mockTransaction.mockImplementationOnce(async (fn: (client: unknown) => Promise<unknown>) => fn(mockClient));

      // Audit log for rejection
      mockLogAudit.mockResolvedValueOnce(undefined);

      // State machine: CANCEL_REQUESTED → REFUND_PENDING
      mockStateMachineTransition.mockResolvedValueOnce('REFUND_PENDING');

      // Transaction: insert refund event
      const mockClient2 = createMockClient();
      mockClient2.query.mockResolvedValueOnce({ rows: [] });
      mockTransaction.mockImplementationOnce(async (fn: (client: unknown) => Promise<unknown>) => fn(mockClient2));

      // Audit log for refund
      mockLogAudit.mockResolvedValueOnce(undefined);

      // Final booking lookup
      mockQueryOne.mockResolvedValueOnce(existingBooking({ status: 'CANCEL_REQUESTED' }));

      const reason = 'Customer requested cancellation';
      const result = await service.rejectBooking(TEST_BOOKING_ID, TEST_ADMIN_ID, reason);

      expect(result.status).toBe('CANCEL_REQUESTED');
      expect(mockStateMachineTransition).toHaveBeenNthCalledWith(
        1,
        TEST_BOOKING_ID,
        'BOOKING_PENDING_MANUAL_CONFIRMATION',
        'CANCEL_REQUESTED',
        'admin_reject',
        { admin_id: TEST_ADMIN_ID, reason },
      );
      expect(mockStateMachineTransition).toHaveBeenNthCalledWith(
        2,
        TEST_BOOKING_ID,
        'CANCEL_REQUESTED',
        'REFUND_PENDING',
        'refund_initiated',
        { admin_id: TEST_ADMIN_ID, reason },
      );
      expect(mockLogAudit).toHaveBeenCalledWith(
        TEST_ADMIN_ID,
        'booking.rejected',
        'booking',
        TEST_BOOKING_ID,
        expect.objectContaining({ reason }),
      );
    });

    it('should reject a booking gracefully when refund transition fails', async () => {
      mockQueryOne.mockResolvedValueOnce(existingBooking({ status: 'BOOKING_PENDING_MANUAL_CONFIRMATION' }));
      mockStateMachineTransition.mockResolvedValueOnce('CANCEL_REQUESTED');

      const mockClient = createMockClient();
      mockClient.query.mockResolvedValueOnce({ rows: [] });
      mockTransaction.mockImplementationOnce(async (fn: (client: unknown) => Promise<unknown>) => fn(mockClient));

      mockLogAudit.mockResolvedValueOnce(undefined);

      // Refund state machine transition fails
      mockStateMachineTransition.mockRejectedValueOnce(new Error('Refund flow error'));

      // Final booking lookup
      mockQueryOne.mockResolvedValueOnce(existingBooking({ status: 'CANCEL_REQUESTED' }));

      const result = await service.rejectBooking(TEST_BOOKING_ID, TEST_ADMIN_ID, 'test reason');
      expect(result.status).toBe('CANCEL_REQUESTED');
    });

    it('should throw NotFoundError when booking does not exist', async () => {
      mockQueryOne.mockResolvedValueOnce(null);

      await expect(service.rejectBooking('nonexistent', TEST_ADMIN_ID, 'reason'))
        .rejects.toThrow(/not found/i);
    });

    it('should record a FAILED metric event on rejection', async () => {
      mockQueryOne.mockResolvedValueOnce(existingBooking({ status: 'BOOKING_PENDING_MANUAL_CONFIRMATION' }));
      mockStateMachineTransition.mockResolvedValueOnce('CANCEL_REQUESTED');

      const mockClient = createMockClient();
      mockClient.query.mockResolvedValueOnce({ rows: [] });
      mockTransaction.mockImplementationOnce(async (fn: (client: unknown) => Promise<unknown>) => fn(mockClient));

      mockLogAudit.mockResolvedValueOnce(undefined);

      // Refund fails but we still get final booking
      mockStateMachineTransition.mockRejectedValueOnce(new Error('fail'));
      mockQueryOne.mockResolvedValueOnce(existingBooking({ status: 'CANCEL_REQUESTED' }));

      await service.rejectBooking(TEST_BOOKING_ID, TEST_ADMIN_ID, 'reason');

      expect(mockMetricsRecordBookingEvent).toHaveBeenCalledWith('FAILED');
    });
  });


  describe('getBooking — fetch a booking by ID', () => {
    it('should return the booking when it exists', async () => {
      const booking = existingBooking({ status: 'BOOKING_CONFIRMED' });
      mockQueryOne.mockResolvedValueOnce(booking);

      const result = await service.getBooking(TEST_BOOKING_ID);
      expect(result).toEqual(booking);
    });

    it('should throw NotFoundError when booking does not exist', async () => {
      mockQueryOne.mockResolvedValueOnce(null);

      await expect(service.getBooking('nonexistent'))
        .rejects.toThrow(/not found/i);
    });

    it('should issue a SELECT query, never an UPDATE or DELETE', async () => {
      mockQueryOne.mockResolvedValueOnce(existingBooking());

      await service.getBooking(TEST_BOOKING_ID);

      const queryStr = mockQueryOne.mock.calls[0][0] as string;
      expect(queryStr.toUpperCase()).toContain('SELECT');
      expect(queryStr.toUpperCase()).not.toContain('UPDATE');
      expect(queryStr.toUpperCase()).not.toContain('DELETE');
    });
  });
});
