<?php
declare(strict_types=1);
require_once __DIR__ . '/server/life.php';
cv_headers();

// O PDF de cada livro. Fica fora de public_html e só sai daqui para quem está logado e é o dono.

try {
    cv_schema();
    cv_session();
    $user = cv_user();
    if (!$user) cv_fail('Entre para continuar.', 401);
    $uid = $user['id'];
    $action = $_GET['action'] ?? 'info';
    $post = $_SERVER['REQUEST_METHOD'] === 'POST';

    if ($action === 'file') {
        $r = cv_book_own($uid, $_GET['id'] ?? '');
        $file = cv_book_file($r['id']);
        if (empty($r['details']['file']) || !is_file($file)) cv_fail('Este livro não tem PDF.', 404);
        // O arquivo foi conferido na entrada e sai como PDF, nunca como página (nosniff); a política do site continua valendo.
        header('Content-Type: application/pdf');
        header('Content-Disposition: inline; filename="livro.pdf"');
        header('Content-Length: ' . filesize($file));
        header('Cache-Control: private, max-age=3600');
        readfile($file);
        exit;
    }
    if ($action === 'upload' && $post) {
        if (!$_POST && !$_FILES) cv_fail('PDF muito grande. Este servidor aceita até ' . (int)floor(cv_book_limit() / 1048576) . ' MB.', 413);
        cv_csrf();
        cv_limit('book:' . $uid, 40, 3600);
        $data = cv_book_upload($uid, $_POST['id'] ?? '', $_FILES['pdf'] ?? null);
    } elseif ($action === 'remove' && $post) {
        cv_csrf();
        $data = cv_book_unfile($uid, cv_input()['id'] ?? '');
    } elseif ($action === 'info') $data = ['max_bytes' => cv_book_limit()];
    else cv_fail('Ação não encontrada.', 404);

    cv_json(['ok' => true, 'data' => $data]);
} catch (DomainException $e) {
    cv_json(['ok' => false, 'error' => $e->getMessage()], $e->getCode() ?: 400);
} catch (Throwable $e) {
    error_log('ControleVida books: ' . get_class($e));
    cv_json(['ok' => false, 'error' => 'Não foi possível concluir. Tente novamente.'], 503);
}
