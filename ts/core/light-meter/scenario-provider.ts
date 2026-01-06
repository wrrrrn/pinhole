import { IScenario } from './interfaces/scenario.interface.js';
import { ILightingCondition } from './interfaces/lighting-condition.interface.js';
import { MeteringMode } from './interfaces/core-light-values.interface.js';

// --- Constants for IDs ---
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
  QUARTER_MOON: 'scen_quarter_moon',
  FULL_MOON: 'scen_full_moon',
  RURAL_NIGHT: 'scen_rural_night',
  DISTANT_CITY_GLOW: 'scen_distant_city_glow',
  STREET_LIGHTS: 'scen_street_lights',
  // Twilight
  BLUE_HOUR: 'scen_blue_hour',
  DEEP_TWILIGHT: 'scen_deep_twilight',
  NAUTICAL_TWILIGHT: 'scen_nautical_twilight',
  CIVIL_TWILIGHT: 'scen_civil_twilight',
  GOLDEN_HOUR: 'scen_golden_hour',
  // Indoor Dim
  CANDLELIGHT: 'scen_candlelight',
  SINGLE_LAMP: 'scen_single_lamp',
  DIM_INTERIOR: 'scen_dim_interior',
  MUSEUM_LIGHTING: 'scen_museum_lighting',
  EVENING_LIVING_ROOM: 'scen_evening_living_room',
  // Indoor Normal
  HOME_INTERIOR: 'scen_home_interior',
  OFFICE_LIGHTING: 'scen_office_lighting',
  LIBRARY_LIGHTING: 'scen_library_lighting',
  RESTAURANT_INTERIOR: 'scen_restaurant_interior',
  CLASSROOM_LIGHTING: 'scen_classroom_lighting',
  // Indoor Bright
  BRIGHT_OFFICE: 'scen_bright_office',
  STORE_INTERIOR: 'scen_store_interior',
  MALL_INTERIOR: 'scen_mall_interior',
  STUDIO_LIGHTING: 'scen_studio_lighting',
  SUNLIT_ROOM: 'scen_sunlit_room',
  // Overcast
  HEAVY_OVERCAST: 'scen_heavy_overcast',
  MEDIUM_OVERCAST: 'scen_medium_overcast',
  LIGHT_RAIN: 'scen_light_rain',
  FOGGY_DAY: 'scen_foggy_day',
  PRE_STORM: 'scen_pre_storm',
  // Cloudy Bright
  LIGHT_OVERCAST: 'scen_light_overcast',
  BRIGHT_CLOUDY: 'scen_bright_cloudy',
  PARTLY_CLOUDY: 'scen_partly_cloudy',
  SCATTERED_CLOUDS: 'scen_scattered_clouds',
  BROKEN_CLOUDS: 'scen_broken_clouds',
  // Sunny Shade
  OPEN_SHADE: 'scen_open_shade',
  DEEP_SHADE: 'scen_deep_shade',
  BUILDING_SHADE: 'scen_building_shade',
  FOREST_CANOPY: 'scen_forest_canopy',
  NORTH_FACING: 'scen_north_facing',
  // Sunny Direct
  EARLY_MORNING_SUN: 'scen_early_morning_sun',
  LATE_AFTERNOON_SUN: 'scen_late_afternoon_sun',
  HAZY_SUN: 'scen_hazy_sun',
  DIRECT_SUN: 'scen_direct_sun',
  BRIGHT_REFLECTIONS: 'scen_bright_reflections',
} as const;

// Helper to calculate Lux from EV100
const evToLux = (ev: number): number => 2.5 * Math.pow(2, ev);

