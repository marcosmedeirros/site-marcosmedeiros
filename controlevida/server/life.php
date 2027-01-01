<?php
declare(strict_types=1);
require_once __DIR__ . '/score.php';
require_once __DIR__ . '/extras.php';
require_once __DIR__ . '/media.php';

// Livros, diário de uma linha, dia mínimo e corridas. Livro e diário são registros (kind book e
// journal); o PDF do livro fica fora de public_html, como as fotos, e só chega a quem está logado.

/* ---------------- Livros ---------------- */

const CV_BOOK_MAX = 104857600;   // 100 MB por PDF, se o servidor deixar

function cv_bytes(string $ini): int {
    $n = (int)$ini; $u = strtolower(substr(trim($ini), -1));
    return $n * (['k' => 1024, 'm' => 1048576, 'g' => 1073741824][$u] ?? 1);
}
// O maior PDF que este servidor aceita: o limite do PHP manda quando é menor que o do app.
function cv_book_limit(): int {
    $limits = array_filter([cv_bytes((string)ini_get('upload_max_filesize')), cv_bytes((string)ini_get('post_max_size'))], fn($n) => $n > 0);
    return min(CV_BOOK_MAX, ...($limits ?: [CV_BOOK_MAX]));
}
function cv_book_dir(): string {
    $dir = cv_config()['data_dir'] . '/livros';
    if (!is_dir($dir) && !@mkdir($dir, 0700, true)) cv_fail('Não foi possível guardar o arquivo.', 500);
    return $dir;
}
function cv_book_file(string $id): string { return cv_book_dir() . '/' . preg_replace('/[^a-zA-Z0-9]/', '', $id) . '.pdf'; }
function cv_book_own(string $user, $id): array {
    $r = cv_get($user, cv_text($id ?? '', 40));
    if ($r['kind'] !== 'book' || $r['status'] === 'archived') cv_fail('Livro não encontrado.', 404);
    return $r;
}
function cv_book_put(string $user, array $r, array $details, string $action, string $source): array {
    cv_query('UPDATE cv_records SET details=?,revision=revision+1,updated_at=? WHERE id=? AND user_id=?', [json_encode($details, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR), cv_now(), $r['id'], $user]);
    cv_audit($user, $action, $r['id'], $source);
    return cv_get($user, $r['id']);
}
function cv_book_upload(string $user, $id, ?array $file): array {
    $r = cv_book_own($user, $id);
    $limit = cv_book_limit(); $mb = (int)floor($limit / 1048576);
    if ($file && in_array($file['error'] ?? 0, [UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE], true)) cv_fail("PDF muito grande. Este servidor aceita até $mb MB.", 413);
    if (!$file || ($file['error'] ?? 1) !== UPLOAD_ERR_OK) cv_fail('Envie o PDF do livro.');
    if ($file['size'] > $limit) cv_fail("PDF muito grande. Este servidor aceita até $mb MB.", 413);
    if (!is_uploaded_file($file['tmp_name'])) cv_fail('Envio inválido.');
    $head = (string)file_get_contents($file['tmp_name'], false, null, 0, 1024);
    if ((string)(new finfo(FILEINFO_MIME_TYPE))->file($file['tmp_name']) !== 'application/pdf' || !str_contains($head, '%PDF-')) cv_fail('Esse arquivo não é um PDF.');
    if (!move_uploaded_file($file['tmp_name'], cv_book_file($r['id']))) cv_fail('Não foi possível guardar o arquivo.', 500);
    @chmod(cv_book_file($r['id']), 0600);
    $d = $r['details']; $d['file'] = ['name' => cv_text(basename((string)($file['name'] ?? 'livro.pdf')), 160) ?: 'livro.pdf', 'size' => (int)$file['size']];
    return cv_book_put($user, $r, $d, 'book.file', 'web');
}
function cv_book_unfile(string $user, $id): array {
    $r = cv_book_own($user, $id);
    @unlink(cv_book_file($r['id']));
    $d = $r['details']; unset($d['file']);
    return cv_book_put($user, $r, $d, 'book.unfile', 'web');
}
// "Parei na página N": guarda a página, soma no dia o que foi lido e fecha o livro quando chega ao fim.
function cv_book_progress(string $user, array $in, string $source = 'web'): array {
    $r = cv_book_own($user, $in['id'] ?? ''); $d = $r['details'];
    $day = cv_day(($in['day'] ?? '') !== '' ? $in['day'] : date('Y-m-d'));
    if ($day > date('Y-m-d')) cv_fail('A leitura é do que já foi lido.');
    $page = cv_int($in['page'] ?? -1, 0, 20000);
    if (($d['pages'] ?? 0) > 0) $page = min($page, $d['pages']);
    $read = max(0, $page - (int)($d['page'] ?? 0));
    if ($read) { $log = $d['log'] ?? []; $log[$day] = (int)($log[$day] ?? 0) + $read; ksort($log); $d['log'] = array_slice($log, -800, null, true); }
    $d['page'] = $page;
    if (($d['status'] ?? 'quero') === 'quero' && $page > 0) { $d['status'] = 'lendo'; if (($d['started'] ?? '') === '') $d['started'] = $day; }
    $finished = ($d['pages'] ?? 0) > 0 && $page >= $d['pages'] && ($d['status'] ?? '') !== 'lido';
    if ($finished) { $d['status'] = 'lido'; $d['finished'] = $day; }
    $out = cv_book_put($user, $r, $d, 'book.progress', $source);
    if ($read) cv_book_habit($user, $day);
    cv_books_goals($user);
    return ['record' => $out, 'read' => $read, 'finished' => $finished];
}
// Quem escolheu um hábito de leitura não precisa marcar duas vezes: registrar páginas marca o hábito do dia.
function cv_book_habit(string $user, string $day): void {
    $id = (string)(cv_settings($user)['read_habit'] ?? '');
    if ($id === '') return;
    try {
        $h = cv_get($user, $id);
        if ($h['kind'] !== 'habit' || $h['status'] === 'archived' || !cv_due($h, $day) || cv_done($h, $day)) return;
        cv_mark($user, ['id' => $h['id'], 'revision' => $h['revision'], 'day' => $day, 'done' => true], 'web');
    } catch (DomainException $e) {}
}
// Meta com número contada em livros ("6 livros") anda sozinha: vale quantos foram terminados no período dela.
// Nunca baixa o que a pessoa já tinha anotado à mão.
function cv_books_goals(string $user): void {
    $done = array_filter(cv_list($user, ['kind' => 'book']), fn($b) => ($b['details']['status'] ?? '') === 'lido' && ($b['details']['finished'] ?? '') !== '');
    foreach (cv_list($user, ['kind' => 'goal']) as $g) {
        $d = $g['details'];
        if ($g['status'] !== 'open' || ($d['target'] ?? 0) < 1 || !preg_match('/livro/iu', (string)($d['unit'] ?? ''))) continue;
        $year = ($d['scope'] ?? '') === 'ano';
        $from = $year ? substr($g['day'], 0, 4) . '-01-01' : substr($g['created_at'], 0, 10);
        $to = $year ? substr($g['day'], 0, 4) . '-12-31' : '9999-12-31';
        $n = count(array_filter($done, fn($b) => $b['details']['finished'] >= $from && $b['details']['finished'] <= $to));
        if ($n > (int)($d['count'] ?? 0)) { $d['count'] = $n; cv_book_put($user, $g, $d, 'goal.count', 'web'); }
    }
}

