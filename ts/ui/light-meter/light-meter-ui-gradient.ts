import { MeteringMode } from '../../core/light-meter/interfaces/core-light-values.interface.js';
import { GraphUtils } from '../../utils/graph-utils.js';
import { GradientStop } from './light-meter-ui-types.js';

/**
 * Provides utility methods for handling gradients, colors, and visual representation
 * of light meter values.
 */
export class LightMeterGradientUtils {
  private readonly MIN_LUX: number;
  private readonly MAX_LUX: number;
  private readonly MIN_EV: number;
  private readonly MAX_EV: number;
  
  // Gradient color stops matching UI Design Guidelines
  private readonly GRADIENT_STOPS: GradientStop[] = [
    { position: 0, color: '#1e3a8a' },    // Night/Very Low Light
    { position: 0.2, color: '#1d4ed8' },  // Low Indoor/Outdoor  
    { position: 0.4, color: '#60a5fa' },  // Moderate Light
    { position: 0.6, color: '#fbbf24' },  // Overcast/Indoor
    { position: 0.8, color: '#f59e0b' },  // Indirect Daylight
    { position: 1, color: '#d97706' }     // Direct Sunlight
  ];

  /**
   * Create gradient utility with min/max value ranges
   */
  constructor(minLux: number, maxLux: number, minEV: number, maxEV: number) {
    this.MIN_LUX = minLux;
    this.MAX_LUX = maxLux;
    this.MIN_EV = minEV;
    this.MAX_EV = maxEV;
  }

  /**
   * Returns a color from the gradient based on a position (0-100)
   */
  public getGradientColorAtPosition(position: number): string {
    // Ensure position is within bounds
    position = Math.max(0, Math.min(100, position));
    
    // Find the two gradient stops that bracket this position
    let lowerStop: GradientStop = this.GRADIENT_STOPS[0];
    let upperStop: GradientStop = this.GRADIENT_STOPS[this.GRADIENT_STOPS.length - 1];
    
    for (let i = 0; i < this.GRADIENT_STOPS.length - 1; i++) {
      if (position >= this.GRADIENT_STOPS[i].position * 100 && position <= this.GRADIENT_STOPS[i + 1].position * 100) {
        lowerStop = this.GRADIENT_STOPS[i];
        upperStop = this.GRADIENT_STOPS[i + 1];
        break;
      }
    }
    
    // If position exactly matches a stop, return that color
    if (position === lowerStop.position * 100) {
      return lowerStop.color;
    }
    
    if (position === upperStop.position * 100) {
      return upperStop.color;
    }
    
    // Otherwise interpolate between the two stops
    const range = upperStop.position - lowerStop.position;
    const positionInRange = (position / 100) - lowerStop.position;
    const ratio = positionInRange / range;
    
    // Parse hex colors to RGB
    const lowerRGB = this._hexToRgb(lowerStop.color);
    const upperRGB = this._hexToRgb(upperStop.color);
    
    if (!lowerRGB || !upperRGB) {
      return lowerStop.color; // Fallback
    }
    
    // Interpolate RGB values
    const r = Math.round(lowerRGB.r + ratio * (upperRGB.r - lowerRGB.r));
    const g = Math.round(lowerRGB.g + ratio * (upperRGB.g - lowerRGB.g));
    const b = Math.round(lowerRGB.b + ratio * (upperRGB.b - lowerRGB.b));
    
    // Convert back to hex
    return `#${this._componentToHex(r)}${this._componentToHex(g)}${this._componentToHex(b)}`;
  }

  /**
   * Get appropriate text color for contrast against a background color
   * Following UI Design Guidelines:
   * - Dark backgrounds (blues): white text (#FFFFFF)
   * - Light backgrounds (amber/orange): dark text (#1F2937)
   */
  public getContrastTextColor(backgroundColor: string): string {
    // Parse hex color to RGB
    const hex = backgroundColor.replace('#', '');
    const rgb = {
      r: parseInt(hex.substring(0, 2), 16),
      g: parseInt(hex.substring(2, 4), 16),
      b: parseInt(hex.substring(4, 6), 16)
    };
    
    // Calculate perceived brightness using standard formula
    const brightness = (rgb.r * 299 + rgb.g * 587 + rgb.b * 114) / 1000;
    
    // Return dark text for light backgrounds, white for dark backgrounds
    return brightness > 128 ? '#1F2937' : '#FFFFFF';
  }

  /**
   * Calculate position (0-100) on gradient scale based on value and mode
   */
  public calculatePositionFromValue(value: number, mode: MeteringMode): number {
    if (mode === MeteringMode.Lux) {
      // Use logarithmic scale for Lux as per UI guidelines
      return GraphUtils.logScale(value, this.MIN_LUX, this.MAX_LUX, 0, 100);
    } else if (mode === MeteringMode.EV) {
      // Use linear scale for EV as per UI guidelines
      return GraphUtils.linearScale(value, this.MIN_EV, this.MAX_EV, 0, 100);
    } else {
      // Camera mode - convert camera lux reading to position
      return GraphUtils.logScale(value, this.MIN_LUX, this.MAX_LUX, 0, 100);
    }
  }

  /**
   * Convert a position on gradient (0-100) to a value in the specified mode
   */
  public calculateValueFromPosition(position: number, mode: MeteringMode): number {
    // Position is a value from 0-100 (percentage)
    if (mode === MeteringMode.Lux) {
      // For Lux mode, use logarithmic scale (MIN_LUX to MAX_LUX)
      const minLog = Math.log(this.MIN_LUX);
      const maxLog = Math.log(this.MAX_LUX);
      const valueLog = (position / 100) * (maxLog - minLog) + minLog;
      return Math.exp(valueLog);
    }
    
    // For EV mode, use linear scale
    return this.MIN_EV + (position / 100) * (this.MAX_EV - this.MIN_EV);
  }

  /**
   * Interpolate color based on light value and mode
   * This is the main method for getting background colors
   */
  public interpolateColor(value: number, mode: MeteringMode): string {
    const position = this.calculatePositionFromValue(value, mode);
    return this.getGradientColorAtPosition(position);
  }

  /**
   * Convert hex color to RGB components
   * @private
   */
  private _hexToRgb(hex: string): { r: number, g: number, b: number } | null {
    // Remove # if present
    hex = hex.replace(/^#/, '');
    
    // Parse hex values
    const bigint = parseInt(hex, 16);
    
    if (isNaN(bigint)) {
      return null;
    }
    
    return {
      r: (bigint >> 16) & 255,
      g: (bigint >> 8) & 255,
      b: bigint & 255
    };
  }

  /**
   * Convert a color component (0-255) to a two-digit hex string
   * @private
   */
  private _componentToHex(c: number): string {
    const hex = Math.max(0, Math.min(255, Math.round(c))).toString(16);
    return hex.length === 1 ? '0' + hex : hex;
  }
}
