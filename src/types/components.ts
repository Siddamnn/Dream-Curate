import { Video, CategorizedVideos } from './video';

/**
 * Props for the SearchInterface component
 */
export interface SearchInterfaceProps {
  onSearch: (query: string) => void;
  isLoading: boolean;
  error?: string;
  initialQuery?: string;
  searchHistory?: string[];
  onSelectHistory?: (query: string) => void;
  compact?: boolean;
}

/**
 * Props for the VideoEmbed component
 */
export interface VideoEmbedProps {
  videoId: string;
  title: string;
  duration: string;
  onLoadError?: () => void;
  className?: string;
}

/**
 * Props for the ResultsDisplay component
 */
export interface ResultsDisplayProps {
  categorizedVideos: CategorizedVideos;
  isLoading: boolean;
  query?: string;
}

/**
 * Props for individual category section in results
 */
export interface CategorySectionProps {
  title: string;
  video: Video | null;
  isLoading: boolean;
  placeholder?: string;
}

/**
 * Application state interface for main page
 */
export interface AppState {
  query: string;
  isLoading: boolean;
  error: string | null;
  results: CategorizedVideos | null;
  searchHistory: string[];
}

/**
 * Search form data interface
 */
export interface SearchFormData {
  query: string;
}

/**
 * Loading state types for different operations
 */
export type LoadingState = 'idle' | 'searching' | 'categorizing' | 'error';

/**
 * Error types that can occur in the application
 */
export interface AppError {
  type: 'api' | 'network' | 'validation' | 'unknown';
  message: string;
  details?: string;
  retryable: boolean;
  code?: string;
  timestamp?: Date;
}

/**
 * Enhanced error state for better user feedback
 */
export interface ErrorState {
  hasError: boolean;
  error: AppError | null;
  retryCount: number;
  lastRetryAt?: Date;
}

/**
 * Loading states for different operations with progress tracking
 */
export interface LoadingStates {
  searching: boolean;
  categorizing: boolean;
  retrying: boolean;
  loadingVideos: { [videoId: string]: boolean };
}

/**
 * User feedback message types
 */
export type FeedbackType = 'success' | 'error' | 'warning' | 'info';

/**
 * User feedback message interface
 */
export interface FeedbackMessage {
  id: string;
  type: FeedbackType;
  title: string;
  message: string;
  dismissible: boolean;
  autoHide?: boolean;
  duration?: number;
  actions?: Array<{
    label: string;
    action: () => void;
    primary?: boolean;
  }>;
}