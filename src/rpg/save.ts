// LocalStorage run persistence (Save / Continue Run from Pause or Title screen).
import type { ClassId, SkillSlotKey } from "./classes";
import type { FloorId } from "../dungeon/floors";
import type { Stats } from "./stats";
import type { LootItem } from "./loot";

const SAVE_KEY = "unsurveyed_save_v1";
const LEGACY_SAVE_KEY = "hollowcrypt_save_v1";

export interface SavedRun {
  version: 1;
  savedAt: number;
  classId: ClassId;
  floorId: FloorId;
  level: number;
  xp: number;
  xpNext: number;
  statPoints: number;
  stats: Stats;
  hp: number;
  mp: number;
  gold: number;
  potionsHp: number;
  potionsMp: number;
  weapon: LootItem | null;
  armor: LootItem | null;
  items: LootItem[];
  runKills: number;
  runGold: number;
  floorsCleared: number;
  elapsedSec: number;
  temperWeapon?: number;
  temperArmor?: number;
  tomesBought?: number;
  activeSkillVariants?: Partial<Record<SkillSlotKey, string>>;
  maxFloorReached?: FloorId;
}

export function saveRun(data: SavedRun): boolean {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function loadRun(): SavedRun | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY) ?? localStorage.getItem(LEGACY_SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedRun;
    if (parsed?.version !== 1 || !parsed.classId || !parsed.floorId) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function hasSavedRun(): boolean {
  return loadRun() !== null;
}

export function clearSavedRun(): void {
  try {
    localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem(LEGACY_SAVE_KEY);
  } catch {
    // ignore
  }
}
