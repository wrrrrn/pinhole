import { Exposure } from './exposure';
import { EventBus } from '../utils/event-bus';
import { AppEvents } from '../constants/app-events';
import type { ICamera, IFilm, ILightMeter, IExposureCalculationResult } from './exposure';
import { round } from '../utils/math';

// Mock TimeFormat
jest.mock('../utils/time-format', () => ({
  __esModule: true,
  default: {
    formatTime: jest.fn((seconds: number) => {
      // Convert to fractional notation for common values
      if (seconds === 0.0625) return '1/15s';
      if (seconds === 0.125) return '1/8s';
      if (seconds === 0.001953125) return '1/512s';
      if (seconds === 0.005859375) return '1/171s';
      
      // Special case for very specific times that appear in tests
      if (Math.abs(seconds - 0.001953125) < 0.00001) return '1/512s';
      if (Math.abs(seconds - 0.005859375) < 0.00001) return '1/171s';
      
      // Fall back to decimal notation for other values
      return `${seconds}s`;
    })
  }
}));

describe('Exposure', () => {
  let exposure: Exposure;
  let mockCamera: jest.Mocked<ICamera>;
  let mockFilm: jest.Mocked<IFilm>;
  let mockLightMeter: jest.Mocked<ILightMeter>;
  let eventBus: EventBus;

  beforeEach(() => {
    // Clear all mocks
    jest.clearAllMocks();

    // Create instances
    eventBus = new EventBus();

    // Create mocked instances
    mockCamera = {
      getSettings: jest.fn()
    };

    mockFilm = {
      getSettings: jest.fn(),
      applyReciprocityCorrection: jest.fn()
    };

    mockLightMeter = {
      getCurrentReadings: jest.fn()
    };

    // Create exposure instance
    exposure = new Exposure(mockCamera, mockFilm, mockLightMeter, eventBus);
  });

  describe('calculate', () => {
    it('should calculate exposure successfully with valid inputs', () => {
      // Setup mocks
      mockCamera.getSettings.mockReturnValue({
        fStop: 8
      });

      mockFilm.getSettings.mockReturnValue({
        iso: 100
      });

      mockLightMeter.getCurrentReadings.mockReturnValue({
        ev: 10
      });

      mockFilm.applyReciprocityCorrection.mockImplementation((seconds) => seconds * 2);

      const emitSpy = jest.spyOn(eventBus, 'emit');

      // Execute
      const result = exposure.calculate();

      // Assert
      expect(result.status).toBe('success');
      expect(result.data).toBeDefined();
      
      if (result.status === 'success' && result.data) {
        expect(result.data.ev100).toBe(10);
        expect(result.data.iso).toBe(100);
        expect(result.data.fStop).toBe(8);
        expect(result.data.meteredSeconds).toBeCloseTo(0.0625, 2);
        expect(result.data.adjustedSeconds).toBeCloseTo(0.125, 2);
        expect(result.data.meteredTimeFormatted).toBe('1/15s');
        expect(result.data.adjustedTimeFormatted).toBe('1/8s');
      }

      expect(emitSpy).toHaveBeenCalledWith(
        AppEvents.EXPOSURE_CALCULATED,
        expect.objectContaining({
          ev100: 10,
          iso: 100,
          fStop: 8
        })
      );
    });

    it('should return error when light meter EV reading is null', () => {
      // Setup mocks
      mockCamera.getSettings.mockReturnValue({
        fStop: 8
      });

      mockFilm.getSettings.mockReturnValue({
        iso: 100
      });

      mockLightMeter.getCurrentReadings.mockReturnValue({
        ev: null
      });

      // Execute
      const result = exposure.calculate();

      // Assert
      expect(result.status).toBe('error');
      expect(result.message).toBe('Light meter EV reading is null, cannot calculate exposure.');
    });

    it('should return error when ISO is invalid', () => {
      // Setup mocks
      mockCamera.getSettings.mockReturnValue({
        fStop: 8
      });

      mockFilm.getSettings.mockReturnValue({
        iso: 0
      });

      mockLightMeter.getCurrentReadings.mockReturnValue({
        ev: 10
      });

      // Execute
      const result = exposure.calculate();

      // Assert
      expect(result.status).toBe('error');
      expect(result.message).toBe('Film ISO must be positive.');
    });

    it('should return error when f-stop is invalid', () => {
      // Setup mocks
      mockCamera.getSettings.mockReturnValue({
        fStop: 0
      });

      mockFilm.getSettings.mockReturnValue({
        iso: 100
      });

      mockLightMeter.getCurrentReadings.mockReturnValue({
        ev: 10
      });

      // Execute
      const result = exposure.calculate();

      // Assert
      expect(result.status).toBe('error');
      expect(result.message).toBe('Camera f-stop must be positive.');
    });

    it('should handle calculation errors gracefully', () => {
      // Setup mocks to throw an error
      mockCamera.getSettings.mockImplementation(() => {
        throw new Error('Camera error');
      });

      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();

      // Execute
      const result = exposure.calculate();

      // Assert
      expect(result.status).toBe('error');
      expect(result.message).toBe('Camera error');
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        '[ExposureTS] Error calculating exposure:',
        expect.any(Error)
      );

      consoleErrorSpy.mockRestore();
    });
  });

  describe('edge cases and boundary conditions', () => {
    it('should handle very low EV values', () => {
      mockCamera.getSettings.mockReturnValue({ fStop: 8 });
      mockFilm.getSettings.mockReturnValue({ iso: 100 });
      mockLightMeter.getCurrentReadings.mockReturnValue({ ev: -7 });
      mockFilm.applyReciprocityCorrection.mockImplementation((s) => s);

      const result = exposure.calculate();
      
      expect(result.status).toBe('success');
      if (result.status === 'success' && result.data) {
        expect(result.data.meteredSeconds).toBeCloseTo(8192, 2); // 8^2 / 2^-7
      }
    });

    it('should handle very high EV values', () => {
      mockCamera.getSettings.mockReturnValue({ fStop: 8 });
      mockFilm.getSettings.mockReturnValue({ iso: 100 });
      mockLightMeter.getCurrentReadings.mockReturnValue({ ev: 21 });
      mockFilm.applyReciprocityCorrection.mockImplementation((s) => s);

      const result = exposure.calculate();
      
      expect(result.status).toBe('success');
      if (result.status === 'success' && result.data) {
        expect(result.data.meteredSeconds).toBeCloseTo(0.00003052, 6); // 8^2 / 2^21
      }
    });

    it('should handle very small f-stop values', () => {
      mockCamera.getSettings.mockReturnValue({ fStop: 0.5 });
      mockFilm.getSettings.mockReturnValue({ iso: 100 });
      mockLightMeter.getCurrentReadings.mockReturnValue({ ev: 10 });
      mockFilm.applyReciprocityCorrection.mockImplementation((s) => s);

      const result = exposure.calculate();
      
      expect(result.status).toBe('success');
      if (result.status === 'success' && result.data) {
        expect(result.data.meteredSeconds).toBeCloseTo(0.000244, 6); // 0.5^2 / 2^10
      }
    });

    it('should handle very large f-stop values', () => {
      mockCamera.getSettings.mockReturnValue({ fStop: 128 });
      mockFilm.getSettings.mockReturnValue({ iso: 100 });
      mockLightMeter.getCurrentReadings.mockReturnValue({ ev: 10 });
      mockFilm.applyReciprocityCorrection.mockImplementation((s) => s);

      const result = exposure.calculate();
      
      expect(result.status).toBe('success');
      if (result.status === 'success' && result.data) {
        expect(result.data.meteredSeconds).toBeCloseTo(16, 2); // 128^2 / 2^10
      }
    });

    it('should handle very low ISO values', () => {
      mockCamera.getSettings.mockReturnValue({ fStop: 8 });
      mockFilm.getSettings.mockReturnValue({ iso: 6 });
      mockLightMeter.getCurrentReadings.mockReturnValue({ ev: 10 });
      mockFilm.applyReciprocityCorrection.mockImplementation((s) => s);

      const result = exposure.calculate();
      
      expect(result.status).toBe('success');
      if (result.status === 'success' && result.data) {
        // evFilm = 10 + log2(6/100) ≈ 10 - 4.06 ≈ 5.94
        expect(result.data.meteredSeconds).toBeCloseTo(1.03, 1);
      }
    });

    it('should handle very high ISO values', () => {
      mockCamera.getSettings.mockReturnValue({ fStop: 8 });
      mockFilm.getSettings.mockReturnValue({ iso: 25600 });
      mockLightMeter.getCurrentReadings.mockReturnValue({ ev: 10 });
      mockFilm.applyReciprocityCorrection.mockImplementation((s) => s);

      const result = exposure.calculate();
      
      expect(result.status).toBe('success');
      if (result.status === 'success' && result.data) {
        // evFilm = 10 + log2(25600/100) = 10 + 8 = 18
        expect(result.data.meteredSeconds).toBeCloseTo(0.000244, 6);
      }
    });

    it('should handle extreme reciprocity corrections', () => {
      mockCamera.getSettings.mockReturnValue({ fStop: 8 });
      mockFilm.getSettings.mockReturnValue({ iso: 100 });
      mockLightMeter.getCurrentReadings.mockReturnValue({ ev: 0 });
      // Extreme reciprocity failure: 10x correction
      mockFilm.applyReciprocityCorrection.mockImplementation((s) => s * 10);

      const result = exposure.calculate();
      
      expect(result.status).toBe('success');
      if (result.status === 'success' && result.data) {
        expect(result.data.meteredSeconds).toBeCloseTo(64, 2);
        expect(result.data.adjustedSeconds).toBeCloseTo(640, 2);
      }
    });

    it('should handle negative ISO gracefully', () => {
      mockCamera.getSettings.mockReturnValue({ fStop: 8 });
      mockFilm.getSettings.mockReturnValue({ iso: -100 });
      mockLightMeter.getCurrentReadings.mockReturnValue({ ev: 10 });

      const result = exposure.calculate();
      
      expect(result.status).toBe('error');
      expect(result.message).toBe('Film ISO must be positive.');
    });

    it('should handle negative f-stop gracefully', () => {
      mockCamera.getSettings.mockReturnValue({ fStop: -8 });
      mockFilm.getSettings.mockReturnValue({ iso: 100 });
      mockLightMeter.getCurrentReadings.mockReturnValue({ ev: 10 });

      const result = exposure.calculate();
      
      expect(result.status).toBe('error');
      expect(result.message).toBe('Camera f-stop must be positive.');
    });
  });

  describe('exposure calculation formulas', () => {
    it('should calculate correct exposure times for various EV and f-stop combinations', () => {
      // Test data: [ev100, iso, fStop, expectedMeteredSeconds]
      const testCases: [number, number, number, number][] = [
        [10, 100, 8, 0.0625],      // EV10, ISO 100, f/8 = 1/16s
        [15, 100, 8, 0.00195313],  // EV15, ISO 100, f/8 = 1/512s
        [5, 100, 8, 2],            // EV5, ISO 100, f/8 = 2s
        [10, 400, 8, 0.015625],    // EV10, ISO 400, f/8 = 1/64s
        [10, 100, 16, 0.25],       // EV10, ISO 100, f/16 = 1/4s
        [10, 100, 4, 0.015625],    // EV10, ISO 100, f/4 = 1/64s
      ];

      testCases.forEach(([ev100, iso, fStop, expectedSeconds]) => {
        // Setup mocks
        mockCamera.getSettings.mockReturnValue({
          fStop
        });

        mockFilm.getSettings.mockReturnValue({
          iso
        });

        mockLightMeter.getCurrentReadings.mockReturnValue({
          ev: ev100
        });

        mockFilm.applyReciprocityCorrection.mockImplementation((seconds) => seconds);

        // Execute
        const result = exposure.calculate();

        // Assert
        expect(result.status).toBe('success');
        if (result.status === 'success' && result.data) {
          expect(result.data.meteredSeconds).toBeCloseTo(expectedSeconds, 5);
        }
      });
    });
  });

  describe('getLastCalculation', () => {
    it('should return null when no calculation has been performed', () => {
      const result = exposure.getLastCalculation();
      expect(result).toBeNull();
    });

    it('should return last calculation after successful calculation', () => {
      // Setup mocks for a successful calculation
      mockCamera.getSettings.mockReturnValue({
        fStop: 8
      });

      mockFilm.getSettings.mockReturnValue({
        iso: 100
      });

      mockLightMeter.getCurrentReadings.mockReturnValue({
        ev: 10
      });

      mockFilm.applyReciprocityCorrection.mockImplementation((seconds) => seconds * 2);

      // Perform calculation
      exposure.calculate();

      // Get last calculation
      const lastCalc = exposure.getLastCalculation();

      // Assert
      expect(lastCalc).not.toBeNull();
      expect(lastCalc?.meteredSeconds).toBeCloseTo(0.0625, 2);
      expect(lastCalc?.adjustedSeconds).toBeCloseTo(0.125, 2);
      expect(lastCalc?.meteredTimeFormatted).toBe('1/15s');
      expect(lastCalc?.adjustedTimeFormatted).toBe('1/8s');
    });
  });

  describe('event emission', () => {
    it('should emit EXPOSURE_CALCULATED event with correct payload', () => {
      mockCamera.getSettings.mockReturnValue({ fStop: 8 });
      mockFilm.getSettings.mockReturnValue({ iso: 100 });
      mockLightMeter.getCurrentReadings.mockReturnValue({ ev: 10 });
      mockFilm.applyReciprocityCorrection.mockImplementation((s) => s * 2);

      const emitSpy = jest.spyOn(eventBus, 'emit');
      
      exposure.calculate();

      expect(emitSpy).toHaveBeenCalledTimes(1);
      expect(emitSpy).toHaveBeenCalledWith(
        AppEvents.EXPOSURE_CALCULATED,
        expect.objectContaining({
          ev100: 10,
          evFilm: 10,
          fStop: 8,
          iso: 100,
          meteredSeconds: 0.0625,
          adjustedSeconds: 0.125,
          meteredTimeFormatted: '1/15s',
          adjustedTimeFormatted: '1/8s',
          reciprocityProfile: ''
        })
      );
    });

    it('should not emit event when calculation fails', () => {
      mockCamera.getSettings.mockReturnValue({ fStop: 0 });
      mockFilm.getSettings.mockReturnValue({ iso: 100 });
      mockLightMeter.getCurrentReadings.mockReturnValue({ ev: 10 });

      const emitSpy = jest.spyOn(eventBus, 'emit');
      
      exposure.calculate();

      expect(emitSpy).not.toHaveBeenCalled();
    });
  });

  describe('multiple calculations', () => {
    it('should update last calculation on each successful calculation', () => {
      // First calculation
      mockCamera.getSettings.mockReturnValue({ fStop: 8 });
      mockFilm.getSettings.mockReturnValue({ iso: 100 });
      mockLightMeter.getCurrentReadings.mockReturnValue({ ev: 10 });
      mockFilm.applyReciprocityCorrection.mockImplementation((s) => s);

      exposure.calculate();
      let lastCalc = exposure.getLastCalculation();
      
      expect(lastCalc?.meteredSeconds).toBeCloseTo(0.0625, 2);
      expect(lastCalc?.adjustedSeconds).toBeCloseTo(0.0625, 2);

      // Second calculation with different values
      mockCamera.getSettings.mockReturnValue({ fStop: 16 });
      mockFilm.getSettings.mockReturnValue({ iso: 400 });
      mockLightMeter.getCurrentReadings.mockReturnValue({ ev: 15 });
      mockFilm.applyReciprocityCorrection.mockImplementation((s) => s * 3);

      exposure.calculate();
      lastCalc = exposure.getLastCalculation();
      
      // evFilm = 15 + log2(400/100) = 15 + 2 = 17
      // meteredSeconds = 16^2 / 2^17 = 256 / 131072 = 0.00195313
      expect(lastCalc?.meteredSeconds).toBeCloseTo(0.00195313, 6);
      expect(lastCalc?.adjustedSeconds).toBeCloseTo(0.00585938, 6);
    });

    it('should not update last calculation on failed calculation', () => {
      // First successful calculation
      mockCamera.getSettings.mockReturnValue({ fStop: 8 });
      mockFilm.getSettings.mockReturnValue({ iso: 100 });
      mockLightMeter.getCurrentReadings.mockReturnValue({ ev: 10 });
      mockFilm.applyReciprocityCorrection.mockImplementation((s) => s);

      exposure.calculate();
      const firstCalc = exposure.getLastCalculation();
      
      expect(firstCalc?.meteredSeconds).toBeCloseTo(0.0625, 2);

      // Second failed calculation
      mockLightMeter.getCurrentReadings.mockReturnValue({ ev: null });
      
      exposure.calculate();
      const secondCalc = exposure.getLastCalculation();
      
      // Should still have the first calculation values
      expect(secondCalc?.meteredSeconds).toBeCloseTo(0.0625, 2);
      expect(secondCalc?.adjustedSeconds).toBeCloseTo(0.0625, 2);
    });
  });

  describe('formatted time values', () => {
    it('should include formatted time values in calculation result', () => {
      mockCamera.getSettings.mockReturnValue({ fStop: 8 });
      mockFilm.getSettings.mockReturnValue({ iso: 100 });
      mockLightMeter.getCurrentReadings.mockReturnValue({ ev: 10 });
      mockFilm.applyReciprocityCorrection.mockImplementation((s) => s * 2);

      const result = exposure.calculate();
      
      expect(result.status).toBe('success');
      if (result.status === 'success' && result.data) {
        expect(result.data.meteredTimeFormatted).toBe('1/15s');
        expect(result.data.adjustedTimeFormatted).toBe('1/8s');
      }
    });

    it('should include formatted time values in getLastCalculation', () => {
      mockCamera.getSettings.mockReturnValue({ fStop: 8 });
      mockFilm.getSettings.mockReturnValue({ iso: 100 });
      mockLightMeter.getCurrentReadings.mockReturnValue({ ev: 10 });
      mockFilm.applyReciprocityCorrection.mockImplementation((s) => s * 2);

      exposure.calculate();
      const lastCalc = exposure.getLastCalculation();
      
      expect(lastCalc?.meteredTimeFormatted).toBe('1/15s');
      expect(lastCalc?.adjustedTimeFormatted).toBe('1/8s');
    });
  });
});
