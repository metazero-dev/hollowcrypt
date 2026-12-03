// Pure loot tables & rolls (no three.js, fully unit-testable).
import type { Stats } from "./stats";

export type Rarity = "common" | "uncommon" | "rare" | "epic";
export const RARITY_ORDER: Rarity[] = ["common", "uncommon", "rare", "epic"];

export const RARITY_COLORS: Record<Rarity, number> = {
  common: 0xb8b8c0,
  uncommon: 0x5ee06a,
  rare: 0x4fa8ff,
  epic: 0xc77bff,
};

export const RARITY_LABEL: Record<Rarity, string> = {
  common: "Common",
  uncommon: "Uncommon",
  rare: "Rare",
  epic: "Epic",
};

/** Beams only for Uncommon+. */
export function hasBeam(rarity: Rarity): boolean {
  return RARITY_ORDER.indexOf(rarity) >= 1;
}

export type ItemKind = "gold" | "potion_hp" | "potion_mp" | "weapon" | "armor" | "key";

export interface LootItem {
  id: string;
  kind: ItemKind;
  name: string;
  rarity: Rarity;
  /** Gold amount or quantity for stackables (potions). */
  amount: number;
  /** Stat bonuses for gear. */
  stats?: Partial<Stats>;
  /** Optional explicit icon URL. */
  icon?: string;
  /** Blacksmith tempering/upgrade level (+1, +2, ...). */
  upgradeLevel?: number;
  /** Retail value in gold. */
  value: number;
}

export function resolveItemIcon(item: Pick<LootItem, "kind" | "name" | "icon">): string {
  if (item.icon) return item.icon;
  const n = item.name.toLowerCase();
  if (item.kind === "potion_hp") return "assets/ui/icon_potion.png";
  if (item.kind === "potion_mp") return "assets/ui/icon_mana.png";
  if (item.kind === "gold") return "assets/ui/icon_gold.png";
  if (item.kind === "weapon") {
    if (n.includes("staff") || n.includes("scepter") || n.includes("wand") || n.includes("rod")) {
      return "assets/ui/icon_weapon_staff.png";
    }
    if (n.includes("crossbow") || n.includes("bow")) {
      return "assets/ui/icon_weapon_crossbow.png";
    }
    if (n.includes("axe") || n.includes("cleaver") || n.includes("cryptbreaker")) {
      return "assets/ui/icon_weapon_axe.png";
    }
    if (n.includes("knife") || n.includes("dagger") || n.includes("fang")) {
      return "assets/ui/icon_weapon_dagger.png";
    }
    return "assets/ui/icon_weapon_sword.png";
  }
  if (item.kind === "armor") {
    if (n.includes("robe") || n.includes("mantle") || n.includes("garb") || n.includes("shroud")) {
      return "assets/ui/icon_robe.png";
    }
    if (n.includes("jerkin") || n.includes("vest") || n.includes("leather") || n.includes("shadowguard") || n.includes("tunic")) {
      return "assets/ui/icon_leather.png";
    }
    return "assets/ui/icon_armor.png";
  }
  return "assets/ui/icon_weapon_sword.png";
}

export function itemSellValue(item: LootItem): number {
  return Math.max(8, Math.round(item.value * 0.55));
}

export function itemUpgradeCost(item: LootItem): number {
  const lv = item.upgradeLevel ?? 0;
  const rarityMult = { common: 1, uncommon: 1.25, rare: 1.55, epic: 2.0 }[item.rarity];
  return Math.round((45 + lv * 45) * rarityMult);
}

export function gearUpgradeDelta(item: Pick<LootItem, "kind" | "name">): Partial<Stats> {
  const n = item.name.toLowerCase();
  if (item.kind === "weapon") {
    if (n.includes("staff") || n.includes("scepter") || n.includes("wand") || n.includes("rod")) {
      return { int: 3, vit: 1 };
    }
    if (n.includes("crossbow") || n.includes("bow") || n.includes("knife") || n.includes("dagger") || n.includes("fang")) {
      return { dex: 3, str: 1 };
    }
    return { str: 3, dex: 1 };
  }
  if (item.kind === "armor") {
    if (n.includes("robe") || n.includes("mantle") || n.includes("garb") || n.includes("shroud")) {
      return { int: 2, vit: 2 };
    }
    if (n.includes("jerkin") || n.includes("vest") || n.includes("leather") || n.includes("shadowguard") || n.includes("tunic")) {
      return { dex: 2, vit: 2 };
    }
    return { vit: 3, str: 1 };
  }
  return {};
}

