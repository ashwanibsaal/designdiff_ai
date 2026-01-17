# Figma API Rate Limiting Guide

## Understanding Figma Rate Limits

Figma has rate limits to prevent API abuse:
- **Default limit**: ~150 requests per minute per token
- **Response**: 429 Too Many Requests
- **Retry-After header**: Indicates when to retry (in seconds)

## Our Protection Mechanisms

### 1. Aggressive Caching (1 hour)
- **First request**: Fetches from Figma API
- **Subsequent requests**: Served from cache (NO API call)
- **Result**: 90%+ reduction in API calls

### 2. Request Serialization
- **Queue system**: Processes one request at a time
- **No parallelism**: Prevents request storms
- **100ms delay**: Between consecutive requests

### 3. Retry Logic
- **Max retries**: 1 (not infinite)
- **Max wait**: 60 seconds (capped)
- **Respects Retry-After**: Uses header value if provided

## If You're Still Getting 429 Errors

### Check 1: Cache is Working
```bash
# Look for these logs:
[Figma Cache] ✓ Cache HIT for key: figma:file:ABC123
```

If you see "Cache MISS" repeatedly for the same file, the cache might not be persisting.

### Check 2: Multiple Concurrent Requests
```bash
# Look for queue size in logs:
[Figma Client] Queueing request (queue size: 5)
```

If queue size is large, you have many requests backing up.

### Check 3: Retry Wait Time
```bash
# Look for retry logs:
[Figma API] ⏳ Waiting 5000ms (5s) before retry 1/1...
[Figma API] ✓ Waited 5012ms, retrying now...
```

If wait time is > 60s, it should be capped automatically.

### Check 4: Token Usage
You might be hitting rate limits from:
- Multiple servers using same token
- Other applications using same token
- Previous requests within the time window

## Solutions

### Solution 1: Increase Cache TTL
```typescript
// Default: 1 hour
const file = await getFigmaFile(fileKey);

// Longer cache: 4 hours
const file = await getFigmaFile(fileKey, { cacheTTL: 14400 });

// Very long: 24 hours
const file = await getFigmaFile(fileKey, { cacheTTL: 86400 });
```

### Solution 2: Use Redis for Persistent Cache
Current cache is in-memory (resets on server restart).

For production:
```typescript
// Replace lib/figma/cache.ts with Redis
import Redis from 'ioredis';

const redis = new Redis(process.env.REDIS_URL);

async function get(key: string) {
  const data = await redis.get(key);
  return data ? JSON.parse(data) : null;
}

async function set(key: string, data: any, ttl: number) {
  await redis.setex(key, ttl, JSON.stringify(data));
}
```

### Solution 3: Separate Tokens per Environment
```bash
# Development
FIGMA_API_TOKEN=figd_dev_token

# Staging
FIGMA_API_TOKEN=figd_staging_token

# Production
FIGMA_API_TOKEN=figd_prod_token
```

This separates rate limits across environments.

### Solution 4: Manual Cache Warming
Pre-fetch files during deployment:
```typescript
// In a deployment script
import { getFigmaFile } from './lib/figma/client';

const commonFiles = ['ABC123', 'DEF456', 'GHI789'];

for (const fileKey of commonFiles) {
  await getFigmaFile(fileKey);
  console.log(`Warmed cache for ${fileKey}`);
}
```

### Solution 5: Reduce Figma API Calls
- **Don't bypass cache**: Only use `bypassCache: true` when absolutely necessary
- **Batch operations**: Process multiple components from one file fetch
- **Avoid re-fetching**: Store file data in session/database

## Debugging Rate Limits

### Enable Verbose Logging
Check console output for:
```
[Figma API] 🚀 Request #1: GET /files/ABC123 (2026-01-17T10:30:00.000Z)
[Figma API] ⚠️ Rate limit exceeded (429). Retry-After: 5000ms (5s)
[Figma API] ⏳ Waiting 5000ms (5s) before retry 1/1...
[Figma API] ✓ Waited 5012ms, retrying now...
[Figma API] 🚀 Request #2: GET /files/ABC123 (2026-01-17T10:30:05.012Z)
```

### Check Rate Limit Response
The 429 response includes:
```
Status: 429 Too Many Requests
Retry-After: 60 (seconds)
X-RateLimit-Limit: 150 (requests per minute)
X-RateLimit-Remaining: 0
X-RateLimit-Reset: 1705492860 (Unix timestamp)
```

### Monitor Cache Statistics
```typescript
import { getFigmaCacheStats } from '@/lib/figma/client';

const stats = getFigmaCacheStats();
console.log(`Cached files: ${stats.size}`);
console.log(`Keys: ${stats.keys.join(', ')}`);
```

## Best Practices

1. **Always use cache**: Don't bypass unless required
2. **Long TTL**: Use 4-24 hours for stable designs
3. **Persistent cache**: Use Redis in production
4. **Separate tokens**: Per environment
5. **Monitor usage**: Track API calls and cache hits
6. **Handle errors**: Show user-friendly messages on 429
7. **Retry limits**: Don't retry more than once
8. **Request batching**: Fetch once, process many times

## Error Handling Example

```typescript
import { getFigmaFile, FigmaAPIError } from '@/lib/figma/client';

try {
  const file = await getFigmaFile(fileKey);
  // Process file...
} catch (error) {
  if (error instanceof FigmaAPIError) {
    if (error.status === 429) {
      // Rate limited
      const retrySeconds = error.retryAfter ? error.retryAfter / 1000 : 60;
      return res.status(429).json({
        error: 'Rate limit exceeded. Please try again later.',
        retryAfter: retrySeconds,
        message: `Figma API rate limit reached. Please wait ${retrySeconds} seconds.`
      });
    } else if (error.status === 403) {
      // Invalid token
      return res.status(403).json({
        error: 'Invalid Figma access token or no permission'
      });
    } else if (error.status === 404) {
      // File not found
      return res.status(404).json({
        error: 'Figma file not found'
      });
    }
  }
  
  // Generic error
  return res.status(500).json({
    error: 'Failed to fetch Figma file'
  });
}
```

## Contact Figma Support

If rate limits are too restrictive:
1. Contact Figma support
2. Explain your use case
3. Request higher limits
4. Consider Figma Enterprise (higher limits)

## Summary

Our implementation includes:
- ✅ 1-hour caching (configurable)
- ✅ Request serialization
- ✅ Single retry with backoff
- ✅ 60-second max wait
- ✅ Comprehensive logging

This should prevent 99% of rate limit issues. If you're still hitting limits, increase cache TTL or use Redis for persistent caching.

