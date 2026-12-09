// Boot: door, scroll → progress, 3D scene (or posters), thread, panels, form.
import { progressFromScroll, stationFromProgress } from './progress.js';
import { bindDoor } from './door.js';
import { createThread } from './thread.js';
import { bindPanels } from './panels.js';
import { bindForm } from './form.js';

const $ = (s, r = document) => r.querySelector(s);
const reducedMQ = matchMedia('(prefers-reduced-motion: reduce)');
const reduced = reducedMQ.matches || new URLSearchParams(location.search).has('reduced');
const stationIds = ['atuacao', 'metodo', 'escritorio', 'contato'];
const stations = stationIds.map((id) => document.getElementById(id));
const doorSection = $('#porta');
const deepLink = (() => { try { const id = decodeURIComponent(location.hash.slice(1)); return id && id !== 'porta' ? document.getElementById(id) : null; } catch { return null; } })();
const names = ['porta', 'estante', 'arquivo', 'janela', 'mesa'];
const labels = { estante: 'A estante: áreas de atuação', arquivo: 'O arquivo: como trabalhamos', janela: 'A janela: o escritório', mesa: 'A mesa: agendar conversa' };

const stage = $('.stage');
const poster = $('#poster');
let room = null;
const panels = bindPanels();
bindForm($('#form'));

// ---------- door ----------
const door = bindDoor({ button: $('#abrir'), reduced, startOpen: !!deepLink, onChange: () => tick() });
if (reduced) document.body.classList.add('reduced');
if (deepLink) requestAnimationFrame(() => deepLink.scrollIntoView());

// ---------- scroll → progress ----------
let anchors = [];
function measure() {
  const y = scrollY;
  const centre = (el) => { const r = el.getBoundingClientRect(); return r.top + y + r.height / 2; };
  anchors = [innerHeight / 2, ...stations.map((s) => centre(s.querySelector('.card')))];
  // the desk stop is reached when its card's top third is in view, not its centre (the card is long)
  const desk = stations[3].querySelector('.card').getBoundingClientRect();
  anchors[4] = Math.min(anchors[4], desk.top + y + innerHeight * .35);
}
const thread = createThread($('#thread'), stations);
const nav = $('#nav');
const steps = [...document.querySelectorAll('.steps li')];
const navLinks = [...document.querySelectorAll('.nav-links a')];
let lastStation = -1, posterStation = -1;

function tick() {
  const p = progressFromScroll(scrollY + innerHeight / 2, anchors);
  const st = stationFromProgress(p);
  if (room) { room.setProgress(p); room.openDoor(door.amount()); }
  thread.update();
  nav.classList.toggle('solid', scrollY > innerHeight * .6);
  if (st !== lastStation) {
    lastStation = st;
    document.body.dataset.side = st === 0 ? '' : st === 4 ? 'full' : stations[st - 1].dataset.side === 'right' ? 'right' : 'left';
    const navFor = ['', '#atuacao', '#metodo', '#escritorio', '#duvidas'][st];
    navLinks.forEach((a) => (a.hash === navFor ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current')));
  }
  // steps light up with the drawers (or by scroll position when there is no 3D)
  const dr = room ? room.drawers() : [0, 1, 2, 3].map((k) => (p - 1.5 - k * .22 > 0 ? 1 : 0));
  steps.forEach((li, k) => li.classList.toggle('on', dr[k] > .5 || p > 2.6 || reduced));
  const posterKey = st === 0 && door.state !== 'closed' ? 'porta-aberta' : names[st];
  if (!room && posterKey !== posterStation && stage.classList.contains('posters')) { posterStation = posterKey; poster.src = `assets/posters/${posterKey}.webp`; }
}
let pending = false;
const schedule = () => { if (!pending) { pending = true; requestAnimationFrame(() => { pending = false; tick(); }); } };
addEventListener('scroll', schedule, { passive: true });
addEventListener('resize', () => { measure(); schedule(); });
new ResizeObserver(() => { measure(); schedule(); }).observe(document.body);
measure(); tick();
// keep the door animation running while it opens
(function doorLoop() { if (door.state === 'opening') tick(); requestAnimationFrame(doorLoop); })();

// ---------- 3D ----------
function webglOK() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2')); } catch { return false; }
}
const params = new URLSearchParams(location.search);
const lowPower = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4 || innerWidth < 760;
if (webglOK() && !params.has('nogl')) {
  import('./scene/room.js').then(({ createRoom }) => createRoom($('#gl'), {
    quality: params.get('q') || (lowPower ? 'low' : 'high'),
    onReady: () => stage.classList.add('live'),
  })).then((r) => {
    room = r; room.setReduced(reduced); tick();
    bindPicking();
  }).catch((e) => { console.warn('[oriel] 3D indisponível, usando imagens', e); usePosters(); });
} else usePosters();

function usePosters() { stage.classList.add('posters'); posterStation = -1; tick(); }

// ---------- objects you can click in the room ----------
function bindPicking() {
  const tip = document.createElement('div'); tip.className = 'tip'; tip.setAttribute('aria-hidden', 'true'); document.body.append(tip);
  let hover = null, queued = null;
  const blocked = (t) => t.closest('.card, .nav, dialog, a, button, input, select, textarea, label, .door-actions, .door-after, .foot');
  addEventListener('pointermove', (e) => {
    room.setPointer(e.clientX, e.clientY);
    if (e.pointerType !== 'mouse') return;
    queued = e; requestAnimationFrame(() => {
      if (!queued) return; const ev = queued; queued = null;
      const name = door.state === 'open' && !blocked(ev.target) ? room.pick(ev.clientX, ev.clientY) : null;
      if (name !== hover) { hover = name; room.setHover(name); document.body.style.cursor = name ? 'pointer' : ''; tip.textContent = name ? labels[name] : ''; tip.classList.toggle('on', !!name); }
      if (name) tip.style.transform = `translate(${ev.clientX + 16}px, ${ev.clientY + 14}px)`;
    });
  }, { passive: true });
  addEventListener('click', (e) => {
    if (door.state !== 'open' || blocked(e.target)) return;
    const name = room.pick(e.clientX, e.clientY);
    if (name) panels.open(name);
  });
}

// For posters/screens: window.__oriel.go(p) jumps the scene to a progress value.
window.__oriel = { go: (p, d = 1) => { room?.setProgress(p); room?.openDoor(d); }, get ready() { return !!room; }, get room() { return room; }, door, thread };
