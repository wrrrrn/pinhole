/**
 * Math utility functions for the Pinhole Photography Assistant
 */

/**
 * Calculate f-stop from focal length and pinhole diameter
 * @param focalLength - Focal length in mm
 * @param pinholeDiameter - Pinhole diameter in mm
 * @returns Calculated f-stop
 */
export function calculateFStop(focalLength: number, pinholeDiameter: number): number {
  if (focalLength === 0 || pinholeDiameter === 0) {
    return 0;
  }
  return focalLength / pinholeDiameter;
}

/**
 * Calculate log base 2 (needed for EV calculations)
 * @param x - Value to calculate log2
 * @returns Log base 2 of x
 */
export function log2(x: number): number {
  if (x <= 0) { // Math.log(0) is -Infinity, Math.log(negative) is NaN. Handle appropriately.
    return 0; // Or throw an error, depending on desired behavior for invalid input.
  }
  return Math.log(x) / Math.log(2);
}

/**
 * Convert Lux value to EV at ISO 100
 * @param lux - Lux value
 * @param calibrationConstant - Calibration constant (default: 2.5)
 * @returns EV value at ISO 100
 */
export function luxToEV100(lux: number, calibrationConstant: number = 2.5): number {
  if (lux <= 0) {
    return 0; // EV is not well-defined for non-positive lux values.
  }
  return log2(lux / calibrationConstant);
}

/**
 * Convert EV at ISO 100 to Lux value
 * @param ev100 - EV value at ISO 100
 * @param calibrationConstant - Calibration constant (default: 2.5)
 * @returns Lux value
 */
export function EV100ToLux(ev100: number, calibrationConstant: number = 2.5): number {
  return calibrationConstant * Math.pow(2, ev100);
}

/**
 * Calculate EV adjusted for film ISO
 * @param ev100 - EV at ISO 100
 * @param filmISO - Film ISO/ASA
 * @returns EV adjusted for film ISO
 */
export function calculateEVFilm(ev100: number, filmISO: number): number {
  if (filmISO <= 0) {
    // Or throw an error, as ISO should be positive.
    return ev100; // Return ev100 if filmISO is invalid, or handle as an error.
  }
  return ev100 + log2(filmISO / 100);
}

/**
 * Calculate exposure time in seconds
 * @param fStop - F-stop value
 * @param evFilm - EV adjusted for film ISO
 * @returns Exposure time in seconds
 */
export function calculateExposureTime(fStop: number, evFilm: number): number {
  if (fStop === 0) {
    return Infinity; // Or handle as an error, as fStop cannot be 0.
  }
  // N = f-stop, T = exposure time, L = luminance (related to EV)
  // EV = log2( (N^2) / T * (S/K) )
  // We use a common formula: T = N^2 / 2^EV (assuming S/K factor is incorporated into EV calculation)
  return (fStop * fStop) / Math.pow(2, evFilm);
}

/**
 * Round to specified decimal places
 * @param value - Value to round
 * @param decimals - Number of decimal places
 * @returns Rounded value
 */
export function round(value: number, decimals: number = 2): number {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

/**
 * Clamps a value between a minimum and maximum.
 * @param value - The value to clamp.
 * @param min - The minimum value.
 * @param max - The maximum value.
 * @returns The clamped value.
 */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}
