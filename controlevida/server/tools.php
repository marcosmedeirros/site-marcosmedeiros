<?php
declare(strict_types=1);
require_once __DIR__ . '/score.php';
require_once __DIR__ . '/fit.php';

// As ferramentas do assistente. Servem o conector MCP (app do Claude) e o chat
// dentro do app: o mesmo conjunto, as mesmas regras, o mesmo executor.

const CV_READ_TOOLS = ['consultar_jogo','consultar_painel','listar_registros','consultar_pontuacao','resumo_do_dia','consultar_carteira','consultar_patrimonio','buscar_conversas'];
function cv_tool_schema(): array {
    $empty=['type'=>'object','properties'=>(object)[],'additionalProperties'=>false];
    $id=['type'=>'string']; $version=['type'=>'integer','minimum'=>1];
    $day=['type'=>'string','description'=>'Data local em America/Sao_Paulo, formato YYYY-MM-DD.'];
    $tools=[
        ['name'=>'consultar_painel','description'=>'Consulta os registros pessoais e o resumo financeiro do mes. Valores monetarios sao inteiros em centavos.','inputSchema'=>['type'=>'object','properties'=>['month'=>['type'=>'string','description'=>'YYYY-MM; padrao: mes atual.']],'additionalProperties'=>false],'annotations'=>['readOnlyHint'=>true]],
        ['name'=>'listar_registros','description'=>'Consulta tarefas, habitos, agenda, treinos, refeicoes, notas, metas ou lancamentos. Retorna id e revision para atualizacoes seguras.','inputSchema'=>['type'=>'object','properties'=>['kind'=>['type'=>'string','enum'=>CV_MCP_KINDS],'from'=>$day,'to'=>$day],'additionalProperties'=>false],'annotations'=>['readOnlyHint'=>true]],
        ['name'=>'salvar_registro','description'=>'Cria um registro ou atualiza por id e revision. Registre apenas informacoes fornecidas ou confirmadas na conversa. Alimentacao usa descricao e reflexao qualitativa, sem calorias; details.protein_g (gramas de proteina, inteiro) e opcional e so quando a pessoa disser ou pedir uma estimativa. Lancamentos sao organizados por mes: envie day como o dia 01 do mes, use amount_cents e direction nos details, e deixe title vazio para usar a categoria como nome. Memoria (kind memory): um fato duradouro sobre a pessoa, escrito no title em uma frase (ex.: nao come salada); salve quando ela contar algo que vale para sempre ou pedir para lembrar. Recompensa (kind reward): title e details.price. Foto do patrimonio (kind snapshot): day e details.accounts.','inputSchema'=>['type'=>'object','required'=>['kind','title','day','details'],'properties'=>['id'=>$id,'revision'=>$version,'kind'=>['type'=>'string','enum'=>CV_MCP_KINDS],'title'=>['type'=>'string','maxLength'=>200],'day'=>$day,'details'=>['type'=>'object','properties'=>['notes'=>['type'=>'string'],'direction'=>['type'=>'string','enum'=>['income','expense']],'amount_cents'=>['type'=>'integer','minimum'=>1],'category'=>['type'=>'string'],'area'=>['type'=>'string','enum'=>CV_LIFE_AREAS,'description'=>'Tarefa: pessoal, casa ou trabalho. Habito e treino: qualquer area da vida (corpo, mente, pessoal, casa, dinheiro, trabalho).'],'priority'=>['type'=>'string','enum'=>['baixa','normal','alta']],'recurrence'=>['type'=>'string','enum'=>['once','daily','weekly']],'weekdays'=>['type'=>'array','items'=>['type'=>'integer','minimum'=>1,'maximum'=>7],'description'=>'1=segunda, 7=domingo'],'part'=>['type'=>'string','enum'=>['','manha','dia','noite'],'description'=>'So para habito: parte do dia em que aparece (manha, dia, noite). Vazio usa o horario.'],'until'=>['type'=>'string','description'=>'Para o que se repete: ultimo dia (YYYY-MM-DD). Dali em diante para de aparecer e o passado fica. Vazio tira o fim.'],'order'=>['type'=>'integer','minimum'=>0,'maximum'=>9999,'description'=>'Posicao do habito na lista, de 0 em diante. Omitir mantem a posicao atual.'],'time'=>['type'=>'string','description'=>'HH:mm'],'end_time'=>['type'=>'string'],'location'=>['type'=>'string'],'activity'=>['type'=>'string','enum'=>['caminhada','corrida','forca','futebol','mobilidade','descanso','outro']],'duration_min'=>['type'=>'integer','minimum'=>0],'meal'=>['type'=>'string','enum'=>['cafe','almoco','lanche','jantar','outro']],'reflection'=>['type'=>'string','description'=>'Observacoes qualitativas discutidas com o usuario.' ],'junk'=>['type'=>'boolean','description'=>'So para refeicao: true quando foi besteira (lanche, delivery, doce). Alimenta o calendario de dias limpos.'],'price'=>['type'=>'integer','minimum'=>1,'description'=>'So para recompensa: preco em pontos.'],'accounts'=>['type'=>'array','description'=>'So para snapshot (foto do patrimonio): cada conta com nome, tipo e saldo em centavos.','items'=>['type'=>'object','required'=>['name','type','amount_cents'],'properties'=>['name'=>['type'=>'string'],'type'=>['type'=>'string','enum'=>['conta','investimento']],'amount_cents'=>['type'=>'integer','minimum'=>0]],'additionalProperties'=>false]]],'additionalProperties'=>false]],'additionalProperties'=>false],'annotations'=>['readOnlyHint'=>false,'destructiveHint'=>false,'idempotentHint'=>false]],
        ['name'=>'consultar_pontuacao','description'=>'Pontos da semana (segunda a domingo): ganhos, possiveis e meta semanal (cerca de 70% do possivel), o dia pedido, e a sequencia atual e a melhor de cada habito. Os pontos saem do que ja foi marcado: leve 5, normal 10, pesado 20.','inputSchema'=>['type'=>'object','properties'=>['day'=>$day],'additionalProperties'=>false],'annotations'=>['readOnlyHint'=>true]],
        ['name'=>'concluir_registro','description'=>'Define explicitamente a conclusao de tarefa, habito, treino, evento ou meta; nao alterna o estado implicitamente. Com missed=true marca que a pessoa NAO fez naquele dia (so para o que se repete); missed=false desfaz.','inputSchema'=>['type'=>'object','required'=>['id','revision','done'],'properties'=>['id'=>$id,'revision'=>$version,'done'=>['type'=>'boolean'],'missed'=>['type'=>'boolean','description'=>'Nao fez nesse dia. Quando enviado, done e ignorado.'],'day'=>$day],'additionalProperties'=>false],'annotations'=>['readOnlyHint'=>false,'destructiveHint'=>false,'idempotentHint'=>true]],
        ['name'=>'arquivar_registro','description'=>'Arquiva ou restaura um registro. O historico permanece recuperavel.','inputSchema'=>['type'=>'object','required'=>['id','revision','archived'],'properties'=>['id'=>$id,'revision'=>$version,'archived'=>['type'=>'boolean']],'additionalProperties'=>false],'annotations'=>['readOnlyHint'=>false,'destructiveHint'=>true,'idempotentHint'=>true]]
    ];
    foreach($tools as &$tool) {
        $tool['annotations']['openWorldHint']=false;
        $tool['securitySchemes']=[['type'=>'oauth2','scopes'=>$tool['annotations']['readOnlyHint'] ? ['read'] : ['read','write']]];
        $tool['_meta']=['securitySchemes'=>$tool['securitySchemes']];
        if($tool['name']==='salvar_registro') {
            $p=&$tool['inputSchema']['properties']['details']['properties'];
            $p['recurrence']['enum'][]='monthly';
            $p['recurrence']['enum'][]='interval';
            $p['interval_days']=['type'=>'integer','minimum'=>1,'maximum'=>365,'description'=>'Com recurrence interval: a cada quantos dias, contados desde a ultima vez que foi feito (barba a cada 4 dias). Atrasou, fica para hoje.'];
            $p['auto_value']=['type'=>'integer','minimum'=>0,'maximum'=>100000,'description'=>'So para habito com auto tela (maximo de minutos) ou passos (minimo de passos). 0 usa o padrao.'];
            $p['auto']=['type'=>'string','enum'=>CV_AUTO,'description'=>'So para habito: marca sozinho. agua (a agua do dia bateu a meta), acordar e dormir (pela hora do Apple Saude, ate a hora do habito), tela (minutos de tela ate auto_value, padrao 120), passos (pelo menos auto_value, padrao 8000), treino (teve treino ou corrida feita no dia), sem_besteira (o dia fechou com refeicao registrada e nenhuma besteira). Vazio: a pessoa marca.'];
            $p['month_day']=['type'=>'integer','minimum'=>1,'maximum'=>31];
            $p['weight']=['type'=>'string','enum'=>array_keys(CV_WEIGHTS),'description'=>'Peso na pontuacao de habito, tarefa ou treino. Omitir mantem o atual; um novo nasce normal.'];
            $p['milestones']=['type'=>'array','description'=>'So para meta: marcos (passos) com prazo, em ordem. Envie a lista inteira.','items'=>['type'=>'object','required'=>['title'],'properties'=>['title'=>['type'=>'string'],'day'=>['type'=>'string'],'done'=>['type'=>'boolean']],'additionalProperties'=>false]];
            $p['protein_g']=['type'=>'integer','minimum'=>0,'maximum'=>500,'description'=>'So para refeicao: gramas de proteina, quando a pessoa disser ou pedir estimativa.'];
            $p['habit_ids']=['type'=>'array','items'=>['type'=>'string'],'description'=>'So para meta: ids dos habitos que levam a ela.'];
            $p['scope']=['type'=>'string','enum'=>['ano','objetivo'],'description'=>'So para meta: ano (vale o ano inteiro e vence em 31/12) ou objetivo (com prazo proprio). Omitir mantem o atual; uma nova nasce objetivo.'];
            unset($p);
        }
    }
    return array_merge($tools, cv_tool_extra());
}

