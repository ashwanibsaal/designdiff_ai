/**
 * Production-safe Figma API client
 * 
 * Features:
 * - Single endpoint usage (GET /v1/files/:fileKey)
 * - Server-side caching (1 hour TTL)
 * - 429 rate limit handling with retry
 * - Request serialization (no parallel calls)
 * - Comprehensive logging
 * - Server-only token usage
 */

import figmaCache from './cache';

// Figma API base URL
const FIGMA_API_BASE = 'https://api.figma.com/v1';

// Rate limiting and retry configuration
const MAX_RETRIES = 1;
const DEFAULT_RETRY_DELAY = 5000; // 5 seconds default
const MAX_RETRY_DELAY = 60000; // 60 seconds maximum
const REQUEST_TIMEOUT = 30000; // 30 seconds

// Request queue for serialization
interface QueuedRequest {
  execute: () => Promise<any>;
  resolve: (value: any) => void;
  reject: (error: any) => void;
}

class FigmaRequestQueue {
  private queue: QueuedRequest[] = [];
  private isProcessing = false;

  async enqueue<T>(request: () => Promise<T>): Promise<T> {
    return new Promise((resolve, reject) => {
      this.queue.push({
        execute: request,
        resolve,
        reject,
      });

      if (!this.isProcessing) {
        this.processQueue();
      }
    });
  }

