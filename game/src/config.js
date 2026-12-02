// Sunpatch Garden — all tuning in one place: crops, seasons, tools and prices.
// Every number here is the game's own design; nothing is copied from another game.

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 800;

export const COLS = 4;
export const ROWS = 3;
export const PLOT_COUNT = COLS * ROWS;

// A season lasts this many days; four seasons make one year.
export const DAYS_PER_SEASON = 7;
export const STARTING_COINS = 30;
export const GOAL_COINS = 150;

// A mature crop left unharvested for this many days withers.
export const WITHER_AFTER_DAYS = 2;

// Crops: days to mature, seed price, sell price, colours for every growth stage.
export const CROPS = {
  radish: {
    id: 'radish',
    name: 'Radish',
    days: 1,
    seedPrice: 2,
    sellPrice: 5,
    leaf: '#3f9e4d',
    leafDark: '#2c7a38',
    fruit: '#e14b5a',
    fruitDark: '#b23440',
    blurb: 'Fast and cheerful. Ready tomorrow.',
  },
  carrot: {
    id: 'carrot',
    name: 'Carrot',
    days: 2,
    seedPrice: 3,
    sellPrice: 8,
    leaf: '#58a34a',
    leafDark: '#3e7d33',
    fruit: '#ef8f2e',
    fruitDark: '#c96f16',
    blurb: 'Steady and sweet. Hardy in winter.',
  },
  tomato: {
    id: 'tomato',
    name: 'Tomato',
    days: 3,
    seedPrice: 5,
    sellPrice: 14,
    leaf: '#3d8b40',
    leafDark: '#2a6b2e',
    fruit: '#e23b2e',
    fruitDark: '#a92418',
    blurb: 'Loves the summer sun. Worth the wait.',
  },
  pumpkin: {
    id: 'pumpkin',
    name: 'Pumpkin',
    days: 4,
    seedPrice: 8,
    sellPrice: 25,
    leaf: '#4c8a3f',
    leafDark: '#356b2a',
    fruit: '#f08c1e',
    fruitDark: '#c96a0c',
    blurb: 'Slow and grand. Autumn pays double.',
  },
};

export const CROP_ORDER = ['radish', 'carrot', 'tomato', 'pumpkin'];

// Seasons: growth speed, how fast soil dries, the featured crop that sells double,
// and the palette the garden wears while the season lasts.
export const SEASONS = [
  {
    id: 'spring',
    name: 'Spring',
    growth: 1.0,
    dryPerDay: 35,
    featured: 'radish',
    sky: ['#bfe3f0', '#e8f6df'],
    grass: '#7cbf5a',
    grassDark: '#5da244',
    accent: '#e8879c',
  },
  {
    id: 'summer',
    name: 'Summer',
    growth: 1.25,
    dryPerDay: 50,
    featured: 'tomato',
    sky: ['#a8d8f0', '#fdf3c9'],
    grass: '#68b84e',
    grassDark: '#4f9c38',
    accent: '#f2a541',
  },
  {
    id: 'autumn',
    name: 'Autumn',
    growth: 0.75,
    dryPerDay: 30,
    featured: 'pumpkin',
    sky: ['#f0d3a0', '#f7e8c8'],
    grass: '#a8a04e',
    grassDark: '#8a8240',
    accent: '#d96c2c',
  },
  {
    id: 'winter',
    name: 'Winter',
    growth: 0.5,
    dryPerDay: 20,
    featured: 'carrot',
    sky: ['#c3d5e8', '#eef3f8'],
    grass: '#8fae7a',
    grassDark: '#74955f',
    accent: '#7fa8c9',
  },
];

export const TOOLS = {
  hand: { id: 'hand', name: 'Hand', key: 'H', blurb: 'Plant a seed, harvest a ripe crop.' },
  can: { id: 'can', name: 'Watering Can', key: 'C', blurb: 'Water a bed so its crop can grow.' },
  shovel: { id: 'shovel', name: 'Shovel', key: 'X', blurb: 'Clear a withered plant.' },
};

// Garden geometry (canvas coordinates).
export const GARDEN = {
  x: 28,
  y: 92,
  cols: COLS,
  rows: ROWS,
  plotW: 182,
  plotH: 196,
  gapX: 14,
  gapY: 14,
};

export const PANEL = {
  x: 824,
  y: 92,
  w: 428,
  h: 648,
};
