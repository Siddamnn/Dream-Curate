import { Video, CategorizedVideos } from '../types/video';

/**
 * Service class for categorizing videos by duration and selecting the best video in each category
 */
export class VideoCategorizer {
  // Duration thresholds in seconds
  private static readonly DURATION_THRESHOLDS = {
    VERY_SHORT_MAX: 899,     // <15min (0-899 seconds)
    SHORT_MIN: 900,          // 15min (900 seconds)
    SHORT_MAX: 1799,         // <30min (up to 1799 seconds)
    MEDIUM_MIN: 1800,        // 30min (1800 seconds)
    MEDIUM_MAX: 3599,        // <1hr (up to 3599 seconds)
    LONG_MIN: 3600,          // 1hr (3600 seconds)
    LONG_MAX: 7199,          // <2hr (up to 7199 seconds)
    VERY_LONG_MIN: 7200,     // 2hr+ (7200+ seconds)
  } as const;

  /**
   * Parses ISO 8601 duration format (PT4M13S) to seconds
   * @param duration - ISO 8601 duration string (e.g., "PT4M13S", "PT1H30M", "PT2H")
   * @returns Duration in seconds
   */
  getDurationInSeconds(duration: string): number {
    if (!duration || typeof duration !== 'string') {
      return 0;
    }

    // Remove PT prefix and make case insensitive
    const cleanDuration = duration.replace(/^PT/i, '');
    
    let totalSeconds = 0;
    
    // Extract hours (H)
    const hoursMatch = cleanDuration.match(/(\d+)H/i);
    if (hoursMatch) {
      totalSeconds += parseInt(hoursMatch[1], 10) * 3600;
    }
    
    // Extract minutes (M)
    const minutesMatch = cleanDuration.match(/(\d+)M/i);
    if (minutesMatch) {
      totalSeconds += parseInt(minutesMatch[1], 10) * 60;
    }
    
    // Extract seconds (S)
    const secondsMatch = cleanDuration.match(/(\d+)S/i);
    if (secondsMatch) {
      totalSeconds += parseInt(secondsMatch[1], 10);
    }
    
    return totalSeconds;
  }

  /**
   * Categorizes videos by duration into 5 predefined categories
   * @param videos - Array of videos to categorize
   * @returns CategorizedVideos object with best video for each duration category
   */
  categorizeByDuration(videos: Video[]): CategorizedVideos {
    if (!videos || videos.length === 0) {
      return {
        veryLong: null,
        long: null,
        medium: null,
        short: null,
        veryShort: null,
      };
    }

    // Group videos by duration category
    const categorizedGroups = {
      veryLong: [] as Video[],
      long: [] as Video[],
      medium: [] as Video[],
      short: [] as Video[],
      veryShort: [] as Video[],
    };

    videos.forEach(video => {
      const durationSeconds = video.durationSeconds || this.getDurationInSeconds(video.duration);
      
      // Categorize from longest to shortest to ensure proper classification
      if (durationSeconds >= VideoCategorizer.DURATION_THRESHOLDS.VERY_LONG_MIN) {
        // 2+ hours (7200+ seconds)
        categorizedGroups.veryLong.push(video);
      } else if (durationSeconds >= VideoCategorizer.DURATION_THRESHOLDS.LONG_MIN && 
                 durationSeconds < VideoCategorizer.DURATION_THRESHOLDS.VERY_LONG_MIN) {
        // 1-2 hours (3600-7199 seconds)
        categorizedGroups.long.push(video);
      } else if (durationSeconds >= VideoCategorizer.DURATION_THRESHOLDS.MEDIUM_MIN && 
                 durationSeconds < VideoCategorizer.DURATION_THRESHOLDS.LONG_MIN) {
        // 30min-1hr (1800-3599 seconds)
        categorizedGroups.medium.push(video);
      } else if (durationSeconds >= VideoCategorizer.DURATION_THRESHOLDS.SHORT_MIN && 
                 durationSeconds < VideoCategorizer.DURATION_THRESHOLDS.MEDIUM_MIN) {
        // 15-30min (900-1799 seconds)
        categorizedGroups.short.push(video);
      } else if (durationSeconds > 0 && durationSeconds < VideoCategorizer.DURATION_THRESHOLDS.SHORT_MIN) {
        // <15min (0-899 seconds)
        categorizedGroups.veryShort.push(video);
      }
      // Note: Videos with 0 duration or invalid duration are not categorized
    });

    // Select the best video from each category
    return {
      veryLong: this.selectBestVideo(categorizedGroups.veryLong),
      long: this.selectBestVideo(categorizedGroups.long),
      medium: this.selectBestVideo(categorizedGroups.medium),
      short: this.selectBestVideo(categorizedGroups.short),
      veryShort: this.selectBestVideo(categorizedGroups.veryShort),
    };
  }

  /**
   * Selects the best video from a category using educational scoring criteria
   * @param videosInCategory - Array of videos in the same duration category
   * @returns The best video or null if no videos available
   */
  selectBestVideo(videosInCategory: Video[]): Video | null {
    if (!videosInCategory || videosInCategory.length === 0) {
      return null;
    }

    if (videosInCategory.length === 1) {
      return videosInCategory[0];
    }

    // Sort videos by educational score (highest first), then by view count as tiebreaker
    const sortedVideos = videosInCategory.sort((a, b) => {
      // Primary sort: educational score (higher is better)
      if (a.educationalScore !== b.educationalScore) {
        return b.educationalScore - a.educationalScore;
      }
      
      // Secondary sort: view count (higher is better for credibility)
      if (a.viewCount !== b.viewCount) {
        return b.viewCount - a.viewCount;
      }
      
      // Tertiary sort: like count (higher is better)
      return b.likeCount - a.likeCount;
    });

    return sortedVideos[0];
  }
}