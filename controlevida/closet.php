<?php
declare(strict_types=1);
require_once __DIR__ . '/server/records.php';
cv_headers();

// Guarda-roupa: one photo per piece, with a name and a category; looks are sets of pieces, and each
// "usei hoje" is one row per piece and day. Like the progress photos, the files
// live outside public_html and are served only to the signed-in owner; they are not records, so no
// feed, widget or assistant tool carries them.

const CV_CLOSET_TYPES = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];
const CV_CLOSET_CATS = ['', 'camiseta', 'camiseta:curta', 'camiseta:longa', 'camiseta:regata', 'bermuda', 'calca', 'tenis', 'casaco', 'acessorio'];
// The first version had broader groups. The ones with an exact match move; the rest go back to "sem categoria".
const CV_CLOSET_OLD = ['cima' => 'camiseta', 'calcado' => 'tenis', 'baixo' => '', 'outro' => ''];
const CV_CLOSET_LOOKS = 200;
const CV_CLOSET_MAX = 12582912;  // 12 MB a file
const CV_CLOSET_SIDE = 1200;     // the piece opened on its own
const CV_CLOSET_THUMB = 420;     // the tile in the grid
const CV_CLOSET_LIMIT = 800;     // pieces per person

function cv_closet_dir(): string {
    $dir = cv_config()['data_dir'] . '/roupas';
    if (!is_dir($dir) && !@mkdir($dir, 0700, true)) cv_fail('Não foi possível guardar a foto.', 500);
    return $dir;
}

function cv_closet_file(array $row, bool $thumb = false): string {
    return cv_closet_dir() . '/' . $row['id'] . ($thumb ? '.t' : '') . '.' . (CV_CLOSET_TYPES[$row['mime']] ?? 'jpg');
}

function cv_closet_scale($image, int $side) {
    $big = max(imagesx($image), imagesy($image));
    if ($big <= $side) return $image;
    $w = max(1, (int)round(imagesx($image) * $side / $big)); $h = max(1, (int)round(imagesy($image) * $side / $big));
    $out = imagecreatetruecolor($w, $h);
    imagealphablending($out, false); imagesavealpha($out, true);
    imagecopyresampled($out, $image, 0, 0, 0, 0, $w, $h, imagesx($image), imagesy($image));
    return $out;
}

// Re-encodes the piece and its thumbnail. Cut-out photos keep their transparent background, and
// re-encoding drops the EXIF block. Returns the stored mime, or '' when the server cannot edit images
// and the original was kept as it came.
function cv_closet_save(string $source, string $id, string $mime): string {
    $base = cv_closet_dir() . '/' . $id;
    $data = file_get_contents($source);
    if (!function_exists('imagecreatefromstring')) {
        if (file_put_contents($base . '.' . CV_CLOSET_TYPES[$mime], $data, LOCK_EX) === false) cv_fail('Não foi possível guardar a foto.', 500);
        return '';
    }
    $image = @imagecreatefromstring($data);
    if (!$image) cv_fail('Não consegui ler essa imagem. Tente JPEG ou PNG.');
    if (function_exists('exif_read_data') && $mime === 'image/jpeg') {
        $exif = @exif_read_data($source);
        $turn = [3 => 180, 6 => -90, 8 => 90][$exif['Orientation'] ?? 0] ?? 0;
        if ($turn !== 0) { $rotated = @imagerotate($image, $turn, 0); if ($rotated) $image = $rotated; }
    }
    if (!imageistruecolor($image)) imagepalettetotruecolor($image);
    imagealphablending($image, false); imagesavealpha($image, true);
    $webp = function_exists('imagewebp');
    $alpha = $mime !== 'image/jpeg';
    $stored = $webp ? 'image/webp' : ($alpha ? 'image/png' : 'image/jpeg');
    $ext = CV_CLOSET_TYPES[$stored];
    foreach (['' => CV_CLOSET_SIDE, '.t' => CV_CLOSET_THUMB] as $tag => $side) {
        $out = cv_closet_scale($image, $side);
        $file = $base . $tag . '.' . $ext;
        $ok = $webp ? imagewebp($out, $file, 84) : ($alpha ? imagepng($out, $file, 7) : imagejpeg($out, $file, 86));
        if (!$ok) { @unlink($base . '.' . $ext); @unlink($base . '.t.' . $ext); cv_fail('Não foi possível guardar a foto.', 500); }
    }
    return $stored;
}

