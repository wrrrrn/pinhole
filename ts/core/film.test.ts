/**
 * Unit tests for Film.ts
 */

import { Film, IFilmSettings, IReciprocityProfile, IFilmSettingsWithDetails, IAvailableProfiles } from './film.js';
import { EventBus } from '../utils/event-bus.js';
import { AppEvents } from '../constants/app-events.js';

// Mock Storage utility
const mockStorageLoad = jest.fn();
const mockStorageSave = jest.fn();
const mockStorageRemove = jest.fn();
jest.mock('../utils/storage.js', () => ({
  __esModule: true,
  default: {
    load: (key: string) => mockStorageLoad(key),
    save: (key: string, value: any) => mockStorageSave(key, value),
    remove: (key: string) => mockStorageRemove(key),
    keys: {
      FILM_SETTINGS: 'filmSettings',
      // Add other keys if Film.ts starts using them
    },
  },
}));

// Mock EventBus
const mockEventBusEmit = jest.fn();
jest.mock('../utils/event-bus.js', () => ({
  EventBus: jest.fn().mockImplementation(() => ({
    emit: (...args: any[]) => mockEventBusEmit(...args),
    on: jest.fn(),     // Add other methods if Film.ts uses them directly
    off: jest.fn(),
    once: jest.fn(),
  })),
}));

