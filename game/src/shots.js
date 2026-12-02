// The screenshot scenes behind ?shot=start|play|harvest|autumn.
// Each one plays the real rules forward from a fresh garden for a fixed number
// of days — planting, watering, harvesting and ending days exactly as a player
// would — so the frame is what real play looks like, and the same shot always
// gives the same frame. No state is faked: every crop on screen grew by the
// rules in simulation.js.

import { autopilotDay, endDay, plantSeed, waterPlot, buySeed } from './simulation.js';
import { CROP_ORDER } from './config.js';

function setCursorOverPlot(state, index) {
  const col = index % 4;
  const row = Math.floor(index / 4);
  state.cursor = { x: 28 + col * 196 + 120, y: 92 + row * 210 + 80, inside: true };
  state.hoverPlot = index;
}

function plantAndWater(state, plan) {
  for (let i = 0; i < state.plots.length; i += 1) {
    const want = plan[i % plan.length];
    if (state.seeds[want] <= 0 && state.coins >= 8) buySeed(state, want);
    state.selectedSeed = want;
    plantSeed(state, i);
    waterPlot(state, i);
  }
}

/**
 * Stage `name` on a fresh state and return the tool the scene shows in hand.
 * Unknown names stage the opening day.
 */
export function stageShot(name, state) {
  const mixed = ['radish', 'carrot', 'tomato', 'pumpkin', 'carrot', 'radish', 'tomato', 'carrot', 'pumpkin', 'radish', 'tomato', 'carrot'];
  const fast = ['radish', 'radish', 'carrot', 'tomato', 'radish', 'carrot', 'radish', 'tomato', 'carrot', 'radish', 'radish', 'carrot'];
  if (name === 'start') {
    // Day one: a few seeds in the ground, freshly watered, can in hand.
    plantAndWater(state, ['radish', 'radish', 'carrot', 'radish', 'carrot', 'radish']);
    state.selectedTool = 'can';
    setCursorOverPlot(state, 1);
    return;
  }
  if (name === 'harvest') {
    // Nine days in: baskets filling, ripe crops waiting to be picked.
    for (let d = 0; d < 8; d += 1) autopilotDay(state, fast);
    plantAndWater(state, fast);
    endDay(state);
    state.selectedTool = 'hand';
    const ripe = state.plots.findIndex((p) => p.crop !== null && p.growth >= 100 && !p.withered);
    setCursorOverPlot(state, ripe >= 0 ? ripe : 0);
    return;
  }
  if (name === 'autumn') {
    // Mid-autumn: the palette has turned, pumpkins are swelling, the year is half done.
    for (let d = 0; d < 16; d += 1) autopilotDay(state, mixed);
    state.selectedTool = 'can';
    setCursorOverPlot(state, 6);
    return;
  }
  // 'play' and anything else: the cover — a week in, beds at every stage.
  for (let d = 0; d < 6; d += 1) autopilotDay(state, mixed);
  state.selectedTool = 'can';
  setCursorOverPlot(state, 5);
}

export { CROP_ORDER };
