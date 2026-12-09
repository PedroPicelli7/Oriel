# Oriel — Porta e Fio de Ouro · Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the current one-file site with the "door + golden thread" experience: a realistic arched door that opens on click/scroll completing a conditional phrase, then a scroll-guided camera through a law office where a golden thread stops at four objects, each revealing real content.

**Architecture:** Static site, no build step. Content lives in semantic HTML (readable without JS). ES modules add: door intro state machine, a Three.js scene (room shell in code + Meshy GLB models, procedural fallback per object), a scroll→station mapper shared by camera and the 2D SVG thread, click panels, and the contact form. Pure logic lives in small modules tested with `node --test`; UI behaviour is verified with Playwright scripts against `python3 -m http.server`.

**Tech Stack:** HTML/CSS/JS modules, Three.js 0.187 vendored from npm into `vendor/` (CDNs are blocked here and Pages needs no build), GLTFLoader + MeshoptDecoder, Meshy CLI 0.4.0, `@gltf-transform/cli` for optimisation, Playwright (preinstalled), Node 22 test runner.

**Spec:** `docs/superpowers/specs/2026-12-09-oriel-porta-fio-de-ouro-design.md`

## Global Constraints

- Palette only: `#0B0A08` bg, `#15130F` surface, `#2A261F` line, `#C9A45C` gold, `#E9CD8C` gold-light, `#EDE6D6` ivory, `#A39A88` muted. No blue, no purple. Dark theme only.
- Fonts: Cormorant (titles), Inter (body).
- 3D budget: ≤ 4 MB total models, door ≤ 1.5 MB.
- First paint: door poster image + phrase; 3D swaps in without a visible jump.
- Accessible: keyboard to every action, visible focus, AA contrast, targets ≥ 44 px, works from 360 px.
- `prefers-reduced-motion`: no camera travel, thread shown drawn, door shown open via crossfade.
- No WebGL: posters + SVG thread; all content still reachable.
- Copy follows Provimento 205/2021 OAB: no promise of results, no sensationalism. Names/OAB/contacts stay fictitious (Dr. Rafael Montenegro, OAB/SP 000.000, +55 19 0000-0000, contato@oriel.adv.br, Campinas · SP).
- Meshy budget: 100 credits available → 3 textured models (door, desk+chair, bookshelf, ~30 each). Filing cabinet, lamp, room shell built in code.

## Review Focus

- Scrolling fast past the door before the 3D loads → door must still end "open" and content must be visible (test in Task 3).
- Resizing / rotating the phone mid-scroll → camera and thread re-map to the same station (test in Task 4).
- Keyboard user tabbing from the door to the form never gets trapped in the canvas or a panel (test in Task 6).
- A GLB fails to load (404 / decode error) → procedural fallback object appears, no console-breaking error (test in Task 5).
- Deep link `#contato` on first load skips the intro and lands on the form (test in Task 3).

---

## File structure

| Path | Responsibility |
|------|----------------|
| `index.html` | All content + markup, nav, door stage, 4 station sections, panels (`<dialog>`), footer |
| `css/site.css` | Tokens, layout, door stage, stations, thread, panels, form, motion queries |
| `js/main.js` | Boot: feature detection (WebGL, reduced motion, low-power), wires modules |
| `js/progress.js` | Pure: `stationFromProgress`, `sectionProgress` (shared by camera + thread) |
| `js/door.js` | Intro state machine `closed → opening → open`, phrase swap, triggers |
| `js/thread.js` | 2D SVG golden thread drawn by scroll with lit node per station |
| `js/scene/room.js` | Three.js renderer, room shell, lights, post (bloom/grain), camera path |
| `js/scene/props.js` | `loadProp(name)` → GLB or procedural fallback; procedural builders |
| `js/panels.js` | Open/close detail `<dialog>` from object click or button |
| `js/form.js` | Contact form validation + message composition (from current site) |
| `assets/models/*.glb` | Optimised Meshy models |
| `assets/posters/*.webp` | Door poster + per-station stills (fallback & first paint) |
| `vendor/three/` | three.module.min.js + needed addons |
| `tests/unit/*.test.mjs` | node --test for pure modules |
| `tests/e2e/*.mjs` | Playwright scripts (screenshots + assertions) |
| `scripts/serve.sh`, `package.json` | Test scripts only (`npm test`, `npm run e2e`) |

---

### Task 1: Meshy models (start first; runs in background while coding)

