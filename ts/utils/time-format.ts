/**
 * Time formatting utilities for the Pinhole Photography Assistant
 */

const TimeFormat = {
  /**
   * Format seconds into a human-readable time string
   * Handles various formats: 1/125s, 0.5s, 2s, 1m30s, 2h15m
   * @param {number | null | undefined} seconds - Time in seconds
   * @returns {string} Formatted time string
   */
  formatTime: (seconds: number | null | undefined): string => {
    if (seconds === null || seconds === undefined || isNaN(seconds)) {
      return '--';
    }

    // Handle very short exposures as fractions
    if (seconds < 0.4 && seconds > 0) {
      const denominator = TimeFormat.findClosestShutterSpeed(seconds);
      return `1/${denominator}s`;
    }

    // Regular seconds (up to 60s)
    if (seconds < 60) {
      // Ensure .0s becomes s, e.g., 1.0s -> 1s
      const numStr = seconds.toFixed(1);
      return numStr.endsWith('.0') ? `${Math.floor(seconds)}s` : `${numStr}s`;
    }

    // Minutes and seconds
    if (seconds < 3600) {
      const minutes = Math.floor(seconds / 60);
      const remainingSeconds = Math.round(seconds % 60);
      if (remainingSeconds === 0) {
        return `${minutes}m`;
      }
      return `${minutes}m${remainingSeconds}s`;
    }

    // Hours, minutes and seconds
    const hours = Math.floor(seconds / 3600);
    const remainingMinutes = Math.floor((seconds % 3600) / 60);
    // Don't show minutes if it's exactly 0, e.g. 2h instead of 2h0m
    if (remainingMinutes === 0 && (seconds % 3600 === 0)) { 
      return `${hours}h`;
    }
    return `${hours}h${remainingMinutes}m`;
  },

  /**
   * Find the closest standard shutter speed denominator
   * @param {number} seconds - Time in seconds
   * @returns {number} Denominator for the fraction (e.g., 125 for 1/125)
   */
  findClosestShutterSpeed: (seconds: number): number => {
    const standardDenoms: number[] = [2, 4, 8, 15, 30, 60, 125, 250, 500, 1000];
    let closest = 1000; // Default to a high denominator
    let minDiff = Infinity;

    for (const denom of standardDenoms) {
      const diff = Math.abs((1 / denom) - seconds);
      if (diff < minDiff) {
        minDiff = diff;
        closest = denom;
      }
    }
    return closest;
  },

  /**
   * Format seconds into a timer display format (HH:MM:SS)
   * @param {number | null | undefined} seconds - Time in seconds
   * @returns {string} Timer format (HH:MM:SS)
   */
  formatTimer: (seconds: number | null | undefined): string => {
    if (seconds === null || seconds === undefined || isNaN(seconds) || seconds < 0) {
      return '00:00:00';
    }

    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);

    return [
      hours.toString().padStart(2, '0'),
      minutes.toString().padStart(2, '0'),
      secs.toString().padStart(2, '0')
    ].join(':');
  },

  /**
   * Parse a time string into seconds
   * @param {string | null | undefined} timeString - Time string like "1/125s", "0.5s", "2m30s", etc.
   * @returns {number | null} Time in seconds or null if invalid
   */
  parseTimeString: (timeString: string | null | undefined): number | null => {
    if (!timeString || typeof timeString !== 'string') {
      return null;
    }

    // Handle fraction format (e.g., "1/125s")
    const fractionMatch = timeString.match(/^(\d+)\/(\d+)s?$/);
    if (fractionMatch) {
      const numerator = parseInt(fractionMatch[1], 10);
      const denominator = parseInt(fractionMatch[2], 10);
      if (!isNaN(numerator) && !isNaN(denominator) && denominator !== 0) {
        return numerator / denominator;
      }
    }

    let totalSeconds = 0;
    let foundMatch = false;

    // General pattern for h, m, s units
    // Example: "2h30m15.5s" or "1h" or "30m" or "10s" or "10.5s"
    const pattern = /(?:(\d+(?:\.\d+)?)h)?(?:(\d+(?:\.\d+)?)m)?(?:(\d+(?:\.\d+)?)s?)?/;
    const matches = timeString.match(pattern);

    if (matches) {
      const h = parseFloat(matches[1]);
      const m = parseFloat(matches[2]);
      const s = parseFloat(matches[3]);

      if (!isNaN(h)) { totalSeconds += h * 3600; foundMatch = true; }
      if (!isNaN(m)) { totalSeconds += m * 60; foundMatch = true; }
      if (!isNaN(s)) { totalSeconds += s; foundMatch = true; }
      
      // If the string is just a number (e.g., "120"), and no units were matched above, treat as seconds.
      if (!foundMatch && timeString === matches[0] && /^\d+(\.\d+)?$/.test(timeString)) {
        totalSeconds = parseFloat(timeString);
        foundMatch = true;
      }
    }
    
    return foundMatch && totalSeconds >= 0 ? totalSeconds : null;
  }
};

export default TimeFormat;