function cv_tool_extra(): array {
    $id=['type'=>'string']; $version=['type'=>'integer','minimum'=>1];
    $day=['type'=>'string','description'=>'Data local em America/Sao_Paulo, formato YYYY-MM-DD.'];
    $ro=['readOnlyHint'=>true]; $rw=['readOnlyHint'=>false,'destructiveHint'=>false,'idempotentHint'=>false];
    $list=[
        ['name'=>'resumo_do_dia','description'=>'Comece por aqui. Resumo enxuto de um dia: o que ele sabe da pessoa (memorias), agenda, habitos e tarefas devidos com id e revision, treinos planejados, refeicoes, pontos da semana, saldo de pontos e dias desde a ultima marcacao.','inputSchema'=>['type'=>'object','properties'=>['day'=>$day],'additionalProperties'=>false],'annotations'=>$ro],
        ['name'=>'mudar_dia','description'=>'Troca o dia de um compromisso que se repete (habito, tarefa ou treino), so naquela semana: "terca nao deu, faco na quarta". Sem to, o dia vira folga e sai da conta dos pontos. undo=true desfaz a troca do dia from.','inputSchema'=>['type'=>'object','required'=>['id','revision','from'],'properties'=>['id'=>$id,'revision'=>$version,'from'=>$day,'to'=>$day,'undo'=>['type'=>'boolean']],'additionalProperties'=>false],'annotations'=>$rw],
        ['name'=>'consultar_jogo','description'=>'Camada de jogo: mapa dos ultimos 60 dias, mapa por habito, areas da vida (ritmo de 30 dias), padrao por dia da semana, metas com marcos e ritmo dos habitos ligados, desafio em andamento e dias limpos de besteira.','inputSchema'=>['type'=>'object','properties'=>['day'=>$day],'additionalProperties'=>false],'annotations'=>$ro],
        ['name'=>'definir_desafio','description'=>'Comeca (ou substitui) o desafio: periodo em dias a partir de start e os habitos que contam. Conta dias cumpridos, nao seguidos. So quando a pessoa pedir.','inputSchema'=>['type'=>'object','required'=>['start','habit_ids'],'properties'=>['title'=>['type'=>'string'],'start'=>$day,'days'=>['type'=>'integer','minimum'=>7,'maximum'=>365],'habit_ids'=>['type'=>'array','items'=>['type'=>'string']]],'additionalProperties'=>false],'annotations'=>$rw],
        ['name'=>'consultar_carteira','description'=>'Saldo de pontos para recompensas: ganhos desde o inicio da temporada, bonus das semanas com meta batida, o que foi trocado e o historico de trocas.','inputSchema'=>['type'=>'object','properties'=>(object)[],'additionalProperties'=>false],'annotations'=>$ro],
        ['name'=>'trocar_recompensa','description'=>'Troca pontos por uma recompensa cadastrada (kind reward). So com saldo suficiente e so quando a pessoa pedir.','inputSchema'=>['type'=>'object','required'=>['id','revision'],'properties'=>['id'=>$id,'revision'=>$version,'day'=>$day],'additionalProperties'=>false],'annotations'=>$rw],
        ['name'=>'consultar_patrimonio','description'=>'Patrimonio a partir das fotos (kind snapshot): a mais recente, com saldo em conta e total investido, e a linha de todas. Valores em centavos.','inputSchema'=>['type'=>'object','properties'=>(object)[],'additionalProperties'=>false],'annotations'=>$ro],
        ['name'=>'buscar_conversas','description'=>'Busca nas conversas anteriores do chat do app por um termo. Use para lembrar o que foi dito em outro dia.','inputSchema'=>['type'=>'object','required'=>['q'],'properties'=>['q'=>['type'=>'string','minLength'=>2,'maxLength'=>100]],'additionalProperties'=>false],'annotations'=>$ro],
    ];
    $list[]=['name'=>'cardapio','description'=>'Cardapio da semana (segunda a domingo), so almoco e jantar. Sem set, apenas consulta a semana de week_of e as refeicoes favoritas. Com set, grava os pratos enviados (dish vazio limpa aquela refeicao) e, se vier ingredients (itens separados por virgula), guarda os ingredientes do prato para a lista de mercado. Respeite as memorias da pessoa (ex.: nao come salada). So grave quando ela pedir.','inputSchema'=>['type'=>'object','properties'=>['week_of'=>$day,'set'=>['type'=>'array','maxItems'=>14,'items'=>['type'=>'object','required'=>['day','meal','dish'],'properties'=>['day'=>$day,'meal'=>['type'=>'string','enum'=>['almoco','jantar']],'dish'=>['type'=>'string'],'ingredients'=>['type'=>'string']],'additionalProperties'=>false]]],'additionalProperties'=>false],'annotations'=>$rw];
    foreach ($list as &$t) { $t['annotations']['openWorldHint']=false; $t['securitySchemes']=[['type'=>'oauth2','scopes'=>$t['annotations']['readOnlyHint'] ? ['read'] : ['read','write']]]; $t['_meta']=['securitySchemes'=>$t['securitySchemes']]; }
    return $list;
}

