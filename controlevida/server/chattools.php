<?php
declare(strict_types=1);
require_once __DIR__ . '/media.php';
require_once __DIR__ . '/extras.php';
require_once __DIR__ . '/fit.php';

// Ferramentas que só o chat do app tem: o que nas telas é botão (guarda-roupa, fotos, fichas,
// água, medidas, tema, módulos, férias, orçamento) aqui vira pedido em conversa. Não entram no
// conector MCP: várias dependem de uma foto anexada na conversa, que só existe aqui.

function cv_chat_extra_schema(): array {
    $day = ['type' => 'string', 'description' => 'Data local, formato YYYY-MM-DD. Padrao: hoje.'];
    $foto = ['type' => 'string', 'description' => 'Codigo de uma foto anexada na conversa (12 caracteres, vem escrito logo antes da foto).'];
    $cat = ['type' => 'string', 'enum' => CV_CLOSET_CATS, 'description' => 'camiseta:curta (camiseta de manga curta), camiseta:longa (manga longa), camiseta:regata (regatas), calca, bermuda, tenis, casaco, acessorio. Toda camiseta vai em uma das tres; nao use camiseta sozinho. Vazio: sem categoria.'];
    $id = ['type' => 'string'];
    $obj = fn(array $props, array $required = []) => ['type' => 'object', 'properties' => $props ?: (object)[], 'additionalProperties' => false] + ($required ? ['required' => $required] : []);
    $exercise = $obj(['name' => ['type' => 'string'], 'sets' => ['type' => 'integer', 'minimum' => 1, 'maximum' => 12], 'reps' => ['type' => 'integer', 'minimum' => 1, 'maximum' => 200], 'kg' => ['type' => 'number', 'minimum' => 0]], ['name']);
    return [
        ['name' => 'guarda_roupa', 'description' => 'Lista o guarda-roupa: pecas (id, nome, categoria, quantas vezes usou, ultimo uso) e looks (id, nome, pecas, se tem foto). Consulte antes de editar, montar look ou marcar uso.', 'inputSchema' => $obj([])],
        ['name' => 'salvar_peca', 'description' => 'Guarda-roupa. Com foto (codigo de uma foto anexada): cadastra uma peca nova a partir dela; de um nome curto pelo que voce ve (ex.: "Camiseta preta lisa") e a categoria. Com id: muda nome ou categoria de uma peca que ja existe. Varias fotos: uma chamada por foto.', 'inputSchema' => $obj(['foto' => $foto, 'id' => $id, 'name' => ['type' => 'string', 'maxLength' => 80], 'category' => $cat])],
        ['name' => 'salvar_look', 'description' => 'Cria um look (name e pieces: ids das pecas, de 1 a 12) ou atualiza um existente (id). foto: codigo de uma foto anexada da pessoa usando o look, que fica guardada nele. remover_foto tira a foto do look.', 'inputSchema' => $obj(['id' => $id, 'name' => ['type' => 'string', 'maxLength' => 80], 'pieces' => ['type' => 'array', 'items' => $id, 'maxItems' => 12], 'foto' => $foto, 'remover_foto' => ['type' => 'boolean']])],
        ['name' => 'usar_roupa', 'description' => 'Marca que a pessoa usou uma peca (peca_id) ou um look inteiro (look_id) num dia. on=false desfaz.', 'inputSchema' => $obj(['peca_id' => $id, 'look_id' => $id, 'day' => $day, 'on' => ['type' => 'boolean']])],
        ['name' => 'apagar_roupa', 'description' => 'Apaga de vez uma peca (peca_id) ou um look (look_id), com a foto. Nao tem volta: so com pedido claro da pessoa.', 'inputSchema' => $obj(['peca_id' => $id, 'look_id' => $id])],
        ['name' => 'fotos_de_evolucao', 'description' => 'Fotos de evolucao do corpo (Voce > Progresso). acao listar: ids e dias. guardar: salva a foto anexada (foto) no dia. apagar: remove pelo id, so com pedido claro.', 'inputSchema' => $obj(['acao' => ['type' => 'string', 'enum' => ['listar', 'guardar', 'apagar']], 'foto' => $foto, 'day' => $day, 'id' => $id], ['acao'])],
        ['name' => 'consultar_fit', 'description' => 'Treino e alimentacao: fichas de treino, refeicoes favoritas, metas do dia (proteina e agua), agua dos ultimos dias, plano de corrida, descanso entre series, e as ultimas medidas (peso, cintura) e sessoes de treino feitas.', 'inputSchema' => $obj([])],
        ['name' => 'ajustar_fit', 'description' => 'Muda a configuracao de treino e alimentacao; so as partes enviadas mudam. routines: a lista INTEIRA de fichas (consulte antes e reenvie as que ficam, com o id delas). favorites: a lista inteira de refeicoes favoritas. targets: metas do dia. rest_s: descanso entre series, em segundos. run: plano de corrida (null apaga).', 'inputSchema' => $obj([
            'routines' => ['type' => 'array', 'maxItems' => 12, 'items' => $obj(['id' => $id, 'name' => ['type' => 'string'], 'exercises' => ['type' => 'array', 'maxItems' => 30, 'items' => $exercise]], ['name', 'exercises'])],
            'favorites' => ['type' => 'array', 'maxItems' => 40, 'items' => $obj(['title' => ['type' => 'string'], 'meal' => ['type' => 'string', 'enum' => CV_FIT_MEALS], 'protein_g' => ['type' => 'integer', 'minimum' => 0], 'junk' => ['type' => 'boolean']], ['title'])],
            'targets' => $obj(['protein_g' => ['type' => 'integer', 'minimum' => 0, 'maximum' => 500], 'water_ml' => ['type' => 'integer', 'minimum' => 0, 'maximum' => 10000]]),
            'rest_s' => ['type' => 'integer', 'minimum' => 10, 'maximum' => 600],
            'run' => ['type' => ['object', 'null'], 'properties' => ['start' => $day, 'weeks' => ['type' => 'integer', 'minimum' => 2, 'maximum' => 30], 'from_km' => ['type' => 'number'], 'to_km' => ['type' => 'number'], 'per_week' => ['type' => 'integer', 'minimum' => 1, 'maximum' => 7]]],
        ])],
        ['name' => 'registrar_agua', 'description' => 'Agua do dia, em ml. modo somar (padrao) acrescenta ao que ja tem ("tomei um copo" = 250); modo total define o total do dia.', 'inputSchema' => $obj(['ml' => ['type' => 'integer', 'minimum' => 0, 'maximum' => 20000], 'modo' => ['type' => 'string', 'enum' => ['somar', 'total']], 'day' => $day], ['ml'])],
        ['name' => 'registrar_medida', 'description' => 'Medidas do corpo num dia: peso (kg) e/ou cintura (cm). Com id e revision corrige uma medida ja salva.', 'inputSchema' => $obj(['id' => $id, 'revision' => ['type' => 'integer', 'minimum' => 1], 'day' => $day, 'weight_kg' => ['type' => 'number'], 'waist_cm' => ['type' => 'number'], 'notes' => ['type' => 'string']])],
        ['name' => 'registrar_sessao', 'description' => 'Treino de musculacao FEITO, com as cargas: title (nome do treino), exercises com as series realizadas. Para so marcar que treinou, use concluir_registro no treino do dia. Com id e revision corrige uma sessao.', 'inputSchema' => $obj(['id' => $id, 'revision' => ['type' => 'integer', 'minimum' => 1], 'day' => $day, 'title' => ['type' => 'string'], 'routine' => ['type' => 'string', 'description' => 'id da ficha, se foi uma.'], 'duration_min' => ['type' => 'integer', 'minimum' => 0, 'maximum' => 1440],
            'exercises' => ['type' => 'array', 'minItems' => 1, 'maxItems' => 30, 'items' => $obj(['name' => ['type' => 'string'], 'sets' => ['type' => 'array', 'maxItems' => 12, 'items' => $obj(['reps' => ['type' => 'integer', 'minimum' => 1], 'kg' => ['type' => 'number', 'minimum' => 0]], ['reps'])]], ['name', 'sets'])]], ['title', 'exercises'])],
        ['name' => 'preferencias', 'description' => 'Aparencia e organizacao do app. Sem argumentos, consulta. theme troca o tema. modules_off: a lista INTEIRA dos modulos desligados (somem das telas, os dados ficam). categories: a lista inteira das categorias de dinheiro.', 'inputSchema' => $obj(['theme' => ['type' => 'string', 'enum' => CV_THEMES], 'modules_off' => ['type' => 'array', 'items' => ['type' => 'string', 'enum' => CV_MODULES]], 'categories' => ['type' => 'array', 'maxItems' => 80, 'items' => ['type' => 'string']]])],
        ['name' => 'modo_ferias', 'description' => 'Modo ferias: da folga, de from a to (ate 60 dias), ao que se repete nos grupos de kinds. on=false encerra e devolve os dias. So quando a pessoa pedir.', 'inputSchema' => $obj(['on' => ['type' => 'boolean'], 'from' => $day, 'to' => $day, 'kinds' => ['type' => 'array', 'items' => ['type' => 'string', 'enum' => CV_VACATION_KINDS]]], ['on'])],
        ['name' => 'orcamento', 'description' => 'Orcamento do mes por categoria, em centavos. Sem set, consulta. set muda so as categorias enviadas; amount_cents 0 tira a categoria do orcamento.', 'inputSchema' => $obj(['set' => ['type' => 'array', 'maxItems' => 40, 'items' => $obj(['category' => ['type' => 'string'], 'amount_cents' => ['type' => 'integer', 'minimum' => 0]], ['category', 'amount_cents'])]])],
    ];
}

