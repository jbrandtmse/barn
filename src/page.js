// The paper pages that open over the farm: your progress, a picture you took, a picture to hang. One at a time, and the farm waits underneath.
export function sheet(W, el, { canvas, mobile, shown, closed }) {
  const p = el.firstElementChild, bye = el.querySelector('.x'); let last = null, t = 0;
  const me = { el, page: p, open: false,
    show(...a) { if (me.open) return; W.menu?.shut(); last = document.activeElement; W.keys.clear(); W.held = false; me.open = true; W.menu = me; clearTimeout(t); el.hidden = false; for (const n of ['hud', 'title']) { const e = document.getElementById(n); if (e) e.inert = true; } p.scrollTop = 0; shown?.(...a); void el.offsetWidth; el.classList.add('up'); if (!p.contains(document.activeElement)) p.focus({ preventScroll: true }); },
    shut() { if (!me.open) return; me.open = false; W.menu = null; el.classList.remove('up'); for (const n of ['hud', 'title']) { const e = document.getElementById(n); if (e) e.inert = false; } document.activeElement?.blur?.(); closed?.(); if (mobile) scrollTo(0, 0); /* the phone's keyboard may have pushed the farm up */ t = setTimeout(() => { el.hidden = true; }, 260); (last?.isConnected && !document.documentElement.classList.contains('on') ? last : canvas).focus?.({ preventScroll: true }); },
    to(e) { const a = e.getBoundingClientRect(), b = p.getBoundingClientRect(); if (a.top > b.top && a.bottom < b.bottom) return; p.scrollTop = Math.max(0, p.scrollTop + e.getBoundingClientRect().top - p.getBoundingClientRect().top - 16); } };
  bye.addEventListener('click', me.shut); el.addEventListener('pointerdown', e => { if (e.target === el) me.shut(); }); return me;
}
