import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { BRAND, sign } from "../brand.ts";
import { plain, scanned } from "./materials.ts";

type Vec = readonly [x: number, y: number, z: number];

const place = <T extends THREE.Object3D>(object: T, [x, y, z]: Vec): T => {
  object.position.set(x, y, z);
  return object;
};

const solid = (geometry: THREE.BufferGeometry, material: THREE.Material, at: Vec): THREE.Mesh => {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return place(mesh, at);
};

const box = (size: Vec, material: THREE.Material, at: Vec, radius = 0.008): THREE.Mesh =>
  solid(new RoundedBoxGeometry(...size, 3, radius), material, at);

const group = (...children: readonly THREE.Object3D[]): THREE.Group => {
  const parent = new THREE.Group();
  parent.add(...children);
  return parent;
};

export const room = (onLoad: () => void): THREE.Group =>
  group(
    box([2.2, 0.06, 0.9], scanned("wood", 1.5, onLoad), [0, -0.03, 0]),
    box([4, 2.4, 0.05], scanned("plaster", 3, onLoad), [0, 0.5, -0.75]),
    place(sign(BRAND.name.toUpperCase(), 0.38, 0.11, true), [-0.85, 0.46, -0.72]),
    place(sign("POST & COUNTER", 0.38, 0.08), [0.63, 0.47, -0.72]),
    box([4, 0.16, 0.02], plain(0xa3141a, 0.5), [0, 0.06, -0.715])
  );

/** Casing and stand. The live screen is laid over its face. */
export const terminal = (): THREE.Group => {
  const shell = plain(0x17181a, 0.35, 0.2);
  return group(
    box([0.64, 0.47, 0.035], shell, [-0.13, 0.33, -0.172], 0.02),
    box([0.07, 0.16, 0.05], shell, [-0.13, 0.08, -0.22]),
    box([0.26, 0.018, 0.18], shell, [-0.13, 0.01, -0.2])
  );
};

export const printer = (): THREE.Group =>
  group(
    box([0.29, 0.085, 0.17], plain(0x2a2c30, 0.4, 0.1), [0.36, 0.045, -0.12], 0.02),
    box([0.25, 0.006, 0.015], plain(0x050505, 0.2), [0.36, 0.089, -0.1], 0.002)
  );

/** An invented note: deliberately nothing like a real banknote. */
const noteTexture = (value: string, colour: string): THREE.Texture => {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 128;
  const pen = canvas.getContext("2d");
  if (pen) {
    pen.fillStyle = colour;
    pen.fillRect(0, 0, 256, 128);
    pen.strokeStyle = "#ffffffaa";
    pen.lineWidth = 6;
    pen.strokeRect(10, 10, 236, 108);
    pen.fillStyle = "#1b1b1b";
    pen.font = "bold 46px serif";
    pen.fillText(value, 28, 80);
    pen.font = "14px sans-serif";
    pen.fillText("PLAY MONEY", 140, 108);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
};

const bundle = (value: string, colour: string, x: number): THREE.Mesh => {
  const side = plain(0xd8d2c0, 0.9);
  const top = new THREE.MeshStandardMaterial({
    map: noteTexture(value, colour),
    roughness: 0.85,
  });
  const faces = [side, side, top, side, side, side];
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.022, 0.13), faces);
  mesh.castShadow = true;
  return place(mesh, [x, 0.035, 0]);
};

/** Slides towards the player at close of day. */
export const drawer = (): { readonly fixed: THREE.Group; readonly tray: THREE.Group } => {
  const steel = plain(0x54575c, 0.35, 0.8);
  const tray = group(
    box([0.4, 0.014, 0.17], steel, [0, 0.015, 0]),
    box([0.42, 0.055, 0.018], steel, [0, 0.032, 0.093]),
    bundle("£5", "#8fb7a5", -0.135),
    bundle("£10", "#d9a679", -0.045),
    bundle("£20", "#a9a3cc", 0.045),
    bundle("£50", "#c99a9a", 0.135)
  );
  const fixed = group(box([0.44, 0.022, 0.19], steel, [-0.13, 0.078, 0.07]));
  return { fixed, tray: place(tray, [-0.13, 0, 0.07]) };
};

export const pouch = (): THREE.Group => {
  // A red mail sack.
  const canvas = plain(0x8f171c, 0.95);
  const bag = box([0.2, 0.07, 0.14], canvas, [0, 0.035, 0], 0.033);
  const seal = box([0.05, 0.012, 0.05], plain(0xe9c46a, 0.4, 0.6), [0, 0.074, 0], 0.005);
  const placed = place(group(bag, seal), [-0.58, 0, 0.06]);
  placed.rotation.y = 0.35;
  return placed;
};

export const coins = (): THREE.Group => {
  const brass = plain(0xb99b4a, 0.3, 0.9);
  const disc = new THREE.CylinderGeometry(0.018, 0.018, 0.005, 32);
  const stack = (x: number, z: number, height: number): readonly THREE.Mesh[] =>
    Array.from({ length: height }, (_, i) => solid(disc, brass, [x, 0.003 + i * 0.0052, z]));
  return group(...stack(0.3, 0.14, 6), ...stack(0.345, 0.12, 3), ...stack(0.33, 0.175, 1));
};
