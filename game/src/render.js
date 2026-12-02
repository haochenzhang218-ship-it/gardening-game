// Sunpatch Garden — everything the player sees, drawn in code on one canvas.
// No images, no fonts from the network: shapes, gradients and system fonts only.

import {
  CANVAS_WIDTH, CANVAS_HEIGHT, CROPS, CROP_ORDER, SEASONS, TOOLS, GARDEN, PANEL,
} from './config.js';
import { growthStage, isMature, seedCount } from './state.js';
import { season, featuredCrop, sellPrice } from './simulation.js';
import { plotRect, panelSections, toolRect, seedRowRect, seedBuyRect, endDayRect, pointIn } from './layout.js';

const TOOL_ORDER = ['hand', 'can', 'shovel'];

function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
}

function leaf(ctx, x, y, angle, len, wid, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, wid / 2, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function coin(ctx, x, y, r) {
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
  g.addColorStop(0, '#ffe98a');
  g.addColorStop(0.6, '#f5b81e');
  g.addColorStop(1, '#d18f0e');
  ctx.fillStyle = g;
  circle(ctx, x, y, r);
  ctx.fill();
  ctx.strokeStyle = '#a86f08';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#a86f08';
  ctx.font = `bold ${Math.round(r * 1.1)}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('¢', x, y + 1);
}

/** A watering can, side view, spout pointing up-right. */
export function drawCan(ctx, x, y, s, tilt, color = '#4a90c2') {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(s, s);
  ctx.fillStyle = color;
  // body
  ctx.beginPath();
  ctx.moveTo(-16, -8);
  ctx.lineTo(14, -8);
  ctx.lineTo(10, 14);
  ctx.lineTo(-12, 14);
  ctx.closePath();
  ctx.fill();
  // spout
  ctx.strokeStyle = color;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(12, -2);
  ctx.quadraticCurveTo(28, -14, 34, -26);
  ctx.stroke();
  // rose head
  ctx.fillStyle = color;
  circle(ctx, 36, -28, 6);
  ctx.fill();
  // handle
  ctx.strokeStyle = '#35719e';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(-16, 3, 10, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();
  ctx.restore();
}

function drawShovel(ctx, x, y, s, color = '#8a6b45') {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.strokeStyle = color;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(0, 6);
  ctx.stroke();
  ctx.fillStyle = '#6d7c8a';
  ctx.beginPath();
  ctx.moveTo(-8, 4);
  ctx.lineTo(8, 4);
  ctx.lineTo(5, 18);
  ctx.quadraticCurveTo(0, 22, -5, 18);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawHand(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = '#f2c89b';
  // palm
  rr(ctx, -9, -2, 18, 16, 7);
  ctx.fill();
  // fingers
  for (let i = 0; i < 4; i += 1) {
    rr(ctx, -9 + i * 4.6, -12, 4, 12, 2);
    ctx.fill();
  }
  // thumb
  ctx.save();
  ctx.translate(-11, 4);
  ctx.rotate(0.7);
  rr(ctx, -2.5, -8, 5, 12, 2.5);
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

/**
 * Draw one crop plant at (x, y) — y is the soil line — at scale s.
 * stage 0 seed, 1 sprout, 2 growing, 3 mature. sway bends the leaves.
 */
export function drawPlant(ctx, cropId, stage, x, y, s, sway, withered) {
  const crop = CROPS[cropId];
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  if (withered) {
    ctx.strokeStyle = '#8a6b3a';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(6 * sway, -14, 14 * sway, -18);
    ctx.stroke();
    ctx.fillStyle = '#a07c46';
    leaf(ctx, 12 * sway, -16, 0.9, 12, 5, '#a07c46');
    leaf(ctx, -2, -10, -0.9, 10, 5, '#8a6b3a');
    ctx.restore();
    return;
  }
  if (stage === 0) {
    ctx.fillStyle = '#5d4030';
    circle(ctx, -6, -2, 2.5); ctx.fill();
    circle(ctx, 5, -3, 2.5); ctx.fill();
    circle(ctx, 0, -6, 2.5); ctx.fill();
    ctx.restore();
    return;
  }
  const lean = sway * 0.12;
  // stem
  ctx.strokeStyle = crop.leafDark;
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  const top = stage === 1 ? -14 : stage === 2 ? -26 : -34;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(lean * 30, top * 0.6, lean * 40, top);
  ctx.stroke();
  if (stage === 1) {
    leaf(ctx, -2, -10, -0.8, 12, 6, crop.leaf);
    leaf(ctx, 3, -11, 0.8, 12, 6, crop.leaf);
  } else if (stage === 2) {
    leaf(ctx, -4, -14, -0.9, 16, 7, crop.leaf);
    leaf(ctx, 5, -16, 0.9, 16, 7, crop.leafDark);
    leaf(ctx, 0, -24, 0.1, 14, 6, crop.leaf);
    if (cropId === 'radish' || cropId === 'carrot') {
      ctx.fillStyle = crop.fruit;
      circle(ctx, 0, -3, 5); ctx.fill();
    }
    if (cropId === 'tomato') {
      ctx.fillStyle = '#7fb069';
      circle(ctx, -5, -20, 3); ctx.fill();
      circle(ctx, 6, -22, 3); ctx.fill();
    }
    if (cropId === 'pumpkin') {
      ctx.fillStyle = '#f2c94c';
      circle(ctx, 0, -26, 4); ctx.fill();
    }
  } else {
    if (cropId === 'radish') {
      leaf(ctx, -6, -22, -0.7, 20, 8, crop.leaf);
      leaf(ctx, 7, -24, 0.7, 20, 8, crop.leafDark);
      leaf(ctx, 0, -30, 0, 18, 7, crop.leaf);
      ctx.fillStyle = crop.fruit;
      circle(ctx, 0, -8, 11); ctx.fill();
      ctx.fillStyle = crop.fruitDark;
      circle(ctx, -4, -11, 3.5); ctx.fill();
    } else if (cropId === 'carrot') {
      for (let i = 0; i < 5; i += 1) {
        const a = -1.1 + i * 0.55;
        leaf(ctx, 0, -16, a, 22, 4, i % 2 ? crop.leaf : crop.leafDark);
      }
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.moveTo(-7, -4);
      ctx.lineTo(7, -4);
      ctx.lineTo(0, 12);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = crop.fruitDark;
      ctx.fillRect(-7, -5, 14, 3);
    } else if (cropId === 'tomato') {
      leaf(ctx, -10, -18, -0.9, 20, 9, crop.leaf);
      leaf(ctx, 11, -20, 0.9, 20, 9, crop.leafDark);
      leaf(ctx, 0, -30, 0.1, 18, 8, crop.leaf);
      ctx.fillStyle = crop.fruit;
      circle(ctx, -9, -8, 8); ctx.fill();
      circle(ctx, 9, -10, 8); ctx.fill();
      circle(ctx, 0, -16, 7); ctx.fill();
      ctx.fillStyle = crop.fruitDark;
      circle(ctx, -11, -11, 2.5); ctx.fill();
      circle(ctx, 7, -13, 2.5); ctx.fill();
    } else {
      leaf(ctx, -12, -14, -1.0, 22, 12, crop.leaf);
      leaf(ctx, 13, -16, 1.0, 22, 12, crop.leafDark);
      leaf(ctx, 0, -22, 0.2, 20, 11, crop.leaf);
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.ellipse(0, -4, 15, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = crop.fruitDark;
      ctx.lineWidth = 1.5;
      for (const dx of [-7, 0, 7]) {
        ctx.beginPath();
        ctx.ellipse(dx, -4, 3, 11, 0, -0.4, 0.4);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

function drawBed(ctx, state, index, t) {
  const col = index % 4;
  const row = Math.floor(index / 4);
  const r = plotRect(col, row);
  const plot = state.plots[index];
  const s = season(state);
  // soil: wet beds are dark, dry beds pale and cracked
  const wet = plot.moisture / 100;
  const soilTop = wet > 0.5 ? '#6b4a2f' : wet > 0.15 ? '#7d5a38' : '#93744a';
  const soilBottom = wet > 0.5 ? '#4e3319' : wet > 0.15 ? '#5f4226' : '#7a5c36';
  const g = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
  g.addColorStop(0, soilTop);
  g.addColorStop(1, soilBottom);
  ctx.fillStyle = g;
  rr(ctx, r.x, r.y, r.w, r.h, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // furrows
  ctx.strokeStyle = 'rgba(0,0,0,0.12)';
  ctx.lineWidth = 3;
  for (let i = 1; i <= 3; i += 1) {
    const fy = r.y + (r.h / 4) * i;
    ctx.beginPath();
    ctx.moveTo(r.x + 12, fy);
    ctx.lineTo(r.x + r.w - 12, fy);
    ctx.stroke();
  }
  // dry cracks
  if (wet <= 0.15 && plot.crop !== null) {
    ctx.strokeStyle = 'rgba(60,40,20,0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(r.x + 40, r.y + 30);
    ctx.lineTo(r.x + 70, r.y + 60);
    ctx.lineTo(r.x + 55, r.y + 95);
    ctx.moveTo(r.x + 120, r.y + 40);
    ctx.lineTo(r.x + 100, r.y + 80);
    ctx.stroke();
  }
  // the plant
  if (plot.crop !== null) {
    const stage = growthStage(plot);
    const cx = r.x + r.w / 2;
    const baseY = r.y + r.h - 42;
    const sway = Math.sin(t / 900 + index * 1.7);
    drawPlant(ctx, plot.crop, stage, cx, baseY, 1.5, sway, plot.withered);
    // growth ring under a growing crop
    if (!plot.withered && !isMature(plot)) {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      rr(ctx, cx - 34, r.y + r.h - 26, 68, 10, 5);
      ctx.fill();
      ctx.fillStyle = '#58a34a';
      rr(ctx, cx - 32, r.y + r.h - 24, 64 * (plot.growth / 100), 6, 3);
      ctx.fill();
    }
    // ripe glow + tag
    if (isMature(plot)) {
      ctx.strokeStyle = '#ffd94d';
      ctx.lineWidth = 3;
      rr(ctx, r.x + 4, r.y + 4, r.w - 8, r.h - 8, 13);
      ctx.stroke();
      ctx.fillStyle = '#ffd94d';
      rr(ctx, cx - 34, r.y + 10, 68, 20, 10);
      ctx.fill();
      ctx.fillStyle = '#5a3a08';
      ctx.font = 'bold 12px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('READY!', cx, r.y + 21);
    }
    if (plot.withered) {
      ctx.fillStyle = 'rgba(90,60,20,0.85)';
      rr(ctx, cx - 40, r.y + 10, 80, 20, 10);
      ctx.fill();
      ctx.fillStyle = '#ffe9b0';
      ctx.font = 'bold 12px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('WITHERED', cx, r.y + 21);
    }
    // thirsty droplet, drawn as a teardrop (no emoji font needed)
    if (!plot.withered && !isMature(plot) && plot.moisture <= 0) {
      const dx = r.x + r.w - 22;
      const dy = r.y + 12;
      ctx.fillStyle = '#4a90c2';
      ctx.beginPath();
      ctx.moveTo(dx, dy);
      ctx.quadraticCurveTo(dx + 8, dy + 10, dx, dy + 16);
      ctx.quadraticCurveTo(dx - 8, dy + 10, dx, dy);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      circle(ctx, dx - 2.5, dy + 9, 2);
      ctx.fill();
    }
  } else {
    // empty bed: faint seed hint
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.font = 'italic 13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('empty bed', r.x + r.w / 2, r.y + r.h / 2);
  }
  // hover outline
  if (state.hoverPlot === index) {
    ctx.strokeStyle = state.selectedTool === 'can' ? '#4a90c2' : '#ffd94d';
    ctx.lineWidth = 3;
    rr(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 14);
    ctx.stroke();
  }
}

function drawTopBar(ctx, state) {
  ctx.fillStyle = '#fdf6e3';
  ctx.fillRect(0, 0, CANVAS_WIDTH, 72);
  ctx.fillStyle = '#e8d9b0';
  ctx.fillRect(0, 70, CANVAS_WIDTH, 2);
  // title with a little sun
  ctx.fillStyle = '#f2a541';
  circle(ctx, 52, 36, 16);
  ctx.fill();
  ctx.fillStyle = '#d18f0e';
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    ctx.strokeStyle = '#f2a541';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(52 + Math.cos(a) * 20, 36 + Math.sin(a) * 20);
    ctx.lineTo(52 + Math.cos(a) * 25, 36 + Math.sin(a) * 25);
    ctx.stroke();
  }
  ctx.fillStyle = '#4a3b22';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('Sunpatch Garden', 78, 38);
  // day and season
  const s = season(state);
  ctx.font = '20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#6b5a3a';
  ctx.fillText(`Day ${state.day}  ·  ${s.name} ${state.dayInSeason}/${7}  ·  Year ${state.year}`, 640, 30);
  ctx.font = 'italic 14px Georgia, serif';
  ctx.fillStyle = s.accent;
  ctx.fillText(`${CROPS[s.featured].name} pays double this season`, 640, 54);
  // coins and goal
  coin(ctx, 1000, 30, 14);
  ctx.fillStyle = '#4a3b22';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${state.coins}`, 1020, 31);
  ctx.font = '14px Georgia, serif';
  ctx.fillStyle = '#6b5a3a';
  ctx.fillText(`Goal ${state.goal} coins`, 1000, 54);
  const gw = 130;
  ctx.fillStyle = '#e8dcc0';
  rr(ctx, 1120, 22, gw, 12, 6);
  ctx.fill();
  ctx.fillStyle = state.goalReached ? '#58a34a' : '#f2a541';
  rr(ctx, 1120, 22, gw * Math.min(1, state.coins / state.goal), 12, 6);
  ctx.fill();
  if (state.goalReached) {
    ctx.fillStyle = '#2c7a38';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.fillText('GOAL!', 1120, 52);
  }
}

