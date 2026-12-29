<?php
declare(strict_types=1);
require_once __DIR__ . '/records.php';

// Modo férias: uma folga em cada dia do período, só no que a pessoa escolheu pausar.
// Fica anotado em vacation_days para desfazer sem mexer nas folgas que ela marcou à mão.
const CV_VACATION_KINDS = ['trabalho', 'tarefas', 'habitos', 'treinos'];
function cv_vacation_match(array $r, array $kinds): bool {
    if ($r['kind'] === 'habit') return in_array('habitos', $kinds, true);
    if ($r['kind'] === 'workout') return in_array('treinos', $kinds, true);
    if ($r['kind'] === 'task') return in_array(($r['details']['area'] ?? 'pessoal') === 'trabalho' ? 'trabalho' : 'tarefas', $kinds, true);
    return false;
}
function cv_vacation(string $user, array $input): array {
    $s = cv_settings($user);
    $off = function () use ($user, &$s): int {
        $n = 0;
        foreach (cv_list($user) as $r) {
            $d = $r['details']; $days = $d['vacation_days'] ?? [];
            if (!$days) continue;
            $moves = $d['moves'] ?? [];
            foreach ($days as $day) if (array_key_exists($day, $moves) && $moves[$day] === '') unset($moves[$day]);
            if ($moves) $d['moves'] = $moves; else unset($d['moves']);
            unset($d['vacation_days']);
            cv_vacation_put($user, $r, $d); $n++;
        }
        unset($s['vacation']);
        return $n;
    };
    if (empty($input['on'])) { $n = $off(); cv_save_settings($user, $s); return ['vacation' => null, 'changed' => $n]; }
    $from = cv_day($input['from'] ?? ''); $to = cv_day($input['to'] ?? '');
    if ($to < $from) cv_fail('A volta precisa ser depois da ida.');
    if ((strtotime($to) - strtotime($from)) / 86400 > 60) cv_fail('Férias de até 60 dias.');
    $kinds = array_values(array_intersect(CV_VACATION_KINDS, is_array($input['kinds'] ?? null) ? $input['kinds'] : []));
    if (!$kinds) cv_fail('Escolha o que pausar.');
    $off();
    $n = 0;
    foreach (cv_list($user) as $r) {
        if (!in_array($r['kind'], ['task', 'habit', 'workout'], true) || ($r['details']['recurrence'] ?? 'once') === 'once' || !cv_vacation_match($r, $kinds)) continue;
        $d = $r['details']; $moves = $d['moves'] ?? []; $mine = [];
        for ($t = strtotime($from); $t <= strtotime($to); $t += 86400) {
            $day = date('Y-m-d', $t);
            // O que é "a cada X dias" não tem dia fixo: nas férias, folga em todos.
            if (isset($moves[$day]) || (($r['details']['recurrence'] ?? '') !== 'interval' && !cv_due($r, $day))) continue;
            $moves[$day] = ''; $mine[] = $day;
            $d['completed_dates'] = array_values(array_diff($d['completed_dates'] ?? [], [$day]));
        }
        if (!$mine) continue;
        ksort($moves); $d['moves'] = $moves; $d['vacation_days'] = $mine;
        cv_vacation_put($user, $r, $d); $n++;
    }
    $s['vacation'] = ['from' => $from, 'to' => $to, 'kinds' => $kinds];
    cv_save_settings($user, $s);
    return ['vacation' => $s['vacation'], 'changed' => $n];
}
function cv_vacation_put(string $user, array $r, array $details): void {
    cv_query('UPDATE cv_records SET details=?,revision=revision+1,updated_at=? WHERE id=? AND user_id=?', [json_encode($details, JSON_UNESCAPED_UNICODE), cv_now(), $r['id'], $user]);
}

// Orçamento do mês por categoria, em centavos. Zero tira a categoria.
function cv_budgets(string $user, array $input): array {
    $in = $input['budgets'] ?? null;
    if (!is_array($in) || count($in) > 40) cv_fail('Orçamento inválido.');
    $out = [];
    foreach ($in as $cat => $cents) { $c = cv_int($cents, 0, 99999999999); if ($c > 0) $out[cv_text((string)$cat, 80)] = $c; }
    $s = cv_settings($user); $s['budgets'] = $out; cv_save_settings($user, $s);
    return $out;
}
