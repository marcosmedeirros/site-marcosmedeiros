<?php
declare(strict_types=1);
require_once __DIR__ . '/core.php';

const CV_THEMES = ['padrao','creme','suico','placar','bento','gamer','minimalista','caderno'];
const CV_MODULES = ['agenda','assistente','treino','alimentacao','dinheiro','metas','recompensas','roupas','notas','evolucao','livros','diario','desejos'];
const CV_KINDS = ['transaction','task','event','habit','workout','meal','note','goal','card','memory','reward','snapshot','session','measure','book','journal','wish'];
// The board's post-its are records like any other; the assistant keeps to the diary kinds.
const CV_MCP_KINDS = ['transaction','task','event','habit','workout','meal','note','goal','memory','reward','snapshot'];
// Pontos por item cumprido. Tudo nasce normal.
const CV_WEIGHTS = ['leve' => 5, 'normal' => 10, 'pesado' => 20];
// Áreas da vida. Tarefas usam pessoal, casa e trabalho; hábitos e treinos, qualquer uma.
const CV_AUTO = ['', 'agua', 'treino', 'sem_besteira', 'acordar', 'dormir', 'tela', 'passos'];
const CV_LIFE_AREAS = ['corpo','mente','pessoal','casa','dinheiro','trabalho'];
const CV_CARD_COLORS = ['amarelo','azul','verde','rosa','branco'];

function cv_text($value, int $max = 1000): string {
    if (!is_string($value) || mb_strlen($value) > $max) cv_fail('Texto inválido ou muito longo.');
    return trim($value);
}
function cv_day($value, bool $optional = false): string {
    if ($optional && ($value === '' || $value === null)) return '';
    if (!is_string($value) || !preg_match('/^\d{4}-\d{2}-\d{2}$/', $value)) cv_fail('Data inválida.');
    $d = DateTimeImmutable::createFromFormat('!Y-m-d', $value);
    if (!$d || $d->format('Y-m-d') !== $value || $value < '1900-01-01' || $value > '2200-12-31') cv_fail('Data inválida.');
    return $value;
}
function cv_int($value, int $min, int $max): int {
    if (filter_var($value, FILTER_VALIDATE_INT) === false || $value < $min || $value > $max) cv_fail('Número fora do intervalo permitido.');
    return (int)$value;
}
function cv_enum($value, array $allowed): string {
    if (!is_string($value) || !in_array($value, $allowed, true)) cv_fail('Opção inválida.');
    return $value;
}
function cv_num($value, float $min, float $max): float {
    if (!is_int($value) && !is_float($value) && !(is_string($value) && is_numeric($value))) cv_fail('Número inválido.');
    $n = round((float)$value, 2);
    if ($n < $min || $n > $max) cv_fail('Número fora do intervalo permitido.');
    return $n;
}

// Exercícios de uma ficha (planejado) ou de uma sessão (feito, série por série).
function cv_fit_exercises($list, bool $logged): array {
    if (!is_array($list) || count($list) > 30) cv_fail('Informe até 30 exercícios.');
    return array_map(function ($e) use ($logged) {
        if (!is_array($e)) cv_fail('Exercício inválido.');
        $name = cv_text($e['name'] ?? '', 80) ?: cv_fail('Exercício sem nome.');
        if (!$logged) return ['name' => $name, 'sets' => cv_int($e['sets'] ?? 3, 1, 12), 'reps' => cv_int($e['reps'] ?? 10, 1, 200), 'kg' => cv_num($e['kg'] ?? 0, 0, 999)];
        $sets = $e['sets'] ?? null;
        if (!is_array($sets) || count($sets) > 12) cv_fail('Informe até 12 séries por exercício.');
        return ['name' => $name, 'sets' => array_map(fn($s) => is_array($s) ? ['reps' => cv_int($s['reps'] ?? 0, 1, 200), 'kg' => cv_num($s['kg'] ?? 0, 0, 999)] : cv_fail('Série inválida.'), array_values($sets))];
    }, array_values($list));
}

