/**
 * @file Interface for the CoreLightValues module.
 * Defines the contract for managing fundamental light values (Lux, EV),
 * metering mode, and the source of the current value.
 */

import { IEventBus } from '../../../utils/event-bus.js';

// Define an enum for metering modes
export enum MeteringMode {
  Lux = 'lux',
  EV = 'ev',
  Camera = 'camera',
}

// Define an enum or type for value sources
export enum ValueSource {
  ManualInput = 'manual_input',
  Slider = 'slider',
  ScenarioPill = 'scenario_pill',
  CameraSensor = 'camera_sensor',
  Initialization = 'initialization', // For initial time-based estimate
  ConditionCycle = 'condition_cycle', // When cycling through conditions
  CoarseAdjustment = 'coarse_adjustment', // Coarse +/- buttons (condition jumping)
  FineAdjustment = 'fine_adjustment', // +/- buttons
  System = 'system', // For system-initiated changes (e.g., error recovery, permission denial)
  Unknown = 'unknown',
}

// --- Event Payloads for CoreLightValues ---
export interface ValueSetPayload {
  lux: number;
  ev: number;
  mode: MeteringMode;
  source: ValueSource;
}

export interface ModeChangedPayload {
  mode: MeteringMode;
  oldMode: MeteringMode; // Crucial for logic that depends on previous mode
  source: ValueSource;
}

export interface CalibrationChangedPayload {
  newK: number;
}

// --- Event Names for CoreLightValues ---
// Using a const object for event names to ensure type safety with EventBus
export const CoreLightValuesEvents = {
  VALUE_SET: 'coreLightValues/valueSet' as const,
  MODE_CHANGED: 'coreLightValues/modeChanged' as const,
  CALIBRATION_CHANGED: 'coreLightValues/calibrationChanged' as const,
} as const;

export interface ICoreLightValues {
  readonly eventBus: IEventBus; // To emit events

  // --- Properties / Getters ---
  getLux(): number;
  getEV(): number;
  getMode(): MeteringMode;
  getValueSource(): ValueSource;
  getCalibrationConstant(): number; // Example: if this module manages it

  // --- Setters / Actions ---
  setLux(lux: number, source: ValueSource): void;
  setEV(ev: number, source: ValueSource): void;
  setMode(mode: MeteringMode, source: ValueSource): void;
  setCalibrationConstant(constant: number): void; // Example

  // --- Utility ---
  // May include methods for conversion if not handled by a separate utility
  // e.g., internalLuxToEV(lux: number): number;
  // e.g., internalEVToLux(ev: number): number;

  // --- Lifecycle / State ---
  loadSettings?(): void; // If it manages its own persistent state (e.g., calibration constant)
  saveSettings?(): void;
}
