/**
 * @file Unit tests for the ScenarioProvider class.
 */

import { ScenarioProvider } from '../scenario-provider.js';
import { MeteringMode } from '../interfaces/core-light-values.interface.js';
import { IScenario } from '../interfaces/scenario.interface.js';
import { ILightingCondition } from '../interfaces/lighting-condition.interface.js';

// Constants from scenario-provider.ts for reference in tests
const CONDITION_IDS = {
  NIGHT: 'cond_night',
  TWILIGHT: 'cond_twilight',
  INDOOR_DIM: 'cond_indoor_dim',
  INDOOR_NORMAL: 'cond_indoor_normal',
  INDOOR_BRIGHT: 'cond_indoor_bright',
  OVERCAST: 'cond_overcast',
  CLOUDY_BRIGHT: 'cond_cloudy_bright',
  SUNNY_SHADE: 'cond_sunny_shade',
  SUNNY_DIRECT: 'cond_sunny_direct',
} as const;

const SCENARIO_IDS = {
  // Night
  MOONLESS_NIGHT: 'scen_moonless_night',
  FULL_MOON: 'scen_full_moon',
  STREET_LIGHTS: 'scen_street_lights',
  // Twilight
  DEEP_TWILIGHT: 'scen_deep_twilight',
  CIVIL_TWILIGHT: 'scen_civil_twilight',
  // Indoor Dim
  CANDLELIGHT: 'scen_candlelight',
  DIM_INTERIOR: 'scen_dim_interior',
  // Indoor Normal
  HOME_INTERIOR: 'scen_home_interior',
  OFFICE_LIGHTING: 'scen_office_lighting',
  LIBRARY_LIGHTING: 'scen_library_lighting',
  // Indoor Bright
  BRIGHT_OFFICE: 'scen_bright_office',
  STORE_INTERIOR: 'scen_store_interior',
  // Overcast
  HEAVY_OVERCAST: 'scen_heavy_overcast',
  MEDIUM_OVERCAST: 'scen_medium_overcast',
  // Cloudy Bright
  LIGHT_OVERCAST: 'scen_light_overcast',
  BRIGHT_CLOUDY: 'scen_bright_cloudy',
  // Sunny Shade
  OPEN_SHADE: 'scen_open_shade',
  DEEP_SHADE: 'scen_deep_shade',
  // Sunny Direct
  HAZY_SUN: 'scen_hazy_sun',
  DIRECT_SUN: 'scen_direct_sun',
} as const;

const evToLux = (ev: number): number => 2.5 * Math.pow(2, ev);

