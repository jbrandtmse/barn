// The wild ones: every animal that comes and goes as it pleases. Each species keeps its own file.
import { buildVisits } from './visits.js';
import { deer } from './deer.js';
import { rabbits } from './rabbits.js';
import { bears } from './bears.js';
import { fox } from './fox.js';
import { raccoons } from './raccoons.js';
import { squirrels } from './squirrels.js';
import { flyers } from './flyers.js';
import { garden } from './garden.js';
import { turkeys } from './turkeys.js';
import { heron } from './heron.js';
import { pondlife } from './pondlife.js';
export async function buildWild(W) {
  if (!W.visits) buildVisits(W); W.wildT = {}; const go = async (n, text, fn) => { await W.ani.tick(text); const t = performance.now(); await fn(W, W.ani); W.wildT[n] = Math.round(performance.now() - t); };
  await go('deer', 'Waiting for the deer', deer); await go('rabbits', 'Counting rabbits', rabbits); await go('bears', 'Tiptoeing past the bears', bears); await go('fox', 'Spotting the fox', fox);
  await go('raccoons', 'Hiding the leftovers', raccoons); await go('squirrels', 'Filling the bird feeder', squirrels); await go('flyers', 'Watching the sky', flyers); await go('garden', 'Planting for butterflies', garden);
  await go('turkeys', 'Calling the turkeys', turkeys); await go('heron', 'Leaving the heron be', heron); await go('pondlife', 'Listening for frogs', pondlife);
}
