/**
 * @file Interface for a LightingCondition.
 * Defines a broader category of lighting (e.g., "Bright Sunlight", "Overcast")
 * which contains multiple specific Scenarios.
 */

import { IScenario } from './scenario.interface';

export interface ILightingCondition {
  readonly id: string; // e.g., 'bright_sunlight'
  readonly name: string; // e.g., "Bright Sunlight"
  readonly description?: string;
  readonly scenarios: IScenario[];
  /** 
   * The ID of the scenario that should be considered the default or representative 
   * for this condition (e.g., for setting an initial value when this condition is selected).
   */
  readonly defaultScenarioId: string; 
  // Added properties for rendering category indicators
  readonly minLux: number;
  readonly maxLux: number;
  readonly minEV: number;
  readonly maxEV: number;
  readonly conditionColor: string;
}
