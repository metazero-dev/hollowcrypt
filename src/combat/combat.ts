// Player combat state: HP/MP/XP/gold, skill cooldowns, pending one-shot effects.
import * as THREE from "three";
import {
  BASE_STATS,
  type Stats,
  critChance,
  critMultiplier,
  armorMitigation,
  meleeDamage,
  cleaveDamage,
  boltDamage,
  healAmount,
} from "../rpg/stats";
import { createProgression, gainXp, type ProgressionState } from "../rpg/progression";

export type SkillId = "melee" | "cleave" | "bolt" | "heal" | "dodge";

export interface SkillSlot {
  id: SkillId;
  key: string;
  name: string;
  icon: string;
  cooldown: number;
  mpCost: number;
}

export const SKILL_SLOTS: SkillSlot[] = [
  { id: "melee", key: "LMB", name: "Slash", icon: "assets/ui/icon_slash.png", cooldown: 0.45, mpCost: 0 },
  { id: "cleave", key: "1", name: "Cleave", icon: "assets/ui/icon_cleave.png", cooldown: 3.4, mpCost: 0 },
  { id: "bolt", key: "2", name: "Arcane Bolt", icon: "assets/ui/icon_bolt.png", cooldown: 0.75, mpCost: 12 },
  { id: "heal", key: "3", name: "Mend", icon: "assets/ui/icon_heal.png", cooldown: 8.0, mpCost: 20 },
  { id: "dodge", key: "Shift", name: "Dodge", icon: "assets/ui/icon_dodge.png", cooldown: 2.2, mpCost: 0 },
];

export interface PendingEffect {
  t: number;
  fn: () => void;
}

export class PlayerCombat {
  stats: Stats = { ...BASE_STATS };
  primaryStat: "str" | "int" | "dex" = "str";
  progression: ProgressionState = createProgression();
  /** Stat bonuses from equipped gear (STR/VIT/INT/DEX). */
  gear: Partial<Stats> = {};
  baseMaxHp = 100;
  baseMaxMp = 50;
  hp = 100;
  mp = 50;
  iframes = 0;
  dodgeT = 0;
  dodgeDir = new THREE.Vector3();
  hitstop = 0;
  ironGuardT = 0; // Knight Aegis Ward (-40% incoming damage)
  arcaneBarrierT = 0; // Mage Arcane Barrier (-50% incoming damage)
  swiftnessT = 0; // Ranger Gale Vault (+45% move speed)
  furyT = 0; // Barbarian Blood Warcry (+40% outgoing damage)
  shrineBlessingT = 0; // Lantern Shrine blessing (+25% outgoing damage, +MP regen)
  comboCount = 0;
  comboTimer = 0;
  cooldowns: Record<SkillId, number> = { melee: 0, cleave: 0, bolt: 0, heal: 0, dodge: 0 };
  pending: PendingEffect[] = [];

  get alive(): boolean {
    return this.hp > 0;
  }

  get level(): number {
    return this.progression.level;
  }

  get xp(): number {
    return this.progression.xp;
  }

  get xpNext(): number {
    return this.progression.xpNext;
  }

  get statPoints(): number {
    return this.progression.statPoints;
  }

  get maxHp(): number {
    return this.baseMaxHp + (this.gear.vit ?? 0) * 3;
  }

  get maxMp(): number {
    return this.baseMaxMp + (this.gear.int ?? 0) * 2;
  }

  /** Effective stats = base + gear bonuses. */
  effectiveStats(): Stats {
    return {
      str: this.stats.str + (this.gear.str ?? 0),
      int: this.stats.int + (this.gear.int ?? 0),
      dex: this.stats.dex + (this.gear.dex ?? 0),
      vit: this.stats.vit + (this.gear.vit ?? 0),
    };
  }

  get armor(): number {
    return armorMitigation(this.effectiveStats().vit);
  }

  get critChance(): number {
    return critChance(this.effectiveStats().dex);
  }

  get critMultiplier(): number {
    return critMultiplier(this.effectiveStats().dex);
  }

  canUse(id: SkillId, mpOverride?: number): boolean {
    const slot = SKILL_SLOTS.find((s) => s.id === id)!;
    const cost = mpOverride ?? slot.mpCost;
    return this.cooldowns[id] <= 0 && this.mp >= cost && this.alive;
  }

  use(id: SkillId, cdOverride?: number, mpOverride?: number): boolean {
    if (!this.canUse(id, mpOverride)) return false;
    const slot = SKILL_SLOTS.find((s) => s.id === id)!;
    this.cooldowns[id] = cdOverride ?? slot.cooldown;
    this.mp -= mpOverride ?? slot.mpCost;
    return true;
  }

  schedule(delay: number, fn: () => void): void {
    this.pending.push({ t: delay, fn });
  }

  update(dt: number): void {
    for (const k of Object.keys(this.cooldowns) as SkillId[]) {
      if (this.cooldowns[k] > 0) this.cooldowns[k] -= dt;
    }
    if (this.iframes > 0) this.iframes -= dt;
    if (this.hitstop > 0) this.hitstop -= dt;
    if (this.dodgeT > 0) this.dodgeT -= dt;
    if (this.ironGuardT > 0) this.ironGuardT -= dt;
    if (this.arcaneBarrierT > 0) this.arcaneBarrierT -= dt;
    if (this.swiftnessT > 0) this.swiftnessT -= dt;
    if (this.furyT > 0) this.furyT -= dt;
    if (this.shrineBlessingT > 0) this.shrineBlessingT -= dt;
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.comboCount = 0;
    }

