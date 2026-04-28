/**
 * Document Service — Queue-based document generation and R2 upload.
 *
 * Implements the DocumentService interface from the design document.
 *
 * Key behaviors:
 * - Enqueues document generation jobs with idempotency protection
 * - Generates invoice PDF, itinerary PDF, and voucher documents
 * - Uploads generated files to Cloudflare R2
 * - Queue consumer processes jobs with retry (up to 5 attempts, exponential backoff)
 * - Transitions booking to DOCUMENTS_GENERATED on success
 * - Moves to dead-letter queue and transitions to FAILED on max retries
 */

import { queryOne, queryRows, query } from '../../db/index.js';
import {
  createIdempotencyService,
  createStateMachineEngine,
  createLogger,
  NotFoundError,
  ValidationError,
  withRetry,
  RETRY_QUEUE_CONSUMER,
  isHttpRetryable,
} from '../../infra/index.js';
import { logAudit } from '../../infra/audit.service.js';

const logger = createLogger('document-service');
const idempotencyService = createIdempotencyService();
const stateMachine = createStateMachineEngine();

// ─── Configuration ───────────────────────────────────────────────────────────

const MAX_RETRIES = 5;
const BASE_BACKOFF_MS = 1000; // 1 second base for exponential backoff

// ─── Types ───────────────────────────────────────────────────────────────────

export interface DocumentResult {
  type: 'invoice' | 'itinerary' | 'voucher';
  file_url: string;
  status: 'generated' | 'failed';
}

export interface Document {
  id: string;
  booking_id: string;
  type: string;
  file_url: string | null;
  status: string;
}

export interface DocumentJob {
  id: string;
  booking_id: string;
  status: string;
  attempts?: number;
}

export interface QueueMessage {
  bookingId: string;
  jobId: string;
  attempt: number;
}

export interface DocumentService {
  enqueueGeneration(bookingId: string, idempotencyKey: string): Promise<void>;
  generateDocuments(bookingId: string): Promise<DocumentResult[]>;
  uploadToR2(document: Buffer, key: string): Promise<string>;
  getDocuments(bookingId: string): Promise<Document[]>;
  processQueueMessage(message: QueueMessage): Promise<void>;
}

// ─── R2 Client Interface ─────────────────────────────────────────────────────

/**
 * R2 storage client interface.
 * In production, this connects to Cloudflare R2.
 * Can be replaced with a mock for testing.
 */
export interface R2Client {
  put(key: string, body: Buffer, options?: { contentType?: string }): Promise<{ url: string }>;
}

/**
 * Queue client interface.
 * In production, this publishes to Cloudflare Queues.
 * Can be replaced with a mock for testing.
 */
export interface QueueClient {
  publish(message: QueueMessage): Promise<void>;
  publishToDeadLetter(message: QueueMessage, error: string): Promise<void>;
}

// ─── Default R2 Client (Cloudflare R2 via S3-compatible API) ─────────────────

function createDefaultR2Client(): R2Client {
  const accountId = process.env.R2_ACCOUNT_ID || '';
  const bucketName = process.env.R2_BUCKET_NAME || 'tripora-documents';
  const publicUrl = process.env.R2_PUBLIC_URL || `https://${bucketName}.${accountId}.r2.cloudflarestorage.com`;

  return {
    async put(key: string, body: Buffer, options?: { contentType?: string }): Promise<{ url: string }> {
      // In production, use the S3-compatible API or Cloudflare Workers R2 binding
      // For now, we simulate the upload and return the expected URL
      const endpoint = process.env.R2_ENDPOINT;

      if (endpoint) {
        // Use S3-compatible API
        const url = `${endpoint}/${bucketName}/${key}`;
        const response = await fetch(url, {
          method: 'PUT',
          body,
          headers: {
            'Content-Type': options?.contentType || 'application/pdf',
            'Authorization': `Bearer ${process.env.R2_ACCESS_TOKEN || ''}`,
          },
        });

        if (!response.ok) {
          throw new Error(`R2 upload failed: ${response.status} ${response.statusText}`);
        }

        return { url: `${publicUrl}/${key}` };
      }

      // Fallback: return constructed URL (for environments without R2 configured)
      logger.warn('R2 endpoint not configured, returning constructed URL', { key });
      return { url: `${publicUrl}/${key}` };
    },
  };
}

