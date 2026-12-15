# Controle Vida — Remodelagem 2027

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
| Hábitos      | último marcado em 07/10               |
| Finanças     | 0 — tudo entrou por conversa com o assistente |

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
5. **Celular registra, PC revisa.** Ver seção 7.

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
- **Importador de extrato do Nubank** (ver seção 8, ainda não construído).

### Metas
Três blocos, nesta ordem:
- **Metas de 2027** — as grandes, poucas, definidas no começo do ano, visíveis o
  ano todo.
- **Objetivos** — os que surgem durante o ano, menores, com prazo curto.
- **Troféus** — concluídos, com data. As 16 metas fechadas de 2026 entram aqui.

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

Metas abertas hoje, para desenhar com conteúdo real: Ter um shape slim ·
Correr 10 km · Ler 6 livros · Ir na Arena do Grêmio · Viagem Uruguai ·
Conhecer Ametista do Sul · Ver vazamento da janela · Treinar 3x na semana.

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

- **Hábitos (6):** Acordar 07:30 · Tomar Levoide · Tomar 2L Água · Exercícios ·
  Leitura (22:00) · Dormir 22:30.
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

- **Design entrega:** telas em HTML e CSS estáticos, com os estados — dia cheio,
  dia vazio, dia furado, semana em andamento, lista longa, lista vazia — nos dois
  layouts.
- **Integração entrega:** ligação com a API existente, regras de pontuação no
  servidor, campo novo de meta/objetivo, e o importador de extrato.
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
  "habits":  [ { "id": "…", "title": "Tomar 2L Agua", "weight": "leve", "streak": 9, "best": 21 } ]
}
```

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
  "trophies": [ "concluídos no ano, mais recente primeiro" ] }
```

- `details.scope` = `ano` | `objetivo`. Meta do ano vence sozinha em 31/12 do seu ano;
  objetivo tem prazo próprio (`day`). Nova meta nasce `objetivo`. O editor precisa
  ganhar esse seletor.
- Troféu = meta concluída. A data está em `details.completed_at`.
  Metas concluídas antes desta versão aparecem como troféu sem data.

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
