<?php
declare(strict_types=1);
require_once __DIR__ . '/chat.php';

// Treino e alimentação: o que é configuração (fichas, favoritas, cardápio, metas do dia, plano de
// corrida) mora em settings.fit; o que é acontecimento (uma sessão de treino, uma medida) é registro.

const CV_FIT_MEALS = ['cafe', 'almoco', 'lanche', 'jantar', 'outro'];
const CV_FIT_MENU_MEALS = ['almoco', 'jantar'];

function cv_fit(string $user, ?array $settings = null): array {
    $f = ($settings ?? cv_settings($user))['fit'] ?? [];
    return ['routines' => $f['routines'] ?? [], 'favorites' => $f['favorites'] ?? [], 'menu' => (object)($f['menu'] ?? []), 'dishes' => (object)($f['dishes'] ?? []),
        'targets' => ($f['targets'] ?? []) + ['protein_g' => 0, 'water_ml' => 0], 'water' => (object)($f['water'] ?? []), 'run' => $f['run'] ?? null, 'rest_s' => $f['rest_s'] ?? 90, 'shopping' => $f['shopping'] ?? []];
}

// Salva só as partes enviadas; o resto fica como estava.
function cv_fit_save(string $user, array $in): array {
    $s = cv_settings($user); $f = $s['fit'] ?? [];
    if (array_key_exists('routines', $in)) {
        if (!is_array($in['routines']) || count($in['routines']) > 12) cv_fail('Informe até 12 fichas.');
        $f['routines'] = array_map(fn($r) => is_array($r) ? ['id' => preg_match('/^[a-f0-9]{8,32}$/', (string)($r['id'] ?? '')) ? $r['id'] : substr(cv_id(), 0, 12),
            'name' => cv_text($r['name'] ?? '', 60) ?: cv_fail('Ficha sem nome.'), 'exercises' => cv_fit_exercises($r['exercises'] ?? [], false)] : cv_fail('Ficha inválida.'), array_values($in['routines']));
    }
    if (array_key_exists('favorites', $in)) {
        if (!is_array($in['favorites']) || count($in['favorites']) > 40) cv_fail('Informe até 40 favoritas.');
        $f['favorites'] = array_map(fn($x) => is_array($x) ? ['title' => cv_text($x['title'] ?? '', 200) ?: cv_fail('Favorita sem nome.'), 'meal' => cv_enum($x['meal'] ?? 'almoco', CV_FIT_MEALS),
            'protein_g' => cv_int($x['protein_g'] ?? 0, 0, 500), 'junk' => ($x['junk'] ?? false) === true] : cv_fail('Favorita inválida.'), array_values($in['favorites']));
    }
    if (array_key_exists('menu', $in)) {
        if (!is_array($in['menu']) || count($in['menu']) > 14) cv_fail('Cardápio inválido.');
        $menu = $f['menu'] ?? [];
        foreach ($in['menu'] as $day => $meals) {
            $day = cv_day((string)$day);
            if (!is_array($meals)) cv_fail('Cardápio inválido.');
            $row = [];
            foreach (CV_FIT_MENU_MEALS as $m) { $dish = cv_text($meals[$m] ?? '', 120); if ($dish !== '') $row[$m] = $dish; }
            if ($row) $menu[$day] = $row; else unset($menu[$day]);
        }
        // O cardápio é da semana; o que passou de um mês sai.
        $limit = date('Y-m-d', strtotime('-35 days'));
        $f['menu'] = array_filter($menu, fn($day) => $day >= $limit, ARRAY_FILTER_USE_KEY);
        ksort($f['menu']);
    }
    if (array_key_exists('dishes', $in)) {
        if (!is_array($in['dishes']) || count($in['dishes']) > 60) cv_fail('Ingredientes inválidos.');
        $dishes = $f['dishes'] ?? [];
        foreach ($in['dishes'] as $name => $ingredients) {
            $key = mb_strtolower(cv_text((string)$name, 120)); $text = cv_text($ingredients, 600);
            if ($key === '') continue;
            if ($text === '') unset($dishes[$key]); else $dishes[$key] = $text;
        }
        if (count($dishes) > 300) $dishes = array_slice($dishes, -300, null, true);
        $f['dishes'] = $dishes;
    }
    if (array_key_exists('targets', $in)) {
        if (!is_array($in['targets'])) cv_fail('Metas inválidas.');
        $f['targets'] = ['protein_g' => cv_int($in['targets']['protein_g'] ?? 0, 0, 500), 'water_ml' => cv_int($in['targets']['water_ml'] ?? 0, 0, 10000)];
    }
    if (array_key_exists('rest_s', $in)) $f['rest_s'] = cv_int($in['rest_s'], 10, 600);
    if (array_key_exists('run', $in)) {
        if ($in['run'] === null) unset($f['run']);
        else {
            if (!is_array($in['run'])) cv_fail('Plano inválido.');
            $run = ['start' => cv_day($in['run']['start'] ?? ''), 'weeks' => cv_int($in['run']['weeks'] ?? 8, 2, 30), 'from_km' => cv_num($in['run']['from_km'] ?? 2, 0.5, 100), 'to_km' => cv_num($in['run']['to_km'] ?? 10, 1, 100), 'per_week' => cv_int($in['run']['per_week'] ?? 3, 1, 7)];
            if ($run['to_km'] <= $run['from_km']) cv_fail('A distância final precisa ser maior que a de hoje.');
            $f['run'] = $run;
        }
    }
    $s['fit'] = $f; cv_save_settings($user, $s);
    return cv_fit($user, $s);
}

