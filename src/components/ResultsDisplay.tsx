'use client';

import React from 'react';
import { ResultsDisplayProps, CategorySectionProps } from '../types/components';

import LazyVideoEmbed from './LazyVideoEmbed';

/**
 * Individual category section component for displaying a single video category
 */
const CategorySection: React.FC<CategorySectionProps> = ({
  title,
  video,
  isLoading,
  placeholder = "No video found for this duration"
}) => {
  if (isLoading) {
    return (
      <section className="mb-8 sm:mb-10" aria-labelledby={`loading-${title.replace(/\s+/g, '-').toLowerCase()}`}>
        <h3 id={`loading-${title.replace(/\s+/g, '-').toLowerCase()}`} 
            className="text-lg sm:text-xl font-semibold mb-3 sm:mb-4 text-gray-900 dark:text-gray-100 
                      border-b-2 border-green-300 dark:border-green-600 pb-2">
          {title}
        </h3>
        <div className="glass-card overflow-hidden animate-pulse" 
             aria-label="Loading video content">
          <div className="aspect-video bg-gradient-to-r from-green-100 via-green-50 to-green-100 
                         dark:from-green-900 dark:via-green-800 dark:to-green-900 
                         bg-[length:200%_100%] animate-shimmer"></div>
          <div className="p-3 sm:p-4">
            <div className="h-4 sm:h-5 bg-gradient-to-r from-green-100 via-green-50 to-green-100 
                           dark:from-green-900 dark:via-green-800 dark:to-green-900 
                           rounded mb-2 bg-[length:200%_100%] animate-shimmer"></div>
            <div className="h-3 sm:h-4 w-3/5 bg-gradient-to-r from-green-100 via-green-50 to-green-100 
                           dark:from-green-900 dark:via-green-800 dark:to-green-900 
                           rounded bg-[length:200%_100%] animate-shimmer"></div>
          </div>
        </div>

      </section>
    );
  }

  if (!video) {
    return (
      <section className="mb-8 sm:mb-10" aria-labelledby={`empty-${title.replace(/\s+/g, '-').toLowerCase()}`}>
        <h3 id={`empty-${title.replace(/\s+/g, '-').toLowerCase()}`} 
            className="text-lg sm:text-xl font-semibold mb-3 sm:mb-4 text-gray-900 dark:text-gray-100 
                      border-b-2 border-green-300 dark:border-green-600 pb-2">
          {title}
        </h3>
        <div className="aspect-video glass-card border-2 border-dashed 
                       border-green-300 dark:border-green-600 flex items-center 
                       justify-center p-4 sm:p-8 text-center">
          <div className="max-w-sm mx-auto">
            <div className="text-3xl sm:text-4xl mb-3 sm:mb-4 opacity-60" aria-hidden="true">🌿</div>
            <p className="text-sm sm:text-base font-medium text-gray-700 dark:text-gray-300 mb-2">
              {placeholder}
            </p>
            <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
              Try a different search term or check back later.
            </p>
          </div>
        </div>

      </section>
    );
  }

  return (
    <section className="mb-8 sm:mb-10" aria-labelledby={`video-${title.replace(/\s+/g, '-').toLowerCase()}`}>
      <h3 id={`video-${title.replace(/\s+/g, '-').toLowerCase()}`} 
          className="text-lg sm:text-xl font-semibold mb-3 sm:mb-4 text-gray-900 dark:text-gray-100 
                    border-b-2 border-green-300 dark:border-green-600 pb-2">
        {title}
      </h3>
      <div className="w-full">
        <LazyVideoEmbed
          videoId={video.id}
          title={video.title}
          duration={video.duration}
          className="w-full"
        />
      </div>
    </section>
  );
};

/**
 * ResultsDisplay component to show categorized videos in duration-based sections
 * Implements requirements 2.1, 2.2, 2.4, 3.3, 5.1
 */
