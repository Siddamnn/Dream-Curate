'use client';

import React, { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { VideoEmbedProps } from '../types/components';
import { LoadingIndicator } from './LoadingIndicator';

// Dynamically import the VideoEmbed component with loading state
const VideoEmbed = dynamic(() => import('./VideoEmbed'), {
  loading: () => (
    <div className="aspect-video bg-gray-100 dark:bg-gray-800 rounded-lg flex items-center justify-center">
      <LoadingIndicator
        type="spinner"
        size="medium"
        message="Loading video player..."
      />
    </div>
  ),
  ssr: false // Disable SSR for video embeds to improve initial page load
});

/**
 * Intersection Observer options for lazy loading
 */
const INTERSECTION_OPTIONS: IntersectionObserverInit = {
  root: null,
  rootMargin: '100px', // Start loading 100px before the element comes into view
  threshold: 0.1
};

/**
 * LazyVideoEmbed component that loads VideoEmbed only when it comes into viewport
 * Implements lazy loading using Intersection Observer API
 */
export const LazyVideoEmbed: React.FC<VideoEmbedProps> = (props) => {
  const [isInView, setIsInView] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);

  /**
   * Handle intersection observer callback
   */
  const handleIntersection = useCallback((entries: IntersectionObserverEntry[]) => {
    const [entry] = entries;
    
    if (entry.isIntersecting && !hasLoaded) {
      setIsInView(true);
      setHasLoaded(true);
      
      // Disconnect observer once loaded to prevent unnecessary callbacks
      if (observerRef.current) {
        observerRef.current.disconnect();
        observerRef.current = null;
      }
    }
  }, [hasLoaded]);

  /**
   * Set up intersection observer
   */
  useEffect(() => {
    const container = containerRef.current;
    
    if (!container || hasLoaded) {
      return;
    }

    // Check if Intersection Observer is supported
    if (!('IntersectionObserver' in window)) {
      // Fallback for browsers without Intersection Observer support
      setIsInView(true);
      setHasLoaded(true);
      return;
    }

    // Create and configure intersection observer
    observerRef.current = new IntersectionObserver(handleIntersection, INTERSECTION_OPTIONS);
    observerRef.current.observe(container);

    // Cleanup function
    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
        observerRef.current = null;
      }
    };
  }, [handleIntersection, hasLoaded]);

  /**
   * Cleanup observer on unmount
   */
  useEffect(() => {
    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, []);

  return (
    <div 
      ref={containerRef}
      className={`w-full ${props.className || ''}`}
    >
      {isInView ? (
        <VideoEmbed {...props} />
      ) : (
        <div className="aspect-video bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 
                       rounded-lg flex flex-col items-center justify-center p-6 text-center">
          <div className="text-4xl mb-4" aria-hidden="true">📺</div>
          <h3 className="text-lg font-semibold mb-2 text-gray-700 dark:text-gray-300">
            {props.title}
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
            Duration: {props.duration}
          </p>
          <div className="text-xs text-gray-500 dark:text-gray-500">
            Video will load when scrolled into view
          </div>
        </div>
      )}
    </div>
  );
};

export default LazyVideoEmbed;