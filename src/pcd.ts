import { Colors } from '@blueprintjs/colors';
import CameraControls from 'camera-controls';
import { PCDLoader } from 'three/examples/jsm/Addons.js';
import { Inspector } from 'three/examples/jsm/inspector/Inspector.js';
import { float, Fn, instancedBufferAttribute, vec3 } from 'three/tsl';
import {
  Color,
  InstancedBufferAttribute,
  Node,
  PerspectiveCamera,
  Scene,
  Sprite,
  SpriteNodeMaterial,
  Timer,
  WebGPURenderer,
} from 'three/webgpu';
import './style.css';

CameraControls.install({ THREE: await import('three') });

const pcdLoader = new PCDLoader();

const sizes = {
  width: window.innerWidth,
  height: window.innerHeight,
  pixelRatio: Math.max(2, window.devicePixelRatio),
};

const el = document.querySelector('#root');

const renderer = new WebGPURenderer({
  alpha: true,
  antialias: true,
});
renderer.setSize(sizes.width, sizes.height);
renderer.setPixelRatio(sizes.pixelRatio);
renderer.setAnimationLoop(render);
el?.append(renderer.domElement);

const inspector = new Inspector();
renderer.inspector = inspector;

const scene = new Scene();
scene.background = new Color(Colors.BLACK);

const camera = new PerspectiveCamera(70, sizes.width / sizes.height, 0.1, 10000);
camera.position.set(0, 3, 3);
camera.lookAt(scene.position);

const controls = new CameraControls(camera, renderer.domElement);
controls.enabled = true;
controls.dollySpeed = 0.25;
controls.dollyToCursor = true;

const timer = new Timer();

pcdLoader.load('/park081302.pcd', (data) => {
  data.geometry.rotateX(-Math.PI / 2);

  const posArr = data.geometry.getAttribute('position').array;
  const posAttr = new InstancedBufferAttribute(posArr, 3);
  const count = posAttr.count;

  data.geometry.computeBoundingBox();
  const box = data.geometry.boundingBox;
  if (box) controls.fitToBox(box, true);

  const material = new SpriteNodeMaterial({
    sizeAttenuation: true,
  });
  material.colorNode = vec3(1.0, 1.0, 0.0);

  material.positionNode = Fn(() => {
    const position = instancedBufferAttribute(posAttr) as Node<'vec3'>;
    return position;
  })();
  material.scaleNode = float(0.125);

  const sprite = new Sprite(material);
  sprite.count = count;
  sprite.frustumCulled = false;

  scene.add(sprite);
});

// Time

function render() {
  // UPDATE
  timer.update();
  controls.update(timer.getDelta());
  // RENDER
  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  sizes.width = window.innerWidth;
  sizes.height = window.innerHeight;

  renderer.setSize(sizes.width, sizes.height);

  camera.aspect = sizes.width / sizes.height;
  camera.updateProjectionMatrix();
});