// Runs one tool for one user. Errors the person can fix come back as DomainException.
function cv_tool_run(string $user, string $name, array $data, string $source): mixed {
    return match ($name) {
        'consultar_painel' => ['today'=>date('Y-m-d'),'finance'=>cv_summary($user,$data['month'] ?? date('Y-m')),'records'=>cv_list($user)],
        'listar_registros' => cv_list($user,$data),
        'consultar_pontuacao' => cv_score($user,is_string($data['day'] ?? null) ? $data['day'] : null),
        'resumo_do_dia' => cv_brief($user,is_string($data['day'] ?? null) ? $data['day'] : null),
        'consultar_carteira' => cv_wallet($user),
        'consultar_jogo' => cv_game($user,is_string($data['day'] ?? null) ? $data['day'] : null),
        'definir_desafio' => cv_set_challenge($user,$data),
        'consultar_patrimonio' => cv_networth($user),
        'buscar_conversas' => cv_chat_search($user,cv_text($data['q'] ?? '',100)),
        'salvar_registro' => cv_save($user,$data,$source),
        'concluir_registro' => cv_mark($user,$data,$source),
        'arquivar_registro' => cv_mark($user,$data,$source,true),
        'mudar_dia' => cv_reschedule($user,$data,$source),
        'cardapio' => cv_fit_menu($user,$data,true),
        'trocar_recompensa' => cv_redeem($user,$data,$source),
        default => cv_fail('Ferramenta desconhecida.'),
    };
}

