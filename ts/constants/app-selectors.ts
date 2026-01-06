// ts/constants/app-selectors.ts

/**
 * Defines the structure for Timer related DOM selectors.
 */
export interface ITimerSelectors {
  readonly CONTAINER: string;
  readonly DISPLAY: string; // This is the main block for timer display area
  readonly DIGITS: string;  // This is for the actual timer numbers
  readonly ORIGINAL_DURATION_VALUE: string;
  readonly TIMER_START_BUTTON: string;
  readonly TIMER_PAUSE_BUTTON: string;
  readonly TIMER_RESET_BUTTON: string;
}

/**
 * Timer specific selectors.
 * These correspond to the IDs and classes in the HTML.
 */
export const TIMER_SELECTORS: ITimerSelectors = {
  CONTAINER: '#timer-container',
  DISPLAY: '#timer-display',
  DIGITS: '#timer-digits', // New selector for the actual time digits
  ORIGINAL_DURATION_VALUE: '#original-duration-value',
  TIMER_START_BUTTON: '#timer-start-button',
  TIMER_PAUSE_BUTTON: '#timer-pause-button',
  TIMER_RESET_BUTTON: '#reset-timer', // Note: ID from HTML was 'reset-timer'
} as const;

/**
 * Grouping of all application selectors.
 * As other parts of the application are refactored, their selectors can be added here.
 */
export const AppSelectors = {
  TIMER: TIMER_SELECTORS,
  // Example for future: LIGHT_METER: LIGHT_METER_SELECTORS,
};

// Ensure all values are truly constant and prevent modification
Object.freeze(TIMER_SELECTORS);
Object.freeze(AppSelectors);
