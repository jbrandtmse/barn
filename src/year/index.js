// The farm's calendar: what each season brings besides the weather. Every occasion keeps its own file.
import { foal } from './foal.js';
import { chicks } from './chicks.js';
import { easter } from './easter.js';
import { fourth } from './fourth.js';
import { halloween } from './halloween.js';
import { thanksgiving } from './thanksgiving.js';
import { lookout } from './lookout.js';
export async function buildYear(W) {
  W.yearT = {}; const go = async (n, text, fn) => { await W.ani.tick(text); const t = performance.now(); await fn(W, W.ani); W.yearT[n] = Math.round(performance.now() - t); };
  await go('foal', 'Waiting up with Juniper', foal); await go('chicks', 'Keeping the eggs warm', chicks); await go('easter', 'Hiding painted eggs', easter); await go('fourth', 'Packing the fireworks', fourth);
  await go('halloween', 'Carving pumpkins', halloween); await go('thanksgiving', 'Setting the big table', thanksgiving); await go('lookout', 'Telling Bandit to keep watch', lookout);
}
