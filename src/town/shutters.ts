import * as THREE from "three";
import { plain } from "../ui3d/materials.ts";
import { box, site } from "./shapes.ts";

const sign = (): THREE.Mesh => {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 64;
  const pen = canvas.getContext("2d");
  if (pen) {
    pen.fillStyle = "#a1121a";
    pen.fillRect(0, 0, 256, 64);
    pen.fillStyle = "#ffffff";
    pen.font = "bold 44px sans-serif";
    pen.textAlign = "center";
    pen.fillText("CLOSED", 128, 48);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(
    new THREE.PlaneGeometry(0.5, 0.125),
    new THREE.MeshBasicMaterial({ map: texture })
  );
};

/** A ribbed steel shutter over the shopfront. `drop` runs from 0 (rolled up) to 1 (down). */
export const shutter = (index: number): THREE.Group => {
  const [x, z] = site(index);
  const steel = plain(0x9aa0a6, 0.35, 0.85);
  const slats = Array.from({ length: 8 }, (_, i) =>
    box([0.66, 0.05, 0.025], steel, 0, 0, -0.03 - i * 0.055)
  );
  const board = sign();
  board.position.set(0, -0.2, 0.03);
  const group = new THREE.Group();
  group.add(...slats, board);
  group.position.set(x, 0.47, z + 0.37);
  group.visible = false;
  return group;
};

export const lower = (group: THREE.Group, drop: number): void => {
  group.visible = drop > 0;
  group.scale.y = Math.max(0.001, drop);
};
