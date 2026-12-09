// Props: Meshy GLB when available (assets/models/manifest.json), otherwise built here in code.
import * as THREE from 'three';
import { GLTFLoader, MeshoptDecoder, RoundedBoxGeometry } from 'three';
import * as T from './textures.js';

// ---------- shared materials ----------
let M;
export function materials() {
  if (M) return M;
  const wood = T.walnut(7, [1, 1]);
  const woodV = T.walnut(13, [1, 1]); woodV.rotation = Math.PI / 2; woodV.center.set(.5, .5);
  M = {
    walnut: new THREE.MeshPhysicalMaterial({ map: wood, color: 0xc4a07c, roughness: .44, clearcoat: .4, clearcoatRoughness: .3, envMapIntensity: .6 }),
    walnutV: new THREE.MeshPhysicalMaterial({ map: woodV, color: 0xb08460, roughness: .5, clearcoat: .2, clearcoatRoughness: .4, envMapIntensity: .45 }),
    walnutDark: new THREE.MeshPhysicalMaterial({ map: wood, color: 0x9c8672, roughness: .5, clearcoat: .4, clearcoatRoughness: .35 }),
    brass: new THREE.MeshStandardMaterial({ color: 0xd2ab62, metalness: 1, roughness: .26 }),
    brassDull: new THREE.MeshStandardMaterial({ color: 0xa8854a, metalness: 1, roughness: .45 }),
    stone: new THREE.MeshStandardMaterial({ map: T.stone(11, '#6c6252', [1, 1]), roughness: .82 }),
    leather: new THREE.MeshPhysicalMaterial({ map: T.leather('#3d2315'), roughness: .5, clearcoat: .35, clearcoatRoughness: .5 }),
    leatherGreen: new THREE.MeshStandardMaterial({ map: T.leather('#1d3428', 4), roughness: .62 }),
    paper: new THREE.MeshStandardMaterial({ color: 0xb9ae98, roughness: .9 }),
    spines: new THREE.MeshStandardMaterial({ map: T.spines(), roughness: .6 }),
    shade: new THREE.MeshPhysicalMaterial({ color: 0x1f5c3d, emissive: 0x2c7a4f, emissiveIntensity: .35, roughness: .15, clearcoat: 1 }),
    bulb: new THREE.MeshBasicMaterial({ color: 0xfff1c8 }),
    black: new THREE.MeshStandardMaterial({ color: 0x0b0907, roughness: .7 }),
  };
  return M;
}

const shadow = (o) => { o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; };
const box = (w, h, d, mat, r = 0.012) => new THREE.Mesh(r ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d), mat);

// ---------- arch helpers ----------
// Arch outline: straight sides up to `spring`, semicircle of radius w/2 above.
export function archShape(w, spring, shape = new THREE.Shape(), cx = 0) {
  const r = w / 2;
  shape.moveTo(cx - r, 0); shape.lineTo(cx - r, spring);
  shape.absarc(cx, spring, r, Math.PI, 0, true);
  shape.lineTo(cx + r, 0); shape.lineTo(cx - r, 0);
  return shape;
}
function archPath(w, spring, cx = 0) {
  const p = new THREE.Path(); const r = w / 2;
  p.moveTo(cx - r, 0); p.lineTo(cx - r, spring); p.absarc(cx, spring, r, Math.PI, 0, true); p.lineTo(cx + r, 0); p.lineTo(cx - r, 0);
  return p;
}

