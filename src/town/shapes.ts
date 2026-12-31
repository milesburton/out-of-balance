import * as THREE from "three";

export const COLUMNS = 4;
export const BLOCK = 3;

/** Where a branch stands: the middle of its block. */
export const site = (index: number): readonly [x: number, z: number] => [
  ((index % COLUMNS) - 1.5) * BLOCK,
  (Math.floor(index / COLUMNS) - 1.5) * BLOCK,
];

export const box = (
  [w, h, d]: readonly [number, number, number],
  material: THREE.Material,
  x: number,
  z: number,
  y = h / 2
): THREE.Mesh => {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
};