function cv_closet_list(string $uid): array {
    $pieces = cv_query('SELECT id,name,category,created_at FROM cv_closet WHERE user_id=? ORDER BY created_at DESC, id DESC', [$uid])->fetchAll();
    $worn = [];
    foreach (cv_query('SELECT piece_id, COUNT(*) AS n, MAX(day) AS last FROM cv_closet_wear WHERE user_id=? GROUP BY piece_id', [$uid]) as $w) $worn[$w['piece_id']] = $w;
    foreach ($pieces as &$p) {
        if (isset(CV_CLOSET_OLD[$p['category']])) {
            $p['category'] = CV_CLOSET_OLD[$p['category']];
            cv_query('UPDATE cv_closet SET category=? WHERE id=? AND user_id=?', [$p['category'], $p['id'], $uid]);
        }
        $p['wears'] = (int)($worn[$p['id']]['n'] ?? 0); $p['last'] = $worn[$p['id']]['last'] ?? '';
    }
    unset($p);
    $looks = cv_query('SELECT id,name,pieces,photo,created_at FROM cv_closet_looks WHERE user_id=? ORDER BY created_at DESC, id DESC', [$uid])->fetchAll();
    // The photo column holds "mime version"; the client only needs the version, to tell a new photo from the old one.
    foreach ($looks as &$l) { $l['pieces'] = json_decode($l['pieces'], true) ?: []; $l['photo'] = explode(' ', $l['photo'])[1] ?? ''; }
    return ['pieces' => $pieces, 'looks' => $looks];
}

// A look may carry one photo of the person wearing it, kept beside the pieces under the look's own id.
function cv_closet_look_photo(array $look): ?array {
    $mime = explode(' ', $look['photo'])[0];
    return $mime === '' ? null : ['id' => $look['id'], 'mime' => $mime];
}
function cv_closet_look_unphoto(array $look): void {
    $row = cv_closet_look_photo($look);
    if ($row) { @unlink(cv_closet_file($row)); @unlink(cv_closet_file($row, true)); }
}
function cv_closet_upload(): array {
    $file = $_FILES['foto'] ?? null;
    if (!$file || ($file['error'] ?? 1) !== UPLOAD_ERR_OK) cv_fail('Envie uma imagem.');
    if ($file['size'] > CV_CLOSET_MAX) cv_fail('Imagem muito grande. O limite é 12 MB.', 413);
    if (!is_uploaded_file($file['tmp_name'])) cv_fail('Envio inválido.');
    $mime = (string)(new finfo(FILEINFO_MIME_TYPE))->file($file['tmp_name']);
    if (!isset(CV_CLOSET_TYPES[$mime])) cv_fail('Formato não aceito. Use JPEG, PNG ou WebP.');
    return [$file['tmp_name'], $mime];
}

// A piece is worn at most once a day.
function cv_closet_wear(string $uid, string $piece, string $day, bool $on): void {
    cv_query('DELETE FROM cv_closet_wear WHERE user_id=? AND piece_id=? AND day=?', [$uid, $piece, $day]);
    if ($on) cv_query('INSERT INTO cv_closet_wear (id,user_id,piece_id,day) VALUES (?,?,?,?)', [cv_id(), $uid, $piece, $day]);
}

