declare module 'js-selectors' {
  export interface ITimerSelectors {
    CONTAINER: string;
    DISPLAY: string;
    START_STOP_BUTTON: string;
    RESET_BUTTON: string;
    WAKE_LOCK_TOGGLE: string;
    DURATION_CONFIG_BUTTON: string;
    DURATION_MODAL: string;
    DURATION_INPUT: string;
    DURATION_SAVE_BUTTON: string;
    DURATION_DISPLAY: string;
  }

  export interface ILightMeterSelectors {
    MODE_TABS_CONTAINER: string;
    MODE_BUTTON_LUX: string;
    MODE_BUTTON_EV: string;
    MODE_BUTTON_CAMERA: string;
    PRIMARY_VALUE_DISPLAY: string;
    SCENARIO_DISPLAY: string;
    MANUAL_ADJUSTMENT_CONTROLS: string;
    DECREASE_COARSE_BUTTON: string;
    DECREASE_FINE_BUTTON: string;
    INCREASE_FINE_BUTTON: string;
    INCREASE_COARSE_BUTTON: string;
    CAMERA_CONTROLS: string;
    START_CAMERA_BUTTON: string;
    STOP_CAMERA_BUTTON: string;
    VIDEO_ELEMENT: string;
    OVERLAY_SVG: string;
    APERTURE_RING: string;
    METERING_AREA: string;
    CALIBRATION_TARGET: string;
  }

  export const SELECTORS: {
    TIMER: ITimerSelectors;
    LIGHT_METER: ILightMeterSelectors;
    // Add other top-level selector groups here as needed
  };
}