// --- Scenario Definitions ---
const SCENARIOS_DATA: Omit<IScenario, 'lux' | 'applicableModes' | 'isDefault'>[] = [
  // Night (EV -2 to 3)
  { id: SCENARIO_IDS.MOONLESS_NIGHT, name: 'Moonless Night', ev: -2, parentConditionId: CONDITION_IDS.NIGHT, description: 'Very dark night conditions with no moon visible.' },
  { id: SCENARIO_IDS.QUARTER_MOON, name: 'Quarter Moon', ev: -1, parentConditionId: CONDITION_IDS.NIGHT, description: 'Night with quarter moon illumination.' },
  { id: SCENARIO_IDS.FULL_MOON, name: 'Full Moon', ev: 0, parentConditionId: CONDITION_IDS.NIGHT, description: 'Night conditions with full moon illumination.' },
  { id: SCENARIO_IDS.RURAL_NIGHT, name: 'Rural Night', ev: 1, parentConditionId: CONDITION_IDS.NIGHT, description: 'Rural area with minimal light pollution.' },
  { id: SCENARIO_IDS.DISTANT_CITY_GLOW, name: 'Distant City Glow', ev: 2, parentConditionId: CONDITION_IDS.NIGHT, description: 'Night with distant city light glow visible.' },
  { id: SCENARIO_IDS.STREET_LIGHTS, name: 'Street Lights', ev: 3, parentConditionId: CONDITION_IDS.NIGHT, description: 'Urban night conditions with street lighting.' },
  
  // Twilight (EV 3.5 to 5)
  { id: SCENARIO_IDS.BLUE_HOUR, name: 'Blue Hour', ev: 3.5, parentConditionId: CONDITION_IDS.TWILIGHT, description: 'The blue hour just before sunrise or after sunset.' },
  { id: SCENARIO_IDS.DEEP_TWILIGHT, name: 'Deep Twilight', ev: 4, parentConditionId: CONDITION_IDS.TWILIGHT, description: 'Deep twilight conditions, sun well below horizon.' },
  { id: SCENARIO_IDS.NAUTICAL_TWILIGHT, name: 'Nautical Twilight', ev: 4.5, parentConditionId: CONDITION_IDS.TWILIGHT, description: 'Sun 6-12 degrees below horizon, horizon still visible.' },
  { id: SCENARIO_IDS.CIVIL_TWILIGHT, name: 'Civil Twilight', ev: 5, parentConditionId: CONDITION_IDS.TWILIGHT, description: 'Civil twilight with sun just below horizon.' },
  { id: SCENARIO_IDS.GOLDEN_HOUR, name: 'Golden Hour', ev: 5.5, parentConditionId: CONDITION_IDS.TWILIGHT, description: 'Rich golden light just after sunrise or before sunset.' },
  
  // Indoor Dim (EV 6 to 7)
  { id: SCENARIO_IDS.CANDLELIGHT, name: 'Candlelight', ev: 6, parentConditionId: CONDITION_IDS.INDOOR_DIM, description: 'Very dim indoor conditions with candle lighting only.' },
  { id: SCENARIO_IDS.SINGLE_LAMP, name: 'Single Lamp', ev: 6.3, parentConditionId: CONDITION_IDS.INDOOR_DIM, description: 'Room lit by a single lamp or light source.' },
  { id: SCENARIO_IDS.DIM_INTERIOR, name: 'Dim Interior', ev: 6.5, parentConditionId: CONDITION_IDS.INDOOR_DIM, description: 'Dim indoor conditions with minimal ambient lighting.' },
  { id: SCENARIO_IDS.MUSEUM_LIGHTING, name: 'Museum Lighting', ev: 7, parentConditionId: CONDITION_IDS.INDOOR_DIM, description: 'Controlled low lighting in museum exhibits.' },
  { id: SCENARIO_IDS.EVENING_LIVING_ROOM, name: 'Evening Living Room', ev: 7.5, parentConditionId: CONDITION_IDS.INDOOR_DIM, description: 'Typical living room in evening with mood lighting.' },
  
  // Indoor Normal (EV 8 to 9)
  { id: SCENARIO_IDS.HOME_INTERIOR, name: 'Home Interior', ev: 8, parentConditionId: CONDITION_IDS.INDOOR_NORMAL, description: 'Normal indoor conditions at home with standard lighting.' },
  { id: SCENARIO_IDS.OFFICE_LIGHTING, name: 'Office Lighting', ev: 8.5, parentConditionId: CONDITION_IDS.INDOOR_NORMAL, description: 'Normal office lighting conditions with fluorescent lights.' },
  { id: SCENARIO_IDS.LIBRARY_LIGHTING, name: 'Library Lighting', ev: 8.7, parentConditionId: CONDITION_IDS.INDOOR_NORMAL, description: 'Reading area in a library with task lighting.' },
  { id: SCENARIO_IDS.RESTAURANT_INTERIOR, name: 'Restaurant Interior', ev: 9, parentConditionId: CONDITION_IDS.INDOOR_NORMAL, description: 'Typical restaurant ambient lighting conditions.' },
  { id: SCENARIO_IDS.CLASSROOM_LIGHTING, name: 'Classroom Lighting', ev: 9.3, parentConditionId: CONDITION_IDS.INDOOR_NORMAL, description: 'Well-lit classroom with overhead lighting.' },
  
  // Indoor Bright (EV 10 to 11)
  { id: SCENARIO_IDS.BRIGHT_OFFICE, name: 'Bright Office', ev: 10, parentConditionId: CONDITION_IDS.INDOOR_BRIGHT, description: 'Bright office conditions with large windows and overhead lighting.' },
  { id: SCENARIO_IDS.STORE_INTERIOR, name: 'Store Interior', ev: 10.5, parentConditionId: CONDITION_IDS.INDOOR_BRIGHT, description: 'Bright retail store interior conditions with spotlights.' },
  { id: SCENARIO_IDS.MALL_INTERIOR, name: 'Mall Interior', ev: 11, parentConditionId: CONDITION_IDS.INDOOR_BRIGHT, description: 'Well-lit shopping mall with skylights and bright lighting.' },
  { id: SCENARIO_IDS.STUDIO_LIGHTING, name: 'Studio Lighting', ev: 10.3, parentConditionId: CONDITION_IDS.INDOOR_BRIGHT, description: 'Professional studio with controlled bright lighting.' },
  { id: SCENARIO_IDS.SUNLIT_ROOM, name: 'Sunlit Room', ev: 11.3, parentConditionId: CONDITION_IDS.INDOOR_BRIGHT, description: 'Indoor room with direct sunlight streaming through windows.' },
  
  // Overcast (EV 12 to 13)
  { id: SCENARIO_IDS.HEAVY_OVERCAST, name: 'Heavy Overcast', ev: 12, parentConditionId: CONDITION_IDS.OVERCAST, description: 'Heavy overcast conditions with dark, thick clouds.' },
  { id: SCENARIO_IDS.MEDIUM_OVERCAST, name: 'Medium Overcast', ev: 12.5, parentConditionId: CONDITION_IDS.OVERCAST, description: 'Medium overcast conditions with even cloud cover.' },
  { id: SCENARIO_IDS.LIGHT_RAIN, name: 'Light Rain', ev: 13, parentConditionId: CONDITION_IDS.OVERCAST, description: 'Overcast sky with light rain falling.' },
  { id: SCENARIO_IDS.FOGGY_DAY, name: 'Foggy Day', ev: 12.3, parentConditionId: CONDITION_IDS.OVERCAST, description: 'Foggy conditions with reduced visibility.' },
  { id: SCENARIO_IDS.PRE_STORM, name: 'Pre-Storm', ev: 11.7, parentConditionId: CONDITION_IDS.OVERCAST, description: 'Dark, ominous clouds before a storm.' },
  
  // Cloudy Bright (EV 13 to 14)
  { id: SCENARIO_IDS.LIGHT_OVERCAST, name: 'Light Overcast', ev: 13, parentConditionId: CONDITION_IDS.CLOUDY_BRIGHT, description: 'Light overcast conditions with high, thin clouds.' },
  { id: SCENARIO_IDS.BRIGHT_CLOUDY, name: 'Bright Cloudy', ev: 13.5, parentConditionId: CONDITION_IDS.CLOUDY_BRIGHT, description: 'Bright cloudy conditions with thin cloud cover diffusing sunlight.' },
  { id: SCENARIO_IDS.PARTLY_CLOUDY, name: 'Partly Cloudy', ev: 14, parentConditionId: CONDITION_IDS.CLOUDY_BRIGHT, description: 'Partly cloudy sky with occasional sun breaks.' },
  { id: SCENARIO_IDS.SCATTERED_CLOUDS, name: 'Scattered Clouds', ev: 13.7, parentConditionId: CONDITION_IDS.CLOUDY_BRIGHT, description: 'Sky with scattered clouds, mostly bright.' },
  { id: SCENARIO_IDS.BROKEN_CLOUDS, name: 'Broken Clouds', ev: 13.3, parentConditionId: CONDITION_IDS.CLOUDY_BRIGHT, description: 'Sky with broken cloud coverage, frequent sun.' },
  
  // Sunny Shade (EV 14 to 15)
  { id: SCENARIO_IDS.OPEN_SHADE, name: 'Open Shade', ev: 14, parentConditionId: CONDITION_IDS.SUNNY_SHADE, description: 'Open shade conditions on a sunny day, sky visible.' },
  { id: SCENARIO_IDS.DEEP_SHADE, name: 'Deep Shade', ev: 14.5, parentConditionId: CONDITION_IDS.SUNNY_SHADE, description: 'Deep shade conditions under dense trees.' },
  { id: SCENARIO_IDS.BUILDING_SHADE, name: 'Building Shade', ev: 15, parentConditionId: CONDITION_IDS.SUNNY_SHADE, description: 'Shade created by buildings on a sunny day.' },
  { id: SCENARIO_IDS.FOREST_CANOPY, name: 'Forest Canopy', ev: 14.3, parentConditionId: CONDITION_IDS.SUNNY_SHADE, description: 'Dappled light filtering through forest canopy.' },
  { id: SCENARIO_IDS.NORTH_FACING, name: 'North Facing', ev: 14.7, parentConditionId: CONDITION_IDS.SUNNY_SHADE, description: 'Consistent shade on north-facing subjects.' },
  
  // Sunny Direct (EV 15 to 16)
  { id: SCENARIO_IDS.EARLY_MORNING_SUN, name: 'Early Morning Sun', ev: 15, parentConditionId: CONDITION_IDS.SUNNY_DIRECT, description: 'Direct sunlight in early morning hours.' },
  { id: SCENARIO_IDS.LATE_AFTERNOON_SUN, name: 'Late Afternoon Sun', ev: 15.3, parentConditionId: CONDITION_IDS.SUNNY_DIRECT, description: 'Direct sunlight in late afternoon, warmer tones.' },
  { id: SCENARIO_IDS.HAZY_SUN, name: 'Hazy Sun', ev: 15.5, parentConditionId: CONDITION_IDS.SUNNY_DIRECT, description: 'Hazy sun conditions with atmospheric diffusion.' },
  { id: SCENARIO_IDS.DIRECT_SUN, name: 'Direct Sun', ev: 16, parentConditionId: CONDITION_IDS.SUNNY_DIRECT, description: 'Direct midday sun conditions, maximum brightness.' },
  { id: SCENARIO_IDS.BRIGHT_REFLECTIONS, name: 'Bright Reflections', ev: 15.7, parentConditionId: CONDITION_IDS.SUNNY_DIRECT, description: 'Direct sun with bright reflections from surfaces.' },
];