    // Regen (boosted while Shrine Blessing is active)
    const mpRate = this.shrineBlessingT > 0 ? 1.35 : 0.55;
    this.mp = Math.min(this.maxMp, this.mp + dt * mpRate);

    for (let i = this.pending.length - 1; i >= 0; i--) {
      const p = this.pending[i];
      p.t -= dt;
      if (p.t <= 0) {
        this.pending.splice(i, 1);
        p.fn();
      }
    }
  }

  /** Damage to player; returns true if player died. */
  damagePlayer(amount: number): { died: boolean; applied: number } {
    if (this.iframes > 0 || !this.alive) return { died: false, applied: 0 };
    const guardMult = (this.ironGuardT > 0 ? 0.6 : 1.0) * (this.arcaneBarrierT > 0 ? 0.5 : 1.0);
    const applied = Math.max(1, Math.round((amount - this.armor) * guardMult));
    this.hp = Math.max(0, this.hp - applied);
    this.comboCount = 0;
    this.comboTimer = 0;
    return { died: this.hp <= 0, applied };
  }

  registerHit(): number {
    this.comboCount += 1;
    this.comboTimer = 4.8;
    return this.comboCount;
  }

  get comboBonusPct(): number {
    return Math.min(24, Math.floor(this.comboCount / 3) * 4);
  }

  heal(amount: number): number {
    const healed = Math.min(this.maxHp - this.hp, Math.round(amount));
    this.hp += healed;
    return healed;
  }

  healPlayerFromSkill(): number {
    const amount = healAmount(this.effectiveStats(), this.maxHp);
    return this.heal(amount);
  }

  private applyFury(roll: { damage: number; crit: boolean }): { damage: number; crit: boolean } {
    let mult = 1.0;
    if (this.furyT > 0) mult *= 1.4;
    if (this.shrineBlessingT > 0) mult *= 1.25;
    if (this.comboBonusPct > 0) mult *= 1 + this.comboBonusPct / 100;
    if (mult === 1.0) return roll;
    return { damage: Math.round(roll.damage * mult), crit: roll.crit };
  }

  rollMelee(): { damage: number; crit: boolean } {
    return this.applyFury(meleeDamage(this.effectiveStats(), Math.random, 1, this.primaryStat === "dex"));
  }

  rollCleave(): { damage: number; crit: boolean } {
    return this.applyFury(cleaveDamage(this.effectiveStats(), Math.random, this.primaryStat === "dex"));
  }

  rollBolt(): { damage: number; crit: boolean } {
    return this.applyFury(boltDamage(this.effectiveStats(), Math.random, this.primaryStat === "dex"));
  }

  gainXp(amount: number): { leveled: boolean; newLevel: number } {
    const { leveled, newLevel } = gainXp(this.progression, amount);
    if (leveled) {
      if (this.primaryStat === "int") {
        // Glass-cannon caster: high INT & MP growth, low VIT/HP growth
        this.stats.str += 1;
        this.stats.int += 2;
        this.stats.dex += 1;
        this.stats.vit += newLevel % 2 === 0 ? 1 : 0;
        this.baseMaxHp += 6;
        this.hp = Math.min(this.maxHp, this.hp + 20);
        this.baseMaxMp += 8;
        this.mp = Math.min(this.maxMp, this.mp + 22);
      } else if (this.primaryStat === "dex") {
        // Glass-cannon ranger: high DEX growth, low VIT/HP growth
        this.stats.str += 1;
        this.stats.int += 1;
        this.stats.dex += 2;
        this.stats.vit += newLevel % 2 === 0 ? 1 : 0;
        this.baseMaxHp += 7;
        this.hp = Math.min(this.maxHp, this.hp + 22);
        this.baseMaxMp += 6;
        this.mp = Math.min(this.maxMp, this.mp + 18);
      } else {
        // Frontline melee (Knight / Barbarian): durable STR + VIT growth
        this.stats.str += 2;
        this.stats.int += 1;
        this.stats.dex += 1;
        this.stats.vit += 2;
        this.baseMaxHp += 12;
        this.hp = Math.min(this.maxHp, this.hp + 30);
        this.baseMaxMp += 6;
        this.mp = Math.min(this.maxMp, this.mp + 18);
      }
    }
    return { leveled, newLevel };
  }

  /** Clamp hp/mp to current maxes (call after gear changes). */
  clampVitals(): void {
    this.hp = Math.min(this.hp, this.maxHp);
    this.mp = Math.min(this.mp, this.maxMp);
  }

  /** Set equipment-derived bonuses (e.g. from Inventory.statBonuses()). */
  setGear(gear: Partial<Stats>): void {
    this.gear = { ...gear };
    this.clampVitals();
  }

}

/** Swept segment hit test vs an enemy cylinder (radius from archetype). */
export function segmentHitsCylinder(
  from: THREE.Vector3,
  to: THREE.Vector3,
  center: THREE.Vector3,
  radius: number,
  height: number
): boolean {
  const seg = _seg.subVectors(to, from);
  const lenSq = seg.lengthSq();
  if (lenSq < 1e-8) return false;
  const t = Math.max(0, Math.min(1, _seg2.subVectors(center, from).dot(seg) / lenSq));
  _seg2.copy(from).addScaledVector(seg, t);
  const dx = _seg2.x - center.x;
  const dz = _seg2.z - center.z;
  const dy = _seg2.y - center.y;
  const horizontalDist = Math.sqrt(dx * dx + dz * dz);
  const verticalOk = dy > -0.6 && dy < height;
  return horizontalDist <= radius && verticalOk;
}

const _seg = new THREE.Vector3();
const _seg2 = new THREE.Vector3();