function cv_record(array $row): array {
    $row['details'] = json_decode($row['details'], true, 64, JSON_THROW_ON_ERROR);
    $row['revision'] = (int)$row['revision'];
    unset($row['user_id']);
    return $row;
}
function cv_get(string $user, string $id): array {
    $row = cv_query('SELECT * FROM cv_records WHERE user_id=? AND id=?', [$user,$id])->fetch();
    if (!$row) cv_fail('Registro não encontrado.', 404);
    return cv_record($row);
}
function cv_list(string $user, array $filter = []): array {
    $sql = 'SELECT * FROM cv_records WHERE user_id=?'; $args = [$user];
    if (isset($filter['kind']) && $filter['kind'] !== '') { $sql .= ' AND kind=?'; $args[] = cv_enum($filter['kind'], CV_KINDS); }
    if (empty($filter['archived'])) $sql .= " AND status<>'archived'";
    foreach (['from' => '>=', 'to' => '<='] as $key => $op) if (!empty($filter[$key])) { $sql .= " AND day $op ?"; $args[] = cv_day($filter[$key]); }
    $sql .= ' ORDER BY day DESC, created_at DESC';
    return array_map('cv_record', cv_query($sql, $args)->fetchAll());
}
function cv_details(string $kind, array $d, array $old = []): array {
    $out = ['notes' => cv_text($d['notes'] ?? '', 12000)];
    if ($kind === 'transaction') {
        $out += ['direction' => cv_enum($d['direction'] ?? 'expense',['income','expense']), 'amount_cents' => cv_int($d['amount_cents'] ?? 0, 1, 99999999999), 'category' => cv_text($d['category'] ?? 'Outros',80)];
    }
    if (in_array($kind,['task','habit','workout'],true)) {
        $out['recurrence'] = cv_enum($d['recurrence'] ?? 'once',['once','daily','weekly','monthly','interval']);
        // "A cada X dias": conta desde a última vez que foi feito, não de um dia fixo.
        $out['interval_days'] = cv_int($d['interval_days'] ?? ($old['interval_days'] ?? 7), 1, 365);
        $out['month_day'] = cv_int($d['month_day'] ?? 1,1,31);
        $weekdays = $d['weekdays'] ?? [];
        if (!is_array($weekdays) || count($weekdays) > 7) cv_fail('Dias da semana inválidos.');
        $out['weekdays'] = array_values(array_unique(array_map(fn($n) => cv_int($n,1,7), $weekdays)));
        if ($out['recurrence'] === 'weekly' && !$out['weekdays']) cv_fail('Escolha ao menos um dia da semana.');
        $out['completed_dates'] = $old['completed_dates'] ?? [];
        if (!empty($old['missed_dates'])) $out['missed_dates'] = $old['missed_dates'];
        if (!empty($old['missed_why'])) $out['missed_why'] = $old['missed_why'];
        if (!empty($old['vacation_days'])) $out['vacation_days'] = $old['vacation_days'];
        if (!empty($old['minimal_days'])) $out['minimal_days'] = $old['minimal_days'];
        $out['order'] = cv_int($d['order'] ?? ($old['order'] ?? 0), 0, 9999);
        // Peso na pontuação. Forms that do not show it keep the stored one.
        $out['weight'] = cv_enum($d['weight'] ?? ($old['weight'] ?? 'normal'), array_keys(CV_WEIGHTS));
        if (isset($old['completed_at'])) $out['completed_at'] = $old['completed_at'];
        // Dias trocados de um compromisso que se repete: só cv_reschedule muda.
        if (!empty($old['moves'])) $out['moves'] = $old['moves'];
        // Minutos de foco por dia: só cv_focus muda.
        if (!empty($old['focus'])) $out['focus'] = $old['focus'];
        // Último dia de algo que se repete: dali em diante para, e o que passou fica.
        $until = cv_day(array_key_exists('until', $d) ? $d['until'] : ($old['until'] ?? ''), true);
        if ($until !== '') $out['until'] = $until;
    }
    // Meta do ano vive o ano todo; objetivo nasce a qualquer hora, com prazo.
    if ($kind === 'goal') {
        $out['scope'] = cv_enum($d['scope'] ?? ($old['scope'] ?? 'objetivo'), ['ano','objetivo']);
        // Marcos: passos com prazo. Hábitos ligados: o ritmo deles diz se a meta está no caminho.
        $ms = $d['milestones'] ?? ($old['milestones'] ?? []);
        if (!is_array($ms) || count($ms) > 20) cv_fail('Informe até 20 marcos.');
        $out['milestones'] = array_map(fn($m) => is_array($m) ? ['title' => cv_text($m['title'] ?? '', 120) ?: cv_fail('Marco sem nome.'), 'day' => cv_day($m['day'] ?? '', true), 'done' => ($m['done'] ?? false) === true] : cv_fail('Marco inválido.'), array_values($ms));
        $links = $d['habit_ids'] ?? ($old['habit_ids'] ?? []);
        if (!is_array($links) || count($links) > 10) cv_fail('Ligue até 10 hábitos.');
        $out['habit_ids'] = array_values(array_unique(array_map(fn($v) => cv_text($v, 40), $links)));
        if (isset($old['completed_at'])) $out['completed_at'] = $old['completed_at'];
        // Meta com número (6 livros, 10 km): quanto falta e em que ritmo.
        $out['target'] = cv_int($d['target'] ?? ($old['target'] ?? 0), 0, 1000000);
        $out['count'] = cv_int($d['count'] ?? ($old['count'] ?? 0), 0, 1000000);
        $out['unit'] = cv_text($d['unit'] ?? ($old['unit'] ?? ''), 30);
    }
    // Área da vida de um hábito ou treino, para o painel das áreas.
    // Parte do dia em que o hábito aparece; vazio deixa o horário decidir.
    // Hábito que se marca sozinho: pela água do dia, por um treino feito, ou por um dia sem besteira.
    if ($kind === 'habit') $out['auto'] = cv_enum($d['auto'] ?? ($old['auto'] ?? ''), CV_AUTO);
    // Número do automático: máximo de minutos de tela, ou mínimo de passos. Zero usa o padrão.
    if ($kind === 'habit') $out['auto_value'] = cv_int($d['auto_value'] ?? ($old['auto_value'] ?? 0), 0, 100000);
    if ($kind === 'habit') $out['part'] = cv_enum($d['part'] ?? ($old['part'] ?? ''), ['', 'manha', 'dia', 'noite']);
    if ($kind === 'habit' || $kind === 'workout') $out['area'] = cv_enum($d['area'] ?? ($old['area'] ?? ($kind === 'workout' ? 'corpo' : 'pessoal')), CV_LIFE_AREAS);
    if ($kind === 'task') $out += ['area' => cv_enum($d['area'] ?? 'pessoal',['pessoal','casa','trabalho']), 'priority' => cv_enum($d['priority'] ?? 'normal',['baixa','normal','alta'])];
    if (in_array($kind,['event','meal','workout','habit','task'],true)) {
        $time = cv_text($d['time'] ?? '',5);
        if ($time !== '' && !preg_match('/^([01][0-9]|2[0-3]):[0-5][0-9]$/',$time)) cv_fail('Horário inválido.');
        $out['time'] = $time;
    }
    if ($kind === 'event') {
        $out['location'] = cv_text($d['location'] ?? '',200);
        $out['end_time'] = cv_text($d['end_time'] ?? '',5);
        if ($out['end_time'] !== '' && (!preg_match('/^([01][0-9]|2[0-3]):[0-5][0-9]$/',$out['end_time']) || $out['end_time'] <= $out['time'])) cv_fail('O fim deve ser depois do início.');
    }
    if ($kind === 'meal') {
        $out['meal'] = cv_enum($d['meal'] ?? 'almoco',['cafe','almoco','lanche','jantar','outro']);
        $out['reflection'] = cv_text($d['reflection'] ?? '',8000);
        // Besteira: alimenta o calendário dos dias limpos.
        $junk = $d['junk'] ?? ($old['junk'] ?? false);
        if (!is_bool($junk)) cv_fail('Informe junk como verdadeiro ou falso.');
        $out['junk'] = $junk;
        // Proteína estimada, em gramas; soma na meta do dia.
        $out['protein_g'] = cv_int($d['protein_g'] ?? ($old['protein_g'] ?? 0), 0, 500);
    }
    // Sessão de treino: o que foi feito de verdade, série por série.
    if ($kind === 'session') {
        $out['routine'] = cv_text($d['routine'] ?? '', 40);
        $out['duration_min'] = cv_int($d['duration_min'] ?? 0, 0, 1440);
        $out['exercises'] = cv_fit_exercises($d['exercises'] ?? [], true);
        if (!$out['exercises']) cv_fail('Uma sessão precisa de pelo menos um exercício.');
    }
    // Medidas do corpo: peso e cintura, cada uma opcional.
    if ($kind === 'measure') {
        foreach (['weight_kg' => [20, 400], 'waist_cm' => [30, 250]] as $key => [$min, $max]) {
            $v = $d[$key] ?? null;
            if ($v !== null && $v !== '') $out[$key] = cv_num($v, $min, $max);
        }
        if (!isset($out['weight_kg']) && !isset($out['waist_cm'])) cv_fail('Informe o peso ou a cintura.');
    }
    // Uma recompensa tem preço em pontos; cada troca fica registrada com a data.
    if ($kind === 'reward') {
        $out['price'] = cv_int($d['price'] ?? ($old['price'] ?? 0), 1, 1000000);
        $out['redeemed'] = $old['redeemed'] ?? [];
    }
    // Foto do patrimônio: quanto havia em cada conta naquele dia.
    if ($kind === 'snapshot') {
        $accounts = $d['accounts'] ?? ($old['accounts'] ?? []);
        if (!is_array($accounts) || !$accounts || count($accounts) > 30) cv_fail('Informe de 1 a 30 contas.');
        $out['accounts'] = array_map(fn($a) => is_array($a) ? ['name' => cv_text($a['name'] ?? '', 80) ?: cv_fail('Conta sem nome.'), 'type' => cv_enum($a['type'] ?? 'conta', ['conta','investimento']), 'amount_cents' => cv_int($a['amount_cents'] ?? -1, 0, 99999999999)] : cv_fail('Conta inválida.'), array_values($accounts));
    }
    // A board card keeps where it sits and what it mirrors; its text lives in notes.
    if ($kind === 'card') {
        $ref = cv_text($d['ref'] ?? '',60);
        if ($ref !== '' && !preg_match('/^(?:[a-z][a-z_]{2,19}|rec:[A-Za-z0-9]{1,40})$/',$ref)) cv_fail('Referência inválida.');
        $out += ['board' => cv_text($d['board'] ?? 'principal',40) ?: 'principal', 'x' => cv_int($d['x'] ?? 0,-200000,200000), 'y' => cv_int($d['y'] ?? 0,-200000,200000), 'w' => cv_int($d['w'] ?? 240,140,2000), 'h' => cv_int($d['h'] ?? 190,90,2000), 'color' => cv_enum($d['color'] ?? 'amarelo',CV_CARD_COLORS), 'ref' => $ref];
    }
    if ($kind === 'workout') {
        $out['activity'] = cv_enum($d['activity'] ?? 'caminhada',['caminhada','corrida','forca','futebol','mobilidade','descanso','outro']);
        $out['duration_min'] = cv_int($d['duration_min'] ?? 0,0,1440);
        // Distância em metros (corrida, caminhada) e a ficha de força que este treino abre.
        $out['distance_m'] = cv_int($d['distance_m'] ?? ($old['distance_m'] ?? 0), 0, 1000000);
        $out['routine'] = cv_text($d['routine'] ?? ($old['routine'] ?? ''), 40);
        // Tempo exato de uma corrida, em segundos, para o ritmo por km.
        $sec = cv_int($d['duration_s'] ?? ($old['duration_s'] ?? 0), 0, 86400);
        if ($sec) $out['duration_s'] = $sec;
    }
    // Livro: onde a leitura está. O PDF e as páginas lidas por dia só mudam pelos caminhos próprios (server/life.php).
    if ($kind === 'book') {
        $out['author'] = cv_text($d['author'] ?? ($old['author'] ?? ''), 120);
        $out['pages'] = cv_int($d['pages'] ?? ($old['pages'] ?? 0), 0, 20000);
        $out['status'] = cv_enum($d['status'] ?? ($old['status'] ?? 'quero'), ['quero', 'lendo', 'lido']);
        $out['page'] = cv_int($d['page'] ?? ($old['page'] ?? 0), 0, 20000);
        if ($out['pages'] > 0) $out['page'] = min($out['page'], $out['pages']);
        foreach (['started', 'finished'] as $k) { $v = cv_day(array_key_exists($k, $d) ? $d[$k] : ($old[$k] ?? ''), true); if ($v !== '') $out[$k] = $v; }
        if ($out['status'] !== 'quero' && !isset($out['started'])) $out['started'] = date('Y-m-d');
        if ($out['status'] === 'lido') { if (!isset($out['finished'])) $out['finished'] = date('Y-m-d'); if ($out['pages'] > 0) $out['page'] = $out['pages']; }
        else unset($out['finished']);
        foreach (['file', 'log'] as $k) if (!empty($old[$k])) $out[$k] = $old[$k];
    }
    // Desejo: algo para comprar, com preço e quanto já foi guardado, em centavos.
    if ($kind === 'wish') {
        $out['price_cents'] = cv_int($d['price_cents'] ?? ($old['price_cents'] ?? 0), 0, 99999999999);
        $out['saved_cents'] = cv_int($d['saved_cents'] ?? ($old['saved_cents'] ?? 0), 0, 99999999999);
        $url = cv_text($d['url'] ?? ($old['url'] ?? ''), 500);
        if ($url !== '' && !preg_match('#^https?://[^\s<>"\']+$#i', $url)) cv_fail('O link precisa começar com http:// ou https://.');
        $out['url'] = $url;
        if (isset($old['completed_at'])) $out['completed_at'] = $old['completed_at'];
    }
    // Diário: uma frase (no título) e uma nota de 1 a 5 para o dia; 0 é sem nota.
    // O dia também pode ser um marco (um título curto) e ter uma foto; a foto só muda pelo caminho próprio (server/life.php).
    if ($kind === 'journal') {
        $out['rating'] = cv_int($d['rating'] ?? ($old['rating'] ?? 0), 0, 5);
        $m = cv_text(array_key_exists('milestone', $d) ? $d['milestone'] : ($old['milestone'] ?? ''), 80);
        if ($m !== '') $out['milestone'] = $m;
        if (!empty($old['photo'])) $out['photo'] = $old['photo'];
    }
    return $out;
}

