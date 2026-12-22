import { openDB } from 'idb';
import { fresh, type Item, type UserData } from './types';

const db = () => openDB('splatoon-utility', 2, {
  upgrade(database) {
    if (!database.objectStoreNames.contains('userData')) database.createObjectStore('userData');
    if (!database.objectStoreNames.contains('weaponData')) database.createObjectStore('weaponData');
  },
});

export async function readData(): Promise<UserData> {
  try {
    const saved = await (await db()).get('userData', 'root') as UserData | undefined;\n    return { ...fresh(), ...saved, recentFeatures: saved?.recentFeatures ?? [], calculations: saved?.calculations ?? [] };
  } catch {
    return fresh();
  }
}

export async function writeData(value: UserData) {
  await (await db()).put('userData', value, 'root');
}

export async function readCachedWeapons(): Promise<Item[]> {
  try {
    const value = await (await db()).get('weaponData', 'current');
    return Array.isArray(value) ? value as Item[] : [];
  } catch {
    return [];
  }
}

export async function writeCachedWeapons(items: Item[]) {
  await (await db()).put('weaponData', items, 'current');
}
