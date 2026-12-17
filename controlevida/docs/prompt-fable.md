# Prompt para rodar o Fable 5.2

Abra o Claude Code na pasta `site-marcosmedeiros`, escolha o modelo **Fable 5.2** e
cole o texto abaixo.

---

Você vai fazer o redesign do Controle Vida, o app pessoal em `controlevida/`. Todo o
funcional já está pronto e testado no servidor; o trabalho é o visual, o movimento e
as telas, no celular e no PC.

Leia antes, nesta ordem:
1. `controlevida/docs/briefing-fable-2027.md` — o briefing: telas, estados, regras
   técnicas e o contrato do servidor. É a fonte da verdade.
2. `controlevida/docs/visao-2027.md` — a visão do produto, para entender o porquê.
3. As 10 imagens em `controlevida/.private/referencias-pattrn/` — referência visual.
   Inspiração, não cópia.
4. `controlevida/assets/app.js` e `controlevida/assets/app.css` — o app de hoje.

Regras:
- JavaScript puro e CSS, sem build, sem framework, sem CDN (a CSP bloqueia).
- Não mude o servidor (`*.php`, `server/`) sem necessidade; se mudar, com teste.
- Rode `cd controlevida && npm test` ao fim de cada etapa; tem de ficar verde.
- Abra o app logado e confira no celular (375px) e no PC: Hoje, marcar hábito, chat,
  Agenda com troca de dia, Fit, Dinheiro, Você, Ajustes.
- Trabalhe numa branch `redesign-2027` e não faça push; eu reviso antes.

Comece me mostrando o sistema visual (cores, tipografia, raios, brilho, movimento) e a
tela Hoje no celular. Depois siga tela a tela.
