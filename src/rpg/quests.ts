// RPG Quest & Bounty system for Unsurveyed: The First Descent (pure logic - unit tested).
import type { FloorId } from "../dungeon/floors";

export type QuestId =
  | "bounty_elite"
  | "lyra_explore"
  | "bram_supplies"
  | "elder_spores"
  | "kage_scrolls"
  | "cactus_relics"
  | "cluck_egg";
export type QuestStatus = "available" | "active" | "completed" | "claimed";

export interface QuestDef {
  id: QuestId;
  giver: "guard" | "lore" | "innkeeper" | "mushroom_elder" | "ninja_hermit" | "cactus_bandit" | "chicken_knight";
  title: string;
  description: string;
  targetName?: string;
  goal: number;
  progress: number;
  status: QuestStatus;
  rewardGold: number;
  rewardXp: number;
  rewardPotions?: number;
  rewardGear?: boolean;
}

export interface FloorProgression {
  floorId: FloorId;
  killsRequired: number;
  killsDone: number;
  guardianSlain: boolean;
  bossFloor: boolean;
  quests: Record<QuestId, QuestDef>;
}

const BOUNTY_TARGETS: Record<FloorId, string> = {
  1: "Vex the Bone-Reaver",
  2: "Morvath the Plague-Husk",
  3: "Cinder-Knight Kael",
  4: "Malrik the Abyss-Walker",
  5: "Arch-Lich Vorath",
};

export function createFloorProgression(floorId: FloorId, bossFloor: boolean): FloorProgression {
  const killsRequired = bossFloor ? 0 : 6 + (floorId - 1) * 2; // 6 on F1, 8 on F2, 12 on F4
  const targetName = BOUNTY_TARGETS[floorId];
  const exploreGoal = floorId >= 4 ? 7 : 5;

  return {
    floorId,
    killsRequired,
    killsDone: 0,
    guardianSlain: false,
    bossFloor,
    quests: {
      bounty_elite: {
        id: "bounty_elite",
        giver: "guard",
        title: `Bounty: ${targetName}`,
        description: `Hunt down the elite menace ${targetName} lurking in the deeper chambers of Floor ${floorId}.`,
        targetName,
        goal: 1,
        progress: 0,
        status: "available",
        rewardGold: 95 + floorId * 55,
        rewardXp: 130 + floorId * 85,
        rewardGear: true,
      },
      lyra_explore: floorId === 1
        ? {
            id: "lyra_explore",
            giver: "lore",
            title: "Meet Lanternhearth",
            description: "Speak with the 4 townsfolk of Lanternhearth (Vaelen, Orin, Captain Thorne, and Innkeeper Bram).",
            goal: 4,
            progress: 0,
            status: "available",
            rewardGold: 70 + floorId * 35,
            rewardXp: 100 + floorId * 60,
          }
        : {
            id: "lyra_explore",
            giver: "lore",
            title: `Chart Floor ${floorId}`,
            description: `Explore ${exploreGoal} crypt chambers on Floor ${floorId} to map the weakening Seal.`,
            goal: exploreGoal,
            progress: 0,
            status: "available",
            rewardGold: 70 + floorId * 35,
            rewardXp: 100 + floorId * 60,
          },
      bram_supplies: {
        id: "bram_supplies",
        giver: "innkeeper",
        title: "Salvage Crypt Supplies",
        description: `Smash 4 crypt barrels or crates on Floor ${floorId} to recover food and lantern oil for the refuge.`,
        goal: 4,
        progress: 0,
        status: "available",
        rewardGold: 55 + floorId * 25,
        rewardXp: 70 + floorId * 40,
        rewardPotions: 2,
      },
      elder_spores: {
        id: "elder_spores",
        giver: "mushroom_elder",
        title: "Purge the Blighted Mycelium",
        description:
          "Slay 4 corrupted creatures in the Bone Catacombs so Elder Mycelius can cleanse the poisoned spore-web.",
        goal: 4,
        progress: 0,
        status: "available",
        rewardGold: 220,
        rewardXp: 340,
        rewardPotions: 2,
        rewardGear: true,
      },
      kage_scrolls: {
        id: "kage_scrolls",
        giver: "ninja_hermit",
        title: "Lost Shadow Scrolls",
        description:
          "Smash 3 barrels or crates on Floor 3 to recover Master Kage's lost Shadow Scrolls.",
        goal: 3,
        progress: 0,
        status: "available",
        rewardGold: 260,
        rewardXp: 420,
        rewardPotions: 2,
        rewardGear: true,
      },
      cactus_relics: {
        id: "cactus_relics",
        giver: "cactus_bandit",
        title: "Don Pinchos's Stolen Stash",
        description:
          "Slay 5 monsters in the Abyssal Ossuary to recover Don Pinchos's stolen desert spices.",
        goal: 5,
        progress: 0,
        status: "available",
        rewardGold: 340,
        rewardXp: 520,
        rewardPotions: 2,
        rewardGear: true,
      },
      cluck_egg: {
        id: "cluck_egg",
        giver: "chicken_knight",
        title: "The Lucky Golden Egg",
        description:
          "Smash 2 barrels or crates on Floor 5 to recover Sir Clucksworth's lucky egg before facing Malakor.",
        goal: 2,
        progress: 0,
        status: "available",
        rewardGold: 400,
        rewardXp: 600,
        rewardPotions: 3,
        rewardGear: true,
      },
    },
  };
}

