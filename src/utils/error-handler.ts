import { AppError, FeedbackMessage } from '@/types/components';

/**
 * Enhanced error handling utilities for comprehensive user feedback
 */

/**
 * Error codes for different types of failures
 */
export const ERROR_CODES = {
  // API Errors
  QUOTA_EXCEEDED: 'QUOTA_EXCEEDED',
  RATE_LIMITED: 'RATE_LIMITED',
  INVALID_API_KEY: 'INVALID_API_KEY',
  API_UNAVAILABLE: 'API_UNAVAILABLE',
  
  // Network Errors
  NETWORK_ERROR: 'NETWORK_ERROR',
  TIMEOUT: 'TIMEOUT',
  CONNECTION_FAILED: 'CONNECTION_FAILED',
  
  // Validation Errors
  EMPTY_QUERY: 'EMPTY_QUERY',
  QUERY_TOO_SHORT: 'QUERY_TOO_SHORT',
  QUERY_TOO_LONG: 'QUERY_TOO_LONG',
  INVALID_CHARACTERS: 'INVALID_CHARACTERS',
  
  // Application Errors
  NO_RESULTS: 'NO_RESULTS',
  CATEGORIZATION_FAILED: 'CATEGORIZATION_FAILED',
  VIDEO_EMBED_FAILED: 'VIDEO_EMBED_FAILED',
  STORAGE_ERROR: 'STORAGE_ERROR',
  
  // Unknown
  UNKNOWN: 'UNKNOWN'
} as const;

export type ErrorCode = typeof ERROR_CODES[keyof typeof ERROR_CODES];

/**
 * Create a standardized AppError object
 */
export function createAppError(
  type: AppError['type'],
  message: string,
  code?: ErrorCode,
  details?: string,
  retryable: boolean = false
): AppError {
  return {
    type,
    message,
    details,
    retryable,
    code,
    timestamp: new Date()
  };
}

/**
 * Parse YouTube API errors and create user-friendly AppError objects
 */
interface AxiosError {
  response?: {
    status: number;
    data?: {
      error?: {
        errors?: Array<{ reason: string }>;
      };
    };
  };
  code?: string;
  message?: string;
}

interface NetworkError {
  code?: string;
  message?: string;
}

interface CustomError {
  name?: string;
  message?: string;
  quotaExceeded?: boolean;
  rateLimited?: boolean;
}

export function parseYouTubeAPIError(error: unknown): AppError {
  // Handle YouTube API specific errors
  if (error && typeof error === 'object' && 'response' in error) {
    const axiosError = error as AxiosError;
    if (axiosError.response?.status === 403) {
      const errorData = axiosError.response.data?.error;
    if (errorData?.errors?.[0]?.reason === 'quotaExceeded') {
      return createAppError(
        'api',
        'YouTube API quota exceeded. Please try again later or contact support.',
        ERROR_CODES.QUOTA_EXCEEDED,
        'Daily quota limit has been reached. This typically resets at midnight Pacific Time.',
        false
      );
    }
    
    if (errorData?.errors?.[0]?.reason === 'keyInvalid') {
      return createAppError(
        'api',
        'YouTube API configuration error. Please contact support.',
        ERROR_CODES.INVALID_API_KEY,
        'The YouTube API key is invalid or has been revoked.',
        false
      );
    }
  }
  
    if (axiosError.response?.status === 429) {
      return createAppError(
        'api',
        'Too many requests. Please wait a moment and try again.',
        ERROR_CODES.RATE_LIMITED,
        'Rate limit exceeded. The system will automatically retry in a few seconds.',
        true
      );
    }
    
    if (axiosError.response?.status && axiosError.response.status >= 500) {
      return createAppError(
        'api',
        'YouTube service is temporarily unavailable. Please try again later.',
        ERROR_CODES.API_UNAVAILABLE,
        `YouTube API returned status ${axiosError.response.status}`,
        true
      );
    }
  }
  
  // Handle network errors
  if (error && typeof error === 'object' && 'code' in error) {
    const networkError = error as NetworkError;
    if (networkError.code === 'ECONNABORTED' || networkError.message?.includes('timeout')) {
      return createAppError(
        'network',
        'Request timed out. Please check your internet connection and try again.',
        ERROR_CODES.TIMEOUT,
        'The request took too long to complete.',
        true
      );
    }
    
    if (networkError.code === 'ENOTFOUND' || networkError.code === 'ECONNREFUSED') {
      return createAppError(
        'network',
        'Unable to connect to YouTube. Please check your internet connection.',
        ERROR_CODES.CONNECTION_FAILED,
        'Network connection failed or DNS resolution failed.',
        true
      );
    }
  }
  
  // Handle custom YouTube API errors
  if (error && typeof error === 'object' && 'name' in error) {
    const customError = error as CustomError;
    if (customError.name === 'YouTubeAPIError') {
      if (customError.quotaExceeded) {
        return createAppError(
          'api',
          'YouTube API quota exceeded. Please try again later.',
          ERROR_CODES.QUOTA_EXCEEDED,
          customError.message,
          false
        );
      }
      
      if (customError.rateLimited) {
        return createAppError(
          'api',
          'Rate limit exceeded. Please wait a moment and try again.',
          ERROR_CODES.RATE_LIMITED,
          customError.message,
          true
        );
      }
    }
  }
  
  // Generic error fallback
  const errorMessage = error && typeof error === 'object' && 'message' in error 
    ? (error as { message: string }).message 
    : 'Unknown error';
  
  return createAppError(
    'unknown',
    'An unexpected error occurred. Please try again.',
    ERROR_CODES.UNKNOWN,
    errorMessage,
    true
  );
}

