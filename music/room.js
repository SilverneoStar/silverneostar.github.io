// The Music Room: official ZZZ and NTE songs in YouTube's own embedded player.
// The song lists are the team builders' own (music/playlist.txt on each site), so
// a song added there shows up here too. Albums marked "fan upload" are left out.
{
const $ = (id) => document.getElementById(id);
const SITE = 'https://silverneostar.github.io/';
const ROOMS = {
  zzz: { name: 'Zenless Zone Zero', list: `${SITE}zzz-team-builder/music/playlist.txt`, player: 'deck' },
  nte: { name: 'Neverness to Everness', list: `${SITE}nte-team-builder/music/playlist.txt`, player: 'arc' },
};
const STYLES = {
  deck: [['classic', 'Classic'], ['wood', 'Wood & copper'], ['urban', 'Urban']],
  arc: [['auto', 'Changes each song'], ['liquid', 'Liquid'], ['plasma', 'Plasma'], ['condensate', 'Condensate'], ['solid', 'Solid'], ['gas', 'Gas']],
};
const DISCS = ['liquid', 'plasma', 'condensate', 'solid', 'gas'];
const PLAY = 'M8 5v14l11-7z', PAUSE = 'M7 5h4v14H7zM13 5h4v14h-4z';

// Remembered in this browser. This is the only key the page writes: the team
// builders keep their saved teams in the same storage.
const KEY = 'cafe-music-room';
let set = { room: 'zzz', player: {}, deck: 'classic', arc: 'auto', vol: 70, shuffle: false };
try { set = { ...set, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* start fresh */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(set)); } catch { /* not kept: fine */ } };

const videoId = (t) => (/^[\w-]{11}$/.test(t) ? t : (t.match(/(?:youtu\.be\/|[?&]v=|\/shorts\/|\/embed\/|\/live\/)([\w-]{11})/) || [])[1]);
const listId = (t) => (/[?&]v=|youtu\.be\//.test(t) ? null : (t.match(/[?&]list=([\w-]{12,})/) || [])[1]);

// In an official album on the builder, but uploaded on the singer's own channel, not the game's.
const NOT_OFFICIAL = new Set(['DgtuTSAkadA']); // Play on! (AmaLee Ver.)

/** The official songs in a playlist file: "Name | link | tempo" lines under "[Album | tags]" headings. */
function parse(text) {
  const songs = [];
  let album = '', date = '', fan = false;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const head = line.match(/^\[(.+)\]$/);
    if (head) {
      const [name, ...tags] = head[1].split('|').map((x) => x.trim());
      album = name;
      fan = tags.some((t) => /^(fan|ai\b)/i.test(t));
      date = tags.find((t) => /^\d{4}-\d{2}-\d{2}$/.test(t)) ?? '';
      continue;
    }
    if (fan) continue;
    const parts = line.split('|').map((x) => x.trim());
    const bpm = parts.length > 1 && /^\d{2,3}$/.test(parts.at(-1)) ? +parts.pop() : null;
    const link = parts.pop();
    const list = listId(link), id = list || videoId(link);
    if (id && !NOT_OFFICIAL.has(id)) songs.push({ id, list, name: parts.join(' | ') || album, album, date, bpm: bpm >= 40 && bpm <= 240 ? bpm : null });
  }
  return songs;
}

const cache = {};      // each room's songs
const at = { zzz: 0, nte: 0 };
const blocked = new Set();
let room = ROOMS[location.hash.slice(1)] ? location.hash.slice(1) : ROOMS[set.room] ? set.room : 'zzz';
let songs = [], player = null, ready = false, playing = false, repeat = false, skips = 0, dragging = false, versions = 'all';
const song = () => songs[at[room]];
const kind = () => set.player[room] ?? ROOMS[room].player;
const note = (t) => { $('note').textContent = t; };

