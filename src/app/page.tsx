'use client';

import { useState, useEffect, useCallback } from 'react';
import { SearchInterface, ResultsDisplay } from '@/components';
import { FeedbackNotification } from '@/components/FeedbackNotification';
import { RetryLoadingIndicator } from '@/components/LoadingIndicator';
import { AnimatedBackground } from '@/components/AnimatedBackground';
import { YouTubeAPIService, VideoCategorizer } from '@/services';
import { cacheService } from '@/services/cache.service';

import { CategorizedVideos, FeedbackMessage, ErrorState, LoadingStates } from '@/types';
import { 
  parseYouTubeAPIError, 
  createFeedbackFromError, 
  createSuccessFeedback,
  createWarningFeedback,
  shouldAutoRetry,
  calculateRetryDelay,
  ERROR_CODES
} from '@/utils/error-handler';

const SEARCH_HISTORY_KEY = 'youtube-curator-search-history';
const MAX_SEARCH_HISTORY = 10;

export default function Home() {
  // Keyboard navigation support
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        const searchInput = document.getElementById('search-input');
        if (searchInput) {
          searchInput.focus();
        }
      }
      
      if (event.key === '/' && !event.ctrlKey && !event.metaKey) {
        const activeElement = document.activeElement;
        if (activeElement?.tagName !== 'INPUT' && activeElement?.tagName !== 'TEXTAREA') {
          event.preventDefault();
          const searchInput = document.getElementById('search-input');
          if (searchInput) {
            searchInput.focus();
          }
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);
  const [results, setResults] = useState<CategorizedVideos | null>(null);
  const [searchHistory, setSearchHistory] = useState<string[]>([]);
  const [errorState, setErrorState] = useState<ErrorState>({
    hasError: false,
    error: null,
    retryCount: 0
  });
  const [loadingStates, setLoadingStates] = useState<LoadingStates>({
    searching: false,
    categorizing: false,
    retrying: false,
    loadingVideos: {}
  });
  const [feedbackMessages, setFeedbackMessages] = useState<FeedbackMessage[]>([]);
  const [youtubeService, setYoutubeService] = useState<YouTubeAPIService | null>(null);
  const [videoCategorizer] = useState<VideoCategorizer>(() => new VideoCategorizer());
  const [query, setQuery] = useState<string>('');

  useEffect(() => {
    const apiKey = process.env.NEXT_PUBLIC_YOUTUBE_API_KEY;
    
    if (!apiKey) {
      const configError = {
        hasError: true,
        error: {
          type: 'api' as const,
          message: 'YouTube API key is not configured. Please check your environment variables.',
          code: ERROR_CODES.INVALID_API_KEY,
          retryable: false,
          timestamp: new Date()
        },
        retryCount: 0
      };
      setErrorState(configError);
      addFeedbackMessage(createFeedbackFromError(configError.error));
      return;
    }

    try {
      const service = new YouTubeAPIService({ apiKey });
      setYoutubeService(service);
      setErrorState({ hasError: false, error: null, retryCount: 0 });
    } catch (err) {
      const initError = parseYouTubeAPIError(err);
      setErrorState({
        hasError: true,
        error: initError,
        retryCount: 0
      });
      addFeedbackMessage(createFeedbackFromError(initError));
    }

    // Load search history
    try {
      const stored = localStorage.getItem(SEARCH_HISTORY_KEY);
      if (stored) {
        const history = JSON.parse(stored);
        if (Array.isArray(history)) {
          setSearchHistory(history.slice(0, MAX_SEARCH_HISTORY));
        }
      }
    } catch (err) {
      console.warn('Failed to load search history:', err);
    }
  }, []);



  const saveSearchHistory = useCallback((newHistory: string[]) => {
    try {
      localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(newHistory));
    } catch (err) {
      console.warn('Failed to save search history:', err);
    }
  }, []);

  const addToSearchHistory = useCallback((searchQuery: string) => {
    const trimmedQuery = searchQuery.trim();
    if (!trimmedQuery) return;

    setSearchHistory(prevHistory => {
      const filteredHistory = prevHistory.filter(item => 
        item.toLowerCase() !== trimmedQuery.toLowerCase()
      );
      const newHistory = [trimmedQuery, ...filteredHistory].slice(0, MAX_SEARCH_HISTORY);
      saveSearchHistory(newHistory);
      return newHistory;
    });
  }, [saveSearchHistory]);

  const addFeedbackMessage = useCallback((message: FeedbackMessage) => {
    setFeedbackMessages(prev => [message, ...prev].slice(0, 5));
  }, []);

  const removeFeedbackMessage = useCallback((id: string) => {
    setFeedbackMessages(prev => prev.filter(msg => msg.id !== id));
  }, []);

  const clearErrorState = useCallback(() => {
    setErrorState({ hasError: false, error: null, retryCount: 0 });
  }, []);

  const updateLoadingState = useCallback((updates: Partial<LoadingStates>) => {
    setLoadingStates(prev => ({ ...prev, ...updates }));
  }, []);

  const performSearch = useCallback(async (searchQuery: string, isRetry: boolean = false) => {
    if (!youtubeService) {
      const serviceError = {
        hasError: true,
        error: {
          type: 'api' as const,
          message: 'YouTube API service is not available. Please refresh the page.',
          code: ERROR_CODES.API_UNAVAILABLE,
          retryable: true,
          timestamp: new Date()
        },
        retryCount: 0
      };
      setErrorState(serviceError);
      addFeedbackMessage(createFeedbackFromError(serviceError.error, () => performSearch(searchQuery, true)));
      return;
    }

    if (!searchQuery.trim()) {
      const validationError = {
        hasError: true,
        error: {
          type: 'validation' as const,
          message: 'Please enter a search term.',
          code: ERROR_CODES.EMPTY_QUERY,
          retryable: false,
          timestamp: new Date()
        },
        retryCount: 0
      };
      setErrorState(validationError);
      return;
    }

    if (!isRetry) {
      const cachedResults = cacheService.getSearchResults(searchQuery);
      if (cachedResults) {
        setResults(cachedResults);
        addFeedbackMessage(createSuccessFeedback(
          'Results from Cache',
          `Found cached results for "${searchQuery}"`
        ));
        addToSearchHistory(searchQuery);
        return;
      }
    }

    clearErrorState();
    
    if (isRetry) {
      updateLoadingState({ retrying: true, searching: false });
      setErrorState(prev => ({ ...prev, retryCount: prev.retryCount + 1 }));
    } else {
      updateLoadingState({ searching: true, retrying: false });
      setErrorState({ hasError: false, error: null, retryCount: 0 });
    }

    try {
      if (!isRetry) {
        addToSearchHistory(searchQuery);
      }

      updateLoadingState({ searching: true });
      const videos = await youtubeService.searchVideos(searchQuery);
      
      if (videos.length === 0) {
        addFeedbackMessage(createWarningFeedback(
          'No Results Found',
          `No educational videos found for "${searchQuery}". Try using different keywords.`,
          [{
            label: 'Try Different Search',
            action: () => {
              setQuery('');
              setResults(null);
            }
          }]
        ));
        
        setResults({
          veryLong: null,
          long: null,
          medium: null,
          short: null,
          veryShort: null,
        });
        return;
      }

      updateLoadingState({ categorizing: true, searching: false });
      const categorizedVideos = videoCategorizer.categorizeByDuration(videos);
      
      cacheService.setSearchResults(searchQuery, categorizedVideos);
      setResults(categorizedVideos);
      
      const resultCount = Object.values(categorizedVideos).filter(v => v !== null).length;
      addFeedbackMessage(createSuccessFeedback(
        'Search Complete',
        `Found ${resultCount} educational video${resultCount !== 1 ? 's' : ''} for "${searchQuery}"`
      ));

    } catch (err) {
      const searchError = parseYouTubeAPIError(err);
      const newErrorState = {
        hasError: true,
        error: searchError,
        retryCount: isRetry ? errorState.retryCount + 1 : 0,
        lastRetryAt: isRetry ? new Date() : undefined
      };
      
      setErrorState(newErrorState);
      
      if (shouldAutoRetry(searchError, newErrorState.retryCount)) {
        const retryDelay = calculateRetryDelay(newErrorState.retryCount);
        addFeedbackMessage(createWarningFeedback(
          'Retrying Search',
          `Search failed. Automatically retrying in ${Math.round(retryDelay / 1000)} seconds...`
        ));
        setTimeout(() => performSearch(searchQuery, true), retryDelay);
      } else {
        addFeedbackMessage(createFeedbackFromError(
          searchError,
          () => performSearch(searchQuery, true)
        ));
      }
      
      setResults(null);
    } finally {
      updateLoadingState({ 
        searching: false, 
        categorizing: false, 
        retrying: false 
      });
    }
  }, [youtubeService, videoCategorizer, addToSearchHistory, clearErrorState, updateLoadingState, addFeedbackMessage, errorState.retryCount]);

  const handleManualSearch = useCallback((searchQuery: string) => {
    setQuery(searchQuery);
    performSearch(searchQuery, false);
  }, [performSearch]);

  const handleRetry = useCallback(() => {
    if (query) {
      performSearch(query, true);
    }
  }, [query, performSearch]);

  const clearSearch = useCallback(() => {
    setQuery('');
    setResults(null);
    clearErrorState();
  }, [clearErrorState]);

  return (
    <div className="min-h-screen relative overflow-hidden keyboard-nav">
      {/* Animated Background */}
      <AnimatedBackground />
      
      {/* Skip link for accessibility */}
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      
      {/* Live region for screen readers */}
      <div id="live-region" className="sr-only" aria-live="polite" aria-atomic="true"></div>
      
      <div className="relative z-10 min-h-screen">
        {/* Google-style centered layout when no results */}
        {!results && !loadingStates.searching && !loadingStates.categorizing && !errorState.hasError && (
          <div className="flex flex-col items-center justify-center min-h-screen px-4">
            {/* DreamCurate Logo - Simple and Clean */}
            <header className="text-center mb-8" role="banner">
              <div className="flex items-center justify-center mb-6">
                <div className="text-6xl sm:text-7xl lg:text-8xl mr-4">🌿</div>
                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold bg-gradient-to-r from-green-600 via-green-500 to-emerald-500 bg-clip-text text-transparent leading-tight">
                  DreamCurate
                </h1>
              </div>
            </header>

            {/* Search Interface - Clean and Simple */}
            <div className="w-full max-w-2xl">
              <SearchInterface
                onSearch={handleManualSearch}
                isLoading={loadingStates.searching || loadingStates.categorizing || loadingStates.retrying}
                error={errorState.hasError && errorState.error?.type === 'validation' ? errorState.error.message : undefined}
                initialQuery={query}
                searchHistory={searchHistory}
                onSelectHistory={handleManualSearch}
              />
            </div>

            {/* Retry Loading Indicator */}
            {loadingStates.retrying && (
              <div className="mt-8">
                <RetryLoadingIndicator 
                  attempt={errorState.retryCount} 
                  maxAttempts={3} 
                />
              </div>
            )}

            {/* Footer for homepage */}
            <footer className="mt-16 text-center text-gray-500 dark:text-gray-400 text-sm">
              <p>🌿 Powered by YouTube Data API • Educational content curated for optimal learning</p>
            </footer>
          </div>
        )}

        {/* Results Layout - When there are results */}
        {(results || loadingStates.searching || loadingStates.categorizing || errorState.hasError) && (
          <div className="px-4 py-4">
            <div className="max-w-6xl mx-auto">
              {/* Compact Header for Results Page */}
              <header className="flex items-center justify-between mb-6" role="banner">
                <div className="flex items-center">
                  <div className="text-2xl sm:text-3xl mr-2">🌿</div>
                  <h1 className="text-xl sm:text-2xl font-bold bg-gradient-to-r from-green-600 via-green-500 to-emerald-500 bg-clip-text text-transparent">
                    DreamCurate
                  </h1>
                </div>
                
                {/* Compact Search Interface */}
                <div className="flex-1 max-w-xl ml-8">
                  <SearchInterface
                    onSearch={handleManualSearch}
                    isLoading={loadingStates.searching || loadingStates.categorizing || loadingStates.retrying}
                    error={errorState.hasError && errorState.error?.type === 'validation' ? errorState.error.message : undefined}
                    initialQuery={query}
                    searchHistory={searchHistory}
                    onSelectHistory={handleManualSearch}
                    compact={true}
                  />
                </div>
              </header>

              {/* Retry Loading Indicator */}
              {loadingStates.retrying && (
                <div className="mb-6">
                  <RetryLoadingIndicator 
                    attempt={errorState.retryCount} 
                    maxAttempts={3} 
                  />
                </div>
              )}

              {/* Main Content Area */}
              <main id="main-content" role="main">
                {/* Enhanced Error State with Better UX */}
                {errorState.hasError && errorState.error && !loadingStates.searching && !loadingStates.retrying && !results && (
                  <div className="max-w-2xl mx-auto text-center py-8">
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
                      <div className="text-lg font-medium mb-2 text-red-700 dark:text-red-300">
                        {errorState.error.type === 'api' ? '🔧 Service Error' :
                         errorState.error.type === 'network' ? '🌐 Connection Error' :
                         '⚠️ Search Error'}
                      </div>
                      <p className="mb-4 text-gray-700 dark:text-gray-300">
                        {errorState.error.message}
                      </p>
                      
                      {errorState.error.details && (
                        <details className="mb-4 text-left">
                          <summary className="cursor-pointer text-sm opacity-75 hover:opacity-100 text-gray-600 dark:text-gray-400">
                            Technical Details
                          </summary>
                          <p className="mt-2 text-xs opacity-75 font-mono bg-gray-100 dark:bg-gray-700 p-2 rounded-lg text-gray-700 dark:text-gray-300">
                            {errorState.error.details}
                          </p>
                        </details>
                      )}
                      
                      <div className="flex gap-3 justify-center flex-wrap">
                        {errorState.error.retryable && query && (
                          <button
                            onClick={handleRetry}
                            disabled={loadingStates.retrying}
                            className="px-4 py-2 rounded-lg font-medium transition-all duration-200
                                     focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-transparent
                                     disabled:opacity-50 disabled:cursor-not-allowed
                                     bg-gradient-to-r from-green-600 to-emerald-600 text-white
                                     hover:from-green-700 hover:to-emerald-700 focus:ring-green-500"
                          >
                            {loadingStates.retrying ? 'Retrying...' : 'Try Again'}
                          </button>
                        )}
                        
                        <button
                          onClick={() => {
                            clearSearch();
                            setResults(null);
                            clearErrorState();
                          }}
                          className="px-4 py-2 rounded-lg font-medium transition-all duration-200
                                   focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2
                                   focus:ring-offset-transparent text-gray-700 dark:text-gray-200
                                   hover:bg-gray-100 dark:hover:bg-gray-700"
                        >
                          New Search
                        </button>
                      </div>
                      
                      {errorState.retryCount > 0 && (
                        <p className="mt-3 text-xs opacity-60">
                          Retry attempts: {errorState.retryCount}/3
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* Enhanced Results Display with Loading States */}
                {(results || loadingStates.searching || loadingStates.categorizing) && (
                  <ResultsDisplay
                    categorizedVideos={results || {
                      veryLong: null,
                      long: null,
                      medium: null,
                      short: null,
                      veryShort: null,
                    }}
                    isLoading={loadingStates.searching || loadingStates.categorizing}
                    query={query}
                  />
                )}
              </main>
            </div>
          </div>
        )}
      </div>

      {/* Feedback Notification System */}
      <FeedbackNotification
        messages={feedbackMessages}
        onDismiss={removeFeedbackMessage}
        position="top-right"
        maxMessages={3}
      />
    </div>
  );
}