// --- Lighting Condition Definitions ---
const LIGHTING_CONDITIONS_DATA: Omit<ILightingCondition, 'scenarios' | 'minLux' | 'maxLux' | 'minEV' | 'maxEV'>[] = [
  // Night (EV -2 to 3)
  {
    id: CONDITION_IDS.NIGHT,
    name: 'Night',
    description: 'Night conditions, ranging from moonlit nights to street lighting.',
    conditionColor: '#001F3F',
    defaultScenarioId: SCENARIO_IDS.FULL_MOON,
  },
  // Twilight (EV 3.5 to 5)
  {
    id: CONDITION_IDS.TWILIGHT,
    name: 'Twilight',
    description: 'Twilight conditions, dawn or dusk.',
    conditionColor: '#0074D9',
    defaultScenarioId: SCENARIO_IDS.DEEP_TWILIGHT,
  },
  // Indoor Dim (EV 6 to 7)
  {
    id: CONDITION_IDS.INDOOR_DIM,
    name: 'Indoor Dim',
    description: 'Dimly lit indoor conditions.',
    conditionColor: '#3D9970',
    defaultScenarioId: SCENARIO_IDS.DIM_INTERIOR,
  },
  // Indoor Normal (EV 8 to 9)
  {
    id: CONDITION_IDS.INDOOR_NORMAL,
    name: 'Indoor Normal',
    description: 'Normal indoor lighting conditions.',
    conditionColor: '#2ECC40',
    defaultScenarioId: SCENARIO_IDS.OFFICE_LIGHTING,
  },
  // Indoor Bright (EV 10 to 11)
  {
    id: CONDITION_IDS.INDOOR_BRIGHT,
    name: 'Indoor Bright',
    description: 'Brightly lit indoor conditions.',
    conditionColor: '#FFDC00',
    defaultScenarioId: SCENARIO_IDS.BRIGHT_OFFICE,
  },
  // Overcast (EV 12 to 13)
  {
    id: CONDITION_IDS.OVERCAST,
    name: 'Overcast',
    description: 'Overcast outdoor conditions.',
    conditionColor: '#85144b',
    defaultScenarioId: SCENARIO_IDS.MEDIUM_OVERCAST,
  },
  // Cloudy Bright (EV 13 to 14)
  {
    id: CONDITION_IDS.CLOUDY_BRIGHT,
    name: 'Cloudy Bright',
    description: 'Bright cloudy outdoor conditions.',
    conditionColor: '#B10DC9',
    defaultScenarioId: SCENARIO_IDS.BRIGHT_CLOUDY,
  },
  // Sunny Shade (EV 14 to 15)
  {
    id: CONDITION_IDS.SUNNY_SHADE,
    name: 'Sunny Shade',
    description: 'Shaded areas on a sunny day.',
    conditionColor: '#F012BE',
    defaultScenarioId: SCENARIO_IDS.OPEN_SHADE,
  },
  // Sunny Direct (EV 15 to 16)
  {
    id: CONDITION_IDS.SUNNY_DIRECT,
    name: 'Sunny Direct',
    description: 'Direct sunlight conditions.',
    conditionColor: '#FF4136',
    defaultScenarioId: SCENARIO_IDS.DIRECT_SUN,
  },
];

