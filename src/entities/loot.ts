// Physical world loot: gold coins, potions, tiered gear with rarity beams.
// Pure three.js visuals; game logic (pickup, inventory) stays in main.ts.
import * as THREE from "three";
import {
  RARITY_COLORS,
  hasBeam,
  type LootItem,
} from "../rpg/loot";

export class WorldLoot {
  readonly item: LootItem;
  readonly group: THREE.Group;
  private readonly beam: THREE.Mesh | null = null;
  private readonly spinner: THREE.Object3D;
  private readonly baseY: number;
  private readonly phase: number;

  constructor(scene: THREE.Scene, item: LootItem, position: THREE.Vector3) {
    this.item = item;
    this.group = new THREE.Group();
    this.group.position.copy(position);
    this.group.name = `loot_${item.kind}`;
    this.spinner = new THREE.Group();
    this.baseY = 0.35;
    this.phase = Math.random() * Math.PI * 2;

    if (item.kind === "gold") {
      const coin = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.24, 0.07, 18),
        new THREE.MeshStandardMaterial({
          color: 0xffd24a,
          emissive: 0x8a5a00,
          metalness: 0.9,
          roughness: 0.25,
        })
      );
      coin.rotation.x = Math.PI / 2;
      coin.castShadow = true;
      this.spinner.add(coin);
    } else if (item.kind === "potion_hp" || item.kind === "potion_mp") {
      const isHp = item.kind === "potion_hp";
      const liquid = new THREE.Mesh(
        new THREE.SphereGeometry(0.17, 14, 12),
        new THREE.MeshStandardMaterial({
          color: isHp ? 0xff3b30 : 0x3b8cff,
          emissive: isHp ? 0x7a0e08 : 0x0e3a7a,
          roughness: 0.15,
          metalness: 0.1,
        })
      );
      liquid.castShadow = true;
      const cork = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, 0.12, 8),
        new THREE.MeshStandardMaterial({ color: 0x9a6b3f, roughness: 0.9 })
      );
      cork.position.y = 0.19;
      this.spinner.add(liquid, cork);
    } else if (item.kind === "key") {
      // Crypt Key - glowing gold key with ring + shaft + teeth
      const gold = new THREE.MeshStandardMaterial({
        color: 0xffd24a,
        emissive: 0x8a5a00,
        metalness: 0.9,
        roughness: 0.2,
      });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.045, 10, 18), gold);
      ring.position.y = 0.18;
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.34, 8), gold);
      shaft.position.y = -0.08;
      const tooth1 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 0.05), gold);
      tooth1.position.set(0.07, -0.24, 0);
      const tooth2 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.05, 0.05), gold);
      tooth2.position.set(0.06, -0.15, 0);
      const key = new THREE.Group();
      key.add(ring, shaft, tooth1, tooth2);
      key.castShadow = true;
      key.traverse((n) => { if ((n as THREE.Mesh).isMesh) (n as THREE.Mesh).castShadow = true; });
      this.spinner.add(key);
    } else {
      // gear - glowing octahedral gem tinted by rarity
      const color = RARITY_COLORS[item.rarity];
      const gem = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.28, 0),
        new THREE.MeshStandardMaterial({
          color,
          emissive: color,
          emissiveIntensity: 0.55,
          roughness: 0.3,
          metalness: 0.2,
        })
      );
      gem.castShadow = true;
      this.spinner.add(gem);
    }

    this.spinner.position.y = this.baseY;
    this.group.add(this.spinner);

    if (item.kind === "key" || item.kind === "weapon" || item.kind === "armor") {
      if (hasBeam(item.rarity)) {
        const beam = new THREE.Mesh(
          new THREE.CylinderGeometry(0.16, 0.34, 2.7, 10, 1, true),
          new THREE.MeshBasicMaterial({
            color: RARITY_COLORS[item.rarity],
            transparent: true,
            opacity: 0.16,
            side: THREE.DoubleSide,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          })
        );
        beam.position.y = 1.35;
        this.beam = beam;
        this.group.add(beam);
      }
    }

    scene.add(this.group);
  }

  update(dt: number, time: number): void {
    this.spinner.rotation.y += dt * 1.8;
    this.spinner.position.y = this.baseY + Math.sin(time * 2.4 + this.phase) * 0.09;
    if (this.beam) {
      (this.beam.material as THREE.MeshBasicMaterial).opacity = 0.13 + 0.05 * Math.sin(time * 3 + this.phase);
    }
  }

  dispose(): void {
    this.group.traverse((node) => {
      const mesh = node as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.geometry.dispose();
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const m of mats) m?.dispose();
      }
    });
    this.group.parent?.remove(this.group);
  }
}