describe('Film', () => {
  let film: Film;
  let eventBusInstance: EventBus;
  const mockFilmStorageKey = 'filmSettings';

  // Default profiles for easy reference in tests, matching those in Film.ts
  const defaultProfilesData: ReadonlyMap<string, IReciprocityProfile> = new Map([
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

  beforeEach(() => {
    // Clear all mock instances and calls to ensure test isolation
    mockStorageLoad.mockReset();
    mockStorageSave.mockReset();
    mockEventBusEmit.mockReset();
    (EventBus as jest.Mock).mockClear(); // Clears constructor mock calls

    // Create a new EventBus instance for each test, which Film will use
    eventBusInstance = new EventBus(); 
  });

  describe('Constructor and Initialization', () => {
    test('should initialize with default ISO and profile key if no arguments provided', () => {
      mockStorageLoad.mockReturnValue(null); // No saved settings
      film = new Film(eventBusInstance);
      expect(film.getSettings().iso).toBe(100);
      expect(film.getSettings().reciprocityProfileKey).toBe('none');
      expect(mockStorageLoad).toHaveBeenCalledWith(mockFilmStorageKey);
      expect(mockEventBusEmit).toHaveBeenCalledWith(AppEvents.FILM_SETTINGS_LOADED, film.getSettings());
    });

    test('should initialize with provided ISO and profile key', () => {
      mockStorageLoad.mockReturnValue(null); // No saved settings initially for this test variation
      const initialIso = 200;
      const initialProfileKey = 'bw-modern';
      film = new Film(eventBusInstance, initialIso, initialProfileKey);
      expect(film.getSettings().iso).toBe(initialIso);
      expect(film.getSettings().reciprocityProfileKey).toBe(initialProfileKey);
      // loadSavedSettings is called, but since it returns null, initial constructor values are used before potential override
      expect(mockStorageLoad).toHaveBeenCalledWith(mockFilmStorageKey);
      expect(mockEventBusEmit).toHaveBeenCalledWith(AppEvents.FILM_SETTINGS_LOADED, film.getSettings());
    });

    test('should load and apply settings from storage if available', () => {
      const savedSettings: IFilmSettings = { iso: 400, reciprocityProfileKey: 'paper' };
      mockStorageLoad.mockReturnValue(savedSettings);
      film = new Film(eventBusInstance); // Constructor values will be overridden by loaded settings

      expect(mockStorageLoad).toHaveBeenCalledWith(mockFilmStorageKey);
      expect(film.getSettings().iso).toBe(savedSettings.iso);
      expect(film.getSettings().reciprocityProfileKey).toBe(savedSettings.reciprocityProfileKey);
      expect(film.getSettings().profileName).toBe(defaultProfilesData.get('paper')!.name);
      expect(mockEventBusEmit).toHaveBeenCalledWith(AppEvents.FILM_SETTINGS_LOADED, film.getSettings());
    });

    test('should default to \'none\' profile if initialProfileKey is invalid and no saved settings', () => {
      mockStorageLoad.mockReturnValue(null);
      film = new Film(eventBusInstance, 100, 'invalid-key');
      expect(film.getSettings().reciprocityProfileKey).toBe('none');
      expect(mockEventBusEmit).toHaveBeenCalledWith(AppEvents.FILM_SETTINGS_LOADED, film.getSettings());
    });

    test('should default to \'none\' profile if loaded reciprocityProfileKey is invalid', () => {
      const savedSettings = { iso: 100, reciprocityProfileKey: 'invalid-key-from-storage' };
      mockStorageLoad.mockReturnValue(savedSettings);
      film = new Film(eventBusInstance);
      expect(film.getSettings().reciprocityProfileKey).toBe('none');
      expect(film.getSettings().iso).toBe(100); // ISO should still be loaded
      expect(mockEventBusEmit).toHaveBeenCalledWith(AppEvents.FILM_SETTINGS_LOADED, film.getSettings());
    });
  });

  describe('Getters', () => {
    beforeEach(() => {
      mockStorageLoad.mockReturnValue(null); // Ensure clean state for getter tests
      film = new Film(eventBusInstance);
      mockEventBusEmit.mockClear(); // Clear FILM_SETTINGS_LOADED event from constructor
    });

    test('getAvailableProfiles() should return correct profile key-name pairs', () => {
      const availableProfiles = film.getAvailableProfiles();
      const expected: IAvailableProfiles = {};
      defaultProfilesData.forEach((profile, key) => {
        expected[key] = profile.name;
      });
      expect(availableProfiles).toEqual(expected);
    });

    test('getProfiles() should return the full map of IReciprocityProfile objects', () => {
      const receivedProfiles = film.getProfiles();
      expect(receivedProfiles.size).toBe(defaultProfilesData.size);

      defaultProfilesData.forEach((expectedProfile, key) => {
        const receivedProfile = receivedProfiles.get(key);
        expect(receivedProfile).toBeDefined();
        if (receivedProfile) {
          expect(receivedProfile.name).toBe(expectedProfile.name);
          expect(receivedProfile.description).toBe(expectedProfile.description);
          // Comparing correctionFn directly is unreliable due to function instances
          // Its behavior is tested in 'applyReciprocityCorrection' tests
        }
      });
    });

    test('getSettings() should return correct IFilmSettingsWithDetails', () => {
      const settings = film.getSettings();
      expect(settings.iso).toBe(100);
      expect(settings.reciprocityProfileKey).toBe('none');
      expect(settings.profileName).toBe(defaultProfilesData.get('none')!.name);

      film.setISO(250);
      film.setReciprocityProfile('paper');
      const updatedSettings = film.getSettings();
      expect(updatedSettings.iso).toBe(250);
      expect(updatedSettings.reciprocityProfileKey).toBe('paper');
      expect(updatedSettings.profileName).toBe(defaultProfilesData.get('paper')!.name);
    });

    test('getISO() should return the current ISO', () => {
      expect(film.getSettings().iso).toBe(100);
      film.setISO(50);
      expect(film.getSettings().iso).toBe(50);
    });
  });

  describe('Setters', () => {
    beforeEach(() => {
      mockStorageLoad.mockReturnValue(null); // Start with no saved settings
      film = new Film(eventBusInstance, 100, 'none');
      mockEventBusEmit.mockClear(); // Clear constructor-related events
      mockStorageSave.mockClear(); // Clear any save calls from constructor's load if it were to save
    });

    describe('setISO', () => {
      test('should update ISO, save settings, and emit FILM_ISO_CHANGED event', () => {
        const newIso = 400;
        const oldIso = film.getSettings().iso;
        film.setISO(newIso);

        expect(film.getSettings().iso).toBe(newIso);
        expect(mockStorageSave).toHaveBeenCalledTimes(1);
        expect(mockStorageSave).toHaveBeenCalledWith(mockFilmStorageKey, { iso: newIso, reciprocityProfileKey: 'none' });
        expect(mockEventBusEmit).toHaveBeenCalledTimes(2); // 1 for save, 1 for iso change
        expect(mockEventBusEmit).toHaveBeenCalledWith(AppEvents.FILM_SETTINGS_SAVED, film.getSettings());
        expect(mockEventBusEmit).toHaveBeenCalledWith(AppEvents.FILM_ISO_CHANGED, { newIso, oldIso });
      });

      test('should not update, save, or emit if ISO is the same', () => {
        const currentIso = film.getSettings().iso;
        film.setISO(currentIso);

        expect(film.getSettings().iso).toBe(currentIso);
        expect(mockStorageSave).not.toHaveBeenCalled();
        expect(mockEventBusEmit).not.toHaveBeenCalled();
      });

      test('should not update, save, or emit if ISO is invalid (<= 0)', () => {
        const currentIso = film.getSettings().iso;
        film.setISO(0);
        expect(film.getSettings().iso).toBe(currentIso);
        expect(mockStorageSave).not.toHaveBeenCalled();
        expect(mockEventBusEmit).not.toHaveBeenCalled();

        film.setISO(-100);
        expect(film.getSettings().iso).toBe(currentIso);
        expect(mockStorageSave).not.toHaveBeenCalled();
        expect(mockEventBusEmit).not.toHaveBeenCalled();
      });
    });

    describe('setReciprocityProfile', () => {
      test('should update profile, save settings, and emit FILM_RECIPROCITY_PROFILE_CHANGED event', () => {
        const newProfileKey = 'bw-modern';
        const oldProfileKey = film.getSettings().reciprocityProfileKey;
        const expectedProfileName = defaultProfilesData.get(newProfileKey)!.name;

        film.setReciprocityProfile(newProfileKey);

        expect(film.getSettings().reciprocityProfileKey).toBe(newProfileKey);
        expect(mockStorageSave).toHaveBeenCalledTimes(1);
        expect(mockStorageSave).toHaveBeenCalledWith(mockFilmStorageKey, { iso: film.getSettings().iso, reciprocityProfileKey: newProfileKey });
        expect(mockEventBusEmit).toHaveBeenCalledTimes(2); // 1 for save, 1 for profile change
        expect(mockEventBusEmit).toHaveBeenCalledWith(AppEvents.FILM_SETTINGS_SAVED, film.getSettings());
        expect(mockEventBusEmit).toHaveBeenCalledWith(AppEvents.FILM_RECIPROCITY_PROFILE_CHANGED, {
          newProfileKey,
          oldProfileKey,
          profileName: expectedProfileName,
        });
      });

      test('should not update, save, or emit if profile key is the same', () => {
        const currentProfileKey = film.getSettings().reciprocityProfileKey;
        film.setReciprocityProfile(currentProfileKey);

        expect(film.getSettings().reciprocityProfileKey).toBe(currentProfileKey);
        expect(mockStorageSave).not.toHaveBeenCalled();
        expect(mockEventBusEmit).not.toHaveBeenCalled();
      });

      test('should not update, save, or emit if profile key is invalid', () => {
        const currentProfileKey = film.getSettings().reciprocityProfileKey;
        film.setReciprocityProfile('invalid-profile-key');

        expect(film.getSettings().reciprocityProfileKey).toBe(currentProfileKey);
        expect(mockStorageSave).not.toHaveBeenCalled();
        expect(mockEventBusEmit).not.toHaveBeenCalled();
      });
    });
  });

  describe('Core Logic: applyReciprocityCorrection', () => {
    beforeEach(() => {
      mockStorageLoad.mockReturnValue(null);
      film = new Film(eventBusInstance);
    });

    test('should return 0 for invalid (zero or negative) meteredSeconds', () => {
      expect(film.applyReciprocityCorrection(0)).toBe(0);
      expect(film.applyReciprocityCorrection(-10)).toBe(0);
    });

    test('should apply no correction if profile is \'none\'', () => {
      film.setReciprocityProfile('none');
      expect(film.applyReciprocityCorrection(10)).toBe(10);
      expect(film.applyReciprocityCorrection(0.5)).toBe(0.5);
    });

    test('should apply correct \'bw-modern\' profile corrections', () => {
      film.setReciprocityProfile('bw-modern');
      expect(film.applyReciprocityCorrection(1)).toBe(1);       // <= 1s
      expect(film.applyReciprocityCorrection(5)).toBeCloseTo(5 * 1.1);  // <= 10s
      expect(film.applyReciprocityCorrection(50)).toBeCloseTo(50 * 1.3); // <= 100s
      expect(film.applyReciprocityCorrection(200)).toBeCloseTo(200 * 1.5);// > 100s
    });

    test('should apply correct \'kodak-ultramax\' profile corrections', () => {
      film.setReciprocityProfile('kodak-ultramax');
      expect(film.applyReciprocityCorrection(0.5)).toBe(0.5);      // < 1s
      expect(film.applyReciprocityCorrection(1)).toBeCloseTo(1 * 1.33); // 1s to 10s
      expect(film.applyReciprocityCorrection(10)).toBeCloseTo(10 * 1.33); // up to 10s
      expect(film.applyReciprocityCorrection(50)).toBeCloseTo(50 * 1.5);  // up to 100s
      expect(film.applyReciprocityCorrection(150)).toBeCloseTo(150 * 2); // > 100s
    });

    test('should apply correct \'paper\' profile corrections', () => {
      film.setReciprocityProfile('paper');
      expect(film.applyReciprocityCorrection(1)).toBe(1);       // <= 1s
      expect(film.applyReciprocityCorrection(5)).toBeCloseTo(5 * 1.5);  // <= 10s
      expect(film.applyReciprocityCorrection(50)).toBeCloseTo(50 * 2);  // <= 100s
      expect(film.applyReciprocityCorrection(200)).toBeCloseTo(200 * 3); // > 100s
    });

    // Film.ts ensures profileKey is always valid, so no need to test non-existent profile directly on applyReciprocityCorrection
  });

  describe('Storage Interaction', () => {
    beforeEach(() => {
      mockStorageLoad.mockReset();
      mockStorageSave.mockReset();
      mockEventBusEmit.mockReset();
      eventBusInstance = new EventBus(); // Fresh bus
    });

    test('saveSettings() should call Storage.save with correct key and payload, and emit FILM_SETTINGS_SAVED', () => {
      film = new Film(eventBusInstance, 150, 'paper');
      mockEventBusEmit.mockClear(); // Clear constructor load event
      mockStorageSave.mockClear(); // Clear constructor save (if any from load)

      film.saveSettings(); // Explicitly call saveSettings

      const expectedSettings = film.getSettings();
      expect(mockStorageSave).toHaveBeenCalledTimes(1);
      expect(mockStorageSave).toHaveBeenCalledWith(mockFilmStorageKey, {iso: 150, reciprocityProfileKey: 'paper'});
      expect(mockEventBusEmit).toHaveBeenCalledTimes(1);
      expect(mockEventBusEmit).toHaveBeenCalledWith(AppEvents.FILM_SETTINGS_SAVED, expectedSettings);
    });

    test('loadSavedSettings() should load from Storage, apply settings, and emit FILM_SETTINGS_LOADED', () => {
      const settingsToLoad: IFilmSettings = { iso: 320, reciprocityProfileKey: 'bw-modern' };
      mockStorageLoad.mockReturnValue(settingsToLoad);

      film = new Film(eventBusInstance); // Constructor calls loadSavedSettings

      expect(mockStorageLoad).toHaveBeenCalledTimes(1);
      expect(mockStorageLoad).toHaveBeenCalledWith(mockFilmStorageKey);
      expect(film.getSettings().iso).toBe(settingsToLoad.iso);
      expect(film.getSettings().reciprocityProfileKey).toBe(settingsToLoad.reciprocityProfileKey);
      expect(film.getSettings().profileName).toBe(defaultProfilesData.get('bw-modern')!.name);
      expect(mockEventBusEmit).toHaveBeenCalledTimes(1); // Only FILM_SETTINGS_LOADED
      expect(mockEventBusEmit).toHaveBeenCalledWith(AppEvents.FILM_SETTINGS_LOADED, film.getSettings());
    });

    test('loadSavedSettings() should use defaults if Storage.load returns null', () => {
      mockStorageLoad.mockReturnValue(null);
      film = new Film(eventBusInstance, 50, 'paper'); // Provide initial values

      // Values should remain as per constructor defaults + initial args, as load returned null
      expect(film.getSettings().iso).toBe(50);
      expect(film.getSettings().reciprocityProfileKey).toBe('paper');
      expect(mockEventBusEmit).toHaveBeenCalledWith(AppEvents.FILM_SETTINGS_LOADED, film.getSettings());
    });

     test('loadSavedSettings() should handle invalid profile key from storage by defaulting to \'none\'', () => {
      const loadedInvalidSettings: IFilmSettings = { iso: 160, reciprocityProfileKey: 'invalid-stored-key' };
      mockStorageLoad.mockReturnValue(loadedInvalidSettings);
      film = new Film(eventBusInstance);

      expect(film.getSettings().iso).toBe(160);
      expect(film.getSettings().reciprocityProfileKey).toBe('none'); // Defaulted
      expect(film.getSettings().profileName).toBe(defaultProfilesData.get('none')!.name);
      expect(mockEventBusEmit).toHaveBeenCalledWith(AppEvents.FILM_SETTINGS_LOADED, film.getSettings());
    });
  });
});
