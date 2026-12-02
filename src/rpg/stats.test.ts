import { describe, test, expect } from "bun:test";
import {
  BASE_STATS,
  critChance,
  critMultiplier,
  armorMitigation,
  meleeDamage,
  boltDamage,
  cleaveDamage,
  applyArmor,
  xpForLevel,
  healAmount,
} from "./stats";

const alwaysLow = () => 0.01;

describe("stats", () => {
  test("crit chance scales with dex and is capped", () => {
    expect(critChance(0)).toBeCloseTo(0.05, 5);
    expect(critChance(16)).toBeGreaterThan(0.05);
    expect(critChance(100)).toBeLessThanOrEqual(0.6);
  });

  test("crit multiplier scales with dex", () => {
    expect(critMultiplier(0)).toBeCloseTo(1.6, 5);
    expect(critMultiplier(16)).toBeGreaterThan(1.6);
  });

  test("armor mitigation scales with vit", () => {
    expect(armorMitigation(0)).toBe(0);
    expect(armorMitigation(18)).toBeCloseTo(6.3, 5);
  });

  test("melee damage always lands at least 1 and crits beat non-crits", () => {
    const nonCrit = meleeDamage(BASE_STATS, () => 0.5);
    expect(nonCrit.damage).toBeGreaterThan(0);
    // rng 0.01 → forced crit (0.01 < critChance)
    const crit = meleeDamage(BASE_STATS, alwaysLow);
    const nonCrit2 = meleeDamage(BASE_STATS, () => 0.99);
    expect(crit.crit).toBe(true);
    expect(crit.damage).toBeGreaterThan(nonCrit2.damage);
  });

  test("bolt damage scales with int, cleave is stronger than melee", () => {
    const bolt = boltDamage({ ...BASE_STATS, int: 30 }, () => 0.5);
    const melee = meleeDamage(BASE_STATS, () => 0.5);
    const cleave = cleaveDamage(BASE_STATS, () => 0.5);
    expect(bolt.damage).toBeGreaterThan(melee.damage);
    expect(cleave.damage).toBeGreaterThanOrEqual(melee.damage);
  });

  test("applyArmor never drops below 1", () => {
    expect(applyArmor(1, 10)).toBe(1);
    expect(applyArmor(20, 6.3)).toBe(14);
  });

  test("xp curve increases with level", () => {
    expect(xpForLevel(1)).toBe(80);
    expect(xpForLevel(2)).toBe(140);
    expect(xpForLevel(3)).toBeGreaterThan(xpForLevel(2));
  });

  test("heal amount scales with max hp and int", () => {
    const heal = healAmount({ ...BASE_STATS, int: 20 }, 100);
    expect(heal).toBeGreaterThanOrEqual(30);
  });

  test("dex scales ranger bolt and melee damage when useDex is enabled", () => {
    const lowDex = boltDamage({ ...BASE_STATS, dex: 10 }, () => 0.5, true);
    const highDex = boltDamage({ ...BASE_STATS, dex: 30 }, () => 0.5, true);
    expect(highDex.damage).toBeGreaterThan(lowDex.damage);
    const lowMelee = meleeDamage({ ...BASE_STATS, dex: 10 }, () => 0.5, 1, true);
    const highMelee = meleeDamage({ ...BASE_STATS, dex: 30 }, () => 0.5, 1, true);
    expect(highMelee.damage).toBeGreaterThan(lowMelee.damage);
  });
});
