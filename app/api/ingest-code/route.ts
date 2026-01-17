import { NextRequest, NextResponse } from 'next/server';
import path from 'path';
import {
  processUploadedFiles,
  cleanupTempDirectory,
  getFileStatistics,
  REACT_FILE_EXTENSIONS,
  STYLE_FILE_EXTENSIONS,
} from '@/lib/ast';

/**
 * POST /api/ingest-code
 * 
 * Accepts uploaded React code files (ZIP or individual files) and processes them.
 * 
 * Request body: multipart/form-data with files
 * 
 * Response:
 * - 200: Success with file list
 * - 400: Bad request (no files, invalid format)
 * - 500: Server error
 */
export async function POST(request: NextRequest) {
  let extractionPath: string | null = null;

  try {
    console.log('\n🚀 [File Upload API] Started file upload request');
    console.log('⏰ Timestamp:', new Date().toISOString());
    
    // Parse the multipart form data
    const formData = await request.formData();
    const files = formData.getAll('files') as File[];

    console.log(`📦 Received ${files.length} file(s)`);
    files.forEach((file, index) => {
      console.log(`  ${index + 1}. ${file.name} (${file.type}, ${file.size} bytes)`);
    });

    // Validate files
    if (!files || files.length === 0) {
      console.error('❌ No files provided');
      return NextResponse.json(
        { error: 'No files provided' },
        { status: 400 }
      );
    }

    // Validate file types
    const allowedExtensions = [
      ...REACT_FILE_EXTENSIONS,
      ...STYLE_FILE_EXTENSIONS,
      '.zip',
    ];
    
    console.log(`\n🔍 Validating file types...`);
    console.log(`✅ Allowed extensions: ${allowedExtensions.join(', ')}`);
    
    const invalidFiles = files.filter((file) => {
      const extension = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();
      const isValid = allowedExtensions.includes(extension);
      if (!isValid) {
        console.log(`  ❌ Invalid file type: ${file.name} (${extension})`);
      }
      return !isValid;
    });

    if (invalidFiles.length > 0) {
      console.error(`❌ Found ${invalidFiles.length} invalid file(s)`);
      return NextResponse.json(
        {
          error: 'Invalid file types detected',
          invalidFiles: invalidFiles.map((f) => f.name),
          allowedExtensions,
        },
        { status: 400 }
      );
    }
    
    console.log('✅ All files have valid types');

    // Process the uploaded files
    console.log('\n📂 Processing uploaded files...');
    const result = await processUploadedFiles(files, {
      extensions: [...REACT_FILE_EXTENSIONS, ...STYLE_FILE_EXTENSIONS],
      includeContent: false, // Don't include content in initial response for performance
    });

    extractionPath = result.extractionPath;
    console.log(`✅ Files extracted to: ${extractionPath}`);
    console.log(`📊 Total files found: ${result.totalFiles}`);

    // Get statistics
    console.log('\n📊 Calculating statistics...');
    const statistics = getFileStatistics(result.files);
    
    console.log('📈 Statistics by extension:');
    Object.entries(statistics.byExtension).forEach(([ext, data]) => {
      console.log(`  ${ext}: ${data.count} files (${(data.size / 1024).toFixed(2)} KB)`);
    });

    // Extract sessionId from extractionPath for easy access
    // extractionPath is like: /path/to/.tmp/session-abc123
    const sessionId = path.basename(result.extractionPath);
    
    // Return the results
    const responseData = {
      success: true,
      data: {
        sessionId: sessionId, // Add sessionId to response
        files: result.files.map((file) => ({
          path: file.relativePath,
          name: file.name,
          extension: file.extension,
          size: file.size,
        })),
        extractionPath: result.extractionPath,
        statistics: {
          totalFiles: statistics.totalFiles,
          totalSize: statistics.totalSize,
          byExtension: statistics.byExtension,
        },
      },
      message: `Successfully processed ${result.totalFiles} file(s)`,
    };
    
    console.log('\n✅ [File Upload API] Success!');
    console.log('📤 Response data:', JSON.stringify(responseData, null, 2));
    console.log('⏱️  Processing complete\n');
    
    return NextResponse.json(responseData, { status: 200 });
  } catch (error) {
    console.error('\n❌ [File Upload API] Error processing uploaded files:');
    console.error(error);

    // Clean up on error
    if (extractionPath) {
      cleanupTempDirectory(extractionPath);
    }

    return NextResponse.json(
      {
        error: 'Failed to process uploaded files',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

/**
 * GET /api/ingest-code
 * 
 * Returns information about the API endpoint
 */
export async function GET() {
  return NextResponse.json({
    endpoint: '/api/ingest-code',
    method: 'POST',
    description: 'Upload and process React code files',
    acceptedFormats: {
      single: 'ZIP file containing React project',
      multiple: 'Individual React files (.ts, .tsx, .js, .jsx, .css, .scss)',
    },
    parameters: {
      files: 'Array of File objects (multipart/form-data)',
    },
    response: {
      success: 'boolean',
      data: {
        files: 'Array of parsed file information',
        extractionPath: 'Temporary directory path',
        statistics: 'File statistics by extension',
      },
    },
    ignorePatterns: [
      'node_modules',
      'dist',
      'build',
      '.next',
      'out',
      'coverage',
      '.git',
    ],
  });
}

