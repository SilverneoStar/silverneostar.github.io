// The three React hooks beatEngine.js uses, for one component outside React.
let now;
export function component(render) {
  const slots = [];
  const self = {
    run() {
      const before = now;
      now = { slots, i: 0, self, effects: [] };
      const { effects } = now;
      render();
      now = before;
      effects.forEach((f) => f());
    },
  };
  return self;
}
const slot = (make) => {
  const i = now.i++;
  return (now.slots[i] ??= make());
};
export const useRef = (v) => slot(() => ({ current: v }));
export function useState(first) {
  const { self } = now;
  const s = slot(() => ({ v: first }));
  s.set ??= (v) => {
    const same = v === s.v || (v && s.v && typeof v === 'object' && JSON.stringify(Object.keys(v)) === JSON.stringify(Object.keys(s.v)) && Object.keys(v).every((k) => v[k] === s.v[k]));
    if (same) return;
    s.v = v;
    self.run();
  };
  return [s.v, s.set];
}
export function useEffect(fn, deps) {
  const s = slot(() => ({}));
  if (s.deps && deps && deps.every((d, i) => Object.is(d, s.deps[i]))) return;
  s.deps = deps;
  now.effects.push(() => {
    s.off?.();
    s.off = fn();
  });
}
