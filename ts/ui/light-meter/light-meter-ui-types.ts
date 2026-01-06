import { IUIComponentElements } from '../core/ui-component.js';

/**
 * Element references for the Light Meter UI
 */
export interface LightMeterUIElements extends IUIComponentElements {
  // Mode tabs
  modeTabs: HTMLElement;
  luxModeButton: HTMLButtonElement;
  evModeButton: HTMLButtonElement;
  cameraModeButton: HTMLButtonElement;
  
  // Display elements
  mainValueArea: HTMLElement;
  valueDisplayMain: HTMLElement;
  primaryValueLine: HTMLElement;
  primaryValueDisplay: HTMLElement;
  primaryUnitDisplay: HTMLElement;
  scenarioNameDisplay: HTMLElement;
  secondaryValueDisplay: HTMLElement;
  
  // Visual scale
  visualScaleContainer: HTMLElement;
  gradientBar: HTMLElement;
  gradientMarker: HTMLElement;
  
  // Condition pills
  conditionPills: HTMLElement;
  
  // Manual controls
  manualControls: HTMLElement;
  decreaseCoarseButton: HTMLButtonElement;
  increaseCoarseButton: HTMLButtonElement;
  decreaseFineButton: HTMLButtonElement;
  increaseFineButton: HTMLButtonElement;
  
  // Camera elements
  cameraControls: HTMLElement;
  cameraOverlayButtons: HTMLElement;
  startCameraButton: HTMLButtonElement;
  stopCameraButton: HTMLButtonElement;
  cameraVideoElement: HTMLVideoElement;
  cameraStreamError: HTMLElement;
}

/**
 * Types of adjustments for light meter readings
 */
export type AdjustmentType = 'coarse' | 'fine';

/**
 * Directions for adjusting light meter readings
 */
export type AdjustmentDirection = 'increase' | 'decrease';

/**
 * Gradient stop colors configuration
 */
export interface GradientStop {
  position: number; // 0-100
  color: string;    // hex color
}
