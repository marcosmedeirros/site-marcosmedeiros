# Controle Vida 2027 — Visão do produto

Documento de produto. Vem antes do design: o briefing do Fable sai daqui.
Substitui as seções 2, 3 e 10 de `redesign-2027.md` (princípios, telas, divisão
do trabalho). Continuam valendo de lá: a medição de uso (seção 1), os dados reais
(seção 6), o que não pode quebrar (seção 9), o contrato do servidor (seção 11) e a
revisão antes de ligar a pontuação (seção 12).

## 1. A ideia em uma frase

Um app da vida inteira com o Claude dentro: **você fala, ele registra, lembra e
responde; as telas servem para ver.**

## 2. Por que assim

A medição mostrou que o abandono nunca foi falta de função. É o custo de registrar.
Tudo que entrou de outubro a dezembro veio por conversa, porque conversar custa uma
frase e o formulário custa uma tela.

O uso vem em **ciclos**: semanas firmes (01/11 a 19/11 quase todo dia), depois
silêncio, depois volta. O app tem de ser bom no dia da volta.

Com o chat no centro, ter mais áreas deixa de pesar: área nova é algo a mais para
**ver**, não um formulário a mais para **preencher**.

## 3. Princípios

1. **Falar vale mais que preencher.** Todo registro pode nascer de uma frase.
   Formulário existe para corrigir, não para começar.
2. **A tela mostra, o chat faz.** As telas são painéis; a ação principal é conversar
   ou tocar uma vez.
3. **Voltar é fácil.** Depois de dias fora, nada de pilha atrasada, nada de cobrança.
   Semana nova, conta nova, melhor marca à vista.
4. **Nada zera de forma punitiva.** Dia ruim custa pontos, não custa tudo.
5. **Recompensa de verdade.** Ponto vira coisa do mundo real: pizza, tênis.
6. **Escuro, mínimo, vivo.** Pouca cor, muito espaço, e movimento que responde ao
   que você fez.

## 4. O assistente — o coração do app

### Onde ele está
- **No app:** no celular, a aba do meio; no PC, um painel lateral sempre à mão.
- **Fora do app:** continua funcionando pelo app do Claude, pelo conector MCP que já
  existe. Os dois leem e escrevem no mesmo banco.

### O que ele faz
| Pedido | Exemplo | Resultado |
|---|---|---|
| Registrar | "amanhã reunião às 10, e tenho que tirar o lixo" | Um evento e uma tarefa, confirmados numa linha, com desfazer |
| Marcar | "tomei o Levoide e acordei 7:30" | Dois hábitos marcados, pontos somados |
| Perguntar | "quanto gastei com delivery em novembro?" | Resposta com o número e de onde ele saiu |
| Acompanhar | "como foi meu treino na semana?" | Plano × feito, sem julgamento |
| Orientar | "o que janto hoje?" | Sugestão de personal e nutricionista, respeitando as regras dele |
| Lembrar | "anota que eu não como salada" | Vai para a memória |

Regras fixas do assistente:
- Registra só o que foi dito ou confirmado. Na dúvida, pergunta em uma linha.
- Ações que apagam ou arquivam pedem confirmação. Dinheiro ele só registra, nunca move.
- Alimentação é qualitativa: descrição e reflexão, sem contar calorias.

### Memória
- Guardada no banco do próprio app. É do dono, não de um fornecedor.
- Fatos sobre a pessoa: "não come salada", "toma Levoide em jejum", "fase de treino
  leve até criar o hábito", "esposa", "joga futebol às sextas".
- Visível e editável em **Você → O que o assistente sabe**. Nada escondido.
- Ao fim de cada semana, o assistente escreve um resumo curto que vira memória.

### Conversa contínua (pedido do dono, 16/12/2026)
- O dono pretende falar com o app **todos os dias**. Toda conversa fica guardada,
  e o assistente busca nas anteriores quando precisa ("o que eu disse do joelho?").
- Começo de cada conversa: o assistente recebe a memória, o resumo do dia e o
  resumo da semana anterior. Ele sabe o histórico sem a pessoa repetir nada.
- Pelo chat dá para **editar tudo** que o app tem.
- **Modo "só o chat":** uma opção em Ajustes faz o app abrir direto na conversa,
  com as telas a um toque. Para quem quiser viver só no chat.

### Dia flexível (pedido do dono, 16/12/2026)
"Um dia não consigo, posso mudar." Um compromisso que se repete pode trocar de dia
só naquela semana ("terça não deu, faço na quarta") ou virar folga. O dia de origem
sai da conta dos pontos e o de destino entra; não quebra a sequência nem o desafio.
Pronto no servidor (`cv_reschedule`, ferramenta `mudar_dia`).
### Falar primeiro
Um chat dentro de um site não puxa conversa sozinho. Para isso:
- **Notificações do app instalado** (PWA no iPhone a partir do iOS 16.4): resumo da
  manhã às 8h e "como foi o dia?" às 21h. Tocar abre o chat já na pergunta.
