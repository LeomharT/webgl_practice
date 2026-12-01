import { Colors } from '@blueprintjs/colors';
import OpenSeadragon from 'openseadragon';
import { Pane } from 'tweakpane';

const clamp = (value: number, min: number, max: number) => {
  return Math.max(min, Math.min(value, max));
};

const sizes = {
  width: window.innerWidth,
  height: window.innerHeight,
  pixelRatio: Math.min(2, window.devicePixelRatio),
};

const mapMeta = {
  width: 7865,
  height: 6498,
  origin: [-260.50182054114464, -321.37260119889703, 0],
  resolution: 0.0500000007,
};

const container = document.querySelector('#root') as HTMLDivElement;
container.style.width = '100vw';
container.style.height = '100vh';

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
});
viewer.canvas.style.outline = 'none';

viewer.addHandler('open', () => {
  console.log('DZI loaded');
  viewer.viewport.zoomTo(5);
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
    viewer.viewport.applyConstraints(true);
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
  // Clean last frame
  clean();

  // Render scene
  drawRobot();
}

const robot = {
  shadowColor: Colors.BLACK,
  shadowBlur: 14,
  shadowOffsetX: 6,
  shadowOffsetY: 6,
};

function drawRobot() {
  ctx.save();

  const scale = sizes.pixelRatio * transform.scale;

  ctx.setTransform(
    scale,
    0,
    0,
    scale,
    transform.x * sizes.pixelRatio,
    transform.y * sizes.pixelRatio,
  );
  ctx.fillStyle = Colors.BLUE1;
  ctx.shadowColor = robot.shadowColor;
  ctx.shadowBlur = robot.shadowBlur * scale;
  ctx.shadowOffsetX = robot.shadowOffsetX * scale;
  ctx.shadowOffsetY = robot.shadowOffsetY * scale;

  const s = 200;
  const position = {
    x: mapMeta.width / 2,
    y: mapMeta.height / 2,
  };
  ctx.fillRect(position.x - s / 2, position.y - s / 2, s, s);

  ctx.restore();
}

/**
 * Debug GUI
 */

const pane = new Pane({ title: '🚧🚧🚧🚧🚧🚧 Debug 🚧🚧🚧🚧🚧🚧' });
pane.element.parentElement!.style.width = '280px';

const robotGui = pane.addFolder({ title: '🤖 Robot' });
robotGui.addBinding(robot, 'shadowColor', { color: { type: 'int' } }).on('change', render);
robotGui.addBinding(robot, 'shadowBlur', { step: 1, min: 0, max: 100 }).on('change', render);
robotGui.addBinding(robot, 'shadowOffsetX', { step: 1, min: 0, max: 100 }).on('change', render);
robotGui.addBinding(robot, 'shadowOffsetY', { step: 1, min: 0, max: 100 }).on('change', render);
