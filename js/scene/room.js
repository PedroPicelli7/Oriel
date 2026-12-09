// The office behind the door: shell, light, camera path, golden floor thread, picking.
import * as THREE from 'three';
import { EffectComposer, RenderPass, UnrealBloomPass, OutputPass, ShaderPass, RoomEnvironment, RectAreaLightUniformsLib } from 'three';
import * as T from './textures.js';
import { materials, loadProp, archShape } from './props.js';
import { smooth, clamp01 } from '../progress.js';

const ROOM = { w: 10, d: 14, h: 4.4 };
const WINDOW = { x: 1.6, w: 2.4, sill: .7, spring: 3.0 };

// Camera stops: 0 door (outside), 1 estante, 2 arquivo, 3 janela, 4 mesa. [position, target]
const STOPS = {
  wide: [
    [[0, 1.72, 8.4], [0, 1.9, 0]],
    [[-.2, 1.65, -3.0], [-4.9, 1.6, -5.7]],
    [[1.0, 1.5, -4.4], [4.6, 1.0, -6.9]],
    [[-1.6, 1.7, -6.6], [1.9, 2.25, -14]],
    [[-.4, 2.05, -7.6], [.1, .85, -11.2]],
  ],
  narrow: [ // portrait phones: step back and centre the object in the top half
    [[0, 1.9, 8.6], [0, 2.0, 0]],
    [[.6, 2.0, -3.2], [-4.9, 1.2, -5.2]],
    [[.4, 1.9, -4.6], [4.6, .6, -6.7]],
    [[-.4, 1.9, -7.0], [1.6, 1.6, -14]],
    [[-.2, 2.6, -7.2], [0, .3, -11]],
  ],
};

