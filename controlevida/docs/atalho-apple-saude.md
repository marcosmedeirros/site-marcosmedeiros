# Atalho do iPhone: Apple Saúde no Controle Vida

Um atalho só, que roda de manhã e manda sono, passos, peso e (se você digitar) o tempo de tela de ontem.

## Antes

1. No app: Ajustes > Atalhos e Siri > ligar. Copie o **Endereço dos atalhos** e a **Chave dos atalhos**.
2. A chave funciona como senha. Não mande para ninguém nem cole em conversa.

## Montar o atalho (app Atalhos > + )

Adicione as ações nesta ordem:

1. **Buscar amostras de saúde**: Tipo *Sono*; filtro *Data de início* "está nas últimas 1 dias"; ordenar por *Data de início*, *mais antigas primeiro*; limite 1.
   Depois **Formatar data** dessa amostra (*Data de início*), formato personalizado `HH:mm`. Dê o nome **Dormiu**.
2. **Buscar amostras de saúde**: Tipo *Sono*; mesmo filtro; ordenar por *Data de término*, *mais recentes primeiro*; limite 1.
   **Formatar data** (*Data de término*), `HH:mm`. Nome **Acordou**.
3. **Buscar amostras de saúde**: Tipo *Passos*; *Data de início* "é ontem".
   **Calcular estatísticas**: *Soma*. Nome **Passos**.
4. (Opcional) **Buscar amostras de saúde**: Tipo *Peso*; mais recentes primeiro; limite 1. Nome **Peso**.
5. (Opcional) **Pedir entrada**: tipo *Número*, pergunta "Minutos de tela ontem?". Nome **Tela**.
   O número está em Ajustes do iPhone > Tempo de Uso > Ver toda a atividade > Ontem. A Apple não deixa o atalho ler isso sozinho.
6. **Dicionário** com as chaves:
   - `t` = a chave dos atalhos
   - `acao` = `saude`
   - `acordou` = variável Acordou
   - `dormiu` = variável Dormiu
   - `passos_ontem` = variável Passos
   - `peso_kg` = variável Peso (se usou)
   - `tela_ontem_min` = variável Tela (se usou)
7. **Obter conteúdo da URL**: URL = o endereço dos atalhos; Método *POST*; Corpo da solicitação *JSON*... ou *Arquivo* com o Dicionário.
8. (Opcional) **Mostrar notificação** com o campo `mensagem` da resposta.

Outros campos aceitos: `sono_min` (minutos dormidos), `agua_ml`, `passos` e `tela_min` (do próprio dia), `dia` (AAAA-MM-DD).

## Rodar sozinho

Atalhos > Automação > + > **Hora do dia** (por exemplo 08:00, todo dia) > Executar imediatamente > escolher o atalho.

O iPhone só libera os dados de saúde com o aparelho desbloqueado. Se a automação rodar com a tela bloqueada, ela falha; nesse caso use o gatilho **Alarme > é parado** ou rode o atalho pelo widget ao acordar. Se usar a pergunta do tempo de tela, o atalho precisa de você na hora de qualquer jeito.

## No app

Em cada hábito, "Marca sozinho":

- **Acordei até a hora do hábito**: usa a hora do hábito (ou a que está no nome, como "Acordar 07:30").
- **Deitei até a hora do hábito**: vale para a noite anterior; deitar depois da meia-noite não conta.
- **Bati os passos**: mínimo no "Número do automático" (padrão 8000), contando ontem.
- **Tempo de tela dentro do limite**: máximo de minutos no "Número do automático" (padrão 120), contando ontem.
