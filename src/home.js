// the nda home page: the hero, the public document, the agreement, a real shell, the opsec planner, the rules,
// the signature pad, the live ring, the lookup and the kit
import { $, $$, RM, HOVER, esc, short, num, usd, ago, solscan, B58, api, rpc, toast, copy, boot, countTo, clamp, scrollToEl, agentEl, wait, W, lenis } from './core.js';
import { hero, INTRO_END, INTRO_REVEAL, INTRO_CUT } from './hero.js';
import { planDrip, solStr, inWords, MIN_PIECE } from './drip.js';
boot();
const io = (el, fn, opts = { rootMargin: '0px 0px -14% 0px' }) => { if (!el) return; const o = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { fn(e.target); o.unobserve(e.target); } }), opts); o.observe(el); };
const lam = v => { const s = String(v ?? '').trim().replace(',', '.'); if (!/^\d*\.?\d*$/.test(s) || s === '' || s === '.') return null; const [a, b = ''] = s.split('.'); return BigInt(a || '0') * 1_000_000_000n + BigInt((b + '000000000').slice(0, 9)); };
const sol = l => (Number(l) / 1e9).toLocaleString('en-US', { maximumFractionDigits: 6 });
const AG = id => { const e = document.getElementById(id); return e && (e._ag || agentEl(e)); };

// ---------------------------------------------------------------- the intro: a walk down a white records vault, a small agent leading,
// to a desk with a PC; the camera goes into its screen and comes out in the hall with the crew. once a session; ?intro replays it
function introUI() {
  const root = document.documentElement, el = document.createElement('div'); el.id = 'intro';
  el.innerHTML = '<div class="ibg"></div><div class="iflash"></div><button class="iskip" type="button">skip ›</button>';
  document.body.append(el); root.classList.add('il-on');
  const bg = $('.ibg', el), fl = $('.iflash', el);
  let done = false, shown = false;
  const skip = e => { if (done || (e && e.type === 'keydown' && /^(Shift|Control|Alt|Meta|Tab)$/.test(e.key))) return; if (HERO) HERO.skip(); finish(); };
  const EV = ['wheel', 'touchmove', 'keydown'];
  EV.forEach(ev => addEventListener(ev, skip, { passive: true })); el.addEventListener('click', skip);
  if (lenis) lenis.stop();
  function reveal() {
    if (shown) return; shown = true;
    const items = $$('.hero .copy .split, .hero .copy .rv'); items.forEach(e => e.classList.remove('in')); void document.body.offsetWidth;
    root.classList.remove('intro');
    requestAnimationFrame(() => requestAnimationFrame(() => items.forEach(e => e.classList.add('in'))));
  }
  function finish() {
    if (done) return; done = true; reveal(); el.classList.add('out'); setTimeout(() => el.remove(), 700);
    EV.forEach(ev => removeEventListener(ev, skip)); if (lenis) lenis.start();
  }
  function frame(it) {
    if (done) return;
    bg.style.opacity = it < 0.15 ? 1 : Math.max(0, 1 - (it - 0.15) / 1.1).toFixed(3);
    // going into the screen: it fills with light, then the hall appears
    fl.style.opacity = (it < INTRO_CUT - 0.38 ? 0 : it < INTRO_CUT ? (it - (INTRO_CUT - 0.38)) / 0.38 : Math.max(0, 1 - (it - INTRO_CUT) / 0.7)).toFixed(3);
    if (it >= INTRO_REVEAL) reveal();
    if (it >= INTRO_END) finish();
  }
  return { frame, finish };
}

// ---------------------------------------------------------------- hero
let HERO = null;
{
  const h = $('.hero'), c = $('#scene'), root = document.documentElement;
  const want = root.classList.contains('intro') && !RM && scrollY < 40;
  if (!want) root.classList.remove('intro');
  let ui = null;
  if (want) { try { sessionStorage.setItem('nda:intro', '1'); } catch (e) { } ui = introUI(); }
  try { HERO = hero(c, { reduced: RM, intro: want, onIntro: ui ? ui.frame : null }); } catch (e) { HERO = null; }
  if (!HERO) { h.classList.add('nogl'); if (ui) ui.finish(); }
  window.__nda = { hero: HERO };
  const pin = $('#heroPin');
  let tick = false; const onS = () => { if (tick) return; tick = true; requestAnimationFrame(() => {
    tick = false; const total = Math.max(1, (pin ? pin.offsetHeight : h.offsetHeight) - innerHeight), p = clamp(scrollY / total);
    h.style.setProperty('--hs', clamp(p * 2.4).toFixed(3)); h.style.setProperty('--hf', clamp((p - 0.82) / 0.18).toFixed(3));
    if (HERO) HERO.setFly(p);
  }); };
  addEventListener('scroll', onS, { passive: true }); addEventListener('resize', onS); onS();
}

// one read of the ring, shared by the hero chip, the shell and section 07
const ringRead = fresh => (!fresh && ringRead.p) || (ringRead.p = api('ring').catch(e => { ringRead.p = null; throw e; }));
ringRead().then(r => { const c = $('#hLive'); if (c && r.hour != null) { c.innerHTML = `<i></i>${num(r.hour, 0)} ring transactions in the last hour`; c.classList.remove('hide'); } }).catch(() => { });

// ---------------------------------------------------------------- the section rail, and the nav following the section you're in
{
  const rail = $('#srail');
  if (rail) {
    const links = $$('a', rail), byId = new Map(links.map(a => [a.getAttribute('href').slice(1), a]));
    const o = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) links.forEach(a => a.classList.toggle('on', a === byId.get(e.target.id))); }), { rootMargin: '-46% 0px -50% 0px' });
    byId.forEach((a, id) => { const s = document.getElementById(id); if (s) o.observe(s); });
    const end = $('#end'), pin = $('#heroPin'); const onS = () => rail.classList.toggle('on', (!pin || pin.getBoundingClientRect().bottom < innerHeight * 0.4) && (!end || end.getBoundingClientRect().top > innerHeight * 0.5));
    addEventListener('scroll', onS, { passive: true }); onS();
  }
  const nav = $('.nav'), MAP = { how: '/#how', nda: '/#nda', hood: '/#nda', shell: '/#shell', ops: '/#ops', rules: '/#ops', ring: '/#ring', ask: '/#ring', kit: '/#kit', safe: '/#kit', live: '/#kit' };
  if (nav && nav._set) {
    const o = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { const hr = MAP[e.target.id]; const a = hr && $(`a[href="${hr}"]`, nav); nav._set(a && a.offsetParent ? a : null); } }), { rootMargin: '-45% 0px -54% 0px' });
    $$('main > section').forEach(s => o.observe(s));
  }
}

