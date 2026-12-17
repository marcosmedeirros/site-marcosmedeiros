# Controle Vida — Remodelagem 2027

> **Atenção (16/12/2026):** a visão do produto mudou, ver `visao-2027.md`. Não use
> este documento como briefing do Fable: as seções 2, 3 e 10 estão superadas. O
> briefing novo sai depois que o funcional estiver pronto.

Briefing de design. Quem executa o visual recebe este documento; a integração no app
fica por conta de quem mantém o código.

## 1. O problema que estamos resolvendo

Não é estética. É abandono.

Medição dos 67 dias entre 08/10/2026 e 14/12/2026, direto do banco:

| Tela         | Registros feitos pelo dono no período |
|--------------|---------------------------------------|
| Alimentação  | 1                                     |
| Treinos      | 2                                     |
| Agenda       | 1 (outros 5 vieram num único dia)     |
| Notas        | 3 no ano inteiro                      |
| Hábitos      | quase todo dia de 01/11 a 19/11; depois, dois em 08/12 e nada mais |
| Finanças     | 0 — tudo entrou por conversa com o assistente |

O padrão não é abandono de uma vez. São **ciclos**: semanas de uso firme (em
novembro até nasceram hábitos novos, "Zero delivery" e "Tomar whey"), depois
semanas de silêncio, depois uma volta. Em 15/12 fazia 26 dias sem uso regular
(o último registro, isolado, foi em 08/12).
O app vai ser aberto muitas vezes por alguém que está voltando.

Um único registro espontâneo no período veio pelo atalho do Siri no iPhone
("Registrado pelo iPhone"), não pela interface.

Conclusão: o app pede trabalho demais e devolve pouco. Doze telas, formulário por
registro, nada que chame de volta no dia seguinte. Ele perde para a conversa, que
custa uma frase.

**Objetivo do redesenho: reduzir o custo de registrar e dar um motivo para voltar
amanhã.** Não é adicionar função. É tirar.

## 2. Princípios

1. **Nada de novo.** Tudo que aparece já existe no app hoje, só reagrupado.
2. **Marcar custa um toque.** Se precisa de formulário, falhou.
3. **O dia ruim é o estado principal.** Desenhe primeiro a tela de quem furou:
   ela não pode julgar, não pode ficar vermelha, e precisa mostrar que a semana
   ainda é alcançável. A tela do dia perfeito é a fácil.
4. **Nada zera.** Nenhum número volta a zero de forma punitiva.
5. **Voltar é fácil.** Depois de dias ou semanas fora, o app recebe de volta sem
   cobrar: nada de pilha de pendências atrasadas, nada de "você perdeu 26 dias".
   Semana nova, conta nova; a melhor marca de cada hábito continua à vista.
6. **Celular registra, PC revisa.** Ver seção 7.

## 3. As cinco telas

De doze para cinco. Nenhum dado é apagado; as telas que saem da navegação
continuam existindo no banco.

### Hoje
O que o dono faz todo dia. É a tela que abre.
- Hábitos do dia, um toque cada, com **combo da rotina matinal** (botão único que
  marca Acordar, Levoide, Água e Exercícios de uma vez).
- Tarefas do dia.
- Lançar gasto rápido: valor, descrição, categoria. Três campos, sem navegar.
- Pontuação do dia e barra da semana (seção 5).

### Semana
- Tarefas por dia, sete colunas, mais uma coluna **"Sem dia"** para o que não
  tem data — hoje essas tarefas ficam invisíveis.
- Matriz 7 dias × hábitos, cada célula clicável.
- Eventos da semana.

### Finanças
- Saldo acumulado, entradas e saídas do mês.
- Lista de lançamentos, filtro entrada/saída, edição inline.
- Saídas por categoria.
- **Importador de extrato do Nubank** (o servidor já está pronto, ver seção 11).

### Metas
Três blocos, nesta ordem:
- **Metas de 2027** — as grandes, poucas, definidas no começo do ano, visíveis o
  ano todo.
