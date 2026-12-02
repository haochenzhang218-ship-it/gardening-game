// The rules of Sunpatch Garden: planting, watering, harvesting, clearing,
// and what a day does to every bed. Pure logic — no drawing, no input.

import {
  CROPS, CROP_ORDER, SEASONS, DAYS_PER_SEASON, WITHER_AFTER_DAYS,
} from './config.js';
import { isMature } from './state.js';

export function season(state) {
  return SEASONS[state.seasonIndex];
}

export function featuredCrop(state) {
  return season(state).featured;
}

export function sellPrice(state, cropId) {
  const base = CROPS[cropId].sellPrice;
  return featuredCrop(state) === cropId ? base * 2 : base;
}

export function setMessage(state, text) {
  state.message = text;
  state.messageAge = 0;
}

/** Plant the selected seed in an empty bed. Returns true when it worked. */
export function plantSeed(state, index) {
  const plot = state.plots[index];
  if (!plot || plot.crop !== null) return false;
  const id = state.selectedSeed;
  if (state.seeds[id] <= 0) {
    setMessage(state, `No ${CROPS[id].name} seeds left — buy some in the shop.`);
    return false;
  }
  state.seeds[id] -= 1;
  plot.crop = id;
  plot.growth = 0;
  plot.matureDays = 0;
  plot.withered = false;
  state.stats.planted += 1;
  setMessage(state, `Planted a ${CROPS[id].name} seed. Water it so it can grow!`);
  return true;
}

/** Water a bed: soil moisture back to full. Returns true when it worked. */
export function waterPlot(state, index) {
  const plot = state.plots[index];
  if (!plot || plot.crop === null) {
    setMessage(state, 'Nothing planted here to water yet.');
    return false;
  }
  if (plot.withered) {
    setMessage(state, 'That plant has withered — clear it with the shovel.');
    return false;
  }
  if (plot.moisture >= 100) {
    setMessage(state, 'This bed is already soaked.');
    return false;
  }
  plot.moisture = 100;
  state.stats.watered += 1;
  return true;
}

/** Harvest a mature crop for coins. Returns the coins earned, or 0. */
export function harvestCrop(state, index) {
  const plot = state.plots[index];
  if (!plot || !isMature(plot)) return 0;
  const id = plot.crop;
  const price = sellPrice(state, id);
  const featured = featuredCrop(state) === id;
  state.coins += price;
  state.stats.earned += price;
  state.stats.harvested += 1;
  state.harvested[id] += 1;
  plot.crop = null;
  plot.growth = 0;
  plot.matureDays = 0;
  plot.moisture = Math.max(0, plot.moisture - 20);
  if (state.coins >= state.goal && !state.goalReached) {
    state.goalReached = true;
    setMessage(state, `Goal reached — ${state.goal} coins! The garden is thriving. Keep growing!`);
  } else {
    setMessage(state, `Harvested a ${CROPS[id].name} for ${price} coins${featured ? ' — seasonal favourite, double pay!' : ''}.`);
  }
  return price;
}

/** Clear a withered plant (or any crop) with the shovel. */
export function clearPlot(state, index) {
  const plot = state.plots[index];
  if (!plot || plot.crop === null) return false;
  const wasWithered = plot.withered;
  plot.crop = null;
  plot.growth = 0;
  plot.matureDays = 0;
  plot.withered = false;
  setMessage(state, wasWithered ? 'Cleared the withered plant. The bed is ready again.' : 'Cleared the bed.');
  return true;
}

/** Buy one seed of a crop. Returns true when it worked. */
export function buySeed(state, cropId) {
  const crop = CROPS[cropId];
  if (state.coins < crop.seedPrice) {
    setMessage(state, `Not enough coins for a ${crop.name} seed (${crop.seedPrice} coins).`);
    return false;
  }
  state.coins -= crop.seedPrice;
  state.seeds[cropId] += 1;
  state.selectedSeed = cropId;
  state.selectedTool = 'hand';
  setMessage(state, `Bought a ${crop.name} seed for ${crop.seedPrice} coins.`);
  return true;
}

/** Run one whole day: crops grow in watered beds, soil dries, ripe crops age. */
export function endDay(state) {
  const s = season(state);
  for (const plot of state.plots) {
    if (plot.crop === null || plot.withered) continue;
    // A ripe crop left standing ages toward withering.
    if (plot.growth >= 100) {
      plot.matureDays += 1;
      if (plot.matureDays >= WITHER_AFTER_DAYS) {
        plot.withered = true;
        plot.growth = 100;
      }
      plot.moisture = Math.max(0, plot.moisture - s.dryPerDay);
      continue;
    }
    // A growing crop only grows while its soil is wet.
    if (plot.moisture > 0) {
      const crop = CROPS[plot.crop];
      plot.growth = Math.min(100, plot.growth + (100 / crop.days) * s.growth);
    }
    plot.moisture = Math.max(0, plot.moisture - s.dryPerDay);
  }
  // The calendar turns.
  state.day += 1;
  state.dayInSeason += 1;
  state.stats.daysPlayed += 1;
  if (state.dayInSeason > DAYS_PER_SEASON) {
    state.dayInSeason = 1;
    state.seasonIndex = (state.seasonIndex + 1) % SEASONS.length;
    if (state.seasonIndex === 0) state.year += 1;
    setMessage(state, `${season(state).name} has arrived — ${CROPS[featuredCrop(state)].name} pays double now!`);
  } else {
    const thirsty = state.plots.filter((p) => p.crop !== null && !p.withered && p.moisture <= 0).length;
    const ripe = state.plots.filter(isMature).length;
    const withered = state.plots.filter((p) => p.withered).length;
    let note = `Day ${state.day} begins.`;
    if (ripe > 0) note += ` ${ripe} crop${ripe > 1 ? 's are' : ' is'} ripe — harvest!`;
    if (thirsty > 0) note += ` ${thirsty} bed${thirsty > 1 ? 's are' : ' is'} thirsty.`;
    if (withered > 0) note += ` ${withered} plant${withered > 1 ? 's' : ''} withered.`;
    setMessage(state, note);
  }
  state.messageAge = 0;
}

/** The autopilot the screenshot scenes use: plant, water, harvest, end the day. */
export function autopilotDay(state, plan) {
  // Harvest whatever is ripe first.
  for (let i = 0; i < state.plots.length; i += 1) {
    if (isMature(state.plots[i])) harvestCrop(state, i);
  }
  // Plant the day's plan into empty beds, buying seeds as needed.
  for (let i = 0; i < state.plots.length; i += 1) {
    const plot = state.plots[i];
    if (plot.crop !== null) continue;
    const want = plan[i % plan.length];
    if (state.seeds[want] <= 0) {
      if (state.coins >= CROPS[want].seedPrice) buySeed(state, want);
      else continue;
    }
    state.selectedSeed = want;
    plantSeed(state, i);
  }
  // Water every planted bed.
  for (let i = 0; i < state.plots.length; i += 1) {
    if (state.plots[i].crop !== null && !state.plots[i].withered) waterPlot(state, i);
  }
  endDay(state);
}

export { CROP_ORDER };