function drawPanelCard(ctx, rect, title) {
  ctx.fillStyle = '#fdf6e3';
  rr(ctx, rect.x, rect.y, rect.w, rect.h, 14);
  ctx.fill();
  ctx.strokeStyle = '#e8d9b0';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#4a3b22';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, rect.x + 12, rect.y + 15);
}

function drawTools(ctx, state) {
  const sec = panelSections().tools;
  drawPanelCard(ctx, sec, 'Tools');
  TOOL_ORDER.forEach((id, i) => {
    const r = toolRect(i);
    const tool = TOOLS[id];
    const selected = state.selectedTool === id;
    ctx.fillStyle = selected ? '#ffe9a8' : '#f3ead0';
    rr(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.strokeStyle = selected ? '#d18f0e' : '#d9cba6';
    ctx.lineWidth = selected ? 2.5 : 1.5;
    ctx.stroke();
    const cx = r.x + r.w / 2;
    if (id === 'hand') drawHand(ctx, cx, r.y + 26, 1.1);
    if (id === 'can') drawCan(ctx, cx, r.y + 26, 0.9, -0.25);
    if (id === 'shovel') drawShovel(ctx, cx, r.y + 26, 1.1);
    ctx.fillStyle = '#4a3b22';
    ctx.font = 'bold 12px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(tool.name, cx, r.y + r.h - 10);
  });
}

function drawSeeds(ctx, state) {
  const sec = panelSections().seeds;
  drawPanelCard(ctx, sec, 'Seed Shop — click a row to pick it, + to buy');
  CROP_ORDER.forEach((id, i) => {
    const crop = CROPS[id];
    const row = seedRowRect(i);
    const selected = state.selectedSeed === id && state.selectedTool === 'hand';
    ctx.fillStyle = selected ? '#e6f4d8' : i % 2 ? '#fbf3dd' : '#fdf6e3';
    rr(ctx, row.x, row.y, row.w, row.h, 8);
    ctx.fill();
    drawPlant(ctx, id, 3, row.x + 26, row.y + 30, 0.55, 0, false);
    ctx.fillStyle = '#4a3b22';
    ctx.font = 'bold 14px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(crop.name, row.x + 48, row.y + 12);
    ctx.font = '12px Georgia, serif';
    ctx.fillStyle = '#6b5a3a';
    ctx.fillText(`${crop.days}d · sells ${sellPrice(state, id)}c${featuredCrop(state) === id ? ' ★×2' : ''}`, row.x + 48, row.y + 26);
    ctx.font = 'bold 14px Georgia, serif';
    ctx.fillStyle = '#4a3b22';
    ctx.textAlign = 'right';
    ctx.fillText(`×${state.seeds[id]}`, row.x + row.w - 84, row.y + 18);
    const buy = seedBuyRect(i);
    const afford = state.coins >= crop.seedPrice;
    ctx.fillStyle = afford ? '#58a34a' : '#c9c2ae';
    rr(ctx, buy.x, buy.y, buy.w, buy.h, 7);
    ctx.fill();
    coin(ctx, buy.x + 14, buy.y + 14, 8);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(`+ ${crop.seedPrice}`, buy.x + 26, buy.y + 15);
  });
}

function drawHarvest(ctx, state) {
  const sec = panelSections().harvest;
  drawPanelCard(ctx, sec, 'Harvest Basket');
  CROP_ORDER.forEach((id, i) => {
    const x = sec.x + 60 + i * 100;
    drawPlant(ctx, id, 3, x, sec.y + 58, 0.6, 0, false);
    ctx.fillStyle = '#4a3b22';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(`×${state.harvested[id]}`, x, sec.y + 74);
  });
}

function drawCalendar(ctx, state) {
  const sec = panelSections().calendar;
  drawPanelCard(ctx, sec, 'Season Calendar');
  const colW = (sec.w - 24) / 4;
  SEASONS.forEach((s, si) => {
    const cx = sec.x + 12 + colW * si + colW / 2;
    const current = si === state.seasonIndex;
    if (current) {
      ctx.fillStyle = '#ffefd0';
      rr(ctx, sec.x + 12 + colW * si + 2, sec.y + 26, colW - 4, 96, 10);
      ctx.fill();
    }
    ctx.fillStyle = current ? s.accent : '#8a7a58';
    ctx.font = `bold ${current ? 14 : 12}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.fillText(s.name, cx, sec.y + 42);
    ctx.font = '11px Georgia, serif';
    ctx.fillStyle = '#6b5a3a';
    ctx.fillText(`×2 ${CROPS[s.featured].name}`, cx, sec.y + 58);
    for (let d = 0; d < 7; d += 1) {
      const dx = cx - 30 + d * 10;
      const dy = sec.y + 76;
      const done = si < state.seasonIndex || (si === state.seasonIndex && d < state.dayInSeason - 1);
      const isToday = si === state.seasonIndex && d === state.dayInSeason - 1;
      ctx.fillStyle = isToday ? s.accent : done ? '#8a7a58' : '#fff';
      circle(ctx, dx, dy, isToday ? 6 : 4.5);
      ctx.fill();
      ctx.strokeStyle = '#b09d72';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.font = '11px Georgia, serif';
    ctx.fillStyle = '#8a7a58';
    ctx.fillText(si < state.seasonIndex ? 'done' : si === state.seasonIndex ? `day ${state.dayInSeason}` : 'ahead', cx, sec.y + 100);
  });
}

function drawEndDay(ctx, state) {
  const r = endDayRect();
  const ripe = state.plots.filter(isMature).length;
  ctx.fillStyle = '#e8873c';
  rr(ctx, r.x, r.y, r.w, r.h, 12);
  ctx.fill();
  ctx.fillStyle = '#c25e14';
  rr(ctx, r.x, r.y + r.h - 6, r.w, 6, 3);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(ripe > 0 ? `Harvest ${ripe} ripe, then End Day →` : 'End Day →', r.x + r.w / 2, r.y + r.h / 2 + 1);
}

function drawMessage(ctx, state) {
  ctx.fillStyle = '#fdf6e3';
  rr(ctx, 28, 748, 1228, 34, 10);
  ctx.fill();
  ctx.strokeStyle = '#e8d9b0';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#6b5a3a';
  ctx.font = '15px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(state.message, 44, 766);
  ctx.fillStyle = '#8a7a58';
  ctx.font = '12px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText('Keys: 1–4 seeds · C can · H hand · X shovel · N next day', 1244, 766);
}

function drawCursorTool(ctx, state) {
  if (!state.cursor.inside) return;
  const { x, y } = state.cursor;
  if (state.selectedTool === 'can') {
    drawCan(ctx, x + 6, y - 8, 0.85, -0.35);
    if (state.watering >= 0) {
      ctx.fillStyle = 'rgba(74,144,194,0.85)';
      for (let i = 0; i < 5; i += 1) {
        const dx = 34 + i * 5 - 10;
        const dy = 8 + ((i * 13) % 26);
        circle(ctx, x + dx, y + dy, 3);
        ctx.fill();
      }
    }
  } else if (state.selectedTool === 'shovel') {
    drawShovel(ctx, x, y - 6, 0.9);
  }
}

function drawBackground(ctx, state, t) {
  const s = season(state);
  const g = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  g.addColorStop(0, s.sky[0]);
  g.addColorStop(0.45, s.sky[1]);
  g.addColorStop(0.46, s.grass);
  g.addColorStop(1, s.grassDark);
  ctx.fillStyle = g;
  ctx.fillRect(0, 72, CANVAS_WIDTH, CANVAS_HEIGHT - 72);
  // sun
  const sunX = 1180;
  const sunY = 130;
  ctx.fillStyle = '#ffe98a';
  circle(ctx, sunX, sunY, 26);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,233,138,0.35)';
  circle(ctx, sunX, sunY, 38);
  ctx.fill();
  // drifting clouds
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 3; i += 1) {
    const cx = ((t / 60 + i * 420) % 1400) - 100;
    const cy = 110 + i * 36;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 46, 14, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 30, cy + 4, 34, 11, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // distant hills
  ctx.fillStyle = s.grassDark;
  ctx.beginPath();
  ctx.moveTo(0, 300);
  ctx.quadraticCurveTo(300, 210, 640, 290);
  ctx.quadraticCurveTo(980, 360, 1280, 260);
  ctx.lineTo(1280, 748);
  ctx.lineTo(0, 748);
  ctx.closePath();
  ctx.globalAlpha = 0.25;
  ctx.fill();
  ctx.globalAlpha = 1;
}

export function render(state, ctx, t) {
  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  drawBackground(ctx, state, t);
  drawTopBar(ctx, state);
  for (let i = 0; i < state.plots.length; i += 1) drawBed(ctx, state, i, t);
  drawTools(ctx, state);
  drawSeeds(ctx, state);
  drawHarvest(ctx, state);
  drawCalendar(ctx, state);
  drawEndDay(ctx, state);
  drawMessage(ctx, state);
  // droplets while watering
  for (const d of state.droplets) {
    ctx.fillStyle = 'rgba(74,144,194,0.9)';
    circle(ctx, d.x, d.y, d.r);
    ctx.fill();
  }
  // floating "+N coins" labels
  ctx.textAlign = 'center';
  for (const f of state.floats) {
    ctx.globalAlpha = Math.max(0, f.life);
    ctx.fillStyle = '#b87a00';
    ctx.font = 'bold 18px Georgia, serif';
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
  drawCursorTool(ctx, state);
}

export function canvasPoint(evt, canvas) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = CANVAS_WIDTH / rect.width;
  const scaleY = CANVAS_HEIGHT / rect.height;
  return {
    x: (evt.clientX - rect.left) * scaleX,
    y: (evt.clientY - rect.top) * scaleY,
  };
}

export { pointIn };
