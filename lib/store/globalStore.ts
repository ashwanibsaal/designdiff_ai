import { create } from 'zustand';

/**
 * Comparison Results Data Structure
 * Contains the full comparison report from the API
 * 
 * This matches the response structure from /api/compare
 */
interface ComparisonResults {
  success: boolean;
  summary: {
    totalFigmaComponents: number;
    totalReactComponents: number;
    matches: number;
    partialMismatches: number;
    missingInCode: number;
    extraInCode: number;
    overallScore: number;
    avgConfidence: number;
    matchRate: number;
  };
  components: Array<{
    figmaName?: string;
    reactName?: string;
    classification: 'match' | 'partial_mismatch' | 'missing_in_code' | 'extra_in_code';
    confidence: number;
    severity: 'none' | 'low' | 'medium' | 'high' | 'critical';
    scores?: {
      semantic: number;
      visual: number;
      layout: number;
      text: number;
      overall: number;
    };
    differences: Array<{
      type: string;
      severity: string;
      description: string;
      expected?: string;
      actual?: string;
      suggestion?: string;
    }>;
    summary: string;
    explanation: string[];
    recommendations: string[];
    isUncertain?: boolean;
    aiReasoning?: string[];
  }>;
  criticalIssues?: Array<any>;
  recommendations?: Array<any>;
  overallSummary?: string;
  metadata?: {
    duration: number;
    timestamp: string;
    version: string;
  };
}

/**
 * Upload Session Metadata
 * Contains metadata about the current upload session
 */
interface UploadSession {
  sessionId: string;
  figmaFileName: string;
  reactFileCount: number;
  timestamp: string;
}

/**
 * Global Store State
 */
interface GlobalStore {
  // State
  comparisonResults: ComparisonResults | null;
  uploadSession: UploadSession | null;

  // Actions
  setComparisonResults: (results: ComparisonResults) => void;
  setUploadSession: (session: UploadSession) => void;
  clearComparisonResults: () => void;
  clearUploadSession: () => void;
  clearAll: () => void;
}

/**
 * Global Zustand Store
 * 
 * This store manages global application state that was previously stored in localStorage.
 * State is kept in memory only and will reset on page refresh.
 * 
 * Usage:
 * ```tsx
 * const { comparisonResults, setComparisonResults } = useGlobalStore();
 * ```
 */
export const useGlobalStore = create<GlobalStore>((set) => ({
  // Initial state
  comparisonResults: null,
  uploadSession: null,

  // Actions
  setComparisonResults: (results) => set({ comparisonResults: results }),
  
  setUploadSession: (session) => set({ uploadSession: session }),
  
  clearComparisonResults: () => set({ comparisonResults: null }),
  
  clearUploadSession: () => set({ uploadSession: null }),
  
  clearAll: () => set({ comparisonResults: null, uploadSession: null }),
}));

/**
 * Selectors for optimized component re-renders
 * Use these to subscribe to specific parts of the state
 */
export const selectComparisonResults = (state: GlobalStore) => state.comparisonResults;
export const selectUploadSession = (state: GlobalStore) => state.uploadSession;
export const selectComparisonSummary = (state: GlobalStore) => state.comparisonResults?.summary;
export const selectComparisonComponents = (state: GlobalStore) => state.comparisonResults?.components;

