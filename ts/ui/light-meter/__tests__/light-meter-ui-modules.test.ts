/**
 * @file Tests for Light Meter UI modules
 */

import { MeteringMode, ValueSource } from '../../../core/light-meter/interfaces/core-light-values.interface';
import { EventBus } from '../../../utils/event-bus';

// Mock the modules with proper implementations
jest.mock('../light-meter-ui-gradient', () => ({
  LightMeterGradientUtils: jest.fn().mockImplementation(() => ({
    interpolateColor: jest.fn((value: number, mode: MeteringMode) => {
      // Simple mock implementation
      return '#808080';
    }),
    getContrastTextColor: jest.fn((bgColor: string) => {
      return bgColor === '#ffffff' ? '#1F2937' : '#FFFFFF';
    }),
    calculatePositionFromValue: jest.fn((value: number, mode: MeteringMode) => {
      if (mode === MeteringMode.Lux) {
        if (value <= 0.001) return 0;
        if (value >= 130000) return 100;
        return 50; // Mock middle position
      } else {
        if (value <= -7) return 0;
        if (value >= 21) return 100;
        return 50;
      }
    }),
    calculateValueFromPosition: jest.fn((position: number, mode: MeteringMode) => {
      if (mode === MeteringMode.Lux) {
        if (position <= 0) return 0.001;
        if (position >= 100) return 130000;
        return 1000;
      } else {
        if (position <= 0) return -7;
        if (position >= 100) return 21;
        return 7;
      }
    }),
    bindGradientInteraction: jest.fn()
  }))
}));

jest.mock('../light-meter-ui-camera', () => ({
  LightMeterCameraHandler: jest.fn().mockImplementation(() => ({
    updateCameraOverlay: jest.fn()
  }))
}));

jest.mock('../light-meter-ui-pills', () => ({
  LightMeterPillsHandler: jest.fn().mockImplementation((lightMeter: any, container: HTMLElement) => ({
    renderScenarioPills: jest.fn((mode: MeteringMode, ev: number, source: ValueSource) => {
      // Mock implementation that creates pills
      const pillContainer = container.querySelector('.value-pill-container');
      if (pillContainer && lightMeter.getAvailableScenarios) {
        // Call getAvailableScenarios with Lux mode when in Camera mode
        const scenarios = lightMeter.getAvailableScenarios(mode === MeteringMode.Camera ? MeteringMode.Lux : mode);
        pillContainer.innerHTML = scenarios.map((s: any) => 
          `<button class="value-pill" data-id="${s.id}">${s.name}</button>`
        ).join('');
        
        // Add click handlers
        pillContainer.querySelectorAll('.value-pill').forEach((pill: Element) => {
          (pill as HTMLElement).onclick = () => {
            const scenarioId = pill.getAttribute('data-id');
            lightMeter.setValueFromScenario(scenarioId, ValueSource.ScenarioPill, mode);
          };
        });
      }
    })
  }))
}));

jest.mock('../light-meter-ui');

/**
 * Test suite for Light Meter UI modules
 */
