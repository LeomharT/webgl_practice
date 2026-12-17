import { Colors } from '@blueprintjs/colors';
import * as EssentialsPlugin from '@tweakpane/plugin-essentials';
import OpenSeadragon from 'openseadragon';
import { Pane } from 'tweakpane';
import pathData from './assets/json/jiaoyegongyuan091101.path.json' with { type: 'json' };
const clamp = (value: number, min: number, max: number) => {
  return Math.max(min, Math.min(value, max));
};

const ROBOT_HEADING_PATH =
  'M21.9096 12.9548L4.58551 21.0865C4.48679 21.1232 4.37961 21.1308 4.27671 21.1083C4.17382 21.0859 4.07954 21.0343 4.00507 20.9599C3.9306 20.8854 3.87907 20.7911 3.85662 20.6882C3.83417 20.5853 3.84173 20.4782 3.8784 20.3794L6.35328 12.9548L3.8784 5.53019C3.84173 5.43147 3.83417 5.32429 3.85662 5.2214C3.87907 5.1185 3.9306 5.02422 4.00507 4.94975C4.07954 4.87528 4.17382 4.82376 4.27671 4.8013C4.37961 4.77885 4.48679 4.78641 4.58551 4.82308L21.9096 12.9548Z';
const headingPath = new Path2D(ROBOT_HEADING_PATH);

const sizes = {
  width: window.innerWidth,
  height: window.innerHeight,
  pixelRatio: Math.min(2, window.devicePixelRatio),
};

const system = {
  dark: false,
};

const mapMeta = {
  width: 7865,
  height: 6498,
  origin: [-260.50182054114464, -321.37260119889703, 0],
  resolution: 0.0500000007,
  trajectory: true,
};

const container = document.querySelector('#root') as HTMLDivElement;
container.style.width = '100vw';
container.style.height = '100vh';

/**
 * Debug GUI
 */

const pane = new Pane({ title: 'Debug' });
pane.element.parentElement!.style.width = '280px';
// Register plugin to the pane
pane.registerPlugin(EssentialsPlugin);

// Add a FPS graph
const fpsGraph: any = pane.addBlade({
  view: 'fpsgraph',
  label: undefined,
  rows: 3,
});

const transform = {
  x: 0,
  y: 0,
  scale: 1,
};

const viewer = OpenSeadragon({
  id: 'viewer',
  element: container,
  tileSources: '/map.dzi',
  showNavigationControl: false,
  showZoomControl: false,
  degrees: 0,
  animationTime: 0,
  mouseNavEnabled: false,
  imageSmoothingEnabled: false,
  preserveImageSizeOnResize: true,
  autoResize: true,
  constrainDuringPan: false,
  maxZoomLevel: 10,
});
viewer.canvas.style.outline = 'none';

viewer.addHandler('open', () => {
  console.log('DZI loaded');
  viewer.viewport.applyConstraints(true);
  transform.scale = viewer.viewport.getZoom(true);
});

viewer.addHandler('open-failed', (event) => {
  console.error(event);
});

viewer.addHandler('update-viewport', () => {
  transform.scale = viewer.viewport.viewportToImageZoom(viewer.viewport.getZoom(true));

  const translate = viewer.viewport.pixelFromPoint(new OpenSeadragon.Point(0, 0), true);
  transform.x = translate.x;
  transform.y = translate.y;

  render();
});

viewer.addHandler('resize', () => {
  const { x, y } = viewer.viewport.getContainerSize();
  sizes.width = x;
  sizes.height = y;

  resizeCanvas();
});

viewer.addHandler('tile-invalidated', async (e) => {
  const ctx = await e.getData('context2d');
  const { width, height } = ctx.canvas;

  const image = ctx.getImageData(0, 0, width, height);

  for (let i = 0; i < image.data.length - 1; i += 4) {
    const pixel = image.data[i];

    if (pixel === 205) {
      image.data[i + 3] = 0;
    }
  }

  ctx.putImageData(image, 0, 0);
  await e.setData(ctx, 'context2d');
});

