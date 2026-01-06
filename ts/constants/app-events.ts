/**
 * @file Defines standardized event names for the application's EventBus.
 */
import { EventName } from '../utils/event-bus';
// Import the new type for exposure calculation data
import { IExposureCalculationData } from '../core/exposure';
import { ILightMeterStatus } from '../core/light-meter/interfaces/light-meter.interface'; // Corrected import

export const AppEvents = Object.freeze({
  // LightMeter Core Value related
  LIGHT_METER_LUX_CHANGED: 'lightMeter:luxChanged',
  LIGHT_METER_EV_CHANGED: 'lightMeter:evChanged',
  LIGHT_METER_MODE_CHANGED: 'lightMeter:modeChanged', // e.g., Lux, EV, Camera
  LIGHT_METER_VALUE_SOURCE_CHANGED: 'lightMeter:valueSourceChanged', // e.g., manual, slider, camera, scenario
  LIGHT_METER_CALIBRATION_CONSTANT_CHANGED: 'lightMeter:calibrationConstantChanged' as EventName<{ constant: number }>,

  // LightMeter Scenario/Condition related
  LIGHT_METER_ACTIVE_CONDITION_CHANGED: 'lightMeter:activeConditionChanged',
  LIGHT_METER_ACTIVE_SCENARIO_CHANGED: 'lightMeter:activeScenarioChanged',

  // LightMeter Camera (built-in sensor) related
  LIGHT_METER_CAMERA_STREAM_STARTED: 'lightMeter:cameraStreamStarted' as EventName<{ stream: MediaStream }>,
  LIGHT_METER_CAMERA_STREAM_STOPPED: 'lightMeter:cameraStreamStopped' as EventName<void>,
  LIGHT_METER_CAMERA_STREAM_ERROR: 'lightMeter:cameraStreamError' as EventName<{ error: Error }>,
  LIGHT_METER_CAMERA_CAPABILITIES_CHECKED: 'lightMeter:cameraCapabilitiesChecked',
  LIGHT_METER_BUILT_IN_READING_UPDATED: 'lightMeter:builtInReadingUpdated' as EventName<{ lux: number }>,
  LIGHT_METER_CAMERA_PERMISSION_GRANTED: 'lightMeter:cameraPermissionGranted' as EventName<void>,
  LIGHT_METER_CAMERA_PERMISSION_DENIED: 'lightMeter:cameraPermissionDenied' as EventName<{ error: Error }>,

  // Internal CameraMeter events (for communication between CameraMeter and LightMeter)
  INTERNAL_CAMERA_METER_STREAM_STARTED: 'internalCameraMeter:streamStarted' as EventName<{ stream: MediaStream }>,
  INTERNAL_CAMERA_METER_STREAM_STOPPED: 'internalCameraMeter:streamStopped' as EventName<void>,
  INTERNAL_CAMERA_METER_STREAM_ERROR: 'internalCameraMeter:streamError' as EventName<{ error: Error }>,
  INTERNAL_CAMERA_METER_PERMISSION_GRANTED: 'internalCameraMeter:permissionGranted' as EventName<void>,
  INTERNAL_CAMERA_METER_PERMISSION_DENIED: 'internalCameraMeter:permissionDenied' as EventName<{ error: Error }>,
  INTERNAL_CAMERA_METER_STATUS_CHANGED: 'internalCameraMeter:statusChanged' as EventName<{ status: import('../core/light-meter/interfaces/camera-meter.interface').CameraMeterStatus }>,
  INTERNAL_CAMERA_METER_READING_UPDATED: 'internalCameraMeter:readingUpdated' as EventName<{ lux: number }>,

  LIGHT_METER_CAMERA_STATUS_CHANGED: 'lightMeter:cameraStatusChanged' as EventName<{ status: import('../core/light-meter/interfaces/camera-meter.interface').CameraMeterStatus }>, // This is for CameraMeter's own status
  LIGHT_METER_STATUS_CHANGED: 'lightMeter:statusChanged' as EventName<{ status: ILightMeterStatus }>, // For LightMeter facade's overall status

  // Camera Module (Pinhole Camera Settings) related
  CAMERA_FSTOP_CHANGED: 'camera:fStopChanged',
  CAMERA_PINHOLE_DIAMETER_CHANGED: 'camera:pinholeDiameterChanged',
  CAMERA_FOCAL_LENGTH_CHANGED: 'camera:focalLengthChanged',
  CAMERA_SETTINGS_SAVED: 'camera:settingsSaved',
  CAMERA_SETTINGS_LOADED: 'camera:settingsLoaded',

  // Film Module related
  FILM_ISO_CHANGED: 'film:isoChanged',
  FILM_RECIPROCITY_PROFILE_CHANGED: 'film:reciprocityProfileChanged',
  FILM_SETTINGS_SAVED: 'film:settingsSaved',
  FILM_SETTINGS_LOADED: 'film:settingsLoaded',

  // Exposure Module related
  EXPOSURE_CALCULATED: 'exposure:calculated' as EventName<ExposureCalculatedPayload>,

  // Timer Module related
  TIMER_STARTED: 'timer:started',
  TIMER_STOPPED: 'timer:stopped',
  TIMER_PAUSED: 'timer:paused',
  TIMER_RESUMED: 'timer:resumed',
  TIMER_TICK: 'timer:tick', // Payload: { remainingSeconds }
  TIMER_FINISHED: 'timer:finished',
  TIMER_DURATION_SET: 'timer:durationSet', // Payload: { durationSeconds }
  TIMER_CONFIG_UPDATED: 'timer:configUpdated', // Payload: TimerState
  TIMER_ERROR: 'timer:error', // Added for general timer errors
  TIMER_RESET: 'timer:reset', // Added for timer reset events

  // General Application / UI related
  APP_INITIALIZED: 'app:initialized',
  UI_COMPONENT_INITIALIZED: 'ui:componentInitialized', // Payload: { componentName: string }
  USER_PREFERENCES_CHANGED: 'user:preferencesChanged', // e.g., calibration constant, theme
  NOTIFICATION_REQUESTED: 'ui:notificationRequested', // Payload: { message: string, type: 'info'|'warning'|'error' }
  ERROR_OCCURRED: 'app:errorOccurred', // Payload: { error: Error, context?: string }
});

// --- Exposure Event Payload Types ---
export type ExposureCalculatedPayload = IExposureCalculationData;

// --- Timer Event Payload Types ---
export interface TimerState {
  totalSeconds: number;
  remainingSeconds: number;
  isRunning: boolean;
  isPaused: boolean;
  isWakeLockEnabled: boolean;
  isWakeLockSupported: boolean;
  isWakeLockActive: boolean;
  formattedTime: string;
  formattedTotalTime: string; // Added for displaying total configured duration
}

export interface TimerTickPayload {
  remainingSeconds: number;
  totalSeconds: number;
}

export interface TimerDurationPayload {
  durationSeconds: number;
}

export interface ErrorPayload {
  message: string;
  error?: Error; // Optional underlying error object
};

// It's good practice to type the event map if possible, or at least the payloads.
// Example for a more strictly typed EventBus if you evolve it:
// interface AppEventMap {
//   [AppEvents.TIMER_TICK]: TimerTickPayload;
//   [AppEvents.TIMER_DURATION_SET]: TimerDurationPayload;
//   [AppEvents.TIMER_STARTED]: TimerState;
//   // ... other events
// }
