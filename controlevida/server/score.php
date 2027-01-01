<?php
declare(strict_types=1);
require_once __DIR__ . '/records.php';

// Pontuação: sai do que já é marcado, nenhum registro a mais.
// A meta é da semana (segunda a domingo), em torno de 70% do possível,
// para que um dia ruim custe pontos e não a semana inteira.

const CV_SCORE_TARGET = 0.7;
const CV_STREAK_LOOKBACK = 730;
// Bater a meta da semana rende um bônus fixo na carteira.
const CV_WEEK_BONUS = 100;
// A carteira conta a partir do início da temporada (Ajustes pode mudar).
const CV_SEASON_START = '2026-12-29';
// Os resumos (padrões, mapas, áreas, ritmo) só olham do começo para cá: o que veio antes não pesa.
const CV_STATS_FROM = '2026-12-29';
function cv_stats_from(string $user): string { return cv_settings($user)['stats_from'] ?? CV_STATS_FROM; }

function cv_points(array $r): int { return CV_WEIGHTS[$r['details']['weight'] ?? 'normal'] ?? CV_WEIGHTS['normal']; }

// ---- Bônus: pontos a mais, que não aumentam o que era possível.
// Foco: 1 ponto a cada 5 minutos de foco numa coisa, até 10 por coisa no dia.
const CV_FOCUS_CAP = 10;
function cv_focus_points(array $r, string $day): int { return min(CV_FOCUS_CAP, intdiv((int)($r['details']['focus'][$day] ?? 0), 5)); }

// "Nunca falhe duas vezes": o hábito que não foi feito na última vez em que caía volta valendo em dobro.
// Só olha do começo da contagem para cá, e nunca antes de o hábito existir.
function cv_comeback(array $r, string $day, string $floor): bool {
    $d = $r['details'];
    if ($r['kind'] !== 'habit' || ($d['recurrence'] ?? 'once') === 'once' || !cv_due($r, $day)) return false;
    $start = max($floor, $r['day'] !== '' ? $r['day'] : substr($r['created_at'], 0, 10));
    $done = $d['completed_dates'] ?? [];
    for ($i = 1; $i <= 31; $i++) {
        $p = date('Y-m-d', strtotime("$day -$i days"));
        if ($p < $start) return false;
        if (cv_due($r, $p)) return !in_array($p, $done, true);
    }
    return false;
}
function cv_bonus_day(array $r, string $day, string $floor): int {
    $b = cv_focus_points($r, $day);
    if (in_array($day, $r['details']['completed_dates'] ?? [], true) && cv_comeback($r, $day, $floor)) $b += cv_points($r);
    return $b;
}

// Minutos de foco numa tarefa, hábito ou treino: somam no dia e rendem pontos de bônus.
function cv_focus(string $user, array $in, string $source = 'web'): array {
    $r = cv_get($user, cv_text($in['id'] ?? '', 40));
    if (!in_array($r['kind'], ['task', 'habit', 'workout'], true) || $r['status'] === 'archived') cv_fail('Só dá para focar numa tarefa, hábito ou treino.');
    $day = cv_day($in['day'] ?? date('Y-m-d')); $min = cv_int($in['minutes'] ?? 0, 1, 180);
    $focus = $r['details']['focus'] ?? [];
    $focus[$day] = min(600, (int)($focus[$day] ?? 0) + $min);
    $limit = date('Y-m-d', strtotime('-400 days'));
    $focus = array_filter($focus, fn($d) => $d >= $limit, ARRAY_FILTER_USE_KEY); ksort($focus);
    $r['details']['focus'] = $focus;
    cv_query('UPDATE cv_records SET details=?,revision=revision+1,updated_at=? WHERE id=? AND user_id=?', [json_encode($r['details'], JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR), cv_now(), $r['id'], $user]);
    cv_audit($user, 'record.focus', $r['id'], $source);
    return cv_get($user, $r['id']);
}