export function upgradeGearItem(item: LootItem): number {
  const nextLv = (item.upgradeLevel ?? 0) + 1;
  item.upgradeLevel = nextLv;
  const baseName = item.name.replace(/\s+\+\d+$/, "");
  item.name = `${baseName} +${nextLv}`;
  if (!item.stats) item.stats = {};
  const delta = gearUpgradeDelta(item);
  for (const [k, v] of Object.entries(delta)) {
    const key = k as keyof Stats;
    item.stats[key] = (item.stats[key] ?? 0) + (v ?? 0);
  }
  item.value = Math.round(item.value * 1.25 + 18);
  return nextLv;
}

let idCounter = 0;
function nextId(): string {
  idCounter += 1;
  return `loot_${idCounter}_${Math.floor(Math.random() * 1e6)}`;
}

/** Reset the id counter (used by tests for deterministic ids). */
export function resetLootIds(): void {
  idCounter = 0;
}

const RARITY_WEIGHTS: Record<Rarity, number> = {
  common: 55,
  uncommon: 28,
  rare: 12,
  epic: 5,
};

/** Roll a rarity with optional luck bonus (0..1). */
export function rollRarity(rng: () => number, luck = 0): Rarity {
  const weights = RARITY_ORDER.map((r) => RARITY_WEIGHTS[r] * (r === "common" ? 1 - luck * 0.5 : 1 + luck));
  const total = weights.reduce((s, w) => s + w, 0);
  let roll = rng() * total;
  for (let i = 0; i < RARITY_ORDER.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return RARITY_ORDER[i];
  }
  return "common";
}

const WEAPON_NAMES: Record<Rarity, string[]> = {
  common: ["Rusty Sword", "Apprentice Staff", "Crypt Knife", "Hunter's Crossbow", "Worn War Axe"],
  uncommon: ["Iron Blade", "Runed Staff", "Steel Crossbow", "Grave Fang Dagger", "Iron Battle Axe"],
  rare: ["Knight's Edge", "Astral Scepter", "Shadow Crossbow", "Moonlit Fang", "Cryptbreaker Axe"],
  epic: ["Dragonfang Sabre", "Sovereign Staff", "Gale Crossbow", "Soulrend Dagger", "Obsidian War Axe"],
};

const ARMOR_NAMES: Record<Rarity, string[]> = {
  common: ["Cloth Robe", "Padded Jerkin", "Traveler's Garb", "Iron Mail"],
  uncommon: ["Arcane Robe", "Ranger Leather Vest", "Hardened Plate", "Crypt Ward"],
  rare: ["Starweaver Mantle", "Shadowguard Leather", "Knight's Cuirass", "Runeforged Plate"],
  epic: ["Astral Shroud Robe", "Drake-Scale Vest", "Dragonplate", "Eternal Citadel"],
};

/** Bonus stat magnitude per rarity tier. */
function bonusFor(rarity: Rarity): number {
  return { common: 2, uncommon: 4, rare: 7, epic: 11 }[rarity];
}

const VALUE_BY_RARITY: Record<Rarity, number> = {
  common: 5,
  uncommon: 18,
  rare: 45,
  epic: 110,
};

function pick<T>(rng: () => number, arr: T[]): T {
  return arr[Math.floor(rng() * arr.length)];
}

/** Map weapon/armor archetype name + rarity to thematic RPG stats (INT for staves/robes, DEX for bows/daggers/leather, STR/VIT for blades/plate). */
export function gearStatsFor(kind: "weapon" | "armor", name: string, rarity: Rarity): Partial<Stats> {
  const mag = bonusFor(rarity);
  const n = name.toLowerCase();
  if (kind === "weapon") {
    if (n.includes("staff") || n.includes("scepter") || n.includes("wand") || n.includes("rod")) {
      return { int: mag, vit: Math.max(1, Math.floor(mag / 3)) };
    }
    if (n.includes("crossbow") || n.includes("bow")) {
      return { dex: mag, str: Math.max(1, Math.floor(mag / 2)) };
    }
    if (n.includes("knife") || n.includes("dagger") || n.includes("fang")) {
      return { dex: Math.max(1, Math.ceil(mag * 0.7)), str: Math.max(1, Math.floor(mag * 0.5)) };
    }
    if (n.includes("axe") || n.includes("cleaver") || n.includes("cryptbreaker")) {
      return { str: mag + 1, vit: Math.max(1, Math.floor(mag / 3)) };
    }
    return { str: mag, dex: Math.max(1, Math.floor(mag / 3)) };
  }
  if (n.includes("robe") || n.includes("mantle") || n.includes("garb") || n.includes("shroud")) {
    return { int: mag, vit: Math.max(1, Math.floor(mag / 2)) };
  }
  if (n.includes("jerkin") || n.includes("vest") || n.includes("leather") || n.includes("shadowguard") || n.includes("tunic")) {
    return { dex: Math.max(1, Math.ceil(mag * 0.85)), vit: Math.max(1, Math.ceil(mag * 0.6)) };
  }
  return { vit: mag, str: Math.max(1, Math.floor(mag / 3)) };
}

