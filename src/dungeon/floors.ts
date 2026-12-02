// 5-floor progression: themes, lore blurbs, difficulty scaling, guardian/key progression, and boss arenas.
// Pure data (no three.js) - fully unit-testable.
export type FloorId = 1 | 2 | 3 | 4 | 5;
export const MAX_FLOOR: FloorId = 5;

export interface FloorTheme {
  id: FloorId;
  name: string;
  zoneBanner: string;
  lore: string;
  seed: number;
  fog: { color: number; density: number };
  sky: number;
  ambient: { color: number; intensity: number };
  hemi: { sky: number; ground: number; intensity: number };
  dir: { color: number; intensity: number };
  torch: { color: number; flameCore: number; flameOuter: number; intensity: number; distance: number };
  bannerAsset: string;
  particleColor: number;
  portal: number;
  /** Floor 3 has the Arcane Wyrm mini-boss; Floor 5 has the Final Boss (Malakor). */
  bossKind: "none" | "wyrm" | "sovereign";
  /** Visual enemy scale multiplier. */
  enemyScale: number;
  /** Combat difficulty multipliers (HP & damage scale up sharply per floor). */
  hpMult: number;
  dmgMult: number;
  xpMult: number;
}

export const FLOORS: Record<FloorId, FloorTheme> = {
  1: {
    id: 1,
    name: "Lanternhearth & Sunken Crypt",
    zoneBanner: "Floor 1 - Lanternhearth · Sunken Crypt",
    lore: "Humanity's underground refuge beneath the Miasma, bordering the outer crypt wards.",
    seed: 1337,
    fog: { color: 0x121426, density: 0.021 },
    sky: 0x101222,
    ambient: { color: 0x3b4a78, intensity: 0.52 },
    hemi: { sky: 0x7b8fd4, ground: 0x241c2e, intensity: 0.95 },
    dir: { color: 0xb7c6f5, intensity: 1.55 },
    torch: { color: 0xff9a3e, flameCore: 0xfff0b8, flameOuter: 0xff6b1a, intensity: 30, distance: 15 },
    bannerAsset: "assets/kaykit/dungeon/banner_red.gltf.glb",
    particleColor: 0xffcc7a,
    portal: 0x5ef2c8,
    bossKind: "none",
    enemyScale: 1.0,
    hpMult: 2.45,
    dmgMult: 1.55,
    xpMult: 1.25,
  },
  2: {
    id: 2,
    name: "Bone Catacombs",
    zoneBanner: "Floor 2 - Bone Catacombs",
    lore: "Damp ossuaries choked with luminous fungal spores and restless skeletal legions.",
    seed: 4242,
    fog: { color: 0x0d1b1e, density: 0.024 },
    sky: 0x0a1619,
    ambient: { color: 0x2a565a, intensity: 0.5 },
    hemi: { sky: 0x5aaeb8, ground: 0x151e26, intensity: 0.9 },
    dir: { color: 0x9ce2e8, intensity: 1.4 },
    torch: { color: 0x38f2b8, flameCore: 0xd8fff2, flameOuter: 0x16b892, intensity: 32, distance: 15 },
    bannerAsset: "assets/kaykit/dungeon/banner_green.gltf.glb",
    particleColor: 0x62ffd0,
    portal: 0xc77bff,
    bossKind: "none",
    enemyScale: 1.12,
    hpMult: 3.4,
    dmgMult: 2.15,
    xpMult: 1.75,
  },
  3: {
    id: 3,
    name: "Ashen Vaults",
    zoneBanner: "Floor 3 - Ashen Vaults",
    lore: "The sealed drake treasury. Ignis, the Arcane Wyrm, guards the descent to the deep abyss.",
    seed: 7331,
    fog: { color: 0x1e1318, density: 0.023 },
    sky: 0x170e12,
    ambient: { color: 0x5c3642, intensity: 0.52 },
    hemi: { sky: 0xb87482, ground: 0x221218, intensity: 0.92 },
    dir: { color: 0xffcba8, intensity: 1.45 },
    torch: { color: 0xff7b2e, flameCore: 0xfff0b8, flameOuter: 0xff4214, intensity: 34, distance: 16 },
    bannerAsset: "assets/kaykit/dungeon/banner_patternA_yellow.gltf.glb",
    particleColor: 0xff9e54,
    portal: 0xffb84d,
    bossKind: "wyrm",
    enemyScale: 1.2,
    hpMult: 4.4,
    dmgMult: 2.7,
    xpMult: 2.3,
  },
  4: {
    id: 4,
    name: "Deepwatch & Abyssal Ossuary",
    zoneBanner: "Floor 4 - Deepwatch · Abyssal Ossuary",
    lore: "The deepest human outpost inside the Hollowcrypt, overlooking the demonic vanguard.",
    seed: 8484,
    fog: { color: 0x130d24, density: 0.025 },
    sky: 0x0e091c,
    ambient: { color: 0x453072, intensity: 0.52 },
    hemi: { sky: 0x8a6cd4, ground: 0x1a0e2b, intensity: 0.9 },
    dir: { color: 0xc2b0ff, intensity: 1.38 },
    torch: { color: 0xa65eff, flameCore: 0xf0d8ff, flameOuter: 0x6e24e6, intensity: 34, distance: 15 },
    bannerAsset: "assets/kaykit/dungeon/banner_blue.gltf.glb",
    particleColor: 0xc88cff,
    portal: 0xff5a3a,
    bossKind: "none",
    enemyScale: 1.28,
    hpMult: 5.5,
    dmgMult: 3.3,
    xpMult: 2.9,
  },
  5: {
    id: 5,
    name: "The Hollow Throne",
    zoneBanner: "Floor 5 - The Hollow Throne",
    lore: "The heart of the seal. Malakor, the Hollow Sovereign, awaits beneath a sky of ash.",
    seed: 9001,
    fog: { color: 0x1e090e, density: 0.023 },
    sky: 0x16060a,
    ambient: { color: 0x66202c, intensity: 0.56 },
    hemi: { sky: 0xc44e5e, ground: 0x26090e, intensity: 0.94 },
    dir: { color: 0xffa894, intensity: 1.5 },
    torch: { color: 0xff4224, flameCore: 0xffe4a8, flameOuter: 0xd91c0f, intensity: 38, distance: 16 },
    bannerAsset: "assets/kaykit/dungeon/banner_patternB_red.gltf.glb",
    particleColor: 0xff6b3d,
    portal: 0xffd24a,
    bossKind: "sovereign",
    enemyScale: 1.35,
    hpMult: 6.5,
    dmgMult: 3.8,
    xpMult: 3.4,
  },
};

export function getFloor(id: FloorId): FloorTheme {
  return FLOORS[id];
}

export function isBossFloor(id: FloorId): boolean {
  return FLOORS[id].bossKind !== "none";
}

/** Floor Guardian archetype for non-boss floors (drops the Crypt Key). */
export const GUARDIAN_KIND: Record<FloorId, "warrior" | "mushroom_king" | "orc_skull" | "blue_demon" | "demon"> = {
  1: "warrior",
  2: "mushroom_king",
  3: "orc_skull",
  4: "blue_demon",
  5: "demon",
};
