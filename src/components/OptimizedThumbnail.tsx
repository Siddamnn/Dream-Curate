'use client';

import React, { useState, useCallback } from 'react';
import Image from 'next/image';
import { Video } from '@/types';

/**
 * Props for OptimizedThumbnail component
 */
interface OptimizedThumbnailProps {
  video: Video;
  priority?: boolean;
  className?: string;
  onClick?: () => void;
  showDuration?: boolean;
  showTitle?: boolean;
  size?: 'small' | 'medium' | 'large';
}

/**
 * Size configurations for different thumbnail sizes
 */
const SIZE_CONFIG = {
  small: {
    width: 160,
    height: 90,
    className: 'w-40 h-[90px]'
  },
  medium: {
    width: 320,
    height: 180,
    className: 'w-80 h-45'
  },
  large: {
    width: 480,
    height: 270,
    className: 'w-full aspect-video'
  }
} as const;

/**
 * OptimizedThumbnail component using Next.js Image for optimized loading
 * Provides responsive images with proper fallbacks and loading states
 */
export const OptimizedThumbnail: React.FC<OptimizedThumbnailProps> = ({
  video,
  priority = false,
  className = '',
  onClick,
  showDuration = true,
  showTitle = true,
  size = 'medium'
}) => {
  const [imageError, setImageError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const sizeConfig = SIZE_CONFIG[size];

  /**
   * Handle image load error
   */
  const handleImageError = useCallback(() => {
    setImageError(true);
    setIsLoading(false);
  }, []);

  /**
   * Handle image load success
   */
  const handleImageLoad = useCallback(() => {
    setIsLoading(false);
  }, []);

  /**
   * Get the best available thumbnail URL
   */
  const getThumbnailUrl = useCallback((video: Video): string => {
    // Prefer high quality, fallback to medium, then default
    if (video.thumbnails.high?.url) {
      return video.thumbnails.high.url;
    }
    if (video.thumbnails.medium?.url) {
      return video.thumbnails.medium.url;
    }
    return video.thumbnails.default?.url || '';
  }, []);

  /**
   * Format duration for display
   */
  const formatDuration = useCallback((duration: string): string => {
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

  const thumbnailUrl = getThumbnailUrl(video);

  if (!thumbnailUrl || imageError) {
    // Fallback UI when image fails to load
    return (
      <div 
        className={`${sizeConfig.className} ${className} bg-gray-200 dark:bg-gray-700 
                   rounded-lg flex flex-col items-center justify-center text-center p-4
                   ${onClick ? 'cursor-pointer hover:bg-gray-300 dark:hover:bg-gray-600' : ''}
                   transition-colors duration-200`}
        onClick={onClick}
        role={onClick ? 'button' : undefined}
        tabIndex={onClick ? 0 : undefined}
        onKeyDown={onClick ? (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onClick();
          }
        } : undefined}
      >
        <div className="text-2xl mb-2" aria-hidden="true">📺</div>
        {showTitle && (
          <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 line-clamp-2">
            {video.title}
          </h4>
        )}
        {showDuration && (
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            {formatDuration(video.duration)}
          </p>
        )}
      </div>
    );
  }

  return (
    <div 
      className={`relative ${sizeConfig.className} ${className} rounded-lg overflow-hidden
                 ${onClick ? 'cursor-pointer' : ''} group`}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick();
        }
      } : undefined}
    >
      {/* Loading state */}
      {isLoading && (
        <div className="absolute inset-0 bg-gray-200 dark:bg-gray-700 animate-pulse rounded-lg" />
      )}

      {/* Optimized Image */}
      <Image
        src={thumbnailUrl}
        alt={`Thumbnail for ${video.title}`}
        width={sizeConfig.width}
        height={sizeConfig.height}
        priority={priority}
        className={`object-cover transition-transform duration-200 
                   ${onClick ? 'group-hover:scale-105' : ''}
                   ${isLoading ? 'opacity-0' : 'opacity-100'}`}
        onLoad={handleImageLoad}
        onError={handleImageError}
        sizes={`(max-width: 768px) 100vw, (max-width: 1200px) 50vw, ${sizeConfig.width}px`}
        placeholder="blur"
        blurDataURL="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAhEAACAQMDBQAAAAAAAAAAAAABAgMABAUGIWGRkqGx0f/EABUBAQEAAAAAAAAAAAAAAAAAAAMF/8QAGhEAAgIDAAAAAAAAAAAAAAAAAAECEgMRkf/aAAwDAQACEQMRAD8AltJagyeH0AthI5xdrLcNM91BF5pX2HaH9bcfaSXWGaRmknyJckliyjqTzSlT54b6bk+h0R//2Q=="
      />

      {/* Duration overlay */}
      {showDuration && (
        <div className="absolute bottom-2 right-2 bg-black bg-opacity-75 text-white text-xs 
                       px-2 py-1 rounded font-medium">
          {formatDuration(video.duration)}
        </div>
      )}

      {/* Title overlay for large thumbnails */}
      {showTitle && size === 'large' && (
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black to-transparent 
                       text-white p-4">
          <h4 className="font-semibold line-clamp-2 text-sm">
            {video.title}
          </h4>
          <p className="text-xs opacity-75 mt-1">
            {video.channelTitle}
          </p>
        </div>
      )}

      {/* Hover overlay for interactive thumbnails */}
      {onClick && (
        <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 
                       transition-all duration-200 flex items-center justify-center">
          <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-200
                         bg-white bg-opacity-90 rounded-full p-3">
            <svg className="w-6 h-6 text-gray-800" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
            </svg>
          </div>
        </div>
      )}
    </div>
  );
};

export default OptimizedThumbnail;