// ---------- door ----------
// Opening 2.0 m wide, springs at 2.5 m, top at 3.5 m. Two leaves hinged at x = ±1, opening inward (−z).
export const DOOR = { w: 2.0, spring: 2.5 };
function leafShape(side) { // side −1 = left leaf (x −1…0), +1 = right (0…1), in hinge-local coords
  const r = DOOR.w / 2, s = new THREE.Shape();
  // build in world-ish coords then shift so the hinge is at x = 0
  const pts = [];
  pts.push([0, 0], [0, DOOR.spring]);
  for (let i = 0; i <= 24; i++) { // quarter arc from the hinge side up to the crown
    const a = Math.PI - (i / 24) * (Math.PI / 2);
    pts.push([r + Math.cos(a) * r, DOOR.spring + Math.sin(a) * r]);
  }
  pts.push([r, 0]);
  pts.forEach(([x, y], i) => { const X = side < 0 ? x : -x; i ? s.lineTo(X, y) : s.moveTo(X, y); });
  return s;
}
function buildLeaf(side) {
  const mat = materials();
  const g = new THREE.Group();
  const geo = new THREE.ExtrudeGeometry(leafShape(side), { depth: 0.07, bevelEnabled: true, bevelThickness: .008, bevelSize: .008, bevelSegments: 2, curveSegments: 24 });
  geo.translate(0, 0, -0.035);
  // UVs from ExtrudeGeometry are in metres; scale so the grain runs vertically
  const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * .45, uv.getY(i) * .3);
  g.add(new THREE.Mesh(geo, mat.walnutV));
  // raised panels on both faces
  const dir = side < 0 ? 1 : -1;
  const panels = [[.12, .78, .2, .9], [.12, .78, 1.22, .95]];
  for (const [x0, x1, y0, h] of panels) for (const z of [-.045, .045]) {
    const p = box(x1 - x0, h, .02, mat.walnut, .006);
    p.position.set(dir * (x0 + x1) / 2, y0 + h / 2, z); g.add(p);
    const frame = box(x1 - x0 + .05, h + .05, .012, mat.walnutDark, .004);
    frame.position.set(dir * (x0 + x1) / 2, y0 + h / 2, z * .92); g.add(frame);
  }
  // panel that follows the arch above the two rectangles
  const tp = new THREE.Shape(), R = DOOR.w / 2 - .14, cy = DOOR.spring + .05;
  tp.moveTo(.12, 2.28); tp.lineTo(.12, cy);
  const aEnd = Math.acos((.84 - DOOR.w / 2) / R);
  for (let i = 0; i <= 20; i++) { const a = Math.PI - (i / 20) * (Math.PI - aEnd); tp.lineTo(DOOR.w / 2 + Math.cos(a) * R, cy + Math.sin(a) * R); }
  tp.lineTo(.84, 2.28); tp.lineTo(.12, 2.28);
  for (const z of [-.045, .045]) {
    const tg = new THREE.ExtrudeGeometry(tp, { depth: .02, bevelEnabled: true, bevelThickness: .004, bevelSize: .006, bevelSegments: 1 });
    const u = tg.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * .45, u.getY(i) * .3);
    const m = new THREE.Mesh(tg, mat.walnut); m.scale.x = dir; m.position.z = z - .01; g.add(m);
  }
  // brass hardware: long pull handle near the meeting edge + three hinges
  for (const z of [-.06, .06]) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(.013, .013, .62, 16), mat.brass);
    bar.position.set(dir * .88, 1.25, z * 1.4); g.add(bar);
    for (const yy of [.98, 1.52]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, .07, 8), mat.brass);
      post.rotation.x = Math.PI / 2; post.position.set(dir * .88, yy, z * .9); g.add(post);
    }
  }
  for (const yy of [.35, 1.3, 2.25]) {
    const h = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, .16, 12), mat.brassDull);
    h.position.set(0, yy, -.04); g.add(h);
  }
  return shadow(g);
}