function cv_chat_extra_names(): array { return array_column(cv_chat_extra_schema(), 'name'); }

// Consulta pura não acende o aviso de "salvo" na conversa.
function cv_chat_extra_reads(string $name, array $d): bool {
    if (in_array($name, ['guarda_roupa', 'consultar_fit'], true)) return true;
    if ($name === 'fotos_de_evolucao') return ($d['acao'] ?? '') === 'listar';
    if ($name === 'preferencias') return !array_intersect(['theme', 'modules_off', 'categories'], array_keys($d));
    if ($name === 'orcamento') return empty($d['set']);
    return false;
}

function cv_prefs(string $user, array $input): array {
    $data = cv_settings($user);
    if (array_key_exists('theme', $input)) $data['theme'] = cv_enum($input['theme'] ?? '', CV_THEMES);
    if (array_key_exists('modules_off', $input)) {
        if (!is_array($input['modules_off']) || count($input['modules_off']) > count(CV_MODULES)) cv_fail('Módulos inválidos.');
        $data['modules_off'] = array_values(array_unique(array_map(fn($m) => cv_enum($m, CV_MODULES), $input['modules_off'])));
    }
    cv_save_settings($user, $data);
    return ['theme' => $data['theme'] ?? 'padrao', 'modules_off' => $data['modules_off'] ?? []];
}