export class ScenarioProvider {
  private static instance: ScenarioProvider;
  private readonly conditions: ILightingCondition[];
  private readonly scenarios: Map<string, IScenario>;

  private constructor() {
    this.scenarios = new Map<string, IScenario>();
    this.conditions = LIGHTING_CONDITIONS_DATA.map(conditionData => {
      const conditionScenarios: IScenario[] = SCENARIOS_DATA
        .filter(scenario => scenario.parentConditionId === conditionData.id)
        .map(scenarioBase => {
          const fullScenario: IScenario = {
            ...scenarioBase,
            lux: evToLux(scenarioBase.ev),
            isDefault: scenarioBase.id === conditionData.defaultScenarioId,
            applicableModes: [MeteringMode.Lux, MeteringMode.EV] // All scenarios applicable to Lux/EV for now
          };
          this.scenarios.set(fullScenario.id, fullScenario);
          return fullScenario;
        });

      let minLux = Infinity;
      let maxLux = -Infinity;
      let minEV = Infinity;
      let maxEV = -Infinity;

      conditionScenarios.forEach(s => {
        if (s.lux < minLux) minLux = s.lux;
        if (s.lux > maxLux) maxLux = s.lux;
        if (s.ev < minEV) minEV = s.ev;
        if (s.ev > maxEV) maxEV = s.ev;
      });

      return {
        ...conditionData,
        scenarios: conditionScenarios,
        minLux: minLux === Infinity ? 0 : minLux,
        maxLux: maxLux === -Infinity ? evToLux(18) : maxLux, // Default max if no scenarios
        minEV: minEV === Infinity ? -5 : minEV, // Default min EV if no scenarios
        maxEV: maxEV === -Infinity ? 20 : maxEV,   // Default max EV if no scenarios
      };
    });
  }

