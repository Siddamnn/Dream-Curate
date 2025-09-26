import axios, { AxiosInstance, AxiosError } from 'axios';
import {
  Video,
  YouTubeVideoItem
} from '../types';

/**
 * Configuration for YouTube API service
 */
interface YouTubeAPIConfig {
  apiKey: string;
  baseURL?: string;
  maxResults?: number;
  retryAttempts?: number;
  retryDelay?: number;
  quotaLimit?: number;
  quotaWindow?: number; // Time window in milliseconds
  batchSize?: number;
}

/**
 * Error types for YouTube API operations
 */
export class YouTubeAPIError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
    public quotaExceeded?: boolean,
    public rateLimited?: boolean
  ) {
    super(message);
    this.name = 'YouTubeAPIError';
  }
}

/**
 * Service class for interacting with YouTube Data API v3
 * Handles video search, metadata retrieval, and educational content filtering
 * Includes quota management and request batching for optimal performance
 */
export class YouTubeAPIService {
  private apiClient: AxiosInstance;
  private config: Required<YouTubeAPIConfig>;
  private quotaUsage: { count: number; resetTime: number } = { count: 0, resetTime: 0 };
  private requestQueue: Array<() => Promise<unknown>> = [];
  private isProcessingQueue = false;

  constructor(config: YouTubeAPIConfig) {
    this.config = {
      baseURL: 'https://www.googleapis.com/youtube/v3',
      maxResults: 50,
      retryAttempts: 3,
      retryDelay: 1000,
      quotaLimit: 10000, // Daily quota limit
      quotaWindow: 24 * 60 * 60 * 1000, // 24 hours in milliseconds
      batchSize: 50,
      ...config
    };

    this.apiClient = axios.create({
      baseURL: this.config.baseURL,
      timeout: 10000,
      params: {
        key: this.config.apiKey
      }
    });

    // Add response interceptor for error handling
    this.apiClient.interceptors.response.use(
      (response) => response,
      (error) => this.handleAPIError(error)
    );
  }