- **Objetivos** — os que surgem durante o ano, menores, com prazo curto.
- **Troféus** — concluídos no ano, com data.
- **Antes de 2027** — vitrine à parte, discreta, com as 19 metas concluídas antes
  de o app guardar datas (Terminar faculdade, Fazer mestrado, Correr 5 km…).
  Elas não têm ano, então não entram na contagem de troféus de 2027.

Também abriga as notas e as fotos de evolução.

### Ajustes
MCP, Strava, Atalhos do iPhone, assinatura de calendário, widget do Scriptable,
backup, categorias, saldo inicial, registros arquivados.

### Sai da navegação
Alimentação, Treinos, Agenda, Evolução, Histórico e Quadro. Os dados ficam.
Treino vira hábito marcável ("Exercícios") e o Strava preenche sozinho quando
conectado. Qualquer uma volta se fizer falta.

## 4. Metas, objetivos e troféus

Distinção nova no registro de meta: campo separando **ano** de **objetivo**.
O resto da estrutura já existe.

- Meta de ano: sem prazo curto, vive o ano inteiro.
- Objetivo: criado a qualquer momento, com prazo.
- Concluir qualquer um dos dois gera troféu, com a data da conclusão.

Conteúdo real em 15/12/2026, para desenhar:

- **Abertas (4):** Ter um shape slim · Correr 10 Kms · Ler 6 livros · Ir na Arena
  do Grêmio. Nenhuma meta de 2027 foi criada ainda: o bloco "Metas de 2027" nasce
  **vazio** e precisa de um estado vazio que convide a criar as primeiras.
- **Antes de 2027 (19):** Ir na UFSM aos domingos · Correr 5kms · Trocar celular ·
  Terminar faculdade · Viagem Internacional · Viagem para Gramado · Treinar 3x na
  semana · Comprar aspirador robo · Arrumar meu site · Achar hoobies · Definir
  emprego e rotina · Organizar rotina de tarefas de casa · Viagem para Torres ·
  Ver vazamento janela · Comprar um notebook · Ter uma rotina definida · Fazer
  mestrado · Melhorar sono · Comprar um ar condicionado.

## 5. Pontuação

Decisão: pontos acumulados, **não** sequência pura. Sequência zera quando se fura
um dia, e para quem abandona isso vira a desculpa para largar de vez. Ponto não
zera — um dia ruim custa pontos, não custa tudo.

Sem OVR, sem nível, sem placar fictício.

### Regras
- **Os pontos saem do que já é marcado.** Nenhum registro adicional.
- **Três pesos:** leve 5 · normal 10 · pesado 20. Tudo nasce normal; o dono ajusta
  um ou outro (Exercícios pesado, Água leve). Não existem nove números para
  calibrar.
- **A meta real é da semana, não do dia.** Meta diária sozinha transforma uma
  terça ruim em fracasso; meta semanal deixa compensar na quinta.
- A meta da semana nasce em torno de **70% do total possível** — dá para bater
  furando dois dias. Alvo que exige perfeição é alvo abandonado na primeira gripe.
- **Sequência existe, mas discreta:** ao lado do hábito ("9 dias"), guardando a
  melhor marca já atingida, para que quebrar não apague o histórico.

### O que aparece na tela
Um número no dia. Uma barra na semana. Uma sequência por hábito. Só.

## 6. Dados reais para desenhar

Não use exemplo genérico. Um layout bonito com 3 hábitos quebra com 9.

- **Hábitos (9), na ordem do dono:** Acordar 07:30 · Tomar Levoide · Tomar whey ·
  Exercícios · Tomar 2L Agua · Leitura (22:00) · Max 2h Celular · Zero delivery ·
  Dormir 22:30. A lista de hábitos do Hoje tem de caber com os 9.
- **Tarefas recorrentes da casa (10):** Passar pano · Varrer apartamento · Tirar
  lixo · Lavar panos e tanque · Limpar banheiro · Compras da semana · Limpar
  cozinha · Barba · Foto da semana · Limpar armários e geladeira (mensal).
- **Categorias financeiras (8):** Casa · Cartão · Alimentação · Transporte ·
  Saúde · Lazer · Outros · Salários.
