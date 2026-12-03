import { Colors } from '@blueprintjs/colors';
import * as EssentialsPlugin from '@tweakpane/plugin-essentials';
import CameraControls from 'camera-controls';
import { PointCloudOctree, PointColorType, PointShape, PointSizeType, Potree } from 'potree-core';
import { Box3Helper, MathUtils, Sphere, Vector3, WebGLRenderer } from 'three';
import { AxesHelper, Color, PerspectiveCamera, Scene, Timer } from 'three/webgpu';
import { Pane } from 'tweakpane';
import './style.css';

CameraControls.install({ THREE: await import('three') });

const sizes = {
  width: window.innerWidth,
  height: window.innerHeight,
  pixelRatio: Math.max(2, window.devicePixelRatio),
};

const keys = {
  KeyW: false,
  KeyA: false,
  KeyS: false,
  KeyD: false,
  KeyQ: false,
  KeyE: false,
  ArrowUp: false,
  ArrowDown: false,
  ArrowLeft: false,
  ArrowRight: false,
};

const el = document.querySelector('#root');

const renderer = new WebGLRenderer({
  alpha: true,
  antialias: true,
});
renderer.setSize(sizes.width, sizes.height);
renderer.setPixelRatio(sizes.pixelRatio);
el?.append(renderer.domElement);

const scene = new Scene();
scene.background = new Color(Colors.BLACK);

const camera = new PerspectiveCamera(70, sizes.width / sizes.height, 0.1, 10000);
camera.position.set(3, 3, 3);
camera.up = new Vector3(0, 0, 1);
camera.lookAt(scene.position);

const controls = new CameraControls(camera, renderer.domElement);
controls.enabled = true;
controls.dollySpeed = 0.25;
controls.dollyToCursor = true;

const timer = new Timer();

const pointClouds: PointCloudOctree[] = [];

const potree = new Potree();

potree.loadPointCloud('/output/metadata.json', '').then((data) => {
  const material = data.material;

  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      'vColor = rgba;',
      'vColor = vec4(uColor, 1.0);',
    );
  };

  material.pointColorType = PointColorType.COLOR;
  material.color.set(Colors.WHITE);

  material.pointSizeType = PointSizeType.ADAPTIVE;
  material.shape = PointShape.SQUARE;
  material.size = 0.2;

  const boxWorld = data.getBoundingBoxWorld();
  const sphere = boxWorld.getBoundingSphere(new Sphere());

  controls.rotateTo(Math.PI / 4, Math.PI / 3, false);
  controls.fitToSphere(sphere, true);

  scene.add(new Box3Helper(boxWorld, 0xffff00));

  scene.add(data);
  pointClouds.push(data);

  // GUI
  const pointGui = pane.addFolder({ title: 'Point Cloude' });
  pointGui.addBinding(material, 'size', {
    step: 0.01,
    max: 3,
    min: 0.01,
  });
  pointGui.addBinding(material, 'color', { color: { type: 'float' } });
});

const axesHelp = new AxesHelper();
scene.add(axesHelp);

const pane = new Pane({ title: 'DEBUG' });
// Set wider
pane.element.parentElement!.style.width = '280px';
// Register plugin to the pane
pane.registerPlugin(EssentialsPlugin);

// Add a FPS graph
const fpsGraph: any = pane.addBlade({
  view: 'fpsgraph',
  label: undefined,
  rows: 3,
});

const position = new Vector3();
const target = new Vector3();
const forward = new Vector3();
const up = new Vector3(0, 0, 1);

let yawVelocity = 0;
const rotateSpeed = 1.5;
const damping = 10;

function yaw(angle: number) {
  controls.getPosition(position);
  controls.getTarget(target);

  forward.subVectors(target, position).applyAxisAngle(up, angle);

  target.copy(position).add(forward);

  controls.setTarget(target.x, target.y, target.z, false);
}

const speed = 5;

function render() {
  fpsGraph.begin();

  // UPDATE
  timer.update();
  const dt = timer.getDelta();

  controls.update(dt);
  potree.updatePointClouds(pointClouds, camera, renderer);

  // Forward / Backward
  if (keys.KeyW || keys.ArrowUp) {
    controls.forward(speed * dt, true);
  }
  if (keys.KeyS || keys.ArrowDown) {
    controls.forward(-speed * dt, true);
  }

  // Left / Right (Strafe / Truck)
  if (keys.KeyA || keys.ArrowLeft) {
    controls.truck(-speed * dt, 0, true);
  }
  if (keys.KeyD || keys.ArrowRight) {
    controls.truck(speed * dt, 0, true);
  }

  // Rotate azimuth
  const direction = Number(keys.KeyQ) - Number(keys.KeyE);
  const targetVelocity = direction * rotateSpeed;

  yawVelocity = MathUtils.lerp(yawVelocity, targetVelocity, 1 - Math.exp(-damping * dt));
  if (Math.abs(yawVelocity) > 0.0001) yaw(yawVelocity * dt);

  // RENDER
  renderer.render(scene, camera);

  // Animation
  requestAnimationFrame(render);

  fpsGraph.end();
}
render();

window.addEventListener('resize', () => {
  sizes.width = window.innerWidth;
  sizes.height = window.innerHeight;

  renderer.setSize(sizes.width, sizes.height);

  camera.aspect = sizes.width / sizes.height;
  camera.updateProjectionMatrix();
});

window.addEventListener('keydown', (e) => {
  if (e.code in keys) keys[e.code as keyof typeof keys] = true;
});
window.addEventListener('keyup', (e) => {
  if (e.code in keys) keys[e.code as keyof typeof keys] = false;
});