/* ---------------- Linha do tempo: o dia em uma linha, uma foto e, às vezes, um marco ---------------- */

// Uma entrada por dia: uma frase, uma nota de 1 a 5, um marco e uma foto, cada um opcional.
// Mandar só uma parte mantém as outras.
function cv_journal(string $user, array $in, string $source = 'web'): ?array {
    $day = cv_day(($in['day'] ?? '') !== '' ? $in['day'] : date('Y-m-d'));
    if ($day > date('Y-m-d')) cv_fail('O diário é do que já aconteceu.');
    $old = cv_list($user, ['kind' => 'journal', 'from' => $day, 'to' => $day])[0] ?? null;
    if (($in['remove'] ?? false) === true) {
        if ($old) { $old = cv_day_unphoto($user, $old); cv_mark($user, ['id' => $old['id'], 'revision' => $old['revision'], 'archived' => true], $source, true); }
        return null;
    }
    $text = array_key_exists('text', $in) ? cv_text($in['text'], 200) : ($old && $old['title'] !== '-' ? $old['title'] : '');
    $rating = array_key_exists('rating', $in) ? cv_int($in['rating'], 0, 5) : (int)($old['details']['rating'] ?? 0);
    $mark = array_key_exists('milestone', $in) ? cv_text($in['milestone'], 80) : (string)($old['details']['milestone'] ?? '');
    if ($text === '' && !$rating && $mark === '' && empty($old['details']['photo'])) cv_fail('Escreva uma linha ou dê uma nota para o dia.');
    return cv_save($user, ($old ? ['id' => $old['id'], 'revision' => $old['revision']] : []) + ['kind' => 'journal', 'title' => $text !== '' ? $text : '-', 'day' => $day, 'details' => ['rating' => $rating, 'milestone' => $mark]], $source);
}
function cv_journal_slim(array $r): array {
    return ['day' => $r['day'], 'text' => $r['title'] === '-' ? '' : $r['title'], 'rating' => (int)($r['details']['rating'] ?? 0), 'milestone' => (string)($r['details']['milestone'] ?? ''), 'has_photo' => !empty($r['details']['photo'])];
}
function cv_journal_list(string $user, string $from, string $to): array {
    return array_map('cv_journal_slim', array_reverse(cv_list($user, ['kind' => 'journal', 'from' => $from, 'to' => $to])));
}