// The compact picture of a day: what the assistant needs to talk about it.
function cv_brief(string $user, ?string $day = null): array {
    $day = cv_day($day ?? date('Y-m-d'));
    $all = cv_list($user);
    $slim = fn($r) => array_filter(['id'=>$r['id'],'revision'=>$r['revision'],'kind'=>$r['kind'],'title'=>$r['title'],'day'=>$r['day'] ?: null,'time'=>$r['details']['time'] ?? null,'weight'=>$r['details']['weight'] ?? null,'done'=>cv_done($r,$day),'missed'=>in_array($day,$r['details']['missed_dates'] ?? [],true) ?: null,'notes'=>mb_substr($r['details']['notes'] ?? '',0,300) ?: null], fn($v) => $v !== null && $v !== '');
    $due = []; $events = []; $meals = []; $goals = []; $memory = []; $rewards = [];
    foreach ($all as $r) {
        if (in_array($r['kind'],['task','habit','workout'],true) && cv_scores_on($r) && cv_due($r,$day)) $due[$r['kind']][] = $slim($r);
        elseif ($r['kind'] === 'workout' && $r['day'] === $day) $due['workout'][] = $slim($r);
        if ($r['kind'] === 'event' && $r['day'] >= $day && $r['day'] <= date('Y-m-d', strtotime("$day +7 days"))) $events[] = $slim($r);
        if ($r['kind'] === 'meal' && $r['day'] === $day) $meals[] = $slim($r) + ['meal'=>$r['details']['meal'],'junk'=>$r['details']['junk'] ?? false];
        if ($r['kind'] === 'goal' && $r['status'] !== 'done') $goals[] = $slim($r) + ['scope'=>$r['details']['scope'] ?? 'objetivo'];
        if ($r['kind'] === 'memory') $memory[] = ['id'=>$r['id'],'revision'=>$r['revision'],'fact'=>$r['title'],'since'=>substr($r['created_at'],0,10)];
        if ($r['kind'] === 'reward') $rewards[] = ['id'=>$r['id'],'revision'=>$r['revision'],'title'=>$r['title'],'price'=>$r['details']['price']];
    }
    $score = cv_score($user,$day); unset($score['days']);
    $wallet = cv_wallet($user,$day); unset($wallet['history']);
    usort($events, fn($a,$b) => strcmp(($a['day'] ?? '').($a['time'] ?? ''), ($b['day'] ?? '').($b['time'] ?? '')));
    return ['day'=>$day,'weekday'=>(int)date('N',strtotime($day)),'memory'=>$memory,'due'=>$due,'events_next_7_days'=>$events,'meals'=>$meals,'goals'=>$goals,'score'=>$score,'wallet'=>$wallet,'rewards'=>$rewards,'finance_month'=>cv_summary($user,substr($day,0,7)),'minimal_day'=>in_array($day,cv_settings($user)['minimal']['days'] ?? [],true),'journal'=>array_values(array_map(fn($r)=>['text'=>$r['title'] === '-' ? '' : $r['title'],'rating'=>$r['details']['rating'] ?? 0],array_filter($all ?? cv_list($user,['kind'=>'journal','from'=>$day,'to'=>$day]),fn($r)=>$r['kind'] === 'journal' && $r['day'] === $day)))];
}