export function acceptQuest(prog: FloorProgression, id: QuestId): boolean {
  const q = prog.quests[id];
  if (!q || q.status !== "available") return false;
  q.status = q.progress >= q.goal ? "completed" : "active";
  return true;
}

export function recordKill(prog: FloorProgression, isBountyTarget = false, isGuardian = false): void {
  prog.killsDone += 1;
  if (isGuardian) prog.guardianSlain = true;
  if (isBountyTarget) {
    const q = prog.quests.bounty_elite;
    q.progress = Math.min(q.goal, q.progress + 1);
    if (q.status === "active" && q.progress >= q.goal) {
      q.status = "completed";
    }
  }
  if (prog.floorId === 2) {
    const eq = prog.quests.elder_spores;
    eq.progress = Math.min(eq.goal, eq.progress + 1);
    if (eq.status === "active" && eq.progress >= eq.goal) {
      eq.status = "completed";
    }
  }
  if (prog.floorId === 4) {
    const cq = prog.quests.cactus_relics;
    cq.progress = Math.min(cq.goal, cq.progress + 1);
    if (cq.status === "active" && cq.progress >= cq.goal) {
      cq.status = "completed";
    }
  }
}

export function recordChambersExplored(prog: FloorProgression, dungeonChambersCount: number): void {
  if (prog.floorId === 1) return;
  const q = prog.quests.lyra_explore;
  q.progress = Math.min(q.goal, Math.max(q.progress, dungeonChambersCount));
  if (q.status === "active" && q.progress >= q.goal) {
    q.status = "completed";
  }
}

export function recordTownNpcSpoken(prog: FloorProgression, spokenCount: number): void {
  if (prog.floorId !== 1) return;
  const q = prog.quests.lyra_explore;
  q.progress = Math.min(q.goal, Math.max(q.progress, spokenCount));
  if (q.status === "active" && q.progress >= q.goal) {
    q.status = "completed";
  }
}

export function recordPropSmashed(prog: FloorProgression): { foundItem?: string } {
  const q = prog.quests.bram_supplies;
  q.progress = Math.min(q.goal, q.progress + 1);
  if (q.status === "active" && q.progress >= q.goal) {
    q.status = "completed";
  }
  if (prog.floorId === 3) {
    const kq = prog.quests.kage_scrolls;
    const prev = kq.progress;
    kq.progress = Math.min(kq.goal, kq.progress + 1);
    if (kq.status === "active" && kq.progress >= kq.goal) {
      kq.status = "completed";
    }
    if (kq.progress > prev) return { foundItem: "SHADOW SCROLL" };
  }
  if (prog.floorId === 5) {
    const clq = prog.quests.cluck_egg;
    const prev = clq.progress;
    clq.progress = Math.min(clq.goal, clq.progress + 1);
    if (clq.status === "active" && clq.progress >= clq.goal) {
      clq.status = "completed";
    }
    if (clq.progress > prev) return { foundItem: "LUCKY EGG" };
  }
  return {};
}

export function claimQuest(prog: FloorProgression, id: QuestId): QuestDef | null {
  const q = prog.quests[id];
  if (!q || q.status !== "completed") return null;
  q.status = "claimed";
  return q;
}

export function completedQuestCount(prog: FloorProgression): number {
  let count = 0;
  for (const q of Object.values(prog.quests)) {
    if (q.status === "completed" || q.status === "claimed") count += 1;
  }
  return count;
}

export function isDescentReady(prog: FloorProgression, bossDefeated: boolean): boolean {
  if (prog.bossFloor) return bossDefeated;
  return prog.guardianSlain && prog.killsDone >= prog.killsRequired && completedQuestCount(prog) >= 1;
}

export function descentLockReason(prog: FloorProgression, bossDefeated: boolean): string {
  if (prog.bossFloor) {
    return bossDefeated ? "" : "LOCKED - DEFEAT THE FLOOR BOSS";
  }
  const missing: string[] = [];
  if (!prog.guardianSlain) missing.push("SLAY GUARDIAN");
  const needKills = Math.max(0, prog.killsRequired - prog.killsDone);
  if (needKills > 0) missing.push(`CULL ${needKills} MORE`);
  if (completedQuestCount(prog) < 1) missing.push("COMPLETE 1 QUEST/BOUNTY");
  if (missing.length === 0) return "";
  return `LOCKED - ${missing.join(" · ")}`;
}