// A foto do dia: uma por dia, guardada fora de public_html em dois tamanhos e servida só a quem
// está logado (day.php). No registro fica "mime versão"; a versão muda quando a foto é trocada.
const CV_DAY_SIDE = 1600;
const CV_DAY_THUMB = 360;
function cv_day_dir(): string {
    $dir = cv_config()['data_dir'] . '/dias';
    if (!is_dir($dir) && !@mkdir($dir, 0700, true)) cv_fail('Não foi possível guardar a foto.', 500);
    return $dir;
}
function cv_day_file(array $r, bool $thumb = false): string {
    $mime = explode(' ', (string)($r['details']['photo'] ?? ''))[0];
    return cv_day_dir() . '/' . preg_replace('/[^a-zA-Z0-9]/', '', $r['id']) . ($thumb ? '.t' : '') . '.' . (CV_MEDIA_TYPES[$mime] ?? 'jpg');
}
function cv_day_unphoto(string $user, array $r): array {
    if (empty($r['details']['photo'])) return $r;
    @unlink(cv_day_file($r)); @unlink(cv_day_file($r, true));
    $d = $r['details']; unset($d['photo']);
    return cv_book_put($user, $r, $d, 'day.unphoto', 'web');
}
function cv_day_photo(string $user, string $day, string $source, string $mime, string $via = 'web'): array {
    if ($day > date('Y-m-d')) cv_fail('A foto é de um dia que já chegou.');
    $r = cv_list($user, ['kind' => 'journal', 'from' => $day, 'to' => $day])[0] ?? cv_save($user, ['kind' => 'journal', 'title' => '-', 'day' => $day, 'details' => ['rating' => 0]], $via);
    $r = cv_day_unphoto($user, $r);
    $stored = cv_closet_save($source, preg_replace('/[^a-zA-Z0-9]/', '', $r['id']), $mime, cv_day_dir(), ['' => CV_DAY_SIDE, '.t' => CV_DAY_THUMB]) ?: $mime;
    $d = $r['details']; $d['photo'] = $stored . ' ' . bin2hex(random_bytes(4));
    return cv_book_put($user, $r, $d, 'day.photo', $via);
}
// Tirar a foto de um dia que só tinha a foto apaga o dia.
function cv_day_photo_clear(string $user, string $day): ?array {
    $r = cv_list($user, ['kind' => 'journal', 'from' => $day, 'to' => $day])[0] ?? null;
    if (!$r) return null;
    $r = cv_day_unphoto($user, $r);
    if ($r['title'] !== '-' || ($r['details']['rating'] ?? 0) > 0 || ($r['details']['milestone'] ?? '') !== '') return $r;
    cv_mark($user, ['id' => $r['id'], 'revision' => $r['revision'], 'archived' => true], 'web', true);
    return null;
}

/* ---------------- Dia mínimo ---------------- */