export const ResultsDisplay: React.FC<ResultsDisplayProps> = ({
  categorizedVideos,
  isLoading,
  query
}) => {
  // Duration category definitions with display names and descriptions
  const categories = [
    {
      key: 'veryLong' as keyof typeof categorizedVideos,
      title: 'Very Long (2+ hours)',
      description: 'In-depth courses and comprehensive tutorials',
      video: categorizedVideos.veryLong,
      placeholder: 'No videos found for 2+ hour duration'
    },
    {
      key: 'long' as keyof typeof categorizedVideos,
      title: 'Long (1-2 hours)',
      description: 'Detailed lectures and extended workshops',
      video: categorizedVideos.long,
      placeholder: 'No videos found for 1-2 hour duration'
    },
    {
      key: 'medium' as keyof typeof categorizedVideos,
      title: 'Medium (30min-1hr)',
      description: 'Standard tutorials and educational content',
      video: categorizedVideos.medium,
      placeholder: 'No videos found for 30min-1hr duration'
    },
    {
      key: 'short' as keyof typeof categorizedVideos,
      title: 'Short (15-30min)',
      description: 'Quick tutorials and focused lessons',
      video: categorizedVideos.short,
      placeholder: 'No videos found for 15-30min duration'
    },
    {
      key: 'veryShort' as keyof typeof categorizedVideos,
      title: 'Very Short (<15min)',
      description: 'Brief explanations and quick tips',
      video: categorizedVideos.veryShort,
      placeholder: 'No videos found for under 15min duration'
    }
  ];

  // Show loading state for initial search
  if (isLoading && !categorizedVideos.veryLong && !categorizedVideos.long && 
      !categorizedVideos.medium && !categorizedVideos.short && !categorizedVideos.veryShort) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8" role="region" aria-live="polite">
        <div className="text-center mb-8 sm:mb-12">
          <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-900 dark:text-gray-100 mb-2 sm:mb-4">
            Searching for educational content...
          </h2>
          <p className="text-base sm:text-lg text-gray-600 dark:text-gray-300 leading-relaxed">
            Finding the best videos for your learning needs
          </p>
        </div>
        
        <div className="space-y-6 sm:space-y-8">
          {categories.map((category) => (
            <CategorySection
              key={category.key}
              title={category.title}
              video={null}
              isLoading={true}
              placeholder={category.placeholder}
            />
          ))}
        </div>

      </div>
    );
  }

  // Check if we have any results at all
  const hasAnyResults = Object.values(categorizedVideos).some(video => video !== null);

  if (!hasAnyResults && !isLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 sm:py-16 text-center" role="region" aria-live="polite">
        <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-6 sm:p-12 border border-gray-200 dark:border-gray-700">
          <div className="text-5xl sm:text-6xl mb-6 opacity-60" aria-hidden="true">🔍</div>
          <h2 className="text-xl sm:text-2xl lg:text-3xl font-semibold text-gray-900 dark:text-gray-100 mb-4">
            No Educational Content Found
          </h2>
          <p className="text-base sm:text-lg text-gray-600 dark:text-gray-300 mb-8 leading-relaxed">
            We couldn&apos;t find any educational videos for &quot;{query}&quot;.
          </p>
          <div className="text-left max-w-md mx-auto">
            <h3 className="text-base sm:text-lg font-semibold text-gray-800 dark:text-gray-200 mb-4">
              Try these suggestions:
            </h3>
            <ul className="space-y-2 text-sm sm:text-base text-gray-600 dark:text-gray-400">
              <li className="flex items-start">
                <span className="text-blue-500 mr-2 flex-shrink-0 mt-1" aria-hidden="true">•</span>
                <span>Use more general search terms</span>
              </li>
              <li className="flex items-start">
                <span className="text-blue-500 mr-2 flex-shrink-0 mt-1" aria-hidden="true">•</span>
                <span>Check your spelling</span>
              </li>
              <li className="flex items-start">
                <span className="text-blue-500 mr-2 flex-shrink-0 mt-1" aria-hidden="true">•</span>
                <span>Try searching for broader topics</span>
              </li>
              <li className="flex items-start">
                <span className="text-blue-500 mr-2 flex-shrink-0 mt-1" aria-hidden="true">•</span>
                <span>Use educational keywords like &quot;tutorial&quot;, &quot;course&quot;, or &quot;lesson&quot;</span>
              </li>
            </ul>
          </div>
        </div>

      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8" role="region" aria-live="polite">
      <header className="text-center mb-8 sm:mb-12 pb-6 sm:pb-8 border-b border-gray-200 dark:border-gray-700">
        <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-900 dark:text-gray-100 
                      mb-2 sm:mb-4 leading-tight">
          Educational Content for &quot;{query}&quot;
        </h2>
        <p className="text-base sm:text-lg text-gray-600 dark:text-gray-300 leading-relaxed max-w-3xl mx-auto">
          Videos organized by duration to match your available learning time
        </p>
      </header>
      
      <div className="space-y-6 sm:space-y-8">
        {categories.map((category) => (
          <CategorySection
            key={category.key}
            title={category.title}
            video={category.video}
            isLoading={isLoading}
            placeholder={category.placeholder}
          />
        ))}
      </div>

    </div>
  );
};

export default ResultsDisplay;