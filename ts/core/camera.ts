/**
 * @file Manages pinhole camera specifications (focal length, pinhole diameter) and f-stop calculation.
 * Emits events for changes in settings and f-stop.
 */

import { calculateFStop, round } from '../utils/math.js';
import Storage from '../utils/storage.js';
import { EventBus } from '../utils/event-bus.js';
import { AppEvents } from '../constants/app-events.js';

/**
 * Interface for basic camera settings stored and loaded.
 */
export interface ICameraSettings {
  focalLength: number;
  pinholeDiameter: number;
}

// Interface for the structure of settings when loaded, including f-stop for completeness if ever stored.
// Note: Camera class itself doesn't store fStop, it's calculated.
export interface ICameraSettingsDetails extends ICameraSettings {
  fStop: number; // Always present as it's calculated in init()
}

export interface IFStopChangedPayload {
  fStop: number;
  oldFStop: number | undefined;
}

export interface IPinholeDiameterChangedPayload {
  pinholeDiameter: number;
  oldPinholeDiameter: number;
}

export interface IFocalLengthChangedPayload {
  focalLength: number;
  oldFocalLength: number;
}

export interface ISettingsLoadedPayload {
  settings: ICameraSettingsDetails;
}

export interface ISettingsSavedPayload {
  settings: ICameraSettings;
}

export class Camera {
  private focalLength: number;
  private pinholeDiameter: number;
  private fStop: number;
  private readonly eventBus: EventBus;
  private readonly storage: typeof Storage; // Use the type of the imported Storage object

  public static readonly DEFAULT_FOCAL_LENGTH: number = 50;
  public static readonly DEFAULT_PINHOLE_DIAMETER: number = 0.2;
  private static get STORAGE_KEY(): string {
    return Storage.keys?.CAMERA_SETTINGS || 'pinhole_camera_settings_ts'; // Use keys from Storage module
  } // Fallback key from original JS version for migration
  private static readonly LEGACY_STORAGE_KEY: string = 'camera';

  /**
   * Creates an instance of Camera.
   * @param {EventBus} eventBus - The application's event bus.
   * @param {typeof Storage} storage - The storage utility (ES module).
   */
  constructor(eventBus: EventBus, storage: typeof Storage) {
    this.eventBus = eventBus;
    this.storage = storage;
    this.focalLength = Camera.DEFAULT_FOCAL_LENGTH;
    this.pinholeDiameter = Camera.DEFAULT_PINHOLE_DIAMETER;
    this.fStop = NaN; // Initialize fStop, will be calculated in init
    this.init();
  }

  /**
   * Initializes the camera by loading saved settings and calculating the initial f-stop.
   * Should be called after the Camera instance is created.
   */
  public init(): void {
    this.loadSavedSettings();
    // loadSavedSettings now ensures fStop is calculated, so no need to check here
  }

  /**
   * Calculates the f-stop based on current focal length and pinhole diameter,
   * updates the internal fStop property, and emits an event if it changes.
   * @param emitFStopChangedEvent - Whether to emit the CAMERA_FSTOP_CHANGED event. Defaults to true.
   * @returns The new f-stop value.
   */
  private _calculateAndSetFStop(emitFStopChangedEvent: boolean = true): number {
    const rawFStop = calculateFStop(this.focalLength, this.pinholeDiameter);
    const newFStop = round(rawFStop, 1); // Round to 1 decimal place

    if (this.fStop !== newFStop) {
      const oldFStop = this.fStop; // Keep NaN as is, don't convert to undefined
      this.fStop = newFStop;
      if (emitFStopChangedEvent) {
        this.eventBus.emit(AppEvents.CAMERA_FSTOP_CHANGED, {
          fStop: this.fStop,
          oldFStop,
        } as IFStopChangedPayload);
      }
    }
    return this.fStop;
  }

  /**
   * Sets the focal length of the camera.
   * @param length - The new focal length in millimeters.
   */
  public setFocalLength(length: number): void {
    if (length > 0 && this.focalLength !== length) {
      const oldFocalLength = this.focalLength;
      this.focalLength = length;
      this.eventBus.emit(AppEvents.CAMERA_FOCAL_LENGTH_CHANGED, {
        focalLength: this.focalLength,
        oldFocalLength,
      } as IFocalLengthChangedPayload);
      this._calculateAndSetFStop(true);
      this.saveSettings();
    }
  }

