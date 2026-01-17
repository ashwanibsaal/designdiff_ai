/**
 * File Walker Utility
 * Recursively walks directories and collects files matching criteria
 */

import fs from 'fs';
import path from 'path';
import {
  ParsedFile,
  FileWalkerOptions,
  ALL_SUPPORTED_EXTENSIONS,
  DEFAULT_IGNORE_PATTERNS,
} from './types';
import { getFileInfo, readFileContent } from './file-extractor';

/**
 * Checks if a path should be ignored based on patterns
 */
function shouldIgnore(filePath: string, ignorePatterns: string[]): boolean {
  const normalizedPath = filePath.replace(/\\/g, '/');
  
  return ignorePatterns.some((pattern) => {
    // Check if the path contains the ignore pattern
    const parts = normalizedPath.split('/');
    return parts.some((part) => {
      if (pattern.includes('*')) {
        // Simple wildcard matching
        const regex = new RegExp(
          '^' + pattern.replace(/\*/g, '.*').replace(/\?/g, '.') + '$'
        );
        return regex.test(part);
      }
      return part === pattern || part.startsWith(pattern);
    });
  });
}

/**
 * Checks if a file has a supported extension
 */
function hasSupportedExtension(filePath: string, extensions: string[]): boolean {
  const ext = path.extname(filePath).toLowerCase();
  return extensions.includes(ext);
}

/**
 * Recursively walks a directory and collects files
 */
export async function walkDirectory(
  dirPath: string,
  options: FileWalkerOptions = {}
): Promise<ParsedFile[]> {
  const {
    extensions = ALL_SUPPORTED_EXTENSIONS,
    ignorePatterns = DEFAULT_IGNORE_PATTERNS,
    maxDepth = 20,
    includeContent = false,
  } = options;
  
  const files: ParsedFile[] = [];
  
  async function walk(currentPath: string, depth: number): Promise<void> {
    if (depth > maxDepth) {
      return;
    }
    
    // Check if this path should be ignored
    if (shouldIgnore(currentPath, ignorePatterns)) {
      return;
    }
    
    const stats = fs.statSync(currentPath);
    
    if (stats.isDirectory()) {
      // Read directory contents
      const entries = fs.readdirSync(currentPath);
      
      for (const entry of entries) {
        const entryPath = path.join(currentPath, entry);
        await walk(entryPath, depth + 1);
      }
    } else if (stats.isFile()) {
      // Check if file has supported extension
      if (hasSupportedExtension(currentPath, extensions)) {
        const fileInfo = getFileInfo(currentPath, dirPath);
        
        // Optionally include file content
        if (includeContent) {
          try {
            fileInfo.content = readFileContent(currentPath);
          } catch (error) {
            console.warn(
              `Failed to read content of ${currentPath}:`,
              error instanceof Error ? error.message : 'Unknown error'
            );
            // Continue without content
          }
        }
        
        files.push(fileInfo);
      }
    }
  }
  
  try {
    await walk(dirPath, 0);
  } catch (error) {
    throw new Error(
      `Failed to walk directory ${dirPath}: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
  
  return files;
}

/**
 * Filters files by specific extensions
 */
export function filterFilesByExtension(
  files: ParsedFile[],
  extensions: string[]
): ParsedFile[] {
  return files.filter((file) =>
    extensions.includes(file.extension.toLowerCase())
  );
}

/**
 * Groups files by extension
 */
export function groupFilesByExtension(
  files: ParsedFile[]
): Record<string, ParsedFile[]> {
  return files.reduce(
    (groups, file) => {
      const ext = file.extension.toLowerCase();
      if (!groups[ext]) {
        groups[ext] = [];
      }
      groups[ext].push(file);
      return groups;
    },
    {} as Record<string, ParsedFile[]>
  );
}

/**
 * Gets file statistics
 */
export function getFileStatistics(files: ParsedFile[]): {
  totalFiles: number;
  totalSize: number;
  byExtension: Record<string, { count: number; size: number }>;
} {
  const byExtension: Record<string, { count: number; size: number }> = {};
  let totalSize = 0;
  
  files.forEach((file) => {
    const ext = file.extension.toLowerCase() || 'no-extension';
    
    if (!byExtension[ext]) {
      byExtension[ext] = { count: 0, size: 0 };
    }
    
    byExtension[ext].count++;
    byExtension[ext].size += file.size;
    totalSize += file.size;
  });
  
  return {
    totalFiles: files.length,
    totalSize,
    byExtension,
  };
}

