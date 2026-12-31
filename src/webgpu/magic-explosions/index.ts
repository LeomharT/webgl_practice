import CameraControls from 'camera-controls';
import { Inspector } from 'three/examples/jsm/inspector/Inspector.js';
import { SkyMesh } from 'three/examples/jsm/objects/SkyMesh.js';
import { bloom } from 'three/examples/jsm/tsl/display/BloomNode.js';
import { Fn, length, pass, texture, uv, vec2 } from 'three/tsl';
import {
  ACESFilmicToneMapping,
  CameraHelper,
  DirectionalLight,
  DirectionalLightHelper,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  RenderPipeline,
  Scene,
  SRGBColorSpace,
  TextureLoader,
  Timer,
  Vector3,
  WebGPURenderer,
} from 'three/webgpu';
import { Explosions } from './Explosions';
CameraControls.install({ THREE: await import('three') });

/**
 * Loaders
 */
const textureLoader = new TextureLoader();

const floorTexture = textureLoader.load('/floor-color.jpg');
floorTexture.colorSpace = SRGBColorSpace;

const sizes = {
  width: window.innerWidth,
  height: window.innerHeight,
  pixelRatio: Math.min(2, devicePixelRatio),
};

/**
 * Setups
 */

const renderer = new WebGPURenderer({
  alpha: true,
  antialias: true,
});
renderer.setSize(sizes.width, sizes.height);
renderer.setPixelRatio(sizes.pixelRatio);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = PCFShadowMap;
renderer.toneMapping = ACESFilmicToneMapping;
renderer.setAnimationLoop(render);
document.querySelector('#root')?.append(renderer.domElement);

const inspector = new Inspector();
renderer.inspector = inspector;

const scene = new Scene();

const camera = new PerspectiveCamera(75, sizes.width / sizes.height, 0.1, 1000);
camera.position.set(2.25, 2.25, 2.25);
camera.lookAt(scene.position);

const controls = new CameraControls(camera, renderer.domElement);
controls.dollySpeed = 0.254;

const timer = new Timer();

/**
 * Post progressing
 */

const renderPipline = new RenderPipeline(renderer);
const scenePass = pass(scene, camera);
const scenePassColor = scenePass.getTextureNode('output');
const bloomPass = bloom(scenePassColor);
bloomPass.threshold.value = 0;
bloomPass.strength.value = 0.05;

renderPipline.outputNode = scenePassColor.add(bloomPass);

/**
 * World
 */

// Sky
const sky = new SkyMesh();
sky.scale.setScalar(1000);
scene.add(sky);

const skyGui = inspector.createParameters('Sky');

const effectController = {
  turbidity: 5.5,
  rayleigh: 1.25,
  mieCoefficient: 0.02,
  mieDirectionalG: 0.35,
  elevation: 0.4,
  azimuth: 131,
  cloudCoverage: 0.4,
  cloudDensity: 0.4,
  cloudElevation: 0.5,
};
const sun = new Vector3();

const skyChanged = () => {
  sky.turbidity.value = effectController.turbidity;
  sky.rayleigh.value = effectController.rayleigh;
  sky.mieCoefficient.value = effectController.mieCoefficient;
  sky.mieDirectionalG.value = effectController.mieDirectionalG;
  sky.cloudCoverage.value = effectController.cloudCoverage;
  sky.cloudDensity.value = effectController.cloudDensity;
  sky.cloudElevation.value = effectController.cloudElevation;

  const phi = MathUtils.degToRad(90 - effectController.elevation);
  const theta = MathUtils.degToRad(effectController.azimuth);

  sun.setFromSphericalCoords(1, phi, theta);

  sky.sunPosition.value.copy(sun);
};

skyChanged();
skyGui.close();
skyGui.add(effectController, 'turbidity', 0.0, 20.0, 0.1).onChange(skyChanged);
skyGui.add(effectController, 'rayleigh', 0.0, 4, 0.001).onChange(skyChanged);
skyGui.add(effectController, 'mieCoefficient', 0.0, 0.1, 0.001).onChange(skyChanged);
skyGui.add(effectController, 'mieDirectionalG', 0.0, 1, 0.001).onChange(skyChanged);
skyGui.add(effectController, 'elevation', -10, 90, 0.1).onChange(skyChanged);
skyGui.add(effectController, 'azimuth', -180, 180, 0.1).onChange(skyChanged);

/**
 * Explosions
 */

// Instance
const explosions = new Explosions();
scene.add(explosions.mesh);

// Floor
const floorGeometry = new PlaneGeometry(10, 10, 32, 32);
const floorMaterial = new MeshStandardMaterial({ transparent: true });
floorMaterial.colorNode = Fn(() => {
  const color = texture(floorTexture, uv());
  return color;
})();
floorMaterial.opacityNode = Fn(() => {
  const dist = length(uv().sub(vec2(0.5)))
    .smoothstep(0.2, 0.5)
    .oneMinus();

  return dist;
})();

const floor = new Mesh(floorGeometry, floorMaterial);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

/**
 * Lights
 */

const directionalLight = new DirectionalLight(0xffffff, 4);
directionalLight.position.set(1, 0.5, -0.75).normalize().multiplyScalar(10);
directionalLight.shadow.camera.near = 0.01;
directionalLight.shadow.camera.far = 30;
directionalLight.shadow.mapSize.set(1024, 1024);
directionalLight.castShadow = true;
directionalLight.shadow.radius = 5;
directionalLight.shadow.normalBias = 0.1;
scene.add(directionalLight);
scene.add(new DirectionalLightHelper(directionalLight));
scene.add(new CameraHelper(directionalLight.shadow.camera));

/**
 * Events
 */
function render() {
  // Update
  timer.update();
  const dt = timer.getDelta();

  controls.update(dt);

  // Render
  renderPipline.render();
}

window.addEventListener('resize', () => {
  sizes.width = window.innerWidth;
  sizes.height = window.innerHeight;
  sizes.pixelRatio = Math.min(2, window.devicePixelRatio);

  renderer.setSize(sizes.width, sizes.height);

  camera.aspect = sizes.width / sizes.height;
  camera.updateProjectionMatrix();
});
