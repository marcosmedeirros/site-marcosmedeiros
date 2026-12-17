<?php
declare(strict_types=1);
require_once __DIR__ . '/tools.php';

// Notificações no celular (Web Push, RFC 8291 + VAPID, RFC 8292) só com openssl, sem biblioteca.
// As chaves e as inscrições ficam nos ajustes da pessoa; a chave privada nunca vai ao navegador.

function cv_b64u(string $raw): string { return rtrim(strtr(base64_encode($raw), '+/', '-_'), '='); }
function cv_b64u_decode(string $s): string {
    $raw = base64_decode(strtr($s, '-_', '+/') . str_repeat('=', (4 - strlen($s) % 4) % 4), true);
    if ($raw === false) cv_fail('Chave inválida.');
    return $raw;
}

// Ponto P-256 cru (65 bytes) dentro de uma chave pública PEM que o openssl entende.
function cv_p256_pem(string $point): string {
    if (strlen($point) !== 65 || $point[0] !== "\x04") cv_fail('Chave do aparelho inválida.');
    $der = hex2bin('3059301306072a8648ce3d020106082a8648ce3d030107034200') . $point;
    return "-----BEGIN PUBLIC KEY-----\n" . chunk_split(base64_encode($der), 64, "\n") . "-----END PUBLIC KEY-----\n";
}
function cv_p256_new(): array {
    $opt = ['curve_name' => 'prime256v1', 'private_key_type' => OPENSSL_KEYTYPE_EC];
    $key = openssl_pkey_new($opt);
    // PHP no Windows (testes locais) não acha o openssl.cnf sozinho.
    if (!$key && is_file($cnf = dirname(PHP_BINARY) . '/extras/ssl/openssl.cnf')) $key = openssl_pkey_new($opt + ['config' => $cnf]);
    if (!$key) throw new RuntimeException('openssl sem curva P-256');
    $d = openssl_pkey_get_details($key);
    $point = "\x04" . str_pad($d['ec']['x'], 32, "\0", STR_PAD_LEFT) . str_pad($d['ec']['y'], 32, "\0", STR_PAD_LEFT);
    $cnf = dirname(PHP_BINARY) . '/extras/ssl/openssl.cnf';
    if (!openssl_pkey_export($key, $pem) && is_file($cnf)) openssl_pkey_export($key, $pem, null, ['config' => $cnf]);
    return ['key' => $key, 'pem' => $pem, 'point' => $point];
}

function cv_push_keys(string $user): array {
    $s = cv_settings($user);
    if (empty($s['push']['vapid']['private'])) {
        $k = cv_p256_new();
        $s['push'] = ($s['push'] ?? []) + ['subs' => []];
        $s['push']['vapid'] = ['private' => $k['pem'], 'public' => cv_b64u($k['point'])];
        cv_save_settings($user, $s);
    }
    return $s['push']['vapid'];
}

// Assinatura ES256: o openssl devolve DER, o JWT quer r||s com 32 bytes cada.
function cv_es256(string $data, string $pem): string {
    if (!openssl_sign($data, $der, $pem, OPENSSL_ALGO_SHA256)) throw new RuntimeException('assinatura falhou');
    $pos = 2; $out = '';
    for ($i = 0; $i < 2; $i++) {
        $len = ord($der[$pos + 1]); $int = substr($der, $pos + 2, $len); $pos += 2 + $len;
        $out .= str_pad(ltrim($int, "\0"), 32, "\0", STR_PAD_LEFT);
    }
    return $out;
}
function cv_vapid_header(string $endpoint, array $vapid): string {
    $p = parse_url($endpoint);
    $claims = ['aud' => $p['scheme'] . '://' . $p['host'], 'exp' => time() + 12 * 3600, 'sub' => 'https://marcosmedeiros.site/controlevida/'];
    $body = cv_b64u(json_encode(['typ' => 'JWT', 'alg' => 'ES256'])) . '.' . cv_b64u(json_encode($claims, JSON_UNESCAPED_SLASHES));
    return 'vapid t=' . $body . '.' . cv_b64u(cv_es256($body, $vapid['private'])) . ', k=' . $vapid['public'];
}