function cv_scores_on(array $r): bool {
    if ($r['kind'] === 'habit' || $r['kind'] === 'task') return true;
    // A logged one-off workout is a diary entry; a planned recurring one is a commitment.
    return $r['kind'] === 'workout' && ($r['details']['recurrence'] ?? 'once') !== 'once';
}

// What one item is worth on one day: [possible, earned].
function cv_score_day(array $r, string $day): array {
    $w = cv_points($r); $d = $r['details'];
    if (($d['recurrence'] ?? 'once') !== 'once') {
        if (!cv_due($r, $day)) return [0, 0];
        return [$w, in_array($day, $d['completed_dates'] ?? [], true) ? $w : 0];
    }
    $done = $r['status'] === 'done';
    // A dated task counts on its own day; an undated one counts the day it was finished.
    $on = $r['day'] !== '' ? $r['day'] : ($done ? ($d['completed_at'] ?? '') : '');
    if ($on !== $day) return [0, 0];
    return [$w, $done ? $w : 0];
}

function cv_habit_start(array $r): string {
    $start = $r['day'] !== '' ? $r['day'] : substr($r['created_at'], 0, 10);
    $dates = $r['details']['completed_dates'] ?? [];
    if ($dates && min($dates) < $start) $start = min($dates);
    return $start;
}

// Current run of due days kept, and the best run ever. Today only counts once
// it is done: an open today does not break anything yet.
function cv_streak(array $r, string $today): array {
    $done = array_flip($r['details']['completed_dates'] ?? []);
    $start = max(cv_habit_start($r), date('Y-m-d', strtotime("$today -" . CV_STREAK_LOOKBACK . ' days')));
    $run = 0; $best = 0;
    for ($t = strtotime($start), $end = strtotime($today); $t <= $end; $t = strtotime("+1 day", $t)) {
        $day = date('Y-m-d', $t);
        if (!cv_due($r, $day)) continue;
        if (isset($done[$day])) { $run++; $best = max($best, $run); }
        elseif ($day !== $today) $run = 0;
    }
    return ['streak' => $run, 'best' => $best];
}

function cv_score(string $user, ?string $day = null): array {
    $day = cv_day($day ?? date('Y-m-d'));
    $monday = date('Y-m-d', strtotime($day . ' -' . ((int)date('N', strtotime($day)) - 1) . ' days'));
    $week = array_map(fn($i) => date('Y-m-d', strtotime("$monday +$i days")), range(0, 6));
    $items = array_values(array_filter(cv_list($user), 'cv_scores_on'));

    [$possible, $earned, $days] = cv_week_totals($items, $week, cv_stats_from($user));
    $habits = [];
    foreach ($items as $r) if ($r['kind'] === 'habit') {
        $habits[] = ['id' => $r['id'], 'title' => $r['title'], 'weight' => $r['details']['weight'] ?? 'normal'] + cv_streak($r, $day);
    }
    $today = $days[array_search($day, $week, true)];
    $last = cv_last_mark($items, $day);
    return [
        // How long since anything was ticked: the screen greets a return, it does not bill it.
        'last_mark' => $last,
        'days_away' => $last === null ? null : (int)round((strtotime($day) - strtotime($last)) / 86400),
        'week' => ['from' => $week[0], 'to' => $week[6]],
        'possible' => $possible,
        'earned' => $earned,
        // Rounded to the step of the lightest weight, so the number reads clean.
        'target' => cv_target($possible),
        'today' => ['day' => $day, 'possible' => $today['possible'], 'earned' => $today['earned']],
        'days' => $days,
        'habits' => $habits,
    ];
}

function cv_target(int $possible): int { return (int)(ceil($possible * CV_SCORE_TARGET / CV_WEIGHTS['leve']) * CV_WEIGHTS['leve']); }

