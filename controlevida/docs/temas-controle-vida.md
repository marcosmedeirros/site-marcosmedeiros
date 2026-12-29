# Controle Vida — temas trocáveis (base de design)

Canvas com as telas: https://claude.ai/code/artifact/24ee8a16-b51e-4005-9fb5-796443fa841a
(linha "Temas do app" + artboards B, C e D da linha de cima; o artboard "Desktop" mostra a Agenda no PC no tema Suíço).

## A ideia

O app ganha vários temas. As abas, os dados e as funções são sempre os mesmos
(Hoje · Agenda · Assistente · Fit · Dinheiro, e Você no avatar). O tema muda só a cara:
cor, tipografia, forma e o arranjo dos blocos. A troca fica em **Você → Temas**.

## Como está implementado

- `assets/theme.js` roda no `<head>`, antes do primeiro desenho: lê `cv-theme` do `localStorage`, põe
  `data-theme` no `<html>` (e `data-light` nos temas claros) e acerta `theme-color` e `color-scheme`.
  É também a lista de temas (`window.CV_THEMES`), com a marca de quais já estão prontos.
- `assets/themes.css` tem as fontes (`@font-face`), a tela Temas, a base comum dos temas claros
  (`:root[data-light]`) e um bloco por tema, que redefine as variáveis de `app.css` e rearruma os blocos.
- O HTML dos renderers é o mesmo em todos os temas. Ganchos usados pelo CSS: `.group.of-habits`,
  `[data-kind]` na linha, `h1.long` em títulos compridos, `.nav-<tela>` nos itens de navegação.
- A escolha fica na conta (`settings.theme`, ação `prefs` da API) e é espelhada no aparelho.
- Fontes em `assets/fonts/`, com as licenças em `assets/fonts/LICENCAS.md`; entram no cache do service worker.
- Em todos: `prefers-reduced-motion`, foco visível, alvo de toque de 44px ou mais e contraste AA.

## Tokens por tema

| Tema | Fundo | Superfície | Texto | Texto 2 | Destaque | Feito | Raio | Fonte de números/títulos | Fonte de texto |
|---|---|---|---|---|---|---|---|---|---|
| Padrão | `#000000` | `#0d0f12` | `#f5f7fa` | `#aab2be` | `#36b6ff` (brilho) | `#3df08c` (brilho) | 22px, pílulas | DIN Alternate / Bahnschrift | sistema |
| Suíço | `#f3f4f2` | `#ffffff` | `#111111` | `#5c605a` | `#1f3fff` | bloco `#111111` com texto branco | 0 | Inter Tight 800 | Inter Tight |
| Placar | `#0e0f13` | `#191b22` | `#ffffff` | `#a3a7b3` | `#e6ff3d` | bloco `#e6ff3d` com texto `#0e0f13` | 6px | Barlow Condensed 700/800 itálico | Barlow |
| Bento | `#eeedf3` | `#ffffff` | `#1b1a22` | `#56546a` | `#ffd35c` | pílula `#1b1a22` com texto branco | 26px | Bricolage Grotesque 800 | DM Sans |
| Gamer | `#0c0719` | `#1a1030` | `#f4efff` | `#b9a8e6` | `#ff3df0` | bloco `#3df0ff` com texto `#0c0719` | 0, borda 2px, sombra dura 5px | Press Start 2P / Silkscreen | Space Grotesk |
| Minimalista | `#fcfcfb` | — | `#1a1a1a` | `#666666` | nenhum | ponto preenchido `#1a1a1a` | 0 | Inter 200 | Inter 400 |
| Caderno | `#fbfbf7` + grade de pontos `#c3c9d6` | — | `#2b2b2b` | `#4a4a4a` | tinta `#1d3fa8` | marca-texto `#ffe45c` + riscado | irregular 4–7px | Caveat 700 | Patrick Hand |

Cores extras:
- Bento, um bloco por área: Manhã `#ffd35c`, Corpo `#ffa594`, Mente `#c3b4ff`, Casa `#ffffff`, Dinheiro `#a9e08a`, herói `#1b1a22`.
- Gamer: barra do dia `#ff3df0`, barra da semana `#3df0ff`, trilho `#34265c`, loja `#ffd23d`.
- Placar: bordas `#343743`.
- Suíço: fios `#111111` (fortes) e `#c9ccc6` (fracos).

O tema Creme (preto e creme) é anterior a esta lista e continua disponível.

## Arranjo do Hoje em cada tema

