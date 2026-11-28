// the nda hero: white agents with redaction-bar mouths, papers drifting past and getting redacted line by line.
// the intro (once a session): a walk down a white records vault, rows of sealed drawers on both sides, a small agent
// leading the way to a desk at the end. its screen wakes up, the camera goes into it, and you land in the hall with the crew.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const ease = t => 1 - Math.pow(1 - t, 3), inout = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const sine = t => 0.5 - Math.cos(Math.PI * t) / 2;
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => { const u = cl((v - a) / (b - a)); return u * u * (3 - 2 * u); };
const lerp = (a, b, u) => a + (b - a) * u;
export const INTRO_END = 9.0, INTRO_REVEAL = 8.0, INTRO_CUT = 7.1;
const BG = 0xeceef2, INKC = '#0e1014';

export function hero(canvas, { reduced = false, intro = false, onIntro = null } = {}) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (e) { return null; }
  if (!renderer.getContext()) return null;
  let W = canvas.clientWidth || innerWidth, H = canvas.clientHeight || innerHeight;
  const mobile = () => W < 760;
  let DPR = Math.min(devicePixelRatio || 1, mobile() ? 1.5 : 1.75);
  renderer.setPixelRatio(DPR); renderer.setSize(W, H, false);
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.setClearColor(0x000000, 0);
  const MAXA = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(BG, 17, 72);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.85;
  scene.add(new THREE.HemisphereLight(0xffffff, 0xcfd5de, 0.55));
  const key = new THREE.DirectionalLight(0xffffff, 1.25); key.position.set(-4, 7, 6); scene.add(key);
  const fill = new THREE.DirectionalLight(0xe8eeff, 0.45); fill.position.set(6, 2, 4); scene.add(fill);
  const rim = new THREE.DirectionalLight(0xffffff, 0.7); rim.position.set(2, 4, -6); scene.add(rim);

  const SHELL = new THREE.MeshPhysicalMaterial({ color: 0xf4f4f2, roughness: 0.42, metalness: 0, clearcoat: 0.55, clearcoatRoughness: 0.32, sheen: 0.25, sheenRoughness: 0.6, sheenColor: new THREE.Color(0xffffff) });
  const INK = new THREE.MeshPhysicalMaterial({ color: 0x0c0d11, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.18 });
  const BAR = new THREE.MeshStandardMaterial({ color: 0x0a0b0e, roughness: 0.72 });

  // a soft contact shadow: a blurred ellipse, never a hard 3D shadow
  const sc = document.createElement('canvas'); sc.width = sc.height = 128; const sg = sc.getContext('2d');
  const gr = sg.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(20,24,36,0.55)'); gr.addColorStop(0.45, 'rgba(20,24,36,0.22)'); gr.addColorStop(1, 'rgba(20,24,36,0)');
  sg.fillStyle = gr; sg.fillRect(0, 0, 128, 128); const SHT = new THREE.CanvasTexture(sc);

  const HEAD = new RoundedBoxGeometry(1.7, 1.5, 1.5, 7, 0.44);
  const EYE = new THREE.CylinderGeometry(0.115, 0.115, 0.05, 28); EYE.rotateX(Math.PI / 2);
  const BARG = new RoundedBoxGeometry(1.22, 0.27, 0.06, 2, 0.012);
  const PLANE = new THREE.PlaneGeometry(1, 1);
  const FLOOR = -1.05;

  // ---------------------------------------------------------------- the agents
  const agents = [];
  function agent(o) {
    const root = new THREE.Group(); root.position.set(o.x, o.y, o.z); scene.add(root);
    const body = new THREE.Group(); body.scale.setScalar(o.s); root.add(body);
    body.add(new THREE.Mesh(HEAD, SHELL));
    const eyes = [-1, 1].map(sx => { const e = new THREE.Mesh(EYE, INK); e.position.set(sx * 0.31, 0.2, 0.752); body.add(e); return e; });
    const bar = new THREE.Mesh(BARG, BAR); bar.position.set(0, -0.25, 0.745); bar.rotation.z = o.tilt || 0; body.add(bar);
    const shm = new THREE.MeshBasicMaterial({ map: SHT, transparent: true, depthWrite: false, opacity: 0.85 });
    const sh = new THREE.Mesh(PLANE, shm); sh.rotation.x = -Math.PI / 2; sh.position.set(o.x, FLOOR, o.z); scene.add(sh);
    const a = { ...o, root, body, eyes, bar, sh, shm, ph: Math.random() * 6.28, nextBlink: 0.8 + Math.random() * 3, blinkT: -1, yaw: o.ry || 0, pitch: o.rx || 0, hop: 0, hopping: false, talk: -1, nextTalk: 2 + Math.random() * 5 };
    agents.push(a); return a;
  }
  // one cluster around C: the lead in front, the rest receding behind it
  const C = new THREE.Vector3(5.2, 0.5, -1);
  const at = (dx, dy, dz) => ({ x: C.x + dx, y: C.y + dy, z: C.z + dz });
  const lead = agent({ ...at(-0.9, -0.35, 1.8), s: 1.06, ry: -0.24, rx: 0.06, tilt: -0.05, d: 0.15 });
  agent({ ...at(1.7, 0.05, -0.6), s: 0.96, ry: -0.46, rx: 0.04, tilt: 0.05, d: 0.35 });
  agent({ ...at(-1.0, 0.95, -3.4), s: 0.84, ry: 0.24, rx: 0.05, tilt: -0.06, d: 0.55 });
  agent({ ...at(3.2, -0.3, -3.2), s: 0.82, ry: -0.6, tilt: 0.04, d: 0.7 });
  agent({ ...at(0.9, 1.7, -6.2), s: 0.76, ry: -0.1, rx: 0.06, tilt: 0.03, d: 0.85 });
  agent({ ...at(4.8, 0.7, -7.6), s: 0.72, ry: -0.7, rx: 0.05, tilt: 0.05, d: 1.0 });
  agent({ ...at(-2.4, 1.4, -8.8), s: 0.7, ry: 0.3, rx: 0.05, tilt: -0.04, d: 1.1 });
  // the small one that walks you in, then takes its place up in the cluster
  const guide = agent({ ...at(2.3, 1.55, -0.2), s: 0.46, ry: -0.3, rx: 0.08, tilt: 0.04, d: 1.2 });
  const LP0 = new THREE.Vector3(lead.x, lead.y, lead.z);

  // ---------------------------------------------------------------- the papers: drift, tumble, get redacted line by line
  const papers = [];
  function paper(o) {
    const c = document.createElement('canvas'); c.width = 300; c.height = 400; const g = c.getContext('2d');
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const face = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 });
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.2, 0.012), [SHELL, SHELL, SHELL, SHELL, face, SHELL]);
    m.scale.setScalar(o.s); scene.add(m);
    const p = { ...o, m, c, g, tex, lines: [], job: null, ph: Math.random() * 6.28 };
    fresh(p); papers.push(p); return p;
  }
  function fresh(p) {
    p.lines = []; for (let i = 0; i < 11; i++) p.lines.push({ y: 92 + i * 25, w: 130 + Math.random() * 110, r: Math.random() < 0.22 ? 1 : 0 });
    p.job = null; drawPaper(p);
  }
  function drawPaper(p) {
    const g = p.g; g.fillStyle = '#fbfbfa'; g.fillRect(0, 0, 300, 400);
    g.fillStyle = '#0d0e12'; g.font = '600 22px ui-monospace, monospace'; g.fillText('NDA', 28, 50);
    g.fillStyle = '#d5d8de'; g.fillRect(28, 64, 244, 2);
    for (const l of p.lines) {
      g.fillStyle = '#c9ccd3'; g.fillRect(28, l.y - 4, l.w, 5);
      if (l.r > 0) { g.fillStyle = '#0d0e12'; g.fillRect(26, l.y - 10, (l.w + 4) * Math.min(1, l.r), 15); }
    }
    g.strokeStyle = '#0d0e12'; g.lineWidth = 2; g.beginPath(); g.moveTo(170, 372); g.bezierCurveTo(186, 350, 198, 352, 196, 368); g.bezierCurveTo(194, 384, 214, 380, 222, 360); g.bezierCurveTo(228, 350, 240, 356, 252, 362); g.stroke();
    p.tex.needsUpdate = true;
  }
  const R0 = [[-1.3, 1.25, 2.4, .56], [-2.0, -1.05, 2.9, .46], [2.5, 1.55, -0.1, .52], [-0.3, 2.1, -1.5, .44], [3.8, 0.95, -1.5, .48], [1.5, 2.6, -4.2, .42], [2.1, -0.8, 1.9, .46], [-2.7, 1.6, -5.6, .4], [5.0, 2.3, -4.8, .4]].map(([x, y, z, s2]) => [C.x + x, C.y + y, C.z + z, s2]);
  R0.forEach(([x, y, z, s], i) => paper({ x, y, z, s, i, ry: (i % 2 ? -1 : 1) * (0.4 + i * 0.07), rz: (i % 3 - 1) * 0.25, rx: -0.2 + (i % 4) * 0.12, spin: (i % 2 ? 1 : -1) * (0.05 + (i % 3) * 0.03), d: 0.5 + i * 0.09 }));
  let nextRed = 0.6;
  function redactStep(t, dt) {
    for (const p of papers) {
      if (p.job) { const l = p.job; l.r = Math.min(1, l.r + dt * 2.2); drawPaper(p); if (l.r >= 1) p.job = null; }
    }
    if (t > nextRed) {
      nextRed = t + 0.35 + Math.random() * 0.6;
      const cand = papers.filter(p => !p.job && p.m.visible);
      const p = cand[(Math.random() * cand.length) | 0]; if (!p) return;
      const open = p.lines.filter(l => l.r === 0);
      if (open.length > 3) { const l = open[(Math.random() * open.length) | 0]; l.r = 0.001; p.job = l; }
      else p.full = true;
    }
  }

  // ---------------------------------------------------------------- the vault: built only when the intro plays (it sits behind the camera afterwards)
  const A = 4.9, Z0 = mobile() ? 19.5 : 15, Z1 = 80, HALF = 1.75;
  let vault = null;
  function buildVault() {
    const grp = new THREE.Group(); scene.add(grp);
    // a cabinet of sealed drawers: a grid of drawers, a label slot and a pull on each, some labels redacted
    const face = seed => {
      const c = document.createElement('canvas'); c.width = 512; c.height = 1280; const g = c.getContext('2d');
      let r = seed; const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280;
      g.fillStyle = '#f7f7f5'; g.fillRect(0, 0, 512, 1280);
      g.fillStyle = '#e3e5e9'; g.fillRect(0, 0, 512, 14); g.fillRect(0, 1266, 512, 14); g.fillRect(0, 0, 12, 1280); g.fillRect(500, 0, 12, 1280);
      const cols = 3, rows = 10, pw = (512 - 24 - 8 * (cols - 1)) / cols, ph = (1280 - 28 - 8 * (rows - 1)) / rows;
      for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
        const x = 12 + i * (pw + 8), y = 14 + j * (ph + 8);
        g.fillStyle = '#fbfbfa'; g.fillRect(x, y, pw, ph);
        g.strokeStyle = '#d6d9df'; g.lineWidth = 2; g.strokeRect(x + 1, y + 1, pw - 2, ph - 2);
        const lw = pw * 0.52, lx = x + (pw - lw) / 2, ly = y + ph * 0.22;
        if (rnd() < 0.2) { g.fillStyle = '#0d0e12'; g.fillRect(lx, ly, lw, ph * 0.17); }
        else { g.fillStyle = '#eceef1'; g.fillRect(lx, ly, lw, ph * 0.17); g.strokeStyle = '#cdd1d8'; g.lineWidth = 1.5; g.strokeRect(lx, ly, lw, ph * 0.17); }
        g.fillStyle = '#b8bdc6'; g.fillRect(x + pw / 2 - pw * 0.14, y + ph * 0.62, pw * 0.28, ph * 0.07);
      }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = MAXA; return t;
    };
    const plain = new THREE.MeshStandardMaterial({ color: 0xf1f2f4, roughness: 0.6 });
    const fronts = [face(7), face(23)].map(map => new THREE.MeshStandardMaterial({ map, roughness: 0.55 }));
    const CW = 1.3, CH = 3.3, CD = 0.9, STEP = CW + 0.07, N = Math.floor((Z1 - Z0) / STEP);
    const box = new THREE.BoxGeometry(CD, CH, CW), m4 = new THREE.Matrix4();
    for (const side of [-1, 1]) for (const v of [0, 1]) {
      // the drawer side faces the aisle: +x for the left row, -x for the right row
      const mats = [plain, plain, plain, plain, plain, plain]; mats[side < 0 ? 0 : 1] = fronts[v];
      const n = Math.ceil(N / 2), im = new THREE.InstancedMesh(box, mats, n); let k = 0;
      for (let i = v; i < N; i += 2) { m4.makeTranslation(A + side * (HALF + CD / 2), FLOOR + CH / 2, Z0 + CW / 2 + i * STEP); im.setMatrixAt(k++, m4); }
      im.count = k; grp.add(im);
    }
    // where the cabinets meet the floor, a soft line of shadow
    const shc = document.createElement('canvas'); shc.width = 64; shc.height = 8; const sg2 = shc.getContext('2d');
    const lg = sg2.createLinearGradient(0, 0, 64, 0); lg.addColorStop(0, 'rgba(20,24,36,0.32)'); lg.addColorStop(1, 'rgba(20,24,36,0)'); sg2.fillStyle = lg; sg2.fillRect(0, 0, 64, 8);
    const shTex = new THREE.CanvasTexture(shc);
    for (const side of [-1, 1]) {
      const s = new THREE.Mesh(PLANE, new THREE.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false }));
      s.rotation.set(-Math.PI / 2, 0, side < 0 ? 0 : Math.PI); s.scale.set(0.9, Z1 - Z0, 1); s.position.set(A + side * (HALF - 0.45), FLOOR + 0.003, (Z0 + Z1) / 2); grp.add(s);
    }
    // floor seams down the aisle, so the eye reads depth
    const fc = document.createElement('canvas'); fc.width = 256; fc.height = 256; const fg = fc.getContext('2d');
    fg.strokeStyle = 'rgba(14,16,20,0.09)'; fg.lineWidth = 3; fg.strokeRect(1.5, 1.5, 253, 253);
    const ft = new THREE.CanvasTexture(fc); ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(2, (Z1 - Z0) / 1.75); ft.anisotropy = MAXA;
    const floor = new THREE.Mesh(PLANE, new THREE.MeshBasicMaterial({ map: ft, transparent: true, depthWrite: false }));
    floor.rotation.x = -Math.PI / 2; floor.scale.set(HALF * 2, Z1 - Z0, 1); floor.position.set(A, FLOOR + 0.002, (Z0 + Z1) / 2); grp.add(floor);
    // the ceiling: light panels down the middle, two rails
    const lightM = new THREE.MeshBasicMaterial({ color: 0xffffff }), railM = new THREE.MeshStandardMaterial({ color: 0xdfe2e7, roughness: 0.5 });
    const nl = Math.floor((Z1 - Z0) / 3.4), lm = new THREE.InstancedMesh(new THREE.BoxGeometry(0.42, 0.04, 1.7), lightM, nl);
    for (let i = 0; i < nl; i++) { m4.makeTranslation(A, 2.55, Z0 + 1.7 + i * 3.4); lm.setMatrixAt(i, m4); } grp.add(lm);
    for (const side of [-1, 1]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, Z1 - Z0), railM); r.position.set(A + side * 1.1, 2.62, (Z0 + Z1) / 2); grp.add(r); }
    // hanging signs, with the agent's face as the icon
    function sign(z, title, sub, dx = 0) {
      const c = document.createElement('canvas'); c.width = 1024; c.height = 220; const g = c.getContext('2d');
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = MAXA;
      const draw = () => {
        g.fillStyle = '#ffffff'; g.fillRect(0, 0, 1024, 220); g.strokeStyle = INKC; g.lineWidth = 8; g.strokeRect(4, 4, 1016, 212);
        // the icon: the agent's face in a rounded square
        g.lineWidth = 8; g.beginPath(); g.roundRect(46, 46, 128, 128, 30); g.stroke();
        g.fillStyle = INKC; g.beginPath(); g.arc(88, 98, 11, 0, 7); g.arc(132, 98, 11, 0, 7); g.fill(); g.fillRect(76, 126, 68, 16);
        g.fillStyle = INKC; g.font = '500 66px JB, ui-monospace, monospace'; g.fillText(title, 214, 112);
        g.fillStyle = '#6b7080'; g.font = '500 32px JB, ui-monospace, monospace'; g.fillText(sub, 216, 164);
        tex.needsUpdate = true;
      };
      draw(); if (document.fonts) document.fonts.load('500 66px JB').then(draw).catch(() => { });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.494), new THREE.MeshBasicMaterial({ map: tex }));
      m.position.set(A + dx, 1.98, z); grp.add(m);
      for (const sx of [-0.95, 0.95]) { const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.42, 6), railM); rod.position.set(A + dx + sx, 2.43, z); grp.add(rod); }
    }
    sign(62, 'SEALED RECORDS', 'vault a · every balance redacted', -0.2);
    sign(47, 'UNDER NDA', 'nothing leaves this room', 0.25);
    sign(Z0 + 13, 'THE DESK', 'your agent is waiting', -0.1);
    // the end of the vault: a wall, a wall screen, a desk, and the PC you go into
    const wall = new THREE.Mesh(new THREE.BoxGeometry(HALF * 2 + 1.9, 3.75, 0.3), plain); wall.position.set(A, FLOOR + 1.875, Z0 - 0.15); grp.add(wall);
    const inkM = new THREE.MeshStandardMaterial({ color: 0x101217, roughness: 0.5 });
    const panel = (w, h, draw) => { const c = document.createElement('canvas'); c.width = Math.round(w * 600); c.height = Math.round(h * 600); const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = MAXA; const g = c.getContext('2d'); const paint = (...a) => { draw(g, c.width, c.height, ...a); tex.needsUpdate = true; }; paint(); if (document.fonts) document.fonts.load('500 40px JB').then(() => paint()).catch(() => { }); return { tex, paint }; };
    const agentIcon = (g, cx, cy, S, lw, blink = 0) => {
      g.strokeStyle = INKC; g.lineWidth = lw; g.beginPath(); g.roundRect(cx - S / 2, cy - S / 2, S, S, S * 0.27); g.stroke();
      g.fillStyle = INKC; const ey = cy - S * 0.08, er = S * 0.075;
      for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(cx + sx * S * 0.19, ey, er, er * (1 - blink * 0.9), 0, 0, 7); g.fill(); }
      g.fillRect(cx - S * 0.3, cy + S * 0.14, S * 0.6, S * 0.13);
    };
    // the desk: a white slab with a black line along its front edge, like a console
    const TOP = FLOOR + 0.78, DZ = Z0 + 1.25;
    const desk = new THREE.Mesh(new RoundedBoxGeometry(3.3, 0.09, 1.0, 3, 0.03), plain); desk.position.set(A, TOP - 0.045, DZ); grp.add(desk);
    const base = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.69, 0.7), plain); base.position.set(A, FLOOR + 0.345, DZ - 0.08); grp.add(base);
    const edge = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.012, 0.012), inkM); edge.position.set(A, TOP - 0.03, DZ + 0.5); grp.add(edge);
    const dsh = new THREE.Mesh(PLANE, new THREE.MeshBasicMaterial({ map: SHT, transparent: true, depthWrite: false, opacity: 0.5 })); dsh.rotation.x = -Math.PI / 2; dsh.scale.set(4.4, 1.6, 1); dsh.position.set(A, FLOOR + 0.004, DZ); grp.add(dsh);
    // the PC: a white monitor on a stand, a keyboard in front
    const MW = 1.62, MH = 1.04, MY = TOP + 0.2 + MH / 2 + 0.04, MZ = DZ - 0.12;
    const mon = new THREE.Mesh(new RoundedBoxGeometry(MW + 0.1, MH + 0.1, 0.1, 4, 0.035), SHELL); mon.position.set(A, MY, MZ); grp.add(mon);
    const bez = new THREE.Mesh(new THREE.PlaneGeometry(MW, MH), inkM); bez.position.set(A, MY, MZ + 0.051); grp.add(bez);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.26, 12), SHELL); neck.position.set(A, TOP + 0.13, MZ - 0.02); grp.add(neck);
    const foot = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.025, 0.3, 2, 0.01), SHELL); foot.position.set(A, TOP + 0.013, MZ); grp.add(foot);
    const kb = new THREE.Mesh(new RoundedBoxGeometry(0.95, 0.03, 0.3, 2, 0.01), SHELL); kb.position.set(A, TOP + 0.016, DZ + 0.28); kb.rotation.x = 0.04; grp.add(kb);
    // its screen: the agent wakes, a prompt types itself
    let typed = '', blinkS = 0, curOn = true;
    const scr = panel(MW - 0.08, MH - 0.08, (g, w, h) => {
      g.fillStyle = '#fbfbfa'; g.fillRect(0, 0, w, h);
      g.fillStyle = INKC; g.font = `500 ${h * 0.06}px JB, ui-monospace, monospace`; g.fillText('nda', w * 0.05, h * 0.1);
      g.fillStyle = '#14915a'; g.beginPath(); g.arc(w * 0.92, h * 0.08, h * 0.014, 0, 7); g.fill();
      g.fillStyle = '#6b7080'; g.textAlign = 'right'; g.fillText('sealed', w * 0.9, h * 0.1); g.textAlign = 'left';
      g.fillStyle = 'rgba(14,16,20,.08)'; g.fillRect(w * 0.05, h * 0.15, w * 0.9, 2);
      agentIcon(g, w / 2, h * 0.5, h * 0.42, h * 0.03, blinkS);
      g.fillStyle = '#3a5bd9'; g.font = `500 ${h * 0.058}px JB, ui-monospace, monospace`; g.fillText('nda ~ $', w * 0.05, h * 0.9);
      g.fillStyle = INKC; const tx0 = w * 0.05 + g.measureText('nda ~ $ ').width; g.fillText(typed, tx0, h * 0.9);
      if (curOn) g.fillRect(tx0 + g.measureText(typed).width + 4, h * 0.85, h * 0.03, h * 0.065);
    });
    const sm = new THREE.Mesh(new THREE.PlaneGeometry(MW - 0.08, MH - 0.08), new THREE.MeshBasicMaterial({ map: scr.tex })); sm.position.set(A, MY, MZ + 0.053); grp.add(sm);
    let key = '';
    grp.userData.screen = it => {
      const want = 'hire your agent'; typed = want.slice(0, cl(Math.floor((it - 4.6) * 9), 0, want.length));
      blinkS = it > 3.2 && it < 3.36 ? 1 : it > 5.9 && it < 6.04 ? 1 : 0; curOn = Math.floor(it * 2.2) % 2 === 0;
      const k = typed + '|' + blinkS + '|' + curOn; if (k !== key) { key = k; scr.paint(); }
    };
    grp.userData.mon = new THREE.Vector3(A, MY, MZ + 0.055); grp.userData.deskTop = TOP; grp.userData.monW = MW;
    // three drawers along the aisle slide out as you come down it; a small agent inside pops up and watches you go by.
    // each one is a real cell of the cabinet face (same size, same label, same pull), so it is invisible until it moves
    const peeks = [], DW = 0.3995, DH = 0.3042, DD = 0.62, WT = 0.012;
    const cellC = document.createElement('canvas'); cellC.width = 316; cellC.height = 236; const cg = cellC.getContext('2d');
    cg.fillStyle = '#fbfbfa'; cg.fillRect(0, 0, 316, 236); cg.strokeStyle = '#d6d9df'; cg.lineWidth = 4; cg.strokeRect(2, 2, 312, 232);
    cg.fillStyle = '#eceef1'; cg.fillRect(76, 52, 164, 40); cg.strokeStyle = '#cdd1d8'; cg.lineWidth = 3; cg.strokeRect(76, 52, 164, 40);
    cg.fillStyle = '#b8bdc6'; cg.fillRect(114, 146, 88, 16);
    const cellT = new THREE.CanvasTexture(cellC); cellT.colorSpace = THREE.SRGBColorSpace; cellT.anisotropy = MAXA;
    const frontM = new THREE.MeshStandardMaterial({ map: cellT, roughness: 0.55 }), trayM = new THREE.MeshStandardMaterial({ color: 0xe9ebef, roughness: 0.75 });
    const holeM = new THREE.MeshBasicMaterial({ color: 0x15171c, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
    const rowY = j => FLOOR + CH - (73 + 126 * j) / 1280 * CH, cabZ = z => Z0 + CW / 2 + Math.round((z - Z0 - CW / 2) / STEP) * STEP;
    for (const [side, zz, j, tilt] of [[1, 54, 5, 0.12], [-1, 44, 4, -0.1], [1, 33, 6, 0.08]]) {
      const z = cabZ(zz), y = rowY(j), dg = new THREE.Group(); grp.add(dg);
      const fm = [plain, plain, plain, plain, plain, plain]; fm[side < 0 ? 0 : 1] = frontM;
      const front = new THREE.Mesh(new THREE.BoxGeometry(0.02, DH, DW), fm); dg.add(front);
      const tray = (w, h, d, x, yy, zq) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), trayM); m.position.set(x, yy, zq); dg.add(m); };
      tray(DD, WT, DW * 0.94, side * DD / 2, -DH * 0.47 + WT / 2, 0);
      for (const sz of [-1, 1]) tray(DD, DH * 0.94, WT, side * DD / 2, 0, sz * (DW * 0.47 - WT / 2));
      tray(WT, DH * 0.94, DW * 0.94, side * (DD - WT / 2), 0, 0);
      const x0 = A + side * (HALF + 0.004); dg.position.set(x0, y, z); dg.visible = false;
      const hole = new THREE.Mesh(new THREE.PlaneGeometry(DW, DH), holeM); hole.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2; hole.position.set(A + side * (HALF - 0.001), y, z); hole.visible = false; grp.add(hole);
      // the peeker: a small agent standing in the tray
      const pk = new THREE.Group(), pb = new THREE.Group(); pb.scale.setScalar(0.17); pk.add(pb);
      pb.add(new THREE.Mesh(HEAD, SHELL)); const pe = [-1, 1].map(sx => { const e = new THREE.Mesh(EYE, INK); e.position.set(sx * 0.31, 0.2, 0.752); pb.add(e); return e; });
      const pbar = new THREE.Mesh(BARG, BAR); pbar.position.set(0, -0.25, 0.745); pb.add(pbar);
      pk.position.set(side * 0.2, 0, 0); dg.add(pk); pk.visible = false;
      peeks.push({ dg, hole, pk, pb, pe, side, x0, z, tilt, wp: new THREE.Vector3(), d: new THREE.Vector3() });
    }
    // timed by how far ahead the camera is, so they always happen in view, whatever the speed of the walk
    grp.userData.peeks = (it, camPos) => {
      for (const p of peeks) {
        const d = camPos.z - p.z;
        const open = smooth(24, 18.5, d);
        p.dg.visible = p.hole.visible = open > 0.002;
        if (!p.dg.visible) continue;
        p.dg.position.x = p.x0 - p.side * open * 0.42;
        // peek over the rim first, then pop all the way up to watch you pass
        const rise = smooth(19.5, 16.5, d) * 0.62 + smooth(14.5, 12, d) * 0.38;
        p.pk.visible = rise > 0.01; p.pk.position.y = lerp(-0.004, 0.235, rise);
        if (!p.pk.visible) continue;
        p.pk.getWorldPosition(p.wp); p.d.subVectors(camPos, p.wp);
        p.pk.rotation.y = Math.atan2(p.d.x, p.d.z); p.pb.rotation.x = -Math.atan2(p.d.y, Math.hypot(p.d.x, p.d.z)) * 0.6;
        p.pb.rotation.z = p.tilt * smooth(14.5, 11, d) + Math.sin(it * 3.1 + p.z) * 0.03;
        const bl = (d < 15.6 && d > 15.1) || (d < 9.4 && d > 8.9) ? 0.14 : 1; p.pe[0].scale.y = p.pe[1].scale.y = bl;
      }
    };
    // a tag on one drawer, like an inventory label: what's in it is sealed
    const tc = document.createElement('canvas'); tc.width = 512; tc.height = 96; const tg = tc.getContext('2d');
    const tt = new THREE.CanvasTexture(tc); tt.colorSpace = THREE.SRGBColorSpace;
    const drawTag = () => { tg.fillStyle = INKC; tg.fillRect(0, 0, 512, 96); tg.fillStyle = '#fff'; tg.font = '500 40px JB, ui-monospace, monospace'; tg.fillText('D-07 · SEALED', 34, 62); tt.needsUpdate = true; };
    drawTag(); if (document.fonts) document.fonts.load('500 40px JB').then(drawTag).catch(() => { });
    const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.173), new THREE.MeshBasicMaterial({ map: tt }));
    tag.position.set(A + 0.95, -0.25, 38.2); tag.rotation.y = -0.5; grp.add(tag);
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(A + 1.38, -0.2, 38.3), new THREE.Vector3(A + HALF - 0.01, 0.62, 37.6)]), new THREE.LineBasicMaterial({ color: 0x0e1014 }));
    grp.add(line);
    // a few papers adrift in the aisle
    [[-0.9, 1.4, 55, .4], [0.8, 0.6, 43, .36], [-0.5, -0.2, 31, .38], [0.6, 1.8, 25, .34]].forEach(([x, y, z, s], i) => paper({ x: A + x, y, z, s, i: 20 + i, ry: (i % 2 ? -1 : 1) * 0.5, rz: 0.2, rx: -0.15, spin: (i % 2 ? 1 : -1) * 0.08, d: -10, vault: true }));
    return grp;
  }

  // ---------------------------------------------------------------- the camera: a long lens, shifted so the agents sit beside the copy
  const cam = new THREE.PerspectiveCamera(26, W / H, 0.1, 200);
  const START = { p: new THREE.Vector3(C.x - 0.4, C.y + 1.2, 12.4), l: new THREE.Vector3(C.x, C.y - 0.15, C.z - 1) };
  const MS = { p: new THREE.Vector3(5.0, 2.3, 17.5), l: new THREE.Vector3(5.2, 0.6, -1.8) };
  const END = { p: new THREE.Vector3(LP0.x + 0.15, LP0.y + 0.27, LP0.z + 2.5), l: LP0.clone() };
  let fly = 0, flyT = 0;
  const cp = new THREE.Vector3(), cl3 = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
  // shift: 1 = the cluster sits beside the copy, 0 = centered
  function lens(shift, fov) {
    const m = mobile();
    cam.fov = m ? fov + 8 * shift : fov; cam.aspect = W / H;
    if (m) cam.setViewOffset(W, H, 0, H * 0.2 * shift, W, H);
    else cam.setViewOffset(W, H, -W * 0.22 * shift, H * 0.02 * shift, W, H);
    cam.updateProjectionMatrix();
  }
  function place(k) {
    const m = mobile(), e = inout(k), S = m ? MS : START;
    cp.lerpVectors(S.p, END.p, e); cl3.lerpVectors(S.l, END.l, e);
    cam.position.copy(cp); cam.lookAt(cl3); lens(1 - e, 26 + 4 * e);
  }
  // the walk: down the aisle at eye height to the desk, then straight into the PC's screen
  const EYE_Y = 0.32, WALK = 5.9, HAND = 4.7;
  const PATHS = {};
  function introCam(it) {
    const m = mobile(), M = vault.userData.mon, fovW = m ? 46 : 36;
    // far enough back that the whole monitor fits, then right up to the glass
    const dFit = m ? Math.max(2.2, (vault.userData.monW * 0.6) / (Math.tan(fovW / 2 * Math.PI / 180) * (W / H))) : 2.3;
    const P = PATHS[m] || (PATHS[m] = new THREE.CatmullRomCurve3([new THREE.Vector3(A, EYE_Y, 76), new THREE.Vector3(A, EYE_Y, 46), new THREE.Vector3(A, EYE_Y + 0.04, M.z + dFit + 7), new THREE.Vector3(A, M.y - 0.02, M.z + dFit)], false, 'centripetal'));
    if (it < WALK) {
      const u = sine(it / WALK); P.getPointAt(u, cp);
      cp.x += Math.sin(it * 0.9) * 0.05 * (1 - u); cp.y += Math.sin(it * 2.1) * 0.025 * (1 - u);
      v1.set(cp.x, cp.y - 0.1, cp.z - 20); cl3.lerpVectors(v1, M, smooth(0.55, 1, u));
      cam.position.copy(cp); cam.lookAt(cl3); cam.rotateZ(Math.sin(it * 0.7) * 0.006 * (1 - u)); lens(0, fovW);
    } else {
      // into the screen
      const u = Math.pow(cl((it - WALK) / (INTRO_CUT - WALK)), 2.2);
      cam.position.set(M.x, M.y - 0.02 + 0.02 * u, M.z + lerp(dFit, 0.12, u)); cam.lookAt(M.x, M.y, M.z); lens(0, lerp(fovW, fovW - 6, u));
    }
  }
  // where the guide floats while it leads: ahead of the camera, low and to the right, turned back toward you
  const GUIDE = { x: 0.74, y: -0.5, z: -3.5, s: 0.22 };

  // ---------------------------------------------------------------- the pointer, and clicks that make them hop
  let px = 0, py = 0, tx = 0, ty = 0, pointerOn = false;
  const onMove = e => { const r = canvas.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width * 2 - 1; ty = (e.clientY - r.top) / r.height * 2 - 1; pointerOn = true; };
  const host = canvas.parentElement;
  const hopAll = () => agents.forEach((a, i) => { if (!a.hopping) { a.hopping = true; a.hop = -i * 0.06; } });
  host.addEventListener('pointermove', onMove, { passive: true });
  host.addEventListener('pointerleave', () => { pointerOn = false; });
  host.addEventListener('pointerdown', e => { if (INTRO || e.target.closest('a,button,input')) return; onMove(e); hopAll(); });

  // ---------------------------------------------------------------- the clock
  let INTRO = !!intro && !reduced, it = 0, revealed = false, waved = false, cut = false;
  let t = 0, last = performance.now(), running = false, raf = 0, slowFrames = 0, ivis = true, frozen = false;
  let born = reduced ? -10 : 0;
  // on the first visit the crew waits behind the wall: they drop in the moment you come out of the screen
  if (INTRO) { born = 1e9; vault = buildVault(); }
  function doCut() { if (cut) return; cut = true; born = t; if (vault) { vault.visible = false; vault.userData.gone = true; } }
  function frame(now, simDt, noRender) {
    const dt = simDt != null ? simDt : Math.min(0.05, (now - last) / 1000); last = now; t += dt;
    if (dt > 0.034) { if (++slowFrames > 40 && DPR > 1) { DPR = 1; renderer.setPixelRatio(1); renderer.setSize(W, H, false); } } else slowFrames = Math.max(0, slowFrames - 1);
    if (INTRO) { it = t; if (it >= INTRO_CUT) doCut(); if (it >= INTRO_END) INTRO = false; }
    if (INTRO && !cut) { introCam(it); vault.userData.screen(it); vault.userData.peeks(it, cam.position); } else { flyT += (fly - flyT) * (reduced ? 1 : 0.12); place(flyT); }
    px += ((pointerOn ? tx : Math.sin(t * 0.35) * 0.35) - px) * 0.06; py += ((pointerOn ? ty : Math.sin(t * 0.27) * 0.15) - py) * 0.06;
    const tb = t - born;
    for (const a of agents) {
      // the drop: from above, an overshoot, a squash on landing (the first visit walks in instead)
      const u = cl((tb - a.d) / 0.95), land = u < 1 ? 1 + 2.5 * Math.pow(u - 1, 3) + 1.5 * Math.pow(u - 1, 2) : 1;
      const drop = (1 - land) * 3.2;
      const squash = u > 0.55 && u < 1 ? Math.sin((u - 0.55) / 0.45 * Math.PI) * 0.12 : 0;
      let hy = 0; if (a.hopping) { a.hop += dt; if (a.hop > 0) { const h = a.hop / 0.6; hy = h < 1 ? Math.sin(h * Math.PI) * 0.55 : 0; if (h >= 1) a.hopping = false; } }
      const bob = reduced ? 0 : Math.sin(t * 1.1 + a.ph) * 0.07;
      a.root.position.set(a.x, a.y + bob + drop + hy, a.z);
      let sc2 = a.s;
      // the guide: walks you down the aisle, then flies up to its place
      if (a === guide && INTRO) {
        if (it < INTRO_CUT) {
          v1.set(mobile() ? 0.3 : GUIDE.x, GUIDE.y + Math.sin(t * 2.2) * 0.05, GUIDE.z).applyQuaternion(cam.quaternion).add(cam.position);
          const M = vault.userData.mon, seat = v2.set(M.x + vault.userData.monW / 2 + 0.38, vault.userData.deskTop + 0.17 + Math.sin(t * 2.2) * 0.015, M.z + 0.25);
          const w = inout(cl((it - HAND) / 1.1));
          a.root.position.lerpVectors(v1, seat, w); a.root.position.y += Math.sin(w * Math.PI) * 0.35; sc2 = GUIDE.s;
        }
      }
      a.body.scale.set(sc2 * (1 + squash * 0.6), sc2 * (1 - squash), sc2 * (1 + squash * 0.6));
      a.root.visible = u > 0 || (a === guide && INTRO && it < INTRO_CUT);
      // they watch you: the whole head turns, the eyes lead
      const k = flyT;
      let wantY = (a.ry || 0) * (1 - k) + px * 0.55 * (1 - k * 0.6) - (a === lead ? 0 : (a.x - 3) * 0.02 * k);
      let wantX = (a.rx || 0) + py * 0.28 * (1 - k * 0.5);
      if (a === guide && INTRO && it < INTRO_CUT) { v2.copy(cam.position).sub(a.root.position); wantY = Math.atan2(v2.x, v2.z); wantX = -Math.atan2(v2.y, Math.hypot(v2.x, v2.z)) * 0.6; a.yaw = wantY; a.pitch = wantX; }
      else { a.yaw += (wantY - a.yaw) * 0.07; a.pitch += (wantX - a.pitch) * 0.07; }
      a.root.rotation.set(a.pitch, a.yaw, Math.sin(t * 0.7 + a.ph) * 0.02);
      a.eyes.forEach((e, i) => { e.position.x = (i ? 0.31 : -0.31) + px * 0.045; e.position.y = 0.2 - py * 0.035; });
      // blink
      let sy = 1;
      if (!reduced && t > a.nextBlink && a.blinkT < 0) { a.blinkT = 0; a.nextBlink = t + 2.2 + Math.random() * 4.5; }
      if (a.blinkT >= 0) { a.blinkT += dt; const bq = a.blinkT / 0.16; sy = bq < 1 ? 1 - Math.sin(bq * Math.PI) * 0.9 : 1; if (bq >= 1) a.blinkT = -1; }
      a.eyes.forEach(e => { e.scale.y = sy; });
      // mumbling behind the bar, now and then
      if (!reduced && t > a.nextTalk && a.talk < 0) { a.talk = 0; a.nextTalk = t + 4 + Math.random() * 7; }
      if (a.talk >= 0) { a.talk += dt; const q = a.talk / 1.1; a.bar.scale.set(1 + Math.sin(q * Math.PI * 7) * 0.05 * Math.sin(q * Math.PI), 1 + Math.abs(Math.sin(q * Math.PI * 5)) * 0.22 * Math.sin(q * Math.PI), 1); if (q >= 1) { a.talk = -1; a.bar.scale.set(1, 1, 1); } }
      // the shadow follows, shrinks and fades as it rises
      const lift = Math.max(0, a.root.position.y - a.y + 0.25);
      a.sh.position.set(a.root.position.x, FLOOR, a.root.position.z);
      a.sh.scale.set(2.6 * sc2 * (1 - lift * 0.12), 1.5 * sc2 * (1 - lift * 0.12), 1); a.shm.opacity = cl(0.85 - lift * 0.35, 0.15, 0.85) * cl(u * 3);
    }
    for (const p of papers) {
      const u = p.vault ? (cut ? 0 : 1) : cl((tb - p.d) / 1.4), e = p.vault ? 1 : ease(u);
      const dx = Math.sin(t * 0.16 + p.ph) * 0.5, dy = Math.sin(t * 0.33 + p.ph * 1.3) * 0.22;
      p.m.visible = u > 0;
      p.m.position.set(p.x + dx - (1 - e) * 6, p.y + dy + (1 - e) * 1.5, p.z);
      p.m.rotation.set(p.rx + Math.sin(t * 0.4 + p.ph) * 0.12, p.ry + t * p.spin * (reduced ? 0 : 1), p.rz + Math.sin(t * 0.3 + p.ph) * 0.1);
      // a fresh page when it has turned its back on us and is mostly redacted
      if (p.full) { v1.set(0, 0, 1).applyQuaternion(p.m.quaternion); if (v1.dot(v2.copy(cam.position).sub(p.m.position).normalize()) < -0.2) { p.full = false; fresh(p); } }
    }
    if (!reduced) redactStep(t, dt);
    if (vault && !INTRO && !cut) doCut();
    if (!noRender) renderer.render(scene, cam);
    if (onIntro && (INTRO || !revealed)) { if (!INTRO || it >= INTRO_REVEAL) revealed = true; onIntro(INTRO ? it : INTRO_END); }
  }
  function loop(now) { if (!running) return; raf = requestAnimationFrame(loop); frame(now); }
  function start() { if (running || reduced || frozen) return; running = true; last = performance.now(); raf = requestAnimationFrame(loop); }
  function stop() { running = false; cancelAnimationFrame(raf); }

  function resize() {
    W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight;
    renderer.setSize(W, H, false); if (INTRO && !cut) introCam(it); else place(flyT); if (reduced) frame(performance.now());
  }
  addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else if (ivis) start(); });
  new IntersectionObserver(es => { ivis = es[0].isIntersecting; if (ivis && !document.hidden) start(); else stop(); }).observe(canvas);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); stop(); host.classList.add('nogl'); });

  if (INTRO) introCam(0); else place(0);
  if (reduced) { t = 10; frame(performance.now()); } else start();
  return {
    setFly(p) { fly = cl(p * 1.25); if (reduced) { flyT = fly; frame(performance.now()); } },
    poke: hopAll,
    // skip the intro: straight to the hall
    skip() { if (!INTRO) return; doCut(); born = t - 4; it = INTRO_END; INTRO = false; },
    get intro() { return INTRO; },
    // for screenshots and the preview film: stop the clock and step the simulation to a moment
    advance(to) { frozen = true; stop(); if (to < t) t = to; let n = 0; while (t < to - 1e-6 && n++ < 3000) frame(performance.now(), Math.min(1 / 30, to - t), true); frame(performance.now(), 0); },
    resume() { frozen = false; start(); },
  };
}
