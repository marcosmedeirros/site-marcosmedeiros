<?php
declare(strict_types=1);
require_once __DIR__ . '/server/media.php';
cv_headers();

// Guarda-roupa: one photo per piece, with a name and a category; looks are sets of pieces, and each
// "usei hoje" is one row per piece and day. Like the progress photos, the files live outside
// public_html and are served only to the signed-in owner; they are not records, so no feed or widget
// carries them. The rules live in server/media.php, shared with the assistant's chat tools.

try {
    cv_schema();
    cv_session();
    $user = cv_user();
    if (!$user) cv_fail('Entre para continuar.', 401);
    $uid = $user['id'];
    $action = $_GET['action'] ?? 'list';
    $post = $_SERVER['REQUEST_METHOD'] === 'POST';
    $on = function (array $input): bool { if (!is_bool($input['on'] ?? null)) cv_fail('Informe on como verdadeiro ou falso.'); return $input['on']; };

    if ($action === 'file') {
        $row = isset($_GET['look']) ? (cv_closet_look_photo(cv_closet_own_look($uid, $_GET['look'])) ?? cv_fail('Foto não encontrada.', 404)) : cv_closet_own($uid, $_GET['id'] ?? '');
        $file = cv_closet_file($row, ($_GET['size'] ?? '') === 'thumb');
        if (!is_file($file)) $file = cv_closet_file($row);
        if (!is_file($file)) cv_fail('Peça não encontrada.', 404);
        header('Content-Type: ' . $row['mime']);
        header('Content-Length: ' . filesize($file));
        // Immutable per id and still behind the session.
        header('Cache-Control: private, max-age=604800, immutable');
        readfile($file);
        exit;
    }

    if ($action === 'upload' && $post) {
        cv_csrf();
        [$tmp, $mime] = cv_media_upload($_FILES['foto'] ?? null);
        cv_closet_add($uid, $tmp, $mime, $_POST['name'] ?? '', $_POST['category'] ?? '', 'web', $_POST['uso'] ?? '');
    } elseif ($action === 'update' && $post) {
        cv_csrf();
        $input = cv_input();
        cv_closet_update($uid, $input['id'] ?? '', $input['name'] ?? '', $input['category'] ?? '', $input['uso'] ?? null);
    } elseif ($action === 'use' && $post) {
        cv_csrf();
        $input = cv_input();
        cv_closet_set_use($uid, cv_closet_own($uid, $input['id'] ?? '')['id'], $input['uso'] ?? '');
    } elseif ($action === 'delete' && $post) {
        cv_csrf();
        cv_closet_delete($uid, cv_input()['id'] ?? '', 'web');
    } elseif ($action === 'wear' && $post) {
        cv_csrf();
        $input = cv_input();
        $row = cv_closet_own($uid, $input['id'] ?? '');
        cv_closet_wear($uid, $row['id'], cv_day($input['day'] ?? ''), $on($input));
    } elseif ($action === 'look_save' && $post) {
        cv_csrf();
        $saved = cv_closet_look_save($uid, cv_input());
    } elseif ($action === 'look_delete' && $post) {
        cv_csrf();
        cv_closet_look_delete($uid, cv_input()['id'] ?? '');
    } elseif ($action === 'look_photo' && $post) {
        cv_csrf();
        cv_closet_own_look($uid, $_POST['id'] ?? '');
        [$tmp, $mime] = cv_media_upload($_FILES['foto'] ?? null);
        cv_closet_look_set_photo($uid, $_POST['id'], $tmp, $mime);
    } elseif ($action === 'look_unphoto' && $post) {
        cv_csrf();
        cv_closet_look_clear_photo($uid, cv_input()['id'] ?? '');
    } elseif ($action === 'look_wear' && $post) {
        cv_csrf();
        $input = cv_input();
        cv_closet_own_look($uid, $input['id'] ?? '');
        $flag = $on($input);
        cv_closet_look_wear($uid, $input['id'], cv_day($input['day'] ?? ''), $flag);
    } elseif ($action !== 'list') cv_fail('Ação não encontrada.', 404);

    cv_json(['ok' => true, 'data' => cv_closet_list($uid) + (isset($saved) ? ['saved' => $saved] : [])]);
} catch (DomainException $e) {
    cv_json(['ok' => false, 'error' => $e->getMessage()], $e->getCode() ?: 400);
} catch (Throwable $e) {
    error_log('ControleVida closet: ' . get_class($e));
    cv_json(['ok' => false, 'error' => 'Não foi possível concluir. Tente novamente.'], 503);
}
