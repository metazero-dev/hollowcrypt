// Interconnected multi-room dungeon + 4-room refuge town generator (pure logic - no three.js, no Rapier).
// Produces a 4-room connected town quarter (on town floors) + 9–12 sprawling crypt chambers on KayKit's 4.0 m grid.

export const TILE = 4;
export const GRID = 44; // 176 m x 176 m sprawling dungeon floor

export type RoomType =
  | "start"
  | "town_tavern"
  | "town_market"
  | "town_barracks"
  | "combat"
  | "treasure"
  | "stairs";

export function isTownRoom(type: RoomType): boolean {
  return type === "start" || type === "town_tavern" || type === "town_market" || type === "town_barracks";
}

export interface RoomDef {
  id: number;
  type: RoomType;
  x: number; // tile coords (top-left, north-west)
  z: number;
  w: number; // tile dims
  h: number;
}

export interface CorridorDef {
  x: number;
  z: number;
  w: number;
  h: number;
}

export interface DungeonPlan {
  seed: number;
  gridW: number;
  gridH: number;
  rooms: RoomDef[];
  corridors: CorridorDef[];
  walkable: boolean[][]; // [z][x]
  spawn: { x: number; z: number }; // tile coords
  stairs: { x: number; z: number }; // tile coords
}

export interface DungeonValidation {
  ok: boolean;
  errors: string[];
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rectsOverlap(
  a: { x: number; z: number; w: number; h: number },
  b: { x: number; z: number; w: number; h: number },
  margin = 0
): boolean {
  return (
    a.x - margin < b.x + b.w &&
    a.x + a.w + margin > b.x &&
    a.z - margin < b.z + b.h &&
    a.z + a.h + margin > b.z
  );
}

function roomCenterTile(r: RoomDef): { x: number; z: number } {
  return { x: r.x + Math.floor(r.w / 2), z: r.z + Math.floor(r.h / 2) };
}

function distSq(a: RoomDef, b: RoomDef): number {
  const ca = roomCenterTile(a);
  const cb = roomCenterTile(b);
  return (ca.x - cb.x) ** 2 + (ca.z - cb.z) ** 2;
}

export function generateDungeon(seed = 1337, townStart = false): DungeonPlan {
  const rng = mulberry32(seed);
  const gridW = GRID;
  const gridH = GRID;
  const margin = 2;
  const rooms: RoomDef[] = [];
  const corridors: CorridorDef[] = [];

  // ---- Start Sanctuary ----
  // On Town Floors (1 & 4): a 4-room interconnected underground settlement in the south-west quarter:
  //   0: start (Town Square / Eternal Hearth, 4x4)
  //   1: town_tavern (The Amber Flagon Tavern & Quarters, 4x3, West of Square)
  //   2: town_market (Vaelen's Bazaar & Orin's Smithy, 4x3, North of Square)
  //   3: town_barracks (Watch Gatehouse & Bounty Board, 4x3, East of Square -> exits to dungeon)
  let dungeonRootIdx = 0;
  if (townStart) {
    const sqX = 7;
    const sqZ = gridH - 9; // 35
    rooms.push({ id: 0, type: "start", x: sqX, z: sqZ, w: 4, h: 4 });
    rooms.push({ id: 1, type: "town_tavern", x: sqX - 5, z: sqZ + 1, w: 4, h: 3 });
    rooms.push({ id: 2, type: "town_market", x: sqX, z: sqZ - 4, w: 4, h: 3 });
    rooms.push({ id: 3, type: "town_barracks", x: sqX + 5, z: sqZ + 1, w: 4, h: 3 });
    dungeonRootIdx = 3;
  } else {
    const startX = margin + Math.floor(rng() * 3);
    const startZ = gridH - margin - 4 - Math.floor(rng() * 3);
    rooms.push({ id: 0, type: "start", x: startX, z: startZ, w: 4, h: 4 });
  }

  // ---- Descent / Boss Arena Room (north-east quadrant, spacious 5x5) ----
  const stairsW = 5;
  const stairsH = 5;
  let stairsRoom: RoomDef | null = null;
  for (let attempt = 0; attempt < 200 && !stairsRoom; attempt++) {
    const x = gridW - margin - stairsW - Math.floor(rng() * 4);
    const z = margin + Math.floor(rng() * 4);
    const rect = { x, z, w: stairsW, h: stairsH };
    if (rooms.every((r) => !rectsOverlap(rect, r, 1))) {
      stairsRoom = { id: rooms.length, type: "stairs", x, z, w: stairsW, h: stairsH };
    }
  }
  if (!stairsRoom) throw new Error("generateDungeon: failed to place stairs room");

  // ---- 9–11 sprawling Dungeon Chambers (combat + treasure) across the 44x44 crypt ----
  const targetChambers = 9 + Math.floor(rng() * 3); // 9..11
  const chamberTypes: RoomType[] = [
    "combat",
    "combat",
    "treasure",
    "combat",
    "combat",
    "treasure",
    "combat",
    "combat",
    "treasure",
    "combat",
    "combat",
  ];
  const townZone = townStart ? { x: 1, z: gridH - 15, w: 17, h: 14 } : null;
  const allOccupied = () => (stairsRoom ? [...rooms, stairsRoom] : rooms);

  for (let i = 0; i < targetChambers; i++) {
    const w = 3 + Math.floor(rng() * 3); // 3..5
    const h = 3 + Math.floor(rng() * 2); // 3..4
    let placed = false;
    for (let attempt = 0; attempt < 500 && !placed; attempt++) {
      const x = margin + Math.floor(rng() * (gridW - 2 * margin - w + 1));
      const z = margin + Math.floor(rng() * (gridH - 2 * margin - h + 1));
      const rect = { x, z, w, h };
      if (townZone && rectsOverlap(rect, townZone, 0)) continue;
      if (allOccupied().every((r) => !rectsOverlap(rect, r, 1))) {
        rooms.push({ id: rooms.length, type: chamberTypes[i % chamberTypes.length], x, z, w, h });
        placed = true;
      }
    }
  }

  rooms.push(stairsRoom);
  rooms.forEach((r, i) => (r.id = i));

  // ---- Connect Town wings cleanly with short straight archways ----
  const edges: [number, number][] = [];
  if (townStart) {
    // Town Square (0) -> Tavern (1), Market (2), Watch Gatehouse (3)
    const sq = rooms[0];
    const tav = rooms[1];
    const mkt = rooms[2];
    const bar = rooms[3];
    // West archway (Square <-> Tavern)
    corridors.push({ x: tav.x + tav.w, z: sq.z + 2, w: sq.x - (tav.x + tav.w) + 1, h: 1 });
    // North archway (Square <-> Market)
    corridors.push({ x: sq.x + 2, z: mkt.z + mkt.h, w: 1, h: sq.z - (mkt.z + mkt.h) + 1 });
    // East archway (Square <-> Watch Gatehouse)
    corridors.push({ x: sq.x + sq.w - 1, z: sq.z + 2, w: bar.x - (sq.x + sq.w) + 2, h: 1 });
  }

  // ---- Connect Dungeon Rooms via Prim's MST rooted at dungeonRootIdx + 3 loop corridors ----
  const dungeonIndices: number[] = [];
  for (let i = 0; i < rooms.length; i++) {
    if (i === dungeonRootIdx || !isTownRoom(rooms[i].type)) {
      dungeonIndices.push(i);
    }
  }
  const connected = new Set<number>([dungeonRootIdx]);
  while (connected.size < dungeonIndices.length) {
    let bestU = -1;
    let bestV = -1;
    let bestD = Infinity;
    for (const u of connected) {
      for (const v of dungeonIndices) {
        if (connected.has(v)) continue;
        const d = distSq(rooms[u], rooms[v]);
        if (d < bestD) {
          bestD = d;
          bestU = u;
          bestV = v;
        }
      }
    }
    if (bestV < 0) break;
    connected.add(bestV);
    edges.push([bestU, bestV]);
  }

  // Add up to 3 short extra loop corridors among dungeon chambers (never breaching inner town rooms)
  const edgeKey = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`);
  const edgeSet = new Set(edges.map(([a, b]) => edgeKey(a, b)));
  const candidates: Array<{ a: number; b: number; d: number }> = [];
  const loopPool = dungeonIndices.filter((idx) => idx !== dungeonRootIdx);
  for (let ii = 0; ii < loopPool.length; ii++) {
    for (let jj = ii + 1; jj < loopPool.length; jj++) {
      const a = loopPool[ii];
      const b = loopPool[jj];
      if (!edgeSet.has(edgeKey(a, b))) {
        candidates.push({ a, b, d: distSq(rooms[a], rooms[b]) });
      }
    }
  }
  candidates.sort((x, y) => x.d - y.d);
  for (const c of candidates.slice(0, 3)) {
    edges.push([c.a, c.b]);
  }

  const carveCorridor = (uIdx: number, vIdx: number) => {
    const a = roomCenterTile(rooms[uIdx]);
    const b = roomCenterTile(rooms[vIdx]);
    const horizFirst = rng() < 0.5;
    if (horizFirst) {
      corridors.push({ x: Math.min(a.x, b.x), z: a.z, w: Math.abs(b.x - a.x) + 1, h: 1 });
      corridors.push({ x: b.x, z: Math.min(a.z, b.z), w: 1, h: Math.abs(b.z - a.z) + 1 });
    } else {
      corridors.push({ x: a.x, z: Math.min(a.z, b.z), w: 1, h: Math.abs(b.z - a.z) + 1 });
      corridors.push({ x: Math.min(a.x, b.x), z: b.z, w: Math.abs(b.x - a.x) + 1, h: 1 });
    }
  };
  for (const [u, v] of edges) carveCorridor(u, v);

  // ---- Walkable grid ----
  const walkable: boolean[][] = Array.from({ length: gridH }, () => new Array(gridW).fill(false));
  const mark = (x: number, z: number) => {
    if (x >= 0 && z >= 0 && x < gridW && z < gridH) walkable[z][x] = true;
  };
  for (const r of rooms) {
    for (let dz = 0; dz < r.h; dz++) for (let dx = 0; dx < r.w; dx++) mark(r.x + dx, r.z + dz);
  }
  for (const c of corridors) {
    for (let dz = 0; dz < c.h; dz++) for (let dx = 0; dx < c.w; dx++) mark(c.x + dx, c.z + dz);
  }

  const spawn = roomCenterTile(rooms[0]);
  const stairs = roomCenterTile(stairsRoom);

  return { seed, gridW, gridH, rooms, corridors, walkable, spawn, stairs };
}

export function validateDungeon(plan: DungeonPlan): DungeonValidation {
  const errors: string[] = [];
  const { rooms } = plan;

  const start = rooms.filter((r) => r.type === "start");
  const stairs = rooms.filter((r) => r.type === "stairs");
  const chambers = rooms.filter((r) => r.type === "combat" || r.type === "treasure");

  if (start.length !== 1) errors.push(`expected 1 start room, got ${start.length}`);
  if (stairs.length !== 1) errors.push(`expected 1 stairs room, got ${stairs.length}`);
  if (chambers.length < 7 || chambers.length > 14)
    errors.push(`expected 7-14 chambers, got ${chambers.length}`);

  for (const r of rooms) {
    if (r.x < 0 || r.z < 0 || r.x + r.w > plan.gridW || r.z + r.h > plan.gridH) {
      errors.push(`room ${r.id} (${r.type}) out of bounds`);
    }
  }
  for (let i = 0; i < rooms.length; i++) {
    for (let j = i + 1; j < rooms.length; j++) {
      if (rectsOverlap(rooms[i], rooms[j], 0)) errors.push(`rooms ${i} and ${j} overlap`);
    }
  }

  const inRect = (pt: { x: number; z: number }, r: RoomDef) =>
    pt.x >= r.x && pt.x < r.x + r.w && pt.z >= r.z && pt.z < r.z + r.h;
  if (start[0] && !inRect(plan.spawn, start[0])) errors.push("spawn outside start room");
  if (stairs[0] && !inRect(plan.stairs, stairs[0])) errors.push("stairs outside stairs room");
  if (!plan.walkable[plan.spawn.z]?.[plan.spawn.x]) errors.push("spawn not walkable");
  if (!plan.walkable[plan.stairs.z]?.[plan.stairs.x]) errors.push("stairs not walkable");

  // BFS reachability from spawn to stairs
  const seen = new Set<string>();
  const q: Array<{ x: number; z: number }> = [plan.spawn];
  seen.add(`${plan.spawn.x},${plan.spawn.z}`);
  let reached = false;
  while (q.length > 0) {
    const cur = q.shift()!;
    if (cur.x === plan.stairs.x && cur.z === plan.stairs.z) {
      reached = true;
      break;
    }
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx;
      const nz = cur.z + dz;
      const key = `${nx},${nz}`;
      if (!seen.has(key) && plan.walkable[nz]?.[nx]) {
        seen.add(key);
        q.push({ x: nx, z: nz });
      }
    }
  }
  if (!reached) errors.push("stairs unreachable from spawn");

  return { ok: errors.length === 0, errors };
}

export function tileToWorld(plan: DungeonPlan, tx: number, tz: number): { x: number; z: number } {
  return {
    x: (tx - plan.gridW / 2 + 0.5) * TILE,
    z: (tz - plan.gridH / 2 + 0.5) * TILE,
  };
}

export function worldToTile(plan: DungeonPlan, wx: number, wz: number): { x: number; z: number } | null {
  const tx = Math.floor(wx / TILE + plan.gridW / 2);
  const tz = Math.floor(wz / TILE + plan.gridH / 2);
  if (tx < 0 || tz < 0 || tx >= plan.gridW || tz >= plan.gridH) return null;
  return { x: tx, z: tz };
}