// Lista de compras: uma lista só, que vai sendo riscada. Pode puxar os ingredientes do cardápio da semana.
function cv_shopping(string $user, array $in): array {
    $s = cv_settings($user); $items = $s['fit']['shopping'] ?? []; $missing = [];
    $key = fn(string $t) => mb_strtolower(trim($t));
    $find = function ($ref) use (&$items, $key) { $ref = (string)$ref; foreach ($items as $i => $x) if ($x['id'] === $ref || $key($x['text']) === $key($ref)) return $i; return null; };
    $list = function (string $name) use ($in): array { $v = $in[$name] ?? []; if (is_string($v)) $v = [$v]; if (!is_array($v) || count($v) > 80) cv_fail('Lista inválida.'); return $v; };
    $add = $list('add');
    if (!empty($in['from_menu'])) {
        $from = cv_day(($in['week_of'] ?? '') !== '' ? $in['week_of'] : date('Y-m-d'));
        $monday = date('Y-m-d', strtotime($from . ' -' . ((int)date('N', strtotime($from)) - 1) . ' days'));
        $seen = [];
        for ($i = 0; $i < 7; $i++) foreach (CV_FIT_MENU_MEALS as $m) {
            $dish = trim((string)($s['fit']['menu'][date('Y-m-d', strtotime("$monday +$i days"))][$m] ?? ''));
            if ($dish === '' || isset($seen[$key($dish)])) continue;
            $seen[$key($dish)] = true;
            $ing = $s['fit']['dishes'][mb_strtolower($dish)] ?? '';
            if ($ing === '') { $missing[] = $dish; continue; }
            foreach (preg_split('/[,;\n]/', $ing) as $part) if (trim($part) !== '') $add[] = trim($part);
        }
        if (!$seen) cv_fail('Planeje o cardápio da semana primeiro.');
    }
    foreach ($add as $text) {
        $text = cv_text(is_string($text) ? $text : '', 80); if ($text === '') continue;
        $text = mb_strtoupper(mb_substr($text, 0, 1)) . mb_substr($text, 1);
        $i = $find($text);
        if ($i !== null) $items[$i]['done'] = false; else $items[] = ['id' => substr(cv_id(), 0, 10), 'text' => $text, 'done' => false];
    }
    foreach (['check' => true, 'uncheck' => false] as $name => $state) foreach ($list($name) as $ref) { $i = $find($ref); if ($i !== null) $items[$i]['done'] = $state; }
    if (isset($in['toggle'])) { $i = $find($in['toggle']); if ($i !== null) $items[$i]['done'] = !$items[$i]['done']; }
    foreach ($list('remove') as $ref) { $i = $find($ref); if ($i !== null) array_splice($items, $i, 1); }
    if (!empty($in['clear_done'])) $items = array_values(array_filter($items, fn($x) => !$x['done']));
    if (!empty($in['clear_all'])) $items = [];
    if (count($items) > 200) cv_fail('A lista chegou em 200 itens. Limpe o que já comprou.');
    $s['fit']['shopping'] = array_values($items); cv_save_settings($user, $s);
    return ['items' => $s['fit']['shopping'], 'missing' => $missing];
}

// Água do dia, em ml: a tela manda o total, não o copo.
function cv_fit_water(string $user, array $in): array {
    $day = cv_day($in['day'] ?? ''); $ml = cv_int($in['ml'] ?? 0, 0, 20000);
    $s = cv_settings($user); $water = $s['fit']['water'] ?? [];
    if ($ml > 0) $water[$day] = $ml; else unset($water[$day]);
    $limit = date('Y-m-d', strtotime('-120 days'));
    $water = array_filter($water, fn($d) => $d >= $limit, ARRAY_FILTER_USE_KEY);
    ksort($water);
    $s['fit']['water'] = $water; cv_save_settings($user, $s);
    return cv_fit($user, $s);
}

