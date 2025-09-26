/**
 * YouTube Data API v3 response interfaces
 */

/**
 * Thumbnail object from YouTube API
 */
export interface YouTubeThumbnail {
  url: string;
  width: number;
  height: number;
}

/**
 * Thumbnails collection from YouTube API
 */
export interface YouTubeThumbnails {
  default: YouTubeThumbnail;
  medium: YouTubeThumbnail;
  high: YouTubeThumbnail;
  standard?: YouTubeThumbnail;
  maxres?: YouTubeThumbnail;
}

/**
 * Video snippet from YouTube search API response
 */
export interface YouTubeVideoSnippet {
  publishedAt: string;
  channelId: string;
  title: string;
  description: string;
  thumbnails: YouTubeThumbnails;
  channelTitle: string;
  tags?: string[];
  categoryId: string;
  liveBroadcastContent: string;
  defaultLanguage?: string;
  defaultAudioLanguage?: string;
}

/**
 * Video statistics from YouTube videos API response
 */
export interface YouTubeVideoStatistics {
  viewCount: string;
  likeCount: string;
  dislikeCount?: string;
  favoriteCount: string;
  commentCount: string;
}

/**
 * Video content details from YouTube videos API response
 */
export interface YouTubeVideoContentDetails {
  duration: string; // ISO 8601 format (PT4M13S)
  dimension: string;
  definition: string;
  caption: string;
  licensedContent: boolean;
  regionRestriction?: {
    allowed?: string[];
    blocked?: string[];
  };
  contentRating?: Record<string, unknown>;
  projection: string;
}

/**
 * Individual video item from YouTube API response
 */
export interface YouTubeVideoItem {
  kind: string;
  etag: string;
  id: string;
  snippet: YouTubeVideoSnippet;
  statistics?: YouTubeVideoStatistics;
  contentDetails?: YouTubeVideoContentDetails;
}

/**
 * Search result item from YouTube search API
 */
export interface YouTubeSearchItem {
  kind: string;
  etag: string;
  id: {
    kind: string;
    videoId: string;
  };
  snippet: YouTubeVideoSnippet;
}

/**
 * Page info for pagination
 */
export interface YouTubePageInfo {
  totalResults: number;
  resultsPerPage: number;
}

/**
 * YouTube search API response
 */
export interface YouTubeSearchResponse {
  kind: string;
  etag: string;
  nextPageToken?: string;
  prevPageToken?: string;
  regionCode: string;
  pageInfo: YouTubePageInfo;
  items: YouTubeSearchItem[];
}

/**
 * YouTube videos API response (for getting detailed video information)
 */
export interface YouTubeVideosResponse {
  kind: string;
  etag: string;
  pageInfo: YouTubePageInfo;
  items: YouTubeVideoItem[];
}