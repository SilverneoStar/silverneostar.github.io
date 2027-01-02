// Picks the beat strip's rules (and the animations they use) out of the ZZZ builder's styles.css.
const fs = require('fs');
const [, , css, postcssPath] = process.argv;
const postcss = require(postcssPath);
const root = postcss.parse(fs.readFileSync(css, 'utf8'));
const out = postcss.root();
const frames = {};
root.walkAtRules(/keyframes$/, (k) => { frames[k.params] = k; });
const want = (s) => /music__(beat|bars|pulse|fx)/.test(s) && !/music__pal|music-(deck|arc|disc)|music__stage/.test(s);
const take = (from, to) => {
  for (const n of from.nodes || []) {
    if (n.type === 'rule') {
      const s = n.selectors.filter(want);
      if (s.length) { const c = n.clone(); c.selectors = s; to.append(c); }
    } else if (n.type === 'atrule' && /^(media|supports)$/.test(n.name)) {
      const a = n.clone({ nodes: [] });
      take(n, a);
      if (a.nodes.length) to.append(a);
    } else if (n.type === 'atrule' && n.name === 'property') to.append(n.clone());
  }
};
take(root, out);
const text = out.toString();
for (const k in frames) if (new RegExp(`\\b${k}(?![\\w-])`).test(text)) out.append(frames[k].clone());
process.stdout.write(out.toString());
