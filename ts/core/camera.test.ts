/**
 * @file Unit tests for the Camera class (ts/core/camera.ts).
 */

import { Camera, ICameraSettings, ICameraSettingsDetails } from './camera.js';
import { EventBus } from '../utils/event-bus.js'; 
import { AppEvents } from '../constants/app-events.js'; 
import { calculateFStop, round } from '../utils/math.js'; 
import Storage from '../utils/storage.js'; 

// Mock dependencies
jest.mock('../utils/event-bus.js');
jest.mock('../utils/math.js', () => ({
  calculateFStop: jest.fn(),
  round: jest.fn(),
}));

// Mock the Storage object and its methods
jest.mock('../utils/storage.js', () => ({
  __esModule: true, 
  default: {
    load: jest.fn(),
    save: jest.fn(),
    remove: jest.fn(),
    keys: {
      CAMERA_SETTINGS: 'pinhole_camera_settings', // Use the actual key from Storage module
    },
  }
}));

const mockEventBus = {
  emit: jest.fn(),
  on: jest.fn(),
  off: jest.fn(),
} as unknown as jest.Mocked<EventBus>;

const mockStorage = {
  save: jest.fn(),
  load: jest.fn(),
  remove: jest.fn(),
  keys: {
    CAMERA_SETTINGS: 'pinhole_camera_settings'
  }
} as unknown as jest.Mocked<typeof Storage>;

const mockCalculateFStop = calculateFStop as jest.MockedFunction<typeof calculateFStop>;
const mockRound = round as jest.MockedFunction<typeof round>;