function cv_week_totals(array $items, array $week, ?string $bonusFrom = null): array {
    $days = []; $possible = 0; $earned = 0;
    foreach ($week as $d) {
        $p = 0; $e = 0;
        foreach ($items as $r) { [$rp, $re] = cv_score_day($r, $d); $p += $rp; $e += $re + ($bonusFrom === null ? 0 : cv_bonus_day($r, $d, $bonusFrom)); }
        $days[] = ['day' => $d, 'possible' => $p, 'earned' => $e];
        $possible += $p; $earned += $e;
    }
    return [$possible, $earned, $days];
}

// Carteira: tudo que foi ganho desde o início da temporada, mais os bônus das
// semanas em que a meta foi batida, menos o que foi trocado. Nunca expira.
function cv_wallet(string $user, ?string $day = null): array {
    $day = cv_day($day ?? date('Y-m-d'));
    $season = cv_settings($user)['season_start'] ?? CV_SEASON_START;
    $all = cv_list($user, ['archived' => true]);
    $items = array_values(array_filter($all, fn($r) => $r['status'] !== 'archived' && cv_scores_on($r)));
    $earned = 0; $bonus = 0; $weeks = 0; $floor = cv_stats_from($user);
    if ($season <= $day) {
        $t = strtotime($season . ' -' . ((int)date('N', strtotime($season)) - 1) . ' days');
        for (; date('Y-m-d', $t) <= $day; $t = strtotime('+7 days', $t)) {
            $week = array_values(array_filter(array_map(fn($i) => date('Y-m-d', strtotime("+$i days", $t)), range(0, 6)), fn($d) => $d >= $season && $d <= $day));
            [, $e] = cv_week_totals($items, $week, $floor);
            $earned += $e;
            // The bonus is judged on the whole week, so a week still running can earn it early.
            [$p, $full] = cv_week_totals($items, array_map(fn($i) => date('Y-m-d', strtotime("+$i days", $t)), range(0, 6)), $floor);
            if ($p > 0 && $full >= cv_target($p) && $week) { $bonus += CV_WEEK_BONUS; $weeks++; }
        }
    }
    $spent = 0; $history = [];
    foreach ($all as $r) if ($r['kind'] === 'reward') foreach ($r['details']['redeemed'] ?? [] as $x) {
        $spent += $x['price']; $history[] = ['id' => $r['id'], 'title' => $r['title'], 'day' => $x['day'], 'price' => $x['price']];
    }
    usort($history, fn($a, $b) => strcmp($b['day'], $a['day']));
    return ['season_start' => $season, 'earned' => $earned, 'bonus' => $bonus, 'weeks_hit' => $weeks, 'spent' => $spent, 'balance' => $earned + $bonus - $spent, 'history' => $history];
}

// Troca uma recompensa: só com saldo, e o preço fica gravado como era no dia.
function cv_redeem(string $user, array $input, string $source = 'web'): array {
    $old = cv_get($user, cv_text($input['id'] ?? '', 40));
    $version = cv_int($input['revision'] ?? 0, 1, PHP_INT_MAX);
    if ($old['kind'] !== 'reward' || $old['status'] === 'archived') cv_fail('Isto não é uma recompensa ativa.');
    $day = cv_day($input['day'] ?? date('Y-m-d'));
    $price = (int)$old['details']['price'];
    $wallet = cv_wallet($user, $day);
    if ($wallet['balance'] < $price) cv_fail('Faltam ' . ($price - $wallet['balance']) . ' pontos para esta recompensa.');
    $details = $old['details'];
    $details['redeemed'][] = ['day' => $day, 'price' => $price];
    cv_db()->beginTransaction();
    try {
        $stmt = cv_query('UPDATE cv_records SET details=?,revision=revision+1,updated_at=? WHERE id=? AND user_id=? AND revision=?', [json_encode($details, JSON_UNESCAPED_UNICODE), cv_now(), $old['id'], $user, $version]);
        if ($stmt->rowCount() !== 1) cv_fail('Este registro mudou. Atualize a tela.', 409);
        cv_audit($user, 'reward.redeem', $old['id'], $source);
        cv_db()->commit();
    } catch (Throwable $e) { cv_db()->rollBack(); throw $e; }
    return ['reward' => cv_get($user, $old['id']), 'wallet' => cv_wallet($user, $day)];
}

