import * as THREE from "three";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clone as skeletonClone } from "three/examples/jsm/utils/SkeletonUtils.js";

const loader = new GLTFLoader();
const cache = new Map<string, Promise<GLTF>>();

/** Shared GLTFLoader with a URL -> Promise<GLTF> cache so heavy assets load once. */
export function loadGLTF(url: string): Promise<GLTF> {
  let p = cache.get(url);
  if (!p) {
    p = loader.loadAsync(url);
    cache.set(url, p);
    // Don't poison the cache on failure - allow a later retry.
    p.catch(() => cache.delete(url));
  }
  return p;
}

/** Clone a rigged actor via SkeletonUtils (never a raw .clone() on skinned meshes). */
export function cloneActor(gltf: GLTF): THREE.Object3D {
  const scene = skeletonClone(gltf.scene);
  scene.traverse((node) => {
    if ((node as THREE.Mesh).isMesh) {
      node.castShadow = true;
      node.receiveShadow = true;
    }
  });
  return scene;
}

export interface WeaponKeep {
  /** Child names to keep under `handslot.l` (left hand). */
  left?: string[];
  /** Child names to keep under `handslot.r` (right hand). */
  right?: string[];
}

export interface WeaponSlots {
  left?: THREE.Object3D;
  right?: THREE.Object3D;
}

/**
 * Hide every weapon variant under `handslot.l` / `handslot.r` except the chosen ones.
 * Returns the kept weapon nodes so callers can attach muzzle/tip sockets.
 */
export function pruneWeaponSlots(root: THREE.Object3D, keep: WeaponKeep): WeaponSlots {
  const out: WeaponSlots = {};
  root.traverse((node) => {
    const match = /^handslot\.?([lr])$/i.exec(node.name);
    if (!match) return;
    const side = match[1].toLowerCase() === "l" ? "left" : "right";
    const keepNames = side === "left" ? keep.left : keep.right;
    if (!keepNames) return;
    const normKeep = new Set(keepNames.map((n) => n.replace(/\./g, "").toLowerCase()));
    for (const child of [...node.children]) {
      const childNorm = child.name.replace(/\./g, "").toLowerCase();
      const keepMe = normKeep.has(childNorm) || keepNames.includes(child.name);
      child.visible = keepMe;
      child.traverse((sub) => {
        sub.visible = keepMe;
      });
      if (keepMe && !out[side]) out[side] = child;
    }
  });
  return out;
}

/**
 * Attach a named `Object3D` ("Muzzle" / weapon tip) at the top of the kept weapon's
 * bounding box, in the weapon node's local space. Call after the scene is in the graph
 * and world matrices are updated.
 */
export function attachWeaponTip(
  scene: THREE.Object3D,
  weapon: THREE.Object3D,
  name = "Muzzle"
): THREE.Object3D {
  scene.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(weapon);
  const tip = new THREE.Vector3(
    (box.min.x + box.max.x) / 2,
    box.max.y,
    (box.min.z + box.max.z) / 2
  );
  const muzzle = new THREE.Object3D();
  muzzle.name = name;
  weapon.add(muzzle);
  muzzle.position.copy(weapon.worldToLocal(tip));
  return muzzle;
}