- **Padrão:** anel de pontos + barra da semana num cartão; hábitos em pílulas, 2 colunas.
- **Suíço:** título enorme, pontos à direita; hábitos em grade 3×3 com fios; tarefas em lista.
- **Placar:** número gigante itálico + barras por dia; hábitos em blocos de 2 colunas que acendem.
- **Bento:** blocos coloridos por área, com os hábitos dentro de cada um.
- **Gamer:** HUD com barras segmentadas; hábitos como "missões" em blocos de borda dura.
- **Minimalista:** lista simples com ponto; um número fino; abas só em texto.
- **Caderno:** lista de caderno com caixinha desenhada, riscado e marca-texto.

## Andamento

- Prontos: os sete (Padrão, Suíço, Placar, Bento, Gamer, Minimalista, Caderno) e o Creme.
- Conferidos logado em 375px e em 1440px: Hoje, marcar hábito, chat, Agenda, Fit, Dinheiro, Você e Ajustes.
- No Bento os blocos de cor seguem a parte do dia (manhã amarelo, dia coral, noite lilás), porque o Hoje agrupa os hábitos assim e não por área.
- No Minimalista os pontos de cada hábito não aparecem na linha (só o total do dia), como no desenho.
- As fontes de cada tema só são baixadas quando o tema é usado; o service worker guarda para funcionar sem internet.

## Módulos

Em Ajustes → Módulos dá para desligar partes do app: Agenda, Assistente, Treino, Alimentação, Dinheiro,
Metas, Recompensas, Guarda-roupa, Notas e Evolução. Desligar só tira das telas e dos menus; os dados
continuam guardados (`settings.modules_off`, pela mesma ação `prefs`).

## Tudo pelo chat

O que nas telas é botão também se pede na conversa com o assistente (Assistente, no menu):

- **Fotos**: o clipe ao lado do campo de texto manda até 6 fotos por mensagem. Cada foto chega ao assistente com um código; ele cadastra a peça do guarda-roupa (nome e categoria pelo que vê), guarda a foto de um look, salva foto de evolução ou registra o prato.
- **Guarda-roupa**: listar, renomear, mudar categoria, montar look, marcar que usou, apagar (só com pedido claro).
- **Treino e comida**: fichas, favoritas, metas de proteína e água, plano de corrida, água do dia, medidas (peso e cintura) e treino feito com cargas.
- **O app**: trocar o tema, ligar e desligar módulos, categorias de dinheiro, modo férias e orçamento do mês.

Como funciona por dentro: a foto anexada fica 7 dias em `data_dir/anexos` (a original e uma cópia menor), só para o dono logado. A cópia menor é a que vai para a API do Claude, junto da conversa do dia; a original é a que vira a peça, o look ou a foto de evolução. A mensagem guardada só aponta para a foto. Essas ferramentas existem só no chat do app (`server/chattools.php`), não no conector MCP, porque dependem da foto anexada. Código compartilhado com as telas: `server/media.php`.

Ficou de fora do chat: importar extrato do Nubank (arquivo CSV), ligar lembretes no celular (depende do aparelho) e o Quadro.

## Painel, lista de compras, foco, retrospectiva e pontos em dobro

- **Painel** (`#painel`): tudo numa tela, em blocos. Abre pelo ícone de grade ao lado do + em Hoje, no PC e no celular. O botão de ajuste escolhe quais blocos aparecem e a ordem; fica guardado na conta (`settings.panel`). Substitui o Quadro, que saiu dos menus (os cartões antigos continuam guardados).
- **Lista de compras** (Fit → Alimentação): uma lista só, que vai sendo riscada. "Puxar do cardápio" traz os ingredientes dos pratos da semana. Mora em `settings.fit.shopping`; ação `shopping` da API e ferramenta `lista_de_compras` do chat.
- **Modo foco**: cronômetro de 15, 25 ou 50 minutos preso a uma tarefa, hábito ou treino. No fim, os minutos ficam em `details.focus[dia]` e rendem 1 ponto a cada 5 minutos, até 10 por coisa no dia. Parar antes de 5 minutos não conta. O cronômetro só roda com o app aberto; se o app fechar, o tempo é creditado quando abrir de novo.
- **Retrospectiva do mês** (Você → Progresso): pontos, hábito mais firme, maior sequência, treinos, km, tarefas, foco, dias sem besteira, peso e dinheiro, com botão de salvar como imagem. Só conta do começo da contagem para cá.
- **Não falhe duas vezes**: hábito que não foi feito na última vez em que caía aparece no topo de Hoje e vale em dobro. É bônus: não aumenta o possível nem a meta da semana. Só olha do começo da contagem para cá.

## Livros, diário, dia mínimo, corridas e busca

