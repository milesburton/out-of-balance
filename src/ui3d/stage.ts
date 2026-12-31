import * as THREE from "three";
import { HDRLoader } from "three/addons/loaders/HDRLoader.js";
import { CSS3DObject, CSS3DRenderer } from "three/addons/renderers/CSS3DRenderer.js";
import type { Game } from "../engine/game.ts";
import { coins, drawer, pouch, printer, room, terminal } from "./props.ts";

export type Stage = { readonly update: (game: Game) => void };

/** Puts real, clickable HTML into the scene at a given width in metres. */
const panel = (element: HTMLElement, width: number, pixels: number): CSS3DObject => {
  const object = new CSS3DObject(element);
  object.scale.setScalar(width / pixels);
  return object;
};

const lights = (scene: THREE.Scene): void => {
  const sun = new THREE.DirectionalLight(0xfff2dd, 1.6);
  sun.position.set(0.8, 1.6, 0.9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 6;
  Object.assign(sun.shadow.camera, { left: -1.2, right: 1.2, top: 1.2, bottom: -1.2 });
  scene.add(sun, new THREE.HemisphereLight(0xdfe8f0, 0x3a2d20, 0.4));
};

const webgl = (host: HTMLElement): THREE.WebGLRenderer => {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  host.append(renderer.domElement);
  return renderer;
};

/** Throws where WebGL is unavailable, so the caller can stay on the flat view. */
export const createStage = (
  host: HTMLElement,
  panels: { readonly screen: HTMLElement; readonly roll: HTMLElement; readonly pouch: HTMLElement }
): Stage => {
  const renderer = webgl(host);
  const overlay = new CSS3DRenderer();
  overlay.domElement.className = "overlay";
  host.append(overlay.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.05, 20);
  let queued = false;
  const paint = (): void => {
    queued = false;
    renderer.render(scene, camera);
    overlay.render(scene, camera);
  };
  // Many textures can arrive together: draw at most once a frame.
  const draw = (): void => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(paint);
  };
  THREE.DefaultLoadingManager.onLoad = () => {
    host.dataset.ready = "true";
    draw();
  };

  const cash = drawer();
  const delivery = pouch();
  const face = panel(panels.screen, 0.6, 560);
  face.position.set(-0.13, 0.33, -0.153);
  const paper = panel(panels.roll, 0.25, 260);
  // An unmarked, focusable target lying over the pouch.
  const search = panel(panels.pouch, 0.2, 200);
  search.position.set(-0.57, 0.1, 0.1);
  search.rotation.x = -0.9;
  paper.position.set(0.36, 0.3, -0.1);
  scene.add(
    room(draw),
    terminal(),
    printer(),
    cash.fixed,
    cash.tray,
    delivery,
    coins(),
    face,
    paper,
    search
  );
  lights(scene);

  new HDRLoader().load("assets/room.hdr", (texture) => {
    texture.mapping = THREE.EquirectangularReflectionMapping;
    scene.environment = texture;
    scene.environmentIntensity = 0.7;
    draw();
  });

  const resize = (): void => {
    const { clientWidth: width, clientHeight: height } = host;
    renderer.setSize(width, height);
    overlay.setSize(width, height);
    camera.aspect = width / height;
    // Step back on narrow windows so the whole counter stays in view.
    const distance = Math.max(1, 1.5 / camera.aspect);
    camera.position.set(0, 0.2 + 0.55 * distance, 1.15 * distance);
    camera.lookAt(0, 0.21, -0.1);
    camera.updateProjectionMatrix();
    draw();
  };
  addEventListener("resize", resize);
  resize();

  return {
    update: (game) => {
      delivery.visible = game.phase !== "serving";
      const trading = ["serving", "delivery", "transfer"].includes(game.phase);
      cash.tray.position.z = trading ? 0.07 : 0.22;
      draw();
    },
  };
};
