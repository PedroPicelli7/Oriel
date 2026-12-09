// 2D golden thread: one SVG path that snakes from the door to each station title,
// drawn as the page scrolls, with a node that lights when the reader reaches it.
const NS = 'http://www.w3.org/2000/svg';

export function createThread(svg, stationEls) {
  const base = svg.querySelector('.thread-base');
  const gold = svg.querySelector('.thread-gold');
  const nodesG = svg.querySelector('.thread-nodes');
  let nodes = [], len = 0, samples = [];

  function relayout() {
    if (getComputedStyle(svg).display === 'none') { len = 0; return; }
    const host = svg.parentElement.getBoundingClientRect();
    const top = host.top + scrollY;
    svg.setAttribute('width', host.width); svg.setAttribute('height', svg.parentElement.scrollHeight);
    const door = document.querySelector('.door-after');
    const db = door.getBoundingClientRect();
    const pts = [[db.left + db.width / 2 - host.left, db.bottom + scrollY - top + 8]];
    stationEls.forEach((el) => {
      const n = el.querySelector('.kicker .node').getBoundingClientRect();
      pts.push([n.left + n.width / 2 - host.left, n.top + n.height / 2 + scrollY - top]);
    });
    let d = `M${pts[0][0]},${pts[0][1]}`;
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
      const midY = y0 + (y1 - y0) * .5, r = Math.min(60, Math.abs(x1 - x0) / 2, (y1 - y0) / 4);
      const dir = Math.sign(x1 - x0) || 1;
      if (Math.abs(x1 - x0) < 2) { d += ` L${x1},${y1}`; continue; }
      d += ` L${x0},${midY - r} Q${x0},${midY} ${x0 + dir * r},${midY} L${x1 - dir * r},${midY} Q${x1},${midY} ${x1},${midY + r} L${x1},${y1}`;
    }
    base.setAttribute('d', d); gold.setAttribute('d', d);
    len = gold.getTotalLength();
    gold.style.strokeDasharray = `${len} ${len}`;
    samples = []; for (let s = 0; s <= len; s += 6) samples.push([s, gold.getPointAtLength(s).y]);
    nodesG.replaceChildren();
    nodes = pts.slice(1).map(([x, y]) => { const c = document.createElementNS(NS, 'circle'); c.setAttribute('cx', x); c.setAttribute('cy', y); c.setAttribute('r', 6); nodesG.append(c); return { c, y }; });
    update();
  }

  function update() {
    if (!len) return;
    const host = svg.parentElement.getBoundingClientRect();
    const reach = innerHeight * .62 - host.top; // how far down the page the reader has got
    let drawn = 0;
    if (document.body.classList.contains('reduced')) drawn = len;
    else for (const [s, y] of samples) { if (y <= reach) drawn = s; else break; }
    gold.style.strokeDashoffset = len - drawn;
    nodes.forEach(({ c, y }) => c.classList.toggle('lit', y <= reach));
  }

  new ResizeObserver(() => relayout()).observe(document.body);
  relayout();
  return { update, relayout, litCount: () => nodes.filter((n) => n.c.classList.contains('lit')).length };
}
