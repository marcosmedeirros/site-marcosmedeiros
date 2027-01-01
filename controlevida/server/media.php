<?php
declare(strict_types=1);
require_once __DIR__ . '/records.php';

// Fotos do app: guarda-roupa, evolução e o que é anexado no chat. Ficam fora de public_html e só
// chegam a quem está logado. Esta biblioteca serve as telas (closet.php, photos.php) e as
// ferramentas do chat, com as mesmas regras nos dois caminhos.

const CV_MEDIA_TYPES = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];
const CV_MEDIA_MAX = 12582912;   // 12 MB por arquivo

// Um arquivo enviado pelo navegador, conferido: devolve [caminho temporário, mime].
function cv_media_upload(?array $file): array {
    if (!$file || ($file['error'] ?? 1) !== UPLOAD_ERR_OK) cv_fail('Envie uma imagem.');
    if ($file['size'] > CV_MEDIA_MAX) cv_fail('Imagem muito grande. O limite é 12 MB.', 413);
    if (!is_uploaded_file($file['tmp_name'])) cv_fail('Envio inválido.');
    $mime = (string)(new finfo(FILEINFO_MIME_TYPE))->file($file['tmp_name']);
    if (!isset(CV_MEDIA_TYPES[$mime])) cv_fail('Formato não aceito. Use JPEG, PNG ou WebP.');
    return [$file['tmp_name'], $mime];
}

/* ---------------- Guarda-roupa ---------------- */

const CV_CLOSET_TYPES = CV_MEDIA_TYPES;
const CV_CLOSET_CATS = ['', 'camiseta', 'camiseta:curta', 'camiseta:longa', 'camiseta:regata', 'bermuda', 'calca', 'tenis', 'casaco', 'acessorio'];
// The first version had broader groups. The ones with an exact match move; the rest go back to "sem categoria".
const CV_CLOSET_OLD = ['cima' => 'camiseta', 'calcado' => 'tenis', 'baixo' => '', 'outro' => ''];
// Para que a peça serve: sair, ou casa e treino. Vazio é "ainda não marquei".
const CV_CLOSET_USES = ['', 'sair', 'casa'];
const CV_CLOSET_LOOKS = 200;
const CV_CLOSET_MAX = CV_MEDIA_MAX;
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

// Phones record orientation in EXIF instead of rotating the pixels.
function cv_media_upright($image, string $source, string $mime) {
    if (!function_exists('exif_read_data') || $mime !== 'image/jpeg') return $image;
    $exif = @exif_read_data($source);
    $turn = [3 => 180, 6 => -90, 8 => 90][$exif['Orientation'] ?? 0] ?? 0;
    if ($turn === 0) return $image;
    $rotated = @imagerotate($image, $turn, 0);
    return $rotated ?: $image;
}

