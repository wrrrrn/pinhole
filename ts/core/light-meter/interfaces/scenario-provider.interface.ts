/**
 * @file Interface for the ScenarioProvider module.
 * Defines the contract for managing and providing categorized lighting conditions
 * and their specific scenarios.
 */

import { MeteringMode } from './core-light-values.interface';
import { ILightingCondition } from './lighting-condition.interface';
import { IScenario } from './scenario.interface';

export { ILightingCondition, IScenario }; // Re-export for consumers

export interface IScenarioProvider {
  // --- Condition and Scenario Accessors ---
  /**
   * Retrieves all available lighting conditions (categories).
   * @returns An array of ILightingCondition objects.
   */
  getConditions(): ILightingCondition[];

  /**
   * Finds a lighting condition (category) by its unique ID.
   * @param conditionId - The ID of the condition to find.
   * @returns The ILightingCondition object if found, otherwise undefined.
   */
  getConditionById(conditionId: string): ILightingCondition | undefined;

  /**
   * Retrieves all scenarios for a given lighting condition ID.
   * @param conditionId - The ID of the parent lighting condition.
   * @returns An array of IScenario objects, or an empty array if condition not found.
   */
  getScenariosForCondition(conditionId: string): IScenario[];

  /**
   * Finds a specific scenario by its unique ID across all conditions.
   * @param scenarioId - The ID of the scenario to find.
   * @returns The IScenario object if found, otherwise undefined.
   */
  getScenarioById(scenarioId: string): IScenario | undefined;

  /**
   * Finds the parent lighting condition for a given scenario ID.
   * @param scenarioId - The ID of the scenario.
   * @returns The ILightingCondition object if the scenario and its parent condition are found, otherwise undefined.
   */
  getConditionForScenario(scenarioId: string): ILightingCondition | undefined;

  /**
   * Retrieves the default scenario for a given lighting condition ID.
   * This is typically used when a condition is first selected.
   * @param conditionId - The ID of the lighting condition.
   * @returns The default IScenario for that condition, or undefined if not found.
   */
  getDefaultScenarioForCondition(conditionId: string): IScenario | undefined;

  // --- Value-based Lookups and Cycling ---
  /**
   * Finds the closest specific scenario based on a given Lux or EV value
   * across all available scenarios in all conditions.
   * @param value - The Lux or EV value.
   * @param mode - The current metering mode (Lux or EV).
   * @returns The closest IScenario object, or undefined if no suitable match.
   */
  findClosestScenario(value: number, mode: MeteringMode.Lux | MeteringMode.EV): IScenario | undefined;

  /**
   * Finds the lighting condition (category) whose range of Lux/EV values is most relevant
   * to the given Lux or EV value. This is useful for determining the general lighting category.
   * @param value - The Lux or EV value.
   * @param mode - The current metering mode (Lux or EV).
   * @returns The closest ILightingCondition object, or undefined if no suitable match.
   */
  findClosestCondition(value: number, mode: MeteringMode.Lux | MeteringMode.EV): ILightingCondition | undefined;

  /**
   * Gets the next or previous lighting condition (category) relative to a current one,
   * suitable for coarse cycling through conditions.
   * @param currentConditionId - The ID of the current condition.
   * @param direction - 'next' or 'previous'.
   * @returns The next/previous ILightingCondition or undefined if at the end/start.
   */
  getAdjacentCondition(
    currentConditionId: string,
    direction: 'next' | 'previous'
  ): ILightingCondition | undefined;

  /**
   * Retrieves all scenarios for a given metering mode.
   * @param mode - The metering mode (Lux or EV).
   * @returns An array of IScenario objects.
   */
  getScenariosForMode(mode: MeteringMode): IScenario[];

  /**
   * Gets the scenario that best matches the current time of day.
   * @param date - The current date and time.
   * @returns The IScenario that is most appropriate for the given time.
   */
  getScenarioForTime(date: Date): IScenario;

  /**
   * Retrieves the fallback lighting condition.
   * @returns The fallback ILightingCondition object, or null if not found.
   */
  getFallbackCondition(): ILightingCondition | null;

  // --- Optional: Configuration/Management (if data isn't static) ---
  // loadData?(source: any): void;
}