describe('ScenarioProvider', () => {
  let provider: ScenarioProvider;

  beforeEach(() => {
    // ScenarioProvider is a singleton
    provider = ScenarioProvider.getInstance();
  });

  describe('Getters', () => {
    test('getConditions() should return all lighting conditions', () => {
      const conditions: ILightingCondition[] = provider.getConditions();
      expect(conditions).toBeInstanceOf(Array);
      expect(conditions.length).toBe(9); // 9 conditions now
      expect(conditions.find(c => c.id === CONDITION_IDS.NIGHT)?.name).toBe('Night');
      expect(conditions.find(c => c.id === CONDITION_IDS.SUNNY_DIRECT)?.name).toBe('Sunny Direct');
    });

    test('getScenariosForCondition() should return scenarios for a valid condition ID', () => {
      const scenarios: IScenario[] = provider.getScenariosForCondition(CONDITION_IDS.NIGHT);
      expect(scenarios).toBeInstanceOf(Array);
      expect(scenarios.length).toBe(6); // All night scenarios in provider
      expect(scenarios.every(s => s.parentConditionId === CONDITION_IDS.NIGHT)).toBe(true);
    });

    test('getScenariosForCondition() should return an empty array for an invalid condition ID', () => {
      const scenarios: IScenario[] = provider.getScenariosForCondition('invalid_condition_id');
      expect(scenarios).toEqual([]);
    });

    test('getScenarioById() should return the correct scenario or undefined', () => {
      const scenario = provider.getScenarioById(SCENARIO_IDS.DIRECT_SUN);
      expect(scenario).toBeDefined();
      expect(scenario?.name).toBe('Direct Sun');
      expect(scenario?.ev).toBe(16);
      expect(scenario?.lux).toBeCloseTo(evToLux(16));
      expect(provider.getScenarioById('non_existent_scenario_id')).toBeUndefined();
    });

    test('getDefaultScenarioForCondition() should return the default scenario or undefined', () => {
      // Night's default is MOONLESS_NIGHT (EV -2)
      const nightDefault = provider.getDefaultScenarioForCondition(CONDITION_IDS.NIGHT);
      expect(nightDefault).toBeDefined();
      expect(nightDefault?.id).toBe(SCENARIO_IDS.FULL_MOON);
      expect(nightDefault?.name).toBe('Full Moon');
      expect(nightDefault?.isDefault).toBe(true);
      expect(nightDefault?.parentConditionId).toBe(CONDITION_IDS.NIGHT);

      // Indoor Normal's default is OFFICE_LIGHTING (EV 8.5)
      const indoorDefault = provider.getDefaultScenarioForCondition(CONDITION_IDS.INDOOR_NORMAL);
      expect(indoorDefault).toBeDefined();
      expect(indoorDefault?.id).toBe(SCENARIO_IDS.OFFICE_LIGHTING);
      expect(indoorDefault?.isDefault).toBe(true);

      expect(provider.getDefaultScenarioForCondition('non_existent_condition')).toBeUndefined();
    });
  });

  describe('findClosestScenario (EV)', () => {
    test('should handle EV values below the lowest known scenario', () => {
      // Lowest EV in data is MOONLESS_NIGHT (EV -2)
      const scenario = provider.findClosestScenario(-5, MeteringMode.EV);
      expect(scenario?.id).toBe(SCENARIO_IDS.MOONLESS_NIGHT);
      expect(scenario?.ev).toBe(-2);
    });

    test('should handle EV values above the highest known scenario', () => {
      // Highest EV in data is DIRECT_SUN (EV 16)
      const scenario = provider.findClosestScenario(20, MeteringMode.EV);
      expect(scenario?.id).toBe(SCENARIO_IDS.DIRECT_SUN);
      expect(scenario?.ev).toBe(16);
    });

    test('should find the closest EV scenario for values within range', () => {
      // Test EV 8.5 (should be closer to HOME_INTERIOR at EV 8 or OFFICE_LIGHTING at EV 9)
      const scenario = provider.findClosestScenario(8.5, MeteringMode.EV);
      expect(scenario).toBeDefined();
      expect([SCENARIO_IDS.HOME_INTERIOR, SCENARIO_IDS.OFFICE_LIGHTING]).toContain(scenario?.id);
      
      // Test EV 12 (should match HEAVY_OVERCAST or MEDIUM_OVERCAST exactly)
      const exactMatch = provider.findClosestScenario(12, MeteringMode.EV);
      expect(exactMatch).toBeDefined();
      expect([SCENARIO_IDS.HEAVY_OVERCAST, SCENARIO_IDS.MEDIUM_OVERCAST]).toContain(exactMatch?.id);
    });

    test('should handle exact EV matches', () => {
      // Test exact match for FULL_MOON (EV 0)
      const scenario = provider.findClosestScenario(0, MeteringMode.EV);
      expect(scenario?.id).toBe(SCENARIO_IDS.FULL_MOON);
      expect(scenario?.ev).toBe(0);
    });
  });

  describe('findClosestScenario (Lux)', () => {
    test('should handle Lux values below the lowest known scenario', () => {
      // Lowest lux is from MOONLESS_NIGHT
      const scenario = provider.findClosestScenario(0.1, MeteringMode.Lux);
      expect(scenario?.id).toBe(SCENARIO_IDS.MOONLESS_NIGHT);
    });

    test('should handle Lux values above the highest known scenario', () => {
      // Highest lux is from DIRECT_SUN
      const scenario = provider.findClosestScenario(200000, MeteringMode.Lux);
      expect(scenario?.id).toBe(SCENARIO_IDS.DIRECT_SUN);
    });

    test('should find the closest Lux scenario for values within range', () => {
      // Test lux value around 1000 (should be close to HOME_INTERIOR, OFFICE_LIGHTING or LIBRARY_LIGHTING)
      const scenario = provider.findClosestScenario(1000, MeteringMode.Lux);
      expect(scenario).toBeDefined();
      expect([SCENARIO_IDS.HOME_INTERIOR, SCENARIO_IDS.OFFICE_LIGHTING, SCENARIO_IDS.LIBRARY_LIGHTING]).toContain(scenario?.id);
    });

    test('should handle exact Lux matches (or very close due to float conversion)', () => {
      // Test lux for EV 10 (2560 lux)
      const scenario = provider.findClosestScenario(2560, MeteringMode.Lux);
      expect(scenario).toBeDefined();
      expect(scenario?.ev).toBe(10);
    });
  });

  describe('getScenarioForTime', () => {
    test('should return MOONLESS_NIGHT for early morning hours (0-3)', () => {
      expect(provider.getScenarioForTime(new Date(2024, 0, 1, 0, 0, 0))?.id).toBe(SCENARIO_IDS.MOONLESS_NIGHT);
      expect(provider.getScenarioForTime(new Date(2024, 0, 1, 2, 0, 0))?.id).toBe(SCENARIO_IDS.MOONLESS_NIGHT);
      expect(provider.getScenarioForTime(new Date(2024, 0, 1, 3, 0, 0))?.id).toBe(SCENARIO_IDS.MOONLESS_NIGHT);
    });

    test('should return DEEP_TWILIGHT for dawn hours (4-6)', () => {
      expect(provider.getScenarioForTime(new Date(2024, 0, 1, 4, 0, 0))?.id).toBe(SCENARIO_IDS.DEEP_TWILIGHT);
      expect(provider.getScenarioForTime(new Date(2024, 0, 1, 5, 0, 0))?.id).toBe(SCENARIO_IDS.DEEP_TWILIGHT);
      expect(provider.getScenarioForTime(new Date(2024, 0, 1, 6, 0, 0))?.id).toBe(SCENARIO_IDS.DEEP_TWILIGHT);
    });

    test('should return OPEN_SHADE for morning hours (7-9)', () => {
      expect(provider.getScenarioForTime(new Date(2024, 0, 1, 7, 0, 0))?.id).toBe(SCENARIO_IDS.OPEN_SHADE);
      expect(provider.getScenarioForTime(new Date(2024, 0, 1, 8, 0, 0))?.id).toBe(SCENARIO_IDS.OPEN_SHADE);
      expect(provider.getScenarioForTime(new Date(2024, 0, 1, 9, 0, 0))?.id).toBe(SCENARIO_IDS.OPEN_SHADE);
    });

    test('should return HAZY_SUN for midday hours (10-14)', () => {
      expect(provider.getScenarioForTime(new Date(2024, 0, 1, 10, 0, 0))?.id).toBe(SCENARIO_IDS.HAZY_SUN);
      expect(provider.getScenarioForTime(new Date(2024, 0, 1, 12, 0, 0))?.id).toBe(SCENARIO_IDS.HAZY_SUN);
      expect(provider.getScenarioForTime(new Date(2024, 0, 1, 14, 0, 0))?.id).toBe(SCENARIO_IDS.HAZY_SUN);
    });

    test('should return OPEN_SHADE for afternoon hours (15-17)', () => {
      expect(provider.getScenarioForTime(new Date(2024, 0, 1, 15, 0, 0))?.id).toBe(SCENARIO_IDS.OPEN_SHADE);
      expect(provider.getScenarioForTime(new Date(2024, 0, 1, 16, 0, 0))?.id).toBe(SCENARIO_IDS.OPEN_SHADE);
      expect(provider.getScenarioForTime(new Date(2024, 0, 1, 17, 0, 0))?.id).toBe(SCENARIO_IDS.OPEN_SHADE);
    });

    test('should return DEEP_TWILIGHT for evening hours (18-20)', () => {
      expect(provider.getScenarioForTime(new Date(2024, 0, 1, 18, 0, 0))?.id).toBe(SCENARIO_IDS.DEEP_TWILIGHT);
      expect(provider.getScenarioForTime(new Date(2024, 0, 1, 19, 0, 0))?.id).toBe(SCENARIO_IDS.DEEP_TWILIGHT);
      expect(provider.getScenarioForTime(new Date(2024, 0, 1, 20, 0, 0))?.id).toBe(SCENARIO_IDS.DEEP_TWILIGHT);
    });

    test('should return MOONLESS_NIGHT for late evening/night hours (21-23)', () => {
      expect(provider.getScenarioForTime(new Date(2024, 0, 1, 21, 0, 0))?.id).toBe(SCENARIO_IDS.MOONLESS_NIGHT);
      expect(provider.getScenarioForTime(new Date(2024, 0, 1, 22, 0, 0))?.id).toBe(SCENARIO_IDS.MOONLESS_NIGHT);
      expect(provider.getScenarioForTime(new Date(2024, 0, 1, 23, 0, 0))?.id).toBe(SCENARIO_IDS.MOONLESS_NIGHT);
    });
  });

  describe('Additional methods', () => {
    test('getConditionById() should return the correct condition or undefined', () => {
      const condition = provider.getConditionById(CONDITION_IDS.INDOOR_NORMAL);
      expect(condition).toBeDefined();
      expect(condition?.name).toBe('Indoor Normal');
      expect(condition?.id).toBe(CONDITION_IDS.INDOOR_NORMAL);
      
      expect(provider.getConditionById('invalid_id')).toBeUndefined();
    });

    test('getConditionForScenario() should return the parent condition for a scenario', () => {
      const condition = provider.getConditionForScenario(SCENARIO_IDS.HOME_INTERIOR);
      expect(condition).toBeDefined();
      expect(condition?.id).toBe(CONDITION_IDS.INDOOR_NORMAL);
      
      // Test with invalid scenario
      expect(provider.getConditionForScenario('invalid_scenario')).toBeUndefined();
    });

    test('findClosestCondition() should find the closest condition by EV', () => {
      // Test with EV 8 (should be Indoor Normal)
      const condition = provider.findClosestCondition(8, MeteringMode.EV);
      expect(condition).toBeDefined();
      expect(condition?.id).toBe(CONDITION_IDS.INDOOR_NORMAL);
      
      // Test with EV -1 (should be closest to Night)
      const nightCondition = provider.findClosestCondition(-1, MeteringMode.EV);
      expect(nightCondition).toBeDefined();
      expect(nightCondition?.id).toBe(CONDITION_IDS.NIGHT);
    });

    test('findClosestCondition() should find the closest condition by Lux', () => {
      // Test with high lux value (should be closest to Sunny Direct)
      const condition = provider.findClosestCondition(100000, MeteringMode.Lux);
      expect(condition).toBeDefined();
      expect(condition?.id).toBe(CONDITION_IDS.SUNNY_DIRECT);
      
      // Test with low lux value (should be closest to Night)
      const nightCondition = provider.findClosestCondition(1, MeteringMode.Lux);
      expect(nightCondition).toBeDefined();
      expect(nightCondition?.id).toBe(CONDITION_IDS.NIGHT);
    });

    test('getAdjacentCondition() should return next/previous conditions', () => {
      // Test getting next condition from Indoor Normal
      const nextCondition = provider.getAdjacentCondition(CONDITION_IDS.INDOOR_NORMAL, 'next');
      expect(nextCondition).toBeDefined();
      expect(nextCondition?.id).toBe(CONDITION_IDS.INDOOR_BRIGHT);
      
      // Test getting previous condition from Indoor Normal
      const prevCondition = provider.getAdjacentCondition(CONDITION_IDS.INDOOR_NORMAL, 'previous');
      expect(prevCondition).toBeDefined();
      expect(prevCondition?.id).toBe(CONDITION_IDS.INDOOR_DIM);
      
      // Test boundaries
      const noPrev = provider.getAdjacentCondition(CONDITION_IDS.NIGHT, 'previous');
      expect(noPrev).toBeUndefined();
      
      const noNext = provider.getAdjacentCondition(CONDITION_IDS.SUNNY_DIRECT, 'next');
      expect(noNext).toBeUndefined();
      
      // Test invalid condition ID
      expect(provider.getAdjacentCondition('invalid_id', 'next')).toBeUndefined();
    });

    test('getScenariosForMode() should return scenarios that support the given mode', () => {
      // All scenarios should support both EV and Lux modes based on the implementation
      const evScenarios = provider.getScenariosForMode(MeteringMode.EV);
      expect(evScenarios.length).toBeGreaterThan(0);
      
      const luxScenarios = provider.getScenariosForMode(MeteringMode.Lux);
      expect(luxScenarios.length).toBeGreaterThan(0);
      
      // Check that returned scenarios have the mode in their applicableModes
      evScenarios.forEach(scenario => {
        expect(scenario.applicableModes).toContain(MeteringMode.EV);
      });
      
      luxScenarios.forEach(scenario => {
        expect(scenario.applicableModes).toContain(MeteringMode.Lux);
      });
    });

    test('getFallbackCondition() should return null', () => {
      // Based on the implementation, this currently returns null
      const fallback = provider.getFallbackCondition();
      expect(fallback).toBeNull();
    });
  });
});