// ---------------------------------------------------------------- the section rail: where you are, out of sixteen; the contents on hover
{
  const rail = $('#rail');
  if (rail) {
    const links = $$('a', rail), ids = links.map(a => a.getAttribute('href').slice(1)), pin = $('#heroPin'), end = $('#end');
    let cur = -1;
    const set = i => { if (i < 0 || i === cur) return; cur = i; links.forEach((a, k) => { a.classList.toggle('on', k === i); a.classList.toggle('past', k < i); if (k === i) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }); };
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) set(ids.indexOf(e.target.id)); }), { rootMargin: '-48% 0px -50% 0px' });
    ids.forEach(id => { const el = document.getElementById(id); if (el) io.observe(el); });
    const onS = () => { const top = pin ? pin.getBoundingClientRect().bottom < innerHeight * 0.3 : true, low = end ? end.getBoundingClientRect().top < innerHeight * 0.55 : false; rail.classList.toggle('on', top && !low); };
    addEventListener('scroll', onS, { passive: true }); addEventListener('resize', onS); onS();
  }
}

// ---------------------------------------------------------------- the marquee leans into your scroll
{
  const tr = $('.mq .tr');
  if (tr && !RM) {
    tr.style.animation = 'none'; let x = 0, v = 0, vis = false, last = 0;
    const step = now => { if (!vis) return; const dt = Math.min(48, now - (last || now)); last = now; const lv = window.__lenis ? window.__lenis.velocity || 0 : 0; v += (lv - v) * 0.08; x -= (0.05 + v * 0.03) * dt; const half = tr.scrollWidth / 2; if (half) { if (x <= -half) x += half; if (x > 0) x -= half; } tr.style.transform = `translate3d(${x.toFixed(1)}px,0,0) skewX(${clamp(-v * 0.3, -8, 8).toFixed(2)}deg)`; requestAnimationFrame(step); };
    new IntersectionObserver(es => { vis = es[0].isIntersecting; if (vis) { last = 0; requestAnimationFrame(step); } }).observe(tr);
  }
}

// ---------------------------------------------------------------- the big line: drifts on its own, leans and skews into your scroll
{
  const tr = $('#bigmq');
  if (tr && !RM) {
    let x = 0, v = 0, vis = false, last = 0, period = 0;
    const measure = () => { period = tr.scrollWidth / 3; };
    const step = now => {
      if (!vis) return; const dt = Math.min(48, now - (last || now)); last = now;
      const lv = window.__lenis ? window.__lenis.velocity || 0 : 0; v += (lv - v) * 0.08;
      x -= (0.06 + v * 0.032) * dt; if (period) { if (x <= -period) x += period; if (x > 0) x -= period; }
      tr.style.transform = `translate3d(${x.toFixed(1)}px,0,0) skewX(${clamp(-v * 0.4, -10, 10).toFixed(2)}deg)`;
      requestAnimationFrame(step);
    };
    new IntersectionObserver(es => { vis = es[0].isIntersecting; if (vis) { measure(); last = 0; requestAnimationFrame(step); } }).observe(tr);
    addEventListener('resize', measure);
  }
}

// ---------------------------------------------------------------- 01: the public record gets scanned, then the agent's copy gets redacted
io($('#prob'), async () => {
  const [pub, sealed] = $$('#prob .sheet2');
  await wait(300); pub.classList.add('pubgo');
  await wait(900); sealed.classList.add('go');
});

// ---------------------------------------------------------------- 02: the agreement. the agent reacts to the clause you're reading
{
  const ag = AG('ndaAg'), cl = $$('#paper .clause');
  const MOOD = ['hi', 'ok', 'no', 'ok', 'ok', 'idle'];
  let cur = -1;
  const o = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; const i = cl.indexOf(e.target); if (i === cur) return; cur = i;
    cl.forEach((c, j) => c.classList.toggle('cur', j === i));
    if (!ag) return; const m = MOOD[i] || 'idle';
    if (m === 'ok') { ag.think(); setTimeout(() => ag.say('ok'), RM ? 0 : 650); } else ag.say(m);
  }), { rootMargin: '-42% 0px -50% 0px' });
  cl.forEach(c => o.observe(c));
}

// ---------------------------------------------------------------- 02: how it works. the step in the middle of the screen drives the agent and the chain card
{
  const steps = $$('#hsteps .hstep'), rows = $('#chainRows'), T = $('#chainT'), ag = AG('howAg');
  const TAG = { pub: '<span class="tagp pub">public</span>', hid: '<span class="tagp hid">sealed</span>', off: '<span class="tagp off">off chain</span>' };
  let cur = -1;
  const set = i => {
    if (i === cur || !steps[i]) return; cur = i; const st = steps[i]; steps.forEach((x, j) => x.classList.toggle('on', j === i));
    T.textContent = 'move ' + (i + 1);
    let rs = []; try { rs = JSON.parse(st.dataset.rows); } catch (e) { }
    rows.innerHTML = rs.map(([k, v, tag]) => `<div class="row"><span>${esc(k)}</span><b>${v === 'sealed' ? '<span class="kb" style="width:46px"></span>' : esc(v)} ${TAG[tag] || ''}</b></div>`).join('');
    if (ag) { const m = st.dataset.mood; if (m === 'think') { ag.think(); setTimeout(() => ag.say('ok'), RM ? 0 : 900); } else ag.say(m); }
  };
  if (steps.length) {
    const o = new IntersectionObserver(es => { const vis = es.filter(e => e.isIntersecting).sort((x, y) => y.intersectionRatio - x.intersectionRatio); if (vis[0]) set(steps.indexOf(vis[0].target)); }, { rootMargin: '-45% 0px -45% 0px', threshold: [0, .01] });
    steps.forEach(x => o.observe(x)); set(0);
  }
}

// ---------------------------------------------------------------- the use-case agents say hi when the cards arrive
io($('#uses'), async () => { for (const a of $$('#uses .ag')) { (a._ag || agentEl(a)).say('hi'); await wait(160); } });

