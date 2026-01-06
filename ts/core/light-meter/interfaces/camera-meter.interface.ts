/**
 * @file Interface for the CameraMeter module.
 * Defines the contract for a camera-based light meter.
 */

import { IEventBus } from '../../../utils/event-bus.js';

// Enum for camera meter status
export enum CameraMeterStatus {
  Idle = 'idle',
  RequestingPermission = 'requesting_permission',
  PermissionDenied = 'permission_denied',
  StartingStream = 'starting_stream',
  Streaming = 'streaming',
  StoppingStream = 'stopping_stream',
  Error = 'error',
}

export interface ICameraMeter {
  readonly eventBus: IEventBus; // For emitting camera-specific events

  // --- Properties / Getters ---
  /**
   * Gets the current status of the camera meter.
   */
  getStatus(): CameraMeterStatus;

  /**
   * Checks if the camera stream is currently active.
   * @returns True if streaming, false otherwise.
   */
  isStreaming(): boolean;

  /**
   * Checks if camera permission has been granted.
   * Potentially more complex if permission can be revoked.
   * @returns True if permission is granted, false otherwise.
   */
  hasPermission(): boolean;

  // --- Actions ---
  /**
   * Requests camera permission from the user if not already granted.
   * Emits AppEvents.LIGHT_METER_CAMERA_PERMISSION_GRANTED or AppEvents.LIGHT_METER_CAMERA_PERMISSION_DENIED.
   * @returns A promise that resolves when the permission request is complete.
   */
  requestPermission(): Promise<boolean>;

  /**
   * Starts the camera stream for light metering.
   * This may implicitly request permission if not already granted.
   * Emits AppEvents.LIGHT_METER_CAMERA_STREAM_STARTED on success,
   * AppEvents.LIGHT_METER_CAMERA_STREAM_ERROR on failure.
   * New Lux readings will be emitted via AppEvents.LIGHT_METER_BUILT_IN_READING_UPDATED.
   * @returns A promise that resolves when the stream has started or fails to start.
   */
  startStream(): Promise<void>;

  /**
   * Stops the camera stream.
   * Emits AppEvents.LIGHT_METER_CAMERA_STREAM_STOPPED.
   * @returns A promise that resolves when the stream has been stopped.
   */
  stopStream(): Promise<void>;

  // --- Configuration (Optional) ---
  /**
   * Sets a calibration factor for the camera-derived Lux values, if applicable.
   * @param factor - The calibration factor.
   */
  setCalibrationFactor?(factor: number): void;

  /**
   * Gets the current calibration factor.
   */
  getCalibrationFactor?(): number | undefined;
}