- **Claude Duet**, opcional, se o conector funcionar lá.

### Custo
O chat usa a API do Claude, paga pelos créditos mensais da API que o plano Max
inclui (resgatados no claude.ai, usados numa conta do Console). Antes de ligar,
medir quanto custa um dia típico de conversa e mostrar o número. Escolha de modelo
e de esforço sai dessa medição.

## 5. As telas

### Celular — navegação de app
Barra de abas embaixo, cinco posições:

**Hoje · Agenda · ✦ Chat · Fit · Dinheiro**

E o avatar no topo abre **Você** (metas, troféus, recompensas, notas, ajustes).

### PC
Mesmas áreas, em painéis lado a lado, com o chat fixo à direita. O PC é para revisar
a semana e o mês; o celular é para registrar e marcar.

### Hoje
- Rotina da manhã num toque (Acordar, Levoide, Água, Exercícios de uma vez).
- Hábitos do dia, tarefas do dia, próximos eventos.
- Pontos do dia e barra da semana.
- Estado de volta quando `days_away` é alto.

### Agenda
- **Calendário único de tarefas e eventos**: semana e mês, com tarefas e eventos
  juntos e diferenciados só pela forma (evento tem hora e lugar; tarefa tem check).
- Coluna "sem dia" para tarefas sem data.
- Já existe: assinatura de calendário (.ics). Depois: Lembretes do iPhone pelos Atalhos.

### Fit — a área de foco
- **Treino da semana:** plano × feito, dia a dia. Strava preenche sozinho (já existe).
- **Alimentação por dia:** o que comeu, por refeição.
- **Calendário das besteiras:** mês com os dias de besteira marcados. Sai da própria
  refeição, com uma marca "besteira", que o chat põe quando você conta
  ("comi um hambúrguer" → besteira). Mostra a sequência de dias limpos.
- **Saúde da Apple:** pelos Atalhos do iPhone, numa automação diária que manda passos,
  sono e treinos registrados no relógio. Um site não lê a Saúde direto.

### Dinheiro
- Gastos do mês por categoria. Importador do Nubank (pronto).
- **Patrimônio:** saldo em conta + total investido, Nubank e Mercado Pago.
  - O extrato traz aplicações e resgates, não saldo nem rendimento.
  - Por isso o patrimônio vem de **fotos periódicas**, ditas no chat
    ("hoje tenho 3.200 na conta e 12 mil investido"), guardadas com data. O gráfico
    é a linha dessas fotos.
- Mercado Pago: começa pela foto no chat; importador quando o formato do extrato
  for conferido.
- Pix entre as próprias contas (Nubank ↔ Mercado Pago) não conta como gasto
  (o importador já reconhece).

### Você
- **Metas do ano** (2027) e **objetivos** (até um trimestre). Concluir vira troféu
  com data. "Antes de 2027" guarda as 19 antigas.
- **Recompensas** (seção 6).
- **Notas e listas:** filmes, mercado, coisas soltas. Lista é nota com itens marcáveis.
- **O que o assistente sabe** (memória).
- Ajustes e conexões.

## 6. Pontos e recompensas

Os pontos já existem no servidor: pesos 5/10/20, meta semanal de ~70%, sequência com
melhor marca. O que entra:

- **Saldo de pontos:** tudo que foi ganho, menos o que foi trocado. Nunca fica negativo
  e nunca expira.
- **Bônus da semana:** bater a meta semanal rende um bônus fixo.
- **Loja:** o dono cria as recompensas e o preço. Trocar desconta do saldo e fica no
  histórico ("Pizza — trocada em 12/03").

Calibragem inicial (ajustar depois da primeira semana real): com ~820 pontos possíveis
por semana e meta de ~575, uma semana boa rende uns 600.

| Recompensa | Preço sugerido | Equivale a |
|---|---|---|
| Pizza | 600 | uma semana boa |
| Tênis | 5.000 | uns dois meses consistentes |

## 7. A camada de jogo

Inspirada no Pattrn (referência do dono, seção 8). Cada peça foi escolhida porque
**não pune quem volta**:

- **Desafio de 60 dias.** O dono escolhe os hábitos e o período; o placar conta
  **dias cumpridos, não dias seguidos** ("45/60"). Furar um dia não zera nada.
  Primeiro desafio sugerido: 01/01 a 01/03/2027.
- **Mapa de dias.** Grade de quadradinhos, um por dia, mais forte quanto mais foi
  cumprido. Mostra o padrão em ciclos sem apontar dedo. Serve para hábitos, para o
  desafio e para o calendário das besteiras (ali, quadrado aceso = dia limpo).
