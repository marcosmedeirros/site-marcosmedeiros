<?php
declare(strict_types=1);
require_once __DIR__ . '/server/legacy.php';
require_once __DIR__ . '/server/statement.php';
require_once __DIR__ . '/server/chat.php';
require_once __DIR__ . '/server/push.php';
require_once __DIR__ . '/server/extras.php';
require_once __DIR__ . '/server/fit.php';
require_once __DIR__ . '/server/life.php';
cv_headers();
try {
    cv_session();
    $action = $_GET['action'] ?? 'bootstrap';
    $post = $_SERVER['REQUEST_METHOD'] === 'POST';
    if (!in_array($_SERVER['REQUEST_METHOD'],['GET','POST'],true)) cv_fail('Método não permitido.',405);
    // O chat manda fotos junto da mensagem; aí o corpo é um formulário, não JSON.
    $form = $post && str_starts_with(strtolower($_SERVER['CONTENT_TYPE'] ?? ''), 'multipart/form-data');
    if ($form && !$_POST && !$_FILES) cv_fail('As fotos passaram do limite de envio do servidor. Mande menos de cada vez.', 413);
    $input = $form ? $_POST : ($post ? cv_input() : $_GET);
    if ($post) cv_csrf();
    if ($action === 'session') cv_json(['ok'=>true,'data'=>['user'=>cv_user(),'csrf'=>$_SESSION['csrf']]]);
    if ($action === 'login' && $post) cv_json(['ok'=>true,'data'=>['user'=>cv_login(cv_text($input['email'] ?? '',190),cv_text($input['password'] ?? '',200),!empty($input['remember'])),'csrf'=>$_SESSION['csrf']]]);
    $user = cv_user();
    if (!$user) cv_fail('Entre para continuar.',401);
    $uid = $user['id'];
    if ($action === 'logout' && $post) {
        $_SESSION=[]; session_destroy();
        setcookie(session_name(),'',cv_cookie(1));
        cv_json(['ok'=>true]);
    }
    // Hábitos automáticos: confere ao abrir e depois de qualquer coisa salva. Nunca derruba a ação em si.
    $auto = function () use ($uid) { try { cv_auto_habits($uid); } catch (Throwable $e) { error_log('ControleVida auto: ' . get_class($e)); } };
    if ($action === 'bootstrap') $auto();
    if ($action === 'bootstrap') cv_json(['ok'=>true,'data'=>['user'=>$user,'today'=>date('Y-m-d'),'records'=>cv_list($uid),'settings'=>cv_settings_safe(cv_settings($uid))+['stats_from'=>cv_stats_from($uid)],'csrf'=>$_SESSION['csrf'],'mcp_url'=>cv_resource(),'score'=>cv_score($uid),'wallet'=>cv_wallet($uid)]]);
    if ($action === 'list') cv_json(['ok'=>true,'data'=>cv_list($uid,$input)]);
    if ($action === 'score') cv_json(['ok'=>true,'data'=>cv_score($uid,is_string($_GET['day'] ?? null) ? $_GET['day'] : null)]);
    if ($action === 'goals') cv_json(['ok'=>true,'data'=>cv_goals($uid,is_string($_GET['year'] ?? null) ? $_GET['year'] : date('Y'))]);
    if ($action === 'save' && $post) $data = cv_save($uid,$input);
    elseif ($action === 'mark' && $post) $data = cv_mark($uid,$input);
    elseif ($action === 'archive' && $post) $data = cv_mark($uid,$input,'web',true);
    elseif ($action === 'import' && $post) $data = cv_import_snapshot($uid,$input);
    elseif ($action === 'statement_preview' && $post) $data = ['rows' => cv_statement_parse($uid, cv_text($input['csv'] ?? '', 400000))];
    elseif ($action === 'statement_import' && $post) $data = cv_statement_import($uid, $input['rows'] ?? []);
    elseif ($action === 'reschedule' && $post) $data = cv_reschedule($uid,$input);
    elseif ($action === 'redeem' && $post) $data = cv_redeem($uid,$input);
    elseif ($action === 'season' && $post) { $data = cv_settings($uid); foreach (['season_start','stats_from'] as $k) if (($input[$k] ?? '') !== '') $data[$k] = cv_day($input[$k]); cv_save_settings($uid,$data); $data = ['season_start'=>$data['season_start'] ?? CV_SEASON_START,'stats_from'=>cv_stats_from($uid)]; }
    elseif ($action === 'chat_send' && $post) { cv_limit('chat:' . $uid, 40, 600); try { $data = cv_chat_send($uid, (string)($input['text'] ?? ''), fn() => cv_attach_incoming($uid)); }
        // O chat é só do dono da conta: o erro interno aparece para ele, em vez de um 'tente novamente' sem pista.
        catch (DomainException $e) { throw $e; }
        catch (Throwable $e) { error_log('ControleVida chat: ' . get_class($e) . ' ' . $e->getMessage() . ' @' . basename($e->getFile()) . ':' . $e->getLine()); cv_fail('O chat falhou no servidor (' . (new ReflectionClass($e))->getShortName() . ' em ' . basename($e->getFile()) . ':' . $e->getLine() . '): ' . mb_substr(preg_replace('/\s+/', ' ', $e->getMessage()), 0, 220), 503); } }
    elseif ($action === 'chat_file') {
        $row = cv_attach_row($uid, $_GET['id'] ?? '');
        $file = $row ? cv_attach_file($row, true) : '';
        if (!$row || !is_file($file)) cv_fail('Foto não encontrada.', 404);
        header('Content-Type: ' . (str_ends_with($file, '.v.jpg') ? 'image/jpeg' : $row['mime']));
        header('Content-Length: ' . filesize($file));
        header('Cache-Control: private, max-age=86400, immutable');
        readfile($file);
        exit;
    }
    elseif ($action === 'chat_history') $data = cv_chat_history($uid);
    elseif ($action === 'chat_usage') $data = cv_chat_usage($uid);
    elseif ($action === 'assistant' && $post) {
        $data = cv_settings($uid); $a = $data['assistant'] ?? [];
        if (array_key_exists('api_key', $input)) { $k = cv_text($input['api_key'], 400); if ($k !== '') $k = cv_assistant_key($k); if ($k === '') unset($a['api_key']); else $a['api_key'] = $k; cv_audit($uid, 'assistant.key', '', 'web'); }
        if (array_key_exists('chat_only', $input)) { if (!is_bool($input['chat_only'])) cv_fail('Informe chat_only como verdadeiro ou falso.'); $a['chat_only'] = $input['chat_only']; }
        $data['assistant'] = $a; cv_save_settings($uid, $data);
    }
    elseif ($action === 'game') $data = cv_game($uid,is_string($_GET['day'] ?? null) ? $_GET['day'] : null);
    elseif ($action === 'challenge' && $post) $data = cv_set_challenge($uid,$input);
    elseif ($action === 'wallet') $data = cv_wallet($uid);
    elseif ($action === 'networth') $data = cv_networth($uid);
    elseif ($action === 'brief') $data = cv_brief($uid,is_string($_GET['day'] ?? null) ? $_GET['day'] : null);
    elseif ($action === 'junk') $data = cv_junk_days($uid,cv_day($_GET['from'] ?? ''),cv_day($_GET['to'] ?? ''));
    elseif ($action === 'migrate' && $post) $data = cv_migrate_legacy($uid);
    elseif ($action === 'vacation' && $post) $data = cv_vacation($uid, $input);
    elseif ($action === 'fit') $data = cv_fit($uid);
    elseif ($action === 'fit_save' && $post) $data = cv_fit_save($uid, $input);
    elseif ($action === 'water' && $post) $data = cv_fit_water($uid, $input);
    elseif ($action === 'shopping' && $post) $data = cv_shopping($uid, $input);
    elseif ($action === 'focus' && $post) $data = ['record' => cv_focus($uid, $input), 'score' => cv_score($uid), 'wallet' => cv_wallet($uid)];
    elseif ($action === 'month') $data = cv_month_review($uid, is_string($_GET['month'] ?? null) ? $_GET['month'] : '');
    elseif ($action === 'journal' && $post) $data = ['record' => cv_journal($uid, $input)];
    elseif ($action === 'minimal' && $post) $data = cv_minimal($uid, $input);
    elseif ($action === 'book_progress' && $post) $data = cv_book_progress($uid, $input) + ['score' => cv_score($uid), 'wallet' => cv_wallet($uid)];
    elseif ($action === 'run_log' && $post) $data = cv_run_log($uid, $input);
    elseif ($action === 'chat_search') $data = cv_chat_search($uid, cv_text($_GET['q'] ?? '', 100));
    elseif ($action === 'meal_photo' && $post) { cv_limit('photo:' . $uid, 30, 3600); $data = cv_meal_photo($uid, $input); }
    elseif ($action === 'budgets' && $post) $data = cv_budgets($uid, $input);
    elseif ($action === 'push_key') $data = ['key' => cv_push_keys($uid)['public']];
    elseif ($action === 'push_subscribe' && $post) $data = cv_push_subscribe($uid, $input);
    elseif ($action === 'push_off' && $post) { $s = cv_settings($uid); $s['push']['subs'] = []; $s['reminders'] = cv_reminders($s['reminders'] ?? [], false); cv_save_settings($uid, $s); $data = ['devices' => 0]; }
    elseif ($action === 'reminders' && $post) { $s = cv_settings($uid); $s['reminders'] = cv_reminders(['on' => !empty($input['on'])] + $input + ($s['reminders'] ?? [])); cv_save_settings($uid, $s); $data = cv_reminders($s['reminders']); }
    elseif ($action === 'push_test' && $post) $data = cv_push_send($uid, ['title' => 'Controle Vida', 'body' => 'Lembretes ligados. É assim que eles vão chegar.', 'url' => '/controlevida/', 'tag' => 'test']);
    elseif ($action === 'settings' && $post) {
        $data = cv_settings($uid);
        $data['initial_balance_cents'] = cv_int($input['initial_balance_cents'] ?? 0,-99999999999,99999999999);
        if (!is_array($input['categories'] ?? null) || count($input['categories']) > 80) cv_fail('Categorias inválidas.');
        $data['categories'] = array_values(array_unique(array_filter(array_map(fn($v)=>cv_text($v,80),$input['categories']))));
        cv_save_settings($uid,$data);
    }
    // Aparência e módulos: só o que a tela mostra. Nenhum dado é apagado ao desligar um módulo.
    elseif ($action === 'prefs' && $post) {
        $data = cv_prefs($uid, $input);
    }
    elseif ($action === 'link' && $post) {
        $name = cv_enum($input['name'] ?? '',['calendar','widget','atalhos']);
        if (!is_bool($input['enable'] ?? null)) cv_fail('Informe enable como verdadeiro ou falso.');
        $data = cv_settings($uid); $key = $name . '_token';
        if ($input['enable']) { if (empty($data[$key])) $data[$key] = cv_secret(); }
        else unset($data[$key]);
        cv_save_settings($uid,$data);
        cv_audit($uid,'link.' . ($input['enable'] ? 'enable' : 'revoke'),$name,'web');
    }
    elseif ($action === 'connections') $data = cv_query('SELECT id,name,scope,created_at,expires_at FROM cv_tokens WHERE user_id=? ORDER BY created_at DESC',[$uid])->fetchAll();
    elseif ($action === 'revoke' && $post) { cv_query('DELETE FROM cv_tokens WHERE id=? AND user_id=?',[cv_text($input['id'] ?? '',40),$uid]); $data = ['revoked'=>true]; }
    elseif ($action === 'audit') $data = cv_query('SELECT action,source,happened_at FROM cv_audit WHERE user_id=? ORDER BY happened_at DESC LIMIT 50',[$uid])->fetchAll();
    elseif ($action === 'export') $data = ['format'=>'controlevida-backup-v1','exported_at'=>cv_now(),'records'=>cv_list($uid,['archived'=>true]),'settings'=>cv_settings_safe(cv_settings($uid))];
    else cv_fail('Ação não encontrada.',404);
    if ($post && in_array($action, ['save','mark','water','run_log','fit_save'], true)) $auto();
    cv_json(['ok'=>true,'data'=>is_array($data) && isset($data['categories']) ? cv_settings_safe($data) : $data]);
} catch (DomainException $e) { cv_json(['ok'=>false,'error'=>$e->getMessage()],$e->getCode() ?: 400); }
catch (Throwable $e) { error_log('ControleVida API: ' . get_class($e)); cv_json(['ok'=>false,'error'=>'Não foi possível concluir. Tente novamente.'],503); }