/* ---------- The players ---------- */
const cover = (id) => {
  const img = document.createElement('img');
  img.alt = '';
  const small = () => { img.onload = img.onerror = null; img.className = 'wide'; img.src = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`; };
  // With no large version YouTube sends a 120 px stand-in.
  img.onload = () => img.naturalWidth <= 120 && small();
  img.onerror = small;
  img.src = `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`;
  return img;
};
let videoNow = '';
function drawCover() {
  const s = song(), id = s?.list ? videoNow : s?.id;
  const art = $('machine').querySelector('.art');
  if (!art || art.dataset.id === (id || '')) return;
  art.dataset.id = id || '';
  art.replaceChildren(...(id ? [cover(id)] : []));
}
function drawMachine() {
  const A = '../assets/';
  if (kind() === 'deck') {
    $('machine').innerHTML = `<span class="deck" data-finish="${set.deck}"><img class="sticker" src="${A}${set.deck === 'wood' ? 'leaf' : 'matcha-mini'}.webp" alt=""><span class="platter"><span class="art"></span><span class="shine"></span><span class="spindle"></span></span><span class="arm"></span><span class="pivot"></span><span class="led"></span></span>`;
  } else {
    const disc = set.arc === 'auto' ? DISCS[at[room] % DISCS.length] : set.arc;
    $('machine').innerHTML = `<span class="arc"><img class="disc" src="${A}arc-player/disc-${disc}.svg" alt=""><img src="${A}arc-player/hub.svg" alt=""><img src="${A}arc-player/case.svg" alt=""><span class="art"></span></span>`;
  }
  drawCover();
}
function drawLooks() {
  const k = kind();
  for (const b of $('kinds').children) b.setAttribute('aria-pressed', b.dataset.v === k);
  $('styleL').textContent = k === 'deck' ? 'Finish' : 'Disc';
  $('styles').replaceChildren(...STYLES[k].map(([v, label]) => {
    const b = document.createElement('button');
    b.textContent = label;
    b.setAttribute('aria-pressed', set[k] === v);
    b.onclick = () => { set[k] = v; save(); drawLooks(); drawMachine(); };
    return b;
  }));
}
for (const b of $('kinds').children) b.onclick = () => { set.player = { ...set.player, [room]: b.dataset.v }; save(); drawLooks(); drawMachine(); };

/* ---------- Now playing ---------- */
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function drawSong() {
  const s = song();
  $('title').textContent = s ? s.name : 'No songs here yet';
  $('album').textContent = s ? s.album : '';
  // The page can't hear YouTube's sound, so the beat follows the song's listed tempo, or an easy 96.
  $('room').style.setProperty('--beat', `${60 / (s?.bpm ?? 96)}s`);
  if (kind() === 'arc' && set.arc === 'auto') drawMachine(); else drawCover();
  for (const b of document.querySelectorAll('ol button')) b.classList.toggle('on', +b.dataset.i === at[room]);
  for (const d of document.querySelectorAll('details')) d.classList.toggle('cur', d.dataset.a === s?.album);
}
function drawState() {
  $('room').classList.toggle('playing', playing);
  $('play').setAttribute('aria-label', playing ? 'Pause' : 'Play');
  $('play').querySelector('path').setAttribute('d', playing ? PAUSE : PLAY);
  $('pm').querySelector('img').src = `../assets/matcha-body-${playing ? 'happy' : 'neutral'}.webp`;
}

/* ---------- YouTube ---------- */
function load(i, play = true) {
  if (!songs[i]) return;
  at[room] = i;
  videoNow = '';
  $('seek').value = 0; $('now').textContent = $('len').textContent = '0:00';
  drawSong();
  if (!ready) return;
  const s = songs[i];
  if (s.list) player[play ? 'loadPlaylist' : 'cuePlaylist']({ listType: 'playlist', list: s.list, index: 0 });
  else player[play ? 'loadVideoById' : 'cueVideoById'](s.id);
}
function step(dir) {
  const s = song(), n = songs.length;
  if (!n) return;
  // Inside a whole YouTube playlist, move through its songs first.
  if (s.list && ready) {
    const k = player.getPlaylistIndex?.() ?? -1, len = player.getPlaylist?.()?.length ?? 0;
    if (dir > 0 && k >= 0 && k < len - 1) return player.nextVideo();
    if (dir < 0 && k > 0) return player.previousVideo();
  }
  let i = at[room];
  if (set.shuffle && n > 1) while (i === at[room]) i = Math.floor(Math.random() * n);
  else i = (i + dir + n) % n;
  load(i);
}
window.onYouTubeIframeAPIReady = () => {
  const mount = document.createElement('div');
  $('yt').replaceChildren(mount);
  player = new YT.Player(mount, {
    host: 'https://www.youtube-nocookie.com', width: '100%', height: '100%',
    playerVars: { playsinline: 1, rel: 0 },
    events: {
      onReady: () => { ready = true; player.setVolume(set.vol); load(at[room], false); },
      onStateChange: ({ data }) => {
        const S = YT.PlayerState;
        if (data === S.PLAYING) { skips = 0; note(''); }
        if (data === S.PLAYING || data === S.PAUSED || data === S.CUED || data === S.ENDED) playing = data === S.PLAYING;
        drawState();
        if (data !== S.ENDED) return;
        if (repeat) { player.seekTo(0, true); player.playVideo(); } else step(1);
      },
      // Some labels don't let a song play outside YouTube: mark it and move on.
      onError: () => {
        const s = song();
        if (s && !s.list) { blocked.add(s.id); drawList(); }
        if (++skips < Math.min(8, songs.length)) { note(`“${s?.name}” only plays on YouTube, so it was skipped.`); step(1); }
        else { playing = false; drawState(); note('These songs can’t play here right now. You can still open them on YouTube.'); }
      },
    },
  });
};
const api = document.createElement('script');
api.src = 'https://www.youtube.com/iframe_api';
api.onerror = () => note('YouTube couldn’t be reached. Check your connection or ad blocker, then reload the page.');
document.head.append(api);

setInterval(() => {
  if (!ready) return;
  const d = player.getDuration?.() || 0, t = player.getCurrentTime?.() || 0;
  const v = player.getVideoData?.();
  if (song()?.list && v?.video_id && v.video_id !== videoNow) { videoNow = v.video_id; $('title').textContent = v.title || song().name; drawCover(); }
  if (dragging) return;
  $('seek').value = d ? (t / d) * 1000 : 0;
  $('now').textContent = clock(t); $('len').textContent = clock(d);
}, 500);

/* ---------- Controls ---------- */
$('play').onclick = () => { if (!ready) return note('Still connecting to YouTube…'); if (playing) player.pauseVideo(); else player.playVideo(); };
$('next').onclick = () => step(1);
$('prev').onclick = () => { if (ready && player.getCurrentTime?.() > 4) player.seekTo(0, true); else step(-1); };
$('shuffle').onclick = () => { set.shuffle = !set.shuffle; save(); $('shuffle').setAttribute('aria-pressed', set.shuffle); };
$('repeat').onclick = () => { repeat = !repeat; $('repeat').setAttribute('aria-pressed', repeat); };
$('seek').oninput = () => { dragging = true; if (ready) $('now').textContent = clock(($('seek').value / 1000) * (player.getDuration?.() || 0)); };
$('seek').onchange = () => { dragging = false; if (ready) player.seekTo(($('seek').value / 1000) * (player.getDuration?.() || 0), true); };
$('vol').oninput = () => { set.vol = +$('vol').value; save(); if (ready) { player.unMute?.(); player.setVolume(set.vol); } };

/* ---------- The song list ---------- */
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const when = (d) => (d ? `${MONTHS[+d.slice(5, 7) - 1]} ${d.slice(0, 4)}` : '');
const isInst = (s) => /instrumental|伴奏|karaoke|off vocal/i.test(s.name);
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
function drawList() {
  const open = new Set([...document.querySelectorAll('details[open]')].map((d) => d.dataset.a));
  const q = $('find').value.trim().toLowerCase();
  const albums = new Map();
  let n = 0;
  songs.forEach((s, i) => {
    if (versions !== 'all' && (versions === 'inst') !== isInst(s)) return;
    if (q && !`${s.name} ${s.album}`.toLowerCase().includes(q)) return;
    n++;
    if (!albums.has(s.album)) albums.set(s.album, []);
    albums.get(s.album).push([s, i]);
  });
  $('lh').textContent = `${ROOMS[room].name} songs`;
  $('count').textContent = n === songs.length ? `${n} official songs in ${albums.size} albums` : n ? `${n} of ${songs.length} songs` : 'No songs match. Try another name.';
  $('albums').replaceChildren(...[...albums].map(([name, rows]) => {
    const d = el('details');
    d.dataset.a = name;
    d.open = open.has(name) || (!!q && albums.size < 6);
    const sum = el('summary'), th = el('span', '', 'th'), first = rows.find(([s]) => !s.list);
    if (first) { const img = el('img'); img.alt = ''; img.loading = 'lazy'; img.src = `https://i.ytimg.com/vi/${first[0].id}/hqdefault.jpg`; th.append(img); }
    const txt = el('span');
    txt.append(el('b', name), el('small', [when(rows[0][0].date), `${rows.length} song${rows.length > 1 ? 's' : ''}`].filter(Boolean).join(' · ')));
    sum.append(th, txt);
    const ol = el('ol');
    // Filled when opened: some albums have over a hundred songs.
    const fill = () => {
      if (ol.firstChild) return;
      ol.append(...rows.map(([s, i], k) => {
        const li = el('li'), only = blocked.has(s.id), b = el(only ? 'a' : 'button'), label = el('span', s.name);
        if (only) { b.href = `https://www.youtube.com/watch?v=${s.id}`; label.append(el('small', 'Only plays on YouTube: open it there')); }
        else { b.dataset.i = i; b.classList.toggle('on', i === at[room]); b.onclick = () => { load(i); if (!ready) note('Still connecting to YouTube…'); }; }
        b.append(el('i', `${k + 1}`), label);
        li.append(b);
        return li;
      }));
    };
    if (d.open) fill();
    d.ontoggle = () => d.open && fill();
    d.append(sum, ol);
    return d;
  }));
  for (const d of document.querySelectorAll('details')) d.classList.toggle('cur', d.dataset.a === song()?.album);
}
$('find').oninput = drawList;
for (const b of $('vers').children) b.onclick = () => { versions = b.dataset.v; for (const x of $('vers').children) x.setAttribute('aria-pressed', x === b); drawList(); };

