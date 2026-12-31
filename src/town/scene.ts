import * as THREE from "three";
import { CSS2DObject, CSS2DRenderer } from "three/addons/renderers/CSS2DRenderer.js";
import { BRAND, sign } from "../brand.ts";
import { plain } from "../ui3d/materials.ts";
import { crowd } from "./people.ts";
import { BLOCK, box, site } from "./shapes.ts";
import { lower, shutter } from "./shutters.ts";

export type TownScene = {
  /** Drives the cash vans around for one day, then settles. */
  readonly playDay: () => void;
  /** Draws the town with these branches shut. */
  readonly refresh: (closed: readonly boolean[]) => void;
};

const WALLS = [0x9c5a43, 0xb9a48a, 0x8a8f94, 0xc7b9a0, 0x7d4b3a];

const house = (x: number, z: number, n: number): THREE.Group => {
  const height = 0.35 + ((n * 7) % 5) * 0.07;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.3, 4), plain(0x45403d, 0.9));
  roof.position.set(x, height + 0.15, z);
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = true;
  const windows = box([0.3, 0.1, 0.02], plain(0x26313a, 0.2, 0.4), x, z + 0.3, height * 0.55);
  const group = new THREE.Group();
  group.add(
    box([0.58, height, 0.58], plain(WALLS[n % WALLS.length] ?? 0x999999, 0.9), x, z),
    roof,
    windows
  );
  return group;
};

const shopSign = (x: number, z: number): THREE.Mesh => {
  const board = sign(BRAND.name.toUpperCase(), 0.78, 0.17);
  board.position.set(x, 0.43, z + 0.34);
  return board;
};

/** A red pillar box on the pavement. */
const postbox = (x: number, z: number): THREE.Group => {
  const red = plain(0xb3141b, 0.35, 0.2);
  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.26, 16), red);
  column.position.set(x, 0.17, z);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.082, 16, 8, 0, Math.PI * 2, 0, 1.2), red);
  cap.position.set(x, 0.27, z);
  column.castShadow = true;
  const group = new THREE.Group();
  group.add(column, cap, box([0.07, 0.015, 0.02], plain(0x111111), x, z + 0.066, 0.24));
  return group;
};

/** A block: the branch shop in the middle, houses around it, streets between blocks. */
const block = (index: number): THREE.Group => {
  const [x, z] = site(index);
  const group = new THREE.Group();
  const corners = [
    [-0.8, -0.8],
    [0.8, -0.8],
    [-0.8, 0.8],
    [0.8, 0.8],
    [-0.85, 0],
    [0.85, 0],
    [0, -0.85],
  ] as const;
  group.add(
    box([2.3, 0.04, 2.3], plain(0x8d8b84, 1), x, z),
    box([0.8, 0.55, 0.65], plain(0xa3141a, 0.6), x, z),
    box([0.86, 0.08, 0.72], plain(0x3b4650, 0.7), x, z, 0.59),
    box([0.5, 0.25, 0.02], plain(0x26313a, 0.15, 0.5), x, z + 0.34, 0.17),
    shopSign(x, z),
    postbox(x + 0.55, z + 0.95),
    ...corners.map(([dx, dz], i) => house(x + dx, z + dz, index * 7 + i))
  );
  return group;
};

/** A red delivery van with its lettering on both sides. */
const van = (): THREE.Group => {
  const red = plain(0xb3141b, 0.3, 0.3);
  const tyre = plain(0x141414, 0.9);
  const lettering = [-1, 1].map((side) => {
    const board = sign(BRAND.name, 0.34, 0.09);
    board.position.set(-0.02, 0.17, side * 0.113);
    board.rotation.y = side < 0 ? Math.PI : 0;
    return board;
  });
  const wheels = [-0.13, 0.22].flatMap((x) =>
    [-0.11, 0.11].map((z) => box([0.09, 0.08, 0.035], tyre, x, z, 0.045))
  );
  const group = new THREE.Group();
  group.add(
    box([0.42, 0.22, 0.22], red, 0, 0, 0.16),
    box([0.15, 0.15, 0.21], red, 0.27, 0, 0.125),
    box([0.02, 0.07, 0.19], plain(0x26313a, 0.15, 0.6), 0.345, 0, 0.165),
    ...lettering,
    ...wheels
  );
  return group;
};