// Mirrors the rules the interface uses in assets/app.js; keep both in step.
function cv_done(array $r, string $day): bool {
    $recurrence = $r['details']['recurrence'] ?? 'once';
    return $recurrence !== 'once'
        ? in_array($day, $r['details']['completed_dates'] ?? [], true)
        : $r['status'] === 'done';
}
function cv_due(array $r, string $day): bool {
    $d = $r['details'];
    $moves = $d['moves'] ?? [];
    // Trocado para este dia vale aqui; trocado ou folgado a partir deste dia, não.
    if ($moves && in_array($day, $moves, true)) return true;
    if (isset($moves[$day])) return false;
    if ($r['day'] !== '' && $r['day'] > $day) return false;
    if (($d['until'] ?? '') !== '' && $day > $d['until']) return false;
    return match ($d['recurrence'] ?? 'once') {
        'daily' => true,
        'weekly' => in_array((int)date('N', strtotime($day)), $d['weekdays'] ?? [], true),
        'monthly' => (int)substr($day, 8, 2) === (int)($d['month_day'] ?? 1),
        'interval' => cv_interval_due($r, $day),
        default => $r['day'] === '' || $r['day'] === $day
            || ($r['kind'] === 'task' && $r['day'] < $day && !cv_done($r, $day)),
    };
}