// Dias limpos: refeições marcadas como besteira, por dia, num intervalo.
function cv_junk_days(string $user, string $from, string $to): array {
    $out = [];
    foreach (cv_list($user, ['kind' => 'meal', 'from' => $from, 'to' => $to]) as $r) if (!empty($r['details']['junk'])) $out[$r['day']][] = $r['title'];
    ksort($out);
    return $out;
}

// Patrimônio: a foto mais recente e a linha de todas, para o gráfico.
function cv_networth(string $user): array {
    $line = [];
    foreach (cv_list($user, ['kind' => 'snapshot']) as $r) {
        $cash = 0; $invested = 0;
        foreach ($r['details']['accounts'] as $a) { if ($a['type'] === 'investimento') $invested += $a['amount_cents']; else $cash += $a['amount_cents']; }
        $line[] = ['day' => $r['day'], 'cash_cents' => $cash, 'invested_cents' => $invested, 'total_cents' => $cash + $invested, 'accounts' => $r['details']['accounts']];
    }
    usort($line, fn($a, $b) => strcmp($a['day'], $b['day']));
    return ['latest' => $line ? end($line) : null, 'line' => $line];
}

// The latest day anything was ticked, up to $day; null if never.
function cv_last_mark(array $records, string $day): ?string {
    $last = null;
    foreach ($records as $r) {
        $dates = $r['details']['completed_dates'] ?? [];
        if (!empty($r['details']['completed_at'])) $dates[] = $r['details']['completed_at'];
        foreach ($dates as $d) if ($d <= $day && ($last === null || $d > $last)) $last = $d;
    }
    return $last;
}

// Metas e objetivos de um ano, e os troféus: o que foi concluído, com data.
function cv_goals(string $user, string $year): array {
    if (!preg_match('/^\d{4}$/', $year)) cv_fail('Ano inválido.');
    return cv_goals_split(cv_list($user, ['kind' => 'goal']), $year);
}

// Pure, so the rules can be checked without a database.
function cv_goals_split(array $records, string $year): array {
    $out = ['year' => $year, 'goals' => [], 'objectives' => [], 'trophies' => [], 'hall' => []];
    foreach ($records as $r) {
        $scope = $r['details']['scope'] ?? 'objetivo';
        $doneOn = $r['details']['completed_at'] ?? '';
        if ($r['status'] === 'done') {
            // Goals finished before dates were kept belong to no year: they go to the hall.
            if ($doneOn === '') $out['hall'][] = $r;
            elseif (substr($doneOn, 0, 4) === $year) $out['trophies'][] = $r;
            continue;
        }
        if ($scope === 'ano') { if (substr($r['day'], 0, 4) === $year) $out['goals'][] = $r; }
        else $out['objectives'][] = $r;
    }
    usort($out['trophies'], fn($a, $b) => strcmp($b['details']['completed_at'] ?? '', $a['details']['completed_at'] ?? ''));
    usort($out['objectives'], fn($a, $b) => strcmp($a['day'] ?: '9999', $b['day'] ?: '9999'));
    return $out;
}

// ---- Camada de jogo. Tudo sai do que já foi marcado; nada zera de forma punitiva.

// Um dia de um conjunto de itens: [possível, ganho].
function cv_day_ratio(array $items, string $day): array {
    $p = 0; $e = 0;
    foreach ($items as $r) { [$rp, $re] = cv_score_day($r, $day); $p += $rp; $e += $re; }
    return [$p, $e];
}

