import OpenSeadragon from 'openseadragon';

const clamp = (value: number, min: number, max: number) => {
  return Math.max(min, Math.min(value, max));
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
});
viewer.canvas.style.outline = 'none';

viewer.addHandler('open', () => {
  console.log('DZI loaded');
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