describe('Camera', () => {
  let camera: Camera;
  const defaultFocalLength = Camera.DEFAULT_FOCAL_LENGTH;
  const defaultPinholeDiameter = Camera.DEFAULT_PINHOLE_DIAMETER;
  const initialCalculatedFStop = defaultFocalLength / defaultPinholeDiameter;
  const initialRoundedFStop = Math.round(initialCalculatedFStop * 10) / 10;

  beforeEach(() => {
    jest.clearAllMocks(); 

    // Setup default mock implementations
    mockCalculateFStop.mockImplementation((fl, pd) => fl / pd);
    mockRound.mockImplementation((val, dec) => {
      const factor = Math.pow(10, dec || 0);
      return Math.round(val * factor) / factor;
    });

    // Default behavior for storage load: return null (no saved settings)
    mockStorage.load.mockReturnValue(null);

    camera = new Camera(mockEventBus, mockStorage);
  });

  describe('Constructor and Initialization', () => {
    test('should initialize with default values if no settings are loaded', () => {
      expect(camera.getFocalLength()).toBe(defaultFocalLength);
      expect(camera.getPinholeDiameter()).toBe(defaultPinholeDiameter);
      expect(mockStorage.load).toHaveBeenCalledWith(mockStorage.keys.CAMERA_SETTINGS);
      expect(mockStorage.load).toHaveBeenCalledWith('camera'); 
      expect(camera.getFStop()).toBe(initialRoundedFStop);
      expect(mockEventBus.emit).toHaveBeenCalledWith(AppEvents.CAMERA_SETTINGS_LOADED, {
        settings: { 
          focalLength: defaultFocalLength, 
          pinholeDiameter: defaultPinholeDiameter, 
          fStop: initialRoundedFStop 
        },
      });
      expect(mockEventBus.emit).toHaveBeenCalledWith(AppEvents.CAMERA_FSTOP_CHANGED, {
        fStop: initialRoundedFStop, 
        oldFStop: NaN, 
      });
    });

    test('should load saved settings from current key if available', () => {
      const savedSettings: ICameraSettings = { focalLength: 100, pinholeDiameter: 0.5 };
      const calculatedFStop = savedSettings.focalLength / savedSettings.pinholeDiameter;
      const roundedFStop = Math.round(calculatedFStop * 10) / 10;

      mockStorage.load.mockImplementation((key: string) => {
        if (key === mockStorage.keys.CAMERA_SETTINGS) return savedSettings;
        return null;
      });

      // Re-initialize camera for this test case
      camera = new Camera(mockEventBus, mockStorage);

      expect(camera.getFocalLength()).toBe(savedSettings.focalLength);
      expect(camera.getPinholeDiameter()).toBe(savedSettings.pinholeDiameter);
      expect(camera.getFStop()).toBe(roundedFStop);
      expect(mockStorage.load).toHaveBeenCalledWith(mockStorage.keys.CAMERA_SETTINGS);
      expect(mockEventBus.emit).toHaveBeenCalledWith(AppEvents.CAMERA_SETTINGS_LOADED, { settings: { ...savedSettings, fStop: roundedFStop } });
      expect(mockEventBus.emit).toHaveBeenCalledWith(AppEvents.CAMERA_FSTOP_CHANGED, {
        fStop: roundedFStop, 
        oldFStop: NaN,
      });
    });

    test('should load saved settings from legacy key if current key is not found', () => {
      const legacySettings: ICameraSettings = { focalLength: 75, pinholeDiameter: 0.3 };
      const calculatedFStop = legacySettings.focalLength / legacySettings.pinholeDiameter;
      const roundedFStop = Math.round(calculatedFStop * 10) / 10;

      mockStorage.load.mockImplementation((key: string) => {
        if (key === 'camera') return legacySettings;
        return null;
      });

      camera = new Camera(mockEventBus, mockStorage);

      expect(camera.getFocalLength()).toBe(legacySettings.focalLength);
      expect(camera.getPinholeDiameter()).toBe(legacySettings.pinholeDiameter);
      expect(camera.getFStop()).toBe(roundedFStop);
      expect(mockStorage.load).toHaveBeenCalledWith(mockStorage.keys.CAMERA_SETTINGS); 
      expect(mockStorage.load).toHaveBeenCalledWith('camera'); 
      expect(mockStorage.save).toHaveBeenCalledWith(mockStorage.keys.CAMERA_SETTINGS, legacySettings); 
      expect(mockStorage.remove).toHaveBeenCalledWith('camera'); 
      expect(mockEventBus.emit).toHaveBeenCalledWith(AppEvents.CAMERA_SETTINGS_LOADED, { settings: { ...legacySettings, fStop: roundedFStop } });
    });

    test('should initialize fStop correctly based on defaults', () => {
      // Default mocks for calculateFStop and round are set in beforeEach
      // Re-initialize camera for this specific test to ensure clean state for fStop calculation
      camera = new Camera(mockEventBus, mockStorage);
      expect(mockCalculateFStop).toHaveBeenCalledWith(defaultFocalLength, defaultPinholeDiameter);
      expect(mockRound).toHaveBeenCalledWith(initialCalculatedFStop, 1);
      expect(camera.getFStop()).toBe(initialRoundedFStop);
    });
  });

  describe('Getters', () => {
    test('getFocalLength should return the current focal length', () => {
      expect(camera.getFocalLength()).toBe(defaultFocalLength);
    });

    test('getPinholeDiameter should return the current pinhole diameter', () => {
      expect(camera.getPinholeDiameter()).toBe(defaultPinholeDiameter);
    });

    test('getFStop should return the current f-stop', () => {
      expect(camera.getFStop()).toBe(initialRoundedFStop);
    });

    test('getSettings should return current focal length, pinhole diameter, and f-stop', () => {
      const settings = camera.getSettings();
      expect(settings).toEqual({ 
        focalLength: defaultFocalLength,
        pinholeDiameter: defaultPinholeDiameter,
        fStop: initialRoundedFStop,
      });
    });

    test('getFStop should calculate f-stop if it is NaN', () => {
      // Create a camera instance without calling init to simulate fStop being NaN
      const testEventBus = {
        emit: jest.fn(),
        on: jest.fn(),
        off: jest.fn(),
      } as unknown as jest.Mocked<EventBus>;
      
      const testStorage = {
        save: jest.fn(),
        load: jest.fn().mockReturnValue(null),
        remove: jest.fn(),
        keys: {
          CAMERA_SETTINGS: 'pinhole_camera_settings'
        }
      } as unknown as jest.Mocked<typeof Storage>;

      // Create Camera instance and manually set fStop to NaN by accessing private property
      const testCamera = new Camera(testEventBus, testStorage);
      // Use Object.defineProperty to bypass TypeScript's private property protection
      Object.defineProperty(testCamera, 'fStop', {
        value: NaN,
        writable: true,
        configurable: true
      });

      // Mock calculateFStop and round for this test
      mockCalculateFStop.mockReturnValue(250);
      mockRound.mockReturnValue(250);

      // Call getFStop - it should calculate the f-stop
      const result = testCamera.getFStop();
      
      expect(result).toBe(250);
      expect(mockCalculateFStop).toHaveBeenCalledWith(defaultFocalLength, defaultPinholeDiameter);
      expect(mockRound).toHaveBeenCalledWith(250, 1);
      // Verify that no event was emitted (false parameter in _calculateAndSetFStop)
      const fStopChangedCalls = testEventBus.emit.mock.calls.filter(
        call => call[0] === AppEvents.CAMERA_FSTOP_CHANGED
      );
      expect(fStopChangedCalls.length).toBe(1); // Only the one from init
    });
  });

  describe('Setters', () => {
    test('setFocalLength should update focal length, f-stop, save settings, and emit events', () => {
      const newFocalLength = 100;
      const expectedFStop = Math.round((newFocalLength / defaultPinholeDiameter) * 10) / 10;
      const oldFocalLength = camera.getFocalLength();
      const oldFStop = camera.getFStop();

      camera.setFocalLength(newFocalLength);

      expect(camera.getFocalLength()).toBe(newFocalLength);
      expect(camera.getFStop()).toBe(expectedFStop);
      expect(mockStorage.save).toHaveBeenCalledWith(mockStorage.keys.CAMERA_SETTINGS, { focalLength: newFocalLength, pinholeDiameter: defaultPinholeDiameter });
      expect(mockEventBus.emit).toHaveBeenCalledWith(AppEvents.CAMERA_FSTOP_CHANGED, { fStop: expectedFStop, oldFStop });
      expect(mockEventBus.emit).toHaveBeenCalledWith(AppEvents.CAMERA_FOCAL_LENGTH_CHANGED, { focalLength: newFocalLength, oldFocalLength });
      expect(mockEventBus.emit).toHaveBeenCalledWith(AppEvents.CAMERA_SETTINGS_SAVED, { settings: { focalLength: newFocalLength, pinholeDiameter: defaultPinholeDiameter } });
    });

    test('setFocalLength should not update or emit if value is invalid (zero)', () => {
      camera.setFocalLength(0);
      expect(camera.getFocalLength()).toBe(defaultFocalLength); 
      expect(mockStorage.save).not.toHaveBeenCalled();
      expect(mockEventBus.emit).not.toHaveBeenCalledWith(AppEvents.CAMERA_FOCAL_LENGTH_CHANGED, expect.anything());
    });

    test('setFocalLength should not update or emit if value is invalid (negative)', () => {
      camera.setFocalLength(-50);
      expect(camera.getFocalLength()).toBe(defaultFocalLength);
      expect(mockStorage.save).not.toHaveBeenCalled();
      expect(mockEventBus.emit).not.toHaveBeenCalledWith(AppEvents.CAMERA_FOCAL_LENGTH_CHANGED, expect.anything());
    });

    test('setFocalLength should not update or emit if value is same as current', () => {
      const initialEmitCount = mockEventBus.emit.mock.calls.length;
      camera.setFocalLength(defaultFocalLength);
      expect(mockEventBus.emit.mock.calls.length).toBe(initialEmitCount);
      const focalLengthChangeCalls = mockEventBus.emit.mock.calls.filter(call => call[0] === AppEvents.CAMERA_FOCAL_LENGTH_CHANGED);
      expect(focalLengthChangeCalls.length).toBe(0);
    });


    test('setPinholeDiameter should update diameter, f-stop, save settings, and emit events', () => {
      const newPinholeDiameter = 0.5;
      const expectedFStop = Math.round((defaultFocalLength / newPinholeDiameter) * 10) / 10;
      const oldPinholeDiameter = camera.getPinholeDiameter();
      const oldFStop = camera.getFStop();

      camera.setPinholeDiameter(newPinholeDiameter);

      expect(camera.getPinholeDiameter()).toBe(newPinholeDiameter);
      expect(camera.getFStop()).toBe(expectedFStop);
      expect(mockStorage.save).toHaveBeenCalledWith(mockStorage.keys.CAMERA_SETTINGS, { focalLength: defaultFocalLength, pinholeDiameter: newPinholeDiameter });
      expect(mockEventBus.emit).toHaveBeenCalledWith(AppEvents.CAMERA_FSTOP_CHANGED, { fStop: expectedFStop, oldFStop });
      expect(mockEventBus.emit).toHaveBeenCalledWith(AppEvents.CAMERA_PINHOLE_DIAMETER_CHANGED, { pinholeDiameter: newPinholeDiameter, oldPinholeDiameter });
      expect(mockEventBus.emit).toHaveBeenCalledWith(AppEvents.CAMERA_SETTINGS_SAVED, { settings: { focalLength: defaultFocalLength, pinholeDiameter: newPinholeDiameter } });
    });

    test('setPinholeDiameter should not update or emit if value is invalid (zero)', () => {
      camera.setPinholeDiameter(0);
      expect(camera.getPinholeDiameter()).toBe(defaultPinholeDiameter);
      expect(mockStorage.save).not.toHaveBeenCalled();
      expect(mockEventBus.emit).not.toHaveBeenCalledWith(AppEvents.CAMERA_PINHOLE_DIAMETER_CHANGED, expect.anything());
    });

    test('setPinholeDiameter should not update or emit if value is invalid (negative)', () => {
      camera.setPinholeDiameter(-0.1);
      expect(camera.getPinholeDiameter()).toBe(defaultPinholeDiameter);
      expect(mockStorage.save).not.toHaveBeenCalled();
      expect(mockEventBus.emit).not.toHaveBeenCalledWith(AppEvents.CAMERA_PINHOLE_DIAMETER_CHANGED, expect.anything());
    });

    test('setPinholeDiameter should not update or emit if value is same as current', () => {
      const initialEmitCount = mockEventBus.emit.mock.calls.length;
      camera.setPinholeDiameter(defaultPinholeDiameter);
      expect(mockEventBus.emit.mock.calls.length).toBe(initialEmitCount);
      const diameterChangeCalls = mockEventBus.emit.mock.calls.filter(call => call[0] === AppEvents.CAMERA_PINHOLE_DIAMETER_CHANGED);
      expect(diameterChangeCalls.length).toBe(0);
    });

  });

  describe('Storage Interaction', () => {
    test('saveSettings should save current settings and emit CAMERA_SETTINGS_SAVED', () => {
      const currentSettingsFromGetter = camera.getSettings(); // This includes fStop
      const expectedSavedSettings: ICameraSettings = { // This is what saveSettings actually saves
        focalLength: currentSettingsFromGetter.focalLength,
        pinholeDiameter: currentSettingsFromGetter.pinholeDiameter,
      };
      camera.saveSettings();
      expect(mockStorage.save).toHaveBeenCalledWith(mockStorage.keys.CAMERA_SETTINGS, expectedSavedSettings);
      expect(mockEventBus.emit).toHaveBeenCalledWith(AppEvents.CAMERA_SETTINGS_SAVED, { settings: expectedSavedSettings });
    });

    test('loadSavedSettings should load from current key and apply settings, then emit CAMERA_SETTINGS_LOADED', () => {
      const savedSettings: ICameraSettings = { focalLength: 200, pinholeDiameter: 1.0 };
      const expectedFStop = Math.round((savedSettings.focalLength / savedSettings.pinholeDiameter) * 10) / 10;
      mockStorage.load.mockReset(); 
      mockStorage.load.mockImplementationOnce((key: string) => {
        if (key === mockStorage.keys.CAMERA_SETTINGS) return savedSettings;
        return null;
      });

      const oldFStopBeforeLoad = camera.getFStop();
      mockEventBus.emit.mockClear();

      camera = new Camera(mockEventBus, mockStorage);
      expect(mockStorage.load).toHaveBeenCalledWith(mockStorage.keys.CAMERA_SETTINGS);
      expect(camera.getFocalLength()).toBe(savedSettings.focalLength);
      expect(camera.getPinholeDiameter()).toBe(savedSettings.pinholeDiameter);
      expect(camera.getFStop()).toBe(expectedFStop);
      expect(mockEventBus.emit).toHaveBeenCalledWith(AppEvents.CAMERA_SETTINGS_LOADED, { settings: { ...savedSettings, fStop: expectedFStop } });
      expect(mockEventBus.emit).toHaveBeenCalledWith(AppEvents.CAMERA_FSTOP_CHANGED, {
        fStop: expectedFStop, 
        oldFStop: NaN,
      });
    });

    test('loadSavedSettings should try legacy key, migrate, and apply settings if current key fails', () => {
      const legacySettings: ICameraSettings = { focalLength: 80, pinholeDiameter: 0.4 };
      const expectedFStop = Math.round((legacySettings.focalLength / legacySettings.pinholeDiameter) * 10) / 10;
      mockStorage.load.mockReset(); 
      mockStorage.load.mockImplementation((key: string) => {
        if (key === mockStorage.keys.CAMERA_SETTINGS) return null;
        if (key === 'camera') return legacySettings;
        return null;
      });
      mockEventBus.emit.mockClear();

      camera = new Camera(mockEventBus, mockStorage);

      expect(mockStorage.load).toHaveBeenCalledWith(mockStorage.keys.CAMERA_SETTINGS);
      expect(mockStorage.load).toHaveBeenCalledWith('camera'); 
      expect(camera.getFocalLength()).toBe(legacySettings.focalLength);
      expect(camera.getPinholeDiameter()).toBe(legacySettings.pinholeDiameter);
      expect(camera.getFStop()).toBe(expectedFStop);
      expect(mockStorage.save).toHaveBeenCalledWith(mockStorage.keys.CAMERA_SETTINGS, legacySettings); 
      expect(mockStorage.remove).toHaveBeenCalledWith('camera'); 
      expect(mockEventBus.emit).toHaveBeenCalledWith(AppEvents.CAMERA_SETTINGS_LOADED, { settings: { ...legacySettings, fStop: expectedFStop } });
      expect(mockEventBus.emit).toHaveBeenCalledWith(AppEvents.CAMERA_FSTOP_CHANGED, {
        fStop: expectedFStop, 
        oldFStop: NaN,
      });
    });

    test('loadSavedSettings should use defaults and emit if no settings are found (both keys)', () => {
      mockStorage.load.mockReset(); 
      mockStorage.load.mockReturnValue(null); 
      mockEventBus.emit.mockClear();

      camera = new Camera(mockEventBus, mockStorage);
      const expectedDefaultFStop = Math.round((Camera.DEFAULT_FOCAL_LENGTH / Camera.DEFAULT_PINHOLE_DIAMETER) * 10) / 10;

      expect(camera.getFocalLength()).toBe(Camera.DEFAULT_FOCAL_LENGTH);
      expect(camera.getPinholeDiameter()).toBe(Camera.DEFAULT_PINHOLE_DIAMETER);
      expect(camera.getFStop()).toBe(expectedDefaultFStop);
      expect(mockEventBus.emit).toHaveBeenCalledWith(AppEvents.CAMERA_SETTINGS_LOADED, {
        settings: { 
          focalLength: Camera.DEFAULT_FOCAL_LENGTH, 
          pinholeDiameter: Camera.DEFAULT_PINHOLE_DIAMETER, 
          fStop: expectedDefaultFStop 
        },
      });
      expect(mockEventBus.emit).toHaveBeenCalledWith(AppEvents.CAMERA_FSTOP_CHANGED, {
        fStop: expectedDefaultFStop, 
        oldFStop: NaN,
      });
    });
  });
});