// Desafio: dias cumpridos (não seguidos) num período, com os hábitos escolhidos.
// Um dia conta quando tudo o que caía nele foi feito; dia sem nada devido não conta.
function cv_challenge(array $records, array $c, string $today): array {
    $ids = array_flip($c['habit_ids'] ?? []);
    $items = array_values(array_filter($records, fn($r) => isset($ids[$r['id']])));
    $grid = []; $kept = 0; $length = (int)$c['days'];
    for ($i = 0; $i < $length; $i++) {
        $day = date('Y-m-d', strtotime($c['start'] . " +$i days"));
        if ($day > $today) { $grid[] = ['day' => $day, 'ratio' => null]; continue; }
        [$p, $e] = cv_day_ratio($items, $day);
        $ratio = $p ? round($e / $p, 2) : null;
        if ($p && $e >= $p) $kept++;
        $grid[] = ['day' => $day, 'ratio' => $ratio];
    }
    $end = date('Y-m-d', strtotime($c['start'] . ' +' . ($length - 1) . ' days'));
    return ['title' => $c['title'], 'start' => $c['start'], 'end' => $end, 'days' => $length, 'kept' => $kept, 'habit_ids' => array_keys($ids), 'grid' => $grid, 'finished' => $end < $today];
}

function cv_set_challenge(string $user, array $input): array {
    $start = cv_day($input['start'] ?? '');
    $days = cv_int($input['days'] ?? 60, 7, 365);
    $ids = $input['habit_ids'] ?? [];
    if (!is_array($ids) || !$ids || count($ids) > 15) cv_fail('Escolha de 1 a 15 hábitos.');
    $known = array_column(cv_list($user), 'id');
    foreach ($ids as $id) if (!in_array($id, $known, true)) cv_fail('Hábito não encontrado.');
    $settings = cv_settings($user);
    $settings['challenge'] = ['title' => cv_text($input['title'] ?? 'Desafio de ' . $days . ' dias', 80), 'start' => $start, 'days' => $days, 'habit_ids' => array_values(array_unique($ids))];
    cv_save_settings($user, $settings);
    cv_audit($user, 'challenge.set', '', 'web');
    return $settings['challenge'];
}

