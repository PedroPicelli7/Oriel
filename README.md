# Oriel Advocacia: a porta e o fio de ouro

Site conceito de um escritório de direito empresarial e patrimonial, em preto e dourado.

## A experiência

1. **A porta.** Uma porta em arco de nogueira com ferragens de latão, fechada. À esquerda, a primeira metade da frase: *"Quem nunca abre a porta"*. Um clique, a rolagem, o toque ou a tecla ↓ abrem a porta: a luz entra, e a frase se completa à direita: *"nunca descobre que havia saída."*
2. **O escritório.** Rolando, a câmera atravessa a porta e um fio de ouro embutido no piso leva o visitante por quatro paradas. Em cada uma, o conteúdo aparece ao lado, ligado por um fio 2D que liga os títulos:
   - **Estante → Atuação.** Seis situações reais ("Meu sócio quer sair da empresa") com a área jurídica de cada uma, e o diagrama *sua situação → Oriel → o que você recebe*.
   - **Arquivo → Como trabalhamos.** Quatro gavetas que se abrem uma a uma, junto com as quatro etapas.
   - **Janela (o oriel) → O escritório.** Citação do sócio, compromissos (Sóbrio, Claro, Reservado), OAB e horário.
   - **Mesa → Dúvidas e contato.** Formulário com validação e LGPD, que monta a mensagem para envio por e-mail ou WhatsApp.
3. **Clique nos objetos.** Com o mouse, cada objeto acende e mostra uma etiqueta; o clique abre um painel com material extra (documentos pedidos, o que se recebe em cada etapa, trajetória do sócio, como se preparar). Os mesmos painéis abrem pelos botões em cada parada.

Nada importante fica só dentro da animação: o menu lista as quatro seções e todo o conteúdo está em HTML.

### Outras situações
- **Celular:** mesma sequência, câmera mais afastada, conteúdo abaixo do objeto.
- **Sem WebGL** (ou `?nogl`): imagens renderizadas da própria cena, trocadas a cada parada.
- **Movimento reduzido** (ou `?reduced`): porta abre por corte, sem câmera em movimento.
- **Sem JavaScript:** a página inteira é legível.
- **Link direto** (`#contato`, `#metodo`…): pula a porta.

## Frase da porta
Em uso: *Quem nunca abre a porta / nunca descobre que havia saída.*
Alternativas prontas para trocar em `index.html` (`.phrase-a` / `.phrase-b`):
- *Se você nunca perguntar / a resposta continua do outro lado.*
- *Problema que ninguém enfrenta / não tem como ser resolvido.*

## Modelos 3D
Todas as peças (porta, estante, arquivo, mesa com cadeira e abajur, sala) são feitas em código, com texturas pintadas em tempo real e luz física (sol pela janela, sombras, reflexos, bloom e granulação de filme).

O site já aceita modelos do Meshy: coloque o `.glb` otimizado em `assets/models/` e registre em `assets/models/manifest.json`, por exemplo `{"door": {"file": "door.glb"}}` (nomes: `door`, `estante`, `arquivo`, `mesa`). Se o arquivo faltar ou falhar, volta sozinho para a versão em código. A geração pelo Meshy exige plano pago: a conta usada está no plano gratuito, que não cria modelos pela API.

## Desenvolvimento
Site estático, sem etapa de build. Three.js 0.187 está em `vendor/three.bundle.js` e as fontes Cormorant e Inter em `fonts/`, as duas sob licença OFL.

```bash
python3 -m http.server 8080   # abrir http://localhost:8080
npm test                      # lógica: rolagem, porta, formulário
npm run e2e                   # navegador: porta, links, teclado, painéis, formulário, sem WebGL, movimento reduzido
```

## Publicar no GitHub Pages
Settings → Pages → Deploy from a branch → `claude/youthful-goldberg-gobm3m`, pasta `/ (root)`. A versão anterior continua no branch `claude/zealous-dirac-fu3liu`. O vídeo de Reels em `video/` foi gravado da versão anterior.

Nomes, registro OAB e contatos são exemplos.
