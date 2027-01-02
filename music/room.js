// The Music Room: official ZZZ and NTE songs in YouTube's own embedded player.
// The song lists are the team builders' own (music/playlist.txt on each site), so
// a song added there shows up here too. Albums marked "fan upload" are left out.
{
const $ = (id) => document.getElementById(id);
const SITE = 'https://silverneostar.github.io/';
const ROOMS = {
  zzz: { name: 'Zenless Zone Zero', list: `${SITE}zzz-team-builder/music/playlist.txt`, player: 'deck' },
  nte: { name: 'Neverness to Everness', list: `${SITE}nte-team-builder/music/playlist.txt`, player: 'arc' },
  // These two draw on both games. By default the player matches the song: ZZZ on a record, NTE on an Arc.
  mix: { name: 'Mix', player: 'match' },
  favs: { name: 'Favourites', player: 'match' },
};
const GAMES = ['zzz', 'nte'];
const STYLES = {
  deck: [['classic', 'Classic'], ['wood', 'Wood & copper'], ['urban', 'Urban'], ['ep', 'Sunchaser']],
  arc: [['auto', 'Changes each song'], ['liquid', 'Liquid'], ['plasma', 'Plasma'], ['condensate', 'Condensate'], ['solid', 'Solid'], ['gas', 'Gas']],
};
const DISCS = ['liquid', 'plasma', 'condensate', 'solid', 'gas'];
// The beat behind the music: the café's own bars, or one of the builders' strips (assets/beat.js, loaded when picked).
const VIZ = [['cafe', 'Café bars'], ['bars', 'Bars'], ['pulse', 'Pulse line'], ['wave', 'Wave'], ['ripples', 'Ripples'], ['bloom', 'Bloom'], ['embers', 'Embers'], ['led', 'LED'], ['curve', 'Curve'], ['radial', 'Ring'], ['brush', 'Brush'], ['globe', 'Crystal ball'], ['star', 'Starlight']];
const BARS = [['classic', 'Classic'], ['neon', 'Neon'], ['digital', 'Digital'], ['y2k', 'Y2K'], ['rainbow', 'Galaxy'], ['elements', 'Elements'], ['illusion', 'Illusion'], ['sunbringer', 'Sunchaser'], ['lacrimosa', 'Lacrimosa'], ['frost', 'Frost'], ['honed-edge', 'Honed Edge'], ['auric-ink', 'Auric Ink'], ['lumiflux', 'Lumiflux'], ['starlight-knight', 'Starlight']];
const PLAY = 'M8 5v14l11-7z', PAUSE = 'M7 5h4v14H7zM13 5h4v14h-4z';

// Remembered in this browser. These are the only two keys the page writes: the team
// builders keep their saved teams in the same storage. Favourites and hidden songs
// (PICKS) are shared with the builders' Tea Rooms (lib/songPicks.js there).
const KEY = 'cafe-music-room', PICKS = 'cafe-music-songs';
let set = { room: 'zzz', player: {}, deck: 'classic', arc: 'auto', vol: 70, shuffle: false, mixShuffle: true, favGame: 'both', muted: false, viz: 'cafe', bars: 'classic', moves: 'dance', wide: false, awake: false, order: '', tempo: {}, moods: {} };
try { set = { ...set, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* start fresh */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(set)); } catch { /* not kept: fine */ } };

// Favourite and hidden songs, by YouTube id. Read again before each change, so two open tabs don't undo each other.
let picks = { favs: [], hidden: [] };
const readPicks = () => {
  try {
    const p = JSON.parse(localStorage.getItem(PICKS) || 'null');
    if (p) picks = { favs: Array.isArray(p.favs) ? p.favs : [], hidden: Array.isArray(p.hidden) ? p.hidden : [] };
  } catch { /* keep what we have */ }
};
readPicks();
function pick(kind, id, on) {
  readPicks();
  picks[kind] = picks[kind].filter((x) => x !== id);
  if (on) picks[kind].push(id);
  try { localStorage.setItem(PICKS, JSON.stringify(picks)); } catch { /* lasts until the page closes */ }
}

