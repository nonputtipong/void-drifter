import { MAX_RANK, META_IDS } from '../data/meta';
import { type Ranks, noRanks } from './meta';

export type Save = { coins: number; ranks: Ranks; muted: boolean };

const KEY = 'void-drifter/save/v1';

const count = (v: unknown, max: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(0, Math.floor(v))) : 0;

/** Parses stored JSON. Anything missing, corrupt or out of range falls back to a fresh value. */
export function parseSave(raw: string | null): Save {
  let data: Record<string, unknown> = {};
  try {
    const parsed = raw ? JSON.parse(raw) : {};
    if (parsed && typeof parsed === 'object') data = parsed;
  } catch {
    // corrupt save: start fresh rather than crash the boot
  }
  const stored = (data.ranks && typeof data.ranks === 'object' ? data.ranks : {}) as Record<string, unknown>;
  const ranks = noRanks();
  for (const id of META_IDS) ranks[id] = count(stored[id], MAX_RANK);
  return { coins: count(data.coins, 1e9), ranks, muted: data.muted === true };
}

// localStorage can throw (private mode, blocked storage); the game still runs, it just won't remember.
export function loadSave(): Save {
  try {
    return parseSave(localStorage.getItem(KEY));
  } catch {
    return parseSave(null);
  }
}

export function writeSave(save: Save) {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    // see loadSave
  }
}

/** Read, change, write in one step. */
export function updateSave(change: (s: Save) => Partial<Save>) {
  const s = loadSave();
  const next = { ...s, ...change(s) };
  writeSave(next);
  return next;
}
