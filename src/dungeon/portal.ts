// Exit portal / stairs unlock visual.
// A glowing ring + beam + light at the stairs position. Locked (dim red) until
// the floor Crypt Key is collected, then bright + pulsing in the floor's portal color.
import * as THREE from "three";

export interface Portal {
  group: THREE.Group;
  locked: boolean;
  color: number;
  setLocked(locked: boolean): void;
  update(time: number): void;
  dispose(): void;
}

export function createPortal(scene: THREE.Scene, position: THREE.Vector3, color = 0x7cf0c8): Portal {
  const group = new THREE.Group();
  group.name = "exit_portal";
  group.position.copy(position);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.15, 0.16, 12, 40),
    new THREE.MeshStandardMaterial({
      color: 0x333333,
      emissive: 0x331111,
      emissiveIntensity: 0.8,
      metalness: 0.7,
      roughness: 0.35,
    })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.18;
  group.add(ring);

  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.85, 1.1, 3.4, 16, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0x331111,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  beam.position.y = 1.7;
  group.add(beam);

  const light = new THREE.PointLight(0x331111, 8, 9, 1.8);
  light.position.set(0, 1.3, 0);
  group.add(light);

  scene.add(group);

  const portal: Portal = {
    group,
    locked: true,
    color,
    setLocked(locked: boolean) {
      portal.locked = locked;
      const ringMat = ring.material as THREE.MeshStandardMaterial;
      const beamMat = beam.material as THREE.MeshBasicMaterial;
      if (locked) {
        ringMat.emissive = new THREE.Color(0x331111);
        ringMat.emissiveIntensity = 0.7;
        ringMat.color = new THREE.Color(0x333333);
        beamMat.color = new THREE.Color(0x331111);
        beamMat.opacity = 0.12;
        light.color = new THREE.Color(0xff3b2a);
        light.intensity = 5;
      } else {
        ringMat.emissive = new THREE.Color(color);
        ringMat.emissiveIntensity = 1.5;
        ringMat.color = new THREE.Color(0x1a2a24);
        beamMat.color = new THREE.Color(color);
        beamMat.opacity = 0.28;
        light.color = new THREE.Color(color);
        light.intensity = 16;
      }
    },
    update(time: number) {
      if (portal.locked) {
        ring.rotation.z = Math.sin(time * 0.6) * 0.06;
        light.intensity = 4.5 + Math.sin(time * 2.0) * 1.5;
        return;
      }
      const pulse = 0.5 + 0.5 * Math.sin(time * 3.2);
      const ringMat = ring.material as THREE.MeshStandardMaterial;
      ringMat.emissiveIntensity = 1.2 + pulse * 0.9;
      beam.scale.set(1 + pulse * 0.12, 1, 1 + pulse * 0.12);
      (beam.material as THREE.MeshBasicMaterial).opacity = 0.2 + pulse * 0.18;
      light.intensity = 13 + pulse * 7;
      ring.rotation.z = time * 0.6;
    },
    dispose() {
      scene.remove(group);
      ring.geometry.dispose();
      (ring.material as THREE.Material).dispose();
      beam.geometry.dispose();
      (beam.material as THREE.Material).dispose();
      light.dispose();
    },
  };

  // Initial locked state.
  portal.setLocked(true);
  return portal;
}