// Conversas do chat do app. The table is created on first use so an existing install needs no step.
function cv_chat_table(): void {
    static $ready = false;
    if ($ready) return;
    $mysql = cv_db()->getAttribute(PDO::ATTR_DRIVER_NAME) === 'mysql';
    // A first draft of this table (published briefly, never written to) lacked these columns.
    try { cv_db()->query('SELECT seq,day,usage_json FROM cv_messages LIMIT 0'); }
    catch (PDOException $e) { try { if ((int)cv_db()->query('SELECT COUNT(*) FROM cv_messages')->fetchColumn() === 0) cv_db()->exec('DROP TABLE cv_messages'); } catch (PDOException $e) {} }
    cv_db()->exec('CREATE TABLE IF NOT EXISTS cv_messages (id VARCHAR(40) PRIMARY KEY, user_id VARCHAR(40) NOT NULL, day VARCHAR(10) NOT NULL, seq INTEGER NOT NULL, role VARCHAR(20) NOT NULL, content ' . ($mysql ? 'MEDIUMTEXT' : 'TEXT') . ' NOT NULL, text ' . ($mysql ? 'MEDIUMTEXT' : 'TEXT') . ' NOT NULL, usage_json TEXT NOT NULL, created_at VARCHAR(30) NOT NULL)' . ($mysql ? ' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci' : ''));
    $ready = true;
}
function cv_chat_search(string $user, string $q): array {
    if (mb_strlen($q) < 2) cv_fail('Busque por pelo menos 2 letras.');
    cv_chat_table();
    // '!' como escape: a barra invertida quebra no MySQL e passa no SQLite.
    $like = '%' . str_replace(['!','%','_'], ['!!','!%','!_'], $q) . '%';
    return cv_query("SELECT role,text,created_at FROM cv_messages WHERE user_id=? AND text LIKE ? ESCAPE '!' AND text<>'' ORDER BY created_at DESC LIMIT 20", [$user,$like])->fetchAll();
}