// Dia ruim: só os essenciais (até 3) continuam valendo hoje. O resto que se repete ganha folga nesse
// dia, como nas férias: sai da conta e não quebra sequência. O que já estava feito continua contando.
const CV_MINIMAL_WEEK = 2;
function cv_minimal_week(array $days, string $day): int {
    $monday = date('Y-m-d', strtotime($day . ' -' . ((int)date('N', strtotime($day)) - 1) . ' days')); $sunday = date('Y-m-d', strtotime("$monday +6 days"));
    return count(array_filter($days, fn($d) => $d >= $monday && $d <= $sunday));
}
function cv_minimal(string $user, array $in, string $source = 'web'): array {
    $s = cv_settings($user); $today = date('Y-m-d');
    $m = ['ids' => array_values($s['minimal']['ids'] ?? []), 'days' => array_values($s['minimal']['days'] ?? [])];
    if (array_key_exists('ids', $in)) {
        if (!is_array($in['ids']) || count($in['ids']) > 3) cv_fail('Escolha até 3 essenciais.');
        $ids = [];
        foreach (array_unique(array_map(fn($v) => cv_text($v, 40), $in['ids'])) as $id) {
            $r = cv_get($user, $id);
            if (!in_array($r['kind'], ['habit', 'task', 'workout'], true) || ($r['details']['recurrence'] ?? 'once') === 'once' || $r['status'] === 'archived') cv_fail('Essencial precisa ser algo que se repete.');
            $ids[] = $r['id'];
        }
        $m['ids'] = $ids;
    }
    if (array_key_exists('on', $in)) {
        if (!is_bool($in['on'])) cv_fail('Informe on como verdadeiro ou falso.');
        $day = cv_day(($in['day'] ?? '') !== '' ? $in['day'] : $today);
        if ($day !== $today) cv_fail('O dia mínimo só vale para hoje.');
        $active = in_array($day, $m['days'], true);
        if ($in['on'] && !$active) {
            if (!$m['ids']) cv_fail('Escolha primeiro os seus essenciais.');
            if (cv_minimal_week($m['days'], $day) >= CV_MINIMAL_WEEK) cv_fail('Você já usou os ' . CV_MINIMAL_WEEK . ' dias mínimos desta semana.');
            foreach (cv_list($user) as $r) {
                $d = $r['details'];
                if (!in_array($r['kind'], ['habit', 'task', 'workout'], true) || ($d['recurrence'] ?? 'once') === 'once' || in_array($r['id'], $m['ids'], true)) continue;
                $moves = $d['moves'] ?? [];
                if (isset($moves[$day]) || !cv_due($r, $day) || cv_done($r, $day)) continue;
                $moves[$day] = ''; ksort($moves); $d['moves'] = $moves;
                $d['minimal_days'] = array_values(array_unique(array_merge($d['minimal_days'] ?? [], [$day])));
                if (!empty($d['missed_dates'])) { $d['missed_dates'] = array_values(array_diff($d['missed_dates'], [$day])); if (!$d['missed_dates']) unset($d['missed_dates']); }
                cv_vacation_put($user, $r, $d);
            }
            $m['days'][] = $day;
            cv_audit($user, 'minimal.on', '', $source);
        } elseif (!$in['on'] && $active) {
            foreach (cv_list($user) as $r) {
                $d = $r['details'];
                if (!in_array($day, $d['minimal_days'] ?? [], true)) continue;
                $moves = $d['moves'] ?? [];
                if (array_key_exists($day, $moves) && $moves[$day] === '') unset($moves[$day]);
                if ($moves) $d['moves'] = $moves; else unset($d['moves']);
                $d['minimal_days'] = array_values(array_diff($d['minimal_days'], [$day]));
                if (!$d['minimal_days']) unset($d['minimal_days']);
                cv_vacation_put($user, $r, $d);
            }
            $m['days'] = array_values(array_diff($m['days'], [$day]));
            cv_audit($user, 'minimal.off', '', $source);
        }
    }
    sort($m['days']); $m['days'] = array_slice($m['days'], -120);
    $s = cv_settings($user); $s['minimal'] = $m; cv_save_settings($user, $s);
    return $m + ['today' => in_array($today, $m['days'], true), 'week_used' => cv_minimal_week($m['days'], $today), 'week_max' => CV_MINIMAL_WEEK];
}

/* ---------------- Corridas ---------------- */

// Uma corrida feita: distância e tempo. Vira um treino avulso de corrida já concluído, igual aos que vêm do Strava.
function cv_run_log(string $user, array $in, string $source = 'web'): array {
    $day = cv_day(($in['day'] ?? '') !== '' ? $in['day'] : date('Y-m-d'));
    if ($day > date('Y-m-d')) cv_fail('Registre a corrida depois de correr.');
    $meters = (int)round(cv_num($in['km'] ?? 0, 0.1, 300) * 1000);
    $seconds = cv_int($in['seconds'] ?? 0, 0, 86400);
    $r = cv_save($user, ['kind' => 'workout', 'title' => cv_text($in['title'] ?? '', 200) ?: 'Corrida', 'day' => $day, 'details' => ['activity' => 'corrida', 'recurrence' => 'once', 'distance_m' => $meters, 'duration_min' => (int)round($seconds / 60), 'duration_s' => $seconds, 'area' => 'corpo', 'notes' => cv_text($in['notes'] ?? '', 500)]], $source);
    return cv_mark($user, ['id' => $r['id'], 'revision' => $r['revision'], 'day' => $day, 'done' => true], $source);
}