// ─── Default Queue Client (Cloudflare Queues) ────────────────────────────────

function createDefaultQueueClient(): QueueClient {
  const queueUrl = process.env.QUEUE_URL || '';

  return {
    async publish(message: QueueMessage): Promise<void> {
      if (queueUrl) {
        const response = await fetch(queueUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(message),
        });

        if (!response.ok) {
          throw new Error(`Queue publish failed: ${response.status} ${response.statusText}`);
        }
      } else {
        // In development/test, log the message
        logger.info('Queue message published (no queue configured)', { message });
      }
    },

    async publishToDeadLetter(message: QueueMessage, error: string): Promise<void> {
      const dlqUrl = process.env.DEAD_LETTER_QUEUE_URL || '';

      if (dlqUrl) {
        const response = await fetch(dlqUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...message, error, movedAt: new Date().toISOString() }),
        });

        if (!response.ok) {
          throw new Error(`DLQ publish failed: ${response.status} ${response.statusText}`);
        }
      } else {
        logger.warn('Dead-letter queue message (no DLQ configured)', { message, error });
      }
    },
  };
}

// ─── Service Implementation ──────────────────────────────────────────────────

export function createDocumentService(
  r2Client?: R2Client,
  queueClient?: QueueClient,
): DocumentService {
  const r2 = r2Client || createDefaultR2Client();
  const queue = queueClient || createDefaultQueueClient();

  return {
    /**
     * Enqueue document generation for a booking.
     * - Checks idempotency to prevent duplicate jobs
     * - Inserts a document_jobs row with QUEUED status
     * - Publishes a message to Cloudflare Queue
     */
    async enqueueGeneration(bookingId: string, idempotencyKey: string): Promise<void> {
      // 1. Check idempotency
      const requestHash = JSON.stringify({ bookingId });
      const idempotencyResult = await idempotencyService.start(
        idempotencyKey,
        'document.enqueue',
        requestHash,
      );

      if (idempotencyResult.alreadyCompleted) {
        logger.info('Document generation already enqueued', { idempotencyKey, bookingId });
        return;
      }

      try {
        // 2. Validate booking exists and is in correct state
        const booking = await queryOne<{ id: string; status: string }>(
          `SELECT id, status FROM bookings WHERE id = $1`,
          [bookingId],
        );

        if (!booking) {
          throw new NotFoundError(`Booking ${bookingId} not found`);
        }

        if (booking.status !== 'DOCUMENTS_GENERATING') {
          throw new ValidationError(
            `Booking ${bookingId} is in state ${booking.status}, expected DOCUMENTS_GENERATING`,
          );
        }

        // 3. Insert document_jobs row
        const jobResult = await queryOne<{ id: string }>(
          `INSERT INTO document_jobs (booking_id, status)
           VALUES ($1, 'QUEUED')
           RETURNING id`,
          [bookingId],
        );

        const jobId = jobResult!.id;

        // 4. Publish message to queue
        const message: QueueMessage = {
          bookingId,
          jobId,
          attempt: 1,
        };

        await queue.publish(message);

        // 5. Complete idempotency
        await idempotencyService.complete(idempotencyKey, { jobId, bookingId });

        // 6. Audit log
        await logAudit('system', 'document.enqueued', 'document_job', jobId, {
          booking_id: bookingId,
        });

        logger.info('Document generation enqueued', { bookingId, jobId });
      } catch (error) {
        await idempotencyService.fail(idempotencyKey);
        throw error;
      }
    },

    /**
     * Generate documents for a booking.
     * Produces invoice, itinerary, and voucher documents.
     */
    async generateDocuments(bookingId: string): Promise<DocumentResult[]> {
      // 1. Fetch booking and related data
      const booking = await queryOne<{ id: string; quote_id: string; status: string }>(
        `SELECT id, quote_id, status FROM bookings WHERE id = $1`,
        [bookingId],
      );

      if (!booking) {
        throw new NotFoundError(`Booking ${bookingId} not found`);
      }

      // 2. Fetch booking items (snapshots of services)
      const bookingItems = await queryRows<{ id: string; snapshot: Record<string, unknown> }>(
        `SELECT id, snapshot FROM booking_items WHERE booking_id = $1`,
        [bookingId],
      );

      // 3. Fetch quote for pricing details
      const quote = await queryOne<{
        id: string;
        currency: string;
        base_amount: number;
        tax_amount: number;
        markup_amount: number;
        fee_amount: number;
        discount_amount: number;
        final_amount: number;
      }>(
        `SELECT id, currency, base_amount, tax_amount, markup_amount,
                fee_amount, discount_amount, final_amount
         FROM quotes WHERE id = $1`,
        [booking.quote_id],
      );

      if (!quote) {
        throw new NotFoundError(`Quote ${booking.quote_id} not found for booking ${bookingId}`);
      }

      const results: DocumentResult[] = [];

      // 4. Generate Invoice PDF
      try {
        const invoiceBuffer = generateInvoicePdf(booking, quote, bookingItems);
        const invoiceKey = `bookings/${bookingId}/invoice-${Date.now()}.pdf`;
        const invoiceUrl = await r2.put(invoiceKey, invoiceBuffer, { contentType: 'application/pdf' });

        // Store in documents table
        await query(
          `INSERT INTO documents (booking_id, type, file_url, status)
           VALUES ($1, 'invoice', $2, 'GENERATED')`,
          [bookingId, invoiceUrl.url],
        );

        results.push({ type: 'invoice', file_url: invoiceUrl.url, status: 'generated' });
        logger.info('Invoice generated', { bookingId, url: invoiceUrl.url });
      } catch (error) {
        logger.error('Invoice generation failed', { bookingId, error: (error as Error).message });
        results.push({ type: 'invoice', file_url: '', status: 'failed' });
      }

      // 5. Generate Itinerary PDF
      try {
        const itineraryBuffer = generateItineraryPdf(booking, bookingItems);
        const itineraryKey = `bookings/${bookingId}/itinerary-${Date.now()}.pdf`;
        const itineraryUrl = await r2.put(itineraryKey, itineraryBuffer, { contentType: 'application/pdf' });

        await query(
          `INSERT INTO documents (booking_id, type, file_url, status)
           VALUES ($1, 'itinerary', $2, 'GENERATED')`,
          [bookingId, itineraryUrl.url],
        );

        results.push({ type: 'itinerary', file_url: itineraryUrl.url, status: 'generated' });
        logger.info('Itinerary generated', { bookingId, url: itineraryUrl.url });
      } catch (error) {
        logger.error('Itinerary generation failed', { bookingId, error: (error as Error).message });
        results.push({ type: 'itinerary', file_url: '', status: 'failed' });
      }

      // 6. Generate Voucher document
      try {
        const voucherBuffer = generateVoucherPdf(booking, bookingItems);
        const voucherKey = `bookings/${bookingId}/voucher-${Date.now()}.pdf`;
        const voucherUrl = await r2.put(voucherKey, voucherBuffer, { contentType: 'application/pdf' });

        await query(
          `INSERT INTO documents (booking_id, type, file_url, status)
           VALUES ($1, 'voucher', $2, 'GENERATED')`,
          [bookingId, voucherUrl.url],
        );

        results.push({ type: 'voucher', file_url: voucherUrl.url, status: 'generated' });
        logger.info('Voucher generated', { bookingId, url: voucherUrl.url });
      } catch (error) {
        logger.error('Voucher generation failed', { bookingId, error: (error as Error).message });
        results.push({ type: 'voucher', file_url: '', status: 'failed' });
      }

      return results;
    },

    /**
     * Upload a document buffer to Cloudflare R2.
     * Returns the public URL of the uploaded file.
     * Retries up to 3 times with exponential backoff for transient failures.
     */
    async uploadToR2(document: Buffer, key: string): Promise<string> {
      const retryResult = await withRetry(
        () => r2.put(key, document, { contentType: 'application/pdf' }),
        {
          ...RETRY_QUEUE_CONSUMER,
          maxAttempts: 3, // R2 uploads use 3 retries (external API profile)
          operationName: 'r2-upload',
          isRetryable: isHttpRetryable,
        },
      );

      if (!retryResult.success) {
        throw retryResult.error || new Error(`R2 upload failed for key: ${key}`);
      }

      logger.info('Document uploaded to R2', { key, url: retryResult.result!.url });
      return retryResult.result!.url;
    },

    /**
     * Get all documents for a booking.
     */
    async getDocuments(bookingId: string): Promise<Document[]> {
      const documents = await queryRows<Document>(
        `SELECT id, booking_id, type, file_url, status
         FROM documents
         WHERE booking_id = $1
         ORDER BY type`,
        [bookingId],
      );
      return documents;
    },

    /**
     * Process a queue message — the queue consumer entry point.
     *
     * Flow:
     * 1. Update job status to PROCESSING
     * 2. Generate all documents
     * 3. If all succeed: transition booking to DOCUMENTS_GENERATED
     * 4. If any fail and retries remain: re-enqueue with incremented attempt
     * 5. If max retries exceeded: move to dead-letter queue, transition to FAILED
     */
    async processQueueMessage(message: QueueMessage): Promise<void> {
      const { bookingId, jobId, attempt } = message;

      logger.info('Processing document generation job', { bookingId, jobId, attempt });

      try {
        // 1. Update job status to PROCESSING
        await query(
          `UPDATE document_jobs SET status = 'PROCESSING' WHERE id = $1`,
          [jobId],
        );

        // 2. Generate documents
        const results = await this.generateDocuments(bookingId);

        // 3. Check if all documents were generated successfully
        const allSucceeded = results.every((r) => r.status === 'generated');
        const anyFailed = results.some((r) => r.status === 'failed');

        if (allSucceeded) {
          // Success: update job status and transition booking
          await query(
            `UPDATE document_jobs SET status = 'COMPLETED' WHERE id = $1`,
            [jobId],
          );

          // Transition booking: DOCUMENTS_GENERATING → DOCUMENTS_GENERATED
          await stateMachine.transition(
            bookingId,
            'DOCUMENTS_GENERATING',
            'DOCUMENTS_GENERATED',
            'worker_complete',
          );

          await logAudit('system', 'document.generation_complete', 'booking', bookingId, {
            job_id: jobId,
            documents: results.map((r) => ({ type: r.type, url: r.file_url })),
          });

          logger.info('Document generation completed successfully', { bookingId, jobId });
        } else if (anyFailed) {
          // Some documents failed — retry or move to DLQ
          throw new Error(
            `Document generation partially failed: ${results
              .filter((r) => r.status === 'failed')
              .map((r) => r.type)
              .join(', ')}`,
          );
        }
      } catch (error) {
        const errorMessage = (error as Error).message;
        logger.error('Document generation job failed', {
          bookingId,
          jobId,
          attempt,
          error: errorMessage,
        });

        if (attempt >= MAX_RETRIES) {
          // Max retries exceeded — move to dead-letter queue and transition to FAILED
          await query(
            `UPDATE document_jobs SET status = 'FAILED' WHERE id = $1`,
            [jobId],
          );

          await queue.publishToDeadLetter(message, errorMessage);

          // Transition booking to FAILED
          try {
            await stateMachine.transition(
              bookingId,
              'DOCUMENTS_GENERATING',
              'FAILED',
              'max_retries_exceeded',
            );
          } catch (transitionError) {
            logger.error('Failed to transition booking to FAILED state', {
              bookingId,
              error: (transitionError as Error).message,
            });
          }

          await logAudit('system', 'document.generation_failed', 'booking', bookingId, {
            job_id: jobId,
            attempts: attempt,
            error: errorMessage,
          });

          logger.error('Document generation moved to dead-letter queue', {
            bookingId,
            jobId,
            attempts: attempt,
          });
        } else {
          // Retry with exponential backoff
          const nextAttempt = attempt + 1;
          const backoffMs = BASE_BACKOFF_MS * Math.pow(2, attempt - 1);

          await query(
            `UPDATE document_jobs SET status = 'RETRY_PENDING' WHERE id = $1`,
            [jobId],
          );

          // Schedule retry (in production, the queue handles delay)
          const retryMessage: QueueMessage = {
            bookingId,
            jobId,
            attempt: nextAttempt,
          };

          // Delay before re-enqueue (simulated — in production, use queue visibility timeout)
          await new Promise((resolve) => setTimeout(resolve, backoffMs));
          await queue.publish(retryMessage);

          logger.info('Document generation job scheduled for retry', {
            bookingId,
            jobId,
            nextAttempt,
            backoffMs,
          });
        }
      }
    },
  };
}

