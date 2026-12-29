// Comings and goings. Nobody in the wild keeps an appointment: every family turns up when it feels like it, stays a while and wanders off again.
//   const v = W.visit('deer', { p: .5, stay: [180, 360], away: [150, 330], when: () => W.time !== 'day' });
//   v.on     true while they are meant to be about. turns true: walk (fly, climb) in from out of sight. turns false: finish up, leave the natural way, stay away.
//   v.rolls  goes up when everything is dealt again (a new season or hour, behind the fade): put them in place, or away, at once.
//   v.hold(s)  someone is watching or feeding them: stay at least s seconds more.     v.leave(a, b)  they were scared off: gone for a..b seconds (default: a usual absence).
// ?wild=all keeps everyone home and ?wild=none sends everyone away (for testing). v.force = true / false does the same for one family. v.small: too small to count as company.
export function buildVisits(W) {
  const R = (a, b) => a + Math.random() * (b - a), all = W.visits = {}, q = new URLSearchParams(location.search).get('wild'), F = q === 'all' ? true : q === 'none' ? false : null;
  const deal = v => { v.on = v.force ?? Math.random() < v.p; v.left = R(...(v.on ? v.stay : v.away)) * R(.35, 1); v.rolls++; };
  W.visit = (name, o = {}) => { const v = all[name] = { name, p: .5, stay: [180, 360], away: [150, 330], when: null, force: F, rolls: 0, on: false, left: 0, ...o };
    v.hold = s => { if (v.on) v.left = Math.max(v.left, s); }; v.leave = (a = v.away[0], b = v.away[1]) => { if (v.force === true) return; v.on = false; v.left = R(a, b); }; deal(v); return v; };
  let key = W.season + W.time, still = 0; W.looks.push((s, t) => { if (s + t === key) return; key = s + t; still = 0; for (const n in all) deal(all[n]); });
  W.updates.push((t, dt) => { let n = 0, idle = null, m = 0; for (const k in all) { const v = all[k]; if (v.force !== null) { v.on = v.force; continue; } if ((v.left -= dt) <= 0) { v.on = !v.on; v.left = R(...(v.on ? v.stay : v.away)); }
      if (v.small || v.when && !v.when()) continue; if (v.on) n++; else if (Math.random() * ++m < 1) idle = v; }
    still = n ? 0 : still + dt; if (still > 40 && idle) { still = 0; idle.on = true; idle.left = R(...idle.stay); } }); // never a farm with nobody at all to spot
}