// Hábitos que se marcam sozinhos (details.auto). Olha hoje e ontem: só marca, nunca desmarca,
// e respeita folga e "não fiz". Dia sem besteira só vale com o dia fechado e alguma refeição registrada.
function cv_auto_habits(string $user): int {
    $all = cv_list($user);
    $habits = array_filter($all, fn($r) => $r['kind'] === 'habit' && ($r['details']['auto'] ?? '') !== '');
    if (!$habits) return 0;
    $today = date('Y-m-d'); $yesterday = date('Y-m-d', strtotime('-1 day'));
    $fit = cv_settings($user)['fit'] ?? []; $goal = (int)($fit['targets']['water_ml'] ?? 0);
    $health = cv_settings($user)['health'] ?? [];
    $ok = function (string $auto, string $day, array $h = []) use ($all, $fit, $goal, $today, $health): bool {
        $x = $health[$day] ?? [];
        // A hora do hábito (ou a que está no nome dele) é o limite; sem nenhuma, 07:30 e 22:30.
        $limit = fn(string $std) => ($h['details']['time'] ?? '') !== '' ? $h['details']['time'] : (preg_match('/\b([01]?\d|2[0-3])[:h]([0-5]\d)\b/', $h['title'] ?? '', $m) ? sprintf('%02d:%02d', $m[1], $m[2]) : $std);
        if ($auto === 'acordar') return isset($x['wake']) && $x['wake'] <= $limit('07:30');
        // Deitou depois da meia-noite não conta como ter dormido cedo.
        if ($auto === 'dormir') return isset($x['bed']) && $x['bed'] >= '12:00' && $x['bed'] <= $limit('22:30');
        if ($auto === 'tela') return isset($x['screen_min']) && $x['screen_min'] <= ((int)($h['details']['auto_value'] ?? 0) ?: 120);
        if ($auto === 'passos') return isset($x['steps']) && $x['steps'] >= ((int)($h['details']['auto_value'] ?? 0) ?: 8000);
        if ($auto === 'agua') return $goal > 0 && (int)($fit['water'][$day] ?? 0) >= $goal;
        if ($auto === 'treino') {
            foreach ($all as $r) {
                if ($r['kind'] === 'session' && $r['day'] === $day) return true;
                if ($r['kind'] !== 'workout' || ($r['details']['activity'] ?? '') === 'descanso') continue;
                if (($r['details']['recurrence'] ?? 'once') !== 'once') { if (in_array($day, $r['details']['completed_dates'] ?? [], true)) return true; }
                elseif ($r['status'] === 'done' && ($r['details']['completed_at'] ?? $r['day']) === $day) return true;
            }
            return false;
        }
        if ($auto === 'sem_besteira') {
            if ($day >= $today) return false;
            $meals = array_filter($all, fn($r) => $r['kind'] === 'meal' && $r['day'] === $day);
            return $meals && !array_filter($meals, fn($r) => !empty($r['details']['junk']));
        }
        return false;
    };
    $n = 0;
    foreach ($habits as $h) foreach ([$yesterday, $today] as $day) {
        if (!cv_due($h, $day) || cv_done($h, $day) || in_array($day, $h['details']['missed_dates'] ?? [], true) || !$ok($h['details']['auto'], $day, $h)) continue;
        try { $h = cv_mark($user, ['id' => $h['id'], 'revision' => $h['revision'], 'day' => $day, 'done' => true], 'auto'); $n++; } catch (DomainException $e) {}
    }
    return $n;
}

