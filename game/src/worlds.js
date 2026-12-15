// The eight worlds of the Twinlight Atlas. Each world owns a palette, a skyline
// silhouette style and a cast of props; sixteen scenes are painted in every world.
export const WORLDS = [
  {
    id: 'harbor', name: 'Lantern Harbor', tagline: 'Paper lights over quiet water',
    sky: ['#1d2a52', '#3a4a7d', '#c96f4a'], ground: '#16324a', ground2: '#0f2438',
    silhouette: '#101c33', accent: '#ffb454', horizon: 0.62, backdrop: 'harbor',
    props: ['lantern', 'boat', 'buoy', 'gull', 'crate', 'rope', 'star', 'flag', 'fish', 'anchor', 'lamp', 'shell'],
    colors: ['#ffb454', '#ff7a59', '#ffd97a', '#7ad0c9', '#f4f1de', '#e4572e', '#9bc4e2'],
  },
  {
    id: 'garden', name: 'Paper Garden', tagline: 'Folded flowers that never wilt',
    sky: ['#bfe3f0', '#e8f6df', '#fdf3d8'], ground: '#7fb069', ground2: '#5d8f4e',
    silhouette: '#4a7c59', accent: '#ef476f', horizon: 0.66, backdrop: 'garden',
    props: ['flower', 'tree', 'butterfly', 'mushroom', 'bee', 'leaf', 'pot', 'bird', 'sun', 'cloud', 'snail', 'kite'],
    colors: ['#ef476f', '#ffd166', '#06d6a0', '#118ab2', '#f78c6b', '#c77dff', '#ffffff'],
  },
  {
    id: 'market', name: 'Clockwork Market', tagline: 'Gears, stalls and ticking bargains',
    sky: ['#2b2118', '#57402a', '#a9713f'], ground: '#4a3421', ground2: '#38271a',
    silhouette: '#241a10', accent: '#f2c14e', horizon: 0.6, backdrop: 'market',
    props: ['gear', 'clock', 'stall', 'key', 'lamp', 'crate', 'bottle', 'hat', 'coin', 'flag', 'bell', 'wheel'],
    colors: ['#f2c14e', '#c97b3f', '#8ecae6', '#e4572e', '#ede0d4', '#7fb069', '#bc6c25'],
  },
  {
    id: 'reef', name: 'Coral Reef', tagline: 'A slow city under blue glass',
    sky: ['#062a4a', '#0a4d68', '#128091'], ground: '#0a3a52', ground2: '#062a3d',
    silhouette: '#04263b', accent: '#ff8fa3', horizon: 0.78, backdrop: 'reef',
    props: ['fish', 'coral', 'shell', 'starfish', 'bubble', 'turtle', 'seaweed', 'pearl', 'crab', 'anchor', 'jelly', 'boat'],
    colors: ['#ff8fa3', '#ffd166', '#7ad0c9', '#f4f1de', '#ff7a59', '#c77dff', '#06d6a0'],
  },
  {
    id: 'alpine', name: 'Alpine Village', tagline: 'Snow roofs and chimney smoke',
    sky: ['#274060', '#5b84ae', '#d9e6f2'], ground: '#eef4f8', ground2: '#cfdde8',
    silhouette: '#33506e', accent: '#e4572e', horizon: 0.64, backdrop: 'alpine',
    props: ['house', 'pine', 'snowman', 'lamp', 'sled', 'star', 'cloud', 'bird', 'flag', 'bell', 'mug', 'moon'],
    colors: ['#e4572e', '#f2c14e', '#33506e', '#ffffff', '#7fb069', '#c97b3f', '#9bc4e2'],
  },
  {
    id: 'observatory', name: 'Desert Observatory', tagline: 'Brass telescopes, patient stars',
    sky: ['#191233', '#3b2a63', '#b5654d'], ground: '#8a5a3b', ground2: '#6e452b',
    silhouette: '#241743', accent: '#ffd97a', horizon: 0.68, backdrop: 'desert',
    props: ['telescope', 'star', 'moon', 'cactus', 'dome', 'lantern', 'rock', 'comet', 'flag', 'bottle', 'key', 'owl'],
    colors: ['#ffd97a', '#f4f1de', '#c97b3f', '#7ad0c9', '#e4572e', '#c77dff', '#ffb454'],
  },
  {
    id: 'bookshop', name: 'Rainy Bookshop', tagline: 'Warm windows on a wet street',
    sky: ['#232a35', '#3d4a5c', '#7a8ba0'], ground: '#2e3844', ground2: '#222a33',
    silhouette: '#171e27', accent: '#ffb454', horizon: 0.58, backdrop: 'bookshop',
    props: ['book', 'lamp', 'umbrella', 'cup', 'cat', 'window', 'sign', 'plant', 'clock', 'key', 'hat', 'bird'],
    colors: ['#ffb454', '#e4572e', '#7ad0c9', '#f4f1de', '#c77dff', '#ffd166', '#9bc4e2'],
  },
  {
    id: 'farm', name: 'Moonlit Farm', tagline: 'Hay, fences and one awake owl',
    sky: ['#14213d', '#2c4470', '#6a7fa8'], ground: '#33512e', ground2: '#26401f',
    silhouette: '#0e1a2e', accent: '#ffd97a', horizon: 0.66, backdrop: 'farm',
    props: ['barn', 'cow', 'hay', 'fence', 'owl', 'moon', 'star', 'tree', 'bucket', 'flower', 'lamp', 'cloud'],
    colors: ['#ffd97a', '#e4572e', '#f4f1de', '#ffb454', '#7fb069', '#c97b3f', '#9bc4e2'],
  },
];
export const SCENE_NAMES = [
  'First Light', 'The Quiet Hour', 'Market Day', 'After the Rain',
  'Golden Minute', 'Last Lantern', 'Second Look', 'The Twin Hour',
  'Paper Moon', 'Quiet Corners', 'Bright Interval', 'The Long Look',
  'Almost Identical', 'Hidden in Plain Sight', 'The Final Glance', 'Atlas End',
];
export const worldById = (id) => WORLDS.find((w) => w.id === id);