// Tudo que o redesign precisa para a camada de jogo, numa resposta.
function cv_game(string $user, ?string $day = null): array {
    $day = cv_day($day ?? date('Y-m-d'));
    $all = cv_list($user);
    $items = array_values(array_filter($all, 'cv_scores_on'));
    $byId = array_column($all, null, 'id');
    $range = fn(int $n) => array_map(fn($i) => date('Y-m-d', strtotime("$day -$i days")), range($n - 1, 0));
    $from = cv_stats_from($user);
    $since = fn(int $n) => array_values(array_filter($range($n), fn($d) => $d >= $from));

    // Mapa de dias: os últimos 60, um quadrado por dia, mais forte quanto mais foi feito.
    $map = array_map(function ($d) use ($items, $from) { [$p, $e] = $d < $from ? [0, 0] : cv_day_ratio($items, $d); return ['day' => $d, 'ratio' => $p ? round($e / $p, 2) : null]; }, $range(60));

    // Mapa por hábito.
    $habits = [];
    foreach ($items as $r) if ($r['kind'] === 'habit') $habits[] = ['id' => $r['id'], 'title' => $r['title'], 'area' => $r['details']['area'] ?? 'pessoal', 'days' => array_map(fn($d) => $d >= $from && cv_due($r, $d) ? (cv_done($r, $d) ? 1 : 0) : null, $range(60))];

    // Áreas da vida: ritmo dos últimos 30 dias. Ritmo recente, não nota.
    $areas = [];
    foreach (CV_LIFE_AREAS as $a) $areas[$a] = ['area' => $a, 'possible' => 0, 'earned' => 0];
    foreach ($since(30) as $d) foreach ($items as $r) {
        $a = $r['details']['area'] ?? ($r['kind'] === 'workout' ? 'corpo' : 'pessoal');
        [$p, $e] = cv_score_day($r, $d); $areas[$a]['possible'] += $p; $areas[$a]['earned'] += $e;
    }
    $areas = array_values(array_map(fn($x) => $x + ['ratio' => $x['possible'] ? round($x['earned'] / $x['possible'], 2) : null], array_filter($areas, fn($x) => $x['possible'] > 0)));

    // Padrão da semana: de segunda a domingo, nas últimas 8 semanas.
    $week = array_fill(1, 7, [0, 0]);
    foreach ($since(56) as $d) { [$p, $e] = cv_day_ratio($items, $d); $n = (int)date('N', strtotime($d)); $week[$n][0] += $p; $week[$n][1] += $e; }
    $pattern = []; foreach ($week as $n => [$p, $e]) $pattern[] = ['weekday' => $n, 'ratio' => $p ? round($e / $p, 2) : null];

    // Metas com marcos e com o ritmo dos hábitos ligados nos últimos 14 dias.
    $goals = [];
    foreach ($all as $r) if ($r['kind'] === 'goal' && $r['status'] !== 'done') {
        $ms = $r['details']['milestones'] ?? [];
        $linked = array_values(array_filter(array_map(fn($id) => $byId[$id] ?? null, $r['details']['habit_ids'] ?? [])));
        $p = 0; $e = 0; foreach ($since(14) as $d) { [$rp, $re] = cv_day_ratio($linked, $d); $p += $rp; $e += $re; }
        $pace = $p ? round($e / $p, 2) : null;
        $current = null; foreach ($ms as $i => $m) if (!$m['done']) { $current = $i; break; }
        $goals[] = ['id' => $r['id'], 'title' => $r['title'], 'scope' => $r['details']['scope'] ?? 'objetivo', 'day' => $r['day'],
            'milestones' => $ms, 'current' => $current, 'milestones_done' => count(array_filter($ms, fn($m) => $m['done'])),
            'days_left' => $r['day'] ? (int)round((strtotime($r['day']) - strtotime($day)) / 86400) : null,
            'linked' => array_map(fn($h) => ['id' => $h['id'], 'title' => $h['title']], $linked),
            'pace' => $pace, 'status' => $pace === null ? null : ($pace >= 0.85 ? 'adiantado' : ($pace >= CV_SCORE_TARGET ? 'no_caminho' : 'atrasado'))];
    }

    $settings = cv_settings($user);
    $challenge = isset($settings['challenge']) ? cv_challenge($all, $settings['challenge'], $day) : null;
    $junkFrom = date('Y-m-d', strtotime("$day -59 days"));
    $junk = cv_junk_days($user, $junkFrom, $day);
    $clean = 0; foreach (array_reverse($since(60)) as $d) { if (isset($junk[$d])) break; $clean++; }
    return ['day' => $day, 'from' => $from, 'map' => $map, 'habits' => $habits, 'areas' => $areas, 'week_pattern' => $pattern, 'goals' => $goals, 'challenge' => $challenge, 'junk' => ['days' => $junk, 'clean_streak' => $clean]];
}
// Retrospectiva de um mês: o que foi feito, em números. Só conta do começo da contagem para cá.
function cv_month_review(string $user, string $month): array {
    if (!preg_match('/^\d{4}-(0[1-9]|1[0-2])$/', $month)) cv_fail('Mês inválido.');
    $today = date('Y-m-d'); $floor = cv_stats_from($user);
    $from = max($month . '-01', $floor); $to = min(date('Y-m-t', strtotime($month . '-01')), $today);
    $days = []; for ($t = strtotime($from); $from <= $to && date('Y-m-d', $t) <= $to; $t = strtotime('+1 day', $t)) $days[] = date('Y-m-d', $t);
    $in = fn(string $d) => $d >= $from && $d <= $to;
    $all = cv_list($user);
    $items = array_values(array_filter($all, 'cv_scores_on'));
    [$possible, $earned] = $days ? cv_week_totals($items, $days, $floor) : [0, 0];
    $best = null; $streak = null; $habits = [];
    foreach ($items as $r) if ($r['kind'] === 'habit') {
        $due = 0; $ok = 0; $run = 0; $top = 0;
        foreach ($days as $d) { if (!cv_due($r, $d)) continue; $due++; if (cv_done($r, $d)) { $ok++; $run++; $top = max($top, $run); } else $run = 0; }
        if (!$due) continue;
        $habits[] = ['title' => $r['title'], 'due' => $due, 'done' => $ok];
        if ($due >= 3 && (!$best || $ok / $due > $best['done'] / $best['due'])) $best = ['title' => $r['title'], 'due' => $due, 'done' => $ok];
        if ($top > 1 && (!$streak || $top > $streak['days'])) $streak = ['title' => $r['title'], 'days' => $top];
    }
    $trained = []; $km = 0; $minutes = 0; $tasks = 0; $focus = 0; $weights = []; $income = 0; $expense = 0;
    $booksDone = 0; $pagesRead = 0; $notes = []; $rated = [];
    foreach ($all as $r) {
        $d = $r['details'];
        foreach ($d['focus'] ?? [] as $fd => $m) if ($in((string)$fd)) $focus += (int)$m;
        if ($r['kind'] === 'workout') {
            $on = ($d['recurrence'] ?? 'once') !== 'once' ? array_values(array_filter($d['completed_dates'] ?? [], $in)) : ($r['status'] === 'done' && $in($d['completed_at'] ?? $r['day']) ? [$d['completed_at'] ?? $r['day']] : []);
            foreach ($on as $x) { $trained[$x] = true; $minutes += (int)($d['duration_min'] ?? 0); $km += (int)($d['distance_m'] ?? 0) / 1000; }
        }
        elseif ($r['kind'] === 'session' && $in($r['day'])) { $trained[$r['day']] = true; }
        elseif ($r['kind'] === 'task' && ($d['recurrence'] ?? 'once') === 'once' && $r['status'] === 'done' && $in($d['completed_at'] ?? $r['day'])) $tasks++;
        elseif ($r['kind'] === 'book') { if (($d['status'] ?? '') === 'lido' && $in($d['finished'] ?? '')) $booksDone++; foreach ($d['log'] ?? [] as $ld => $n) if ($in((string)$ld)) $pagesRead += (int)$n; }
        elseif ($r['kind'] === 'journal' && $in($r['day']) && ($r['title'] !== '-' || ($d['rating'] ?? 0) > 0)) { $notes[] = $r; if (($d['rating'] ?? 0) > 0) $rated[] = (int)$d['rating']; }
        elseif ($r['kind'] === 'measure' && $in($r['day']) && isset($d['weight_kg'])) $weights[$r['day']] = $d['weight_kg'];
        elseif ($r['kind'] === 'transaction' && substr($r['day'], 0, 7) === $month) { if ($d['direction'] === 'income') $income += $d['amount_cents']; else $expense += $d['amount_cents']; }
    }
    ksort($weights);
    $junk = $days ? count(cv_junk_days($user, $from, $to)) : 0;
    $photos = [];
    if (function_exists('cv_photo_list')) { cv_schema(); $photos = array_values(array_filter(cv_photo_list($user), fn($p) => $in($p['day']))); }
    return ['month' => $month, 'from' => $from, 'to' => $to, 'days' => count($days), 'complete' => $to < $today && $from === $month . '-01',
        'points' => ['earned' => $earned, 'possible' => $possible], 'best_habit' => $best, 'best_streak' => $streak, 'habits' => $habits,
        'workouts' => count($trained), 'workout_minutes' => $minutes, 'km' => round($km, 1), 'tasks_done' => $tasks, 'focus_minutes' => $focus,
        'clean_days' => max(0, count($days) - $junk), 'junk_days' => $junk,
        'weight' => $weights ? ['first' => reset($weights), 'last' => end($weights)] : null,
        'money' => ['income_cents' => $income, 'expense_cents' => $expense],
        'books' => ['finished' => $booksDone, 'pages' => $pagesRead],
        'journal' => ['count' => count($notes), 'rated' => count($rated), 'avg' => $rated ? round(array_sum($rated) / count($rated), 1) : null],
        'photos' => $photos ? ['first' => $photos[0]['id'], 'last' => end($photos)['id'], 'count' => count($photos)] : null];
}