/* ---------- Rooms ---------- */
async function enter(next) {
  room = next;
  set.room = next; save();
  if (location.hash !== `#${next}`) history.replaceState(null, '', `#${next}`);
  document.body.dataset.room = next;
  for (const b of document.querySelectorAll('.rooms button')) b.setAttribute('aria-pressed', b.dataset.room === next);
  if (ready) player.stopVideo?.();
  playing = false; note(''); $('find').value = '';
  drawState(); drawLooks();
  $('title').textContent = 'Loading songs…'; $('album').textContent = '';
  songs = cache[next] ?? [];
  if (!cache[next]) {
    try {
      const r = await fetch(ROOMS[next].list);
      if (!r.ok) throw new Error(r.status);
      cache[next] = parse(await r.text());
    } catch {
      if (room !== next) return;
      $('title').textContent = 'The song list didn’t load';
      note('Check your connection, then reload the page.');
      return;
    }
    if (room !== next) return;
    songs = cache[next];
  }
  drawMachine(); drawList(); load(at[next], false);
}
for (const b of document.querySelectorAll('.rooms button')) b.onclick = () => b.dataset.room !== room && enter(b.dataset.room);
addEventListener('hashchange', () => { const h = location.hash.slice(1); if (ROOMS[h] && h !== room) enter(h); });

/* ---------- Cortado, Matcha and the beat ---------- */
$('beat').innerHTML = Array.from({ length: 22 }, (_, i) => `<i style="--h:${Math.round(42 + 34 * Math.abs(Math.sin(i * 1.7)) + 22 * Math.abs(Math.cos(i * 0.6)))};--n:${[0, 0.5, 0.25, 0.75][i % 4]}"></i>`).join('');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
for (const id of ['pc', 'pm']) $(id).onclick = () => !calm && $(id).animate([{ transform: 'none' }, { transform: 'scale(1.12,.86)', offset: 0.18 }, { transform: 'translateY(-24%) rotate(-9deg)', offset: 0.45 }, { transform: 'translateY(-10%) rotate(9deg)', offset: 0.68 }, { transform: 'scale(1.09,.9)', offset: 0.86 }, { transform: 'none' }], { duration: 750 });

$('vol').value = set.vol;
$('shuffle').setAttribute('aria-pressed', set.shuffle);
enter(room);
}
