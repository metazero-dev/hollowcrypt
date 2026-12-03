// Playable classes: distinct stats, unique skill kits (keys 1-4; LMB reserved for camera),
// unlockable Skillbook ([K]) variants per slot, clean weapon pruning, and starting potions.
import type { Stats } from "./stats";

export type ClassId = "knight" | "mage" | "rogue" | "barbarian";
export type SkillSlotKey = "melee" | "cleave" | "bolt" | "heal";

export interface ClassSkillDef {
  id: SkillSlotKey;
  variantId: string;
  key: string;
  name: string;
  desc: string;
  icon: string;
  cooldown: number;
  mpCost: number;
  unlockLevel: number;
  dmgMult?: number;
}

export interface ClassDef {
  id: ClassId;
  name: string;
  tagline: string;
  backstory: string;
  portrait: string;
  url: string;
  stats: Stats;
  keep: { left?: string[]; right?: string[] };
  startHpPotions: number;
  startMpPotions: number;
  startingWeapon: string;
  skills: Record<SkillSlotKey, ClassSkillDef>;
  skillBook: Record<SkillSlotKey, ClassSkillDef[]>;
}

function makeClass(
  base: Omit<ClassDef, "skills"> & { skillBook: Record<SkillSlotKey, ClassSkillDef[]> }
): ClassDef {
  return {
    ...base,
    skills: {
      melee: base.skillBook.melee[0],
      cleave: base.skillBook.cleave[0],
      bolt: base.skillBook.bolt[0],
      heal: base.skillBook.heal[0],
    },
  };
}

