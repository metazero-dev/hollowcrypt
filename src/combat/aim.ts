// Zero-GC cursor aim raycaster & flat proxy-cylinder enemy picking (NO SkinnedMesh raycasts).
// Projects mouse NDC onto the combat plane (y = 0.75) and checks analytic ray-vs-sphere/cylinder
// volumes around enemies and the boss, displaying a crisp ground lock-on reticle.
import * as THREE from "three";

export interface AimTarget {
  id: string;
  pos: THREE.Vector3;
  radius: number;
  height: number;
  alive: boolean;
}

export class CursorAim {
  readonly groundPoint = new THREE.Vector3();
  hasPointer = false;
  hoveredTarget: AimTarget | null = null;

  private readonly ndc = new THREE.Vector2();
  private readonly raycaster = new THREE.Raycaster();
  private readonly aimPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.75);
  private readonly _toCenter = new THREE.Vector3();
  private readonly _closest = new THREE.Vector3();

  private readonly ringMesh: THREE.Mesh;
  private readonly ringMat: THREE.MeshBasicMaterial;
  private readonly lockMesh: THREE.Mesh;
  private readonly lockMat: THREE.MeshBasicMaterial;
  private readonly dotMesh: THREE.Mesh;
  private readonly dotMat: THREE.MeshBasicMaterial;

  constructor(scene: THREE.Scene) {
    const ringGeo = new THREE.RingGeometry(0.62, 0.76, 36);
    this.ringMat = new THREE.MeshBasicMaterial({
      color: 0xff5a3c,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.ringMesh = new THREE.Mesh(ringGeo, this.ringMat);
    this.ringMesh.rotation.x = -Math.PI / 2;
    this.ringMesh.position.y = 0.05;
    this.ringMesh.visible = false;
    this.ringMesh.name = "aim_target_ring";
    scene.add(this.ringMesh);

    const lockGeo = new THREE.RingGeometry(0.76, 0.92, 36);
    this.lockMat = new THREE.MeshBasicMaterial({
      color: 0xffd24a,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.lockMesh = new THREE.Mesh(lockGeo, this.lockMat);
    this.lockMesh.rotation.x = -Math.PI / 2;
    this.lockMesh.position.y = 0.06;
    this.lockMesh.visible = false;
    this.lockMesh.name = "aim_lock_ring";
    scene.add(this.lockMesh);

    const dotGeo = new THREE.RingGeometry(0.18, 0.28, 24);
    this.dotMat = new THREE.MeshBasicMaterial({
      color: 0xf0d9a8,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.dotMesh = new THREE.Mesh(dotGeo, this.dotMat);
    this.dotMesh.rotation.x = -Math.PI / 2;
    this.dotMesh.position.y = 0.04;
    this.dotMesh.visible = false;
    this.dotMesh.name = "aim_cursor_reticle";
    scene.add(this.dotMesh);
  }

  setPointer(clientX: number, clientY: number, width: number, height: number): void {
    this.ndc.set((clientX / Math.max(1, width)) * 2 - 1, -(clientY / Math.max(1, height)) * 2 + 1);
    this.hasPointer = true;
  }

  clearPointer(): void {
    this.hasPointer = false;
    this.hoveredTarget = null;
    this.ringMesh.visible = false;
    this.dotMesh.visible = false;
  }

  /**
   * Update ground aim point & analytic proxy target pick in O(N) with zero allocations.
   */
  update(camera: THREE.Camera, targets: AimTarget[], time: number, lockedTarget: AimTarget | null = null): void {
    if (lockedTarget && lockedTarget.alive) {
      const lpulse = 1 + Math.sin(time * 5.5) * 0.07;
      this.lockMesh.position.set(lockedTarget.pos.x, 0.065, lockedTarget.pos.z);
      this.lockMesh.scale.setScalar(Math.max(0.95, lockedTarget.radius * 1.45) * lpulse);
      this.lockMesh.rotation.z = -time * 1.1;
      this.lockMesh.visible = true;
    } else {
      this.lockMesh.visible = false;
    }

    if (!this.hasPointer) {
      this.hoveredTarget = null;
      this.ringMesh.visible = false;
      this.dotMesh.visible = false;
      return;
    }

    this.raycaster.setFromCamera(this.ndc, camera);
    const ray = this.raycaster.ray;
    const hitGround = ray.intersectPlane(this.aimPlane, this.groundPoint) !== null;

    // Analytic ray-vs-bounding-sphere pick on invisible proxy volumes (zero SkinnedMesh raycasts)
    let best: AimTarget | null = null;
    let bestRayT = Infinity;

    for (let i = 0; i < targets.length; i++) {
      const t = targets[i];
      if (!t.alive) continue;
      const cy = t.pos.y + t.height * 0.5;
      const pickR = Math.max(t.radius, t.height * 0.42);
      this._toCenter.set(t.pos.x - ray.origin.x, cy - ray.origin.y, t.pos.z - ray.origin.z);
      const proj = this._toCenter.dot(ray.direction);
      if (proj < 0) continue;
      this._closest.copy(ray.origin).addScaledVector(ray.direction, proj);
      const dx = this._closest.x - t.pos.x;
      const dy = this._closest.y - cy;
      const dz = this._closest.z - t.pos.z;
      if (dx * dx + dy * dy + dz * dz <= pickR * pickR && proj < bestRayT) {
        bestRayT = proj;
        best = t;
      }
    }

    this.hoveredTarget = best;

    if (best) {
      const pulse = 1 + Math.sin(time * 7) * 0.08;
      this.ringMesh.position.set(best.pos.x, 0.06, best.pos.z);
      this.ringMesh.scale.setScalar(Math.max(0.85, best.radius * 1.35) * pulse);
      this.ringMesh.rotation.z = time * 1.4;
      this.ringMesh.visible = true;
      this.dotMesh.visible = false;
    } else if (hitGround) {
      this.ringMesh.visible = false;
      this.dotMesh.position.set(this.groundPoint.x, 0.04, this.groundPoint.z);
      this.dotMesh.rotation.z = -time * 0.8;
      this.dotMesh.visible = true;
    } else {
      this.ringMesh.visible = false;
      this.dotMesh.visible = false;
    }
  }

  dispose(): void {
    this.ringMesh.removeFromParent();
    this.ringMesh.geometry.dispose();
    this.ringMat.dispose();
    this.lockMesh.removeFromParent();
    this.lockMesh.geometry.dispose();
    this.lockMat.dispose();
    this.dotMesh.removeFromParent();
    this.dotMesh.geometry.dispose();
    this.dotMat.dispose();
  }
}
