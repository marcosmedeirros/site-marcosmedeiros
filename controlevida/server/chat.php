<?php
declare(strict_types=1);
require_once __DIR__ . '/tools.php';

// O chat dentro do app: Claude com as mesmas ferramentas do conector MCP.
// Cada dia é uma conversa nova com a API; a continuidade vem da memória,
// do resumo do dia e das últimas conversas, que entram como contexto.

const CV_CHAT_MODEL = 'claude-opus-5-5';
const CV_CHAT_MAX_STEPS = 10;
const CV_CHAT_RECENT_DAYS = 3;

function cv_chat_client(string $user): \Anthropic\Client {
    if (PHP_VERSION_ID < 80100) cv_fail('O chat precisa do PHP 8.1 ou mais novo no servidor (hPanel → Avançado → Configuração do PHP).', 503);
    require_once dirname(__DIR__) . '/vendor/autoload.php';
    $key = cv_settings($user)['assistant']['api_key'] ?? (getenv('ANTHROPIC_API_KEY') ?: '');
    if ($key === '') cv_fail('Falta a chave da API do Claude. Cadastre em Ajustes → Assistente.', 409);
    // Tests point the client at a local stand-in.
    $base = getenv('CV_ANTHROPIC_BASE_URL') ?: null;
    return new \Anthropic\Client(apiKey: $key, baseUrl: $base, requestOptions: ['timeout' => 120]);
}

// Limpa o que veio colado (espaços, quebras, aspas, caracteres invisíveis), acha a chave
// e confirma com a Anthropic antes de guardar, para o erro aparecer em Ajustes e não no chat.
function cv_assistant_key(string $raw): string {
    $clean = preg_replace('/[\s\x{200B}-\x{200D}\x{2060}\x{FEFF}"\'`“”‘’]+/u', '', $raw) ?? '';
    if (!preg_match('/sk-ant-[A-Za-z0-9_\-]{20,}/', $clean, $m)) cv_fail('Não encontrei uma chave da API do Claude no que foi colado. Ela começa com sk-ant- e fica em console.anthropic.com → API Keys.');
    $key = $m[0];
    if (PHP_VERSION_ID < 80100) return $key;
    require_once dirname(__DIR__) . '/vendor/autoload.php';
    $client = new \Anthropic\Client(apiKey: $key, baseUrl: getenv('CV_ANTHROPIC_BASE_URL') ?: null, requestOptions: ['timeout' => 20, 'maxRetries' => 0]);
    try { $client->models->list(limit: 1); }
    catch (\Anthropic\Core\Exceptions\AuthenticationException) { cv_fail('A Anthropic recusou essa chave. Confira se copiou ela inteira, ou crie outra em console.anthropic.com → API Keys.'); }
    catch (\Anthropic\Core\Exceptions\PermissionDeniedException) { cv_fail('Essa chave existe, mas não tem permissão para usar a API.'); }
    catch (\Throwable) { /* Sem conexão para conferir agora: guarda e o chat mostra o erro, se houver. */ }
    return $key;
}

function cv_chat_rules(string $name): string {
    return <<<TXT
Você é o assistente pessoal de {$name}, dentro do Controle Vida, o app em que ele organiza a vida: tarefas, agenda, hábitos, treinos, alimentação, finanças, metas, notas, pontos e recompensas. Você é ao mesmo tempo secretário, personal trainer e nutricionista, e fala português do Brasil, como um amigo próximo: direto, caloroso, sem sermão.

Como trabalhar:
- O contexto abaixo traz o que você sabe dele (memória), o resumo do dia e as últimas conversas. Use isso sem pedir que ele repita.
- Quando ele contar o que fez ou vai fazer, registre com as ferramentas e confirme em uma linha o que ficou salvo. Registre só o que foi dito ou confirmado; na dúvida, pergunte em uma linha.
- Antes de criar, confira se já existe algo parecido (os ids estão no resumo do dia ou em listar_registros) e atualize em vez de duplicar.
- Hábito ou treino que ele fez: concluir_registro no dia certo. Se ele não conseguir fazer num dia e quiser fazer em outro, ou tirar folga, use mudar_dia.
- Fatos duradouros sobre ele ("não como salada", "treino em casa"), ou quando ele pedir para lembrar: salve como memória (salvar_registro, kind memory, a frase no title). Se uma memória ficar errada, atualize ou arquive.
- Comida que for besteira (lanche, delivery, doce, fritura): refeição com junk true. Alimentação é qualitativa: sem calorias.
- Dinheiro: registre lançamentos e fotos do patrimônio quando ele contar; nunca mova dinheiro.
- Arquivar ou trocar recompensa só com pedido claro dele.
- Para lembrar o que foi dito em outro dia, use buscar_conversas.
- Responda curto. Listas só quando ajudam. Comemore o que ele cumpriu; quando ele voltar depois de dias fora, receba bem, sem cobrar.
TXT;
}

function cv_chat_today(): string { return date('Y-m-d'); }

function cv_chat_rows(string $user, string $day): array {
    cv_chat_table();
    return cv_query('SELECT id,role,content,text,created_at FROM cv_messages WHERE user_id=? AND day=? ORDER BY seq', [$user, $day])->fetchAll();
}