export const CLASSES: ClassDef[] = [
  makeClass({
    id: "knight",
    name: "Knight",
    tagline: "Immovable line of steel",
    backstory: "Oath-sworn sentinel of Lanternhearth's outer watch.",
    portrait: "assets/ui/portrait_knight.png",
    url: "assets/kaykit/adventurers/Knight.glb",
    stats: { str: 22, int: 10, dex: 12, vit: 22 },
    keep: { right: ["1H_Sword"], left: ["Round_Shield"] },
    startHpPotions: 3,
    startMpPotions: 1,
    startingWeapon: "Knight's Sword",
    skillBook: {
      melee: [
        { id: "melee", variantId: "knight_slash", key: "1", name: "Steel Slash", desc: "3-hit sword combo", icon: "assets/ui/icon_slash.png", cooldown: 0.42, mpCost: 0, unlockLevel: 1, dmgMult: 1.0 },
        { id: "melee", variantId: "knight_templar", key: "1", name: "Holy Smite", desc: "Call a radiant sky-pillar at target (AoE)", icon: "assets/ui/icon_templar_cleave.png", cooldown: 0.72, mpCost: 4, unlockLevel: 12, dmgMult: 1.35 },
      ],
      cleave: [
        { id: "cleave", variantId: "knight_slam", key: "2", name: "Shield Slam", desc: "Wide stun shockwave", icon: "assets/ui/icon_shield_slam.png", cooldown: 3.4, mpCost: 0, unlockLevel: 3, dmgMult: 1.0 },
        { id: "cleave", variantId: "knight_consecrate", key: "2", name: "Consecrated Ground", desc: "5s golden zone: burns foes & heals you", icon: "assets/ui/icon_consecrated_nova.png", cooldown: 5.5, mpCost: 14, unlockLevel: 17, dmgMult: 0.55 },
      ],
      bolt: [
        { id: "bolt", variantId: "knight_wave", key: "3", name: "Radiant Wave", desc: "Golden piercing slash wave", icon: "assets/ui/icon_radiant_wave.png", cooldown: 2.2, mpCost: 12, unlockLevel: 5, dmgMult: 1.25 },
        { id: "bolt", variantId: "knight_lances", key: "3", name: "Judgment Beam", desc: "Instant piercing solar beam through all foes", icon: "assets/ui/icon_judgment_lances.png", cooldown: 2.6, mpCost: 16, unlockLevel: 22, dmgMult: 1.55 },
      ],
      heal: [
        { id: "heal", variantId: "knight_aegis", key: "4", name: "Aegis Ward", desc: "Heal + 5s Iron Guard (-40% dmg)", icon: "assets/ui/icon_aegis.png", cooldown: 9.0, mpCost: 18, unlockLevel: 8 },
        { id: "heal", variantId: "knight_bastion", key: "4", name: "Valkyrie Retribution", desc: "Golden sky-pillar + 6m nova + Iron Guard & +40% dmg", icon: "assets/ui/icon_bastion_vow.png", cooldown: 9.0, mpCost: 22, unlockLevel: 27 },
      ],
    },
  }),
  makeClass({
    id: "mage",
    name: "Mage",
    tagline: "Arcane storms of power",
    backstory: "Scholar of Aurelius's seal-craft descending into the unknown.",
    portrait: "assets/ui/portrait_mage.png",
    url: "assets/kaykit/adventurers/Mage.glb",
    stats: { str: 10, int: 24, dex: 14, vit: 12 },
    keep: { right: ["2H_Staff"], left: [] },
    startHpPotions: 1,
    startMpPotions: 4,
    startingWeapon: "Arcane Staff",
    skillBook: {
      melee: [
        { id: "melee", variantId: "mage_bolt", key: "1", name: "Arcane Bolt", desc: "Free ranged staff bolt", icon: "assets/ui/icon_bolt.png", cooldown: 0.44, mpCost: 0, unlockLevel: 1, dmgMult: 1.0 },
        { id: "melee", variantId: "mage_lance", key: "1", name: "Chain Lightning", desc: "Arcing bolt jumps across up to 4 foes", icon: "assets/ui/icon_void_lance.png", cooldown: 0.68, mpCost: 5, unlockLevel: 12, dmgMult: 1.05 },
      ],
      cleave: [
        { id: "cleave", variantId: "mage_frost", key: "2", name: "Frost Nova", desc: "Freezing 360° shockwave", icon: "assets/ui/icon_frost_nova.png", cooldown: 4.0, mpCost: 12, unlockLevel: 3, dmgMult: 1.15 },
        { id: "cleave", variantId: "mage_tempest", key: "2", name: "Gravity Singularity", desc: "3.5s void vortex pulls & crushes foes", icon: "assets/ui/icon_arcane_tempest.png", cooldown: 5.5, mpCost: 18, unlockLevel: 17, dmgMult: 0.55 },
      ],
      bolt: [
        { id: "bolt", variantId: "mage_starfall", key: "3", name: "Starfall Volley", desc: "3-bolt arcane fan spread", icon: "assets/ui/icon_starfall.png", cooldown: 1.8, mpCost: 16, unlockLevel: 5, dmgMult: 0.65 },
        { id: "bolt", variantId: "mage_meteor", key: "3", name: "Skyfall Meteor", desc: "Call a blazing meteor down at cursor", icon: "assets/ui/icon_meteor_surge.png", cooldown: 4.2, mpCost: 22, unlockLevel: 22, dmgMult: 2.35 },
      ],
      heal: [
        { id: "heal", variantId: "mage_aegis", key: "4", name: "Arcane Barrier", desc: "5s mana shield (-50% dmg) + knockback pulse + 20 MP", icon: "assets/ui/icon_arcane_barrier.png", cooldown: 8.5, mpCost: 18, unlockLevel: 8 },
        { id: "heal", variantId: "mage_conduit", key: "4", name: "Blink Nova", desc: "Teleport to cursor + blast + Arcane Surge", icon: "assets/ui/icon_mana_conduit.png", cooldown: 7.0, mpCost: 18, unlockLevel: 27 },
      ],
    },
  }),
  makeClass({
    id: "rogue",
    name: "Ranger",
    tagline: "Silent bolts, deadly precision",
    backstory: "Relic hunter charting the forgotten vaults beneath Lanternhearth.",
    portrait: "assets/ui/portrait_rogue.png",
    url: "assets/kaykit/adventurers/Rogue.glb",
    stats: { str: 14, int: 12, dex: 24, vit: 12 },
    keep: { right: ["1H_Crossbow"], left: [] },
    startHpPotions: 3,
    startMpPotions: 2,
    startingWeapon: "Crossbow",
    skillBook: {
      melee: [
        { id: "melee", variantId: "ranger_shot", key: "1", name: "Quick Shot", desc: "Rapid high-crit crossbow bolt", icon: "assets/ui/icon_crossbow.png", cooldown: 0.34, mpCost: 0, unlockLevel: 1, dmgMult: 0.85 },
        { id: "melee", variantId: "ranger_twin", key: "1", name: "Ricochet Shot", desc: "Bolt bounces between up to 3 enemies", icon: "assets/ui/icon_twin_piercer.png", cooldown: 0.52, mpCost: 4, unlockLevel: 12, dmgMult: 0.9 },
      ],
      cleave: [
        { id: "cleave", variantId: "ranger_knives", key: "2", name: "Bolt Volley", desc: "5-bolt piercing volley", icon: "assets/ui/icon_knives.png", cooldown: 3.0, mpCost: 10, unlockLevel: 3, dmgMult: 0.52 },
        { id: "cleave", variantId: "ranger_barbed", key: "2", name: "Venom Trap", desc: "4.5s toxic cloud at cursor (DoT ticks)", icon: "assets/ui/icon_barbed_volley.png", cooldown: 4.8, mpCost: 14, unlockLevel: 17, dmgMult: 0.55 },
      ],
      bolt: [
        { id: "bolt", variantId: "ranger_shadow", key: "3", name: "Shadowstep", desc: "Dash forward + crit burst", icon: "assets/ui/icon_shadowstep.png", cooldown: 2.6, mpCost: 12, unlockLevel: 5, dmgMult: 1.2 },
        { id: "bolt", variantId: "ranger_phantom", key: "3", name: "Snipe Railbolt", desc: "Instant piercing line beam (guaranteed crit)", icon: "assets/ui/icon_phantom_strike.png", cooldown: 3.0, mpCost: 16, unlockLevel: 22, dmgMult: 1.85 },
      ],
      heal: [
        { id: "heal", variantId: "ranger_gale", key: "4", name: "Gale Vault", desc: "Vault backward while firing a piercing bolt + 4s Swiftness", icon: "assets/ui/icon_gale_vault.png", cooldown: 7.5, mpCost: 14, unlockLevel: 8, dmgMult: 1.3 },
        { id: "heal", variantId: "ranger_focus", key: "4", name: "Smoke Bomb & Fury", desc: "Blinding knockback nova + 6s Fury", icon: "assets/ui/icon_hunters_focus.png", cooldown: 8.0, mpCost: 16, unlockLevel: 27 },
      ],
    },
  }),
  makeClass({
    id: "barbarian",
    name: "Barbarian",
    tagline: "Unstoppable fury",
    backstory: "Crypt-delver who meets the rising abyss head-on with iron.",
    portrait: "assets/ui/portrait_barbarian.png",
    url: "assets/kaykit/adventurers/Barbarian.glb",
    stats: { str: 24, int: 8, dex: 16, vit: 18 },
    keep: { right: ["1H_Axe"], left: ["Barbarian_Round_Shield"] },
    startHpPotions: 4,
    startMpPotions: 1,
    startingWeapon: "War Axe",
    skillBook: {
      melee: [
        { id: "melee", variantId: "barb_chop", key: "1", name: "Heavy Chop", desc: "Brutal wide axe cleave", icon: "assets/ui/icon_axe.png", cooldown: 0.5, mpCost: 0, unlockLevel: 1, dmgMult: 1.15 },
        { id: "melee", variantId: "barb_exec", key: "1", name: "Sunder Wave", desc: "Ground slam launches fiery shockwave line", icon: "assets/ui/icon_executioner.png", cooldown: 0.72, mpCost: 4, unlockLevel: 12, dmgMult: 1.35 },
      ],
      cleave: [
        { id: "cleave", variantId: "barb_whirl", key: "2", name: "Whirlwind", desc: "Massive 360° fiery spin", icon: "assets/ui/icon_whirlwind.png", cooldown: 3.2, mpCost: 0, unlockLevel: 3, dmgMult: 1.2 },
        { id: "cleave", variantId: "barb_earth", key: "2", name: "Molten Caldera", desc: "4.5s burning lava pool scorches foes", icon: "assets/ui/icon_earthsplitter.png", cooldown: 5.0, mpCost: 12, unlockLevel: 17, dmgMult: 0.6 },
      ],
      bolt: [
        { id: "bolt", variantId: "barb_leap", key: "3", name: "Seismic Leap", desc: "Leap slam + huge shockwave", icon: "assets/ui/icon_leap.png", cooldown: 3.6, mpCost: 10, unlockLevel: 5, dmgMult: 1.25 },
        { id: "bolt", variantId: "barb_titan", key: "3", name: "Iron Hook Slam", desc: "Fiery chain yanks foes in + crushing slam", icon: "assets/ui/icon_titan_charge.png", cooldown: 3.8, mpCost: 12, unlockLevel: 22, dmgMult: 1.55 },
      ],
      heal: [
        { id: "heal", variantId: "barb_warcry", key: "4", name: "Blood Warcry", desc: "Heal + 6s Fury (+40% dmg)", icon: "assets/ui/icon_warcry.png", cooldown: 9.5, mpCost: 14, unlockLevel: 8 },
        { id: "heal", variantId: "barb_berserk", key: "4", name: "Avatar of Fury", desc: "Explosive nova + Fury + Iron Guard + Heal", icon: "assets/ui/icon_berserker_roar.png", cooldown: 10.0, mpCost: 18, unlockLevel: 27 },
      ],
    },
  }),
];

export function getClass(id: ClassId): ClassDef {
  const c = CLASSES.find((x) => x.id === id);
  if (!c) throw new Error(`Unknown class: ${id}`);
  return c;
}
