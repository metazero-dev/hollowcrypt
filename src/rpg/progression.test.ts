import { describe, test, expect } from "bun:test";
import {
  createProgression,
  gainXp,
  allocateStat,
  xpFraction,
  STAT_POINTS_PER_LEVEL,
} from "./progression";
import { BASE_STATS, xpForLevel } from "./stats";

describe("progression", () => {
  test("starts at level 1 with no points", () => {
    const p = createProgression();
    expect(p.level).toBe(1);
    expect(p.xp).toBe(0);
    expect(p.xpNext).toBe(xpForLevel(1));
    expect(p.statPoints).toBe(0);
  });

  test("levels up and grants 3 manual stat points", () => {
    const p = createProgression();
    const r = gainXp(p, p.xpNext);
    expect(r.leveled).toBe(true);
    expect(p.level).toBe(2);
    expect(p.xp).toBe(0);
    expect(p.statPoints).toBe(STAT_POINTS_PER_LEVEL);
  });

  test("multiple level-ups grant points per level", () => {
    const p = createProgression();
    gainXp(p, p.xpNext * 3); // enough for ~2-3 levels
    expect(p.level).toBeGreaterThanOrEqual(2);
    expect(p.statPoints).toBe((p.level - 1) * STAT_POINTS_PER_LEVEL);
  });

  test("xp fraction is clamped", () => {
    const p = createProgression();
    expect(xpFraction(p)).toBe(0);
    p.xp = p.xpNext / 2;
    expect(xpFraction(p)).toBeCloseTo(0.5, 5);
  });

  test("allocateStat spends a point and raises the stat", () => {
    const p = createProgression();
    const stats = { ...BASE_STATS };
    const before = stats.str;
    expect(allocateStat(p, stats, "str")).toBe(false); // no points yet
    expect(stats.str).toBe(before);
    gainXp(p, p.xpNext);
    expect(allocateStat(p, stats, "str")).toBe(true);
    expect(stats.str).toBe(before + 1);
    expect(p.statPoints).toBe(STAT_POINTS_PER_LEVEL - 1);
  });
});
