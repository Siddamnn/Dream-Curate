'use client';

import React from 'react';

/**
 * Props for the LoadingIndicator component
 */
interface LoadingIndicatorProps {
  type?: 'spinner' | 'dots' | 'pulse' | 'skeleton';
  size?: 'small' | 'medium' | 'large';
  message?: string;
  progress?: number; // 0-100 for progress bar
  className?: string;
  fullScreen?: boolean;
  overlay?: boolean;
}

/**
 * Comprehensive loading indicator component with multiple styles and states
 */
export const LoadingIndicator: React.FC<LoadingIndicatorProps> = ({
  type = 'spinner',
  size = 'medium',
  message,
  progress,
  className = '',
  fullScreen = false,
  overlay = false
}) => {
  const getSizeClasses = (indicatorType: string, indicatorSize: string): string => {
    const sizeMap = {
      spinner: {
        small: 'w-4 h-4 border-2',
        medium: 'w-8 h-8 border-2',
        large: 'w-12 h-12 border-3'
      },
      dots: {
        small: 'gap-1',
        medium: 'gap-2',
        large: 'gap-3'
      },
      pulse: {
        small: 'w-8 h-8',
        medium: 'w-12 h-12',
        large: 'w-16 h-16'
      }
    };

    return sizeMap[indicatorType as keyof typeof sizeMap]?.[indicatorSize as keyof typeof sizeMap.spinner] || '';
  };

  const renderSpinner = () => (
    <div
      className={`
        loading-spinner
        ${getSizeClasses('spinner', size)}
        border-gray-200 border-t-blue-600 rounded-full animate-spin
      `}
      role="status"
      aria-label={message || 'Loading'}
    />
  );

  const renderDots = () => (
    <div className={`loading-dots flex ${getSizeClasses('dots', size)}`} role="status" aria-label={message || 'Loading'}>
      {[0, 1, 2].map((index) => (
        <div
          key={index}
          className={`
            loading-dot
            ${size === 'small' ? 'w-2 h-2' : size === 'large' ? 'w-4 h-4' : 'w-3 h-3'}
            bg-blue-600 rounded-full animate-bounce
          `}
          style={{
            animationDelay: `${index * 0.1}s`,
            animationDuration: '0.6s'
          }}
        />
      ))}
    </div>
  );

  const renderPulse = () => (
    <div
      className={`
        loading-pulse
        ${getSizeClasses('pulse', size)}
        bg-blue-600 rounded-full animate-pulse
      `}
      role="status"
      aria-label={message || 'Loading'}
    />
  );

  const renderSkeleton = () => (
    <div className="loading-skeleton space-y-3" role="status" aria-label={message || 'Loading content'}>
      <div className="skeleton-line h-4 bg-gray-200 rounded animate-pulse"></div>
      <div className="skeleton-line h-4 bg-gray-200 rounded animate-pulse w-3/4"></div>
      <div className="skeleton-line h-4 bg-gray-200 rounded animate-pulse w-1/2"></div>
    </div>
  );

  const renderProgressBar = () => (
    <div className="loading-progress w-full bg-gray-200 rounded-full h-2" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
      <div
        className="loading-progress-bar bg-blue-600 h-2 rounded-full transition-all duration-300 ease-out"
        style={{ width: `${Math.min(100, Math.max(0, progress || 0))}%` }}
      />
    </div>
  );

  const renderIndicator = () => {
    switch (type) {
      case 'dots':
        return renderDots();
      case 'pulse':
        return renderPulse();
      case 'skeleton':
        return renderSkeleton();
      default:
        return renderSpinner();
    }
  };

  const content = (
    <div
      className={`
        loading-container
        ${fullScreen ? 'loading-fullscreen' : ''}
        ${overlay ? 'loading-overlay' : ''}
        ${className}
      `}
    >
      <div className="loading-content">
        {renderIndicator()}
        
        {progress !== undefined && type !== 'skeleton' && (
          <div className="loading-progress-container mt-4 w-full max-w-xs">
            {renderProgressBar()}
            <div className="loading-progress-text text-sm text-gray-600 mt-1 text-center">
              {Math.round(progress)}%
            </div>
          </div>
        )}
        
        {message && (
          <div className="loading-message mt-3 text-center">
            <p className={`
              text-gray-600 
              ${size === 'small' ? 'text-sm' : size === 'large' ? 'text-lg' : 'text-base'}
            `}>
              {message}
            </p>
          </div>
        )}
      </div>

      <style jsx>{`
        .loading-container {
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 1rem;
        }
        
        .loading-fullscreen {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background-color: rgba(255, 255, 255, 0.9);
          z-index: 9999;
          backdrop-filter: blur(2px);
        }
        
        .loading-overlay {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background-color: rgba(255, 255, 255, 0.8);
          z-index: 10;
          backdrop-filter: blur(1px);
        }
        
        .loading-content {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
        }
        
        .loading-spinner {
          border-style: solid;
        }
        
        .loading-dots {
          align-items: center;
        }
        
        .loading-skeleton {
          width: 100%;
          max-width: 300px;
        }
        
        .skeleton-line {
          background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
          background-size: 200% 100%;
          animation: shimmer 1.5s infinite;
        }
        
        @keyframes shimmer {
          0% { background-position: -200% 0; }
          100% { background-position: 200% 0; }
        }
        
        /* Accessibility improvements */
        @media (prefers-reduced-motion: reduce) {
          .loading-spinner {
            animation: none;
            border-top-color: #3b82f6;
          }
          
          .loading-dot {
            animation: none;
          }
          
          .loading-pulse {
            animation: none;
          }
          
          .skeleton-line {
            animation: none;
            background: #e0e0e0;
          }
          
          .loading-progress-bar {
            transition: none;
          }
        }
        
        /* High contrast mode */
        @media (prefers-contrast: high) {
          .loading-fullscreen {
            background-color: rgba(255, 255, 255, 0.95);
          }
          
          .loading-overlay {
            background-color: rgba(255, 255, 255, 0.9);
          }
        }
        
        /* Dark mode support */
        @media (prefers-color-scheme: dark) {
          .loading-fullscreen {
            background-color: rgba(0, 0, 0, 0.9);
          }
          
          .loading-overlay {
            background-color: rgba(0, 0, 0, 0.8);
          }
          
          .loading-message p {
            color: #d1d5db;
          }
          
          .loading-progress-text {
            color: #d1d5db;
          }
          
          .skeleton-line {
            background: linear-gradient(90deg, #374151 25%, #4b5563 50%, #374151 75%);
          }
          
          .loading-progress {
            background-color: #374151;
          }
        }
        
        /* Responsive design */
        @media (max-width: 480px) {
          .loading-container {
            padding: 0.75rem;
          }
          
          .loading-message p {
            font-size: 0.875rem;
          }
          
          .loading-progress-container {
            max-width: 250px;
          }
        }
      `}</style>
    </div>
  );

  return content;
};

/**
 * Specialized loading components for common use cases
 */

export const SearchLoadingIndicator: React.FC<{ message?: string }> = ({ 
  message = "Searching for educational videos..." 
}) => (
  <LoadingIndicator
    type="spinner"
    size="medium"
    message={message}
    className="py-8"
  />
);

export const VideoLoadingIndicator: React.FC<{ message?: string }> = ({ 
  message = "Loading video..." 
}) => (
  <LoadingIndicator
    type="pulse"
    size="large"
    message={message}
    overlay
  />
);

export const CategoryLoadingIndicator: React.FC = () => (
  <LoadingIndicator
    type="skeleton"
    className="w-full"
  />
);

export const RetryLoadingIndicator: React.FC<{ attempt: number; maxAttempts: number }> = ({ 
  attempt, 
  maxAttempts 
}) => (
  <LoadingIndicator
    type="dots"
    size="small"
    message={`Retrying... (${attempt}/${maxAttempts})`}
    className="py-4"
  />
);

export default LoadingIndicator;