- **Lançamentos reais de dezembro:** Residencial Morada do Leste R$ 396,47 ·
  Pagamento de fatura R$ 715,05 · RGE R$ 176,50 · Bulldog Barn Bar R$ 160,90 ·
  Supermercado Bertagnol R$ 9,88 · 99 corrida R$ 15,17.
- **Volume real do mês:** cerca de 21 lançamentos, R$ 2.070,34 em saídas.
- **Tarefas sem dia existem** e precisam de lugar.

## 7. Celular e PC

Um código só, dois desenhos, trocando por largura de tela. Não são dois apps.

|                | Celular                                   | PC                                              |
|----------------|-------------------------------------------|-------------------------------------------------|
| Serve para     | registrar no momento                      | revisar e planejar                              |
| Abre em        | Hoje                                      | painel com semana, finanças e hábitos juntos    |
| Hábitos        | pílulas de um toque                       | matriz 7 dias × hábitos                         |
| Finanças       | saldo, últimos lançamentos, botão lançar  | tabela cheia, categorias, importador            |
| Navegação      | 4 abas embaixo, alcance do polegar        | barra lateral com as 5 telas                    |
| Registro       | bottom sheet de dois toques               | formulário inline                               |

## 8. Visual

Inspiração aceita, cópia não.

**Fica:** preto de verdade como fundo, cards densos, hairlines finas, uma cor de
destaque só, troca de tema por cor (vermelho, azul, dourado, roxo-lima) via
variável CSS, combo matinal de um toque, gasto em três segundos, metas como
troféus.

**Sai:** OVR, XP inventado com números fixos, jargão de jogo em tudo
("matchday", "missões"), Tailwind por CDN, fontes carregadas em tempo de execução,
e as duas telas duplicadas na mesma página.

Motivo técnico dos três últimos: o app hoje é CSS próprio sem build e abre rápido
no celular, que é onde mais se usa. Carregar framework e fontes externas em tempo
de execução piora exatamente o caso principal.

## 9. O que não pode quebrar

Tudo isto funciona hoje e precisa continuar funcionando:

- Conexão MCP (o assistente escreve e lê registros).
- Strava (importa treino sozinho).
- Atalhos e Siri no iPhone — único canal de registro espontâneo medido.
- Assinatura de calendário (iPhone e Google).
- Widget do Scriptable na tela de início.
- Exportar dados, importar backup, registros arquivados.
- Exportar CSV das finanças e exportar agenda em .ics.
- Login, sessão e CSRF.

## 10. Divisão do trabalho

- **Design entrega:** telas em HTML e CSS estáticos, nos dois layouts, com estes
  estados:
  - dia cheio · dia vazio · dia furado · semana em andamento;
  - **voltando depois de semanas fora** (`days_away` alto; em 15/12 eram 7 dias desde a última marcação
    e 26 desde o último uso regular).
    É o estado mais provável na primeira abertura. Sequências em 0 com a melhor
    marca ao lado, semana zerada, nenhuma pendência antiga empilhada, um convite
    curto para marcar a primeira coisa do dia;
  - lista longa (9 hábitos, 70 lançamentos no mês) · lista vazia (Metas de 2027
    no primeiro dia);
  - prévia do extrato do Nubank: linhas desmarcadas e o motivo de cada uma.
- **Integração entrega:** já feito no servidor (seção 11). Falta ligar as telas
  do design ao JS e incluir os seletores de peso e de tipo de meta no editor.
- O design não toca em PHP, no JS de integração nem nas rotas.

## 11. O que o servidor já entrega

Pronto e testado. O design desenha em cima destes dados; não precisa inventar campo.

### Pontuação — `bootstrap.score` (ou `api.php?action=score&day=AAAA-MM-DD`)

```json
{
  "week":    { "from": "2026-12-14", "to": "2026-12-20" },
  "earned":  120, "possible": 410, "target": 290,
  "today":   { "day": "2026-12-15", "earned": 30, "possible": 60 },
  "days":    [ { "day": "2026-12-14", "earned": 50, "possible": 60 }, "… 7 dias, segunda a domingo" ],
  "habits":  [ { "id": "…", "title": "Tomar 2L Agua", "weight": "leve", "streak": 9, "best": 21 } ],
  "last_mark": "2026-12-08", "days_away": 7
}
```