// O cardápio de uma semana (segunda a domingo), para a tela e para o assistente.
function cv_fit_menu(string $user, array $in, bool $write): array {
    if ($write && !empty($in['set'])) {
        if (!is_array($in['set']) || count($in['set']) > 14) cv_fail('Envie até 14 refeições.');
        $menu = []; $dishes = [];
        $current = cv_settings($user)['fit']['menu'] ?? [];
        foreach ($in['set'] as $item) {
            if (!is_array($item)) cv_fail('Item inválido.');
            $day = cv_day($item['day'] ?? ''); $meal = cv_enum($item['meal'] ?? '', CV_FIT_MENU_MEALS); $dish = cv_text($item['dish'] ?? '', 120);
            $menu[$day] = ($menu[$day] ?? ($current[$day] ?? [])); $menu[$day][$meal] = $dish;
            if ($dish !== '' && is_string($item['ingredients'] ?? null) && trim($item['ingredients']) !== '') $dishes[$dish] = $item['ingredients'];
        }
        cv_fit_save($user, ['menu' => $menu] + ($dishes ? ['dishes' => $dishes] : []));
    }
    $f = cv_settings($user)['fit'] ?? [];
    $from = cv_day($in['week_of'] ?? date('Y-m-d'));
    $monday = date('Y-m-d', strtotime($from . ' -' . ((int)date('N', strtotime($from)) - 1) . ' days'));
    $out = [];
    for ($i = 0; $i < 7; $i++) {
        $day = date('Y-m-d', strtotime("$monday +$i days")); $row = ['day' => $day];
        foreach (CV_FIT_MENU_MEALS as $m) { $dish = $f['menu'][$day][$m] ?? ''; $row[$m] = $dish; if ($dish !== '' && isset($f['dishes'][mb_strtolower($dish)])) $row[$m . '_ingredients'] = $f['dishes'][mb_strtolower($dish)]; }
        $out[] = $row;
    }
    return ['week' => $out, 'favorites' => array_column($f['favorites'] ?? [], 'title')];
}

// Foto do prato: o Claude descreve e estima a proteína; quem confirma e salva é a pessoa.
function cv_meal_photo(string $user, array $in): array {
    $b64 = $in['image'] ?? '';
    if (!is_string($b64) || $b64 === '' || strlen($b64) > 2800000) cv_fail('Envie uma foto de até 2 MB.');
    $bytes = base64_decode($b64, true);
    if ($bytes === false) cv_fail('Foto inválida.');
    $mime = (string)(new finfo(FILEINFO_MIME_TYPE))->buffer($bytes);
    if (!in_array($mime, ['image/jpeg', 'image/png', 'image/webp'], true)) cv_fail('Formato não aceito. Use JPEG, PNG ou WebP.');
    $client = cv_chat_client($user);
    $ask = 'Esta é a foto de uma refeição. Responda apenas com um objeto JSON, sem texto em volta, neste formato: {"title": "descrição curta do prato em português, até 80 caracteres", "protein_g": número inteiro estimado de gramas de proteína, "junk": true se for besteira (fritura, doce, fast food, refrigerante) e false se não}. Se a foto não mostrar comida ou bebida, responda {"title": ""}.';
    $res = $client->beta->messages->create(
        model: CV_CHAT_MODEL,
        maxTokens: 2000,
        messages: [['role' => 'user', 'content' => [['type' => 'image', 'source' => ['type' => 'base64', 'media_type' => $mime, 'data' => $b64]], ['type' => 'text', 'text' => $ask]]]],
        outputConfig: ['effort' => 'low'],
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
    );
    if ($res->stopReason === 'refusal') cv_fail('O assistente não conseguiu ler essa foto.', 422);
    $text = '';
    foreach ($res->content as $b) if ($b->type === 'text') $text .= $b->text;
    $data = preg_match('/\{.*\}/s', $text, $m) ? json_decode($m[0], true) : null;
    $title = is_array($data) && is_string($data['title'] ?? null) ? trim(mb_substr($data['title'], 0, 200)) : '';
    if ($title === '') cv_fail('Não reconheci comida nessa foto. Tente outra, ou registre escrevendo.', 422);
    return ['title' => $title, 'protein_g' => max(0, min(500, (int)round((float)($data['protein_g'] ?? 0)))), 'junk' => ($data['junk'] ?? false) === true];
}
