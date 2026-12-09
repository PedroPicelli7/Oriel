# Big Bem: site de demonstração – Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Um site estático, celular primeiro, que vende o Big Bem Restaurante: abertura com chapa ilustrada animada, preparo, cardápio com sacola, pedido antecipado simulado com "Cheguei" e reserva que abre o WhatsApp do Pedro.

**Architecture:** Página estática em `big-bem/` com módulos ES sem build. Dados do restaurante num único `config.js` (modelo reutilizável). Lógica pura (dinheiro, sacola, reserva, estados do pedido) em módulos testados com `node --test`; `app.js` só liga DOM e animações. Ilustrações em SVG inline.

**Tech Stack:** HTML/CSS/JS (ES modules), Google Fonts, `node:test` para unidade, Playwright (já instalado, Chromium em /opt/pw-browsers) para e2e e vídeo. Sem bibliotecas de animação: CSS + Web Animations API.

**Spec:** `docs/superpowers/specs/2026-12-09-big-bem-demo-design.md`

## Global Constraints

- Celular primeiro: projetar a 390×844; funcionar a 360px sem rolagem lateral; desktop é adaptação (conteúdo até 1180px).
- Cores: madeira `#6B4226`/`#8A5A36`, carvão `#141110`, creme `#F4EBDD`, branco `#FFFFFF`, vermelho-brasa `#C8321E` só em ações e preço.
- Fontes: display condensado forte (Oswald 600/700) + texto legível (Inter 400/500/600), com fallbacks.
- WhatsApp: campo `whatsapp` em `config.js` fica **vazio** (`''`) no repositório público; Pedro preenche antes de enviar ao restaurante. Nenhum dado pessoal no repositório.
- Avisos fixos: rodapé "Demonstração · cardápio e preços ilustrativos"; tela de pagamento "Pagamento simulado – nenhum valor é cobrado". Nenhum campo de cartão.
- Dinheiro sempre em centavos inteiros; exibição `Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'})`.
- Datas locais (nunca `toISOString` para "hoje"); strings `YYYY-MM-DD` interpretadas como data local.
- `prefers-reduced-motion: reduce` desliga animações não essenciais.
- Alvos de toque ≥ 44px; inputs 16px.
- Sem imagens remotas; nada da foto do Maps no site.

## Review Focus

1. Reserva para data passada, segunda-feira (fechado) ou fora do horário → erro claro no campo, não mensagem enviada.
2. Grupo acima de 20 pessoas → orientação "grupos grandes: fale no WhatsApp", sem bloquear o contato.
3. `localStorage` indisponível ou com JSON corrompido → sacola vazia, página funciona.
4. Somas com quantidades e centavos (ex.: 3 × R$ 12,90 = R$ 38,70) e remover até zero tira o item.
5. Barra fixa inferior no celular nunca cobre o último botão/campo; teclado aberto não esconde o botão de enviar.

---

### Task 1: Dados e dinheiro

**Files:**
- Create: `big-bem/js/config.js`, `big-bem/js/money.js`
- Test: `tests/unit/bigbem-money.test.mjs`

**Interfaces:**
- Produces: `export const CONFIG = { name:'Big Bem', city:'Americana · SP', whatsapp:'', instagram:'@bigbemrestaurante (exemplo)', hours:{ 0:[['11:00','15:30']], 1:[], 2:[['11:00','15:00']], 3:[['11:00','15:00']], 4:[['11:00','15:00']], 5:[['11:00','15:00'],['18:30','23:00']], 6:[['11:00','15:30'],['18:30','23:00']] }, maxParty:20, categories:[{id,label}], dishes:[{id,cat,name,desc,serves,priceCents,art,tag?}] }` (dia 0 = domingo; segunda fechada).
- Produces: `formatBRL(cents:number):string`.

- [ ] Step 1: teste `formatBRL(3870) === 'R$ 38,70'` e `formatBRL(123450) === 'R$ 1.234,50'` (normalizar espaço não separável com `.replace(/\s/g,' ')`); teste que todo prato tem `priceCents` inteiro > 0, `serves` em [1,2,3,4], `cat` existente em `categories`, `id` único.
- [ ] Step 2: rodar `node --test tests/unit/bigbem-money.test.mjs` → FAIL (módulo inexistente).
- [ ] Step 3: implementar. Cardápio de exemplo (4 categorias: `chapas` Chapas na tábua, `porcoes` Porções, `executivos` Executivos, `bebidas` Bebidas; 4–5 pratos cada) com preços plausíveis para Americana-SP, ex.: Filé à parmegiana na chapa (serve 2) R$ 109,90; Picanha na chapa com fritas (serve 2) R$ 139,90; Fraldinha acebolada (serve 2) R$ 98,90; Contra-filé executivo (serve 1) R$ 39,90; Batata frita com cheddar e bacon (serve 3) R$ 44,90; Calabresa acebolada R$ 39,90; Refrigerante lata R$ 7,50; Suco natural 500 ml R$ 12,90. `art` = id da ilustração SVG (Task 4).
- [ ] Step 4: rodar teste → PASS.
- [ ] Step 5: commit `feat(big-bem): dados de exemplo e formatação de valores`.

