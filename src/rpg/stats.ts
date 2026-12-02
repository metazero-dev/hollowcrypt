// Pure RPG stat & damage math (no three.js, fully unit-testable).

export interface Stats {
  str: number;
  int: number;
  dex: number;
  vit: number;
}

export const BASE_STATS: Stats = { str: 18, int: 14, dex: 16, vit: 18 };

export const MELEE_BASE = 13;
export const CLEAVE_BASE = 21;
export const BOLT_BASE = 15;

/** Crit chance (0..1) from DEX. */
export function critChance(dex: number): number {
  return Math.min(0.6, 0.05 + dex * 0.004);
}

/** Crit multiplier from DEX. */
export function critMultiplier(dex: number): number {
  return 1.6 + dex * 0.01;
}

/** Flat armor mitigation from VIT. */
export function armorMitigation(vit: number): number {
  return vit * 0.35;
}

export interface DamageRoll {
  damage: number;
  crit: boolean;
}

/** Melee/cleave swing damage - scales with STR (or DEX for Ranger). */
export function meleeDamage(stats: Stats, rng: () => number, mult = 1, useDex = false): DamageRoll {
  const crit = rng() < critChance(stats.dex);
  const statVal = useDex ? stats.dex : stats.str;
  const base = MELEE_BASE + statVal * 1.15;
  const variance = 0.85 + rng() * 0.3;
  let dmg = base * variance * mult;
  if (crit) dmg *= critMultiplier(stats.dex);
  return { damage: Math.round(dmg), crit };
}

/** Ranged bolt/spell damage - scales with INT (or DEX for Ranger). */
export function boltDamage(stats: Stats, rng: () => number, useDex = false): DamageRoll {
  const crit = rng() < critChance(stats.dex);
  const statVal = useDex ? stats.dex : stats.int;
  const base = BOLT_BASE + statVal * 1.35;
  const variance = 0.85 + rng() * 0.3;
  let dmg = base * variance;
  if (crit) dmg *= critMultiplier(stats.dex);
  return { damage: Math.round(dmg), crit };
}

/** Heavy cleave damage - scales with STR (or DEX for Ranger), fixed 1.7x. */
export function cleaveDamage(stats: Stats, rng: () => number, useDex = false): DamageRoll {
  return meleeDamage(stats, rng, 1.7, useDex);
}

/** Apply flat armor mitigation, never below 1. */
export function applyArmor(damage: number, mitigation: number): number {
  return Math.max(1, Math.round(damage - mitigation));
}

/** XP needed to go from `level` to `level + 1`. */
export function xpForLevel(level: number): number {
  return 80 + (level - 1) * 60;
}

/** Heal amount (flat + INT scaling). */
export function healAmount(stats: Stats, maxHp: number): number {
  return Math.round(maxHp * 0.3 + stats.int * 0.5);
}