// ---------------------------------------------------------------- 05: rules (defined early: the shell uses the same check)
const RULES = (() => {
  const allowB = $('#rAllow'), sum = $('#rSum'), bar = $('#rBar'), lab = $('#rSpent'), out = $('#verdict'), log = $('#tlog'), amt = $('#tAmt');
  let spent = 0n, to = 'list';
  const rules = () => ({ max: lam($('#rMax').value), cap: lam($('#rDay').value), allow: allowB.getAttribute('aria-pressed') === 'true' });
  function paint() {
    const r = rules();
    sum.innerHTML = `it refuses ${r.max != null ? `any payment over <b>${sol(r.max)} SOL</b>` : 'nothing by size'}, ${r.cap != null ? `anything past <b>${sol(r.cap)} SOL</b> a day` : 'nothing by the day'}${r.allow ? ', and <b>any wallet not on its list</b>' : ''}.`;
    lab.textContent = `${sol(spent)} / ${r.cap != null ? sol(r.cap) : '—'} SOL`; bar.style.width = (r.cap ? Math.min(100, Number(spent * 10000n / r.cap) / 100) : 0) + '%';
  }
  function judge(a, toNew) {
    const r = rules(); let why = null;
    if (r.allow && toNew) why = 'that wallet is not on its list';
    else if (r.max != null && a > r.max) why = `${sol(a)} SOL is over the ${sol(r.max)} SOL cap per payment`;
    else if (r.cap != null && spent + a > r.cap) why = `that would make today ${sol(spent + a)} SOL, over the ${sol(r.cap)} SOL a day`;
    return why;
  }
  function tryPay(a, toNew) {
    const why = judge(a, toNew);
    out.className = 'verdict ' + (why ? 'no' : 'ok'); void out.offsetWidth; out.classList.add('pop');
    out.innerHTML = `<div class="ag"></div><div><b>${why ? 'refused before any proof' : 'approved: it would sign this one'}</b><small>${why ? esc(why) + '. nothing was signed.' : `${sol(a)} SOL to ${toNew ? 'a new wallet' : 'a wallet on its list'}. the amount stays sealed.`}</small></div>`;
    const ag = agentEl($('.ag', out)); requestAnimationFrame(() => ag.say(why ? 'no' : 'ok'));
    if (!why) { spent += a; paint(); }
    const row = document.createElement('div'); row.className = 'tl ' + (why ? 'no' : 'ok'); row.innerHTML = `<span>${sol(a)} SOL · ${toNew ? 'new wallet' : 'on its list'}</span><b>${why ? 'refused' : 'approved'}</b>`;
    log.prepend(row); requestAnimationFrame(() => row.classList.add('show')); while (log.children.length > 4) log.lastElementChild.remove();
    return why;
  }
  function check() {
    const a = lam(amt.value);
    if (a == null || a <= 0n) { amt.focus(); amt.parentElement.classList.add('shake'); setTimeout(() => amt.parentElement.classList.remove('shake'), 500); return; }
    tryPay(a, to === 'new');
  }
  $('#tGo').addEventListener('click', check);
  amt.addEventListener('keydown', e => { if (e.key === 'Enter') check(); });
  $('#tTo').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; to = b.dataset.to; $$('#tTo button').forEach(x => x.classList.toggle('on', x === b)); });
  allowB.addEventListener('click', () => { allowB.setAttribute('aria-pressed', allowB.getAttribute('aria-pressed') === 'true' ? 'false' : 'true'); paint(); });
  $$('#rMax,#rDay').forEach(i => i.addEventListener('input', paint));
  paint();
  return { tryPay, rules, spent: () => spent, sol };
})();

// ---------------------------------------------------------------- 04: opsec. the diagrams draw in; the planner is the console's own
const DRIP = (() => {
  const svgOut = $('#opOut'), svg = $('#opSvg'), list = $('#dPlan'), amt = $('#dAmt'), N = $('#dN'), Hh = $('#dH');
  io($('#opA'), el => el.classList.add('go')); io($('#opB'), el => el.classList.add('go'));
  const showN = () => { $('#dNv').textContent = N.value; $('#dHv').textContent = Hh.value + ' h'; };
  N.addEventListener('input', showN); Hh.addEventListener('input', showN); showN();
  function draw(plan, total, hours) {
    if (!svgOut) return; const t0 = Date.now(), win = hours * 3600e3;
    svgOut.innerHTML = plan.map((p, i) => {
      const x = 130 + clamp((p.at - t0) / win) * 380, h = Math.max(2.5, Number(p.lamports * 70000n / total) / 1000), d = ((x + 11 - 20) / 520 * 6).toFixed(2);
      return `<rect class="outb fl" x="${x.toFixed(1)}" y="105" width="18" height="${h.toFixed(1)}" rx="3" style="transform:scaleY(0);transition-delay:${(0.1 + i * 0.07).toFixed(2)}s;animation-delay:${d}s"/><path class="lk fail" d="M85 35 C 85 0, ${(x + 9).toFixed(1)} 0, ${(x + 9).toFixed(1)} ${(105 + h).toFixed(1)}" style="transition-delay:${(0.6 + i * 0.05).toFixed(2)}s"/>`;
    }).join('');
    const cur = $('.cur', svg); if (cur) { const c2 = cur.cloneNode(); cur.replaceWith(c2); }
    void svg.getBoundingClientRect(); requestAnimationFrame(() => $$('rect', svgOut).forEach(r => { r.style.transform = ''; }));
    $('#opV').textContent = `${plan.length} pieces, none the size of the entry.`;
  }
  function plan(total, n, hours, quiet) {
    let p; try { p = planDrip(total, n, hours); } catch (e) { list.innerHTML = `<div class="plsum"><span style="color:var(--no)">${esc(e.message)}.</span></div>`; return null; }
    const big = p.reduce((m, x) => x.lamports > m ? x.lamports : m, 0n), now = Date.now();
    const rows = [...p].sort((a, b) => a.at - b.at);
    list.innerHTML = rows.map((x, i) => `<div class="pl"><em>${String(i + 1).padStart(2, '0')}</em><span>in ${inWords(x.at - now)}</span><i data-w="${(Number(x.lamports * 1000n / big) / 10).toFixed(1)}"></i><b>${solStr(x.lamports)} SOL</b></div>`).join('') + `<div class="plsum"><span>${p.length} pieces over ${hours} h</span><span>adds up to exactly ${solStr(total)} SOL</span></div>`;
    $$('.pl', list).forEach((r, i) => setTimeout(() => { r.classList.add('show'); const b = $('i', r); if (b) b.style.width = b.dataset.w + '%'; }, RM ? 0 : i * 70));
    draw(rows, total, hours);
    if (!quiet) { const o = $('#opB'); o.classList.add('go'); }
    return rows;
  }
  function go() { const a = lam(amt.value); if (a == null || a <= 0n) { amt.focus(); amt.parentElement.classList.add('shake'); setTimeout(() => amt.parentElement.classList.remove('shake'), 500); return; } plan(a, +N.value, +Hh.value); }
  $('#dGo').addEventListener('click', go);
  amt.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
  return { plan, set(v, n, h) { amt.value = v; if (n) N.value = n; if (h) Hh.value = h; showN(); } };
})();