### Task 2: Sacola

**Files:**
- Create: `big-bem/js/cart.js`
- Test: `tests/unit/bigbem-cart.test.mjs`

**Interfaces:**
- Consumes: `CONFIG.dishes`.
- Produces: `add(cart:Cart,id:string):Cart`, `remove(cart,id):Cart` (−1; zero apaga), `count(cart):number`, `totalCents(cart,dishes):number`, `lines(cart,dishes):{id,name,qty,unitCents,subtotalCents}[]`, `load(storage):Cart`, `save(storage,cart):void`. `Cart = {[id]:number}`; funções puras, retornam novo objeto.

- [ ] Step 1: testes: 3× add `suco` → `totalCents === 3870`; add 2× e remove 2× → item some e `count===0`; `load` com storage que lança erro → `{}`; `load` com `'{x'` → `{}`; `load` com id inexistente no cardápio → ignorado; `save` com storage que lança erro não lança.
- [ ] Step 2: rodar → FAIL.
- [ ] Step 3: implementar; chave `bigbem.cart.v1`.
- [ ] Step 4: rodar → PASS.
- [ ] Step 5: commit `feat(big-bem): sacola com persistência tolerante a falhas`.

### Task 3: Reserva e pedido (regras + mensagens)

**Files:**
- Create: `big-bem/js/reserve.js`, `big-bem/js/order.js`
- Test: `tests/unit/bigbem-reserve.test.mjs`, `tests/unit/bigbem-order.test.mjs`

**Interfaces:**
- Produces: `slotsFor(dateStr:string, config, now:Date):string[]` (horários de 30 em 30 min dentro de `hours`, excluindo os já passados se a data é hoje + 30 min de antecedência).
- Produces: `validate({date,time,people,name,phone}, config, now):{ok:boolean, errors:{[field]:string}, bigGroup:boolean}`.
- Produces: `waLink(number:string, text:string):string|null` → `https://wa.me/<number>?text=<encodeURIComponent(text)>`, ou `null` se `number` vazio.
- Produces: `reservationText(r, config):string` e `orderText(order, lines, totalCents, config):string`.
- Produces (order.js): `STEPS = ['sacola','pagamento','pago','chegou','na-chapa','pronto']`; `next(state:string):string`; `nextLabel(state)` → textos de botão: pagamento "Pagar com Pix (simulado)", pago "Cheguei no restaurante", chegou→ automático; `makeCode(seed:number):string` → código de 4 caracteres `BB-` + base36 maiúsculo.

- [ ] Step 1: testes de reserva com `now = new Date(2026,11,9,10,0)` (quarta): `slotsFor('2026-12-14',…)` (segunda) → `[]`; `slotsFor('2026-12-12',…)` (sábado) contém `'11:00'` e `'22:30'` e não contém `'16:00'`; `slotsFor('2026-12-09', now 14:20)` começa em `'15:00'`; `validate` data `'2026-12-08'` → `errors.date`; `people:0` → `errors.people`; `people:25` → `ok:true, bigGroup:true`; nome vazio → `errors.name`; telefone com menos de 10 dígitos → `errors.phone`; `waLink('5500000000000','Mesa p/ 4 às 12:30 – sábado')` contém `wa.me/5500000000000?text=`; `waLink('', texto)` → `null` e decodifica de volta ao texto original; `reservationText` contém data em formato `sáb., 12/12`.
- [ ] Step 2: testes do pedido: `next('sacola')==='pagamento'`, `next('pronto')==='pronto'`; `makeCode(42)` casa `/^BB-[0-9A-Z]{4}$/`.
- [ ] Step 3: rodar ambos → FAIL.
- [ ] Step 4: implementar.
- [ ] Step 5: rodar `npm test` → todos PASS (incluindo os da Oriel).
- [ ] Step 6: commit `feat(big-bem): regras de reserva, mensagens do WhatsApp e etapas do pedido`.

### Task 4: Página, ilustrações e layout celular

**Files:**
- Create: `big-bem/index.html`, `big-bem/css/style.css`, `big-bem/js/art.js`, `big-bem/js/app.js`
- Test: `tests/e2e/bigbem.e2e.mjs` (registrar em `tests/e2e/run.mjs` seguindo o padrão existente)

**Interfaces:**
- Consumes: Tasks 1–3.
- Produces: `art(id:string):string` (SVG inline, viewBox 0 0 400 300) para `chapa-parmegiana`, `chapa-picanha`, `chapa-fraldinha`, `prato-executivo`, `porcao-fritas`, `porcao-calabresa`, `bebida-lata`, `bebida-suco`, e `heroChapa()` – chapa de ferro sobre tábua de madeira, filé com queijo derretido, cestinha de latão com fritas, faca de cabo vermelho; grupos com ids `steam`, `cheese`, `shine` para animar.
- DOM ids estáveis: `#cardapio`, `#tabs`, `#pratos`, `#bar` (barra fixa), `#sacola` (folha inferior), `#reserva` (folha inferior), `#pedido` (folha de acompanhamento), campos `#r-date #r-time #r-people #r-name #r-phone`.