function cv_chat_closet(string $user): array {
    $all = cv_closet_list($user);
    return ['pieces' => array_map(fn($p) => ['id' => $p['id'], 'name' => $p['name'], 'category' => $p['category'], 'wears' => $p['wears'], 'last' => $p['last']], $all['pieces']),
        'looks' => array_map(fn($l) => ['id' => $l['id'], 'name' => $l['name'], 'pieces' => $l['pieces'], 'has_photo' => $l['photo'] !== ''], $all['looks'])];
}

function cv_chat_extra_run(string $user, string $name, array $d): mixed {
    $today = date('Y-m-d');
    $day = fn() => cv_day(($d['day'] ?? '') !== '' ? $d['day'] : $today);
    if (in_array($name, ['guarda_roupa', 'salvar_peca', 'salvar_look', 'usar_roupa', 'apagar_roupa', 'fotos_de_evolucao'], true)) cv_schema();
    switch ($name) {
        case 'guarda_roupa':
            return cv_chat_closet($user);
        case 'salvar_peca':
            if (($d['id'] ?? '') !== '') {
                $row = cv_closet_own($user, $d['id']);
                cv_closet_update($user, $row['id'], $d['name'] ?? $row['name'], $d['category'] ?? (CV_CLOSET_OLD[$row['category']] ?? $row['category']));
                return ['saved' => $row['id']];
            }
            if (($d['foto'] ?? '') === '') cv_fail('Para cadastrar uma peça, a pessoa precisa mandar a foto dela na conversa. Peça a foto.');
            $a = cv_attach_need($user, $d['foto']);
            return ['saved' => cv_closet_add($user, cv_attach_file($a), $a['mime'], $d['name'] ?? '', $d['category'] ?? '', 'chat')];
        case 'salvar_look':
            $look = ($d['id'] ?? '') !== '' ? cv_closet_own_look($user, $d['id']) : null;
            $a = ($d['foto'] ?? '') !== '' ? cv_attach_need($user, $d['foto']) : null;
            $saved = cv_closet_look_save($user, ['id' => $look['id'] ?? '', 'name' => $d['name'] ?? ($look['name'] ?? ''), 'pieces' => $d['pieces'] ?? ($look ? (json_decode($look['pieces'], true) ?: []) : null)]);
            if ($a) cv_closet_look_set_photo($user, $saved, cv_attach_file($a), $a['mime']);
            elseif (($d['remover_foto'] ?? false) === true) cv_closet_look_clear_photo($user, $saved);
            return ['saved' => $saved, 'has_photo' => $a !== null || ($look && !($d['remover_foto'] ?? false) && cv_closet_look_photo($look) !== null)];
        case 'usar_roupa':
            $on = ($d['on'] ?? true) !== false;
            if (($d['look_id'] ?? '') !== '') cv_closet_look_wear($user, $d['look_id'], $day(), $on);
            elseif (($d['peca_id'] ?? '') !== '') cv_closet_wear($user, cv_closet_own($user, $d['peca_id'])['id'], $day(), $on);
            else cv_fail('Informe peca_id ou look_id.');
            return ['day' => $day(), 'on' => $on];
        case 'apagar_roupa':
            if (($d['look_id'] ?? '') !== '') cv_closet_look_delete($user, $d['look_id']);
            elseif (($d['peca_id'] ?? '') !== '') cv_closet_delete($user, $d['peca_id'], 'chat');
            else cv_fail('Informe peca_id ou look_id.');
            return ['deleted' => true];
        case 'fotos_de_evolucao':
            $acao = cv_enum($d['acao'] ?? '', ['listar', 'guardar', 'apagar']);
            if ($acao === 'guardar') { $a = cv_attach_need($user, $d['foto'] ?? ''); return ['saved' => cv_photo_add($user, cv_attach_file($a), $a['mime'], $day(), 'chat'), 'day' => $day()]; }
            if ($acao === 'apagar') { cv_photo_delete($user, $d['id'] ?? '', 'chat'); return ['deleted' => true]; }
            return ['photos' => array_map(fn($p) => ['id' => $p['id'], 'day' => $p['day']], cv_photo_list($user))];
        case 'consultar_fit':
            $f = cv_fit($user);
            $recent = fn(string $kind, int $n) => array_slice(array_map(fn($r) => ['id' => $r['id'], 'revision' => $r['revision'], 'day' => $r['day'], 'title' => $r['title']] + array_diff_key($r['details'], ['notes' => 1]), cv_list($user, ['kind' => $kind, 'from' => date('Y-m-d', strtotime('-120 days'))])), -$n);
            return ['routines' => $f['routines'], 'favorites' => $f['favorites'], 'targets' => $f['targets'], 'water_ml_by_day' => array_slice((array)$f['water'], -7, null, true), 'run' => $f['run'], 'rest_s' => $f['rest_s'], 'measures' => $recent('measure', 12), 'sessions' => $recent('session', 8)];
        case 'ajustar_fit':
            $in = array_intersect_key($d, array_flip(['routines', 'favorites', 'targets', 'rest_s', 'run']));
            if (!$in) cv_fail('Nada para mudar: envie routines, favorites, targets, rest_s ou run.');
            $f = cv_fit_save($user, $in);
            return ['routines' => $f['routines'], 'favorites' => $f['favorites'], 'targets' => $f['targets'], 'run' => $f['run'], 'rest_s' => $f['rest_s']];
        case 'registrar_agua':
            $ml = cv_int($d['ml'] ?? 0, 0, 20000);
            $have = (int)((cv_settings($user)['fit']['water'] ?? [])[$day()] ?? 0);
            $total = ($d['modo'] ?? 'somar') === 'total' ? $ml : min(20000, $have + $ml);
            $f = cv_fit_water($user, ['day' => $day(), 'ml' => $total]);
            return ['day' => $day(), 'total_ml' => $total, 'target_ml' => $f['targets']['water_ml']];
        case 'registrar_medida':
            $out = cv_save($user, array_intersect_key($d, ['id' => 1, 'revision' => 1]) + ['kind' => 'measure', 'title' => 'Medidas', 'day' => $day(), 'details' => array_intersect_key($d, ['weight_kg' => 1, 'waist_cm' => 1, 'notes' => 1])], 'chat');
            return ['id' => $out['id'], 'revision' => $out['revision'], 'day' => $out['day']];
        case 'registrar_sessao':
            $out = cv_save($user, array_intersect_key($d, ['id' => 1, 'revision' => 1]) + ['kind' => 'session', 'title' => $d['title'] ?? '', 'day' => $day(), 'details' => array_intersect_key($d, ['routine' => 1, 'duration_min' => 1, 'exercises' => 1])], 'chat');
            return ['id' => $out['id'], 'revision' => $out['revision'], 'day' => $out['day']];
        case 'preferencias':
            if (array_key_exists('categories', $d)) {
                if (!is_array($d['categories']) || count($d['categories']) > 80) cv_fail('Categorias inválidas.');
                $s = cv_settings($user);
                $s['categories'] = array_values(array_unique(array_filter(array_map(fn($v) => cv_text($v, 80), $d['categories']))));
                if (!$s['categories']) cv_fail('Deixe pelo menos uma categoria.');
                cv_save_settings($user, $s);
            }
            $p = cv_prefs($user, array_intersect_key($d, ['theme' => 1, 'modules_off' => 1]));
            return $p + ['themes' => CV_THEMES, 'modules' => CV_MODULES, 'categories' => cv_settings($user)['categories'] ?? []];
        case 'modo_ferias':
            return cv_vacation($user, $d);
        case 'orcamento':
            $now = cv_settings($user)['budgets'] ?? [];
            if (!empty($d['set'])) {
                if (!is_array($d['set'])) cv_fail('Orçamento inválido.');
                foreach ($d['set'] as $item) { if (!is_array($item)) cv_fail('Orçamento inválido.'); $now[cv_text((string)($item['category'] ?? ''), 80)] = $item['amount_cents'] ?? 0; }
                unset($now['']);
                $now = cv_budgets($user, ['budgets' => $now]);
            }
            return ['budgets_cents' => $now, 'categories' => cv_settings($user)['categories'] ?? []];
    }
    cv_fail('Ferramenta desconhecida.');
}
