import { CoreLightValues, CoreLightValuesEvents } from './core-light-values.js';
import { EventBus } from '../../utils/event-bus.js';
import { MeteringMode, ValueSource } from './interfaces/core-light-values.interface.js';

describe('CoreLightValues', () => {
  let coreLightValues: CoreLightValues;
  let eventBus: EventBus;

  beforeEach(() => {
    eventBus = new EventBus();
    coreLightValues = new CoreLightValues(eventBus);
  });

  describe('initialization', () => {
    it('should initialize with default values', () => {
      expect(coreLightValues.getLux()).toBe(1000); // Default initial lux
      expect(coreLightValues.getEV()).toBeCloseTo(8.6, 1); // Rounded to 1 decimal
      expect(coreLightValues.getMode()).toBe(MeteringMode.Lux);
      expect(coreLightValues.getCalibrationConstant()).toBe(2.5);
      expect(coreLightValues.getValueSource()).toBe(ValueSource.Initialization);
    });

    it('should accept custom initial values', () => {
      const customEventBus = new EventBus();
      const customCoreLightValues = new CoreLightValues(customEventBus, MeteringMode.EV, 500);
      
      expect(customCoreLightValues.getLux()).toBe(500);
      expect(customCoreLightValues.getMode()).toBe(MeteringMode.EV);
    });
  });

  describe('setLux', () => {
    it('should set lux value and calculate EV', () => {
      const emitSpy = jest.spyOn(eventBus, 'emit');
      
      coreLightValues.setLux(100, ValueSource.ManualInput);
      
      expect(coreLightValues.getLux()).toBe(100);
      expect(coreLightValues.getEV()).toBeCloseTo(5.3, 1); // Rounded to 1 decimal
      expect(coreLightValues.getValueSource()).toBe(ValueSource.ManualInput);
      
      expect(emitSpy).toHaveBeenCalledWith(CoreLightValuesEvents.VALUE_SET, {
        lux: 100,
        ev: expect.any(Number),
        mode: MeteringMode.Lux,
        source: ValueSource.ManualInput
      });
    });

    it('should clamp lux value to valid range', () => {
      // MIN_LUX_VALUE = 2.5 * 2^(-7) ≈ 0.01953125
      coreLightValues.setLux(0.0001, ValueSource.ManualInput);
      expect(coreLightValues.getLux()).toBeCloseTo(0.02, 2);
      
      // MAX_LUX_VALUE = 130,000 (maximum supported)
      coreLightValues.setLux(200000, ValueSource.ManualInput);
      expect(coreLightValues.getLux()).toBe(130000);
    });

    it('should handle negative lux values', () => {
      coreLightValues.setLux(-10, ValueSource.ManualInput);
      expect(coreLightValues.getLux()).toBeCloseTo(0.02, 2);
    });
  });

  describe('setEV', () => {
    it('should set EV value and calculate lux', () => {
      const emitSpy = jest.spyOn(eventBus, 'emit');
      
      coreLightValues.setEV(10, ValueSource.ManualInput);
      
      expect(coreLightValues.getEV()).toBe(10);
      expect(coreLightValues.getLux()).toBeCloseTo(2560, 1);
      expect(coreLightValues.getValueSource()).toBe(ValueSource.ManualInput);
      
      expect(emitSpy).toHaveBeenCalledWith(CoreLightValuesEvents.VALUE_SET, {
        lux: expect.any(Number),
        ev: 10,
        mode: MeteringMode.Lux,
        source: ValueSource.ManualInput
      });
    });

    it('should clamp EV value to valid range', () => {
      coreLightValues.setEV(-10, ValueSource.ManualInput);
      expect(coreLightValues.getEV()).toBe(-7);
      
      coreLightValues.setEV(20, ValueSource.ManualInput);
      expect(coreLightValues.getEV()).toBe(16);
    });
  });

  describe('setMode', () => {
    it('should change mode and emit event', () => {
      const emitSpy = jest.spyOn(eventBus, 'emit');
      
      coreLightValues.setMode(MeteringMode.EV, ValueSource.ManualInput);
      
      expect(coreLightValues.getMode()).toBe(MeteringMode.EV);
      
      expect(emitSpy).toHaveBeenCalledWith(CoreLightValuesEvents.MODE_CHANGED, {
        mode: MeteringMode.EV,
        source: ValueSource.ManualInput
      });
    });

    it('should handle all metering modes', () => {
      coreLightValues.setMode(MeteringMode.Camera, ValueSource.System);
      expect(coreLightValues.getMode()).toBe(MeteringMode.Camera);
      
      coreLightValues.setMode(MeteringMode.Lux, ValueSource.System);
      expect(coreLightValues.getMode()).toBe(MeteringMode.Lux);
      
      coreLightValues.setMode(MeteringMode.EV, ValueSource.System);
      expect(coreLightValues.getMode()).toBe(MeteringMode.EV);
    });
  });

  describe('setCalibrationConstant', () => {
    it('should update calibration constant and recalculate values', () => {
      const emitSpy = jest.spyOn(eventBus, 'emit');
      
      // Set initial lux value
      coreLightValues.setLux(1000, ValueSource.ManualInput);
      const initialEV = coreLightValues.getEV();
      
      // Change calibration constant
      coreLightValues.setCalibrationConstant(5.0);
      
      expect(coreLightValues.getCalibrationConstant()).toBe(5.0);
      expect(coreLightValues.getEV()).not.toBe(initialEV);
      
      expect(emitSpy).toHaveBeenCalledWith(CoreLightValuesEvents.CALIBRATION_CHANGED, {
        newK: 5.0
      });
    });

    it('should not update if calibration constant is unchanged', () => {
      const emitSpy = jest.spyOn(eventBus, 'emit');
      emitSpy.mockClear();
      
      coreLightValues.setCalibrationConstant(2.5);
      
      expect(emitSpy).not.toHaveBeenCalled();
    });

    it('should not update if calibration constant is invalid', () => {
      const emitSpy = jest.spyOn(eventBus, 'emit');
      emitSpy.mockClear();
      
      coreLightValues.setCalibrationConstant(0);
      expect(coreLightValues.getCalibrationConstant()).toBe(2.5);
      
      coreLightValues.setCalibrationConstant(-5);
      expect(coreLightValues.getCalibrationConstant()).toBe(2.5);
      
      expect(emitSpy).not.toHaveBeenCalled();
    });
  });

  describe('EV/Lux conversion', () => {
    it('should correctly convert between EV and Lux', () => {
      const testCases = [
        { ev: 0, expectedLux: 2.5 },
        { ev: 5, expectedLux: 80 },
        { ev: 10, expectedLux: 2560 },
        { ev: 15, expectedLux: 81920 },
        { ev: -5, expectedLux: 0.078125 }
      ];
      
      testCases.forEach(({ ev, expectedLux }) => {
        coreLightValues.setEV(ev, ValueSource.ManualInput);
        expect(coreLightValues.getLux()).toBeCloseTo(expectedLux, 2);
      });
    });

    it('should correctly convert between Lux and EV', () => {
      const testCases = [
        { lux: 2.5, expectedEV: 0 },
        { lux: 80, expectedEV: 5 },
        { lux: 2560, expectedEV: 10 },
        { lux: 81920, expectedEV: 15 },
        { lux: 0.078125, expectedEV: -5 }
      ];
      
      testCases.forEach(({ lux, expectedEV }) => {
        coreLightValues.setLux(lux, ValueSource.ManualInput);
        expect(coreLightValues.getEV()).toBeCloseTo(expectedEV, 1);
      });
    });
  });

  describe('edge cases', () => {
    it('should handle very small lux values', () => {
      coreLightValues.setLux(0.02, ValueSource.ManualInput); // MIN_LUX_VALUE
      expect(coreLightValues.getLux()).toBe(0.02);
      expect(coreLightValues.getEV()).toBe(-7);
    });

    it('should handle very large lux values', () => {
      coreLightValues.setLux(130000, ValueSource.ManualInput); // MAX_LUX_VALUE
      expect(coreLightValues.getLux()).toBe(130000);
      expect(coreLightValues.getEV()).toBe(15.7); // luxToEV100(130000, 2.5) rounded to 1 decimal
    });

    it('should maintain precision for common photography values', () => {
      // Common indoor lighting
      coreLightValues.setLux(320, ValueSource.ManualInput);
      expect(coreLightValues.getEV()).toBe(7);
      
      // Bright daylight
      coreLightValues.setLux(10240, ValueSource.ManualInput);
      expect(coreLightValues.getEV()).toBe(12);
      
      // Overcast day
      coreLightValues.setLux(1280, ValueSource.ManualInput);
      expect(coreLightValues.getEV()).toBe(9);
    });

    it('should handle very large EV values', () => {
      coreLightValues.setEV(16, ValueSource.ManualInput); // MAX_EV_VALUE
      expect(coreLightValues.getEV()).toBe(16);
      expect(coreLightValues.getLux()).toBe(163840); // 2.5 * 2^16
    });
  });
});
