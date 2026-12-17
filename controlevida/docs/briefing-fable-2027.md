# Controle Vida 2027 — Briefing de design para o Fable 5.2

Este é o documento que o Fable recebe. O produto está descrito em `visao-2027.md`;
aqui está o que desenhar e construir, com o que já existe no servidor. Todo o
funcional está pronto e testado: o trabalho é o visual, o movimento e as telas.

## 1. Em uma frase

Um app escuro, mínimo e vivo, com o Claude dentro: **você fala, ele registra; as
telas mostram.** Cara de jogo pela resposta ao toque, não por número demais.

## 2. Quem usa e o problema que o design resolve

Marcos, desenvolvedor, Santa Maria/RS. Usa o app em **ciclos**: semanas firmes, depois
some, depois volta. O abandono nunca foi falta de função, é o custo de registrar. Por
isso:

- **Registrar custa uma frase** (o chat) ou **um toque** (marcar). Formulário só para
  corrigir.
- **Voltar é fácil:** depois de dias fora, a tela recebe bem, sem pilha atrasada e
  sem vermelho. O servidor entrega `score.days_away` para isso.
- **Nada zera de forma punitiva:** o desafio conta dias cumpridos, não seguidos;
  sequência mostra também a melhor marca.

## 3. Referência visual

10 imagens do app **Pattrn** em `controlevida/.private/referencias-pattrn/` (fora do
Git). Inspiração, não cópia: nada da marca, do nome ou dos layouts dele. Também o
mockup antigo do dono (preto, acento vermelho `#FF2E4C`) — só como lembrança do gosto.

O que tirar:
- **Preto de verdade** no fundo; cartões grafite com borda sutil e cantos bem redondos.
- **Um destaque elétrico com brilho** que só aparece no que está ativo ou cumprido.
  Verde com brilho = feito. Laranja = sequência. Vermelho só para "atrasado", raro.
  O acento atual do app é `--accent:#d8343a`; pode mudar se a paleta pedir.
- **Número grande como herói:** um arco de progresso com "45/60" no centro.
- **Pílulas de estado** ("no caminho", "46 dias") com o brilho da cor.
- **Mapa de quadradinhos** para dias (desafio, hábitos, dias limpos).
- Tipografia sem serifa, pesada nos números e leve nos rótulos.

O nosso por cima:
- **Movimento como recompensa:** marcar enche o anel e os pontos sobem para a barra da
  semana; bater a meta da semana dispara uma comemoração curta; trocar uma recompensa
  tem seu próprio momento.
- Transições de app no celular (troca de aba, abrir detalhe, folha de baixo).
- Respeitar `prefers-reduced-motion`.

## 4. Plataformas

- **Celular = app de verdade.** PWA instalada na tela de início do iPhone: tela cheia,
  `safe-area`, barra de abas embaixo, gestos (arrastar para marcar/desfazer, folha de
  baixo que fecha arrastando), toque com resposta imediata.
- **PC:** o mesmo app em painéis lado a lado, com o chat fixo à direita. O PC é para
  revisar semana e mês; o celular, para registrar e marcar.

## 5. As telas

Navegação no celular, 5 abas: **Hoje · Agenda · ✦ Assistente · Fit · Dinheiro**, e o
avatar no topo abre **Você**. No PC, as mesmas áreas na lateral.

| Tela | O que mostra | De onde vêm os dados |
|---|---|---|
| **Hoje** | Rotina da manhã num toque; hábitos e tarefas do dia; próximos eventos; pontos do dia e barra da semana; estado de volta quando `days_away` ≥ 3 | `bootstrap` (records, score, wallet) |
| **Assistente** | O chat: histórico contínuo, separadores por dia, "pensando…", confirmação curta do que foi salvo | `chat_history`, `chat_send` |
| **Agenda** | Calendário único de tarefas e eventos, semana e mês; coluna "sem dia"; **mudar de dia / folga** de um compromisso que se repete | records + `reschedule` |
| **Fit** | Treino da semana (plano × feito, com trocas de dia); alimentação do dia; **calendário das besteiras** (mapa, quadrado aceso = dia limpo) e sequência de dias limpos | records, `game.junk` |
| **Dinheiro** | Gastos do mês por categoria; importar extrato do Nubank (já existe); **patrimônio**: saldo em conta + investido, e a linha das fotos | records (o app soma o mês no navegador; `brief.finance_month` tem o mesmo resumo), `statement_*`, `networth` |
| **Você** | Metas do ano e objetivos com **marcos** e **ritmo** (no caminho/adiantado/atrasado); troféus e "Antes de 2027"; **desafio de 60 dias** (arco 45/60 + mapa); **áreas da vida**; **padrão da semana**; **carteira e loja de recompensas**; notas e listas; **o que o assistente sabe** (memórias); Ajustes | `game`, `goals`, `wallet`, records |

O que já existe e continua: Quadro (post-its, `#miro`), Evolução (fotos), Strava,
Atalhos do iPhone, widget Scriptable, feed .ics, importador do Nubank, Ajustes. Podem
ganhar o visual novo; não podem quebrar.

### Estados que precisam de desenho
- Primeiro uso (nada cadastrado) e dia vazio.
- **Voltando depois de semanas fora** (`days_away` alto): boas-vindas, semana nova,
  melhor marca à vista. Nunca uma lista do que ficou para trás.
