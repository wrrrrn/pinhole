import { CoreLightValues, CoreLightValuesEvents } from '../core-light-values';
import { EventBus, EventName } from '@/utils/event-bus';
import { MeteringMode, ValueSource } from '../interfaces/core-light-values.interface';
import { EV100ToLux, luxToEV100, round } from '@/utils/math';

// Mock the EventBus
const mockEmit = jest.fn();
const mockEventBus = {
  emit: mockEmit,
  on: jest.fn(), // Add 'on' if CoreLightValues ever subscribes, though it currently doesn't
  off: jest.fn(), // Add 'off' for completeness
} as unknown as EventBus;

// --- Constants for testing ---
const DEFAULT_INITIAL_LUX = 1000;
const DEFAULT_INITIAL_EV = luxToEV100(DEFAULT_INITIAL_LUX, 2.5); // Assuming default K = 2.5
const DEFAULT_K = 2.5;
const MIN_EV_TEST = -7;
const MAX_EV_TEST = 16; // Maximum supported EV value
const MIN_LUX_TEST = EV100ToLux(MIN_EV_TEST, DEFAULT_K);
const MAX_LUX_TEST = 130000; // Maximum supported lux value

describe('CoreLightValues', () => {
  let coreLightValues: CoreLightValues;

  beforeEach(() => {
    // Reset the mock before each test
    mockEmit.mockClear();
    coreLightValues = new CoreLightValues(mockEventBus);
  });

  describe('Initialization', () => {
    it('should initialize with default Lux mode and 1000 Lux', () => {
      expect(coreLightValues.getMode()).toBe(MeteringMode.Lux);
      expect(coreLightValues.getLux()).toBe(DEFAULT_INITIAL_LUX);
      expect(coreLightValues.getEV()).toBeCloseTo(DEFAULT_INITIAL_EV, 1);
      expect(coreLightValues.getValueSource()).toBe(ValueSource.Initialization);
      expect(coreLightValues.getCalibrationConstant()).toBe(DEFAULT_K);
    });

    it('should initialize with a specific mode and Lux value', () => {
      const initialLux = 500;
      const initialEV = luxToEV100(initialLux, DEFAULT_K);
      coreLightValues = new CoreLightValues(mockEventBus, MeteringMode.EV, initialLux);
      expect(coreLightValues.getMode()).toBe(MeteringMode.EV);
      expect(coreLightValues.getLux()).toBe(initialLux);
      expect(coreLightValues.getEV()).toBeCloseTo(initialEV, 1);
    });

    it('should clamp initial Lux value if out of bounds', () => {
      coreLightValues = new CoreLightValues(mockEventBus, MeteringMode.Lux, MIN_LUX_TEST - 100);
      expect(coreLightValues.getLux()).toBe(MIN_LUX_TEST);

      coreLightValues = new CoreLightValues(mockEventBus, MeteringMode.Lux, MAX_LUX_TEST + 100);
      expect(coreLightValues.getLux()).toBe(MAX_LUX_TEST);
    });
  });

  describe('setLux', () => {
    it('should update Lux and EV correctly and emit events', () => {
      const newLux = 500;
      const expectedEV = round(luxToEV100(newLux, DEFAULT_K), 1);
      coreLightValues.setLux(newLux, ValueSource.ManualInput);

      expect(coreLightValues.getLux()).toBe(newLux);
      expect(coreLightValues.getEV()).toBe(expectedEV);
      expect(coreLightValues.getValueSource()).toBe(ValueSource.ManualInput);

      expect(mockEmit).toHaveBeenCalledWith(CoreLightValuesEvents.LUX_CHANGED, {
        lux: newLux,
        ev: expectedEV,
        source: ValueSource.ManualInput,
      });
      expect(mockEmit).toHaveBeenCalledWith(CoreLightValuesEvents.VALUE_SET, {
        lux: newLux,
        ev: expectedEV,
        mode: MeteringMode.Lux, // Default mode
        source: ValueSource.ManualInput,
      });
      expect(mockEmit).toHaveBeenCalledWith(CoreLightValuesEvents.VALUE_SOURCE_CHANGED, {
        source: ValueSource.ManualInput,
      });
      expect(mockEmit).toHaveBeenCalledTimes(3);
    });

    it('should clamp Lux value if below MIN_LUX_VALUE and emit events', () => {
      const lowLux = MIN_LUX_TEST - 10;
      const expectedEV = round(luxToEV100(MIN_LUX_TEST, DEFAULT_K), 1);
      coreLightValues.setLux(lowLux, ValueSource.ManualInput);

      expect(coreLightValues.getLux()).toBe(round(MIN_LUX_TEST, 3));
      expect(coreLightValues.getEV()).toBe(expectedEV);

      expect(mockEmit).toHaveBeenCalledWith(CoreLightValuesEvents.LUX_CHANGED, {
        lux: round(MIN_LUX_TEST, 3),
        ev: expectedEV,
        source: ValueSource.ManualInput,
      });
    });

    it('should clamp Lux value if above MAX_LUX_VALUE and emit events', () => {
      const highLux = MAX_LUX_TEST + 10;
      const expectedEV = round(luxToEV100(MAX_LUX_TEST, DEFAULT_K), 1);
      coreLightValues.setLux(highLux, ValueSource.ManualInput);

      expect(coreLightValues.getLux()).toBe(MAX_LUX_TEST);
      expect(coreLightValues.getEV()).toBe(expectedEV);

      expect(mockEmit).toHaveBeenCalledWith(CoreLightValuesEvents.LUX_CHANGED, {
        lux: MAX_LUX_TEST,
        ev: expectedEV,
        source: ValueSource.ManualInput,
      });
    });

    it('should update source even if lux value is numerically the same', () => {
      coreLightValues.setLux(DEFAULT_INITIAL_LUX, ValueSource.ManualInput); // Set to manual input
      mockEmit.mockClear();
      coreLightValues.setLux(DEFAULT_INITIAL_LUX, ValueSource.CameraSensor); // Set to camera sensor with same value

      expect(coreLightValues.getValueSource()).toBe(ValueSource.CameraSensor);
      expect(mockEmit).toHaveBeenCalledWith(CoreLightValuesEvents.LUX_CHANGED, expect.anything());
      expect(mockEmit).toHaveBeenCalledWith(CoreLightValuesEvents.VALUE_SOURCE_CHANGED, { source: ValueSource.CameraSensor });
    });
  });

  describe('setEV', () => {
    it('should update EV and Lux correctly and emit events', () => {
      const newEV = 10;
      const expectedLux = round(EV100ToLux(newEV, DEFAULT_K), 3);
      coreLightValues.setEV(newEV, ValueSource.ManualInput);

      expect(coreLightValues.getEV()).toBe(newEV);
      expect(coreLightValues.getLux()).toBe(expectedLux);
      expect(coreLightValues.getValueSource()).toBe(ValueSource.ManualInput);

      expect(mockEmit).toHaveBeenCalledWith(CoreLightValuesEvents.EV_CHANGED, {
        lux: expectedLux,
        ev: newEV,
        source: ValueSource.ManualInput,
      });
      expect(mockEmit).toHaveBeenCalledWith(CoreLightValuesEvents.VALUE_SET, {
        lux: expectedLux,
        ev: newEV,
        mode: MeteringMode.Lux, // Default mode, setEV doesn't change it
        source: ValueSource.ManualInput,
      });
      expect(mockEmit).toHaveBeenCalledWith(CoreLightValuesEvents.VALUE_SOURCE_CHANGED, {
        source: ValueSource.ManualInput,
      });
      expect(mockEmit).toHaveBeenCalledTimes(3);
    });

    it('should clamp EV value if below MIN_EV_VALUE and emit events', () => {
      const lowEV = MIN_EV_TEST - 1;
      const expectedLux = round(EV100ToLux(MIN_EV_TEST, DEFAULT_K), 3);
      coreLightValues.setEV(lowEV, ValueSource.ManualInput);

      expect(coreLightValues.getEV()).toBe(MIN_EV_TEST);
      expect(coreLightValues.getLux()).toBe(expectedLux);

      expect(mockEmit).toHaveBeenCalledWith(CoreLightValuesEvents.EV_CHANGED, {
        lux: expectedLux,
        ev: MIN_EV_TEST,
        source: ValueSource.ManualInput,
      });
    });

    it('should clamp EV value if above MAX_EV_VALUE and emit events', () => {
      const highEV = MAX_EV_TEST + 1;
      const expectedLux = round(EV100ToLux(MAX_EV_TEST, DEFAULT_K), 3);
      coreLightValues.setEV(highEV, ValueSource.ManualInput);

      expect(coreLightValues.getEV()).toBe(MAX_EV_TEST);
      expect(coreLightValues.getLux()).toBe(expectedLux);

      expect(mockEmit).toHaveBeenCalledWith(CoreLightValuesEvents.EV_CHANGED, {
        lux: expectedLux,
        ev: MAX_EV_TEST,
        source: ValueSource.ManualInput,
      });
    });

    it('should update source even if EV value is numerically the same', () => {
      coreLightValues.setEV(DEFAULT_INITIAL_EV, ValueSource.ManualInput);
      mockEmit.mockClear();
      coreLightValues.setEV(DEFAULT_INITIAL_EV, ValueSource.CameraSensor);

      expect(coreLightValues.getValueSource()).toBe(ValueSource.CameraSensor);
      expect(mockEmit).toHaveBeenCalledWith(CoreLightValuesEvents.EV_CHANGED, expect.anything());
      expect(mockEmit).toHaveBeenCalledWith(CoreLightValuesEvents.VALUE_SOURCE_CHANGED, { source: ValueSource.CameraSensor });
    });
  });

  describe('setMode', () => {
    it('should update mode and emit events', () => {
      coreLightValues.setMode(MeteringMode.EV, ValueSource.ManualInput);

      expect(coreLightValues.getMode()).toBe(MeteringMode.EV);
      expect(coreLightValues.getValueSource()).toBe(ValueSource.ManualInput);

      expect(mockEmit).toHaveBeenCalledWith(CoreLightValuesEvents.MODE_CHANGED, {
        mode: MeteringMode.EV,
        source: ValueSource.ManualInput,
      });
      expect(mockEmit).toHaveBeenCalledWith(CoreLightValuesEvents.VALUE_SOURCE_CHANGED, {
        source: ValueSource.ManualInput,
      });
      expect(mockEmit).toHaveBeenCalledTimes(2);
    });

    it('should emit events even if mode is set to the same value but with a different source', () => {
      coreLightValues.setMode(MeteringMode.Lux, ValueSource.ManualInput); // Initial set
      mockEmit.mockClear();
      coreLightValues.setMode(MeteringMode.Lux, ValueSource.CameraSensor); // Set same mode, different source

      expect(coreLightValues.getMode()).toBe(MeteringMode.Lux);
      expect(coreLightValues.getValueSource()).toBe(ValueSource.CameraSensor);
      expect(mockEmit).toHaveBeenCalledWith(CoreLightValuesEvents.MODE_CHANGED, {
        mode: MeteringMode.Lux,
        source: ValueSource.CameraSensor,
      });
      expect(mockEmit).toHaveBeenCalledTimes(2); // MODE_CHANGED and VALUE_SOURCE_CHANGED
    });

    // Current implementation emits even if mode and source are the same due to commented-out early return
    it('should emit events if mode and source are set to the same values (current behavior)', () => {
      coreLightValues.setMode(MeteringMode.EV, ValueSource.ManualInput);
      mockEmit.mockClear();
      coreLightValues.setMode(MeteringMode.EV, ValueSource.ManualInput);

      expect(mockEmit).toHaveBeenCalledTimes(2);
    });
  });

  describe('setCalibrationConstant', () => {
    const initialLux = 1000;
    const initialK = DEFAULT_K; // 12.5, matches DEFAULT_CALIBRATION_CONSTANT_K used by constructor

    beforeEach(() => {
      // Ensure a known state before each K test
      // Constructor uses DEFAULT_CALIBRATION_CONSTANT_K internally for _calibrationConstantK
      coreLightValues = new CoreLightValues(mockEventBus, MeteringMode.Lux, initialLux);
      mockEmit.mockClear();
    });

    it('should update K, recalculate EV, and emit events', () => {
      const newK = 14.0;
      const expectedEV = round(luxToEV100(initialLux, newK), 1);
      coreLightValues.setCalibrationConstant(newK);

      expect(coreLightValues.getCalibrationConstant()).toBe(newK);
      expect(coreLightValues.getEV()).toBe(expectedEV);
      expect(coreLightValues.getLux()).toBe(initialLux); // Lux should remain unchanged

      expect(mockEmit).toHaveBeenCalledWith(CoreLightValuesEvents.CALIBRATION_CHANGED, {
        newK: newK,
      });
      expect(mockEmit).toHaveBeenCalledWith(CoreLightValuesEvents.VALUE_SET, {
        lux: initialLux,
        ev: expectedEV,
        mode: MeteringMode.Lux,
        source: ValueSource.Unknown, // As per current implementation
      });
      expect(mockEmit).toHaveBeenCalledTimes(2);
    });

    it('should not emit events or change values if K is the same', () => {
      coreLightValues.setCalibrationConstant(initialK);
      expect(mockEmit).not.toHaveBeenCalled();
      expect(coreLightValues.getCalibrationConstant()).toBe(initialK);
      // EV should also remain unchanged
      const originalEV = round(luxToEV100(initialLux, initialK), 1);
      expect(coreLightValues.getEV()).toBe(originalEV);
    });

    it('should not emit events or change values if K is zero', () => {
      coreLightValues.setCalibrationConstant(0);
      expect(mockEmit).not.toHaveBeenCalled();
      expect(coreLightValues.getCalibrationConstant()).toBe(initialK);
    });

    it('should not emit events or change values if K is negative', () => {
      coreLightValues.setCalibrationConstant(-10);
      expect(mockEmit).not.toHaveBeenCalled();
      expect(coreLightValues.getCalibrationConstant()).toBe(initialK);
    });
  });

  // More tests will be added here for setters, event emissions, etc.

});