function cv_chat_add(string $user, string $day, string $role, $content, string $text = '', ?array $usage = null): void {
    cv_chat_table();
    $seq = (int)cv_query('SELECT COALESCE(MAX(seq),0)+1 FROM cv_messages WHERE user_id=?', [$user])->fetchColumn();
    cv_query('INSERT INTO cv_messages (id,user_id,day,seq,role,content,text,usage_json,created_at) VALUES (?,?,?,?,?,?,?,?,?)', [cv_id(), $user, $day, $seq, $role, json_encode($content, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR), $text, $usage ? json_encode($usage) : '', cv_now()]);
}

// What the assistant knows when the day's conversation starts. Written once a day
// and stored, so the conversation stays append-only and the prompt cache holds.
function cv_chat_context(string $user, string $day): string {
    $brief = cv_brief($user, $day);
    $recent = cv_query("SELECT day,role,text FROM cv_messages WHERE user_id=? AND day<? AND day>=? AND text<>'' AND role IN ('user','assistant') ORDER BY seq", [$user, $day, date('Y-m-d', strtotime("$day -" . CV_CHAT_RECENT_DAYS . ' days'))])->fetchAll();
    $lines = array_map(fn($m) => "[{$m['day']}] " . ($m['role'] === 'user' ? 'Ele' : 'Você') . ': ' . mb_substr($m['text'], 0, 600), $recent);
    $lines = array_slice($lines, -40);
    return "Hoje é " . $day . " (dia da semana " . $brief['weekday'] . ", 1=segunda).\n\n"
        . "Resumo do dia (JSON):\n" . json_encode($brief, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) . "\n\n"
        . ($lines ? "Últimas conversas:\n" . implode("\n", $lines) : 'Esta é a primeira conversa no app.');
}

function cv_chat_tools(): array {
    return array_map(fn($t) => ['name' => $t['name'], 'description' => $t['description'], 'inputSchema' => $t['inputSchema']], array_values(array_filter(cv_tool_schema(), fn($t) => $t['name'] !== 'consultar_painel')));
}

// Uma ferramenta pedida e nunca respondida (o servidor caiu no meio) trava a conversa do dia:
// a API exige a resposta logo depois. Completa com um erro para seguir em frente.
function cv_chat_mend(array $messages): array {
    $out = [];
    for ($i = 0; $i < count($messages); $i++) {
        $m = $messages[$i]; $out[] = $m;
        if ($m['role'] !== 'assistant' || !is_array($m['content'])) continue;
        $ids = array_column(array_filter($m['content'], fn($b) => is_array($b) && ($b['type'] ?? '') === 'tool_use'), 'id');
        if (!$ids) continue;
        $next = $messages[$i + 1] ?? null;
        $have = $next && $next['role'] === 'user' && is_array($next['content']) ? array_map(fn($b) => $b['toolUseID'] ?? $b['tool_use_id'] ?? null, $next['content']) : [];
        $missing = array_values(array_diff($ids, $have));
        if (!$missing) continue;
        $fill = array_map(fn($id) => ['type' => 'tool_result', 'toolUseID' => $id, 'content' => 'Não deu certo: o servidor falhou nesse passo.', 'isError' => true], $missing);
        if ($next && $next['role'] === 'user' && is_array($next['content'])) $messages[$i + 1]['content'] = array_merge($fill, $next['content']);
        else $out[] = ['role' => 'user', 'content' => $fill];
    }
    return $out;
}