// ---------------------------------------------------------------- 03: the shell. real commands, real reads, nothing invented
{
  const OUT = $('#tOut'), IN = $('#tIn'), FORM = $('#tForm'), ag = AG('shAg');
  const K = '<span class="k">█████</span>';
  const line = (html, cls = '') => { const d = document.createElement('div'); if (cls) d.className = cls; d.innerHTML = html; OUT.append(d); while (OUT.children.length > 80) OUT.firstElementChild.remove(); return d; };
  const rows = (pairs, w = 30) => pairs.map(([a, b]) => line(`<span class="c">${esc(a.padEnd(w, ' '))}</span>${b}`));
  const hist = []; let hi = 0, busy = false;
  const C = {
    help: { d: 'this list', f: () => { line('<span class="w">commands</span>'); rows(Object.entries(C).filter(([k]) => !C[k].hide).map(([k, v]) => [k + (v.a ? ' ' + v.a : ''), esc(v.d)]), 27); } },
    about: { d: 'what nda is', f: () => { line('nda: non-disclosure agents.'); line('<span class="c">your agent holds a private balance on solana privacy rings and signs everything itself.</span>'); line('<span class="c">it hides the coin and the amount. it doesn\'t hide who.</span>'); } },
    clauses: { d: 'the agreement, short', f: () => rows([['§1 the parties', 'you and your agent. nobody else.'], ['§2 confidential', 'balance, coin, amounts, history'], ['§3 not covered', 'wallets, money in and out'], ['§4 duties', 'rules first, drip withdrawals'], ['§5 disclosure', 'its keys, and your viewing key'], ['§6 term', 'until you forget the agent']], 20) },
    private: { d: 'what stays sealed', f: () => { rows([['your private balance', K], ['which coin it moves', K], ['how much it pays', K], ['what it holds inside', K], ['its history inside', K]]); line('<span class="c">only its keys read these.</span>'); } },
    public: { d: 'what stays public', f: () => rows([['its wallet', '<span class="r">visible</span>'], ['the wallets it pays', '<span class="r">visible</span>'], ['money in, and how much', '<span class="r">visible</span>'], ['money out, and how much', '<span class="r">visible</span>'], ['that a payment happened', '<span class="r">visible</span>']]) },
    ring: { n: 1, d: 'the ring, live from solana', f: async () => {
      const r = await ringRead(true);
      rows([['last hour', `<span class="w">${num(r.hour, 0)}</span> ring transactions`], ['last 24 hours', `<span class="w">${num(r.day, 0)}</span>${r.capped ? '+ (the read was capped)' : ''}`]], 18);
      if (r.last && r.last[0]) { line('<span class="c">latest:</span>'); r.last.slice(0, 3).forEach(x => line(`  <a href="${solscan(x.sig)}" target="_blank" rel="noopener">${esc(short(x.sig, 10))}</a> <span class="c">${ago(x.t)}</span>`)); line('<span class="c">open one: tx &lt;signature&gt;</span>'); }
    } },
    slot: { n: 1, d: 'solana\'s current slot', f: async () => { const s = await rpc('getSlot', []); line(`slot <span class="w">${num(s, 0)}</span> <span class="c">· solana mainnet, right now</span>`); } },
    tx: { a: '<sig>', n: 1, d: 'what one transaction shows', f: async ([sig]) => {
      if (!sig) { const r = await ringRead(); sig = r.last && r.last[0] && r.last[0].sig; if (!sig) return line('<span class="r">no ring transaction to open.</span>'); line(`<span class="c">the latest one: ${esc(short(sig, 10))}</span>`); }
      const t = await api('tx?sig=' + encodeURIComponent(sig), 20000);
      rows([['status', t.ok ? '<span class="g">confirmed</span>' : '<span class="r">failed</span>'], ['when', t.blockTime ? ago(t.blockTime) : '—'], ['signed by', esc(t.signers.map(s => short(s, 5)).join(', '))], ['network fee', (t.fee / 1e9) + ' SOL'], ['inside the ring', K + ' ' + K]], 18);
      line(`<a href="${solscan(sig)}" target="_blank" rel="noopener">open it on solscan ↗</a>`);
    } },
    lookup: { a: '<wallet>', n: 1, d: 'the public side of any wallet', f: async ([addr]) => {
      if (!addr && W.addr) addr = W.addr;
      if (!addr || !B58.test(addr)) return line('<span class="r">give it a solana address: lookup &lt;wallet&gt;</span>');
      const [r, g] = await Promise.all([api('scan?addr=' + addr, 25000), api('registered?addr=' + addr, 15000).catch(() => null)]);
      rows([['SOL', `<span class="w">${num(r.sol, 4)}</span>${r.solUsd != null ? ' · ' + usd(r.solUsd) : ''}`], ['everything priced', usd(r.usd)], ['coins held', num(r.tokens, 0)], ['last active', ago(r.lastSeen)], ['on the ring', g ? (g.registered ? '<span class="g">registered</span>' : 'no private address') : '—'], ['its private balance', g && g.registered ? K : '—']], 20);
      line('<span class="c">everything above is public. that\'s the problem.</span>');
    } },
    rules: { d: 'your agent\'s rules (section 05)', f: () => { const r = RULES.rules(); rows([['most per payment', r.max != null ? RULES.sol(r.max) + ' SOL' : 'no cap'], ['most per day', r.cap != null ? RULES.sol(r.cap) + ' SOL' : 'no cap'], ['only its list', r.allow ? 'yes' : 'no'], ['approved today', RULES.sol(RULES.spent()) + ' SOL']], 20); } },
    check: { a: '<amount> [new]', d: 'try a payment against the rules', f: ([a, w]) => { const l = lam(a); if (l == null || l <= 0n) return line('<span class="r">check &lt;amount&gt;, like: check 0.03</span>'); const why = RULES.tryPay(l, w === 'new'); line(why ? `<span class="r">refused before any proof:</span> ${esc(why)}.` : `<span class="g">approved.</span> it would sign this one. the amount stays sealed.`); if (ag) ag.say(why ? 'no' : 'ok'); } },
    plan: { a: '<amount> [n] [hours]', d: 'plan a drip withdrawal', f: ([a, n = '5', h = '6']) => { const l = lam(a); if (l == null || l <= 0n) return line('<span class="r">plan &lt;amount&gt; [pieces] [hours], like: plan 1.5 6 12</span>'); n = clamp(parseInt(n) || 5, 2, 12); h = clamp(parseInt(h) || 6, 1, 48); DRIP.set(a, n, h); const p = DRIP.plan(l, n, h); if (!p) return line(`<span class="r">too little to split ${n} ways: at least ${solStr(MIN_PIECE * BigInt(n))} SOL.</span>`); const now = Date.now(); p.forEach((x, i) => line(`<span class="c">${String(i + 1).padStart(2, '0')}  in ${inWords(x.at - now).padEnd(14, ' ')}</span><span class="w">${solStr(x.lamports)} SOL</span>`)); line(`<span class="c">adds up to exactly ${solStr(l)} SOL. drawn in section 04.</span>`); } },
    sign: { a: '<name>', d: 'put your name on the nda', f: args => { const n = args.join(' ').slice(0, 22); if (!n) return line('<span class="r">sign &lt;your name&gt;</span>'); const i = $('#sgName'); i.value = n; i.dispatchEvent(new Event('input')); line(`signed as <span class="w">${esc(n)}</span>. draw your signature in <a href="#sign">section 06</a>.`); } },
    whoami: { d: 'who nda thinks you are', f: () => { if (W.addr) line(`your wallet <span class="w">${esc(short(W.addr, 6))}</span> is connected, to fund an agent. nda has no account for you.`); else line('nobody. nda has no accounts. that\'s the point.'); } },
    hire: { d: 'open the console', f: async () => { line('<span class="c">opening the console…</span>'); await wait(500); location.href = '/console'; } },
    kit: { d: 'the MCP server', f: () => { line('<span class="c">add to your MCP host:</span>'); line('  "nda": { "command": "node", "args": ["/path/to/nda-kit/mcp.mjs"] }'); line('<a href="/nda-kit.zip" download>download the kit ↓</a>  <a href="/docs#mcp">docs</a>'); } },
    docs: { d: 'the docs', f: () => line('<a href="/docs">read the docs →</a>') },
    gm: { d: 'say gm', f: () => { line(`gm. ${K}`); if (ag) ag.say('hi'); if (HERO) HERO.poke(); } },
    clear: { d: 'clear the screen', f: () => { OUT.innerHTML = ''; } },
  };
  async function run(raw) {
    const s = raw.trim(); if (!s) return;
    hist.push(s); hi = hist.length;
    line(`<span class="p">nda ~ $</span> <span class="w">${esc(s)}</span>`);
    const [cmd, ...args] = s.split(/\s+/), c = C[cmd.toLowerCase()];
    if (!c) { line(`<span class="r">not a command: ${esc(cmd)}.</span> <span class="c">type help.</span>`); if (ag) ag.say('no'); return; }
    busy = true; let spin = null;
    if (c.n) { spin = line('<span class="c">reading solana…</span>'); if (ag) ag.think(); }
    try { await c.f(args); if (spin) { spin.remove(); if (ag) ag.say('ok'); } }
    catch (e) { if (spin) spin.remove(); line(`<span class="r">solana isn't answering here right now.</span> <span class="c">${esc(String(e.message || e).slice(0, 80))}</span>`); if (ag) ag.say('no'); }
    finally { busy = false; }
  }
  FORM.addEventListener('submit', e => { e.preventDefault(); if (busy) return; const v = IN.value; IN.value = ''; run(v); });
  IN.addEventListener('keydown', e => {
    if (e.key === 'ArrowUp') { e.preventDefault(); if (hi > 0) IN.value = hist[--hi] || ''; }
    else if (e.key === 'ArrowDown') { e.preventDefault(); hi = Math.min(hist.length, hi + 1); IN.value = hist[hi] || ''; }
    else if (e.key === 'Tab') { const m = Object.keys(C).filter(k => k.startsWith(IN.value.trim())); if (m.length === 1) { e.preventDefault(); IN.value = m[0] + ' '; } }
  });
  $('#tHints').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || busy) return; const c = b.dataset.cmd; if (c.endsWith(' ')) { IN.value = c; IN.focus(); return; } b.classList.add('run'); setTimeout(() => b.classList.remove('run'), 500); typeRun(c); });
  // a tapped command types itself into the prompt first, like someone at the keyboard
  async function typeRun(c) { if (RM) return run(c); busy = true; for (let i = 1; i <= c.length; i++) { IN.value = c.slice(0, i); await new Promise(r => setTimeout(r, 28)); } busy = false; IN.value = ''; run(c); }
  $('#term').addEventListener('click', e => { if (!e.target.closest('a,button')) IN.focus({ preventScroll: true }); });
  io($('#term'), async () => {
    const t = (h, c) => line(h, c);
    t('<span class="c">nda shell</span>'); await wait(260);
    try { const s = await rpc('getSlot', []); t(`connected to solana mainnet · slot <span class="w">${num(s, 0)}</span>`); }
    catch (e) { t('<span class="c">solana isn\'t answering here right now. the agreement still is.</span>'); }
    await wait(220); t('your agent has signed the nda.'); await wait(220);
    t('<span class="c">type <span class="w">help</span>, or tap a command below.</span>');
    await wait(700); if (!hist.length && !busy) typeRun('private');
  });
}

