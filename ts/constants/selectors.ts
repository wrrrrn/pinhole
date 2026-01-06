/**
 * Centralized DOM selectors for the Pinhole Photography Assistant
 * 
 * This file defines all the selectors used throughout the application
 * to ensure consistency and make testing easier. Selectors are organized
 * by component area.
 */

interface ICameraFocalLengthSelectors {
  PILL_20MM: string;
  PILL_35MM: string;
  PILL_50MM: string;
  PILL_75MM: string;
  PILL_100MM: string;
  PILL_150MM: string;
  PILL_200MM: string;
  PILLS_CONTAINER: string;
  PILLS: string;
}

interface ICameraPinholeDiameterSelectors {
  INPUT: string;
  OUTPUT: string;
}

interface ICameraFStopSelectors {
  OUTPUT: string;
}

interface ICameraSelectors {
  CONTAINER: string;
  FOCAL_LENGTH: ICameraFocalLengthSelectors;
  PINHOLE_DIAMETER: ICameraPinholeDiameterSelectors;
  F_STOP: ICameraFStopSelectors;
}

interface IFilmIsoSelectors {
  PILL_25: string;
  PILL_50: string;
  PILL_100: string;
  PILL_125: string;
  PILL_160: string;
  PILL_200: string;
  PILL_320: string;
  PILL_400: string;
  PILL_800: string;
  PILL_1600: string;
  PILL_3200: string;
  PILLS_CONTAINER: string;
  PILLS: string;
}

interface IFilmReciprocitySelectors {
  RADIOS_CONTAINER: string;
  PROFILE_NONE: string;
  PROFILE_KODAK_ULTRAMAX: string;
  PROFILE_PAPER: string;
  PROFILE_BW_MODERN: string;
  PROFILE_RADIOS: string;
  GRAPH_CONTAINER: string;
  GRAPH: string;
}

interface IFilmSelectors {
  CONTAINER: string;
  ISO: IFilmIsoSelectors;
  RECIPROCITY: IFilmReciprocitySelectors;
}

interface ILightMeterModeSelectorSelectors {
  LUX: string;
  EV: string;
  BUILT_IN: string;
}

interface ILightMeterLuxReferencesSelectors {
  CONTAINER: string;
  GRADIENT: string;
  MARKERS_CONTAINER: string;
  MARKERS: string;
  SCENARIOS_TEXT_CONTAINER: string;
}

interface ILightMeterLuxSelectors {
  CONTAINER: string;
  SLIDER: string;
  OUTPUT: string;
  INDICATOR: string;
  SCENARIO_TEXT: string;
  REFERENCES: ILightMeterLuxReferencesSelectors;
  CONDITION_PILLS_CONTAINER: string;
}

interface ILightMeterEvReferencesSelectors {
  CONTAINER: string;
  MARKERS_CONTAINER: string;
  MARKERS: string;
  SCENARIOS_TEXT_CONTAINER: string;
}

interface ILightMeterEvSelectors {
  CONTAINER: string;
  SLIDER: string;
  OUTPUT: string;
  INDICATOR: string;
  SCENARIO_TEXT: string;
  REFERENCES: ILightMeterEvReferencesSelectors;
  CONDITION_PILLS_CONTAINER: string;
}

interface ILightMeterBuiltInSelectors {
  CONTAINER: string;
  VIDEO_CONTAINER: string;
  ACTIVATE_BUTTON: string;
  SWITCH_BUTTON: string;
  VIDEO: string;
  READING_OUTPUT: string;
  CANVAS: string;
}

interface ILightMeterSelectors {
  CONTAINER: string;
  MODE_RADIOS_CONTAINER: string;
  MODE_SELECTOR: ILightMeterModeSelectorSelectors;
  LUX: ILightMeterLuxSelectors;
  EV: ILightMeterEvSelectors;
  BUILT_IN: ILightMeterBuiltInSelectors;
  EV_OUTPUT: string;
  EV_LEVEL_INDICATOR: string;
}