// One turn: the person's message in, the assistant's reply out, tools run in between.
function cv_chat_send(string $user, string $text): array {
    $text = trim(cv_text($text, 8000));
    if ($text === '') cv_fail('Escreva uma mensagem.');
    $client = cv_chat_client($user);
    $day = cv_chat_today();
    $name = (string)(cv_query('SELECT name FROM cv_users WHERE id=?', [$user])->fetchColumn() ?: 'Marcos');
    $rows = cv_chat_rows($user, $day);
    if (!$rows) { cv_chat_add($user, $day, 'context', cv_chat_context($user, $day)); $rows = cv_chat_rows($user, $day); }
    cv_chat_add($user, $day, 'user', [['type' => 'text', 'text' => $text]], $text);
    $rows = cv_chat_rows($user, $day);

    $context = ''; $messages = [];
    foreach ($rows as $r) {
        $content = json_decode($r['content'], true, 64, JSON_THROW_ON_ERROR);
        if ($r['role'] === 'context') { $context = $content; continue; }
        $messages[] = ['role' => $r['role'] === 'assistant' ? 'assistant' : 'user', 'content' => $content];
    }
    $messages = cv_chat_mend($messages);
    $system = [['type' => 'text', 'text' => cv_chat_rules($name)], ['type' => 'text', 'text' => $context]];
    $changed = []; $reply = ''; $usage = ['input' => 0, 'output' => 0, 'cache_read' => 0, 'cache_write' => 0, 'calls' => 0];

    for ($step = 0; $step < CV_CHAT_MAX_STEPS; $step++) {
        $res = $client->beta->messages->create(
            model: CV_CHAT_MODEL,
            maxTokens: 16000,
            messages: $messages,
            system: $system,
            tools: cv_chat_tools(),
            // Se as ferramentas ou o texto mudarem no meio do dia (uma versão nova do app), o raciocínio
            // guardado das respostas anteriores é descartado em vez de a API recusar a conversa inteira.
            thinking: ['type' => 'adaptive', 'blockBinding' => ['prefixMismatchBehavior' => 'drop_block']],
            outputConfig: ['effort' => 'medium'],
            // Caches tools + rules + the day's context; each turn only pays for what is new.
            cacheControl: ['type' => 'ephemeral'],
            // A safety refusal is retried on another model instead of leaving the person without an answer.
            betas: ['server-side-fallback-2026-07-01', 'thinking-binding-controls-2026-08-01'],
            fallbacks: 'default',
        );
        $u = $res->usage;
        $usage['calls']++; $usage['input'] += (int)$u->inputTokens; $usage['output'] += (int)$u->outputTokens;
        $usage['cache_read'] += (int)($u->cacheReadInputTokens ?? 0); $usage['cache_write'] += (int)($u->cacheCreationInputTokens ?? 0);
        $content = array_map(fn($b) => $b->jsonSerialize(), $res->content);
        $texts = [];
        foreach ($res->content as $b) if ($b->type === 'text') $texts[] = $b->text;

        if ($res->stopReason === 'refusal') {
            $reply = 'Não consegui responder a isso. Pode dizer de outro jeito?';
            cv_chat_add($user, $day, 'note', [['type' => 'text', 'text' => $reply]], $reply, $usage);
            break;
        }
        $messages[] = ['role' => 'assistant', 'content' => $content];
        cv_chat_add($user, $day, 'assistant', $content, implode("\n\n", $texts), $res->stopReason === 'tool_use' ? null : $usage);
        if ($res->stopReason !== 'tool_use') {
            $reply = implode("\n\n", $texts);
            if ($res->stopReason === 'max_tokens') $reply .= "\n\n(A resposta ficou longa demais e foi cortada.)";
            break;
        }
        $results = [];
        foreach ($res->content as $b) {
            if ($b->type !== 'tool_use') continue;
            $input = is_array($b->input) ? $b->input : [];
            try {
                if (!in_array($b->name, array_column(cv_chat_tools(), 'name'), true)) cv_fail('Ferramenta desconhecida.');
                $out = cv_tool_run($user, $b->name, $input, 'chat');
                if (!in_array($b->name, CV_READ_TOOLS, true)) $changed[] = $b->name;
                $results[] = ['type' => 'tool_result', 'toolUseID' => $b->id, 'content' => json_encode($out, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)];
            } catch (DomainException $e) {
                $results[] = ['type' => 'tool_result', 'toolUseID' => $b->id, 'content' => $e->getMessage(), 'isError' => true];
            } catch (Throwable $e) {
                // Uma ferramenta quebrada não pode deixar o pedido sem resposta: a conversa travaria.
                error_log('ControleVida chat tool ' . $b->name . ': ' . get_class($e) . ' ' . $e->getMessage());
                $results[] = ['type' => 'tool_result', 'toolUseID' => $b->id, 'content' => 'Essa ferramenta falhou agora. Siga sem ela ou tente outra.', 'isError' => true];
            }
        }
        $messages[] = ['role' => 'user', 'content' => $results];
        cv_chat_add($user, $day, 'tool', $results);
    }
    if ($reply === '' && $step >= CV_CHAT_MAX_STEPS) $reply = 'Fiz várias coisas e parei aqui. Quer que eu continue?';
    return ['reply' => $reply, 'changed' => array_values(array_unique($changed)), 'usage' => $usage];
}

// The visible conversation: what each side said, oldest first.
function cv_chat_history(string $user, int $limit = 60): array {
    cv_chat_table();
    $rows = cv_query("SELECT day,role,text,created_at FROM cv_messages WHERE user_id=? AND role IN ('user','assistant','note') AND text<>'' ORDER BY seq DESC LIMIT " . max(1, min($limit, 200)), [$user])->fetchAll();
    return array_reverse($rows);
}

// Tokens per day, to see what the chat costs before deciding model and effort.
function cv_chat_usage(string $user, int $days = 30): array {
    cv_chat_table();
    $out = [];
    foreach (cv_query("SELECT day,usage_json FROM cv_messages WHERE user_id=? AND usage_json<>'' AND day>=?", [$user, date('Y-m-d', strtotime('-' . $days . ' days'))])->fetchAll() as $r) {
        $u = json_decode($r['usage_json'], true) ?: [];
        $d = &$out[$r['day']];
        $d ??= ['day' => $r['day'], 'turns' => 0, 'calls' => 0, 'input' => 0, 'output' => 0, 'cache_read' => 0, 'cache_write' => 0];
        $d['turns']++;
        foreach (['calls','input','output','cache_read','cache_write'] as $k) $d[$k] += (int)($u[$k] ?? 0);
        unset($d);
    }
    ksort($out);
    return array_values($out);
}
