// Procedural textures painted on canvas: walnut, herringbone parquet, stone, plaster, book spines.
import * as THREE from 'three';

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }

function tex(c, { repeat = [1, 1], color = true, aniso = 8 } = {}) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...repeat);
  t.anisotropy = aniso;
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Long wavy grain lines, the look of quarter-sawn walnut.
function paintGrain(ctx, x, y, w, h, base, r, { lines = 70, dark = 0.55, light = 1.18 } = {}) {
  ctx.fillStyle = base; ctx.fillRect(x, y, w, h);
  const amp = 2 + r() * 6, freq = 0.004 + r() * 0.01, ph = r() * 10;
  for (let i = 0; i < lines; i++) {
    const yy = y + (i / lines) * h + r() * (h / lines);
    const k = r() < 0.5 ? dark : light;
    ctx.strokeStyle = `rgba(${k < 1 ? '18,10,4' : '150,100,58'},${0.12 + r() * 0.26})`;
    ctx.lineWidth = 0.6 + r() * 2.2;
    ctx.beginPath();
    for (let xx = x; xx <= x + w; xx += 8) {
      const off = Math.sin(xx * freq + ph + i * 0.3) * amp + Math.sin(xx * freq * 3.1 + i) * amp * 0.3;
      xx === x ? ctx.moveTo(xx, yy + off) : ctx.lineTo(xx, yy + off);
    }
    ctx.stroke();
  }
  // pores
  for (let i = 0; i < (w * h) / 220; i++) {
    ctx.fillStyle = `rgba(10,6,3,${0.15 + r() * 0.25})`;
    ctx.fillRect(x + r() * w, y + r() * h, 1 + r() * 3, 1);
  }
}

export function walnut(seed = 7, repeat = [1, 1]) {
  const [c, ctx] = canvas(1024, 1024); const r = rng(seed);
  paintGrain(ctx, 0, 0, 1024, 1024, '#4a2f1c', r, { lines: 110 });
  return tex(c, { repeat });
}

export function parquet(seed = 3) {
  // Long walnut planks with staggered joints (2048 px = 2.4 m; 12 rows of 20 cm).
  const [c, ctx] = canvas(2048, 2048); const r = rng(seed);
  const tones = ['#4a2f1c', '#3f2817', '#53361f', '#382313', '#45301d'];
  const rows = 12, H = 2048 / rows;
  for (let row = 0; row < rows; row++) {
    let x = -r() * 900;
    while (x < 2048) {
      const L = 700 + r() * 900, t = tones[Math.floor(r() * tones.length)];
      ctx.save(); ctx.beginPath(); ctx.rect(x, row * H, L, H); ctx.clip();
      paintGrain(ctx, x, row * H, L, H, t, r, { lines: 14 });
      const g = ctx.createLinearGradient(0, row * H, 0, row * H + H);
      g.addColorStop(0, 'rgba(0,0,0,.25)'); g.addColorStop(.15, 'rgba(255,220,170,.04)'); g.addColorStop(.9, 'rgba(0,0,0,.05)'); g.addColorStop(1, 'rgba(0,0,0,.35)');
      ctx.fillStyle = g; ctx.fillRect(x, row * H, L, H);
      ctx.restore();
      ctx.fillStyle = 'rgba(6,3,1,.9)'; ctx.fillRect(x, row * H, 3, H);
      x += L;
    }
    ctx.fillStyle = 'rgba(6,3,1,.9)'; ctx.fillRect(0, row * H, 2048, 3);
  }
  const t = tex(c, { repeat: [4, 6] }); t.rotation = Math.PI / 2; return t;
}

