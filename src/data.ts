import type { Item } from './types';
import { readCachedWeapons, writeCachedWeapons } from './db';

const urls = {
  weapons: 'data/weapons/weapons.json',
  gears: 'data/gear/gears.json',
  stages: 'data/stages/stages.json',
  subs: 'data/sub-weapons/sub-weapons.json',
  specials: 'data/specials/specials.json',
} as const;

export type DataKey = keyof typeof urls;
const statuses = new Set(['verified', 'reference', 'unverified', 'unavailable']);

function isItem(value: unknown): value is Item {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const item = value as Record<string, unknown>;
  return typeof item.id === 'string' && item.id.trim().length > 0 &&
    typeof item.name === 'string' && item.name.trim().length > 0 &&
    (item.status === undefined || (typeof item.status === 'string' && statuses.has(item.status)));
}

export async function getItems(key: DataKey): Promise<Item[]> {
  const path = import.meta.env.BASE_URL + urls[key];
  const response = await fetch(path, { cache: 'no-cache' });
  if (!response.ok) throw new Error(`HTTP ${response.status}: ${path}`);
  const value: unknown = await response.json();
  const records = Array.isArray(value)
    ? value
    : value && typeof value === 'object' && 'items' in value
      ? (value as { items: unknown[] }).items
      : [];
  if (!Array.isArray(records)) throw new Error('データ形式が正しくありません');
  const ids = new Set<string>();
  const valid = records.filter(isItem).filter(item => {
    if (ids.has(item.id)) return false;
    ids.add(item.id);
    return true;
  });
  if (records.length > 0 && valid.length === 0) throw new Error('有効なデータがありません');
  return valid;
}

type StatInkWeapon = {
  key?: string;
  name?: { ja_JP?: string };
  type?: { name?: { ja_JP?: string; en_US?: string } };
  matching_range?: number;
  sub?: { name?: { ja_JP?: string } };
  special?: { name?: { ja_JP?: string } };
};

export type WeaponLoadResult = {
  items: Item[];
  source: 'online' | 'cache' | 'fallback';
  message: string;
};

function normalizeWeapons(records: StatInkWeapon[]): Item[] {
  const ids = new Set<string>();
  return records.flatMap(record => {
    const name = record.name?.ja_JP?.trim();
    const id = record.key?.trim();
    if (!name || !id || ids.has(id)) return [];
    ids.add(id);
    return [{
      id,
      name,
      weaponType: record.type?.name?.ja_JP ?? '',
      imageUrl: record.type?.name?.en_US && id
        ? `https://stat.ink/assets/jvsjc2godkuygl5turdckfa764fa2uvg/s5rlckbi/${encodeURIComponent(record.type.name.en_US)}/${encodeURIComponent(id)}.png?v=1783135465`
        : undefined,
      sub: record.sub?.name?.ja_JP ?? '',
      special: record.special?.name?.ja_JP ?? '',
      range: typeof record.matching_range === 'number' ? record.matching_range : undefined,
      status: 'reference',
      sourceId: 'statink-weapon-api',
      checkedAt: new Date().toISOString().slice(0, 10),
    } as Item];
  });
}

export async function getWeapons(): Promise<WeaponLoadResult> {
  try {
    const response = await fetch('https://stat.ink/api/v3/weapon', { cache: 'no-cache' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const raw: unknown = await response.json();
    if (!Array.isArray(raw)) throw new Error('APIの形式が正しくありません');
    const items = normalizeWeapons(raw as StatInkWeapon[]);
    if (items.length < 100) throw new Error(`取得件数が不足しています（${items.length}件）`);
    await writeCachedWeapons(items);
    return {
      items,
      source: 'online',
      message: `最新データを取得しました（${items.length}セット）。性能値は収録項目のみ表示します。`,
    };
  } catch (error) {
    console.error('[Splatoon Utility] オンラインのブキデータ取得に失敗しました', error);
  }

  const cached = await readCachedWeapons();
  if (cached.length > 0) {
    return {
      items: cached,
      source: 'cache',
      message: `通信できないため、端末に保存済みのブキデータ（${cached.length}セット）を表示しています。`,
    };
  }

  try {
    const fallback = await getItems('weapons');
    return {
      items: fallback,
      source: 'fallback',
      message: fallback.length
        ? `オンライン取得に失敗したため、旧データ（${fallback.length}件）を表示しています。再読み込みしてください。`
        : 'ブキデータを取得できませんでした。通信環境を確認して再読み込みしてください。',
    };
  } catch (error) {
    console.error('[Splatoon Utility] 保存済みブキデータの読み込みに失敗しました', error);
    return {
      items: [],
      source: 'fallback',
      message: 'ブキデータを読み込めませんでした。通信環境を確認して再読み込みしてください。',
    };
  }
}
