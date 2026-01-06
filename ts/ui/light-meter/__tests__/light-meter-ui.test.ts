import { LightMeterUI } from '../light-meter-ui';
import { EventBus } from '../../../utils/event-bus';
import { LightMeter } from '../../../core/light-meter/light-meter';
import { AppEvents } from '../../../constants/app-events';
import { MeteringMode, ValueSource } from '../../../core/light-meter/interfaces/core-light-values.interface';
import { ILightingCondition } from '../../../core/light-meter/interfaces/lighting-condition.interface';
import { ICoreLightValues } from '../../../core/light-meter/interfaces/core-light-values.interface';
import { IScenarioProvider } from '../../../core/light-meter/interfaces/scenario-provider.interface';
import { ICameraMeter, CameraMeterStatus } from '../../../core/light-meter/interfaces/camera-meter.interface';
import { LightMeterStatus } from '../../../core/light-meter/interfaces/light-meter.interface';

// Mock dependencies
jest.mock('../../../utils/event-bus');
jest.mock('../../../core/light-meter/light-meter');
jest.mock('../light-meter-ui-gradient', () => ({
  LightMeterGradientUtils: jest.fn().mockImplementation(() => ({
    calculatePositionFromValue: jest.fn().mockReturnValue(50),
    calculateValueFromPosition: jest.fn().mockReturnValue(1000),
    interpolateColor: jest.fn().mockReturnValue('#808080'),
    getContrastTextColor: jest.fn().mockReturnValue('#FFFFFF'),
    bindGradientInteraction: jest.fn()
  }))
}));
jest.mock('../light-meter-ui-camera', () => ({
  LightMeterCameraHandler: jest.fn().mockImplementation(() => ({
    updateCameraOverlay: jest.fn()
  }))
}));
jest.mock('../light-meter-ui-pills', () => ({
  LightMeterPillsHandler: jest.fn().mockImplementation(() => ({
    renderScenarioPills: jest.fn()
  }))
}));

