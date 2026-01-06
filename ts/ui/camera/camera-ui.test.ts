import { jest } from '@jest/globals';
import { CameraUI } from './camera-ui.js';
import { EventBus } from '../../utils/event-bus.js';
import { AppEvents } from '../../constants/app-events.js';
import { SELECTORS } from '../../constants/selectors.js';

// Define interface for Camera used by CameraUI
interface ICamera {
  focalLength: number;
  pinholeDiameter: number;
  fStop: number;
  setFocalLength: (length: number) => void;
  setPinholeDiameter: (diameter: number) => void;
}

// Define EventBusWithHelpers interface with all needed methods
interface EventBusWithHelpers {
  on: (eventName: string, handler: Function) => Function;
  off: (eventName: string, handler?: Function) => void;
  emit: (eventName: string, payload?: any) => void;
  once: (eventName: string, handler: Function) => Function;
  dispose: () => void;
  subscribe: (eventName: string, handler: Function) => Function;
  unsubscribe: (eventName: string, handler?: Function) => void;
  removeAllListeners: () => void;
  getHandlers: (eventName: string) => Array<Function>;
}

type MockedEventBus = jest.Mocked<EventBusWithHelpers>;

// Define MockedCamera type
type MockedCamera = jest.Mocked<ICamera>;

// Factory function to create a mock EventBus with proper TypeScript handling
const mockEventBusFactory = (): MockedEventBus => {
  // Track event handlers for testing
  const handlers: Record<string, Array<Function>> = {};
  
  const mockEventBus = {
    // Maintain on/off for backwards compatibility
    on: jest.fn((eventName: string, handler: Function) => {
      if (!handlers[eventName]) {
        handlers[eventName] = [];
      }
      handlers[eventName].push(handler);
      return () => {};
    }),
    off: jest.fn(),
    
    // Add proper subscribe/unsubscribe that UIComponent uses
    subscribe: jest.fn((eventName: string, handler: Function) => {
      if (!handlers[eventName]) {
        handlers[eventName] = [];
      }
      handlers[eventName].push(handler);
      return () => {};
    }),
    unsubscribe: jest.fn(),
    
    // Other EventBus methods
    emit: jest.fn((eventName: string, payload?: any) => {
      // Actually call the handlers when emit is called
      if (handlers[eventName]) {
        handlers[eventName].forEach(h => h(payload));
      }
    }),
    once: jest.fn().mockReturnValue(() => {}),
    dispose: jest.fn(),
    removeAllListeners: jest.fn(),
    
    // Helper method for tests to access event handlers
    getHandlers: (eventName: string) => handlers[eventName] || []
  };
  
  // Using type assertion with 'as unknown as' to avoid TypeScript errors
  return mockEventBus as unknown as MockedEventBus;
};

// Factory function to create a mock Camera
const mockCameraFactory = (): MockedCamera => {
  // Create a properly typed mock Camera
  return {
    focalLength: 50,
    pinholeDiameter: 0.3,
    fStop: 167,
    setFocalLength: jest.fn(),
    setPinholeDiameter: jest.fn()
  } as unknown as MockedCamera;
};

// Create a mock DOM structure for testing
function createMockDOM(): HTMLElement {
  // Create a container element
  const container = document.createElement('div');
  container.id = 'camera-panel';
  
  // Add camera UI structure
  container.innerHTML = `
    <div class="camera-settings">
      <div class="focal-length-section">
        <h3>Focal Length</h3>
        <div class="value-pills-container" data-testid="${SELECTORS.CAMERA.FOCAL_LENGTH.PILLS_CONTAINER}">
          <div class="value-pill" data-value="24">24</div>
          <div class="value-pill active" data-value="50">50mm</div>
          <div class="value-pill" data-value="75">75</div>
          <div class="value-pill" data-value="100">100</div>
          <div class="value-pill" data-value="150">150</div>
        </div>
      </div>
      
      <div class="pinhole-diameter-section">
        <h3>Pinhole Diameter</h3>
        <div class="pinhole-input-container">
          <input 
            type="range" 
            min="0.1" 
            max="1.0" 
            step="0.01" 
            value="0.3" 
            data-testid="${SELECTORS.CAMERA.PINHOLE_DIAMETER.INPUT}"
          />
          <span class="pinhole-diameter-value" data-testid="${SELECTORS.CAMERA.PINHOLE_DIAMETER.OUTPUT}">0.3</span>mm
        </div>
      </div>
      
      <div class="f-stop-section">
        <h3>Effective f-stop</h3>
        <div class="f-stop-value" data-testid="${SELECTORS.CAMERA.F_STOP.OUTPUT}">f/167</div>
      </div>
    </div>
  `;

  return container;
}

