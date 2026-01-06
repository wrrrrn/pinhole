/**
 * Mock of selectors.js for testing
 * This allows fixture files to import selectors without errors
 */

export const SELECTORS = {
  // Camera selectors
  CAMERA: {
    CONTAINER: '.camera-setup',
    FOCAL_LENGTH_PILLS: '.focal-length-pills',
    PINHOLE_DIAMETER_PILLS: '.pinhole-diameter-pills',
    F_STOP: '.f-stop-value'
  },
  // Light meter selectors
  LIGHT_METER: {
    CONTAINER: '.light-meter',
    MODE_TABS: '.mode-tabs',
    VALUE_DISPLAY: '.value-display',
    MANUAL_CONTROLS: '.manual-controls'
  },
  // Film selectors
  FILM: {
    CONTAINER: '.film-setup',
    ISO_PILLS: '.iso-pills',
    RECIPROCITY_SELECTOR: '.reciprocity-selector'
  },
  // Timer selectors
  TIMER: {
    CONTAINER: '.timer-container',
    DISPLAY: '.timer-display',
    CONTROLS: '.timer-controls'
  },
  // Exposure selectors
  EXPOSURE: {
    CONTAINER: '.exposure-calculator',
    TIME_DISPLAY: '.exposure-time'
  }
};
