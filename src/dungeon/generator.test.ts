import { describe, test, expect } from "bun:test";
import { generateDungeon, validateDungeon, tileToWorld, worldToTile, type DungeonPlan } from "./generator";

const SEEDS = [1, 7, 42, 1337, 9001, 123456, 555, 7777, 2024, 31415];

describe("generateDungeon", () => {
  test("produces a valid plan for a spread of seeds", () => {
    for (const seed of SEEDS) {
      const plan = generateDungeon(seed);
      const validation = validateDungeon(plan);
      expect(validation.errors).toEqual([]);
      expect(validation.ok).toBe(true);
    }
  });

  test("has exactly 1 start, 1 stairs, and 7-14 chambers", () => {
    for (const seed of SEEDS) {
      const plan = generateDungeon(seed);
      expect(plan.rooms.filter((r) => r.type === "start")).toHaveLength(1);
      expect(plan.rooms.filter((r) => r.type === "stairs")).toHaveLength(1);
      const chambers = plan.rooms.filter((r) => r.type === "combat" || r.type === "treasure");
      expect(chambers.length).toBeGreaterThanOrEqual(7);
      expect(chambers.length).toBeLessThanOrEqual(14);
    }
  });

  test("townStart generates 4 connected town rooms plus valid dungeon", () => {
    for (const seed of SEEDS) {
      const plan = generateDungeon(seed, true);
      const validation = validateDungeon(plan);
      expect(validation.errors).toEqual([]);
      expect(validation.ok).toBe(true);
      expect(plan.rooms.filter((r) => r.type === "town_tavern")).toHaveLength(1);
      expect(plan.rooms.filter((r) => r.type === "town_market")).toHaveLength(1);
      expect(plan.rooms.filter((r) => r.type === "town_barracks")).toHaveLength(1);
    }
  });

  test("rooms do not overlap", () => {
    for (const seed of SEEDS) {
      const plan = generateDungeon(seed);
      for (let i = 0; i < plan.rooms.length; i++) {
        for (let j = i + 1; j < plan.rooms.length; j++) {
          const a = plan.rooms[i];
          const b = plan.rooms[j];
          const overlaps =
            a.x < b.x + b.w && a.x + a.w > b.x && a.z < b.z + b.h && a.z + a.h > b.z;
          expect(overlaps).toBe(false);
        }
      }
    }
  });

  test("spawn is inside the start room and stairs inside the stairs room", () => {
    for (const seed of SEEDS) {
      const plan = generateDungeon(seed);
      const start = plan.rooms.find((r) => r.type === "start")!;
      const stairs = plan.rooms.find((r) => r.type === "stairs")!;
      expect(plan.spawn.x).toBeGreaterThanOrEqual(start.x);
      expect(plan.spawn.x).toBeLessThan(start.x + start.w);
      expect(plan.spawn.z).toBeGreaterThanOrEqual(start.z);
      expect(plan.spawn.z).toBeLessThan(start.z + start.h);
      expect(plan.stairs.x).toBeGreaterThanOrEqual(stairs.x);
      expect(plan.stairs.x).toBeLessThan(stairs.x + stairs.w);
      expect(plan.stairs.z).toBeGreaterThanOrEqual(stairs.z);
      expect(plan.stairs.z).toBeLessThan(stairs.z + stairs.h);
    }
  });

  test("spawn and stairs are walkable", () => {
    for (const seed of SEEDS) {
      const plan = generateDungeon(seed);
      expect(plan.walkable[plan.spawn.z][plan.spawn.x]).toBe(true);
      expect(plan.walkable[plan.stairs.z][plan.stairs.x]).toBe(true);
    }
  });

  test("stairs are reachable from spawn via walkable cells", () => {
    for (const seed of SEEDS) {
      const plan = generateDungeon(seed);
      const seen = new Set<string>();
      const queue = [{ ...plan.spawn }];
      seen.add(`${plan.spawn.x},${plan.spawn.z}`);
      while (queue.length > 0) {
        const { x, z } = queue.shift()!;
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
          const nx = x + dx;
          const nz = z + dz;
          const key = `${nx},${nz}`;
          if (nx < 0 || nz < 0 || nx >= plan.gridW || nz >= plan.gridH) continue;
          if (seen.has(key) || !plan.walkable[nz][nx]) continue;
          seen.add(key);
          queue.push({ x: nx, z: nz });
        }
      }
      expect(seen.has(`${plan.stairs.x},${plan.stairs.z}`)).toBe(true);
    }
  });

  test("is deterministic for a given seed", () => {
    const a = generateDungeon(42);
    const b = generateDungeon(42);
    expect(a.rooms).toEqual(b.rooms);
    expect(a.corridors).toEqual(b.corridors);
    expect(a.spawn).toEqual(b.spawn);
    expect(a.stairs).toEqual(b.stairs);
  });
});

describe("tileToWorld / worldToTile", () => {
  test("round-trips", () => {
    const plan: DungeonPlan = generateDungeon(7);
    const w = tileToWorld(plan, 10, 20);
    const t = worldToTile(plan, w.x, w.z);
    expect(t).toEqual({ x: 10, z: 20 });
  });

  test("worldToTile returns null outside the grid", () => {
    const plan: DungeonPlan = generateDungeon(7);
    expect(worldToTile(plan, 10_000, 0)).toBeNull();
    expect(worldToTile(plan, 0, -10_000)).toBeNull();
  });
});
