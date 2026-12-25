import * as THREE from 'three';
import { YOU, skin } from '../../core/shadows';
import { flat } from '../../engine/ink';
import type { Kit } from '../../engine/kit';

const SIZE = 3.5, WALL = 4.1, HIGH = 0.4;
/** For whoever has found every secret: one block, three walls, and on each wall the block squashed flat, which is what a shadow is. */
export function block(kit: Kit) {
  const all = new THREE.Group(), { plate } = kit; all.position.y = HIGH; kit.scene.add(all);
  const { position, normal } = skin(YOU()), g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  const body = kit.mesh(g, kit.ink({ color: plate.accent, density: 7 }), all);
  const wall = new THREE.BoxGeometry(2 * WALL, 2 * WALL, 0.16), pale = kit.ink({ color: plate.ink, line: '#b9aed0', density: 3 }), dark = flat(plate.paper); dark.side = THREE.DoubleSide;
  // Which way each wall looks: along z it shows O, along x it shows Y, along y it shows U.
  const casts = ([2, 0, 1] as const).map((axis) => {
    const w = kit.mesh(wall, pale, all); w.castShadow = false; w.receiveShadow = false; w.position.setComponent(axis, -WALL - 0.1); if (axis === 0) w.rotation.y = Math.PI / 2; if (axis === 1) w.rotation.x = -Math.PI / 2;
    const s = new THREE.Mesh(g, dark); s.matrixAutoUpdate = false; s.frustumCulled = false; all.add(s);
    const thin = new THREE.Vector3(1, 1, 1).setComponent(axis, 0.004), press = new THREE.Matrix4().makeScale(thin.x, thin.y, thin.z).setPosition(new THREE.Vector3().setComponent(axis, -WALL + 0.02));
    return { s, press };
  });
  const rest = new THREE.Quaternion(), turn = new THREE.Quaternion(), about = new THREE.Vector3(); body.scale.setScalar(SIZE);
  body.quaternion.setFromEuler(new THREE.Euler(0.7, 0.9, 0.35));
  let still = false, told = false;
  const self = {
    get still() { return still; },
    hold(on: boolean) { still = on; if (!on) told = false; if (on && kit.calm) body.quaternion.copy(rest); else if (kit.calm) body.quaternion.setFromEuler(new THREE.Euler(0.7, 0.9, 0.35)); },
    /** Returns true once, when it has come to rest. */
    update(dt: number, t: number) {
      if (still) body.quaternion.rotateTowards(rest, dt * 1.1);
      else if (!kit.calm) body.quaternion.premultiply(turn.setFromAxisAngle(about.set(Math.sin(t * 0.13), 1, Math.cos(t * 0.17)).normalize(), dt * 0.45));
      body.updateMatrix(); for (const { s, press } of casts) { s.matrix.multiplyMatrices(press, body.matrix); s.matrixWorldNeedsUpdate = true; }
      if (still && !told && body.quaternion.angleTo(rest) < 0.002) { told = true; return true; } return false;
    },
  };
  kit.tap(all, () => self.hold(!still));
  return self;
}