const videoId = (t) => (/^[\w-]{11}$/.test(t) ? t : (t.match(/(?:youtu\.be\/|[?&]v=|\/shorts\/|\/embed\/|\/live\/)([\w-]{11})/) || [])[1]);
const listId = (t) => (/[?&]v=|youtu\.be\//.test(t) ? null : (t.match(/[?&]list=([\w-]{12,})/) || [])[1]);

// In an official album on the builder, but uploaded on the singer's own channel, not the game's.
const NOT_OFFICIAL = new Set(['DgtuTSAkadA']); // Play on! (AmaLee Ver.)

/** The official songs in a playlist file: "Name | link | tempo" lines under "[Album | tags]" headings. */
function parse(text) {
  const songs = [];
  let album = '', date = '', fan = false, ost = false;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const head = line.match(/^\[(.+)\]$/);
    if (head) {
      const [name, ...tags] = head[1].split('|').map((x) => x.trim());
      album = name;
      fan = tags.some((t) => /^(fan|ai\b)/i.test(t));
      ost = tags.some((t) => /^game/i.test(t));
      date = tags.find((t) => /^\d{4}-\d{2}-\d{2}$/.test(t)) ?? '';
      continue;
    }
    if (fan) continue;
    const parts = line.split('|').map((x) => x.trim());
    const bpm = parts.length > 1 && /^\d{2,3}$/.test(parts.at(-1)) ? +parts.pop() : null;
    const link = parts.pop();
    const list = listId(link), id = list || videoId(link);
    if (id && !NOT_OFFICIAL.has(id)) songs.push({ id, list, name: parts.join(' | ') || album, album, date, ost, bpm: bpm >= 40 && bpm <= 240 ? bpm : null });
  }
  return songs;
}

const cache = {};      // each room's songs
const cur = {};        // each room's current song
let past = [], spot = 0; // songs played, for Previous on shuffle; and the current song's place in the list
const blocked = new Set();
let room = ROOMS[location.hash.slice(1)] ? location.hash.slice(1) : ROOMS[set.room] ? set.room : 'zzz';
let songs = [], player = null, ready = false, playing = false, repeat = false, skips = 0, dragging = false, versions = 'all', plays = 'all';
const song = () => cur[room];
const look = () => set.player[room] ?? ROOMS[room].player;
const kind = () => (look() === 'match' ? (song()?.game === 'nte' ? 'arc' : 'deck') : look());
const both = () => room === 'mix' || room === 'favs';
const shuffleKey = () => (room === 'mix' ? 'mixShuffle' : 'shuffle');
/** Everything this room could play, hidden songs included. */
function base() {
  if (!both()) return cache[room] ?? [];
  const all = GAMES.flatMap((g) => cache[g] ?? []);
  if (room === 'mix') return all.sort((a, b) => (b.date || '0').localeCompare(a.date || '0'));
  return all.filter((s) => picks.favs.includes(s.id) && (set.favGame === 'both' || s.game === set.favGame));
}
// Songs without singing: instrumental versions, and the games' background music.
const isInst = (s) => s.ost || /instrumental|伴奏|karaoke|off vocal/i.test(s.name);
/** What plays: the room's songs, less the hidden ones, of the kind (main or instrumental), character, version or faction picked, in the order picked. */
function pool(hidden = false) {
  const list = base().filter((s) => picks.hidden.includes(s.id) === hidden && (hidden || plays === 'all' || (plays === 'inst') === isInst(s)) && SIFT.every(([k]) => !sift[k] || tagsOf(s)[k].includes(sift[k])));
  const o = set.order;
  if (!o) return list;
  const byName = (a, b) => a.localeCompare(b, undefined, { sensitivity: 'base', numeric: true });
  const key = (s) => (room === 'favs' ? s.name : s.album);
  const at = new Map(list.map((s, i) => [s, i]));
  return list.sort((a, b) => (o === 'az' ? byName(key(a), key(b)) : o === 'za' ? byName(key(b), key(a)) : (o === 'new' ? -1 : 1) * (a.date || '').localeCompare(b.date || '')) || at.get(a) - at.get(b));
}