// ---------------------------------------------------------------- 06: sign it. a pad, and a card drawn from what you drew
{
  const pad = $('#sgPad'), pg = pad.getContext('2d'), card = $('#sgCard'), cg = card.getContext('2d'), name = $('#sgName'), ph = $('#sgPh');
  let strokes = [], curS = null;
  const pt = e => { const r = pad.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * pad.width, (e.clientY - r.top) / r.height * pad.height]; };
  function strokePath(g, s, k = 1, ox = 0, oy = 0) {
    if (s.length < 2) { const [x, y] = s[0]; g.beginPath(); g.arc(ox + x * k, oy + y * k, g.lineWidth / 2, 0, 7); g.fill(); return; }
    g.beginPath(); g.moveTo(ox + s[0][0] * k, oy + s[0][1] * k);
    for (let i = 1; i < s.length - 1; i++) { const mx = (s[i][0] + s[i + 1][0]) / 2, my = (s[i][1] + s[i + 1][1]) / 2; g.quadraticCurveTo(ox + s[i][0] * k, oy + s[i][1] * k, ox + mx * k, oy + my * k); }
    const l = s[s.length - 1]; g.lineTo(ox + l[0] * k, oy + l[1] * k); g.stroke();
  }
  function drawPad() {
    pg.clearRect(0, 0, pad.width, pad.height);
    pg.strokeStyle = 'rgba(14,16,20,.18)'; pg.lineWidth = 2; pg.beginPath(); pg.moveTo(60, 300); pg.lineTo(940, 300); pg.stroke();
    pg.strokeStyle = pg.fillStyle = '#0e1014'; pg.lineWidth = 6; pg.lineCap = pg.lineJoin = 'round';
    strokes.forEach(s => strokePath(pg, s));
    ph.style.opacity = strokes.length ? 0 : 1;
  }
  pad.addEventListener('pointerdown', e => { e.preventDefault(); pad.setPointerCapture(e.pointerId); curS = [pt(e)]; strokes.push(curS); drawPad(); });
  pad.addEventListener('pointermove', e => { if (!curS) return; const p = pt(e), l = curS[curS.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) > 2.5) { curS.push(p); drawPad(); } });
  const end = () => { if (curS) { curS = null; drawCard(); } };
  pad.addEventListener('pointerup', end); pad.addEventListener('pointercancel', end);
  $('#sgClear').addEventListener('click', () => { strokes = []; drawPad(); drawCard(); });

  // the agent, drawn flat: a rounded white cube, two eyes, the bar
  function agent2d(g, x, y, s, look = 0) {
    const r = s * 0.27;
    g.save(); g.fillStyle = 'rgba(20,24,36,.16)'; g.beginPath(); g.ellipse(x + s / 2, y + s * 1.07, s * 0.42, s * 0.06, 0, 0, 7); g.fill(); g.restore();
    const gr = g.createRadialGradient(x + s * 0.28, y + s * 0.18, s * 0.05, x + s * 0.5, y + s * 0.5, s * 0.9); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.45, '#f5f5f3'); gr.addColorStop(1, '#dcdfe4');
    g.fillStyle = gr; g.beginPath(); g.roundRect(x, y, s, s, r); g.fill();
    g.fillStyle = '#0c0d11'; [[0.33], [0.67]].forEach(([fx]) => { g.beginPath(); g.arc(x + s * fx + look * s * 0.03, y + s * 0.42, s * 0.062, 0, 7); g.fill(); });
    g.fillStyle = '#0b0c0f'; g.fillRect(x + s * 0.2, y + s * 0.6, s * 0.6, s * 0.13);
  }
  const AGSIG = new Path2D('M6 44 C 14 18, 30 8, 28 30 C 26 50, 38 54, 48 34 C 56 18, 64 16, 66 34 C 68 50, 80 50, 88 30 C 94 16, 104 14, 104 32 C 104 46, 116 48, 126 30 C 134 18, 146 20, 150 34 C 154 46, 170 46, 182 28 C 190 18, 202 20, 214 26');
  async function drawCard() {
    try { await Promise.all([document.fonts.load('500 40px JB'), document.fonts.load('700 20px JB'), document.fonts.load('400 20px Text')]); } catch (e) { }
    const g = cg, Wc = 1200, Hc = 675;
    const bg = g.createLinearGradient(0, 0, 0, Hc); bg.addColorStop(0, '#f1f3f7'); bg.addColorStop(0.62, '#e6e9ef'); bg.addColorStop(1, '#d9dde5'); g.fillStyle = bg; g.fillRect(0, 0, Wc, Hc);
    const rg = g.createRadialGradient(860, 260, 10, 860, 260, 420); rg.addColorStop(0, 'rgba(255,255,255,.75)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = rg; g.fillRect(0, 0, Wc, Hc);
    // the paper
    g.save(); g.translate(96, 70); g.rotate(-0.018);
    g.fillStyle = 'rgba(20,24,36,.12)'; g.fillRect(8, 14, 700, 540);
    g.fillStyle = '#fbfbfa'; g.fillRect(0, 0, 700, 540);
    g.fillStyle = '#0e1014'; g.font = '500 30px JB'; g.fillText('NON-DISCLOSURE AGREEMENT', 44, 70);
    g.fillRect(44, 92, 612, 3);
    const nm = (name.value.trim() || 'you').slice(0, 22);
    g.fillStyle = '#5a6070'; g.font = '500 19px JB'; g.fillText(`between ${nm} and their agent`, 44, 132);
    const L = [[0.92, 0], [0.7, 1], [0.86, 0], [0.55, 1], [0.8, 1], [0.64, 0], [0.75, 1]];
    L.forEach(([w, red], i) => { const y = 176 + i * 34; if (red) { g.fillStyle = '#0b0c0f'; g.fillRect(44, y - 13, 612 * w, 22); } else { g.fillStyle = '#c9ccd3'; g.fillRect(44, y - 5, 612 * w, 7); } });
    // signatures
    g.strokeStyle = '#0e1014'; g.lineWidth = 2; g.beginPath(); g.moveTo(44, 470); g.lineTo(320, 470); g.moveTo(380, 470); g.lineTo(656, 470); g.stroke();
    g.save(); g.translate(52, 402); g.scale(1.1, 1.1); g.lineWidth = 2.6; g.lineCap = g.lineJoin = 'round'; g.stroke(AGSIG); g.restore();
    if (strokes.length) {
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; strokes.flat().forEach(([x, y]) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); });
      const k = Math.min(260 / Math.max(1, x1 - x0), 72 / Math.max(1, y1 - y0), 0.6);
      g.save(); g.lineWidth = 2.8; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = g.fillStyle = '#0e1014';
      strokes.forEach(s => strokePath(g, s, k, 388 - x0 * k + (260 - (x1 - x0) * k) / 2, 462 - y1 * k)); g.restore();
    }
    g.fillStyle = '#8b91a0'; g.font = '500 15px JB'; g.fillText('your agent · signed in code', 44, 498); g.fillText(nm, 380, 498);
    // the stamp
    g.save(); g.translate(548, 520); g.rotate(-0.16); g.strokeStyle = '#0e1014'; g.lineWidth = 3; g.strokeRect(-92, -30, 184, 52); g.fillStyle = '#0e1014'; g.font = '700 25px JB'; g.textAlign = 'center'; g.fillText('UNDER NDA', 0, 5); g.restore();
    g.restore();
    // the agent, watching over it
    agent2d(g, 878, 196, 236, -0.6);
    g.fillStyle = '#0e1014'; g.font = '500 26px JB'; g.fillText('non-disclosure agents.', 826, 598);
    g.fillStyle = '#5a6070'; g.font = '500 15px JB'; g.fillText('my balance is nobody\'s business.', 828, 626);
    $('#sgX').href = 'https://x.com/intent/post?text=' + encodeURIComponent(`I signed an NDA with my agent.\n\nmy balance, my amounts, my coins: nobody's business.\n\n${location.origin}`);
  }
  let tmr; name.addEventListener('input', () => { clearTimeout(tmr); tmr = setTimeout(drawCard, 120); });
  $('#sgDl').addEventListener('click', () => card.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'nda-' + ((name.value.trim() || 'signed').replace(/[^a-z0-9]+/gi, '-').toLowerCase()) + '.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast('saved your card'); }, 'image/png'));
  drawPad(); drawCard();
}

