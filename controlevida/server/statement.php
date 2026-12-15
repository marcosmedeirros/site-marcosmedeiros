<?php
declare(strict_types=1);
require_once __DIR__ . '/records.php';

// Extrato do Nubank: Data,Valor,Identificador,Descrição
// O identificador é único por transação e vira a chave de deduplicação.

const CV_STATEMENT_MAX_ROWS = 2000;

// Trechos que o banco põe antes do nome de quem recebeu.
const CV_STATEMENT_PREFIXES = [
    'Compra no débito via NuPay - ',
    'Compra no débito - ',
    'Pagamento de boleto efetuado - ',
    'Transferência enviada pelo Pix via Open Banking - ',
    'Transferência recebida pelo Pix via Open Banking - ',
    'Transferência enviada pelo Pix - ',
    'Transferência recebida pelo Pix - ',
    'Reembolso recebido pelo Pix - ',
    'Reembolso enviado pelo Pix - ',
    'Estorno - Compra no débito - ',
    'Estorno - ',
];

// Palavra encontrada na descrição => categoria sugerida. A ordem importa:
// a primeira que casar vence, por isso comida vem antes de transporte
// (99FOOD contém 99) e fatura vem antes de tudo.
const CV_STATEMENT_RULES = [
    'Cartão' => ['PAGAMENTO DE FATURA'],
    'Alimentação' => ['SUPERMERCADO','BERTAGNOL','PERUZZO','IFOOD','99FOOD','99 FOOD','ACAI','AÇAÍ','RESTAURANTE','PADARIA','PIZZ','BURGUER','BURGER','LANCHE','REDE VIVO','COSMOPOLITA','ESKIMO','DIGABS','BOI NA BRASA','ISM ALIMENTACAO','HORTIFRUT','ACOUGUE','AÇOUGUE','DOCES'],
    'Transporte' => ['99*','99 ','L2L 99','DL*99','UBER','CABIFY','POSTO','COMBUSTIVEL','ESTACIONAMENT','SCOOTWAY','VIP POA','PASSAGEM','RODOVIARIA','BUSER'],
    'Saúde' => ['FARMACIA','FARMÁCIA','DROGARIA','PANVEL','CLINICA','CLÍNICA','LABORATORIO','LABORATÓRIO','ODONTO','PSICOL'],
    'Casa' => ['RGE','GLOBALNET','ULTRAGAZ','MORADA DO LESTE','TELEFONICA','TELEFÔNICA','VIVO-RS','CORSAN','ALUGUEL','CONDOMINIO','CONDOMÍNIO','ENERGIA','CEMIG','COPEL'],
    'Lazer' => ['BARBER','BARBEARIA','BAR ','CINEMA','NETFLIX','SPOTIFY','LASTLINK','BYTEDANCE','STEAM','INGRESSO','TIKTOK'],
    'Salários' => ['SOFTALIZA','SALARIO','SALÁRIO'],
];

// Movimentação que troca dinheiro de lugar sem ser gasto: aplicação e resgate.
// Vem desmarcada na prévia.
const CV_STATEMENT_NOT_SPENDING = ['APLICAÇÃO','APLICACAO','RESGATE','RDB','TESOURO SELIC','CDB','POUPANÇA','POUPANCA'];

function cv_statement_fields(string $line): array {
    $parts = str_getcsv($line);
    if (count($parts) > 4) {
        // Descrição sem aspas contendo vírgula: junta o que sobrou.
        $head = array_slice($parts, 0, 3);
        $head[] = implode(',', array_slice($parts, 3));
        return $head;
    }
    return $parts;
}

function cv_statement_title(string $description): string {
    $text = trim($description);
    foreach (CV_STATEMENT_PREFIXES as $prefix) {
        if (str_starts_with($text, $prefix)) { $text = substr($text, strlen($prefix)); break; }
    }
    // Open Banking inverte a ordem: "Iniciada por: BANCO - NOME - CPF..."
    $text = preg_replace('/^Iniciada por:[^-]*-\s*/u', '', $text);
    // "NOME - 12.345.678/0001-90 - BANCO (0033) Agência: 1 Conta: 2-3" => "NOME"
    $text = preg_split('/ - (?=\d{2}\.\d{3}\.\d{3}\/|•••\.\d{3}\.\d{3}-|\d{3}\.\d{3}\.\d{3}-)/u', $text)[0];
    $text = preg_replace('/\s+(Agência|Conta):.*$/u', '', $text);
    $text = trim(preg_replace('/\s+/u', ' ', $text), " -\t\n\r");
    return mb_substr($text === '' ? 'Lançamento' : $text, 0, 200);
}

