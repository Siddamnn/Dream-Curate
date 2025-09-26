'use client';

import React, { useState, useCallback, useEffect } from 'react';
import { SearchInterfaceProps } from '@/types/components';
import { parseValidationError } from '@/utils/error-handler';
import { LoadingIndicator } from './LoadingIndicator';

/**
 * SearchInterface component provides a clean, minimalistic search interface
 * with input validation, loading states, and debounced search functionality
 */
const SearchInterface: React.FC<SearchInterfaceProps> = ({
  onSearch,
  isLoading,
  error,
  initialQuery = '',
  searchHistory = [],
  onSelectHistory,
  compact = false
}) => {
  const [query, setQuery] = useState(initialQuery);
  const [validationError, setValidationError] = useState<string>('');
  const [isValidating, setIsValidating] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(-1);

  /**
   * Validates the search query using enhanced error handling
   */
  const validateQuery = useCallback((searchQuery: string): boolean => {
    setIsValidating(true);
    
    const validationResult = parseValidationError('query', searchQuery);
    
    if (validationResult) {
      setValidationError(validationResult.message);
      setIsValidating(false);
      return false;
    }
    
    setValidationError('');
    setIsValidating(false);
    return true;
  }, []);

  /**
   * Handles form submission
   */
  const handleSubmit = useCallback((e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    
    if (isLoading) return;
    
    const trimmedQuery = query.trim();
    
    if (validateQuery(trimmedQuery)) {
      onSearch(trimmedQuery);
      setShowDropdown(false);
    }
  }, [query, isLoading, validateQuery, onSearch]);

  /**
   * Handles input changes
   */
  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const newQuery = e.target.value;
    setQuery(newQuery);
    
    // Show dropdown when typing and there's history
    if (newQuery.length > 0 && searchHistory.length > 0) {
      setShowDropdown(true);
      setFocusedIndex(-1);
    } else {
      setShowDropdown(false);
    }
    
    // Clear validation error immediately when user starts typing
    if (validationError && newQuery.trim()) {
      setValidationError('');
    }
  }, [validationError, searchHistory.length]);

  /**
   * Handle input focus
   */
  const handleInputFocus = useCallback(() => {
    if (query.length > 0 && searchHistory.length > 0) {
      setShowDropdown(true);
    }
  }, [query.length, searchHistory.length]);

  /**
   * Handle input blur
   */
  const handleInputBlur = useCallback(() => {
    // Delay hiding dropdown to allow clicks on dropdown items
    setTimeout(() => setShowDropdown(false), 150);
  }, []);

  /**
   * Handle history item selection
   */
  const handleHistorySelect = useCallback((historyQuery: string) => {
    setQuery(historyQuery);
    setShowDropdown(false);
    if (onSelectHistory) {
      onSelectHistory(historyQuery);
    }
  }, [onSelectHistory]);

  // Update query when initialQuery changes
  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  /**
   * Handle keyboard shortcuts and navigation
   */
  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    if (showDropdown && searchHistory.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setFocusedIndex(prev => Math.min(prev + 1, searchHistory.length - 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setFocusedIndex(prev => Math.max(prev - 1, -1));
      } else if (e.key === 'Enter' && focusedIndex >= 0) {
        e.preventDefault();
        handleHistorySelect(searchHistory[focusedIndex]);
        return;
      }
    }
    
    // Allow Escape to clear the input and hide dropdown
    if (e.key === 'Escape') {
      setQuery('');
      setValidationError('');
      setShowDropdown(false);
      e.currentTarget.blur();
    }
  }, [showDropdown, searchHistory, focusedIndex, handleHistorySelect]);

  // Filter search history based on current query
  const filteredHistory = searchHistory.filter(item => 
    item.toLowerCase().includes(query.toLowerCase()) && item.toLowerCase() !== query.toLowerCase()
  ).slice(0, 5);

  return (
    <div className={`w-full ${compact ? 'max-w-xl' : 'max-w-2xl'} mx-auto`}>
      <form onSubmit={handleSubmit} className="relative" role="search">
        {/* Search Input Container */}
        <div className="relative">
          <div className={`flex items-center ${compact ? 'bg-white dark:bg-gray-800 rounded-full shadow-lg border border-gray-200 dark:border-gray-600' : 'bg-white dark:bg-gray-800 rounded-full shadow-lg border border-gray-200 dark:border-gray-600 hover:shadow-xl transition-shadow duration-200'}`}>
            <label htmlFor="search-input" className="sr-only">
              Search for educational topics
            </label>
            <input
              id="search-input"
              type="text"
              value={query}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              onFocus={handleInputFocus}
              onBlur={handleInputBlur}
              placeholder="Search for educational topics..."
              disabled={isLoading}
              className={`
                flex-1 px-4 sm:px-6 py-3 sm:py-4 text-base sm:text-lg bg-transparent rounded-l-full
                text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400
                focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed
                ${compact ? 'text-sm py-2 px-4' : ''}
              `}
              aria-label="Search for educational topics"
              aria-describedby={validationError || error ? 'search-error' : 'search-help'}
              autoComplete="off"
              spellCheck="false"
            />
            
            {/* Search Button - Inline */}
            <button
              type="submit"
              disabled={isLoading || !!validationError || !query.trim()}
              className={`
                px-4 sm:px-6 py-3 sm:py-4 rounded-r-full transition-all duration-200
                focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 
                focus:ring-offset-transparent
                ${compact ? 'px-3 py-2' : ''}
                ${isLoading || !!validationError || !query.trim()
                  ? 'opacity-50 cursor-not-allowed text-gray-400 dark:text-gray-500'
                  : 'text-green-600 hover:text-green-700 hover:bg-green-50 dark:hover:bg-green-900/20'
                }
              `}
              aria-label={isLoading ? 'Searching...' : 'Search for videos'}
            >
              {isLoading ? (
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-green-500" aria-hidden="true"></div>
              ) : (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              )}
            </button>
          </div>

          {/* Google-style Dropdown for Search History */}
          {showDropdown && filteredHistory.length > 0 && (
            <div className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-600 z-50 max-h-60 overflow-y-auto">
              {filteredHistory.map((historyQuery, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => handleHistorySelect(historyQuery)}
                  className={`
                    w-full text-left px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700 
                    transition-colors duration-150 flex items-center gap-3
                    ${index === focusedIndex ? 'bg-gray-50 dark:bg-gray-700' : ''}
                    ${index === 0 ? 'rounded-t-lg' : ''}
                    ${index === filteredHistory.length - 1 ? 'rounded-b-lg' : ''}
                  `}
                >
                  <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span className="text-gray-700 dark:text-gray-200">{historyQuery}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Enhanced Error Messages */}
        {(validationError || error) && (
          <div 
            id="search-error"
            className="mt-3 p-3 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800"
            role="alert"
            aria-live="polite"
          >
            <div className="flex items-start gap-2">
              <span className="text-red-500 flex-shrink-0 mt-0.5" aria-hidden="true">
                ⚠️
              </span>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm text-red-800 dark:text-red-200">
                  {validationError ? 'Input Validation' : 'Search Error'}
                </p>
                <p className="mt-1 text-xs text-red-700 dark:text-red-300 break-words">
                  {validationError || error}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Validation Loading Indicator */}
        {isValidating && (
          <div className="mt-2">
            <LoadingIndicator
              type="dots"
              size="small"
              message="Validating input..."
              className="py-1"
            />
          </div>
        )}
      </form>

      {/* Search Tips - Only show on homepage */}
      {!compact && !isLoading && !query && (
        <div id="search-help" className="mt-6 text-center">
          <div className="flex justify-center gap-4 text-sm text-gray-600 dark:text-gray-400">
            <button
              type="button"
              onClick={() => handleHistorySelect('machine learning')}
              className="hover:underline"
            >
              Machine Learning
            </button>
            <button
              type="button"
              onClick={() => handleHistorySelect('web development')}
              className="hover:underline"
            >
              Web Development
            </button>
            <button
              type="button"
              onClick={() => handleHistorySelect('data science')}
              className="hover:underline"
            >
              Data Science
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default SearchInterface;