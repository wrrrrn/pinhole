import { EventBus, EventName, IEventBus } from '../../../utils/event-bus.js';
import { MeteringMode, ValueSource } from './core-light-values.interface.js';
import { ILightingCondition } from './lighting-condition.interface.js';
import { IScenario } from './scenario.interface.js';
import { CameraMeterStatus } from './camera-meter.interface.js';

// --- Re-exports from other interface files ---

// From core-light-values.interface.ts
export { MeteringMode, ValueSource, CoreLightValuesEvents } from './core-light-values.interface.js';
export type { ICoreLightValues, ValueSetPayload, ModeChangedPayload, CalibrationChangedPayload } from './core-light-values.interface.js';

// From scenario-provider.interface.ts
export type { IScenarioProvider } from './scenario-provider.interface';

// From camera-meter.interface.ts
export { CameraMeterStatus } from './camera-meter.interface.js';
export type { ICameraMeter } from './camera-meter.interface.js';

// From lighting-condition.interface.ts
export type { ILightingCondition } from './lighting-condition.interface.js';

// From scenario.interface.ts
export type { IScenario } from './scenario.interface.js';

export enum LightMeterStatus {
  Idle,
  Ready,      // Initialized and ready for operations
  Metering,   // Actively metering (e.g., camera stream active or manual input mode)
  Error,      // An error has occurred
  Disabled    // Functionality is disabled
}

export interface ILightMeterStatus {
  state: LightMeterStatus; // Overall state of the LightMeter
  lux: number;
  ev: number;
  mode: MeteringMode;
  condition: ILightingCondition | null;
  scenario: IScenario | null;
  valueSource: ValueSource; // Source of the current value
  cameraStatus: CameraMeterStatus;
  calibrationConstant: number;
  stream: MediaStream | null;
  lastError: string | null; // Last error message, if any
}

export interface ILightMeterReadings {
  lux: number;
  ev: number;
  mode: MeteringMode;
  scenario: IScenario | null;
  activeCondition: ILightingCondition | null;
}

/**
 * @file Interface for the LightMeter facade.
 * Defines the contract for interacting with the light metering system,
 * orchestrating CoreLightValues, ConditionsProvider, and CameraMeter.
 */
export interface ILightMeter {
  readonly eventBus: IEventBus;
  readonly activeCondition: ILightingCondition | null;
  readonly activeScenario: IScenario | null;
  readonly stream: MediaStream | null;
  readonly cameraMeterStatus: CameraMeterStatus;

  /**
   * Sets the current light value in Lux.
   * @param lux The light value in Lux.
   * @param source The source of this value change.
   */
  setLux(lux: number, source?: ValueSource): void;

  /**
   * Sets the current light value in EV (Exposure Value).
   * @param ev The light value in EV.
   * @param source The source of this value change.
   */
  setEV(ev: number, source?: ValueSource): void;

  /**
   * Sets the current metering mode (Lux, EV, or Camera).
   * @param mode The metering mode.
   * @param source The source of this mode change.
   */
  setMode(mode: MeteringMode, source?: ValueSource): void;

  /**
   * Sets the calibration constant for light calculations.
   * @param constant The calibration constant.
   */
  setCalibrationConstant(constant: number): void;

  /**
   * Requests permission to use the camera.
   * @returns A promise that resolves to true if permission is granted, false otherwise.
   */
  requestCameraPermission(): Promise<boolean>;

  /**
   * Starts the camera stream for light metering.
   * @returns A promise that resolves when the stream is started or fails.
   */
  startCamera(): Promise<void>;

  /**
   * Stops the camera stream.
   * @returns A promise that resolves when the stream is stopped or fails.
   */
  stopCamera(): Promise<void>;

  /**
   * Gets the current overall status of the light meter.
   * @returns An object containing the current lux, EV, mode, active condition/scenario,
   * camera status, calibration constant, and media stream.
   */
  getStatus(): ILightMeterStatus;

  /**
   * Method intended to be called by an external CameraMeter instance when it has a new lux reading.
   * This allows LightMeter to react to camera-based readings if the CameraMeter isn't using the EventBus for this specific update.
   * Prefer CameraMeter emitting AppEvents.LIGHT_METER_BUILT_IN_READING_UPDATED for consistency.
   * @param lux The new lux reading from the camera.
   */
  emitReadingUpdated(lux: number): void;

  /**
   * Checks if the camera is currently streaming.
   * @returns True if the camera is streaming, false otherwise.
   */
  isCameraStreaming(): boolean;

  /**
   * Gets the current essential readings from the light meter.
   * @returns An object containing current lux, EV, mode, active scenario, and active condition.
   */
  getCurrentReadings(): ILightMeterReadings;

  /**
   * Adjusts the current reading based on coarse or fine steps.
   * (Primarily for UI interaction)
   * @param adjustType 'coarse' or 'fine'.
   * @param adjustDirection 'increase' or 'decrease'.
   */
  adjustReading(adjustType: 'coarse' | 'fine', adjustDirection: 'increase' | 'decrease'): void;

  /**
   * Gets the minimum EV (Exposure Value) capability of the meter.
   * (Primarily for UI display)
   * @returns The minimum EV.
   */
  getMinEvCap(): number;

  /**
   * Gets the maximum EV (Exposure Value) capability of the meter.
   * (Primarily for UI display)
   * @returns The maximum EV.
   */
  getMaxEvCap(): number;

  /**
   * Gets available scenarios for the current mode or a specified mode.
   * (Primarily for UI display)
   * @param mode The metering mode to get scenarios for.
   * @returns An array of scenarios.
   */
  getAvailableScenarios(mode: MeteringMode): IScenario[];

  /**
   * Checks if the current light value was set directly from a scenario selection.
   * (Primarily for UI state)
   * @returns True if the value is from a scenario, false otherwise.
   */
  isCurrentValueFromScenario(): boolean;

  /**
   * Sets the light meter's value based on a selected scenario.
   * (Primarily for UI interaction)
   * @param scenarioId The ID of the scenario to use.
   * @param source The source of this value change (e.g., ScenarioPill).
   * @param mode The mode context (Lux or EV) for the scenario.
   */
  setValueFromScenario(scenarioId: string, source: ValueSource, mode: MeteringMode): void;
}