// Números do Apple Saúde, mandados por um atalho do iPhone: sono, passos, peso, água e tempo de tela.
// Fica um resumo por dia (120 dias). A hora de deitar pertence à noite anterior; passos e tela "de ontem" também.
function cv_clock($v): string {
    $v = trim((string)$v);
    if ($v === '') return '';
    if (preg_match('/T(\d{2}):(\d{2})/', $v, $m)) return $m[1] . ':' . $m[2];
    if (!preg_match('/(\d{1,2})[:h.](\d{2})/', $v, $m)) cv_fail('Hora inválida: use 07:30.');
    $h = (int)$m[1]; $min = (int)$m[2];
    if (preg_match('/p\.?\s*m/i', $v) && $h < 12) $h += 12;
    if (preg_match('/a\.?\s*m/i', $v) && $h === 12) $h = 0;
    if ($h > 23 || $min > 59) cv_fail('Hora inválida: use 07:30.');
    return sprintf('%02d:%02d', $h, $min);
}
function cv_health_num($v, float $max): ?float {
    if ($v === null || $v === '') return null;
    $n = is_string($v) ? preg_replace('/[^0-9.,]/', '', $v) : $v;
    // "6.500" passos é seis mil e quinhentos, não seis e meio.
    if (is_string($n)) $n = preg_match('/^\d{1,3}([.,]\d{3})+$/', $n) ? preg_replace('/[.,]/', '', $n) : str_replace(',', '.', $n);
    if (!is_numeric($n) || $n < 0 || $n > $max) cv_fail('Número inválido nos dados de saúde.');
    return (float)$n;
}
function cv_health_put(string $user, array $in, string $day): array {
    if ($day > date('Y-m-d')) cv_fail('Dados de saúde são de hoje ou de antes.');
    $before = date('Y-m-d', strtotime("$day -1 day"));
    $s = cv_settings($user); $h = $s['health'] ?? []; $got = [];
    $set = function (string $d, string $k, $v) use (&$h, &$got) { $h[$d][$k] = $v; $got[] = $k; };
    if (($v = cv_clock($in['acordou'] ?? '')) !== '') $set($day, 'wake', $v);
    if (($v = cv_clock($in['dormiu'] ?? '')) !== '') $set($before, 'bed', $v);
    if (($v = cv_health_num($in['sono_min'] ?? null, 1440)) !== null) $set($day, 'sleep_min', (int)round($v));
    elseif (($v = cv_health_num($in['sono_horas'] ?? null, 24)) !== null) $set($day, 'sleep_min', (int)round($v * 60));
    if (($v = cv_health_num($in['passos'] ?? null, 200000)) !== null) $set($day, 'steps', (int)round($v));
    if (($v = cv_health_num($in['passos_ontem'] ?? null, 200000)) !== null) $set($before, 'steps', (int)round($v));
    foreach ([['tela_min', $day, 1], ['tela_horas', $day, 60], ['tela_ontem_min', $before, 1], ['tela_ontem_horas', $before, 60]] as [$k, $d, $f])
        if (($v = cv_health_num($in[$k] ?? null, 1440)) !== null) { if ($v * $f > 1440) cv_fail('Tempo de tela maior que um dia.'); $set($d, 'screen_min', (int)round($v * $f)); }
    $limit = date('Y-m-d', strtotime('-120 days'));
    $h = array_filter($h, fn($d) => $d >= $limit, ARRAY_FILTER_USE_KEY); ksort($h);
    $s['health'] = $h;
    if (($ml = cv_health_num($in['agua_ml'] ?? null, 20000)) !== null && $ml > ($s['fit']['water'][$day] ?? 0)) { $s['fit']['water'][$day] = (int)round($ml); $got[] = 'water'; }
    cv_save_settings($user, $s);
    // Peso: uma medida por dia; a que já existe naquele dia é atualizada.
    if (($kg = cv_health_num($in['peso_kg'] ?? null, 400)) !== null && $kg >= 20) {
        $old = null;
        foreach (cv_list($user, ['kind' => 'measure', 'from' => $day, 'to' => $day]) as $r) { $old = $r; break; }
        if (!$old || abs((float)($old['details']['weight_kg'] ?? 0) - $kg) > 0.04)
            cv_save($user, ($old ? ['id' => $old['id'], 'revision' => $old['revision']] : []) + ['kind' => 'measure', 'title' => $old['title'] ?? 'Medidas', 'day' => $day, 'details' => ['weight_kg' => round($kg, 1)] + ($old['details'] ?? [])], 'atalho');
        $got[] = 'weight';
    }
    if (!$got) cv_fail('Nenhum dado de saúde chegou. Campos: acordou, dormiu, sono_min, passos_ontem, tela_ontem_min, peso_kg, agua_ml.');
    return ['got' => array_values(array_unique($got)), 'marked' => cv_auto_habits($user)];
}