describe('LightMeterUI Coordinator', () => {
  let eventBus: jest.Mocked<EventBus>;
  let lightMeter: jest.Mocked<LightMeter>;
  let rootElement: HTMLElement;
  let coordinator: LightMeterUI;
  let mockCoreLightValues: jest.Mocked<ICoreLightValues>;
  let mockScenarioProvider: jest.Mocked<IScenarioProvider>;
  let mockCameraMeter: jest.Mocked<ICameraMeter>;
  let mockScenario: any;
  let mockCondition: ILightingCondition;
  let mockGradientUtils: any;
  let mockPillsHandler: any;

  beforeEach(() => {
    // Reset mocks
    jest.clearAllMocks();

    // Create mock instances
    eventBus = new EventBus() as jest.Mocked<EventBus>;
    
    // Create mocks for LightMeter dependencies
    mockCoreLightValues = {} as jest.Mocked<ICoreLightValues>;
    mockScenarioProvider = {} as jest.Mocked<IScenarioProvider>;
    mockCameraMeter = {} as jest.Mocked<ICameraMeter>;
    
    // Create LightMeter with mocked dependencies
    lightMeter = new LightMeter(
      eventBus,
      mockCoreLightValues,
      mockScenarioProvider,
      mockCameraMeter
    ) as jest.Mocked<LightMeter>;
    
    // Create DOM element
    rootElement = document.createElement('div');
    rootElement.id = 'light-meter-ui';
    document.body.appendChild(rootElement);

    // Setup default mock returns
    lightMeter.getStatus.mockReturnValue({
      state: LightMeterStatus.Ready,
      mode: MeteringMode.Lux,
      valueSource: ValueSource.ManualInput,
      lux: 100,
      ev: 7,
      condition: null,
      scenario: null,
      cameraStatus: CameraMeterStatus.Idle,
      calibrationConstant: 2.5,
      stream: null,
      lastError: null
    });

    lightMeter.getCurrentReadings.mockReturnValue({
      mode: MeteringMode.Lux,
      lux: 100,
      ev: 7,
      scenario: null,
      activeCondition: null
    });

    mockScenario = {
      id: 'default',
      name: 'Default',
      description: 'Default scenario',
      conditions: []
    };

    mockCondition = {
      id: 'sunny-16',
      name: 'Sunny 16',
      description: 'Bright sunlight',
      scenarios: [],
      defaultScenarioId: 'default',
      minLux: 32000,
      maxLux: 130000,
      minEV: 14,
      maxEV: 16,
      conditionColor: '#FFD700'
    };

    const { LightMeterGradientUtils } = require('../light-meter-ui-gradient');
    mockGradientUtils = new LightMeterGradientUtils();

    const { LightMeterPillsHandler } = require('../light-meter-ui-pills');
    mockPillsHandler = new LightMeterPillsHandler();
  });

  afterEach(() => {
    // Clean up DOM
    document.body.removeChild(rootElement);
  });

  describe('Initialization', () => {
    test('should create coordinator instance', () => {
      coordinator = new LightMeterUI(eventBus, lightMeter, rootElement);
      expect(coordinator).toBeDefined();
    });

    test('should initialize UI structure on init', () => {
      coordinator = new LightMeterUI(eventBus, lightMeter, rootElement);
      coordinator.initialize();

      // Check main structure is created
      expect(rootElement.querySelector('.light-meter-widget')).toBeTruthy();
      expect(rootElement.querySelector('.mode-selector')).toBeTruthy();
      expect(rootElement.querySelector('.light-meter-display')).toBeTruthy();
      expect(rootElement.querySelector('.light-meter-controls')).toBeTruthy();
    });

    test('should create mode tabs', () => {
      coordinator = new LightMeterUI(eventBus, lightMeter, rootElement);
      coordinator.initialize();

      const tabs = rootElement.querySelector('.mode-selector');
      expect(tabs?.querySelector('[data-mode="lux"]')).toBeTruthy();
      expect(tabs?.querySelector('[data-mode="ev"]')).toBeTruthy();
      expect(tabs?.querySelector('[data-mode="camera"]')).toBeTruthy();
    });

    test('should subscribe to light meter events', () => {
      coordinator = new LightMeterUI(eventBus, lightMeter, rootElement);
      coordinator.initialize();

      expect(eventBus.on).toHaveBeenCalledWith(
        AppEvents.LIGHT_METER_MODE_CHANGED,
        expect.any(Function)
      );
      expect(eventBus.on).toHaveBeenCalledWith(
        AppEvents.LIGHT_METER_LUX_CHANGED,
        expect.any(Function)
      );
      expect(eventBus.on).toHaveBeenCalledWith(
        AppEvents.LIGHT_METER_EV_CHANGED,
        expect.any(Function)
      );
    });
  });

  describe('Mode Switching', () => {
    beforeEach(() => {
      coordinator = new LightMeterUI(eventBus, lightMeter, rootElement);
      coordinator.initialize();
    });

    test('should handle lux mode tab click', () => {
      const luxTab = rootElement.querySelector('[data-mode="lux"]') as HTMLElement;
      luxTab.click();

      expect(lightMeter.setMode).toHaveBeenCalledWith(
        MeteringMode.Lux,
        ValueSource.ManualInput
      );
    });

    test('should handle ev mode tab click', () => {
      const evTab = rootElement.querySelector('[data-mode="ev"]') as HTMLElement;
      evTab.click();

      expect(lightMeter.setMode).toHaveBeenCalledWith(
        MeteringMode.EV,
        ValueSource.ManualInput
      );
    });

    test('should handle camera mode tab click', () => {
      const cameraTab = rootElement.querySelector('[data-mode="camera"]') as HTMLElement;
      cameraTab.click();

      expect(lightMeter.setMode).toHaveBeenCalledWith(
        MeteringMode.Camera,
        ValueSource.CameraSensor
      );
    });

    test('should update active tab on mode change event', () => {
      // Update mock to return EV mode
      lightMeter.getCurrentReadings.mockReturnValue({
        mode: MeteringMode.EV,
        lux: 100,
        ev: 6.6,
        scenario: null,
        activeCondition: null
      });
      
      // Get the event handler that was registered
      const modeChangeHandler = (eventBus.on as jest.Mock).mock.calls
        .find(call => call[0] === AppEvents.LIGHT_METER_MODE_CHANGED)?.[1];

      // Simulate mode change to EV
      modeChangeHandler();

      // Check tab states
      const luxTab = rootElement.querySelector('[data-mode="lux"]');
      const evTab = rootElement.querySelector('[data-mode="ev"]');
      
      expect(luxTab?.classList.contains('active')).toBeFalsy();
      expect(evTab?.classList.contains('active')).toBeTruthy();
    });
  });

  describe('Value Display Updates', () => {
    beforeEach(() => {
      coordinator = new LightMeterUI(eventBus, lightMeter, rootElement);
      coordinator.initialize();
    });

    test('should update display on lux value change', () => {
      // Update mock to return new value
      lightMeter.getCurrentReadings.mockReturnValue({
        mode: MeteringMode.Lux,
        lux: 500,
        ev: 9.0,
        scenario: null,
        activeCondition: null
      });
      
      const luxUpdateHandler = (eventBus.on as jest.Mock).mock.calls
        .find(call => call[0] === AppEvents.LIGHT_METER_LUX_CHANGED)?.[1];

      // Simulate lux update
      luxUpdateHandler();

      const primaryValue = rootElement.querySelector('.primary-value');
      expect(primaryValue?.textContent).toContain('500');
    });

    test('should update display on EV value change', () => {
      // Set mode to EV first
      lightMeter.getCurrentReadings.mockReturnValue({
        mode: MeteringMode.EV,
        lux: 100,
        ev: 9.5,
        scenario: null,
        activeCondition: null
      });

      const evUpdateHandler = (eventBus.on as jest.Mock).mock.calls
        .find(call => call[0] === AppEvents.LIGHT_METER_EV_CHANGED)?.[1];

      // Simulate EV update
      evUpdateHandler({ ev: 9.5 });

      const primaryValue = rootElement.querySelector('.primary-value');
      expect(primaryValue?.textContent).toContain('9.5');
    });

    test('should format large lux values correctly', () => {
      // Update mock to return large value
      lightMeter.getCurrentReadings.mockReturnValue({
        mode: MeteringMode.Lux,
        lux: 50000,
        ev: 14.3,
        scenario: mockScenario,
        activeCondition: mockCondition
      });
      
      const luxUpdateHandler = (eventBus.on as jest.Mock).mock.calls
        .find(call => call[0] === AppEvents.LIGHT_METER_LUX_CHANGED)?.[1];

      // Simulate lux update
      luxUpdateHandler();

      const primaryValue = rootElement.querySelector('.primary-value');
      expect(primaryValue?.textContent).toContain('50,000');
    });
  });

  describe('Manual Adjustment Controls', () => {
    beforeEach(() => {
      coordinator = new LightMeterUI(eventBus, lightMeter, rootElement);
      coordinator.initialize();
    });

    test('should handle coarse increase button click', () => {
      const coarseIncreaseBtn = rootElement.querySelector('.coarse-adjust[data-direction="increase"]') as HTMLElement;
      coarseIncreaseBtn.click();

      expect(lightMeter.adjustReading).toHaveBeenCalledWith('coarse', 'increase');
    });

    test('should handle fine decrease button click', () => {
      const fineDecreaseBtn = rootElement.querySelector('.fine-adjust[data-direction="decrease"]') as HTMLElement;
      fineDecreaseBtn.click();

      expect(lightMeter.adjustReading).toHaveBeenCalledWith('fine', 'decrease');
    });

    test('should hide manual controls in camera mode', () => {
      // Update mock to return camera mode
      lightMeter.getCurrentReadings.mockReturnValue({
        mode: MeteringMode.Camera,
        lux: 100,
        ev: 6.6,
        scenario: null,
        activeCondition: null
      });
      
      const modeChangeHandler = (eventBus.on as jest.Mock).mock.calls
        .find(call => call[0] === AppEvents.LIGHT_METER_MODE_CHANGED)?.[1];

      // Change to camera mode
      modeChangeHandler();

      const manualControls = rootElement.querySelector('.manual-controls') as HTMLElement;
      expect(manualControls.style.display).toBe('none');
    });
  });

  describe('Gradient Bar Interaction', () => {
    beforeEach(() => {
      coordinator = new LightMeterUI(eventBus, lightMeter, rootElement);
      coordinator.initialize();
    });

    test('should handle gradient bar click', () => {
      const gradientBar = rootElement.querySelector('.gradient-bar') as HTMLElement;
      
      // Mock getBoundingClientRect
      gradientBar.getBoundingClientRect = jest.fn(() => ({
        left: 0,
        width: 200,
        top: 0,
        bottom: 0,
        right: 200,
        height: 20,
        x: 0,
        y: 0,
        toJSON: () => {}
      }));

      // Simulate click at 25% position
      const clickEvent = new MouseEvent('click', {
        clientX: 50,
        clientY: 10
      });
      gradientBar.dispatchEvent(clickEvent);

      // Should set value based on position
      expect(lightMeter.setLux).toHaveBeenCalled();
    });

    test('should update gradient marker position on value change', () => {
      // Update mock to return new value
      lightMeter.getCurrentReadings.mockReturnValue({
        mode: MeteringMode.Lux,
        lux: 1000,
        ev: 10.0,
        scenario: null,
        activeCondition: null
      });
      
      const luxUpdateHandler = (eventBus.on as jest.Mock).mock.calls
        .find(call => call[0] === AppEvents.LIGHT_METER_LUX_CHANGED)?.[1];

      // Simulate lux update
      luxUpdateHandler();

      const gradientMarker = rootElement.querySelector('.gradient-marker') as HTMLElement;
      expect(gradientMarker.style.left).toBeTruthy();
    });
  });

  describe('Gradient Marker Consistency', () => {
    test('should maintain gradient marker position when switching between Lux and EV modes', () => {
      // Initialize the coordinator
      coordinator = new LightMeterUI(eventBus, lightMeter, rootElement);
      coordinator.initialize();

      // Spy on the actual gradient utils instance
      const calculatePositionSpy = jest.spyOn(coordinator['gradientUtils'], 'calculatePositionFromValue');

      // Set initial readings in Lux mode
      lightMeter.getCurrentReadings.mockReturnValue({
        mode: MeteringMode.Lux,
        lux: 1000,
        ev: 10,
        scenario: null,
        activeCondition: null
      });

      // Trigger a value change event
      const valueChangeHandler = (eventBus.on as jest.Mock).mock.calls
        .find(call => call[0] === AppEvents.LIGHT_METER_LUX_CHANGED)?.[1];
      valueChangeHandler({ lux: 1000, ev: 10 });

      // Capture the gradient position calculation call
      expect(calculatePositionSpy).toHaveBeenCalledWith(1000, MeteringMode.Lux);

      // Switch to EV mode
      lightMeter.getCurrentReadings.mockReturnValue({
        mode: MeteringMode.EV,
        lux: 1000,
        ev: 10,
        scenario: null,
        activeCondition: null
      });

      const modeChangeHandler = (eventBus.on as jest.Mock).mock.calls
        .find(call => call[0] === AppEvents.LIGHT_METER_MODE_CHANGED)?.[1];
      modeChangeHandler();

      // Should still use lux value and Lux mode for gradient
      expect(calculatePositionSpy).toHaveBeenLastCalledWith(1000, MeteringMode.Lux);
    });

    test('should use lux value for gradient in Camera mode', () => {
      // Initialize the coordinator
      coordinator = new LightMeterUI(eventBus, lightMeter, rootElement);
      coordinator.initialize();

      // Spy on the actual gradient utils instance
      const calculatePositionSpy = jest.spyOn(coordinator['gradientUtils'], 'calculatePositionFromValue');

      lightMeter.getCurrentReadings.mockReturnValue({
        mode: MeteringMode.Camera,
        lux: 500,
        ev: 9,
        scenario: null,
        activeCondition: null
      });

      const modeChangeHandler = (eventBus.on as jest.Mock).mock.calls
        .find(call => call[0] === AppEvents.LIGHT_METER_MODE_CHANGED)?.[1];
      modeChangeHandler();

      expect(calculatePositionSpy).toHaveBeenCalledWith(500, MeteringMode.Lux);
    });
  });

  describe('Condition Pills Display', () => {
    test('should update pills when condition changes', () => {
      // Initialize the coordinator
      coordinator = new LightMeterUI(eventBus, lightMeter, rootElement);
      coordinator.initialize();

      // Spy on the actual pills handler instance
      const renderScenarioPillsSpy = jest.spyOn(coordinator['pillsHandler'], 'renderScenarioPills');

      lightMeter.getCurrentReadings.mockReturnValue({
        mode: MeteringMode.Lux,
        lux: 100,
        ev: 6.6,
        scenario: null,
        activeCondition: mockCondition
      });

      const conditionChangeHandler = (eventBus.on as jest.Mock).mock.calls
        .find(call => call[0] === AppEvents.LIGHT_METER_ACTIVE_CONDITION_CHANGED)?.[1];
      conditionChangeHandler();

      // Check that pills handler was called
      expect(renderScenarioPillsSpy).toHaveBeenCalled();
    });
  });

  describe('Scenario Pills in Camera Mode', () => {
    test('should render scenario pills in Camera mode', () => {
      // Initialize the coordinator
      coordinator = new LightMeterUI(eventBus, lightMeter, rootElement);
      coordinator.initialize();

      // Spy on the actual pills handler instance
      const renderScenarioPillsSpy = jest.spyOn(coordinator['pillsHandler'], 'renderScenarioPills');

      lightMeter.getCurrentReadings.mockReturnValue({
        mode: MeteringMode.Camera,
        lux: 100,
        ev: 6.6,
        scenario: null,
        activeCondition: mockCondition
      });
      lightMeter.getStatus.mockReturnValue({
        state: LightMeterStatus.Ready,
        lux: 100,
        ev: 6.6,
        mode: MeteringMode.Camera,
        condition: mockCondition,
        scenario: null,
        valueSource: ValueSource.ManualInput,
        cameraStatus: CameraMeterStatus.Idle,
        calibrationConstant: 12.5,
        stream: null,
        lastError: null
      });

      const modeChangeHandler = (eventBus.on as jest.Mock).mock.calls
        .find(call => call[0] === AppEvents.LIGHT_METER_MODE_CHANGED)?.[1];
      modeChangeHandler();

      // Check that renderScenarioPills was called with Camera mode
      expect(renderScenarioPillsSpy).toHaveBeenCalledWith(
        MeteringMode.Camera,
        6.6,
        ValueSource.ManualInput
      );
    });
  });

  describe('Background Color Updates', () => {
    beforeEach(() => {
      coordinator = new LightMeterUI(eventBus, lightMeter, rootElement);
      coordinator.initialize();
    });

    test('should update background color based on lux value', () => {
      // Update mock to return new value
      lightMeter.getCurrentReadings.mockReturnValue({
        mode: MeteringMode.Lux,
        lux: 10000,
        ev: 13.3,
        scenario: null,
        activeCondition: null
      });
      
      const luxUpdateHandler = (eventBus.on as jest.Mock).mock.calls
        .find(call => call[0] === AppEvents.LIGHT_METER_LUX_CHANGED)?.[1];

      // Simulate lux update
      luxUpdateHandler();

      const mainValueArea = rootElement.querySelector('.main-value-area') as HTMLElement;
      expect(mainValueArea.style.backgroundColor).toBeTruthy();
    });

    test('should have transparent background in camera mode', () => {
      // Update mock to return camera mode
      lightMeter.getCurrentReadings.mockReturnValue({
        mode: MeteringMode.Camera,
        lux: 100,
        ev: 6.6,
        scenario: null,
        activeCondition: null
      });
      
      const modeChangeHandler = (eventBus.on as jest.Mock).mock.calls
        .find(call => call[0] === AppEvents.LIGHT_METER_MODE_CHANGED)?.[1];

      // Change to camera mode
      modeChangeHandler();

      const mainValueArea = rootElement.querySelector('.main-value-area') as HTMLElement;
      expect(mainValueArea.style.backgroundColor).toBe('transparent');
    });
  });

  describe('Cleanup', () => {
    test('should clean up event listeners on destroy', () => {
      coordinator = new LightMeterUI(eventBus, lightMeter, rootElement);
      coordinator.initialize();

      // Track the number of 'off' calls before destroy
      const offCallsBefore = (eventBus.off as jest.Mock).mock.calls.length;

      // Destroy the coordinator
      coordinator.destroy();

      // Should have called 'off' for each event listener
      const offCallsAfter = (eventBus.off as jest.Mock).mock.calls.length;
      expect(offCallsAfter).toBeGreaterThan(offCallsBefore);
    });

    test('should clear DOM on destroy', () => {
      coordinator = new LightMeterUI(eventBus, lightMeter, rootElement);
      coordinator.initialize();

      // Verify UI exists
      expect(rootElement.querySelector('.light-meter-widget')).toBeTruthy();

      // Destroy
      coordinator.destroy();

      // UI should be cleared
      expect(rootElement.innerHTML).toBe('');
    });
  });
});