// "A cada X dias": cai X dias depois da última vez feita. Atrasou? Fica para hoje, sem acumular
// dias perdidos para trás. Dias que já passaram só contam se foi feito neles.
function cv_interval_due(array $r, string $day): bool {
    $d = $r['details']; $n = max(1, (int)($d['interval_days'] ?? 7)); $dates = $d['completed_dates'] ?? [];
    if (in_array($day, $dates, true)) return true;
    $today = date('Y-m-d');
    if ($day < $today) return false;
    $last = '';
    foreach ($dates as $x) if ($x < $day && $x > $last) $last = $x;
    $next = $last !== '' ? date('Y-m-d', strtotime("$last +$n days")) : ($r['day'] !== '' ? $r['day'] : substr((string)($r['created_at'] ?? $today), 0, 10));
    if ($next < $today) $next = $today;
    if ($day < $next) return false;
    return ((int)round((strtotime($day) - strtotime($next)) / 86400)) % $n === 0;
}

function cv_save(string $user, array $input, string $source = 'web'): array {
    $id = isset($input['id']) ? cv_text($input['id'],40) : cv_id();
    $old = isset($input['id']) ? cv_get($user,$id) : null;
    if ($old && $old['status'] === 'archived') cv_fail('Restaure o registro antes de editar.');
    $kind = cv_enum($input['kind'] ?? '',CV_KINDS);
    if ($old && $old['kind'] !== $kind) cv_fail('O tipo do registro não pode mudar.');
    $day = cv_day($input['day'] ?? date('Y-m-d'), in_array($kind,['task','note','goal','habit','workout','card','memory','reward','book','wish'],true));
    // Money is organised by month, so the stored day is always the first of it.
    if ($kind === 'transaction') $day = substr($day,0,7) . '-01';
    if (!is_array($input['details'] ?? [])) cv_fail('Detalhes inválidos.');
    $details = cv_details($kind,$input['details'] ?? [],$old['details'] ?? []);
    // A year goal is due on the last day of its year.
    if ($kind === 'goal' && $details['scope'] === 'ano') $day = ($day !== '' ? substr($day,0,4) : date('Y')) . '-12-31';
    $title = cv_text($input['title'] ?? '',200);
    // A transaction with no description is filed under its category.
    if ($title === '' && $kind === 'transaction') $title = $details['category'];
    if ($title === '') cv_fail('Preencha o título.');
    $status = $old['status'] ?? 'open';
    $json = json_encode($details, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
    $now = cv_now();
    cv_db()->beginTransaction();
    try {
        if ($old) {
            $version = cv_int($input['revision'] ?? 0,1,PHP_INT_MAX);
            $stmt = cv_query('UPDATE cv_records SET title=?,day=?,status=?,details=?,revision=revision+1,updated_at=? WHERE id=? AND user_id=? AND revision=?',[$title,$day,$status,$json,$now,$id,$user,$version]);
            if ($stmt->rowCount() !== 1) cv_fail('Este registro mudou em outra tela. Atualize antes de salvar.',409);
        } else cv_query('INSERT INTO cv_records (id,user_id,kind,title,day,status,details,revision,created_at,updated_at) VALUES (?,?,?,?,?,?,?,1,?,?)',[$id,$user,$kind,$title,$day,$status,$json,$now,$now]);
        cv_audit($user,$old ? 'record.update' : 'record.create',$id,$source);
        cv_db()->commit();
    } catch (Throwable $e) { cv_db()->rollBack(); throw $e; }
    if ($kind === 'book' && function_exists('cv_books_goals')) cv_books_goals($user);
    return cv_get($user,$id);
}

function cv_mark(string $user, array $input, string $source = 'web', bool $archive = false): array {
    $old = cv_get($user,cv_text($input['id'] ?? '',40));
    $version = cv_int($input['revision'] ?? 0,1,PHP_INT_MAX);
    $status = $old['status']; $details = $old['details'];
    if ($archive) {
        if (!is_bool($input['archived'] ?? null)) cv_fail('Informe archived como verdadeiro ou falso.');
        if ($input['archived'] && $status !== 'archived') { $details['_status_before_archive']=$status; $status='archived'; }
        elseif (!$input['archived'] && $status === 'archived') { $status=$details['_status_before_archive'] ?? 'open'; unset($details['_status_before_archive']); }
    }
    else {
        if (!in_array($old['kind'],['task','habit','workout','event','goal','wish'],true) || $status === 'archived') cv_fail('Este registro não pode ser concluído.');
        $day = cv_day($input['day'] ?? date('Y-m-d'));
        $missed = array_values(array_diff($details['missed_dates'] ?? [],[$day]));
        // "Não fiz": o dia fica registrado como perdido, sem ponto, e sai da lista do que falta.
        if (array_key_exists('missed', $input)) {
            if (!is_bool($input['missed'])) cv_fail('Informe missed como verdadeiro ou falso.');
            if (($details['recurrence'] ?? 'once') === 'once') cv_fail('Só o que se repete pode ficar como não feito. Mude a data.');
            if ($input['missed']) { if (!cv_due($old,$day)) cv_fail('Isto não cai nesse dia.'); $missed[] = $day; sort($missed); }
            $details['completed_dates'] = array_values(array_diff($details['completed_dates'] ?? [],[$day]));
            if ($missed) $details['missed_dates'] = $missed; else unset($details['missed_dates']);
            $why = $details['missed_why'] ?? []; unset($why[$day]);
            if ($input['missed'] && ($reason = cv_enum($input['reason'] ?? '', ['', 'cansaco', 'tempo', 'esqueci', 'saude', 'outro'])) !== '') $why[$day] = $reason;
            if ($why) { ksort($why); $details['missed_why'] = $why; } else unset($details['missed_why']);
        }
        elseif (!is_bool($input['done'] ?? null)) cv_fail('Informe done como verdadeiro ou falso.');
        elseif (($details['recurrence'] ?? 'once') === 'once') {
            $status = $input['done'] ? 'done' : 'open';
            // The day it was finished: a goal becomes a dated trophy, a task scores that week.
            if ($input['done']) $details['completed_at'] = $day; else unset($details['completed_at']);
        }
        else {
            $dates = array_values(array_diff($details['completed_dates'] ?? [],[$day]));
            if ($input['done']) $dates[] = $day;
            sort($dates); $details['completed_dates'] = $dates;
            if ($missed) $details['missed_dates'] = $missed; else unset($details['missed_dates']);
            if (isset($details['missed_why'][$day])) { unset($details['missed_why'][$day]); if (!$details['missed_why']) unset($details['missed_why']); }
        }
    }
    cv_db()->beginTransaction();
    try {
        $stmt = cv_query('UPDATE cv_records SET status=?,details=?,revision=revision+1,updated_at=? WHERE id=? AND user_id=? AND revision=?',[$status,json_encode($details,JSON_UNESCAPED_UNICODE),cv_now(),$old['id'],$user,$version]);
        if ($stmt->rowCount() !== 1) cv_fail('Este registro mudou. Atualize a tela.',409);
        cv_audit($user,$archive ? 'record.archive' : 'record.complete',$old['id'],$source);
        cv_db()->commit();
    } catch (Throwable $e) { cv_db()->rollBack(); throw $e; }
    return cv_get($user,$old['id']);
}

// Muda um dia de um compromisso que se repete: "terça não deu, faço na quarta",
// ou folga ($to vazio). O dia de origem some da conta, o de destino entra.
function cv_reschedule(string $user, array $input, string $source = 'web'): array {
    $old = cv_get($user, cv_text($input['id'] ?? '', 40));
    $version = cv_int($input['revision'] ?? 0, 1, PHP_INT_MAX);
    if (!in_array($old['kind'], ['task','habit','workout'], true) || ($old['details']['recurrence'] ?? 'once') === 'once' || $old['status'] === 'archived') cv_fail('Só compromissos que se repetem mudam de dia assim. Para os outros, edite a data.');
    $from = cv_day($input['from'] ?? '');
    $to = cv_day($input['to'] ?? '', true);
    $details = $old['details']; $moves = $details['moves'] ?? [];
    $undo = !empty($input['undo']);
    if ($undo) unset($moves[$from]);
    else {
        if (isset($moves[$from])) cv_fail('Este dia já foi trocado. Desfaça a troca antes.');
        if (!cv_due($old, $from)) cv_fail('Este compromisso não cai nesse dia.');
        if ($to !== '' && ($to === $from || cv_due($old, $to))) cv_fail('Escolha um dia em que ele ainda não esteja marcado.');
        $moves[$from] = $to;
        // Feito no dia de origem não pode ficar pendurado num dia que não vale mais.
        $details['completed_dates'] = array_values(array_diff($details['completed_dates'] ?? [], [$from]));
        if (!empty($details['missed_dates'])) { $details['missed_dates'] = array_values(array_diff($details['missed_dates'], [$from])); if (!$details['missed_dates']) unset($details['missed_dates']); }
    }
    ksort($moves);
    if ($moves) $details['moves'] = $moves; else unset($details['moves']);
    cv_db()->beginTransaction();
    try {
        $stmt = cv_query('UPDATE cv_records SET details=?,revision=revision+1,updated_at=? WHERE id=? AND user_id=? AND revision=?', [json_encode($details, JSON_UNESCAPED_UNICODE), cv_now(), $old['id'], $user, $version]);
        if ($stmt->rowCount() !== 1) cv_fail('Este registro mudou. Atualize a tela.', 409);
        cv_audit($user, 'record.reschedule', $old['id'], $source);
        cv_db()->commit();
    } catch (Throwable $e) { cv_db()->rollBack(); throw $e; }
    return cv_get($user, $old['id']);
}

function cv_summary(string $user, string $month): array {
    if (!preg_match('/^\d{4}-(0[1-9]|1[0-2])$/',$month)) cv_fail('Mês inválido.');
    $all = cv_list($user); $settings = cv_settings($user);
    $income = 0; $expense = 0; $balance = $settings['initial_balance_cents'];
    foreach ($all as $r) if ($r['kind'] === 'transaction') {
        $amount = $r['details']['amount_cents'];
        $sign = $r['details']['direction'] === 'income' ? 1 : -1;
        if (substr($r['day'],0,7) <= $month) $balance += $sign * $amount;
        if (substr($r['day'],0,7) === $month) { if ($sign === 1) $income += $amount; else $expense += $amount; }
    }
    return ['month'=>$month,'income_cents'=>$income,'expense_cents'=>$expense,'balance_cents'=>$balance,'initial_balance_cents'=>$settings['initial_balance_cents']];
}

function cv_import(string $user, array $snapshot): array {
    if (($snapshot['format'] ?? '') !== 'controlevida-legacy-finance-v1' || !is_array($snapshot['transactions'] ?? null)) cv_fail('Formato de importação inválido.');
    if (count($snapshot['transactions']) > 20000) cv_fail('Limite de 20 mil lançamentos por arquivo.');
    $settings = cv_settings($user); $count = 0; $skipped = 0;
    cv_db()->beginTransaction();
    try {
        foreach ($snapshot['transactions'] as $tx) {
            $legacy = cv_text((string)($tx['id'] ?? ''),100);
            if ($legacy === '') cv_fail('Lançamento sem identificador.');
            $id = md5('marcosmedeiros.page:fin_transactions:' . $user . ':' . $legacy);
            if (cv_query('SELECT id FROM cv_records WHERE id=?',[$id])->fetchColumn()) { $skipped++; continue; }
            $amount = $tx['amount'] ?? null;
            if (!preg_match('/^\d+(\.\d{1,2})?$/',(string)$amount)) cv_fail('Valor financeiro inválido na importação.');
            $parts = explode('.',(string)$amount);
            $cents = cv_int((int)$parts[0] * 100 + (int)str_pad($parts[1] ?? '',2,'0'),1,99999999999);
            $d = cv_details('transaction',['direction'=>$tx['type'] ?? '', 'amount_cents'=>$cents,'category'=>($tx['cat_name'] ?? '') ?: 'Outros','notes'=>'']);
            $title = cv_text(($tx['description'] ?? '') ?: 'Lançamento importado',200);
            $day = cv_day($tx['transaction_date'] ?? '');
            cv_query('INSERT INTO cv_records (id,user_id,kind,title,day,status,details,revision,created_at,updated_at) VALUES (?,?,?,?,?,?,?,1,?,?)',[$id,$user,'transaction',$title,$day,'open',json_encode($d,JSON_UNESCAPED_UNICODE),cv_now(),cv_now()]);
            $count++;
        }
        if (!isset($settings['migration'])) $settings['initial_balance_cents'] = cv_int($snapshot['initial_balance_cents'] ?? 0,-99999999999,99999999999);
        $cats = array_map(fn($x)=>cv_text(is_array($x) ? ($x['name'] ?? '') : $x,80),$snapshot['categories'] ?? []);
        $settings['categories'] = array_values(array_unique(array_merge($settings['categories'] ?? [],$cats)));
        $settings['migration'] = ['source'=>'marcosmedeiros.page','imported_at'=>cv_now(),'from'=>cv_day($snapshot['from'] ?? ''),'to'=>cv_day($snapshot['to'] ?? ''),'new_records'=>$count,'already_present'=>$skipped,'snapshot_sha256'=>hash('sha256',json_encode($snapshot))];
        cv_save_settings($user,$settings);
        cv_audit($user,'finance.import','', 'import');
        cv_db()->commit();
    } catch (Throwable $e) { cv_db()->rollBack(); throw $e; }
    return $settings['migration'];
}