/**
 * Parse validation errors
 */
export function parseValidationError(field: string, value: string): AppError | null {
  const trimmedValue = value.trim();
  
  if (!trimmedValue) {
    return createAppError(
      'validation',
      'Please enter a search term to find educational videos.',
      ERROR_CODES.EMPTY_QUERY,
      'Search query cannot be empty.',
      false
    );
  }
  
  if (trimmedValue.length < 2) {
    return createAppError(
      'validation',
      'Search term must be at least 2 characters long.',
      ERROR_CODES.QUERY_TOO_SHORT,
      `Current length: ${trimmedValue.length} characters.`,
      false
    );
  }
  
  if (trimmedValue.length > 100) {
    return createAppError(
      'validation',
      'Search term is too long. Please use fewer than 100 characters.',
      ERROR_CODES.QUERY_TOO_LONG,
      `Current length: ${trimmedValue.length} characters.`,
      false
    );
  }
  
  // Check for potentially problematic characters
  const invalidChars = /[<>{}[\]\\]/;
  if (invalidChars.test(trimmedValue)) {
    return createAppError(
      'validation',
      'Search term contains invalid characters. Please use only letters, numbers, and common punctuation.',
      ERROR_CODES.INVALID_CHARACTERS,
      'Invalid characters detected in search query.',
      false
    );
  }
  
  return null;
}

/**
 * Create user feedback messages from AppError objects
 */
export function createFeedbackFromError(error: AppError, onRetry?: () => void): FeedbackMessage {
  const baseMessage: FeedbackMessage = {
    id: `error-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    type: 'error',
    title: getErrorTitle(error),
    message: error.message,
    dismissible: true,
    autoHide: false
  };
  
  // Add retry action for retryable errors
  if (error.retryable && onRetry) {
    baseMessage.actions = [
      {
        label: 'Try Again',
        action: onRetry,
        primary: true
      }
    ];
  }
  
  // Auto-hide certain types of errors
  if (error.type === 'validation') {
    baseMessage.autoHide = true;
    baseMessage.duration = 5000;
  }
  
  return baseMessage;
}

/**
 * Get appropriate error title based on error type and code
 */
function getErrorTitle(error: AppError): string {
  switch (error.code) {
    case ERROR_CODES.QUOTA_EXCEEDED:
      return 'API Quota Exceeded';
    case ERROR_CODES.RATE_LIMITED:
      return 'Rate Limit Exceeded';
    case ERROR_CODES.INVALID_API_KEY:
      return 'Configuration Error';
    case ERROR_CODES.API_UNAVAILABLE:
      return 'Service Unavailable';
    case ERROR_CODES.NETWORK_ERROR:
    case ERROR_CODES.TIMEOUT:
    case ERROR_CODES.CONNECTION_FAILED:
      return 'Connection Error';
    case ERROR_CODES.EMPTY_QUERY:
    case ERROR_CODES.QUERY_TOO_SHORT:
    case ERROR_CODES.QUERY_TOO_LONG:
    case ERROR_CODES.INVALID_CHARACTERS:
      return 'Invalid Search';
    case ERROR_CODES.NO_RESULTS:
      return 'No Results Found';
    case ERROR_CODES.CATEGORIZATION_FAILED:
      return 'Processing Error';
    case ERROR_CODES.VIDEO_EMBED_FAILED:
      return 'Video Error';
    case ERROR_CODES.STORAGE_ERROR:
      return 'Storage Error';
    default:
      return 'Error';
  }
}

/**
 * Determine if an error should trigger an automatic retry
 */
export function shouldAutoRetry(error: AppError, retryCount: number): boolean {
  const maxRetries = 3;
  
  if (retryCount >= maxRetries) {
    return false;
  }
  
  // Auto-retry for specific error types
  const autoRetryableCodes = [
    ERROR_CODES.RATE_LIMITED,
    ERROR_CODES.TIMEOUT,
    ERROR_CODES.CONNECTION_FAILED,
    ERROR_CODES.API_UNAVAILABLE
  ];
  
  return error.retryable && !!error.code && autoRetryableCodes.some(code => code === error.code);
}

/**
 * Calculate retry delay with exponential backoff
 */
export function calculateRetryDelay(retryCount: number, baseDelay: number = 1000): number {
  return Math.min(baseDelay * Math.pow(2, retryCount), 10000); // Max 10 seconds
}

/**
 * Create success feedback message
 */
export function createSuccessFeedback(
  title: string,
  message: string,
  autoHide: boolean = true,
  duration: number = 3000
): FeedbackMessage {
  return {
    id: `success-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    type: 'success',
    title,
    message,
    dismissible: true,
    autoHide,
    duration
  };
}

/**
 * Create warning feedback message
 */
export function createWarningFeedback(
  title: string,
  message: string,
  actions?: FeedbackMessage['actions']
): FeedbackMessage {
  return {
    id: `warning-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    type: 'warning',
    title,
    message,
    dismissible: true,
    autoHide: false,
    actions
  };
}

/**
 * Create info feedback message
 */
export function createInfoFeedback(
  title: string,
  message: string,
  autoHide: boolean = true,
  duration: number = 5000
): FeedbackMessage {
  return {
    id: `info-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    type: 'info',
    title,
    message,
    dismissible: true,
    autoHide,
    duration
  };
}