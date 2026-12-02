// Pure inventory & equipment model (no three.js, fully unit-testable).
import type { Stats } from "./stats";
import type { LootItem } from "./loot";

export type GearSlot = "weapon" | "armor";

export interface InventorySnapshot {
  gold: number;
  potionsHp: number;
  potionsMp: number;
  weapon: LootItem | null;
  armor: LootItem | null;
  items: LootItem[];
  key: boolean;
}

export class Inventory {
  gold = 0;
  potionsHp = 0;
  potionsMp = 0;
  weapon: LootItem | null = null;
  armor: LootItem | null = null;
  /** Unequipped gear items. */
  items: LootItem[] = [];
  /** True once the floor Crypt Key has been picked up. */
  key = false;

  add(item: LootItem): void {
    if (item.kind === "gold") {
      this.gold += item.amount;
      return;
    }
    if (item.kind === "potion_hp") {
      this.potionsHp += item.amount;
      return;
    }
    if (item.kind === "potion_mp") {
      this.potionsMp += item.amount;
      return;
    }
    if (item.kind === "key") {
      this.key = true;
      return;
    }
    this.items.push(item);
  }

  hasItem(id: string): boolean {
    return this.items.some((i) => i.id === id);
  }

  /** Equip a gear item from the bag. Returns the previously equipped item (or null). */
  equip(id: string): LootItem | null {
    const idx = this.items.findIndex((i) => i.id === id);
    if (idx < 0) return null;
    const item = this.items[idx];
    if (item.kind !== "weapon" && item.kind !== "armor") return null;
    this.items.splice(idx, 1);
    const slot: GearSlot = item.kind;
    const prev = this[slot];
    this[slot] = item;
    if (prev) this.items.push(prev);
    return prev;
  }

  /** Unequip a slot back into the bag. Returns the removed item (or null). */
  unequip(slot: GearSlot): LootItem | null {
    const item = this[slot];
    if (!item) return null;
    this[slot] = null;
    this.items.push(item);
    return item;
  }

  /** Remove a bag item (e.g. after consuming). */
  remove(id: string): LootItem | null {
    const idx = this.items.findIndex((i) => i.id === id);
    if (idx < 0) return null;
    return this.items.splice(idx, 1)[0];
  }

  /** Use a consumable. Returns true when the potion was consumed. */
  usePotion(kind: "potion_hp" | "potion_mp"): boolean {
    if (kind === "potion_hp") {
      if (this.potionsHp <= 0) return false;
      this.potionsHp -= 1;
      return true;
    }
    if (this.potionsMp <= 0) return false;
    this.potionsMp -= 1;
    return true;
  }

  /** Total stat bonuses from equipped gear. */
  statBonuses(): Partial<Stats> {
    const out: Partial<Stats> = {};
    for (const item of [this.weapon, this.armor]) {
      if (!item?.stats) continue;
      for (const [k, v] of Object.entries(item.stats)) {
        const key = k as keyof Stats;
        out[key] = (out[key] ?? 0) + (v ?? 0);
      }
    }
    return out;
  }

  snapshot(): InventorySnapshot {
    return {
      gold: this.gold,
      potionsHp: this.potionsHp,
      potionsMp: this.potionsMp,
      weapon: this.weapon,
      armor: this.armor,
      items: [...this.items],
      key: this.key,
    };
  }
}