/* ---------- Finding songs by character, version or faction ---------- */
// Each builder publishes its characters (music/people.json); song-people.js matches them to songs.
const SIFT = [['people', 'byPeople', 'Everyone'], ['versions', 'byVersions', 'All versions'], ['factions', 'byFactions', 'All factions']];
const NO_TAGS = { people: [], versions: [], factions: [] };
const sift = {}, taggers = {}, tagged = new Map();
function tagsOf(s) {
  if (!taggers[s.game]) return NO_TAGS;
  if (!tagged.has(s)) tagged.set(s, taggers[s.game](s));
  const t = tagged.get(s);
  // With both games together, a version needs its game's name.
  return both() && t.versions.length ? { ...t, versions: t.versions.map((v) => `${s.game.toUpperCase()} ${v}`) } : t;
}
let countTags;
async function getPeople(g) {
  try {
    const [lib, r] = await Promise.all([import('../assets/song-people.js'), fetch(ROOMS[g].list.replace('playlist.txt', 'people.json'))]);
    if (!r.ok) return;
    countTags = lib.countTags;
    taggers[g] = lib.songTagger(await r.json());
    drawSift();
  } catch { /* the pickers stay hidden; everything else works */ }
}
function drawSift() {
  $('order').value = set.order;
  for (const [k, id, all] of SIFT) {
    const box = $(id), pickE = box.querySelector('select'), rows = countTags ? countTags(base(), tagsOf, k) : [];
    if (sift[k] && !rows.some(([v]) => v === sift[k])) sift[k] = '';
    box.hidden = !rows.length;
    pickE.replaceChildren(new Option(all, ''), ...rows.map(([v, n]) => new Option(`${v} (${n})`, v)));
    pickE.value = sift[k] ?? '';
  }
}
/** The list changed: redraw it, and if the song on is no longer in it, get the first one ready. */
function resift() {
  songs = pool();
  past = [];
  drawList();
  if (songs.includes(song())) { spot = songs.indexOf(song()); markSong(); } else if (!playing) load(songs[0], false);
}
for (const [k, id] of SIFT) $(id).querySelector('select').onchange = (e) => { sift[k] = e.target.value; resift(); };
$('order').onchange = (e) => { set.order = e.target.value; save(); resift(); };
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
    $('machine').innerHTML = `<span class="deck" data-finish="${set.deck}"><img class="sticker" src="${set.deck === 'ep' ? `${SITE}zzz-team-builder/stickers/sleepwalkerboo` : A + (set.deck === 'wood' ? 'leaf' : 'matcha-mini')}.webp" alt="">${set.deck === 'ep' ? `<span class="chibis">${['dracaene', 'lindverne', 'eldreda'].map((n) => `<img src="${SITE}zzz-team-builder/stickers/sunbringer-${n}.webp" alt="">`).join('')}</span>` : ''}<span class="platter"><span class="art"></span><span class="shine"></span><span class="spindle"></span></span><span class="arm"></span><span class="pivot"></span><span class="led"></span></span>`;
  } else {
    const disc = set.arc === 'auto' ? DISCS[Math.max(0, spot) % DISCS.length] : set.arc;
    $('machine').innerHTML = `<span class="arc"><img class="disc" src="${A}arc-player/disc-${disc}.svg" alt=""><img src="${A}arc-player/hub.svg" alt=""><img src="${A}arc-player/case.svg" alt=""><span class="art"></span></span>`;
  }
  drawCover();
}
function drawLooks() {
  const k = kind();
  for (const b of $('kinds').children) { b.setAttribute('aria-pressed', b.dataset.v === look()); if (b.dataset.v === 'match') b.hidden = !both(); }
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
  if (s) {
    $('title').textContent = s.name;
    $('album').textContent = both() ? `${s.album} · ${ROOMS[s.game].name}` : s.album;
  } else if (plays !== 'all' && base().some((s) => !picks.hidden.includes(s.id))) {
    $('title').textContent = plays === 'inst' ? 'No instrumentals here' : 'No main versions here';
    $('album').textContent = 'Pick “All” in the song list to hear the rest.';
  } else if (base().length) {
    $('title').textContent = 'Every song here is hidden';
    $('album').textContent = 'Open “Hidden” in the song list to bring some back.';
  } else if (room === 'favs') {
    $('title').textContent = 'No favourites here yet';
    $('album').textContent = 'Tap the heart on any song in the other rooms.';
  } else { $('title').textContent = 'No songs here yet'; $('album').textContent = ''; }
  drawBeat();
  if (look() === 'match' && !$('machine').querySelector(`.${kind()}`)) { drawLooks(); drawMachine(); }
  else if (kind() === 'arc' && set.arc === 'auto') drawMachine();
  else drawCover();
  markSong();
}
/** Hearts and the current song's highlight, here and in the list. */
function markSong() {
  const s = song();
  $('fav').hidden = $('hide').hidden = !s;
  $('fav').setAttribute('aria-pressed', !!s && picks.favs.includes(s.id));
  for (const b of document.querySelectorAll('ol .go')) b.classList.toggle('on', b.dataset.id === s?.id);
  for (const b of document.querySelectorAll('ol .heart')) b.setAttribute('aria-pressed', picks.favs.includes(b.dataset.id));
  for (const d of document.querySelectorAll('details')) d.classList.toggle('cur', !!s && d.dataset.a === groupOf(s));
}
function drawState() {
  $('room').classList.toggle('playing', playing);
  $('play').setAttribute('aria-label', playing ? 'Pause' : 'Play');
  $('play').querySelector('path').setAttribute('d', playing ? PAUSE : PLAY);
  tellBeat(); stayAwake();
  $('pm').querySelector('img').src = `../assets/matcha-body-${playing ? 'happy' : 'neutral'}.webp`;
}

