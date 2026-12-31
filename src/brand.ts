import * as THREE from "three";

/** Pennypost is invented. It evokes a British postal counter without using any real firm's marks. */
export const BRAND = { name: "Pennypost", red: "#a3141a", gold: "#e9c46a" } as const;

/** The crest: a sealed envelope, drawn for this game. */
const envelope = (pen: CanvasRenderingContext2D, size: number, x: number, y: number): void => {
  const height = size * 0.66;
  pen.lineWidth = 5;
  pen.strokeRect(x, y - height / 2, size, height);
  pen.beginPath();
  pen.moveTo(x, y - height / 2);
  pen.lineTo(x + size / 2, y + height * 0.08);
  pen.lineTo(x + size, y - height / 2);
  pen.stroke();
  pen.beginPath();
  pen.arc(x + size / 2, y + height * 0.08, size * 0.11, 0, Math.PI * 2);
  pen.fill();
};

/** A painted sign: gold serif lettering on postal red, with a ruled border. */
export const sign = (text: string, width: number, height: number, crest = false): THREE.Mesh => {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = Math.round((512 * height) / width);
  const pen = canvas.getContext("2d");
  if (pen) {
    pen.fillStyle = BRAND.red;
    pen.fillRect(0, 0, canvas.width, canvas.height);
    pen.strokeStyle = BRAND.gold;
    pen.lineWidth = 6;
    pen.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);
    pen.fillStyle = BRAND.gold;
    pen.font = `bold ${Math.round(canvas.height * 0.55)}px Georgia, serif`;
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    const inset = crest ? canvas.height * 0.9 : 0;
    const middle = (canvas.width + inset) / 2;
    pen.fillText(text, middle, canvas.height / 2, canvas.width - inset - 48);
    if (crest) envelope(pen, canvas.height * 0.62, canvas.height * 0.3, canvas.height / 2);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshStandardMaterial({ map: texture, roughness: 0.55 })
  );
};