- Meta da semana batida (comemoração) e quase batida.
- Recompensa sem saldo ("faltam 120 pontos") e recompensa trocada.
- Chat: sem chave cadastrada; pensando; erro; resposta com registro feito.
- Modo **"só o chat"** (`settings.assistant.chat_only`): o app abre direto no chat,
  com as telas a um toque.
- Offline (o app já mostra o estado da conexão).

## 6. Regras técnicas (não negociáveis)

- **Sem build e sem framework.** JavaScript puro em `assets/app.js` (cada tela é uma
  função que devolve HTML; ver `renderers`) e CSS em `assets/app.css`.
- **CSP estrita:** `script-src 'self'; style-src 'self'; img-src 'self' data:`.
  Nada de CDN, Tailwind por CDN, Google Fonts ou estilo inline em atributo `style`.
  Fonte nova = arquivo em `assets/` servido pelo próprio site. Ícones: Lucide local
  (`assets/vendor/lucide.min.js`, `icon('nome')`).
- **Acessível:** botões de verdade, `aria-label`, contraste AA, foco visível, alvo de
  toque ≥ 44px.
- **Os testes continuam verdes:** `npm test` (24 testes). O servidor não precisa mudar;
  se precisar, a regra do servidor vem primeiro e o teste junto.
- Registros que as telas ainda não desenham ficam em `S.side` (memory, reward,
  snapshot) para nenhuma lista tropeçar em tipo desconhecido. As telas novas passam a
  usá-los.
- Formulários do editor mandam só os campos que mostram; o servidor preserva peso,
  área, marcos, trocas de dia e besteira quando o campo não vem.

## 7. Contrato do servidor (api.php?action=…)

Todas as respostas são `{ok, data}`; POST exige o cabeçalho `X-CSRF-Token`.

| Ação | Método | Dados |
|---|---|---|
| `bootstrap` | GET | `records`, `settings` (com `assistant.configurado` e `assistant.chat_only`), `score`, `wallet`, `today` |
| `save` / `mark` / `archive` | POST | criar/editar; concluir num dia; arquivar/restaurar (com `revision`) |
| `reschedule` | POST | `{id, revision, from, to?, undo?}` — sem `to` é folga |
| `score` | GET `&day=` | semana seg–dom: `possible`, `earned`, `target`, `days[7]`, `habits[{streak,best}]`, `last_mark`, `days_away` |
| `wallet` | GET | `balance`, `earned`, `bonus`, `weeks_hit`, `spent`, `history[]`, `season_start` |
| `redeem` | POST | `{id, revision}` de uma recompensa → `{reward, wallet}`; sem saldo: erro "Faltam N pontos" |
| `game` | GET `&day=` | `map[60]{day,ratio}`, `habits[{id,title,area,days[60]: 1/0/null}]`, `areas[{area,ratio}]`, `week_pattern[7]`, `goals[{milestones,current,days_left,linked,pace,status}]`, `challenge{title,start,end,days,kept,grid}`, `junk{days,clean_streak}` |
| `challenge` | POST | `{start, days, habit_ids, title?}` |
| `goals` | GET `&year=` | `goals`, `objectives`, `trophies`, `hall` |
| `networth` | GET | `latest{cash_cents,invested_cents,total_cents,accounts}`, `line[]` |
| `junk` | GET `&from=&to=` | `{dia: [títulos]}` |
| `brief` | GET `&day=` | o resumo do dia que o assistente recebe |
| `chat_send` | POST | `{text}` → `{reply, changed[], usage}`; se `changed` não vier vazio, recarregar `bootstrap` |
| `chat_history` | GET | `[{day, role: user/assistant/note, text}]` |
| `chat_usage` | GET | tokens por dia (para medir o custo) |
| `assistant` | POST | `{api_key?, chat_only?}` |
| `statement_preview` / `statement_import` | POST | importador do Nubank (já tem tela) |

Tipos de registro: `transaction, task, event, habit, workout, meal, note, goal, card,
memory, reward, snapshot`. Pesos: leve 5, normal 10, pesado 20. Meta semanal ≈ 70%.
Bônus de semana batida: 100. Temporada da carteira começa em 01/01/2027.
Áreas da vida: `corpo, mente, pessoal, casa, dinheiro, trabalho`.

## 8. Dados reais para os mockups

Use os do dono (não invente uma pessoa): hábitos Acordar 07:30, Tomar Levoide, Tomar
whey, Exercícios (pesado), Tomar 2L Água, Leitura 22:00, Max 2h Celular, Zero delivery,
Dormir 22:30. Treino de casa ter/qui/sáb (pesado), Corrida seg, Futebol sex. Metas:
Ter um shape slim, Correr 10 km, Ler 6 livros, Ir na Arena do Grêmio. Recompensas de
exemplo: Pizza 600 pontos, Tênis 5.000. Uma semana boa rende uns 600 pontos.

## 9. Entrega esperada

1. As telas da seção 5 no celular e no PC, com os estados da seção 5.
2. Sistema visual em variáveis CSS (cores, raios, sombras/brilhos, tipografia,
   durações de animação) no topo de `app.css`.
3. As animações da seção 3.
4. `npm test` verde e o app funcionando logado (Hoje, marcar hábito, chat, Ajustes).
