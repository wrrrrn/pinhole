/**
 * @file Film module for the Pinhole Photography Assistant
 * Manages film settings (ISO, reciprocity failure profiles) and emits events on changes.
 */

import { EventBus } from '../utils/event-bus.js';
import { AppEvents } from '../constants/app-events.js';
import { IFilm as IExposureModuleFilm } from './exposure.js'; // Alias to avoid name clash if IFilm is defined locally
import Storage from '../utils/storage.js';

/**
 * Describes a reciprocity failure correction profile.
 */
export interface IReciprocityProfile {
  readonly name: string;
  readonly description: string;
  readonly correctionFn: (seconds: number) => number;
}

/**
 * Describes the basic film settings that are stored.
 */
export interface IFilmSettings {
  iso: number;
  reciprocityProfileKey: string;
}

/**
 * Describes the film settings along with the profile name for detailed retrieval.
 */
export interface IFilmSettingsWithDetails extends IFilmSettings {
  profileName: string;
}

/**
 * Describes the structure for available profiles (key-name pairs).
 */
export interface IAvailableProfiles {
  [key: string]: string;
}

// Default film settings
const DEFAULT_FILM_SETTINGS: IFilmSettingsWithDetails = {
  iso: 100,
  reciprocityProfileKey: 'none',
  profileName: 'Default Profile',
};

export class Film implements IExposureModuleFilm { // Explicitly implement the interface from Exposure module
  private iso: number;
  private reciprocityProfileKey: string;
  private readonly profiles: Map<string, IReciprocityProfile>;
  private readonly eventBus: EventBus;
  private static readonly STORAGE_KEY_FILM_SETTINGS = 'filmSettings'; // Consistent with Storage.keys.FILM_SETTINGS if it exists

  constructor(eventBus: EventBus, initialIso: number = 100, initialProfileKey: string = 'none') {
    this.eventBus = eventBus;
    this.iso = initialIso;
    this.reciprocityProfileKey = initialProfileKey;

    this.profiles = new Map<string, IReciprocityProfile>([
      ['none', {
        name: 'No Reciprocity Correction',
        description: 'No reciprocity failure correction applied.',
        correctionFn: (seconds: number): number => seconds,
      }],
      ['bw-modern', {
        name: 'Generic B&W Modern Film',
        description: 'General-purpose correction for modern black and white films.',
        correctionFn: (seconds: number): number => {
          if (seconds <= 1) return seconds;
          if (seconds <= 10) return seconds * 1.1;
          if (seconds <= 100) return seconds * 1.3;
          return seconds * 1.5;
        },
      }],
      ['kodak-ultramax', {
        name: 'Kodak UltraMax 400',
        description: 'Reciprocity correction for Kodak UltraMax 400 color negative film.',
        correctionFn: (seconds: number): number => {
            if (seconds < 1) return seconds;
            if (seconds <= 10) return seconds * 1.33;
            if (seconds <= 100) return seconds * 1.5;
            return seconds * 2;
        },
      }],
      ['paper', {
        name: 'Generic Photographic Paper',
        description: 'General-purpose correction for photographic paper.',
        correctionFn: (seconds: number): number => {
          if (seconds <= 1) return seconds;
          if (seconds <= 10) return seconds * 1.5;
          if (seconds <= 100) return seconds * 2;
          return seconds * 3;
        },
      }],
    ]);

    // Ensure initialProfileKey is valid
    if (!this.profiles.has(this.reciprocityProfileKey)) {
        this.reciprocityProfileKey = 'none';
    }
    
    this.loadSavedSettings();
  }

  /**
   * Gets available reciprocity profiles as an object of key-name pairs.
   * @returns {IAvailableProfiles} Object containing profile keys and names.
   */
  public getAvailableProfiles(): IAvailableProfiles {
    const profileOptions: IAvailableProfiles = {};
    this.profiles.forEach((profile, key) => {
      profileOptions[key] = profile.name;
    });
    return profileOptions;
  }

  /**
   * Gets all reciprocity profiles with their full details.
   * @returns {ReadonlyMap<string, IReciprocityProfile>} A read-only map of all profiles.
   */
  public getProfiles(): ReadonlyMap<string, IReciprocityProfile> {
    return this.profiles;
  }

  /**
   * Sets the film ISO.
   * @param {number} iso - Film ISO/ASA value. Must be positive.
   */
  public setISO(iso: number): void {
    if (iso > 0 && this.iso !== iso) {
      const oldIso = this.iso;
      this.iso = iso;
      this.saveSettings();
      this.eventBus.emit(AppEvents.FILM_ISO_CHANGED, { newIso: this.iso, oldIso });
    }
  }

  /**
   * Sets the reciprocity profile.
   * @param {string} profileKey - The key of the profile to set.
   */
  public setReciprocityProfile(profileKey: string): void {
    if (this.profiles.has(profileKey) && this.reciprocityProfileKey !== profileKey) {
      const oldProfileKey = this.reciprocityProfileKey;
      this.reciprocityProfileKey = profileKey;
      this.saveSettings();
      this.eventBus.emit(AppEvents.FILM_RECIPROCITY_PROFILE_CHANGED, {
        newProfileKey: this.reciprocityProfileKey,
        oldProfileKey,
        profileName: this.profiles.get(this.reciprocityProfileKey)!.name,
      });
    }
  }

  /**
   * Applies reciprocity correction to a metered exposure time.
   * @param {number} meteredSeconds - Metered exposure time in seconds.
   * @returns {number} Corrected exposure time in seconds.
   */
  public applyReciprocityCorrection(meteredSeconds: number): number {
    if (!meteredSeconds || meteredSeconds <= 0) {
      return 0;
    }
    const profile = this.profiles.get(this.reciprocityProfileKey);
    return profile ? profile.correctionFn(meteredSeconds) : meteredSeconds;
  }

  /**
   * Saves current film settings to storage.
   */
  public saveSettings(): void {
    const settings: IFilmSettings = {
      iso: this.iso,
      reciprocityProfileKey: this.reciprocityProfileKey,
    };
    Storage.save(Film.STORAGE_KEY_FILM_SETTINGS, settings);
    this.eventBus.emit(AppEvents.FILM_SETTINGS_SAVED, this.getSettings());
  }

  /**
   * Loads film settings from storage.
   */
  public loadSavedSettings(): void {
    const savedSettings = Storage.load(Film.STORAGE_KEY_FILM_SETTINGS) as IFilmSettings | null;

    if (savedSettings) {
      if (typeof savedSettings.iso === 'number' && savedSettings.iso > 0) {
        this.iso = savedSettings.iso;
      }
      if (typeof savedSettings.reciprocityProfileKey === 'string' && this.profiles.has(savedSettings.reciprocityProfileKey)) {
        this.reciprocityProfileKey = savedSettings.reciprocityProfileKey;
      }
    }
    this.eventBus.emit(AppEvents.FILM_SETTINGS_LOADED, this.getSettings());
  }

  /**
   * Gets the current film settings including the profile name.
   * @returns {IFilmSettingsWithDetails} Current film settings.
   */
  public getSettings(): IFilmSettingsWithDetails { // This should be compatible with IExposureFilmSettings
    const profile = this.profiles.get(this.reciprocityProfileKey);
    return {
      iso: this.iso,
      reciprocityProfileKey: this.reciprocityProfileKey,
      profileName: profile ? profile.name : 'Unknown Profile',
    };
  }
}

export default Film;
