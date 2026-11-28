// docs and 404: the table of contents follows the reader; code blocks copy
import { $$, boot } from './core.js';
boot();
const links = $$('.toc a'), map = new Map(links.map(a => [a.getAttribute('href').slice(1), a]));
if (links.length) {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { links.forEach(a => a.classList.remove('on')); const a = map.get(e.target.id); a && a.classList.add('on'); } }), { rootMargin: '-15% 0px -75% 0px' });
  $$('.doc h2[id]').forEach(h => io.observe(h));
}
