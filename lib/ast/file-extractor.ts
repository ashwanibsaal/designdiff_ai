/**
 * File Extractor Utility
 * Handles ZIP file extraction and temporary directory management
 */

import fs from 'fs';
import path from 'path';
import os from 'os';
import { randomBytes } from 'crypto';
import AdmZip from 'adm-zip';
import { ExtractionResult, ParsedFile } from './types';
import { walkDirectory } from './file-walker';

/**
 * Creates a temporary directory for file extraction
 */
export function createTempDirectory(prefix = 'designdiff-'): string {
  const tmpDir = os.tmpdir();
  const uniqueId = randomBytes(16).toString('hex');
  const tempPath = path.join(tmpDir, `${prefix}${uniqueId}`);
  
  fs.mkdirSync(tempPath, { recursive: true });
  return tempPath;
}

/**
 * Extracts a ZIP file to a temporary directory
 */
export async function extractZipFile(
  zipBuffer: Buffer,
  destinationPath?: string
): Promise<string> {
  const extractPath = destinationPath || createTempDirectory();
  
  try {
    const zip = new AdmZip(zipBuffer);
    zip.extractAllTo(extractPath, true);
    return extractPath;
  } catch (error) {
    // Clean up on error
    if (fs.existsSync(extractPath)) {
      fs.rmSync(extractPath, { recursive: true, force: true });
    }
    throw new Error(
      `Failed to extract ZIP file: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
}

/**
 * Saves uploaded files to a temporary directory
 */
export async function saveUploadedFiles(
  files: File[],
  destinationPath?: string
): Promise<string> {
  const savePath = destinationPath || createTempDirectory();
  
  try {
    for (const file of files) {
      const filePath = path.join(savePath, file.name);
      const buffer = Buffer.from(await file.arrayBuffer());
      
      // Create directory if needed
      const dir = path.dirname(filePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      
      fs.writeFileSync(filePath, buffer);
    }
    
    return savePath;
  } catch (error) {
    // Clean up on error
    if (fs.existsSync(savePath)) {
      fs.rmSync(savePath, { recursive: true, force: true });
    }
    throw new Error(
      `Failed to save uploaded files: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
}

/**
 * Processes uploaded files and returns extraction results
 */
export async function processUploadedFiles(
  files: File[],
  options?: {
    extensions?: string[];
    ignorePatterns?: string[];
    includeContent?: boolean;
  }
): Promise<ExtractionResult> {
  let extractionPath: string | null = null;
  
  try {
    // Check if any file is a ZIP
    const zipFile = files.find(
      (file) => file.name.endsWith('.zip') || file.type === 'application/zip'
    );
    
    if (zipFile && files.length === 1) {
      // Single ZIP file - extract it
      const buffer = Buffer.from(await zipFile.arrayBuffer());
      extractionPath = await extractZipFile(buffer);
    } else {
      // Multiple files or non-ZIP files - save them directly
      extractionPath = await saveUploadedFiles(files);
    }
    
    // Walk the directory and collect React files
    const parsedFiles = await walkDirectory(extractionPath, options);
    
    const totalSize = parsedFiles.reduce((sum, file) => sum + file.size, 0);
    
    return {
      files: parsedFiles,
      totalFiles: parsedFiles.length,
      totalSize,
      extractionPath,
    };
  } catch (error) {
    // Clean up on error
    if (extractionPath && fs.existsSync(extractionPath)) {
      fs.rmSync(extractionPath, { recursive: true, force: true });
    }
    throw error;
  }
}

/**
 * Cleans up temporary extraction directory
 */
export function cleanupTempDirectory(dirPath: string): void {
  try {
    if (fs.existsSync(dirPath)) {
      fs.rmSync(dirPath, { recursive: true, force: true });
    }
  } catch (error) {
    console.error(`Failed to cleanup directory ${dirPath}:`, error);
  }
}

/**
 * Gets file information without reading content
 */
export function getFileInfo(filePath: string, basePath: string): ParsedFile {
  const stats = fs.statSync(filePath);
  const relativePath = path.relative(basePath, filePath);
  
  return {
    path: filePath,
    relativePath,
    name: path.basename(filePath),
    extension: path.extname(filePath),
    size: stats.size,
  };
}

/**
 * Reads file content safely with size limit
 */
export function readFileContent(
  filePath: string,
  maxSize = 10 * 1024 * 1024 // 10MB default limit
): string {
  const stats = fs.statSync(filePath);
  
  if (stats.size > maxSize) {
    throw new Error(
      `File ${filePath} is too large (${stats.size} bytes). Maximum allowed: ${maxSize} bytes`
    );
  }
  
  return fs.readFileSync(filePath, 'utf-8');
}

