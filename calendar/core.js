// Works out dates and states for the calendar page and the hub's "ending soon" list.
{
const SERVERS = { asia: ['Asia, and HK/MO/TW', 8], europe: ['Europe', 1], america: ['America', -5] };
const KEY = 'cafe-calendar';
let set = { server: null, games: ['nte', 'zzz', 'sp'], kinds: null, done: [] };
const read = () => { try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') set = { ...set, ...s }; } catch { /* start fresh */ } };
read();
if (!Array.isArray(set.done)) set.done = [];
if (!Array.isArray(set.games)) set.games = ['nte', 'zzz', 'sp'];
// First visit: the server nearest the visitor's own clock.
const guess = () => { const h = -new Date().getTimezoneOffset() / 60; return h <= -2 ? 'america' : h < 5 ? 'europe' : 'asia'; };
const server = () => (SERVERS[set.server] ? set.server : guess());
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(set)); } catch { /* not kept: fine */ } };

/** A time from data.js: { t, exact, day }. `day` is the calendar day it falls on for the visitor. */
function when(text, end) {
  if (!text) return null;
  const m = text.match(/^(\d{4})-(\d\d)-(\d\d)(?: (\d\d):(\d\d)( s)?)?$/);
  if (!m) throw new Error(`Calendar: can't read the date "${text}"`);
  const exact = m[4] !== undefined;
  const [h, min] = exact ? [+m[4], +m[5]] : end ? [23, 59] : [11, 0];
  // An end like 03:59 means up to the end of that minute.
  const t = Date.UTC(+m[1], m[2] - 1, +m[3], h, min, end && min === 59 ? 59 : 0) - (m[6] ? SERVERS[server()][1] : 8) * 36e5;
  const d = exact ? new Date(t) : new Date(+m[1], m[2] - 1, +m[3]);
  return { t, exact, day: dayKey(d) };
}
const dayKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function all() {
  const c = window.CAL;
  const raw = [
    ...c.banners.map(([g, v, from, to, name, more]) => ({ g, k: 'banner', v, from, to, name: `Banner: ${name}`, ...more })),
    ...c.items,
    ...c.codes.map((x) => ({ k: 'code', name: x.code, ...x })),
  ];
  return raw.map((x) => ({ ...x, id: `${x.g}|${x.k}|${x.name}|${x.k === 'banner' ? x.from : ''}`, start: when(x.from), end: when(x.to, true) }));
}
const state = (x, now = Date.now()) => (x.ended || (x.end && x.end.t < now) ? 'ended' : x.start && x.start.t > now ? 'soon' : 'now');
function span(ms) {
  const h = Math.floor(ms / 36e5), d = Math.floor(h / 24);
  if (d >= 2) return `${d} days`;
  if (h >= 1) return `${h} hour${h === 1 ? '' : 's'}`;
  const m = Math.max(1, Math.floor(ms / 6e4));
  return `${m} minute${m === 1 ? '' : 's'}`;
}
const thisYear = new Date().getFullYear();
function show(w, withTime = true) {
  const [y, m, d] = w.day.split('-').map(Number);
  const o = { day: 'numeric', month: 'short' };
  if (y !== thisYear) o.year = 'numeric';
  let s = new Date(y, m - 1, d).toLocaleDateString('en-GB', o);
  if (withTime && w.exact) s += `, ${new Date(w.t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`;
  return s;
}
window.Cal = { SERVERS, server, set: () => set, save, read, all, state, span, show, dayKey };
}
