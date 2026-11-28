// nda core: helpers, the nav, smooth scroll, reveals, the agents' faces, the redaction field behind every page, and Wallet Standard.
import Lenis from 'lenis';
export const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
export const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const HOVER = matchMedia('(hover: hover)').matches;
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const short = (a, n = 4) => a ? a.slice(0, n) + '…' + a.slice(-n) : '';
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const num = (x, d = 2) => x == null || !isFinite(x) ? '—' : (+x).toLocaleString('en-US', { maximumFractionDigits: d });
export const usd = x => x == null || !isFinite(x) ? '—' : '$' + (+x).toLocaleString('en-US', { maximumFractionDigits: x >= 100 ? 0 : 2 });
export const ago = t => { if (!t) return '—'; const s = Date.now() / 1000 - t; return s < 60 ? Math.max(1, Math.floor(s)) + 's ago' : s < 3600 ? Math.floor(s / 60) + 'm ago' : s < 86400 ? Math.floor(s / 3600) + 'h ago' : Math.floor(s / 86400) + 'd ago'; };
export const solscan = (x, kind = 'tx') => `https://solscan.io/${kind}/${x}`;
export const B58 = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
export async function api(path, ms = 15000) { const r = await fetch('/api/' + path, { signal: AbortSignal.timeout(ms) }); const j = await r.json().catch(() => ({ error: 'the server sent something unreadable' })); if (!r.ok || j.error) throw new Error(j.error || r.statusText); return j; }
export async function rpc(method, params) { const r = await fetch('/api/rpc', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) }); const j = await r.json(); if (j.error) throw new Error(j.error.message || 'rpc error'); return j.result; }
export function toast(m) { let t = $('#toast'); if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); document.body.append(t); } t.innerHTML = m; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 4600); }
export function copy(text, what = 'copied') { navigator.clipboard.writeText(text).then(() => toast(what)).catch(() => toast('copy failed')); }
const A = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
export function b58(bytes) { let n = 0n; for (const b of bytes) n = n * 256n + BigInt(b); let s = ''; while (n > 0n) { s = A[Number(n % 58n)] + s; n /= 58n; } for (const b of bytes) { if (b === 0) s = '1' + s; else break; } return s; }
export function unb58(str) { let n = 0n; for (const c of str) { const i = A.indexOf(c); if (i < 0) throw new Error('not base58'); n = n * 58n + BigInt(i); } const out = []; while (n > 0n) { out.unshift(Number(n % 256n)); n /= 256n; } for (const c of str) { if (c === '1') out.unshift(0); else break; } return new Uint8Array(out); }
export const wait = ms => new Promise(r => setTimeout(r, RM ? 0 : ms));

