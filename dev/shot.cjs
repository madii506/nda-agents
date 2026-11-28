// screenshots + checks: node dev/shot.cjs <path> <w> <h> <out-prefix> [anchors comma-separated] [wait ms]
const { chromium } = require('playwright');
(async () => {
  const [path = '/', w = '1440', h = '900', out = 'dev/shots/x', anchors = '', waitMs = '4000'] = process.argv.slice(2);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
  const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1 });
  const errs = []; p.on('pageerror', e => errs.push('pageerror: ' + e.message)); p.on('console', m => { if (m.type() === 'error' || /Content Security Policy/i.test(m.text())) errs.push(m.type() + ': ' + m.text()); });
  await p.goto('http://localhost:' + (process.env.PORT || 8981) + path, { waitUntil: 'load' });
  await p.waitForTimeout(+waitMs);
  await p.screenshot({ path: `${out}-top.jpg`, type: 'jpeg', quality: 82 });
  for (const a of anchors.split(',').filter(Boolean)) {
    await p.evaluate(id => { const e = document.getElementById(id); if (e) window.scrollTo({ top: e.getBoundingClientRect().top + scrollY - (id === 'day' ? -innerHeight * 0.9 : 0), behavior: 'instant' }); }, a);
    await p.waitForTimeout(2600);
    await p.screenshot({ path: `${out}-${a}.jpg`, type: 'jpeg', quality: 82 });
  }
  const over = await p.evaluate(() => { const vw = document.documentElement.clientWidth; const bad = []; document.querySelectorAll('body *').forEach(e => { const r = e.getBoundingClientRect(); if (r.width && (r.right > vw + 1 || r.left < -1) && getComputedStyle(e).position !== 'fixed') { const s = (e.className && e.className.baseVal === undefined ? e.className : e.tagName) + ''; if (!e.closest('.mq,.hero canvas,.sheet,#bgfx')) bad.push(s.slice(0, 40) + ' ' + Math.round(r.left) + '→' + Math.round(r.right)); } }); return { docW: document.documentElement.scrollWidth, vw, bad: bad.slice(0, 8) }; });
  console.log(JSON.stringify({ path, w, errs: errs.slice(0, 12), over }));
  await b.close();
})();
