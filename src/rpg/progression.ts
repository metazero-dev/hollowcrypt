// Pure level / XP / manual stat-point progression (no three.js, fully unit-testable).
import { xpForLevel, type Stats } from "./stats";

export const STAT_POINTS_PER_LEVEL = 3;

export interface ProgressionState {
  level: number;
  xp: number;
  xpNext: number;
  /** Unspent manual stat points. */
  statPoints: number;
}

export function createProgression(): ProgressionState {
  return { level: 1, xp: 0, xpNext: xpForLevel(1), statPoints: 0 };
}

/**
 * Grant XP, processing any level-ups. Each level grants STAT_POINTS_PER_LEVEL
 * manual stat points. Mutates `state` (and nothing else).
 */
export function gainXp(
  state: ProgressionState,
  amount: number
): { leveled: boolean; levels: number; newLevel: number } {
  state.xp += Math.max(0, Math.round(amount));
  let levels = 0;
  while (state.xp >= state.xpNext) {
    state.xp -= state.xpNext;
    state.level += 1;
    state.xpNext = xpForLevel(state.level);
    levels += 1;
  }
  if (levels > 0) state.statPoints += levels * STAT_POINTS_PER_LEVEL;
  return { leveled: levels > 0, levels, newLevel: state.level };
}

/** Spend one manual stat point on `stat`. Returns false when none remain. */
export function allocateStat(
  state: ProgressionState,
  stats: Stats,
  stat: keyof Stats
): boolean {
  if (state.statPoints <= 0) return false;
  stats[stat] += 1;
  state.statPoints -= 1;
  return true;
}

/** XP progress as 0..1 fraction toward the next level. */
export function xpFraction(state: ProgressionState): number {
  return Math.max(0, Math.min(1, state.xp / Math.max(1, state.xpNext)));
}
