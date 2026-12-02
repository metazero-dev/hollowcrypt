import * as THREE from "three";

export interface Vec3State {
  x: number;
  y: number;
  z: number;
}

export interface EnemyStateSnapshot {
  id: string;
  kind: string;
  hp: number;
  maxHp: number;
  alive: boolean;
  pos: Vec3State;
  distanceToPlayer: number;
}

export interface LootStateSnapshot {
  id: string;
  kind: string;
  name: string;
  rarity?: string;
  pos: Vec3State;
  distanceToPlayer: number;
}

export interface RenderStatsSnapshot {
  drawCalls: number;
  triangles: number;
  geometries: number;
  textures: number;
}

export interface SpatialAuditEntry {
  name: string;
  type: string;
  count: number;
  minY: number;
  maxY: number;
  height: number;
}

export type CameraPreset = "follow" | "low_ground" | "top_down" | "closeup";

export interface GameStateSnapshot {
  ready: boolean;
  mode: "boot" | "title" | "playing" | "paused" | "victory" | "gameover";
  floor: number;
  fps: number;
  elapsedSec: number;
  renderStats?: RenderStatsSnapshot;
  player: {
    className: string;
    level: number;
    xp: number;
    xpNext?: number;
    statPoints?: number;
    hp: number;
    maxHp: number;
    mp: number;
    maxMp: number;
    gold: number;
    potionsHp?: number;
    potionsMp?: number;
    weapon?: string | null;
    armor?: string | null;
    stats?: { str: number; int: number; dex: number; vit: number };
    pos: Vec3State;
    yaw: number;
    anim: string;
  };
  enemies: EnemyStateSnapshot[];
  loot: LootStateSnapshot[];
  ui: {
    openPanels: string[];
    zoneBanner: string | null;
  };
  errors: string[];
}

export interface PropStateSnapshot {
  kind: string;
  pos: Vec3State;
  used: boolean;
}

export interface HollowcryptDebugAPI {
  getProps?: () => PropStateSnapshot[];
  grantStatPoints?: (n: number) => void;
  equipFirst?: (slot: "weapon" | "armor") => void;
  getState: () => GameStateSnapshot;
  spatialAudit?: () => SpatialAuditEntry[];
  setCameraPreset?: (preset: CameraPreset) => void;
  warpToFloor?: (floor: number) => void;
  warpTo?: (x: number, z: number) => void;
  getDungeonState?: () => {
    rooms: { id: number; type: string; x: number; z: number; w: number; h: number }[];
    spawn: { x: number; z: number };
    stairs: { x: number; z: number };
  };
  setCamera?: (pos: Vec3State, lookAt: Vec3State) => void;
  resetCamera?: () => void;
  spawnEnemy?: (kind: string, offsetX?: number, offsetZ?: number) => void;
  healPlayer?: () => void;
  damagePlayer?: (amount: number) => void;
  triggerAction?: (action: string) => void;
}

declare global {
  interface Window {
    __HOLLOWCRYPT__?: HollowcryptDebugAPI;
  }
}

export function installDebugHook(api: HollowcryptDebugAPI): void {
  window.__HOLLOWCRYPT__ = api;
}

const auditBox = new THREE.Box3();
const instMatrix = new THREE.Matrix4();
const instBox = new THREE.Box3();

/**
 * Summarize world-space vertical bounds (minY/maxY) of visible scene objects
 * so automated playtests can mathematically detect floating walls or sunk actors.
 */
export function computeSpatialAudit(scene: THREE.Scene): SpatialAuditEntry[] {
  scene.updateMatrixWorld(true);
  const grouped = new Map<string, { type: string; count: number; minY: number; maxY: number }>();

  const record = (name: string, type: string, minY: number, maxY: number, count = 1) => {
    if (!Number.isFinite(minY) || !Number.isFinite(maxY)) return;
    const prev = grouped.get(name);
    if (!prev) {
      grouped.set(name, { type, count, minY, maxY });
    } else {
      prev.count += count;
      if (minY < prev.minY) prev.minY = minY;
      if (maxY > prev.maxY) prev.maxY = maxY;
    }
  };

  scene.traverse((obj) => {
    if (!obj.visible) return;
    if (obj instanceof THREE.InstancedMesh) {
      obj.geometry.computeBoundingBox();
      const base = obj.geometry.boundingBox;
      if (!base) return;
      let minY = Infinity;
      let maxY = -Infinity;
      const sampleStep = Math.max(1, Math.floor(obj.count / 64));
      for (let i = 0; i < obj.count; i += sampleStep) {
        obj.getMatrixAt(i, instMatrix);
        instBox.copy(base).applyMatrix4(instMatrix).applyMatrix4(obj.matrixWorld);
        if (instBox.min.y < minY) minY = instBox.min.y;
        if (instBox.max.y > maxY) maxY = instBox.max.y;
      }
      const label = obj.name || obj.geometry.name || `InstancedMesh(${obj.count})`;
      record(label, "InstancedMesh", minY, maxY, obj.count);
    } else if (obj instanceof THREE.SkinnedMesh) {
      auditBox.setFromObject(obj);
      const label = obj.parent?.name || obj.name || "SkinnedMesh";
      record(label, "SkinnedMesh", auditBox.min.y, auditBox.max.y, 1);
    } else if (obj instanceof THREE.Mesh) {
      // Skip child meshes already covered under a named parent group except top-level props
      auditBox.setFromObject(obj);
      const label = obj.name || obj.parent?.name || "Mesh";
      record(label, "Mesh", auditBox.min.y, auditBox.max.y, 1);
    }
  });

  return [...grouped.entries()]
    .slice(0, 30)
    .map(([name, v]) => ({
      name,
      type: v.type,
      count: v.count,
      minY: Number(v.minY.toFixed(2)),
      maxY: Number(v.maxY.toFixed(2)),
      height: Number((v.maxY - v.minY).toFixed(2)),
    }));
}
