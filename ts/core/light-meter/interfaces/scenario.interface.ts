import { MeteringMode } from './core-light-values.interface';

/**
 * Represents a specific lighting scenario within a broader condition.
 * e.g., "Direct Sun on Snow" within "Direct Sunlight".
 * Provides specific Lux and EV values for precise metering.
 */
export interface IScenario {
  readonly id: string;
  readonly name: string;
  readonly description?: string;
  readonly lux: number;
  readonly ev: number; // EV at ISO 100
  readonly isDefault: boolean;
  readonly parentConditionId: string;
  readonly applicableModes: MeteringMode[];
}