// ─── PDF Generation Helpers ──────────────────────────────────────────────────

/**
 * Generate an invoice PDF buffer.
 * In production, use a PDF library (e.g., pdfkit, puppeteer, or a template engine).
 * This implementation creates a structured text-based PDF representation.
 */
function generateInvoicePdf(
  booking: { id: string; quote_id: string },
  quote: {
    id: string;
    currency: string;
    base_amount: number;
    tax_amount: number;
    markup_amount: number;
    fee_amount: number;
    discount_amount: number;
    final_amount: number;
  },
  items: { id: string; snapshot: Record<string, unknown> }[],
): Buffer {
  const invoiceContent = {
    title: 'INVOICE',
    booking_id: booking.id,
    quote_id: quote.id,
    generated_at: new Date().toISOString(),
    currency: quote.currency,
    line_items: items.map((item, index) => ({
      line: index + 1,
      description: (item.snapshot.name as string) || `Service ${index + 1}`,
      details: item.snapshot,
    })),
    summary: {
      base_amount: quote.base_amount,
      tax_amount: quote.tax_amount,
      markup_amount: quote.markup_amount,
      fee_amount: quote.fee_amount,
      discount_amount: quote.discount_amount,
      final_amount: quote.final_amount,
    },
  };

  return Buffer.from(JSON.stringify(invoiceContent, null, 2), 'utf-8');
}

