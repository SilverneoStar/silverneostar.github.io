// The Events & Codes page. Dates live in data.js; the sums are in core.js.
{
const $ = (id) => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const GAMES = { nte: ['NTE', 'Neverness to Everness'], zzz: ['ZZZ', 'Zenless Zone Zero'], sp: ['SP', 'Silver Palace'] };
const KINDS = { banner: 'Banner', event: 'Event', endgame: 'Endgame', story: 'Story', version: 'Update', code: 'Code' };
const HOW = {
  nte: 'Enter them in the game’s settings.',
  zzz: 'Enter them in game, or use the official page.',
  sp: 'In game: Settings › Account › Redemption Code. Each works once per character.',
};
const redeem = (x) => (x.g === 'zzz' ? `https://zenless.hoyoverse.com/redemption?code=${encodeURIComponent(x.code)}` : null);
const set = () => Cal.set();
let tab = 'now', kind = 'all', shown = 12, day = Cal.dayKey(new Date());
let view = new Date(); view.setDate(1);
let list = [];
const label = (x) => x.name.replace(/^Banner: /, '');
const on = (x) => set().games.includes(x.g);
// Folded sections are remembered. Everything starts open.
const folded = (f) => (set().folds ?? []).includes(f);
function fold(d, f) {
  d.open = !folded(f);
  d.addEventListener('toggle', () => {
    if (d.open !== folded(f)) return;
    set().folds = (set().folds ?? []).filter((x) => x !== f);
    if (!d.open) set().folds.push(f);
    Cal.save();
  });
}
const done = (x) => set().done.includes(x.id);

function tick(x, word) {
  const b = el('button', 'tick', word);
  b.setAttribute('aria-pressed', done(x));
  b.setAttribute('aria-label', `${word}: ${x.name}`);
  b.onclick = () => {
    const was = done(x);
    Cal.read(); // another tab may have ticked something since
    set().done = set().done.filter((i) => i !== x.id);
    if (!was) set().done.push(x.id);
    Cal.save(); draw();
  };
  return b;
}
/** "Started 2 Dec 2026 · ends 12 Jan, 05:59", and the time left. */
function dates(x, now) {
  const st = Cal.state(x, now), bits = [];
  if (x.start) bits.push(`${st === 'soon' ? 'Starts' : 'Started'} ${Cal.show(x.start)}`);
  if (x.end) bits.push(`${st === 'ended' ? 'ended' : 'ends'} ${Cal.show(x.end)}`);
  else if (x.ended) bits.push('ended, date not known');
  else if (x.perm) bits.push('stays in the game');
  else if (x.k !== 'version') bits.push('no end date announced');
  const s = bits.join(' · ');
  return s[0].toUpperCase() + s.slice(1) + (x.est ? ' (expected)' : '');
}
function left(x, now) {
  const st = Cal.state(x, now);
  if (st === 'soon') return `Starts in ${Cal.span(x.start.t - now)}`;
  if (st === 'now' && x.end) return `${Cal.span(x.end.t - now)} left`;
  return '';
}
function row(x, now) {
  const li = el('li', `row ${x.g}${done(x) ? ' did' : ''}`), st = Cal.state(x, now);
  const top = el('div');
  top.append(el('span', 'tag', GAMES[x.g][0]), el('span', 'k', KINDS[x.k] + (x.v ? ` · ${x.v}` : '')));
  li.append(top, el('b', 'n', label(x)));
  if (st === 'now' && x.end && x.start) {
    const bar = el('div', 'bar'), i = el('i');
    i.style.width = `${Math.max(2, Math.min(100, ((now - x.start.t) / (x.end.t - x.start.t)) * 100))}%`;
    bar.append(i); li.append(bar);
  }
  const l = left(x, now);
  if (l) li.append(el('span', `left${st === 'now' && x.end.t - now < 3 * 864e5 ? ' hot' : ''}`, l));
  li.append(el('div', 'd', dates(x, now)));
  if (x.note) li.append(el('p', '', x.note));
  if (st !== 'ended') li.append(tick(x, 'Done'));
  return li;
}

function drawGrid() {
  const y = view.getFullYear(), m = view.getMonth(), grid = $('grid'), now = Cal.dayKey(new Date());
  $('month').textContent = view.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
  grid.replaceChildren(...['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => el('b', '', d)));
  for (let i = 0; i < new Date(y, m, 1).getDay(); i++) grid.append(el('span', 'day out'));
  const marks = {};
  for (const x of list.filter(on)) {
    if (x.start) (marks[x.start.day] ??= []).push([x, 0]);
    if (x.end) (marks[x.end.day] ??= []).push([x, 1]);
  }
  const big = { version: 0, banner: 1, code: 2, event: 3, endgame: 4, story: 5 };
  for (let d = 1; d <= new Date(y, m + 1, 0).getDate(); d++) {
    const key = Cal.dayKey(new Date(y, m, d)), b = el('button', `day${key === now ? ' today' : ''}`);
    const here = (marks[key] ?? []).sort((a, c) => big[a[0].k] - big[c[0].k]);
    b.append(el('span', '', String(d)));
    const most = innerWidth > 600 ? (here.length > 3 ? 2 : 3) : 5;
    for (const [x, e] of here.slice(0, most)) b.append(el('i', `${x.g}${e ? ' e' : ''}`, label(x)));
    if (here.length > most) b.append(el('small', '', `+${here.length - most} more`));
    b.setAttribute('aria-pressed', key === day);
    b.setAttribute('aria-label', `${d} ${$('month').textContent}: ${here.filter((h) => !h[1]).length} start, ${here.filter((h) => h[1]).length} end`);
    b.onclick = () => { day = key; for (const o of grid.querySelectorAll('button')) o.setAttribute('aria-pressed', o === b); drawDay(); };
    grid.append(b);
  }
}
function drawDay() {
  const box = $('pick'), mine = list.filter(on), [y, m, d] = day.split('-').map(Number);
  box.replaceChildren(el('h2', '', new Date(y, m - 1, d).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })));
  const rows = (items, side) => {
    const ul = el('ul');
    for (const x of items) {
      const li = el('li', x.g), t = el('span', '', label(x)), w = side && x[side];
      const time = w?.exact ? new Date(w.t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : side === 'start' && ['version', 'banner'].includes(x.k) ? 'after the update' : '';
      t.append(el('small', '', [KINDS[x.k], time && (w.exact ? `at ${time}` : time), side !== 'start' && !side && x.end && `ends ${Cal.show(x.end, false)}`, x.est && 'expected'].filter(Boolean).join(' · ')));
      li.append(el('span', 'tag', GAMES[x.g][0]), t); ul.append(li);
    }
    return ul;
  };
  const starts = mine.filter((x) => x.start?.day === day), ends = mine.filter((x) => x.end?.day === day);
  const runs = mine.filter((x) => x.start && x.start.day < day && !x.ended && !x.perm && (x.end ? x.end.day > day : x.k !== 'version' && x.k !== 'code')).sort((a, b) => (a.end?.t ?? 1e15) - (b.end?.t ?? 1e15));
  if (starts.length) box.append(el('h3', '', 'Starts'), rows(starts, 'start'));
  if (ends.length) box.append(el('h3', '', 'Ends'), rows(ends, 'end'));
  if (!starts.length && !ends.length) box.append(el('p', '', 'Nothing starts or ends on this day.'));
  if (runs.length) { const det = el('details'); det.open = !starts.length && !ends.length && innerWidth > 900; det.append(el('summary', '', `Also running (${runs.length})`), rows(runs)); box.append(det); }
}
function seg(box, options, get, pick) {
  box.replaceChildren(...options.map(([v, text]) => { const b = el('button', '', text); b.setAttribute('aria-pressed', get() === v); b.onclick = () => { pick(v); shown = 12; drawList(); }; return b; }));
}
function drawList() {
  const now = Date.now(), pool = list.filter((x) => on(x) && x.k !== 'code');
  // Ticked ones move to their own tab, so the others only hold what's left to do.
  const where = (x) => { const s = Cal.state(x, now); return s !== 'ended' && done(x) ? 'done' : s; };
  const count = (s) => pool.filter((x) => where(x) === s).length;
  seg($('tabs'), [['now', `On now (${count('now')})`], ['soon', `Coming up (${count('soon')})`], ['ended', 'Ended'], ['done', `Done (${count('done')})`]], () => tab, (v) => { tab = v; });
  seg($('kinds'), [['all', 'All'], ['banner', 'Banners'], ['event', 'Events'], ['endgame', 'Endgame'], ['version', 'Updates']], () => kind, (v) => { kind = v; });
  $('nList').textContent = `${count('now')} on now`;
  const sort = {
    now: (a, b) => (a.end?.t ?? 1e15) - (b.end?.t ?? 1e15),
    soon: (a, b) => a.start.t - b.start.t,
    done: (a, b) => (a.end?.t ?? 1e15) - (b.end?.t ?? 1e15),
    ended: (a, b) => (b.end?.t ?? 0) - (a.end?.t ?? 0),
  }[tab];
  const rows = pool.filter((x) => where(x) === tab && (kind === 'all' || x.k === kind)).sort(sort);
  $('rows').replaceChildren(...rows.slice(0, shown).map((x) => row(x, now)));
  $('none').hidden = rows.length > 0;
  $('none').textContent = set().games.length ? tab === 'done' ? 'Tick an event to move it here.' : 'Nothing here right now.' : 'Pick a game at the top to see its events.';
  $('more').hidden = rows.length <= shown;
}
$('more').onclick = () => { shown += 24; drawList(); };

function drawCodes() {
  const now = Date.now();
  $('nCodes').textContent = `${list.filter((x) => on(x) && x.k === 'code' && Cal.state(x, now) !== 'ended').length} to try`;
  $('codeList').replaceChildren(...Object.keys(GAMES).filter((g) => set().games.includes(g)).map((g) => {
    const box = el('details', `game ${g}`), sum = el('summary'), mine = list.filter((x) => x.g === g && x.k === 'code');
    fold(box, `codes-${g}`);
    const live = mine.filter((x) => Cal.state(x, now) !== 'ended').sort((a, b) => done(a) - done(b) || (a.end?.t ?? 1e15) - (b.end?.t ?? 1e15) || !!a.maybe - !!b.maybe);
    sum.append(el('h3', '', GAMES[g][1]), el('small', '', `${live.length} to try`));
    box.append(sum, el('p', 'how', HOW[g]));
    const ul = el('ul', 'rows');
    for (const x of live) {
      const li = el('li', `row ${g}${done(x) ? ' did' : ''}`), acts = el('div', 'acts'), copy = el('button', '', 'Copy');
      li.append(el('code', '', x.code), el('p', '', x.gives ?? ''));
      const l = left(x, now);
      if (l) li.append(el('span', `left${x.end.t - now < 3 * 864e5 ? ' hot' : ''}`, l));
      li.append(el('div', 'd', x.start ? dates(x, now).replace(/^Started/, 'Out since') : 'No end date announced'));
      if (x.maybe) li.append(el('p', '', x.maybe));
      copy.onclick = async () => {
        try { await navigator.clipboard.writeText(x.code); copy.textContent = 'Copied'; } catch {
          getSelection().selectAllChildren(li.querySelector('code')); copy.textContent = 'Selected: copy it';
        }
        setTimeout(() => { copy.textContent = 'Copy'; }, 2000);
      };
      acts.append(copy);
      if (redeem(x)) { const a = el('a', '', 'Redeem'); a.href = redeem(x); a.target = '_blank'; a.rel = 'noopener'; acts.append(a); }
      li.append(acts, tick(x, 'Used')); ul.append(li);
    }
    if (live.length) box.append(ul); else box.append(el('p', 'none', 'No working codes right now.'));
    const old = mine.filter((x) => Cal.state(x, now) === 'ended').sort((a, b) => (b.end?.t ?? 0) - (a.end?.t ?? 0));
    if (old.length) {
      const det = el('details', 'old'), o = el('ul');
      for (const x of old) { const li = el('li'); li.append(el('b', '', x.code), dates(x, now).replace(/^Started/, 'Out since')); o.append(li); }
      det.append(el('summary', '', `Ended codes (${old.length})`), o); box.append(det);
    }
    return box;
  }));
}
function drawSay() {
  const now = Date.now();
  const next = list.filter((x) => on(x) && !done(x) && x.end && Cal.state(x, now) === 'now').sort((a, b) => a.end.t - b.end.t);
  const soon = next.filter((x) => x.end.t - now < 7 * 864e5).length;
  $('say').textContent = !next.length ? 'All clear! Nothing with an end date is waiting for you.'
    : `${label(next[0])} (${GAMES[next[0].g][0]}) is next to end, with ${Cal.span(next[0].end.t - now)} left.${soon > 1 ? ` ${soon} things end in the next 7 days.` : ''}`;
}
function draw() {
  list = Cal.all();
  for (const b of $('games').children) b.setAttribute('aria-pressed', set().games.includes(b.dataset.v));
  drawSay(); drawGrid(); drawDay(); drawList(); drawCodes();
}
for (const b of $('games').children) b.onclick = () => {
  const v = b.dataset.v, g = set().games;
  set().games = g.includes(v) ? g.filter((x) => x !== v) : [...g, v];
  Cal.save(); draw();
};
const go = (n) => { view.setMonth(view.getMonth() + n); drawGrid(); };
$('prev').onclick = () => go(-1);
$('next').onclick = () => go(1);
$('today').onclick = () => { view = new Date(); view.setDate(1); day = Cal.dayKey(new Date()); drawGrid(); drawDay(); };
$('server').replaceChildren(...Object.entries(Cal.SERVERS).map(([v, [name, off]]) => { const o = el('option', '', `${name} (UTC${off < 0 ? '−' : '+'}${Math.abs(off)})`); o.value = v; return o; }));
$('server').value = Cal.server();
$('server').onchange = () => { set().server = $('server').value; Cal.save(); draw(); };
$('checked').textContent = `Dates and codes last checked on ${Cal.show({ day: window.CAL.checked })}${window.CAL.checked.startsWith(new Date().getFullYear()) ? ` ${new Date().getFullYear()}` : ''}.`;
let wide = innerWidth > 600;
addEventListener('resize', () => { if (wide !== innerWidth > 600) { wide = !wide; drawGrid(); } });
for (const d of document.querySelectorAll('.fold')) fold(d, d.dataset.f);
const jump = () => { if (location.hash === '#codes') { document.querySelector('[data-f=codes]').open = true; $('codes').scrollIntoView(); } };
draw(); jump();
addEventListener('hashchange', jump);
// Keep the countdowns honest on a page left open.
setInterval(() => { if (!document.hidden) { drawSay(); drawList(); drawCodes(); } }, 60000 * 5);
}
