import * as THREE from "three";
import { plain } from "../ui3d/materials.ts";
import { box, site } from "./shapes.ts";

const COATS = [0x2f4a6d, 0x7a2e2e, 0x3f5f43, 0x6d5a7a, 0xb0773a, 0x454545, 0x2a7a80];
const SKINS = [0xf1c7a3, 0xc68e62, 0x8d5a3b, 0x5c3a27, 0xe2ac84];

type Person = {
  readonly body: THREE.Group;
  readonly legs: readonly [THREE.Mesh, THREE.Mesh];
};

/** A figure about a sixth of a house high, with legs that swing from the hip. */
const person = (n: number): Person => {
  const coat = plain(COATS[n % COATS.length] ?? 0x333333, 0.9);
  const trousers = plain(0x23262b, 0.9);
  const leg = (x: number): THREE.Mesh => {
    const mesh = box([0.035, 0.11, 0.035], trousers, x, 0, 0.11);
    mesh.geometry.translate(0, -0.055, 0);
    return mesh;
  };
  const legs = [leg(-0.025), leg(0.025)] as const;
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.042, 10, 8),
    plain(SKINS[n % SKINS.length] ?? 0xf1c7a3, 0.8)
  );
  head.position.y = 0.29;
  const body = new THREE.Group();
  body.add(box([0.1, 0.14, 0.06], coat, 0, 0, 0.18), head, ...legs);
  body.scale.setScalar(1.25);
  return { body, legs };
};

const stride = ({ legs }: Person, phase: number): void => {
  const swing = Math.sin(phase) * 0.6;
  legs[0].rotation.x = swing;
  legs[1].rotation.x = -swing;
};

/** A point on the square pavement around a block, `along` running 0 to 4. */
const pavement = (along: number): readonly [x: number, z: number, heading: number] => {
  const side = Math.floor(along) % 4;
  const t = (along % 1) * 2.5 - 1.25;
  const edge = 1.25;
  const sides = [
    [t, edge, Math.PI / 2],
    [edge, -t, Math.PI],
    [-t, -edge, -Math.PI / 2],
    [-edge, t, 0],
  ] as const;
  return sides[side] ?? sides[0];
};

export type Crowd = {
  readonly group: THREE.Group;
  /** Moves everyone to where they are at this time, in seconds. */
  readonly walk: (seconds: number) => void;
  /** Queues stand only outside branches that are still open. */
  readonly open: (flags: readonly boolean[]) => void;
};

export const crowd = (branches: number): Crowd => {
  const walkers = Array.from({ length: branches * 3 }, (_, n) => person(n * 3 + 1));
  const queues = Array.from({ length: branches }, (_, b) =>
    Array.from({ length: 3 }, (_, place) => {
      const [x, z] = site(b);
      const waiting = person(b + place * 5);
      waiting.body.position.set(x + 0.08 * (place % 2), 0.04, z + 0.46 + place * 0.19);
      waiting.body.rotation.y = Math.PI;
      return waiting.body;
    })
  );
  const group = new THREE.Group();
  group.add(...walkers.map((w) => w.body), ...queues.flat());
  const walk = (seconds: number): void => {
    walkers.map((walker, n) => {
      const [bx, bz] = site(n % branches);
      const pace = 0.09 + (n % 5) * 0.012;
      const [x, z, heading] = pavement((seconds * pace + n * 1.37) % 4);
      walker.body.position.set(bx + x, 0.04, bz + z);
      walker.body.rotation.y = heading;
      return stride(walker, seconds * 7 + n);
    });
  };
  const open = (flags: readonly boolean[]): void => {
    queues.map((queue, b) => queue.map((body) => Object.assign(body, { visible: flags[b] })));
  };
  walk(0);
  return { group, walk, open };
};