// ---------------------------------------------------------------- 07: the ring, live
{
  const SEEN = new Set(), set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  const clk = { times: [], t0: 0, vis: false, last: 0 }, cv = $('#clk'), g = cv && cv.getContext('2d'), TAU = Math.PI * 2;
  function drawClock(now) {
    if (!g) return; const S = cv.width, C = S / 2, R = S * 0.355;
    g.clearRect(0, 0, S, S);
    for (let m = 0; m < 60; m++) { const a = m / 60 * TAU - TAU / 4, L = m % 5 === 0, r1 = R + 22, r2 = R + (L ? 40 : 31); g.strokeStyle = L ? 'rgba(14,16,20,.5)' : 'rgba(14,16,20,.16)'; g.lineWidth = L ? 3.2 : 2; g.beginPath(); g.moveTo(C + Math.cos(a) * r1, C + Math.sin(a) * r1); g.lineTo(C + Math.cos(a) * r2, C + Math.sin(a) * r2); g.stroke(); }
    g.fillStyle = 'rgba(14,16,20,.45)'; g.font = '500 19px JB, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
    [['15m', 1], ['30m', 2], ['45m', 3]].forEach(([t, q]) => { const a = q / 4 * TAU - TAU / 4; g.fillText(t, C + Math.cos(a) * (R + 66), C + Math.sin(a) * (R + 66)); });
    const nowS = Date.now() / 1000, p = RM ? 1 : clamp((now - clk.t0) / 1500), per = new Map();
    for (const bt of clk.times) {
      const age = nowS - bt; if (age < 0 || age >= 3600 || age / 3600 > p) continue;
      const m = Math.floor(age / 60), k = per.get(m) || 0; per.set(m, k + 1); if (k > 9) continue;
      const a = age / 3600 * TAU - TAU / 4, r = R - k * 11.5, x = C + Math.cos(a) * r, y = C + Math.sin(a) * r, fresh = age < 120;
      if (fresh) { g.fillStyle = 'rgba(20,145,90,.18)'; g.beginPath(); g.arc(x, y, 13 + Math.sin(now / 280) * 3, 0, TAU); g.fill(); }
      g.fillStyle = fresh ? '#14915a' : `rgba(14,16,20,${(0.9 - age / 3600 * 0.6).toFixed(3)})`; g.fillRect(x - 6, y - 3.2, 12, 6.4);
    }
    g.strokeStyle = 'rgba(14,16,20,.9)'; g.lineWidth = 3; g.beginPath(); g.moveTo(C, C - R * 0.56); g.lineTo(C, C - R - 42); g.stroke();
    g.fillStyle = '#d23c3c'; g.beginPath(); g.arc(C, C - R - 50, 6.5 + (Math.sin(now / 260) + 1) * 1.6, 0, TAU); g.fill();
    g.fillStyle = 'rgba(14,16,20,.75)'; g.fillText('now', C + 44, C - R - 50);
  }
  const loop = now => { if (!clk.vis) return; if (now - clk.last > 33) { clk.last = now; drawClock(now); } requestAnimationFrame(loop); };
  if (cv) new IntersectionObserver(es => { clk.vis = es[0].isIntersecting; if (clk.vis && !RM) requestAnimationFrame(loop); else drawClock(performance.now()); }).observe(cv);
  async function live(fresh) {
    try {
      const r = await ringRead(fresh);
      countTo($('#lH'), r.hour); countTo($('#lD'), r.day); set('lDs', r.capped ? 'at least: the read was capped' : 'ring transactions'); countTo($('#clkN'), r.hour);
      if (Array.isArray(r.times)) { if (!clk.times.length) clk.t0 = performance.now(); clk.times = r.times; if (RM) drawClock(0); }
      const max = Math.max(1, ...r.perHour.filter(v => v != null));
      $('#ch').innerHTML = r.perHour.map((v, i) => v == null ? `<i class="na" data-n="not read" style="height:30%"></i>` : `<i data-n="${v} tx · ${i === 23 ? 'the last hour' : (23 - i) + '–' + (24 - i) + 'h ago'}" style="transition-delay:${i * 28}ms"></i>`).join('');
      requestAnimationFrame(() => $$('#ch i').forEach((b, i) => { const v = r.perHour[i]; if (v != null) b.style.height = Math.max(2, v / max * 100).toFixed(1) + '%'; }));
      const vals = r.perHour.filter(v => v != null);
      if (vals.length) {
        const mx = Math.max(...vals), at = r.perHour.lastIndexOf(mx), avg = vals.reduce((a, b) => a + b, 0) / vals.length, pct = avg ? (r.hour / avg - 1) * 100 : null;
        countTo($('#dsB'), mx); set('dsBw', at === 23 ? 'in the last hour' : `${23 - at}–${24 - at} hours ago`);
        countTo($('#dsA'), Math.round(avg)); set('dsR', pct == null ? 'ring transactions' : Math.abs(pct) < 3 ? 'this hour is about average' : `this hour is ${num(Math.abs(pct), 0)}% ${pct > 0 ? 'busier' : 'quieter'}`);
      }
      $('#sigs').innerHTML = r.last.length ? r.last.map(x => `<div class="r"><button type="button" class="sg${SEEN.size && !SEEN.has(x.sig) ? ' new' : ''}" data-sig="${esc(x.sig)}" title="${esc(x.sig)}"><span>${esc(short(x.sig, 12))}</span><span class="sl fa">${x.slot ? 'slot ' + num(x.slot, 0) : ''}</span><span class="fa">${ago(x.t)}</span><span class="go">›</span></button><a class="ss" href="${solscan(x.sig)}" target="_blank" rel="noopener" aria-label="open on solscan">↗</a></div>`).join('') : '<div class="r"><span class="fa">no ring transactions in the window read</span></div>';
      r.last.forEach(x => SEEN.add(x.sig));
      $('#progL').href = solscan(r.program, 'account');
    } catch (e) { set('lH', '—'); set('lD', '—'); set('clkN', '—'); $('#sigs').innerHTML = `<div class="r"><span class="fa">the chain isn't answering right now. it retries on its own.</span></div>`; }
  }
  io($('#ring'), () => { live(); setInterval(() => !document.hidden && live(true), 30000); }, { rootMargin: '0px 0px 30% 0px' });

  const box = $('#insp'), SOL = l => (l / 1e9).toLocaleString('en-US', { maximumFractionDigits: 9 }), acct = a => `<a href="${solscan(a, 'account')}" target="_blank" rel="noopener">${esc(short(a, 6))}</a>`;
  const close = () => { box.classList.add('hide'); box.innerHTML = ''; $$('#sigs .sg').forEach(b => b.classList.remove('on')); };
  function render(t) {
    const feeOnly = !t.tokens.length && t.sol.every(x => x.account === t.signers[0] && -x.lamports === t.fee);
    return `<div class="ih"><div><small>what this transaction shows the world</small><h3>${esc(short(t.sig, 12))}</h3><p>${t.blockTime ? ago(t.blockTime) + ' · ' + new Date(t.blockTime * 1000).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''}</p></div><div class="ib"><span class="st ${t.ok ? 'ok' : 'bad'}">${t.ok ? 'confirmed' : 'failed'}</span><button class="ix" type="button" aria-label="close">×</button></div></div>
      <div class="split2">
        <div class="pubside"><h4>public</h4>
          <div class="li"><span>signed by</span><span>${t.signers.map(acct).join(', ')}</span></div>
          <div class="li"><span>network fee</span><span>${SOL(t.fee)} SOL</span></div>
          ${t.sol.map(x => `<div class="li"><span>${acct(x.account)}</span><span class="${x.lamports > 0 ? 'p' : 'm'}">${x.lamports > 0 ? '+' : '−'}${SOL(Math.abs(x.lamports))} SOL</span></div>`).join('')}
          ${t.tokens.map(x => `<div class="li"><span>${x.owner ? acct(x.owner) : '—'}</span><span class="${x.amount > 0 ? 'p' : 'm'}">${x.amount > 0 ? '+' : '−'}${num(Math.abs(x.amount), 6)}</span></div>`).join('')}
          <p class="inote">${feeOnly ? 'the only SOL that moved in public was the fee.' : 'public account balances. anyone can read these.'}</p></div>
        <div class="sealed"><h4>inside the ring</h4><div class="kb"></div><div class="kb s"></div><span>what moved between private balances, and every balance after</span></div>
      </div>
      <div class="ia"><a class="btn btn-o btn-s" href="${solscan(t.sig)}" target="_blank" rel="noopener">open on solscan ↗</a></div>`;
  }
  let reqN = 0;
  async function inspect(sig, btn) {
    const me = ++reqN; $$('#sigs .sg').forEach(b => b.classList.toggle('on', b === btn));
    box.classList.remove('hide'); box.innerHTML = `<div class="ih"><div><small>reading the transaction from solana</small><h3>${esc(short(sig, 12))}</h3></div><span class="scanning"><i></i><i></i><i></i></span></div>`;
    scrollToEl(box, -110);
    try { const t = await api('tx?sig=' + encodeURIComponent(sig), 20000); if (me === reqN) box.innerHTML = render(t); }
    catch (e) { if (me === reqN) box.innerHTML = `<div class="ih"><div><small>this one didn't read</small><h3>${esc(short(sig, 12))}</h3><p>${esc(e.message)}</p></div><div class="ib"><button class="ix" type="button" aria-label="close">×</button></div></div><p class="inote">the RPC reads some transaction versions and not others yet. solscan shows it either way.</p><div class="ia"><a class="btn btn-k btn-s" href="${solscan(sig)}" target="_blank" rel="noopener">open on solscan ↗</a></div>`; }
  }
  $('#sigs').addEventListener('click', e => { const b = e.target.closest('button.sg'); if (b) inspect(b.dataset.sig, b); });
  box.addEventListener('click', e => { if (e.target.closest('.ix')) close(); });
}

