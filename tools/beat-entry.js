// The beat strip for the café's Music Room, from the ZZZ builder's beatEngine.js.
// That file is made for React; the few hooks it uses are in beat-hooks.js.
import { component } from './beat-hooks.js';
import { MOODS, guessMood, useBeatEngine, useMicAnalyser } from 'beat-engine';

export { MOODS, guessMood };
const BARS = 28;

// Starlight's shooting stars: each fall gets its own start, slant, size and length, as in the builders.
const newStar = (e) => {
  if (!e.animationName.startsWith('room-star-rain')) return;
  const k = (e.target.classList?.contains('music__fx') ? 2 : 0) + (e.pseudoElement === '::after' ? 1 : 0);
  const st = e.currentTarget.style;
  const put = (n, v) => st.setProperty(`--sk-${n}${k}`, v);
  put('s', (0.85 + Math.random() * 0.3).toFixed(2));
  put('x', `${(Math.random() * 85).toFixed(1)}%`);
  put('a', `${(18 + Math.random() * 22).toFixed(1)}deg`);
  put('d', String([1, 1.5, 2, 3, 4][Math.floor(Math.random() * 5)]));
  put('n', e.animationName === 'room-star-rain' ? 'room-star-rain-b' : 'room-star-rain');
  put('w', '0s');
};

/** Draws the strip in `host`; call set() with what changed: { viz, bars, bpm, playing, mood, progress, listen, onMic }. */
export function createBeat(host) {
  let p = { viz: 'bars', bars: 'classic', bpm: 100, playing: false, mood: 'steady', progress: () => null, listen: false };
  const barsRef = { current: null };
  const canvasRef = { current: null };
  let drawn = '';
  let told = '';
  const draw = () => {
    if (drawn === p.viz) return;
    drawn = p.viz;
    host.innerHTML = `<div class="music__beat">${
      p.viz === 'bars'
        ? `<div class="music__bars">${Array.from({ length: BARS }, (_, i) => `<span style="--i:${i}"></span>`).join('')}</div>`
        : '<canvas class="music__pulse"></canvas>'
    }<i class="music__fx"></i></div>`;
    host.firstChild.addEventListener('animationiteration', newStar);
    barsRef.current = host.querySelector('.music__bars');
    canvasRef.current = host.querySelector('canvas');
  };
  const c = component(() => {
    draw();
    host.firstChild.dataset.viz = p.viz;
    host.firstChild.dataset.bars = p.bars;
    const mic = useMicAnalyser(p.listen);
    useBeatEngine({ ...p, barsRef, canvasRef, live: mic.analyser });
    const now = `${!!mic.analyser}|${mic.error}`;
    if (now !== told) {
      told = now;
      p.onMic?.(mic);
    }
  });
  c.run();
  return {
    set(next) {
      p = { ...p, ...next };
      c.run();
    },
  };
}
