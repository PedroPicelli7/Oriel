# Big Bem Restaurante: site de demonstração (proposta comercial)

## Intenção e porquê
Pedro vai abordar o Big Bem Restaurante (Americana-SP), que hoje não tem site, levando um site pronto como proposta. Se o dono aprovar, Pedro cobra pelo projeto e troca o conteúdo pelo real. O site precisa fazer o dono pensar "é isso que meus clientes querem" em menos de um minuto no celular, e servir de vídeo para o Instagram do Pedro.

Restaurante familiar: carnes, chapas na tábua de madeira, porções fartas para dividir. Referência visual real (foto do Google Maps): filé à parmegiana em chapa de ferro sobre tábua de madeira, batata frita em cestinha de latão, arroz à parte, mesa de madeira, faca de cabo vermelho.

## Objetivos
- **Celular primeiro.** Quem usa está a caminho do restaurante ou na mesa. Tudo funciona com o polegar e em uma mão. O desktop é uma adaptação, não o foco.
- **Dar água na boca**: abertura com a porção (chapa + tábua + fritas) como peça principal; uma seção curta de **preparo** (chapa esquentando → carne selando → queijo derretendo → vai à mesa chiando).
- **Cardápio claro**: categorias em abas, cada prato com imagem, quanto serve (1/2/4 pessoas), preço e botão "+".
- **Duas saídas no fim**, sempre à mão por uma barra fixa no celular:
  1. **Reservar mesa**: dia, horário, nº de pessoas, nome, telefone → confirmação.
  2. **Montar pedido antecipado** (estilo totem de fast-food): sacola → retirada no local ou "vou comer aí" → pagamento simulado (Pix) → tela de acompanhamento com botão **"Cheguei"** → status "na chapa".
- Motion mínimo e com propósito: entrada da porção, pratos surgindo ao trocar de aba, "+" voando para a sacola, contador da sacola pulsando, passos do preparo. Nada que trave o celular.
- Respeitar "reduzir movimento".

## Não objetivos (agora)
- Backend, pagamento real, painel da cozinha, login, banco de dados.
- Conteúdo real (cardápio, preços, fotos, horários) – tudo de exemplo.

## Anti-objetivos (fracasso mesmo funcionando)
- Ficar travado no celular (a Oriel travou um pouco por 3D pesado).
- Parecer modelo genérico de restaurante; tem de parecer "chapa na tábua", não pizzaria/hamburgueria.
- Reserva ou pedido com muitos passos ou campos.
- Passar por site oficial: é proposta. Rodapé e telas de pagamento dizem "demonstração – cardápio e preços ilustrativos"; nenhum campo de cartão real.

## Restrições
- Página estática (HTML/CSS/JS), sem build; bibliotecas só por CDN permitida (cdnjs/jsdelivr/unpkg). Imagens embutidas ou arquivos do próprio projeto (a página publicada não carrega imagens remotas).
- Sem fotos do restaurante. A foto do Maps é de um cliente: só referência, não vai no site.
- Fica em `big-bem/` neste repositório (único repo disponível); publicado como artefato privado.

## Abordagens consideradas
1. Fotos de banco + motion leve – rápido, mas fotos genéricas.
2. Peça 3D realista no topo – impacto, risco de peso.
3. **Escolhida:** modelo reutilizável (dados do restaurante – nome, cores, cardápio, WhatsApp, imagens – num único objeto de configuração) com motion leve e **uma** peça de destaque na abertura. Serve para prospectar outros restaurantes trocando só os dados. Pedro entregou o "como" e pediu foco em front-end e UX; escolha minha.

## Decisões tomadas
- Identidade: madeira (marrom quente), preto carvão, branco/creme; acento vermelho-brasa (cabo da faca / brasa) só em ações e preço. Tipografia com caráter de churrascaria/boteco de família (display condensado forte + texto legível).
- Imagem da porção na abertura: **ilustração vetorial rica (SVG) com camadas animadas** (vapor, queijo, brilho do óleo), leve e garantida. Meshy testado em 09/12: o CLI instala, mas a rede deste ambiente bloqueia api.meshy.ai, então fica fora desta versão (Pedro autorizou tentar e, se não desse, seguir por outro caminho). Pratos do cardápio: ilustrações no mesmo estilo, com espaço pronto para trocar por fotos reais.
- Reserva e pedido simulados no navegador; a confirmação da reserva oferece "Enviar pelo WhatsApp" com mensagem pronta, que abre o **WhatsApp do Pedro** (decisão dele): quando o dono testar, a reserva chega ao Pedro e isso vira parte da venda. O número fica no objeto de configuração e **fica vazio no repositório público** (Pedro preenche antes de enviar); vazio, a confirmação mostra a mensagem pronta com "Copiar mensagem".
- Sacola guardada no aparelho (localStorage, com try/catch) para não perder ao recarregar; funciona mesmo se o armazenamento falhar.
- Como o dono vê (decisão minha): o site funciona igual no GitHub Pages (link que o Pedro manda) e como artefato compartilhado; testar sacola e link do WhatsApp nos dois.
- Vídeo do Instagram (decisão minha): sem "modo demo" no site; gravo como na Oriel, quadro a quadro com roteiro automatizado em 9:16, percorrendo abertura → cardápio → sacola → pagamento simulado → "Cheguei" → reserva.

## Como seria o sistema real (só para a proposta, não construir)
Pagamento Pix/cartão por gateway (ex.: Mercado Pago), pequeno backend com pedidos e status, painel da cozinha numa tela/tablet mostrando "pago → cliente chegou → na chapa → pronto". Reservas podem começar só pelo WhatsApp.

## Fica para quem constrói
Lista exata de pratos de exemplo e preços plausíveis para Americana-SP, textos, escolha final de fontes, desenho das ilustrações, microinterações, layout desktop.
