// Which machine are we on, and how much of the farm can it carry?
export const QS = new URLSearchParams(location.search);
// an iPad calls itself a Mac, so ask how many fingers it can feel
export const touch = matchMedia('(hover:none) and (pointer:coarse)').matches || (navigator.maxTouchPoints > 1 && /iP(hone|ad|od)|Macintosh|Android/.test(navigator.userAgent));
if (touch) document.documentElement.classList.add('touch');
// if the browser gave up on us last time, come back lighter
const KEY = 'barn-running'; let crashed = false;
if (touch) try { crashed = sessionStorage.getItem(KEY) === '1' || sessionStorage.getItem('barn-lighter') === '1'; sessionStorage.setItem(KEY, '1'); addEventListener('pagehide', () => sessionStorage.removeItem(KEY)); addEventListener('pageshow', () => sessionStorage.setItem(KEY, '1')); } catch { }
export const lighter = () => { if (touch) try { sessionStorage.setItem('barn-lighter', '1'); } catch { } };
// integrated or software graphics start one notch down; the adaptive resolution handles the rest
const gpu = () => { try { const g = document.createElement('canvas').getContext('webgl2'), x = g.getExtension('WEBGL_debug_renderer_info'), n = String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER)); g.getExtension('WEBGL_lose_context')?.loseContext(); return n; } catch { return ''; } };
export const quality = QS.get('q') || (touch ? (crashed ? 'tiny' : 'low') : /intel|uhd|iris|swiftshader|llvmpipe|basic render|radeon\(tm\) graphics|vega \d+ /i.test(gpu()) ? 'med' : 'high');
export const TINY = quality === 'tiny', LITE = TINY || quality === 'low';
const K = TINY ? .5 : .68;
export const seg = n => !LITE || n <= 7 ? n : Math.max(7, Math.round(n * K));
export const ring = n => !LITE || n <= 4 ? n : Math.max(4, Math.round(n * K));
export const CFG = {
  high: { msaa: 4, ao: .6, dpr: 2, start: 1.5, shaft: 1, near: 3072, far: 2048 }, med: { msaa: 4, ao: .5, dpr: 1.25, start: 1.25, shaft: 1, near: 2048, far: 2048 },
  low: { msaa: 2, ao: .4, dpr: 1.75, start: 1.4, shaft: 0, near: 1024, far: 1024 }, tiny: { msaa: 0, ao: .4, dpr: 1.1, start: .9, shaft: 0, near: 1024, far: 512 } }[quality];
export const LAMPS = { high: 26, med: 18, low: 10, tiny: 8 }[quality], BAKE = TINY ? 256 : LITE ? 512 : 1024, CANVAS = TINY ? 131072 : LITE ? 262144 : 1e9; // painted textures: most pixels each
