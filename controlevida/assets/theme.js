// Aplica o tema guardado neste aparelho antes do primeiro desenho, para não piscar o tema errado.
// É também a lista de temas que o app conhece: nome, resumo, fundo, se é claro, as cores da prévia e se já está pronto.
(function () {
  var T = window.CV_THEMES = {
    padrao: ['Padrão', 'Preto, com brilho', '#000000', false, true],
    suico: ['Suíço', 'Claro, grade e fios', '#f3f4f2', true, true],
    placar: ['Placar', 'Números gigantes', '#0e0f13', false, false],
    bento: ['Bento', 'Blocos coloridos', '#eeedf3', true, false],
    gamer: ['Gamer', 'HUD e missões', '#0c0719', false, false],
    minimalista: ['Minimalista', 'Só o essencial', '#fcfcfb', true, false],
    caderno: ['Caderno', 'Feito à mão', '#fbfbf7', true, false],
    creme: ['Creme', 'Preto e creme', '#0b0a09', false, true]
  };
  var apply = window.cvTheme = function (t, keep) {
    if (!T[t] || !T[t][4]) t = 'padrao';
    var d = document.documentElement, m = document.querySelector('meta[name=theme-color]'), c = document.querySelector('meta[name=color-scheme]');
    if (t === 'padrao') delete d.dataset.theme; else d.dataset.theme = t;
    if (T[t][3]) d.dataset.light = ''; else delete d.dataset.light;
    if (m) m.setAttribute('content', T[t][2]);
    if (c) c.setAttribute('content', T[t][3] ? 'light' : 'dark');
    if (keep) try { localStorage.setItem('cv-theme', t); } catch (e) {}
    return t;
  };
  var saved = 'padrao';
  try { saved = localStorage.getItem('cv-theme') || 'padrao'; } catch (e) {}
  apply(saved);
})();