function cv_statement_category(string $description, string $direction): string {
    $haystack = mb_strtoupper($description, 'UTF-8');
    foreach (CV_STATEMENT_RULES as $category => $needles) {
        if ($category === 'Salários' && $direction !== 'income') continue;
        foreach ($needles as $needle) if (str_contains($haystack, $needle)) return $category;
    }
    return 'Outros';
}

function cv_statement_not_spending(string $description): bool {
    $haystack = mb_strtoupper($description, 'UTF-8');
    foreach (CV_STATEMENT_NOT_SPENDING as $needle) if (str_contains($haystack, $needle)) return true;
    return false;
}

// Transferência para a própria conta: o nome do titular aparece do outro lado.
// Exige duas palavras do nome, para não confundir com um xará.
function cv_statement_plain(string $value): string {
    $ascii = @iconv('UTF-8', 'ASCII//TRANSLIT', $value);
    return preg_replace('/[^a-z ]+/', ' ', mb_strtolower($ascii === false ? $value : $ascii, 'UTF-8'));
}
function cv_statement_self(string $description, string $name): bool {
    $haystack = ' ' . trim(preg_replace('/\s+/', ' ', cv_statement_plain($description))) . ' ';
    $hits = 0;
    foreach (preg_split('/\s+/', trim(cv_statement_plain($name))) as $token) {
        if (mb_strlen($token) < 3) continue;
        if (str_contains($haystack, " $token ")) $hits++;
    }
    return $hits >= 2;
}

// Gasto e devolução do mesmo valor, com a mesma descrição, se anulam.
function cv_statement_pair_refunds(array $rows): array {
    $used = [];
    foreach ($rows as $i => $row) {
        if (isset($used[$i])) continue;
        foreach ($rows as $j => $other) {
            if ($i === $j || isset($used[$j])) continue;
            if ($row['amount_cents'] !== $other['amount_cents']) continue;
            if ($row['direction'] === $other['direction']) continue;
            if (mb_strtolower($row['title'], 'UTF-8') !== mb_strtolower($other['title'], 'UTF-8')) continue;
            $used[$i] = true; $used[$j] = true;
            $rows[$i]['refunded'] = true; $rows[$j]['refunded'] = true;
            break;
        }
    }
    return $rows;
}

function cv_statement_amount(string $value): array {
    $clean = trim($value);
    if (!preg_match('/^-?\d+([.,]\d{1,2})?$/', $clean)) cv_fail('Valor inválido no extrato: ' . mb_substr($clean, 0, 20));
    $negative = str_starts_with($clean, '-');
    [$whole, $fraction] = array_pad(preg_split('/[.,]/', ltrim($clean, '-')), 2, '');
    $cents = (int)$whole * 100 + (int)str_pad($fraction, 2, '0');
    if ($cents < 1) cv_fail('Lançamento de valor zero no extrato.');
    return [$cents, $negative ? 'expense' : 'income'];
}

function cv_statement_day(string $value): string {
    if (!preg_match('#^(\d{2})/(\d{2})/(\d{4})$#', trim($value), $m)) cv_fail('Data inválida no extrato: ' . mb_substr($value, 0, 20));
    return cv_day("$m[3]-$m[2]-$m[1]");
}

function cv_statement_id(string $user, string $external): string {
    return md5('nubank:' . $user . ':' . $external);
}

