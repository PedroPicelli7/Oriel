// Door intro: closed → opening → open. Pure state; the DOM wiring lives in bindDoor().
import { smooth, clamp01 } from './progress.js';

const realClock = { now: () => performance.now(), later: (fn, ms) => setTimeout(fn, ms) };

export function createDoorState({ duration = 2400, clock = realClock, initial = 'closed', onChange = () => {} } = {}) {
  let state = initial, t0 = 0;
  return {
    get state() { return state; },
    open() {
      if (state !== 'closed') return;
      state = 'opening'; t0 = clock.now(); onChange(state);
      clock.later(() => { state = 'open'; onChange(state); }, duration);
    },
    // 0 (shut) … 1 (fully open), eased
    amount() {
      if (state === 'closed') return 0;
      if (state === 'open') return 1;
      return smooth(clamp01((clock.now() - t0) / duration));
    },
  };
}

// Wires the state to the page: any intent to move forward opens the door.
export function bindDoor({ button, reduced, startOpen, onChange }) {
  const body = document.body;
  const door = createDoorState({
    duration: reduced ? 600 : 2400,
    initial: startOpen ? 'open' : 'closed',
    onChange(s) {
      body.classList.toggle('is-closed', s === 'closed');
      body.classList.toggle('is-opening', s === 'opening');
      body.classList.toggle('is-open', s === 'open');
      if (s !== 'closed') detach();
      onChange?.(s);
    },
  });
  if (startOpen) { body.classList.remove('is-closed'); body.classList.add('is-open'); }

  const open = (e) => { if (door.state === 'closed') { e?.preventDefault?.(); door.open(); } };
  const onKey = (e) => {
    if (['ArrowDown', 'PageDown', ' ', 'End'].includes(e.key) && e.target === document.body) open(e);
  };
  let touchY = null;
  const onTouchStart = (e) => { touchY = e.touches[0].clientY; };
  const onTouchMove = (e) => { if (touchY !== null && touchY - e.touches[0].clientY > 12) open(e); };
  const onWheel = (e) => { if (e.deltaY > 0) open(e); };
  const onScroll = () => { if (window.scrollY > 4) open(); };

  const opts = { passive: false };
  button.addEventListener('click', () => open());
  document.querySelector('#porta')?.addEventListener('click', (e) => { if (!e.target.closest('a,button')) open(); });
  window.addEventListener('wheel', onWheel, opts);
  window.addEventListener('touchstart', onTouchStart, { passive: true });
  window.addEventListener('touchmove', onTouchMove, opts);
  window.addEventListener('keydown', onKey);
  window.addEventListener('scroll', onScroll, { passive: true });
  function detach() {
    window.removeEventListener('wheel', onWheel, opts);
    window.removeEventListener('touchmove', onTouchMove, opts);
    window.removeEventListener('touchstart', onTouchStart);
    window.removeEventListener('keydown', onKey);
    window.removeEventListener('scroll', onScroll);
  }
  if (startOpen) detach();
  return door;
}
