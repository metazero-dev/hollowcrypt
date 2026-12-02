import { describe, test, expect } from "bun:test";
import {
  createFloorProgression,
  acceptQuest,
  recordKill,
  recordChambersExplored,
  recordPropSmashed,
  claimQuest,
  isDescentReady,
  descentLockReason,
} from "./quests";

describe("quests & floor progression", () => {
  test("normal floor requires guardian + monster cull + 1 quest to unlock descent", () => {
    const p = createFloorProgression(1, false);
    expect(isDescentReady(p, false)).toBe(false);
    for (let i = 0; i < 5; i++) recordKill(p, false, false);
    recordKill(p, false, true); // 6th kill + guardian, still needs 1 quest!
    expect(isDescentReady(p, false)).toBe(false);
    expect(descentLockReason(p, false)).toContain("QUEST");
    acceptQuest(p, "bounty_elite");
    recordKill(p, true, false);
    expect(isDescentReady(p, false)).toBe(true);
    expect(descentLockReason(p, false)).toBe("");
  });

  test("bounty quest progresses and can be claimed after accepting", () => {
    const p = createFloorProgression(1, false);
    expect(acceptQuest(p, "bounty_elite")).toBe(true);
    expect(p.quests.bounty_elite.status).toBe("active");
    recordKill(p, true, false);
    expect(p.quests.bounty_elite.status).toBe("completed");
    const claimed = claimQuest(p, "bounty_elite");
    expect(claimed).not.toBeNull();
    expect(claimed!.rewardGold).toBeGreaterThan(100);
    expect(p.quests.bounty_elite.status).toBe("claimed");
    expect(claimQuest(p, "bounty_elite")).toBeNull();
  });

  test("retroactive progress completes quest immediately upon accept", () => {
    const p = createFloorProgression(1, false);
    recordChambersExplored(p, 6);
    acceptQuest(p, "lyra_explore");
    expect(p.quests.lyra_explore.status).toBe("completed");
  });

  test("supply quest completes after smashing 4 props", () => {
    const p = createFloorProgression(2, false);
    acceptQuest(p, "bram_supplies");
    for (let i = 0; i < 4; i++) recordPropSmashed(p);
    expect(p.quests.bram_supplies.status).toBe("completed");
    const claimed = claimQuest(p, "bram_supplies");
    expect(claimed?.rewardPotions).toBe(2);
  });

  test("mushroom elder quest progresses on Floor 2 kills and grants gear + potions", () => {
    const p = createFloorProgression(2, false);
    expect(acceptQuest(p, "elder_spores")).toBe(true);
    for (let i = 0; i < 4; i++) recordKill(p, false, false);
    expect(p.quests.elder_spores.status).toBe("completed");
    const claimed = claimQuest(p, "elder_spores");
    expect(claimed?.rewardGear).toBe(true);
    expect(claimed?.rewardPotions).toBe(2);
    expect(claimed?.rewardGold).toBeGreaterThanOrEqual(200);
  });
});