/* ---------- YouTube ---------- */
function load(s, play = true) {
  cur[room] = s;
  if (s) spot = songs.indexOf(s);
  videoNow = '';
  $('seek').value = 0; $('now').textContent = $('len').textContent = '0:00';
  drawSong();
  if (!ready) return;
  if (!s) { player.stopVideo?.(); playing = false; drawState(); return; }
  if (s.list) player[play ? 'loadPlaylist' : 'cuePlaylist']({ listType: 'playlist', list: s.list, index: 0 });
  else player[play ? 'loadVideoById' : 'cueVideoById'](s.id);
}
/** A random song other than this one. The mix picks a game first, so ZZZ's longer list doesn't drown out NTE. */
function random() {
  let from = songs.filter((s) => s !== song());
  if (room === 'mix') {
    const g = GAMES.filter((x) => from.some((s) => s.game === x));
    const one = g[Math.floor(Math.random() * g.length)];
    from = from.filter((s) => s.game === one);
  }
  return from[Math.floor(Math.random() * from.length)] ?? songs[0];
}
function step(dir) {
  const s = song(), n = songs.length;
  if (!n) return;
  // Inside a whole YouTube playlist, move through its songs first.
  if (s?.list && ready) {
    const k = player.getPlaylistIndex?.() ?? -1, len = player.getPlaylist?.()?.length ?? 0;
    if (dir > 0 && k >= 0 && k < len - 1) return player.nextVideo();
    if (dir < 0 && k > 0) return player.previousVideo();
  }
  if (set[shuffleKey()]) {
    if (dir < 0) {
      let p;
      while (past.length && !songs.includes(p)) p = past.pop();
      return load(songs.includes(p) ? p : random());
    }
    if (s) past.push(s);
    return load(random());
  }
  const i = songs.indexOf(s);
  // A song just hidden or un-hearted has left the list: carry on from where it was.
  load(songs[i < 0 ? (dir > 0 ? spot % n : (spot - 1 + n) % n) : (i + dir + n) % n]);
}
window.onYouTubeIframeAPIReady = () => {
  const mount = document.createElement('div');
  $('yt').replaceChildren(mount);
  player = new YT.Player(mount, {
    host: 'https://www.youtube-nocookie.com', width: '100%', height: '100%',
    playerVars: { playsinline: 1, rel: 0 },
    events: {
      onReady: () => { ready = true; setVolume(); load(song(), false); },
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

const AD = 'YouTube is playing an ad or still loading. Your song starts right after; the room can’t skip ads.';
let still = 0, lastT = -1;
setInterval(() => {
  if (!ready || !song()) return;
  const d = player.getDuration?.() || 0, t = player.getCurrentTime?.() || 0;
  const v = player.getVideoData?.();
  if (playing && song()?.list && plays === 'main' && isInst({ name: v?.title ?? '' })) return step(1);
  if (song()?.list && v?.video_id && v.video_id !== videoNow) { videoNow = v.video_id; $('title').textContent = v.title || song().name; drawCover(); }
  // Playing, but the song's clock isn't moving: YouTube is showing an ad or still loading.
  const S = player.getPlayerState?.();
  still = (S === 1 || S === 3) && Math.abs(t - lastT) < 0.05 ? still + 1 : 0;
  lastT = t;
  if (still === 5) note(AD);
  else if (!still && $('note').textContent === AD) note('');
  if (dragging) return;
  $('seek').value = d ? (t / d) * 1000 : 0;
  $('now').textContent = clock(t); $('len').textContent = clock(d);
}, 500);

/* ---------- Controls ---------- */
$('play').onclick = () => { if (!song()) return; if (!ready) return note('Still connecting to YouTube…'); if (playing) player.pauseVideo(); else player.playVideo(); };
$('next').onclick = () => step(1);
$('prev').onclick = () => { if (ready && player.getCurrentTime?.() > 4) player.seekTo(0, true); else step(-1); };
$('shuffle').onclick = () => { const k = shuffleKey(); set[k] = !set[k]; save(); $('shuffle').setAttribute('aria-pressed', set[k]); };
$('repeat').onclick = () => { repeat = !repeat; $('repeat').setAttribute('aria-pressed', repeat); };
$('seek').oninput = () => { dragging = true; if (ready) $('now').textContent = clock(($('seek').value / 1000) * (player.getDuration?.() || 0)); };
$('seek').onchange = () => { dragging = false; if (ready) player.seekTo(($('seek').value / 1000) * (player.getDuration?.() || 0), true); };
const LOUD = 'M4 9v6h4l5 4V5L8 9zM16.500 12a4.500 4.500 0 0 0-2.500-4v8a4.500 4.500 0 0 0 2.500-4zM14 3.200v2.100a7 7 0 0 1 0 13.400v2.100a9 9 0 0 0 0-17.600z';
const QUIET = 'M4 9v6h4l5 4V5L8 9zM16 9.400 17.400 8l2.100 2.100L21.600 8 23 9.400l-2.100 2.100 2.100 2.100-1.400 1.400-2.100-2.100-2.100 2.100-1.400-1.400 2.100-2.100z';
function setVolume() {
  const off = set.muted || !set.vol;
  $('vol').value = set.muted ? 0 : set.vol;
  $('volN').textContent = off ? 'Off' : `${set.vol}%`;
  $('mute').setAttribute('aria-pressed', set.muted);
  $('mute').title = set.muted ? 'Unmute' : 'Mute';
  $('mute').setAttribute('aria-label', $('mute').title);
  $('mute').querySelector('path').setAttribute('d', off ? QUIET : LOUD);
  if (!ready) return;
  player.setVolume(set.vol);
  if (off) player.mute?.(); else player.unMute?.();
}
$('vol').oninput = () => { set.vol = +$('vol').value; set.muted = false; save(); setVolume(); };
$('mute').onclick = () => { set.muted = !set.muted; if (!set.muted && !set.vol) set.vol = 50; save(); setVolume(); };
/** The start of the next album, or the one before (round to the other end). */
function stepAlbum(dir) {
  const starts = songs.filter((s, i) => !i || s.list || songs[i - 1].list || s.album !== songs[i - 1].album || s.game !== songs[i - 1].game);
  if (starts.length < 2) return;
  const here = songs.includes(song()) ? songs.indexOf(song()) : spot;
  let k = starts.length - 1;
  while (k > 0 && songs.indexOf(starts[k]) > here) k--;
  if (song()) past.push(song());
  load(starts[(k + dir + starts.length) % starts.length]);
}
$('nextA').onclick = () => stepAlbum(1);
$('prevA').onclick = () => stepAlbum(-1);

/* ---------- The beat ---------- */
let beat = null, beatLib = null, listening = false;
// The page can't hear YouTube's sound, so the beat follows what you tapped, the song's listed tempo, or an easy 96.
const bpmOf = (s) => (s && set.tempo[s.id]) || s?.bpm || 96;
const moodOf = (s) => (s && set.moods[s.id]) || (s && beatLib ? beatLib.guessMood(s) : 'steady');
function drawBeat() {
  const s = song(), tapped = s && set.tempo[s.id];
  $('room').style.setProperty('--beat', `${60 / bpmOf(s)}s`);
  $('bpm').textContent = `♩ ${bpmOf(s)} BPM${tapped ? ' (tapped)' : s?.bpm ? '' : ' (default)'}`;
  $('tap').disabled = !s;
  $('untap').hidden = !tapped;
  const m = $('mood');
  m.hidden = !s || !beat;
  if (!m.hidden) m.textContent = `${beatLib.MOODS[moodOf(s)].label}${set.moods[s.id] ? '' : ' (guessed)'}`;
  tellBeat();
}
function tellBeat() {
  const strip = set.viz !== 'cafe' || listening;
  $('strip').classList.toggle('is-playing', playing);
  beat?.set({ viz: set.viz === 'cafe' ? 'bars' : set.viz, bars: set.bars, bpm: bpmOf(song()), playing: playing && strip, mood: moodOf(song()), listen: listening });
}
/** Shows the strip picked, loading its code and looks the first time. */
async function showBeat() {
  const strip = set.viz !== 'cafe' || listening;
  $('viz').value = set.viz; $('bars').value = set.bars;
  $('barsBox').hidden = !strip;
  $('beat').hidden = strip;
  $('strip').hidden = !strip;
  if (strip && !beat) {
    try {
      const css = document.createElement('link');
      css.rel = 'stylesheet'; css.href = '../assets/beat.css';
      const styled = new Promise((ok, no) => { css.onload = ok; css.onerror = no; });
      document.head.append(css);
      [beatLib] = await Promise.all([import('../assets/beat.js'), styled]);
      beat ??= beatLib.createBeat($('strip'));
      beat.set({
        progress: () => { const d = ready && player.getDuration?.(); return d ? Math.min(1, player.getCurrentTime() / d) : null; },
        onMic: ({ error }) => { if (!error) return; $('listenNote').textContent = error; listening = $('listen').checked = false; setTimeout(showBeat); },
      });
    } catch {
      set.viz = 'cafe'; listening = $('listen').checked = false;
      note('That beat style didn’t load. Check your connection and try again.');
      return showBeat();
    }
  }
  drawBeat();
}
$('viz').replaceChildren(...VIZ.map(([v, l]) => new Option(l, v)));
$('bars').replaceChildren(...BARS.map(([v, l]) => new Option(l, v)));
$('viz').onchange = () => { set.viz = $('viz').value; save(); showBeat(); };
$('bars').onchange = () => { set.bars = $('bars').value; save(); showBeat(); };
$('listen').onchange = () => { listening = $('listen').checked; showBeat(); };
$('mood').onclick = () => {
  const s = song(), all = Object.keys(beatLib.MOODS), n = all[(all.indexOf(moodOf(s)) + 1) % all.length];
  if (n === beatLib.guessMood(s)) delete set.moods[s.id]; else set.moods[s.id] = n;
  save(); drawBeat();
};
let taps = [];
$('tap').onclick = () => {
  const s = song(), now = performance.now();
  if (!s) return;
  taps = [...taps.filter((t) => now - t < 2500), now];
  if (taps.length < 4) return;
  const v = Math.round((60000 * (taps.length - 1)) / (now - taps[0]));
  if (v >= 40 && v <= 240) { set.tempo[s.id] = v; save(); drawBeat(); }
};
$('untap').onclick = () => { delete set.tempo[song()?.id]; taps = []; save(); drawBeat(); };

/* ---------- Room settings ---------- */
function drawSettings() {
  $('room').dataset.moves = set.moves;
  for (const b of $('moves').children) b.setAttribute('aria-pressed', b.dataset.v === set.moves);
  $('room').toggleAttribute('data-wide', set.wide);
  $('wide').checked = set.wide; $('awake').checked = set.awake;
}
for (const b of $('moves').children) b.onclick = () => { set.moves = b.dataset.v; save(); drawSettings(); };
$('wide').onchange = () => { set.wide = $('wide').checked; save(); drawSettings(); };
// Keeps the phone's screen on while music plays, where the browser can.
$('awakeBox').hidden = !('wakeLock' in navigator);
let lock = null;
async function stayAwake() {
  const on = set.awake && playing && document.visibilityState === 'visible';
  if (on && (!lock || lock.released)) { try { lock = await navigator.wakeLock.request('screen'); if (!(set.awake && playing)) stayAwake(); } catch { lock = null; } }
  else if (!on && lock) { lock.release().catch(() => {}); lock = null; }
}
$('awake').onchange = () => { set.awake = $('awake').checked; save(); stayAwake(); };
document.addEventListener('visibilitychange', () => set.awake && stayAwake());

/* ---------- Favourites and hidden songs ---------- */
/** Rebuild the list after a change, leaving the current song alone unless it was hidden. */
function refresh() {
  songs = pool();
  drawList();
  const s = song();
  if (s && picks.hidden.includes(s.id)) {
    past = past.filter((x) => x !== s);
    const was = playing;
    if (!songs.length) load(undefined);
    else load(set[shuffleKey()] ? random() : songs[spot % songs.length], was);
  } else if (!s && songs.length) load(songs[0], false);
  else { if (songs.includes(s)) spot = songs.indexOf(s); if (s) markSong(); else drawSong(); }
}
function heart(s) { if (s) { pick('favs', s.id, !picks.favs.includes(s.id)); refresh(); } }
let undoTimer;
function hide(s, on = true) {
  if (!s) return;
  pick('hidden', s.id, on);
  refresh();
  clearTimeout(undoTimer);
  $('undo').hidden = !on;
  if (!on) return;
  $('undoText').textContent = `“${s.name}” is hidden and won’t play.`;
  $('undoB').onclick = () => hide(s, false);
  undoTimer = setTimeout(() => { $('undo').hidden = true; }, 9000);
}
$('fav').onclick = () => heart(song());
$('hide').onclick = () => hide(song());
for (const b of $('favGame').children) b.onclick = () => {
  set.favGame = b.dataset.v; save(); drawFavGame(); drawSift();
  songs = pool();
  drawList();
  if (songs.includes(song())) { spot = songs.indexOf(song()); markSong(); } else load(songs[0], playing);
};
function drawFavGame() {
  $('favGame').hidden = room !== 'favs';
  for (const b of $('favGame').children) b.setAttribute('aria-pressed', b.dataset.v === set.favGame);
}

/* ---------- The song list ---------- */
const HEART = 'M12 20.500 4.200 12.700a4.900 4.900 0 0 1 6.900-6.900l.9.9.9-.9a4.900 4.900 0 0 1 6.900 6.900z';
const HIDE = 'M3.300 2 2 3.300l4 4C4 8.600 2.500 10.500 2 12c1.200 3.400 5 7 10 7 1.700 0 3.200-.4 4.600-1.100l4.100 4.100 1.300-1.300zM12 17c-2.800 0-5-2.200-5-5 0-.9.200-1.700.6-2.400l1.600 1.600a3 3 0 0 0 3.600 3.600l1.600 1.600c-.7.4-1.500.6-2.400.6zm0-12c-1.300 0-2.500.2-3.600.7l1.700 1.700A5 5 0 0 1 16.600 14l2.700 2.700c1.300-1.300 2.300-3 2.700-4.700-1.200-3.400-5-7-10-7z';
const icon = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const groupOf = (s) => (room === 'favs' ? ROOMS[s.game].name : `${s.game}|${s.album}`);
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const when = (d) => (d ? `${MONTHS[+d.slice(5, 7) - 1]} ${d.slice(0, 4)}` : '');
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
function drawList() {
  const shown = document.querySelectorAll('details'), open = new Set([...shown].filter((d) => d.open).map((d) => d.dataset.a));
  const known = new Set([...shown].map((d) => d.dataset.a));
  const q = $('find').value.trim().toLowerCase();
  const hiddenOnes = pool(true), off = versions === 'hidden';
  $('hidB').textContent = `Hidden (${hiddenOnes.length})`;
  const from = off ? hiddenOnes : songs, groups = new Map();
  let n = 0;
  for (const s of from) {
    if (q && !`${s.name} ${s.album}`.toLowerCase().includes(q)) continue;
    n++;
    const g = groupOf(s);
    if (!groups.has(g)) groups.set(g, []);
    groups.get(g).push(s);
  }
  $('lh').textContent = room === 'mix' ? 'Songs from both games' : room === 'favs' ? 'Your favourites' : `${ROOMS[room].name} songs`;
  const what = (k) => `${k} ${room === 'favs' ? 'favourite' : 'official song'}${k === 1 ? '' : 's'}`;
  $('count').textContent = off && !n && !q ? 'No hidden songs. Use the crossed-out eye next to a song to stop it from playing.'
    : !from.length ? (room === 'favs' ? 'Tap the heart on any song to add it here. Favourites are saved in this browser.' : 'Nothing to show.')
    : !n ? 'No songs match. Try another name.'
    : off ? `${n} hidden song${n === 1 ? '' : 's'}. These never play until you show them again.`
    : n === from.length ? what(n) + (room === 'favs' ? '' : ` in ${groups.size} albums`) : `${n} of ${from.length} songs`;
  $('albums').replaceChildren(...[...groups].map(([key, rows]) => {
    const d = el('details'), fav = room === 'favs', first = rows.find((s) => !s.list);
    d.dataset.a = key;
    d.open = open.has(key) || (off && groups.size < 9) || (fav && !known.has(key)) || (!!q && groups.size < 6);
    const sum = el('summary'), th = el('span', '', 'th');
    if (first) { const img = el('img'); img.alt = ''; img.loading = 'lazy'; img.src = `https://i.ytimg.com/vi/${first.id}/hqdefault.jpg`; th.append(img); }
    const txt = el('span');
    txt.append(el('b', fav ? key : rows[0].album), el('small', [room === 'mix' && ROOMS[rows[0].game].name, !fav && when(rows[0].date), `${rows.length} song${rows.length > 1 ? 's' : ''}`].filter(Boolean).join(' · ')));
    sum.append(th, txt);
    const ol = el('ol');
    // Filled when opened: some albums have over a hundred songs.
    const fill = () => {
      if (ol.firstChild) return;
      ol.append(...rows.map((s, k) => {
        const li = el('li'), only = blocked.has(s.id), b = el(only ? 'a' : off ? 'span' : 'button', '', 'go'), label = el('span', s.name);
        if (fav) label.append(el('small', s.album));
        if (only) { b.href = `https://www.youtube.com/watch?v=${s.id}`; label.append(el('small', 'Only plays on YouTube: open it there')); }
        else if (!off) b.onclick = () => { if (song()) past.push(song()); load(s); if (!ready) note('Still connecting to YouTube…'); };
        b.dataset.id = s.id;
        b.append(el('i', `${k + 1}`), label);
        li.append(b);
        if (off) {
          const show = el('button', 'Show again', 'show');
          show.setAttribute('aria-label', `Show ${s.name} again`);
          show.onclick = () => hide(s, false);
          li.append(show);
        } else {
          const h = el('button', '', 'ic heart'), x = el('button', '', 'ic');
          h.innerHTML = icon(HEART); h.dataset.id = s.id; h.title = 'Favourite'; h.setAttribute('aria-label', `Favourite: ${s.name}`); h.onclick = () => heart(s);
          x.innerHTML = icon(HIDE); x.title = 'Hide, so it never plays'; x.setAttribute('aria-label', `Hide ${s.name}`); x.onclick = () => hide(s);
          li.append(h, x);
        }
        return li;
      }));
      markSong();
    };
    d.ontoggle = () => d.open && fill();
    if (!off && !fav && rows.length > 1) {
      const all = el('button', 'Play album', 'pa');
      all.insertAdjacentHTML('afterbegin', icon(PLAY));
      all.onclick = () => { if (song()) past.push(song()); load(rows[0]); if (!ready) note('Still connecting to YouTube…'); };
      d.append(sum, all, ol);
    } else d.append(sum, ol);
    if (d.open) fill();
    return d;
  }));
  markSong();
}
$('find').oninput = drawList;
for (const b of $('vers').children) b.onclick = () => { versions = b.dataset.v; for (const x of $('vers').children) x.setAttribute('aria-pressed', x === b);
  // “Hidden” only shows a list; the others also choose what plays.
  if (versions === 'hidden' || versions === plays) return drawList();
  plays = versions;
  const s = song(), was = playing;
  resift();
  // A song of the other kind makes way at once, for the same album's version if there is one.
  if (s && !songs.includes(s)) load(songs.find((x) => x.album === s.album && x.game === s.game) ?? songs[0], was);
};

/* ---------- Rooms ---------- */
async function getList(g) {
  if (cache[g]) return;
  getPeople(g);
  const r = await fetch(ROOMS[g].list);
  if (!r.ok) throw new Error(r.status);
  cache[g] = parse(await r.text()).map((s) => ({ ...s, game: g }));
}
const loading = {};
const once = (g) => (loading[g] ??= getList(g).finally(() => { delete loading[g]; }));
async function enter(next) {
  const was = playing ? song() : null;
  room = next;
  set.room = next; save(); readPicks();
  if (location.hash !== `#${next}`) history.replaceState(null, '', `#${next}`);
  document.body.dataset.room = next;
  for (const b of document.querySelectorAll('.rooms button')) b.setAttribute('aria-pressed', b.dataset.room === next);
  $('shuffle').setAttribute('aria-pressed', set[shuffleKey()]);
  note(''); $('find').value = ''; $('undo').hidden = true; past = [];
  for (const [k] of SIFT) sift[k] = '';
  $('title').textContent = 'Loading songs…'; $('album').textContent = '';
  drawFavGame(); drawLooks();
  const want = both() ? GAMES : [next];
  await Promise.allSettled(want.map(once));
  if (room !== next) return;
  const missing = want.filter((g) => !cache[g]);
  if (missing.length === want.length) {
    songs = []; cur[next] = undefined;
    if (ready) player.stopVideo?.();
    playing = false; drawState(); drawMachine(); drawList();
    $('title').textContent = 'The song list didn’t load'; $('album').textContent = ''; $('count').textContent = '';
    note('Check your connection, then reload the page.');
    return;
  }
  drawSift();
  songs = pool();
  drawMachine();
  // Keep a playing song going if this room has it too.
  if (was && songs.includes(was)) { cur[next] = was; spot = songs.indexOf(was); drawList(); drawLooks(); drawMachine(); drawSong(); }
  else {
    if (ready) player.stopVideo?.();
    playing = false; drawState(); drawList();
    load(songs.includes(cur[next]) ? cur[next] : next === 'mix' && set.mixShuffle ? random() : songs[0], false);
    drawLooks();
  }
  if (missing.length) note(`The ${ROOMS[missing[0]].name} songs didn’t load, so only the other game is here. Reload to try again.`);
}
for (const b of document.querySelectorAll('.rooms button')) b.onclick = () => b.dataset.room !== room && enter(b.dataset.room);
addEventListener('hashchange', () => { const h = location.hash.slice(1); if (ROOMS[h] && h !== room) enter(h); });

/* ---------- Cortado, Matcha and the beat ---------- */
$('beat').innerHTML = Array.from({ length: 22 }, (_, i) => `<i style="--h:${Math.round(42 + 34 * Math.abs(Math.sin(i * 1.7)) + 22 * Math.abs(Math.cos(i * 0.6)))};--n:${[0, 0.5, 0.25, 0.75][i % 4]}"></i>`).join('');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
for (const id of ['pc', 'pm']) $(id).onclick = () => !calm && $(id).animate([{ transform: 'none' }, { transform: 'scale(1.12,.86)', offset: 0.18 }, { transform: 'translateY(-24%) rotate(-9deg)', offset: 0.45 }, { transform: 'translateY(-10%) rotate(9deg)', offset: 0.68 }, { transform: 'scale(1.09,.9)', offset: 0.86 }, { transform: 'none' }], { duration: 750 });

setVolume();
drawSettings();
showBeat();
// A song hearted or hidden in another tab (the builders' Tea Rooms share the list).
addEventListener('storage', (e) => { if (e.key === PICKS) { readPicks(); refresh(); } });
enter(room);
}
