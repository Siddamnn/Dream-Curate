'use client';

import React, { useState, useCallback, useEffect } from 'react';
import { VideoEmbedProps } from '../types/components';
import { LoadingIndicator } from './LoadingIndicator';


/**
 * VideoEmbed component for YouTube iframe integration with privacy-enhanced mode
 * and distraction-free viewing configuration
 */
export const VideoEmbed: React.FC<VideoEmbedProps> = ({
  videoId,
  title,
  duration,
  onLoadError,
  className = ''
}) => {
  const [hasError, setHasError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [errorDetails, setErrorDetails] = useState<string>('');
  const [retryCount, setRetryCount] = useState(0);
  const [, setLoadTimeout] = useState<NodeJS.Timeout | null>(null);

  /**
   * Generate privacy-enhanced YouTube embed URL with distraction-free parameters
   */
  const generateEmbedUrl = useCallback((videoId: string): string => {
    // Use regular YouTube embed for better compatibility
    const baseUrl = 'https://www.youtube.com/embed';
    const params = new URLSearchParams({
      modestbranding: '1',    // Minimal YouTube branding
      rel: '0',               // Don't show related videos at end
      iv_load_policy: '3',    // Hide video annotations
      disablekb: '0',         // Keep keyboard controls enabled
      fs: '1',                // Allow fullscreen
      autoplay: '0',          // Don't autoplay
      controls: '1',          // Show player controls
      cc_load_policy: '0',    // Don't show captions by default
      playsinline: '1',       // Play inline on mobile devices
      origin: window.location.origin // Add origin for better security
    });

    return `${baseUrl}/${videoId}?${params.toString()}`;
  }, []);

  /**
   * Handle iframe load event - use timeout instead of relying on iframe events
   */
  const handleLoad = useCallback(() => {
    // Set a timeout to hide loading state after iframe loads
    setTimeout(() => {
      setIsLoading(false);
    }, 1500); // Give YouTube player time to initialize
  }, []);

  /**
   * Handle iframe error event with detailed error tracking
   */
  const handleError = useCallback((event?: React.SyntheticEvent, details?: string) => {
    setHasError(true);
    setIsLoading(false);
    setErrorDetails(details || 'Video failed to load due to embedding restrictions or network issues.');
    
    onLoadError?.();
    console.warn(`Video embed error for ${videoId}:`, details || 'Unknown error');
  }, [onLoadError, videoId]);

  /**
   * Handle retry attempt with retry count tracking
   */
  const handleRetry = useCallback(() => {
    if (retryCount >= 3) {
      setErrorDetails('Maximum retry attempts reached. Please try watching on YouTube directly.');
      return;
    }
    
    setHasError(false);
    setIsLoading(true);
    setRetryCount(prev => prev + 1);
    setErrorDetails('');
  }, [retryCount]);

  // Enhanced loading timeout with error handling
  useEffect(() => {
    if (!isLoading || hasError) {
      return;
    }
    
    // Set new timeout for this video
    const timer = setTimeout(() => {
      if (isLoading && !hasError) {
        handleError(undefined, 'Video loading timed out. This may be due to slow network or embedding restrictions.');
      }
    }, 8000); // 8 second timeout for better reliability
    
    setLoadTimeout(timer);

    return () => {
      clearTimeout(timer);
      setLoadTimeout(null);
    };
  }, [videoId, isLoading, hasError, handleError]);

  // Reset states when video changes
  useEffect(() => {
    setHasError(false);
    setIsLoading(true);
    setErrorDetails('');
    setRetryCount(0);
  }, [videoId]);

  // Format duration for display
  const formatDuration = useCallback((duration: string): string => {
    // If duration is already formatted (like "PT4M13S"), parse it
    if (duration.startsWith('PT')) {
      const match = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
      if (match) {
        const hours = parseInt(match[1]) || 0;
        const minutes = parseInt(match[2]) || 0;
        const seconds = parseInt(match[3]) || 0;
        
        if (hours > 0) {
          return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        } else {
          return `${minutes}:${seconds.toString().padStart(2, '0')}`;
        }
      }
    }
    return duration;
  }, []);

  /**
   * Generate fallback YouTube link for videos that cannot be embedded
   */
  const generateFallbackUrl = useCallback((videoId: string): string => {
    return `https://www.youtube.com/watch?v=${videoId}`;
  }, []);

  if (hasError) {
    return (
      <div className={`aspect-video glass-card flex items-center justify-center p-4 sm:p-8 text-center ${className}`}>
        <div className="max-w-sm mx-auto">
          <div className="text-3xl sm:text-4xl mb-4" aria-hidden="true">⚠️</div>
          <h3 className="text-base sm:text-lg font-semibold mb-2 text-gray-800 dark:text-gray-200">
            Video Cannot Be Embedded
          </h3>
          <p className="text-sm sm:text-base text-gray-700 dark:text-gray-300 mb-4 leading-relaxed">
            {errorDetails || 'This video cannot be displayed due to embedding restrictions.'}
          </p>
          
          {retryCount > 0 && (
            <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-500 mb-4 italic">
              Retry attempts: {retryCount}/3
            </p>
          )}
          
          <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 justify-center">
            {retryCount < 3 && (
              <button 
                onClick={handleRetry}
                type="button"
                disabled={isLoading}
                className="px-4 py-2 bg-gradient-to-r from-green-600 to-emerald-600 
                          hover:from-green-700 hover:to-emerald-700 disabled:opacity-50
                          text-white rounded-xl font-medium transition-all duration-200
                          focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2
                          focus:ring-offset-transparent disabled:cursor-not-allowed text-sm sm:text-base glass"
                aria-label={isLoading ? 'Retrying video load' : 'Retry loading video'}
              >
                {isLoading ? 'Retrying...' : 'Try Again'}
              </button>
            )}
            <a 
              href={generateFallbackUrl(videoId)}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 
                        text-white rounded-xl font-medium transition-all duration-200 
                        focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 
                        focus:ring-offset-transparent text-sm sm:text-base glass
                        inline-flex items-center justify-center"
              aria-label={`Watch ${title} on YouTube (opens in new tab)`}
            >
              <span>Watch on YouTube</span>
              <svg className="ml-1 w-3 h-3 sm:w-4 sm:h-4" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
                <path fillRule="evenodd" d="M10.293 3.293a1 1 0 011.414 0l6 6a1 1 0 010 1.414l-6 6a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-4.293-4.293a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
            </a>
          </div>
        </div>

      </div>
    );
  }

  return (
    <div className={`relative w-full glass-card overflow-hidden shadow-lg ${className}`}>
      {isLoading && (
        <div className="absolute inset-0 glass bg-opacity-90 dark:bg-opacity-90 
                       flex flex-col items-center justify-center z-10 backdrop-blur-sm" 
             aria-live="polite">
          <LoadingIndicator
            type="spinner"
            size="medium"
            message={retryCount > 0 ? `Loading video... (Attempt ${retryCount + 1})` : "Loading video..."}
          />
        </div>
      )}
      
      <iframe
        src={generateEmbedUrl(videoId)}
        title={title}
        width="100%"
        height="100%"
        frameBorder="0"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowFullScreen
        loading="lazy"
        onLoad={handleLoad}
        onError={(e) => handleError(e, 'Failed to load video iframe')}
        className={`aspect-video w-full transition-opacity duration-300 ${isLoading ? 'opacity-30' : 'opacity-100'}`}
        aria-label={`Video player for ${title}`}
      />
      
      <div className="glass border-t border-green-200 dark:border-green-700 p-3 sm:p-4">
        <h3 className="text-sm sm:text-base font-semibold text-gray-900 dark:text-gray-100 
                      leading-tight mb-2 overflow-hidden"
            style={{
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical'
            }}>
          {title}
        </h3>
        <div className="flex items-center text-xs sm:text-sm text-gray-700 dark:text-gray-300">
          <svg className="w-3 h-3 sm:w-4 sm:h-4 mr-1 flex-shrink-0 text-green-600 dark:text-green-400" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
          </svg>
          <span>Duration: {formatDuration(duration)}</span>
        </div>
      </div>

    </div>
  );
};

export default VideoEmbed;