// Cifra a mensagem para um aparelho (aes128gcm, um registro só).
function cv_push_encrypt(string $payload, string $uaPublic, string $authSecret): string {
    $as = cv_p256_new();
    $secret = openssl_pkey_derive(openssl_pkey_get_public(cv_p256_pem($uaPublic)), $as['key'], 32);
    if ($secret === false) throw new RuntimeException('ECDH falhou');
    $prkKey = hash_hmac('sha256', $secret, $authSecret, true);
    $ikm = hash_hmac('sha256', "WebPush: info\0" . $uaPublic . $as['point'] . "\x01", $prkKey, true);
    $salt = random_bytes(16);
    $prk = hash_hmac('sha256', $ikm, $salt, true);
    $cek = substr(hash_hmac('sha256', "Content-Encoding: aes128gcm\0\x01", $prk, true), 0, 16);
    $nonce = substr(hash_hmac('sha256', "Content-Encoding: nonce\0\x01", $prk, true), 0, 12);
    $cipher = openssl_encrypt($payload . "\x02", 'aes-128-gcm', $cek, OPENSSL_RAW_DATA, $nonce, $tag, '', 16);
    return $salt . pack('N', 4096) . chr(65) . $as['point'] . $cipher . $tag;
}

// Envia para todos os aparelhos da pessoa. Inscrição que o serviço diz que acabou sai da lista.
function cv_push_send(string $user, array $message): array {
    require_once dirname(__DIR__) . '/vendor/autoload.php';
    $s = cv_settings($user); $subs = $s['push']['subs'] ?? [];
    if (!$subs) return ['sent' => 0, 'devices' => 0];
    $vapid = cv_push_keys($user);
    $payload = json_encode($message, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    $http = new \GuzzleHttp\Client(['timeout' => 15, 'http_errors' => false]);
    $sent = 0; $keep = [];
    foreach ($subs as $sub) {
        try {
            $res = $http->post($sub['endpoint'], ['headers' => [
                'Authorization' => cv_vapid_header($sub['endpoint'], $vapid), 'Content-Encoding' => 'aes128gcm',
                'Content-Type' => 'application/octet-stream', 'TTL' => '43200', 'Urgency' => 'normal',
            ], 'body' => cv_push_encrypt($payload, cv_b64u_decode($sub['p256dh']), cv_b64u_decode($sub['auth']))]);
            $code = $res->getStatusCode();
            if ($code >= 200 && $code < 300) $sent++;
            if ($code !== 404 && $code !== 410) $keep[] = $sub;
            else continue;
            if ($code >= 300) error_log('ControleVida push ' . $code . ' ' . substr((string)$res->getBody(), 0, 200));
        } catch (Throwable $e) { $keep[] = $sub; error_log('ControleVida push ' . get_class($e)); }
    }
    if (count($keep) !== count($subs)) { $s = cv_settings($user); $s['push']['subs'] = $keep; cv_save_settings($user, $s); }
    return ['sent' => $sent, 'devices' => count($keep)];
}

function cv_push_subscribe(string $user, array $input): array {
    $sub = $input['subscription'] ?? null;
    $endpoint = cv_text($sub['endpoint'] ?? '', 800);
    if (!preg_match('#^https://[a-z0-9.-]+/#i', $endpoint)) cv_fail('Inscrição inválida.');
    $p256 = cv_text($sub['keys']['p256dh'] ?? '', 200); $auth = cv_text($sub['keys']['auth'] ?? '', 60);
    cv_p256_pem(cv_b64u_decode($p256)); if (strlen(cv_b64u_decode($auth)) !== 16) cv_fail('Inscrição inválida.');
    cv_push_keys($user);
    $s = cv_settings($user);
    $subs = array_values(array_filter($s['push']['subs'] ?? [], fn($x) => $x['endpoint'] !== $endpoint));
    $subs[] = ['endpoint' => $endpoint, 'p256dh' => $p256, 'auth' => $auth, 'since' => cv_now()];
    $s['push']['subs'] = array_slice($subs, -6);
    $s['reminders'] = cv_reminders($s['reminders'] ?? [] , true);
    cv_save_settings($user, $s);
    return ['devices' => count($s['push']['subs'])];
}

function cv_reminders(array $r, ?bool $on = null): array {
    $time = fn($v, $def) => preg_match('/^([01]\d|2[0-3]):[0-5]\d$/', (string)$v) ? $v : $def;
    return ['on' => $on ?? (bool)($r['on'] ?? false), 'morning' => $time($r['morning'] ?? '', '07:30'), 'evening' => $time($r['evening'] ?? '', '21:00'),
        'weekly' => (bool)($r['weekly'] ?? true), 'sent' => is_array($r['sent'] ?? null) ? $r['sent'] : []];
}

// O que o lembrete diz, a partir do dia de verdade.
function cv_push_message(string $user, string $what, string $day): ?array {
    $b = cv_brief($user, $day);
    $open = []; $total = 0;
    foreach ($b['due'] as $kind => $list) foreach ($list as $r) { $total++; if (empty($r['done']) && empty($r['missed'])) $open[] = $r['title']; }
    $url = '/controlevida/';
    if ($what === 'morning') {
        if (!$total) return null;
        $ev = array_values(array_filter($b['events_next_7_days'], fn($e) => ($e['day'] ?? '') === $day));
        $line = count($open) . ' ' . (count($open) === 1 ? 'coisa' : 'coisas') . ' para hoje' . ($ev ? ' e ' . $ev[0]['title'] . (isset($ev[0]['time']) ? ' às ' . $ev[0]['time'] : '') : '') . '.';
        return ['title' => 'Bom dia, bora?', 'body' => $line . ' Primeira: ' . ($open[0] ?? 'nada pendente') . '.', 'url' => $url, 'tag' => 'morning'];
    }
    if ($what === 'evening') {
        if (!$open) return null;
        $n = count($open);
        return ['title' => $n === 1 ? 'Falta 1 para fechar o dia' : "Faltam $n para fechar o dia", 'body' => implode(', ', array_slice($open, 0, 4)) . ($n > 4 ? '…' : ''), 'url' => $url, 'tag' => 'evening'];
    }
    if ($what === 'weekly') {
        $s = $b['score'];
        $earned = (int)($s['earned'] ?? 0); $target = (int)($s['target'] ?? 0);
        return ['title' => 'Sua semana', 'body' => "$earned de $target pontos." . ($earned >= $target && $target ? ' Semana batida!' : ' Abra para ver o resumo e planejar a próxima.'), 'url' => $url . '#today', 'tag' => 'weekly'];
    }
    return null;
}

// Chamado pelo cron a cada 15 minutos: manda o que estiver na hora e ainda não foi mandado hoje.
function cv_push_tick(?int $now = null): array {
    $now ??= time(); $day = date('Y-m-d', $now); $hm = date('H:i', $now); $log = [];
    foreach (cv_query('SELECT user_id FROM cv_settings')->fetchAll(PDO::FETCH_COLUMN) as $user) {
        $s = cv_settings($user); $r = cv_reminders($s['reminders'] ?? []);
        if (!$r['on'] || empty($s['push']['subs'])) continue;
        $vac = $s['vacation'] ?? null;
        if ($vac && $day >= $vac['from'] && $day <= $vac['to']) continue;
        $due = [];
        foreach (['morning', 'evening'] as $w) if ($hm >= $r[$w] && $hm < date('H:i', strtotime("$day {$r[$w]} +30 minutes")) && ($r['sent'][$w] ?? '') !== $day) $due[] = $w;
        if ($r['weekly'] && date('N', $now) === '7' && $hm >= '19:00' && $hm < '19:30' && ($r['sent']['weekly'] ?? '') !== $day) $due[] = 'weekly';
        foreach ($due as $w) {
            $msg = cv_push_message($user, $w, $day);
            $res = $msg ? cv_push_send($user, $msg) : ['sent' => 0, 'skipped' => true];
            $s = cv_settings($user); $s['reminders'] = cv_reminders($s['reminders'] ?? []); $s['reminders']['sent'][$w] = $day; cv_save_settings($user, $s);
            $log[] = [$user, $w, $res];
        }
    }
    return $log;
}
