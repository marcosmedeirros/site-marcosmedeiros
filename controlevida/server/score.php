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
const CV_SEASON_START = '2027-01-01';

function cv_points(array $r): int { return CV_WEIGHTS[$r['details']['weight'] ?? 'normal'] ?? CV_WEIGHTS['normal']; }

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

    [$possible, $earned, $days] = cv_week_totals($items, $week);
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

function cv_week_totals(array $items, array $week): array {
    $days = []; $possible = 0; $earned = 0;
    foreach ($week as $d) {
        $p = 0; $e = 0;
        foreach ($items as $r) { [$rp, $re] = cv_score_day($r, $d); $p += $rp; $e += $re; }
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
    $earned = 0; $bonus = 0; $weeks = 0;
    if ($season <= $day) {
        $t = strtotime($season . ' -' . ((int)date('N', strtotime($season)) - 1) . ' days');
        for (; date('Y-m-d', $t) <= $day; $t = strtotime('+7 days', $t)) {
            $week = array_values(array_filter(array_map(fn($i) => date('Y-m-d', strtotime("+$i days", $t)), range(0, 6)), fn($d) => $d >= $season && $d <= $day));
            [, $e] = cv_week_totals($items, $week);
            $earned += $e;
            // The bonus is judged on the whole week, so a week still running can earn it early.
            [$p, $full] = cv_week_totals($items, array_map(fn($i) => date('Y-m-d', strtotime("+$i days", $t)), range(0, 6)));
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