// ---------------------------------------------------------------- the agents' faces (CSS): blink, look at you, think, nod, refuse
// <div class="ag"></div> anywhere becomes an agent; el._ag.say('ok' | 'no' | 'hi' | 'think' | 'idle')
const AGENTS = new Set();
export function agentEl(el) {
  if (el._ag) return el._ag;
  el.innerHTML = '<span class="face"><i class="eye l"></i><i class="eye r"></i><i class="mo"></i></span>';
  const st = { el, mood: 'idle', t: 0, lx: 0, ly: 0 };
  const set = m => { el.classList.remove('ok', 'no', 'hi', 'think'); if (m !== 'idle') { void el.offsetWidth; el.classList.add(m); } st.mood = m; };
  const api = {
    say(m) { clearTimeout(st.t); set(m); if (m === 'ok' || m === 'no' || m === 'hi') st.t = setTimeout(() => set('idle'), m === 'hi' ? 1400 : 1900); },
    think() { clearTimeout(st.t); set('think'); },
  };
  el._ag = api; AGENTS.add(st);
  const blink = () => { if (!RM && document.contains(el)) { el.classList.add('blink'); setTimeout(() => el.classList.remove('blink'), 140); } setTimeout(blink, 2200 + Math.random() * 4200); };
  setTimeout(blink, 800 + Math.random() * 3000);
  return api;
}
let px = -1, py = -1;
function faces() {
  if (RM) return;
  addEventListener('pointermove', e => { px = e.clientX; py = e.clientY; }, { passive: true });
  const loop = () => {
    for (const s of AGENTS) {
      if (s.mood === 'think') continue;
      const r = s.el.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) continue;
      let tx = 0, ty = 0;
      if (px >= 0) { const dx = px - (r.left + r.width / 2), dy = py - (r.top + r.height / 2), d = Math.hypot(dx, dy) || 1; const k = Math.min(1, d / 420); tx = dx / d * k; ty = dy / d * k; }
      s.lx += (tx - s.lx) * 0.12; s.ly += (ty - s.ly) * 0.12;
      s.el.style.setProperty('--lx', s.lx.toFixed(3)); s.el.style.setProperty('--ly', s.ly.toFixed(3));
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

// ---------------------------------------------------------------- Wallet Standard: connect, sign raw transaction bytes
const wallets = new Map();
const reg = { register(...ws) { for (const w of ws) { if (w && w.features && w.features['standard:connect'] && (w.chains || []).some(c => String(c).startsWith('solana:'))) wallets.set(w.name, w); } return () => { }; } };
try { addEventListener('wallet-standard:register-wallet', ({ detail: cb }) => { try { cb(reg); } catch (e) { } }); dispatchEvent(new CustomEvent('wallet-standard:app-ready', { detail: reg })); } catch (e) { }
export const W = { w: null, acc: null, get addr() { return this.acc ? this.acc.address : null; } };
const wsubs = new Set(); export const onWallet = f => { wsubs.add(f); f(W.addr); };
const emit = () => { wsubs.forEach(f => { try { f(W.addr); } catch (e) { } }); paintW(); };
export async function connectTo(name, silent) {
  const w = wallets.get(name); if (!w) throw new Error(name + ' is not installed');
  const r = await w.features['standard:connect'].connect(silent ? { silent: true } : undefined);
  const acc = (r && r.accounts && r.accounts[0]) || (w.accounts && w.accounts[0]); if (!acc) throw new Error('the wallet returned no account');
  W.w = w; W.acc = acc; try { localStorage.setItem('nda:w', name); } catch (e) { }
  const ev = w.features['standard:events']; if (ev) ev.on('change', ({ accounts }) => { if (accounts) { W.acc = accounts[0] || null; if (!W.acc) W.w = null; emit(); } });
  emit(); return acc.address;
}
export async function disconnect() { try { const f = W.w && W.w.features['standard:disconnect']; if (f) await f.disconnect(); } catch (e) { } W.w = null; W.acc = null; try { localStorage.removeItem('nda:w'); } catch (e) { } emit(); }
export async function signTx(bytes) {
  if (!W.w) throw new Error('connect a wallet first'); const f = W.w.features['solana:signTransaction'];
  if (!f) throw new Error(W.w.name + " can't sign transactions here");
  const [o] = await f.signTransaction({ account: W.acc, transaction: bytes, chain: 'solana:mainnet' }); return o.signedTransaction;
}
const KNOWN = [['Phantom', 'https://phantom.app/download'], ['Solflare', 'https://solflare.com/download'], ['Backpack', 'https://backpack.app/download']];
export function openPicker() {
  let m = $('#wmodal'); if (!m) { m = document.createElement('div'); m.className = 'modal'; m.id = 'wmodal'; document.body.append(m); m.addEventListener('click', async e => { if (e.target === m || e.target.closest('[data-close]')) return m.classList.remove('on'); const b = e.target.closest('button[data-w],button[data-url]'); if (!b) return; if (b.dataset.url) return open(b.dataset.url, '_blank', 'noopener'); try { await connectTo(b.dataset.w); m.classList.remove('on'); toast('connected ' + short(W.addr)); } catch (er) { toast('not connected: ' + esc(er.message || 'refused')); } }); }
  const have = [...wallets.values()], names = new Set(have.map(w => w.name));
  m.innerHTML = `<div class="box"><h3>connect a wallet</h3><p class="mbody">it only funds your agent. your agent signs everything else itself.</p><div class="wl">${have.map(w => `<button type="button" data-w="${esc(w.name)}">${w.icon ? `<img src="${esc(w.icon)}" alt="">` : `<b>${esc(w.name[0])}</b>`}${esc(w.name)}<small>detected</small></button>`).join('')}${KNOWN.filter(([n]) => !names.has(n)).map(([n, u]) => `<button type="button" data-url="${u}"><b>${n[0]}</b>${n}<small>install</small></button>`).join('')}</div><button class="btn btn-o btn-s wide" type="button" data-close>not now</button></div>`;
  m.classList.add('on');
}
function paintW() { const b = $('#wbtn'); if (!b) return; b.classList.toggle('on', !!W.addr); $('.t', b).textContent = W.addr ? short(W.addr) : 'connect'; }
function walletInit() {
  const b = $('#wbtn'); let armed = 0;
  if (b) b.addEventListener('click', () => { if (!W.addr) return openPicker(); if (Date.now() - armed < 3000) { disconnect(); toast('disconnected'); return; } armed = Date.now(); toast('tap again to disconnect ' + short(W.addr)); });
  let pref = null; try { pref = localStorage.getItem('nda:w'); } catch (e) { }
  if (pref) (async () => { for (let i = 0; i < 12 && !wallets.has(pref); i++) await new Promise(r => setTimeout(r, 200)); if (wallets.has(pref)) connectTo(pref, true).catch(() => { }); })();
  paintW();
}

// ---------------------------------------------------------------- motion helpers
export function reveals(root = document) {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); if (e.target.classList.contains('eb')) decode($('.ebt', e.target)); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  $$('.rv,.stag,.split,.eb,.redact', root).forEach(el => io.observe(el));
}
export function splitWords(root = document) {
  $$('.split', root).forEach(el => {
    if (el.dataset.split) return; el.dataset.split = '1'; let i = 0;
    const walk = node => [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const f = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(p => { if (!p) return; if (/^\s+$/.test(p)) return f.append(' '); const w = document.createElement('span'), s = document.createElement('span'); w.className = 'w'; s.textContent = p; s.style.setProperty('--i', i++); w.append(s); f.append(w); });
        n.replaceWith(f);
      } else if (n.nodeType === 1 && n.tagName !== 'svg') walk(n);
    });
    walk(el);
  });
}
const NOISE = 'abcdefghijklmnopqrstuvwxyz0123456789█';
export function decode(el, ms = 700) {
  if (!el || RM) return; const txt = el.dataset.txt || (el.dataset.txt = el.textContent), t0 = performance.now(), n = txt.length;
  const st = now => { const u = (now - t0) / ms; let s = ''; for (let i = 0; i < n; i++) { const c = txt[i]; s += c === ' ' || u * n * 1.3 > i + 2 ? c : NOISE[(Math.random() * NOISE.length) | 0]; } el.textContent = s; if (u < 1) requestAnimationFrame(st); else el.textContent = txt; };
  requestAnimationFrame(st);
}
export function countTo(el, to, fmt = v => num(v, 0), ms = 1300) { if (!el) return; if (to == null || !isFinite(to)) { el.textContent = '—'; return; } if (RM) { el.textContent = fmt(to); return; } const from = +(el.dataset.v || 0), t0 = performance.now(); el.dataset.v = to; const st = now => { const u = clamp((now - t0) / ms), e = 1 - Math.pow(1 - u, 3); el.textContent = fmt(from + (to - from) * e); if (u < 1) requestAnimationFrame(st); }; requestAnimationFrame(st); }