Estrutura (ordem no celular): cabeçalho curto (nome + botão Reservar) → abertura: título "Chapa chiando, porção de família" + `heroChapa()` ocupando ~50% da tela + dois botões (Ver cardápio / Reservar mesa) → "Do fogo à mesa": 4 passos (Chapa no ponto · Carne selada · Queijo gratinando · Chega chiando), cada um com mini-ilustração → cardápio com abas roláveis e cartões (arte, nome, descrição, "serve 2", preço em brasa, botão +) → como funciona o pedido antecipado (3 linhas) → horários e endereço (exemplo) + Instagram → rodapé com aviso de demonstração. Barra fixa inferior: [Reservar] [Sacola · N · R$ X]. Folhas inferiores (`<dialog>`) para sacola/pagamento/acompanhamento e reserva; fecham com Esc, botão e toque fora; foco volta ao botão que abriu. Desktop ≥ 900px: abertura em duas colunas, cardápio em grade de 3.

- [ ] Step 1: e2e falhando (390×844): carrega sem erro de console; sem rolagem lateral a 360px; clicar `+` em "Filé à parmegiana" → barra mostra `1` e `R$ 109,90`; recarregar mantém a sacola; abrir sacola → Pagar (simulado) → aparece código `BB-` e botão "Cheguei no restaurante" → clicar → status "Na chapa" e depois "Pronto"; reserva para segunda mostra "Fechado às segundas"; reserva válida com `whatsapp` vazio mostra a mensagem pronta com botão "Copiar mensagem" e nenhum link `wa.me`; com `whatsapp` preenchido via `window.BIGBEM_WHATSAPP='5500000000000'` antes de carregar, mostra link `wa.me/5500000000000`; último elemento do rodapé fica visível acima de `#bar` ao rolar até o fim.
- [ ] Step 2: rodar `node tests/e2e/run.mjs` → FAIL.
- [ ] Step 3: implementar HTML/CSS/app sem animações de destaque (só estados).
- [ ] Step 4: rodar e2e → PASS; screenshots 390 e 1280 em scratchpad e conferir visualmente.
- [ ] Step 5: commit `feat(big-bem): página, cardápio, sacola, pedido simulado e reserva`.

### Task 5: Motion "água na boca"

**Files:**
- Modify: `big-bem/css/style.css`, `big-bem/js/app.js`
- Test: `tests/e2e/bigbem.e2e.mjs`

Animações (todas desligadas com reduced-motion; só `transform`/`opacity`; nada animado com `filter`):
- Abertura: tábua desliza e assenta (600ms), vapor sobe em loop leve (3 trilhas, 4s), queijo "escorre" (scaleY 0.9→1 uma vez), brilho percorre a chapa a cada 6s; leve inclinação acompanhando o dedo/mouse (máx. 6°).
- Passos do preparo: cada passo acende em sequência quando entra na tela (conteúdo já visível sem JS).
- Cardápio: troca de aba com pratos entrando em cascata (40ms); `+` faz uma bolinha brasa voar até a sacola (WAAPI, 450ms) e o contador pulsa.
- Folhas inferiores sobem com mola curta; status do pedido com barra de progresso.
- Pausar loops quando a abertura sai da tela (IntersectionObserver).

- [ ] Step 1: e2e: com `reducedMotion:'reduce'` não existem animações rodando (`document.getAnimations().filter(a=>a.playState==='running').length===0` após 1s); sem reduce, ao rolar abaixo da abertura os loops de vapor ficam `paused`.
- [ ] Step 2: rodar → FAIL.
- [ ] Step 3: implementar.
- [ ] Step 4: rodar e2e completo → PASS; medir no Playwright com CPU 4× mais lenta (`Emulation.setCPUThrottlingRate`) que a rolagem da abertura mantém tarefas longas < 50ms na média.
- [ ] Step 5: commit `feat(big-bem): animações leves da abertura, preparo e sacola`.

### Task 6: Teste de UX, publicação e vídeo

**Files:**
- Modify: `README.md` (seção Big Bem)
- Create: `big-bem/video/bigbem-reels-1080x1920.mp4`

- [ ] Step 1: revisão visual a 360, 390, 720 e 1280px (claro; o site fixa paleta própria): textos legíveis, nada encostando, barra não cobre conteúdo; corrigir o que aparecer.
- [ ] Step 2: `npm test` e `node tests/e2e/run.mjs` → tudo PASS.
- [ ] Step 3: publicar artefato privado a partir dos arquivos de `big-bem/` (title "Big Bem Restaurante", icon "food").
- [ ] Step 4: gravar vídeo 9:16 (relógio controlado, 540×960 @2x, 30 fps, ~25 s): abertura → preparo → cardápio, adiciona 2 pratos → sacola → Pix simulado → Cheguei → Na chapa → reserva preenchida → cartão final com o nome. Codificar H.264 CRF 18 `+faststart`.
- [ ] Step 5: commit `docs(big-bem): README, vídeo para Instagram` e push.
