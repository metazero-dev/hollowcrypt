import { describe, test, expect } from "bun:test";
import { Inventory } from "./inventory";
import { rollWeapon, rollArmor, rollPotion, rollGold, resetLootIds } from "./loot";

const low = () => 0.01;

describe("inventory", () => {
  test("gold adds up", () => {
    const inv = new Inventory();
    inv.add(rollGold(low, 1));
    const before = inv.gold;
    inv.add(rollGold(low, 1));
    expect(inv.gold).toBeGreaterThan(before);
  });

  test("potions stack", () => {
    const inv = new Inventory();
    inv.add(rollPotion(low));
    inv.add(rollPotion(low));
    expect(inv.potionsHp + inv.potionsMp).toBe(2);
  });

  test("equip swaps gear and returns the old item", () => {
    resetLootIds();
    const inv = new Inventory();
    const w1 = rollWeapon(low);
    const w2 = rollWeapon(low);
    inv.add(w1);
    inv.add(w2);
    const prev = inv.equip(w1.id);
    expect(prev).toBeNull();
    expect(inv.weapon?.id).toBe(w1.id);
    expect(inv.items.map((i) => i.id)).toContain(w2.id);
    const prev2 = inv.equip(w2.id);
    expect(prev2?.id).toBe(w1.id);
    expect(inv.weapon?.id).toBe(w2.id);
    expect(inv.items.map((i) => i.id)).toContain(w1.id);
  });

  test("unequip returns gear to bag", () => {
    resetLootIds();
    const inv = new Inventory();
    const a = rollArmor(low);
    inv.add(a);
    inv.equip(a.id);
    const removed = inv.unequip("armor");
    expect(removed?.id).toBe(a.id);
    expect(inv.armor).toBeNull();
    expect(inv.items.map((i) => i.id)).toContain(a.id);
  });

  test("stat bonuses only from equipped gear", () => {
    resetLootIds();
    const inv = new Inventory();
    const w = rollWeapon(low);
    const a = rollArmor(low);
    inv.add(w);
    inv.add(a);
    expect(inv.statBonuses().str ?? 0).toBe(0);
    inv.equip(w.id);
    inv.equip(a.id);
    const bonus = inv.statBonuses();
    expect(bonus.str).toBe(w.stats?.str ?? 0);
    expect(bonus.vit).toBe(a.stats?.vit ?? 0);
  });

  test("usePotion consumes one", () => {
    const inv = new Inventory();
    expect(inv.usePotion("potion_hp")).toBe(false);
    inv.add(rollPotion(low));
    // rollPotion(low) always yields hp (0.01 < 0.7)
    expect(inv.usePotion("potion_hp")).toBe(true);
    expect(inv.potionsHp).toBe(0);
  });
});