// Lê o CSV e devolve as linhas prontas para a prévia, sem gravar nada.
function cv_statement_parse(string $user, string $csv, ?string $owner = null): array {
    $owner ??= (string)(cv_query('SELECT name FROM cv_users WHERE id=?', [$user])->fetchColumn() ?: '');
    $csv = preg_replace('/^\xEF\xBB\xBF/', '', $csv);
    $lines = preg_split('/\r\n|\r|\n/', trim($csv));
    if (!$lines || count($lines) < 2) cv_fail('O arquivo não tem lançamentos.');
    if (count($lines) > CV_STATEMENT_MAX_ROWS + 1) cv_fail('Limite de ' . CV_STATEMENT_MAX_ROWS . ' lançamentos por arquivo.');
    $header = cv_statement_fields($lines[0]);
    if (count($header) < 4 || mb_strtolower(trim($header[0])) !== 'data') cv_fail('Cabeçalho inesperado. Use o CSV do Nubank, com Data, Valor, Identificador e Descrição.');

    $rows = []; $seen = [];
    foreach (array_slice($lines, 1) as $line) {
        if (trim($line) === '') continue;
        $f = cv_statement_fields($line);
        if (count($f) < 4) cv_fail('Linha incompleta no extrato: ' . mb_substr($line, 0, 40));
        $day = cv_statement_day($f[0]);
        [$cents, $direction] = cv_statement_amount($f[1]);
        $external = cv_text($f[2], 100);
        $description = cv_text($f[3], 400);
        if ($external === '') cv_fail('Lançamento sem identificador no extrato.');
        if (isset($seen[$external])) continue;
        $seen[$external] = true;
        $id = cv_statement_id($user, $external);
        $rows[] = [
            'external_id' => $external,
            'id' => $id,
            'day' => $day,
            'month_day' => (int)substr($day, 8, 2),
            'amount_cents' => $cents,
            'direction' => $direction,
            'title' => cv_statement_title($description),
            'category' => cv_statement_category($description, $direction),
            'description' => $description,
            'already' => (bool)cv_query('SELECT id FROM cv_records WHERE id=? AND user_id=?', [$id, $user])->fetchColumn(),
            'not_spending' => cv_statement_not_spending($description) || cv_statement_self($description, $owner),
            'refunded' => false,
        ];
    }
    if (!$rows) cv_fail('O arquivo não tem lançamentos.');
    return cv_statement_pair_refunds($rows);
}

// Grava as linhas escolhidas. Reimportar o mesmo extrato não duplica.
function cv_statement_import(string $user, array $rows): array {
    if (!$rows) cv_fail('Escolha ao menos um lançamento.');
    if (count($rows) > CV_STATEMENT_MAX_ROWS) cv_fail('Limite de ' . CV_STATEMENT_MAX_ROWS . ' lançamentos por importação.');
    $settings = cv_settings($user);
    $created = 0; $skipped = 0; $categories = $settings['categories'] ?? [];
    cv_db()->beginTransaction();
    try {
        foreach ($rows as $row) {
            if (!is_array($row)) cv_fail('Lançamento inválido.');
            $external = cv_text($row['external_id'] ?? '', 100);
            if ($external === '') cv_fail('Lançamento sem identificador.');
            $id = cv_statement_id($user, $external);
            if (cv_query('SELECT id FROM cv_records WHERE id=? AND user_id=?', [$id, $user])->fetchColumn()) { $skipped++; continue; }
            $day = cv_day($row['day'] ?? '');
            $details = cv_details('transaction', [
                'direction' => $row['direction'] ?? 'expense',
                'amount_cents' => cv_int($row['amount_cents'] ?? 0, 1, 99999999999),
                'category' => cv_text($row['category'] ?? 'Outros', 80) ?: 'Outros',
                'notes' => '',
            ]);
            $title = cv_text($row['title'] ?? '', 200) ?: $details['category'];
            $month = substr($day, 0, 7) . '-01';
            cv_query('INSERT INTO cv_records (id,user_id,kind,title,day,status,details,revision,created_at,updated_at) VALUES (?,?,?,?,?,?,?,1,?,?)',
                [$id, $user, 'transaction', $title, $month, 'open', json_encode($details, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR), cv_now(), cv_now()]);
            if (!in_array($details['category'], $categories, true)) $categories[] = $details['category'];
            $created++;
        }
        if ($categories !== ($settings['categories'] ?? [])) {
            $settings['categories'] = $categories;
            cv_save_settings($user, $settings);
        }
        cv_audit($user, 'finance.statement', '', 'web');
        cv_db()->commit();
    } catch (Throwable $e) { cv_db()->rollBack(); throw $e; }
    return ['created' => $created, 'skipped' => $skipped];
}