// smooth scrolling, skipped under reduced motion; in-page links glide
export let lenis = null;
function smooth() {
  if (RM) return;
  try { lenis = new Lenis({ lerp: 0.09, autoRaf: true }); window.__lenis = lenis; } catch (e) { lenis = null; return; }
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href*="#"]'); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const u = new URL(a.href, location.href); if (u.host !== location.host || u.pathname !== location.pathname || u.hash.length < 2) return;
    const t = document.getElementById(decodeURIComponent(u.hash.slice(1))); if (!t) return;
    e.preventDefault(); lenis.scrollTo(t, { offset: t.id === 'top' ? 0 : -60, duration: 1.4 }); history.replaceState(null, '', u.hash);
  });
  if (location.hash.length > 1) { const t = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (t) setTimeout(() => lenis.scrollTo(t, { offset: -60, immediate: true }), 60); }
}
export function scrollToEl(el, offset = -90) { if (!el) return; if (lenis) lenis.scrollTo(el, { offset, duration: 1.1 }); else el.scrollIntoView({ block: 'start' }); }

// ---------------------------------------------------------------- the background: slips of paper drift up behind the page and get
// redacted line by line; a few small agents float among them, blink, and look where your pointer is. sparse, slow, and paused when hidden.
function drift() {
  if (RM) return;
  const cv = document.createElement('canvas'); cv.id = 'bgfx'; cv.setAttribute('aria-hidden', 'true'); document.body.prepend(cv);
  const g = cv.getContext('2d'); if (!g) return;
  let W = 0, H = 0, dpr = 1, items = [], last = 0, t = 0, raf = 0, mx = -1, my = -1, colL = 0, colR = 0;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const INK = '14,16,20';
  function make(y) {
    const z = rnd(0.45, 1), face = Math.random() < 0.26;
    // mostly in the margins, so the reading column stays quiet
    const gut = colL > 80 && Math.random() < 0.8, x = gut ? (Math.random() < 0.5 ? rnd(-30, colL - 24) : rnd(colR + 24, W + 30)) : rnd(-40, W + 40);
    const o = { face, z, x, y: y != null ? y : rnd(-60, H + 60), vy: rnd(5, 13) * z, sway: rnd(0.2, 0.6), ph: rnd(0, 6.28), rot: rnd(-0.18, 0.18), vr: rnd(-0.03, 0.03) };
    if (face) { o.s = rnd(26, 40) * z; o.blinkAt = rnd(1, 6); o.blink = -1; }
    else { o.w = rnd(64, 104) * z; o.h = o.w * 1.28; o.lines = Array.from({ length: 4 }, () => ({ w: rnd(0.42, 0.82), r: Math.random() < 0.18 ? 1 : 0 })); o.next = rnd(1.5, 7); }
    return o;
  }
  function resize() {
    dpr = Math.min(devicePixelRatio || 1, 1.5); W = innerWidth; H = innerHeight;
    const wr = document.querySelector('.band .wrap, .wrap'); if (wr) { const r = wr.getBoundingClientRect(), cs = getComputedStyle(wr); colL = r.left + parseFloat(cs.paddingLeft); colR = r.right - parseFloat(cs.paddingRight); } else { colL = 0; colR = W; }
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.width = W + 'px'; cv.style.height = H + 'px';
    const n = Math.round(Math.max(6, Math.min(16, W * H / 110000)));
    while (items.length < n) items.push(make()); items.length = n;
  }
  const pin = document.getElementById('heroPin');
  function draw(now) {
    raf = requestAnimationFrame(draw);
    if (now - last < 33) return; const dt = Math.min(0.08, (now - last) / 1000 || 0.033); last = now; t += dt;
    if (pin && pin.getBoundingClientRect().bottom > innerHeight + 4) { g.clearRect(0, 0, cv.width, cv.height); return; }
    const vel = lenis ? lenis.velocity || 0 : 0;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    for (const o of items) {
      // drift up; scrolling pushes the near ones harder, which reads as depth
      o.y -= (o.vy + vel * 2.2 * o.z) * dt; o.rot += o.vr * dt;
      const x = o.x + Math.sin(t * o.sway + o.ph) * 14 * o.z;
      const ext = o.face ? o.s : o.h;
      if (o.y < -ext - 40) Object.assign(o, make(H + ext + 20));
      if (o.y > H + ext + 60) Object.assign(o, make(-ext - 20));
      g.save(); g.globalAlpha = 1 - 0.62 * clamp(Math.min(x - colL, colR - x) / 90); g.translate(x, o.y); g.rotate(o.rot);
      if (o.face) {
        const S = o.s, a = 0.1 + o.z * 0.08;
        g.strokeStyle = `rgba(${INK},${a})`; g.lineWidth = 1.5; g.beginPath(); g.roundRect(-S / 2, -S / 2, S, S, S * 0.27); g.stroke();
        // the eyes look at your pointer, and blink
        if (t > o.blinkAt && o.blink < 0) { o.blink = 0; o.blinkAt = t + rnd(2.5, 7); }
        let sy = 1; if (o.blink >= 0) { o.blink += dt; const b = o.blink / 0.18; sy = b < 1 ? 1 - Math.sin(b * Math.PI) * 0.9 : 1; if (b >= 1) o.blink = -1; }
        let lx = 0, ly = 0; if (mx >= 0) { const dx = mx - x, dy = my - o.y, d = Math.hypot(dx, dy) || 1; lx = dx / d * S * 0.05; ly = dy / d * S * 0.04; }
        g.fillStyle = `rgba(${INK},${a + 0.08})`;
        for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(sx * S * 0.19 + lx, -S * 0.08 + ly, S * 0.07, S * 0.07 * sy, 0, 0, 7); g.fill(); }
        g.fillRect(-S * 0.3 + lx * 0.5, S * 0.14, S * 0.6, S * 0.12);
      } else {
        const w = o.w, h = o.h, a = 0.22 + o.z * 0.3;
        g.fillStyle = `rgba(255,255,255,${a})`; g.strokeStyle = `rgba(${INK},${0.035 + o.z * 0.04})`; g.lineWidth = 1;
        g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 4); g.fill(); g.stroke();
        if (t > o.next) { o.next = t + rnd(2.5, 8); const open = o.lines.filter(l => l.r === 0); if (open.length > 1) open[(Math.random() * open.length) | 0].r = 0.001; else o.lines.forEach(l => { l.r = 0; }); }
        o.lines.forEach((l, i) => {
          const ly = -h / 2 + h * 0.22 + i * h * 0.17, lw = w * 0.74 * l.w;
          g.fillStyle = `rgba(${INK},${0.05 + o.z * 0.04})`; g.fillRect(-w * 0.37, ly, lw, Math.max(1.5, h * 0.035));
          if (l.r > 0) { if (l.r < 1) l.r = Math.min(1, l.r + dt * 1.8); g.fillStyle = `rgba(11,12,15,${0.14 + o.z * 0.2})`; g.fillRect(-w * 0.38, ly - h * 0.03, (lw + w * 0.02) * l.r, h * 0.085); }
        });
      }
      g.restore();
    }
  }
  resize(); addEventListener('resize', resize);
  if (HOVER) { addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; }, { passive: true }); document.addEventListener('pointerleave', () => { mx = my = -1; }); }
  const go = () => { cancelAnimationFrame(raf); last = performance.now(); if (!document.hidden) raf = requestAnimationFrame(draw); };
  document.addEventListener('visibilitychange', go); go();
}

