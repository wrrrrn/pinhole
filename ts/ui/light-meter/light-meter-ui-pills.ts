import { MeteringMode, ValueSource } from '../../core/light-meter/interfaces/core-light-values.interface.js';
import { ILightingCondition } from '../../core/light-meter/interfaces/lighting-condition.interface.js';
import { IScenario } from '../../core/light-meter/interfaces/scenario.interface.js';
import { LightMeter } from '../../core/light-meter/light-meter.js';

/**
 * Handles the rendering and interaction of scenario and lighting condition pills
 * in the Light Meter UI.
 */
export class LightMeterPillsHandler {
  private readonly lightMeter: LightMeter;
  private readonly conditionPillsContainer: HTMLElement;

  /**
   * Create pills handler with dependencies
   */
  constructor(lightMeter: LightMeter, conditionPillsContainer: HTMLElement) {
    this.lightMeter = lightMeter;
    this.conditionPillsContainer = conditionPillsContainer;
  }

  /**
   * Generates a consistent color based on a scenario object or ID
   * @param scenarioOrId The scenario object or ID to generate a color for
   * @returns A hex color code
   */
  public getScenarioColor(scenarioOrId: IScenario | string): string {
    // Extract the ID from the input
    const scenarioId = typeof scenarioOrId === 'string' ? scenarioOrId : scenarioOrId.id;
    
    // Check if it's a scenario object and has a colorHex property
    if (typeof scenarioOrId !== 'string') {
      const colorHex = (scenarioOrId as any).colorHex;
      if (colorHex) {
        return colorHex;
      }
    }
    
    // Generate a hash from the scenario ID
    let hash = 0;
    for (let i = 0; i < scenarioId.length; i++) {
      hash = ((hash << 5) - hash) + scenarioId.charCodeAt(i);
      hash |= 0; // Convert to 32-bit integer
    }
    
    // Pre-defined palette of accessible and visually appealing colors
    const colorPalette: string[] = [
      '#4285F4', // Google Blue
      '#EA4335', // Google Red
      '#FBBC05', // Google Yellow
      '#34A853', // Google Green
      '#673AB7', // Deep Purple
      '#3F51B5', // Indigo
      '#2196F3', // Blue
      '#03A9F4', // Light Blue
      '#00BCD4', // Cyan
      '#009688', // Teal
      '#4CAF50', // Green
      '#8BC34A', // Light Green
      '#CDDC39', // Lime
      '#FFEB3B', // Yellow
      '#FFC107', // Amber
      '#FF9800', // Orange
      '#FF5722', // Deep Orange
      '#795548', // Brown
      '#607D8B'  // Blue Grey
    ];
    
    // Use the hash to pick a color from the palette
    const colorIndex = Math.abs(hash) % colorPalette.length;
    return colorPalette[colorIndex];
  }

  /**
   * Renders scenario pills for the active lighting condition
   */
  public renderScenarioPills(currentMode: MeteringMode, currentValue: number, valueSource: ValueSource): void {
    if (!this.conditionPillsContainer || !this.lightMeter.activeCondition) {
      if (this.conditionPillsContainer) {
        this.conditionPillsContainer.innerHTML = '';
      }
      return;
    }
    
    this.conditionPillsContainer.innerHTML = '';
    const activeCondition = this.lightMeter.activeCondition;
    
    // Get all available scenarios for the current mode
    // In camera mode, use Lux mode to get scenarios since camera mode doesn't have its own scenarios
    const scenarioMode = currentMode === MeteringMode.Camera ? MeteringMode.Lux : currentMode;
    const allScenarios = this.lightMeter.getAvailableScenarios(scenarioMode);
    
    // Filter scenarios by active condition
    const scenarios = allScenarios.filter((scenario: IScenario) => 
      scenario.parentConditionId === activeCondition.id
    );
    
    // Create a document fragment for better performance
    const fragment = document.createDocumentFragment();
    
    // Iterate through scenarios and create pills
    scenarios.forEach((scenario: IScenario) => {
      const pill = document.createElement('button');
      pill.classList.add('value-pill');
      pill.textContent = scenario.name;
      
      // Store the light value as a data attribute for reference
      const lightValue = currentMode === MeteringMode.Lux ? scenario.lux : scenario.ev;
      pill.dataset.value = lightValue.toString();
      
      // Only add active class to the active scenario pill - CSS handles styling
      if (this.lightMeter.activeScenario && scenario.id === this.lightMeter.activeScenario.id) {
        pill.classList.add('active');
      }
      
      // Add click event listener
      pill.addEventListener('click', () => {
        // Use the standard method from ILightMeter interface
        this.lightMeter.setValueFromScenario(
          scenario.id,
          ValueSource.ScenarioPill,
          currentMode
        );
      });
      
      // Add to document fragment
      fragment.appendChild(pill);
    });
    
    // Add all pills to the container at once
    this.conditionPillsContainer.appendChild(fragment);
  }