export function buildDoor() {
  const mat = materials();
  const g = new THREE.Group(); g.name = 'door';
  const left = buildLeaf(-1); left.position.set(-1, 0, 0);
  const right = buildLeaf(1); right.position.set(1, 0, 0);
  g.add(left, right);
  // stone architrave around the opening (proud of the wall on both sides)
  const outer = archShape(2.7, 2.5); outer.holes.push(archPath(2.02, 2.5));
  const fgeo = new THREE.ExtrudeGeometry(outer, { depth: .5, bevelEnabled: true, bevelThickness: .03, bevelSize: .03, bevelSegments: 3, curveSegments: 40 });
  fgeo.translate(0, 0, -.4);
  const frame = new THREE.Mesh(fgeo, mat.stone); frame.castShadow = frame.receiveShadow = true;
  g.add(frame);
  // keystone
  const key = box(.26, .34, .56, mat.stone, .02); key.position.set(0, 3.73, -.14); g.add(shadow(key));
  // threshold
  const sill = box(2.8, .06, .8, mat.stone, .01); sill.position.set(0, .03, -.15); sill.receiveShadow = true; g.add(sill);
  g.userData.leaves = [left, right];
  g.userData.setOpen = (a) => { // a: 0…1
    const ang = a * 1.92;
    left.rotation.y = ang; right.rotation.y = -ang * .98;
  };
  return g;
}

// ---------- bookshelf (estante) ----------
export function buildBookshelf() {
  const mat = materials();
  const g = new THREE.Group(); g.name = 'estante';
  const W = 4.4, H = 3.3, D = .42, shelves = 6;
  const back = box(W, H, .03, mat.walnutDark, 0); back.position.set(0, H / 2, -D / 2); g.add(back);
  for (const x of [-W / 2, -W / 6, W / 6, W / 2]) { const s = box(.06, H, D, mat.walnut, .006); s.position.set(x, H / 2, 0); g.add(s); }
  const top = box(W + .2, .1, D + .1, mat.walnut, .01); top.position.set(0, H + .05, .02); g.add(top);
  const base = box(W + .1, .16, D + .06, mat.walnutDark, .01); base.position.set(0, .08, .02); g.add(base);
  const shelfY = []; for (let i = 0; i < shelves; i++) shelfY.push(.16 + i * ((H - .2) / shelves));
  for (const y of shelfY) { const s = box(W, .035, D, mat.walnut, .004); s.position.set(0, y, 0); g.add(s); }
  // books: one instanced mesh, spine texture sampled per instance via a per-instance UV offset in color
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const count = 420; const books = new THREE.InstancedMesh(geo, mat.spines, count);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color();
  let n = 0, seed = 3; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const bays = [[-W / 2, -W / 6], [-W / 6, W / 6], [W / 6, W / 2]];
  for (const y of shelfY.slice(0, shelves)) for (const [x0, x1] of bays) {
    let x = x0 + .05;
    while (x < x1 - .08 && n < count) {
      if (r() < .05) { x += .12 + r() * .15; continue; } // gap
      const w = .025 + r() * .045, h = .26 + r() * .2, d = .24 + r() * .1;
      const lean = r() < .08 ? (r() - .5) * .25 : 0;
      q.setFromEuler(new THREE.Euler(0, 0, lean));
      m4.compose(new THREE.Vector3(x + w / 2, y + .02 + h / 2, -D / 2 + d / 2 + .03), q, new THREE.Vector3(w, h, d));
      books.setMatrixAt(n, m4);
      const t = .55 + r() * .5; col.setRGB(t, t * (.92 + r() * .08), t * (.85 + r() * .1));
      books.setColorAt(n, col);
      n++; x += w + .002;
    }
  }
  books.count = n; books.castShadow = books.receiveShadow = true;
  // vary which spines each book shows
  const uvs = geo.attributes.uv; for (let i = 0; i < uvs.count; i++) uvs.setX(i, uvs.getX(i) * .04);
  mat.spines.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_INSTANCING\n vMapUv.x += fract(instanceMatrix[3].x * 7.31 + instanceMatrix[3].y * 3.17);\n#endif');
  };
  g.add(books);
  // brass bookends + a small globe of gold on one shelf
  for (const [x, y] of [[-1.2, shelfY[2]], [1.05, shelfY[4]], [.2, shelfY[1]]]) {
    const b = box(.02, .18, .14, mat.brass, .004); b.position.set(x, y + .11, -.02); g.add(b);
  }
  // picture light above
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 1.6, 16), mat.brass);
  bar.rotation.z = Math.PI / 2; bar.position.set(0, H + .32, .28); g.add(bar);
  return shadow(g);
}