  private async processQueue(): Promise<void> {
    if (this.isProcessing || this.queue.length === 0) {
      return;
    }

    this.isProcessing = true;

    while (this.queue.length > 0) {
      const request = this.queue.shift()!;

      try {
        const result = await request.execute();
        request.resolve(result);
      } catch (error) {
        request.reject(error);
      }

      // Small delay between requests to avoid hammering API
      if (this.queue.length > 0) {
        await this.delay(100);
      }
    }

    this.isProcessing = false;
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  getQueueSize(): number {
    return this.queue.length;
  }
}

// Singleton request queue
const requestQueue = new FigmaRequestQueue();

/**
 * Figma API error with rate limit details
 */
export class FigmaAPIError extends Error {
  constructor(
    message: string,
    public status: number,
    public retryAfter?: number
  ) {
    super(message);
    this.name = 'FigmaAPIError';
  }
}

/**
 * Get Figma Personal Access Token from environment
 */
function getFigmaToken(): string {
  const token = process.env.FIGMA_API_TOKEN;
  
  if (!token) {
    throw new Error('FIGMA_API_TOKEN environment variable is not set');
  }

  return token;
}

/**
 * Make HTTP request with timeout
 */
async function fetchWithTimeout(
  url: string,
  options: RequestInit,
  timeoutMs: number
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  console.log({options, url});
  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    return response;
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Make a single Figma API request with retry logic
 */
async function makeFigmaRequest(
  endpoint: string,
  retryCount = 0
): Promise<any> {
  const url = `${FIGMA_API_BASE}${endpoint}`;
  const token = getFigmaToken();
  const timestamp = new Date().toISOString();

  console.log('token', token);

  console.log(`[Figma API] 🚀 Request #${retryCount + 1}: GET ${endpoint} (${timestamp})`);

  try {
    const response = await fetchWithTimeout(
      url,
      {
        method: 'GET',
        headers: {
          'X-Figma-Token': token,
        },
      },
      REQUEST_TIMEOUT
    );

    // Handle rate limiting (429)
    if (response.status === 429) {
      const retryAfterHeader = response.headers.get('Retry-After');
      
      // Parse retry delay (header is in seconds, not milliseconds)
      let retryAfter = retryAfterHeader
        ? parseInt(retryAfterHeader, 10) * 1000
        : DEFAULT_RETRY_DELAY;
      
      // Cap retry delay to maximum (prevent infinite waits)
      if (retryAfter > MAX_RETRY_DELAY) {
        console.warn(
          `[Figma API] ⚠️ Retry-After ${retryAfter}ms exceeds max ${MAX_RETRY_DELAY}ms, capping it`
        );
        retryAfter = MAX_RETRY_DELAY;
      }

      console.error(
        `[Figma API] ⚠️ Rate limit exceeded (429). Retry-After: ${retryAfter}ms (${retryAfter / 1000}s)`
      );

      // Only retry once
      if (retryCount < MAX_RETRIES) {
        console.log(
          `[Figma API] ⏳ Waiting ${retryAfter}ms (${retryAfter / 1000}s) before retry ${retryCount + 1}/${MAX_RETRIES}...`
        );
        
        // Show countdown for better UX
        const waitStartTime = Date.now();
        await new Promise(resolve => setTimeout(resolve, retryAfter));
        const actualWaitTime = Date.now() - waitStartTime;
        
        console.log(`[Figma API] ✓ Waited ${actualWaitTime}ms, retrying now...`);
        return makeFigmaRequest(endpoint, retryCount + 1);
      }

      // Max retries exceeded
      console.error(
        `[Figma API] ❌ Max retries (${MAX_RETRIES}) exceeded. Not retrying further.`
      );
      
      throw new FigmaAPIError(
        `Figma API rate limit exceeded. Retry after ${retryAfter / 1000} seconds. Please try again later or check your API usage.`,
        429,
        retryAfter
      );
    }

    // Handle other errors
    if (!response.ok) {
      const errorText = await response.text();
      let errorMessage = `Figma API error: ${response.status} ${response.statusText}`;
      
      try {
        const errorJson = JSON.parse(errorText);
        errorMessage = errorJson.message || errorJson.error || errorMessage;
      } catch {
        // If not JSON, use the text
        if (errorText) {
          errorMessage = errorText;
        }
      }

      console.error(`[Figma API] ❌ Error: ${errorMessage}`);
      throw new FigmaAPIError(errorMessage, response.status);
    }

    const data = await response.json();
    console.log(`[Figma API] ✓ Success: ${endpoint} (${timestamp})`);

    return data;
  } catch (error) {
    if (error instanceof FigmaAPIError) {
      throw error;
    }

    // Handle network errors, timeouts, etc.
    if (error instanceof Error) {
      if (error.name === 'AbortError') {
        console.error(`[Figma API] ⏱️ Request timeout after ${REQUEST_TIMEOUT}ms`);
        throw new FigmaAPIError('Request timeout', 408);
      }

      console.error(`[Figma API] ❌ Network error: ${error.message}`);
      throw new FigmaAPIError(`Network error: ${error.message}`, 0);
    }

    throw error;
  }
}

/**
 * Get Figma file with caching and rate limiting
 * 
 * This is the ONLY function that should be used to fetch Figma files.
 * It implements:
 * - Server-side caching (1 hour)
 * - Rate limit handling (429 with retry)
 * - Request serialization (no parallel calls)
 * - Comprehensive logging
 * 
 * @param fileKey - Figma file key (from URL)
 * @param options - Optional configuration
 * @returns Complete Figma file data
 */
export async function getFigmaFile(
  fileKey: string,
  options?: {
    bypassCache?: boolean;
    cacheTTL?: number; // seconds
  }
): Promise<any> {
  console.log(`[Figma Client] 📥 getFigmaFile called for: ${fileKey}`);

  // Validate file key
  if (!fileKey || typeof fileKey !== 'string') {
    throw new Error('Invalid Figma file key');
  }

  // Generate cache key
  const cacheKey = `figma:file:${fileKey}`;

  // Check cache first (unless bypassed)
  if (!options?.bypassCache) {
    const cached = figmaCache.get(cacheKey);
    if (cached) {
      console.log(`[Figma Client] ✓ Returning cached file: ${fileKey}`);
      return cached;
    }
    console.log(`[Figma Client] Cache MISS for: ${fileKey}`);
  } else {
    console.log(`[Figma Client] Cache bypassed for: ${fileKey}`);
  }

  // Queue the request to ensure serialization
  console.log(`[Figma Client] Queueing request (queue size: ${requestQueue.getQueueSize()})`);

  try {
    const fileData = await requestQueue.enqueue(async () => {
      // Double-check cache in case another request filled it while queued
      if (!options?.bypassCache) {
        const cached = figmaCache.get(cacheKey);
        if (cached) {
          console.log(`[Figma Client] ✓ Cache filled while queued: ${fileKey}`);
          return cached;
        }
      }

      // Make the actual API request
      const endpoint = `/files/${fileKey}`;
      console.log(`[Figma Client] 🚀 Making API request to Figma...`);
      
      const data = await makeFigmaRequest(endpoint);

      // Cache the result
      const ttl = options?.cacheTTL || 3600; // 1 hour default
      figmaCache.set(cacheKey, data, ttl);

      return data;
    });

    console.log(`[Figma Client] ✓ Successfully fetched file: ${fileKey}`);
    return fileData;
  } catch (error) {
    // Log the error for debugging
    if (error instanceof FigmaAPIError) {
      console.error(
        `[Figma Client] ❌ Failed to fetch file ${fileKey}:`,
        `Status: ${error.status},`,
        `Message: ${error.message}`,
        error.retryAfter ? `RetryAfter: ${error.retryAfter}ms` : ''
      );
    } else {
      console.error(`[Figma Client] ❌ Unexpected error:`, error);
    }
    throw error;
  }
}

/**
 * Parse Figma file key from URL or return as-is if already a key
 */
export function parseFigmaFileKey(urlOrKey: string): string {
  // Already a file key
  if (!urlOrKey.includes('/') && !urlOrKey.includes('figma.com')) {
    return urlOrKey;
  }

  // Parse from URL
  const patterns = [
    /figma\.com\/file\/([a-zA-Z0-9]+)/,
    /figma\.com\/design\/([a-zA-Z0-9]+)/,
  ];

  for (const pattern of patterns) {
    const match = urlOrKey.match(pattern);
    if (match) {
      return match[1];
    }
  }

  throw new Error(`Invalid Figma URL or file key: ${urlOrKey}`);
}

/**
 * Clear cache for specific file
 */
export function clearFigmaCache(fileKey: string): void {
  const cacheKey = `figma:file:${fileKey}`;
  figmaCache.delete(cacheKey);
}

/**
 * Clear all Figma cache
 */
export function clearAllFigmaCache(): void {
  figmaCache.clear();
}

/**
 * Get cache statistics
 */
export function getFigmaCacheStats(): { size: number; keys: string[] } {
  return figmaCache.getStats();
}