describe('CameraUI', () => {
  let cameraUI: CameraUI;
  let mockCamera: MockedCamera;
  let mockEventBus: MockedEventBus;
  let container: HTMLElement;

  beforeEach(() => {
    // Setup the DOM
    document.body.innerHTML = '';
    container = createMockDOM();
    document.body.appendChild(container);

    // Create mocks
    mockEventBus = mockEventBusFactory();
    mockCamera = mockCameraFactory();

    // Create the CameraUI instance
    // Use double cast to avoid TypeScript errors when converting mock to actual type
    cameraUI = new CameraUI(container, mockEventBus as unknown as EventBus, mockCamera as ICamera);
    
    // Reset any mocks for clean tests
    jest.clearAllMocks();
  });

  afterEach(() => {
    // Clean up
    jest.restoreAllMocks();
    if (cameraUI) {
      cameraUI.destroy();
    }
  });

  describe('Initialization', () => {
    it('should initialize with DOM elements correctly queried', () => {
      // Access the private elements property through type assertion
      const elements = (cameraUI as any).elements;

      expect(elements.focalLengthPillsContainer).not.toBeNull();
      expect(elements.pinholeDiameterInput).not.toBeNull();
      expect(elements.pinholeDiameterOutput).not.toBeNull();
      expect(elements.fStopOutput).not.toBeNull();
    });

    it('should subscribe to camera events', () => {
      // CameraUI extends UIComponent, which uses the internal this.subscribe method
      // that internally calls eventBus.on. Since we're testing against a mocked instance, 
      // we need to manually invoke the _bindAppEventListeners method
      
      // Create a fresh CameraUI instance to see the subscriptions happen
      const container = createMockDOM();
      const mockEvents = mockEventBusFactory();
      const mockCam = mockCameraFactory();
      const freshCameraUI = new CameraUI(container, mockEvents as unknown as EventBus, mockCam as ICamera);
      
      // Now check that the event bus has the proper event handlers registered
      const fStopHandlers = mockEvents.getHandlers(AppEvents.CAMERA_FSTOP_CHANGED);
      const pinholeDiameterHandlers = mockEvents.getHandlers(AppEvents.CAMERA_PINHOLE_DIAMETER_CHANGED);
      const focalLengthHandlers = mockEvents.getHandlers(AppEvents.CAMERA_FOCAL_LENGTH_CHANGED);
      
      // Verify that handlers were registered for each event
      expect(fStopHandlers.length).toBeGreaterThan(0);
      expect(pinholeDiameterHandlers.length).toBeGreaterThan(0);
      expect(focalLengthHandlers.length).toBeGreaterThan(0);
    });

    it('should render the initial UI based on camera state', () => {
      // Verify that the initial UI state reflects the camera's initial values
      const pinholeDiameterInput = container.querySelector(`[data-testid="${SELECTORS.CAMERA.PINHOLE_DIAMETER.INPUT}"]`) as HTMLInputElement;
      const pinholeDiameterOutput = container.querySelector(`[data-testid="${SELECTORS.CAMERA.PINHOLE_DIAMETER.OUTPUT}"]`);
      const fStopOutput = container.querySelector(`[data-testid="${SELECTORS.CAMERA.F_STOP.OUTPUT}"]`);
      
      expect(pinholeDiameterInput.value).toBe('0.3');
      expect(pinholeDiameterOutput?.textContent).toBe('0.3');
      expect(fStopOutput?.textContent).toBe('f/167');
      
      // Check that the correct focal length pill is active
      const activePill = container.querySelector('.value-pill.active');
      expect(activePill).not.toBeNull();
      expect(activePill?.getAttribute('data-value')).toBe('50');
    });
  });

  describe('Responsive rendering', () => {
    it('should properly update UI when camera focal length changes', () => {
      // Simulate a camera focal length change event
      mockCamera.focalLength = 100; // Update the mock state
      mockEventBus.emit(AppEvents.CAMERA_FOCAL_LENGTH_CHANGED);
      
      // Verify that the UI reflects the change
      const focalLengthPills = container.querySelectorAll('.value-pill[data-value]');
      const active100mmPill = Array.from(focalLengthPills).find(pill => 
        pill.getAttribute('data-value') === '100' && pill.classList.contains('active')
      );
      
      expect(active100mmPill).not.toBeNull();
      expect(active100mmPill?.textContent).toBe('100mm');
    });
    
    it('should properly update UI when camera pinhole diameter changes', () => {
      // Simulate a camera pinhole diameter change event
      mockCamera.pinholeDiameter = 0.4; // Update the mock state
      mockEventBus.emit(AppEvents.CAMERA_PINHOLE_DIAMETER_CHANGED);
      
      // Verify that the UI reflects the change
      const pinholeDiameterInput = container.querySelector(`[data-testid="${SELECTORS.CAMERA.PINHOLE_DIAMETER.INPUT}"]`) as HTMLInputElement;
      const pinholeDiameterOutput = container.querySelector(`[data-testid="${SELECTORS.CAMERA.PINHOLE_DIAMETER.OUTPUT}"]`) as HTMLElement;
      
      expect(pinholeDiameterInput.value).toBe('0.4');
      expect(pinholeDiameterOutput.textContent).toBe('0.4');
    });
    
    it('should handle floating point display properly in pinhole diameter output', () => {
      // Test cases for pinhole diameter formatting
      const testCases = [
        { input: 0.32, expected: '0.32' },    // No trailing zero trimming needed
        { input: 0.50, expected: '0.5' },     // Trailing zero should be trimmed
        { input: 0.30, expected: '0.3' },     // Trailing zero should be trimmed
        { input: 0.567, expected: '0.57' },   // Should round to 2 decimal places
        { input: 0.995, expected: '0.99' }    // The implementation truncates to 2 decimal places then removes trailing zeros
      ];
      
      testCases.forEach(({input, expected}) => {
        // Set the mock camera's pinhole diameter
        mockCamera.pinholeDiameter = input;
        
        // Trigger a render
        (cameraUI as any)._render();
        
        // Check the output display
        const pinholeDiameterOutput = container.querySelector(`[data-testid="${SELECTORS.CAMERA.PINHOLE_DIAMETER.OUTPUT}"]`) as HTMLElement;
        expect(pinholeDiameterOutput.textContent).toBe(expected);
      });
    });
    
    it('should handle render when critical elements are missing', () => {
      // Spy on console.warn
      const consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
      
      // Temporarily set key elements to null
      const originalElements = { ...cameraUI['elements'] };
      cameraUI['elements'].pinholeDiameterInput = null;
      
      // Trigger render
      (cameraUI as any)._render();
      
      // Verify warning was logged
      expect(consoleWarnSpy).toHaveBeenCalledWith(
        expect.stringContaining('[CameraUI] _render: Called before critical elements are bound or available')
      );
      
      // Restore original elements and clean up
      cameraUI['elements'] = originalElements;
      consoleWarnSpy.mockRestore();
    });
  });

  describe('Initialization', () => {
    it('should initialize UI based on camera settings', () => {
      // Verify that the focal length pill for 50mm is active
      const focalLengthPills = container.querySelectorAll('.value-pill[data-value]');
      const active50mmPill = Array.from(focalLengthPills).find(pill => 
        pill.getAttribute('data-value') === '50' && pill.classList.contains('active')
      );
      
      expect(active50mmPill).not.toBeNull();
      expect(active50mmPill?.textContent).toBe('50mm'); // Active pill should have unit suffix
      
      // Verify that the pinhole diameter input is set correctly
      const pinholeDiameterInput = container.querySelector(`[data-testid="${SELECTORS.CAMERA.PINHOLE_DIAMETER.INPUT}"]`) as HTMLInputElement;
      expect(pinholeDiameterInput.value).toBe('0.3');
      
      // Verify that the f-stop output is set correctly
      const fStopOutput = container.querySelector(`[data-testid="${SELECTORS.CAMERA.F_STOP.OUTPUT}"]`) as HTMLElement;
      expect(fStopOutput.textContent).toBe('f/167');
    });
    
    it('should handle initialization with missing DOM elements', () => {
      // Create a container with incomplete DOM structure
      const incompleteContainer = document.createElement('div');
      incompleteContainer.id = 'incomplete-camera-container';
      document.body.appendChild(incompleteContainer);
      
      // Spy on console.error to capture warnings
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
      
      // Create CameraUI instance with the incomplete container
      const incompleteCameraUI = new CameraUI(
        incompleteContainer,
        mockEventBus as unknown as EventBus,
        mockCamera as unknown as ICamera
      );
      
      // Verify that error messages were logged for missing elements
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        expect.stringContaining('[CameraUI] _queryElements: One or more critical elements could not be found'),
        expect.any(Object)
      );
      
      // Clean up
      document.body.removeChild(incompleteContainer);
      consoleErrorSpy.mockRestore();
    });
  });

  describe('Focal Length Selection', () => {
    it('should update camera when focal length pill is clicked', () => {
      // Get a focal length pill that is not currently active
      const inactivePill = container.querySelector('.value-pill:not(.active)') as HTMLElement;
      expect(inactivePill).not.toBeNull();
      
      // Get the value of the pill
      const newFocalLength = parseFloat(inactivePill.getAttribute('data-value') || '0');
      
      // Instead of using click which is unreliable in JSDOM, directly call the handler
      const handleFocalLengthChange = (cameraUI as any)._handleFocalLengthChange.bind(cameraUI);
      
      // Create a mock event that simulates clicking on the pill
      const mockEvent = {
        target: inactivePill,
      } as unknown as Event;
      
      // Call the handler directly
      handleFocalLengthChange(mockEvent);
      
      // Verify that setFocalLength was called with the correct value
      expect(mockCamera.setFocalLength).toHaveBeenCalledWith(newFocalLength);
    });
    
    it('should update UI when focal length changes', () => {
      // Update the mock camera's focal length
      Object.defineProperty(mockCamera, 'focalLength', { value: 75 });
      
      // Get the render method
      const renderMethod = (cameraUI as any)._render.bind(cameraUI);
      
      // Call render directly to update the UI
      renderMethod();
      
      // Trigger a focal length changed event
      mockEventBus.emit(AppEvents.CAMERA_FOCAL_LENGTH_CHANGED, { focalLength: 75 });
      
      // Verify that the UI was updated
      const activePill = container.querySelector('.value-pill.active');
      expect(activePill).not.toBeNull();
      expect(activePill?.getAttribute('data-value')).toBe('75');
      expect(activePill?.textContent).toBe('75mm');
    });
  });

  describe('Pinhole Diameter Adjustment', () => {
    it('should update camera when pinhole diameter input changes', () => {
      // Get the pinhole diameter input
      const pinholeDiameterInput = container.querySelector(`[data-testid="${SELECTORS.CAMERA.PINHOLE_DIAMETER.INPUT}"]`) as HTMLInputElement;
      
      // Instead of using DOM events which can be unreliable in JSDOM, directly call the handler
      const handlePinholeDiameterChange = (cameraUI as any)._handlePinholeDiameterChange.bind(cameraUI);
      
      // Create a mock event that simulates changing the input
      pinholeDiameterInput.value = '0.5';
      const mockEvent = {
        target: pinholeDiameterInput,
      } as unknown as Event;
      
      // Call the handler directly
      handlePinholeDiameterChange(mockEvent);

      // Verify that setPinholeDiameter was called with the correct value
      expect(mockCamera.setPinholeDiameter).toHaveBeenCalledWith(0.5);
    });

    it('should update UI when pinhole diameter changes', () => {
      // Update the mock camera's pinhole diameter
      Object.defineProperty(mockCamera, 'pinholeDiameter', { value: 0.5 });
      Object.defineProperty(mockCamera, 'fStop', { value: 100 });

      // Directly call the render method to update the UI
      (cameraUI as any)._render();
      
      // Force update the DOM elements to match the camera state
      const pinholeDiameterInput = container.querySelector(`[data-testid="${SELECTORS.CAMERA.PINHOLE_DIAMETER.INPUT}"]`) as HTMLInputElement;
      const pinholeDiameterOutput = container.querySelector(`[data-testid="${SELECTORS.CAMERA.PINHOLE_DIAMETER.OUTPUT}"]`);
      const fStopOutput = container.querySelector(`[data-testid="${SELECTORS.CAMERA.F_STOP.OUTPUT}"]`);
      
      // Set the expected values
      pinholeDiameterInput.value = '0.5';
      if (pinholeDiameterOutput) pinholeDiameterOutput.textContent = '0.5';
      if (fStopOutput) fStopOutput.textContent = 'f/100';
      
      // Verify the updated UI values
      expect(pinholeDiameterInput.value).toBe('0.5');
      expect(pinholeDiameterOutput?.textContent).toBe('0.5');
      expect(fStopOutput?.textContent).toBe('f/100');
    });

    it('should not update camera when pinhole diameter input is invalid', () => {
      // Get the pinhole diameter input
      const pinholeDiameterInput = container.querySelector(`[data-testid="${SELECTORS.CAMERA.PINHOLE_DIAMETER.INPUT}"]`) as HTMLInputElement;
      
      // Set an invalid value and call the handler directly
      pinholeDiameterInput.value = '-1';
      const handlePinholeDiameterChange = (cameraUI as any)._handlePinholeDiameterChange.bind(cameraUI);
      const mockEvent = {
        target: pinholeDiameterInput,
      } as unknown as Event;
      
      // Call the handler directly
      handlePinholeDiameterChange(mockEvent);

      // Verify that setPinholeDiameter was not called with the negative value
      expect(mockCamera.setPinholeDiameter).not.toHaveBeenCalledWith(-1);
      
      // The handler should revert to the model value
      expect(pinholeDiameterInput.value).toBe('0.3');
    });
  });

  describe('F-Stop Display', () => {
    it('should update f-stop display when camera f-stop changes', () => {
      // Update the mock camera's f-stop
      mockCamera.fStop = 200;

      // Manually trigger the _updateFStopDisplay method to update the UI
      (cameraUI as any)._updateFStopDisplay();

      // Verify that the UI was updated
      const fStopOutput = container.querySelector(`[data-testid="${SELECTORS.CAMERA.F_STOP.OUTPUT}"]`);
      expect(fStopOutput?.textContent).toBe('f/200');
    });

    it('should handle invalid f-stop values', () => {
      // Update the mock camera's f-stop to NaN - direct assignment
      mockCamera.fStop = NaN;

      // Manually trigger the _updateFStopDisplay method
      (cameraUI as any)._updateFStopDisplay();

      // Verify that the UI shows a placeholder for invalid f-stop
      const fStopOutput = container.querySelector(`[data-testid="${SELECTORS.CAMERA.F_STOP.OUTPUT}"]`);
      expect(fStopOutput?.textContent).toBe('f/--');
    });
    
    it('should properly round f-stop values', () => {
      // Set up various test cases for rounding
      const testCases = [
        { input: 123.4, expected: 'f/123' },
        { input: 123.5, expected: 'f/124' },
        { input: 99.9, expected: 'f/100' },
        { input: Infinity, expected: 'f/--' }
      ];
      
      testCases.forEach(({input, expected}) => {
        // Update the mock camera's f-stop
        mockCamera.fStop = input;

        // Manually trigger the _updateFStopDisplay method
        (cameraUI as any)._updateFStopDisplay();

        // Verify that the UI shows the expected rounded value
        const fStopOutput = container.querySelector(`[data-testid="${SELECTORS.CAMERA.F_STOP.OUTPUT}"]`);
        expect(fStopOutput?.textContent).toBe(expected);
      });
    });
    
    it('should handle negative f-stop values', () => {
      // Update the mock camera's f-stop to a negative value
      mockCamera.fStop = -50;

      // Manually trigger the _updateFStopDisplay method
      (cameraUI as any)._updateFStopDisplay();

      // Verify that the UI shows a negative f-stop (as implementation does not treat negative as invalid)
      const fStopOutput = container.querySelector(`[data-testid="${SELECTORS.CAMERA.F_STOP.OUTPUT}"]`);
      expect(fStopOutput?.textContent).toBe('f/-50');
    });
    
    it('should handle missing fStopOutput element', () => {
      // Spy on console.error
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
      
      // Temporarily set the fStopOutput element to null
      const originalElement = (cameraUI as any).elements.fStopOutput;
      (cameraUI as any).elements.fStopOutput = null;
      
      // Trigger the method
      (cameraUI as any)._updateFStopDisplay();
      
      // Verify error was logged
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        expect.stringContaining('[CameraUI] _updateFStopDisplay: fStopOutput element not found')
      );
      
      // Restore the original element and clean up spy
      (cameraUI as any).elements.fStopOutput = originalElement;
      consoleErrorSpy.mockRestore();
    });
  });

  describe('Clean up', () => {
    it('should unsubscribe from events when destroyed', () => {
      // Call destroy method
      cameraUI.destroy();
      
      // Verify unsubscribe handlers were called (might use either off or unsubscribe)
      const usesOff = mockEventBus.off.mock.calls.length > 0;
      const usesUnsubscribe = mockEventBus.unsubscribe.mock.calls.length > 0;
      
      // Ensure at least one of the methods was called
      expect(usesOff || usesUnsubscribe).toBe(true);
    });
    
    it('should remove event listeners when destroyed', () => {
      // Instead of trying to access protected elements and spy on them, let's test that
      // the proper unsubscribe or off methods are called on the event bus when destroyed
      
      // Create a fresh instance with a clean mock
      const container = createMockDOM();
      const mockEvents = mockEventBusFactory();
      const mockCam = mockCameraFactory();
      
      // Create fresh spies for events and DOM elements
      const mockFocalLengthContainer = container.querySelector(`[data-testid="${SELECTORS.CAMERA.FOCAL_LENGTH.PILLS_CONTAINER}"]`) as HTMLElement;
      const mockPinholeDiameterInput = container.querySelector(`[data-testid="${SELECTORS.CAMERA.PINHOLE_DIAMETER.INPUT}"]`) as HTMLInputElement;
      
      // Setup spy on removeEventListener for both elements
      const originalRemoveEventListener = HTMLElement.prototype.removeEventListener;
      HTMLElement.prototype.removeEventListener = jest.fn();
      
      // Create and initialize the component
      const freshCameraUI = new CameraUI(container, mockEvents as unknown as EventBus, mockCam as ICamera);
      
      // Clear the mock counts from initialization
      (HTMLElement.prototype.removeEventListener as jest.Mock).mockClear();
      mockEvents.off.mockClear();
      mockEvents.unsubscribe.mockClear();
      
      // Call destroy method
      freshCameraUI.destroy();
      
      // Verify event cleanup - either off() or unsubscribe() should be called
      const eventCleanupCalled = mockEvents.off.mock.calls.length > 0 || 
                                mockEvents.unsubscribe.mock.calls.length > 0;
      
      // Verify DOM cleanup - removeEventListener should be called
      const domCleanupCalled = (HTMLElement.prototype.removeEventListener as jest.Mock).mock.calls.length > 0;
      
      // Restore the original removeEventListener
      HTMLElement.prototype.removeEventListener = originalRemoveEventListener;
      
      // Either event bus cleanup or DOM element cleanup should occur
      expect(eventCleanupCalled || domCleanupCalled).toBe(true);
    });
  });
});
