// The game's state: one plain object, built fresh by newGame() and mutated
// only by simulation.js. Nothing here draws or reads input.

import { COLS, ROWS, PLOT_COUNT, STARTING_COINS, GOAL_COINS, CROP_ORDER } from './config.js';

export function newPlot() {
  return {
    crop: null, // crop id, or null when the bed is empty
    growth: 0, // 0..100, 100 is mature and ready to harvest
    moisture: 40, // 0..100, a crop only grows while this is above 0
    matureDays: 0, // days spent mature; withers after WITHER_AFTER_DAYS
    withered: false,
  };
}

export function newGame(seed) {
  const plots = [];
  for (let i = 0; i < PLOT_COUNT; i += 1) plots.push(newPlot());
  return {
    seed,
    day: 1,
    seasonIndex: 0, // 0 spring, 1 summer, 2 autumn, 3 winter
    dayInSeason: 1,
    year: 1,
    coins: STARTING_COINS,
    goal: GOAL_COINS,
    goalReached: false,
    seeds: { radish: 2, carrot: 2, tomato: 1, pumpkin: 0 },
    harvested: { radish: 0, carrot: 0, tomato: 0, pumpkin: 0 },
    plots,
    selectedTool: 'can',
    selectedSeed: 'radish',
    hoverPlot: -1,
    cursor: { x: -1, y: -1, inside: false },
    message: 'Welcome to Sunpatch Garden! Plant a seed, water it, harvest it.',
    messageAge: 0,
    stats: { planted: 0, watered: 0, harvested: 0, earned: 0, daysPlayed: 0 },
    // transient effects, never saved: water droplets and floating "+5" labels
    droplets: [],
    floats: [],
    // which plot the pointer is pressing, for the watering animation
    watering: -1,
  };
}

export function plotAt(state, col, row) {
  if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return null;
  return state.plots[row * COLS + col];
}

export function plotIndex(col, row) {
  return row * COLS + col;
}

export function isMature(plot) {
  return plot.crop !== null && !plot.withered && plot.growth >= 100;
}

export function growthStage(plot) {
  if (plot.crop === null || plot.withered) return 0;
  if (plot.growth >= 100) return 3;
  if (plot.growth >= 55) return 2;
  if (plot.growth >= 15) return 1;
  return 0;
}

export function seasonOf(state) {
  return state.seasonIndex;
}

export function yearDay(state) {
  return state.seasonIndex * 7 + state.dayInSeason;
}

export function seedCount(state) {
  return CROP_ORDER.reduce((sum, id) => sum + state.seeds[id], 0);
}
