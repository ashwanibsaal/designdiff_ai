/**
 * Figma Module
 * Figma file ingestion and fingerprint generation
 */

// Types
export * from './figma-types';

// Production-safe client (RECOMMENDED)
export {
  getFigmaFile,
  parseFigmaFileKey,
  clearFigmaCache,
  clearAllFigmaCache,
  getFigmaCacheStats,
  FigmaAPIError,
} from './client';

// Legacy API Client (backward compatibility)
export * from './figma-client';

// Feature extraction
export * from './figma-feature-extractor';

// Fingerprint generation
export * from './figma-fingerprint-generator';
