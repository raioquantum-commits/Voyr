import { createLogger } from './logger.js';

const logger = createLogger('sse-utils');

/**
 * SSE Utilities — Shared SSE parsing primitives.
 *
 * Extracts the common SSE line-splitting and data-line yielding pattern
 * that was triplicated across streamOpenAI / streamAnthropic / useStreamSSE.
 */

/**
 * Yield trimmed data lines from a ReadableStream reader.
 * Handles the SSE protocol: splits on newlines, buffers partial lines,
 * and yields each line that starts with "data: " (with the prefix stripped).
 *
 * Usage:
 *   for await (const data of iterSSEDataLines(reader, decoder)) {
 *     if (data === '[DONE]') { ... }
 *     const parsed = JSON.parse(data);
 *     ...
 *   }
 */
export async function* iterSSEDataLines(
  reader: ReadableStreamDefaultReader<Uint8Array>,
  decoder: { decode(buffer: Uint8Array, options?: { stream?: boolean }): string },
): AsyncGenerator<string> {
  let buffer = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || !trimmed.startsWith('data: ')) continue;
        yield trimmed.slice(6);
      }
    }
  } finally {
    reader.releaseLock();
  }
}

/**
 * Consume an async iterable of SSE data lines, parse each as JSON,
 * and invoke the appropriate callback for typed events.
 *
 * Skips lines that fail JSON.parse (malformed provider payloads).
 */
export async function consumeSSEJsonLines<T>(
  reader: ReadableStreamDefaultReader<Uint8Array>,
  decoder: { decode(buffer: Uint8Array, options?: { stream?: boolean }): string },
  onLine: (data: string, parsed: T) => void,
): Promise<void> {
  for await (const data of iterSSEDataLines(reader, decoder)) {
    try {
      const parsed = JSON.parse(data) as T;
      onLine(data, parsed);
    } catch {
      logger.warn('Skipped malformed SSE JSON line');
    }
  }
}
