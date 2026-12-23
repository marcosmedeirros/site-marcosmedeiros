<?php
declare(strict_types=1);
require_once __DIR__ . '/server/media.php';
cv_headers();

// Progress photos. They live outside public_html, are served only to the signed-in owner, and are
// deliberately kept out of the records table: that way they never reach the calendar feed or the
// widget. A body photo is the one thing here that must not travel by link. The assistant only
// touches them when the person sends one in the chat and asks to keep it (server/media.php).

try {
    cv_schema();
    cv_session();
    $user = cv_user();
    if (!$user) cv_fail('Entre para continuar.', 401);
    $uid = $user['id'];
    $action = $_GET['action'] ?? 'list';
    $post = $_SERVER['REQUEST_METHOD'] === 'POST';

    if ($action === 'file') {
        $row = cv_query('SELECT * FROM cv_photos WHERE id=? AND user_id=?', [cv_text($_GET['id'] ?? '', 40), $uid])->fetch();
        if (!$row) cv_fail('Foto não encontrada.', 404);
        $file = cv_photo_file($row);
        if (!is_file($file)) cv_fail('Foto não encontrada.', 404);
        header('Content-Type: ' . $row['mime']);
        header('Content-Length: ' . filesize($file));
        // Immutable per id and still behind the session.
        header('Cache-Control: private, max-age=3600');
        readfile($file);
        exit;
    }

    if ($action === 'upload' && $post) {
        cv_csrf();
        [$tmp, $mime] = cv_media_upload($_FILES['foto'] ?? null);
        cv_photo_add($uid, $tmp, $mime, cv_day($_POST['day'] ?? date('Y-m-d')), 'web');
    } elseif ($action === 'delete' && $post) {
        cv_csrf();
        cv_photo_delete($uid, cv_input()['id'] ?? '', 'web');
    } elseif ($action !== 'list') cv_fail('Ação não encontrada.', 404);

    cv_json(['ok' => true, 'data' => cv_photo_list($uid)]);
} catch (DomainException $e) {
    cv_json(['ok' => false, 'error' => $e->getMessage()], $e->getCode() ?: 400);
} catch (Throwable $e) {
    error_log('ControleVida photos: ' . get_class($e));
    cv_json(['ok' => false, 'error' => 'Não foi possível concluir. Tente novamente.'], 503);
}