- `last_mark` é o último dia em que algo foi marcado; `days_away`, quantos dias
  se passaram desde então (`null` se nunca). É o que liga o estado de retorno.

- `target` é a meta da semana: ~70% do `possible`, arredondado de 5 em 5.
- `streak` é a sequência atual; `best` é a melhor marca de sempre e nunca diminui.
- Um dia ainda aberto não quebra a sequência. Só o dia que passou sem marcar.
- Contam: hábitos, tarefas, e treinos planejados (recorrentes). Treino avulso
  registrado é diário, não compromisso: não pontua.
- Peso editável em hábito, tarefa e treino: `details.weight` = `leve` | `normal` | `pesado`.
  Tudo nasce `normal`. O editor precisa ganhar esse seletor.

### Metas — `api.php?action=goals&year=2027`

```json
{ "year": "2027", "goals": [ "metas do ano" ], "objectives": [ "objetivos abertos, por prazo" ],
  "trophies": [ "concluídos no ano, mais recente primeiro" ],
  "hall": [ "concluídos antes de existir data: a vitrine Antes de 2027" ] }
```

- `details.scope` = `ano` | `objetivo`. Meta do ano vence sozinha em 31/12 do seu ano;
  objetivo tem prazo próprio (`day`). Nova meta nasce `objetivo`. O editor precisa
  ganhar esse seletor.
- Troféu = meta concluída. A data está em `details.completed_at`.
  Metas concluídas antes desta versão não têm data e vêm em `hall`, em qualquer ano.

### Importador do Nubank — tela de Finanças

1. `POST api.php?action=statement_preview` com `{ "csv": "<conteúdo do arquivo>" }`
   devolve `rows`, uma linha por lançamento:
   `day, amount_cents, direction, title, category, description, already, not_spending, refunded`.
2. A tela mostra a prévia. **Vêm desmarcadas:** `already` (já importado),
   `not_spending` (aplicação, resgate, Pix para a própria conta) e `refunded`
   (compra e estorno que se anulam). Título e categoria são editáveis.
3. `POST api.php?action=statement_import` com `{ "rows": [ "as linhas marcadas" ] }`
   devolve `{ "created": 3, "skipped": 0 }`. Reimportar o mesmo arquivo não duplica.

Estados que o design precisa prever: arquivo que não é do Nubank (erro), tudo já
importado (nada a fazer), prévia longa (um mês tem 50 a 90 linhas).

## 12. Antes de ligar a pontuação (decisão do dono, não do design)

A semana de hoje teria uns **820 pontos possíveis**: 630 dos 9 hábitos, 130 das
tarefas semanais e 60 do plano de treino. Parte disso é compromisso que não existe
mais, e conta como possível sem nunca poder ser ganho: a meta de 70% nasceria
inalcançável. Revisar antes de ligar. Nada aqui foi arquivado; arquivar é
reversível em Ajustes.

| Item | Repete | Última marcação | Por que revisar |
|---|---|---|---|
| Treino de casa — peito e abdômen | ter, qui, sáb | 10/10 | O próprio plano diz "fase de casa até o fim de outubro" |
| Corrida (plano Time Híbrido) | seg | 05/10 | Plano de outubro |
| Bicicleta | qua | nunca | Nunca marcada |
| Futebol (treino) | sex | 09/10 | Duplicado: também existe como tarefa |
| Futebol (tarefa) | sex | 30/10 | Duplicado: também existe como treino |
| Lançar finanças | dia 1 | 01/11 | O importador do Nubank pode substituir |
| Reunião Softa | seg | 16/11 | Trabalho: deve render ponto pessoal? |
| Barba · Limpar banheiro · Compras da semana · Limpar cozinha | semanal | fim de out. | Sem marcação há 6 semanas |

Pesos sugeridos para começar: Exercícios **pesado**; Tomar 2L Agua e Tomar
Levoide **leve**; o resto normal.