try {
    cv_schema();
    cv_session();
    $user = cv_user();
    if (!$user) cv_fail('Entre para continuar.', 401);
    $uid = $user['id'];
    $action = $_GET['action'] ?? 'list';
    $post = $_SERVER['REQUEST_METHOD'] === 'POST';
    $own = fn($id) => cv_query('SELECT * FROM cv_closet WHERE id=? AND user_id=?', [cv_text($id ?? '', 40), $uid])->fetch() ?: cv_fail('Peça não encontrada.', 404);
    $ownLook = fn($id) => cv_query('SELECT * FROM cv_closet_looks WHERE id=? AND user_id=?', [cv_text($id ?? '', 40), $uid])->fetch() ?: cv_fail('Look não encontrado.', 404);

    if ($action === 'file') {
        $row = isset($_GET['look']) ? (cv_closet_look_photo($ownLook($_GET['look'])) ?? cv_fail('Foto não encontrada.', 404)) : $own($_GET['id'] ?? '');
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
        [$tmp, $mime] = cv_closet_upload();
        if ((int)cv_query('SELECT COUNT(*) FROM cv_closet WHERE user_id=?', [$uid])->fetchColumn() >= CV_CLOSET_LIMIT) cv_fail('O guarda-roupa chegou ao limite de ' . CV_CLOSET_LIMIT . ' peças.');
        $name = cv_text($_POST['name'] ?? '', 80); $category = cv_enum($_POST['category'] ?? '', CV_CLOSET_CATS);
        $id = cv_id();
        $stored = cv_closet_save($tmp, $id, $mime);
        cv_query('INSERT INTO cv_closet (id,user_id,name,category,mime,created_at) VALUES (?,?,?,?,?,?)', [$id, $uid, $name, $category, $stored ?: $mime, cv_now()]);
        cv_audit($uid, 'closet.add', $id, 'web');
    } elseif ($action === 'update' && $post) {
        cv_csrf();
        $input = cv_input();
        $row = $own($input['id'] ?? '');
        cv_query('UPDATE cv_closet SET name=?, category=? WHERE id=? AND user_id=?', [cv_text($input['name'] ?? '', 80), cv_enum($input['category'] ?? '', CV_CLOSET_CATS), $row['id'], $uid]);
    } elseif ($action === 'delete' && $post) {
        cv_csrf();
        $row = $own(cv_input()['id'] ?? '');
        @unlink(cv_closet_file($row)); @unlink(cv_closet_file($row, true));
        cv_query('DELETE FROM cv_closet WHERE id=? AND user_id=?', [$row['id'], $uid]);
        cv_query('DELETE FROM cv_closet_wear WHERE piece_id=? AND user_id=?', [$row['id'], $uid]);
        // A look keeps going without the piece, and goes away when it was the last one.
        foreach (cv_query('SELECT id,pieces FROM cv_closet_looks WHERE user_id=?', [$uid])->fetchAll() as $l) {
            $ids = json_decode($l['pieces'], true) ?: [];
            if (!in_array($row['id'], $ids, true)) continue;
            $ids = array_values(array_diff($ids, [$row['id']]));
            if ($ids) cv_query('UPDATE cv_closet_looks SET pieces=? WHERE id=? AND user_id=?', [json_encode($ids), $l['id'], $uid]);
            else { cv_closet_look_unphoto($ownLook($l['id'])); cv_query('DELETE FROM cv_closet_looks WHERE id=? AND user_id=?', [$l['id'], $uid]); }
        }
        cv_audit($uid, 'closet.delete', $row['id'], 'web');
    } elseif ($action === 'wear' && $post) {
        cv_csrf();
        $input = cv_input();
        $row = $own($input['id'] ?? '');
        if (!is_bool($input['on'] ?? null)) cv_fail('Informe on como verdadeiro ou falso.');
        cv_closet_wear($uid, $row['id'], cv_day($input['day'] ?? ''), $input['on']);
    } elseif ($action === 'look_save' && $post) {
        cv_csrf();
        $input = cv_input();
        $name = cv_text($input['name'] ?? '', 80);
        $ids = $input['pieces'] ?? null;
        if (!is_array($ids) || !$ids || count($ids) > 12) cv_fail('Escolha de 1 a 12 peças.');
        $ids = array_values(array_unique(array_map(fn($id) => $own($id)['id'], $ids)));
        if (($input['id'] ?? '') !== '') {
            $look = $ownLook($input['id']);
            cv_query('UPDATE cv_closet_looks SET name=?, pieces=? WHERE id=? AND user_id=?', [$name, json_encode($ids), $look['id'], $uid]);
            $saved = $look['id'];
        } else {
            if ((int)cv_query('SELECT COUNT(*) FROM cv_closet_looks WHERE user_id=?', [$uid])->fetchColumn() >= CV_CLOSET_LOOKS) cv_fail('Limite de ' . CV_CLOSET_LOOKS . ' looks.');
            $saved = cv_id();
            cv_query('INSERT INTO cv_closet_looks (id,user_id,name,pieces,photo,created_at) VALUES (?,?,?,?,?,?)', [$saved, $uid, $name, json_encode($ids), '', cv_now()]);
        }
    } elseif ($action === 'look_delete' && $post) {
        cv_csrf();
        $look = $ownLook(cv_input()['id'] ?? '');
        cv_closet_look_unphoto($look);
        cv_query('DELETE FROM cv_closet_looks WHERE id=? AND user_id=?', [$look['id'], $uid]);
    } elseif ($action === 'look_photo' && $post) {
        cv_csrf();
        $look = $ownLook($_POST['id'] ?? '');
        [$tmp, $mime] = cv_closet_upload();
        cv_closet_look_unphoto($look);
        $stored = cv_closet_save($tmp, $look['id'], $mime) ?: $mime;
        cv_query('UPDATE cv_closet_looks SET photo=? WHERE id=? AND user_id=?', [$stored . ' ' . bin2hex(random_bytes(4)), $look['id'], $uid]);
    } elseif ($action === 'look_unphoto' && $post) {
        cv_csrf();
        $look = $ownLook(cv_input()['id'] ?? '');
        cv_closet_look_unphoto($look);
        cv_query('UPDATE cv_closet_looks SET photo=? WHERE id=? AND user_id=?', ['', $look['id'], $uid]);
    } elseif ($action === 'look_wear' && $post) {
        cv_csrf();
        $input = cv_input();
        $look = $ownLook($input['id'] ?? '');
        if (!is_bool($input['on'] ?? null)) cv_fail('Informe on como verdadeiro ou falso.');
        $day = cv_day($input['day'] ?? '');
        foreach (json_decode($look['pieces'], true) ?: [] as $piece) cv_closet_wear($uid, $piece, $day, $input['on']);
    } elseif ($action !== 'list') cv_fail('Ação não encontrada.', 404);

    cv_json(['ok' => true, 'data' => cv_closet_list($uid) + (isset($saved) ? ['saved' => $saved] : [])]);
} catch (DomainException $e) {
    cv_json(['ok' => false, 'error' => $e->getMessage()], $e->getCode() ?: 400);
} catch (Throwable $e) {
    error_log('ControleVida closet: ' . get_class($e));
    cv_json(['ok' => false, 'error' => 'Não foi possível concluir. Tente novamente.'], 503);
}
