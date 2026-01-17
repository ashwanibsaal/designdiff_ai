# File Ingest API Documentation

Complete documentation for the file upload and ingestion API.

## Overview

The `/api/ingest-code` endpoint allows you to upload React code files for processing and analysis. It supports both ZIP archives and individual files.

## Quick Start

```bash
# Test the API
curl -X POST http://localhost:3000/api/ingest-code \
  -F "files=@/path/to/project.zip"
```

Or visit [http://localhost:3000/upload](http://localhost:3000/upload) for a web interface.

## API Endpoints

### POST `/api/ingest-code`

Upload and process files.

**Request:**
- Method: `POST`
- Content-Type: `multipart/form-data`
- Body: `files` - Array of File objects

**Supported Files:**
- `.zip` - ZIP archives
- `.ts`, `.tsx` - TypeScript/React
- `.js`, `.jsx` - JavaScript/React
- `.css`, `.scss`, `.sass`, `.less` - Stylesheets

**Response (200):**
```json
{
  "success": true,
  "data": {
    "files": [...],
    "extractionPath": "/tmp/designdiff-...",
    "statistics": {
      "totalFiles": 10,
      "totalSize": 15360,
      "byExtension": {...}
    }
  },
  "message": "Successfully processed 10 file(s)"
}
```

### GET `/api/ingest-code`

Get endpoint information.

### GET `/api/ingest-code/[sessionId]?file=path`

Retrieve specific file content from a session.

### DELETE `/api/ingest-code/[sessionId]`

Clean up session files.

## Features

✅ **ZIP Extraction** - Automatic extraction of ZIP archives  
✅ **Multi-file Upload** - Upload multiple files simultaneously  
✅ **Smart Filtering** - Ignores node_modules, build artifacts  
✅ **Type Validation** - Only accepts allowed file types  
✅ **Statistics** - Detailed file statistics by extension  
✅ **Temporary Storage** - Secure temporary file storage  
✅ **Automatic Cleanup** - Scheduled cleanup of temp files  

## Ignored Patterns

Files/directories automatically ignored:
- `node_modules/`
- `dist/`, `build/`, `out/`
- `.next/`, `.cache/`
- `coverage/`, `tmp/`, `temp/`
- `.git/`, `.DS_Store`
- Lock files (`package-lock.json`, etc.)

## Usage Examples

### JavaScript/TypeScript

```typescript
async function uploadFiles(files: File[]) {
  const formData = new FormData();
  files.forEach(file => formData.append('files', file));

  const response = await fetch('/api/ingest-code', {
    method: 'POST',
    body: formData,
  });

  return response.json();
}
```

### React Component

```tsx
'use client';

import { useState } from 'react';

export default function FileUploader() {
  const [files, setFiles] = useState<File[]>([]);

  const handleUpload = async () => {
    const formData = new FormData();
    files.forEach(f => formData.append('files', f));
    
    const res = await fetch('/api/ingest-code', {
      method: 'POST',
      body: formData,
    });
    
    const data = await res.json();
    console.log(data);
  };

  return (
    <div>
      <input
        type="file"
        multiple
        onChange={(e) => setFiles(Array.from(e.target.files || []))}
      />
      <button onClick={handleUpload}>Upload</button>
    </div>
  );
}
```

### cURL

```bash
# Upload ZIP
curl -X POST http://localhost:3000/api/ingest-code \
  -F "files=@project.zip"

# Upload multiple files
curl -X POST http://localhost:3000/api/ingest-code \
  -F "files=@src/App.tsx" \
  -F "files=@src/index.css"

# Get file content
curl "http://localhost:3000/api/ingest-code/SESSION_ID?file=src/App.tsx"

# Cleanup
curl -X DELETE http://localhost:3000/api/ingest-code/SESSION_ID
```

### Python

```python
import requests

files = {'files': open('project.zip', 'rb')}
response = requests.post('http://localhost:3000/api/ingest-code', files=files)
print(response.json())
```

## Web Interface

Visit [http://localhost:3000/upload](http://localhost:3000/upload) for a user-friendly web interface to:
- Upload files via drag-and-drop or file picker
- View upload statistics
- See processed files list
- Monitor file counts by extension

## Integration with Other Modules

### AST Module

```typescript
import { processUploadedFiles } from '@/lib/ast';

// Process files programmatically
const result = await processUploadedFiles(files, {
  extensions: ['.tsx', '.ts'],
  ignorePatterns: ['node_modules'],
  includeContent: true,
});
```

### Cleanup Management

```typescript
import { cleanupManager } from '@/lib/ast';

// Schedule automatic cleanup (1 hour)
cleanupManager.scheduleCleanup(extractPath, 60 * 60 * 1000);

// Or cleanup immediately
cleanupManager.cleanupNow(extractPath);
```

## Error Handling

```typescript
try {
  const response = await fetch('/api/ingest-code', {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const error = await response.json();
    console.error('Upload failed:', error.error, error.details);
    return;
  }

  const result = await response.json();
  console.log('Success:', result);
} catch (error) {
  console.error('Network error:', error);
}
```

## Security Considerations

1. **File Type Validation** - Only allowed extensions are processed
2. **Path Traversal Protection** - All paths are normalized and validated
3. **Size Limits** - 10MB default per file
4. **Temporary Storage** - Files stored in isolated temp directories
5. **Automatic Cleanup** - Scheduled cleanup prevents disk space issues
6. **Session Isolation** - Each upload gets a unique session ID

## Performance Tips

1. **Large Files** - For files >10MB, increase the limit in `next.config.ts`
2. **Many Files** - Consider uploading as ZIP for faster transfer
3. **Content Loading** - Set `includeContent: false` initially, load on-demand
4. **Cleanup** - Always cleanup sessions when done to free disk space

## Configuration

### Next.js Config

```typescript
// next.config.ts
const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      bodySizeLimit: '10mb', // Increase if needed
    },
  },
};
```

### Environment Variables

```bash
# .env.local
MAX_FILE_SIZE=10485760  # 10MB in bytes
CLEANUP_TTL=3600000     # 1 hour in milliseconds
```

## Troubleshooting

### No files uploaded
- Check FormData field name is `files`
- Ensure files array is not empty
- Verify file inputs are properly bound

### Invalid file type error
- Check file extensions match allowed list
- ZIP files must have `.zip` extension
- Case-sensitive extension matching

### File too large
- Increase `bodySizeLimit` in Next.js config
- Split large files into smaller chunks
- Use compression before upload

### Extraction failed
- Ensure ZIP is valid and not corrupted
- Check ZIP contains supported file types
- Verify ZIP isn't password protected

## Monitoring

The API logs to console:
- Upload attempts
- Processing errors
- Cleanup operations
- File statistics

## Next Steps

1. **Parse Files** - Use the AST module to parse React components
2. **Analyze Code** - Extract component structure and props
3. **Generate Diffs** - Compare with Figma designs
4. **AI Analysis** - Send to AI for insights

## Additional Resources

- [AST Module Documentation](../lib/ast/README.md)
- [API Route Documentation](./app/api/ingest-code/README.md)
- [Next.js File Upload Guide](https://nextjs.org/docs/app/building-your-application/routing/route-handlers)

## Support

For issues or questions:
1. Check the troubleshooting section above
2. Review the logs in the terminal
3. Verify file formats and sizes
4. Test with the web interface at `/upload`

