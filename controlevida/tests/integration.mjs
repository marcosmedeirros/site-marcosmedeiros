import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn,spawnSync} from 'node:child_process';
import {mkdtemp,rm,readFile,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';import {fileURLToPath} from 'node:url';
import {createServer} from 'node:net';
import {createServer as createHttpServer} from 'node:http';
import {randomBytes,createHash} from 'node:crypto';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js';

test('Private hub: sessions, money, migration, ownership, OAuth and MCP',async t=>{
  const php=process.env.PHP_BIN || (process.platform==='win32'?'C:/xampp/php/php.exe':'php');
  const temp=await mkdtemp(path.join(tmpdir(),'controlevida-test-'));
  const listener=createServer();await new Promise(resolve=>listener.listen(0,'127.0.0.1',resolve));const port=listener.address().port;await new Promise(resolve=>listener.close(resolve));
  const origin=`http://127.0.0.1:${port}`,base=origin+'/controlevida';
  const password=randomBytes(20).toString('hex');
  // A stand-in for the Claude API: first it asks to save a memory, then it answers.
  const fakeCalls=[], photoCalls=[], photoChat=[];
  const fake=createHttpServer((req,res)=>{let body='';req.on('data',d=>body+=d);req.on('end',()=>{
    // Conferência da chave ao salvar: GET /v1/models. Chave com "bad" é recusada.
    if(req.url.startsWith('/v1/models')){const bad=String(req.headers.authorization||'').includes('bad');res.writeHead(bad?401:200,{'Content-Type':'application/json'});res.end(JSON.stringify(bad?{type:'error',error:{type:'authentication_error',message:'invalid x-api-key'}}:{data:[],has_more:false,first_id:null,last_id:null}));return;}
    // Foto do prato: uma pergunta com imagem, respondida em JSON. Fica fora da conta das chamadas do chat.
    const asked=JSON.parse(body||'{}');
    if(asked.messages?.[0]?.content?.[0]?.type==='image'){photoCalls.push(asked);res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify({id:'msg_foto',type:'message',role:'assistant',model:'claude-opus-5-5',content:[{type:'text',text:photoCalls.length===1?'{"title": "Frango grelhado com arroz", "protein_g": 42, "junk": false}':'{"title": ""}'}],stop_reason:'end_turn',stop_sequence:null,usage:{input_tokens:900,output_tokens:30}}));return;}
    // Conversa com foto: o assistente recebe a imagem com o código dela, guarda a peça, troca o tema e anota água.
    const blocks=Array.isArray(asked.messages?.at(-1)?.content)?asked.messages.at(-1).content:[];
    // "RODE [[ferramenta, entrada], ...]": o assistente de mentira chama exatamente isso e devolve o que cada uma respondeu.
    const order=blocks.map(b=>b.type==='text'&&b.text.startsWith('RODE ')?b.text.slice(5):null).find(Boolean), ran=blocks.filter(b=>b.type==='tool_result'&&String(b.tool_use_id).startsWith('tu_run'));
    if(order||ran.length){
      const content=order?JSON.parse(order).map((c,i)=>({type:'tool_use',id:'tu_run_'+i,name:c[0],input:c[1]})):[{type:'text',text:JSON.stringify(ran.map(r=>({error:!!r.is_error,out:r.content})))}];
      res.writeHead(200,{'Content-Type':'application/json'});
      res.end(JSON.stringify({id:'msg_run',type:'message',role:'assistant',model:'claude-opus-5-5',content,stop_reason:order?'tool_use':'end_turn',stop_sequence:null,usage:{input_tokens:800,output_tokens:40}}));
      return;
    }
    const sawImage=blocks.some(b=>b.type==='image'), toolBack=blocks.some(b=>b.type==='tool_result'&&String(b.tool_use_id).startsWith('tu_foto'));
    if(sawImage||toolBack){
      photoChat.push(asked);
      const code=(blocks.map(b=>b.type==='text'?b.text.match(/código ([a-f0-9]{12})/):null).find(Boolean)||[])[1];
      const content=sawImage?[{type:'tool_use',id:'tu_foto_1',name:'salvar_peca',input:{foto:code,name:'Tênis branco',category:'tenis'}},{type:'tool_use',id:'tu_foto_2',name:'preferencias',input:{theme:'bento'}},{type:'tool_use',id:'tu_foto_3',name:'registrar_agua',input:{ml:250}},{type:'tool_use',id:'tu_foto_4',name:'guarda_roupa',input:{}}]:[{type:'text',text:'Guardei o tênis.'}];
      res.writeHead(200,{'Content-Type':'application/json'});
      res.end(JSON.stringify({id:'msg_foto_chat',type:'message',role:'assistant',model:'claude-opus-5-5',content,stop_reason:sawImage?'tool_use':'end_turn',stop_sequence:null,usage:{input_tokens:1200,output_tokens:40}}));
      return;
    }
    fakeCalls.push({headers:req.headers,body:JSON.parse(body||'{}')});
    const usage={input_tokens:1000,output_tokens:50,cache_read_input_tokens:900,cache_creation_input_tokens:100};
    const first=fakeCalls.length%2===1;
    const content=first?[{type:'thinking',thinking:'',signature:'sig-1'},{type:'tool_use',id:'tu_1',name:'salvar_registro',input:{kind:'memory',title:'Não come salada',day:'',details:{}}}]:[{type:'text',text:'Anotado! Não vou mais sugerir salada.'}];
    res.writeHead(200,{'Content-Type':'application/json'});
    res.end(JSON.stringify({id:'msg_'+fakeCalls.length,type:'message',role:'assistant',model:'claude-opus-5-5',content,stop_reason:first?'tool_use':'end_turn',stop_sequence:null,usage}));
  });});
  await new Promise(resolve=>fake.listen(0,'127.0.0.1',resolve));
  const env={...process.env,CV_ANTHROPIC_BASE_URL:`http://127.0.0.1:${fake.address().port}`,CV_CONFIG:path.join(temp,'config.php'),CV_DATA_DIR:path.join(temp,'data'),CV_URL:base,CV_ADMIN_EMAIL:'test@example.com',CV_ADMIN_NAME:'Marcos Teste Medeiros',CV_ADMIN_PASSWORD:password};
  const setup=spawnSync(php,['scripts/setup.php'],{env,encoding:'utf8'});assert.equal(setup.status,0,setup.stderr);
  // Tests run from controlevida/; the document root is the site root, one level up.
  const server=spawn(php,['-S',`127.0.0.1:${port}`,'-t','..','scripts/router.php'],{env,stdio:['ignore','ignore','pipe'],windowsHide:true});
  let serverLog='';server.stderr.on('data',d=>serverLog+=d);
  t.after(async()=>{fake.close();server.kill();await new Promise(resolve=>server.once('exit',resolve));await rm(temp,{recursive:true,force:true});});
  let ready=false;for(let i=0;i<60;i++){try{const r=await fetch(base+'/api.php?action=session');if(r.ok){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,100));}
  assert.ok(ready,serverLog);
  let cookie='',csrf='',lastSetCookie='';
  async function request(url,options={}){
    const res=await fetch(url,{redirect:'manual',...options,headers:{...(cookie?{Cookie:cookie}:{}),...options.headers}});
    const set=res.headers.get('set-cookie');if(set){lastSetCookie=set;cookie=set.split(';')[0];}return res;
  }
  async function api(action,body,headers={}){return request(`${base}/api.php?action=${action}`,{method:body===undefined?'GET':'POST',headers:{...(body===undefined?{}:{'Content-Type':'application/json','X-CSRF-Token':csrf}),...headers},body:body===undefined?undefined:JSON.stringify(body)});}
  let res=await api('bootstrap');assert.equal(res.status,401);
  const session=await(await api('session')).json();csrf=session.data.csrf;
  assert.equal((await api('login',{email:'test@example.com',password},{'X-CSRF-Token':'invalid'})).status,403);
  const login=await(await api('login',{email:'test@example.com',password})).json();assert.ok(login.ok);csrf=login.data.csrf;
  assert.doesNotMatch(lastSetCookie,/expires=/i,'a plain sign-in ends with the browser session');
  await t.test('cookie and private response policy',async()=>{
    res=await api('bootstrap');assert.match(res.headers.get('cache-control'),/no-store/);assert.equal((await res.json()).data.records.length,0);
    for(const hidden of ['/.private/config.php','/.private/chave-instalacao.txt','/server/core.php','/server/install-key.php','/scripts/setup.php','/tests/integration.mjs','/docs/deploy.md','/package.json','/README.md','/vendor/autoload.php','/composer.json','/composer.lock','/.gitignore','/.htaccess'])assert.equal((await fetch(base+hidden)).status,404,hidden);
    assert.equal((await fetch(base+'/install.php')).status,404,'the installer vanishes once configured');
    res=await fetch(origin+'/');assert.equal(res.status,200);assert.match(await res.text(),/<html lang="pt-BR"/,'the portfolio keeps answering at the site root');
  });
  let task;
  await t.test('validated records, CSRF, ownership and concurrent edits',async()=>{
    const payload={kind:'task',title:'Task <script>unsafe</script>',day:'2026-10-05',details:{area:'casa',priority:'alta'}};
    assert.equal((await api('save',payload,{Origin:'https://untrusted.example'})).status,403,'the app API stays strict about origins');
    assert.equal((await api('save',{...payload,day:'2026-02-30'})).status,400);
    task=(await(await api('save',payload)).json()).data;assert.equal(task.revision,1);
    res=await api('save',{...payload,id:task.id,revision:task.revision,title:'Updated'});task=(await res.json()).data;assert.equal(task.revision,2);
    assert.equal((await api('save',{...payload,id:task.id,revision:1})).status,409);
    assert.equal((await api('save',{...payload,id:'someone-elses-id',revision:1})).status,404);
    res=await api('mark',{id:task.id,revision:task.revision,done:true,day:'2026-10-05'});task=(await res.json()).data;assert.equal(task.status,'done');
    res=await api('archive',{id:task.id,revision:task.revision,archived:true});task=(await res.json()).data;assert.equal(task.status,'archived');
    res=await api('archive',{id:task.id,revision:task.revision,archived:false});task=(await res.json()).data;assert.equal(task.status,'done');
    assert.equal((await api('save',{kind:'transaction',title:'Invalid',day:'2026-10-05',details:{amount_cents:10.5}})).status,400);
    const habit=(await(await api('save',{kind:'habit',title:'Small step',day:'',details:{recurrence:'weekly',weekdays:[1,3]}})).json()).data;
    assert.equal(habit.details.weekdays.join(),'1,3');assert.equal(habit.details.size,undefined,'habits have no size any more');
    res=await api('mark',{id:habit.id,revision:1,day:'2026-10-05',done:true});assert.deepEqual((await res.json()).data.details.completed_dates,['2026-10-05']);
  });
  await t.test('money is filed by month and a goal is simply done or not',async()=>{
    const tx=(await(await api('save',{kind:'transaction',title:'',day:'2026-09-17',details:{direction:'expense',amount_cents:4590,category:'Mercado'}})).json()).data;
    assert.equal(tx.day,'2026-09-01','the stored day is the first of the month');
    assert.equal(tx.title,'Mercado','an entry with no description takes its category');
    const goal=(await(await api('save',{kind:'goal',title:'Correr 5 km',day:'',details:{notes:'passo a passo'}})).json()).data;
    assert.equal(goal.status,'open');assert.equal(goal.details.progress,undefined,'no percentage is kept');
    const reached=(await(await api('mark',{id:goal.id,revision:goal.revision,done:true})).json()).data;
    assert.equal(reached.status,'done');
    const reopened=(await(await api('mark',{id:reached.id,revision:reached.revision,done:false})).json()).data;
    assert.equal(reopened.status,'open');
    // Put the hub back as it was so the later counts stay exact.
    for(const r of [tx,reopened])assert.ok((await(await api('archive',{id:r.id,revision:r.revision,archived:true})).json()).ok);
  });
  await t.test('calendar feed is off by default, token-gated and revocable',async()=>{
    assert.equal((await fetch(`${base}/calendar.php`)).status,404,'no feed without a token');
    assert.equal((await fetch(`${base}/calendar.php?t=${'a'.repeat(43)}`)).status,404,'a wrong token looks like nothing');
    // Something dated, something repeating and something that must stay out of the feed.
    // The feed only carries the last 30 days onward, so a fixed date would age out of it.
    const today=new Date().toLocaleDateString('en-CA',{timeZone:'America/Sao_Paulo'});
    const evt=(await(await api('save',{kind:'event',title:'Reunião PNIP',day:today,details:{time:'09:00',end_time:'10:00',location:'Online'}})).json()).data;
    const chore=(await(await api('save',{kind:'task',title:'Varrer, passar & limpar',day:'',details:{recurrence:'weekly',weekdays:[1,3],area:'casa'}})).json()).data;
    const secret=(await(await api('save',{kind:'transaction',title:'Salário',day:'2026-10-01',details:{direction:'income',amount_cents:500000,category:'Trabalho'}})).json()).data;
    const token=(await(await api('link',{name:'calendar',enable:true})).json()).data.calendar_token;
    assert.match(token,/^[A-Za-z0-9_-]{30,}$/);
    const res=await fetch(`${base}/calendar.php?t=${token}`);
    assert.equal(res.status,200);assert.match(res.headers.get('content-type'),/text\/calendar/);assert.match(res.headers.get('cache-control'),/no-store/);
    const ics=await res.text();
    assert.match(ics,/^BEGIN:VCALENDAR/);assert.match(ics,/END:VCALENDAR\r\n$/);
    assert.match(ics,/SUMMARY:Reunião PNIP/);assert.match(ics,new RegExp(`DTSTART:${today.replaceAll('-','')}T120000Z`),'09:00 in São Paulo is 12:00 UTC');
    assert.match(ics,/SUMMARY:Varrer\\, passar & limpar/,'commas are escaped, the rest is literal');
    assert.match(ics,/RRULE:FREQ=WEEKLY;BYDAY=MO,WE/);
    assert.doesNotMatch(ics,/Salário|500000/,'money never reaches a feed that lives in a URL');
    assert.equal(ics.split('\r\n').every(l=>Buffer.byteLength(l)<=75),true,'every line is folded to 75 octets');
    await api('link',{name:'calendar',enable:false});
    assert.equal((await fetch(`${base}/calendar.php?t=${token}`)).status,404,'revoking kills the link');
    for(const r of [evt,chore,secret])await api('archive',{id:r.id,revision:r.revision,archived:true});
  });
  await t.test('widget feed serves the day and carries its own Scriptable script',async()=>{
    assert.equal((await fetch(`${base}/widget.php`)).status,404,'no payload without a token');
    const chore=(await(await api('save',{kind:'task',title:'Limpar cozinha',day:'',details:{recurrence:'daily',area:'casa'}})).json()).data;
    const run=(await(await api('save',{kind:'workout',title:'Corrida do widget',day:'',details:{activity:'corrida',recurrence:'daily',duration_min:20}})).json()).data;
    const money=(await(await api('save',{kind:'transaction',title:'Aluguel',day:'2026-10-01',details:{direction:'expense',amount_cents:120000,category:'Casa'}})).json()).data;
    const token=(await(await api('link',{name:'widget',enable:true})).json()).data.widget_token;
    let res=await fetch(`${base}/widget.php?t=${token}`);
    assert.equal(res.status,200);assert.ok(res.headers.get('cache-control').includes('no-store'));
    const body=await res.text();
    assert.doesNotMatch(body,/Aluguel|120000/,'money stays out of a link that lives in a URL');
    const data=JSON.parse(body);
    assert.equal(data.hoje.total,data.hoje.itens.length);
    for(const titulo of ['Corrida do widget','Limpar cozinha'])assert.ok(data.hoje.itens.some(i=>i.titulo===titulo),titulo);
    assert.ok(data.semana.total>=7,'a daily workout is due every day of the week');
    const marcado=(await(await api('mark',{id:run.id,revision:run.revision,done:true})).json()).data;
    const depois=await(await fetch(`${base}/widget.php?t=${token}`)).json();
    assert.equal(depois.hoje.feitos,data.hoje.feitos+1);
    assert.equal(depois.hoje.itens[0].feito,false,'what is still missing comes first');
    res=await fetch(`${base}/widget.php?t=${token}&script=1`);
    assert.ok(res.headers.get('content-type').includes('text/plain'));
    const script=await res.text();
    assert.ok(script.includes(token),'the script carries its own address');
    const file=path.join(temp,'widget.mjs');await writeFile(file,script);
    assert.equal(spawnSync(process.execPath,['--check',file],{encoding:'utf8'}).status,0,'the generated script parses');
    // O script roda de verdade num Scriptable de mentira: cada widget, em cada tamanho, com os dados do servidor.
    assert.ok(depois.pontos.semana.meta>0&&depois.pontos.dias.length===7,'points of the day and the week');
    assert.ok(Array.isArray(depois.metas)&&Array.isArray(depois.sequencias));
    assert.ok(depois.hoje.itens.every(i=>'pontos' in i&&'area' in i&&'sequencia' in i&&'nao_fez' in i));
    const feed=path.join(temp,'widget.json');await writeFile(feed,JSON.stringify(depois));
    const mock=path.join(path.dirname(fileURLToPath(import.meta.url)),'scriptable-mock.mjs');
    for(const tipo of ['dia','tarefas','habitos','semana','metas'])for(const familia of ['small','medium','large','accessoryCircular','accessoryRectangular','accessoryInline'])for(const preview of ['0','1']){
      if(preview==='1'&&familia.startsWith('accessory'))continue;
      const out=spawnSync(process.execPath,[mock,file,feed,tipo,familia],{encoding:'utf8',env:{...process.env,PREVIEW:preview}});
      assert.equal(out.status,0,`${tipo} ${familia}: ${out.stderr.split('\n').find(l=>l.includes('Error'))||out.stderr.slice(0,300)}`);
      if(tipo==='tarefas'&&familia==='large')assert.ok(JSON.parse(out.stdout).includes('Limpar cozinha'),'the task list names the task');
    }
    for(const feedBad of ['{}','{"erro":"indisponivel"}']){await writeFile(feed,feedBad);assert.equal(spawnSync(process.execPath,[mock,file,feed,'dia','medium'],{encoding:'utf8',env:{...process.env,PREVIEW:'0'}}).status,0,'offline still draws');}
    await api('link',{name:'widget',enable:false});
    assert.equal((await fetch(`${base}/widget.php?t=${token}`)).status,404,'revoking kills the link');
    for(const r of [chore,marcado,money])assert.ok((await(await api('archive',{id:r.id,revision:r.revision,archived:true})).json()).ok);
  });
  await t.test('progress photos stay behind the session and out of every link',async()=>{
    const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==','base64');
    const envia=(bytes,nome,tipo,token=csrf)=>{
      const form=new FormData();
      form.append('foto',new Blob([bytes],{type:tipo}),nome);
      form.append('day','2026-10-09');
      return request(`${base}/photos.php?action=upload`,{method:'POST',headers:{'X-CSRF-Token':token},body:form});
    };
    assert.equal((await fetch(`${base}/photos.php?action=list`)).status,401,'no session, no list');
    assert.equal((await envia(png,'f.png','image/png','errado')).status,403,'the upload needs the form token');
    assert.equal((await envia(Buffer.from('nao sou uma imagem'),'f.txt','text/plain')).status,400,'only real images');
    let res=await envia(png,'foto.png','image/png');
    assert.equal(res.status,200);
    const fotos=(await res.json()).data;
    assert.equal(fotos.length,1);assert.equal(fotos[0].day,'2026-10-09');
    res=await request(`${base}/photos.php?action=file&id=${fotos[0].id}`);
    assert.equal(res.status,200);
    assert.ok(res.headers.get('content-type').startsWith('image/'));
    assert.ok((await res.arrayBuffer()).byteLength>0,'the bytes come back');
    assert.equal((await fetch(`${base}/photos.php?action=file&id=${fotos[0].id}`)).status,401,'and only to whoever is signed in');
    assert.equal((await request(`${base}/photos.php?action=file&id=naoexiste`)).status,404);
    const guardados=(await(await api('bootstrap')).json()).data.records;
    assert.ok(!guardados.some(r=>r.id===fotos[0].id),'a photo is not a record, so no feed or tool can reach it');
    res=await request(`${base}/photos.php?action=delete`,{method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':csrf},body:JSON.stringify({id:fotos[0].id})});
    assert.equal((await res.json()).data.length,0);
    assert.equal((await request(`${base}/photos.php?action=file&id=${fotos[0].id}`)).status,404,'and the file goes with it');
  });
  await t.test('wardrobe: pieces with a photo, a name and a category, private like every photo',async()=>{
    const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==','base64');
    const envia=(bytes,tipo,campos={},token=csrf)=>{
      const form=new FormData();
      form.append('foto',new Blob([bytes],{type:tipo}),'peca');
      for(const [k,v] of Object.entries(campos))form.append(k,v);
      return request(`${base}/closet.php?action=upload`,{method:'POST',headers:{'X-CSRF-Token':token},body:form});
    };
    const manda=(acao,corpo)=>request(`${base}/closet.php?action=${acao}`,{method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':csrf},body:JSON.stringify(corpo)});
    assert.equal((await fetch(`${base}/closet.php?action=list`)).status,401,'no session, no wardrobe');
    assert.equal((await envia(png,'image/png',{},'errado')).status,403,'the upload needs the form token');
    assert.equal((await envia(Buffer.from('nao sou uma imagem'),'text/plain')).status,400,'only real images');
    assert.equal((await envia(png,'image/png',{category:'inventada'})).status,400,'only known categories');
    assert.equal((await(await request(`${base}/closet.php?action=list`)).json()).data.pieces.length,0,'a refused upload leaves nothing behind');
    let res=await envia(png,'image/png',{category:'tenis'});
    assert.equal(res.status,200);
    await envia(png,'image/png');
    let pecas=(await(await request(`${base}/closet.php?action=list`)).json()).data.pieces;
    assert.equal(pecas.length,2);
    const tenis=pecas.find(p=>p.category==='tenis'), solta=pecas.find(p=>p.category==='');
    assert.ok(pecas.every(p=>p.uso===''),'a piece starts without a use');
    assert.equal((await manda('use',{id:tenis.id,uso:'festa'})).status,400,'only sair or casa');
    let usos=(await(await manda('use',{id:tenis.id,uso:'sair'})).json()).data.pieces;
    assert.equal(usos.find(p=>p.id===tenis.id).uso,'sair','the use is kept');
    assert.equal(usos.find(p=>p.id===solta.id).uso,'','and only on that piece');
    usos=(await(await manda('update',{id:tenis.id,name:'',category:'tenis'})).json()).data.pieces;
    assert.equal(usos.find(p=>p.id===tenis.id).uso,'sair','saving name and category leaves the use alone');
    usos=(await(await manda('update',{id:tenis.id,name:'',category:'tenis',uso:'casa'})).json()).data.pieces;
    assert.equal(usos.find(p=>p.id===tenis.id).uso,'casa');
    usos=(await(await manda('use',{id:tenis.id,uso:''})).json()).data.pieces;
    assert.equal(usos.find(p=>p.id===tenis.id).uso,'','and it can be cleared');
    res=await envia(png,'image/png',{category:'casaco',uso:'sair'});
    const comUso=(await res.json()).data.pieces.find(p=>p.category==='casaco');
    assert.equal(comUso.uso,'sair','the use can come with the upload');
    await manda('delete',{id:comUso.id});
    assert.ok(tenis&&solta,'the category chosen at upload is kept, and none is allowed');
    for(const tamanho of ['','&size=thumb']) {
      res=await request(`${base}/closet.php?action=file&id=${tenis.id}${tamanho}`);
      assert.equal(res.status,200);
      assert.ok(res.headers.get('content-type').startsWith('image/'));
      assert.ok((await res.arrayBuffer()).byteLength>0,'the bytes come back');
    }
    assert.equal((await fetch(`${base}/closet.php?action=file&id=${tenis.id}`)).status,401,'only to whoever is signed in');
    res=await manda('update',{id:solta.id,name:'Polo preta',category:'camiseta:curta'});
    pecas=(await res.json()).data.pieces;
    assert.deepEqual(pecas.find(p=>p.id===solta.id).name+'|'+pecas.find(p=>p.id===solta.id).category,'Polo preta|camiseta:curta','a shirt can say which kind it is');
    assert.equal((await manda('update',{id:solta.id,name:'x',category:'tenis:curta'})).status,400,'kinds exist only where they make sense');
    // Usei hoje: once a day per piece, and it can be undone.
    await manda('wear',{id:tenis.id,day:'2026-12-20',on:true});
    await manda('wear',{id:tenis.id,day:'2026-12-22',on:true});
    let tudo=(await(await manda('wear',{id:tenis.id,day:'2026-12-22',on:true})).json()).data;
    assert.deepEqual([tudo.pieces.find(p=>p.id===tenis.id).wears,tudo.pieces.find(p=>p.id===tenis.id).last],[2,'2026-12-22'],'the same day counts once');
    tudo=(await(await manda('wear',{id:tenis.id,day:'2026-12-22',on:false})).json()).data;
    assert.deepEqual([tudo.pieces.find(p=>p.id===tenis.id).wears,tudo.pieces.find(p=>p.id===tenis.id).last],[1,'2026-12-20']);
    assert.equal((await manda('wear',{id:'naoexiste',day:'2026-12-22',on:true})).status,404);
    // Looks: a named set of the person's own pieces.
    assert.equal((await manda('look_save',{name:'Vazio',pieces:[]})).status,400,'a look needs at least one piece');
    assert.equal((await manda('look_save',{name:'Alheio',pieces:[tenis.id,'naoexiste']})).status,404,'only pieces that exist and are yours');
    tudo=(await(await manda('look_save',{name:'Domingo',pieces:[tenis.id,solta.id,tenis.id]})).json()).data;
    assert.equal(tudo.looks.length,1);
    const look=tudo.looks[0];
    assert.deepEqual([look.name,look.pieces],['Domingo',[tenis.id,solta.id]],'repeated pieces collapse');
    tudo=(await(await manda('look_save',{id:look.id,name:'Domingo à tarde',pieces:[solta.id,tenis.id]})).json()).data;
    assert.deepEqual([tudo.looks.length,tudo.looks[0].name,tudo.looks[0].pieces[0]],[1,'Domingo à tarde',solta.id],'saving with an id edits in place');
    // A look can carry one photo of the person wearing it.
    const foto=(id,token=csrf)=>{const form=new FormData();form.append('id',id);form.append('foto',new Blob([png],{type:'image/png'}),'eu');return request(`${base}/closet.php?action=look_photo`,{method:'POST',headers:{'X-CSRF-Token':token},body:form});};
    assert.equal(tudo.looks[0].photo,'','no photo until one is attached');
    assert.equal((await request(`${base}/closet.php?action=file&look=${look.id}`)).status,404);
    assert.equal((await foto(look.id,'errado')).status,403);
    assert.equal((await foto('naoexiste')).status,404);
    tudo=(await(await foto(look.id)).json()).data;
    const versao=tudo.looks[0].photo;
    assert.ok(versao,'the look now says it has a photo');
    res=await request(`${base}/closet.php?action=file&look=${look.id}&size=thumb`);
    assert.equal(res.status,200);assert.ok(res.headers.get('content-type').startsWith('image/'));
    assert.equal((await fetch(`${base}/closet.php?action=file&look=${look.id}`)).status,401,'and it is as private as the rest');
    tudo=(await(await foto(look.id)).json()).data;
    assert.notEqual(tudo.looks[0].photo,versao,'a new photo gets a new version, so the old one is not shown from cache');
    tudo=(await(await manda('look_unphoto',{id:look.id})).json()).data;
    assert.equal(tudo.looks[0].photo,'');
    assert.equal((await request(`${base}/closet.php?action=file&look=${look.id}`)).status,404,'the file goes with it');
    await foto(look.id);
    tudo=(await(await manda('look_wear',{id:look.id,day:'2026-12-23',on:true})).json()).data;
    assert.deepEqual(tudo.pieces.map(p=>p.last),['2026-12-23','2026-12-23'],'wearing a look marks each piece');
    assert.equal(tudo.pieces.find(p=>p.id===tenis.id).wears,2);
    tudo=(await(await manda('delete',{id:solta.id})).json()).data;
    assert.deepEqual(tudo.looks[0].pieces,[tenis.id],'a look survives losing a piece');
    tudo=(await(await manda('look_delete',{id:look.id})).json()).data;
    assert.deepEqual([tudo.looks.length,tudo.pieces.length],[0,1],'deleting a look keeps the pieces');
    assert.equal((await request(`${base}/closet.php?action=file&look=${look.id}`)).status,404,'and takes its photo');
    assert.ok((await(await manda('look_save',{name:'Só tênis',pieces:[tenis.id]})).json()).data.saved,'a saved look says which one it was');
    pecas=tudo.pieces;
    assert.equal((await manda('update',{id:'naoexiste',name:'x',category:''})).status,404);
    const guardados=(await(await api('bootstrap')).json()).data.records;
    assert.ok(!guardados.some(r=>r.id===tenis.id),'a piece is not a record, so no feed or tool can reach it');
    for(const p of pecas)res=await manda('delete',{id:p.id});
    tudo=(await res.json()).data;
    assert.deepEqual([tudo.pieces.length,tudo.looks.length],[0,0],'and a look with no piece left goes too');
    assert.equal((await request(`${base}/closet.php?action=file&id=${tenis.id}`)).status,404,'and the file goes with it');
  });
  await t.test('Strava import ticks the plan, keeps the secret and never repeats itself',async()=>{
    // The credentials go in through the site, so the browser must never get the secret back.
    let res=await request(`${base}/strava.php?route=credentials`,{method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':csrf},body:JSON.stringify({client_id:'  12345 ',client_secret:'s'.repeat(40)})});
    assert.equal(res.status,200);
    const settings=(await(await api('bootstrap')).json()).data.settings;
    assert.equal(settings.strava.client_id,'12345');
    assert.equal(settings.strava.configurado,true);
    assert.equal(settings.strava.conectado,false);
    assert.equal(settings.strava.client_secret,undefined,'the secret stays on the server');
    assert.doesNotMatch(JSON.stringify(settings),/ssssss/,'and does not leak anywhere else in the payload');
    assert.equal((await request(`${base}/strava.php?route=credentials`,{method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':csrf},body:JSON.stringify({client_id:'12345',client_secret:'curto'})})).status,400);
    assert.equal((await request(`${base}/strava.php?route=sync`,{method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':csrf},body:'{}'})).status,400,'syncing before connecting is refused');
    // Connecting is asked for by fetch and answers with the address, because a form POST reports
    // an origin the server does not recognise and was refused.
    res=await request(`${base}/strava.php?route=connect`,{method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':csrf},body:'{}'});
    const destino=new URL((await res.json()).data.url);
    assert.equal(destino.searchParams.get('client_id'),'12345');
    assert.equal(destino.searchParams.get('scope'),'activity:read_all','reading past activities needs this scope');
    assert.equal(destino.searchParams.get('redirect_uri'),`${base}/strava.php`,'Strava refuses a redirect_uri with a query string');
    assert.ok(destino.searchParams.get('state').length>20,'and carries a state against forged callbacks');
    assert.equal((await request(`${base}/strava.php?route=connect`,{method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':'errado'},body:'{}'})).status,403);

    // A planned Monday run, and the activity the watch pushed for that same Monday.
    const plano=(await(await api('save',{kind:'workout',title:'Corrida planejada',day:'',details:{activity:'corrida',recurrence:'weekly',weekdays:[1],duration_min:20}})).json()).data;
    const atividades=[
      {id:9001,name:'Corrida da manhã',sport_type:'Run',start_date_local:'2026-10-05T07:10:00Z',distance:3200,moving_time:965,average_heartrate:158.4},
      {id:9002,name:'Pedal leve',sport_type:'Ride',start_date_local:'2026-10-07T18:00:00Z',distance:12000,moving_time:1800},
      {id:9003,name:'Sem data',sport_type:'Run',start_date_local:'',distance:1000,moving_time:300},
    ];
    const arquivo=path.join(temp,'strava.json');
    await writeFile(arquivo,JSON.stringify(atividades));
    const roda=()=>{const r=spawnSync(php,['scripts/strava-import.php',arquivo],{env,encoding:'utf8'});assert.equal(r.status,0,r.stderr||r.stdout);return JSON.parse(r.stdout);};
    const primeira=roda();
    assert.deepEqual(primeira,{novos:2,repetidos:0,marcados:1,ignorados:1},'two imported, one ticked off, one without a date');
    const segunda=roda();
    assert.deepEqual(segunda,{novos:0,repetidos:2,marcados:0,ignorados:1},'a second run changes nothing');

    const guardados=(await(await api('bootstrap')).json()).data.records;
    const corrida=guardados.find(r=>r.title==='Corrida da manhã');
    assert.equal(corrida.day,'2026-10-05');assert.equal(corrida.status,'done');
    assert.equal(corrida.details.activity,'corrida');assert.equal(corrida.details.duration_min,16);
    assert.match(corrida.details.notes,/3,20 km/);assert.match(corrida.details.notes,/5:02\/km/);assert.match(corrida.details.notes,/158 bpm/);
    assert.equal(guardados.find(r=>r.title==='Pedal leve').details.activity,'outro');
    const marcado=guardados.find(r=>r.id===plano.id);
    assert.deepEqual(marcado.details.completed_dates,['2026-10-05'],'the planned session is the one that counts as done');

    await request(`${base}/strava.php?route=disconnect`,{method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':csrf},body:'{}'});
    assert.equal((await(await api('bootstrap')).json()).data.settings.strava,undefined,'disconnecting wipes it');
    for(const r of [marcado,corrida,guardados.find(x=>x.title==='Pedal leve')])await api('archive',{id:r.id,revision:r.revision,archived:true});
  });
  await t.test('Shortcuts endpoint marks by voice, logs a session and jots a note',async()=>{
    const token=(await(await api('link',{name:'atalhos',enable:true})).json()).data.atalhos_token;
    const chama=(corpo)=>fetch(`${base}/atalhos.php`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(corpo)});
    assert.equal((await chama({acao:'hoje'})).status,401,'without the key, nothing');
    assert.equal((await chama({t:'x'.repeat(43),acao:'hoje'})).status,401,'a wrong key looks the same');
    assert.equal((await fetch(`${base}/atalhos.php?t=${token}`)).status,405,'and the key never travels in the URL');

    const habito=(await(await api('save',{kind:'habit',title:'Tomar 2L Água',day:'',details:{recurrence:'daily'}})).json()).data;
    const plano=(await(await api('save',{kind:'workout',title:'Corrida do plano',day:'',details:{activity:'corrida',recurrence:'daily',duration_min:20}})).json()).data;

    // Siri hears the name without accents and with the wrong case.
    let r=await(await chama({t:token,acao:'marcar',titulo:'tomar 2l agua'})).json();
    assert.equal(r.ok,true);assert.match(r.mensagem,/marcado/);
    let estado=(await(await api('bootstrap')).json()).data.records.find(x=>x.id===habito.id);
    assert.equal(estado.details.completed_dates.length,1);
    r=await(await chama({t:token,acao:'marcar',titulo:'Tomar 2L Água'})).json();
    assert.match(r.mensagem,/já estava marcado/,'asking twice is not an error');
    r=await(await chama({t:token,acao:'marcar',titulo:'Tomar 2L Água',feito:false})).json();
    assert.match(r.mensagem,/desmarcado/);
    assert.equal((await chama({t:token,acao:'marcar',titulo:'isso não existe'})).status,404);

    // The workout Apple Health wrote, handed over by the shortcut.
    const hoje=(await(await api('bootstrap')).json()).data.today;
    r=await(await chama({t:token,acao:'treino',tipo:'Corrida',minutos:16,km:3.2,bpm:158,nome:'Corrida da Saúde'})).json();
    assert.equal(r.novos,1);assert.equal(r.marcados,1,'and the planned session of the day is ticked');
    assert.match(r.mensagem,/registrado e treino do dia marcado/);
    const registros=(await(await api('bootstrap')).json()).data.records;
    const sessao=registros.find(x=>x.title==='Corrida da Saúde');
    assert.equal(sessao.day,hoje);assert.equal(sessao.status,'done');assert.equal(sessao.details.activity,'corrida');
    assert.match(sessao.details.notes,/Registrado pelo iPhone/);assert.match(sessao.details.notes,/3,20 km/);
    r=await(await chama({t:token,acao:'treino',tipo:'Corrida',minutos:16,km:3.2})).json();
    assert.equal(r.novos,0,'a shortcut that runs twice does not log it twice');

    r=await(await chama({t:token,acao:'nota',texto:'Primeira linha'})).json();
    assert.equal(r.ok,true);
    await chama({t:token,acao:'nota',texto:'Segunda linha'});
    const nota=(await(await api('bootstrap')).json()).data.records.find(x=>x.kind==='note'&&x.day===hoje);
    assert.match(nota.details.notes,/Primeira linha/);assert.match(nota.details.notes,/Segunda linha/,'the second line is appended, not replacing');

    r=await(await chama({t:token,acao:'hoje'})).json();
    assert.match(r.mensagem,/pendentes|Dia fechado/);
    // Apple Saúde pelo atalho: sono, passos, tela, peso e água, e os hábitos que se marcam com isso.
    {
      const hoje=((await(await api('bootstrap')).json()).data).today, ontem=new Date(Date.parse(hoje+'T12:00:00Z')-864e5).toISOString().slice(0,10);
      const novo=async(title,auto,extra={})=>(await(await api('save',{kind:'habit',title,day:'',details:{recurrence:'daily',auto,...extra}})).json()).data;
      const cedo=await novo('Acordar 07:30','acordar'), cama=await novo('Dormir','dormir',{time:'22:30'}), tela=await novo('Max 2h Celular','tela'), passos=await novo('Andar','passos',{auto_value:6000});
      assert.equal((await chama({t:token,acao:'saude'})).status,400,'an empty health call says what it accepts');
      assert.equal((await chama({t:token,acao:'saude',acordou:'25:99'})).status,400);
      assert.equal((await chama({t:'x'.repeat(40),acao:'saude',passos:10})).status,401);
      let r=await(await chama({t:token,acao:'saude',acordou:hoje+'T07:10:00-03:00',dormiu:'10:15 PM',sono_min:'475',passos_ontem:'6.500',tela_ontem_horas:'1,5',peso_kg:'81,4',agua_ml:500})).json();
      assert.equal(r.ok,true); assert.match(r.mensagem,/Saúde atualizada/); assert.match(r.mensagem,/4 hábitos marcados/);
      let b=(await(await api('bootstrap')).json()).data; const h=b.settings.health;
      assert.deepEqual(h[hoje],{wake:'07:10',sleep_min:475});
      assert.deepEqual(h[ontem],{bed:'22:15',steps:6500,screen_min:90},'bed time, steps and screen time belong to the day before');
      const feito=(x,dia)=>b.records.find(z=>z.id===x.id).details.completed_dates.includes(dia);
      assert.deepEqual([feito(cedo,hoje),feito(cama,ontem),feito(tela,ontem),feito(passos,ontem)],[true,true,true,true]);
      assert.deepEqual([feito(cama,hoje),feito(tela,hoje)],[false,false],'today is still open');
      assert.equal(b.records.find(z=>z.kind==='measure'&&z.day===hoje).details.weight_kg,81.4);
      assert.equal(b.settings.fit.water[hoje],500);
      // Mandar de novo não duplica a medida; acordar tarde e deitar depois da meia-noite não marcam.
      await chama({t:token,acao:'saude',peso_kg:81.4,agua_ml:300});
      b=(await(await api('bootstrap')).json()).data;
      assert.equal(b.records.filter(z=>z.kind==='measure'&&z.day===hoje).length,1);
      assert.equal(b.settings.fit.water[hoje],500,'less water than already logged changes nothing');
      await chama({t:token,acao:'saude',dia:ontem,acordou:'08:40',dormiu:'00:30'});
      b=(await(await api('bootstrap')).json()).data;
      const antes=new Date(Date.parse(ontem+'T12:00:00Z')-864e5).toISOString().slice(0,10);
      assert.deepEqual([feito(cedo,ontem),feito(cama,antes)],[false,false]);
      await api('water',{day:hoje,ml:0});
      for(const x of [cedo,cama,tela,passos,...b.records.filter(z=>z.kind==='measure'&&z.day===hoje)]){const now=b.records.find(z=>z.id===x.id);await api('archive',{id:now.id,revision:now.revision,archived:true});}
    }
    await api('link',{name:'atalhos',enable:false});
    assert.equal((await chama({t:token,acao:'hoje'})).status,401,'revoking kills the key');
    for(const x of [habito,plano,sessao,nota])await api('archive',{id:x.id,revision:(await(await api('bootstrap')).json()).data.records.find(y=>y.id===x.id)?.revision??x.revision,archived:true});
  });
  await t.test('finance import is atomic, exact and idempotent',async()=>{
    const snapshot={format:'controlevida-legacy-finance-v1',from:'2026-01-01',to:'2026-12-31',initial_balance_cents:10000,categories:[{name:'Casa'}],transactions:[{id:1,amount:'19.99',type:'expense',description:'House',cat_name:'Casa',transaction_date:'2026-10-05'},{id:2,amount:'50.00',type:'income',description:'Income',cat_name:'Trabalho',transaction_date:'2026-10-05'}]};
    let data=(await(await api('import',snapshot)).json()).data;assert.equal(data.new_records,2);
    data=(await(await api('import',snapshot)).json()).data;assert.equal(data.new_records,0);assert.equal(data.already_present,2);
    assert.equal((await api('import',{...snapshot,transactions:[{...snapshot.transactions[0],id:3},{...snapshot.transactions[1],id:4,amount:'oops'}]})).status,400);
    data=(await(await api('bootstrap')).json()).data;
    assert.equal(data.records.filter(r=>r.kind==='transaction').length,2);assert.equal(data.settings.initial_balance_cents,10000);
  });
  let clientId,access,refreshToken;
  const verifier=randomBytes(32).toString('base64url'),challenge=createHash('sha256').update(verifier).digest('base64url');
  const redirect=origin+'/callback';
  async function authorize(scope='read write',omitResource=false){
    const params={route:'authorize',response_type:'code',client_id:clientId,redirect_uri:redirect,code_challenge:challenge,code_challenge_method:'S256',scope,state:'test-state'};
    if(!omitResource)params.resource=base+'/mcp.php';
    const url=new URL(base+'/oauth.php');url.search=new URLSearchParams(params);
    res=await request(url);assert.equal(res.status,200);const consent=await res.text();assert.match(consent,/Conectar assistente/);
    assert.doesNotMatch(res.headers.get('content-security-policy'),/form-action/,'the consent form must be free to redirect to the assistant callback');const requestId=consent.match(/name="request_id" value="([^"]+)"/)[1];
    assert.equal((await request(base+'/oauth.php?route=authorize',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded',Origin:'https://claude.ai'},body:new URLSearchParams({csrf:'wrong',request_id:requestId,decision:'allow'})})).status,403,'the consent form still needs its own token');
    // The assistant's browser may report any origin on this form; the token and request id are the guard.
    res=await request(base+'/oauth.php?route=authorize',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded',Origin:'https://claude.ai'},body:new URLSearchParams({csrf,request_id:requestId,decision:'allow',...(scope.includes('write')?{write:'1'}:{})})});
    assert.equal(res.status,302);return new URL(res.headers.get('location')).searchParams.get('code');
  }
  async function exchange(args){return request(base+'/oauth.php?route=token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:clientId,resource:base+'/mcp.php',...args})});}
  await t.test('OAuth discovery, consent, PKCE and replay protection',async()=>{
    res=await fetch(base+'/mcp.php');assert.equal(res.status,401);
    const metadataUrl=res.headers.get('www-authenticate').match(/resource_metadata="([^"]+)"/)[1];
    const metadata=await(await fetch(metadataUrl)).json();assert.equal(metadata.resource,base+'/mcp.php');
    const serverMetadata=await(await fetch(origin+'/.well-known/oauth-authorization-server/controlevida')).json();assert.ok(serverMetadata.code_challenge_methods_supported.includes('S256'));
    res=await request(base+'/oauth.php?route=register',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({client_name:'Test MCP',redirect_uris:[redirect],token_endpoint_auth_method:'none'})});assert.equal(res.status,201);clientId=(await res.json()).client_id;
    const code=await authorize();
    assert.equal((await exchange({grant_type:'authorization_code',code,code_verifier:'a'.repeat(43),redirect_uri:redirect})).status,400);
    const token=await(await exchange({grant_type:'authorization_code',code,code_verifier:verifier,redirect_uri:redirect})).json();access=token.access_token;refreshToken=token.refresh_token;assert.ok(access);
    assert.equal((await exchange({grant_type:'authorization_code',code,code_verifier:verifier,redirect_uri:redirect})).status,400);
  });
  await t.test('any assistant origin and protocol revision reaches the hub',async()=>{
    const call=(headers)=>fetch(base+'/mcp.php',{method:'POST',headers:{Authorization:`Bearer ${access}`,'Content-Type':'application/json',...headers},body:JSON.stringify({jsonrpc:'2.0',id:9,method:'tools/list'})});
    for(const origin of ['https://claude.ai','https://chatgpt.com'])assert.equal((await call({Origin:origin})).status,200,origin);
    assert.equal((await call({'MCP-Protocol-Version':'2025-03-26'})).status,200,'a newer protocol revision is accepted');
    assert.equal((await call({'MCP-Protocol-Version':'whenever'})).status,400,'a malformed revision still fails');
    assert.equal((await fetch(base+'/mcp.php',{method:'POST',headers:{'Content-Type':'application/json',Origin:'https://claude.ai'},body:'{}'})).status,401,'but a token is still required');
  });
  await t.test('official MCP SDK can initialize, list and update the hub',async()=>{
    const client=new Client({name:'controlevida-test',version:'1.0.0'});
    const transport=new StreamableHTTPClientTransport(new URL(base+'/mcp.php'),{requestInit:{headers:{Authorization:`Bearer ${access}`}}});
    await client.connect(transport);
    const tools=await client.listTools();assert.equal(tools.tools.length,15);
    assert.ok(['resumo_do_dia','mudar_dia','consultar_carteira','trocar_recompensa','consultar_patrimonio','buscar_conversas'].every(n=>tools.tools.some(x=>x.name===n)),'the new assistant tools are listed');
    const found=await client.callTool({name:'buscar_conversas',arguments:{q:'salada'}});assert.equal(found.isError,undefined);assert.deepEqual(JSON.parse(found.content[0].text),[],'the chat history starts empty and its table appears on first use');
    const semana=await client.callTool({name:'cardapio',arguments:{week_of:'2027-01-06',set:[{day:'2027-01-05',meal:'almoco',dish:'Strogonoff',ingredients:'frango, creme de leite, arroz'},{day:'2027-01-05',meal:'jantar',dish:'Sopa'}]}});
    assert.equal(semana.isError,undefined);
    const cardapio=JSON.parse(semana.content[0].text).week;
    assert.deepEqual([cardapio.length,cardapio[0].day,cardapio[1].almoco,cardapio[1].almoco_ingredients,cardapio[1].jantar],[7,'2027-01-04','Strogonoff','frango, creme de leite, arroz','Sopa'],'the assistant can plan the week and its shopping');
    await client.callTool({name:'cardapio',arguments:{set:[{day:'2027-01-05',meal:'almoco',dish:''},{day:'2027-01-05',meal:'jantar',dish:''}]}});
    const details=tools.tools.find(x=>x.name==='salvar_registro').inputSchema.properties.details.properties;
    assert.deepEqual([details.weight.enum,details.scope.enum],[['leve','normal','pesado'],['ano','objetivo']],'the assistant can set weights and year goals');
    const score=await client.callTool({name:'consultar_pontuacao',arguments:{day:'2026-11-11'}});assert.equal(score.isError,undefined);
    assert.equal(JSON.parse(score.content[0].text).week.from,'2026-11-09');
    const result=await client.callTool({name:'consultar_painel',arguments:{month:'2026-10'}});assert.equal(result.isError,undefined);
    const dashboard=JSON.parse(result.content[0].text);assert.equal(dashboard.finance.balance_cents,13001);
    const written=await client.callTool({name:'salvar_registro',arguments:{kind:'meal',title:'Almoço',day:'2026-10-05',details:{meal:'almoco',notes:'Arroz, feijão e legumes',reflection:'Registro informado pelo usuário.'}}});assert.equal(written.isError,undefined);
    assert.ok((await(await api('bootstrap')).json()).data.records.some(r=>r.kind==='meal'));
    await client.close();
  });
  await t.test('refresh rotation, restricted scopes and revocation',async()=>{
    const rotated=await(await exchange({grant_type:'refresh_token',refresh_token:refreshToken})).json();assert.ok(rotated.access_token);
    assert.equal((await exchange({grant_type:'refresh_token',refresh_token:refreshToken})).status,400);
    assert.equal((await fetch(base+'/mcp.php',{headers:{Authorization:`Bearer ${access}`}})).status,401);
    const code=await authorize('read',true);
    const ro=await(await exchange({grant_type:'authorization_code',code,code_verifier:verifier,redirect_uri:redirect})).json();
    assert.ok(ro.access_token,'a client that omits the resource indicator still connects');
    res=await fetch(base+'/mcp.php',{method:'POST',headers:{Authorization:`Bearer ${ro.access_token}`,'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name:'salvar_registro',arguments:{kind:'note',title:'Denied',day:'2026-10-05',details:{}}}})});assert.equal(res.status,403);
    const connections=(await(await api('connections')).json()).data;
    for(const c of connections)await api('revoke',{id:c.id});
    assert.equal((await fetch(base+'/mcp.php',{headers:{Authorization:`Bearer ${ro.access_token}`}})).status,401);
    await api('logout',{});assert.equal((await api('bootstrap')).status,401);
  });
  await t.test('direct database migration preserves legacy relationships and can be repeated',async()=>{
    const fixture=spawnSync(php,['tests/legacy-fixture.php'],{env,encoding:'utf8'});assert.equal(fixture.status,0,fixture.stderr);
    const first=spawnSync(php,['scripts/migrate-legacy.php'],{env,encoding:'utf8'});assert.equal(first.status,0,first.stderr);
    const report=JSON.parse(first.stdout);assert.equal(report.finance.new_records,2);assert.equal(report.created.tasks,2);assert.equal(report.created.habits,1);assert.equal(report.created.events,1);
    assert.deepEqual(report.invalid.finances.map(x=>x.id),['legacy-11'],'a zeroed legacy row is reported, not fatal');
    const second=spawnSync(php,['scripts/migrate-legacy.php'],{env,encoding:'utf8'});assert.equal(second.status,0,second.stderr);
    const repeated=JSON.parse(second.stdout);assert.equal(repeated.finance.new_records,0);assert.equal(repeated.skipped.tasks,2);
    const backup=JSON.parse(await readFile(report.backup,'utf8'));assert.equal(backup.tables.finances.length,3);
  });
  await t.test('OAuth authorization survives the sign-in redirect',async()=>{
    const fresh=await(await api('session')).json();csrf=fresh.data.csrf;
    const url=new URL(base+'/oauth.php');url.search=new URLSearchParams({route:'authorize',response_type:'code',client_id:clientId,redirect_uri:redirect,code_challenge:challenge,code_challenge_method:'S256',resource:base+'/mcp.php',scope:'read',state:'after-login'});
    res=await request(url);assert.equal(res.status,302);assert.equal(res.headers.get('location'),'/controlevida/');
    const login=await(await api('login',{email:'test@example.com',password,remember:true})).json();assert.ok(login.ok);csrf=login.data.csrf;
    assert.match(lastSetCookie,/expires=/i,'"manter conectado" issues a persistent cookie');assert.equal(lastSetCookie.match(/CONTROLEVIDA=/g).length,1,'only one session cookie is sent');
    res=await request(base+'/');assert.equal(res.status,302);assert.match(res.headers.get('location'),/route=authorize/);
    res=await request(origin+res.headers.get('location'));assert.equal(res.status,200);assert.match(await res.text(),/Conectar assistente/);
    const loose=(await(await api('bootstrap')).json()).data.records.find(r=>r.title==='No weekday');
    assert.equal(loose.details.recurrence,'once');assert.equal(loose.details.area,'pessoal');
    assert.equal((await(await api('migrate',{})).json()).data.finance.new_records,0,'the settings button can repeat the import safely');
  });
  const get=async query=>(await(await request(`${base}/api.php?action=${query}`)).json()).data;
  const archiveAll=async records=>{for(const r of records){const now=(await get('list')).find(x=>x.id===r.id);if(now)await api('archive',{id:now.id,revision:now.revision,archived:true});}};
  await t.test('Nubank statement: clean preview, nothing that is not spending, and no repeats',async()=>{
    const csv=['Data,Valor,Identificador,Descrição',
      '05/11/2026,-17.82,nu-1,Compra no débito - SUPERMERCADO EXEMPLO',
      '05/11/2026,-17.82,nu-1,Compra no débito - SUPERMERCADO EXEMPLO',
      '05/11/2026,2500.00,nu-2,Transferência recebida pelo Pix - ACME LTDA - 12.345.678/0001-90 - BANCO X (0001) Agência: 1 Conta: 2-3',
      '06/11/2026,-500.00,nu-3,Aplicação RDB',
      '07/11/2026,-310.00,nu-4,Transferência enviada pelo Pix - MARCOS T MEDEIROS - •••.123.456-•• - BANCO Y (0002) Agência: 1 Conta: 9-9',
      '07/11/2026,-40.00,nu-5,Transferência enviada pelo Pix - Marcos Silva - •••.999.888-•• - BANCO Y (0002) Agência: 1 Conta: 1-1',
      '08/11/2026,-75.00,nu-6,Compra no débito - STREAMING, VIDEO E CIA',
      '09/11/2026,75.00,nu-7,Estorno - Compra no débito - STREAMING, VIDEO E CIA'].join('\r\n');
    assert.equal((await api('statement_preview',{csv:'a,b\n1,2'})).status,400,'only a Nubank statement is read');
    let rows=(await(await api('statement_preview',{csv})).json()).data.rows;
    const by=id=>rows.find(r=>r.external_id===id);
    assert.equal(rows.length,7,'a line repeated in the file counts once');
    assert.deepEqual([by('nu-1').title,by('nu-1').category,by('nu-1').direction,by('nu-1').amount_cents,by('nu-1').day],['SUPERMERCADO EXEMPLO','Alimentação','expense',1782,'2026-11-05']);
    assert.deepEqual([by('nu-2').title,by('nu-2').direction],['ACME LTDA','income'],'bank details are stripped from the name');
    assert.equal(by('nu-3').not_spending,true,'an investment is not spending');
    assert.equal(by('nu-4').not_spending,true,'a Pix to your own account is not spending');
    assert.equal(by('nu-5').not_spending,false,'someone sharing only your first name is a real expense');
    assert.deepEqual([by('nu-6').refunded,by('nu-7').refunded,by('nu-6').title],[true,true,'STREAMING, VIDEO E CIA'],'a refund cancels its purchase, commas and all');
    assert.ok(rows.every(r=>r.already===false));
    const chosen=rows.filter(r=>!r.not_spending&&!r.refunded);
    assert.deepEqual(chosen.map(r=>r.external_id),['nu-1','nu-2','nu-5']);
    let data=(await(await api('statement_import',{rows:chosen})).json()).data;assert.deepEqual(data,{created:3,skipped:0});
    data=(await(await api('statement_import',{rows:chosen})).json()).data;assert.deepEqual(data,{created:0,skipped:3},'importing the same statement twice adds nothing');
    rows=(await(await api('statement_preview',{csv})).json()).data.rows;
    assert.deepEqual(rows.filter(r=>r.already).map(r=>r.external_id),['nu-1','nu-2','nu-5'],'the preview says what is already in');
    const saved=(await get('list')).filter(r=>chosen.some(c=>c.id===r.id));
    const market=saved.find(r=>r.id===by('nu-1').id);
    assert.deepEqual([market.day,market.title,market.details.category,market.details.amount_cents],['2026-11-01','SUPERMERCADO EXEMPLO','Alimentação',1782],'money is filed by month');
    await archiveAll(saved);
  });
  await t.test('year goals live all year, objectives have a deadline, and finishing one is a dated trophy',async()=>{
    let goal=(await(await api('save',{kind:'goal',title:'Correr 10 km',day:'2027-05-10',details:{scope:'ano'}})).json()).data;
    assert.deepEqual([goal.day,goal.details.scope],['2027-12-31','ano'],'a year goal is due at the end of its year');
    goal=(await(await api('save',{id:goal.id,revision:goal.revision,kind:'goal',title:'Correr 10 km',day:'2027-12-31',details:{notes:'Pela orla'}})).json()).data;
    assert.equal(goal.details.scope,'ano','a form that does not show the scope keeps it');
    const objective=(await(await api('save',{kind:'goal',title:'Ver vazamento da janela',day:'2027-02-01',details:{}})).json()).data;
    assert.deepEqual([objective.day,objective.details.scope],['2027-02-01','objetivo']);
    let year=await get('goals&year=2027');
    assert.ok(year.goals.some(r=>r.id===goal.id));assert.ok(year.objectives.some(r=>r.id===objective.id));assert.ok(!year.trophies.some(r=>r.id===goal.id));
    goal=(await(await api('mark',{id:goal.id,revision:goal.revision,day:'2027-03-04',done:true})).json()).data;
    assert.equal(goal.details.completed_at,'2027-03-04');
    year=await get('goals&year=2027');
    assert.ok(year.trophies.some(r=>r.id===goal.id),'done becomes a trophy');assert.ok(!year.goals.some(r=>r.id===goal.id));
    goal=(await(await api('mark',{id:goal.id,revision:goal.revision,day:'2027-03-04',done:false})).json()).data;
    assert.equal(goal.details.completed_at,undefined,'undoing takes the trophy back');
    assert.equal((await request(`${base}/api.php?action=goals&year=dois`)).status,400);
    await archiveAll([goal,objective]);
    // Goals finished before dates were kept have no year: they would otherwise show up in every one.
    const code=`require 'server/score.php';
      $g=fn($id,$status,$day,$d)=>['id'=>$id,'title'=>$id,'status'=>$status,'day'=>$day,'details'=>$d];
      echo json_encode(cv_goals_split([$g('old','done','',[]),$g('won27','done','',['completed_at'=>'2027-03-04']),$g('won26','done','',['completed_at'=>'2026-05-01']),
        $g('year27','open','2027-12-31',['scope'=>'ano']),$g('year26','open','2026-12-31',['scope'=>'ano']),$g('obj','open','2027-06-01',[])],'2027'));`;
    const split=spawnSync(php,['-r',code],{encoding:'utf8'});assert.equal(split.status,0,split.stderr);
    const ids=JSON.parse(split.stdout);const of=k=>ids[k].map(r=>r.id);
    assert.deepEqual([of('hall'),of('trophies'),of('goals'),of('objectives')],[['old'],['won27'],['year27'],['obj']],'undated trophies go to the hall, not to 2027');
  });
  await t.test('points come from what is ticked, the target is weekly and a streak keeps its best',async()=>{
    const week='score&day=2026-11-11';
    const before=await get(week);
    let habit=(await(await api('save',{kind:'habit',title:'Treinar',day:'2026-11-09',details:{recurrence:'daily',weight:'pesado'}})).json()).data;
    let task=(await(await api('save',{kind:'task',title:'Consertar a janela',day:'2026-11-12',details:{area:'casa'}})).json()).data;
    assert.equal(task.details.weight,'normal','everything starts normal');
    let s=await get(week);
    assert.deepEqual([s.week.from,s.week.to],['2026-11-09','2026-11-15'],'the week runs Monday to Sunday');
    assert.equal(s.possible-before.possible,7*20+10);
    assert.equal(s.target,Math.ceil(s.possible*0.7/5)*5,'the target is about 70% of the week');
    for(const day of ['2026-11-09','2026-11-10','2026-11-11'])habit=(await(await api('mark',{id:habit.id,revision:habit.revision,day,done:true})).json()).data;
    s=await get(week);
    assert.equal(s.earned-before.earned,60);assert.equal(s.today.earned-before.today.earned,20);
    let h=s.habits.find(x=>x.id===habit.id);assert.deepEqual([h.streak,h.best,h.weight],[3,3,'pesado']);
    h=(await get('score&day=2026-11-12')).habits.find(x=>x.id===habit.id);assert.equal(h.streak,3,'a day still open breaks nothing');
    habit=(await(await api('mark',{id:habit.id,revision:habit.revision,day:'2026-11-13',done:true})).json()).data;
    h=(await get('score&day=2026-11-13')).habits.find(x=>x.id===habit.id);assert.deepEqual([h.streak,h.best],[1,3],'a missed day restarts the run but keeps the best');
    task=(await(await api('mark',{id:task.id,revision:task.revision,day:'2026-11-14',done:true})).json()).data;
    s=await get(week);assert.equal(s.earned-before.earned,60+20+10,'a dated task scores on its own day, whenever it was finished');
    assert.equal(s.days[3].earned-before.days[3].earned,10);
    s=await get('score&day=2026-11-20');
    assert.deepEqual([s.last_mark,s.days_away],['2026-11-14',6],'the app knows how long you were away');
    habit=(await(await api('save',{id:habit.id,revision:habit.revision,kind:'habit',title:'Treinar',day:'2026-11-09',details:{recurrence:'daily',weekdays:[]}})).json()).data;
    assert.equal(habit.details.weight,'pesado','a form that does not show the weight keeps it');
    assert.equal((await api('save',{kind:'habit',title:'X',day:'',details:{weight:'enorme'}})).status,400);
    assert.ok((await get('bootstrap')).score.week,'the app gets the week on load');
    await archiveAll([habit,task]);
  });
  await t.test('a repeating commitment can move or rest for one day, and the points follow it',async()=>{
    const week='score&day=2026-11-11';
    const before=await get(week);
    let w=(await(await api('save',{kind:'workout',title:'Treino de casa',day:'',details:{recurrence:'weekly',weekdays:[2,4],activity:'forca'}})).json()).data;
    let s=await get(week);assert.equal(s.possible-before.possible,20);
    const move=async(body,status=200)=>{const r=await api('reschedule',{id:w.id,revision:w.revision,...body});assert.equal(r.status,status);if(r.ok)w=(await r.json()).data;return r;};
    await move({from:'2026-11-10',to:'2026-11-11'});
    assert.deepEqual(w.details.moves,{'2026-11-10':'2026-11-11'});
    s=await get(week);
    assert.equal(s.possible-before.possible,20,'moving keeps the week the same size');
    assert.deepEqual([s.days[1].possible-before.days[1].possible,s.days[2].possible-before.days[2].possible],[0,10],'Tuesday leaves, Wednesday joins');
    w=(await(await api('mark',{id:w.id,revision:w.revision,day:'2026-11-11',done:true})).json()).data;
    assert.equal((await get(week)).earned-before.earned,10,'done on the new day scores');
    await move({from:'2026-11-10',to:'2026-11-13'},400);
    await move({from:'2026-11-12',to:'2026-11-11'},400);
    await move({from:'2026-11-14',to:'2026-11-15'},400);
    await move({from:'2026-11-12'});
    assert.equal((await get(week)).possible-before.possible,10,'a rest day leaves the count');
    await move({from:'2026-11-12',undo:true});
    assert.equal((await get(week)).possible-before.possible,20,'and undoing brings it back');
    w=(await(await api('mark',{id:w.id,revision:w.revision,day:'2026-11-17',done:true})).json()).data;
    await move({from:'2026-11-17',to:'2026-11-18'});
    assert.ok(!w.details.completed_dates.includes('2026-11-17'),'a tick on the day that moved away goes with it');
    w=(await(await api('save',{id:w.id,revision:w.revision,kind:'workout',title:'Treino de casa forte',day:'',details:{recurrence:'weekly',weekdays:[2,4],activity:'forca'}})).json()).data;
    assert.ok(w.details.moves['2026-11-10'],'editing in the form keeps the moves');
    const once=(await(await api('save',{kind:'task',title:'Uma vez',day:'2026-11-10',details:{}})).json()).data;
    assert.equal((await api('reschedule',{id:once.id,revision:once.revision,from:'2026-11-10',to:'2026-11-11'})).status,400,'a one-off task changes date in the form');
    // Parar dali em diante: o passado fica, o futuro sai da conta.
    let meet=(await(await api('save',{kind:'task',title:'Reunião',day:'2026-11-02',details:{recurrence:'weekly',weekdays:[3]}})).json()).data;
    const withMeet=await get(week), earlier=await get('score&day=2026-11-04');
    meet=(await(await api('save',{id:meet.id,revision:meet.revision,kind:'task',title:'Reunião',day:'2026-11-02',details:{...meet.details,until:'2026-11-10'}})).json()).data;
    assert.equal(meet.details.until,'2026-11-10');
    assert.equal(withMeet.possible-(await get(week)).possible,10,'after the last day it no longer counts');
    assert.equal((await get('score&day=2026-11-04')).possible,earlier.possible,'before it, nothing changes');
    meet=(await(await api('save',{id:meet.id,revision:meet.revision,kind:'task',title:'Reunião de novo',day:'2026-11-02',details:{recurrence:'weekly',weekdays:[3]}})).json()).data;
    assert.equal(meet.details.until,'2026-11-10','the form keeps the last day');
    meet=(await(await api('save',{id:meet.id,revision:meet.revision,kind:'task',title:'Reunião',day:'2026-11-02',details:{...meet.details,until:''}})).json()).data;
    assert.equal(meet.details.until,undefined,'and an empty one takes it away');
    assert.equal((await api('save',{kind:'task',title:'X',day:'',details:{recurrence:'daily',until:'ontem'}})).status,400);
    // Parte do dia do hábito.
    let h=(await(await api('save',{kind:'habit',title:'Ler',day:'',details:{recurrence:'daily',part:'noite'}})).json()).data;
    assert.equal(h.details.part,'noite');
    h=(await(await api('save',{id:h.id,revision:h.revision,kind:'habit',title:'Ler',day:'',details:{recurrence:'daily'}})).json()).data;
    assert.equal(h.details.part,'noite','a form without the part keeps it');
    assert.equal((await api('save',{kind:'habit',title:'X',day:'',details:{part:'madrugada'}})).status,400);
    // "Não fiz": fica anotado, sem ponto, e marcar como feito apaga.
    const markH=async(body,status=200)=>{const r=await api('mark',{id:h.id,revision:h.revision,day:'2026-11-10',...body});assert.equal(r.status,status);if(r.ok)h=(await r.json()).data;};
    await markH({done:true});
    await markH({missed:true});
    assert.deepEqual([h.details.missed_dates,h.details.completed_dates.includes('2026-11-10')],[['2026-11-10'],false],'not done replaces done');
    h=(await(await api('save',{id:h.id,revision:h.revision,kind:'habit',title:'Ler à noite',day:'',details:{recurrence:'daily'}})).json()).data;
    assert.deepEqual(h.details.missed_dates,['2026-11-10'],'the form keeps it');
    await markH({done:true});
    assert.equal(h.details.missed_dates,undefined,'doing it clears not done');
    await markH({missed:true}); await markH({missed:false});
    assert.equal(h.details.missed_dates,undefined,'and it can be undone');
    await markH({missed:'sim'},400);
    assert.equal((await api('mark',{id:once.id,revision:once.revision,day:'2026-11-10',missed:true})).status,400,'a one-off task moves instead');
    await archiveAll([w,once,meet,h]);
  });
  await t.test('vacation, reasons, numeric goals, budgets and phone reminders',async()=>{
    const week='score&day=2026-11-11';
    let work=(await(await api('save',{kind:'task',title:'Reunião softa',day:'2026-11-02',details:{recurrence:'weekly',weekdays:[2,3],area:'trabalho'}})).json()).data;
    let water=(await(await api('save',{kind:'habit',title:'Água',day:'2026-11-02',details:{recurrence:'daily'}})).json()).data;
    const before=await get(week);
    assert.equal((await api('vacation',{on:true,from:'2026-11-10',to:'2026-11-12',kinds:[]})).status,400,'something has to pause');
    const v=await(await api('vacation',{on:true,from:'2026-11-10',to:'2026-11-12',kinds:['trabalho']})).json();
    assert.deepEqual(v.data.vacation,{from:'2026-11-10',to:'2026-11-12',kinds:['trabalho']});
    assert.equal(before.possible-(await get(week)).possible,20,'work leaves the week, habits stay');
    work=(await get('list')).find(r=>r.id===work.id);
    assert.deepEqual(work.details.vacation_days,['2026-11-10','2026-11-11']);
    assert.equal((await get('bootstrap')).settings.vacation.to,'2026-11-12');
    await api('vacation',{on:false});
    assert.equal((await get(week)).possible,before.possible,'coming back restores everything');
    assert.equal((await get('bootstrap')).settings.vacation,undefined);
    // Motivo do "não fiz".
    water=(await(await api('mark',{id:water.id,revision:water.revision,day:'2026-11-10',missed:true,reason:'cansaco'})).json()).data;
    assert.deepEqual(water.details.missed_why,{'2026-11-10':'cansaco'});
    water=(await(await api('mark',{id:water.id,revision:water.revision,day:'2026-11-10',done:true})).json()).data;
    assert.equal(water.details.missed_why,undefined,'doing it clears the reason');
    // Meta com número.
    let books=(await(await api('save',{kind:'goal',title:'Ler 6 livros',day:'2027-12-31',details:{scope:'ano',target:6,count:1,unit:'livros'}})).json()).data;
    assert.deepEqual([books.details.target,books.details.count,books.details.unit],[6,1,'livros']);
    books=(await(await api('save',{id:books.id,revision:books.revision,kind:'goal',title:'Ler 6 livros',day:'2027-12-31',details:{scope:'ano',count:2}})).json()).data;
    assert.deepEqual([books.details.target,books.details.count],[6,2],'the count moves alone');
    // Orçamento.
    const b=await(await api('budgets',{budgets:{Delivery:30000,Lazer:0}})).json();
    assert.deepEqual(b.data,{Delivery:30000});
    assert.deepEqual((await get('bootstrap')).settings.budgets,{Delivery:30000});
    // Lembretes: a chave pública sai, a privada nunca.
    const key=(await get('push_key')).key;
    assert.match(key,/^[A-Za-z0-9_-]{86,88}$/);
    const ecdh=(await import('node:crypto')).createECDH('prime256v1');ecdh.generateKeys();
    assert.equal((await api('push_subscribe',{subscription:{endpoint:'http://x/1',keys:{p256dh:ecdh.getPublicKey('base64url'),auth:'AAAAAAAAAAAAAAAAAAAAAA'}}})).status,400,'only https push services');
    const sub=await(await api('push_subscribe',{subscription:{endpoint:'https://web.push.apple.com/abc',keys:{p256dh:ecdh.getPublicKey('base64url'),auth:'AAAAAAAAAAAAAAAAAAAAAA'}}})).json();
    assert.equal(sub.data.devices,1);
    const boot=await get('bootstrap');
    assert.deepEqual(boot.settings.push,{devices:1});
    assert.equal(boot.settings.reminders.on,true);
    assert.ok(!JSON.stringify(boot).includes('PRIVATE KEY'),'the private key stays on the server');
    const rem=await(await api('reminders',{on:true,morning:'06:45',evening:'25:00'})).json();
    assert.deepEqual([rem.data.morning,rem.data.evening],['06:45','21:00']);
    await api('push_off',{});
    assert.deepEqual((await get('bootstrap')).settings.push,{devices:0});
    await archiveAll([work,water,books]);
  });
  await t.test('prefs: the theme and the modules that are switched off follow the account',async()=>{
    const boot=await get('bootstrap');
    assert.ok(!('theme' in boot.settings)&&!('modules_off' in boot.settings),'nothing is stored until the person chooses');
    assert.equal((await api('prefs',{theme:'neon'})).status,400);
    assert.equal((await api('prefs',{modules_off:['hoje']})).status,400,'only real modules can be switched off');
    assert.equal((await api('prefs',{modules_off:'dinheiro'})).status,400);
    assert.deepEqual((await(await api('prefs',{theme:'suico'})).json()).data,{theme:'suico',modules_off:[]});
    assert.deepEqual((await(await api('prefs',{modules_off:['dinheiro','roupas','dinheiro']})).json()).data,{theme:'suico',modules_off:['dinheiro','roupas']},'each part is saved on its own');
    const after=(await get('bootstrap')).settings;
    assert.deepEqual([after.theme,after.modules_off],['suico',['dinheiro','roupas']]);
    await api('prefs',{theme:'padrao',modules_off:[]});
  });
  await t.test('fit: routines, sessions, measures, menu, water and the run plan',async()=>{
    const salva=async body=>{const r=await api('fit_save',body);return {status:r.status,body:await r.json()};};
    let fit=await get('fit');
    assert.deepEqual([fit.routines,fit.favorites,fit.targets,fit.run,fit.rest_s],[[],[],{protein_g:0,water_ml:0},null,90],'everything starts empty');
    // Fichas: cada uma ganha um id e mantém a ordem dos exercícios.
    assert.equal((await salva({routines:[{name:'',exercises:[]}]})).status,400);
    assert.equal((await salva({routines:[{name:'A',exercises:[{name:'Supino',sets:99,reps:10,kg:20}]}]})).status,400);
    fit=(await salva({routines:[{name:'Treino A',exercises:[{name:'Supino',sets:3,reps:10,kg:20},{name:'Tríceps corda',sets:3,reps:12,kg:17.5}]}],rest_s:75})).body.data;
    const ficha=fit.routines[0];
    assert.match(ficha.id,/^[a-f0-9]{12}$/);assert.deepEqual([ficha.exercises[1].kg,fit.rest_s],[17.5,75]);
    fit=(await salva({routines:[{...ficha,name:'Treino A, peito'}]})).body.data;
    assert.deepEqual([fit.routines[0].id,fit.routines[0].name,fit.rest_s],[ficha.id,'Treino A, peito',75],'an edit keeps the id, and parts not sent stay as they were');
    // Sessão: o que foi feito, série por série; a ficha serve de atalho, não de trava.
    assert.equal((await api('save',{kind:'session',title:'Treino A',day:'2026-12-21',details:{exercises:[]}})).status,400);
    assert.equal((await api('save',{kind:'session',title:'Treino A',day:'2026-12-21',details:{exercises:[{name:'Supino',sets:[{reps:0,kg:20}]}]}})).status,400);
    const sessao=(await(await api('save',{kind:'session',title:'Treino A',day:'2026-12-21',details:{routine:ficha.id,duration_min:48,exercises:[{name:'Supino',sets:[{reps:10,kg:20},{reps:8,kg:22.5}]}]}})).json()).data;
    assert.deepEqual([sessao.details.routine,sessao.details.duration_min,sessao.details.exercises[0].sets[1]],[ficha.id,48,{reps:8,kg:22.5}]);
    assert.ok(!(await get('score',undefined,{day:'2026-12-21'})).days.some(d=>d.items?.some(i=>i.id===sessao.id)),'a session is a log, not a commitment that scores');
    // Treino com distância e ficha; refeição com proteína.
    const corrida=(await(await api('save',{kind:'workout',title:'Longão',day:'2026-12-20',details:{activity:'corrida',duration_min:38,distance_m:6200,routine:''}})).json()).data;
    assert.equal(corrida.details.distance_m,6200);
    const mantido=(await(await api('save',{id:corrida.id,revision:corrida.revision,kind:'workout',title:'Longão',day:'2026-12-20',details:{activity:'corrida',duration_min:40}})).json()).data;
    assert.equal(mantido.details.distance_m,6200,'a form that does not show the distance keeps it');
    const prato=(await(await api('save',{kind:'meal',title:'Frango com arroz',day:'2026-12-21',details:{meal:'almoco',protein_g:40}})).json()).data;
    assert.equal(prato.details.protein_g,40);
    assert.equal((await api('save',{kind:'meal',title:'X',day:'2026-12-21',details:{meal:'almoco',protein_g:9000}})).status,400);
    // Medidas: peso e cintura, cada uma opcional, mas não as duas vazias.
    assert.equal((await api('save',{kind:'measure',title:'Medidas',day:'2026-12-19',details:{}})).status,400);
    assert.equal((await api('save',{kind:'measure',title:'Medidas',day:'2026-12-19',details:{weight_kg:5}})).status,400);
    const medida=(await(await api('save',{kind:'measure',title:'Medidas',day:'2026-12-19',details:{weight_kg:'72.4',waist_cm:84}})).json()).data;
    assert.deepEqual([medida.details.weight_kg,medida.details.waist_cm],[72.4,84]);
    const soCintura=(await(await api('save',{kind:'measure',title:'Medidas',day:'2026-12-20',details:{waist_cm:83.5}})).json()).data;
    assert.ok(!('weight_kg' in soCintura.details));
    // Favoritas, metas do dia e água.
    fit=(await salva({favorites:[{title:'Frango com arroz',meal:'almoco',protein_g:40},{title:'Pizza',meal:'jantar',junk:true}],targets:{protein_g:120,water_ml:2500}})).body.data;
    assert.deepEqual([fit.favorites.length,fit.favorites[1].junk,fit.favorites[1].protein_g,fit.targets.water_ml],[2,true,0,2500]);
    assert.equal((await salva({favorites:[{title:'X',meal:'ceia'}]})).status,400);
    fit=(await(await api('water',{day:'2026-12-21',ml:750})).json()).data;
    assert.equal(fit.water['2026-12-21'],750);
    fit=(await(await api('water',{day:'2026-12-21',ml:0})).json()).data;
    assert.ok(!('2026-12-21' in fit.water),'zero takes the day out');
    // Cardápio: almoço e jantar por dia; ingredientes ficam guardados por prato.
    const hoje=(await get('bootstrap')).today, amanha=new Date(Date.parse(hoje+'T12:00:00Z')+86400000).toISOString().slice(0,10);
    fit=(await salva({menu:{[hoje]:{almoco:'Frango com arroz',jantar:'Omelete'},[amanha]:{almoco:'Macarrão',jantar:''}},dishes:{'Frango com arroz':'frango, arroz, alho','Omelete':'ovos, queijo'}})).body.data;
    assert.deepEqual([fit.menu[hoje].jantar,fit.menu[amanha],fit.dishes['frango com arroz']],['Omelete',{almoco:'Macarrão'},'frango, arroz, alho']);
    fit=(await salva({menu:{[amanha]:{almoco:'',jantar:''}},dishes:{'Omelete':''}})).body.data;
    assert.ok(!(amanha in fit.menu)&&!('omelete' in fit.dishes),'an emptied day and an emptied dish go away');
    assert.equal(fit.menu[hoje].almoco,'Frango com arroz','days not sent are kept');
    assert.equal((await salva({menu:{'ontem':{almoco:'x'}}})).status,400);
    // Plano de corrida.
    assert.equal((await salva({run:{start:'2026-12-28',weeks:8,from_km:10,to_km:5}})).status,400);
    fit=(await salva({run:{start:'2026-12-28',weeks:8,from_km:3,to_km:10,per_week:3}})).body.data;
    assert.deepEqual(fit.run,{start:'2026-12-28',weeks:8,from_km:3,to_km:10,per_week:3});
    fit=(await salva({run:null})).body.data;
    assert.equal(fit.run,null);
    assert.equal((await get('bootstrap')).settings.fit.routines[0].name,'Treino A, peito','the screen gets it all with the first load');
    await archiveAll([sessao,mantido,prato,medida,soCintura]);
    await salva({routines:[],favorites:[],targets:{protein_g:0,water_ml:0},menu:{[hoje]:{almoco:'',jantar:''}},dishes:{'Frango com arroz':''}});
  });
  await t.test('wallet, rewards, memory, junk days and net worth',async()=>{
    assert.equal((await get('wallet')).season_start,'2026-12-29','the season starts with the fresh start');
    assert.equal((await api('season',{season_start:'2026-11-09'})).status,200);
    let habit=(await(await api('save',{kind:'habit',title:'Água',day:'2026-11-09',details:{recurrence:'daily',weight:'pesado'}})).json()).data;
    for(const day of ['2026-11-09','2026-11-10','2026-11-11','2026-11-12','2026-11-13','2026-11-14','2026-11-15'])habit=(await(await api('mark',{id:habit.id,revision:habit.revision,day,done:true})).json()).data;
    const score=await get('score&day=2026-11-15');
    let wallet=await get('wallet');
    assert.ok(wallet.earned>=score.earned,'everything earned since the season start counts');
    const hit=score.earned>=score.target;
    let pizza=(await(await api('save',{kind:'reward',title:'Pizza',day:'',details:{price:999999}})).json()).data;
    let res=await api('redeem',{id:pizza.id,revision:pizza.revision,day:'2026-11-15'});assert.equal(res.status,400);assert.match((await res.json()).error,/Faltam/);
    pizza=(await(await api('save',{id:pizza.id,revision:pizza.revision,kind:'reward',title:'Pizza',day:'',details:{price:50}})).json()).data;
    const at=(await(await api('redeem',{id:pizza.id,revision:pizza.revision,day:'2026-11-15'})).json()).data;
    assert.equal(at.reward.details.redeemed[0].price,50);
    assert.equal(at.wallet.spent,50);assert.equal(at.wallet.history[0].title,'Pizza');
    assert.equal(at.wallet.bonus>0,hit||at.wallet.weeks_hit>0,'a week at target earns the bonus');
    assert.equal((await api('save',{kind:'reward',title:'Grátis',day:'',details:{price:0}})).status,400);
    const fact=(await(await api('save',{kind:'memory',title:'Não come salada',day:'',details:{}})).json()).data;
    const brief=await get('brief&day=2026-11-15');
    assert.ok(brief.memory.some(m=>m.fact==='Não come salada'),'the brief carries what the assistant knows');
    assert.ok(brief.due.habit.some(h=>h.id===habit.id&&h.done),'and what is due today, ticked or not');
    assert.equal(typeof brief.wallet.balance,'number');
    let meal=(await(await api('save',{kind:'meal',title:'Hambúrguer',day:'2026-11-10',details:{meal:'jantar',junk:true}})).json()).data;
    assert.equal((await api('save',{kind:'meal',title:'X',day:'2026-11-10',details:{junk:'sim'}})).status,400);
    meal=(await(await api('save',{id:meal.id,revision:meal.revision,kind:'meal',title:'Hambúrguer duplo',day:'2026-11-10',details:{meal:'jantar'}})).json()).data;
    assert.equal(meal.details.junk,true,'editing without the flag keeps it');
    assert.deepEqual(await get('junk&from=2026-11-09&to=2026-11-15'),{'2026-11-10':['Hambúrguer duplo']});
    const snap=(await(await api('save',{kind:'snapshot',title:'Patrimônio',day:'2026-12-16',details:{accounts:[{name:'Nubank',type:'conta',amount_cents:320000},{name:'Caixinhas',type:'investimento',amount_cents:1200000},{name:'Mercado Pago',type:'conta',amount_cents:15000}]}})).json()).data;
    assert.equal((await api('save',{kind:'snapshot',title:'P',day:'2026-12-16',details:{accounts:[{name:'X',type:'cripto',amount_cents:1}]}})).status,400);
    const nw=await get('networth');
    assert.deepEqual([nw.latest.cash_cents,nw.latest.invested_cents,nw.latest.total_cents],[335000,1200000,1535000]);
    await api('season',{season_start:'2026-12-29'});
    await archiveAll([habit,pizza,fact,meal,snap]);
  });  await t.test('bonus points for coming back and for focus, the shopping list, the month in review and the panel',async()=>{
    const today=(await get('bootstrap')).today, d=n=>new Date(Date.parse(today+'T12:00:00Z')+n*864e5).toISOString().slice(0,10);
    const json=async res=>{assert.equal(res.status,200);return (await res.json()).data;};
    const todayPts=async()=>(await get('score')).today.earned;
    await json(await api('season',{stats_from:d(-10),season_start:d(-10)}));
    let h=await json(await api('save',{kind:'habit',title:'Ler dez páginas',day:d(-5),details:{recurrence:'daily',weight:'normal'}}));
    const pts0=await todayPts();
    // Ontem ficou sem fazer: hoje vale em dobro. Com ontem feito, volta ao normal.
    h=await json(await api('mark',{id:h.id,revision:h.revision,day:today,done:true}));
    assert.equal(await todayPts()-pts0,20,'coming back after a miss is worth double');
    h=await json(await api('mark',{id:h.id,revision:h.revision,day:d(-1),done:true}));
    assert.equal(await todayPts()-pts0,10,'and a kept run is worth the usual');
    // Antes do começo da contagem nada vale em dobro.
    await json(await api('season',{stats_from:today}));
    h=await json(await api('mark',{id:h.id,revision:h.revision,day:d(-1),done:false}));
    assert.equal(await todayPts()-pts0,10,'misses from before the start are not held against today');
    await json(await api('season',{stats_from:d(-10)}));
    assert.equal(await todayPts()-pts0,20);
    // Foco: 1 ponto a cada 5 minutos, até 10 por coisa no dia; a carteira recebe junto.
    let out=await json(await api('focus',{id:h.id,minutes:27}));
    assert.equal(out.record.details.focus[today],27);
    assert.equal(out.score.today.earned-pts0,25);
    const walletBefore=out.wallet.earned;
    out=await json(await api('focus',{id:h.id,minutes:40}));
    assert.equal(out.record.details.focus[today],67);
    assert.equal(out.score.today.earned-pts0,30,'the focus bonus stops at ten');
    assert.equal(out.wallet.earned-walletBefore,5);
    assert.ok(out.score.possible>=out.score.target,'bonus never raises what was possible');
    h=await json(await api('save',{id:h.id,revision:out.record.revision,kind:'habit',title:'Ler dez páginas',day:h.day,details:{recurrence:'daily',weight:'normal'}}));
    assert.equal(h.details.focus[today],67,'editing keeps the minutes');
    const nota=await json(await api('save',{kind:'note',title:'solta',details:{notes:'x'}}));
    assert.equal((await api('focus',{id:nota.id,minutes:10})).status,400);
    assert.equal((await api('focus',{id:h.id,minutes:0})).status,400);
    // Lista de compras
    let shop=await json(await api('shopping',{add:['arroz','Feijão','ARROZ','']}));
    assert.deepEqual(shop.items.map(x=>[x.text,x.done]),[['Arroz',false],['Feijão',false]]);
    shop=await json(await api('shopping',{toggle:shop.items[0].id}));
    assert.equal(shop.items[0].done,true);
    shop=await json(await api('shopping',{add:['arroz']}));
    assert.deepEqual(shop.items.map(x=>x.done),[false,false],'adding a bought item again puts it back on the list');
    assert.equal((await api('shopping',{from_menu:true,week_of:d(40)})).status,400,'no menu, nothing to pull');
    await json(await api('fit_save',{menu:{[today]:{almoco:'Frango grelhado',jantar:'Sopa'}},dishes:{'Frango grelhado':'frango, limão; arroz'}}));
    shop=await json(await api('shopping',{from_menu:true}));
    assert.deepEqual(shop.items.map(x=>x.text),['Arroz','Feijão','Frango','Limão']);
    assert.deepEqual(shop.missing,['Sopa']);
    shop=await json(await api('shopping',{check:['feijão','limão'],remove:['Frango']}));
    shop=await json(await api('shopping',{clear_done:true}));
    assert.deepEqual(shop.items.map(x=>x.text),['Arroz']);
    assert.deepEqual((await get('bootstrap')).settings.fit.shopping.map(x=>x.text),['Arroz']);
    // Retrospectiva do mês
    const month=await get('month&month='+today.slice(0,7));
    assert.ok(month.days>=1&&month.points.earned>=30);
    assert.ok(month.focus_minutes>=67);
    assert.ok(month.habits.some(x=>x.title==='Ler dez páginas'&&x.done>=1));
    assert.equal(month.clean_days+month.junk_days,month.days);
    assert.equal((await request(`${base}/api.php?action=month&month=2026-13`)).status,400);
    assert.equal((await get('month&month=2020-01')).days,0,'nothing is counted before the start');
    // Painel: ordem e blocos desligados seguem a conta.
    assert.deepEqual((await json(await api('prefs',{panel:{order:['mes','semana','mes'],off:['notas']}}))).panel,{order:['mes','semana'],off:['notas']});
    assert.deepEqual((await get('bootstrap')).settings.panel,{order:['mes','semana'],off:['notas']});
    assert.equal((await api('prefs',{panel:{order:['inventado']}})).status,400);
    await api('prefs',{panel:{order:[],off:[]}});
    await api('shopping',{clear_all:true});
    await api('fit_save',{menu:{[today]:{}},dishes:{'Frango grelhado':''}});
    await archiveAll([h,nota]);
    await json(await api('season',{stats_from:'2026-12-29',season_start:'2026-12-29'}));
  });
  await t.test('books with their PDF, the one-line journal, the minimal day, runs and the chat search',async()=>{
    const today=(await get('bootstrap')).today, d=n=>new Date(Date.parse(today+'T12:00:00Z')+n*864e5).toISOString().slice(0,10);
    const json=async res=>{assert.equal(res.status,200);return (await res.json()).data;};
    const token=csrf;
    await json(await api('season',{stats_from:d(-10),season_start:d(-10)}));

    // Livros: a estante, o PDF guardado fora do site e a página onde parou.
    let book=await json(await api('save',{kind:'book',title:'O Hobbit',day:'',details:{author:'Tolkien',pages:100}}));
    assert.deepEqual([book.details.status,book.details.page,book.day],['quero',0,''],'a new book waits on the shelf');
    const envia=(bytes,name,type,id=book.id,tk=token)=>{const form=new FormData();form.append('id',id);form.append('pdf',new Blob([bytes],{type}),name);return request(`${base}/books.php?action=upload`,{method:'POST',headers:{'X-CSRF-Token':tk},body:form});};
    const pdf=Buffer.from('%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n');
    assert.equal((await envia(pdf,'livro.pdf','application/pdf',book.id,'errado')).status,403,'the upload needs the form token');
    assert.equal((await envia(Buffer.from('<html><script>alert(1)</script></html>'),'livro.pdf','application/pdf')).status,400,'only a real PDF gets in');
    assert.equal((await envia(pdf,'livro.pdf','application/pdf','naoexiste')).status,404);
    book=await json(await envia(pdf,'O Hobbit.pdf','application/pdf'));
    assert.deepEqual(book.details.file,{name:'O Hobbit.pdf',size:pdf.length});
    let res=await request(`${base}/books.php?action=file&id=${book.id}`);
    assert.equal(res.status,200);assert.equal(res.headers.get('content-type'),'application/pdf');assert.equal(res.headers.get('x-content-type-options'),'nosniff');
    assert.ok(Buffer.from(await res.arrayBuffer()).equals(pdf),'the owner gets the file back, byte for byte');
    assert.equal((await fetch(`${base}/books.php?action=file&id=${book.id}`)).status,401,'and nobody else does');
    assert.ok((await json(await request(`${base}/books.php?action=info`))).max_bytes>0);
    // Editar o livro pelo formulário não perde o PDF nem as páginas lidas.
    book=await json(await api('save',{id:book.id,revision:book.revision,kind:'book',title:'O Hobbit',day:'',details:{author:'J. R. R. Tolkien',pages:100,status:'quero'}}));
    assert.equal(book.details.file.name,'O Hobbit.pdf');

    // Guardar a página soma no dia, abre o livro e marca o hábito de leitura escolhido.
    let ler=await json(await api('save',{kind:'habit',title:'Leitura',day:d(-3),details:{recurrence:'daily'}}));
    assert.equal((await api('prefs',{read_habit:book.id})).status,400,'the reading habit has to be a habit');
    assert.equal((await json(await api('prefs',{read_habit:ler.id}))).read_habit,ler.id);
    let meta=await json(await api('save',{kind:'goal',title:'Ler 6 livros',day:today,details:{scope:'ano',target:6,unit:'livros'}}));
    let p=await json(await api('book_progress',{id:book.id,page:40}));
    assert.deepEqual([p.read,p.finished,p.record.details.status,p.record.details.page,p.record.details.log[today],p.record.details.started],[40,false,'lendo',40,40,today]);
    assert.ok(p.score&&p.wallet,'the screen gets the new score with it');
    ler=(await get('bootstrap')).records.find(r=>r.id===ler.id);
    assert.ok(ler.details.completed_dates.includes(today),'logging pages ticks the reading habit');
    assert.equal((await api('book_progress',{id:book.id,page:50,day:d(1)})).status,400,'no reading in the future');
    p=await json(await api('book_progress',{id:book.id,page:400}));
    assert.deepEqual([p.read,p.finished,p.record.details.status,p.record.details.page,p.record.details.finished,p.record.details.log[today]],[60,true,'lido',100,today,100],'the last page closes the book');
    meta=(await get('bootstrap')).records.find(r=>r.id===meta.id);
    assert.equal(meta.details.count,1,'a goal counted in books moves by itself');
    let mes=await get(`month&month=${today.slice(0,7)}`);
    assert.deepEqual(mes.books,{finished:1,pages:100});
    book=await json(await request(`${base}/books.php?action=remove`,{method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':token},body:JSON.stringify({id:book.id})}));
    assert.equal(book.details.file,undefined);
    assert.equal((await request(`${base}/books.php?action=file&id=${book.id}`)).status,404,'a removed PDF is gone');
    await api('prefs',{read_habit:''});

    // Diário: uma linha e uma nota por dia; mandar só uma parte mantém a outra.
    let j=(await json(await api('journal',{text:'Dia puxado, mas corri',rating:4}))).record;
    assert.deepEqual([j.kind,j.day,j.title,j.details.rating],['journal',today,'Dia puxado, mas corri',4]);
    j=(await json(await api('journal',{rating:5}))).record;
    assert.deepEqual([j.title,j.details.rating],['Dia puxado, mas corri',5]);
    j=(await json(await api('journal',{text:'Outra frase'}))).record;
    assert.deepEqual([j.title,j.details.rating],['Outra frase',5]);
    await json(await api('journal',{day:d(-1),rating:2}));
    assert.equal((await get('bootstrap')).records.filter(r=>r.kind==='journal').length,2,'one entry a day');
    assert.equal((await api('journal',{day:d(1),text:'Amanhã'})).status,400);
    assert.equal((await api('journal',{day:d(-2)})).status,400,'an empty day is not an entry');
    mes=await get(`month&month=${today.slice(0,7)}`);
    if(d(-1).slice(0,7)===today.slice(0,7))assert.deepEqual(mes.journal,{count:2,rated:2,avg:3.5});
    assert.equal((await json(await api('journal',{day:d(-1),remove:true}))).record,null);
    assert.equal((await get('bootstrap')).records.filter(r=>r.kind==='journal').length,1);

    // Linha do tempo: o dia pode ser um marco e ter uma foto, guardada atrás da sessão.
    j=(await json(await api('journal',{milestone:'Primeiros 5 km'}))).record;
    assert.deepEqual([j.title,j.details.rating,j.details.milestone],['Outra frase',5,'Primeiros 5 km'],'a milestone keeps the line and the rating');
    const pixel=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==','base64');
    const fotoDoDia=(day,bytes=pixel,tipo='image/png',tk=token)=>{const f=new FormData();f.append('foto',new Blob([bytes],{type:tipo}),'dia.png');f.append('day',day);return request(`${base}/day.php?action=upload`,{method:'POST',headers:{'X-CSRF-Token':tk},body:f});};
    assert.equal((await fotoDoDia(today,pixel,'image/png','errado')).status,403);
    assert.equal((await fotoDoDia(today,Buffer.from('texto'),'text/plain')).status,400,'only real images');
    assert.equal((await fotoDoDia(d(1))).status,400,'no photo for a day that has not come');
    j=(await json(await fotoDoDia(today))).record;
    assert.ok(j.details.photo,'the photo is on the day');
    assert.deepEqual([j.title,j.details.milestone],['Outra frase','Primeiros 5 km'],'and nothing else changed');
    let shot=await request(`${base}/day.php?action=file&day=${today}&size=thumb`);
    assert.equal(shot.status,200); assert.ok(shot.headers.get('content-type').startsWith('image/')); assert.ok((await shot.arrayBuffer()).byteLength>0);
    assert.equal((await fetch(`${base}/day.php?action=file&day=${today}`)).status,401,'only to whoever is signed in');
    j=(await json(await api('journal',{text:'Frase nova'}))).record;
    assert.ok(j.details.photo,'saving the line keeps the photo');
    // Um dia só com a foto existe; tirar a foto apaga esse dia.
    j=(await json(await fotoDoDia(d(-3)))).record;
    assert.deepEqual([j.day,j.title],[d(-3),'-']);
    const unphoto=day=>request(`${base}/day.php?action=delete`,{method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':token},body:JSON.stringify({day})});
    assert.equal((await json(await unphoto(d(-3)))).record,null);
    assert.equal((await request(`${base}/day.php?action=file&day=${d(-3)}`)).status,404);
    j=(await json(await unphoto(today))).record;
    assert.deepEqual([j.details.photo,j.details.milestone],[undefined,'Primeiros 5 km'],'the day stays without the photo');
    assert.equal((await request(`${base}/day.php?action=file&day=${today}`)).status,404);
    assert.equal((await get('bootstrap')).records.filter(r=>r.kind==='journal').length,1);

    // Dia mínimo: só os essenciais continuam valendo hoje; o resto ganha folga e volta ao desfazer.
    let agua=await json(await api('save',{kind:'habit',title:'Água mínima',day:d(-3),details:{recurrence:'daily'}}));
    let alongar=await json(await api('save',{kind:'habit',title:'Alongar',day:d(-3),details:{recurrence:'daily',weight:'pesado'}}));
    const avulsa=await json(await api('save',{kind:'task',title:'Avulsa',day:today,details:{}}));
    const antes=(await get('score')).today;
    assert.equal((await api('minimal',{on:true})).status,400,'essentials come first');
    assert.equal((await api('minimal',{ids:[avulsa.id]})).status,400,'an essential is something that repeats');
    assert.equal((await api('minimal',{ids:[agua.id,alongar.id,ler.id,avulsa.id]})).status,400,'three at most');
    let m=await json(await api('minimal',{ids:[agua.id]}));
    assert.deepEqual([m.ids,m.today,m.week_used,m.week_max],[[agua.id],false,0,2]);
    assert.equal((await api('minimal',{on:true,day:d(-1)})).status,400,'only for today');
    m=await json(await api('minimal',{on:true}));
    assert.deepEqual([m.today,m.week_used],[true,1]);
    let boot=await get('bootstrap');
    assert.equal(boot.records.find(r=>r.id===alongar.id).details.moves[today],'','what is not essential rests today');
    assert.equal(boot.records.find(r=>r.id===agua.id).details.moves,undefined,'the essential stays');
    assert.equal(boot.records.find(r=>r.id===ler.id).details.moves,undefined,'and so does what was already done');
    assert.deepEqual(boot.settings.minimal.days,[today]);
    assert.ok((await get('score')).today.possible<=antes.possible-20,'the day asks for less');
    assert.equal((await get('score')).today.earned,antes.earned,'and keeps what was earned');
    assert.equal((await get('brief')).minimal_day,true);
    m=await json(await api('minimal',{on:true}));
    assert.equal(m.week_used,1,'asking twice does not spend two');
    m=await json(await api('minimal',{on:false}));
    assert.deepEqual([m.today,m.week_used],[false,0]);
    boot=await get('bootstrap');
    assert.equal(boot.records.find(r=>r.id===alongar.id).details.moves,undefined);
    assert.equal(boot.records.find(r=>r.id===alongar.id).details.minimal_days,undefined);
    assert.equal((await get('score')).today.possible,antes.possible,'undoing brings the day back');
    await json(await api('minimal',{ids:[]}));

    // Corrida feita: distância e tempo exato, já concluída.
    const run=await json(await api('run_log',{km:5.2,seconds:1710}));
    assert.deepEqual([run.kind,run.day,run.status,run.details.activity,run.details.distance_m,run.details.duration_s,run.details.duration_min],['workout',today,'done','corrida',5200,1710,29]);
    assert.equal((await api('run_log',{km:5,seconds:1500,day:d(1)})).status,400);
    assert.equal((await api('run_log',{km:0})).status,400);

    assert.ok(Array.isArray(await get('chat_search&q=zzzz')),'the search box also looks through the conversations');

    boot=await get('bootstrap');
    await archiveAll(boot.records.filter(r=>['book','journal'].includes(r.kind)||[ler.id,meta.id,agua.id,alongar.id,avulsa.id,run.id].includes(r.id)));
    await json(await api('season',{stats_from:'2026-12-29',season_start:'2026-12-29'}));
  });
  await t.test('tasks every N days, habits that tick themselves and the wish list',async()=>{
    const today=(await get('bootstrap')).today, d=n=>new Date(Date.parse(today+'T12:00:00Z')+n*864e5).toISOString().slice(0,10);
    const json=async res=>{assert.equal(res.status,200);return (await res.json()).data;};
    const fresh=async id=>(await get('bootstrap')).records.find(r=>r.id===id);
    // Cai neste dia? Dar folga só funciona num dia em que a coisa cai; desfaz em seguida.
    const cai=async(id,day)=>{const r=await fresh(id);const res=await api('reschedule',{id,revision:r.revision,from:day,to:''});if(res.status!==200)return false;const now=await fresh(id);await json(await api('reschedule',{id,revision:now.revision,from:day,undo:true}));return true;};

    // A cada 4 dias: conta desde a última vez feita.
    let barba=await json(await api('save',{kind:'task',title:'Barba',day:today,details:{recurrence:'interval',interval_days:4}}));
    assert.deepEqual([barba.details.recurrence,barba.details.interval_days],['interval',4]);
    assert.equal((await api('save',{kind:'task',title:'Errada',day:today,details:{recurrence:'interval',interval_days:0}})).status,400);
    assert.equal(await cai(barba.id,today),true,'a new one starts on its first day');
    assert.equal(await cai(barba.id,d(1)),false);
    assert.equal(await cai(barba.id,d(4)),true,'and is projected every 4 days from there');
    barba=await fresh(barba.id);
    barba=await json(await api('mark',{id:barba.id,revision:barba.revision,day:today,done:true}));
    assert.equal(await cai(barba.id,d(3)),false);
    assert.equal(await cai(barba.id,d(4)),true,'done today, the next one is in 4 days');
    assert.equal(await cai(barba.id,d(8)),true);
    // Atrasada: fica para hoje, e os dias que passaram não viram falta.
    const velha=await json(await api('save',{kind:'task',title:'Limpar cozinha',day:d(-10),details:{recurrence:'interval',interval_days:7}}));
    assert.equal(await cai(velha.id,today),true,'an overdue one is due today');
    assert.equal(await cai(velha.id,d(-3)),false,'days gone by do not pile up');
    assert.equal(await cai(velha.id,d(7)),true);
    assert.equal(await cai(velha.id,d(4)),false);

    // Hábitos que se marcam sozinhos.
    assert.equal((await api('save',{kind:'habit',title:'X',day:'',details:{recurrence:'daily',auto:'magia'}})).status,400);
    await json(await api('fit_save',{targets:{protein_g:0,water_ml:2000}}));
    const agua=await json(await api('save',{kind:'habit',title:'Tomar 2L',day:'',details:{recurrence:'daily',auto:'agua'}}));
    const mexer=await json(await api('save',{kind:'habit',title:'Exercícios',day:'',details:{recurrence:'daily',auto:'treino'}}));
    const limpo=await json(await api('save',{kind:'habit',title:'Zero delivery',day:'',details:{recurrence:'daily',auto:'sem_besteira'}}));
    assert.equal(agua.details.auto,'agua');
    await json(await api('water',{day:today,ml:1000}));
    assert.equal((await fresh(agua.id)).details.completed_dates.includes(today),false,'half the water is not the goal');
    await json(await api('water',{day:today,ml:2000}));
    assert.equal((await fresh(agua.id)).details.completed_dates.includes(today),true,'the water goal ticks the habit');
    assert.equal((await fresh(mexer.id)).details.completed_dates.includes(today),false);
    const corrida=await json(await api('run_log',{km:3,seconds:1200}));
    assert.equal((await fresh(mexer.id)).details.completed_dates.includes(today),true,'a run today ticks the exercise habit');
    assert.deepEqual((await fresh(limpo.id)).details.completed_dates,[],'no meal logged: nothing to conclude');
    const almoco=await json(await api('save',{kind:'meal',title:'Arroz e frango',day:d(-1),details:{meal:'almoco'}}));
    assert.deepEqual((await fresh(limpo.id)).details.completed_dates,[d(-1)],'a closed day with meals and no junk ticks it; today stays open');
    // "Não fiz" é respeitado: o automático não passa por cima.
    let l=await fresh(agua.id);
    l=await json(await api('mark',{id:l.id,revision:l.revision,day:today,missed:true}));
    await get('bootstrap');
    assert.equal((await fresh(agua.id)).details.completed_dates.includes(today),false,'a day marked as not done stays that way');

    // Desejos.
    assert.equal((await api('save',{kind:'wish',title:'Fone',day:'',details:{url:'javascript:alert(1)'}})).status,400);
    let fone=await json(await api('save',{kind:'wish',title:'Fone',day:'',details:{price_cents:30000,saved_cents:5000,url:'https://example.com/fone'}}));
    assert.deepEqual([fone.day,fone.details.price_cents,fone.details.saved_cents,fone.status],['',30000,5000,'open']);
    fone=await json(await api('mark',{id:fone.id,revision:fone.revision,day:today,done:true}));
    assert.deepEqual([fone.status,fone.details.completed_at],['done',today]);
    fone=await json(await api('save',{id:fone.id,revision:fone.revision,kind:'wish',title:'Fone novo',day:'',details:{price_cents:35000}}));
    assert.deepEqual([fone.details.saved_cents,fone.details.url,fone.details.completed_at],[5000,'https://example.com/fone',today],'editing keeps what the form did not send');

    await json(await api('water',{day:today,ml:0}));
    await json(await api('fit_save',{targets:{protein_g:0,water_ml:0}}));
    await archiveAll([barba,velha,agua,mexer,limpo,corrida,almoco,fone]);
  });
  await t.test('the game layer: a 60-day challenge counts kept days, goals have milestones and a pace',async()=>{
    let water=(await(await api('save',{kind:'habit',title:'Água 2L',day:'2026-11-01',details:{recurrence:'daily',area:'corpo'}})).json()).data;
    let read=(await(await api('save',{kind:'habit',title:'Ler',day:'2026-11-01',details:{recurrence:'daily',area:'mente'}})).json()).data;
    assert.equal((await api('save',{kind:'habit',title:'X',day:'',details:{area:'lua'}})).status,400);
    for(const day of ['2026-11-10','2026-11-11','2026-11-12'])water=(await(await api('mark',{id:water.id,revision:water.revision,day,done:true})).json()).data;
    for(const day of ['2026-11-10','2026-11-12'])read=(await(await api('mark',{id:read.id,revision:read.revision,day,done:true})).json()).data;
    assert.equal((await api('challenge',{start:'2026-11-10',days:60,habit_ids:['nope']})).status,400);
    assert.equal((await api('challenge',{start:'2026-11-10',days:60,habit_ids:[water.id,read.id]})).status,200);
    let goal=(await(await api('save',{kind:'goal',title:'Correr 10 km',day:'2026-12-31',details:{milestones:[{title:'5 km',day:'2026-11-30',done:true},{title:'7 km',day:'2026-12-15'},{title:'10 km',day:'2026-12-31'}],habit_ids:[water.id]}})).json()).data;
    assert.equal(goal.details.milestones[1].done,false);
    goal=(await(await api('save',{id:goal.id,revision:goal.revision,kind:'goal',title:'Correr 10 km!',day:'2026-12-31',details:{}})).json()).data;
    assert.equal(goal.details.milestones.length,3,'editing in the form keeps the milestones');
    assert.equal((await get('bootstrap')).settings.stats_from,'2026-12-29','summaries start with the fresh start');
    assert.equal((await get('game&day=2026-11-12')).map.every(d=>d.ratio===null)&&(await get('game&day=2026-11-12')).areas.length,0,'nothing before the start weighs on the summaries');
    assert.equal((await(await api('season',{stats_from:'2026-01-01'})).json()).data.stats_from,'2026-01-01');
    const g=await get('game&day=2026-11-12');
    assert.equal(g.from,'2026-01-01');
    assert.equal(g.challenge.kept,2,'kept days, not a streak: the 11th missed reading and broke nothing');
    assert.deepEqual(g.challenge.grid.slice(0,4).map(x=>x.ratio),[1,0.5,1,null]);
    assert.equal(g.challenge.end,'2027-01-08');
    assert.equal(g.map.length,60);assert.equal(g.map.at(-1).day,'2026-11-12');
    assert.deepEqual(g.habits.find(h=>h.id===read.id).days.slice(-3),[1,0,1]);
    assert.ok(g.areas.some(a=>a.area==='mente'&&a.ratio!==null));
    assert.equal(g.week_pattern.length,7);
    const mine=g.goals.find(x=>x.id===goal.id);
    assert.deepEqual([mine.current,mine.milestones_done,mine.days_left,mine.linked[0].id],[1,1,49,water.id]);
    assert.ok(['adiantado','no_caminho','atrasado'].includes(mine.status));
    assert.equal(typeof g.junk.clean_streak,'number');
    await archiveAll([water,read,goal]);
  });
  await t.test('the in-app chat talks to Claude with the hub tools and remembers the day',async()=>{
    const modern=Number(spawnSync(php,['-r','echo PHP_VERSION_ID;'],{encoding:'utf8'}).stdout)>=80100;
    let res=await api('chat_send',{text:'Oi'});
    if(!modern){assert.equal(res.status,503,'on an old PHP the chat says what to upgrade');return;}
    assert.equal(res.status,409);assert.match((await res.json()).error,/chave da API/);
    assert.equal((await api('assistant',{api_key:'not-a-key'})).status,400);
    const key='sk-ant-test-'+'x'.repeat(30);
    assert.match((await(await api('assistant',{api_key:'sk-ant-bad-'+'x'.repeat(30)})).json()).error,/recusou/);
    assert.match((await(await api('assistant',{api_key:'minha chave'})).json()).error,/Não encontrei/);
    // Colado com espaço, quebra de linha, aspas e caractere invisível: a chave é achada e limpa.
    assert.equal((await api('assistant',{api_key:` "${key.slice(0,15)}​${key.slice(15)}"\n`})).status,200);
    let boot=await(await api('bootstrap')).text();
    assert.ok(!boot.includes(key),'the key never comes back to the browser');
    assert.equal(JSON.parse(boot).data.settings.assistant.configurado,true);
    assert.ok(!(await(await api('export')).text()).includes(key),'nor leaves inside a backup file');
    res=await api('chat_send',{text:'Lembra que eu não como salada'});
    const out=(await res.json()).data;
    assert.equal(out.reply,'Anotado! Não vou mais sugerir salada.');
    assert.deepEqual(out.changed,['salvar_registro']);
    assert.deepEqual([out.usage.calls,out.usage.input,out.usage.cache_read],[2,2000,1800]);
    const memory=(await get('list')).filter(r=>r.kind==='memory');
    assert.ok(memory.some(m=>m.title==='Não come salada'),'the tool really ran against the hub');
    const [one,two]=fakeCalls.slice(-2);
    assert.equal(one.headers.authorization,`Bearer ${key}`,'the key stored in Ajustes is the one sent');
    assert.match(one.headers['anthropic-beta'],/server-side-fallback-2026-07-01/);
    assert.deepEqual([one.body.model,one.body.fallbacks,one.body.thinking.type,one.body.output_config.effort,one.body.cache_control.type],['claude-opus-5-5','default','adaptive','medium','ephemeral']);
    assert.match(one.body.system[1].text,/Resumo do dia/);
    assert.ok(one.body.tools.some(x=>x.name==='mudar_dia')&&!one.body.tools.some(x=>x.name==='consultar_painel'));
    const lastUser=two.body.messages.at(-1),lastAssistant=two.body.messages.at(-2);
    assert.equal(lastUser.content[0].tool_use_id,'tu_1');
    assert.equal(lastAssistant.content[0].signature,'sig-1','thinking goes back untouched');
    const history=await get('chat_history');
    assert.deepEqual(history.slice(-2).map(m=>m.role),['user','assistant']);
    // A second message the same day replays the day so far, append-only.
    await api('chat_send',{text:'E hoje?'});
    const third=fakeCalls.at(-2);
    assert.equal(third.body.system[1].text,one.body.system[1].text,'the day context is written once and stays the same');
    assert.equal(third.body.messages[0].content[0].text,'Lembra que eu não como salada');
    const usage=await get('chat_usage');assert.equal(usage.at(-1).turns,2);
    assert.equal((await api('assistant',{chat_only:true})).status,200);
    assert.equal((await get('bootstrap')).settings.assistant.chat_only,true);
    // Foto do prato: a imagem vai ao Claude e volta um palpite; nada é salvo sem a pessoa confirmar.
    const pixel='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
    assert.equal((await api('meal_photo',{image:Buffer.from('nao sou imagem').toString('base64')})).status,400,'only real images go out');
    const antes=(await get('list')).filter(r=>r.kind==='meal').length;
    assert.deepEqual((await(await api('meal_photo',{image:pixel})).json()).data,{title:'Frango grelhado com arroz',protein_g:42,junk:false});
    const foto=photoCalls.at(-1);
    assert.deepEqual([foto.model,foto.fallbacks,foto.output_config.effort,foto.messages[0].content[0].source.media_type],['claude-opus-5-5','default','low','image/png']);
    assert.equal((await get('list')).filter(r=>r.kind==='meal').length,antes,'the guess is not a record until the person saves it');
    res=await api('meal_photo',{image:pixel});
    assert.equal(res.status,422);assert.match((await res.json()).error,/Não reconheci comida/);
    // Foto na conversa: vai junto da mensagem, o assistente vê e guarda com as ferramentas do chat.
    const comFotos=(text,files,token=csrf)=>{const form=new FormData();form.append('text',text);for(const [bytes,tipo] of files)form.append('fotos[]',new Blob([bytes],{type:tipo}),'foto');return request(`${base}/api.php?action=chat_send`,{method:'POST',headers:{'X-CSRF-Token':token},body:form});};
    const png=Buffer.from(pixel,'base64');
    assert.equal((await comFotos('oi',[[png,'image/png']],'errado')).status,403,'photos need the form token too');
    assert.equal((await comFotos('',[[Buffer.from('nao sou imagem'),'text/plain']])).status,400,'only real images');
    assert.equal((await comFotos('',Array(7).fill([png,'image/png']))).status,400,'at most six a message');
    assert.equal((await comFotos('',[])).status,400,'nothing typed and nothing attached is not a message');
    res=await comFotos('Guarda esse tênis',[[png,'image/png']]);
    const sent=(await res.json()).data;
    assert.equal(sent.reply,'Guardei o tênis.');
    assert.deepEqual(sent.changed,['salvar_peca','preferencias','registrar_agua'],'a pure look-up is not reported as a change');
    assert.equal(sent.photos.length,1);
    const [asked1,asked2]=photoChat.slice(-2);
    const seen=asked1.messages.at(-1).content;
    assert.deepEqual(seen.map(b=>b.type),['text','image','text']);
    assert.ok(seen[0].text.includes(sent.photos[0]),'the photo arrives with its code');
    assert.match(seen[1].source.media_type,/^image\/(jpeg|png)$/);
    assert.equal(seen[2].text,'Guarda esse tênis');
    assert.ok(['salvar_look','usar_roupa','fotos_de_evolucao','ajustar_fit','registrar_medida','modo_ferias','orcamento'].every(n=>asked1.tools.some(x=>x.name===n)),'the chat carries the tools the screens have');
    const closetBack=JSON.parse(asked2.messages.at(-1).content.find(b=>b.tool_use_id==='tu_foto_4').content);
    assert.ok(closetBack.pieces.some(p=>p.name==='Tênis branco'),'and reads the wardrobe back');
    let guarda=(await(await request(`${base}/closet.php?action=list`)).json()).data.pieces;
    const tenisChat=guarda.find(p=>p.name==='Tênis branco');
    assert.equal(tenisChat.category,'tenis','the piece was really saved from the attached photo');
    assert.equal((await request(`${base}/closet.php?action=file&id=${tenisChat.id}`)).status,200);
    boot=await get('bootstrap');
    assert.equal(boot.settings.theme,'bento','the theme changed by asking');
    assert.equal(boot.settings.fit.water[boot.today],250);
    const falas=await get('chat_history');
    assert.deepEqual(falas.filter(m=>m.role==='user').at(-1).photos,sent.photos,'the conversation shows the photo again');
    res=await request(`${base}/api.php?action=chat_file&id=${sent.photos[0]}`);
    assert.equal(res.status,200);assert.match(res.headers.get('content-type'),/^image\//);
    assert.equal((await fetch(`${base}/api.php?action=chat_file&id=${sent.photos[0]}`)).status,401,'attachments are as private as the rest');
    assert.equal((await request(`${base}/api.php?action=chat_file&id=000000000000`)).status,404);
    // Só a foto sem texto também vale, e a conversa do dia continua inteira.
    assert.equal((await comFotos('',[[png,'image/png']])).status,200);
    assert.equal(photoChat.at(-2).messages.filter(m=>Array.isArray(m.content)&&m.content.some(b=>b.type==='image')).length,2);
    // Cada ferramenta que só o chat tem, rodada de verdade contra o app.
    const rode=async calls=>{const r=await(await api('chat_send',{text:'RODE '+JSON.stringify(calls)})).json();return {changed:r.data.changed,out:JSON.parse(r.data.reply).map(x=>x.error?{error:x.out}:JSON.parse(x.out))};};
    const codigo=sent.photos[0];
    let r1=await rode([['guarda_roupa',{}],['consultar_fit',{}],['preferencias',{}],['orcamento',{}],['fotos_de_evolucao',{acao:'listar'}]]);
    assert.deepEqual(r1.changed,[],'looking is not changing');
    const P=r1.out[0].pieces[0].id;
    r1=await rode([
      ['salvar_peca',{id:P,name:'Tênis de corrida'}],
      ['salvar_look',{name:'Corrida',pieces:[P],foto:codigo}],
      ['usar_roupa',{peca_id:P,day:'2026-10-10'}],
      ['fotos_de_evolucao',{acao:'guardar',foto:codigo,day:'2026-10-10'}],
      ['registrar_medida',{weight_kg:80.5,day:'2026-10-10'}],
      ['registrar_sessao',{title:'Peito',day:'2026-10-10',duration_min:30,exercises:[{name:'Flexão',sets:[{reps:12,kg:0},{reps:10,kg:0}]}]}],
      ['ajustar_fit',{targets:{protein_g:150,water_ml:2500},routines:[{name:'Ficha A',exercises:[{name:'Flexão',sets:3,reps:12}]}]}],
      ['registrar_agua',{ml:500,day:'2026-10-10'}],['registrar_agua',{ml:300,day:'2026-10-10'}],
      ['orcamento',{set:[{category:'Lazer',amount_cents:30000}]}],
      ['preferencias',{modules_off:['dinheiro'],categories:['Casa','Lazer']}],
      ['modo_ferias',{on:true,from:'2027-02-01',to:'2027-02-05',kinds:['habitos']}],
      ['apagar_roupa',{}],['salvar_peca',{name:'sem foto'}],['salvar_peca',{foto:'000000000000'}],['salvar_look',{name:'vazio'}],
    ]);
    assert.deepEqual(r1.out.slice(0,12).filter(x=>x.error),[],'every chat tool does its job');
    assert.ok(r1.out.slice(12).every(x=>x.error),'and says what is missing instead of guessing');
    assert.match(r1.out[13].error,/mandar a foto/);
    assert.equal(r1.out[8].total_ml,800,'water adds up');
    const lookId=r1.out[1].saved;
    let estado=(await(await request(`${base}/closet.php?action=list`)).json()).data;
    assert.deepEqual([estado.pieces.find(p=>p.id===P).name,estado.pieces.find(p=>p.id===P).wears],['Tênis de corrida',1]);
    assert.ok(estado.looks.find(l=>l.id===lookId).photo,'the look keeps the attached photo');
    assert.equal((await request(`${base}/closet.php?action=file&look=${lookId}`)).status,200);
    let evolucao=(await(await request(`${base}/photos.php?action=list`)).json()).data;
    assert.ok(evolucao.some(f=>f.day==='2026-10-10'),'the progress photo is where the screen looks for it');
    boot=await get('bootstrap');
    assert.deepEqual([boot.settings.fit.targets.protein_g,boot.settings.fit.routines[0].name,boot.settings.budgets.Lazer,boot.settings.modules_off,boot.settings.categories,boot.settings.vacation.from],[150,'Ficha A',30000,['dinheiro'],['Casa','Lazer'],'2027-02-01']);
    r1=await rode([['livros',{acao:'salvar',title:'Duna',author:'Herbert',pages:50}],['livros',{acao:'listar'}],['diario',{acao:'registrar',text:'Li um pouco',rating:4}],['diario',{acao:'listar'}],['dia_minimo',{}],['registrar_corrida',{km:3,seconds:1200}]]);
    { const w=await rode([['desejos',{acao:'salvar',title:'Mochila',price_cents:20000}],['desejos',{acao:'listar'}]]); assert.equal(w.out[0].wish.price_cents,20000); assert.ok(w.out[1].wishes.some(x=>x.title==='Mochila'&&!x.bought)); const c=await rode([['desejos',{acao:'comprado',id:w.out[0].wish.id}]]); assert.equal(c.out[0].wish.bought,true); }
    assert.deepEqual([r1.out[0].book.title,r1.out[0].book.status,r1.out[0].book.has_pdf],['Duna','quero',false]);
    assert.ok(r1.out[1].books.some(b=>b.title==='Duna'));
    assert.deepEqual([r1.out[2].text,r1.out[2].rating],['Li um pouco',4]);
    assert.equal(r1.out[3].entries[0].text,'Li um pouco');
    { const m=await rode([['diario',{acao:'registrar',milestone:'Terminei Duna'}],['diario',{acao:'listar'}],['diario',{acao:'registrar',milestone:''}]]); assert.deepEqual([m.out[0].text,m.out[0].milestone,m.out[0].has_photo],['Li um pouco','Terminei Duna',false]); assert.equal(m.out[1].entries[0].milestone,'Terminei Duna'); assert.deepEqual([m.out[2].text,m.out[2].milestone],['Li um pouco',''],'an empty milestone takes it off'); }
    assert.deepEqual([r1.out[4].today,r1.out[4].week_max],[false,2]);
    assert.deepEqual([r1.out[5].km,r1.out[5].seconds],[3,1200]);
    r1=await rode([['livros',{acao:'progresso',id:r1.out[0].book.id,page:50}],['diario',{acao:'registrar',day:r1.out[2].day,rating:0,text:''}]]);
    assert.deepEqual([r1.out[0].pages_read,r1.out[0].finished,r1.out[0].book.status],[50,true,'lido']);
    assert.ok(r1.out[1].error,'an empty journal entry is refused');
    r1=await rode([['lista_de_compras',{add:['Café','Leite']}],['lista_de_compras',{check:['café']}],['lista_de_compras',{}],['retrospectiva_do_mes',{month:'2026-10'}]]);
    assert.deepEqual(r1.out[2].items.map(x=>[x.text,x.done]),[['Café',true],['Leite',false]]);
    assert.equal(r1.out[3].month,'2026-10');
    assert.deepEqual(r1.changed,['lista_de_compras'],'reading the list or a month changes nothing');
    await api('shopping',{clear_all:true});
    r1=await rode([['consultar_fit',{}]]);
    assert.equal(r1.out[0].measures.at(-1).weight_kg,80.5);
    assert.equal(r1.out[0].sessions.at(-1).exercises[0].sets.length,2);
    r1=await rode([['modo_ferias',{on:false}],['orcamento',{set:[{category:'Lazer',amount_cents:0}]}],['preferencias',{modules_off:[]}],['ajustar_fit',{routines:[],targets:{protein_g:0,water_ml:0}}],['registrar_agua',{ml:0,modo:'total',day:'2026-10-10'}],['fotos_de_evolucao',{acao:'apagar',id:evolucao.find(f=>f.day==='2026-10-10').id}],['apagar_roupa',{look_id:lookId}]]);
    assert.deepEqual(r1.out.filter(x=>x.error),[]);
    estado=(await(await request(`${base}/closet.php?action=list`)).json()).data;
    assert.equal(estado.looks.length,0);
    assert.equal((await request(`${base}/closet.php?action=file&look=${lookId}`)).status,404);
    await archiveAll((await get('list')).filter(r=>['measure','session'].includes(r.kind)));
    guarda=estado.pieces;
    for(const p of guarda.filter(p=>p.name.startsWith('Tênis')))await request(`${base}/closet.php?action=delete`,{method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':csrf},body:JSON.stringify({id:p.id})});
    await api('prefs',{theme:'padrao'});
    await api('water',{day:boot.today,ml:0});
    await api('assistant',{api_key:'',chat_only:false});
    await archiveAll((await get('list')).filter(r=>r.kind==='memory'));
  });  await t.test('web installer is key-protected, one-time, and leaves nothing behind on failure',async()=>{
    const temp2=await mkdtemp(path.join(tmpdir(),'controlevida-install-'));
    const l2=createServer();await new Promise(resolve=>l2.listen(0,'127.0.0.1',resolve));const port2=l2.address().port;await new Promise(resolve=>l2.close(resolve));
    const base2=`http://127.0.0.1:${port2}/controlevida`,config2=path.join(temp2,'config.php'),key='test-install-key';
    const env2={...process.env,CV_CONFIG:config2,CV_DATA_DIR:path.join(temp2,'data'),CV_INSTALL_KEY_SHA256:createHash('sha256').update(key).digest('hex'),CV_INSTALL_DSN:'sqlite:'+path.join(temp2,'install.sqlite')};
    const server2=spawn(php,['-S',`127.0.0.1:${port2}`,'-t','..','scripts/router.php'],{env:env2,stdio:['ignore','ignore','pipe'],windowsHide:true});
    let log2='';server2.stderr.on('data',d=>log2+=d);
    try{
      let up=false;for(let i=0;i<60;i++){try{const r=await fetch(base2+'/install.php');if(r.ok){up=true;break;}}catch{}await new Promise(r=>setTimeout(r,100));}
      assert.ok(up,log2);
      let r=await fetch(base2+'/',{redirect:'manual'});assert.equal(r.status,302);assert.equal(r.headers.get('location'),'/controlevida/install.php');
      assert.equal((await fetch(base2+'/api.php?action=session')).status,503,'nothing answers before setup');
      const form={install_key:key,host:'localhost',database:'testdb',db_user:'tester',db_password:'',name:'Tester',email:'Owner@Example.com',password:'correct horse 42',password_confirm:'correct horse 42',import:'1'};
      const submit=fields=>fetch(base2+'/install.php',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(fields)});
      const missing=file=>readFile(file).then(()=>false,()=>true);
      r=await submit({...form,install_key:'guess'});assert.equal(r.status,403);assert.ok(await missing(config2));
      r=await submit({...form,password_confirm:'different'});assert.equal(r.status,400);assert.ok(await missing(config2));
      r=await submit({...form,password:'short',password_confirm:'short'});assert.equal(r.status,400);assert.ok(await missing(config2),'a rejected account leaves no configuration');
      r=await submit(form);assert.equal(r.status,200);
      const page=await r.text();assert.match(page,/Tudo pronto/);assert.match(page,/owner@example\.com/);assert.match(page,/Nenhum dado do app anterior/);
      assert.doesNotMatch(await readFile(config2,'utf8'),/correct horse/,'the account password never reaches the config file');
      assert.equal((await fetch(base2+'/install.php')).status,404);assert.equal((await submit(form)).status,404);
      const s=await fetch(base2+'/api.php?action=session');const jar=s.headers.get('set-cookie').split(';')[0];const token=(await s.json()).data.csrf;
      r=await fetch(base2+'/api.php?action=login',{method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':token,Cookie:jar},body:JSON.stringify({email:'owner@example.com',password:'correct horse 42'})});assert.equal(r.status,200);
      assert.doesNotMatch(log2,/Fatal error|Warning|Parse error/);
    }finally{server2.kill();await new Promise(resolve=>server2.once('exit',resolve));await rm(temp2,{recursive:true,force:true});}
  });
  assert.doesNotMatch(serverLog,/Fatal error|Warning|Parse error/);
});
