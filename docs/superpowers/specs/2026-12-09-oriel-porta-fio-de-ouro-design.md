# Oriel Advocacia — "A porta e o fio de ouro" (design)

Data: 2026-12-09 · Status: rascunho para aprovação

## 1. Intenção e porquê

Refazer o site conceito da Oriel Advocacia (direito empresarial e patrimonial) para que
ele se destaque pela animação, sem perder o que um cliente de advogado espera: achar
rápido o que o escritório faz, confiar e conseguir agendar.

O site atual (`index.html`, Three.js r128, arco que abre com a rolagem) ficou claro,
mas o conteúdo soa genérico e a entrada pede rolagem longa antes de mostrar algo.
Referências do Pedro:

- **Griflan Labs** (labs.griflan.com): espaço 3D navegável, páginas de projeto em grade
  com legendas ao passar o mouse.
- **Infinity Pass** (projeto anterior do Pedro): uma linha contínua que se desenha com a
  rolagem, curva entre as seções e termina num ponto aceso em cada título; símbolo 3D
  central que gira com a rolagem; diagramas "entradas → núcleo → saídas" ligados por fios.

## 2. A experiência (decidida com o Pedro)

### 2.1 Entrada: a porta e a frase com condição
- A primeira tela é uma **porta grande e realista**, fechada, ocupando a cena.
- Sobre ela, a **primeira metade de uma frase com condição** (ex.: *"Quem nunca abre a
  porta…"*).
- A pessoa **clica na porta ou rola**: a porta gira para dentro, entra luz dourada pela
  fresta e a frase se completa (ex.: *"…nunca descobre que o problema tinha solução."*).
  É uma animação **disparada** (≈2,5 s), não presa a uma rolagem longa.
- Texto final da frase: o Claude propõe 3–4 pares e o Pedro escolhe. Precisa respeitar o
  Provimento 205/2021 da OAB (sem promessa de resultado, sem sensacionalismo).

### 2.2 Atrás da porta: o escritório, percorrido por um fio de ouro (caminho A)
- A luz que entrou pela fresta **vira um fio dourado** (como a linha do Infinity Pass).
- Com a rolagem, a **câmera avança pela sala** e o fio corre à frente, parando em cada
  objeto. Em cada parada o conteúdo aparece ao lado, com o ponto aceso no título.
- Paradas (proposta do Claude, ordem fixa):

| # | Objeto | Conteúdo |
|---|--------|----------|
| 1 | Estante | **Áreas de atuação**, escritas como situações reais ("meu sócio quer sair", "quero deixar os bens aos filhos sem inventário longo") + diagrama no estilo Infinity Pass: *sua situação → Oriel → o que você recebe* |
| 2 | Arquivo (gavetas) | **Como trabalhamos**: 4 etapas; o fio passa pelas gavetas, uma por etapa |
| 3 | Janela (o "oriel") | **O escritório e o sócio**: citação, dados, OAB, atendimento |
| 4 | Mesa do sócio | **Dúvidas frequentes** e **agendar conversa** (formulário) |

- **Atalho de exploração (do caminho B):** em cada parada, o objeto pode ser clicado para
  abrir um painel com mais detalhes, sem sair da sala.
- **O que vai nos painéis (decisão do Claude):** só material extra, nunca o essencial:
  exemplos de casos típicos, documentos que costumam ser pedidos e prazos médios de
  cada área; na etapa, o que o cliente recebe em mãos; na janela, a trajetória do sócio.
- **A faixa "compromissos" do site atual** (Sóbrio, Claro, Seguro) entra na parada 3,
  junto com o escritório (decisão do Claude).
- **Sempre há um menu simples** com as mesmas seções em lista e o botão "Agendar
  conversa" fixo. Nenhuma informação existe só dentro da animação.

## 3. Objetivos, não-objetivos, anti-objetivos

**Objetivos**
- Entrada memorável (porta + frase) que se resolve em um gesto.
- Conteúdo específico e útil, não genérico.
- 3D com aparência realista (materiais, luz, sombra), não "de brinquedo".
- Funcionar bem em celular.

**Não-objetivos**
- Backend de formulário real (segue como demonstração: monta a mensagem para copiar /
  abrir no e-mail ou WhatsApp, como hoje).
- Várias páginas ou CMS. É uma página única.
- Navegação livre tipo jogo (caminho B completo).

**Anti-objetivos** (falha mesmo se "funcionar")
- Informação importante (contato, áreas) escondida atrás de clique ou da animação.
- Site lento ou travando no celular.
- Parecer um jogo ou uma vitrine de efeitos, em vez de um escritório sério.
- Texto genérico de "advocacia de excelência".
- Promessa de resultado ou linguagem que infrinja as regras de publicidade da OAB.

## 4. Visual

- **Paleta (preto e dourado, sem azul nem roxo):** preto quente `#0B0A08`, carvão
  `#15130F`, linha/bordas `#2A261F`, ouro `#C9A45C`, ouro claro (brilho do fio)
  `#E9CD8C`, marfim para texto `#EDE6D6`, texto secundário `#A39A88`. Valores finais
  ajustados para contraste AA.
- **Só tema escuro.** O botão claro/escuro do site atual sai, porque a identidade pedida
  é preto e dourado (decisão do Claude).
- **Tipografia:** mantém Cormorant (títulos) + Inter (leitura), já da marca.
- **A porta é em arco** (eco do "oriel", a janela em arco do logotipo): madeira escura
  envernizada, ferragens em latão. Escolha do Claude.

## 5. 3D e realismo

- **Modelos via Meshy** (plugin instalado; ambiente "Oriel" libera `api.meshy.ai`;
  falta o login do Pedro na conta Meshy, que consome créditos): porta em arco com batente,
  estante com livros, arquivo de gavetas, mesa com cadeira, luminária. Cada um com
  texturas PBR.
- **Casca da sala** (paredes, piso, janela, teto) feita em código no Three.js, para
  controlar escala, câmera e luz.
- **Realismo vem da luz:** mapa de ambiente, luz quente principal saindo da porta,
  sombras suaves, bloom só no fio e no latão, leve granulação de filme e névoa de luz.
- **Otimização obrigatória:** modelos passam por compressão (malha + texturas WebP,
  redução de polígonos). Orçamento: ≤ 4 MB de 3D no total, ≤ 1,5 MB para a porta
  (que precisa aparecer primeiro).
- **Ordem de carregamento (decisão do Claude):** a primeira tela abre com uma imagem
  da porta renderizada do próprio modelo, já com a frase. O 3D carrega por trás e
  substitui a imagem sem salto visível. Se a pessoa clicar antes, a abertura começa da
  imagem e continua no 3D quando ele estiver pronto.
- Se o Meshy não entregar qualidade aceitável num objeto, esse objeto é modelado em
  código (como o arco atual) e o Pedro é avisado.

## 6. Comportamento por contexto

| Contexto | Comportamento |
|----------|---------------|
| Desktop | Experiência completa |
| Celular | Mesma sequência; câmera com trajeto mais simples, conteúdo abaixo da cena em vez de ao lado; qualidade de render reduzida |
| Sem WebGL / aparelho fraco | Imagens estáticas da cena (renderizadas do próprio 3D) + fio de ouro em SVG; porta abre em 2D |
| `prefers-reduced-motion` | Porta já aberta (ou corte simples), sem câmera em movimento; fio aparece desenhado |
| Sem JavaScript | Todo o conteúdo legível em HTML |

## 7. Restrições

- **Onde fica (decisão do Claude):** o novo site substitui o `index.html` no branch
  `claude/youthful-goldberg-gobm3m`. O site antigo continua no branch
  `claude/zealous-dirac-fu3liu` até o Pedro trocar o Pages. O vídeo de Reels fica
  desatualizado e pode ser refeito depois, se o Pedro quiser.
- Site estático, publicado no GitHub Pages (sem servidor). Sem etapa de build
  obrigatória: módulos ES + import map; os modelos `.glb` ficam no repositório.
- Atualizar Three.js para uma versão atual (r128 não tem os recursos de carregamento/
  compressão necessários).
- Acessibilidade: navegação por teclado, foco visível, textos alternativos, contraste
  AA, áreas de toque ≥ 44 px.
- Conteúdo conforme Provimento 205/2021 da OAB; nomes, OAB e contatos seguem fictícios.
- Telas a partir de 360 px.

## 8. Caminhos considerados

- **A — Rolagem guiada por fio de ouro (escolhido).** Não exige aprender nada; ordem
  fixa do conteúdo.
- **B — Sala livre para explorar (estilo Griflan).** Mais impressionante, mas parte das
  pessoas não percebe que deve clicar; difícil no celular. Entra só como atalho de clique.
- **C — Sala só na entrada, depois site 2D com o fio.** Mais leve e rápido de fazer, mas a
  sala vira cenário e perde o "usável".

O Pedro escolheu **A**.

## 9. Verificação (testes de UI/UX)

- Capturas automáticas (Playwright) em 1440×900, 390×844 e 360×740, nos estados: porta
  fechada, porta aberta, cada parada, menu aberto, formulário enviado.
- Casos: sem WebGL, movimento reduzido, teclado até o formulário, clique na porta vs.
  rolagem.
- Medir carregamento e quadros por segundo no celular emulado; primeira tela (imagem da
  porta + frase) visível em < 2,5 s no perfil "4G lento" do Lighthouse; 3D completo em
  < 6 s no mesmo perfil.
- Revisão visual das imagens antes de dizer que ficou pronto.

## 10. Deixado ao construtor

- Trajeto exato da câmera, tempos e curvas de animação.
- Biblioteca de rolagem suave (ou nenhuma) e organização dos arquivos.
- Prompts do Meshy e ajustes de material.
- Redação final das áreas, etapas e dúvidas, a partir do conteúdo atual, reescrito em
  situações reais.