- **Marcos das metas.** Meta grande dividida em passos com prazo: "Correr 10 km" vira
  5 km → 7 km → 10 km. A tela mostra o marco atual, os próximos e os dias que faltam.
- **Meta ligada a hábitos.** "Ter um shape slim" ligada a Exercícios e Zero delivery:
  a meta mostra se o ritmo dos hábitos está **no caminho, adiantado ou atrasado**.
- **Áreas da vida.** Corpo, Mente, Casa, Dinheiro, Trabalho: o ritmo de cada área nos
  últimos 30 dias, em porcentagem. É o "RPG da vida". Decisão em aberto: a porcentagem
  cai quando a pessoa some; mostrar como "ritmo recente", nunca como nível ou nota.
- **Padrão da semana.** Qual dia da semana mais fura ("as sextas caem"). Vira assunto
  para o assistente, não alarme.
- **Pontos e recompensas** (seção 6) amarram tudo.

## 8. Visual

Referência do dono: **Pattrn** (10 imagens em `controlevida/.private/referencias-pattrn/`,
fora do Git). É inspiração, não cópia: nada da marca, do nome ou dos layouts dele.

O que tirar de lá:
- **Preto de verdade** no fundo, cartões grafite com borda sutil e cantos bem redondos.
- **Um destaque elétrico com brilho** (no Pattrn, azul): o brilho só aparece no que
  está ativo ou cumprido. Verde com brilho para "feito", laranja para sequência,
  vermelho só para "atrasado", com parcimônia.
- **Número grande como herói da tela:** um arco de progresso com "45/60" no centro.
- **Tipografia** sem serifa, pesada nos números e leve nos rótulos.
- **Pílulas** para estado ("no caminho", "46 dias"), com o brilho da cor.

E o nosso por cima:
- **Movimento como recompensa:** marcar enche o anel e os pontos sobem para a barra da
  semana; bater a meta dispara uma comemoração curta; trocar uma recompensa tem seu
  próprio momento.
- **Cara de jogo pela resposta ao toque**, não por número demais.
- Respeitar "reduzir movimento" do sistema.

## 9. Plataformas

- **Celular:** PWA instalado na tela de início. Tela cheia, ícone próprio, abas
  embaixo, gestos, notificações.
- **PC:** o mesmo app, layout em painéis.
- **Depois:** widgets (o Scriptable já existe; nativo só com app de loja), Muse da Meta
  (aceita conectores; conferir se aceita conector próprio).

## 10. Já existe × novo

| Já existe | Novo |
|---|---|
| Tarefas, eventos, hábitos, treinos, refeições, notas, metas | Chat no app com memória |
| Importador do Nubank, categorias, saldo do mês | Patrimônio (fotos) e Mercado Pago |
| Pontos, meta semanal, sequências, troféus | Saldo de pontos, bônus, loja de recompensas |
| Metas do ano e objetivos | Marcos das metas, meta ligada a hábitos, desafio de 60 dias |
| Histórico de hábitos | Mapa de dias, áreas da vida, padrão da semana |
| Strava, Atalhos do iPhone, feed .ics, widget Scriptable | Saúde da Apple pelos Atalhos, notificações |
| MCP com OAuth | Calendário único, calendário das besteiras, listas |

## 11. Ordem de construção

Decisão do dono (16/12/2026): **construir todo o funcional primeiro, design por
último.** Enquanto isso, as telas novas entram funcionais e simples, no visual atual;
o Fable 5.2 desenha o app já completo, com dados e estados reais.

0. **Limpeza (com o dono):** revisar os compromissos mortos e os pesos
   (`redesign-2027.md`, seção 12). Sem isso a pontuação nasce errada.
1. **Chat no app + memória.** O coração. Inclui medir o custo.
2. **Fit:** marca de besteira, plano × feito, Saúde pelos Atalhos.
3. **Dinheiro:** patrimônio por fotos, Mercado Pago.
4. **Jogo:** saldo de pontos, bônus e loja de recompensas; desafio de 60 dias;
   mapa de dias; marcos e metas ligadas a hábitos; áreas da vida; padrão da semana.
5. **Agenda única e listas.**
6. **Notificações** da manhã e da noite.
7. **Design com o Fable 5.2:** briefing novo escrito a partir deste documento e do que
   foi construído, com as imagens de referência do dono. Depois, integração das telas.
8. **Depois:** widgets e Muse.

## 12. Decisões em aberto

- Áreas da vida: quais áreas, e se a porcentagem aparece (ela cai quando a pessoa some).
- Primeiro desafio de 60 dias: quais hábitos e se começa em 01/01.
- Preços das recompensas: a tabela acima é ponto de partida.
- Formato do extrato do Mercado Pago.
- Modelo e esforço do chat: saem da medição de custo.
