import type { Item } from './types';
const urls = { weapons: 'data/weapons/weapons.json', gears: 'data/gear/gears.json', stages: 'data/stages/stages.json', subs: 'data/sub-weapons/sub-weapons.json', specials: 'data/specials/specials.json' } as const;
export type DataKey = keyof typeof urls;
const statuses = new Set(['verified', 'reference', 'unverified', 'unavailable']);
function isItem(value: unknown): value is Item {
 if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
 const item = value as Record<string, unknown>;
 return typeof item.id === 'string' && item.id.trim().length > 0 && typeof item.name === 'string' && item.name.trim().length > 0 && (item.status === undefined || (typeof item.status === 'string' && statuses.has(item.status)));
}
export async function getItems(key: DataKey): Promise<Item[]> {
 const path = import.meta.env.BASE_URL + urls[key];
 try {
  const response = await fetch(path, { cache: 'no-cache' });
  if (!response.ok) throw new Error(`HTTP ${response.status}: ${path}`);
  const value: unknown = await response.json();
  const records = Array.isArray(value) ? value : value && typeof value === 'object' && 'items' in value ? (value as { items: unknown[] }).items : [];
  if (!Array.isArray(records)) throw new Error('データ形式が正しくありません');
  const ids = new Set<string>();
  const valid = records.filter(isItem).filter(item => { if (ids.has(item.id)) return false; ids.add(item.id); return true; });
  if (records.length > 0 && valid.length === 0) throw new Error('有効なデータがありません');
  return valid;
 } catch (error) {
  console.error(`[Splatoon Utility] ${key} の読み込みに失敗しました`, error);
  return [];
 }
}