import * as THREE from "three";

const loader = new THREE.TextureLoader();

const map = (file: string, repeat: number, onLoad: () => void, colour = false): THREE.Texture => {
  const texture = loader.load(`assets/${file}.jpg`, onLoad);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeat, repeat);
  texture.anisotropy = 8;
  if (colour) texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
};

/** A photographed CC0 surface: colour, bumps and shine. */
export const scanned = (
  name: "wood" | "plaster",
  repeat: number,
  onLoad: () => void
): THREE.MeshStandardMaterial =>
  new THREE.MeshStandardMaterial({
    map: map(`${name}-color`, repeat, onLoad, true),
    normalMap: map(`${name}-normal`, repeat, onLoad),
    roughnessMap: map(`${name}-roughness`, repeat, onLoad),
  });

export const plain = (color: number, roughness = 0.6, metalness = 0): THREE.MeshStandardMaterial =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });
