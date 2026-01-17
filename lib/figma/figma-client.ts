/**
 * Figma API Client
 * Fetches design files from Figma REST API
 * 
 * NOTE: This file maintains backward compatibility.
 * For new code, use the production-safe client from ./client.ts
 */

import type { FigmaFile } from './figma-types';
import { getFigmaFile, parseFigmaFileKey } from './client';

const FIGMA_API_BASE = 'https://api.figma.com/v1';

/**
 * Parse Figma file URL to extract file key
 * Supports formats:
 * - https://www.figma.com/file/FILE_KEY/...
 * - https://www.figma.com/design/FILE_KEY/...
 * - FILE_KEY (direct key)
 * 
 * @deprecated Use parseFigmaFileKey from ./client.ts instead
 */
export function parseFigmaUrl(url: string): string | null {
  console.log('🔍 Parsing Figma URL:', url);
  
  try {
    const fileKey = parseFigmaFileKey(url);
    console.log('✅ Extracted file key:', fileKey);
    return fileKey;
  } catch (error) {
    console.error('❌ Could not parse Figma URL:', error);
    return null;
  }
}

/**
 * Fetch Figma file data
 * 
 * @deprecated Use getFigmaFile from ./client.ts instead (has caching and rate limiting)
 * @param fileKey - Figma file key
 * @param accessToken - Now optional, token read from env vars (server-side only)
 */
export async function fetchFigmaFile(
  fileKey: string,
  accessToken?: string // Now optional for backward compatibility
): Promise<FigmaFile> {
  console.log('\n📥 [Figma Client - DEPRECATED] fetchFigmaFile called');
  console.log('⚠️  Use getFigmaFile from ./client.ts for production-safe requests');
  console.log('🔑 File key:', fileKey);
  console.log('⏰ Time:', new Date().toISOString());
  
  // Use new production-safe client which has caching and rate limiting
  return await getFigmaFile(fileKey) as FigmaFile;
}

/**
 * ⚠️  DEPRECATED FUNCTIONS BELOW
 * 
 * These functions make individual API calls and are NOT rate-limit safe.
 * They are kept for backward compatibility only.
 * 
 * For production use, fetch the entire file once using getFigmaFile()
 * and traverse nodes locally.
 */

/**
 * @deprecated AVOID: Fetches nodes individually (rate limit risk)
 * Instead: Use getFigmaFile() and traverse the document locally
 */
export async function fetchFigmaNodes(
  fileKey: string,
  nodeIds: string[],
  accessToken?: string
): Promise<Record<string, any>> {
  console.warn('\n⚠️  [DEPRECATED] fetchFigmaNodes - This function makes individual API calls');
  console.warn('⚠️  Use getFigmaFile() and traverse nodes locally to avoid rate limits');
  console.log('📦 Node count:', nodeIds.length);
  
  const token = accessToken || process.env.FIGMA_API_TOKEN;
  if (!token) {
    throw new Error('Figma API token not found');
  }
  
  const idsParam = nodeIds.join(',');
  const url = `${FIGMA_API_BASE}/files/${fileKey}/nodes?ids=${encodeURIComponent(idsParam)}`;
  
  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'X-Figma-Token': token,
      },
    });
    
    if (!response.ok) {
      throw new Error(`Failed to fetch nodes: ${response.status} ${response.statusText}`);
    }
    
    const data = await response.json();
    return data.nodes || {};
    
  } catch (error) {
    console.error('❌ Failed to fetch nodes:', error);
    throw error;
  }
}

/**
 * @deprecated AVOID: Makes additional API calls (rate limit risk)
 * Consider: Rendering components directly from file data
 */
export async function getFigmaImages(
  fileKey: string,
  nodeIds: string[],
  accessToken?: string,
  format: 'png' | 'jpg' | 'svg' | 'pdf' = 'png',
  scale: number = 1
): Promise<Record<string, string>> {
  console.warn('\n⚠️  [DEPRECATED] getFigmaImages - This function makes additional API calls');
  console.log('📦 Node count:', nodeIds.length);
  
  const token = accessToken || process.env.FIGMA_API_TOKEN;
  if (!token) {
    throw new Error('Figma API token not found');
  }
  
  const idsParam = nodeIds.join(',');
  const url = `${FIGMA_API_BASE}/images/${fileKey}?ids=${encodeURIComponent(idsParam)}&format=${format}&scale=${scale}`;
  
  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'X-Figma-Token': token,
      },
    });
    
    if (!response.ok) {
      throw new Error(`Failed to fetch images: ${response.status} ${response.statusText}`);
    }
    
    const data = await response.json();
    return data.images || {};
    
  } catch (error) {
    console.error('❌ Failed to fetch images:', error);
    throw error;
  }
}

/**
 * Validate Figma access token
 * This is OK to use as it's typically called once
 */
export async function validateFigmaToken(accessToken?: string): Promise<boolean> {
  console.log('\n🔐 [Figma Client] Validating access token...');
  
  const token = accessToken || process.env.FIGMA_API_TOKEN;
  if (!token) {
    console.error('❌ No token provided');
    return false;
  }
  
  try {
    const response = await fetch(`${FIGMA_API_BASE}/me`, {
      method: 'GET',
      headers: {
        'X-Figma-Token': token,
      },
    });
    
    const isValid = response.ok;
    console.log(isValid ? '✅ Token is valid' : '❌ Token is invalid');
    
    return isValid;
    
  } catch (error) {
    console.error('❌ Token validation failed:', error);
    return false;
  }
}