// ---------- filing cabinet (arquivo): four drawers = four steps ----------
export function buildCabinet() {
  const mat = materials();
  const g = new THREE.Group(); g.name = 'arquivo';
  const W = .9, H = 1.5, D = .62;
  const carcass = box(W, H, D, mat.walnut, .015); carcass.position.set(0, H / 2 + .08, 0); g.add(carcass);
  const plinth = box(W - .04, .08, D - .04, mat.black, 0); plinth.position.set(0, .04, 0); g.add(plinth);
  const topSlab = box(W + .06, .04, D + .06, mat.walnutDark, .01); topSlab.position.set(0, H + .1, 0); g.add(topSlab);
  const drawers = [];
  for (let i = 0; i < 4; i++) {
    const d = new THREE.Group();
    const front = box(W - .08, H / 4 - .05, .04, mat.walnutV, .01); d.add(front);
    const pull = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .22, 12), mat.brass); pull.rotation.z = Math.PI / 2; pull.position.set(0, -.04, .04); d.add(pull);
    const label = box(.16, .06, .01, mat.brass, .003); label.position.set(0, .07, .025); d.add(label);
    const card = box(.13, .04, .006, mat.paper, 0); card.position.set(0, .07, .031); d.add(card);
    // drawer body with files, seen when it slides out
    const body = box(W - .12, H / 4 - .09, D - .08, mat.walnutDark, 0); body.position.set(0, -.01, -(D - .08) / 2); d.add(body);
    for (let k = 0; k < 7; k++) { const f = box(W - .2, .16, .006, k % 2 ? mat.paper : mat.leatherGreen, 0); f.position.set(0, .03, -.08 - k * .06); d.add(f); }
    const y = .08 + H - (i + .5) * (H / 4);
    d.position.set(0, y, D / 2 + .005);
    d.userData.restZ = D / 2 + .005;
    g.add(d); drawers.push(d);
  }
  // a brass desk lamp-free: a stack of folders and a small plant pot on top
  const folders = box(.36, .08, .28, mat.leatherGreen, .01); folders.position.set(-.15, H + .16, 0); g.add(folders);
  g.userData.drawers = drawers;
  g.userData.setDrawers = (arr) => drawers.forEach((d, i) => { d.position.z = d.userData.restZ + arr[i] * .36; });
  return shadow(g);
}

