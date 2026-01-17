'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useGlobalStore } from '@/lib/store/globalStore';

interface UploadResult {
  success: boolean;
  data?: {
    files: Array<{
      path: string;
      name: string;
      extension: string;
      size: number;
    }>;
    extractionPath: string;
    statistics: {
      totalFiles: number;
      totalSize: number;
      byExtension: Record<string, { count: number; size: number }>;
    };
  };
  message?: string;
  error?: string;
}

interface FigmaResult {
  success: boolean;
  data?: {
    summary: {
      fileName: string;
      meaningfulNodes: number;
      uniqueColors: number;
    };
    fingerprints?: any[];
  };
  error?: string;
}

interface ComparisonResult {
  reactFingerprints: any[];
  figmaFingerprints: any[];
  comparisons: Array<{
    reactComponent: string;
    figmaNode: string;
    similarity: number;
    visualSimilarity: number;
    semanticSimilarity: number;
  }>;
}

export default function UploadPage() {
  const router = useRouter();
  const { setComparisonResults, setUploadSession } = useGlobalStore();
  const [files, setFiles] = useState<FileList | null>(null);
  const [figmaUrl, setFigmaUrl] = useState('');
  const [uploadResult, setUploadResult] = useState<UploadResult | null>(null);
  const [figmaResult, setFigmaResult] = useState<FigmaResult | null>(null);
  const [comparisonResult, setComparisonResult] = useState<ComparisonResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [currentStep, setCurrentStep] = useState<'upload' | 'processing' | 'results'>('upload');
  const [processingStatus, setProcessingStatus] = useState<string>('Initializing...');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFiles(e.target.files);
    setError(null);
  };

  const handleSubmit = async () => {
    if (!files || files.length === 0) {
      setError('Please select React component files to upload');
      return;
    }

    if (!figmaUrl.trim()) {
      setError('Please enter a Figma URL');
      return;
    }

    setLoading(true);
    setError(null);
    setCurrentStep('processing');

    try {
      // Step 1: Upload React files
      setProcessingStatus('Uploading React files...');
      console.log('Step 1: Uploading React files...');
      const formData = new FormData();
      Array.from(files).forEach((file) => {
        formData.append('files', file);
      });

      const uploadResponse = await fetch('/api/ingest-code', {
        method: 'POST',
        body: formData,
      });

      const uploadData = await uploadResponse.json();

      if (!uploadResponse.ok) {
        throw new Error(uploadData.error || 'Upload failed');
      }

      setUploadResult(uploadData);
      console.log('✓ React files uploaded:', uploadData.data.extractionPath);

      // Step 2: Fetch Figma design
      setProcessingStatus('Fetching Figma design...');
      console.log('Step 2: Fetching Figma design...');
      const figmaResponse = await fetch('/api/figma-ingest', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          figmaUrl: figmaUrl.trim(),
          generateFingerprints: true,
        }),
      });

      const figmaData = await figmaResponse.json();

      if (!figmaResponse.ok) {
        throw new Error(figmaData.error || 'Figma import failed');
      }

      setFigmaResult(figmaData);
      console.log('✓ Figma design imported:', figmaData.data.summary.fileName);

      // Step 3: Render React components and generate fingerprints
      setProcessingStatus('Rendering React components...');
      console.log('Step 3: Rendering React components...');
      console.log('SessionId:', uploadData.data.sessionId);
      console.log('Extraction path:', uploadData.data.extractionPath);
      
      const renderResponse = await fetch('/api/fingerprint', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          // Use the full extractionPath, not just sessionId
          sessionId: uploadData.data.extractionPath,
          generateAll: true, // Generate fingerprints for all components
        }),
      });

      const renderData = await renderResponse.json();

      if (!renderResponse.ok) {
        throw new Error(renderData.error || 'Rendering failed');
      }

      console.log('✓ React components rendered:', renderData.fingerprints?.length || 0, 'fingerprints');

      // Step 4: Compare using /api/compare
      setProcessingStatus('Comparing design with code...');
      console.log('Step 4: Comparing Figma and React components...');
      
      const compareResponse = await fetch('/api/compare', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          figmaComponents: (figmaData.data.fingerprints || []).map((fp: any) => ({
            name: fp.componentName || 'Unnamed',
            fingerprint: fp,
          })),
          reactComponents: (renderData.fingerprints || []).map((fp: any) => ({
            name: fp.componentName || 'Unnamed',
            fingerprint: fp,
          })),
          options: {
            matchThreshold: 0.8,
            minConfidence: 0.4,
            uncertaintyThreshold: 0.6,
            includeMinorIssues: true,
            generateRecommendations: true,
          },
        }),
      });

      const compareData = await compareResponse.json();

      if (!compareResponse.ok) {
        throw new Error(compareData.error || 'Comparison failed');
      }

      console.log('✓ Comparison complete:', compareData);

      // Store comparison results in Zustand store for the results page
      setComparisonResults(compareData);
      setUploadSession({
        sessionId: uploadData.data.sessionId,
        figmaFileName: figmaData.data.summary.fileName,
        reactFileCount: uploadData.data.statistics.totalFiles,
        timestamp: new Date().toISOString(),
      });

      setProcessingStatus('Redirecting to results...');
      console.log('✓ All done! Redirecting to results page...');

      // Redirect to results page
      setTimeout(() => {
        router.push('/results');
      }, 500);

    } catch (err) {
      console.error('Error during processing:', err);
      setError(err instanceof Error ? err.message : 'Unknown error occurred');
      setCurrentStep('upload');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setFiles(null);
    setFigmaUrl('');
    setUploadResult(null);
    setFigmaResult(null);
    setComparisonResult(null);
    setError(null);
    setCurrentStep('upload');
  };

  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-8 px-4">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            Design-Code Comparison
          </h1>
          <p className="text-gray-600">
            Upload your React components and Figma design to compare them
          </p>
        </div>

        {/* Progress Steps */}
        <div className="mb-8">
          <div className="flex items-center justify-center space-x-4">
            <div className={`flex items-center ${currentStep === 'upload' ? 'text-blue-600' : currentStep === 'processing' ? 'text-gray-400' : 'text-green-600'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${currentStep === 'upload' ? 'bg-blue-600 text-white' : currentStep === 'processing' ? 'bg-gray-300' : 'bg-green-600 text-white'}`}>
                {currentStep === 'results' ? '✓' : '1'}
              </div>
              <span className="ml-2 font-medium">Upload</span>
            </div>
            <div className="w-16 h-1 bg-gray-300"></div>
            <div className={`flex items-center ${currentStep === 'processing' ? 'text-blue-600' : currentStep === 'upload' ? 'text-gray-400' : 'text-green-600'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${currentStep === 'processing' ? 'bg-blue-600 text-white' : currentStep === 'upload' ? 'bg-gray-300' : 'bg-green-600 text-white'}`}>
                {currentStep === 'results' ? '✓' : '2'}
              </div>
              <span className="ml-2 font-medium">Processing</span>
            </div>
            <div className="w-16 h-1 bg-gray-300"></div>
            <div className={`flex items-center ${currentStep === 'results' ? 'text-green-600' : 'text-gray-400'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${currentStep === 'results' ? 'bg-green-600 text-white' : 'bg-gray-300'}`}>
                {currentStep === 'results' ? '✓' : '3'}
              </div>
              <span className="ml-2 font-medium">Results</span>
            </div>
          </div>
        </div>

        {/* Upload Form */}
        {currentStep === 'upload' && (
          <div className="bg-white rounded-lg shadow-md p-6 mb-6">
            <div className="space-y-6">
              {/* React Files Upload */}
              <div>
                <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
                  <span className="text-2xl mr-2">📦</span>
                  Step 1: Upload React Components
                </h2>
                <label
                  htmlFor="file-upload"
                  className="block text-sm font-medium text-gray-700 mb-2"
                >
                  Select React files (ZIP or individual files)
                </label>
                <input
                  id="file-upload"
                  type="file"
                  multiple
                  accept=".ts,.tsx,.js,.jsx,.css,.scss,.sass,.less,.zip"
                  onChange={handleFileChange}
                  className="block w-full text-sm text-gray-500 file:mr-4 file:py-3 file:px-6 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
                />
                {files && files.length > 0 && (
                  <p className="mt-2 text-sm text-gray-600">
                    Selected {files.length} file{files.length > 1 ? 's' : ''}
                  </p>
                )}
              </div>

              {/* Figma URL Input */}
              <div>
                <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
                  <span className="text-2xl mr-2">🎨</span>
                  Step 2: Enter Figma Design
                </h2>
                <label htmlFor="figma-url" className="block text-sm font-medium text-gray-700 mb-2">
                  Figma File URL or File Key
                </label>
                <input
                  id="figma-url"
                  type="text"
                  value={figmaUrl}
                  onChange={(e) => setFigmaUrl(e.target.value)}
                  placeholder="https://www.figma.com/file/ABC123/My-Design or ABC123"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <p className="mt-2 text-sm text-gray-500">
                  Paste your Figma file URL or just the file key
                </p>
              </div>

              {/* Error Display */}
              {error && (
                <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                  <p className="text-sm text-red-800">{error}</p>
                </div>
              )}

              {/* Info Box */}
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <h3 className="text-sm font-semibold text-blue-900 mb-2">ℹ️ What happens next:</h3>
                <ul className="text-sm text-blue-800 space-y-1">
                  <li>• Upload and analyze your React components</li>
                  <li>• Fetch and analyze your Figma design</li>
                  <li>• Generate fingerprints for both</li>
                  <li>• Compare visual and semantic similarities</li>
                  <li>• Show matched components and differences</li>
                </ul>
              </div>

              {/* Submit Button */}
              <button
                onClick={handleSubmit}
                disabled={loading}
                className="w-full bg-blue-600 text-white py-4 px-6 rounded-lg font-semibold hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors text-lg"
              >
                {loading ? 'Processing...' : 'Compare Design with Code'}
              </button>
            </div>
          </div>
        )}

        {/* Processing State */}
        {currentStep === 'processing' && (
          <div className="bg-white rounded-lg shadow-md p-12 text-center">
            <div className="flex justify-center mb-6">
              <svg className="animate-spin h-16 w-16 text-blue-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Processing...</h2>
            <p className="text-lg text-gray-600 mb-4">
              {processingStatus}
            </p>
            <div className="mt-6 space-y-2 text-sm text-gray-500">
              <p>⏳ This may take a few moments</p>
              <p>📦 Uploading and analyzing React components</p>
              <p>🎨 Fetching and analyzing Figma design</p>
              <p>📊 Generating fingerprints</p>
              <p>🔍 Comparing visual and semantic features</p>
              <p>✨ Preparing detailed results</p>
            </div>
          </div>
        )}

        {/* Results */}
        {currentStep === 'results' && uploadResult && figmaResult && (
          <div className="space-y-6">
            {/* Success Header */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center mb-4">
                <svg className="w-12 h-12 text-green-500 mr-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <div>
                  <h2 className="text-3xl font-bold text-gray-900">Comparison Complete!</h2>
                  <p className="text-gray-600">Analysis finished successfully</p>
                </div>
              </div>
            </div>

            {/* React Upload Results */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
                <span className="text-2xl mr-2">📦</span>
                React Components Uploaded
              </h3>
              <div className="grid grid-cols-3 gap-4 mb-4">
                <div className="p-4 bg-blue-50 rounded-lg text-center">
                  <div className="text-2xl font-bold text-blue-600">
                    {uploadResult.data?.statistics.totalFiles || 0}
                  </div>
                  <div className="text-sm text-gray-600">Files</div>
                </div>
                <div className="p-4 bg-green-50 rounded-lg text-center">
                  <div className="text-2xl font-bold text-green-600">
                    {formatBytes(uploadResult.data?.statistics.totalSize || 0)}
                  </div>
                  <div className="text-sm text-gray-600">Total Size</div>
                </div>
                <div className="p-4 bg-purple-50 rounded-lg text-center">
                  <div className="text-2xl font-bold text-purple-600">
                    {Object.keys(uploadResult.data?.statistics.byExtension || {}).length}
                  </div>
                  <div className="text-sm text-gray-600">File Types</div>
                </div>
              </div>
            </div>

            {/* Figma Results */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
                <span className="text-2xl mr-2">🎨</span>
                Figma Design Imported
              </h3>
              <div className="grid grid-cols-3 gap-4 mb-4">
                <div className="p-4 bg-purple-50 rounded-lg text-center">
                  <div className="text-2xl font-bold text-purple-600">
                    {figmaResult.data?.summary.meaningfulNodes || 0}
                  </div>
                  <div className="text-sm text-gray-600">Components</div>
                </div>
                <div className="p-4 bg-pink-50 rounded-lg text-center">
                  <div className="text-2xl font-bold text-pink-600">
                    {figmaResult.data?.summary.uniqueColors || 0}
                  </div>
                  <div className="text-sm text-gray-600">Colors</div>
                </div>
                <div className="p-4 bg-indigo-50 rounded-lg text-center">
                  <div className="text-2xl font-bold text-indigo-600">
                    {figmaResult.data?.fingerprints?.length || 0}
                  </div>
                  <div className="text-sm text-gray-600">Fingerprints</div>
                </div>
              </div>
              <p className="text-sm text-gray-600">
                <strong>File:</strong> {figmaResult.data?.summary.fileName}
              </p>
            </div>

            {/* Next Steps */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Next Steps</h3>
              <p className="text-gray-600 mb-4">
                Both your React components and Figma design have been processed and fingerprints have been generated. 
                You can now use the API endpoints to compare specific components.
              </p>
              <div className="space-y-2 text-sm">
                <div className="p-3 bg-gray-50 rounded font-mono">
                  POST /api/render-component - Render React components
                </div>
                <div className="p-3 bg-gray-50 rounded font-mono">
                  POST /api/fingerprint - Generate fingerprints
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-4">
              <button
                onClick={handleReset}
                className="flex-1 bg-blue-600 text-white py-3 px-6 rounded-lg font-medium hover:bg-blue-700 transition-colors"
              >
                Start New Comparison
              </button>
            </div>
          </div>
        )}

        {/* Help Section */}
        <div className="mt-8 p-6 bg-white rounded-lg shadow-md">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Need Help?</h3>
          <div className="space-y-4 text-sm text-gray-700">
            <div>
              <strong className="text-gray-900">What files can I upload?</strong>
              <p>Upload React component files (.tsx, .jsx, .ts, .js) and styles (.css, .scss). You can also upload a ZIP file containing your project.</p>
            </div>
            <div>
              <strong className="text-gray-900">Where do I find my Figma URL?</strong>
              <p>Open your file in Figma and copy the URL from your browser address bar.</p>
            </div>
            <div>
              <strong className="text-gray-900">How is my Figma token used?</strong>
              <p>Your Figma access token is stored securely in environment variables and used server-side only. It&apos;s never exposed to the browser.</p>
            </div>
            <div>
              <strong className="text-gray-900">What happens during comparison?</strong>
              <p>We analyze both your code and design to extract visual features (colors, typography, layout) and semantic features (component roles, interactivity), then generate fingerprints that can be compared.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
