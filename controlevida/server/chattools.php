<?php
declare(strict_types=1);
require_once __DIR__ . '/media.php';
require_once __DIR__ . '/extras.php';
require_once __DIR__ . '/fit.php';
require_once __DIR__ . '/life.php';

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
        ['name' => 'salvar_peca', 'description' => 'Guarda-roupa. Com foto (codigo de uma foto anexada): cadastra uma peca nova a partir dela; de um nome curto pelo que voce ve (ex.: "Camiseta preta lisa") e a categoria. Com id: muda nome, categoria ou uso de uma peca que ja existe. uso: sair (roupa de sair) ou casa (roupa de casa e treino); so preencha se ele disser. Varias fotos: uma chamada por foto.', 'inputSchema' => $obj(['foto' => $foto, 'id' => $id, 'name' => ['type' => 'string', 'maxLength' => 80], 'category' => $cat, 'uso' => ['type' => 'string', 'enum' => ['', 'sair', 'casa']]])],
        ['name' => 'salvar_look', 'description' => 'Cria um look (name e pieces: ids das pecas, de 1 a 12) ou atualiza um existente (id). foto: codigo de uma foto anexada da pessoa usando o look, que fica guardada nele. remover_foto tira a foto do look.', 'inputSchema' => $obj(['id' => $id, 'name' => ['type' => 'string', 'maxLength' => 80], 'pieces' => ['type' => 'array', 'items' => $id, 'maxItems' => 12], 'foto' => $foto, 'remover_foto' => ['type' => 'boolean']])],
        ['name' => 'usar_roupa', 'description' => 'Marca que a pessoa usou uma peca (peca_id) ou um look inteiro (look_id) num dia. on=false desfaz.', 'inputSchema' => $obj(['peca_id' => $id, 'look_id' => $id, 'day' => $day, 'on' => ['type' => 'boolean']])],
        ['name' => 'apagar_roupa', 'description' => 'Apaga de vez uma peca (peca_id) ou um look (look_id), com a foto. Nao tem volta: so com pedido claro da pessoa.', 'inputSchema' => $obj(['peca_id' => $id, 'look_id' => $id])],
        ['name' => 'fotos_de_evolucao', 'description' => 'Fotos de evolucao do corpo (Voce > Progresso). acao listar: ids e dias. guardar: salva a foto anexada (foto) no dia. apagar: remove pelo id, so com pedido claro.', 'inputSchema' => $obj(['acao' => ['type' => 'string', 'enum' => ['listar', 'guardar', 'apagar']], 'foto' => $foto, 'day' => $day, 'id' => $id], ['acao'])],
        ['name' => 'consultar_fit', 'description' => 'Treino, alimentacao e saude: health_by_day traz, dos ultimos 14 dias, o que o iPhone mandou do Apple Saude (wake e bed em HH:MM, sleep_min, steps, screen_min). Fichas de treino, refeicoes favoritas, metas do dia (proteina e agua), agua dos ultimos dias, plano de corrida, descanso entre series, e as ultimas medidas (peso, cintura) e sessoes de treino feitas.', 'inputSchema' => $obj([])],
        ['name' => 'ajustar_fit', 'description' => 'Muda a configuracao de treino e alimentacao; so as partes enviadas mudam. routines: a lista INTEIRA de fichas (consulte antes e reenvie as que ficam, com o id delas). favorites: a lista inteira de refeicoes favoritas. targets: metas do dia. rest_s: descanso entre series, em segundos. run: plano de corrida (null apaga).', 'inputSchema' => $obj([
            'routines' => ['type' => 'array', 'maxItems' => 12, 'items' => $obj(['id' => $id, 'name' => ['type' => 'string'], 'exercises' => ['type' => 'array', 'maxItems' => 30, 'items' => $exercise]], ['name', 'exercises'])],
            'favorites' => ['type' => 'array', 'maxItems' => 40, 'items' => $obj(['title' => ['type' => 'string'], 'meal' => ['type' => 'string', 'enum' => CV_FIT_MEALS], 'protein_g' => ['type' => 'integer', 'minimum' => 0], 'junk' => ['type' => 'boolean']], ['title'])],
            'targets' => $obj(['protein_g' => ['type' => 'integer', 'minimum' => 0, 'maximum' => 500], 'water_ml' => ['type' => 'integer', 'minimum' => 0, 'maximum' => 10000]]),
            'rest_s' => ['type' => 'integer', 'minimum' => 10, 'maximum' => 600],
            'run' => ['type' => ['object', 'null'], 'properties' => ['start' => $day, 'weeks' => ['type' => 'integer', 'minimum' => 2, 'maximum' => 30], 'from_km' => ['type' => 'number'], 'to_km' => ['type' => 'number'], 'per_week' => ['type' => 'integer', 'minimum' => 1, 'maximum' => 7]]],
        ])],
        ['name' => 'lista_de_compras', 'description' => 'Lista de compras do mercado. Sem argumentos, mostra. add acrescenta itens (um por item, curto: "Arroz", "Frango 1 kg"). check marca como comprado e uncheck desmarca, pelo texto do item. remove tira. clear_done limpa os comprados. from_menu puxa os ingredientes dos pratos do cardapio da semana (week_of escolhe a semana).', 'inputSchema' => $obj(['add' => ['type' => 'array', 'maxItems' => 80, 'items' => ['type' => 'string']], 'check' => ['type' => 'array', 'maxItems' => 80, 'items' => ['type' => 'string']], 'uncheck' => ['type' => 'array', 'maxItems' => 80, 'items' => ['type' => 'string']], 'remove' => ['type' => 'array', 'maxItems' => 80, 'items' => ['type' => 'string']], 'clear_done' => ['type' => 'boolean'], 'from_menu' => ['type' => 'boolean'], 'week_of' => $day])],
        ['name' => 'retrospectiva_do_mes', 'description' => 'Numeros de um mes: pontos, melhor habito, maior sequencia, treinos, km, tarefas, minutos de foco, dias sem besteira, peso e dinheiro. month no formato AAAA-MM; sem month, o mes passado.', 'inputSchema' => $obj(['month' => ['type' => 'string', 'pattern' => '^[0-9]{4}-[0-9]{2}$']])],
        ['name' => 'registrar_foco', 'description' => 'Anota minutos de foco numa tarefa, habito ou treino (id do registro). Rende 1 ponto de bonus a cada 5 minutos, ate 10 por dia em cada coisa.', 'inputSchema' => $obj(['id' => ['type' => 'string'], 'minutes' => ['type' => 'integer', 'minimum' => 1, 'maximum' => 180], 'day' => $day], ['id', 'minutes'])],
        ['name' => 'livros', 'description' => 'Estante de livros. acao listar: todos, com id, autor, paginas, pagina atual, situacao (quero, lendo, lido) e se tem PDF. acao salvar: cria (title obrigatorio) ou, com id, muda titulo, autor, paginas ou situacao. acao progresso: guarda em que pagina a pessoa parou (id e page); as paginas lidas entram no dia e o livro fecha sozinho na ultima pagina. O PDF so entra pela tela Voce > Livros.', 'inputSchema' => $obj(['acao' => ['type' => 'string', 'enum' => ['listar', 'salvar', 'progresso']], 'id' => $id, 'title' => ['type' => 'string', 'maxLength' => 200], 'author' => ['type' => 'string', 'maxLength' => 120], 'pages' => ['type' => 'integer', 'minimum' => 0, 'maximum' => 20000], 'status' => ['type' => 'string', 'enum' => ['quero', 'lendo', 'lido']], 'page' => ['type' => 'integer', 'minimum' => 0, 'maximum' => 20000], 'day' => $day], ['acao'])],
        ['name' => 'desejos', 'description' => 'Lista de desejos: coisas que a pessoa quer comprar. acao listar: todos, com id, preco e quanto ja guardou (centavos). acao salvar: cria (title) ou, com id, muda titulo, price_cents, saved_cents (quanto ja guardou), url ou notes. acao comprado: marca que comprou (id; on=false desfaz). Para virar premio por pontos, crie uma recompensa com salvar_registro.', 'inputSchema' => $obj(['acao' => ['type' => 'string', 'enum' => ['listar', 'salvar', 'comprado']], 'id' => $id, 'title' => ['type' => 'string', 'maxLength' => 200], 'price_cents' => ['type' => 'integer', 'minimum' => 0], 'saved_cents' => ['type' => 'integer', 'minimum' => 0], 'url' => ['type' => 'string'], 'notes' => ['type' => 'string'], 'on' => ['type' => 'boolean']], ['acao'])],
        ['name' => 'diario', 'description' => 'Linha do tempo (diario): um dia tem uma frase, uma nota, uma foto e, quando algo marcante aconteceu, um marco. acao registrar: text (uma frase curta, nas palavras da pessoa), rating (nota do dia, 1 a 5), milestone (titulo curto do marco, ex.: "Primeiros 5 km"; vazio tira o marco) e/ou foto (codigo de uma foto anexada, que vira a foto do dia e troca a que havia); mandar so uma parte mantem as outras. "Foto do dia" e "marco: ..." sao pedidos para esta ferramenta. acao listar: entradas de from a to (padrao: ultimos 30 dias), para comentar padroes.', 'inputSchema' => $obj(['acao' => ['type' => 'string', 'enum' => ['registrar', 'listar']], 'day' => $day, 'text' => ['type' => 'string', 'maxLength' => 200], 'rating' => ['type' => 'integer', 'minimum' => 0, 'maximum' => 5], 'milestone' => ['type' => 'string', 'maxLength' => 80], 'foto' => $foto, 'from' => $day, 'to' => $day], ['acao'])],
        ['name' => 'dia_minimo', 'description' => 'Dia minimo: num dia ruim, so os essenciais (ate 3 coisas que se repetem) continuam valendo hoje; o resto ganha folga, sai da conta e nao quebra sequencia. Sem argumentos, consulta. ids define os essenciais. on=true ativa hoje (ate 2 por semana), on=false desfaz. So ative quando a pessoa pedir ou aceitar a sugestao.', 'inputSchema' => $obj(['ids' => ['type' => 'array', 'maxItems' => 3, 'items' => $id], 'on' => ['type' => 'boolean']])],
        ['name' => 'registrar_corrida', 'description' => 'Corrida FEITA: km e o tempo em seconds (30 min = 1800). Entra em Fit > Corridas com o ritmo por km.', 'inputSchema' => $obj(['km' => ['type' => 'number', 'minimum' => 0.1, 'maximum' => 300], 'seconds' => ['type' => 'integer', 'minimum' => 0, 'maximum' => 86400], 'day' => $day, 'notes' => ['type' => 'string', 'maxLength' => 500]], ['km'])],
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
    if ($name === 'lista_de_compras') return !array_intersect(['add', 'check', 'uncheck', 'remove', 'clear_done', 'from_menu'], array_keys($d));
    if ($name === 'retrospectiva_do_mes') return true;
    if (in_array($name, ['livros', 'diario', 'desejos'], true)) return ($d['acao'] ?? '') === 'listar';
    if ($name === 'dia_minimo') return !array_intersect(['ids', 'on'], array_keys($d));
    if ($name === 'preferencias') return !array_intersect(['theme', 'modules_off', 'categories'], array_keys($d));
    if ($name === 'orcamento') return empty($d['set']);
    return false;
}

