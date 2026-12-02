// Mouse and keyboard for Sunpatch Garden. Clicking is the main way to play;
// the keyboard mirrors every action so the game is fully playable both ways.

import { CROPS, CROP_ORDER, TOOLS } from './config.js';
import { plotAtPoint, pointIn, toolRect, seedRowRect, seedBuyRect, endDayRect } from './layout.js';
import { canvasPoint } from './render.js';
import {
  plantSeed, waterPlot, harvestCrop, clearPlot, buySeed, endDay,
} from './simulation.js';
import { isMature } from './state.js';

const TOOL_ORDER = ['hand', 'can', 'shovel'];

function spawnDroplets(state, rect) {
  for (let i = 0; i < 9; i += 1) {
    state.droplets.push({
      x: rect.x + rect.w / 2 + (i - 4) * 9,
      y: rect.y + 30 + (i % 3) * 8,
      r: 2.5 + (i % 2),
      vy: 2 + (i % 3),
      life: 1,
    });
  }
}

function actOnPlot(state, index, sound) {
  const plot = state.plots[index];
  if (!plot) return;
  if (state.selectedTool === 'can') {
    const rect = { x: 0, y: 0, w: 0, h: 0 };
    const col = index % 4;
    const row = Math.floor(index / 4);
    const pr = { x: 28 + col * 196, y: 92 + row * 210, w: 182, h: 196 };
    if (waterPlot(state, index)) {
      spawnDroplets(state, pr);
      state.watering = index;
      sound.water();
    } else {
      sound.error();
    }
    return;
  }
  if (state.selectedTool === 'shovel') {
    if (clearPlot(state, index)) sound.plant();
    else sound.error();
    return;
  }
  // hand: harvest a ripe crop, otherwise plant the selected seed
  if (isMature(plot)) {
    const price = harvestCrop(state, index);
    if (price > 0) {
      const col = index % 4;
      const row = Math.floor(index / 4);
      state.floats.push({
        text: `+${price}`,
        x: 28 + col * 196 + 91,
        y: 92 + row * 210 + 60,
        life: 1,
      });
      sound.harvest();
    }
    return;
  }
  if (plot.crop === null) {
    if (plantSeed(state, index)) sound.plant();
    else sound.error();
    return;
  }
  sound.error();
}

export function attachInput(state, canvas, sound) {
  function updateHover(p) {
    state.cursor = { x: p.x, y: p.y, inside: true };
    const hit = plotAtPoint(p.x, p.y);
    state.hoverPlot = hit ? hit.index : -1;
  }

  canvas.addEventListener('mousemove', (evt) => {
    updateHover(canvasPoint(evt, canvas));
  });
  canvas.addEventListener('mouseleave', () => {
    state.cursor.inside = false;
    state.hoverPlot = -1;
    state.watering = -1;
  });
  canvas.addEventListener('mousedown', (evt) => {
    if (evt.button !== 0) return;
    sound.unlock();
    const p = canvasPoint(evt, canvas);
    updateHover(p);
    // End Day button
    if (pointIn(endDayRect(), p.x, p.y)) {
      endDay(state);
      sound.day();
      return;
    }
    // Tool buttons
    for (let i = 0; i < TOOL_ORDER.length; i += 1) {
      if (pointIn(toolRect(i), p.x, p.y)) {
        state.selectedTool = TOOL_ORDER[i];
        sound.click();
        return;
      }
    }
    // Seed shop rows and buy buttons
    for (let i = 0; i < CROP_ORDER.length; i += 1) {
      if (pointIn(seedBuyRect(i), p.x, p.y)) {
        if (buySeed(state, CROP_ORDER[i])) sound.coin();
        else sound.error();
        return;
      }
      if (pointIn(seedRowRect(i), p.x, p.y)) {
        state.selectedSeed = CROP_ORDER[i];
        state.selectedTool = 'hand';
        sound.click();
        return;
      }
    }
    // Garden beds
    const hit = plotAtPoint(p.x, p.y);
    if (hit) actOnPlot(state, hit.index, sound);
  });
  canvas.addEventListener('mouseup', () => {
    state.watering = -1;
  });

  window.addEventListener('keydown', (evt) => {
    const k = evt.key.toLowerCase();
    if (k >= '1' && k <= '4') {
      state.selectedSeed = CROP_ORDER[Number(k) - 1];
      state.selectedTool = 'hand';
      sound.click();
      return;
    }
    if (k === 'c') { state.selectedTool = 'can'; sound.click(); return; }
    if (k === 'h') { state.selectedTool = 'hand'; sound.click(); return; }
    if (k === 'x') { state.selectedTool = 'shovel'; sound.click(); return; }
    if (k === 'm') { sound.toggleMute(); return; }
    if (k === 'n') { endDay(state); sound.day(); return; }
    if (k === 'enter' || k === ' ') {
      if (state.hoverPlot >= 0) {
        actOnPlot(state, state.hoverPlot, sound);
        evt.preventDefault();
      }
      return;
    }
    if (k.startsWith('arrow')) {
      let idx = state.hoverPlot < 0 ? 0 : state.hoverPlot;
      const col = idx % 4;
      const row = Math.floor(idx / 4);
      if (k === 'arrowleft') idx = row * 4 + Math.max(0, col - 1);
      if (k === 'arrowright') idx = row * 4 + Math.min(3, col + 1);
      if (k === 'arrowup') idx = Math.max(0, row - 1) * 4 + col;
      if (k === 'arrowdown') idx = Math.min(2, row + 1) * 4 + col;
      state.hoverPlot = idx;
      const pr = plotAtPoint(28 + (idx % 4) * 196 + 91, 92 + Math.floor(idx / 4) * 210 + 98);
      if (pr) state.cursor = { x: 28 + (idx % 4) * 196 + 91, y: 92 + Math.floor(idx / 4) * 210 + 98, inside: true };
      evt.preventDefault();
    }
  });
}

export { TOOLS, CROPS };
