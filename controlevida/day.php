<?php
declare(strict_types=1);
require_once __DIR__ . '/server/life.php';
cv_headers();

// A foto do dia, da linha do tempo. Como as de evolução, fica fora de public_html e só chega a
// quem está logado: nunca vai para o calendário, o widget ou um link.

try {
    cv_schema();
    cv_session();
    $user = cv_user();
    if (!$user) cv_fail('Entre para continuar.', 401);
    $uid = $user['id'];
    $action = $_GET['action'] ?? '';
    $post = $_SERVER['REQUEST_METHOD'] === 'POST';

    if ($action === 'file') {
        $day = cv_day($_GET['day'] ?? '');
        $r = cv_list($uid, ['kind' => 'journal', 'from' => $day, 'to' => $day])[0] ?? null;
        if (!$r || empty($r['details']['photo'])) cv_fail('Foto não encontrada.', 404);
        $file = cv_day_file($r, ($_GET['size'] ?? '') === 'thumb');
        if (!is_file($file)) $file = cv_day_file($r);
        if (!is_file($file)) cv_fail('Foto não encontrada.', 404);
        header('Content-Type: ' . explode(' ', $r['details']['photo'])[0]);
        header('Content-Length: ' . filesize($file));
        // O endereço leva a versão da foto; trocar a foto troca o endereço.
        header('Cache-Control: private, max-age=86400');
        readfile($file);
        exit;
    }

    if ($action === 'upload' && $post) {
        cv_csrf();
        cv_limit('dayphoto:' . $uid, 60, 3600);
        [$tmp, $mime] = cv_media_upload($_FILES['foto'] ?? null);
        $record = cv_day_photo($uid, cv_day(($_POST['day'] ?? '') !== '' ? $_POST['day'] : date('Y-m-d')), $tmp, $mime);
    } elseif ($action === 'delete' && $post) {
        cv_csrf();
        $record = cv_day_photo_clear($uid, cv_day(cv_input()['day'] ?? ''));
    } else cv_fail('Ação não encontrada.', 404);

    cv_json(['ok' => true, 'data' => ['record' => $record]]);
} catch (DomainException $e) {
    cv_json(['ok' => false, 'error' => $e->getMessage()], $e->getCode() ?: 400);
} catch (Throwable $e) {
    error_log('ControleVida day: ' . get_class($e));
    cv_json(['ok' => false, 'error' => 'Não foi possível concluir. Tente novamente.'], 503);
}
