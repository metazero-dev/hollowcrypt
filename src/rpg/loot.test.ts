import { describe, test, expect } from "bun:test";
import {
  rollRarity,
  rollWeapon,
  rollArmor,
  rollGear,
  rollPotion,
  rollGold,
  rollLootDrop,
  hasBeam,
  itemTooltip,
  gearStatsFor,
  upgradeGearItem,
  resolveItemIcon,
  resetLootIds,
  RARITY_ORDER,
} from "./loot";
import { CLASSES } from "./classes";

const low = () => 0.01;
const high = () => 0.99;

describe("loot", () => {
  test("rarity roll respects rng bounds", () => {
    resetLootIds();
    const r = rollRarity(low);
    expect(RARITY_ORDER).toContain(r);
    expect(rollRarity(high)).toBe("epic"); // 0.99 * total lands in last bucket
  });

  test("weapon and armor have archetype-appropriate stats matching rarity", () => {
    resetLootIds();
    const w = rollWeapon(low);
    expect(w.kind).toBe("weapon");
    expect((w.stats?.str ?? 0) + (w.stats?.int ?? 0) + (w.stats?.dex ?? 0)).toBeGreaterThan(0);
    expect(w.value).toBeGreaterThan(0);

    const a = rollArmor(high);
    expect(a.kind).toBe("armor");
    expect((a.stats?.vit ?? 0) + (a.stats?.int ?? 0) + (a.stats?.dex ?? 0)).toBeGreaterThan(0);

    expect(gearStatsFor("weapon", "Runed Staff", "rare").int).toBe(7);
    expect(gearStatsFor("weapon", "Steel Crossbow", "rare").dex).toBe(7);
    expect(gearStatsFor("weapon", "Iron Blade", "rare").str).toBe(7);
    expect(gearStatsFor("armor", "Arcane Robe", "rare").int).toBe(7);
    expect(gearStatsFor("armor", "Shadowguard Leather", "rare").dex).toBeGreaterThan(0);
    expect(gearStatsFor("armor", "Dragonplate", "rare").vit).toBe(7);

    const staff = { id: "t1", kind: "weapon" as const, name: "Apprentice Staff", rarity: "common" as const, amount: 1, stats: gearStatsFor("weapon", "Apprentice Staff", "common"), value: 5 };
    upgradeGearItem(staff);
    expect(staff.stats.int).toBe(5); // 2 + 3 INT
  });

  test("gear rolls weapon or armor", () => {
    resetLootIds();
    const g = rollGear(low);
    expect(["weapon", "armor"]).toContain(g.kind);
  });

  test("potion/gold rolls", () => {
    resetLootIds();
    const p = rollPotion(low);
    expect(["potion_hp", "potion_mp"]).toContain(p.kind);
    const g = rollGold(low, 1);
    expect(g.amount).toBeGreaterThan(0);
  });

  test("enemy drops always include gold", () => {
    resetLootIds();
    const drops = rollLootDrop(low, "enemy");
    expect(drops.some((d) => d.kind === "gold")).toBe(true);
  });

  test("chest drops include gold and at least one gear", () => {
    resetLootIds();
    const drops = rollLootDrop(high, "chest");
    expect(drops.some((d) => d.kind === "gold")).toBe(true);
    expect(drops.some((d) => d.kind === "weapon" || d.kind === "armor")).toBe(true);
  });

  test("beams only for uncommon+", () => {
    expect(hasBeam("common")).toBe(false);
    expect(hasBeam("uncommon")).toBe(true);
    expect(hasBeam("rare")).toBe(true);
    expect(hasBeam("epic")).toBe(true);
  });

  test("tooltip mentions rarity and stats", () => {
    resetLootIds();
    const w = rollWeapon(low);
    const t = itemTooltip(w);
    expect(t).toContain(w.name);
    expect(t).toContain("STR");
  });

  test("weapon item icons are dedicated and distinct from class Skill 1 icons", () => {
    const cases: [string, string][] = [
      ["Knight's Sword", "assets/ui/icon_weapon_sword.png"],
      ["Arcane Staff", "assets/ui/icon_weapon_staff.png"],
      ["Hunter's Crossbow", "assets/ui/icon_weapon_crossbow.png"],
      ["Crypt Knife", "assets/ui/icon_weapon_dagger.png"],
      ["War Axe", "assets/ui/icon_weapon_axe.png"],
    ];
    const skill1Icons = new Set(
      CLASSES.flatMap((cls) => cls.skillBook.melee.map((s) => s.icon)),
    );
    for (const [name, expectedIcon] of cases) {
      const resolved = resolveItemIcon({ kind: "weapon", name });
      expect(resolved).toBe(expectedIcon);
      expect(skill1Icons.has(resolved)).toBe(false);
    }
  });
});