/**
 * Generate an itinerary PDF buffer.
 */
function generateItineraryPdf(
  booking: { id: string },
  items: { id: string; snapshot: Record<string, unknown> }[],
): Buffer {
  const itineraryContent = {
    title: 'TRAVEL ITINERARY',
    booking_id: booking.id,
    generated_at: new Date().toISOString(),
    items: items.map((item, index) => ({
      day: index + 1,
      service: (item.snapshot.name as string) || `Activity ${index + 1}`,
      type: (item.snapshot.type as string) || 'activity',
      details: item.snapshot,
    })),
  };

  return Buffer.from(JSON.stringify(itineraryContent, null, 2), 'utf-8');
}

/**
 * Generate a voucher PDF buffer.
 */
function generateVoucherPdf(
  booking: { id: string },
  items: { id: string; snapshot: Record<string, unknown> }[],
): Buffer {
  const voucherContent = {
    title: 'TRAVEL VOUCHERS',
    booking_id: booking.id,
    generated_at: new Date().toISOString(),
    vouchers: items.map((item, index) => ({
      voucher_number: `V-${booking.id.slice(0, 8)}-${(index + 1).toString().padStart(3, '0')}`,
      service: (item.snapshot.name as string) || `Service ${index + 1}`,
      type: (item.snapshot.type as string) || 'general',
      valid: true,
      details: item.snapshot,
    })),
  };

  return Buffer.from(JSON.stringify(voucherContent, null, 2), 'utf-8');
}