  /**
   * Search for videos using YouTube Data API v3 with duration-specific strategies
   * @param query - Search query string
   * @param maxResults - Maximum number of results to return (default: 50)
   * @returns Promise<Video[]> - Array of video objects
   */
  async searchVideos(query: string, maxResults: number = this.config.maxResults): Promise<Video[]> {
    try {
      // Use multiple search strategies to find videos of different durations
      const allVideos: Video[] = [];
      
      // Strategy 1: Very Long videos (2+ hours) - Full courses and comprehensive content
      const veryLongQueries = [
        `${query} full course`,
        `${query} complete course`,
        `${query} masterclass`,
        `${query} bootcamp`,
        `${query} comprehensive tutorial`,
        `complete ${query} course`
      ];
      
      // Strategy 2: Long videos (1-2 hours) - Extended tutorials
      const longQueries = [
        `complete ${query} under 2 hours`,
        `${query} complete tutorial`,
        `${query} crash course`,
        `${query} workshop`,
        `${query} deep dive`,
        `learn ${query} in 1 hour`
      ];
      
      // Strategy 3: Medium videos (30min-1hr) - Standard tutorials
      const mediumQueries = [
        `${query} tutorial`,
        `learn ${query}`,
        `${query} explained`,
        `${query} guide`,
        `${query} basics`
      ];
      
      // Strategy 4: Short videos (15-30min) - Quick tutorials
      const shortQueries = [
        `${query} quick tutorial`,
        `${query} in 20 minutes`,
        `${query} crash course`,
        `${query} introduction`,
        `${query} fundamentals`
      ];
      
      // Strategy 5: Very Short videos (<15min) - Brief explanations
      const veryShortQueries = [
        `${query} explained in 5 minutes`,
        `${query} quick guide`,
        `${query} tips`,
        `${query} basics`,
        `${query} introduction`
      ];

      // Define search strategies with duration filters
      const searchStrategies = [
        // Very Long videos (2+ hours) - Use 'long' duration filter
        { queries: veryLongQueries.slice(0, 2), duration: 'long' },
        // Long videos (1-2 hours) - Use 'long' duration filter  
        { queries: longQueries.slice(0, 2), duration: 'long' },
        // Medium videos (30min-1hr) - Use 'medium' duration filter
        { queries: mediumQueries.slice(0, 2), duration: 'medium' },
        // Short videos (15-30min) - Use 'medium' duration filter
        { queries: shortQueries.slice(0, 2), duration: 'medium' },
        // Very Short videos (<15min) - Use 'short' duration filter
        { queries: veryShortQueries.slice(0, 2), duration: 'short' },
        // Original query without duration filter as fallback
        { queries: [query], duration: undefined }
      ];

      // Perform searches with different strategies using queue system
      for (const strategy of searchStrategies) {
        for (const searchQuery of strategy.queries) {
          try {
            const searchResponse = await this.queueRequest(() =>
              this.performSearchWithRetry(
                searchQuery, 
                15, 
                1, 
                strategy.duration
              )
            ) as { data: { items: unknown[] } };
            
            if (searchResponse.data.items && searchResponse.data.items.length > 0) {
              // Extract video IDs from search results
              const videoIds = searchResponse.data.items
                .filter((item: unknown): item is { id: { videoId: string } } => {
                  const typedItem = item as { id?: { videoId?: string } };
                  return !!typedItem.id?.videoId;
                })
                .map((item: { id: { videoId: string } }) => item.id.videoId);

              if (videoIds.length > 0) {
                // Get detailed video information including duration and statistics
                const detailedVideos = await this.getVideoDetails(videoIds);
                allVideos.push(...detailedVideos);
              }
            }
          } catch (searchError) {
            // Continue with other queries if one fails
            console.warn(`Search failed for query "${searchQuery}" with duration "${strategy.duration}":`, searchError);
          }
        }
      }

      if (allVideos.length === 0) {
        return [];
      }

      // Remove duplicates based on video ID
      const uniqueVideos = allVideos.filter((video, index, self) => 
        index === self.findIndex(v => v.id === video.id)
      );
      
      // Filter for educational content
      const educationalVideos = this.filterEducationalContent(uniqueVideos);

      return educationalVideos;
    } catch (error) {
      if (error instanceof YouTubeAPIError) {
        throw error;
      }
      throw new YouTubeAPIError(
        `Failed to search videos: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Get detailed video information for multiple video IDs with optimized batching
   * @param videoIds - Array of YouTube video IDs
   * @returns Promise<Video[]> - Array of detailed video objects
   */
  async getVideoDetails(videoIds: string[]): Promise<Video[]> {
    if (videoIds.length === 0) {
      return [];
    }

    try {
      // Use configurable batch size for optimal performance
      const batches: string[][] = [];
      
      for (let i = 0; i < videoIds.length; i += this.config.batchSize) {
        batches.push(videoIds.slice(i, i + this.config.batchSize));
      }

      const allVideos: Video[] = [];

      // Process batches with quota management
      for (const batch of batches) {
        const response = await this.queueRequest(() => 
          this.performVideoDetailsWithRetry(batch)
        ) as { data: { items: YouTubeVideoItem[] } };
        
        const videos = this.transformYouTubeVideosToVideoObjects(response.data.items);
        allVideos.push(...videos);
      }

      return allVideos;
    } catch (error) {
      if (error instanceof YouTubeAPIError) {
        throw error;
      }
      throw new YouTubeAPIError(
        `Failed to get video details: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Filter videos for educational content using scoring algorithm
   * @param videos - Array of videos to filter
   * @returns Video[] - Filtered and scored videos
   */
  filterEducationalContent(videos: Video[]): Video[] {
    return videos
      .map(video => ({
        ...video,
        educationalScore: this.calculateEducationalScore(video)
      }))
      .filter(video => video.educationalScore > 0.3) // Minimum threshold for educational content
      .sort((a, b) => b.educationalScore - a.educationalScore);
  }

  /**
   * Calculate educational score for a video based on various factors
   * @param video - Video object to score
   * @returns number - Educational score between 0 and 1
   */
  private calculateEducationalScore(video: Video): number {
    let score = 0.5; // Base score

    // Title and description analysis
    const educationalKeywords = [
      'tutorial', 'learn', 'education', 'course', 'lesson', 'guide', 'how to',
      'explained', 'introduction', 'basics', 'fundamentals', 'training',
      'workshop', 'lecture', 'study', 'academic', 'university', 'college',
      'school', 'teach', 'instruction', 'demonstration', 'walkthrough',
      'masterclass', 'bootcamp', 'crash course', 'complete', 'full course',
      'comprehensive', 'deep dive', 'step by step', 'beginner', 'advanced'
    ];

    const nonEducationalKeywords = [
      'funny', 'comedy', 'entertainment', 'music video', 'gaming', 'vlog',
      'reaction', 'prank', 'challenge', 'unboxing', 'review', 'trailer',
      'movie', 'song', 'dance', 'party', 'celebrity', 'gossip', 'meme',
      'tiktok', 'shorts', 'compilation', 'fail', 'epic'
    ];

    // High-value educational terms that indicate comprehensive content
    const premiumEducationalKeywords = [
      'full course', 'complete course', 'masterclass', 'bootcamp', 
      'comprehensive tutorial', 'complete guide', 'from scratch',
      'zero to hero', 'beginner to advanced', 'step by step course'
    ];

    const titleLower = video.title.toLowerCase();
    const descriptionLower = video.description.toLowerCase();
    const combinedText = `${titleLower} ${descriptionLower}`;

    // Extra boost for premium educational content
    premiumEducationalKeywords.forEach(keyword => {
      if (combinedText.includes(keyword)) {
        score += 0.2;
      }
    });

    // Boost score for educational keywords
    educationalKeywords.forEach(keyword => {
      if (combinedText.includes(keyword)) {
        score += 0.08;
      }
    });

    // Reduce score for non-educational keywords
    nonEducationalKeywords.forEach(keyword => {
      if (combinedText.includes(keyword)) {
        score -= 0.15;
      }
    });

    // Channel credibility (educational channels often have consistent naming)
    const channelLower = video.channelTitle.toLowerCase();
    const educationalChannelKeywords = [
      'university', 'education', 'academy', 'institute', 'school', 'learning',
      'tech', 'programming', 'coding', 'dev', 'tutorial', 'course', 'training'
    ];
    
    educationalChannelKeywords.forEach(keyword => {
      if (channelLower.includes(keyword)) {
        score += 0.15;
      }
    });

    // Duration-based scoring - favor longer content for comprehensive learning
    if (video.durationSeconds >= 1800) { // 30+ minutes - likely comprehensive
      score += 0.15;
    } else if (video.durationSeconds >= 600) { // 10+ minutes - substantial content
      score += 0.1;
    } else if (video.durationSeconds >= 300) { // 5+ minutes - decent content
      score += 0.05;
    } else if (video.durationSeconds < 120) { // Less than 2 minutes - likely not comprehensive
      score -= 0.1;
    }

    // Very long videos (2+ hours) get extra boost as they're likely courses
    if (video.durationSeconds >= 7200) { // 2+ hours
      score += 0.2;
    }

    // View count and engagement ratio
    if (video.viewCount > 0) {
      const engagementRatio = video.likeCount / video.viewCount;
      if (engagementRatio > 0.02) { // Very good engagement
        score += 0.15;
      } else if (engagementRatio > 0.01) { // Good engagement
        score += 0.1;
      } else if (engagementRatio > 0.005) { // Decent engagement
        score += 0.05;
      }
    }

    // Boost for videos with high view counts (indicates quality/popularity)
    if (video.viewCount > 100000) { // 100k+ views
      score += 0.1;
    } else if (video.viewCount > 10000) { // 10k+ views
      score += 0.05;
    }

    // Ensure score is between 0 and 1
    return Math.max(0, Math.min(1, score));
  }

  /**
   * Transform YouTube API video items to our Video interface
   * @param items - YouTube API video items
   * @returns Video[] - Transformed video objects
   */
  private transformYouTubeVideosToVideoObjects(items: YouTubeVideoItem[]): Video[] {
    return items
      .filter(item => item.contentDetails?.duration && item.statistics)
      .map(item => ({
        id: item.id,
        title: item.snippet.title,
        description: item.snippet.description,
        duration: item.contentDetails!.duration,
        durationSeconds: this.parseDurationToSeconds(item.contentDetails!.duration),
        thumbnails: {
          default: item.snippet.thumbnails.default,
          medium: item.snippet.thumbnails.medium,
          high: item.snippet.thumbnails.high
        },
        channelTitle: item.snippet.channelTitle,
        publishedAt: item.snippet.publishedAt,
        viewCount: parseInt(item.statistics!.viewCount) || 0,
        likeCount: parseInt(item.statistics!.likeCount) || 0,
        educationalScore: 0 // Will be calculated later
      }));
  }

  /**
   * Parse ISO 8601 duration format (PT4M13S) to seconds
   * @param duration - ISO 8601 duration string
   * @returns number - Duration in seconds
   */
  private parseDurationToSeconds(duration: string): number {
    const match = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
    if (!match) return 0;

    const hours = parseInt(match[1]) || 0;
    const minutes = parseInt(match[2]) || 0;
    const seconds = parseInt(match[3]) || 0;

    return hours * 3600 + minutes * 60 + seconds;
  }

  /**
   * Perform search with retry logic for rate limiting and network errors
   */
  private async performSearchWithRetry(query: string, maxResults: number, attempt = 1, videoDuration?: string): Promise<unknown> {
    try {
      const params: Record<string, string | number> = {
        part: 'snippet',
        q: query,
        type: 'video',
        videoEmbeddable: 'true',
        videoSyndicated: 'true',
        maxResults,
        order: 'relevance',
        safeSearch: 'moderate',
        videoDefinition: 'any',
        videoCaption: 'any'
      };

      // Add duration filter if specified
      if (videoDuration) {
        params.videoDuration = videoDuration;
      }

      return await this.apiClient.get('/search', { params });
    } catch (error) {
      if (attempt < this.config.retryAttempts && this.shouldRetry(error)) {
        await this.delay(this.config.retryDelay * attempt);
        return this.performSearchWithRetry(query, maxResults, attempt + 1, videoDuration);
      }
      throw error;
    }
  }

  /**
   * Perform video details request with retry logic
   */
  private async performVideoDetailsWithRetry(videoIds: string[], attempt = 1): Promise<unknown> {
    try {
      return await this.apiClient.get('/videos', {
        params: {
          part: 'snippet,contentDetails,statistics',
          id: videoIds.join(',')
        }
      });
    } catch (error) {
      if (attempt < this.config.retryAttempts && this.shouldRetry(error)) {
        await this.delay(this.config.retryDelay * attempt);
        return this.performVideoDetailsWithRetry(videoIds, attempt + 1);
      }
      throw error;
    }
  }

  /**
   * Handle API errors and transform them to YouTubeAPIError
   */
  private handleAPIError(error: AxiosError): never {
    if (error.response) {
      const status = error.response.status;
      const data = error.response.data as { error?: { message?: string; errors?: Array<{ reason?: string }> } };

      // Handle quota exceeded
      if (status === 403 && data?.error?.errors?.[0]?.reason === 'quotaExceeded') {
        throw new YouTubeAPIError(
          'YouTube API quota exceeded. Please try again later.',
          status,
          true,
          false
        );
      }

      // Handle rate limiting
      if (status === 429) {
        throw new YouTubeAPIError(
          'Rate limit exceeded. Please try again later.',
          status,
          false,
          true
        );
      }

      // Handle invalid API key
      if (status === 400 && data?.error?.errors?.[0]?.reason === 'keyInvalid') {
        throw new YouTubeAPIError(
          'Invalid YouTube API key. Please check your configuration.',
          status
        );
      }

      // Handle other API errors
      const message = data?.error?.message || `YouTube API error: ${status}`;
      throw new YouTubeAPIError(message, status);
    }

    // Handle network errors
    if (error.code === 'ECONNABORTED') {
      throw new YouTubeAPIError('Request timeout. Please check your internet connection.');
    }

    if (error.code === 'ENOTFOUND' || error.code === 'ECONNREFUSED') {
      throw new YouTubeAPIError('Network error. Please check your internet connection.');
    }

    // Handle unknown errors
    throw new YouTubeAPIError(
      `Network error: ${error.message || 'Unknown error occurred'}`
    );
  }

  /**
   * Determine if an error should trigger a retry
   */
  private shouldRetry(error: unknown): boolean {
    if (error instanceof YouTubeAPIError) {
      return error.rateLimited || (!error.quotaExceeded && !error.statusCode);
    }
    const typedError = error as { code?: string };
    return typedError.code === 'ECONNABORTED' || typedError.code === 'ENOTFOUND';
  }

  /**
   * Delay utility for retry logic
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Check if we're within quota limits
   */
  private checkQuota(): boolean {
    const now = Date.now();
    
    // Reset quota if window has passed
    if (now > this.quotaUsage.resetTime) {
      this.quotaUsage = {
        count: 0,
        resetTime: now + this.config.quotaWindow
      };
    }

    return this.quotaUsage.count < this.config.quotaLimit;
  }

  /**
   * Increment quota usage
   */
  private incrementQuota(cost: number = 1): void {
    this.quotaUsage.count += cost;
  }

  /**
   * Queue API request to manage quota and rate limiting
   */
  private async queueRequest<T>(requestFn: () => Promise<T>): Promise<T> {
    return new Promise((resolve, reject) => {
      this.requestQueue.push(async () => {
        try {
          // Check quota before making request
          if (!this.checkQuota()) {
            throw new YouTubeAPIError(
              'API quota limit reached. Please try again later.',
              429,
              true,
              false
            );
          }

          const result = await requestFn();
          this.incrementQuota();
          resolve(result);
        } catch (error) {
          reject(error);
        }
      });

      this.processQueue();
    });
  }

  /**
   * Process the request queue with rate limiting
   */
  private async processQueue(): Promise<void> {
    if (this.isProcessingQueue || this.requestQueue.length === 0) {
      return;
    }

    this.isProcessingQueue = true;

    while (this.requestQueue.length > 0) {
      const request = this.requestQueue.shift();
      if (request) {
        try {
          await request();
        } catch (requestError) {
          // Error handling is done in the individual request
          console.warn('Request queue error:', requestError);
        }
        
        // Add small delay between requests to avoid rate limiting
        await this.delay(100);
      }
    }

    this.isProcessingQueue = false;
  }

  /**
   * Get current quota usage statistics
   */
  getQuotaUsage(): { used: number; limit: number; resetTime: number } {
    return {
      used: this.quotaUsage.count,
      limit: this.config.quotaLimit,
      resetTime: this.quotaUsage.resetTime
    };
  }
}