- **Livros** (Você → Livros, módulo `livros`): estante em Lendo, Quero ler e Lidos. Cada livro é um registro `book` (autor, páginas, página atual, situação). O PDF fica fora do site, em `data_dir/livros/{id}.pdf`, e só sai por `books.php` para o dono logado; "Adicionar PDFs" cria um livro por arquivo. O tamanho máximo é o menor entre 100 MB e o limite de upload do PHP do servidor (aparece na tela). "Parei na página" (`book_progress`) soma as páginas no dia, fecha o livro na última página, anda a meta contada em livros e, se um hábito de leitura foi escolhido, marca esse hábito no dia. O PDF não entra pelo chat.
- **Diário** (Hoje e Você → Diário, módulo `diario`): uma linha e uma nota de 1 a 5 por dia, registro `journal`, ação `journal`. Aparece na retrospectiva do mês e o assistente lê com a ferramenta `diario`.
- **Dia mínimo** (Hoje): até 3 essenciais escolhidos; ao ativar, o resto que se repete e ainda não foi feito ganha folga hoje (`moves[dia]=''` e `minimal_days`), sai da conta e não quebra sequência. Até 2 por semana, só para o dia de hoje, e dá para desfazer. Mora em `settings.minimal`; ação `minimal`.
- **Corridas** (Fit → Treino → Corridas): registro rápido com dia, km e tempo (`run_log`, guarda `duration_s`), lista com ritmo por km, maior corrida, melhor ritmo e km do mês e do ano. As do Strava entram na mesma lista.
- **Busca** (lupa em Hoje, Ctrl+K ou tecla B): procura em tarefas, hábitos, agenda, treinos, refeições, notas, metas, dinheiro, livros, diário, guarda-roupa, lista de compras e nas conversas com o assistente (`chat_search`).
- Ferramentas novas do chat: `livros`, `diario`, `dia_minimo`, `registrar_corrida`. Blocos novos do Painel: Livros, Diário e Corridas.

## Só o Caderno é claro

A pedido do dono, Suíço, Bento e Minimalista passaram a ser escuros; o Caderno é o único tema claro. As cores da tabela lá de cima para esses três são as da primeira versão (clara) e ficaram como registro. As atuais estão no bloco de variáveis de cada tema em `assets/themes.css`:

- **Suíço:** fundo `#0e0f0e`, tinta `#f3f4f2`, acento `#7d92ff`. Mesma grade e mesmos fios; o que era "branco sobre preto" virou "fundo sobre a tinta".
- **Bento:** fundo `#121118`, superfícies `#1d1c26`, acento amarelo `#ffd35c`. Os blocos pastel continuam claros por dentro (uma regra devolve a paleta escura-sobre-cor dentro deles); a seleção, que era um bloco preto, virou bloco amarelo.
- **Minimalista:** fundo `#0d0d0c`, tinta `#ededea`, sem cor.

A base "sem brilho" (antes só `data-light`) agora vale também para esses três pelo nome do tema.

## Hoje mais limpo

- Os atalhos (tarefas sem dia, modo foco, semana inteira, dia difícil, retrospectiva) saíram do meio das listas e ficam juntos num bloco de botões (`.shortcuts`) no fim: depois do diário no celular, embaixo dos hábitos no PC.
- O resumo "Semana passada" não fica mais no topo: vai para depois das listas no celular e para a coluna do placar no PC.
- No PC, o número "X meta Y" embaixo do placar saiu, porque a pílula "Faltam X para a meta da semana" já diz o mesmo.

## A cada X dias, hábitos automáticos e desejos

- **A cada X dias** (`recurrence: interval`, `interval_days`): tarefa, hábito ou treino que conta desde a última vez feita. Atrasou, fica para hoje; dia que passou só conta se foi feito. Regra em `cv_interval_due` (servidor) e `intervalDue` (tela), iguais. Nas férias, ganha folga em todos os dias do período.
- **Hábito que se marca sozinho** (`details.auto`): `agua` (água do dia bateu a meta do Fit), `treino` (treino, corrida ou sessão feita no dia), `sem_besteira` (dia fechado, com refeição registrada e nenhuma besteira; marca no dia seguinte). `cv_auto_habits` roda ao abrir o app e depois de salvar; só marca, nunca desmarca, e respeita folga e "não fiz".
- **Desejos** (tipo `wish`, módulo `desejos`, Você > Desejos): preço, quanto já guardou, link, "Comprei" e "Virar recompensa". No chat, ferramenta `desejos`. É só acompanhamento.

## Apple Saúde pelo atalho

`atalhos.php`, ação `saude`: guarda em `settings.health[dia]` acordar, deitar (na noite anterior), sono, passos e tela; peso vira medida e água entra no Fit. Hábitos com `auto` `acordar`, `dormir`, `passos` e `tela` se marcam quando os dados chegam. Passo a passo em `docs/atalho-apple-saude.md`. Tempo de tela não tem leitura automática no iPhone: entra digitado.
