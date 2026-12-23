<?php
declare(strict_types=1);
require_once __DIR__ . '/server/score.php';

// Feeds the home-screen widget on the phone (Scriptable, on iOS). A widget has no place to sign
// in either, so the same rule as the calendar applies: long random token in the URL, revocable in
// Ajustes, and nothing about money in the payload.

header('X-Robots-Tag: noindex, nofollow');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');
header('Cache-Control: no-store, private');

// O script mora em server/widget-script.js; aqui só entra o endereço pessoal.
function cv_widget_script(string $url): string {
    return str_replace('"__ENDERECO__"', json_encode($url, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE), file_get_contents(__DIR__ . '/server/widget-script.js'));
}

try {
    $token = $_GET['t'] ?? '';
    $user = '';
    if (preg_match('/^[A-Za-z0-9_-]{30,120}$/', $token)) {
        foreach (cv_query('SELECT user_id,data FROM cv_settings')->fetchAll() as $row) {
            $saved = json_decode($row['data'], true, 32, JSON_THROW_ON_ERROR)['widget_token'] ?? '';
            if (is_string($saved) && $saved !== '' && hash_equals($saved, $token)) { $user = $row['user_id']; break; }
        }
    }
    if ($user === '') { http_response_code(404); header('Content-Type: text/plain; charset=utf-8'); echo 'Pagina nao encontrada.'; exit; }

    $base = cv_url() . '/widget.php?t=' . $token;
    if (isset($_GET['script'])) {
        header('Content-Type: text/plain; charset=utf-8');
        echo cv_widget_script($base);
        exit;
    }

    $today = date('Y-m-d');
    $records = cv_list($user);
    $itens = []; $feitos = 0;
    foreach ($records as $r) {
        if (!in_array($r['kind'], ['task', 'habit', 'workout'], true) || !cv_due($r, $today)) continue;
        $done = cv_done($r, $today);
        $feitos += $done ? 1 : 0;
        // Unfinished first, so a glance at the widget shows what is still missing.
        $missed = !$done && in_array($today, $r['details']['missed_dates'] ?? [], true);
        $itens[] = ['titulo' => $r['title'], 'feito' => $done, 'tipo' => $r['kind'], 'nao_fez' => $missed, 'hora' => $r['details']['time'] ?? '',
            'pontos' => cv_scores_on($r) ? cv_points($r) : 0, 'area' => $r['details']['area'] ?? ($r['kind'] === 'workout' ? 'corpo' : 'pessoal'),
            'sequencia' => $r['kind'] === 'habit' ? cv_streak($r, $today)['streak'] : 0, 'ordem' => ($done ? 2 : ($missed ? 1 : 0))];
    }
    usort($itens, fn($a, $b) => $a['ordem'] <=> $b['ordem']);
    $itens = array_map(function ($i) { unset($i['ordem']); return $i; }, $itens);

    $monday = date('Y-m-d', strtotime('monday this week'));
    $semana = ['feitos' => 0, 'total' => 0];
    for ($i = 0; $i < 7; $i++) {
        $day = date('Y-m-d', strtotime("$monday +$i day"));
        foreach ($records as $r) {
            if ($r['kind'] !== 'workout' || ($r['details']['recurrence'] ?? 'once') === 'once' || !cv_due($r, $day)) continue;
            $semana['total']++;
            if (cv_done($r, $day)) $semana['feitos']++;
        }
    }

    $proximo = null;
    foreach ($records as $r) {
        if ($r['kind'] !== 'event' || $r['day'] < $today || $r['status'] === 'done') continue;
        if ($proximo === null || $r['day'] < $proximo['dia']) {
            $proximo = ['titulo' => $r['title'], 'dia' => $r['day'],
                'dias' => (int)((strtotime($r['day']) - strtotime($today)) / 86400)];
        }
    }

    // Pontos do dia e da semana, sequências e metas: os outros widgets leem daqui.
    $score = cv_score($user, $today);
    $dias = array_map(fn($d) => ['feitos' => $d['earned'], 'total' => $d['possible'], 'hoje' => $d['day'] === $today], $score['days']);
    $seq = array_values(array_filter(array_map(fn($h) => ['titulo' => $h['title'], 'dias' => $h['streak']], $score['habits']), fn($h) => $h['dias'] > 0));
    usort($seq, fn($a, $b) => $b['dias'] <=> $a['dias']);
    $byId = array_column($records, null, 'id'); $metas = [];
    foreach (cv_game($user, $today)['goals'] as $g) {
        $d = $byId[$g['id']]['details'] ?? []; $marco = $g['current'] !== null ? ($g['milestones'][$g['current']]['title'] ?? '') : '';
        $ano = $g['scope'] === 'ano' && substr((string)$g['day'], 0, 4) > substr($today, 0, 4);
        $metas[] = ['titulo' => $g['title'], 'feito' => (int)($d['count'] ?? 0), 'total' => (int)($d['target'] ?? 0), 'unidade' => (string)($d['unit'] ?? ''),
            'ritmo' => $ano ? null : $g['status'], 'marco' => $marco, 'dias' => $g['days_left'],
            'comeca' => $ano ? (int)round((strtotime(substr($g['day'], 0, 4) . '-01-01') - strtotime($today)) / 86400) : 0];
    }
    $vac = cv_settings($user)['vacation'] ?? null;
    $nomes = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']; $meses = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

    header('Content-Type: application/json; charset=utf-8');
    echo json_encode([
        'titulo' => 'Hoje',
        'dia' => $today,
        'dia_curto' => $nomes[(int)date('w')] . ' ' . (int)date('j') . ' ' . $meses[(int)date('n') - 1],
        'pontos' => ['hoje' => ['feitos' => $score['today']['earned'], 'total' => $score['today']['possible']],
            'semana' => ['feitos' => $score['earned'], 'meta' => $score['target'], 'total' => $score['possible']], 'dias' => $dias],
        'sequencias' => array_slice($seq, 0, 8),
        'metas' => array_slice($metas, 0, 10),
        'ferias' => $vac && $today >= $vac['from'] && $today <= $vac['to'] ? ['ate' => date('d/m', strtotime($vac['to']))] : null,
        'hoje' => ['feitos' => $feitos, 'total' => count($itens), 'itens' => $itens],
        'semana' => $semana,
        'proximo' => $proximo,
    ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
} catch (Throwable $e) {
    error_log('ControleVida widget: ' . get_class($e));
    http_response_code(503);
    header('Content-Type: application/json; charset=utf-8');
    echo '{"erro":"indisponivel"}';
}