export const createTownScene = (host: HTMLElement, markers: readonly HTMLElement[]): TownScene => {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const labels = new CSS2DRenderer();
  labels.domElement.className = "overlay";
  host.append(renderer.domElement, labels.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xa9bccb);
  scene.fog = new THREE.Fog(0xa9bccb, 18, 34);
  const sun = new THREE.DirectionalLight(0xfff0d8, 3.4);
  sun.position.set(6, 10, 5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9 });
  scene.add(sun, new THREE.HemisphereLight(0xdfeaf5, 0x8a7d68, 2.6));
  // Grass to the horizon, tarmac under the town.
  scene.add(box([60, 0.02, 60], plain(0x6f8f55, 1), 0, 0, -0.03));
  scene.add(box([12.6, 0.02, 12.6], plain(0x55585c, 0.95), 0, 0, -0.01));
  markers.map((marker, i) => {
    const [x, z] = site(i);
    const label = new CSS2DObject(marker);
    label.position.set(x, 1.15, z);
    return scene.add(block(i), label);
  });
  const vans = [van(), van(), van()];
  const shutters = markers.map((_, i) => shutter(i));
  const people = crowd(markers.length);
  const drops = markers.map(() => 0);
  let shut: readonly boolean[] = [];
  scene.add(...vans, ...shutters, people.group);

  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 80);
  const draw = (): void => {
    renderer.render(scene, camera);
    labels.render(scene, camera);
  };
  const drive = (progress: number): void => {
    vans.map((vehicle, i) => {
      const along = ((progress + i / vans.length) % 1) * 12 - 6;
      const street = (i - 1) * BLOCK;
      return vehicle.position.set(i === 1 ? street : along, 0, i === 1 ? -along : street + 0.15);
    });
    vans[1]?.rotation.set(0, Math.PI / 2, 0);
  };
  const resize = (): void => {
    const { clientWidth: width, clientHeight: height } = host;
    renderer.setSize(width, height);
    labels.setSize(width, height);
    camera.aspect = width / height;
    const distance = Math.max(1, 1.5 / camera.aspect);
    camera.position.set(0, 12.5 * distance, 11.5 * distance);
    camera.lookAt(0, 0, 0.6);
    camera.updateProjectionMatrix();
    draw();
  };
  addEventListener("resize", resize);
  drive(0.2);
  resize();

  /** Each shutter rolls towards where it should be. */
  const roll = (step: number): void => {
    shutters.map((group, i) => {
      const target = shut[i] ? 1 : 0;
      const now = drops[i] ?? 0;
      drops[i] = now + Math.sign(target - now) * Math.min(step, Math.abs(target - now));
      return lower(group, drops[i] ?? 0);
    });
  };

  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let dayBegan = -Infinity;
  let last = 0;
  const frame = (now: number): void => {
    requestAnimationFrame(frame);
    // About 24 frames a second is plenty for people walking, and spares weak machines.
    if (now - last < 40 || document.hidden || still.matches) return;
    const elapsed = Math.min(0.1, (now - last) / 1000);
    last = now;
    const day = Math.min(1, (now - dayBegan) / 900);
    drive(0.2 + day * 0.5);
    // Dusk and dawn pass over the town as each day runs.
    sun.intensity = 3.4 - Math.sin(day * Math.PI) * 2.4;
    people.walk(now / 1000);
    roll(elapsed * 1.6);
    draw();
  };
  requestAnimationFrame(frame);

  return {
    playDay: () => {
      dayBegan = performance.now();
    },
    refresh: (closed) => {
      shut = closed;
      people.open(closed.map((c) => !c));
      if (still.matches) roll(1);
      draw();
    },
  };
};