// ---------- desk + chair + banker's lamp (mesa) ----------
export function buildDesk() {
  const mat = materials();
  const g = new THREE.Group(); g.name = 'mesa';
  const W = 2.1, D = 1.0, H = .78;
  const top = box(W, .05, D, mat.walnut, .015); top.position.set(0, H, 0); g.add(top);
  const inlay = box(W - .3, .006, D - .3, mat.leatherGreen, 0); inlay.position.set(0, H + .028, 0); g.add(inlay);
  for (const x of [-(W / 2 - .3), W / 2 - .3]) {
    const ped = box(.55, H - .06, D - .1, mat.walnut, .012); ped.position.set(x, (H - .06) / 2 + .02, 0); g.add(ped);
    for (let i = 0; i < 3; i++) {
      const pull = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, .12, 10), mat.brass);
      pull.rotation.z = Math.PI / 2; pull.position.set(x, .18 + i * .22, (D - .1) / 2 + .02); g.add(pull);
    }
  }
  const modesty = box(W - 1.2, .45, .03, mat.walnutDark, .005); modesty.position.set(0, H - .3, -D / 2 + .08); g.add(modesty);
  // papers, a fountain pen, a closed book
  const paper = box(.3, .004, .42, mat.paper, 0); paper.position.set(.15, H + .033, .12); paper.rotation.y = -.12; g.add(paper);
  const paper2 = box(.3, .004, .42, mat.paper, 0); paper2.position.set(.19, H + .037, .1); paper2.rotation.y = .05; g.add(paper2);
  const pen = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .15, 10), mat.black); pen.rotation.z = Math.PI / 2; pen.rotation.y = .5; pen.position.set(.45, H + .04, .18); g.add(pen);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(.0065, .0065, .03, 10), mat.brass); cap.rotation.z = Math.PI / 2; cap.rotation.y = .5; cap.position.set(.51, H + .04, .14); g.add(cap);
  const book = box(.24, .05, .32, mat.leather, .006); book.position.set(-.55, H + .05, .1); book.rotation.y = .25; g.add(book);
  // banker's lamp
  const lamp = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(.09, .11, .03, 32), mat.brass); base.position.y = .015; lamp.add(base);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .34, 12), mat.brass); stem.position.y = .19; lamp.add(stem);
  const shadeGeo = new THREE.CylinderGeometry(.06, .17, .14, 32, 1, true, 0, Math.PI); shadeGeo.rotateX(Math.PI / 2); shadeGeo.rotateZ(Math.PI / 2);
  const shadeMesh = new THREE.Mesh(new THREE.SphereGeometry(.16, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), mat.shade);
  shadeMesh.scale.set(1.5, .55, .7); shadeMesh.position.y = .36; lamp.add(shadeMesh);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(.03, 16, 8), mat.bulb); bulb.position.y = .33; lamp.add(bulb);
  lamp.position.set(-.62, H + .025, -.25); g.add(lamp);
  g.userData.lampPos = new THREE.Vector3(-.62, H + .33, -.25);
  // chair behind the desk
  const chair = new THREE.Group();
  const seat = box(.62, .12, .58, mat.leather, .05); seat.position.y = .5; chair.add(seat);
  const backr = box(.62, .85, .12, mat.leather, .05); backr.position.set(0, 1.0, -.26); backr.rotation.x = -.08; chair.add(backr);
  for (const s of [-1, 1]) {
    const arm = box(.08, .06, .5, mat.leather, .025); arm.position.set(s * .33, .74, -.02); chair.add(arm);
    const armPost = box(.05, .2, .05, mat.walnut, .01); armPost.position.set(s * .33, .62, .15); chair.add(armPost);
  }
  for (let i = 0; i < 12; i++) { // nailhead trim
    const n = new THREE.Mesh(new THREE.SphereGeometry(.008, 6, 4), mat.brass); n.position.set(-.27 + i * .049, .44, .29); chair.add(n);
  }
  const col = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .36, 12), mat.black); col.position.y = .26; chair.add(col);
  for (let i = 0; i < 5; i++) {
    const leg = box(.32, .03, .05, mat.black, .01); const a = i / 5 * Math.PI * 2;
    leg.position.set(Math.cos(a) * .16, .06, Math.sin(a) * .16); leg.rotation.y = -a; chair.add(leg);
  }
  chair.position.set(0, 0, -.85); chair.rotation.y = .12; g.add(chair);
  return shadow(g);
}

// ---------- GLB loading with fallback ----------
const builders = { door: buildDoor, estante: buildBookshelf, arquivo: buildCabinet, mesa: buildDesk };
let manifest;
async function getManifest() {
  if (manifest) return manifest;
  try { manifest = await (await fetch('assets/models/manifest.json')).json(); } catch { manifest = {}; }
  return manifest;
}

// Never rejects: a missing or broken model falls back to the procedural prop.
export async function loadProp(name) {
  const entry = (await getManifest())[name];
  if (entry) {
    try {
      const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
      const gltf = await loader.loadAsync('assets/models/' + entry.file);
      const root = gltf.scene; root.name = name;
      if (entry.scale) root.scale.setScalar(entry.scale);
      if (entry.rotateY) root.rotation.y = entry.rotateY;
      return shadow(root);
    } catch (e) { console.warn(`[oriel] modelo ${name} indisponível, usando versão em código`, e.message); }
  }
  return builders[name]();
}