  public static getInstance(): ScenarioProvider {
    if (!ScenarioProvider.instance) {
      ScenarioProvider.instance = new ScenarioProvider();
    }
    return ScenarioProvider.instance;
  }

  public getConditions(): ILightingCondition[] {
    return this.conditions;
  }

  public getScenariosForCondition(conditionId: string): IScenario[] {
    const condition = this.conditions.find(c => c.id === conditionId);
    return condition ? condition.scenarios : [];
  }

  public getDefaultScenarioForCondition(conditionId: string): IScenario | undefined {
    const condition = this.conditions.find(c => c.id === conditionId);
    if (!condition) return undefined;
    return this.scenarios.get(condition.defaultScenarioId);
  }

  public getScenarioById(scenarioId: string): IScenario | undefined {
    return this.scenarios.get(scenarioId);
  }

  /**
   * Finds the closest specific scenario based on a given Lux or EV value
   * across all available scenarios in all conditions.
   * @param {number} value - The Lux or EV value to match.
   * @param {MeteringMode} mode - Specifies whether the value is Lux or EV.
   * @returns {IScenario | undefined} The closest matching lighting scenario, or undefined if no suitable match.
   */
  public findClosestScenario(value: number, mode: MeteringMode.Lux | MeteringMode.EV): IScenario | undefined {
    let closestScenario: IScenario | null = null;
    let minDifference = Infinity;

    for (const scenario of this.scenarios.values()) {
      const targetValue = mode === MeteringMode.Lux ? scenario.lux : scenario.ev;
      const difference = Math.abs(targetValue - value);

      if (difference < minDifference) {
        minDifference = difference;
        closestScenario = scenario;
      }
    }
    return closestScenario || this.scenarios.get(SCENARIO_IDS.LIGHT_OVERCAST); // Can be undefined if default is missing
  }

