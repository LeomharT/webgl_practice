import OpenSeadragon from 'openseadragon';

const container = document.querySelector('#root') as HTMLDivElement;
container.style.width = '100vw';
container.style.height = '100vh';

const viewer = OpenSeadragon({
  id: 'viewer',
  element: container,
  tileSources: '/map.dzi',
  showNavigationControl: false,
});

viewer.addHandler('open', () => {
  console.log('DZI loaded');
});

viewer.addHandler('open-failed', (event) => {
  console.error(event);
});
