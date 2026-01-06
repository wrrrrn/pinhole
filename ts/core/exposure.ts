/**
 * @file Exposure module for the Pinhole Photography Assistant
 * Calculates exposure times based on camera, film, and light meter data.
 */

import { EventBus } from '../utils/event-bus.js';
import { AppEvents } from '../constants/app-events.js';
import { calculateEVFilm, calculateExposureTime, round } from '../utils/math.js';
import TimeFormat from '../utils/time-format.js'; // Corrected path

// --- Interfaces for Dependencies ---

/**
 * Interface for Camera module's settings required by Exposure calculation.
 */
export interface IExposureCameraSettings {
  fStop: number;
}

/**
 * Interface for the Camera module, defining methods required by Exposure.
 */
export interface ICamera {
  getSettings(): IExposureCameraSettings;
}

/**
 * Interface for Film module's settings required by Exposure calculation.
 */
export interface IExposureFilmSettings {
  iso: number;
}

/**
 * Interface for the Film module, defining methods required by Exposure.
 */
export interface IFilm {
  getSettings(): IExposureFilmSettings;
  applyReciprocityCorrection(seconds: number): number;
}

/**
 * Interface for LightMeter module's readings required by Exposure calculation.
 * Assumes 'ev' is equivalent to EV100.
 */
export interface IExposureLightMeterReadings {
  ev: number | null; // EV at ISO 100. Exposure class needs to handle null.
}

/**
 * Interface for the LightMeter module, defining methods required by Exposure.
 */
export interface ILightMeter {
  getCurrentReadings(): IExposureLightMeterReadings;
}

// --- Interfaces for Exposure Calculation Data & Result ---

/**
 * @interface IExposureCalculationData
 * @description Defines the structure of the data object returned by a successful exposure calculation.
 */
export interface IExposureCalculationData {
  ev100: number;
  evFilm: number;
  fStop: number;
  iso: number;
  meteredSeconds: number;
  adjustedSeconds: number;
  meteredTimeFormatted: string;
  adjustedTimeFormatted: string;
  reciprocityProfile: string;
}

/**
 * @interface IExposureCalculationResult
 * @description Defines the structure of the object returned by the Exposure.calculate() method.
 */
export interface IExposureCalculationResult {
  status: 'success' | 'error';
  data?: IExposureCalculationData;
  message?: string;
}

export class Exposure {
  private meteredExposureSeconds: number | null = null;
  private adjustedExposureSeconds: number | null = null;

  constructor(
    private readonly camera: ICamera,
    private readonly film: IFilm,
    private readonly lightMeter: ILightMeter,
    private readonly eventBus: EventBus
  ) {}

  /**
   * Calculate exposure times based on current camera, film, and light meter settings
   * @returns {IExposureCalculationResult} Object containing metered and adjusted exposure times or an error status
   */
  public calculate(): IExposureCalculationResult {
    try {
      const cameraSettings = this.camera.getSettings();
      const filmSettings = this.film.getSettings();
      const lightMeterReadings = this.lightMeter.getCurrentReadings();

      if (lightMeterReadings.ev === null) {
        throw new Error('Light meter EV reading is null, cannot calculate exposure.');
      }

      const ev100 = lightMeterReadings.ev;
      const { iso } = filmSettings;
      const { fStop } = cameraSettings;

      if (iso <= 0) {
        throw new Error('Film ISO must be positive.');
      }
      if (fStop <= 0) {
        throw new Error('Camera f-stop must be positive.');
      }

      const evFilm = calculateEVFilm(ev100, iso);
      const meteredSeconds = calculateExposureTime(fStop, evFilm);
      const adjustedSeconds = this.film.applyReciprocityCorrection(meteredSeconds);

      // Store the calculated values
      this.meteredExposureSeconds = meteredSeconds;
      this.adjustedExposureSeconds = adjustedSeconds;

      const calculationData: IExposureCalculationData = {
        ev100,
        evFilm,
        fStop,
        iso,
        meteredSeconds,
        adjustedSeconds,
        meteredTimeFormatted: TimeFormat.formatTime(meteredSeconds),
        adjustedTimeFormatted: TimeFormat.formatTime(adjustedSeconds),
        reciprocityProfile: '', // This property is not used in the provided code
      };

      console.log('[ExposureTS] Emitting EXPOSURE_CALCULATED with payload:', calculationData);
      this.eventBus.emit(AppEvents.EXPOSURE_CALCULATED, calculationData);

      return {
        status: 'success',
        data: calculationData,
      };
    } catch (error) {
      const errorInstance = error as Error;
      console.error('[ExposureTS] Error calculating exposure:', errorInstance);
      const errorMessage = errorInstance.message;
      return {
        status: 'error',
        message: errorMessage,
      };
    }
  }

  /**
   * Get the last calculated exposure times
   * @returns {Object | null} Object containing the last calculated exposure times, or null if no calculation has been performed.
   */
  public getLastCalculation(): { meteredSeconds: number; adjustedSeconds: number; meteredTimeFormatted: string; adjustedTimeFormatted: string; } | null {
    if (this.meteredExposureSeconds === null || this.adjustedExposureSeconds === null) {
      return null;
    }

    return {
      meteredSeconds: this.meteredExposureSeconds,
      adjustedSeconds: this.adjustedExposureSeconds,
      meteredTimeFormatted: TimeFormat.formatTime(this.meteredExposureSeconds),
      adjustedTimeFormatted: TimeFormat.formatTime(this.adjustedExposureSeconds),
    };
  }
}

export default Exposure;