export function stone(seed = 11, base = '#5c5446', repeat = [2, 2]) {
  const [c, ctx] = canvas(1024, 1024); const r = rng(seed);
  ctx.fillStyle = base; ctx.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 9000; i++) {
    const s = 1 + r() * 5, v = r();
    ctx.fillStyle = v < 0.5 ? `rgba(20,16,10,${r() * 0.12})` : `rgba(230,210,170,${r() * 0.07})`;
    ctx.beginPath(); ctx.arc(r() * 1024, r() * 1024, s, 0, 7); ctx.fill();
  }
  for (let i = 0; i < 40; i++) { // veins
    ctx.strokeStyle = `rgba(30,24,16,${0.05 + r() * 0.08})`; ctx.lineWidth = 0.5 + r() * 1.5;
    ctx.beginPath(); let x = r() * 1024, y = r() * 1024; ctx.moveTo(x, y);
    for (let k = 0; k < 12; k++) { x += (r() - 0.5) * 120; y += (r() - 0.3) * 80; ctx.lineTo(x, y); }
    ctx.stroke();
  }
  return tex(c, { repeat });
}

export function plaster(seed = 5) {
  const [c, ctx] = canvas(512, 512); const r = rng(seed);
  ctx.fillStyle = '#2b241c'; ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 5000; i++) {
    ctx.fillStyle = r() < .5 ? `rgba(0,0,0,${r() * .08})` : `rgba(255,235,200,${r() * .04})`;
    ctx.fillRect(r() * 512, r() * 512, 2 + r() * 8, 2 + r() * 8);
  }
  return tex(c, { repeat: [4, 2] });
}

export function leather(base = '#3b2214', seed = 9) {
  const [c, ctx] = canvas(512, 512); const r = rng(seed);
  ctx.fillStyle = base; ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 14000; i++) {
    ctx.fillStyle = r() < .5 ? `rgba(0,0,0,${r() * .18})` : `rgba(255,220,180,${r() * .05})`;
    ctx.fillRect(r() * 512, r() * 512, 1.5, 1.5);
  }
  return tex(c, { repeat: [2, 2] });
}

// A strip of book spines with gold bands; each instance samples a different column via offset.
export function spines(seed = 21) {
  const [c, ctx] = canvas(1024, 256); const r = rng(seed);
  const cols = ['#4a1a17', '#2b1810', '#141210', '#3d2a17', '#5a2a1c', '#1c2418', '#3a1512'];
  let x = 0;
  while (x < 1024) {
    const w = 16 + r() * 28, col = cols[Math.floor(r() * cols.length)];
    ctx.fillStyle = col; ctx.fillRect(x, 0, w, 256);
    const g = ctx.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, 'rgba(0,0,0,.45)'); g.addColorStop(.35, 'rgba(255,230,190,.10)'); g.addColorStop(1, 'rgba(0,0,0,.5)');
    ctx.fillStyle = g; ctx.fillRect(x, 0, w, 256);
    ctx.fillStyle = 'rgba(214,176,98,.85)';
    const bands = 1 + Math.floor(r() * 3);
    for (let b = 0; b < bands; b++) { const y = 30 + b * 18 + r() * 6; ctx.fillRect(x + 2, y, w - 4, 2); }
    if (r() < .6) { ctx.fillRect(x + w * .3, 120 + r() * 40, w * .4, 14); }
    ctx.fillRect(x + 2, 220, w - 4, 1.5);
    x += w;
  }
  return tex(c, { repeat: [1, 1] });
}

// Warm dusk sky seen through the window.
export function sky() {
  const [c, ctx] = canvas(256, 512);
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#3a2a1c'); g.addColorStop(.45, '#b98244'); g.addColorStop(.7, '#f2c27a'); g.addColorStop(1, '#ffe2a8');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 512);
  return tex(c);
}

// Soft radial falloff used by light shafts and glows.
export function glow() {
  const [c, ctx] = canvas(256, 256);
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.4, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
  return tex(c);
}

// Vertical fade for volumetric shafts (bright at the source, fading away).
export function shaft() {
  const [c, ctx] = canvas(64, 256);
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 256);
  const h = ctx.createLinearGradient(0, 0, 64, 0);
  h.addColorStop(0, 'rgba(0,0,0,1)'); h.addColorStop(.2, 'rgba(0,0,0,0)'); h.addColorStop(.8, 'rgba(0,0,0,0)'); h.addColorStop(1, 'rgba(0,0,0,1)');
  ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = h; ctx.fillRect(0, 0, 64, 256);
  return tex(c, { color: false });
}
