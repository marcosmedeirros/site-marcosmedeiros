<?php
declare(strict_types=1);
require_once __DIR__ . '/server/core.php';
cv_headers();
$ready=true; $return='';
if (cv_config_file() === null) { header('Location: /controlevida/install.php'); exit; }
try {
    cv_session();
    if (cv_user() && isset($_SESSION['oauth_return'])) {
        $return=$_SESSION['oauth_return']; unset($_SESSION['oauth_return']);
        if (str_starts_with($return,'/controlevida/oauth.php?')) { header('Location: '.$return); exit; }
    }
} catch(Throwable $e) { $ready=false; http_response_code(503); }
?>
<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><meta name="theme-color" content="#000000"><meta name="color-scheme" content="dark"><meta name="robots" content="noindex,nofollow"><script src="assets/theme.js?v=<?=filemtime(__DIR__.'/assets/theme.js')?>"></script><title>Controle Vida</title><link rel="icon" href="/controlevida/assets/icons/icon-48.png" type="image/png" sizes="48x48"><link rel="icon" href="/controlevida/assets/icons/icon-192.png" type="image/png" sizes="192x192"><link rel="apple-touch-icon" href="/controlevida/assets/icons/apple-touch-icon.png"><link rel="manifest" href="manifest.webmanifest"><link rel="stylesheet" href="assets/app.css?v=<?=filemtime(__DIR__.'/assets/app.css')?>"><link rel="stylesheet" href="assets/themes.css?v=<?=filemtime(__DIR__.'/assets/themes.css')?>"><script src="assets/vendor/lucide.min.js" defer></script><script src="assets/app.js?v=<?=filemtime(__DIR__.'/assets/app.js')?>" defer></script></head>
<body>
<?php if(!$ready): ?><main class="login-box"><div class="brand-mark">CV</div><h1>Controle Vida</h1><p>A configuração do servidor está em andamento.</p><p class="muted">Seus dados ficam disponíveis depois que a instalação for concluída.</p></main><?php else: ?>
<div id="boot" class="boot" role="status">Abrindo seu dia...</div>
<main id="login" class="login-page" hidden><section class="login-box"><img class="profile-logo" src="/controlevida/assets/icons/icon-192.png" alt="Marcos Medeiros" width="48" height="48"><h1>Controle Vida</h1><form id="login-form"><label>E-mail<input name="email" type="email" autocomplete="username" required></label><label>Senha<span class="password-field"><input id="password" name="password" type="password" autocomplete="current-password" required minlength="8"><button class="icon-button" type="button" id="show-password" aria-label="Mostrar senha" title="Mostrar senha"><i data-lucide="eye"></i></button></span></label><label class="check-label"><input type="checkbox" name="remember" checked> Manter conectado neste aparelho</label><p id="login-error" class="error" role="alert"></p><button class="primary full" type="submit">Entrar <i data-lucide="arrow-right"></i></button></form><p class="login-footer"><i data-lucide="lock-keyhole"></i> Acesso pessoal</p></section></main>
<div id="shell" class="shell" hidden><button id="connection-status" class="connection-status" type="button" hidden></button><aside class="sidebar"><nav id="navigation" class="side-nav" aria-label="Navegação principal"></nav></aside><main id="main" tabindex="-1"></main><aside id="chat-side" class="chat-side" aria-label="Assistente"></aside><nav id="bottom-nav" class="bottom-nav" aria-label="Telas"></nav></div>
<dialog id="editor"><form id="record-form"><header class="dialog-header"><h2 id="editor-title">Novo registro</h2><button type="button" class="icon-button close-dialog" title="Fechar" aria-label="Fechar"><i data-lucide="x"></i></button></header><div id="editor-fields" class="dialog-content"></div><p id="form-error" class="error dialog-error" role="alert"></p><footer class="dialog-footer"><button type="button" class="secondary close-dialog">Cancelar</button><button class="primary" type="submit"><i data-lucide="check"></i>Salvar</button></footer></form></dialog>
<dialog id="note-sheet" class="paper" aria-label="Nota"><form id="note-form" autocomplete="off"><header class="dialog-header"><input class="paper-title" name="title" maxlength="200" placeholder="Título" aria-label="Título"><button type="button" class="icon-button close-dialog" title="Fechar" aria-label="Fechar"><i data-lucide="x"></i></button></header><div class="paper-body" id="paper-body"></div><footer class="paper-foot" id="paper-foot"></footer></form></dialog><dialog id="quick-menu"><header class="dialog-header"><h2>O que vamos registrar?</h2><button class="icon-button close-dialog" title="Fechar" aria-label="Fechar"><i data-lucide="x"></i></button></header><div id="quick-options" class="quick-options"></div></dialog>
<dialog id="moment" class="moment" aria-label="Conquista"></dialog><dialog id="train" class="train" aria-label="Treino em andamento"></dialog>
<div id="toast" role="status" class="toast" hidden></div>
<?php endif; ?>
</body></html>
