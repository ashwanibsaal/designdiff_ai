import { NextRequest, NextResponse } from 'next/server';
import { readFileContent } from '@/lib/ast';
import fs from 'fs';
import path from 'path';

/**
 * GET /api/ingest-code/[sessionId]?file=path/to/file.tsx
 * 
 * Retrieves the content of a specific file from a previous upload session
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  const { sessionId } = await params;
  try {
    const searchParams = request.nextUrl.searchParams;
    const filePath = searchParams.get('file');

    if (!filePath) {
      return NextResponse.json(
        { error: 'File path is required' },
        { status: 400 }
      );
    }

    // Construct the full path
    // In production, you'd want to validate sessionId and store session info in a database
    const tempDir = path.join(process.cwd(), '.tmp', sessionId);
    const fullPath = path.join(tempDir, filePath);

    // Security check: ensure the path is within the temp directory
    const normalizedPath = path.normalize(fullPath);
    const normalizedTempDir = path.normalize(tempDir);
    
    if (!normalizedPath.startsWith(normalizedTempDir)) {
      return NextResponse.json(
        { error: 'Invalid file path' },
        { status: 403 }
      );
    }

    // Check if file exists
    if (!fs.existsSync(fullPath)) {
      return NextResponse.json(
        { error: 'File not found' },
        { status: 404 }
      );
    }

    // Read and return file content
    const content = readFileContent(fullPath);

    return NextResponse.json({
      success: true,
      data: {
        path: filePath,
        content,
        size: Buffer.byteLength(content, 'utf-8'),
      },
    });
  } catch (error) {
    console.error('Error reading file:', error);

    return NextResponse.json(
      {
        error: 'Failed to read file',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/ingest-code/[sessionId]
 * 
 * Cleans up the temporary files for a session
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  try {
    const { sessionId } = await params;
    const tempDir = path.join(process.cwd(), '.tmp', sessionId);

    if (fs.existsSync(tempDir)) {
      fs.rmSync(tempDir, { recursive: true, force: true });
      
      return NextResponse.json({
        success: true,
        message: `Session ${sessionId} cleaned up successfully`,
      });
    }

    return NextResponse.json(
      { error: 'Session not found' },
      { status: 404 }
    );
  } catch (error) {
    console.error('Error cleaning up session:', error);

    return NextResponse.json(
      {
        error: 'Failed to cleanup session',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