// the nav's pill slides to the current link
function navInd() {
  const nav = $('.nav'); if (!nav) return; const ind = document.createElement('i'); ind.className = 'ind'; ind.setAttribute('aria-hidden', 'true'); nav.prepend(ind); nav.classList.add('js');
  let cur = null;
  const place = () => { if (!cur || !cur.offsetParent) { ind.style.opacity = '0'; return; } ind.style.opacity = '1'; ind.style.width = cur.offsetWidth + 'px'; ind.style.transform = `translateX(${cur.offsetLeft}px)`; };
  nav._set = a => { if (a === cur) return; cur = a; $$('a', nav).forEach(x => x.classList.toggle('on', x === a)); place(); };
  nav._set($('a.on', nav)); requestAnimationFrame(() => ind.classList.add('ready'));
  addEventListener('resize', place); document.fonts && document.fonts.ready.then(place);
}
// a soft light under the pointer on cards
function cardLight() {
  if (RM || !HOVER) return;
  $$('.card,.tool,.kcard,.leaks>div').forEach(e => e.classList.add('spot'));
  document.addEventListener('pointermove', e => { const c = e.target.closest && e.target.closest('.spot'); if (!c) return; const r = c.getBoundingClientRect(); c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px'); }, { passive: true });
}

export function boot() {
  $$('.doc>h2,.doc>h3,.doc>p,.doc>pre,.doc>ul,.doc>table,.doc>.callout,.stepc,.agentcard,.acts,.log').forEach(e => { if (!e.classList.contains('rv')) e.classList.add('rv'); });
  splitWords(); walletInit(); reveals(); smooth(); cardLight(); drift(); faces(); navInd();
  $$('.ag').forEach(agentEl);
  const mk = $('.mark .ag'); if (mk) $('.mark').addEventListener('pointerenter', () => mk._ag && mk._ag.say('hi'));
  const top = $('.top'), prog = $('.prog'); const onS = () => { top && top.classList.toggle('solid', scrollY > 30); prog && prog.style.setProperty('--p', clamp(scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)).toFixed(4)); };
  addEventListener('scroll', onS, { passive: true }); onS();
  const path = location.pathname.replace(/\.html$/, '').replace(/\/$/, '') || '/';
  $$('.nav a').forEach(a => a.classList.toggle('on', a.getAttribute('href') === path)); const nav = $('.nav'); if (nav && nav._set) nav._set($('a.on', nav));
  $$('.cbtn').forEach(a => a.classList.toggle('on', path === '/console'));
  const sh = $('.sheet'), mb = $('.menu'); if (mb && sh) { mb.addEventListener('click', () => sh.classList.add('on')); $('.x', sh).addEventListener('click', () => sh.classList.remove('on')); $$('a', sh).forEach(a => a.addEventListener('click', () => sh.classList.remove('on'))); }
  document.addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (b) copy(b.dataset.c, 'copied'); const c = e.target.closest('[data-copy]'); if (c) copy(c.parentElement.querySelector('code').textContent, 'copied'); });
  api('config').then(cf => { const x = $('#xbtn'); if (x && cf.x && /^https:\/\/(x|twitter)\.com\//.test(cf.x)) { x.href = cf.x; x.classList.remove('hide'); } }).catch(() => { });
}