  /**
   * Renders condition pills for all lighting conditions
   * Groups scenarios by parent condition and shows one pill per condition
   */
  public renderLightingConditionPills(currentMode: MeteringMode): void {
    if (!this.conditionPillsContainer) {
      return;
    }
    
    this.conditionPillsContainer.innerHTML = '';
    
    // Get all available scenarios for the current mode
    // Handle tests where getAvailableScenarios might not exist
    let allScenarios: IScenario[] = [];
    try {
      if (typeof this.lightMeter.getAvailableScenarios === 'function') {
        allScenarios = this.lightMeter.getAvailableScenarios(currentMode);
      }
    } catch (error) {
      console.warn('[LightMeterUI] Could not get scenarios');
      return; // Exit early if we can't get scenarios
    }
    
    // Exit if no scenarios are available
    if (!allScenarios || allScenarios.length === 0) {
      return;
    }
    
    // Extract unique condition IDs and create a map of conditions
    const conditionMap = new Map<string, {
      id: string;
      name: string;
      scenarios: IScenario[];
      minValue: number;
      maxValue: number;
    }>();
    
    // Group scenarios by their parent condition ID
    allScenarios.forEach((scenario) => {
      const conditionId = scenario.parentConditionId;
      const value = currentMode === MeteringMode.Lux ? scenario.lux : scenario.ev;
      
      if (!conditionMap.has(conditionId)) {
        // Initialize this condition with first scenario
        conditionMap.set(conditionId, {
          id: conditionId,
          // Extract condition name from scenario name (remove specific details)
          name: scenario.name.split(' - ')[0] || scenario.name,
          scenarios: [scenario],
          minValue: value,
          maxValue: value
        });
      } else {
        // Update existing condition
        const condition = conditionMap.get(conditionId)!;
        condition.scenarios.push(scenario);
        condition.minValue = Math.min(condition.minValue, value);
        condition.maxValue = Math.max(condition.maxValue, value);
      }
    });
    
    // Convert the map to an array and sort by light values (low to high)
    const sortedConditions = Array.from(conditionMap.values()).sort((a, b) => {
      return a.minValue - b.minValue;
    });
    
    // Create a document fragment to improve performance
    const fragment = document.createDocumentFragment();
    
    // Render a pill for each lighting condition
    sortedConditions.forEach(condition => {
      const pill = document.createElement('button');
      pill.classList.add('value-pill');
      pill.textContent = condition.name;
      
      // Store the light value as a data attribute for reference
      const lightValue = condition.minValue;
      pill.dataset.value = lightValue.toString();
      
      // Highlight the active condition
      if (this.lightMeter.activeCondition && condition.id === this.lightMeter.activeCondition.id) {
        pill.classList.add('active');
      }
      
      // Add click event listener
      pill.addEventListener('click', () => {
        // Find a representative scenario for this condition
        // Prefer a scenario marked as default, or use the first one
        const defaultScenario = condition.scenarios.find(s => s.isDefault) || condition.scenarios[0];
        if (defaultScenario) {
          this.lightMeter.setValueFromScenario(
            defaultScenario.id,
            ValueSource.ScenarioPill,
            currentMode
          );
        }
      });
      
      // Add the pill to the document fragment
      fragment.appendChild(pill);
    });
    
    // Add all pills to the container at once for better performance
    this.conditionPillsContainer.appendChild(fragment);
  }
}