const CV_PANEL_BLOCKS = ['semana','tarefas','agenda','habitos','treino','comida','compras','dinheiro','metas','carteira','corpo','notas','mes','livros','diario','corridas'];
function cv_prefs(string $user, array $input): array {
    $data = cv_settings($user);
    if (array_key_exists('theme', $input)) $data['theme'] = cv_enum($input['theme'] ?? '', CV_THEMES);
    if (array_key_exists('modules_off', $input)) {
        if (!is_array($input['modules_off']) || count($input['modules_off']) > count(CV_MODULES)) cv_fail('Módulos inválidos.');
        $data['modules_off'] = array_values(array_unique(array_map(fn($m) => cv_enum($m, CV_MODULES), $input['modules_off'])));
    }
    // Painel: quais blocos aparecem e em que ordem.
    if (array_key_exists('panel', $input)) {
        $p = $input['panel'];
        if (!is_array($p) || !is_array($p['order'] ?? []) || !is_array($p['off'] ?? []) || count($p['order'] ?? []) > 40 || count($p['off'] ?? []) > 40) cv_fail('Painel inválido.');
        $clean = fn(array $l) => array_values(array_unique(array_map(fn($k) => cv_enum($k, CV_PANEL_BLOCKS), $l)));
        $data['panel'] = ['order' => $clean($p['order'] ?? []), 'off' => $clean($p['off'] ?? [])];
    }
    // Hábito que a leitura marca sozinha ao registrar páginas; vazio desliga.
    if (array_key_exists('read_habit', $input)) {
        $id = cv_text($input['read_habit'] ?? '', 40);
        if ($id !== '' && cv_get($user, $id)['kind'] !== 'habit') cv_fail('Escolha um hábito.');
        if ($id === '') unset($data['read_habit']); else $data['read_habit'] = $id;
    }
    cv_save_settings($user, $data);
    return ['theme' => $data['theme'] ?? 'padrao', 'modules_off' => $data['modules_off'] ?? []] + (isset($data['panel']) ? ['panel' => $data['panel']] : []) + (isset($data['read_habit']) ? ['read_habit' => $data['read_habit']] : []);
}