> **Status 2026-12-09:** blocked. Meshy answered 402 `plan_upgrade_required` (free plan cannot create tasks via API); no credits spent. All props ship as the procedural versions from Task 5; the manifest hook is in place for later GLBs.

**Files:** Create `assets/models/door.glb`, `desk.glb`, `bookshelf.glb`; work dir `meshy_output/` (gitignored).

- [ ] Submit 3 `text-to-3d` preview+refine jobs (`--async`, PBR on). Prompts: arched double-leaf door in dark walnut with brass hinges and handle, inside a stone arch frame, front view; executive partner desk in dark walnut with leather chair, brass lamp-free; tall built-in bookshelf of dark wood filled with leather law books. Realistic, PBR.
- [ ] `wait` each, fetch thumbnail, look at it; accept or note issue (no paid rerun without new budget).
- [ ] Download GLB, optimise: `npx @gltf-transform/cli optimize in.glb out.glb --compress meshopt --texture-compress webp --texture-size 1024 --simplify-ratio 0.5`; door ≤ 1.5 MB, total ≤ 4 MB.
- [ ] Inspect node names; if door leaves are not separate meshes, door opens as one leaf hinged on its left edge (props.js handles pivot).
- [ ] Commit models.

### Task 2: Scaffold, vendor, palette, content HTML

**Files:** Create `index.html` (replace), `css/site.css`, `vendor/three/*`, `package.json`, `.gitignore`, `scripts/serve.sh`, `tests/e2e/smoke.mjs`.

- [ ] `npm i three@0.187.0 --no-save` in scratch; copy `build/three.module.min.js`, `examples/jsm/loaders/GLTFLoader.js`, `examples/jsm/libs/meshopt_decoder.module.js`, `examples/jsm/postprocessing/*` + `shaders/*` needed for UnrealBloom/Output into `vendor/three/` keeping relative paths; import map `"three"` → `./vendor/three/three.module.min.js`, `"three/addons/"` → `./vendor/three/addons/`.
- [ ] Write `index.html` sections with ids: `#porta` (stage, phrase spans `.phrase-a` / `.phrase-b`, button "Abrir a porta"), `#atuacao` (estante), `#metodo` (arquivo), `#escritorio` (janela, includes Sóbrio/Claro/Seguro), `#contato` (mesa: FAQ + form). Each station has `data-station="0..3"` and a `<button data-panel="…">Ver detalhes</button>`. Areas rewritten as situations (see Task 7 copy). Footer with Provimento note.
- [ ] Test `smoke.mjs`: with JS disabled, every `h2` of the 4 stations and `#contato form` are visible; nav links resolve to existing ids.
- [ ] Run `npm run e2e -- smoke` → PASS. Commit.

### Task 3: Door intro

**Files:** Create `js/door.js`, `tests/unit/door.test.mjs`, `tests/e2e/door.mjs`.

**Interfaces:** Produces `createDoor({root, onOpen}) → {state: 'closed'|'opening'|'open', open(): void, setProgress(p:number): void}`; emits `door:open` on `document`.

- [ ] Unit test: `open()` from `closed` → `opening` then `open` after duration (use injected clock); `open()` twice is idempotent; initial state `open` when `location.hash` targets a station or reduced motion.
- [ ] Implement: click on stage, Enter/Space on the button, first wheel/touch/scroll intent, or arrow/PageDown all call `open()` (≈2.4 s). Phrase A fades, light sweeps, phrase B completes. Body scroll locked only while `closed` (max 2.4 s while opening).
- [ ] e2e: click → after 3 s `.phrase-b` visible, `document.body` scrollable; fast `mouse.wheel(0, 3000)` before 3D loaded → ends `open`, `#atuacao` reachable; load `/#contato` → no intro, form in viewport. (Review Focus 1, 5)
- [ ] Commit.

### Task 4: Progress mapping + 2D golden thread

**Files:** Create `js/progress.js`, `js/thread.js`, `tests/unit/progress.test.mjs`, `tests/e2e/thread.mjs`.

**Interfaces:** `sectionProgress(scrollY:number, tops:number[], heights:number[]) → number` (0..4 continuous, integer part = station); `stationFromProgress(p:number) → 0|1|2|3`. Thread: `createThread(svg, sections) → {update(p:number), relayout()}`.

