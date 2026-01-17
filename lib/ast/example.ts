/**
 * Example usage of the AST module
 * This file demonstrates how to use the file extraction and walking utilities
 */

import {
  processUploadedFiles,
  walkDirectory,
  cleanupManager,
  getFileStatistics,
  filterFilesByExtension,
  REACT_FILE_EXTENSIONS,
} from './index';

/**
 * Example 1: Process uploaded files from a form
 */
export async function exampleProcessUpload(files: File[]) {
  try {
    // Process the uploaded files
    const result = await processUploadedFiles(files, {
      extensions: REACT_FILE_EXTENSIONS,
      includeContent: false, // Don't load content initially for better performance
    });

    console.log(`Processed ${result.totalFiles} files`);
    console.log(`Total size: ${result.totalSize} bytes`);
    console.log(`Extracted to: ${result.extractionPath}`);

    // Get statistics
    const stats = getFileStatistics(result.files);
    console.log('Statistics:', stats);

    // Schedule cleanup after 1 hour
    cleanupManager.scheduleCleanup(result.extractionPath, 60 * 60 * 1000);

    return result;
  } catch (error) {
    console.error('Failed to process files:', error);
    throw error;
  }
}

/**
 * Example 2: Walk a directory and find all React components
 */
export async function exampleWalkDirectory(directoryPath: string) {
  try {
    // Walk the directory and collect all React files
    const files = await walkDirectory(directoryPath, {
      extensions: ['.tsx', '.jsx'], // Only React components
      ignorePatterns: ['node_modules', 'dist', '.next'],
      maxDepth: 10,
      includeContent: true, // Include content for parsing
    });

    console.log(`Found ${files.length} React component files`);

    // Filter only TypeScript files
    const tsxFiles = filterFilesByExtension(files, ['.tsx']);
    console.log(`TypeScript components: ${tsxFiles.length}`);

    return files;
  } catch (error) {
    console.error('Failed to walk directory:', error);
    throw error;
  }
}

/**
 * Example 3: Process and analyze a ZIP file
 */
export async function exampleProcessZip(zipFile: File) {
  try {
    // Process the ZIP file
    const result = await processUploadedFiles([zipFile]);

    console.log('Extraction results:');
    console.log(`- Total files: ${result.totalFiles}`);
    console.log(`- Total size: ${(result.totalSize / 1024).toFixed(2)} KB`);
    console.log(`- Location: ${result.extractionPath}`);

    // Get statistics by extension
    const stats = getFileStatistics(result.files);
    console.log('\nFiles by extension:');
    Object.entries(stats.byExtension).forEach(([ext, data]) => {
      console.log(`  ${ext}: ${data.count} files (${(data.size / 1024).toFixed(2)} KB)`);
    });

    // Return the extraction path for further processing
    return {
      extractionPath: result.extractionPath,
      files: result.files,
      stats,
    };
  } catch (error) {
    console.error('Failed to process ZIP:', error);
    throw error;
  }
}

/**
 * Example 4: Cleanup usage
 */
export function exampleCleanup(extractionPath: string) {
  // Option 1: Immediate cleanup
  cleanupManager.cleanupNow(extractionPath);

  // Option 2: Schedule cleanup for later (30 minutes)
  cleanupManager.scheduleCleanup(extractionPath, 30 * 60 * 1000);

  // Option 3: Cleanup all scheduled tasks
  // cleanupManager.cleanupAll();
}

/**
 * Example 5: Integration with an API route
 */
export async function exampleAPIIntegration(request: Request) {
  const formData = await request.formData();
  const files = formData.getAll('files') as File[];

  if (files.length === 0) {
    return {
      error: 'No files provided',
      status: 400,
    };
  }

  try {
    const result = await processUploadedFiles(files, {
      extensions: REACT_FILE_EXTENSIONS,
      includeContent: false,
    });

    // Schedule cleanup after 2 hours
    cleanupManager.scheduleCleanup(result.extractionPath, 2 * 60 * 60 * 1000);

    return {
      success: true,
      data: {
        files: result.files.map((f) => ({
          path: f.relativePath,
          name: f.name,
          extension: f.extension,
          size: f.size,
        })),
        statistics: getFileStatistics(result.files),
        sessionId: result.extractionPath.split('/').pop(),
      },
      status: 200,
    };
  } catch (error) {
    return {
      error: 'Processing failed',
      details: error instanceof Error ? error.message : 'Unknown error',
      status: 500,
    };
  }
}

/**
 * Example 6: Read file content on-demand
 */
export async function exampleReadFileContent(
  extractionPath: string,
  relativePath: string
) {
  const { readFileContent } = await import('./file-extractor');
  const path = await import('path');

  try {
    const fullPath = path.join(extractionPath, relativePath);
    const content = readFileContent(fullPath);

    return {
      path: relativePath,
      content,
      size: Buffer.byteLength(content, 'utf-8'),
    };
  } catch (error) {
    console.error('Failed to read file:', error);
    throw error;
  }
}

// Type-safe example exports
export type ProcessUploadResult = Awaited<ReturnType<typeof exampleProcessUpload>>;
export type WalkDirectoryResult = Awaited<ReturnType<typeof exampleWalkDirectory>>;
export type ProcessZipResult = Awaited<ReturnType<typeof exampleProcessZip>>;

