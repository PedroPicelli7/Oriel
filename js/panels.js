// Detail panels and the mobile menu, both native <dialog> (focus trap + Esc for free).
export function bindPanels() {
  let last = null;
  const open = (dlg, from) => { if (!dlg || dlg.open) return; last = from || document.activeElement; dlg.showModal(); };
  document.querySelectorAll('dialog').forEach((dlg) => {
    dlg.addEventListener('click', (e) => {
      if (e.target.closest('[data-close]')) dlg.close();
      else if (e.target === dlg) { const r = dlg.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dlg.close(); }
    });
    dlg.addEventListener('close', () => { last?.focus?.({ preventScroll: true }); last = null; });
  });
  document.querySelectorAll('[data-panel]').forEach((b) => b.addEventListener('click', () => open(document.getElementById('panel-' + b.dataset.panel), b)));
  const menu = document.getElementById('menu');
  document.querySelector('[data-open-menu]').addEventListener('click', (e) => open(menu, e.currentTarget));
  menu.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => menu.close()));
  return { open: (name, from) => open(document.getElementById('panel-' + name), from) };
}