- [ ] Unit tests: before first top → 0; middle of station 2 → 2.5±0.01; beyond last → 4 clamped; `stationFromProgress(3.99)===3`.
- [ ] Implement thread as one SVG path snaking between station titles (Infinity Pass style), `stroke-dashoffset` driven by `p`, glowing node `circle` at each title lit when reached; `relayout()` on `ResizeObserver`.
- [ ] e2e: at 390×844 scroll to `#metodo`, then `setViewportSize(844,390)` → lit node count unchanged. (Review Focus 2) Commit.

### Task 5: 3D room scene

**Files:** Create `js/scene/room.js`, `js/scene/props.js`, `tests/e2e/scene.mjs`.

**Interfaces:** `createRoom(canvas, {quality:'high'|'low'}) → Promise<{setProgress(p:number), openDoor(t:number 0..1), pick(x,y) → 'estante'|'arquivo'|'janela'|'mesa'|null, dispose()}>`; `loadProp(name:'door'|'desk'|'bookshelf'|'cabinet'|'lamp') → Promise<THREE.Object3D>` (never rejects).

- [ ] Room shell in code: walnut-panelled walls, dark stone floor, coffered ceiling, tall arched window (oriel) with warm light; door at origin; camera path = CatmullRom through 5 keyframes (door, estante, arquivo, janela, mesa) driven by `setProgress`.
- [ ] Lighting: RoomEnvironment PMREM env map, warm key from door/window with soft shadows (PCFSoft, 2048 high/1024 low), ACES tone mapping, UnrealBloom only above threshold (gold thread + brass), subtle grain + vignette in output pass.
- [ ] 3D thread: TubeGeometry along the camera path offset, emissive `#E9CD8C`, drawn range = progress.
- [ ] Procedural fallbacks for every prop; cabinet & lamp always procedural.
- [ ] Hover: outline/emissive lift + cursor pointer; click → `panels.open(name)`.
- [ ] e2e: route `**/door.glb` to 404 → scene still renders a door, no uncaught page errors; screenshot each station at 1440×900. (Review Focus 4) Commit.

### Task 6: Panels, menu, form, boot

**Files:** Create `js/panels.js`, `js/form.js`, `js/main.js`, `tests/unit/form.test.mjs`, `tests/e2e/a11y.mjs`.

**Interfaces:** `panels.open(name)`, `panels.close()`; `validate(fields) → {ok:boolean, errors:Record<string,string>}`; `composeMessage(fields) → string`.

- [ ] Form unit tests: empty name → error; phone/email at least one; LGPD unchecked → error; message composed includes name and assunto.
- [ ] Panels use native `<dialog>` (focus trap + Esc). Mobile menu as full-screen list.
- [ ] `main.js`: detect WebGL/reduced-motion/`navigator.hardwareConcurrency<=4 || deviceMemory<=4` → quality low; no WebGL → posters.
- [ ] e2e: Tab from page start reaches the form submit within 40 presses, never focuses `canvas`; open panel via Enter, Esc closes and focus returns to trigger. (Review Focus 3) Commit.

### Task 7: Copy, posters, final verification

**Files:** Modify `index.html`; create `assets/posters/*.webp`, `tests/e2e/screens.mjs`; update `README.md`.

- [ ] Phrase options (pick the first by default, list others in README): "Quem nunca abre a porta / nunca descobre que havia saída." · "Se você nunca perguntar, / a resposta continua do outro lado." · "Problema que ninguém enfrenta / não tem como ser resolvido."
- [ ] Areas as situations: Societário ("Meu sócio quer sair — e agora?"), Contratos ("Vou assinar algo grande e não entendi tudo"), Patrimonial ("Quero proteger o que construí"), Sucessão ("Quero deixar tudo organizado para os meus filhos"), Imobiliário ("Vou comprar um imóvel e quero ter certeza"), Contencioso ("Não houve acordo"). Diagram: *sua situação → Oriel → o que você recebe* (parecer escrito, proposta com prazo e honorários, acompanhamento).
- [ ] Render posters from the live scene (Playwright, deviceScaleFactor 1, webp q80) for door + 4 stations.
- [ ] `screens.mjs`: screenshots at 1440×900, 390×844, 360×740 for closed, open, each station, menu, panel, form sent; reduced-motion; WebGL off. Look at every image.
- [ ] Lighthouse-like check: first poster + phrase visible < 2.5 s under slow-4G throttling in Playwright CDP; record fps at 390×844.
- [ ] README update; commit; push.
