// The photo button: what you see, without the buttons, drawn a little larger than life and handed over as a picture.
import { LITE } from './device.js';
import { SFX } from './audio.js';
import { sheet } from './page.js';
import { toJpeg } from './album.js';
Object.assign(SFX, { shutter(a, d, t) { a.noise(d, t, .035, { dec: 1, g: .40, F: [[3200, 1.2, 1], [1200, 1, .6]] }); a.tone(d, t, [320, 180], .03, { g: .20 }); a.noise(d, t + .085, .05, { dec: 1, g: .30, F: [[2300, 1.1, 1], [800, 1, .6]] }); a.tone(d, t + .085, [240, 140], .04, { g: .16 }); a.noise(d, t + .17, .34, { am: [44, .6], F: [[1500, 2.4, 1]], a: .03, r: .10, g: .06 }); } });

export function buildCamera(W, { canvas, mobile }) {
  const $ = i => document.getElementById(i), img = $('snimg'), say = $('snsay'), save = $('snsave'), share = $('snshare'), blink = $('blink'); let now = null, busy = 0; const urls = [], url = b => { const u = URL.createObjectURL(b); urls.push(u); return u; }, touch = document.documentElement.classList.contains('touch');
  const name = t => { const d = new Date(t), z = n => String(n).padStart(2, '0'); return `little-texas-ranch-${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}${z(d.getSeconds())}.jpg`; }, file = o => new File([o.blob], name(o.t), { type: 'image/jpeg' });
  const can = o => { try { return !!navigator.canShare?.({ files: [file(o)] }); } catch { return false; } };
  const draw = o => { now = o; const u = url(o.blob); img.src = u; img.width = o.w; img.height = o.h; save.href = u; save.download = name(o.t); const s = can(o); share.hidden = !s; save.hidden = s && touch; share.className = touch ? '' : 'quiet'; share.textContent = touch ? 'Save or share' : 'Share'; say.textContent = ''; strip(); }; // a phone's own Share sheet is where Save Image lives; a computer just wants the file
  const strip = () => { const L = W.pictures.snaps; $('snstrip').replaceChildren(...L.map(o => { const b = document.createElement('button'), i = document.createElement('img'); i.src = o === now ? img.src : url(o.blob); i.alt = 'An earlier picture'; b.setAttribute('aria-pressed', String(o === now)); b.append(i); b.addEventListener('click', () => { say.textContent = ''; draw(o); }); return b; })); $('snmore').hidden = L.length < 2; };
  const P = sheet(W, $('snap'), { canvas, mobile, shown: draw, closed: () => { for (const u of urls.splice(0)) setTimeout(() => URL.revokeObjectURL(u), 20000); img.removeAttribute('src'); $('snstrip').replaceChildren(); } }); // a moment's grace, in case the picture is still being saved
  W.snap = async () => { if (busy || W.menu || W.pause || !document.documentElement.classList.contains('on')) return; busy = 1; try { const c = W.still(LITE ? 2048 : 2560); if (!c) return; W.sfx('shutter', .8); blink.classList.remove('go'); void blink.offsetWidth; blink.classList.add('go'); const o = await toJpeg(c); W.pictures.add(o); P.show(o); } catch { W.card('The camera jammed', null, 'Give it a moment and try once more.', 5); } finally { busy = 0; } };
  share.addEventListener('click', async () => { try { await navigator.share({ files: [file(now)] }); } catch (e) { if (e?.name !== 'AbortError') { say.textContent = 'This browser would rather not share it. Press and hold the picture to save it instead.'; save.hidden = false; } } });
  save.addEventListener('click', () => { say.textContent = 'Saved with your downloads.'; }); $('snbin').addEventListener('click', () => { W.pictures.drop(now); const n = W.pictures.snaps[0]; if (n) { draw(n); say.textContent = 'Thrown away.'; } else P.shut(); });
  $('bc').addEventListener('click', () => { W.snap(); });
}