viewer.canvas.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();

    const pixel = new OpenSeadragon.Point(e.offsetX, e.offsetY);
    const point = viewer.viewport.pointFromPixel(pixel);

    const scale = viewer.viewport.getZoom(true);

    const next = clamp(
      scale * Math.exp(-e.deltaY * 0.001),
      viewer.viewport.getMinZoom(),
      viewer.viewport.getMaxZoom(),
    );

    viewer.viewport.zoomTo(next, point, true);
    // viewer.viewport.applyConstraints(true); Don't bound to the image
  },
  { passive: false },
);
const startCoord = { x: 0, y: 0 };
viewer.canvas.addEventListener('pointerdown', (e) => {
  viewer.canvas.setPointerCapture(e.pointerId);

  startCoord.x = e.offsetX;
  startCoord.y = e.offsetY;
});

viewer.canvas.addEventListener('pointerup', (e) => {
  if (viewer.canvas.hasPointerCapture(e.pointerId)) {
    viewer.canvas.releasePointerCapture(e.pointerId);
  }
});

viewer.canvas.addEventListener('pointermove', (e) => {
  if (!viewer.canvas.hasPointerCapture(e.pointerId)) return;

  const dx = e.offsetX - startCoord.x;
  const dy = e.offsetY - startCoord.y;

  const dleta = viewer.viewport.deltaPointsFromPixels(new OpenSeadragon.Point(dx, dy), true);
  viewer.viewport.panBy(dleta.negate(), true);

  startCoord.x = e.offsetX;
  startCoord.y = e.offsetY;
});

// Canvas
const canvas = document.createElement('canvas');
canvas.style.position = 'absolute';
canvas.style.inset = '0';
canvas.style.pointerEvents = 'none';
container.append(canvas);

const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;

// Robot core params
const robot = {
  shadowColor: Colors.GRAY3,
  shadowBlur: 26,
  shadowOffsetX: 0,
  shadowOffsetY: 18,
  x: 5130,
  y: 5015,
  yaw: 0,
};

function resizeCanvas() {
  canvas.width = sizes.width * sizes.pixelRatio;
  canvas.height = sizes.height * sizes.pixelRatio;

  canvas.style.width = sizes.width + 'px';
  canvas.style.height = sizes.height + 'px';

  render();
}

function clean() {
  ctx.save();

  ctx.resetTransform();
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.restore();
}

function render() {
  fpsGraph.begin();

  // Clean last frame
  clean();
  // Render path
  drawPath();
  // Render start point
  drawPathAnchor();
  // Render scene
  drawRobot(robot.x, robot.y, robot.yaw);

  fpsGraph.end();
}

