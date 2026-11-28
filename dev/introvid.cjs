// films the intro frame by frame (the hero's own clock is stepped, so it's smooth even on a software renderer):
// node dev/introvid.cjs <out.mp4> [w] [h] [seconds]
const { chromium } = require('playwright');
const { spawn } = require('child_process');
(async () => {
  const [out = 'dev/shots/intro.mp4', w = '1280', h = '800', secs = '7.6'] = process.argv.slice(2);
  const FPS = 30, N = Math.round(+secs * FPS);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
  const mobile = +w < 600;
  const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: mobile ? 2 : 1, hasTouch: mobile, isMobile: mobile });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:' + (process.env.PORT || 8981) + '/?intro', { waitUntil: 'load' });
  await p.waitForFunction(() => window.__nda && window.__nda.hero, null, { timeout: 30000 });
  await p.evaluate(() => window.__nda.hero.advance(0));
  const cdp = await p.context().newCDPSession(p); await cdp.send('Animation.enable');
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-', '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2,format=yuv420p', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19', '-movflags', '+faststart', out + '.tmp.mp4']);
  let t0 = Date.now();
  for (let f = 0; f <= N; f++) {
    const s = Date.now();
    await p.evaluate(t => window.__nda.hero.advance(t), f / FPS);
    const buf = await p.screenshot({ type: 'jpeg', quality: 92 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    // css transitions run on the wall clock: slow them to the pace frames are being made
    const spent = (Date.now() - s) / 1000; await cdp.send('Animation.setPlaybackRate', { playbackRate: Math.max(0.02, Math.min(1, (1 / FPS) / spent)) });
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r));
  require('fs').renameSync(out + '.tmp.mp4', out);
  console.log(JSON.stringify({ out, frames: N + 1, secs: (Date.now() - t0) / 1000, errs }));
  await b.close();
})();