function cv_chat_closet(string $user): array {
    $all = cv_closet_list($user);
    return ['pieces' => array_map(fn($p) => ['id' => $p['id'], 'name' => $p['name'], 'category' => $p['category'], 'uso' => $p['uso'], 'wears' => $p['wears'], 'last' => $p['last']], $all['pieces']),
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
                cv_closet_update($user, $row['id'], $d['name'] ?? $row['name'], $d['category'] ?? (CV_CLOSET_OLD[$row['category']] ?? $row['category']), $d['uso'] ?? null);
                return ['saved' => $row['id']];
            }
            if (($d['foto'] ?? '') === '') cv_fail('Para cadastrar uma peça, a pessoa precisa mandar a foto dela na conversa. Peça a foto.');
            $a = cv_attach_need($user, $d['foto']);
            return ['saved' => cv_closet_add($user, cv_attach_file($a), $a['mime'], $d['name'] ?? '', $d['category'] ?? '', 'chat', $d['uso'] ?? '')];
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
            return ['routines' => $f['routines'], 'favorites' => $f['favorites'], 'targets' => $f['targets'], 'water_ml_by_day' => array_slice((array)$f['water'], -7, null, true), 'run' => $f['run'], 'rest_s' => $f['rest_s'], 'measures' => $recent('measure', 12), 'sessions' => $recent('session', 8), 'health_by_day' => array_slice(cv_settings($user)['health'] ?? [], -14, null, true)];
        case 'ajustar_fit':
            $in = array_intersect_key($d, array_flip(['routines', 'favorites', 'targets', 'rest_s', 'run']));
            if (!$in) cv_fail('Nada para mudar: envie routines, favorites, targets, rest_s ou run.');
            $f = cv_fit_save($user, $in);
            return ['routines' => $f['routines'], 'favorites' => $f['favorites'], 'targets' => $f['targets'], 'run' => $f['run'], 'rest_s' => $f['rest_s']];
        case 'lista_de_compras': return cv_shopping($user, array_intersect_key($d, array_flip(['add', 'check', 'uncheck', 'remove', 'clear_done', 'from_menu', 'week_of'])));
        case 'retrospectiva_do_mes': return cv_month_review($user, is_string($d['month'] ?? null) ? $d['month'] : date('Y-m', strtotime(date('Y-m-01') . ' -1 day')));
        case 'registrar_foco': $r = cv_focus($user, $d, 'chat'); return ['saved' => $r['id'], 'title' => $r['title'], 'focus_today' => $r['details']['focus'][cv_day(($d['day'] ?? '') !== '' ? $d['day'] : date('Y-m-d'))] ?? 0];
        case 'livros':
            $acao = cv_enum($d['acao'] ?? '', ['listar', 'salvar', 'progresso']);
            $slim = fn($r) => ['id' => $r['id'], 'title' => $r['title'], 'author' => $r['details']['author'], 'pages' => $r['details']['pages'], 'page' => $r['details']['page'], 'status' => $r['details']['status'], 'finished' => $r['details']['finished'] ?? null, 'has_pdf' => !empty($r['details']['file'])];
            if ($acao === 'listar') return ['books' => array_map($slim, cv_list($user, ['kind' => 'book']))];
            if ($acao === 'progresso') { $p = cv_book_progress($user, $d, 'chat'); return ['book' => $slim($p['record']), 'pages_read' => $p['read'], 'finished' => $p['finished']]; }
            $old = ($d['id'] ?? '') !== '' ? cv_book_own($user, $d['id']) : null;
            return ['book' => $slim(cv_save($user, ($old ? ['id' => $old['id'], 'revision' => $old['revision']] : []) + ['kind' => 'book', 'title' => $d['title'] ?? ($old['title'] ?? ''), 'day' => '', 'details' => array_intersect_key($d, ['author' => 1, 'pages' => 1, 'status' => 1]) + ($old['details'] ?? [])], 'chat'))];
        case 'desejos':
            $acao = cv_enum($d['acao'] ?? '', ['listar', 'salvar', 'comprado']);
            $slim = fn($r) => ['id' => $r['id'], 'title' => $r['title'], 'price_cents' => $r['details']['price_cents'], 'saved_cents' => $r['details']['saved_cents'], 'url' => $r['details']['url'], 'bought' => $r['status'] === 'done'];
            if ($acao === 'listar') return ['wishes' => array_map($slim, cv_list($user, ['kind' => 'wish']))];
            $old = ($d['id'] ?? '') !== '' ? cv_get($user, cv_text($d['id'], 40)) : null;
            if ($old && $old['kind'] !== 'wish') cv_fail('Isto não é um desejo.');
            if ($acao === 'comprado') { if (!$old) cv_fail('Informe o id do desejo.'); return ['wish' => $slim(cv_mark($user, ['id' => $old['id'], 'revision' => $old['revision'], 'day' => $today, 'done' => ($d['on'] ?? true) !== false], 'chat'))]; }
            return ['wish' => $slim(cv_save($user, ($old ? ['id' => $old['id'], 'revision' => $old['revision']] : []) + ['kind' => 'wish', 'title' => $d['title'] ?? ($old['title'] ?? ''), 'day' => '', 'details' => array_intersect_key($d, ['price_cents' => 1, 'saved_cents' => 1, 'url' => 1, 'notes' => 1]) + ($old['details'] ?? [])], 'chat'))];
        case 'diario':
            if (cv_enum($d['acao'] ?? '', ['registrar', 'listar']) === 'listar') return ['entries' => cv_journal_list($user, cv_day(($d['from'] ?? '') !== '' ? $d['from'] : date('Y-m-d', strtotime('-30 days'))), cv_day(($d['to'] ?? '') !== '' ? $d['to'] : $today))];
            $a = ($d['foto'] ?? '') !== '' ? cv_attach_need($user, $d['foto']) : null;
            $j = null;
            if (!$a || array_intersect_key($d, ['text' => 1, 'rating' => 1, 'milestone' => 1])) {
                // Com foto junto, um texto ou nota vazios não derrubam o pedido: a foto basta.
                try { $j = cv_journal($user, array_intersect_key($d, ['day' => 1, 'text' => 1, 'rating' => 1, 'milestone' => 1]), 'chat'); } catch (DomainException $e) { if (!$a) throw $e; }
            }
            if ($a) $j = cv_day_photo($user, cv_day(($d['day'] ?? '') !== '' ? $d['day'] : $today), cv_attach_file($a), $a['mime'], 'chat');
            return cv_journal_slim($j);
        case 'dia_minimo':
            $m = cv_minimal($user, array_intersect_key($d, ['ids' => 1, 'on' => 1]), 'chat');
            return $m + ['essenciais' => array_map(fn($id) => cv_get($user, $id)['title'], $m['ids'])];
        case 'registrar_corrida':
            $r = cv_run_log($user, $d, 'chat');
            return ['id' => $r['id'], 'day' => $r['day'], 'km' => $r['details']['distance_m'] / 1000, 'seconds' => $r['details']['duration_s'] ?? 0];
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
