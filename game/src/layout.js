// Geometry: every clickable and drawable rectangle, computed from config so
// rendering and input always agree about where things are.

import { CANVAS_WIDTH, CANVAS_HEIGHT, COLS, ROWS, GARDEN, PANEL } from './config.js';

export function plotRect(col, row) {
  return {
    x: GARDEN.x + col * (GARDEN.plotW + GARDEN.gapX),
    y: GARDEN.y + row * (GARDEN.plotH + GARDEN.gapY),
    w: GARDEN.plotW,
    h: GARDEN.plotH,
  };
}

export function plotAtPoint(x, y) {
  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      const r = plotRect(col, row);
      if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return { col, row, index: row * COLS + col, rect: r };
    }
  }
  return null;
}

export function pointIn(r, x, y) {
  return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
}

// Right panel sections, stacked top to bottom.
export function panelSections() {
  const x = PANEL.x;
  const w = PANEL.w;
  let y = PANEL.y;
  const tools = { x, y, w, h: 96 };
  y += 106;
  const seeds = { x, y, w, h: 196 };
  y += 206;
  const harvest = { x, y, w, h: 84 };
  y += 94;
  const calendar = { x, y, w, h: 128 };
  y += 138;
  const endDay = { x: x + 8, y, w: w - 16, h: 52 };
  return { tools, seeds, harvest, calendar, endDay };
}

export function toolRect(i) {
  const s = panelSections().tools;
  const bw = (s.w - 16) / 3;
  return { x: s.x + 8 + i * bw, y: s.y + 30, w: bw - 8, h: 58 };
}

export function seedRowRect(i) {
  const s = panelSections().seeds;
  return { x: s.x + 8, y: s.y + 30 + i * 40, w: s.w - 16, h: 36 };
}

export function seedBuyRect(i) {
  const row = seedRowRect(i);
  return { x: row.x + row.w - 76, y: row.y + 4, w: 68, h: 28 };
}

export function endDayRect() {
  return panelSections().endDay;
}

export function muteRect() {
  return { x: CANVAS_WIDTH - 44, y: 14, w: 30, h: 30 };
}

export { CANVAS_WIDTH, CANVAS_HEIGHT };