  /**
   * Provides a best-guess lighting scenario based on the current hour in London.
   * @param {Date} date - The current date and time.
   * @returns {IScenario} The estimated lighting scenario.
   */
  public getScenarioForTime(date: Date): IScenario {
    const currentHour = date.getHours(); // Assuming date is already in London time or UTC interpreted as London

    // Default to a general scenario if no specific time matches
    let bestGuessScenarioId: string = SCENARIO_IDS.LIGHT_OVERCAST;

    if (currentHour >= 0 && currentHour < 4) { // 00:00 - 03:59 (Night)
      bestGuessScenarioId = SCENARIO_IDS.MOONLESS_NIGHT;
    } else if (currentHour >= 4 && currentHour < 7) { // 04:00 - 06:59 (Twilight)
      bestGuessScenarioId = SCENARIO_IDS.DEEP_TWILIGHT;
    } else if (currentHour >= 7 && currentHour < 10) { // 07:00 - 09:59 (Morning)
      bestGuessScenarioId = SCENARIO_IDS.OPEN_SHADE;
    } else if (currentHour >= 10 && currentHour < 15) { // 10:00 - 14:59 (Midday)
      // Could add logic for 'HAZY_SUN' vs 'DIRECT_SUN' based on other factors if available
      bestGuessScenarioId = SCENARIO_IDS.HAZY_SUN; 
    } else if (currentHour >= 15 && currentHour < 18) { // 15:00 - 17:59 (Afternoon)
      bestGuessScenarioId = SCENARIO_IDS.OPEN_SHADE;
    } else if (currentHour >= 18 && currentHour < 21) { // 18:00 - 20:59 (Evening)
      bestGuessScenarioId = SCENARIO_IDS.DEEP_TWILIGHT;
    } else if (currentHour >= 21 && currentHour < 24) { // 21:00 - 23:59 (Late Evening)
      bestGuessScenarioId = SCENARIO_IDS.MOONLESS_NIGHT;
    }
    
    const scenario = this.scenarios.get(bestGuessScenarioId);
    // Should always find a scenario, but fallback if something went wrong with IDs
    return scenario || this.scenarios.get(SCENARIO_IDS.LIGHT_OVERCAST)!;
  }

