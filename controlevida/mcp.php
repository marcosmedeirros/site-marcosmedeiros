<?php
declare(strict_types=1);
require_once __DIR__ . '/server/tools.php';
cv_headers();
$rpcId=null;
try {
    // Bearer-only endpoint: a browser cannot attach the token by itself, so there is no
    // session to protect here and any assistant's origin (Claude, ChatGPT, ...) may call it.
    $token=cv_token();
    if ($_SERVER['REQUEST_METHOD']!=='POST') { header('Allow: POST'); cv_fail('Este servidor usa HTTP sem fluxo SSE.',405); }
    $version=$_SERVER['HTTP_MCP_PROTOCOL_VERSION'] ?? '2025-06-18';
    // Any dated revision is accepted; the reply always states the one this server speaks.
    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/',$version)) cv_fail('Versão de protocolo não suportada.');
    $in=cv_input(); $rpcId=$in['id'] ?? null;
    if (($in['jsonrpc'] ?? '')!=='2.0' || !is_string($in['method'] ?? null)) cv_fail('Requisição JSON-RPC inválida.');
    if (!array_key_exists('id',$in)) { http_response_code(202); exit; }
    $method=$in['method']; $args=$in['params'] ?? [];
    if ($method==='initialize') $result=['protocolVersion'=>'2025-06-18','capabilities'=>['tools'=>['listChanged'=>false]],'serverInfo'=>['name'=>'controlevida','version'=>'1.0.0']];
    elseif ($method==='ping') $result=(object)[];
    elseif ($method==='tools/list') $result=['tools'=>cv_tool_schema()];
    elseif ($method==='tools/call') {
        $name=$args['name'] ?? ''; $data=$args['arguments'] ?? [];
        if (!is_array($data)) cv_fail('Argumentos inválidos.');
        if (!in_array($name,CV_READ_TOOLS,true)) cv_token('write');
        try {
            $out=cv_tool_run($token['user_id'],$name,$data,'mcp');
            $result=['content'=>[['type'=>'text','text'=>json_encode($out,JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES)]]];
        } catch(DomainException $e) { $result=['content'=>[['type'=>'text','text'=>$e->getMessage()]],'isError'=>true]; }
    } else cv_json(['jsonrpc'=>'2.0','id'=>$rpcId,'error'=>['code'=>-32601,'message'=>'Método desconhecido.']]);
    cv_json(['jsonrpc'=>'2.0','id'=>$rpcId,'result'=>$result]);
} catch(DomainException $e) {
    if ($e->getCode()===401) header('WWW-Authenticate: Bearer resource_metadata="'.cv_url().'/metadata.php?resource=1"');
    cv_json(['jsonrpc'=>'2.0','id'=>$rpcId,'error'=>['code'=>-32000,'message'=>$e->getMessage()]],$e->getCode() ?: 400);
} catch(Throwable $e) { cv_json(['jsonrpc'=>'2.0','id'=>$rpcId,'error'=>['code'=>-32603,'message'=>'Serviço indisponível.']],503); }
