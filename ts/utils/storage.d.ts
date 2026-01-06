// ts/utils/storage.d.ts
// This file provides type declarations for storage.ts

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

declare const Storage: IStorage;

export default Storage;