function drawRobot(x: number, y: number, theta: number = 0) {
  const scale = sizes.pixelRatio * transform.scale;

  ctx.save();

  ctx.setTransform(
    scale,
    0,
    0,
    scale,
    transform.x * sizes.pixelRatio,
    transform.y * sizes.pixelRatio,
  );

  // Translate to map position
  ctx.translate(x, y);

  // SafetyDistance
  ctx.save();

  ctx.lineWidth = 1;
  ctx.setLineDash([8, 4]);
  ctx.fillStyle = 'oklch(96.8% 0.007 247.896 / 80%)';
  ctx.strokeStyle = 'oklch(37.2% 0.044 257.287)';

  ctx.beginPath();
  ctx.arc(0, 0, 50, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();

  // Robot size
  ctx.save();

  const radius = 18;

  ctx.fillStyle = 'oklch(86.9% 0.022 252.894)';
  ctx.strokeStyle = 'oklch(37.2% 0.044 257.287)';
  ctx.lineWidth = 2;
  ctx.shadowColor = robot.shadowColor;
  ctx.shadowBlur = robot.shadowBlur * scale;
  ctx.shadowOffsetX = robot.shadowOffsetX * scale;
  ctx.shadowOffsetY = robot.shadowOffsetY * scale;

  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();

  // Cancel the shadow above
  ctx.shadowColor = 'transparent';
  ctx.stroke();

  ctx.restore();

  // Robot heading
  ctx.save();
  const dx = 22;
  const dy = 26;

  ctx.rotate(theta);
  ctx.translate(-dx / 2, -dy / 2);
  ctx.fillStyle = 'oklch(55.4% 0.046 257.417)';
  ctx.strokeStyle = Colors.BLACK;
  ctx.lineWidth = 2;
  ctx.fill(headingPath);
  ctx.restore();

  ctx.restore();
}

const trajectoryPath = new Path2D();
const TRAJECTORY_PATH_COLOR = 'oklch(69.6% 0.17 162.48)';
const TRAJECTORY_PATH_OUTLINE_COLOR = 'oklch(26.2% 0.051 172.552 / 20%)';

function worldToPixel(x: number, y: number) {
  const { origin, resolution, height } = mapMeta;

  return {
    x: (x - origin[0]) / resolution,
    y: height - (y - origin[1]) / resolution,
  };
}

pathData.path.forEach((value, index) => {
  const { x, y } = worldToPixel(value[0], value[1]);

  if (index === 0) {
    trajectoryPath.moveTo(x, y);
  } else {
    trajectoryPath.lineTo(x, y);
  }
});

function drawPath() {
  const pathArr = pathData.path;
  if (!pathArr.length) return;

  const scale = transform.scale * sizes.pixelRatio;

  ctx.save();

  ctx.setTransform(
    scale,
    0,
    0,
    scale,
    transform.x * sizes.pixelRatio,
    transform.y * sizes.pixelRatio,
  );

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.beginPath();
  ctx.strokeStyle = TRAJECTORY_PATH_OUTLINE_COLOR;
  ctx.lineWidth = 9;
  ctx.stroke(trajectoryPath);

  ctx.beginPath();
  ctx.strokeStyle = TRAJECTORY_PATH_COLOR;
  ctx.lineWidth = 3;
  ctx.stroke(trajectoryPath);

  ctx.restore();
}

const pathStart = worldToPixel(
  pathData.path[pathData.path.length - 1][0],
  pathData.path[pathData.path.length - 1][1],
);
const pathEnd = worldToPixel(pathData.path[0][0], pathData.path[0][1]);
const anchorRadius = 10;
const anchorWidth = 5;

function drawPathAnchor() {
  ctx.save();

  const scale = transform.scale * sizes.pixelRatio;

  ctx.setTransform(
    scale,
    0,
    0,
    scale,
    transform.x * sizes.pixelRatio,
    transform.y * sizes.pixelRatio,
  );

  ctx.fillStyle = Colors.WHITE;
  ctx.lineWidth = anchorWidth / scale;

  ctx.strokeStyle = TRAJECTORY_PATH_COLOR;
  ctx.beginPath();
  ctx.arc(pathStart.x, pathStart.y, anchorRadius / scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = 'oklch(70.5% 0.213 47.604)';
  ctx.beginPath();
  ctx.arc(pathEnd.x, pathEnd.y, anchorRadius / scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

const robotGui = pane.addFolder({ title: '🤖 Robot' });
robotGui.addBinding(robot, 'shadowColor', { color: { type: 'int' } }).on('change', render);
robotGui.addBinding(robot, 'shadowBlur', { step: 1, min: 0, max: 100 }).on('change', render);
robotGui.addBinding(robot, 'shadowOffsetX', { step: 1, min: 0, max: 100 }).on('change', render);
robotGui.addBinding(robot, 'shadowOffsetY', { step: 1, min: 0, max: 100 }).on('change', render);
robotGui.addBinding(robot, 'x', { step: 1, min: 0, max: mapMeta.width }).on('change', render);
robotGui.addBinding(robot, 'y', { step: 1, min: 0, max: mapMeta.height }).on('change', render);
robotGui.addBinding(robot, 'yaw', { step: 0.01, min: -Math.PI, max: Math.PI }).on('change', render);
