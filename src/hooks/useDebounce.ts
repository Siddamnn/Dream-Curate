import { useState, useEffect, useCallback, useRef } from 'react';

/**
 * Custom hook for debouncing values
 * @param value - The value to debounce
 * @param delay - Delay in milliseconds
 * @returns Debounced value
 */
export function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}

/**
 * Custom hook for debounced callbacks
 * @param callback - Function to debounce
 * @param delay - Delay in milliseconds
 * @param deps - Dependencies array
 * @returns Debounced callback function
 */
export function useDebouncedCallback<T extends (...args: unknown[]) => unknown>(
  callback: T,
  delay: number,
  deps: React.DependencyList = []
): T {
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const callbackRef = useRef<T>(callback);

  // Update callback ref when dependencies change
  useEffect(() => {
    callbackRef.current = callback;
  }, [callback, ...deps]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const debouncedCallback = useCallback(
    ((...args: Parameters<T>) => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      timeoutRef.current = setTimeout(() => {
        callbackRef.current(...args);
      }, delay);
    }) as T,
    [delay]
  );

  return debouncedCallback;
}

/**
 * Custom hook for debounced search functionality
 * Provides both immediate and debounced search capabilities
 */
export function useDebouncedSearch(
  onSearch: (query: string) => void,
  delay: number = 500
) {
  const [query, setQuery] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const debouncedQuery = useDebounce(query, delay);
  const previousQueryRef = useRef('');

  // Trigger search when debounced query changes
  useEffect(() => {
    if (debouncedQuery && debouncedQuery !== previousQueryRef.current) {
      previousQueryRef.current = debouncedQuery;
      onSearch(debouncedQuery);
      setIsTyping(false);
    }
  }, [debouncedQuery, onSearch]);

  // Handle query changes
  const handleQueryChange = useCallback((newQuery: string) => {
    setQuery(newQuery);
    setIsTyping(true);
  }, []);

  // Handle immediate search (e.g., on form submit)
  const handleImmediateSearch = useCallback((searchQuery?: string) => {
    const queryToSearch = searchQuery || query;
    if (queryToSearch && queryToSearch !== previousQueryRef.current) {
      previousQueryRef.current = queryToSearch;
      onSearch(queryToSearch);
      setIsTyping(false);
    }
  }, [query, onSearch]);

  // Clear search
  const clearSearch = useCallback(() => {
    setQuery('');
    setIsTyping(false);
    previousQueryRef.current = '';
  }, []);

  return {
    query,
    isTyping,
    handleQueryChange,
    handleImmediateSearch,
    clearSearch
  };
}