  /**
   * Sets the pinhole diameter of the camera.
   * @param diameter - The new pinhole diameter in millimeters.
   */
  public setPinholeDiameter(diameter: number): void {
    if (diameter > 0 && this.pinholeDiameter !== diameter) {
      const oldPinholeDiameter = this.pinholeDiameter;
      this.pinholeDiameter = diameter;
      this.eventBus.emit(AppEvents.CAMERA_PINHOLE_DIAMETER_CHANGED, {
        pinholeDiameter: this.pinholeDiameter,
        oldPinholeDiameter,
      } as IPinholeDiameterChangedPayload);
      this._calculateAndSetFStop(true);
      this.saveSettings();
    }
  }

  /**
   * Saves the current camera settings (focal length and pinhole diameter) to storage.
   */
  public saveSettings(): void {
    const settings: ICameraSettings = {
      focalLength: this.focalLength,
      pinholeDiameter: this.pinholeDiameter,
    };
    this.storage.save(Camera.STORAGE_KEY, settings);
    this.eventBus.emit(AppEvents.CAMERA_SETTINGS_SAVED, { settings } as ISettingsSavedPayload);
  }

  /**
   * Loads camera settings from storage and applies them.
   * Emits CAMERA_SETTINGS_LOADED if settings are successfully loaded and applied.
   */
  public loadSavedSettings(): void {
    let settings = this.storage.load(Camera.STORAGE_KEY) as ICameraSettings | null;

    // Try legacy key if current key returns null
    if (!settings) {
      const legacySettings = this.storage.load(Camera.LEGACY_STORAGE_KEY) as ICameraSettings | null;
      if (legacySettings) {
        settings = legacySettings;
        // Optionally, save to new key and remove old one here if desired
        this.storage.save(Camera.STORAGE_KEY, legacySettings);
        this.storage.remove(Camera.LEGACY_STORAGE_KEY);
      }
    }

    if (settings) {
      // Ensure properties exist before assigning, providing defaults if not
      this.focalLength = typeof settings.focalLength === 'number' ? settings.focalLength : Camera.DEFAULT_FOCAL_LENGTH;
      this.pinholeDiameter = typeof settings.pinholeDiameter === 'number' ? settings.pinholeDiameter : Camera.DEFAULT_PINHOLE_DIAMETER;
      this._calculateAndSetFStop(true); // Recalculate f-stop and emit if changed

      this.eventBus.emit(AppEvents.CAMERA_SETTINGS_LOADED, {
        settings: this.getSettings(),
      } as ISettingsLoadedPayload);
    } else {
      // No settings found, ensure fStop is calculated before emitting
      if (isNaN(this.fStop)) {
        this._calculateAndSetFStop(true);
      }
      // Emit with default settings if nothing was loaded
      this.eventBus.emit(AppEvents.CAMERA_SETTINGS_LOADED, {
        settings: this.getSettings(),
      } as ISettingsLoadedPayload);
    }
  }

  /**
   * Gets the current detailed camera settings including f-stop.
   * @returns An object containing focalLength, pinholeDiameter, and fStop.
   */
  public getSettings(): ICameraSettingsDetails {
    return {
      focalLength: this.focalLength,
      pinholeDiameter: this.pinholeDiameter,
      fStop: this.fStop,
    };
  }

  /**
   * Gets the current focal length.
   * @returns The focal length in millimeters.
   */
  public getFocalLength(): number {
    return this.focalLength;
  }

  /**
   * Gets the current pinhole diameter.
   * @returns The pinhole diameter in millimeters.
   */
  public getPinholeDiameter(): number {
    return this.pinholeDiameter;
  }

  /**
   * Gets the current calculated f-stop.
   * @returns The f-stop value.
   */
  public getFStop(): number {
    // Ensure f-stop is calculated if it hasn't been yet (e.g., if init() wasn't called)
    if (isNaN(this.fStop)) {
      return this._calculateAndSetFStop(false); // Calculate but don't emit event here, init/setters handle that
    }
    return this.fStop;
  }
}