export async function createRoom(canvas, { quality = 'high', onReady } = {}) {
  const hi = quality === 'high';
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, hi ? 1.75 : 1));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  RectAreaLightUniformsLib.init();

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x060504);
  scene.fog = new THREE.FogExp2(0x0a0806, .035);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
  scene.environmentIntensity = .35;

  const camera = new THREE.PerspectiveCamera(42, 1, .05, 80);
  const mat = materials();

  // ---------- shell ----------
  const floorMat = new THREE.MeshPhysicalMaterial({ map: T.parquet(), roughness: .45, clearcoat: .45, clearcoatRoughness: .25, envMapIntensity: .4 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM.w, ROOM.d), floorMat);
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, -ROOM.d / 2); floor.receiveShadow = true; scene.add(floor);
  const outsideFloor = new THREE.Mesh(new THREE.PlaneGeometry(16, 10), new THREE.MeshStandardMaterial({ map: T.stone(31, '#3a342b', [4, 3]), roughness: .7, metalness: 0 }));
  outsideFloor.rotation.x = -Math.PI / 2; outsideFloor.position.set(0, 0, 5); outsideFloor.receiveShadow = true; scene.add(outsideFloor);

  const plasterMat = new THREE.MeshStandardMaterial({ map: T.plaster(), roughness: .95 });
  const outsideWallMat = new THREE.MeshStandardMaterial({ map: T.stone(41, '#2e2922', [3, 2]), roughness: .9 });
  const ceilingMat = new THREE.MeshStandardMaterial({ color: 0x1a1510, roughness: .9 });

  // front wall (with the door opening), thick so it reads from both sides
  const front = new THREE.Shape(); front.moveTo(-8, 0); front.lineTo(8, 0); front.lineTo(8, 7); front.lineTo(-8, 7); front.lineTo(-8, 0);
  const hole = new THREE.Path(); { const r = 1.01; hole.moveTo(-r, 0); hole.lineTo(-r, 2.5); hole.absarc(0, 2.5, r, Math.PI, 0, true); hole.lineTo(r, 0); }
  front.holes.push(hole);
  const frontGeo = new THREE.ExtrudeGeometry(front, { depth: .3, bevelEnabled: false, curveSegments: 40 });
  frontGeo.translate(0, 0, -.3);
  const frontWall = new THREE.Mesh(frontGeo, [outsideWallMat, plasterMat]);
  frontWall.castShadow = frontWall.receiveShadow = true; scene.add(frontWall);

  // back wall with the tall arched window (the "oriel")
  const back = new THREE.Shape(); back.moveTo(-ROOM.w / 2, 0); back.lineTo(ROOM.w / 2, 0); back.lineTo(ROOM.w / 2, ROOM.h); back.lineTo(-ROOM.w / 2, ROOM.h); back.lineTo(-ROOM.w / 2, 0);
  const win = new THREE.Path(); { const r = WINDOW.w / 2, x = WINDOW.x; win.moveTo(x - r, WINDOW.sill); win.lineTo(x - r, WINDOW.spring); win.absarc(x, WINDOW.spring, r, Math.PI, 0, true); win.lineTo(x + r, WINDOW.sill); }
  back.holes.push(win);
  const backGeo = new THREE.ExtrudeGeometry(back, { depth: .4, bevelEnabled: false, curveSegments: 40 });
  backGeo.translate(0, 0, -ROOM.d - .4);
  const backWall = new THREE.Mesh(backGeo, plasterMat); backWall.castShadow = backWall.receiveShadow = true; scene.add(backWall);

  for (const s of [-1, 1]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(.3, ROOM.h, ROOM.d), plasterMat);
    wall.position.set(s * (ROOM.w / 2 + .15), ROOM.h / 2, -ROOM.d / 2); wall.receiveShadow = wall.castShadow = true; scene.add(wall);
    // walnut wainscot with panels
    const wain = new THREE.Mesh(new THREE.BoxGeometry(.04, 1.1, ROOM.d), mat.walnutDark);
    wain.position.set(s * (ROOM.w / 2 - .02), .55, -ROOM.d / 2); wain.receiveShadow = true; scene.add(wain);
    for (let z = -.9; z > -ROOM.d + .5; z -= 1.15) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(.03, .7, .9), mat.walnut);
      p.position.set(s * (ROOM.w / 2 - .05), .55, z - .45); p.receiveShadow = true; scene.add(p);
    }
    const rail = new THREE.Mesh(new THREE.BoxGeometry(.07, .05, ROOM.d), mat.walnut); rail.position.set(s * (ROOM.w / 2 - .04), 1.12, -ROOM.d / 2); scene.add(rail);
    const crown = new THREE.Mesh(new THREE.BoxGeometry(.12, .14, ROOM.d), mat.walnutDark); crown.position.set(s * (ROOM.w / 2 - .06), ROOM.h - .07, -ROOM.d / 2); scene.add(crown);
  }
  const backWain = new THREE.Mesh(new THREE.BoxGeometry(ROOM.w, .7, .04), mat.walnutDark); backWain.position.set(0, .35, -ROOM.d + .02); scene.add(backWain);

  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(ROOM.w, ROOM.d), ceilingMat);
  ceiling.rotation.x = Math.PI / 2; ceiling.position.set(0, ROOM.h, -ROOM.d / 2); scene.add(ceiling);
  for (let z = -1.75; z > -ROOM.d; z -= 1.75) { const b = new THREE.Mesh(new THREE.BoxGeometry(ROOM.w, .22, .18), mat.walnutDark); b.position.set(0, ROOM.h - .11, z); b.castShadow = true; scene.add(b); }
  for (const x of [-2.5, 0, 2.5]) { const b = new THREE.Mesh(new THREE.BoxGeometry(.16, .18, ROOM.d - .7), mat.walnutDark); b.position.set(x, ROOM.h - .09, -ROOM.d / 2); scene.add(b); }

  // window: mullions, sill, glass with dusk sky beyond
  const wg = new THREE.Group(); wg.name = 'janela';
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(WINDOW.w + .4, WINDOW.spring + WINDOW.w / 2 + .2), new THREE.MeshBasicMaterial({ map: T.sky(), toneMapped: false, fog: false }));
  sky.position.set(WINDOW.x, (WINDOW.sill + WINDOW.spring + WINDOW.w / 2) / 2 + .1, -ROOM.d - .6); wg.add(sky);
  const mull = (w, h, x, y) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, .08), mat.walnutDark); m.position.set(x, y, -ROOM.d - .2); m.castShadow = true; wg.add(m); };
  mull(.06, WINDOW.spring - WINDOW.sill + WINDOW.w / 2, WINDOW.x, (WINDOW.sill + WINDOW.spring + WINDOW.w / 2) / 2);
  for (const dx of [-.6, .6]) mull(.04, WINDOW.spring - WINDOW.sill, WINDOW.x + dx, (WINDOW.sill + WINDOW.spring) / 2);
  for (const y of [1.45, 2.2, WINDOW.spring]) mull(WINDOW.w, .04, WINDOW.x, y);
  const arcM = new THREE.Mesh(new THREE.TorusGeometry(WINDOW.w / 2 - .03, .03, 8, 48, Math.PI), mat.walnutDark); arcM.position.set(WINDOW.x, WINDOW.spring, -ROOM.d - .2); arcM.castShadow = true; wg.add(arcM);
  const arcI = new THREE.Mesh(new THREE.TorusGeometry(.6, .02, 8, 48, Math.PI), mat.walnutDark); arcI.position.set(WINDOW.x, WINDOW.spring, -ROOM.d - .2); wg.add(arcI);
  const sill = new THREE.Mesh(new THREE.BoxGeometry(WINDOW.w + .4, .06, .5), mat.stone); sill.position.set(WINDOW.x, WINDOW.sill - .03, -ROOM.d + .1); sill.receiveShadow = true; wg.add(sill);
  scene.add(wg);

  // ---------- lights ----------
  scene.add(new THREE.HemisphereLight(0x3a2c1c, 0x080604, .35));
  // low sun through the window: casts mullion shadows across the floor
  const sun = new THREE.DirectionalLight(0xffc27a, 7);
  sun.position.set(WINDOW.x + 2.2, 6.2, -ROOM.d - 6); sun.target.position.set(-.8, 0, -7.5);
  sun.castShadow = true; sun.shadow.mapSize.setScalar(hi ? 2048 : 1024);
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 11, bottom: -11, near: 1, far: 40 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .02;
  scene.add(sun, sun.target);
  const winArea = new THREE.RectAreaLight(0xffcf8a, 7, WINDOW.w, 3.4); winArea.position.set(WINDOW.x, 2.4, -ROOM.d + .05); winArea.lookAt(WINDOW.x, 2.2, 0); scene.add(winArea);
  // picture light over the bookshelf
  const shelfSpot = new THREE.SpotLight(0xffd59a, 45, 8, .75, .6, 1.4); shelfSpot.position.set(-4.3, 3.9, -5.3); shelfSpot.target.position.set(-4.9, 1.4, -5.3);
  shelfSpot.castShadow = hi; shelfSpot.shadow.mapSize.setScalar(1024); scene.add(shelfSpot, shelfSpot.target);
  // ceiling spot on the cabinet
  const cabSpot = new THREE.SpotLight(0xffd59a, 18, 7, .5, .7, 1.6); cabSpot.position.set(3.6, 4.2, -6.2); cabSpot.target.position.set(4.6, .8, -6.8); scene.add(cabSpot, cabSpot.target);
  // the light that spills out when the door opens
  const spill = new THREE.SpotLight(0xffd08a, 0, 14, .55, .55, 1.3); spill.position.set(0, 2.4, -3.2); spill.target.position.set(0, 0, 4);
  spill.castShadow = hi; spill.shadow.mapSize.setScalar(1024); spill.shadow.bias = -.0005; scene.add(spill, spill.target);
  // a soft key outside, from above the door, so the closed door reads
  const doorKey = new THREE.SpotLight(0xffe2b5, 30, 12, .42, .7, 1.4); doorKey.position.set(.6, 6.2, 4.2); doorKey.target.position.set(0, 1.6, 0);
  doorKey.castShadow = hi; doorKey.shadow.mapSize.setScalar(1024); scene.add(doorKey, doorKey.target);
  const lampLight = new THREE.PointLight(0xffc979, 1.1, 4.5, 1.6); scene.add(lampLight);

  // ---------- props ----------
  const [door, estante, arquivo, mesa] = await Promise.all(['door', 'estante', 'arquivo', 'mesa'].map(loadProp));
  scene.add(door);
  estante.position.set(-ROOM.w / 2 + .22, 0, -5.4); estante.rotation.y = Math.PI / 2; scene.add(estante);
  arquivo.position.set(ROOM.w / 2 - .36, 0, -6.9); arquivo.rotation.y = -Math.PI / 2; scene.add(arquivo);
  mesa.position.set(.1, 0, -11.2); scene.add(mesa);
  if (mesa.userData.lampPos) lampLight.position.copy(mesa.userData.lampPos).add(mesa.position).add(new THREE.Vector3(0, -.05, .08));
  else lampLight.position.set(-.5, 1.1, -11.4);
  // a rug under the desk
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2.6), new THREE.MeshStandardMaterial({ map: T.leather('#3a1c14', 17), roughness: 1, color: 0xb07a60 }));
  rug.rotation.x = -Math.PI / 2; rug.position.set(.1, .004, -10.9); rug.receiveShadow = true; scene.add(rug);

  // ---------- volumetric light: shafts + dust ----------
  const shaftTex = T.shaft();
  const shaftMat = (o) => new THREE.MeshBasicMaterial({ color: 0xffd8a0, map: shaftTex, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const doorShaftMat = shaftMat(0);
  const doorShaft = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 7), doorShaftMat);
  doorShaft.position.set(0, 1.0, 2.6); doorShaft.rotation.set(-1.2, 0, 0); scene.add(doorShaft);

  const dustN = hi ? 900 : 300, dpos = new Float32Array(dustN * 3);
  for (let i = 0; i < dustN; i++) { dpos[i * 3] = (Math.random() - .5) * 7; dpos[i * 3 + 1] = Math.random() * 3.8; dpos[i * 3 + 2] = -1 - Math.random() * 12.5; }
  const dustGeo = new THREE.BufferGeometry(); dustGeo.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xffe0b0, size: .012, map: T.glow(), transparent: true, opacity: .55, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(dust);

  // crack of light between the closed leaves
  const crackMat = new THREE.MeshBasicMaterial({ color: 0xffe3a8, transparent: true, opacity: 1, toneMapped: false });
  const crack = new THREE.Mesh(new THREE.PlaneGeometry(.012, 3.45), crackMat); crack.position.set(0, 1.74, .045); scene.add(crack);
  const under = new THREE.Mesh(new THREE.PlaneGeometry(1.96, .014), crackMat); under.position.set(0, .066, .05); scene.add(under);

  // ---------- golden thread inlaid in the floor ----------
  const goldMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xe9cd8c).multiplyScalar(2.6), toneMapped: false });
  const y = .008;
  const legs = [
    [[0, y, 2.2], [0, y, .2], [0, y, -1.0]],                                 // through the door (opened by the door itself)
    [[0, y, -1.0], [-1.2, y, -2.8], [-3.2, y, -4.6], [-4.55, y, -5.4]],      // → estante
    [[-4.55, y, -5.4], [-2.6, y, -6.0], [1.4, y, -6.2], [4.1, y, -6.9]],     // → arquivo
    [[4.1, y, -6.9], [3.4, y, -8.6], [2.2, y, -12.0], [WINDOW.x, y, -13.55]],// → janela
    [[WINDOW.x, y, -13.55], [2.0, y, -12.2], [1.6, y, -10.3], [.9, y, -10.2]],// → mesa
  ];
  const RAD = 8;
  const curves = legs.map((pts) => new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal'));
  const threads = curves.map((curve) => {
    const segs = Math.max(30, Math.round(curve.getLength() * 18));
    const geo = new THREE.TubeGeometry(curve, segs, .012, RAD, false);
    geo.scale(1, .35, 1);
    const m = new THREE.Mesh(geo, goldMat); m.userData.segs = segs; geo.setDrawRange(0, 0); scene.add(m);
    return m;
  });
  const nodeGeo = new THREE.SphereGeometry(.045, 20, 12);
  const nodes = legs.slice(1).map((pts) => { const n = new THREE.Mesh(nodeGeo, goldMat); n.position.set(...pts[pts.length - 1]); n.position.y = .02; n.scale.setScalar(0); scene.add(n); return n; });
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow(), color: 0xffd890, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .8 }));
  halo.scale.setScalar(.5); scene.add(halo);
  const setThread = (m, f) => { f = clamp01(f); m.geometry.setDrawRange(0, Math.round(f * m.userData.segs) * RAD * 6); };

  // ---------- post ----------
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .38, .55, .95);
  composer.addPass(bloom); bloom.enabled = hi;
  const grain = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uVig: { value: .9 } },
    vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D tDiffuse;uniform float uTime;uniform float uVig;varying vec2 vUv;
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      void main(){vec4 c=texture2D(tDiffuse,vUv);vec2 q=vUv-.5;float v=smoothstep(.85,.2,length(q*vec2(1.,.9)));
      c.rgb*=mix(1.,v,uVig);c.rgb+=(h(vUv*vec2(1920.,1080.)+uTime)-.5)*.035;gl_FragColor=c;}`,
  });
  composer.addPass(grain);
  composer.addPass(new OutputPass());

  // ---------- state ----------
  let progress = 0, doorAmt = 0, narrow = false, w = 1, h = 1;
  const mouse = new THREE.Vector2(), mouseS = new THREE.Vector2();
  const pos = new THREE.Vector3(), tgt = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  let hovered = null, drawers = [0, 0, 0, 0];

  function resize() {
    const nw = canvas.clientWidth || innerWidth, nh = canvas.clientHeight || innerHeight;
    if (nw === w && Math.abs(nh - h) < 120 && w > 1) return; // mobile toolbar show/hide: keep buffers
    w = nw; h = nh;
    narrow = w / h < .85;
    renderer.setSize(w, h, false); composer.setSize(w, h);
    bloom.resolution.set(w / 2, h / 2);
    camera.aspect = w / h; camera.fov = narrow ? 58 : 42; camera.updateProjectionMatrix();
  }
  resize();

  function cameraAt(p) {
    const stops = STOPS[narrow ? 'narrow' : 'wide'];
    const i = Math.min(3, Math.floor(p)), f = smooth(clamp01(p - i));
    a.fromArray(stops[i][0]); b.fromArray(stops[i + 1][0]); pos.lerpVectors(a, b, f);
    if (i === 0) { pos.x += Math.sin(f * Math.PI) * .25; pos.y += Math.sin(f * Math.PI) * .05; } // pass cleanly through the doorway
    a.fromArray(stops[i][1]); b.fromArray(stops[i + 1][1]); tgt.lerpVectors(a, b, f);
  }

  const clock = { last: performance.now(), elapsedTime: 0, getDelta() { const n = performance.now(), d = (n - this.last) / 1000; this.last = n; this.elapsedTime += d; return d; } };
  let raf = 0, firstFrame = true, reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let lastKey = '', idleSince = 0, skip = 0;
  function frame() {
    raf = requestAnimationFrame(frame);
    // when nothing moves, render at a third of the rate (dust still drifts)
    const key = progress.toFixed(3) + doorAmt.toFixed(3) + mouse.x.toFixed(2) + mouse.y.toFixed(2) + hovered;
    const now = performance.now();
    if (key !== lastKey) { lastKey = key; idleSince = now; }
    if (now - idleSince > 1500 && (skip = (skip + 1) % 3)) return;
    const dt = Math.min(clock.getDelta(), .05), t = clock.elapsedTime;
    mouseS.lerp(mouse, reduced ? 1 : 1 - Math.pow(.02, dt));
    const p = reduced ? Math.round(progress) : progress;
    cameraAt(p);
    camera.position.copy(pos);
    if (!reduced) { camera.position.x += mouseS.x * .12; camera.position.y += mouseS.y * .06; }
    camera.lookAt(tgt);

    door.userData.setOpen?.(doorAmt);
    crackMat.opacity = 1 - smooth(clamp01(doorAmt * 3));
    spill.intensity = 40 * smooth(doorAmt);
    doorShaftMat.opacity = .09 * smooth(doorAmt) * (1 - clamp01(p * 1.5));
    doorKey.intensity = 30 * (1 - .6 * smooth(doorAmt));

    // thread: leg 0 follows the door, the rest follow scroll
    setThread(threads[0], doorAmt * 1.2 - .1);
    for (let i = 1; i < threads.length; i++) setThread(threads[i], (p - (i - 1)) * 1.08);
    nodes.forEach((n, i) => { const on = clamp01((p - i) * 4 - 3); n.scale.setScalar(.2 + on * .8 + (on ? Math.sin(t * 2.4 + i) * .08 : 0)); });
    // halo rides the tip of the thread
    const leg = p <= 0 ? 0 : Math.min(4, Math.ceil(p)); const lf = leg === 0 ? clamp01(doorAmt * 1.2 - .1) : clamp01((p - (leg - 1)) * 1.08);
    const tip = curves[leg].getPoint(lf, a);
    halo.position.set(tip.x, .03, tip.z); halo.material.opacity = (leg === 0 ? doorAmt : 1) * (.6 + Math.sin(t * 3) * .15);

    // drawers open one by one as the visitor reads the four steps (p 1.55 → 2.45)
    drawers = [0, 1, 2, 3].map((k) => smooth(clamp01((p - 1.55 - k * .22) * 5)) * (1 - smooth(clamp01((p - 2.6) * 3))));
    arquivo.userData.setDrawers?.(drawers);

    // dust drifts in the window light
    const arr = dustGeo.attributes.position.array;
    for (let i = 0; i < dustN; i++) { arr[i * 3 + 1] += Math.sin(t * .3 + i) * .0006; arr[i * 3] += Math.cos(t * .2 + i * .7) * .0004; }
    dustGeo.attributes.position.needsUpdate = true;

    lampLight.intensity = 1.1 + Math.sin(t * 7) * .02;
    shelfSpot.intensity = 45 + (hovered === 'estante' ? 14 : 0);
    cabSpot.intensity = 18 + (hovered === 'arquivo' ? 14 : 0);
    winArea.intensity = 7 + (hovered === 'janela' ? 4 : 0);
    grain.uniforms.uTime.value = t * 60 % 1000;
    composer.render(dt);
    if (firstFrame) { firstFrame = false; onReady?.(); }
  }
  frame();
  let rt = 0; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(resize, 150); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) cancelAnimationFrame(raf); else { clock.getDelta(); frame(); } });

  // ---------- picking ----------
  const ray = new THREE.Raycaster(); const ndc = new THREE.Vector2();
  const pickables = { estante, arquivo, janela: wg, mesa };
  function pick(x, y) {
    ndc.set((x / w) * 2 - 1, -(y / h) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects(Object.values(pickables), true);
    if (!hits.length || hits[0].distance > 9) return null;
    let o = hits[0].object; while (o && !Object.values(pickables).includes(o)) o = o.parent;
    return o ? Object.keys(pickables).find((k) => pickables[k] === o) : null;
  }

  return {
    setProgress(p) { progress = Math.max(0, Math.min(4, p)); },
    openDoor(t) { doorAmt = clamp01(t); },
    setPointer(x, y) { mouse.set((x / w) * 2 - 1, -(y / h) * 2 + 1); },
    setHover(name) { hovered = name; },
    pick,
    drawers: () => drawers,
    setReduced(v) { reduced = v; },
    renderer, scene, camera,
  };
}
