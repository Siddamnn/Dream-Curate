/**
 * Core Video interface representing a YouTube video with all required properties
 */
export interface Video {
  id: string;
  title: string;
  description: string;
  duration: string; // ISO 8601 format (PT4M13S)
  durationSeconds: number;
  thumbnails: {
    default: { url: string; width: number; height: number };
    medium: { url: string; width: number; height: number };
    high: { url: string; width: number; height: number };
  };
  channelTitle: string;
  publishedAt: string;
  viewCount: number;
  likeCount: number;
  educationalScore: number; // calculated ranking score
}

/**
 * Interface for duration-based grouping of videos into 5 categories
 */
export interface CategorizedVideos {
  veryLong: Video | null;    // 2+ hours
  long: Video | null;        // 1-2 hours
  medium: Video | null;      // 30min-1hr
  short: Video | null;       // 15-30min
  veryShort: Video | null;   // <15min
}

/**
 * Interface for storing search state and results
 */
export interface SearchResult {
  query: string;
  timestamp: Date;
  categories: CategorizedVideos;
  totalResults: number;
}