// ---------------------------------------------------------------- 08: lookup
{
  const out = $('#aOut'), m = (t, k = '') => { const e = $('#aMsg'); e.className = 'askmsg ' + k; e.innerHTML = t; };
  const act = r => {
    const ds = r.days || []; if (!ds.length) return ''; const mx = Math.max(1, ...ds), from = r.daysFrom || 0, tot = ds.reduce((a, b) => a + b, 0);
    return `<div class="act"><div class="ah"><span>public activity, last 30 days</span><b>${num(tot, 0)}${from ? '+' : ''} transactions</b></div><div class="b30">${ds.map((v, i) => i < from ? '<i class="na" title="older than the read"></i>' : `<i class="${v ? '' : 'zero'}" data-h="${v ? Math.max(4, v / mx * 100).toFixed(1) : 4}" title="${v} transactions"></i>`).join('')}</div><div class="al"><span>30 days ago</span><span>today</span></div></div>`;
  };
  async function run(addr) {
    if (!B58.test(addr)) return m("that isn't a solana address", 'err');
    m('<span class="scanning"><i></i><i></i><i></i></span>'); $('#aGo').classList.add('busy'); out.innerHTML = '';
    try {
      const [r, g] = await Promise.all([api('scan?addr=' + addr, 25000), api('registered?addr=' + addr, 15000).catch(() => null)]);
      m(''); const reg = g ? g.registered : null, KB = '<span class="kb"></span>';
      out.innerHTML = `<div class="res">
        <div class="card rv"><h3>the public record</h3><p class="addr">${esc(r.address)}</p>
          <div class="kv"><span>SOL</span><b>${num(r.sol, 4)}${r.solUsd != null ? ' · ' + usd(r.solUsd) : ''}</b></div>
          <div class="kv"><span>everything priced</span><b>${usd(r.usd)}</b></div>
          <div class="kv"><span>coins held</span><b>${num(r.tokens, 0)}</b></div>
          <div class="kv"><span>first seen</span><b>${r.firstSeen ? new Date(r.firstSeen * 1000).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—'}${r.txCapped ? ' or earlier' : ''}</b></div>
          <div class="kv"><span>last active</span><b>${ago(r.lastSeen)}</b></div>
          <div class="kv"><span>a private address on the ring</span><b>${reg === true ? 'yes, registered' : reg === false ? 'no' : '—'}</b></div>
          ${act(r)}
          ${r.top && r.top.length ? r.top.slice(0, 4).map(t => `<div class="kv"><span>${esc(t.sym)}</span><b>${num(t.amount, 2)} · ${usd(t.usd)}</b></div>`).join('') : ''}
        </div>
        <div class="card dk rv d1"><h3>under nda</h3><p class="addr">inside the ring, this is the only answer it gives.</p>
          <div class="kv"><span>its private balance</span><b>${reg ? KB : reg === false ? 'no private wallet yet' : '—'}</b></div>
          <div class="kv"><span>what it paid privately</span><b>${reg ? KB : '—'}</b></div>
          <div class="kv"><span>which coins it moves inside</span><b>${reg ? KB : '—'}</b></div>
          <div class="kv"><span>who can read it</span><b>its keys, or a viewing key it shares</b></div>
          <div style="margin-top:18px;display:flex;gap:10px;flex-wrap:wrap"><a class="btn btn-w btn-s" href="/console">hire your agent</a></div>
        </div></div>`;
      requestAnimationFrame(() => { $$('.rv', out).forEach(e => e.classList.add('in')); setTimeout(() => $$('.b30 i[data-h]', out).forEach(b => { b.style.height = b.dataset.h + '%'; }), 250); });
    } catch (e) { m("the chain isn't answering right now: " + esc(e.message), 'err'); } finally { $('#aGo').classList.remove('busy'); }
  }
  $('#aGo').addEventListener('click', () => run($('#aIn').value.trim()));
  $('#aIn').addEventListener('keydown', e => { if (e.key === 'Enter') run($('#aIn').value.trim()); });
  const pre = new URLSearchParams(location.search).get('addr'); if (pre) { $('#aIn').value = pre; run(pre); }
}