// Re-encodes the piece and its thumbnail. Cut-out photos keep their transparent background, and
// re-encoding drops the EXIF block. Returns the stored mime, or '' when the server cannot edit images
// and the original was kept as it came.
function cv_closet_save(string $source, string $id, string $mime, ?string $dir = null, array $sizes = ['' => CV_CLOSET_SIDE, '.t' => CV_CLOSET_THUMB]): string {
    $base = ($dir ?? cv_closet_dir()) . '/' . $id;
    $data = file_get_contents($source);
    if (!function_exists('imagecreatefromstring')) {
        if (file_put_contents($base . '.' . CV_CLOSET_TYPES[$mime], $data, LOCK_EX) === false) cv_fail('Não foi possível guardar a foto.', 500);
        return '';
    }
    $image = @imagecreatefromstring($data);
    if (!$image) cv_fail('Não consegui ler essa imagem. Tente JPEG ou PNG.');
    $image = cv_media_upright($image, $source, $mime);
    if (!imageistruecolor($image)) imagepalettetotruecolor($image);
    imagealphablending($image, false); imagesavealpha($image, true);
    $webp = function_exists('imagewebp');
    $alpha = $mime !== 'image/jpeg';
    $stored = $webp ? 'image/webp' : ($alpha ? 'image/png' : 'image/jpeg');
    $ext = CV_CLOSET_TYPES[$stored];
    foreach ($sizes as $tag => $side) {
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
    $uses = [];
    foreach (cv_query('SELECT piece_id, uso FROM cv_closet_use WHERE user_id=?', [$uid]) as $u) $uses[$u['piece_id']] = $u['uso'];
    foreach ($pieces as &$p) {
        $p['uso'] = $uses[$p['id']] ?? '';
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

function cv_closet_own(string $uid, $id): array {
    return cv_query('SELECT * FROM cv_closet WHERE id=? AND user_id=?', [cv_text($id ?? '', 40), $uid])->fetch() ?: cv_fail('Peça não encontrada.', 404);
}
function cv_closet_own_look(string $uid, $id): array {
    return cv_query('SELECT * FROM cv_closet_looks WHERE id=? AND user_id=?', [cv_text($id ?? '', 40), $uid])->fetch() ?: cv_fail('Look não encontrado.', 404);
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

// A piece is worn at most once a day.
function cv_closet_wear(string $uid, string $piece, string $day, bool $on): void {
    cv_query('DELETE FROM cv_closet_wear WHERE user_id=? AND piece_id=? AND day=?', [$uid, $piece, $day]);
    if ($on) cv_query('INSERT INTO cv_closet_wear (id,user_id,piece_id,day) VALUES (?,?,?,?)', [cv_id(), $uid, $piece, $day]);
}

function cv_closet_set_use(string $uid, string $piece, $uso): void {
    $uso = cv_enum($uso ?? '', CV_CLOSET_USES);
    cv_query('DELETE FROM cv_closet_use WHERE piece_id=? AND user_id=?', [$piece, $uid]);
    if ($uso !== '') cv_query('INSERT INTO cv_closet_use (piece_id,user_id,uso) VALUES (?,?,?)', [$piece, $uid, $uso]);
}

function cv_closet_add(string $uid, string $source, string $mime, $name, $category, string $via, $uso = ''): string {
    if ((int)cv_query('SELECT COUNT(*) FROM cv_closet WHERE user_id=?', [$uid])->fetchColumn() >= CV_CLOSET_LIMIT) cv_fail('O guarda-roupa chegou ao limite de ' . CV_CLOSET_LIMIT . ' peças.');
    $name = cv_text($name ?? '', 80); $category = cv_enum($category ?? '', CV_CLOSET_CATS); $uso = cv_enum($uso ?? '', CV_CLOSET_USES);
    $id = cv_id();
    $stored = cv_closet_save($source, $id, $mime);
    cv_query('INSERT INTO cv_closet (id,user_id,name,category,mime,created_at) VALUES (?,?,?,?,?,?)', [$id, $uid, $name, $category, $stored ?: $mime, cv_now()]);
    cv_closet_set_use($uid, $id, $uso);
    cv_audit($uid, 'closet.add', $id, $via);
    return $id;
}

function cv_closet_update(string $uid, $id, $name, $category, $uso = null): void {
    $row = cv_closet_own($uid, $id);
    if ($uso !== null) cv_closet_set_use($uid, $row['id'], $uso);
    cv_query('UPDATE cv_closet SET name=?, category=? WHERE id=? AND user_id=?', [cv_text($name ?? '', 80), cv_enum($category ?? '', CV_CLOSET_CATS), $row['id'], $uid]);
}

function cv_closet_delete(string $uid, $id, string $via): void {
    $row = cv_closet_own($uid, $id);
    @unlink(cv_closet_file($row)); @unlink(cv_closet_file($row, true));
    cv_query('DELETE FROM cv_closet WHERE id=? AND user_id=?', [$row['id'], $uid]);
    cv_query('DELETE FROM cv_closet_wear WHERE piece_id=? AND user_id=?', [$row['id'], $uid]);
    cv_query('DELETE FROM cv_closet_use WHERE piece_id=? AND user_id=?', [$row['id'], $uid]);
    // A look keeps going without the piece, and goes away when it was the last one.
    foreach (cv_query('SELECT id,pieces FROM cv_closet_looks WHERE user_id=?', [$uid])->fetchAll() as $l) {
        $ids = json_decode($l['pieces'], true) ?: [];
        if (!in_array($row['id'], $ids, true)) continue;
        $ids = array_values(array_diff($ids, [$row['id']]));
        if ($ids) cv_query('UPDATE cv_closet_looks SET pieces=? WHERE id=? AND user_id=?', [json_encode($ids), $l['id'], $uid]);
        else cv_closet_look_delete($uid, $l['id']);
    }
    cv_audit($uid, 'closet.delete', $row['id'], $via);
}

// Cria ou atualiza um look. Devolve o id.
function cv_closet_look_save(string $uid, array $input): string {
    $name = cv_text($input['name'] ?? '', 80);
    $ids = $input['pieces'] ?? null;
    if (!is_array($ids) || !$ids || count($ids) > 12) cv_fail('Escolha de 1 a 12 peças.');
    $ids = array_values(array_unique(array_map(fn($id) => cv_closet_own($uid, $id)['id'], $ids)));
    if (($input['id'] ?? '') !== '') {
        $look = cv_closet_own_look($uid, $input['id']);
        cv_query('UPDATE cv_closet_looks SET name=?, pieces=? WHERE id=? AND user_id=?', [$name, json_encode($ids), $look['id'], $uid]);
        return $look['id'];
    }
    if ((int)cv_query('SELECT COUNT(*) FROM cv_closet_looks WHERE user_id=?', [$uid])->fetchColumn() >= CV_CLOSET_LOOKS) cv_fail('Limite de ' . CV_CLOSET_LOOKS . ' looks.');
    $saved = cv_id();
    cv_query('INSERT INTO cv_closet_looks (id,user_id,name,pieces,photo,created_at) VALUES (?,?,?,?,?,?)', [$saved, $uid, $name, json_encode($ids), '', cv_now()]);
    return $saved;
}

function cv_closet_look_delete(string $uid, $id): void {
    $look = cv_closet_own_look($uid, $id);
    cv_closet_look_unphoto($look);
    cv_query('DELETE FROM cv_closet_looks WHERE id=? AND user_id=?', [$look['id'], $uid]);
}

function cv_closet_look_set_photo(string $uid, $id, string $source, string $mime): void {
    $look = cv_closet_own_look($uid, $id);
    cv_closet_look_unphoto($look);
    $stored = cv_closet_save($source, $look['id'], $mime) ?: $mime;
    cv_query('UPDATE cv_closet_looks SET photo=? WHERE id=? AND user_id=?', [$stored . ' ' . bin2hex(random_bytes(4)), $look['id'], $uid]);
}

function cv_closet_look_clear_photo(string $uid, $id): void {
    $look = cv_closet_own_look($uid, $id);
    cv_closet_look_unphoto($look);
    cv_query('UPDATE cv_closet_looks SET photo=? WHERE id=? AND user_id=?', ['', $look['id'], $uid]);
}

function cv_closet_look_wear(string $uid, $id, string $day, bool $on): void {
    $look = cv_closet_own_look($uid, $id);
    foreach (json_decode($look['pieces'], true) ?: [] as $piece) cv_closet_wear($uid, $piece, $day, $on);
}

/* ---------------- Fotos de evolução ---------------- */

const CV_PHOTO_TYPES = CV_MEDIA_TYPES;
const CV_PHOTO_MAX = CV_MEDIA_MAX;
const CV_PHOTO_SIDE = 1600;      // a comparison never needs more than this

function cv_photo_dir(): string {
    $dir = cv_config()['data_dir'] . '/fotos';
    if (!is_dir($dir) && !@mkdir($dir, 0700, true)) cv_fail('Não foi possível guardar a foto.', 500);
    return $dir;
}

function cv_photo_file(array $row): string {
    return cv_photo_dir() . '/' . $row['id'] . '.' . (CV_PHOTO_TYPES[$row['mime']] ?? 'jpg');
}

// Re-encoding also drops the EXIF block, and with it where the photo was taken.
function cv_photo_save(string $source, string $target): string {
    $data = file_get_contents($source);
    if (!function_exists('imagecreatefromstring')) {
        if (file_put_contents($target, $data, LOCK_EX) === false) cv_fail('Não foi possível guardar a foto.', 500);
        return '';
    }
    $image = @imagecreatefromstring($data);
    if (!$image) cv_fail('Não consegui ler essa imagem. Tente JPEG ou PNG.');
    $image = cv_media_upright($image, $source, 'image/jpeg');
    $side = max(imagesx($image), imagesy($image));
    if ($side > CV_PHOTO_SIDE) {
        $scaled = @imagescale($image, (int)round(imagesx($image) * CV_PHOTO_SIDE / $side));
        if ($scaled) $image = $scaled;
    }
    $ok = imagejpeg($image, $target, 86);
    if (!$ok) cv_fail('Não foi possível guardar a foto.', 500);
    return 'image/jpeg';
}

function cv_photo_add(string $uid, string $source, string $mime, string $day, string $via): string {
    $id = cv_id();
    $target = cv_photo_dir() . '/' . $id . '.' . CV_PHOTO_TYPES[$mime];
    $stored = cv_photo_save($source, $target);
    if ($stored !== '' && $stored !== $mime) {
        $renamed = cv_photo_dir() . '/' . $id . '.jpg';
        if ($target !== $renamed) @rename($target, $renamed);
        $mime = $stored;
    }
    cv_query('INSERT INTO cv_photos (id,user_id,day,mime,created_at) VALUES (?,?,?,?,?)', [$id, $uid, $day, $mime, cv_now()]);
    cv_audit($uid, 'photo.add', $id, $via);
    return $id;
}

function cv_photo_delete(string $uid, $id, string $via): void {
    $row = cv_query('SELECT * FROM cv_photos WHERE id=? AND user_id=?', [cv_text($id ?? '', 40), $uid])->fetch();
    if (!$row) cv_fail('Foto não encontrada.', 404);
    @unlink(cv_photo_file($row));
    cv_query('DELETE FROM cv_photos WHERE id=? AND user_id=?', [$row['id'], $uid]);
    cv_audit($uid, 'photo.delete', $row['id'], $via);
}

function cv_photo_list(string $uid): array {
    return cv_query('SELECT id,day,created_at FROM cv_photos WHERE user_id=? ORDER BY day ASC, created_at ASC', [$uid])->fetchAll();
}

/* ---------------- Anexos do chat ---------------- */

// A foto mandada na conversa fica guardada por uns dias em dois tamanhos: a original, que vira a
// peça, o look ou a foto de evolução quando o assistente guarda, e uma cópia menor, que é a que o
// assistente vê e a que aparece na conversa.
const CV_ATTACH_PER_MESSAGE = 6;
const CV_ATTACH_DAYS = 7;
const CV_ATTACH_SIDE = 1280;

function cv_attach_table(): void {
    static $ready = false;
    if ($ready) return;
    $mysql = cv_db()->getAttribute(PDO::ATTR_DRIVER_NAME) === 'mysql';
    cv_db()->exec('CREATE TABLE IF NOT EXISTS cv_attach (id VARCHAR(40) PRIMARY KEY, user_id VARCHAR(40) NOT NULL, mime VARCHAR(40) NOT NULL, created_at VARCHAR(30) NOT NULL)' . ($mysql ? ' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci' : ''));
    $ready = true;
}

function cv_attach_dir(): string {
    $dir = cv_config()['data_dir'] . '/anexos';
    if (!is_dir($dir) && !@mkdir($dir, 0700, true)) cv_fail('Não foi possível guardar a foto.', 500);
    return $dir;
}

// $view: a cópia menor, em JPEG. Sem ela (servidor sem GD), vale a original.
function cv_attach_file(array $row, bool $view = false): string {
    $base = cv_attach_dir() . '/' . $row['id'];
    if ($view && is_file($base . '.v.jpg')) return $base . '.v.jpg';
    return $base . '.' . (CV_MEDIA_TYPES[$row['mime']] ?? 'jpg');
}

function cv_attach_row(string $uid, $id): ?array {
    if (!is_string($id) || !preg_match('/^[a-f0-9]{12}$/', $id)) return null;
    cv_attach_table();
    return cv_query('SELECT * FROM cv_attach WHERE id=? AND user_id=?', [$id, $uid])->fetch() ?: null;
}

// O anexo que uma ferramenta pediu, ou um erro que o assistente entende.
function cv_attach_need(string $uid, $id): array {
    $row = cv_attach_row($uid, $id);
    if (!$row || !is_file(cv_attach_file($row))) cv_fail('Não achei essa foto. Use o código que veio junto da foto na conversa; fotos antigas saem depois de ' . CV_ATTACH_DAYS . ' dias.');
    return $row;
}

function cv_attach_purge(string $uid): void {
    cv_attach_table();
    $limit = gmdate('Y-m-d\TH:i:s\Z', time() - CV_ATTACH_DAYS * 86400);
    foreach (cv_query('SELECT * FROM cv_attach WHERE user_id=? AND created_at<?', [$uid, $limit])->fetchAll() as $row) {
        @unlink(cv_attach_file($row)); @unlink(cv_attach_dir() . '/' . $row['id'] . '.v.jpg');
        cv_query('DELETE FROM cv_attach WHERE id=? AND user_id=?', [$row['id'], $uid]);
    }
}

function cv_attach_store(string $uid, string $tmp, string $mime): string {
    cv_attach_table();
    $id = bin2hex(random_bytes(6));
    $base = cv_attach_dir() . '/' . $id;
    $data = file_get_contents($tmp);
    if ($data === false || file_put_contents($base . '.' . CV_MEDIA_TYPES[$mime], $data, LOCK_EX) === false) cv_fail('Não foi possível guardar a foto.', 500);
    if (function_exists('imagecreatefromstring')) {
        $image = @imagecreatefromstring($data);
        if (!$image) { @unlink($base . '.' . CV_MEDIA_TYPES[$mime]); cv_fail('Não consegui ler essa imagem. Tente JPEG ou PNG.'); }
        $image = cv_media_upright($image, $tmp, $mime);
        $big = max(imagesx($image), imagesy($image)); $k = min(1, CV_ATTACH_SIDE / $big);
        $w = max(1, (int)round(imagesx($image) * $k)); $h = max(1, (int)round(imagesy($image) * $k));
        // Fundo branco: recorte com transparência viraria preto no JPEG.
        $out = imagecreatetruecolor($w, $h);
        imagefill($out, 0, 0, imagecolorallocate($out, 255, 255, 255));
        imagecopyresampled($out, $image, 0, 0, 0, 0, $w, $h, imagesx($image), imagesy($image));
        imagejpeg($out, $base . '.v.jpg', 82);
    } elseif (strlen($data) > 3500000) {
        @unlink($base . '.' . CV_MEDIA_TYPES[$mime]);
        cv_fail('Essa foto é grande demais para a conversa. Mande uma menor.', 413);
    }
    cv_query('INSERT INTO cv_attach (id,user_id,mime,created_at) VALUES (?,?,?,?)', [$id, $uid, $mime, gmdate('Y-m-d\TH:i:s\Z')]);
    return $id;
}

// As fotos que vieram junto da mensagem (campo fotos[]), guardadas. Devolve os códigos, na ordem.
function cv_attach_incoming(string $uid): array {
    $f = $_FILES['fotos'] ?? null;
    if (!$f) return [];
    $list = [];
    if (is_array($f['name'])) { foreach ($f['name'] as $i => $n) $list[] = ['name' => $n, 'tmp_name' => $f['tmp_name'][$i], 'error' => $f['error'][$i], 'size' => $f['size'][$i]]; }
    else $list[] = $f;
    if (count($list) > CV_ATTACH_PER_MESSAGE) cv_fail('Mande até ' . CV_ATTACH_PER_MESSAGE . ' fotos por mensagem.');
    $checked = array_map('cv_media_upload', $list);
    cv_attach_purge($uid);
    return array_map(fn($c) => cv_attach_store($uid, $c[0], $c[1]), $checked);
}

// O bloco de imagem que vai para a API, ou um aviso quando a foto já saiu.
function cv_attach_blocks(string $uid, string $id): array {
    $row = cv_attach_row($uid, $id);
    $file = $row ? cv_attach_file($row, true) : '';
    if (!$row || !is_file($file)) return [['type' => 'text', 'text' => "[foto $id: não está mais guardada]"]];
    $mime = str_ends_with($file, '.v.jpg') ? 'image/jpeg' : $row['mime'];
    return [['type' => 'text', 'text' => "Foto com o código $id:"], ['type' => 'image', 'source' => ['type' => 'base64', 'media_type' => $mime, 'data' => base64_encode((string)file_get_contents($file))]]];
}