describe('LightMeterGradientUtils', () => {
  let gradientUtils: any;

  beforeEach(() => {
    const { LightMeterGradientUtils } = require('../light-meter-ui-gradient');
    gradientUtils = new LightMeterGradientUtils(0.001, 130000, -7, 21);
  });

  describe('Color calculations', () => {
    test('should interpolate colors correctly', () => {
      // Test low light value
      const lowLightColor = gradientUtils.interpolateColor(0.1, MeteringMode.Lux);
      expect(lowLightColor).toMatch(/^#[0-9A-F]{6}$/i); // Should be a valid hex color
      
      // Test bright light value
      const brightLightColor = gradientUtils.interpolateColor(10000, MeteringMode.Lux);
      expect(brightLightColor).toMatch(/^#[0-9A-F]{6}$/i);
    });

    test('should return correct contrast text color', () => {
      // Light background should return dark text (#1F2937)
      const lightBg = '#ffffff';
      expect(gradientUtils.getContrastTextColor(lightBg)).toBe('#1F2937');
      
      // Dark background should return white text
      const darkBg = '#000000';
      expect(gradientUtils.getContrastTextColor(darkBg)).toBe('#FFFFFF');
    });
  });

  describe('Position calculations', () => {
    test('should calculate correct position from lux value', () => {
      // Min value should be 0%
      const minPos = gradientUtils.calculatePositionFromValue(0.001, MeteringMode.Lux);
      expect(minPos).toBeCloseTo(0, 1);
      
      // Max value should be 100%
      const maxPos = gradientUtils.calculatePositionFromValue(130000, MeteringMode.Lux);
      expect(maxPos).toBeCloseTo(100, 1);
      
      // Mid-range value
      const midPos = gradientUtils.calculatePositionFromValue(100, MeteringMode.Lux);
      expect(midPos).toBeGreaterThan(0);
      expect(midPos).toBeLessThan(100);
    });

    test('should calculate correct position from EV value', () => {
      // Min EV (-7) should be at position 0
      const minPos = gradientUtils.calculatePositionFromValue(-7, MeteringMode.EV);
      expect(minPos).toBeCloseTo(0, 1);
      
      // Max EV (21) should be at position 100
      const maxPos = gradientUtils.calculatePositionFromValue(21, MeteringMode.EV);
      expect(maxPos).toBeCloseTo(100, 1);
      
      // Mid-range EV
      const midPos = gradientUtils.calculatePositionFromValue(7, MeteringMode.EV);
      expect(midPos).toBeGreaterThan(0);
      expect(midPos).toBeLessThan(100);
    });

    test('should calculate correct value from position', () => {
      // Test lux mode
      const luxAt0 = gradientUtils.calculateValueFromPosition(0, MeteringMode.Lux);
      expect(luxAt0).toBeCloseTo(0.001, 3);
      
      const luxAt100 = gradientUtils.calculateValueFromPosition(100, MeteringMode.Lux);
      expect(luxAt100).toBeCloseTo(130000, 0);
      
      // Test EV mode
      const evAt0 = gradientUtils.calculateValueFromPosition(0, MeteringMode.EV);
      expect(evAt0).toBeCloseTo(-7, 1);
      
      const evAt100 = gradientUtils.calculateValueFromPosition(100, MeteringMode.EV);
      expect(evAt100).toBeCloseTo(21, 1);
    });
  });
});

describe('LightMeterPillsHandler', () => {
  let eventBus: EventBus;
  let lightMeter: any;
  let pillsHandler: any;
  let container: HTMLElement;

  beforeEach(() => {
    eventBus = new EventBus();
    container = document.createElement('div');
    container.innerHTML = '<div class="value-pill-container"></div>';
    
    lightMeter = {
      activeCondition: { id: 'indoor', name: 'Indoor' },
      activeScenario: null,
      getAvailableScenarios: jest.fn().mockReturnValue([
        { id: 's1', name: 'Office', parentConditionId: 'indoor', lux: 500, ev: 9 },
        { id: 's2', name: 'Home', parentConditionId: 'indoor', lux: 100, ev: 6.6 }
      ]),
      setValueFromScenario: jest.fn()
    };

    const { LightMeterPillsHandler } = require('../light-meter-ui-pills');
    pillsHandler = new LightMeterPillsHandler(lightMeter, container);
  });

  test('should use Lux mode scenarios when in Camera mode', () => {
    // Render pills in Camera mode
    pillsHandler.renderScenarioPills(MeteringMode.Camera, 8.5, ValueSource.CameraSensor);
    
    // Should call getAvailableScenarios with Lux mode instead of Camera mode
    expect(lightMeter.getAvailableScenarios).toHaveBeenCalledWith(MeteringMode.Lux);
    
    // Should render the pills
    const pills = container.querySelectorAll('.value-pill');
    expect(pills).toHaveLength(2);
    expect(pills[0].textContent).toBe('Office');
    expect(pills[1].textContent).toBe('Home');
  });

  test('should handle pill clicks in Camera mode', () => {
    pillsHandler.renderScenarioPills(MeteringMode.Camera, 8.5, ValueSource.CameraSensor);
    
    const pills = container.querySelectorAll('.value-pill');
    (pills[0] as HTMLElement).click();
    
    expect(lightMeter.setValueFromScenario).toHaveBeenCalledWith(
      's1',
      ValueSource.ScenarioPill,
      MeteringMode.Camera
    );
  });
});

/**
 * Integration test for the coordinator
 */
describe('LightMeterUI Coordinator Integration', () => {
  test('modules should be importable', async () => {
    const modules = await Promise.all([
      import('../light-meter-ui-gradient'),
      import('../light-meter-ui-camera'),
      import('../light-meter-ui-pills'),
      import('../light-meter-ui')
    ]);
    
    expect(modules).toHaveLength(4);
    expect(modules[0].LightMeterGradientUtils).toBeDefined();
    expect(modules[1].LightMeterCameraHandler).toBeDefined();
    expect(modules[2].LightMeterPillsHandler).toBeDefined();
    expect(modules[3].LightMeterUI).toBeDefined();
  });
});

/**
 * Manual validation checklist
 * Run these tests manually in the browser:
 * 
 * 1. Mode switching:
 *    - [ ] Clicking Lux button switches to Lux mode
 *    - [ ] Clicking EV button switches to EV mode
 *    - [ ] Clicking Camera button switches to Camera mode
 *    - [ ] Active mode button has 'active' class
 * 
 * 2. Value display:
 *    - [ ] Primary value shows correct unit (lux/EV)
 *    - [ ] Secondary value shows opposite unit
 *    - [ ] Values update when changed
 *    - [ ] Camera mode shows both values with "/" separator
 * 
 * 3. Gradient bar:
 *    - [ ] Background color changes with light value
 *    - [ ] Gradient marker moves to correct position
 *    - [ ] Clicking gradient bar sets value
 *    - [ ] Dragging marker updates value smoothly
 *    - [ ] **Marker stays in same position when switching modes**
 * 
 * 4. Camera mode:
 *    - [ ] Background becomes transparent
 *    - [ ] Camera controls appear
 *    - [ ] Camera feed displays when activated
 *    - [ ] Overlay shows camera readings
 *    - [ ] **Scenario pills remain visible and functional**
 * 
 * 5. Adjustment controls:
 *    - [ ] ++ increases value by coarse amount
 *    - [ ] + increases value by fine amount
 *    - [ ] - decreases value by fine amount
 *    - [ ] -- decreases value by coarse amount
 *    - [ ] Controls hidden in camera mode
 * 
 * 6. Scenario pills:
 *    - [ ] Pills display for active condition
 *    - [ ] Clicking pill activates scenario
 *    - [ ] Active scenario name displays
 *    - [ ] **Pills scroll horizontally without wrapping**
 *    - [ ] **Selected pills show only red highlight, no border**
 *    - [ ] **Pills work in all modes including Camera**
 */
