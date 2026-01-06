/**
 * Storage utility functions for the Pinhole Photography Assistant
 * Provides local storage functionality for saving and loading settings
 */

export interface IStorageKeys {
  CAMERA_SETTINGS: string;
  FILM_SETTINGS: string;
  LIGHT_METER_SETTINGS: string;
  LAST_VALUES: string;
}

export interface IStorage {
  save: <T>(key: string, data: T) => boolean;
  load: <T>(key: string, defaultValue?: T) => T | null;
  remove: (key: string) => boolean;
  exists: (key: string) => boolean;
  keys: IStorageKeys;
}

const Storage: IStorage = {
  /**
   * Save data to local storage
   * @param key - Storage key
   * @param data - Data to store (will be JSON stringified)
   * @returns Success status
   */
  save: <T>(key: string, data: T): boolean => {
    try {
      const serialized = JSON.stringify(data);
      localStorage.setItem(key, serialized);
      return true;
    } catch (error) {
      console.error('Error saving to localStorage:', error);
      return false;
    }
  },

  /**
   * Load data from local storage
   * @param key - Storage key
   * @param defaultValue - Default value if key doesn't exist
   * @returns Retrieved data or default value
   */
  load: <T>(key: string, defaultValue: T | null = null): T | null => {
    try {
      const serialized = localStorage.getItem(key);
      if (serialized === null) {
        return defaultValue;
      }
      return JSON.parse(serialized) as T;
    } catch (error) {
      console.error('Error loading from localStorage:', error);
      return defaultValue;
    }
  },

  /**
   * Remove data from local storage
   * @param key - Storage key to remove
   * @returns Success status
   */
  remove: (key: string): boolean => {
    try {
      localStorage.removeItem(key);
      return true;
    } catch (error) {
      console.error('Error removing from localStorage:', error);
      return false;
    }
  },

  /**
   * Check if a key exists in local storage
   * @param key - Storage key to check
   * @returns Whether the key exists
   */
  exists: (key: string): boolean => {
    return localStorage.getItem(key) !== null;
  },

  /**
   * Storage keys used in the application
   */
  keys: {
    CAMERA_SETTINGS: 'pinhole_camera_settings',
    FILM_SETTINGS: 'pinhole_film_settings',
    LIGHT_METER_SETTINGS: 'pinhole_light_meter_settings',
    LAST_VALUES: 'pinhole_last_values'
  }
};

export default Storage;