// ---------------------------------------------------------------- 09: the kit, typed out
{
  const CODE = {
    mcp: { fn: 'mcp.json', raw: `{\n  "mcpServers": {\n    "nda": {\n      "command": "node",\n      "args": ["/path/to/nda-kit/mcp.mjs"],\n      "env": {\n        "NDA_AGENT_KEY": "the agent's key",\n        "HELIUS_API_KEY": "your helius key",\n        "NDA_MAX_PER_PAY": "0.05",\n        "NDA_DAILY_CAP": "0.5"\n      }\n    }\n  }\n}` },
    node: { fn: 'agent.mjs', raw: `import { createAgent } from './nda.mjs';\n\nconst agent = await createAgent({\n  seed: process.env.NDA_AGENT_KEY,\n  heliusApiKey: process.env.HELIUS_API_KEY,\n  rules: { maxPerPaySol: '0.05', dailySol: '0.5' },\n});\n\nawait agent.register();                  // public, once\nawait agent.shield({ sol: '0.2' });      // in, then sealed\nawait agent.pay({ to: RECIPIENT, sol: '0.01' });\nconsole.log(await agent.sync());         // only its keys read it` },
  };
  const hl = raw => esc(raw).replace(/(\/\/[^\n]*)/g, '<span class="c">$1</span>').replace(/(&quot;[^&\n]*?&quot;|&#39;[^&\n]*?&#39;)/g, '<span class="s">$1</span>').replace(/\b(import|from|const|await)\b/g, '<span class="k">$1</span>').replace(/\b(\d+\.\d+)\b/g, '<span class="n">$1</span>');
  const pre = $('#kCode'); let cur = 'mcp', typing = 0;
  async function show(k, animate) {
    cur = k; const me = ++typing; const { fn, raw } = CODE[k]; $('#kFn').textContent = fn;
    if (!animate || RM) { pre.innerHTML = hl(raw); return; }
    for (let i = 0; i <= raw.length; i += 3) { if (me !== typing) return; pre.innerHTML = hl(raw.slice(0, i)) + '<span class="cur"></span>'; await new Promise(r => setTimeout(r, 9)); }
    pre.innerHTML = hl(raw) + '<span class="cur"></span>';
  }
  pre.innerHTML = '';
  io(pre, () => show('mcp', true));
  $('#kTabs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $$('#kTabs button').forEach(x => x.classList.toggle('on', x === b)); show(b.dataset.t, true); });
  $('#kCopy').addEventListener('click', () => copy(CODE[cur].raw, 'copied'));
}

// ---------------------------------------------------------------- the closing row: they say hi when you arrive, and when you tap them
{
  const row = $$('#agrow .ag');
  io($('#agrow'), async () => { for (const a of row) { (a._ag || agentEl(a)).say('hi'); await wait(140); } });
  row.forEach(a => a.addEventListener('click', () => (a._ag || agentEl(a)).say('hi')));
}

// ---------------------------------------------------------------- the coin, only when it exists
api('config').then(c => { if (c.ca) { const o = $('#once'); o.innerHTML = `the one address:<div class="ca" data-c="${esc(c.ca)}">${esc(c.ca)} <span>copy</span></div>`; o.classList.remove('hide'); } }).catch(() => { });