  // --- Additional methods to satisfy IScenarioProvider ---
  
  public getConditionById(conditionId: string): ILightingCondition | undefined {
    return this.conditions.find(c => c.id === conditionId);
  }

  public getConditionForScenario(scenarioId: string): ILightingCondition | undefined {
    const scenario = this.getScenarioById(scenarioId);
    if (!scenario) return undefined;
    return this.conditions.find(c => c.id === scenario.parentConditionId);
  }

  public findClosestCondition(value: number, mode: MeteringMode.Lux | MeteringMode.EV): ILightingCondition | undefined {
    let closestCondition: ILightingCondition | null = null;
    let minDifference = Infinity;

    for (const condition of this.conditions) {
      // Use average of min/max for comparison, or default scenario's value if range is broad
      const conditionValue = mode === MeteringMode.Lux ? (condition.minLux + condition.maxLux) / 2 : (condition.minEV + condition.maxEV) / 2;
      const difference = Math.abs(conditionValue - value);

      if (difference < minDifference) {
        minDifference = difference;
        closestCondition = condition;
      }
    }
    return closestCondition || undefined; // Ensure undefined is possible
  }

  public getAdjacentCondition(currentConditionId: string, direction: 'next' | 'previous'): ILightingCondition | undefined {
    const currentIndex = this.conditions.findIndex(c => c.id === currentConditionId);
    if (currentIndex === -1) return undefined;

    if (direction === 'next') {
      return currentIndex < this.conditions.length - 1 ? this.conditions[currentIndex + 1] : undefined;
    } else { // previous
      return currentIndex > 0 ? this.conditions[currentIndex - 1] : undefined;
    }
  }

  public getScenariosForMode(mode: MeteringMode.Lux | MeteringMode.EV): IScenario[] {
    const allScenarios: IScenario[] = [];
    this.scenarios.forEach(scenario => {
      if (scenario.applicableModes.includes(mode)) {
        allScenarios.push(scenario);
      }
    });
    // If no scenarios specifically match the mode, we might return all scenarios or an empty array.
    // For now, returning only those that explicitly include the mode.
    // The original interface definition in the test file was `getScenariosForMode(mode: MeteringMode): IScenario[]`
    // which implies it might have been intended to filter by condition first then mode.
    // This implementation returns all scenarios across all conditions that support the mode.
    // This might need refinement based on actual usage.
    return allScenarios;
  }

  public getFallbackCondition(): ILightingCondition | null {
    // For now, return null. This could be a predefined general condition.
    // Example: return this.conditions.find(c => c.id === 'fallback_condition_id');
    // Or a statically defined one:
    // return {
    //   id: 'fallback-general',
    //   name: 'General Conditions',
    //   description: 'Default scenarios when no specific condition matches.',
    //   minLux: 0,
    //   maxLux: Infinity,
    //   scenarios: [
    //     { id: 'fallback-s1', name: 'Average Scene', ev: 12, lux: 2560, description: 'A general purpose scenario' }
    //   ]
    // };
    return null;
  }
}
