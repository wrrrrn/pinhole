import { MeteringMode, ValueSource } from './core-light-values.interface';
import { IScenario } from './scenario.interface';
import { ILightingCondition } from './lighting-condition.interface';

/**
 * @interface ILightMeterReadings
 * Defines the structure for the comprehensive readings object provided by the LightMeter.
 */
export interface ILightMeterReadings {
  lux: number | null;
  ev: number | null;
  scenario: IScenario | null;
  activeCondition?: ILightingCondition;
  mode: MeteringMode;
  cameraLux: number | null;
  source: ValueSource;
  activeScenario: IScenario | null;
  isValueFromScenario: boolean;
}