interface IExposureSelectors {
  CONTAINER: string;
  METERED_TIME: string;
  ADJUSTED_TIME: string;
  METERED_FORMULA_DISPLAY: string;
  RECIPROCITY_FORMULA_DISPLAY: string;
  METERED_FORMULA_EXAMPLE: string;
  RECIPROCITY_FORMULA_EXAMPLE: string;
}

interface ITimerSelectors {
  CONTAINER: string;
  DISPLAY: string;
  ORIGINAL_DURATION_VALUE: string;
  TIMER_START_BUTTON: string;
  TIMER_PAUSE_BUTTON: string;
  TIMER_RESET_BUTTON: string;
  WAKE_LOCK_TOGGLE: string;
  DURATION_MODAL: string;
  DURATION_INPUT: string;
  DURATION_SAVE_BUTTON: string;
  DURATION_DISPLAY: string;
}

interface INotificationSelectors {
  CONTAINER: string;
  MESSAGE: string;
}

export interface IAppSelectors {
  CAMERA: ICameraSelectors;
  FILM: IFilmSelectors;
  LIGHT_METER: ILightMeterSelectors;
  EXPOSURE: IExposureSelectors;
  TIMER: ITimerSelectors;
  NOTIFICATION: INotificationSelectors;
}

export const SELECTORS: IAppSelectors = {
  CAMERA: {
    CONTAINER: '[data-testid="camera-container"]',
    FOCAL_LENGTH: {
      PILL_20MM: 'focal-length-pill-20mm',
      PILL_35MM: 'focal-length-pill-35mm',
      PILL_50MM: 'focal-length-pill-50mm',
      PILL_75MM: 'focal-length-pill-75mm',
      PILL_100MM: 'focal-length-pill-100mm',
      PILL_150MM: 'focal-length-pill-150mm',
      PILL_200MM: 'focal-length-pill-200mm',
      PILLS_CONTAINER: 'focal-length-pills',
      PILLS: '[data-testid^="focal-length-pill-"]'
    },
    PINHOLE_DIAMETER: {
      INPUT: 'pinhole-diameter-input',
      OUTPUT: 'pinhole-diameter-output'
    },
    F_STOP: {
      OUTPUT: 'f-stop-output'
    }
  },
  FILM: {
    CONTAINER: '[data-testid="film-container"]',
    ISO: {
      PILL_25: 'iso-pill-25',
      PILL_50: 'iso-pill-50',
      PILL_100: 'iso-pill-100',
      PILL_125: 'iso-pill-125',
      PILL_160: 'iso-pill-160',
      PILL_200: 'iso-pill-200',
      PILL_320: 'iso-pill-320',
      PILL_400: 'iso-pill-400',
      PILL_800: 'iso-pill-800',
      PILL_1600: 'iso-pill-1600',
      PILL_3200: 'iso-pill-3200',
      PILLS_CONTAINER: 'iso-pills',
      PILLS: '[data-testid^="iso-pill-"]'
    },
    RECIPROCITY: {
      RADIOS_CONTAINER: 'reciprocity-profiles',
      PROFILE_NONE: '[data-testid="reciprocity-profile-none"]',
      PROFILE_KODAK_ULTRAMAX: '[data-testid="reciprocity-profile-kodak-ultramax"]',
      PROFILE_PAPER: '[data-testid="reciprocity-profile-paper"]',
      PROFILE_BW_MODERN: '[data-testid="reciprocity-profile-bw-modern"]',
      PROFILE_RADIOS: '[data-testid^="reciprocity-profile-"]',
      GRAPH_CONTAINER: '[data-testid="reciprocity-graph-container"]',
      GRAPH: '[data-testid="reciprocity-graph"]'
    }
  },
  LIGHT_METER: {
    CONTAINER: '[data-testid="light-meter-container"]',
    MODE_RADIOS_CONTAINER: '[data-testid="metering-mode-radios"]',
    MODE_SELECTOR: {
      LUX: '[data-testid="mode-lux"]',
      EV: '[data-testid="mode-ev"]',
      BUILT_IN: '[data-testid="mode-built-in"]'
    },
    LUX: {
      CONTAINER: '[data-testid="lux-container"]',
      SLIDER: '[data-testid="lux-slider"]',
      OUTPUT: '[data-testid="lux-output"]',
      INDICATOR: '[data-testid="lux-indicator"]',
      SCENARIO_TEXT: '[data-testid="lux-scenario"]',
      REFERENCES: {
        CONTAINER: '[data-testid="lux-reference-levels"]',
        GRADIENT: '[data-testid="lux-gradient"]',
        MARKERS_CONTAINER: '[data-testid="lux-markers"]',
        MARKERS: '[data-testid="lux-markers"] .light-level-marker',
        SCENARIOS_TEXT_CONTAINER: '[data-testid="lux-scenarios-text"]'
      },
      CONDITION_PILLS_CONTAINER: '[data-testid="lux-condition-pills-container"]'
    },
    EV: {
      CONTAINER: '[data-testid="ev-container"]',
      SLIDER: '[data-testid="ev-slider"]',
      OUTPUT: '[data-testid="ev-output"]',
      INDICATOR: '[data-testid="ev-indicator"]',
      SCENARIO_TEXT: '[data-testid="ev-scenarios-text"]',
      REFERENCES: {
        CONTAINER: '[data-testid="ev-reference-levels"]',
        MARKERS_CONTAINER: '[data-testid="ev-markers"]',
        MARKERS: '[data-testid="ev-markers"] .light-level-marker',
        SCENARIOS_TEXT_CONTAINER: '[data-testid="ev-scenarios-text"]'
      },
      CONDITION_PILLS_CONTAINER: '[data-testid="ev-condition-pills-container"]'
    },
    BUILT_IN: {
      CONTAINER: '[data-testid="built-in-container"]',
      VIDEO_CONTAINER: '[data-testid="built-in-video-container"]',
      ACTIVATE_BUTTON: '[data-testid="built-in-activate-button"]',
      SWITCH_BUTTON: '[data-testid="built-in-switch-button"]',
      VIDEO: '[data-testid="built-in-video"]',
      READING_OUTPUT: '[data-testid="built-in-reading"]',
      CANVAS: '[data-testid="built-in-canvas"]'
    },
    EV_OUTPUT: '[data-testid="ev-output"]',
    EV_LEVEL_INDICATOR: '[data-testid="ev-level-indicator"]'
  },
  EXPOSURE: {
    CONTAINER: '[data-testid="exposure-container"]',
    METERED_TIME: '[data-testid="metered-speed"]',
    ADJUSTED_TIME: '[data-testid="adjusted-speed"]',
    METERED_FORMULA_DISPLAY: '[data-testid="metered-formula-display"]',
    RECIPROCITY_FORMULA_DISPLAY: '[data-testid="reciprocity-formula-display"]',
    METERED_FORMULA_EXAMPLE: '#metered-formula-example',
    RECIPROCITY_FORMULA_EXAMPLE: '#reciprocity-formula-example'
  },
  TIMER: {
    CONTAINER: '[data-testid="timer-container"]',
    DISPLAY: '#timer-display',
    ORIGINAL_DURATION_VALUE: '#original-duration-value',
    TIMER_START_BUTTON: '#timer-start-button',
    TIMER_PAUSE_BUTTON: '#timer-pause-button',
    TIMER_RESET_BUTTON: '#reset-timer',
    WAKE_LOCK_TOGGLE: '#wake-lock-toggle',
    DURATION_MODAL: '[data-testid="timer-duration-modal"]',
    DURATION_INPUT: '[data-testid="timer-duration-input"]',
    DURATION_SAVE_BUTTON: '[data-testid="timer-duration-save-button"]',
    DURATION_DISPLAY: '[data-testid="timer-duration-display"]'
  },
  NOTIFICATION: {
    CONTAINER: '[data-testid="notification-container"]',
    MESSAGE: '[data-testid="notification-message"]'
  }
} as const;