export function rollWeapon(rng: () => number, luck = 0): LootItem {
  const rarity = rollRarity(rng, luck);
  const name = pick(rng, WEAPON_NAMES[rarity]);
  return {
    id: nextId(),
    kind: "weapon",
    name,
    rarity,
    amount: 1,
    stats: gearStatsFor("weapon", name, rarity),
    value: VALUE_BY_RARITY[rarity],
  };
}

export function rollArmor(rng: () => number, luck = 0): LootItem {
  const rarity = rollRarity(rng, luck);
  const name = pick(rng, ARMOR_NAMES[rarity]);
  return {
    id: nextId(),
    kind: "armor",
    name,
    rarity,
    amount: 1,
    stats: gearStatsFor("armor", name, rarity),
    value: VALUE_BY_RARITY[rarity],
  };
}

/** Floor Crypt Key - the special progression item. */
export function rollKey(): LootItem {
  return {
    id: nextId(),
    kind: "key",
    name: "Crypt Key",
    rarity: "epic",
    amount: 1,
    value: 0,
  };
}

export function rollGear(rng: () => number, luck = 0): LootItem {
  return rng() < 0.55 ? rollWeapon(rng, luck) : rollArmor(rng, luck);
}

export function rollPotion(rng: () => number): LootItem {
  const hp = rng() < 0.45;
  return {
    id: nextId(),
    kind: hp ? "potion_hp" : "potion_mp",
    name: hp ? "Health Potion" : "Mana Potion",
    rarity: "common",
    amount: 1,
    value: hp ? 8 : 10,
  };
}

/** Gold pile. `scale` 0..2 multiplies the base roll (deeper floors / chests). */
export function rollGold(rng: () => number, scale = 1): LootItem {
  const amount = Math.max(1, Math.round((4 + rng() * 10) * (1 + scale * 0.6)));
  return { id: nextId(), kind: "gold", name: "Gold", rarity: "common", amount, value: amount };
}

/** Weighted roll of a loot drop for a given source. */
export function rollLootDrop(rng: () => number, source: "enemy" | "barrel" | "crate" | "chest"): LootItem[] {
  const drops: LootItem[] = [];
  if (source === "enemy") {
    drops.push(rollGold(rng, 0.6));
    if (rng() < 0.11) drops.push(rollPotion(rng));
    if (rng() < 0.14) drops.push(rollGear(rng, 0.1));
  } else if (source === "barrel" || source === "crate") {
    const r = rng();
    if (r < 0.68) drops.push(rollGold(rng, 1));
    else if (r < 0.8) drops.push(rollPotion(rng));
    else drops.push(rollGear(rng));
    if (rng() < 0.25) drops.push(rollGold(rng, 0.6));
  } else {
    // chest - the rewarding one
    drops.push(rollGold(rng, 2.2));
    if (rng() < 0.5) drops.push(rollPotion(rng));
    const gearCount = rng() < 0.4 ? 2 : 1;
    for (let i = 0; i < gearCount; i++) drops.push(rollGear(rng, 0.35));
  }
  return drops;
}

export function itemTooltip(item: LootItem): string {
  const lines = [item.name];
  lines.push(`${RARITY_LABEL[item.rarity]} ${item.kind === "gold" ? "Gold" : item.kind === "weapon" ? "Weapon" : item.kind === "armor" ? "Armor" : item.kind === "key" ? "Key" : "Consumable"}`);
  if (item.kind === "gold") lines.push(`${item.amount} gold`);
  if (item.kind === "potion_hp") lines.push("Restores 45% of max HP");
  if (item.kind === "potion_mp") lines.push("Restores 40% of max MP");
  if (item.kind === "key") lines.push("Unlocks the stairs");
  if (item.stats?.str) lines.push(`+${item.stats.str} STR`);
  if (item.stats?.vit) lines.push(`+${item.stats.vit} VIT`);
  if (item.stats?.int) lines.push(`+${item.stats.int} INT`);
  if (item.stats?.dex) lines.push(`+${item.stats.dex} DEX`);
  lines.push(`Value: ${item.value}g`);
  return lines.join("\n");
}
