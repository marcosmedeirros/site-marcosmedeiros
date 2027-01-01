/* Personal data stays in memory; every change is confirmed by the server. */
const $ = (q, root = document) => root.querySelector(q);
const $$ = (q, root = document) => [...root.querySelectorAll(q)];
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icon = name => `<i data-lucide="${name}" aria-hidden="true"></i>`;
const icons = () => window.lucide?.createIcons();
// Tema: a lista e a aplicação antes do primeiro desenho estão em theme.js. A escolha fica na conta e é espelhada no aparelho.
const themes = window.CV_THEMES;
const themeNow = () => { const t=document.documentElement.dataset.theme||'padrao'; return themes[t]?t:'padrao'; };
const applyTheme = t => window.cvTheme(t,true);
// Módulos: partes do app que dá para desligar. Some da tela; os dados ficam guardados.
const modules = {agenda:['Agenda','calendar-days','Semana, mês e tarefas sem dia'],assistente:['Assistente','sparkles','Conversa e memória'],treino:['Treino','dumbbell','Fichas, cargas e corrida'],alimentacao:['Alimentação','utensils','Refeições, cardápio, proteína e água'],dinheiro:['Dinheiro','wallet','Gastos, entradas e patrimônio'],metas:['Metas','target','Metas do ano e marcos'],recompensas:['Recompensas','gift','Loja de pontos'],roupas:['Guarda-roupa','shirt','Peças e looks'],notas:['Notas','notebook-pen','Notas e listas'],evolucao:['Evolução','camera','Foto da semana, peso e cintura'],livros:['Livros','book-open','Estante, páginas e PDFs'],diario:['Linha do tempo','milestone','Foto, linha e marcos de cada dia'],desejos:['Desejos','heart','O que você quer comprar']};
const modOn = k => !(S.settings?.modules_off||[]).includes(k);
const viewOn = v => ({agenda:modOn('agenda'),chat:modOn('assistente'),money:modOn('dinheiro'),progress:modOn('evolucao'),fit:modOn('treino')||modOn('alimentacao')})[v]??true;

const currency = cents => new Intl.NumberFormat('pt-BR', {style:'currency',currency:'BRL'}).format(cents / 100);
const num = n => new Intl.NumberFormat('pt-BR').format(n);
const plural = (n,one,many) => `${num(n)} ${n === 1 ? one : many}`;
const localDate = () => new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const dateObject = day => new Date(`${day}T12:00:00`);
const dayLabel = day => day ? new Intl.DateTimeFormat('pt-BR',{day:'2-digit',month:'short'}).format(dateObject(day)).replace('.','') : 'Sem data';
const longDate = day => new Intl.DateTimeFormat('pt-BR',{weekday:'long',day:'numeric',month:'long'}).format(dateObject(day));
const shortDate = day => wide.matches ? longDate(day) : `${days[weekday(day)-1]}, ${Number(day.slice(-2))} de ${monthName(day.slice(0,7),false)}`;
const monthName = (month,year = true) => new Intl.DateTimeFormat('pt-BR',{month:'long',...(year?{year:'numeric'}:{})}).format(dateObject(`${month}-01`));
const shift = (day,n) => { const d = new Date(`${day}T12:00:00Z`); d.setUTCDate(d.getUTCDate()+n); return d.toISOString().slice(0,10); };
const between = (a,b) => Math.round((dateObject(b)-dateObject(a))/86400000);
const weekday = day => dateObject(day).getDay() || 7;
const weekStart = day => shift(day,-(weekday(day)-1));
const weekOf = day => Array.from({length:7},(_,i) => shift(weekStart(day),i));
const shiftMonth = (month,n) => { const d=new Date(`${month}-01T12:00:00Z`); d.setUTCMonth(d.getUTCMonth()+n); return d.toISOString().slice(0,7); };
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const wide = matchMedia('(min-width:860px)');       // a partir daqui o app é o cockpit do PC
const roomy = matchMedia('(min-width:1240px)');     // e aqui o chat fica fixo à direita

const views = {today:['Hoje','circle-dot'],agenda:['Agenda','calendar-days'],chat:['Assistente','sparkles'],fit:['Fit','dumbbell'],money:['Dinheiro','wallet'],you:['Você','user-round'],painel:['Painel','layout-dashboard'],habits:['Hábitos','circle-check'],miro:['Quadro','sticky-note'],progress:['Evolução','camera'],history:['Histórico','history'],settings:['Ajustes','settings-2']};
const mainViews = ['today','agenda','chat','fit','money'];
const statsFrom = () => S.settings.stats_from||'2026-12-29';
const sinceNote = n => statsFrom()>shift(S.today,-n)?(statsFrom()>S.today?`Começa a contar em ${dayLabel(statsFrom())}.`:`Conta desde ${dayLabel(statsFrom())}.`):'';
// Endereços antigos continuam abrindo a tela certa.
const oldViews = {tasks:['agenda'],calendar:['agenda','agendaTab','mes'],finance:['money'],workouts:['fit'],meals:['fit'],notes:['you','youTab','notas']};
const kinds = {task:['Tarefa','list-checks'],event:['Evento','calendar-days'],habit:['Hábito','circle-check'],transaction:['Lançamento','wallet'],workout:['Treino','dumbbell'],meal:['Refeição','utensils'],note:['Nota','notebook-pen'],goal:['Meta','flag'],reward:['Recompensa','gift'],memory:['Memória','brain'],session:['Treino feito','dumbbell'],measure:['Medida','ruler'],book:['Livro','book-open'],journal:['Diário','pen-line'],wish:['Desejo','heart']};
const quickKinds = ['task','event','habit','workout','meal','transaction','note','goal'];
const feminine = ['task','meal','note','goal','reward','memory'];
const mealNames = {cafe:'Café da manhã',almoco:'Almoço',lanche:'Lanche',jantar:'Jantar',outro:'Outra refeição'};
const activities = {caminhada:'Caminhada',corrida:'Corrida',forca:'Força',futebol:'Futebol',mobilidade:'Mobilidade',descanso:'Descanso',outro:'Outra atividade'};
const activityIcons = {caminhada:'footprints',corrida:'footprints',forca:'dumbbell',futebol:'goal',mobilidade:'stretch-horizontal',descanso:'bed-double',outro:'activity'};
const days = ['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'];
const dayNames = ['Segunda','Terça','Quarta','Quinta','Sexta','Sábado','Domingo'];
const areas = {pessoal:'Pessoal',casa:'Casa',trabalho:'Trabalho'};
const lifeAreas = {corpo:['Corpo','heart-pulse'],mente:['Mente','brain'],pessoal:['Pessoal','user-round'],casa:['Casa','house'],dinheiro:['Dinheiro','wallet'],trabalho:['Trabalho','briefcase']};
const weights = {leve:5,normal:10,pesado:20};
const WEEK_BONUS = 100;
const S = {records:[],cards:[],side:[],board:{x:40,y:40,zoom:1},settings:{categories:[]},today:localDate(),day:localDate(),month:localDate().slice(0,7),week:weekStart(localDate()),view:'today',agendaTab:'semana',youTab:'progresso',fitTab:'treino',train:(()=>{try{const t=JSON.parse(localStorage.getItem('cv-treino')||'null');return t&&Array.isArray(t.exercises)&&t.exercises.length?t:null;}catch{return null;}})(),closetCat:'all',closetSub:'',closetSort:'novo',closetTab:'pecas',csrf:'',search:'',filter:'all',user:null,editing:null,archived:[],draft:'',fx:null};

let toastTimer;
function toast(message,undo) {
  const el=$('#toast'); if(el.showPopover){el.popover='manual';if(el.matches(':popover-open'))el.hidePopover();}
  el.innerHTML=`<span>${esc(message)}</span>${undo?'<button class="text-button" type="button">Desfazer</button>':''}`;
  if(undo)$('button',el).onclick=()=>{el.hidden=true;undo().catch(e=>toast(e.message));};
  el.hidden=false; if(el.showPopover)el.showPopover(); clearTimeout(toastTimer); toastTimer=setTimeout(()=>el.hidden=true,undo?6500:4200);
}
// Only visible while something is wrong or in flight; a click retries.
function status(state) { const el=$('#connection-status'); el.className=`connection-status ${state}`; el.hidden=!state; el.innerHTML=`<span></span>${({saving:'Salvando...',offline:'Sem conexão, dados de antes',error:'Não sincronizou. Tentar de novo'})[state] || 'Sincronizado'}`; }
async function api(action, body, params={}) {
  const url = new URL('api.php',location.href); url.searchParams.set('action',action);
  for (const [k,v] of Object.entries(params)) url.searchParams.set(k,v);
  let res;
  try { res=await fetch(url,{credentials:'same-origin',cache:'no-store',method:body===undefined?'GET':'POST',headers:body===undefined?{}:body instanceof FormData?{'X-CSRF-Token':S.csrf}:{'Content-Type':'application/json','X-CSRF-Token':S.csrf},body:body===undefined?undefined:body instanceof FormData?body:JSON.stringify(body)}); }
  catch { status('offline'); throw new Error('Sem conexão. A alteração ainda não foi salva.'); }
  const data=await res.json().catch(()=>({error:'Resposta inesperada do servidor.'}));
  if(!res.ok || !data.ok) {
    if(res.status===401 && action!=='login') showLogin();
    throw new Error(data.error || 'Não foi possível concluir.');
  }
  if(body!==undefined&&(action==='water'||action==='run_log'||(action==='save'&&['meal','workout','session'].includes(body.kind))||(action==='mark'&&find(body.id)?.kind==='workout')))autoSoon();
  return data.data;
}
// Hábito que se marca sozinho: busca de novo o que o servidor marcou e avisa.
const autoHabits = () => S.records.filter(r=>r.kind==='habit'&&r.details.auto);
const autoNames = {agua:'Quando a água bate a meta',treino:'Quando há treino ou corrida no dia',sem_besteira:'Quando o dia fecha sem besteira',acordar:'Apple Saúde: acordei até a hora do hábito',dormir:'Apple Saúde: deitei até a hora do hábito',passos:'Apple Saúde: bati os passos',tela:'Tempo de tela dentro do limite'};
// O que o iPhone mandou do Apple Saúde, num resumo de uma linha para o Hoje.
const hm = min => `${Math.floor(min/60)}h${String(min%60).padStart(2,'0')}`;
function healthLine(day) {
  const h=S.settings.health||{}, a=h[day]||{}, b=h[shift(day,-1)]||{}, bits=[];
  if(a.sleep_min)bits.push(['moon',`Dormiu ${hm(a.sleep_min)}`]);
  if(a.wake)bits.push(['sunrise',`Acordou ${a.wake}`]);
  if(b.steps)bits.push(['footprints',`${num(b.steps)} passos ontem`]); else if(a.steps)bits.push(['footprints',`${num(a.steps)} passos`]);
  if(b.screen_min!=null)bits.push(['smartphone',`Tela ${hm(b.screen_min)} ontem`]);
  return bits.length?`<div class="health-line">${bits.map(([i,t])=>`<span>${icon(i)}${t}</span>`).join('')}</div>`:'';
}
let autoTimer=0;
function autoSoon() {
  if(!autoHabits().length)return;
  clearTimeout(autoTimer);
  autoTimer=setTimeout(async()=>{const was=new Set(autoHabits().filter(r=>done(r,S.today)).map(r=>r.id));try{await refresh(true);}catch{return;}const now=autoHabits().filter(r=>done(r,S.today)&&!was.has(r.id));if(now.length)toast(`${now.map(r=>r.title).join(', ')}: marcado sozinho.`);},700);
}
function showLogin() { S.records=[]; S.side=[]; S.chat=null; S.user=null; $('#shell').hidden=true; $('#boot').hidden=true; $('#login').hidden=false; $('#main').replaceChildren(); $('#chat-side').replaceChildren(); icons(); }
const sideKinds = ['memory','reward','snapshot','session','measure','book','journal','wish'];
async function refresh(quiet) {
  if(!quiet)status('saving');
  try {
    const data=await api('bootstrap'), list=data.records;
    if(S.day===S.today)S.day=data.today;
    Object.assign(S,{records:list.filter(r=>!['card',...sideKinds].includes(r.kind)),cards:list.filter(r=>r.kind==='card'),side:list.filter(r=>sideKinds.includes(r.kind)),wallet:data.wallet,score:data.score,settings:data.settings,user:data.user,today:data.today,csrf:data.csrf,mcpUrl:data.mcp_url,gameStale:true});
    if(data.settings.theme&&data.settings.theme!==themeNow())applyTheme(data.settings.theme);
    $('#boot').hidden=true; $('#login').hidden=true; $('#shell').hidden=false; status(''); render();
  } catch(e) { status(navigator.onLine?'error':'offline'); throw e; }
}

/* ---- Regras, iguais às do servidor (records.php e score.php). ---- */
const records = kind => S.records.filter(r=>r.kind===kind);
const side = kind => S.side.filter(r=>r.kind===kind);
const find = id => S.records.find(r=>r.id===id) || S.side.find(r=>r.id===id);
const inOrder = list => [...list].sort((a,b)=>((a.details.order??0)-(b.details.order??0))||(a.created_at||'').localeCompare(b.created_at||''));
const byTime = (a,b) => (a.details.time||'zz').localeCompare(b.details.time||'zz');
const repeats = r => !!r.details.recurrence && r.details.recurrence!=='once';
const done = (r,day=S.day) => repeats(r) ? (r.details.completed_dates||[]).includes(day) : r.status==='done';
// "Não fiz": o dia fica marcado como perdido e sai do que falta.
const missed = (r,day=S.day) => repeats(r) && (r.details.missed_dates||[]).includes(day);
const closed = (r,day=S.day) => done(r,day) || missed(r,day);
// A day moved away (or taken off) leaves; the day it moved to joins. Same rule as cv_due.
const moved = (r,day) => { const m=r.details.moves||{}; return Object.values(m).includes(day) ? true : (day in m ? false : null); };
// A cada X dias: conta desde a última vez feita. Atrasou, fica para hoje; o que passou só conta se foi feito.
const intervalDue = (r,day) => {
  const d=r.details, n=Math.max(1,d.interval_days||7), dates=d.completed_dates||[];
  if(dates.includes(day))return true;
  if(day<S.today)return false;
  let last=''; for(const x of dates)if(x<day&&x>last)last=x;
  let next=last?shift(last,n):(r.day||(r.created_at||S.today).slice(0,10));
  if(next<S.today)next=S.today;
  return day>=next&&between(next,day)%n===0;
};
const due = (r,day=S.day) => {
  const mv=moved(r,day); if(mv!==null) return mv;
  if(r.day && r.day>day) return false;
  if(r.details.until && day>r.details.until) return false;
  const d=r.details;
  if(d.recurrence==='daily') return true;
  if(d.recurrence==='weekly') return (d.weekdays||[]).includes(weekday(day));
  if(d.recurrence==='monthly') return Number(day.slice(-2))===d.month_day;
  if(d.recurrence==='interval') return intervalDue(r,day);
  return !r.day || r.day===day || (r.kind==='task' && r.day<day && !done(r,day));
};
const onBoardDay = (r,day) => repeats(r) ? due(r,day) : r.day===day;
const points = r => weights[r.details.weight] || weights.normal;
const scoresOn = r => r.kind==='habit' || r.kind==='task' || (r.kind==='workout' && repeats(r));
function dayPoints(r,day) {
  const w=points(r), ok=done(r,day);
  if(repeats(r)) return due(r,day) ? [w,ok?w:0] : [0,0];
  const on=r.day || (ok ? r.details.completed_at||'' : '');
  return on===day ? [w,ok?w:0] : [0,0];
}
function dayTotals(day) { let possible=0,earned=0; for(const r of S.records)if(scoresOn(r)){const [p,e]=dayPoints(r,day);possible+=p;earned+=e+bonusDay(r,day);} return {day,possible,earned}; }
function weekTotals(day) {
  const list=weekOf(day).map(dayTotals), possible=list.reduce((t,d)=>t+d.possible,0), earned=list.reduce((t,d)=>t+d.earned,0);
  return {days:list,possible,earned,target:Math.ceil(possible*.7/5)*5};
}
const streakOf = id => S.score?.habits?.find(h=>h.id===id) || {streak:0,best:0};
const bestStreak = () => (S.score?.habits||[]).reduce((a,h)=>h.best>(a?.best||0)?h:a,null);
const match = r => `${r.title} ${r.details.notes||''} ${r.details.category||''}`.toLocaleLowerCase('pt-BR').includes(S.search.toLocaleLowerCase('pt-BR'));
function financial(month=S.month) {
  const tx=records('transaction'); let balance=S.settings.initial_balance_cents||0,income=0,expense=0;
  tx.forEach(r=>{const d=r.details,sign=d.direction==='income'?1:-1;if(r.day.slice(0,7)<=month)balance+=sign*d.amount_cents;if(r.day.startsWith(month)){if(sign===1)income+=d.amount_cents;else expense+=d.amount_cents;}});
  return {balance,income,expense,tx:tx.filter(r=>r.day.startsWith(month))};
}

/* ---- Peças. Valores viram --p depois do HTML: a CSP não aceita atributo style. ---- */
const hydrate = (root=document) => $$('[data-p]',root).forEach(el=>el.style.setProperty('--p',el.dataset.p));
const clamp = n => Math.max(0,Math.min(1,n||0));
const pct = n => `${Math.round(clamp(n)*100)}%`;
const bar = (ratio,tone='') => `<span class="bar ${tone}" data-p="${clamp(ratio).toFixed(3)}"><b></b></span>`;
const pill = (text,tone='',name='') => `<span class="pill ${tone}">${name?icon(name):''}${esc(text)}</span>`;
const iconButton = (name,label,attrs='') => `<button class="icon-button" type="button" aria-label="${esc(label)}" title="${esc(label)}" ${attrs}>${icon(name)}</button>`;
const actionButton = iconButton;
const empty = (text,kind,attrs='') => `<div class="empty"><p>${esc(text)}</p>${kind?`<button class="text-button" type="button" data-new="${kind}" ${attrs}>${icon('plus')}${feminine.includes(kind)?'Nova':'Novo'} ${esc(kinds[kind][0].toLowerCase())}</button>`:''}</div>`;
const card = (title,content,action='',cls='') => `<section class="card ${cls}">${title?`<header class="card-head"><h2>${title}</h2>${action}</header>`:''}${content}</section>`;
const tabs = (attr,current,list) => `<div class="tabs" role="group">${list.map(([key,label])=>`<button type="button" class="${key===current?'on':''}" aria-pressed="${key===current}" data-${attr}="${key}">${label}</button>`).join('')}</div>`;
const tick = (r,day,size='') => { const ok=done(r,day), no=!ok&&missed(r,day); return `<button type="button" class="tick ${size} ${ok?'on':''} ${no?'miss':''}" data-check="${r.id}" data-day="${day}" aria-pressed="${ok}" aria-label="${ok?'Desmarcar':no?'Não fez. Marcar como feito':'Concluir'} ${esc(r.title)}"><span>${icon(no?'x':'check')}</span></button>`; };
const pager = (label,prev,next,reset='') => `<div class="pager">${iconButton('chevron-left','Anterior',prev)}<button type="button" class="pager-label" ${reset}>${label}</button>${iconButton('chevron-right','Próximo',next)}</div>`;

function head(title,sub='',action='') {
  const w=weekTotals(S.today);
  return `<header class="top"><div class="top-title">${sub?`<p>${esc(sub)}</p>`:''}<h1 class="${title.length>5?'long':''}">${title}</h1></div><div class="top-side">${action}${w.possible?`<button type="button" class="hud ${w.earned>=w.target?'hit':''}" id="hud" data-go="you:loja" aria-label="${w.earned} de ${w.target} pontos nesta semana. Abrir recompensas"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="9.5" pathLength="100" stroke-dasharray="${(clamp(w.earned/w.target)*100).toFixed(1)} 100" transform="rotate(-90 12 12)"/></svg><b>${num(w.earned)}</b></button>`:''}<button type="button" class="avatar" data-view="you" aria-label="Você: metas, recompensas e ajustes"><img src="/controlevida/assets/icons/icon-192.png" alt="" width="38" height="38"></button></div></header>`;
}
const backHead = (title,sub,to,action='') => `<header class="top"><button type="button" class="icon-button back" data-go="${to}" aria-label="Voltar">${icon('chevron-left')}</button><div class="top-title">${sub?`<p>${esc(sub)}</p>`:''}<h1 class="${title.length>5?'long':''}">${title}</h1></div><div class="top-side">${action}</div></header>`;

function meta(r,day) {
  const d=r.details, bits=[];
  if(d.time&&!r.title.includes(d.time))bits.push(d.end_time?`${d.time} às ${d.end_time}`:d.time);
  if(r.kind==='workout'){bits.push(activities[d.activity]);if(d.duration_min)bits.push(`${d.duration_min} min`);}
  if(r.kind==='task'){bits.push(areas[d.area]||'Pessoal');if(d.priority==='alta')bits.push('Prioridade alta');}
  if(r.kind==='event'&&d.location)bits.push(d.location);
  if(d.recurrence==='interval')bits.push(d.interval_days===1?'todo dia':`a cada ${d.interval_days} dias`);
  if(d.auto)bits.push('marca sozinho');
  if(Object.values(d.moves||{}).includes(day))bits.push(`veio de ${days[weekday(Object.keys(d.moves).find(k=>d.moves[k]===day))-1].toLowerCase()}`);
  return bits;
}
// Uma linha: toque no círculo marca, toque no nome abre, arrastar também marca.
const areaOf = r => r.details.area||(r.kind==='workout'?'corpo':r.kind==='habit'?'pessoal':'');
function row(r,day=S.day,opts={}) {
  const ok=done(r,day), no=!ok&&missed(r,day), s=r.kind==='habit'?streakOf(r.id):null, info=meta(r,day), twice=r.kind==='habit'&&!ok&&!no&&day===S.today&&comeback(r,day), fm=focusMin(r,day);
  if(twice)info.push('vale em dobro'); if(fm)info.push(`${fm} min de foco`);
  const canMove=opts.move!==false && (repeats(r)?due(r,day):['task','workout','event'].includes(r.kind));
  return `<article class="row ${ok?'is-done':''} ${no?'is-missed':''} ${twice?'is-twice':''} ${S.fx?.id===r.id?'just':''}" data-row="${r.id}" data-day="${day}" data-area="${areaOf(r)}" data-kind="${r.kind}" ${canMove?'data-can-move':''}><div class="row-in"><button type="button" class="row-main" data-edit="${r.id}"><strong>${esc(r.title)}</strong>${info.length?`<small>${esc(info.join(' · '))}</small>`:''}</button>${s&&s.streak>1?`<span class="flame" title="Melhor marca: ${s.best}">${icon('flame')}${s.streak}</span>`:''}${canMove&&(opts.grip||r.kind!=='habit')?iconButton('calendar-clock',`Mudar ${r.title} de dia`,`data-move="${r.id}" data-from="${day}"`):''}${no?`<span class="worth miss">não fez</span>`:''}${scoresOn(r)&&!ok&&!no&&!opts.plain?`<span class="worth">+${points(r)*(twice?2:1)}</span>`:''}${opts.tick===false?'':tick(r,day)}</div></article>`;
}

/* ---- O Núcleo: cada coisa do dia é um pedaço do anel. Marcar acende o pedaço. ---- */
const polar = (r,deg) => `${(170+r*Math.cos(deg*Math.PI/180)).toFixed(2)} ${(170+r*Math.sin(deg*Math.PI/180)).toFixed(2)}`;
const arc = (r,from,to) => `M${polar(r,from)}A${r} ${r} 0 ${to-from>180?1:0} 1 ${polar(r,to)}`;
const ARC = [140,400];
const dayItems = day => { const part={habit:1,task:2,workout:3}; return S.records.filter(r=>scoresOn(r)&&dayPoints(r,day)[0]).sort((a,b)=>part[a.kind]-part[b.kind]||byTime(a,b)||(a.details.order??0)-(b.details.order??0)||a.id.localeCompare(b.id)); };
function core(day) {
  const items=dayItems(day), t=dayTotals(day), w=weekTotals(day), total=items.reduce((n,r)=>n+points(r),0);
  const gap=items.length>1?Math.min(4,120/items.length):0, span=360-gap*items.length;
  let at=-90+gap/2;
  const segments=items.map(r=>{const size=span*points(r)/total,from=at,to=Math.min(at+size,at+359.9);at+=size+gap;return `<path class="seg ${done(r,day)?'lit':''} ${S.fx?.id===r.id&&S.fx.day===day?'pop':''}" d="${arc(124,from,to)}" data-seg="${r.id}" data-day="${day}"><title>${esc(r.title)}</title></path>`;}).join('');
  const ratio=w.possible?w.earned/w.possible:0, mark=w.possible?w.target/w.possible:.7, hit=w.possible&&w.earned>=w.target;
  const full=items.length&&t.earned>=t.possible, name=day===S.today?'hoje':day===shift(S.today,-1)?'ontem':`${days[weekday(day)-1].toLowerCase()}, ${dayLabel(day)}`;
  const notch=ARC[0]+(ARC[1]-ARC[0])*mark;
  return `<div class="core ${full?'full':''} ${hit?'hit':''}" id="core" data-p="${(t.possible?t.earned/t.possible:0).toFixed(3)}"><svg viewBox="0 0 340 340" aria-hidden="true"><path class="track" d="${arc(156,...ARC)}"/><path class="week" id="week-arc" d="${arc(156,...ARC)}" pathLength="100" stroke-dasharray="${(clamp(ratio)*100).toFixed(2)} 200" ${ratio?'':'visibility="hidden"'}/><path class="notch" d="M${polar(149,notch)}L${polar(165,notch)}"/>${items.length?segments:`<circle class="track thin" cx="170" cy="170" r="124"/>`}</svg><div class="core-mid"><span class="core-day">${name}</span><strong id="core-num">${num(t.earned)}</strong><span class="core-of">${items.length?(full?'dia completo':`de ${num(t.possible)} pontos`):'dia livre'}</span></div>${w.possible?`<p class="core-week"><b>${num(w.earned)}</b><span>meta ${num(w.target)}</span></p>`:''}</div>`;
}
function weekStrip(day) {
  const w=weekTotals(day);
  return `<div class="strip">${w.days.map(d=>`<button type="button" class="strip-day ${d.day===day?'on':''} ${d.day===S.today?'today':''} ${d.possible&&d.earned>=d.possible?'full':''}" data-day-pick="${d.day}" ${d.day>S.today?'disabled':''} aria-label="${esc(longDate(d.day))}: ${d.earned} de ${d.possible} pontos" data-p="${(d.possible?d.earned/d.possible:0).toFixed(3)}"><span class="strip-bar"><b></b></span><span>${days[weekday(d.day)-1][0]}</span></button>`).join('')}</div>`;
}
function weekState(day) {
  const w=weekTotals(day), left=w.target-w.earned;
  if(!w.possible||onVacation(day))return '';
  if(left<=0)return pill(seasonOn()?`Semana batida, +${WEEK_BONUS}`:'Semana batida','green','trophy');
  if(left<=w.target*.15)return pill(`Só mais ${left} pontos`,'volt','zap');
  return pill(`Faltam ${left} para a meta da semana`,'');
}

/* ---- Hoje ---- */
const routineKey='cv-rotina';
const clock = r => r.details.time || r.title.match(/\b([01]?\d|2[0-3]):[0-5]\d\b/)?.[0].padStart(5,'0') || '';
function isMorning(r) {
  if(r.details.part) return r.details.part==='manha';
  try { const own=JSON.parse(localStorage.getItem(routineKey)||'null'); if(Array.isArray(own))return own.includes(r.id); } catch {}
  const t=clock(r); return (t&&t<'10:30') || /levoide|acordar|whey/i.test(r.title);
}
function todayGroups(day) {
  const habits=inOrder(records('habit').filter(r=>due(r,day))), morning=habits.filter(isMorning), rest=habits.filter(r=>!morning.includes(r));
  const night=rest.filter(r=>r.details.part?r.details.part==='noite':clock(r)>='18:00'), work=[...records('task'),...records('workout')].filter(r=>repeats(r)?due(r,day):r.day===day).sort((a,b)=>Number(b.details.priority==='alta')-Number(a.details.priority==='alta')||byTime(a,b));
  return {morning:morning.sort((a,b)=>(clock(a)||'zz').localeCompare(clock(b)||'zz')),middle:rest.filter(r=>!night.includes(r)),night,work};
}
const loose = () => records('task').filter(r=>!repeats(r)&&r.status!=='done'&&(!r.day||r.day<S.today));
const upcoming = (n=4) => records('event').filter(r=>r.day>=S.today&&r.status!=='done').sort((a,b)=>(a.day+(a.details.time||'')).localeCompare(b.day+(b.details.time||''))).slice(0,n);
const whenLabel = day => day===S.today?'Hoje':day===shift(S.today,1)?'Amanhã':between(S.today,day)<7&&day>S.today?dayNames[weekday(day)-1]:dayLabel(day);
const eventLine = r => `<button type="button" class="event-line" data-edit="${r.id}"><span class="event-when"><b>${esc(whenLabel(r.day))}</b>${r.details.time?`<small>${esc(r.details.time)}</small>`:''}</span><span class="event-what">${esc(r.title)}${r.details.location?`<small>${esc(r.details.location)}</small>`:''}</span></button>`;
function group(title,list,day,action='') {
  if(!list.length)return '';
  const n=list.filter(r=>done(r,day)).length;
  return `<section class="group ${n===list.length?'all':''} ${list.every(r=>r.kind==='habit')?'of-habits':''}"><header class="group-head"><h2>${title}</h2><span>${n}/${list.length}</span>${action}</header>${list.map(r=>row(r,day)).join('')}</section>`;
}
const talk = () => !modOn('assistente')?'':`<button type="button" class="talk" data-talk>${icon('sparkles')}<span>Conte o que você fez</span></button>`;
function welcome() {
  return `${head('Oi, '+esc(S.user.name.split(' ')[0]),'Primeiro dia')}<div class="start">${core(S.today)}<h2>Cada coisa que você faz acende um pedaço.</h2><p class="muted">Comece com um hábito que cabe no seu dia. O resto o assistente ajuda a montar.</p><button type="button" class="primary" data-new="habit">${icon('plus')}Criar o primeiro hábito</button><button type="button" class="secondary" data-talk>${icon('sparkles')}Contar para o assistente</button></div>`;
}
function returnCard() {
  const away=S.score?.days_away||0;
  if(away<3||onVacation()||S.day!==S.today||weekTotals(S.today).days.find(d=>d.day===S.today).earned)return '';
  const best=bestStreak(), g=todayGroups(S.today), first=[...g.morning,...g.middle,...g.work].find(r=>!closed(r,S.today));
  return `<section class="comeback"><h2>Bom te ver de volta.</h2><p>Semana nova, conta nova. Nada ficou acumulado.</p>${best?.best>2?`<p class="comeback-best">${icon('flame')}Sua melhor marca continua de pé: <b>${best.best} dias</b> de ${esc(best.title)}.</p>`:''}${first?`<button type="button" class="primary" data-check="${first.id}" data-day="${S.today}">${icon('zap')}Começar por ${esc(first.title)}</button>`:''}</section>`;
}
function todayView() {
  const day=S.day, g=todayGroups(day), any=records('habit').length||records('task').length||records('workout').length;
  if(!any)return welcome();
  const again=againToday(day), hide=new Set(again.map(r=>r.id)); for(const k of ['morning','middle','night'])g[k]=g[k].filter(r=>!hide.has(r.id));
  const againG=again.length?`<div class="again">${group('Não falhe duas vezes',again,day)}<p class="muted small">Ficou para trás da última vez. Hoje vale em dobro.</p></div>`:'';
  const back=returnCard(), open=g.morning.filter(r=>!closed(r,day)), free=loose(), events=upcoming();
  const morning=group('Manhã',g.morning,day,`${open.length>1?`<button type="button" class="chip" data-routine="${day}">${icon('zap')}Fiz tudo</button>`:''}${iconButton('sliders-horizontal','Escolher a rotina da manhã','data-routine-edit')}`);
  // Hábitos de folga neste dia (férias, dia mínimo ou folga posta à mão): apagados, com um ok para quem fez mesmo assim.
  const resting=inOrder(records('habit')).filter(r=>r.details.moves?.[day]===''), restG=resting.length?`<section class="group rest-group"><header class="group-head"><h2>De folga</h2><span>${resting.length}</span></header><div class="rest-list">${resting.map(r=>awayLine(r,day)).join('')}</div></section>`:'';
  const lists={habits:`${morning}${group('Durante o dia',g.middle,day)}${group('Noite',g.night,day)}${restG}`,work:group('Tarefas e treino',g.work,day)||(day===S.today?`<section class="group"><header class="group-head"><h2>Tarefas e treino</h2></header>${empty('Nada marcado para este dia.','task',`data-day="${day}"`)}</section>`:'')};
  const next=events.length?`<section class="group"><header class="group-head"><h2>Próximos</h2></header>${events.map(eventLine).join('')}</section>`:'';
  const title=day===S.today?'Hoje':day===shift(S.today,-1)?'Ontem':dayNames[weekday(day)-1];
  const add=`${iconButton('search','Buscar em tudo','data-search')}${iconButton('layout-dashboard','Painel: tudo numa tela','data-view="painel"')}${iconButton('plus','Novo registro','data-quick')}`;
  // Atalhos: tudo o que é "ir para outro lugar" fica junto, num bloco só, depois das listas do dia.
  const cuts=[
    free.length&&!back?['data-view="agenda"','inbox','Sem dia',plural(free.length,'tarefa para encaixar','tarefas para encaixar')]:0,
    focusOptions().length&&day===S.today?['data-focus-open','timer','Modo foco','Cronômetro numa tarefa']:0,
    ['data-view="habits"','layout-grid','Semana inteira','Todos os hábitos'],
    !minimalOn()&&minimalLine(day)?['data-minimal-open','life-buoy','Dia difícil?','Fazer só o mínimo']:0,
    Number(S.today.slice(8))<=7&&shiftMonth(thisMonth(),-1)>=statsFrom().slice(0,7)?['data-go="you:progresso"','party-popper','Retrospectiva',`De ${monthName(shiftMonth(thisMonth(),-1),false)}`]:0
  ].filter(Boolean);
  const shortcuts=`<nav class="shortcuts" aria-label="Atalhos">${cuts.map(([attr,name,label,sub])=>`<button type="button" class="shortcut" ${attr}>${icon(name)}<span><b>${label}</b><small>${esc(sub)}</small></span></button>`).join('')}</nav>`;
  const center=`${vacationBanner()}${minimalOn()?minimalLine(day):''}${back}<div class="hero">${core(day)}<div class="hero-side">${weekStrip(day)}<div class="week-state">${weekState(day)}</div></div></div>${healthLine(day)}`;
  const diary=journalCard(day);
  const quiet=dayItems(day).length<=3;
  return wide.matches
    ? `${head(title,shortDate(day),add)}<div class="cockpit"><div class="cockpit-left">${lists.work}</div><div class="cockpit-core">${center}${focusGoal()}${quiet?'':next}${weekCard()}${quiet?'':diary}</div><div class="cockpit-right">${againG}${lists.habits}${quiet?next+diary:''}${shortcuts}</div></div>`
    : `${head(title,shortDate(day),add)}${center}${talk()}${againG}${lists.work}${lists.habits}${next}${weekCard()}${diary}${shortcuts}`;
}
// A partir de novembro, as metas do ano já são as do ano que vem.
const goalYear = () => { const y=Number(S.today.slice(0,4)); return S.today.slice(5)>='11-01'?y+1:y; };
const pastGoal = g => g.scope==='ano' && Number(g.day.slice(0,4))<goalYear();
function focusGoal() {
  const g=S.game?.goals?.find(x=>x.milestones.length&&x.current!==null&&!pastGoal(x)); if(!g)return '';
  const m=g.milestones[g.current];
  return `<button type="button" class="focus-goal" data-go="you:metas"><span><small>${esc(g.title)}</small><b>${esc(m.title)}</b></span>${m.day?pill(deadline(m.day),'volt'):''}${bar(g.milestones_done/g.milestones.length,'volt')}</button>`;
}
const deadline = day => { const n=between(S.today,day); return n===0?'é hoje':n>0?plural(n,'dia','dias'):'passou do prazo'; };

/* ---- Agenda ---- */
const dayEntries = day => [...records('event').filter(r=>r.day===day),...records('task').filter(r=>onBoardDay(r,day)),...records('workout').filter(r=>onBoardDay(r,day))].sort(byTime);
// O que saiu deste dia por uma troca: fica o rastro, com desfazer.
// Só o que mora na agenda: tarefas e treinos. Hábito de folga não aparece aqui; hábito tem a tela dele.
const movedAway = day => [...records('task'),...records('workout')].filter(r=>day in (r.details.moves||{})&&!(r.details.recurrence==='interval'&&r.details.moves[day]===''&&day>S.today));
// O que saiu do dia fica apagado. Folga que já chegou ganha um ok: quem fez mesmo assim marca, e o dia volta a contar.
// Folga de férias ou de dia mínimo não tem desfazer aqui (isso é em Ajustes ou no aviso do Hoje); a que foi posta à mão tem um ícone discreto.
const awayLine = (r,day) => { const to=r.details.moves[day], auto=!to&&[...(r.details.vacation_days||[]),...(r.details.minimal_days||[])].includes(day);
  const tool=!to&&day<=S.today?`<button type="button" class="tick small" data-rest-done="${r.id}" data-from="${day}" aria-label="Fiz ${esc(r.title)} mesmo de folga" title="Fiz mesmo assim"><span>${icon('check')}</span></button>`:auto?'':iconButton('undo-2',to?'Voltar para este dia':'Tirar a folga',`data-unmove="${r.id}" data-from="${day}"`);
  return `<div class="away-line"><span>${esc(r.title)}<small>${to?`mudou para ${days[weekday(to)-1].toLowerCase()}`:'folga'}</small></span>${tool}</div>`; };
const dots = day => `<span class="dots">${dayEntries(day).slice(0,4).map(r=>`<i class="${r.kind==='event'?'is-event':''} ${done(r,day)?'lit':''}"></i>`).join('')}</span>`;
const agendaTabs = () => tabs('agenda-tab',S.agendaTab,[['semana','Semana'],['mes','Mês']]);
const looseTray = () => { const list=loose(); return `<section class="group tray" data-drop=""><header class="group-head"><h2>Sem dia</h2><span>${list.length||''}</span></header>${list.map(r=>`<article class="row" data-row="${r.id}" data-day="${S.today}"><div class="row-in">${wide.matches?`<button type="button" class="grip" data-grip="${r.id}" data-from="${r.day}" aria-label="Arrastar ${esc(r.title)} para um dia">${icon('grip-vertical')}</button>`:''}<button type="button" class="row-main" data-edit="${r.id}"><strong>${esc(r.title)}</strong><small>${esc(areas[r.details.area]||'Pessoal')}</small></button><button type="button" class="chip" data-move="${r.id}" data-from="${r.day}">Encaixar</button></div></article>`).join('')||'<p class="muted tray-empty">Tudo tem um dia. Bom sinal.</p>'}</section>`; };
function agendaDay(day) {
  const list=dayEntries(day), away=movedAway(day);
  return `<section class="group"><header class="group-head"><h2>${day===S.today?'Hoje':esc(longDate(day).split(',')[0])}</h2><span>${dayLabel(day)}</span>${iconButton('plus','Adicionar neste dia',`data-quick="${day}"`)}</header>${list.map(r=>row(r,day,{grip:true,plain:true})).join('')||empty('Dia livre.')}${away.map(r=>awayLine(r,day)).join('')}</section>`;
}
function weekColumn(day) {
  const list=dayEntries(day);
  return `<section class="col ${day===S.today?'today':''}" data-drop="${day}"><header><h2>${days[weekday(day)-1]}</h2><span>${Number(day.slice(-2))}</span>${iconButton('plus',`Adicionar em ${longDate(day)}`,`data-quick="${day}"`)}</header>${list.map(r=>`<article class="block ${r.kind} ${done(r,day)?'is-done':''}" data-area="${areaOf(r)}"><button type="button" class="block-main" data-edit="${r.id}">${r.details.time?`<small>${esc(r.details.time)}</small>`:''}${esc(r.title)}</button><div class="block-tools"><button type="button" class="grip" data-grip="${r.id}" data-from="${day}" aria-label="Mudar ${esc(r.title)} de dia" title="Arraste, ou clique para escolher o dia">${icon('grip-vertical')}</button>${tick(r,day,'small')}</div></article>`).join('')}${movedAway(day).map(r=>awayLine(r,day)).join('')}</section>`;
}
function monthGrid() {
  const first=`${S.month}-01`,start=weekStart(first), rows=Math.ceil((weekday(first)-1+new Date(Number(S.month.slice(0,4)),Number(S.month.slice(5)),0).getDate())/7);
  return `<div class="month"><div class="month-names">${days.map(d=>`<span>${d}</span>`).join('')}</div><div class="month-grid">${Array.from({length:rows*7},(_,i)=>shift(start,i)).map(d=>{const events=records('event').filter(r=>r.day===d).sort(byTime);return `<button type="button" class="month-day ${d===S.day?'on':''} ${d===S.today?'today':''} ${d.startsWith(S.month)?'':'out'}" data-select-day="${d}" aria-label="${esc(longDate(d))}${events.length?`, ${plural(events.length,'evento','eventos')}`:''}"><span>${Number(d.slice(-2))}</span>${wide.matches?`${events.slice(0,2).map(r=>`<em>${esc(r.title)}</em>`).join('')}${events.length>2?`<em>mais ${events.length-2}</em>`:''}`:''}${dots(d)}</button>`;}).join('')}</div></div>`;
}
function agendaView() {
  const action=iconButton('plus','Novo registro',`data-quick="${S.day}"`);
  if(S.agendaTab==='mes') return `${head('Agenda','',action)}${agendaTabs()}${pager(monthName(S.month),'data-month-shift="-1"','data-month-shift="1"','data-this-month')}<div class="agenda-month"><div>${monthGrid()}</div><div>${agendaDay(S.day)}<button type="button" class="text-button" data-export-calendar>${icon('download')}Exportar agenda</button></div></div>`;
  const week=weekOf(S.week), label=`${dayLabel(week[0])} a ${dayLabel(week[6])}`;
  const page=pager(S.week===weekStart(S.today)?'Esta semana':label,'data-week-shift="-1"','data-week-shift="1"','data-this-week');
  if(wide.matches) return `${head('Agenda',label,action)}<div class="bar-line">${agendaTabs()}${page}</div><div class="week-board">${week.map(weekColumn).join('')}</div>${looseTray()}`;
  return `${head('Agenda','',action)}${agendaTabs()}${page}<div class="day-strip">${week.map(d=>`<button type="button" class="${d===S.day?'on':''} ${d===S.today?'today':''}" data-select-day="${d}" aria-label="${esc(longDate(d))}"><small>${days[weekday(d)-1]}</small><b>${Number(d.slice(-2))}</b>${dots(d)}</button>`).join('')}</div>${agendaDay(S.day)}${looseTray()}`;
}

/* ---- Fit ---- */
function junkMap() {
  const map={}; records('meal').filter(r=>r.details.junk).forEach(r=>(map[r.day]??=[]).push(r.title)); return map;
}
function squares(list) { return `<div class="squares">${list.map(d=>`<i class="${d.cls||''}" data-p="${d.ratio===null||d.ratio===undefined?0:clamp(d.ratio).toFixed(2)}" title="${esc(d.title||dayLabel(d.day))}"></i>`).join('')}</div>`; }
/* ---- Fit: fichas, modo treino, cargas, corrida, medidas e cardápio ---- */
const fit = () => { const f=S.settings.fit||{}; return {routines:f.routines||[],favorites:f.favorites||[],menu:f.menu||{},dishes:f.dishes||{},targets:{protein_g:0,water_ml:0,...(f.targets||{})},water:f.water||{},run:f.run||null,rest_s:f.rest_s||90,shopping:f.shopping||[]}; };
const fitSave = async part => { S.settings.fit=await api('fit_save',part); };
const dec = n => String(Math.round(n*100)/100).replace('.',',');
const toNum = v => Number(String(v??'').replace(',','.'))||0;
const sessions = () => side('session').slice().sort((a,b)=>a.day.localeCompare(b.day)||a.created_at.localeCompare(b.created_at));
const topSet = e => e.sets.reduce((best,s)=>s.kg>best.kg||(s.kg===best.kg&&s.reps>best.reps)?s:best,e.sets[0]);
const setsText = sets => sets.map(s=>`${s.reps}×${dec(s.kg)}`).join(', ')+' kg';
function loadHistory() {
  const map=new Map();
  for(const s of sessions())for(const e of s.details.exercises){const key=e.name.trim().toLowerCase(),t=topSet(e);if(!map.has(key))map.set(key,{key,name:e.name,points:[]});map.get(key).points.push({day:s.day,v:t.kg,reps:t.reps,sets:e.sets});}
  return map;
}
function trendChart(points,fmt,what) {
  const t0=dateObject(points[0].day), span=Math.max(1,dateObject(points.at(-1).day)-t0), max=Math.max(...points.map(x=>x.v)), min=Math.min(...points.map(x=>x.v)), pad=(max-min)||max||1;
  const at=points.map(x=>[8+304*(dateObject(x.day)-t0)/span,82-64*(x.v-min)/pad]), path=at.map((p,i)=>`${i?'L':'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('');
  return `<svg class="chart" viewBox="0 0 320 96" role="img" aria-label="${esc(what)}: de ${fmt(points[0].v)} em ${dayLabel(points[0].day)} a ${fmt(points.at(-1).v)} em ${dayLabel(points.at(-1).day)}">${points.length>1?`<path class="chart-area" d="${path}L${at.at(-1)[0].toFixed(1)} 96L${at[0][0].toFixed(1)} 96Z"/><path class="chart-line" d="${path}"/>`:''}${at.map((p,i)=>`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${i===at.length-1?4.5:2.5}"><title>${dayLabel(points[i].day)}: ${fmt(points[i].v)}</title></circle>`).join('')}</svg><div class="chart-ends"><span>${dayLabel(points[0].day)}</span><span>${dayLabel(points.at(-1).day)}</span></div>`;
}

/* Fichas */
const exRow = (e={}) => `<div class="ex-row"><input name="ex_name" maxlength="80" placeholder="Exercício" aria-label="Exercício" value="${esc(e.name||'')}"><input name="ex_sets" type="number" min="1" max="12" aria-label="Séries" value="${e.sets||3}"><input name="ex_reps" type="number" min="1" max="200" aria-label="Repetições" value="${e.reps||10}"><input name="ex_kg" inputmode="decimal" aria-label="Carga em kg" value="${e.kg?dec(e.kg):''}" placeholder="kg"><button type="button" class="icon-button" data-ex-del aria-label="Tirar exercício">${icon('x')}</button></div>`;
function fichaSheet(id) {
  const r=fit().routines.find(x=>x.id===id);
  sheet(r?'Editar ficha':'Nova ficha',`<form id="ficha-form"><input type="hidden" name="ficha" value="${r?.id||''}">${input('name','Nome','text',r?.name||'','maxlength="60" required placeholder="Ex.: Treino A, peito e tríceps"')}${input('rest_s','Descanso entre as séries (segundos, vale para todas as fichas)','number',fit().rest_s,'min="10" max="600" required')}<div class="ex-head"><span>Séries</span><span>Repetições</span><span>Carga (kg)</span><span></span></div><div id="ex-rows">${(r?.exercises?.length?r.exercises:[{}]).map(exRow).join('')}</div><button type="button" class="text-button" data-ex-add>${icon('plus')}Exercício</button><p class="error" role="alert"></p><div class="actions">${r?`<button type="button" class="secondary danger" data-ficha-del="${r.id}">Apagar</button>`:''}<button type="submit" class="primary">Salvar ficha</button></div></form>`,true);
}
function fichasCard() {
  const list=fit().routines;
  return card('Fichas de treino',list.length?`<div class="stack">${list.map(r=>`<div class="ficha"><button type="button" class="row-main" data-ficha-edit="${r.id}"><strong>${esc(r.name)}</strong><small>${plural(r.exercises.length,'exercício','exercícios')}</small></button><button type="button" class="chip" data-ficha-start="${r.id}">${icon('play')}Começar</button></div>`).join('')}</div>`:'<div class="empty"><p>Monte uma ficha com os exercícios, séries e cargas. No dia, ela abre pronta, com a carga da última vez.</p></div>',`<button type="button" class="chip" data-ficha-new>${icon('plus')}Ficha</button>`);
}

/* Modo treino: um exercício por vez, série a série, com descanso cronometrado. */
let trainTick=0;
function trainKeep() { try { if(S.train)localStorage.setItem('cv-treino',JSON.stringify(S.train)); else localStorage.removeItem('cv-treino'); } catch {} }
function trainStart(id) {
  const r=fit().routines.find(x=>x.id===id); if(!r)return;
  if(!r.exercises.length){toast('Essa ficha ainda não tem exercícios.');return;}
  const hist=loadHistory();
  S.train={routine:r.id,name:r.name,day:S.today,start:Date.now(),i:0,rest:0,exercises:r.exercises.map(e=>{const last=hist.get(e.name.trim().toLowerCase())?.points.at(-1);return {name:e.name,sets:e.sets,cur:{reps:last?last.sets[0].reps:e.reps,kg:last?last.sets[0].kg:e.kg},done:[],last:last?{day:last.day,sets:last.sets}:null};})};
  trainKeep(); closeSheet(); trainPaint(); render();
}
const mmss = ms => { const s=Math.max(0,Math.ceil(ms/1000)); return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`; };
function trainRead() { const t=S.train, r=$('#train-reps'), k=$('#train-kg'); if(!t||!r)return; const e=t.exercises[t.i]; e.cur={reps:Math.max(1,Math.min(200,Math.round(toNum(r.value))||e.cur.reps)),kg:Math.max(0,Math.min(999,toNum(k.value)))}; }
function trainPaint() {
  const t=S.train, el=$('#train'); if(!t){if(el.open)el.close();return;}
  const e=t.exercises[t.i], last=t.i===t.exercises.length-1, all=e.done.length>=e.sets, resting=t.rest>Date.now();
  const stepper=(id,label,value,step)=>`<div class="stepper"><span>${label}</span><div><button type="button" data-train-step="${id}:${-step}" aria-label="Menos ${label.toLowerCase()}">${icon('minus')}</button><input id="train-${id}" inputmode="decimal" value="${value}" aria-label="${label}"><button type="button" data-train-step="${id}:${step}" aria-label="Mais ${label.toLowerCase()}">${icon('plus')}</button></div></div>`;
  el.innerHTML=`<header class="dialog-header"><div><small id="train-time"></small><h2>${esc(t.name)}</h2></div><button type="button" class="icon-button" data-train-hide title="Fechar; o treino continua" aria-label="Fechar; o treino continua">${icon('chevron-down')}</button></header><div class="train-dots">${t.exercises.map((x,n)=>`<button type="button" class="${n===t.i?'on':''} ${x.done.length>=x.sets?'ok':''}" data-train-go="${n}" aria-label="${esc(x.name)}"></button>`).join('')}</div><div class="train-main"><p class="train-step">Exercício ${t.i+1} de ${t.exercises.length}</p><h3>${esc(e.name)}</h3><p class="muted small">${e.last?`Última vez, ${dayLabel(e.last.day)}: ${setsText(e.last.sets)}`:'Primeira vez deste exercício por aqui.'}</p><div class="train-sets">${Array.from({length:Math.max(e.sets,e.done.length)},(_,n)=>e.done[n]?`<span class="on">${e.done[n].reps}×${dec(e.done[n].kg)}</span>`:`<span>${n+1}ª</span>`).join('')}</div><div class="train-inputs">${stepper('reps','Repetições',e.cur.reps,1)}${stepper('kg','Carga (kg)',dec(e.cur.kg),1)}</div>${resting?`<div class="train-rest"><strong id="train-rest">${mmss(t.rest-Date.now())}</strong><span>de descanso</span><button type="button" class="chip" data-train-skip>Pular</button></div>`:''}<button type="button" class="primary full" data-train-set>${icon('check')}${all?'Série extra feita':`${e.done.length+1}ª série feita`}</button><div class="train-nav"><button type="button" class="text-button" data-train-go="${t.i-1}" ${t.i?'':'disabled'}>${icon('chevron-left')}Anterior</button><button type="button" class="text-button" data-train-undo ${e.done.length?'':'disabled'}>${icon('undo-2')}Desfazer série</button><button type="button" class="text-button" data-train-go="${t.i+1}" ${last?'disabled':''}>Próximo${icon('chevron-right')}</button></div></div><footer class="train-foot"><button type="button" class="text-button danger" data-train-drop>Descartar</button><button type="button" class="secondary" data-train-end>${icon('flag')}Terminar treino</button></footer>`;
  icons(); if(!el.open)el.showModal(); trainClock();
  clearInterval(trainTick); trainTick=setInterval(trainClock,500);
}
function trainClock() {
  const t=S.train, el=$('#train'); if(!t||!el.open){clearInterval(trainTick);return;}
  const time=$('#train-time'); if(time)time.textContent=`${Math.max(0,Math.round((Date.now()-t.start)/60000))} min`;
  if(!t.rest)return;
  const left=t.rest-Date.now(), box=$('#train-rest');
  if(left<=0){t.rest=0;trainKeep();navigator.vibrate?.([120,80,120]);trainRead();trainPaint();toast('Descanso acabou. Próxima série.');}
  else if(box)box.textContent=mmss(left);
}
async function trainEnd() {
  trainRead();
  const t=S.train, exercises=t.exercises.filter(e=>e.done.length).map(e=>({name:e.name,sets:e.done}));
  if(!exercises.length)throw new Error('Marque pelo menos uma série antes de terminar.');
  const hist=loadHistory(), records_=[];
  for(const e of exercises){const before=hist.get(e.name.trim().toLowerCase()), best=before?Math.max(...before.points.map(p=>p.v)):0, now=topSet(e).kg; if(before&&now>best)records_.push(`${e.name}: ${dec(now)} kg`);}
  status('saving');
  const saved=await api('save',{kind:'session',title:t.name,day:t.day,details:{routine:t.routine,duration_min:Math.min(1440,Math.max(1,Math.round((Date.now()-t.start)/60000))),exercises}});
  S.side=[...S.side,saved]; S.train=null; trainKeep(); status(''); $('#train').close();
  const planned=records('workout').find(r=>r.details.activity==='forca'&&due(r,saved.day)&&!done(r,saved.day)&&(!r.details.routine||r.details.routine===saved.details.routine));
  if(planned)await mark(planned.id,saved.day,null,true);
  render();
  const n=exercises.reduce((sum,e)=>sum+e.sets.length,0);
  moment({big:String(n),title:records_.length?'Treino feito, com recorde':'Treino feito',text:records_.length?`Recorde de carga em ${records_.join('; ')}.`:`${plural(n,'série','séries')} em ${plural(saved.details.duration_min,'minuto','minutos')}.`,tone:records_.length?'gold':'green'});
}
function loadsCard() {
  const list=[...loadHistory().values()].sort((a,b)=>b.points.at(-1).day.localeCompare(a.points.at(-1).day)).slice(0,10);
  if(!list.length)return '';
  return card('Cargas',`<div class="stack">${list.map(x=>{const a=x.points[0],b=x.points.at(-1),d=b.v-a.v;return `<button type="button" class="line-link load" data-load-open="${esc(x.key)}"><span>${esc(x.name)}<small>${b.reps}×${dec(b.v)} kg, ${dayLabel(b.day)}</small></span>${x.points.length>1&&d?`<b class="${d>0?'up':'down'}">${d>0?'+':'−'}${dec(Math.abs(d))} kg</b>`:''}${icon('chevron-right')}</button>`;}).join('')}</div>`,`<button type="button" class="chip" data-sessions-open>${icon('history')}Treinos</button>`);
}
function loadSheet(key) {
  const x=loadHistory().get(key); if(!x)return;
  const best=Math.max(...x.points.map(p=>p.v));
  sheet(x.name,`<p class="figure"><strong>${dec(best)}</strong><span>kg, sua maior carga</span></p>${trendChart(x.points,v=>`${dec(v)} kg`,`Carga em ${x.name}`)}<div class="stack">${x.points.slice().reverse().map(p=>`<div class="hist-line"><span>${dayLabel(p.day)}</span><b>${setsText(p.sets)}</b></div>`).join('')}</div>`,true);
}
function sessionsSheet() {
  const list=sessions().reverse();
  sheet('Treinos feitos',list.length?`<div class="stack">${list.map(s=>`<div class="ficha"><div class="row-main"><strong>${esc(s.title)}, ${dayLabel(s.day)}</strong><small>${s.details.exercises.map(e=>`${esc(e.name)} ${setsText(e.sets)}`).join(' · ')}</small></div>${iconButton('trash-2',`Apagar treino de ${dayLabel(s.day)}`,`data-archive="${s.id}"`)}</div>`).join('')}</div>`:'<p class="muted">Nenhum treino registrado ainda.</p>',true);
}

/* Corrida: um plano de longões até a distância, conferido pelo que já foi corrido. */
const runs = () => S.records.filter(r=>r.kind==='workout'&&r.details.activity==='corrida'&&(r.details.distance_m||0)>0&&!repeats(r)&&r.status==='done');
const half = n => Math.round(n*2)/2;
function runPlan() {
  const p=fit().run; if(!p)return null; const all=runs();
  return Array.from({length:p.weeks},(_,w)=>{const long=half(p.from_km+(p.to_km-p.from_km)*w/(p.weeks-1)),from=shift(p.start,w*7),to=shift(from,6),mine=all.filter(r=>r.day>=from&&r.day<=to),best=Math.max(0,...mine.map(r=>r.details.distance_m))/1000;return {w,from,to,long,easy:Math.max(1,half(long*.6)),count:mine.length,best,hit:best>=long-.05};});
}
function runCard() {
  const p=fit().run, all=runs(), best=Math.max(0,...all.map(r=>r.details.distance_m))/1000;
  const recent=all.filter(r=>r.day>=shift(S.today,-30)&&r.details.duration_min), dist=recent.reduce((n,r)=>n+r.details.distance_m,0)/1000, mins=recent.reduce((n,r)=>n+r.details.duration_min,0), pace=dist?mins/dist:0;
  const facts=all.length?`<p class="muted small">Maior corrida: ${dec(Math.round(best*10)/10)} km${pace?`. Ritmo médio em 30 dias: ${Math.floor(pace)}:${String(Math.round((pace%1)*60)%60).padStart(2,'0')} por km`:''}.</p>`:'<p class="muted small">As corridas com distância entram sozinhas pelo Strava, ou registre um treino de corrida com os km.</p>';
  if(!p)return card('Corrida',`<p class="lead">Um plano de longões, semana a semana, até a distância que você quer correr.</p>${facts}<div class="actions"><button type="button" class="secondary compact" data-run-setup>${icon('route')}Montar plano</button><button type="button" class="secondary compact" data-runs>${icon('list')}Corridas</button></div>`);
  const plan=runPlan(), now=plan.find(x=>S.today>=x.from&&S.today<=x.to), ended=S.today>plan.at(-1).to, before=S.today<plan[0].from;
  const headline=now?`<p class="figure"><strong>${dec(now.long)}</strong><span>km é o longão desta semana (${now.w+1} de ${p.weeks})</span></p><p class="muted small">Mais ${plural(Math.max(0,p.per_week-1),'corrida leve','corridas leves')} de ${dec(now.easy)} km. ${now.hit?'Longão feito.':now.best?`Maior até agora: ${dec(Math.round(now.best*10)/10)} km.`:'Nenhuma corrida registrada nesta semana ainda.'}</p>`
    :`<p class="muted">${before?`Começa em ${dayLabel(plan[0].from)}, com ${dec(plan[0].long)} km.`:ended?`Plano encerrado. ${plan.at(-1).hit?`Você chegou aos ${dec(p.to_km)} km.`:'Monte outro para continuar.'}`:''}</p>`;
  return card(`Corrida até ${dec(p.to_km)} km`,`${headline}<div class="run-weeks">${plan.map(x=>`<span class="${x.hit?'ok':''} ${x===now?'now':''}" title="Semana de ${dayLabel(x.from)}: longão de ${dec(x.long)} km${x.best?`, feito ${dec(Math.round(x.best*10)/10)} km`:''}"><small>S${x.w+1}</small><b>${dec(x.long)}</b></span>`).join('')}</div>${facts}`,`<button type="button" class="chip" data-runs>${icon('list')}Corridas</button><button type="button" class="chip" data-run-setup>${icon('pencil')}Plano</button>`);
}
function runSheet() {
  const p=fit().run, best=Math.max(0,...runs().filter(r=>r.day>=shift(S.today,-45)).map(r=>r.details.distance_m))/1000;
  sheet('Plano de corrida',`<form id="run-form"><div class="form-grid">${input('from_km','Hoje consigo correr (km)','text',dec(p?.from_km||Math.max(1,half(best))||2),'inputmode="decimal" required')}${input('to_km','Quero chegar a (km)','text',dec(p?.to_km||10),'inputmode="decimal" required')}</div><div class="form-grid">${input('weeks','Em quantas semanas','number',p?.weeks||8,'min="2" max="30" required')}${input('per_week','Corridas por semana','number',p?.per_week||3,'min="1" max="7" required')}</div>${input('start','Começa na semana de','date',p?.start||weekStart(S.today),'required')}<p class="muted small">O longão cresce um pouco a cada semana. As outras corridas são leves, com uns 60% da distância.</p><p class="error" role="alert"></p><div class="actions">${p?'<button type="button" class="secondary danger" data-run-off>Tirar plano</button>':''}<button type="submit" class="primary">Salvar plano</button></div></form>`);
}

/* Medidas: peso e cintura, uma vez por semana, junto da foto. */
const measures = () => side('measure').slice().sort((a,b)=>a.day.localeCompare(b.day)||a.created_at.localeCompare(b.created_at));
function measuresCard() {
  const list=measures(), w=list.filter(r=>r.details.weight_kg).map(r=>({day:r.day,v:r.details.weight_kg})), c=list.filter(r=>r.details.waist_cm).map(r=>({day:r.day,v:r.details.waist_cm}));
  const block=(points,label,unit)=>{if(!points.length)return '';const d=points.at(-1).v-points[0].v;return `<div class="measure"><p class="figure"><strong>${dec(points.at(-1).v)}</strong><span>${unit} de ${label}${points.length>1&&d?`, ${d>0?'+':'−'}${dec(Math.abs(d))} desde ${dayLabel(points[0].day)}`:''}</span></p>${points.length>1?trendChart(points,v=>`${dec(v)} ${unit}`,label):''}</div>`;};
  return card('Peso e cintura',`<form id="measure-form" class="measure-form"><div class="form-grid">${input('weight_kg','Peso (kg)','text','','inputmode="decimal" placeholder="72,4"')}${input('waist_cm','Cintura (cm)','text','','inputmode="decimal" placeholder="84"')}</div>${input('day','Dia','date',S.today,'required')}<button type="submit" class="secondary compact">${icon('plus')}Guardar medida</button></form>${block(w,'peso','kg')}${block(c,'cintura','cm')}${list.length?`<details class="measure-list"><summary>Todas as medidas, ${list.length}</summary><div class="stack">${list.slice().reverse().map(r=>`<div class="hist-line"><span>${dayLabel(r.day)}</span><b>${[r.details.weight_kg?`${dec(r.details.weight_kg)} kg`:'',r.details.waist_cm?`${dec(r.details.waist_cm)} cm`:''].filter(Boolean).join(' · ')}</b>${iconButton('x',`Apagar medida de ${dayLabel(r.day)}`,`data-archive="${r.id}"`)}</div>`).join('')}</div></details>`:'<p class="muted small">Meça sempre no mesmo horário, de preferência de manhã. A cintura mostra o shape melhor que a balança.</p>'}`);
}

/* Alimentação: favoritas, cardápio, proteína e água. */
const mealsOn = day => records('meal').filter(r=>r.day===day);
const proteinOn = day => mealsOn(day).reduce((n,r)=>n+(r.details.protein_g||0),0);
const sameDish = (a,b) => a.trim().toLowerCase()===b.trim().toLowerCase();
const favIndex = r => fit().favorites.findIndex(f=>f.meal===r.details.meal&&sameDish(f.title,r.title));
const slotNow = () => { const h=new Date().getHours(); return h<10?'cafe':h<15?'almoco':h<18?'lanche':'jantar'; };
async function addMeal(title,meal,more={}) {
  const saved=await api('save',{kind:'meal',title,day:S.day,details:{meal,notes:'',reflection:'',junk:false,protein_g:0,...more}});
  S.records=[...S.records,saved]; S.gameStale=true; render(); toast(`${title} registrado${saved.details.protein_g?`, ${saved.details.protein_g} g de proteína`:''}.`);
}
function dayMeters() {
  const t=fit().targets, protein=proteinOn(S.day), water=fit().water[S.day]||0;
  if(!t.protein_g&&!t.water_ml)return `<button type="button" class="line-link" data-targets-edit>${icon('target')}<span>Metas de proteína e água<small>Dois contadores simples para o dia</small></span>${icon('chevron-right')}</button>`;
  const meter=(label,value,goal,text,extra='')=>`<div class="meter"><div class="meter-top"><span>${label}</span><b>${text}</b></div><span class="bar ${value>=goal?'green':''}" data-p="${clamp(value/goal).toFixed(3)}"><b></b></span>${extra}</div>`;
  return `<div class="meters">${t.protein_g?meter('Proteína',protein,t.protein_g,`${protein} de ${t.protein_g} g`):''}${t.water_ml?meter('Água',water,t.water_ml,`${dec(water/1000)} de ${dec(t.water_ml/1000)} L`,`<div class="water-buttons"><button type="button" class="chip" data-water-add="250">${icon('glass-water')}+250 ml</button><button type="button" class="chip" data-water-add="500">+500 ml</button><button type="button" class="chip" data-water-add="-250" ${water?'':'disabled'} aria-label="Tirar 250 ml">${icon('minus')}</button></div>`):''}<button type="button" class="text-button" data-targets-edit>${icon('pencil')}Metas</button></div>`;
}
function foodCard() {
  const meals=mealsOn(S.day), f=fit(), planned=f.menu[S.day]||{};
  const favs=f.favorites.length?`<div class="chips fav-chips">${f.favorites.map((x,i)=>`<button type="button" class="chip" data-fav-add="${i}" title="${esc(mealNames[x.meal])}${x.protein_g?`, ${x.protein_g} g de proteína`:''}">${icon('star')}${esc(x.title)}</button>`).join('')}</div>`:'';
  const slots=Object.entries(mealNames).filter(([k])=>k!=='outro'||meals.some(r=>r.details.meal===k)).map(([key,label])=>{
    const items=meals.filter(r=>r.details.meal===key), plan=planned[key]&&!items.some(r=>sameDish(r.title,planned[key]))?`<div class="planned"><span>Planejado: <b>${esc(planned[key])}</b></span><button type="button" class="chip" data-menu-eat="${key}">${icon('check')}Comi isso</button></div>`:'';
    return `<div class="meal"><span class="meal-name">${label}</span><div>${items.map(r=>`<div class="meal-item"><button type="button" class="row-main" data-edit="${r.id}"><strong>${esc(r.title)}</strong>${r.details.protein_g||r.details.reflection?`<small>${[r.details.protein_g?`${r.details.protein_g} g de proteína`:'',esc(r.details.reflection||'')].filter(Boolean).join(' · ')}</small>`:''}</button><button type="button" class="junk star ${favIndex(r)>=0?'on':''}" data-fav-star="${r.id}" aria-pressed="${favIndex(r)>=0}" aria-label="Favoritar ${esc(r.title)}" title="Favorita">${icon('star')}</button><button type="button" class="junk ${r.details.junk?'on':''}" data-junk="${r.id}" aria-pressed="${!!r.details.junk}" aria-label="Marcar ${esc(r.title)} como besteira" title="Besteira">${icon('pizza')}</button></div>`).join('')}${plan}<button type="button" class="text-button" data-new="meal" data-meal="${key}" data-day="${S.day}">${icon('plus')}${items.length?'Mais':'Registrar'}</button></div></div>`;}).join('');
  const photo=S.settings.assistant?.configurado?`<label class="secondary compact file-label">${icon('camera')}Foto do prato<input type="file" id="meal-photo" accept="image/*"></label>`:'';
  return card('Alimentação',`${dayMeters()}${favs}${slots}${photo?`<div class="actions food-actions">${photo}</div>`:''}`,pager(S.day===S.today?'Hoje':dayLabel(S.day),'data-shift="-1"','data-shift="1"','data-today'));
}
const menuWeek = () => weekOf(S.week);
const weekDishes = () => { const m=fit().menu, seen=new Map(); for(const d of menuWeek())for(const s of ['almoco','jantar']){const dish=(m[d]?.[s]||'').trim(); if(dish&&!seen.has(dish.toLowerCase()))seen.set(dish.toLowerCase(),dish);} return [...seen.values()]; };
function menuCard() {
  const m=fit().menu, week=menuWeek(), any=weekDishes().length, thisWeek=S.week===weekStart(S.today);
  const rows=week.map(d=>`<div class="menu-row ${d===S.today?'today':''}"><span>${days[weekday(d)-1]}<small>${d.slice(-2)}</small></span><p>${esc(m[d]?.almoco||'')||'<i>—</i>'}</p><p>${esc(m[d]?.jantar||'')||'<i>—</i>'}</p></div>`).join('');
  return card('Cardápio da semana',`<div class="menu-table"><div class="menu-row menu-head"><span></span><p>Almoço</p><p>Jantar</p></div>${rows}</div><div class="actions menu-actions"><button type="button" class="secondary compact" data-menu-edit>${icon('pencil')}${any?'Editar':'Planejar'}</button>${any?`<button type="button" class="secondary compact" data-dishes-edit>${icon('carrot')}Ingredientes</button><button type="button" class="secondary compact" data-market-list>${icon('shopping-cart')}Pôr na lista de compras</button>`:''}${S.settings.assistant?.configurado?`<button type="button" class="secondary compact" data-menu-ask>${icon('sparkles')}Pedir ao assistente</button>`:''}</div>`,pager(thisWeek?'Esta semana':`${dayLabel(week[0])} a ${dayLabel(week[6])}`,'data-week-shift="-1"','data-week-shift="1"','data-this-week'));
}
function menuSheet() {
  const f=fit(), week=menuWeek(), known=[...new Set([...f.favorites.filter(x=>['almoco','jantar'].includes(x.meal)).map(x=>x.title),...Object.values(f.menu).flatMap(x=>Object.values(x))])];
  sheet(`Cardápio, ${dayLabel(week[0])} a ${dayLabel(week[6])}`,`<form id="menu-form"><datalist id="dish-list">${known.map(x=>`<option value="${esc(x)}">`).join('')}</datalist>${week.map(d=>`<fieldset class="menu-day"><legend>${days[weekday(d)-1]}, ${dayLabel(d)}</legend><div class="form-grid"><input name="m:${d}:almoco" list="dish-list" maxlength="120" placeholder="Almoço" aria-label="Almoço de ${dayLabel(d)}" value="${esc(f.menu[d]?.almoco||'')}"><input name="m:${d}:jantar" list="dish-list" maxlength="120" placeholder="Jantar" aria-label="Jantar de ${dayLabel(d)}" value="${esc(f.menu[d]?.jantar||'')}"></div></fieldset>`).join('')}<p class="error" role="alert"></p><div class="actions"><button type="button" class="secondary close-dialog">Cancelar</button><button type="submit" class="primary">Salvar cardápio</button></div></form>`,true);
}
function dishesSheet() {
  const f=fit(), list=weekDishes();
  sheet('Ingredientes dos pratos',`<form id="dishes-form"><p class="muted small">Separe por vírgula. Fica guardado para as próximas semanas e vira a lista de mercado.</p>${list.map((dish,i)=>`<label>${esc(dish)}<input type="hidden" name="dish" value="${esc(dish)}"><input name="ing" maxlength="600" placeholder="arroz, feijão, frango" value="${esc(f.dishes[dish.toLowerCase()]||'')}"></label>`).join('')}<p class="error" role="alert"></p><div class="actions"><button type="button" class="secondary close-dialog">Cancelar</button><button type="submit" class="primary">Salvar</button></div></form>`,true);
}
async function marketList() {
  const out=shopPut(await api('shopping',{from_menu:true,week_of:S.week}));
  toast(out.missing.length?`Na lista. ${plural(out.missing.length,'prato está','pratos estão')} sem ingredientes: ${out.missing.join(', ')}.`:'Ingredientes da semana na lista de compras.');
}
function foodWeekCard() {
  const t=fit().targets, daysSoFar=weekOf(S.today).filter(d=>d<=S.today), junk=junkMap(), clean=daysSoFar.filter(d=>!junk[d]).length;
  const since=[shift(S.today,-27),statsFrom()].sort()[1], bySlot={}; records('meal').filter(r=>r.details.junk&&r.day>=since&&r.day<=S.today).forEach(r=>bySlot[r.details.meal]=(bySlot[r.details.meal]||0)+1);
  const top=Object.entries(bySlot).sort((a,b)=>b[1]-a[1])[0];
  const lines=[`<li>${icon('shield-check')}<span><b>${clean} de ${plural(daysSoFar.length,'dia','dias')}</b> sem besteira nesta semana.</span></li>`,
    `<li>${icon('pizza')}<span>${top?`A besteira aparece mais em <b>${mealNames[top[0]].toLowerCase()}</b>: ${plural(top[1],'vez','vezes')} em 4 semanas.`:'Nenhuma besteira registrada em 4 semanas.'}</span></li>`];
  if(t.protein_g)lines.push(`<li>${icon('beef')}<span>Proteína: meta batida em <b>${daysSoFar.filter(d=>proteinOn(d)>=t.protein_g).length} de ${daysSoFar.length}</b>.</span></li>`);
  if(t.water_ml)lines.push(`<li>${icon('glass-water')}<span>Água: meta batida em <b>${daysSoFar.filter(d=>(fit().water[d]||0)>=t.water_ml).length} de ${daysSoFar.length}</b>.</span></li>`);
  return card('Sua semana na comida',`<ul class="week-lines">${lines.join('')}</ul>`);
}
async function shrinkPhoto(file,side=1024) {
  const img=await createImageBitmap(file).catch(()=>null); if(!img)throw new Error('Não consegui ler essa imagem.');
  const k=Math.min(1,side/Math.max(img.width,img.height)), c=document.createElement('canvas'); c.width=Math.round(img.width*k); c.height=Math.round(img.height*k);
  c.getContext('2d').drawImage(img,0,0,c.width,c.height); return c.toDataURL('image/jpeg',.82).split(',')[1];
}
async function mealPhoto(file) {
  status('saving'); toast('Olhando a foto...');
  try { const guess=await api('meal_photo',{image:await shrinkPhoto(file)}); status(''); openEditor('meal',null,{day:S.day,meal:slotNow(),title:guess.title,protein_g:guess.protein_g,junk:guess.junk}); toast('Confira e salve.'); }
  catch(e) { status(''); throw e; }
}

function fitView() {
  const week=weekOf(S.week), all=records('workout'), plan=week.flatMap(d=>all.filter(r=>onBoardDay(r,d)).map(r=>({r,d})));
  const ok=plan.filter(x=>done(x.r,x.d)), minutes=ok.reduce((n,x)=>n+(x.r.details.duration_min||0),0), thisWeek=S.week===weekStart(S.today);
  const parts=[['treino','Treino','treino'],['comida','Alimentação','alimentacao']].filter(x=>modOn(x[2]));
  if(!parts.some(x=>x[0]===S.fitTab))S.fitTab=parts[0][0];
  const seg=parts.length>1?tabs('fit-tab',S.fitTab,parts):'';
  if(S.fitTab==='comida') {
    const junk=junkMap(), range=Array.from({length:60},(_,i)=>shift(S.today,i-59)); let clean=0; for(const d of [...range].reverse()){if(junk[d]||d<statsFrom())break;clean++;}
    const sweets=card('Dias sem besteira',`<p class="figure"><strong>${clean}${clean===60?'+':''}</strong><span>${clean===1?'dia limpo':'dias limpos'} seguidos</span></p>${squares(range.map(d=>d<statsFrom()?{day:d,ratio:null,title:`${dayLabel(d)}: antes do começo`}:({day:d,ratio:junk[d]?0:1,cls:junk[d]?'junk-day':'green',title:junk[d]?`${dayLabel(d)}: ${junk[d].join(', ')}`:`${dayLabel(d)}, limpo`})))}<p class="muted small">Quadrado aceso é dia limpo. Conta só o que foi registrado, nos últimos 60 dias. ${sinceNote(60)}</p>`);
    return `${head('Fit','',iconButton('plus','Registrar refeição',`data-new="meal" data-meal="${slotNow()}" data-day="${S.day}"`))}${seg}<div class="two"><div>${foodCard()}${menuCard()}</div><div>${shoppingCard()}${foodWeekCard()}${sweets}</div></div>`;
  }
  const tiles=`<div class="fit-week">${week.map(d=>{const items=plan.filter(x=>x.d===d),good=items.length&&items.every(x=>done(x.r,d));return `<div class="fit-day ${good?'lit':''} ${items.length?'':'rest'} ${d===S.today?'today':''}"><small>${days[weekday(d)-1]}</small>${icon(items[0]?activityIcons[items[0].r.details.activity]||'activity':'moon-star')}</div>`;}).join('')}</div>`;
  const training=card('Treino da semana',`<p class="figure"><strong>${ok.length}</strong><span>de ${plural(plan.length,'treino','treinos')}${minutes?`, ${minutes} min`:''}</span></p>${tiles}<div class="stack">${plan.map(({r,d})=>`<div class="dated ${d===S.today?'today':''}"><span>${days[weekday(d)-1]}</span>${row(r,d,{grip:true,plain:true})}</div>`).join('')||empty('Nenhum treino nesta semana.','workout')}${week.flatMap(d=>movedAway(d).filter(r=>r.kind==='workout').map(r=>awayLine(r,d))).join('')}</div>`,pager(thisWeek?'Esta semana':`${dayLabel(week[0])} a ${dayLabel(week[6])}`,'data-week-shift="-1"','data-week-shift="1"','data-this-week'));
  const today=all.find(r=>r.details.activity==='forca'&&r.details.routine&&due(r,S.today)&&!done(r,S.today)&&fit().routines.some(x=>x.id===r.details.routine));
  const go=S.train?`<button type="button" class="primary full train-go" data-train-open>${icon('play')}Continuar ${esc(S.train.name)}</button>`:today?`<button type="button" class="primary full train-go" data-ficha-start="${today.details.routine}">${icon('play')}Começar ${esc(fit().routines.find(x=>x.id===today.details.routine).name)}</button>`:'';
  const strava=S.settings.strava?.conectado;
  const links=`<div class="links">${modOn('evolucao')?`<button type="button" class="line-link" data-view="progress">${icon('camera')}<span>Evolução: foto, peso e cintura</span>${icon('chevron-right')}</button>`:''}<button type="button" class="line-link" ${strava?'data-strava="sync"':'data-view="settings"'}>${icon('activity')}<span>${strava?'Sincronizar o Strava':'Conectar o Strava'}</span>${icon('chevron-right')}</button></div>`;
  return `${head('Fit','',iconButton('plus','Registrar treino avulso','data-new="workout"'))}${seg}${go}<div class="two"><div>${training}${fichasCard()}</div><div>${loadsCard()}${runCard()}${links}</div></div>`;
}

/* ---- Dinheiro ---- */
function networthLine() {
  const line=side('snapshot').map(r=>({id:r.id,day:r.day,accounts:r.details.accounts,cash:r.details.accounts.filter(a=>a.type!=='investimento').reduce((n,a)=>n+a.amount_cents,0),invested:r.details.accounts.filter(a=>a.type==='investimento').reduce((n,a)=>n+a.amount_cents,0)})).sort((a,b)=>a.day.localeCompare(b.day));
  return line.map(x=>({...x,total:x.cash+x.invested}));
}
function lineChart(line) {
  const t0=dateObject(line[0].day), span=Math.max(1,dateObject(line.at(-1).day)-t0), max=Math.max(...line.map(x=>x.total)), min=Math.min(...line.map(x=>x.total)), pad=(max-min)||max||1;
  const at=line.map(x=>[8+304*(dateObject(x.day)-t0)/span,82-64*(x.total-min)/pad]), path=at.map((p,i)=>`${i?'L':'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('');
  return `<svg class="chart" viewBox="0 0 320 96" role="img" aria-label="Patrimônio de ${currency(line[0].total)} em ${dayLabel(line[0].day)} a ${currency(line.at(-1).total)} em ${dayLabel(line.at(-1).day)}"><path class="chart-area" d="${path}L${at.at(-1)[0].toFixed(1)} 96L${at[0][0].toFixed(1)} 96Z"/><path class="chart-line" d="${path}"/>${at.map((p,i)=>`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${i===at.length-1?4.5:2.5}"><title>${dayLabel(line[i].day)}: ${currency(line[i].total)}</title></circle>`).join('')}</svg><div class="chart-ends"><span>${dayLabel(line[0].day)}</span><span>${dayLabel(line.at(-1).day)}</span></div>`;
}
function moneyView() {
  const f=financial(), before=financial(shiftMonth(S.month,-1)).expense; let items=f.tx.filter(match);
  if(['income','expense'].includes(S.filter))items=items.filter(r=>r.details.direction===S.filter);
  else if(S.filter.startsWith('cat:'))items=items.filter(r=>r.details.category===S.filter.slice(4)&&r.details.direction==='expense');
  const cats={}; f.tx.filter(r=>r.details.direction==='expense').forEach(r=>cats[r.details.category]=(cats[r.details.category]||0)+r.details.amount_cents);
  const top=Object.entries(cats).sort((a,b)=>b[1]-a[1]), max=top[0]?.[1]||1, diff=before&&S.month<=S.today.slice(0,7)?f.expense-before:0;
  const spent=card('',`<p class="label">Saiu em ${esc(monthName(S.month,false))}</p><p class="money-hero">${currency(f.expense)}</p>${diff?`<p class="muted small">${currency(Math.abs(diff))} ${diff<0?'a menos':'a mais'} que em ${esc(monthName(shiftMonth(S.month,-1),false))}</p>`:''}<dl class="pair"><div><dt>Entrou</dt><dd class="positive">${currency(f.income)}</dd></div><div><dt>Saldo acumulado</dt><dd>${currency(f.balance)}</dd></div></dl>`,'','hero-card');
  const lim=S.settings.budgets||{}; Object.keys(lim).forEach(c=>{if(!(c in cats))top.push([c,0]);});
  const catLine=([c,v])=>{const l=lim[c],r=l?v/l:0;return `<button type="button" class="cat ${S.filter===`cat:${c}`?'on':''} ${l&&r>1?'over':l&&r>=.8?'near':''}" data-filter="${S.filter===`cat:${c}`?'all':`cat:${esc(c)}`}"><span>${esc(c)}${l?`<small>${r>1?`${currency(v-l)} acima do limite`:`sobram ${currency(l-v)}`}</small>`:''}</span><b>${currency(v)}${l?`<small> de ${currency(l)}</small>`:''}</b>${bar(l?r:v/max,l?(r>1?'red':r>=.8?'orange':'green'):'volt')}</button>`;};
  const alert=S.month===S.today.slice(0,7)?Object.entries(lim).filter(([c,l])=>(cats[c]||0)>=l*.8):[];
  const byCat=card('Por categoria',`${alert.length?`<p class="budget-alert">${icon('triangle-alert')}${alert.map(([c,l])=>`${esc(c)}: ${(cats[c]||0)>l?'passou do limite':`${pct((cats[c]||0)/l)} do limite`}`).join(' · ')}</p>`:''}${top.length?`<div class="cats">${top.map(catLine).join('')}</div>`:empty('Nenhuma saída neste mês.')}`,`<button type="button" class="chip" data-budget-edit>${icon('gauge')}Orçamento</button>`);
  const line=networthLine(), last=line.at(-1);
  const worth=card('Patrimônio',last?`<p class="money-hero small-hero">${currency(last.total)}</p><dl class="pair"><div><dt>Em conta</dt><dd>${currency(last.cash)}</dd></div><div><dt>Investido</dt><dd>${currency(last.invested)}</dd></div></dl>${line.length>1?lineChart(line):''}<p class="muted small">Última foto em ${dayLabel(last.day)}.</p>`:`<div class="empty"><p>Diga quanto tem em cada conta e o app guarda a foto com a data.</p></div>`,`<button type="button" class="chip" data-snapshot>${icon('camera')}${last?'Atualizar':'Primeira foto'}</button>`);
  const list=card('Lançamentos',`<div class="bar-line">${tabs('filter',S.filter,[['all','Todos'],['income','Entradas'],['expense','Saídas']])}<label class="search">${icon('search')}<input id="search" type="search" placeholder="Buscar" value="${esc(S.search)}" aria-label="Buscar lançamentos"></label></div>${items.map(r=>`<button type="button" class="tx" data-edit="${r.id}"><span>${esc(r.title)}<small>${esc(r.details.category)}</small></span><b class="${r.details.direction==='income'?'positive':''}">${r.details.direction==='income'?'+ ':''}${currency(r.details.amount_cents)}</b></button>`).join('')||empty('Nenhum lançamento aqui.','transaction')}${f.tx.length?`<button type="button" class="text-button" data-export-csv>${icon('download')}Exportar CSV</button>`:''}`);
  return `${head('Dinheiro','',iconButton('plus','Novo lançamento','data-new="transaction"'))}<div class="bar-line">${pager(esc(monthName(S.month)),'data-month-shift="-1"','data-month-shift="1"','data-this-month')}<button type="button" class="secondary compact" data-statement>${icon('file-up')}Importar do Nubank</button></div><div class="two">${`<div>${spent}${byCat}</div><div>${worth}${list}</div>`}</div>`;
}

// Quantos itens faltam hoje, no ícone do app (iPhone com o app na tela de início).
function updateBadge() {
  if(!('setAppBadge' in navigator)||!S.records.length)return;
  const g=todayGroups(S.today), n=[...g.morning,...g.middle,...g.night,...g.work].filter(r=>!closed(r,S.today)).length;
  (n?navigator.setAppBadge(n):navigator.clearAppBadge()).catch(()=>{});
}

// ---------- Férias ----------
const vacationKinds = {trabalho:'Tarefas de trabalho',tarefas:'Outras tarefas',habitos:'Hábitos',treinos:'Treinos'};
const onVacation = (day=S.today) => { const v=S.settings.vacation; return v&&day>=v.from&&day<=v.to?v:null; };
function vacationBanner() {
  const v=onVacation(); if(!v)return '';
  return `<button type="button" class="vacation-banner" data-view="settings">${icon('palmtree')}<span>De férias até ${dayLabel(v.to)}<small>Pausado: ${v.kinds.map(k=>vacationKinds[k].toLowerCase()).join(', ')}</small></span>${icon('chevron-right')}</button>`;
}
function vacationCard() {
  const v=S.settings.vacation, soon=v&&v.to>=S.today;
  const body=soon?`<p class="figure-line">${icon('palmtree')}<span>${v.from<=S.today?'De férias':'Férias marcadas'} de ${dayLabel(v.from)} a ${dayLabel(v.to)}</span></p><p class="muted small">Pausado: ${v.kinds.map(k=>vacationKinds[k].toLowerCase()).join(', ')}. Esses dias saem da conta e não quebram sequência.</p><div class="actions"><button type="button" class="secondary compact" data-vacation-off>${v.from<=S.today?'Voltar das férias':'Desmarcar'}</button></div>`
    :`<form id="vacation-form"><div class="form-grid">${input('from','Saio em','date',S.today,'required')}${input('to','Volto em','date',shift(S.today,14),'required')}</div><fieldset class="checks"><legend>O que pausar</legend>${Object.entries(vacationKinds).map(([k,l])=>`<label class="check"><input type="checkbox" name="kinds" value="${k}" ${k==='trabalho'?'checked':''}><span>${l}</span></label>`).join('')}</fieldset><p class="muted small">O que ficar pausado sai da conta nesses dias e não quebra sequência.</p><button class="primary compact" type="submit">${icon('palmtree')}Marcar férias</button></form>`;
  return card('Modo férias',body);
}

// ---------- Lembretes no celular ----------
const b64uBytes = s => Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')+'==='.slice((s.length+3)%4)),c=>c.charCodeAt(0));
function remindersCard() {
  const r=S.settings.reminders||{}, devices=S.settings.push?.devices||0, can='PushManager' in window&&'serviceWorker' in navigator&&'Notification' in window;
  const ios=/iphone|ipad/i.test(navigator.userAgent), installed=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
  if(!can||(ios&&!installed))return card('Lembretes no celular',`<p class="muted">${ios?'No iPhone, os lembretes só funcionam com o app na tela de início: no Safari, toque em Compartilhar e depois em Adicionar à Tela de Início. Abra por lá e volte aqui.':'Este navegador não recebe notificações.'}</p>${devices?`<p class="muted small">Ligados em ${plural(devices,'aparelho','aparelhos')}.</p>`:''}`);
  const on=r.on&&devices&&Notification.permission==='granted';
  if(!on)return card('Lembretes no celular',`<p class="muted">Um aviso de manhã com o dia, outro à noite se faltar algo para fechar, e o resumo da semana no domingo.</p><div class="actions"><button type="button" class="primary compact" data-push-on>${icon('bell-ring')}Ligar lembretes</button></div>`);
  return card('Lembretes no celular',`<form id="reminders-form"><div class="form-grid">${input('morning','Manhã','time',r.morning||'07:30')}${input('evening','Noite','time',r.evening||'21:00')}</div><label class="switch"><span>Resumo da semana<small>Domingo, às 19h</small></span><input type="checkbox" name="weekly" ${r.weekly!==false?'checked':''}><i></i></label><div class="actions"><button class="primary compact" type="submit">Salvar</button><button type="button" class="secondary compact" data-push-test>${icon('bell')}Testar</button><button type="button" class="text-button danger" data-push-off>Desligar</button></div><p class="muted small">Ligados em ${plural(devices,'aparelho','aparelhos')}.</p></form>`);
}
function budgetSheet() {
  const lim=S.settings.budgets||{}, spent=records('transaction').filter(r=>r.details.direction==='expense').map(r=>r.details.category), cats=[...new Set([...Object.keys(lim),...spent,...S.settings.categories])].filter(Boolean);
  sheet('Orçamento do mês',`<form id="budget-form" class="budget-form"><p class="muted small">Quanto pode sair por mês em cada categoria. Vazio fica sem limite.</p>${cats.map(c=>`<label class="budget-line"><span>${esc(c)}</span><input name="b:${esc(c)}" inputmode="decimal" placeholder="sem limite" value="${lim[c]?(lim[c]/100).toFixed(2).replace('.',','):''}"></label>`).join('')}<button class="primary" type="submit">Salvar</button></form>`,true);
}
async function pushOn() {
  if(await Notification.requestPermission()!=='granted')return toast('Sem permissão, o celular não deixa avisar. Libere nos ajustes do aparelho.');
  const reg=await navigator.serviceWorker.ready, key=(await api('push_key')).key;
  let sub=await reg.pushManager.getSubscription();
  if(sub&&!sub.options?.applicationServerKey)await sub.unsubscribe().then(()=>sub=null);
  sub=sub||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64uBytes(key)});
  const res=await api('push_subscribe',{subscription:sub.toJSON()});
  S.settings.push={devices:res.devices}; S.settings.reminders={...(S.settings.reminders||{}),on:true}; render(); toast('Lembretes ligados.');
}

// ---------- Resumo da semana ----------
function weekReport(day) {
  const week=weekOf(day), w=weekTotals(day), list=[...records('habit'),...records('task'),...records('workout')].filter(repeats);
  let missed=0; const why={}, rate=[];
  for(const r of list){let due_=0,ok=0;for(const d of week){if(d>S.today||!due(r,d))continue;due_++;if(done(r,d))ok++;if(missed_(r,d)){missed++;const y=r.details.missed_why?.[d];if(y)why[y]=(why[y]||0)+1;}}if(due_>=2)rate.push({r,ratio:ok/due_,due:due_,ok});}
  rate.sort((a,b)=>b.ratio-a.ratio||b.due-a.due);
  return {w,missed,why:Object.entries(why).sort((a,b)=>b[1]-a[1])[0],best:rate[0],worst:rate.filter(x=>x.ratio<.6).at(-1),full:w.days.filter(d=>d.possible&&d.earned>=d.possible).length};
}
const missed_ = (r,d) => missed(r,d);
const reasons = {cansaco:'cansaço',tempo:'falta de tempo',esqueci:'esquecimento',saude:'saúde',outro:'outro motivo'};
function weekCard() {
  const wd=weekday(S.today); if(S.day!==S.today||(wd!==7&&wd!==1))return '';
  const day=wd===7?S.today:shift(S.today,-1), key=weekStart(day); if(localStorage.getItem('cv-week-seen')===key)return '';
  const x=weekReport(day), hit=x.w.target&&x.w.earned>=x.w.target;
  if(!x.w.target)return '';
  const lines=[`<li>${icon('target')}<span><b>${num(x.w.earned)}</b> de ${num(x.w.target)} pontos${hit?', semana batida':''}</span></li>`,
    x.full?`<li>${icon('calendar-check')}<span>${plural(x.full,'dia fechado','dias fechados')} por completo</span></li>`:'',
    x.best?`<li>${icon('flame')}<span>Mais firme: <b>${esc(x.best.r.title)}</b>, ${x.best.ok} de ${x.best.due}</span></li>`:'',
    x.worst&&x.worst!==x.best?`<li>${icon('trending-down')}<span>Mais difícil: <b>${esc(x.worst.r.title)}</b>, ${x.worst.ok} de ${x.worst.due}</span></li>`:'',
    x.missed?`<li>${icon('x')}<span>${plural(x.missed,'vez','vezes')} "não fiz"${x.why?`, mais por ${reasons[x.why[0]]}`:''}</span></li>`:''].join('');
  const ask=`Me ajuda a fechar a semana e planejar a próxima. Fiz ${x.w.earned} de ${x.w.target} pontos${x.best?`, o mais firme foi ${x.best.r.title}`:''}${x.worst?`, o mais difícil foi ${x.worst.r.title}`:''}.`;
  return `<section class="card week-card"><header class="card-head"><h2>${wd===7?'Sua semana':'Semana passada'}</h2><button type="button" class="icon-button" data-week-hide="${key}" aria-label="Fechar resumo">${icon('x')}</button></header><ul class="week-lines">${lines}</ul><button type="button" class="chip" data-week-talk="${esc(ask)}" data-week-key="${key}">${icon('sparkles')}Planejar a próxima com o assistente</button></section>`;
}

// ---------- Padrões ----------
function patterns() {
  const end=shift(S.today,-1), span=Array.from({length:56},(_,i)=>shift(end,-i)).reverse().filter(d=>d>=statsFrom()), out=[], when=sinceNote(56)?`desde ${dayLabel(statsFrom())}`:'nas últimas 8 semanas';
  const habits=records('habit').filter(repeats);
  let best=null;
  for(const r of habits){
    const per=Array.from({length:7},()=>({due:0,ok:0})); let due_=0,ok=0;
    for(const d of span){if(!due(r,d))continue;const w=weekday(d)-1;per[w].due++;due_++;if(done(r,d)){per[w].ok++;ok++;}}
    if(due_<10)continue;
    const all=ok/due_; if(!best||all>best.all)best={r,all};
    const weak=per.map((p,i)=>({...p,i,ratio:p.due?p.ok/p.due:1})).filter(p=>p.due>=3&&p.ratio<=all-.3).sort((a,b)=>a.ratio-b.ratio)[0];
    if(weak)out.push(`<li>${icon('calendar-x')}<span><b>${esc(r.title)}</b> costuma falhar ${weak.i>=5?'aos':'às'} ${dayNames[weak.i].toLowerCase()}s: ${weak.ok} de ${weak.due}, contra ${pct(all)} nos outros dias.</span></li>`);
  }
  if(best&&best.all>=.7)out.unshift(`<li>${icon('flame')}<span><b>${esc(best.r.title)}</b> é o seu hábito mais firme: ${pct(best.all)} ${when}.</span></li>`);
  const why={}; for(const r of [...habits,...records('task'),...records('workout')])for(const [d,y] of Object.entries(r.details.missed_why||{}))if(d>=span[0])why[y]=(why[y]||0)+1;
  const top=Object.entries(why).sort((a,b)=>b[1]-a[1])[0];
  if(top&&top[1]>=2)out.push(`<li>${icon('battery-low')}<span>O que mais atrapalha: <b>${reasons[top[0]]}</b>, ${top[1]} vezes.</span></li>`);
  const junk=new Set(records('meal').filter(r=>r.details.junk).map(r=>r.day)), trained=new Set();
  for(const r of records('workout')){(r.details.completed_dates||[]).forEach(d=>trained.add(d));if(!repeats(r)&&r.status==='done')trained.add(r.details.completed_at||r.day);}
  const ate=new Set(records('meal').map(r=>r.day)), tDays=span.filter(d=>trained.has(d)&&ate.has(d)), rDays=span.filter(d=>!trained.has(d)&&ate.has(d));
  if(tDays.length>=4&&rDays.length>=4){const a=tDays.filter(d=>junk.has(d)).length/tDays.length,b=rDays.filter(d=>junk.has(d)).length/rDays.length;
    if(b-a>=.15)out.push(`<li>${icon('salad')}<span>Nos dias de treino você come melhor: besteira em ${pct(a)} deles, contra ${pct(b)} nos outros.</span></li>`);
    else if(a-b>=.15)out.push(`<li>${icon('pizza')}<span>Depois de treinar a besteira aparece mais: ${pct(a)} dos dias de treino, contra ${pct(b)}.</span></li>`);}
  return card('Padrões',out.length?`<ul class="week-lines">${out.slice(0,5).join('')}</ul><p class="muted small">${sinceNote(56)||'Das últimas 8 semanas.'}</p>`:'<p class="muted">'+(sinceNote(56)?sinceNote(56)+' ':'')+'Ainda é pouco dado. Com umas semanas de uso, aparece aqui o que funciona e o que atrapalha.</p>');
}

// ---------- Meta com número ----------
function goalCount(g) {
  const r=find(g.id), d=r?.details||{}; if(!d.target)return '';
  const count=d.count||0, left=Math.max(0,d.target-count), end=g.day||`${S.today.slice(0,4)}-12-31`;
  const start=g.scope==='ano'?`${end.slice(0,4)}-01-01`:(r.created_at||S.today).slice(0,10);
  const total=Math.max(1,(new Date(end)-new Date(start))/864e5), gone=clamp((new Date(S.today)-new Date(start))/864e5/total), expected=d.target*gone;
  const months=Math.max(1,Math.ceil((new Date(end)-new Date(S.today))/864e5/30.4));
  const pace=!left?pill('Número batido','green','trophy'):S.today<start?'':count>=expected?pill('No ritmo','green','check'):pill(`${Math.ceil(left/months)} por mês até lá`,'volt');
  return `<div class="goal-count"><p><b>${num(count)}</b> de ${num(d.target)} ${esc(d.unit||'')}</p><button type="button" class="chip" data-goal-inc="${g.id}" aria-label="Somar 1 em ${esc(g.title)}">${icon('plus')}1</button></div>${bar(count/d.target,left?'volt':'green')}${pace?`<div class="goal-pace">${pace}</div>`:''}`;
}

/* ---- Você ---- */
async function loadGame() {
  if(S.gameLoading)return; S.gameLoading=true; S.gameStale=false; S.reviews={};
  try { [S.game,S.goals]=await Promise.all([api('game'),api('goals',undefined,{year:S.today.slice(0,4)})]); if(['you','today','painel'].includes(S.view))render(); }
  catch(e){ toast(e.message); } finally { S.gameLoading=false; }
}
const paceLabel = {adiantado:['Adiantado','green','trending-up'],no_caminho:['No caminho','volt','move-right'],atrasado:['Atrasado','red','trending-down']};
function halfArc(ratio,big,small,tone='') {
  const r=130,d=arc(r,180,360);
  return `<div class="half ${tone}"><svg viewBox="28 28 284 156" aria-hidden="true"><path class="track" d="${d}"/>${ratio?`<path class="fill" d="${d}" pathLength="100" stroke-dasharray="${(clamp(ratio)*100).toFixed(1)} 200"/>`:''}</svg><div><strong>${big}</strong><span>${small}</span></div></div>`;
}
function challengeCard() {
  const c=S.game.challenge, edit=`<button type="button" class="text-button" data-challenge>${c?'Trocar':'Montar'}</button>`;
  if(!c)return card('Desafio',`<div class="empty"><p>Escolha os hábitos e um período. O placar conta dias cumpridos, não seguidos: furar um dia não zera nada.</p><button type="button" class="primary" data-challenge>${icon('zap')}Montar desafio de 60 dias</button></div>`);
  const names=c.habit_ids.map(id=>find(id)?.title).filter(Boolean).join(', '), wait=between(S.today,c.start);
  return card(esc(c.title),`${halfArc(c.kept/c.days,`${c.kept}/${c.days}`,wait>0?`começa em ${plural(wait,'dia','dias')}`:c.finished?'desafio encerrado':'dias cumpridos',c.kept>=c.days?'green':'')}${squares(c.grid.map(d=>({...d,cls:d.day>S.today?'wait':d.day===S.today?'now':''})))}<p class="muted small">${esc(names)}. Até ${dayLabel(c.end)}.</p>`,edit);
}
function progressoTab() {
  const g=S.game, low=[...g.week_pattern].filter(x=>x.ratio!==null).sort((a,b)=>a.ratio-b.ratio)[0];
  return `<div class="two"><div>${monthCard()}${challengeCard()}${patterns()}${card('Últimos 60 dias',`${squares(g.map.map(d=>({...d,title:`${dayLabel(d.day)}: ${d.day<statsFrom()?'antes do começo':d.ratio===null?'sem nada marcado':pct(d.ratio)}`})))}<p class="muted small">Mais aceso, mais coisa feita. ${sinceNote(60)}</p>`)}</div><div>${card('Áreas da vida',g.areas.length?`<div class="areas">${g.areas.map(a=>`<div class="area" data-area="${a.area}">${icon(lifeAreas[a.area][1])}<span>${lifeAreas[a.area][0]}</span><b>${pct(a.ratio)}</b>${bar(a.ratio,'tint')}</div>`).join('')}</div><p class="muted small">Ritmo dos últimos 30 dias. Sobe e desce com a fase, não é nota. ${sinceNote(30)}</p>`:empty('Aparece quando houver hábitos e tarefas.'))}${card('Padrão da semana',`<div class="pattern">${g.week_pattern.map(x=>`<div><span>${dayNames[x.weekday-1]}</span>${bar(x.ratio||0,'volt')}<b>${x.ratio===null?'':pct(x.ratio)}</b></div>`).join('')}</div>${low&&low.ratio<.7?`<p class="muted small">${dayNames[low.weekday-1]} é o dia que mais pede folga no plano.</p>`:''}${sinceNote(56)?`<p class="muted small">${sinceNote(56)}</p>`:''}`)}</div></div>`;
}
function goalCard(g) {
  const r=find(g.id); if(!r)return '';
  const m=g.milestones, y=g.day.slice(0,4), future=g.scope==='ano'&&y>S.today.slice(0,4), wait=future?Math.round((new Date(`${y}-01-01`)-new Date(S.today))/864e5):0, p=!future&&g.status&&paceLabel[g.status];
  return `<article class="card goal"><header><button type="button" class="row-main" data-edit="${g.id}"><strong>${esc(g.title)}</strong><small>${g.scope==='ano'?`Meta de ${g.day.slice(0,4)}`:g.day?`Até ${dayLabel(g.day)}`:'Sem prazo'}</small></button>${tick(r,S.today)}</header>${goalCount(g)}${m.length?`<ol class="stones">${m.map((x,i)=>`<li class="${x.done?'lit':i===g.current?'now':''}"><button type="button" data-stone="${i}" data-goal="${g.id}" aria-pressed="${x.done}" aria-label="${x.done?'Reabrir':'Concluir'} marco ${esc(x.title)}"><i></i></button><span>${esc(x.title)}${x.day&&!x.done?`<small>${deadline(x.day)}</small>`:''}</span></li>`).join('')}</ol>`:''}<footer>${p?pill(p[0],p[1],p[2]):''}${future?pill(`Começa em ${plural(wait,'dia','dias')}`,'','calendar'):g.days_left!==null&&g.days_left>=0?pill(plural(g.days_left,'dia','dias')):''}${g.linked.length?`<small>${icon('link-2')}${esc(g.linked.map(h=>h.title).join(', '))}</small>`:`<button type="button" class="text-button" data-edit="${g.id}">Ligar a hábitos</button>`}</footer></article>`;
}
function metasTab() {
  const gy=goalYear(), past=S.game.goals.filter(pastGoal), year=S.game.goals.filter(g=>g.scope==='ano'&&!pastGoal(g)), goals=S.game.goals.filter(g=>g.scope!=='ano'), {trophies=[],hall=[]}=S.goals||{};
  const years=[...new Set(past.map(g=>g.day.slice(0,4)))];
  const left=past.length?`<section class="group"><header class="group-head"><h2>${years.length===1?`${years[0]}, o que ficou`:'Anos anteriores'}</h2><span>${past.length}</span></header><p class="lead">Não deu desta vez, e tudo bem. Leve para ${gy} o que ainda importa.</p><div class="grid">${past.map(g=>`<article class="card goal old"><header><button type="button" class="row-main" data-edit="${g.id}"><strong>${esc(g.title)}</strong><small>Meta de ${g.day.slice(0,4)}</small></button></header><footer><button type="button" class="chip" data-carry="${g.id}">${icon('arrow-right')}Levar para ${gy}</button></footer></article>`).join('')}</div></section>`:'';
  return `<section class="group"><header class="group-head"><h2>Metas de ${gy}</h2>${iconButton('plus','Nova meta do ano','data-new="goal" data-scope="ano"')}</header><div class="grid">${year.map(goalCard).join('')||empty('Uma meta grande por vez já muda o ano.','goal','data-scope="ano"')}</div></section><section class="group"><header class="group-head"><h2>Objetivos</h2>${iconButton('plus','Novo objetivo','data-new="goal"')}</header><div class="grid">${goals.map(goalCard).join('')||empty('Objetivos cabem em um trimestre.','goal')}</div></section>${left}${trophies.length?`<section class="group"><header class="group-head"><h2>Troféus de ${S.today.slice(0,4)}</h2><span>${trophies.length}</span></header>${trophies.map(r=>`<div class="trophy">${icon('trophy')}<button type="button" class="row-main" data-edit="${r.id}"><strong>${esc(r.title)}</strong><small>${dayLabel(r.details.completed_at)}</small></button></div>`).join('')}</section>`:''}${hall.length?`<details class="hall"><summary>Antes de 2027, ${plural(hall.length,'conquista','conquistas')}</summary>${hall.map(r=>`<div class="trophy old">${icon('medal')}<button type="button" class="row-main" data-edit="${r.id}"><strong>${esc(r.title)}</strong></button></div>`).join('')}</details>`:''}`;
}
function lojaTab() {
  const w=S.wallet, list=side('reward').sort((a,b)=>a.details.price-b.details.price), waiting=w.season_start>S.today;
  const suggest=[].filter(([t])=>!list.some(r=>r.title.toLowerCase()===t.toLowerCase()));
  return `<div class="two"><div><section class="card wallet"><p class="label">Seu saldo</p><p class="wallet-num">${num(w.balance)}<span>pontos</span></p>${waiting?`<p class="muted small">A carteira abre em ${dayLabel(w.season_start)} de ${w.season_start.slice(0,4)}. Até lá os pontos valem para a meta da semana.</p>`:`<dl class="pair"><div><dt>Ganhos</dt><dd>${num(w.earned)}</dd></div><div><dt>Bônus de semana</dt><dd>${num(w.bonus)}</dd></div><div><dt>Trocados</dt><dd>${num(w.spent)}</dd></div></dl>`}</section></div><section class="group"><header class="group-head"><h2>Recompensas</h2>${iconButton('plus','Nova recompensa','data-new="reward"')}</header>${list.map(r=>{const price=r.details.price,left=price-w.balance;return `<article class="card reward ${left<=0?'ready':''}"><button type="button" class="row-main" data-edit="${r.id}"><strong>${esc(r.title)}</strong><small>${num(price)} pontos</small></button>${left<=0?`<button type="button" class="primary compact" data-redeem="${r.id}">Trocar</button>`:`<span class="left">faltam ${num(left)}</span>`}${bar(clamp(w.balance/price),left<=0?'green':'volt')}</article>`;}).join('')||'<div class="empty"><p>Ponto vira coisa de verdade. O que você quer ganhar?</p></div>'}${suggest.length?`<div class="chips">${suggest.map(([t,p])=>`<button type="button" class="chip" data-suggest="${t}" data-price="${p}">${icon('plus')}${t}, ${num(p)}</button>`).join('')}</div>`:''}</section>${w.history.length?card('Já foi seu',w.history.map(h=>`<div class="trophy">${icon('gift')}<span class="row-main"><strong>${esc(h.title)}</strong><small>${dayLabel(h.day)}, ${num(h.price)} pontos</small></span></div>`).join('')):''}</div>`;
}
// Lista de desejos: o que quero comprar, quanto custa e quanto já guardei. Só acompanhamento.
function desejosTab() {
  const all=side('wish'), open=all.filter(r=>r.status!=='done').sort((a,b)=>(a.details.price_cents||0)-(b.details.price_cents||0)), got=all.filter(r=>r.status==='done').sort((a,b)=>(b.details.completed_at||'').localeCompare(a.details.completed_at||''));
  const total=open.reduce((n,r)=>n+(r.details.price_cents||0),0), saved=open.reduce((n,r)=>n+Math.min(r.details.saved_cents||0,r.details.price_cents||Infinity),0);
  const tile=r=>{const d=r.details,p=d.price_cents||0,sv=d.saved_cents||0,left=p-sv,ready=p>0&&left<=0;
    return `<article class="card wish ${ready?'ready':''}"><button type="button" class="row-main" data-edit="${r.id}"><strong>${esc(r.title)}</strong><small>${p?currency(p):'Sem preço'}${p&&sv?` · guardei ${currency(sv)}`:''}</small></button>${p?`<span class="left">${ready?'dá para comprar':`faltam ${currency(left)}`}</span>`:''}${p?bar(clamp(sv/p),ready?'green':'volt'):''}<footer class="wish-tools"><button type="button" class="chip" data-wish-done="${r.id}">${icon('check')}Comprei</button>${modOn('recompensas')?`<button type="button" class="chip" data-wish-reward="${r.id}">${icon('gift')}Virar recompensa</button>`:''}${d.url?`<a class="chip" href="${esc(d.url)}" target="_blank" rel="noopener noreferrer">${icon('external-link')}Abrir</a>`:''}</footer></article>`;};
  return `<div class="two"><div><section class="card wallet"><p class="label">Na lista</p><p class="wallet-num wish-num">${currency(total)}</p><dl class="pair"><div><dt>Desejos</dt><dd>${open.length}</dd></div><div><dt>Guardado</dt><dd>${currency(saved)}</dd></div><div><dt>Falta</dt><dd>${currency(Math.max(0,total-saved))}</dd></div></dl></section>${got.length?card('Já comprei',got.map(r=>`<div class="trophy">${icon('heart')}<button type="button" class="row-main" data-edit="${r.id}"><strong>${esc(r.title)}</strong><small>${r.details.completed_at?dayLabel(r.details.completed_at):''}${r.details.price_cents?`, ${currency(r.details.price_cents)}`:''}</small></button>${iconButton('undo-2','Voltar para a lista',`data-wish-done="${r.id}"`)}</div>`).join('')):''}</div><section class="group"><header class="group-head"><h2>Desejos</h2>${iconButton('plus','Novo desejo','data-new="wish"')}</header>${open.map(tile).join('')||empty('O que você anda querendo? Anote com o preço e acompanhe.','wish')}</section></div>`;
}
async function wishDone(id) { const r=find(id); if(!r)return; const saved=await api('mark',{id,revision:r.revision,day:S.today,done:r.status!=='done'}); swap(saved); render(); toast(saved.status==='done'?'Comprado. Saiu da lista.':'Voltou para a lista.'); }
const listLine = /^\s*(?:[-*]\s*)?\[( |x)\]\s+(.*)$/i;
function noteBody(r) {
  return (r.details.notes||'').split('\n').map((l,i)=>{const m=l.match(listLine);return m?`<button type="button" class="todo ${m[1]!==' '?'on':''}" data-todo="${r.id}" data-line="${i}" aria-pressed="${m[1]!==' '}"><i>${icon('check')}</i>${esc(m[2])}</button>`:l.trim()?`<p>${esc(l)}</p>`:'';}).join('');
}
// Nota = linhas de texto + itens "[ ] coisa" / "[x] coisa". O mesmo formato que o assistente usa.
function noteParts(text) {
  const lines=(text||'').split('\n'), items=[], prose=[];
  for(const l of lines){const m=l.match(listLine);if(m)items.push({done:m[1]!==' ',text:m[2]});else if(!/^\s*(?:[-*]\s*)?\[( |x)\]\s*$/i.test(l))prose.push(l);}
  return {text:prose.join('\n').trim(),items};
}
function noteTile(r) {
  const {text,items}=noteParts(r.details.notes), n=items.filter(i=>i.done).length;
  return `<button type="button" class="note-tile" data-note="${r.id}"><strong>${esc(r.title)}</strong><small>${dayLabel(r.day)}${items.length?` · ${n}/${items.length}`:''}</small><span class="note-peek">${text?`<span class="note-text">${esc(text)}</span>`:''}${items.slice(0,6).map(i=>`<span class="peek-item ${i.done?'on':''}"><i>${icon('check')}</i>${esc(i.text)}</span>`).join('')}</span></button>`;
}
// A folha: título, texto e lista. Salva sozinha ao fechar.
function paperItem(it={text:'',done:false}) {
  return `<li class="paper-item ${it.done?'on':''}"><button type="button" class="paper-check" data-paper-check aria-pressed="${it.done}" aria-label="Marcar">${icon('check')}</button><input name="item" value="${esc(it.text)}" maxlength="500" placeholder="Item" aria-label="Item da lista"><button type="button" class="paper-x" data-paper-x aria-label="Tirar item">${icon('x')}</button></li>`;
}
function openNote(id,list) {
  const r=id?find(id):null, {text,items}=noteParts(r?.details.notes), el=$('#note-sheet');
  S.paper={id:r?.id||null,dirty:false};
  $('[name=title]',el).value=r?.title||'';
  const all=list&&!items.length?[{text:'',done:false}]:items;
  $('#paper-body').innerHTML=`<textarea name="text" class="paper-text" maxlength="12000" placeholder="${list?'Anotação (opcional)':'Escreva aqui'}" aria-label="Texto">${esc(text)}</textarea><ul class="paper-list">${all.map(paperItem).join('')}</ul><button type="button" class="paper-add" data-paper-add>${icon('plus')}Item de lista</button>`;
  $('#paper-foot').innerHTML=`${r?`<button type="button" class="text-button danger" data-archive="${r.id}">${icon('archive')}Arquivar</button>`:'<span></span>'}<small class="paper-state" id="paper-state">${r?dayLabel(r.day):'Nova'}</small>`;
  closeSheet(); $('#editor').close(); el.showModal(); icons(); growPaper();
  const first=list?$('.paper-item:last-child input',el):r?null:$('[name=title]',el); first?.focus();
}
function growPaper() { const t=$('#note-sheet .paper-text'); if(!t)return; t.style.height='auto'; t.style.height=Math.max(t.scrollHeight,($('#note-sheet .paper-item')?60:180))+'px'; }
function paperValue() {
  const el=$('#note-sheet'), title=$('[name=title]',el).value.trim(), text=$('[name=text]',el).value.replace(/\s+$/,'');
  const items=$$('.paper-item',el).map(li=>({text:$('input',li).value.trim(),done:li.classList.contains('on')})).filter(i=>i.text);
  return {title,notes:[text,...items.map(i=>`[${i.done?'x':' '}] ${i.text}`)].filter(Boolean).join('\n')};
}
async function savePaper() {
  const p=S.paper; if(!p||!p.dirty)return; p.dirty=false;
  const {title,notes}=paperValue(), r=p.id?find(p.id):null;
  if(!r&&!title&&!notes)return;
  const name=title||notes.split('\n')[0].replace(listLine,'$2').slice(0,60)||`Nota de ${dayLabel(S.today)}`;
  try {
    const saved=await api('save',{id:r?.id,revision:r?.revision,kind:'note',title:name,day:r?.day||S.today,details:{...(r?.details||{}),notes}});
    if(r)swap(saved); else S.records=[...S.records,saved];
    p.id=saved.id; if(!$('#note-sheet').open)render(); else $('#paper-state').textContent='Salvo';
  } catch(e) { p.dirty=true; toast(e.message); }
}
function notasTab() {
  const list=records('note').filter(match);
  return `<div class="bar-line"><label class="search">${icon('search')}<input id="search" type="search" placeholder="Buscar nas notas" value="${esc(S.search)}" aria-label="Buscar nas notas"></label><button type="button" class="chip" data-new="note">${icon('plus')}Nota</button><button type="button" class="chip" data-new="note" data-list="1">${icon('list-checks')}Lista</button></div><div class="note-grid">${list.map(noteTile).join('')||empty('Filmes, mercado, ideias soltas. Tudo cabe aqui.','note')}</div>`;
}
function memoriaTab() {
  return `<p class="lead">Isto é tudo que o assistente sabe sobre você. Edite ou apague o que quiser, ou diga no chat “lembra que…”.</p><div class="stack">${side('memory').map(r=>`<div class="memory">${icon('brain')}<button type="button" class="row-main" data-edit="${r.id}"><strong>${esc(r.title)}</strong>${r.details.notes?`<small>${esc(r.details.notes)}</small>`:''}</button>${iconButton('x',`Esquecer: ${r.title}`,`data-archive="${r.id}"`)}</div>`).join('')||empty('Ele ainda não guardou nada.')}</div><button type="button" class="secondary" data-new="memory">${icon('plus')}Ensinar algo</button>`;
}
/* Guarda-roupa: uma foto por peça, com nome e categoria; looks juntam peças; "usei hoje" conta o uso. */
const closetCats = {'camiseta:curta':'Camiseta curta','camiseta:longa':'Camiseta longa','camiseta:regata':'Regatas',calca:'Calças',bermuda:'Bermudas',tenis:'Tênis',casaco:'Casacos',acessorio:'Acessórios'};
const closetSubs = {};
// Uma lista só, sem subcategoria. Peça antiga marcada só como "camiseta" aparece em Sem categoria até ser arrumada.
const catMain = c => closetCats[c]?c:'', catSub = () => '';
const catOptions = () => { const o={'':'Sem categoria'}; for(const [k,l] of Object.entries(closetCats)){o[k]=l;for(const [s,sl] of Object.entries(closetSubs[k]||{}))o[k+':'+s]=l+', '+sl.toLowerCase();} return o; };
const closetUses = {sair:'Sair',casa:'Casa e treino'};
const closetSorts = {novo:'Recentes',menos:'Menos usadas',mais:'Mais usadas'};
const pieceSrc = (r,thumb) => `closet.php?action=file&id=${r.id}${thumb?'&size=thumb':''}`;
const pieceOf = id => (S.closet?.pieces||[]).find(x=>x.id===id);
const pieceAlt = r => esc(r.name||catOptions()[r.category]||'Peça');
const wornText = r => r.wears?`Usada ${plural(r.wears,'vez','vezes')}. Última: ${r.last===S.today?'hoje':dayLabel(r.last)}.`:'Ainda não marcada como usada.';
async function closetApi(action,body) {
  const form=body instanceof FormData, res=await fetch(`closet.php?action=${action}`,{method:body?'POST':'GET',credentials:'same-origin',cache:'no-store',headers:body?{'X-CSRF-Token':S.csrf,...(form?{}:{'Content-Type':'application/json'})}:{},body:body?(form?body:JSON.stringify(body)):undefined});
  const data=await res.json(); if(!data.ok)throw new Error(data.error||'Não foi possível abrir o guarda-roupa.'); return data.data;
}
async function loadCloset() { try { S.closet=await closetApi('list'); } catch(e) { S.closet={pieces:[],looks:[]}; toast(e.message); } if(S.view==='you'&&S.youTab==='roupas')render(); }
function roupasTab() {
  if(!S.closet)return '<p class="loading">Abrindo o guarda-roupa...</p>';
  const seg=tabs('closet-tab',S.closetTab,[['pecas',`Peças${S.closet.pieces.length?` ${S.closet.pieces.length}`:''}`],['looks',`Looks${S.closet.looks.length?` ${S.closet.looks.length}`:''}`]]);
  return seg+(S.closetTab==='looks'?looksPane():piecesPane());
}
function piecesPane() {
  const all=S.closet.pieces, inCat=c=>all.filter(r=>catMain(r.category)===(c==='none'?'':c)), loose=inCat('none').length;
  if(S.closetCat!=='all'&&!inCat(S.closetCat).length){S.closetCat='all';S.closetSub='';}
  const cat=S.closetCat, subs=closetSubs[cat]||{}, mine=cat==='all'?all:inCat(cat);
  if(S.closetSub&&!mine.some(r=>catSub(r.category)===S.closetSub))S.closetSub='';
  const useN=u=>mine.filter(r=>(r.uso||'')===(u==='none'?'':u)).length;
  if(S.closetUse&&!useN(S.closetUse))S.closetUse='';
  const list=(S.closetSub?mine.filter(r=>catSub(r.category)===S.closetSub):mine).filter(r=>!S.closetUse||(r.uso||'')===(S.closetUse==='none'?'':S.closetUse));
  if(S.closetSort!=='novo')list.sort((x,y)=>S.closetSort==='mais'?y.wears-x.wears:x.wears-y.wears||(x.last<y.last?-1:1));
  const chip=(attr,key,on,label,n)=>`<button type="button" class="chip ${on?'on':''}" aria-pressed="${on}" data-closet-${attr}="${key}">${label}<small>${n}</small></button>`;
  const chips=all.length?`<div class="chips closet-chips">${chip('cat','all',cat==='all','Todas',all.length)}${Object.entries(closetCats).filter(([k])=>inCat(k).length).map(([k,l])=>chip('cat',k,cat===k,l,inCat(k).length)).join('')}${loose?chip('cat','none',cat==='none','Sem categoria',loose):''}</div>`:'';
  const subN=s=>mine.filter(r=>catSub(r.category)===s).length;
  const subChips=Object.keys(subs).some(subN)?`<div class="chips closet-chips closet-sub">${chip('sub','',!S.closetSub,'Todas',mine.length)}${Object.entries(subs).filter(([s])=>subN(s)).map(([s,l])=>chip('sub',s,S.closetSub===s,l,subN(s))).join('')}</div>`:'';
  const useChips=mine.some(r=>r.uso)?`<div class="chips closet-chips closet-sub">${chip('use','',!S.closetUse,'Tudo',mine.length)}${Object.entries(closetUses).filter(([u])=>useN(u)).map(([u,l])=>chip('use',u,S.closetUse===u,l,useN(u))).join('')}${useN('none')?chip('use','none',S.closetUse==='none','Sem marcar',useN('none')):''}</div>`:'';
  const add=`<label class="primary file-label">${icon('plus')}Adicionar peças<input type="file" id="closet-file" accept="image/jpeg,image/png,image/webp" multiple></label>`;
  const sort=all.length>1?`<button type="button" class="chip" data-closet-sort>${icon('arrow-up-down')}${closetSorts[S.closetSort]}</button>`:'';
  const hint=loose&&cat==='all'?`<p class="muted small closet-hint">${plural(loose,'peça ainda sem categoria','peças ainda sem categoria')}. Toque numa peça para dar nome e categoria.</p>`:'';
  const grid=list.length?`<div class="closet">${list.map(r=>`<button type="button" class="piece" data-piece="${r.id}"><img src="${pieceSrc(r,true)}" alt="${pieceAlt(r)}" loading="lazy" width="200" height="200">${S.closetSort!=='novo'?`<b class="worn">${r.wears}×</b>`:''}${r.uso?`<b class="use-tag">${closetUses[r.uso]}</b>`:''}${r.name?`<span>${esc(r.name)}</span>`:''}</button>`).join('')}</div>`
    :'<div class="empty"><p>Seu guarda-roupa começa aqui. Escolha várias fotos de uma vez; fundo branco ou recortado fica melhor.</p></div>';
  return `<div class="bar-line closet-bar">${add}${sort}</div>${chips}${subChips}${useChips}${hint}${grid}`;
}
const lookSrc = (l,thumb) => `closet.php?action=file&look=${l.id}&v=${l.photo}${thumb?'&size=thumb':''}`;
const lookPics = (l,max) => { if(l.photo)return `<div class="look-pics shot"><img src="${lookSrc(l,true)}" alt="Foto usando ${esc(l.name||'o look')}" loading="lazy"></div>`; const ps=l.pieces.map(pieceOf).filter(Boolean); return `<div class="look-pics" data-n="${Math.min(ps.length,max)}">${ps.slice(0,max).map(p=>`<img src="${pieceSrc(p,true)}" alt="${pieceAlt(p)}" loading="lazy">`).join('')}</div>`; };
const lookWorn = l => l.pieces.length>0&&l.pieces.every(id=>pieceOf(id)?.last===S.today);
function looksPane() {
  const looks=S.closet.looks, any=S.closet.pieces.length;
  const add=any?`<button type="button" class="primary" data-look-new>${icon('plus')}Montar look</button>`:'';
  const grid=looks.length?`<div class="looks">${looks.map(l=>`<button type="button" class="look" data-look="${l.id}">${lookPics(l,4)}<span>${esc(l.name||'Look')}</span><small>${plural(l.pieces.length,'peça','peças')}</small></button>`).join('')}</div>`
    :`<div class="empty"><p>${any?'Junte peças que combinam e guarde como um look, para não pensar duas vezes na hora de sair.':'Adicione algumas peças primeiro. Depois é só juntar as que combinam.'}</p></div>`;
  return `<div class="bar-line closet-bar">${add}</div>${grid}`;
}
function pieceSheet(id) {
  const r=pieceOf(id); if(!r)return; const today=r.last===S.today;
  sheet(r.name||'Peça',`<div class="piece-view"><img src="${pieceSrc(r)}" alt=""></div><div class="wear-line"><p class="muted small">${wornText(r)}</p><button type="button" class="chip ${today?'on':''}" aria-pressed="${today}" data-piece-wear="${r.id}">${icon('check')}${today?'Usei hoje':'Marcar que usei hoje'}</button></div><div class="use-line"><span class="muted small">Para que serve</span>${Object.entries(closetUses).map(([u,l])=>`<button type="button" class="chip ${r.uso===u?'on':''}" aria-pressed="${r.uso===u}" data-piece-use="${r.id}:${u}">${r.uso===u?icon('check'):''}${l}</button>`).join('')}</div><form id="piece-form"><input type="hidden" name="piece" value="${r.id}">${input('name','Nome','text',r.name,'maxlength="80" placeholder="Opcional. Ex.: Polo preta"')}${select('category','Categoria',catOptions(),r.category)}<div class="actions"><button type="button" class="secondary danger" data-piece-delete="${r.id}">Apagar</button><button type="submit" class="primary">Salvar</button></div></form>`,true);
}
function lookSheet(id) {
  const l=S.closet.looks.find(x=>x.id===id); if(!l)return; const today=lookWorn(l);
  const shot=`${l.photo?`<div class="look-shot"><img src="${lookSrc(l)}" alt="Você usando o look"></div>`:''}<div class="shot-line"><label class="secondary compact file-label">${icon('camera')}${l.photo?'Trocar a foto':'Anexar foto usando o look'}<input type="file" id="look-photo" data-for="${l.id}" accept="image/jpeg,image/png,image/webp"></label>${l.photo?`<button type="button" class="text-button danger" data-look-unphoto="${l.id}">Tirar a foto</button>`:''}</div>`;
  sheet(l.name||'Look',`${shot}<div class="look-view">${l.pieces.map(pieceOf).filter(Boolean).map(p=>`<figure><img src="${pieceSrc(p,true)}" alt="${pieceAlt(p)}">${p.name?`<figcaption>${esc(p.name)}</figcaption>`:''}</figure>`).join('')}</div><div class="actions"><button type="button" class="secondary danger" data-look-delete="${l.id}">Apagar</button><button type="button" class="secondary" data-look-edit="${l.id}">Editar</button><button type="button" class="primary" data-look-wear="${l.id}">${icon('check')}${today?'Desmarcar hoje':'Usei hoje'}</button></div>`,true);
}
function lookEditor(id) {
  const l=S.closet.looks.find(x=>x.id===id), has=new Set(l?.pieces||[]), all=S.closet.pieces;
  const groups=[...Object.entries(closetCats),['','Sem categoria']].map(([k,label])=>[label,all.filter(p=>catMain(p.category)===k)]).filter(([,ps])=>ps.length);
  sheet(l?'Editar look':'Montar look',`<form id="look-form"><input type="hidden" name="look" value="${l?.id||''}">${input('name','Nome','text',l?.name||'','maxlength="80" placeholder="Opcional. Ex.: Jogo de domingo"')}${groups.map(([label,ps])=>`<fieldset class="picker"><legend>${label}</legend><div>${ps.map(p=>`<label class="pick"><input type="checkbox" name="p" value="${p.id}" ${has.has(p.id)?'checked':''} aria-label="${pieceAlt(p)}"><img src="${pieceSrc(p,true)}" alt="" loading="lazy"></label>`).join('')}</div></fieldset>`).join('')}<p class="error" role="alert"></p><div class="actions"><button type="button" class="secondary close-dialog">Cancelar</button><button type="submit" class="primary">Salvar look</button></div></form>`,true);
}
async function addPieces(files) {
  const cat=closetCats[S.closetCat]?S.closetCat+(S.closetSub?':'+S.closetSub:''):''; let ok=0, bad='';
  status('saving');
  for(const f of files) {
    try {
      if(f.size>12582912)throw new Error('imagem maior que 12 MB');
      const body=new FormData(); body.append('foto',f); body.append('category',cat); if(closetUses[S.closetUse])body.append('uso',S.closetUse);
      S.closet=await closetApi('upload',body); ok++;
      if(files.length>1)toast(`Enviando ${ok} de ${files.length}...`);
    } catch(e) { bad=e.message; }
  }
  status(''); render();
  toast(bad?`${plural(ok,'peça guardada','peças guardadas')}, ${files.length-ok} não: ${bad}`:plural(ok,'peça guardada','peças guardadas')+(cat?` em ${catOptions()[cat]}.`:'.'));
}
function youView() {
  const list=[['progresso','Progresso'],['metas','Metas','metas'],['loja','Recompensas','recompensas'],['roupas','Roupas','roupas'],['livros','Livros','livros'],['diario','Linha do tempo','diario'],['desejos','Desejos','desejos'],['notas','Notas','notas'],['memoria','Memória','assistente'],['temas','Temas']].filter(x=>!x[2]||modOn(x[2]));
  if(!list.some(x=>x[0]===S.youTab))S.youTab='progresso';
  const needs=['progresso','metas'].includes(S.youTab);
  const body=needs&&!S.game?'<p class="loading">Juntando seus dias...</p>':{progresso:progressoTab,metas:metasTab,loja:lojaTab,roupas:roupasTab,livros:livrosTab,diario:diarioTab,desejos:desejosTab,notas:notasTab,memoria:memoriaTab,temas:temasTab}[S.youTab]();
  const links=`${iconButton('history','Histórico','data-view="history"')}${iconButton('settings-2','Ajustes','data-view="settings"')}`;
  return `<header class="top you-top"><img src="/controlevida/assets/icons/icon-192.png" alt="" width="56" height="56"><div class="top-title"><h1>${esc(S.user.name)}</h1><p>${num(S.wallet?.balance||0)} pontos</p></div><div class="top-side">${links}</div></header>${tabs('you-tab',S.youTab,list)}${body}`;
}

/* ---- Telas de apoio ---- */
const restOn = (r,d) => r.details.moves?.[d]==='';
function habitsView() {
  const week=Array.from({length:7},(_,i)=>shift(S.day,i-6)), items=inOrder(records('habit'));
  return `${backHead('Hábitos',`${dayLabel(week[0])} a ${dayLabel(week[6])}`,'today',iconButton('plus','Novo hábito','data-new="habit"'))}${pager(S.day===S.today?'Últimos 7 dias':dayLabel(S.day),'data-shift="-7"','data-shift="7"','data-today')}<div class="habit-table"><div class="habit-head"><span></span><div class="habit-days">${week.map(d=>`<span class="${d===S.today?'today':''}">${days[weekday(d)-1]}<small>${d.slice(-2)}</small></span>`).join('')}</div></div>${items.map(r=>{const s=streakOf(r.id);return `<article class="habit-table-row" data-habit="${r.id}"><div class="habit-name"><button type="button" class="grip" data-habit-move="${r.id}" title="Arrastar para reordenar" aria-label="Arrastar ${esc(r.title)} para reordenar">${icon('grip-vertical')}</button><button type="button" class="row-main" data-edit="${r.id}"><strong>${esc(r.title)}</strong><small>${r.details.recurrence==='daily'?'Todo dia':r.details.recurrence==='weekly'?(r.details.weekdays||[]).map(i=>days[i-1]).join(', '):dayLabel(r.day)}${s.best>1?`. Melhor marca ${s.best}`:''}</small></button>${s.streak>1?`<span class="flame">${icon('flame')}${s.streak}</span>`:''}</div><div class="habit-days">${week.map(d=>`<button type="button" class="cell ${done(r,d)?'on':missed(r,d)?'miss':''}" data-check="${r.id}" data-day="${d}" aria-label="${esc(r.title)} em ${dayLabel(d)}" aria-pressed="${done(r,d)}" ${restOn(r,d)&&!done(r,d)?'data-rest="1"':''} ${d>S.today||!(due(r,d)||done(r,d)||restOn(r,d))?'disabled':''}>${icon(!done(r,d)&&missed(r,d)?'x':'check')}</button>`).join('')}</div></article>`;}).join('')||empty('Comece por um hábito que cabe no seu dia.','habit')}</div>`;
}
function progressView() {
  const fotos=S.photos||[], par=fotos.length>1?[fotos[0],fotos.at(-1)]:[];
  const foto=(r,legenda)=>`<figure class="photo"><img src="photos.php?action=file&id=${r.id}" alt="Foto de ${dayLabel(r.day)}" loading="lazy"><figcaption>${esc(legenda||dayLabel(r.day))}</figcaption></figure>`;
  return `${backHead('Evolução','Uma foto por semana, toda sexta','fit')}<p class="lead">Mesmo ângulo, mesma luz, de preferência pela manhã. Mede o shape melhor que a balança.</p><label class="primary file-label">${icon('camera')}Adicionar foto da semana<input type="file" id="photo-file" accept="image/jpeg,image/png,image/webp"></label>${measuresCard()}${par.length?card(`Antes e agora, ${between(par[0].day,par[1].day)} dias`,`<div class="photo-compare">${foto(par[0],'Primeira, '+dayLabel(par[0].day))}${foto(par[1],'Última, '+dayLabel(par[1].day))}</div>`):''}${card(`Todas${fotos.length?`, ${fotos.length}`:''}`,fotos.length?`<div class="photo-grid">${fotos.map(r=>`<div class="photo-item">${foto(r)}${iconButton('trash-2',`Apagar foto de ${dayLabel(r.day)}`,`data-photo-delete="${r.id}"`)}</div>`).join('')}</div>`:empty('Nenhuma foto ainda. A primeira é a mais importante.'))}`;
}
function historyView() {
  const items=S.records.filter(r=>r.day===S.day||(r.details.completed_dates||[]).includes(S.day)||r.details.completed_at===S.day).filter(match);
  return `${backHead('Histórico','O que ficou registrado','you')}<div class="bar-line">${pager(S.day===S.today?'Hoje':dayLabel(S.day),'data-shift="-1"','data-shift="1"','data-today')}<label class="search">${icon('search')}<input id="search" type="search" placeholder="Buscar" value="${esc(S.search)}" aria-label="Buscar no dia"></label></div><div class="stack">${items.map(r=>`<button type="button" class="line-link" data-edit="${r.id}">${icon(kinds[r.kind][1])}<span>${esc(r.title)}<small>${kinds[r.kind][0]}${done(r,S.day)?', feito':''}</small></span>${r.kind==='transaction'?`<b>${currency(r.details.amount_cents)}</b>`:icon('chevron-right')}</button>`).join('')||empty('Nenhum registro neste dia.')}</div>`;
}

/* ---- Assistente ---- */
const chatText = t => esc(t).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/\n/g,'<br>');
const savedLabels = {salvar_registro:'Registro salvo',concluir_registro:'Marcado',arquivar_registro:'Arquivado',mudar_dia:'Dia trocado',trocar_recompensa:'Recompensa trocada',definir_desafio:'Desafio definido',cardapio:'Cardápio salvo',salvar_peca:'Peça no guarda-roupa',salvar_look:'Look salvo',usar_roupa:'Uso marcado',apagar_roupa:'Apagado do guarda-roupa',fotos_de_evolucao:'Foto de evolução',ajustar_fit:'Treino e comida ajustados',registrar_agua:'Água anotada',registrar_medida:'Medida salva',registrar_sessao:'Treino registrado',preferencias:'Preferências mudadas',lista_de_compras:'Lista de compras',livros:'Livro guardado',diario:'Diário',dia_minimo:'Dia mínimo',registrar_corrida:'Corrida registrada',registrar_foco:'Foco anotado',modo_ferias:'Férias ajustadas',orcamento:'Orçamento salvo'};
const chatSrc = p => /^data:/.test(p)?p:`api.php?action=chat_file&id=${encodeURIComponent(p)}`;
const CHAT_PHOTOS = 6;
// A foto vai inteira quando já é leve; senão é reduzida aqui, e o recorte com fundo transparente continua PNG.
async function chatPhoto(file) {
  const img=await createImageBitmap(file).catch(()=>null); if(!img)throw new Error('Não consegui ler essa imagem.');
  const draw=(side,type)=>{const k=Math.min(1,side/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(img.width*k));c.height=Math.max(1,Math.round(img.height*k));const x=c.getContext('2d');if(type==='image/jpeg'){x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);}x.drawImage(img,0,0,c.width,c.height);return c;};
  const shot=(side,type)=>new Promise(done=>draw(side,type).toBlob(done,type,.86));
  const alpha=file.type==='image/png'||file.type==='image/webp', light=/^image\/(jpeg|png|webp)$/.test(file.type)&&file.size<=2500000&&Math.max(img.width,img.height)<=2000;
  let blob=light?file:await shot(1600,alpha?'image/png':'image/jpeg');
  if(blob&&alpha&&blob.size>4000000)blob=await shot(1600,'image/jpeg');
  if(!blob)throw new Error('Não consegui preparar essa imagem.');
  return {blob,thumb:draw(200,'image/jpeg').toDataURL('image/jpeg',.72)};
}
async function addChatFiles(files) {
  S.chatFiles=S.chatFiles||[];
  for(const f of files) {
    if(S.chatFiles.length>=CHAT_PHOTOS){toast(`Até ${CHAT_PHOTOS} fotos por mensagem.`);break;}
    try{S.chatFiles.push(await chatPhoto(f));}catch(e){toast(e.message);}
  }
  paintChat(true);
}
const starters = ['O que tenho hoje?','Tomei o Levoide e acordei 7:30','Como foi minha semana?','Hoje não consigo treinar, passa para amanhã'];
const chatReady = () => !!S.settings.assistant?.configurado;
const chatDay = day => day===S.today?'Hoje':day===shift(S.today,-1)?'Ontem':longDate(day);
function chatMarkup() {
  const ready=chatReady(), list=S.chat||[]; let last='';
  const talkLines=list.map(m=>{const line=m.day!==last?`<p class="chat-day">${esc(chatDay(m.day))}</p>`:'';last=m.day;
    const body=m.pending?'<div class="msg ai thinking" role="status"><span></span><span></span><span></span><em>Pensando</em></div>':m.role==='note'?`<div class="msg note">${icon('triangle-alert')}<p>${chatText(m.text)}</p>${m.retry?`<button type="button" class="text-button" data-chat-retry>Tentar de novo</button>`:''}</div>`:`<div class="msg ${m.role==='user'?'me':'ai'} ${m.fresh?'fresh':''}">${m.photos?.length?`<div class="msg-photos">${m.photos.map((p,i)=>`<img src="${esc(chatSrc(p))}" alt="Foto ${i+1} enviada" width="96" height="96" loading="lazy">`).join('')}</div>`:''}${m.text?`<p>${chatText(m.text)}</p>`:''}${m.changed?.length?`<p class="saved">${m.changed.map(c=>`<span>${icon('check')}${esc(savedLabels[c]||'Salvo')}</span>`).join('')}</p>`:''}</div>`;
    return line+body;}).join('');
  const hello=`<div class="chat-hello">${icon('sparkles')}<h2>Fale, eu registro.</h2><p>Conte o que fez, mande foto de roupa, de prato ou sua, peça para mudar algo ou pergunte qualquer coisa da sua vida aqui dentro.</p></div>`;
  const pending=(S.chatFiles||[]).length?`<div class="chat-pending">${S.chatFiles.map((f,i)=>`<span class="chat-thumb"><img src="${f.thumb}" alt="Foto ${i+1} para enviar" width="64" height="64"><button type="button" data-chat-unphoto="${i}" aria-label="Tirar a foto ${i+1}" title="Tirar">${icon('x')}</button></span>`).join('')}</div>`:'';
  const locked=`<div class="chat-hello">${icon('lock')}<h2>Falta a chave da API</h2><p>Cadastre a chave do Claude em Ajustes e a conversa abre aqui. Enquanto isso, o conector no app do Claude continua funcionando.</p><button type="button" class="primary" data-view="settings">Abrir Ajustes</button></div>`;
  return `<div class="chat-log" id="chat-log" aria-live="polite">${!ready&&!list.length?locked:S.chat?(talkLines||hello):'<p class="loading">Abrindo a conversa...</p>'}</div>${ready?`${!list.length&&S.chat?`<div class="chips">${starters.map(t=>`<button type="button" class="chip" data-say="${esc(t)}">${esc(t)}</button>`).join('')}</div>`:''}${pending}<form id="chat-form" class="chat-form"><label class="attach" title="Mandar foto ou o CSV do Nubank"><input type="file" id="chat-file" accept="image/*,.csv,text/csv" multiple aria-label="Mandar foto ou o CSV do Nubank">${icon('paperclip')}</label><textarea id="chat-input" name="text" rows="1" maxlength="8000" placeholder="Conte ou pergunte" aria-label="Mensagem para o assistente" enterkeyhint="send">${esc(S.draft)}</textarea><button type="submit" class="send" ${S.chatBusy?'disabled':''} aria-label="Enviar">${icon('arrow-up')}</button></form>`:list.length?`<p class="chat-off">Sem chave da API. <button type="button" class="text-button" data-view="settings">Abrir Ajustes</button></p>`:''}`;
}
const chatView = () => `${head('Assistente','',S.settings.assistant?.chat_only?iconButton('layout-grid','Ver as telas','data-view="today"'):'')}<section class="chat-screen" id="chat-main"></section>`;
function paintChat(focus) {
  const home=!modOn('assistente')?null:S.view==='chat'?$('#chat-main'):roomy.matches&&S.view!=='miro'?$('#chat-side'):null;
  $('#shell').classList.toggle('with-chat',!!home&&S.view!=='chat');
  if(S.view==='chat')$('#chat-side').replaceChildren();
  if(!home){$('#chat-side').replaceChildren();return;}
  if(!S.chat&&!S.chatLoading)loadChat();
  const had=document.activeElement?.id==='chat-input';
  home.innerHTML=(home.id==='chat-side'?`<header class="chat-head">${icon('sparkles')}<h2>Assistente</h2><kbd title="Atalho para escrever">/</kbd></header>`:'')+chatMarkup();
  icons(); const log=$('#chat-log'); log.scrollTop=log.scrollHeight; growInput();
  if(focus||had||S.focusChat){const el=$('#chat-input');if(el){el.focus({preventScroll:true});el.setSelectionRange(el.value.length,el.value.length);}S.focusChat=false;}
}
function growInput() { const el=$('#chat-input'); if(!el)return; el.style.height='auto'; el.style.height=`${Math.min(el.scrollHeight,140)}px`; }
async function loadChat() { S.chatLoading=true; try{S.chat=(await api('chat_history')).map(m=>({day:m.day,role:m.role,text:m.text,photos:m.photos}));}catch(e){S.chat=[];toast(e.message);}finally{S.chatLoading=false;} paintChat(); }
async function sendChat(text) {
  text=text.trim(); const files=S.chatFiles||[]; if(S.chatBusy||(!text&&!files.length))return;
  S.chatBusy=true; S.draft=''; S.chatFiles=[]; S.chat=(S.chat||[]).filter(m=>!m.retry); S.lastSaid=text;
  S.chat.push({role:'user',text,day:S.today,fresh:true,photos:files.map(f=>f.thumb)},{role:'assistant',pending:true,day:S.today}); paintChat(true);
  try {
    let body={text};
    if(files.length){body=new FormData();body.append('text',text);files.forEach((f,i)=>body.append('fotos[]',f.blob,`foto-${i+1}`));}
    const before=weekTotals(S.today), out=await api('chat_send',body);
    if(out.changed.some(c=>['salvar_peca','salvar_look','usar_roupa','apagar_roupa'].includes(c)))S.closet=null;
    if(out.changed.includes('fotos_de_evolucao'))S.photos=null;
    S.chat.pop(); S.chat.forEach(m=>delete m.fresh); S.chat.push({role:'assistant',text:out.reply,day:S.today,changed:out.changed,fresh:true}); S.chatBusy=false; paintChat();
    if(out.changed.length){await refresh(true);afterPoints(before);}
  } catch(e) { S.chat.pop(); if(files.length){S.chat.pop();S.chatFiles=files;S.draft=text;} S.chat.push({role:'note',text:e.message,day:S.today,retry:!files.length}); }
  finally { S.chatBusy=false; paintChat(); }
}

/* ---- Ajustes ---- */
const integration = (name,title,sub,action) => `<div class="setting">${icon(name)}<span>${title}<small>${sub}</small></span>${action}</div>`;
const linkButton = key => { const on=!!S.settings[`${key}_token`]; return `<button type="button" class="text-button ${on?'danger':''}" data-link="${key}" data-enable="${on?'off':'on'}">${on?'Desligar':'Ativar'}</button>`; };
const copyField = (label,value,secret) => `<label>${label}<span class="copy-field"><input readonly type="${secret?'password':'text'}" value="${esc(value)}" aria-label="${label}">${iconButton('copy',`Copiar ${label.toLowerCase()}`,`data-copy-text="${esc(value)}"`)}</span></label>`;
function themeCard() {
  const now=themeNow();
  return card('Aparência',`<button type="button" class="line-link flat" data-go="you:temas">${icon('palette')}<span>Temas<small>Em uso: ${themes[now][0]}</small></span>${icon('chevron-right')}</button>`);
}
function modulesCard() {
  return card('Módulos',`<p class="muted small">Desligue o que você não usa. Some das telas, e os dados continuam guardados para quando ligar de novo.</p><div class="modules">${Object.entries(modules).map(([k,[name,ic,sub]])=>`<button type="button" class="module ${modOn(k)?'on':''}" role="switch" aria-checked="${modOn(k)}" data-module="${k}">${icon(ic)}<span>${name}<small>${sub}</small></span><i aria-hidden="true"></i></button>`).join('')}</div>`);
}
function temasTab() {
  const now=themeNow();
  return `<p class="lead">Mesmas abas e mesmos dados. Só muda a cara. Enjoou, troca.</p><div class="theme-grid">${Object.entries(themes).map(([k,[name,sub,,,ready]])=>`<button type="button" class="theme-card tp-${k} ${k===now?'on':''}" data-theme-pick="${k}" aria-pressed="${k===now}" ${ready?'':'disabled'}><span class="theme-preview" aria-hidden="true"><i></i><span><i></i><i></i><i></i></span></span><span class="theme-name"><b>${name}</b><small>${k===now?'em uso':ready?sub:'em breve'}</small></span></button>`).join('')}</div>`;
}
function settingsView() {
  const a=S.settings.assistant||{}, m=S.settings.migration, st=S.settings.strava||{}, web=name=>new URL(name,location.href).href;
  const synced=st.last_sync?`, última sincronia em ${new Intl.DateTimeFormat('pt-BR',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'}).format(new Date(st.last_sync*1000))}`:'';
  const assistant=card('Assistente',`<form id="assistant-form"><label>Chave da API do Claude<input name="api_key" type="password" autocomplete="off" placeholder="${a.configurado?'Já guardada. Preencha só para trocar':'sk-ant-...'}"></label><label class="switch"><span>Abrir o app só com o chat<small>As telas ficam a um toque</small></span><input type="checkbox" name="chat_only" ${a.chat_only?'checked':''}><i></i></label><div class="actions"><button class="primary compact" type="submit">Salvar</button>${a.configurado?'<button class="text-button danger" type="button" data-assistant-forget>Apagar a chave</button>':''}</div></form><p class="muted small">A chave fica no servidor e nunca volta para esta tela. O uso é cobrado na sua conta da API.</p><div id="chat-usage"></div>${copyField('Endereço do conector (MCP)',S.mcpUrl)}<div id="connections"><p class="muted small">Carregando conexões...</p></div>`);
  const money=card('Dinheiro e temporada',`<form id="settings-form"><label>Saldo inicial (R$)<input name="balance" inputmode="decimal" value="${((S.settings.initial_balance_cents||0)/100).toFixed(2).replace('.',',')}" required></label><label>Categorias, uma por linha<textarea name="categories" rows="6" required>${esc(S.settings.categories.join('\n'))}</textarea></label><button class="primary compact" type="submit">Salvar</button></form><form id="season-form"><label>A carteira de pontos conta desde<input type="date" name="season_start" value="${esc(S.wallet?.season_start||'2026-12-29')}" required></label><label>Padrões, mapas e ritmo contam desde<input type="date" name="stats_from" value="${esc(statsFrom())}" required></label><p class="muted small">O que você marcou antes dessa data continua guardado, só não entra nas médias.</p><button class="secondary compact" type="submit">Mudar início</button></form>`);
  const data=card('Seus dados',`${m?`<p class="muted small">Importação do app anterior feita em ${dayLabel(m.imported_at.slice(0,10))}, de ${dayLabel(m.from)} a ${dayLabel(m.to)}.</p>`:''}<div class="actions"><button type="button" class="secondary compact" data-backup>${icon('download')}Exportar tudo</button><label class="secondary compact file-label">${icon('upload')}Importar arquivo<input type="file" id="import-file" accept="application/json,.json"></label><button type="button" class="secondary compact" data-migrate>${icon('database')}Importar do app anterior</button><button type="button" class="text-button" data-archives>${icon('archive')}Arquivados</button></div><div id="archives"></div>`);
  const links=card('Conexões',`${integration('calendar-days','Calendário do celular',S.settings.calendar_token?'Assinatura ativa. Trate o endereço como senha':'Assine sua agenda no iPhone ou no Google',linkButton('calendar'))}${S.settings.calendar_token?copyField('Endereço da assinatura',linkUrl('calendar'),true):''}${integration('smartphone','Widget na tela de início',S.settings.widget_token?'Ativo. Cole o script no Scriptable':'Dia, tarefas, hábitos, semana e metas, pelo app Scriptable',linkButton('widget'))}${S.settings.widget_token?`<button type="button" class="secondary compact" data-copy-script>${icon('copy')}Copiar script dos widgets</button><p class="muted small widget-help">Um script faz todos. Ao pôr o widget na tela, segure nele, toque em Editar Widget e escreva em Parameter: <b>dia</b>, <b>tarefas</b>, <b>habitos</b>, <b>semana</b> ou <b>metas</b>. Funciona nos tamanhos pequeno, médio, grande e na tela de bloqueio.</p>`:''}${integration('zap','Atalhos e Siri',S.settings.atalhos_token?'Ativo. Use o endereço e a chave nos seus atalhos':'Marcar hábito por voz',linkButton('atalhos'))}${S.settings.atalhos_token?`${copyField('Endereço dos atalhos',web('atalhos.php'))}${copyField('Chave dos atalhos',S.settings.atalhos_token,true)}<p class="muted small">Em “Obter conteúdo da URL”: método POST, corpo JSON, com os campos t, acao e o resto conforme a ação.</p><p class="muted small"><b>Apple Saúde:</b> acao <b>saude</b>, com os campos que você tiver: acordou e dormiu (hora, como 07:10), sono_min, passos_ontem, tela_ontem_min, peso_kg, agua_ml. Hábitos com “Marca sozinho” do Apple Saúde se marcam quando os dados chegam.</p>`:''}${integration('activity','Strava',st.conectado?`Conectado${st.atleta?` como ${esc(st.atleta)}`:''}${synced}`:'Traz corridas e treinos sozinho',st.conectado?'<button type="button" class="text-button" data-strava="sync">Sincronizar</button><button type="button" class="text-button danger" data-strava="disconnect">Desligar</button>':st.configurado?'<button type="button" class="text-button" data-strava="connect">Conectar</button>':'')}${st.conectado?'':`<details class="more"><summary>Credenciais do Strava</summary><form id="strava-form"><label>Client ID<input name="client_id" inputmode="numeric" value="${esc(st.client_id||'')}" required></label><label>Client Secret<input name="client_secret" type="password" placeholder="${st.configurado?'Já guardado. Preencha para trocar':''}" ${st.configurado?'':'required'}></label><button class="secondary compact" type="submit">Salvar credenciais</button></form><p class="muted small">Pegue os dois em strava.com/settings/api e use marcosmedeiros.site em “Authorization Callback Domain”.</p></details>`}`);
  const account=card('Conta',`<div class="setting">${icon('user-round')}<span>${esc(S.user.name)}<small>${esc(S.user.email)}</small></span><button type="button" class="text-button danger" data-logout>Sair</button></div>`);
  return `${backHead('Ajustes','','you')}<div class="two settings"><div>${themeCard()}${modulesCard()}${remindersCard()}${vacationCard()}${assistant}${money}</div><div>${links}${data}${account}</div></div>`;
}
async function loadConnections() {
  try { const list=await api('connections'), el=$('#connections'); if(!el)return; el.innerHTML=list.length?list.map(c=>integration('plug',esc(c.name),c.scope.includes('write')?'Leitura e escrita':'Somente leitura',`<button type="button" class="text-button danger" data-revoke="${c.id}">Revogar</button>`)).join(''):'<p class="muted small">Nenhum assistente conectado.</p>'; icons(); } catch(e) { if($('#connections'))$('#connections').textContent=e.message; }
  try { const list=await api('chat_usage'), el=$('#chat-usage'); if(el&&list.length)el.innerHTML=`<p class="muted small">Últimos 30 dias: ${plural(list.reduce((n,d)=>n+d.turns,0),'mensagem','mensagens')}, ${num(list.reduce((n,d)=>n+d.input+d.output+d.cache_read+d.cache_write,0))} tokens.</p>`; } catch {}
}
async function loadPhotos() { try { S.photos=await photoApi('list'); } catch(e) { S.photos=[]; toast(e.message); } if(S.view==='progress')render(); }
async function photoApi(action,body) {
  const form=body instanceof FormData, res=await fetch(`photos.php?action=${action}`,{method:body?'POST':'GET',credentials:'same-origin',cache:'no-store',headers:body?{'X-CSRF-Token':S.csrf,...(form?{}:{'Content-Type':'application/json'})}:{},body:body?(form?body:JSON.stringify(body)):undefined});
  const data=await res.json(); if(!data.ok)throw new Error(data.error||'Não foi possível abrir as fotos.'); return data.data;
}
async function strava(route,body={}) {
  const res=await fetch(`strava.php?route=${route}`,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-CSRF-Token':S.csrf},body:JSON.stringify(body)});
  const data=await res.json(); if(!data.ok)throw new Error(data.error); return data.data;
}

/* ---- Desenhar a tela ---- */
/* ---- Bônus: voltar depois de falhar vale em dobro; foco rende pontos. Mesma conta de cv_bonus_day. ---- */
const startOf = r => r.day || (r.created_at||'').slice(0,10);
function comeback(r,day) {
  if(r.kind!=='habit'||!repeats(r)||!due(r,day))return false;
  const start=[statsFrom(),startOf(r)].sort()[1];
  for(let i=1;i<=31;i++){const p=shift(day,-i); if(p<start)return false; if(due(r,p))return !done(r,p);}
  return false;
}
const focusMin = (r,day) => Number(r.details.focus?.[day]||0);
const focusPoints = (r,day) => Math.min(10,Math.floor(focusMin(r,day)/5));
const bonusDay = (r,day) => focusPoints(r,day)+(repeats(r)&&done(r,day)&&comeback(r,day)?points(r):0);
const againToday = day => day===S.today?inOrder(records('habit').filter(r=>due(r,day)&&!closed(r,day)&&comeback(r,day))):[];

/* ---- Lista de compras ---- */
const shopping = () => S.settings.fit?.shopping||[];
const shopPut = out => { S.settings.fit={...(S.settings.fit||{}),shopping:out.items}; render(); return out; };
const shopLine = x => `<li class="${x.done?'done':''}"><button type="button" class="shop-item" data-shop-toggle="${x.id}" aria-pressed="${x.done}"><i aria-hidden="true">${x.done?icon('check'):''}</i><span>${esc(x.text)}</span></button>${iconButton('x',`Tirar ${x.text} da lista`,`data-shop-remove="${x.id}"`)}</li>`;
function shoppingCard() {
  const all=shopping(), open=all.filter(x=>!x.done), got=all.filter(x=>x.done), menu=weekDishes().length;
  const list=all.length?`<ul class="shop">${[...open,...got].map(shopLine).join('')}</ul>`:'<p class="muted">Lista vazia. Escreva um item, puxe do cardápio ou peça ao assistente: “põe arroz e frango na lista”.</p>';
  return card('Lista de compras',`<form id="shop-form" class="shop-add"><input name="text" maxlength="80" placeholder="Acrescentar item" aria-label="Novo item da lista" autocomplete="off" enterkeyhint="done" required>${`<button type="submit" class="icon-button" aria-label="Acrescentar à lista">${icon('plus')}</button>`}</form>${list}<div class="actions shop-actions">${menu?`<button type="button" class="secondary compact" data-market-list>${icon('utensils')}Puxar do cardápio</button>`:''}${got.length?`<button type="button" class="secondary compact" data-shop-clear>${icon('brush-cleaning')}Limpar comprados</button>`:''}${open.length?`<button type="button" class="secondary compact" data-shop-copy>${icon('copy')}Copiar</button>`:''}</div>`,all.length?`<span class="muted small">${open.length?plural(open.length,'falta','faltam'):'tudo comprado'}</span>`:'');
}
async function shopToggle(id) {
  const before=shopping(); S.settings.fit.shopping=before.map(x=>x.id===id?{...x,done:!x.done}:x); render();
  try { shopPut(await api('shopping',{toggle:id})); } catch(e) { S.settings.fit.shopping=before; render(); toast(e.message); }
}

/* ---- Modo foco: um cronômetro preso a uma coisa. No fim, os minutos ficam nela e rendem pontos. ---- */
const focusKeyName='cv-foco';
const focusRun = () => { if(S.focusRun!==undefined)return S.focusRun; try{S.focusRun=JSON.parse(localStorage.getItem(focusKeyName)||'null');}catch{S.focusRun=null;} return S.focusRun; };
const focusSet = run => { S.focusRun=run; try{ if(run)localStorage.setItem(focusKeyName,JSON.stringify(run)); else localStorage.removeItem(focusKeyName); }catch{} focusPaint(); };
const clockText = ms => { const s=Math.max(0,Math.ceil(ms/1000)); return `${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`; };
const focusOptions = () => { const g=todayGroups(S.today); return [...g.work,...g.morning,...g.middle,...g.night].filter(r=>scoresOn(r)&&!closed(r,S.today)); };
function focusSheet(id) {
  const list=focusOptions(), run=focusRun();
  if(run){toast('Já tem um foco rodando.');return;}
  if(id&&!list.some(r=>r.id===id)&&find(id))list.unshift(find(id));
  if(!list.length){toast('Nada aberto para hoje. Crie uma tarefa e foque nela.');return;}
  sheet('Modo foco',`<form id="focus-form"><label>No que você vai focar<select name="what">${list.map(r=>`<option value="${r.id}" ${r.id===id?'selected':''}>${esc(r.title)}</option>`).join('')}</select></label><fieldset class="focus-times"><legend>Por quanto tempo</legend>${[15,25,50].map(n=>`<label class="chip-radio"><input type="radio" name="min" value="${n}" ${n===25?'checked':''}><span>${n} min</span></label>`).join('')}</fieldset><p class="muted small">Cada 5 minutos valem 1 ponto de bônus, até 10 por dia em cada coisa. Parar antes de 5 minutos não conta.</p><p class="error" role="alert"></p><div class="actions"><button type="button" class="secondary close-dialog">Cancelar</button><button type="submit" class="primary">${icon('play')}Começar</button></div></form>`);
}
function focusPaint() {
  let bar=$('#focus-bar'); const run=focusRun();
  if(!run||!S.user){bar?.remove();document.body.classList.remove('focusing');return;}
  if(!bar){bar=document.createElement('div');bar.id='focus-bar';bar.className='focus-bar';bar.setAttribute('role','timer');document.body.append(bar);}
  document.body.classList.add('focusing');
  const left=run.end-Date.now(), key=`${run.id}:${run.end}`;
  if(bar.dataset.key!==key){bar.dataset.key=key;bar.innerHTML=`${icon('timer')}<span class="focus-what"><small>Foco</small><b>${esc(run.title)}</b></span><strong id="focus-clock"></strong><button type="button" class="icon-button" data-focus-stop aria-label="Parar o foco">${icon('square')}</button>`;icons();}
  $('#focus-clock').textContent=clockText(left);
}
async function focusDone(minutes) {
  const run=focusRun(); if(!run||run.saving)return; run.saving=true;
  try {
    const before=find(run.id), had=before?focusPoints(before,S.today):0, out=await api('focus',{id:run.id,minutes,day:S.today});
    swap(out.record); S.score=out.score; S.wallet=out.wallet; S.gameStale=true; focusSet(null); render();
    const won=focusPoints(out.record,S.today)-had;
    if(document.hidden&&'Notification' in window&&Notification.permission==='granted')navigator.serviceWorker?.ready.then(reg=>reg.showNotification('Foco concluído',{body:`${minutes} min em ${run.title}.`,tag:'foco'})).catch(()=>{});
    moment({big:won>0?`+${won}`:`${minutes}`,title:'Foco concluído',text:`${minutes} min em ${run.title}.${won>0?'':' O bônus de hoje nisso já estava completo.'}`});
  } catch(e) { run.saving=false; run.tries=(run.tries||0)+1; run.retry=Date.now()+30000; toast(`Não deu para salvar o foco: ${e.message}`); }
}
function focusTick() {
  const run=focusRun(); if(!run||!S.user)return;
  if(!run.id||!find(run.id)||(run.tries||0)>=3){focusSet(null);return;}
  if(Date.now()>=run.end){ if(!run.retry||Date.now()>=run.retry)focusDone(run.min); return; }
  focusPaint();
}
setInterval(focusTick,1000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)focusTick();});

/* ---- Retrospectiva do mês ---- */
const thisMonth = () => S.today.slice(0,7);
const reviewMonth = () => S.reviewMonth || (Number(S.today.slice(8))<=7&&shiftMonth(thisMonth(),-1)>=statsFrom().slice(0,7)?shiftMonth(thisMonth(),-1):thisMonth());
async function loadReview(m) {
  S.reviews=S.reviews||{}; S.reviewBusy=S.reviewBusy||{}; if(S.reviews[m]||S.reviewBusy[m])return; S.reviewBusy[m]=true;
  try { S.reviews[m]=await api('month',undefined,{month:m}); if(['you','painel'].includes(S.view))render(); } catch(e){ toast(e.message); } finally { S.reviewBusy[m]=false; }
}
const hoursText = min => min>=60?`${Math.floor(min/60)} h${min%60?` ${min%60}`:''}`:`${min} min`;
const kg = n => `${String(Math.round(n*10)/10).replace('.',',')} kg`;
function reviewStats(v) {
  const out=[[num(v.points.earned),v.points.possible?`pontos, ${pct(v.points.earned/v.points.possible)} do possível`:'pontos']];
  if(v.best_habit)out.push([pct(v.best_habit.done/v.best_habit.due),`${v.best_habit.title}, o hábito mais firme`]);
  if(v.best_streak)out.push([`${v.best_streak.days}`,`dias seguidos de ${v.best_streak.title}`]);
  out.push([`${v.workouts}`,v.workouts===1?'dia de treino':'dias de treino']);
  if(v.km)out.push([String(v.km).replace('.',','),'km percorridos']);
  out.push([`${v.tasks_done}`,v.tasks_done===1?'tarefa feita':'tarefas feitas']);
  if(v.focus_minutes)out.push([hoursText(v.focus_minutes),'de foco']);
  out.push([`${v.clean_days}`,`de ${plural(v.days,'dia','dias')} sem besteira`]);
  if(v.books?.finished)out.push([`${v.books.finished}`,v.books.finished===1?'livro terminado':'livros terminados']);
  if(v.books?.pages)out.push([num(v.books.pages),'páginas lidas']);
  if(v.journal?.avg)out.push([dec(v.journal.avg),`nota média de ${plural(v.journal.rated,'dia','dias')} na linha do tempo`]);
  if(v.weight)out.push([kg(v.weight.last),v.weight.first===v.weight.last?'no peso':`no peso, ${v.weight.last>v.weight.first?'+':'−'}${kg(Math.abs(v.weight.last-v.weight.first))} no mês`]);
  return out;
}
function monthCard() {
  const m=reviewMonth(), v=S.reviews?.[m], first=statsFrom().slice(0,7);
  const nav=pager(monthName(m),m>first?'data-review-shift="-1"':'disabled',m<thisMonth()?'data-review-shift="1"':'disabled');
  if(!v)return card('Retrospectiva','<p class="loading">Juntando o mês...</p>',nav,'month-card');
  if(!v.days)return card('Retrospectiva',`<p class="muted">${sinceNote(400)||'Nada contado neste mês.'}</p>`,nav,'month-card');
  const money=modOn('dinheiro')&&(v.money.income_cents||v.money.expense_cents)?`<p class="muted small">Dinheiro: entrou ${currency(v.money.income_cents)}, saiu ${currency(v.money.expense_cents)}.</p>`:'';
  const photos=v.photos&&v.photos.first!==v.photos.last&&modOn('evolucao')?`<div class="month-photos"><img src="photos.php?action=file&id=${v.photos.first}" alt="Primeira foto do mês" loading="lazy"><img src="photos.php?action=file&id=${v.photos.last}" alt="Última foto do mês" loading="lazy"></div>`:'';
  return card('Retrospectiva',`<p class="muted small">${v.complete?'O mês inteiro':`De ${dayLabel(v.from)} a ${dayLabel(v.to)}`}.</p><div class="stats">${reviewStats(v).map(([big,label])=>`<div><b>${esc(big)}</b><span>${esc(label)}</span></div>`).join('')}</div>${photos}${money}<div class="actions"><button type="button" class="secondary compact" data-review-image>${icon('image-down')}Salvar como imagem</button></div>`,nav,'month-card');
}
async function reviewImage() {
  const m=reviewMonth(), v=S.reviews?.[m]; if(!v)return;
  const c=document.createElement('canvas'); c.width=1080; c.height=1350; const x=c.getContext('2d'), stats=reviewStats(v).slice(0,8);
  x.fillStyle='#0b0d12'; x.fillRect(0,0,1080,1350);
  x.fillStyle='#36b6ff'; x.fillRect(80,96,72,10);
  x.fillStyle='#8a93a6'; x.font='600 34px system-ui,sans-serif'; x.fillText('CONTROLE VIDA',80,170);
  x.fillStyle='#ffffff'; x.font='800 88px system-ui,sans-serif'; const title=monthName(m); x.fillText(title[0].toUpperCase()+title.slice(1),80,270);
  stats.forEach(([big,label],i)=>{ const col=i%2,row=Math.floor(i/2),px=80+col*480,py=420+row*220;
    x.fillStyle='#ffffff'; x.font='800 96px system-ui,sans-serif'; x.fillText(big,px,py);
    x.fillStyle='#aab2c3'; x.font='500 30px system-ui,sans-serif';
    const words=label.split(' '); let line='',ly=py+50; for(const w of words){ if(x.measureText(line+w).width>420){x.fillText(line.trim(),px,ly);line='';ly+=38;} line+=w+' '; } x.fillText(line.trim(),px,ly); });
  x.fillStyle='#5c6577'; x.font='500 28px system-ui,sans-serif'; x.fillText(v.complete?'O mês inteiro':`De ${dayLabel(v.from)} a ${dayLabel(v.to)}`,80,1280);
  const blob=await new Promise(r=>c.toBlob(r,'image/png')), file=new File([blob],`retrospectiva-${m}.png`,{type:'image/png'});
  if(navigator.canShare?.({files:[file]})){ try{await navigator.share({files:[file],title:`Retrospectiva de ${monthName(m)}`});}catch{} return; }
  const a=document.createElement('a'), url=URL.createObjectURL(blob); a.href=url; a.download=file.name; document.body.append(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(url),4000); toast('Imagem salva.');
}

/* ---- Painel: tudo numa tela, com os blocos que a pessoa escolher, na ordem que quiser ---- */
const panelBlocks = {semana:['Semana','today'],tarefas:['Tarefas de hoje','today'],habitos:['Hábitos de hoje','habits'],agenda:['Próximos','agenda','agenda'],treino:['Treino da semana','fit:treino','treino'],comida:['Alimentação de hoje','fit:comida','alimentacao'],compras:['Lista de compras','fit:comida','alimentacao'],dinheiro:['Dinheiro do mês','money','dinheiro'],metas:['Metas','you:metas','metas'],carteira:['Pontos e recompensas','you:loja','recompensas'],corpo:['Peso e cintura','progress','evolucao'],notas:['Notas','you:notas','notas'],mes:['Retrospectiva','you:progresso'],livros:['Livros','you:livros','livros'],diario:['Linha do tempo','you:diario','diario'],corridas:['Corridas','fit:treino','treino']};
const panelPrefs = () => { const p=S.settings.panel||{}, keys=Object.keys(panelBlocks), order=[...(p.order||[]).filter(k=>panelBlocks[k]),...keys.filter(k=>!(p.order||[]).includes(k))]; return {order,off:(p.off||[]).filter(k=>panelBlocks[k])}; };
const panelBody = {
  semana:()=>{ const w=weekTotals(S.today), t=w.days.find(d=>d.day===S.today); return `<p class="figure"><strong>${num(w.earned)}</strong><span>de ${num(w.target)} pontos da meta da semana</span></p>${bar(w.target?w.earned/w.target:0,'volt')}<p class="muted small">Hoje: ${num(t.earned)} de ${num(t.possible)}. ${w.earned>=w.target&&w.target?'Meta batida.':`Faltam ${num(Math.max(0,w.target-w.earned))}.`}</p>`; },
  tarefas:()=>{ const list=todayGroups(S.today).work, free=loose().length; return `${list.length?list.slice(0,6).map(r=>row(r,S.today,{move:false})).join(''):'<p class="muted">Nada marcado para hoje.</p>'}${list.length>6?`<p class="muted small">E mais ${list.length-6}.</p>`:''}${free?`<p class="muted small">${plural(free,'tarefa','tarefas')} sem dia.</p>`:''}`; },
  habitos:()=>{ const g=todayGroups(S.today), list=[...g.morning,...g.middle,...g.night], open=list.filter(r=>!closed(r,S.today)); if(!list.length)return '<p class="muted">Nenhum hábito para hoje.</p>'; return `<p class="muted small">${list.length-open.length} de ${list.length} feitos.</p>${open.slice(0,6).map(r=>row(r,S.today,{move:false})).join('')}${open.length>6?`<p class="muted small">E mais ${open.length-6}.</p>`:''}${open.length?'':`<p class="figure-line">${icon('circle-check')}<span>Tudo feito por hoje.</span></p>`}`; },
  agenda:()=>{ const ev=upcoming(5); return ev.length?ev.map(eventLine).join(''):'<p class="muted">Nenhum compromisso à frente.</p>'; },
  treino:()=>{ const week=weekOf(S.today), all=records('workout'), plan=week.flatMap(d=>all.filter(r=>onBoardDay(r,d)).map(r=>({r,d}))), ok=plan.filter(x=>done(x.r,x.d)), next=plan.find(x=>x.d>=S.today&&!done(x.r,x.d)), min=ok.reduce((n,x)=>n+(x.r.details.duration_min||0),0); return `<p class="figure"><strong>${ok.length}</strong><span>de ${plural(plan.length,'treino','treinos')} nesta semana${min?`, ${min} min`:''}</span></p>${next?`<p class="muted small">Próximo: ${esc(next.r.title)}, ${whenLabel(next.d).toLowerCase()}.</p>`:plan.length?'<p class="muted small">Semana de treino fechada.</p>':'<p class="muted small">Nenhum treino planejado.</p>'}`; },
  comida:()=>{ const days=weekOf(S.today).filter(d=>d<=S.today&&d>=statsFrom()), junk=junkMap(), clean=days.filter(d=>!junk[d]).length, meals=mealsOn(S.today); return `${dayMeters()}<p class="muted small">${meals.length?plural(meals.length,'refeição registrada','refeições registradas'):'Nada registrado'} hoje.${days.length?` ${clean} de ${plural(days.length,'dia','dias')} sem besteira na semana.`:''}</p>`; },
  compras:()=>{ const open=shopping().filter(x=>!x.done); return open.length?`<ul class="shop">${open.slice(0,8).map(shopLine).join('')}</ul>${open.length>8?`<p class="muted small">E mais ${open.length-8}.</p>`:''}`:'<p class="muted">Nada para comprar.</p>'; },
  dinheiro:()=>{ const f=financial(thisMonth()); return `<dl class="pair"><div><dt>Entrou</dt><dd>${currency(f.income)}</dd></div><div><dt>Saiu</dt><dd>${currency(f.expense)}</dd></div><div><dt>Saldo</dt><dd>${currency(f.balance)}</dd></div></dl>`; },
  metas:()=>{ if(!S.game)return '<p class="loading">Juntando seus dias...</p>'; const list=S.game.goals.filter(g=>!pastGoal(g)).slice(0,4); return list.length?list.map(g=>`<div class="panel-goal"><span>${esc(g.title)}${g.status?pill(paceLabel[g.status][0],paceLabel[g.status][1]):''}</span>${g.milestones.length?bar(g.milestones_done/g.milestones.length,'volt'):''}</div>`).join(''):'<p class="muted">Nenhuma meta aberta.</p>'; },
  carteira:()=>{ const w=S.wallet||{balance:0}, next=side('reward').filter(r=>r.status!=='archived').sort((a,b)=>a.details.price-b.details.price), can=next.filter(r=>r.details.price<=w.balance).at(-1), far=next.find(r=>r.details.price>w.balance); return `<p class="figure"><strong>${num(w.balance)}</strong><span>pontos na carteira</span></p>${can?`<p class="muted small">Já dá para trocar por ${esc(can.title)}.</p>`:''}${far?`<p class="muted small">Faltam ${num(far.details.price-w.balance)} para ${esc(far.title)}.</p>${bar(w.balance/far.details.price,'tint')}`:''}`; },
  corpo:()=>{ const list=measures(), w=list.filter(r=>r.details.weight_kg), c=list.filter(r=>r.details.waist_cm); if(!w.length&&!c.length)return '<p class="muted">Sem medidas ainda.</p>'; const lw=w.at(-1), fw=w.find(r=>r.day>=shift(S.today,-30))||lw; return `<dl class="pair">${lw?`<div><dt>Peso, ${dayLabel(lw.day)}</dt><dd>${kg(lw.details.weight_kg)}</dd></div>`:''}${c.length?`<div><dt>Cintura</dt><dd>${String(c.at(-1).details.waist_cm).replace('.',',')} cm</dd></div>`:''}</dl>${lw&&fw!==lw?`<p class="muted small">${lw.details.weight_kg>fw.details.weight_kg?'+':'−'}${kg(Math.abs(lw.details.weight_kg-fw.details.weight_kg))} em 30 dias.</p>`:''}`; },
  notas:()=>{ const list=records('note').slice().sort((a,b)=>(b.updated_at||'').localeCompare(a.updated_at||'')).slice(0,4); return list.length?`<ul class="panel-notes">${list.map(r=>`<li>${icon('sticky-note')}<span>${esc(r.title)}</span></li>`).join('')}</ul>`:'<p class="muted">Nenhuma nota.</p>'; },
  livros:()=>{ const list=books().filter(r=>r.details.status==='lendo'), n=books().filter(r=>r.details.status==='lido'&&(r.details.finished||'').startsWith(S.today.slice(0,4))).length; return `${list.slice(0,3).map(bookTile).join('')||'<p class="muted">Nenhum livro aberto agora.</p>'}<p class="muted small">${n===1?'1 livro lido':`${n} livros lidos`} em ${S.today.slice(0,4)}.</p>`; },
  diario:()=>`${journalForm(S.today)}${side('journal').filter(r=>r.day<S.today&&jText(r)).sort((a,b)=>b.day.localeCompare(a.day)).slice(0,2).map(r=>`<p class="muted small">${dayLabel(r.day)}: ${esc(jText(r))}</p>`).join('')}`,
  corridas:()=>{ const f=runFacts(), last=f.all[0]; return f.all.length?`<p class="figure"><strong>${km1(runKm(f.longest))}</strong><span>km é a sua maior corrida</span></p><p class="muted small">${km1(f.month)} km neste mês. Última: ${km1(runKm(last))} km, ${whenLabel(last.day).toLowerCase()}${runSecs(last)?`, ${paceText(runSecs(last),runKm(last))}`:''}.</p>`:'<p class="muted">Nenhuma corrida registrada.</p>'; },
  mes:()=>{ const m=reviewMonth(), v=S.reviews?.[m]; if(!v)return '<p class="loading">Juntando o mês...</p>'; if(!v.days)return `<p class="muted">${sinceNote(400)||'Nada contado neste mês.'}</p>`; return `<p class="muted small">${monthName(m)}</p><div class="stats">${reviewStats(v).slice(0,4).map(([big,label])=>`<div><b>${esc(big)}</b><span>${esc(label)}</span></div>`).join('')}</div>`; },
};
function panelView() {
  const p=panelPrefs(), shown=p.order.filter(k=>!p.off.includes(k)&&(!panelBlocks[k][2]||modOn(panelBlocks[k][2])));
  const edit=iconButton('sliders-horizontal','Personalizar o painel','data-panel-edit');
  const cards=shown.map(k=>card(panelBlocks[k][0],panelBody[k](),iconButton('chevron-right',`Abrir ${panelBlocks[k][0]}`,`data-go="${panelBlocks[k][1]}"`),`panel-card panel-${k}`)).join('');
  return `${backHead('Painel',wide.matches?longDate(S.today):shortDate(S.today),'today',edit)}${shown.length?`<div class="panel">${cards}</div>`:empty('Todos os blocos estão desligados. Toque em personalizar para ligar algum.')}`;
}
function panelSheet() {
  const p=panelPrefs(), list=p.order.filter(k=>!panelBlocks[k][2]||modOn(panelBlocks[k][2]));
  sheet('Personalizar o painel',`<p class="muted small">Ligue o que quer ver e use as setas para mudar a ordem.</p><div class="panel-opts">${list.map((k,i)=>`<div class="panel-opt"><button type="button" class="module ${p.off.includes(k)?'':'on'}" role="switch" aria-checked="${!p.off.includes(k)}" data-panel-toggle="${k}"><span>${panelBlocks[k][0]}</span><i aria-hidden="true"></i></button>${iconButton('arrow-up',`Subir ${panelBlocks[k][0]}`,`data-panel-move="${k}" data-dir="-1" ${i?'':'disabled'}`)}${iconButton('arrow-down',`Descer ${panelBlocks[k][0]}`,`data-panel-move="${k}" data-dir="1" ${i<list.length-1?'':'disabled'}`)}</div>`).join('')}</div><div class="actions"><button type="button" class="primary close-dialog">Pronto</button></div>`);
}
async function panelSave(panel,focusSel) {
  const before=S.settings.panel; S.settings.panel=panel; render(); panelSheet(); if(focusSel)$(focusSel)?.focus();
  try { await api('prefs',{panel}); } catch(e) { S.settings.panel=before; render(); panelSheet(); toast(e.message); }
}

/* ---- Livros: estante, página onde parou e o PDF de cada um ---- */
const books = () => side('book');
const bookPct = d => d.pages?clamp((d.page||0)/d.pages):0;
const pagesIn = (from,to) => books().reduce((n,r)=>n+Object.entries(r.details.log||{}).reduce((t,[d,p])=>d>=from&&d<=to?t+p:t,0),0);
const bookGoal = () => records('goal').find(g=>g.status==='open'&&g.details.target>0&&/livro/i.test(g.details.unit||''));
const bookSrc = r => `books.php?action=file&id=${r.id}${r.details.page>1?`#page=${r.details.page}`:''}`;
const mb = n => n>=1048576?`${dec(Math.round(n/104857.6)/10)} MB`:`${Math.max(1,Math.round(n/1024))} KB`;
async function bookApi(action,body) {
  const form=body instanceof FormData; let res;
  try { res=await fetch(`books.php?action=${action}`,{method:body?'POST':'GET',credentials:'same-origin',cache:'no-store',headers:body?{'X-CSRF-Token':S.csrf,...(form?{}:{'Content-Type':'application/json'})}:{},body:body?(form?body:JSON.stringify(body)):undefined}); }
  catch { throw new Error('Sem conexão. O arquivo não foi enviado.'); }
  const data=await res.json().catch(()=>({error:res.status===413?'PDF muito grande para este servidor.':'Resposta inesperada do servidor.'}));
  if(!data.ok)throw new Error(data.error||'Não foi possível concluir.'); return data.data;
}
async function loadBookInfo() { if(S.bookMax!==undefined||S.bookBusy)return; S.bookBusy=true; try{S.bookMax=(await bookApi('info')).max_bytes;}catch{S.bookMax=0;} S.bookBusy=false; }
const bookFits = file => { if(!/\.pdf$/i.test(file.name)&&file.type!=='application/pdf')throw new Error(`${file.name} não é um PDF.`); if(S.bookMax&&file.size>S.bookMax)throw new Error(`${file.name} tem ${mb(file.size)}. Este servidor aceita até ${mb(S.bookMax)}.`); };
async function bookUpload(id,file) { bookFits(file); const body=new FormData(); body.append('id',id); body.append('pdf',file); return bookApi('upload',body); }
const bookTile = r => { const d=r.details, sub=[d.author,d.status==='lendo'&&d.pages?`página ${d.page||0} de ${d.pages}`:d.status==='lendo'&&d.page?`página ${d.page}`:d.status==='lido'&&d.finished?`terminado em ${dayLabel(d.finished)}`:d.pages?`${d.pages} páginas`:''].filter(Boolean).join(' · '); return `<button type="button" class="book" data-edit="${r.id}">${icon(d.file?'file-text':'book')}<span class="book-main"><strong>${esc(r.title)}</strong>${sub?`<small>${esc(sub)}</small>`:''}${d.status==='lendo'&&d.pages?bar(bookPct(d),'volt'):''}</span>${d.status==='lendo'&&d.pages?`<b>${pct(bookPct(d))}</b>`:icon('chevron-right')}</button>`; };
function livrosTab() {
  const all=books(), goal=bookGoal(), year=goal?.details.scope==='ano'?goal.day.slice(0,4):S.today.slice(0,4), by=s=>all.filter(r=>r.details.status===s).sort((a,b)=>(b.updated_at||'').localeCompare(a.updated_at||''));
  const reading=by('lendo'), want=by('quero'), read=by('lido').sort((a,b)=>(b.details.finished||'').localeCompare(a.details.finished||'')), inYear=read.filter(r=>(r.details.finished||'').startsWith(year)).length;
  const week=pagesIn(shift(S.today,-6),S.today), habits=inOrder(records('habit'));
  const top=`<section class="card"><p class="figure"><strong>${inYear}</strong><span>${inYear===1?'livro lido':'livros lidos'} em ${year}${goal?`, de ${num(goal.details.target)} da meta`:''}</span></p>${goal?bar(inYear/goal.details.target,'volt'):''}<p class="muted small">${week?`${plural(week,'página','páginas')} nos últimos 7 dias.`:'Nenhuma página registrada nos últimos 7 dias.'}</p><div class="actions"><button type="button" class="primary compact" data-book-new>${icon('plus')}Livro</button><label class="secondary compact file-label">${icon('file-up')}Adicionar PDFs<input type="file" id="book-files" accept="application/pdf,.pdf" multiple></label></div>${habits.length?`<label class="book-habit">Ao guardar a página, marcar o hábito<select id="read-habit"><option value="">Nenhum</option>${habits.map(h=>`<option value="${h.id}" ${S.settings.read_habit===h.id?'selected':''}>${esc(h.title)}</option>`).join('')}</select></label>`:''}</section>`;
  const part=(title,list,none)=>list.length||none?`<section class="group"><header class="group-head"><h2>${title}</h2>${list.length?`<span>${list.length}</span>`:''}</header>${list.map(bookTile).join('')||`<div class="empty"><p>${none}</p></div>`}</section>`:'';
  return `<div class="two"><div>${top}${part('Lendo',reading,all.length?'Nenhum livro aberto agora.':'Cadastre um livro ou mande os PDFs: cada arquivo vira um livro na estante.')}</div><div>${part('Quero ler',want)}${part('Lidos',read)}</div></div>`;
}
function bookSheet(id) {
  const r=id?find(id):null, d=r?.details||{}, max=S.bookMax?`, até ${mb(S.bookMax)}`:'';
  const pdf=!r?'':d.file?`<div class="book-pdf"><a class="primary compact" href="${bookSrc(r)}" target="_blank" rel="noopener">${icon('book-open')}Abrir o PDF${d.page>1?` na página ${d.page}`:''}</a><p class="muted small">${esc(d.file.name)}, ${mb(d.file.size)}</p><div class="actions"><label class="text-button file-label">Trocar o PDF<input type="file" id="book-file" data-for="${r.id}" accept="application/pdf,.pdf"></label><button type="button" class="text-button danger" data-book-unfile="${r.id}">Tirar o PDF</button></div></div>`:`<div class="book-pdf"><label class="secondary compact file-label">${icon('file-up')}Anexar o PDF<input type="file" id="book-file" data-for="${r.id}" accept="application/pdf,.pdf"></label><p class="muted small">Só você abre o arquivo${max}.</p></div>`;
  const prog=r&&d.status!=='lido'?`<form id="book-page-form" class="book-page"><input type="hidden" name="book" value="${r.id}"><label>Parei na página<input name="page" type="number" inputmode="numeric" min="0" max="${d.pages||20000}" value="${d.page||''}" required></label><button class="primary compact" type="submit">Guardar</button><p class="error" role="alert"></p></form>${d.pages?`${bar(bookPct(d),'volt')}<p class="muted small">${pct(bookPct(d))} de ${d.pages} páginas.</p>`:''}`:'';
  sheet(r?'Livro':'Novo livro',`${prog}${pdf}<form id="book-form"><input type="hidden" name="book" value="${r?.id||''}">${input('title','Título','text',r?.title||'','maxlength="200" required')}<div class="form-grid">${input('author','Autor','text',d.author||'','maxlength="120"')}${input('pages','Páginas','number',d.pages||'','min="0" max="20000" inputmode="numeric"')}</div>${choice('status','Situação',{quero:'Quero ler',lendo:'Lendo',lido:'Lido'},d.status||'quero')}<p class="error" role="alert"></p><div class="actions">${r?`<button type="button" class="text-button danger" data-archive="${r.id}">${icon('archive')}Arquivar</button>`:''}<button type="submit" class="primary">Salvar</button></div></form>`,true);
}

/* ---- Linha do tempo: por dia, uma linha, uma nota, uma foto e, às vezes, um marco ---- */
const journal = day => side('journal').find(r=>r.day===day);
const jText = r => r&&r.title!=='-'?r.title:'';
const jMark = r => r?.details.milestone||'';
const jPhoto = r => r?.details.photo?String(r.details.photo).split(' ')[1]||'1':'';
const daySrc = (r,thumb) => `day.php?action=file&day=${r.day}&v=${jPhoto(r)}${thumb?'&size=thumb':''}`;
async function dayApi(action,body) {
  const form=body instanceof FormData, res=await fetch(`day.php?action=${action}`,{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'X-CSRF-Token':S.csrf,...(form?{}:{'Content-Type':'application/json'})},body:form?body:JSON.stringify(body)});
  const data=await res.json(); if(!data.ok)throw new Error(data.error||'Não foi possível guardar a foto.'); return data.data;
}
function journalForm(day) {
  const r=journal(day), now=r?.details.rating||0, p=jPhoto(r);
  return `<form id="journal-form" class="journal-form"><input type="hidden" name="day" value="${day}"><div class="rate" role="group" aria-label="Nota do dia, de 1 a 5">${[1,2,3,4,5].map(n=>`<button type="button" class="${n===now?'on':''}" data-journal-rate="${n}" data-on="${day}" aria-pressed="${n===now}" aria-label="Nota ${n} de 5">${n}</button>`).join('')}</div><div class="journal-line"><input name="text" maxlength="200" placeholder="Uma linha sobre o dia" aria-label="Uma linha sobre o dia" value="${esc(jText(r))}" autocomplete="off" enterkeyhint="done"><button type="submit" class="icon-button" aria-label="Guardar a linha do dia">${icon('check')}</button></div><div class="journal-shot">${p?`<button type="button" class="day-thumb" data-journal-day="${day}" aria-label="Abrir a foto do dia"><img src="${daySrc(r,true)}" alt=""></button>`:''}<label class="secondary compact file-label">${icon('camera')}${p?'Trocar a foto':'Foto do dia'}<input type="file" class="day-photo-file" data-day="${day}" accept="image/*" aria-label="Foto do dia"></label>${jMark(r)?`<span class="pill volt">${icon('flag')}${esc(jMark(r))}</span>`:''}</div><p class="error" role="alert"></p></form>`;
}
const journalCard = day => !modOn('diario')||day>S.today?'':card(day===S.today?'Como foi hoje?':`Como foi ${dayLabel(day)}?`,journalForm(day),jMark(journal(day))?'':`<button type="button" class="text-button" data-journal-day="${day}">${icon('flag')}Marco</button>`,'journal-card');
function journalPut(day,rec) { S.side=[...S.side.filter(r=>!(r.kind==='journal'&&r.day===day)),...(rec?[rec]:[])]; S.reviews={}; const open=$('#quick-menu').open&&$('#quick-menu #journal-form'); render(); if(open)journalSheet(day); }
async function journalSave(day,change) {
  const now=journal(day), text='text' in change?change.text:jText(now), rating='rating' in change?change.rating:now?.details.rating||0, mark='milestone' in change?change.milestone:jMark(now);
  const out=await api('journal',!text&&!rating&&!mark&&!jPhoto(now)?{day,remove:true}:{day,...change}); journalPut(day,out.record);
}
function journalSheet(day) {
  const r=journal(day), p=jPhoto(r);
  sheet(dayLabel(day),`${p?`<img class="day-shot" src="${daySrc(r)}" alt="Foto de ${dayLabel(day)}">`:''}${journalForm(day)}<form id="milestone-form" class="journal-form mark-form"><input type="hidden" name="day" value="${day}"><p class="label">Marco do dia</p><div class="journal-line"><input name="milestone" maxlength="80" placeholder="Ex.: primeiros 5 km" aria-label="Marco do dia" value="${esc(jMark(r))}" autocomplete="off" enterkeyhint="done"><button type="submit" class="icon-button" aria-label="Guardar o marco">${icon('flag')}</button></div><p class="muted small">Só para os dias em que algo marcante aconteceu. Deixe vazio para tirar.</p><p class="error" role="alert"></p></form><div class="actions">${p?`<button type="button" class="text-button" data-day-unphoto="${day}">${icon('image-off')}Tirar a foto</button>`:''}${r?`<button type="button" class="text-button danger" data-journal-remove="${day}">${icon('trash-2')}Apagar este dia</button>`:''}</div>`);
}
// Marcos que o app percebe sozinho nos últimos 30 dias. Só viram marco quando a pessoa confirma.
const markSkipped = () => { try { const v=JSON.parse(localStorage.getItem('cv-marcos-fora')||'[]'); return Array.isArray(v)?v:[]; } catch { return []; } };
function markIdeas() {
  const from=shift(S.today,-30), skip=markSkipped(), out=[];
  for(const r of side('book'))if(r.details.status==='lido'&&r.details.finished)out.push([r.details.finished,`Terminei o livro ${r.title}`,`book:${r.id}`]);
  for(const r of records('goal'))if(r.status==='done'&&r.details.completed_at)out.push([r.details.completed_at,`Meta batida: ${r.title}`,`goal:${r.id}`]);
  for(const r of side('wish'))if(r.status==='done'&&r.details.completed_at)out.push([r.details.completed_at,`Comprei: ${r.title}`,`wish:${r.id}`]);
  const all=runs();
  if(all.length>1){const top=all.reduce((x,r)=>r.details.distance_m>x.details.distance_m?r:x);out.push([top.details.completed_at||top.day,`Corrida mais longa: ${dec(Math.round(top.details.distance_m/100)/10)} km`,`run:${top.id}`]);}
  return out.filter(([day,,key])=>day>=from&&day<=S.today&&!skip.includes(key)&&!jMark(journal(day))).map(([day,title,key])=>({day,title:title.slice(0,80),key})).sort((x,y)=>y.day.localeCompare(x.day)).slice(0,4);
}
function tlItem(r,byMonth) {
  const mark=jMark(r), text=jText(r), p=jPhoto(r);
  return `<button type="button" class="tl-item ${mark?'is-mark':''}" data-journal-day="${r.day}"><span class="journal-day"><b>${r.day.slice(8)}</b><small>${byMonth?monthName(r.day.slice(0,7),false).slice(0,3):days[weekday(r.day)-1]}</small></span><span class="tl-body">${mark?`<b class="tl-mark">${icon('flag')}<span>${esc(mark)}</span></b>`:''}${text?`<span class="journal-text">${esc(text)}</span>`:mark?'':`<span class="journal-text"><i>${p?'Só a foto':'Só a nota'}</i></span>`}</span>${p?`<img class="tl-thumb" src="${daySrc(r,true)}" alt="" loading="lazy">`:''}${r.details.rating?`<b class="journal-rating">${r.details.rating}</b>`:''}</button>`;
}
function diarioTab() {
  const mode=S.tlMode||'mes', yearNow=Number(S.today.slice(0,4)), y=S.tlYear||yearNow, m=S.journalMonth||thisMonth(), all=side('journal');
  const chips=`<div class="use-line tl-modes">${[['mes','Mês'],['marcos','Marcos'],['ano','Ano em fotos']].map(([k,label])=>`<button type="button" class="chip ${k===mode?'on':''}" aria-pressed="${k===mode}" data-tl-mode="${k}">${label}</button>`).join('')}</div>`;
  const yearNav=pager(String(y),'data-tl-year="-1"',y<yearNow?'data-tl-year="1"':'disabled');
  if(mode==='ano') {
    const inYear=all.filter(r=>r.day.startsWith(`${y}-`)), byDay=new Map(inYear.map(r=>[r.day,r])), shots=inYear.filter(jPhoto).length, soFar=y<yearNow?(y%4===0&&(y%100!==0||y%400===0)?366:365):Math.round((dateObject(S.today)-dateObject(`${y}-01-01`))/864e5)+1;
    const months=Array.from({length:12},(_,i)=>{
      const mm=`${y}-${String(i+1).padStart(2,'0')}`, n=new Date(y,i+1,0).getDate();
      const cells=Array.from({length:n},(_,d)=>{const day=`${mm}-${String(d+1).padStart(2,'0')}`, r=byDay.get(day), p=jPhoto(r);return `<button type="button" class="yr-cell ${jMark(r)?'is-mark':''} ${r&&!p?'has-line':''}" data-journal-day="${day}" ${day>S.today?'disabled':''} aria-label="${dayLabel(day)}${jMark(r)?`, marco: ${esc(jMark(r))}`:''}">${p?`<img src="${daySrc(r,true)}" alt="" loading="lazy">`:`<span>${d+1}</span>`}</button>`;}).join('');
      return `<section class="yr-month"><h3>${monthName(mm,false)}</h3><div class="yr-grid">${'<i></i>'.repeat(weekday(`${mm}-01`)-1)}${cells}</div></section>`;
    }).join('');
    return `${chips}${card(`${y} em fotos`,`<p class="figure"><strong>${shots}</strong><span>${shots===1?'foto':'fotos'} em ${plural(soFar,'dia','dias')} do ano</span></p><div class="yr-months">${months}</div>`,yearNav)}`;
  }
  const marks=mode==='marcos', list=all.filter(r=>marks?r.day.startsWith(`${y}-`)&&jMark(r):r.day.startsWith(m)).sort((x,z)=>z.day.localeCompare(x.day)), rated=list.filter(r=>r.details.rating), avg=rated.reduce((n,r)=>n+r.details.rating,0)/(rated.length||1);
  const nav=marks?yearNav:pager(monthName(m),'data-journal-shift="-1"',m<thisMonth()?'data-journal-shift="1"':'disabled');
  const ideas=markIdeas(), ideasCard=ideas.length?card('Virou marco?',`<p class="muted small">O app percebeu isto. Só entra na linha do tempo se você marcar.</p>${ideas.map(x=>`<div class="idea"><span><b>${esc(x.title)}</b><small>${dayLabel(x.day)}</small></span><button type="button" class="secondary compact" data-mark-take="${x.key}">Marcar</button>${iconButton('x','Dispensar','data-mark-skip="'+x.key+'"')}</div>`).join('')}`):'';
  const yesterday=shift(S.today,-1), last=journal(yesterday)||m!==thisMonth()?'':`<button type="button" class="line-link" data-journal-day="${yesterday}">${icon('pen-line')}<span>Completar o dia de ontem</span>${icon('chevron-right')}</button>`;
  const empty=marks?'Nenhum marco neste ano ainda. Abra um dia e dê um título ao que foi marcante.':'Nada neste mês ainda. Uma foto e uma frase por dia já contam a história do ano.';
  const figure=marks?(list.length?`<p class="figure"><strong>${list.length}</strong><span>${list.length===1?'marco':'marcos'} em ${y}</span></p>`:''):(rated.length?`<p class="figure"><strong>${dec(Math.round(avg*10)/10)}</strong><span>é a nota média de ${plural(rated.length,'dia','dias')}</span></p>`:'');
  return `${chips}<div class="two"><div>${journalCard(S.today)}${last}${ideasCard}</div><div>${card(marks?'Marcos':'Linha do tempo',`${figure}${list.length?`<div class="tl-list">${list.map(r=>tlItem(r,marks)).join('')}</div>`:`<p class="muted">${empty}</p>`}`,nav)}</div></div>`;
}

/* ---- Dia mínimo: num dia ruim, só os essenciais contam ---- */
const minimal = () => ({ids:[],days:[],...(S.settings.minimal||{})});
const minimalOn = (day=S.today) => minimal().days.includes(day);
const minimalUsed = () => { const w=weekOf(S.today); return minimal().days.filter(d=>w.includes(d)).length; };
function minimalLine(day) {
  if(day!==S.today)return '';
  if(minimalOn())return `<div class="minimal-banner">${icon('life-buoy')}<span>Dia mínimo<small>Hoje só o essencial conta. O resto ganhou folga e nenhuma sequência quebra.</small></span><button type="button" class="text-button" data-minimal-off>Desfazer</button></div>`;
  return S.records.filter(r=>scoresOn(r)&&repeats(r)&&due(r,day)&&!closed(r,day)).length>3?`<button type="button" class="line-link" data-minimal-open>${icon('life-buoy')}<span>Dia difícil? Fazer só o mínimo</span>${icon('chevron-right')}</button>`:'';
}
function minimalSheet() {
  const m=minimal(), list=inOrder(S.records.filter(r=>scoresOn(r)&&repeats(r))), left=2-minimalUsed();
  sheet('Dia mínimo',`<p class="lead">Para o dia que não está rendendo. Você escolhe até 3 essenciais e hoje só eles contam. O resto ganha folga: sai da conta do dia e não quebra sequência. O que você já fez hoje continua valendo.</p><form id="minimal-form"><fieldset class="checks"><legend>Seus essenciais (até 3)</legend>${list.map(r=>`<label class="check"><input type="checkbox" name="ids" value="${r.id}" ${m.ids.includes(r.id)?'checked':''}><span>${esc(r.title)}</span></label>`).join('')}</fieldset><p class="muted small">${left>0?`Dá para usar ${left>1?'2 vezes':'mais 1 vez'} nesta semana.`:'Você já usou os 2 dias mínimos desta semana.'}</p><p class="error" role="alert"></p><div class="actions"><button type="submit" class="secondary" name="go" value="save">Só guardar</button><button type="submit" class="primary" name="go" value="on" ${left>0?'':'disabled'}>${icon('life-buoy')}Ativar hoje</button></div></form>`);
}

/* ---- Corridas: cada uma com distância, tempo e ritmo ---- */
const runKm = r => r.details.distance_m/1000;
const runSecs = r => r.details.duration_s || (r.details.duration_min||0)*60;
const timeText = s => { s=Math.round(s); const h=Math.floor(s/3600), m=Math.floor(s%3600/60), x=String(s%60).padStart(2,'0'); return h?`${h}:${String(m).padStart(2,'0')}:${x}`:`${m}:${x}`; };
const paceText = (secs,km) => secs&&km?`${timeText(secs/km)}/km`:'';
function parseTime(v) {
  const t=String(v||'').trim(); if(!t)return 0;
  if(/^\d+([.,]\d+)?$/.test(t))return Math.round(toNum(t)*60);
  const p=t.split(':').map(Number);
  if(p.length<2||p.length>3||p.some(n=>!Number.isFinite(n)||n<0))throw new Error('Use o tempo como 28:30 ou 1:05:00.');
  return p.length===3?p[0]*3600+p[1]*60+p[2]:p[0]*60+p[1];
}
const runTarget = () => fit().run?.to_km || records('goal').find(g=>g.status==='open'&&g.details.target>0&&/^km$/i.test((g.details.unit||'').trim()))?.details.target || 10;
function runFacts() {
  const all=runs().sort((a,b)=>b.day.localeCompare(a.day)), timed=all.filter(r=>runSecs(r)&&runKm(r)>=1), sum=list=>list.reduce((n,r)=>n+runKm(r),0);
  return {all,longest:all.reduce((a,r)=>!a||r.details.distance_m>a.details.distance_m?r:a,null),fastest:timed.reduce((a,r)=>!a||runSecs(r)/runKm(r)<runSecs(a)/runKm(a)?r:a,null),month:sum(all.filter(r=>r.day.startsWith(thisMonth()))),year:sum(all.filter(r=>r.day.startsWith(S.today.slice(0,4))))};
}
const km1 = n => dec(Math.round(n*10)/10);
function runsSheet() {
  const f=runFacts(), target=runTarget(), best=f.longest?runKm(f.longest):0;
  const stats=f.all.length?`<div class="stats"><div><b>${km1(best)} km</b><span>maior corrida, ${dayLabel(f.longest.day)}</span></div>${f.fastest?`<div><b>${timeText(runSecs(f.fastest)/runKm(f.fastest))}</b><span>melhor ritmo por km, ${dayLabel(f.fastest.day)}</span></div>`:''}<div><b>${km1(f.month)} km</b><span>neste mês</span></div><div><b>${km1(f.year)} km</b><span>em ${S.today.slice(0,4)}</span></div></div>${bar(best/target,best>=target?'green':'volt')}<p class="muted small">${best>=target?`Você já correu os ${dec(target)} km.`:`Maior corrida: ${km1(best)} de ${dec(target)} km.`}</p>`:'<p class="muted">Nenhuma corrida ainda. Registre a primeira aqui embaixo; as do Strava entram sozinhas.</p>';
  const rows=f.all.slice(0,40).map(r=>`<button type="button" class="run-line" data-edit="${r.id}"><span>${dayLabel(r.day)}</span><b>${km1(runKm(r))} km</b><small>${runSecs(r)?`${timeText(runSecs(r))} · ${paceText(runSecs(r),runKm(r))}`:'sem tempo'}</small></button>`).join('');
  sheet('Corridas',`${stats}<form id="runlog-form" class="runlog"><div class="form-grid three">${input('day','Dia','date',S.today,`max="${S.today}" required`)}${input('km','Km','text','','inputmode="decimal" placeholder="5,2" required')}${input('time','Tempo','text','','inputmode="numeric" placeholder="28:30"')}</div><p class="error" role="alert"></p><button type="submit" class="primary compact">${icon('plus')}Registrar corrida</button></form>${rows?`<div class="run-list">${rows}</div>`:''}`,true);
}

/* ---- Busca: uma caixa que procura em tudo ---- */
const norm = s => String(s||'').toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const searchGroups = {task:'Tarefas',habit:'Hábitos',event:'Agenda',workout:'Treinos',meal:'Refeições',note:'Notas',goal:'Metas',transaction:'Dinheiro',reward:'Recompensas',memory:'Memória',book:'Livros',journal:'Linha do tempo'};
const searchMods = {event:'agenda',workout:'treino',meal:'alimentacao',note:'notas',goal:'metas',transaction:'dinheiro',reward:'recompensas',memory:'assistente',book:'livros',journal:'diario'};
function searchSheet() {
  sheet('Buscar',`<label class="search search-big">${icon('search')}<input id="global-search" type="search" placeholder="Tarefa, nota, gasto, livro, roupa, conversa" aria-label="Buscar em tudo" autocomplete="off" enterkeyhint="search"></label><div id="search-results" aria-live="polite"><p class="muted">Procura em tarefas, hábitos, agenda, treinos, refeições, notas, metas, dinheiro, livros, diário, roupas, lista de compras e nas conversas com o assistente.</p></div>`,true);
  $('#global-search').focus(); if(!S.closet&&modOn('roupas'))loadCloset();
}
const hitLine = (attr,name,title,sub) => `<button type="button" class="line-link" ${attr}>${icon(name)}<span>${esc(title)}${sub?`<small>${esc(sub)}</small>`:''}</span>${icon('chevron-right')}</button>`;
function searchLocal(q) {
  const n=norm(q), hit=t=>norm(t).includes(n), out=[], all=[...S.records,...S.side];
  for(const k of Object.keys(searchGroups)) {
    if(searchMods[k]&&!modOn(searchMods[k]))continue;
    const list=all.filter(r=>r.kind===k&&hit(`${r.title} ${r.details.notes||''} ${r.details.category||''} ${r.details.author||''} ${r.details.location||''}`)).sort((a,b)=>(b.day||'').localeCompare(a.day||''));
    if(list.length)out.push([searchGroups[k],list.length,list.slice(0,6).map(r=>hitLine(`data-search-open="${r.id}"`,kinds[k][1],k==='journal'?jMark(r)||jText(r)||(r.details.rating?`Nota ${r.details.rating}`:'Foto do dia'):r.title,[k==='transaction'?monthName(r.day.slice(0,7)):r.day?dayLabel(r.day):'',k==='transaction'?currency(r.details.amount_cents):'',k==='book'?r.details.author:'',repeats(r)?'se repete':''].filter(Boolean).join(' · ')))]);
  }
  if(modOn('roupas')&&S.closet) {
    const pieces=S.closet.pieces.filter(p=>hit(p.name)), looks=S.closet.looks.filter(l=>hit(l.name));
    if(pieces.length+looks.length)out.push(['Guarda-roupa',pieces.length+looks.length,[...pieces.slice(0,4).map(p=>hitLine('data-search-go="you:roupas"','shirt',p.name||'Peça sem nome',closetCats[p.category]||'')),...looks.slice(0,3).map(l=>hitLine('data-search-go="you:roupas"','layers',l.name,'Look'))]]);
  }
  const shop=modOn('alimentacao')?shopping().filter(x=>hit(x.text)):[];
  if(shop.length)out.push(['Lista de compras',shop.length,shop.slice(0,5).map(x=>hitLine('data-search-go="fit:comida"','shopping-cart',x.text,x.done?'comprado':'falta comprar'))]);
  return out;
}
let searchTimer, searchSeq=0;
function paintSearch(q) {
  const box=$('#search-results'); if(!box)return; q=q.trim(); const seq=++searchSeq; clearTimeout(searchTimer);
  if(q.length<2){box.innerHTML='<p class="muted">Escreva pelo menos 2 letras.</p>';return;}
  const part=(t,n,rows)=>`<section class="group"><header class="group-head"><h2>${t}</h2><span>${n}</span></header>${rows.join('')}</section>`;
  box.innerHTML=searchLocal(q).map(g=>part(...g)).join('')||'<p class="muted" id="search-none">Nada encontrado no app.</p>'; icons();
  if(!modOn('assistente'))return;
  searchTimer=setTimeout(async()=>{
    try {
      const rows=await api('chat_search',undefined,{q}); if(seq!==searchSeq||!box.isConnected||!rows.length)return;
      const cut=t=>{const i=norm(t).indexOf(norm(q)),a=Math.max(0,i-40);return `${a?'…':''}${t.slice(a,a+140).replace(/\s+/g,' ')}${t.length>a+140?'…':''}`;};
      $('#search-none')?.remove(); box.insertAdjacentHTML('beforeend',part('Conversas',rows.length,rows.slice(0,6).map(m=>hitLine('data-search-go="chat"','message-circle',cut(m.text),`${m.role==='user'?'Você':'Assistente'}, ${dayLabel(m.created_at.slice(0,10))}`)))); icons();
    } catch {}
  },350);
}

const renderers={painel:panelView,today:todayView,agenda:agendaView,chat:chatView,fit:fitView,money:moneyView,you:youView,habits:habitsView,progress:progressView,history:historyView,settings:settingsView};
// Redesenhar não pode roubar o foco de quem usa teclado.
function focusKey() {
  const el=document.activeElement, root=el?.closest?.('#main,#navigation,#bottom-nav'); if(!root||!el.matches('button'))return null;
  const keys=Object.entries(el.dataset).filter(([k])=>k!=='p'); if(!keys.length)return null;
  return `#${root.id} button${keys.map(([k,v])=>`[data-${k.replace(/[A-Z]/g,c=>'-'+c.toLowerCase())}="${CSS.escape(v)}"]`).join('')}`;
}
const parentView = {settings:'you',history:'you',habits:'today',progress:'fit',painel:'today'};
const navItem = (key,cls) => { const on=key===S.view||(parentView[S.view]===key&&!(cls==='side-item'&&S.view==='settings')); return `<button type="button" class="${cls} ${on?'on':''} nav-${key}" data-view="${key}" ${key===S.view?'aria-current="page"':''} ${cls==='tab-item'&&key==='chat'?'aria-label="Assistente"':''}>${icon(views[key][1])}<span>${cls==='tab-item'&&key==='chat'?'Chat':views[key][0]}</span></button>`; };
function render() {
  if(!S.user)return;
  queueMicrotask(updateBadge);
  const shell=$('#shell'), main=$('#main'), focus=focusKey(), entering=S.drawn!==S.view, order=[...mainViews,'you'];
  document.title=`${views[S.view][0]} · Controle Vida`;
  shell.dataset.view=S.view;
  shell.classList.toggle('chat-only',S.view==='chat'&&!!S.settings.assistant?.chat_only);
  shell.classList.toggle('board-mode',S.view==='miro');
  const shown=mainViews.filter(viewOn);
  $('#navigation').innerHTML=[...shown,'you'].map(k=>navItem(k,'side-item')).join('')+`<span class="side-gap"></span>${navItem('settings','side-item')}`;
  $('#bottom-nav').innerHTML=[...shown,'you'].map(k=>navItem(k,'tab-item')).join('');
  $('#bottom-nav').style.gridTemplateColumns=`repeat(${shown.length+1},1fr)`;
  $('#bottom-nav').classList.toggle('six',shown.length>4);
  main.innerHTML=renderers[S.view]();
  hydrate(main); icons();
  $$('.tabs .on,.closet-chips .on',main).forEach(el=>{const p=el.parentElement,a=el.getBoundingClientRect(),b=p.getBoundingClientRect();if(a.left<b.left||a.right>b.right)p.scrollLeft+=a.left-b.left-(b.width-a.width)/2;});
  if(entering) {
    const back=order.indexOf(S.view)<order.indexOf(S.drawn);
    main.classList.remove('enter','enter-back'); void main.offsetWidth; main.classList.add(back?'enter-back':'enter');
    S.drawn=S.view; scrollTo(0,0);
  } else main.classList.remove('enter','enter-back');
  if(focus)$(focus)?.focus({preventScroll:true});
  if(S.view==='settings')loadConnections();
  if(S.view==='progress'&&!S.photos)loadPhotos();
  if(S.view==='you'&&S.youTab==='roupas'&&!S.closet)loadCloset();
  if(S.view==='you'&&S.youTab==='livros')loadBookInfo();
  if((!S.game||S.gameStale)&&(['you','painel'].includes(S.view)||(S.view==='today'&&wide.matches)))loadGame();
  if((S.view==='you'&&S.youTab==='progresso')||S.view==='painel')loadReview(reviewMonth());
  focusPaint();
  if(S.view==='miro')mountBoard();
  if(S.view==='chat'||S.view==='miro'||!roomy.matches||!$('#chat-side').childElementCount)paintChat();
}
function navigate(view) {
  if(oldViews[view]){const [to,key,value]=oldViews[view];if(key)S[key]=value;view=to;}
  if(!views[view]||!viewOn(view))view='today';
  S.view=view; S.search=''; S.filter='all'; S.day=S.today; S.month=S.today.slice(0,7); S.week=weekStart(S.today);
  if(location.hash.slice(1)!==view)location.hash=view;
  render();
}

/* ---- Movimento: o ponto sai do círculo e vai até o anel. ---- */
const ease='cubic-bezier(.2,.8,.2,1)';
function burst(x,y,count,tone='green',root=document.body) {
  if(calm())return;
  for(let i=0;i<count;i++){const s=document.createElement('i');s.className=`spark ${tone}`;s.style.left=`${x}px`;s.style.top=`${y}px`;root.append(s);
    const turn=Math.PI*2*i/count+Math.random()*.5,far=40+Math.random()*(count>20?190:60);
    s.animate([{transform:'translate(-50%,-50%) scale(1)',opacity:1},{transform:`translate(calc(-50% + ${Math.cos(turn)*far}px),calc(-50% + ${Math.sin(turn)*far}px)) scale(0)`,opacity:0}],{duration:600+Math.random()*(count>20?700:250),easing:'cubic-bezier(.1,.7,.3,1)'}).onfinish=()=>s.remove();}
}
const onScreen = el => { if(!el)return false; const b=el.getBoundingClientRect(); return b.width>0&&b.bottom>60&&b.top<innerHeight-60; };
function fly(amount,from) {
  if(calm()||!from)return;
  const target=onScreen($('#core'))?$('#core'):$('#hud'); if(!target)return;
  const box=target.getBoundingClientRect(), x=box.left+box.width/2, y=box.top+box.height/2, el=document.createElement('b');
  el.className='fly'; el.textContent=`+${amount}`; document.body.append(el);
  el.animate([{transform:`translate(${from.x}px,${from.y}px) translate(-50%,-50%) scale(.7)`,opacity:0},{transform:`translate(${from.x}px,${from.y-26}px) translate(-50%,-50%) scale(1.25)`,opacity:1,offset:.28},{transform:`translate(${x}px,${y}px) translate(-50%,-50%) scale(.5)`,opacity:.2}],{duration:680,easing:'cubic-bezier(.5,0,.3,1)'}).onfinish=()=>{el.remove();target.animate([{transform:'scale(1)'},{transform:'scale(1.035)'},{transform:'scale(1)'}],{duration:320,easing:'ease-out'});};
}
function rollCore(before,after,day) {
  const el=$('#core-num'), path=$('#week-arc'); if(!el||S.day!==day)return;
  const a=before.days.find(d=>d.day===day)?.earned??0, b=after.days.find(d=>d.day===day)?.earned??0;
  if(calm()||a===b)return;
  const start=performance.now(), span=560; el.textContent=num(a);
  const step=t=>{const k=Math.max(0,Math.min(1,(t-start)/span));el.textContent=num(Math.round(a+(b-a)*(1-(1-k)**3)));if(k<1&&el.isConnected)requestAnimationFrame(step);};
  requestAnimationFrame(step);
  if(path&&after.possible)path.animate([{strokeDasharray:`${(clamp(before.earned/before.possible)*100).toFixed(2)} 200`},{strokeDasharray:`${(clamp(after.earned/after.possible)*100).toFixed(2)} 200`}],{duration:760,easing:ease});
}
function moment({big,title,text,tone='green'}) {
  const el=$('#moment'); $$('dialog[open]').forEach(d=>d!==el&&d.close());
  el.className=`moment ${tone}`;
  el.innerHTML=`<div class="moment-ring"><svg viewBox="0 0 240 240" aria-hidden="true"><circle cx="120" cy="120" r="108"/><circle class="run" cx="120" cy="120" r="108" pathLength="100"/></svg><strong>${esc(big)}</strong></div><h2>${esc(title)}</h2><p>${esc(text)}</p><button type="button" class="primary close-dialog">Continuar</button>`;
  if(!el.open)el.showModal();
  navigator.vibrate?.([20,60,40]); const box=$('.moment-ring',el).getBoundingClientRect();
  setTimeout(()=>el.open&&burst(box.left+box.width/2,box.top+box.height/2,46,tone,el),420);
}
const seasonOn = () => S.wallet && S.wallet.season_start<=S.today;
// Comemora só o que acabou de acontecer: a semana batida ou o dia fechado.
function afterPoints(before) {
  const after=weekTotals(S.today), day=w=>w.days.find(d=>d.day===S.today);
  if(after.possible&&before.earned<before.target&&after.earned>=after.target) {
    setTimeout(()=>moment({big:num(after.earned),title:'Semana batida',text:seasonOn()?`Mais ${WEEK_BONUS} pontos de bônus na carteira.`:'A meta da semana está cumprida. O resto é lucro.'}),calm()?0:700);
  } else if(day(after)?.possible&&day(before).earned<day(before).possible&&day(after).earned>=day(after).possible) {
    const c=$('#core'); if(onScreen(c)){const b=c.getBoundingClientRect();setTimeout(()=>burst(b.left+b.width/2,b.top+b.height/2,30),calm()?0:620);}
  }
}

/* ---- Marcar: responde na hora, confirma com o servidor, volta atrás se falhar. ---- */
const busy=new Set(); let syncTimer;
function swap(saved) { const put=list=>list.map(x=>x.id===saved.id?saved:x); S.records=put(S.records); S.side=put(S.side); }
function syncScore() {
  clearTimeout(syncTimer);
  syncTimer=setTimeout(async()=>{
    try { [S.score,S.wallet]=await Promise.all([api('score'),api('wallet')]); S.gameStale=true; } catch { return; }
    if(!$('dialog[open]')&&!busy.size&&!drag&&!swipe&&!['chat','settings','miro'].includes(S.view)&&document.activeElement?.id!=='search')render();
  },1300);
}
async function mark(id,day,button,quiet) {
  const r=S.records.find(x=>x.id===id); if(!r||busy.has(id))return; busy.add(id);
  const ok=!done(r,day), before=weekTotals(day), box=button?.getBoundingClientRect(), next=structuredClone(r);
  if(repeats(r)){const dates=(r.details.completed_dates||[]).filter(d=>d!==day);next.details.completed_dates=ok?[...dates,day].sort():dates;next.details.missed_dates=(r.details.missed_dates||[]).filter(d=>d!==day);}
  else{next.status=ok?'done':'open';if(ok)next.details.completed_at=day;else delete next.details.completed_at;}
  swap(next); const after=weekTotals(day);
  S.fx=ok?{id,day}:null; if(S.view==='miro')mountBoard(); else render(); S.fx=null;
  if(ok){navigator.vibrate?.(12);if(scoresOn(r)&&box)fly(points(r),{x:box.left+box.width/2,y:box.top+box.height/2});}
  rollCore(before,after,day);
  try {
    swap(await api('mark',{id,revision:r.revision,day,done:ok})); status('');
    if(ok&&r.kind==='goal'){moment({big:'1',title:'Meta cumprida',text:`${r.title} virou troféu.`,tone:'gold'});S.gameStale=true;if(S.view==='you')render();}
    else if(ok&&!quiet)afterPoints(weekOf(S.today).includes(day)?before:weekTotals(S.today));
    syncScore();
  } catch(e) { swap(r); if(S.view==='miro')mountBoard(); else render(); toast(e.message); }
  finally { busy.delete(id); }
}
function reasonSheet(id,day) {
  const r=find(id); if(!r)return; $('#editor').close();
  sheet(`Não fiz ${r.title}`,`<p class="muted small">O que pegou? Ajuda a ver o padrão depois.</p>${Object.entries(reasons).map(([k,l])=>`<button type="button" data-miss-why="${id}" data-on="${day}" data-why="${k}">${icon({cansaco:'battery-low',tempo:'clock',esqueci:'brain',saude:'thermometer',outro:'circle-help'}[k])}${l[0].toUpperCase()+l.slice(1)}</button>`).join('')}<button type="button" data-miss-why="${id}" data-on="${day}" data-why="">${icon('x')}Só anotar<em>sem motivo</em></button>`);
}
async function markMissed(id,day,on,why='') {
  const r=find(id); if(!r||busy.has(id))return; busy.add(id); closeSheet(); $('#editor').close();
  const next=structuredClone(r), list=(r.details.missed_dates||[]).filter(d=>d!==day), before=weekTotals(day);
  next.details.missed_dates=on?[...list,day].sort():list; next.details.completed_dates=(r.details.completed_dates||[]).filter(d=>d!==day);
  const whys={...(r.details.missed_why||{})}; delete whys[day]; if(on&&why)whys[day]=why; next.details.missed_why=whys;
  swap(next); render(); rollCore(before,weekTotals(day),day);
  try {
    swap(await api('mark',{id,revision:r.revision,day,missed:on,reason:why})); syncScore();
    if(on)toast('Anotado: não fez. Amanhã é outro dia.',()=>markMissed(id,day,false));
  } catch(e) { swap(r); render(); toast(e.message); }
  finally { busy.delete(id); }
}
async function runRoutine(day) {
  const open=todayGroups(day).morning.filter(r=>!closed(r,day)), before=weekTotals(S.today);
  for(const r of open)await mark(r.id,day,$(`[data-check="${r.id}"][data-day="${day}"]`),true);
  if(day===S.today)afterPoints(before);
  toast('Manhã marcada.',async()=>{for(const r of open)if(done(find(r.id),day))await mark(r.id,day,null,true);});
}

/* ---- Folhas que sobem: escolhas, trocas e formulários curtos. ---- */
function sheet(title,html,big) {
  $('#editor').close(); const el=$('#quick-menu'); el.classList.toggle('big',!!big);
  $('h2',el).textContent=title; $('#quick-options').innerHTML=html; hydrate(el); if(!el.open)el.showModal(); icons(); el.scrollTop=0;
}
const closeSheet = () => $('#quick-menu').close();
function quickSheet(day) {
  sheet('O que vamos registrar?',`${modOn('assistente')?`<button type="button" class="opt-talk" data-talk>${icon('sparkles')}Contar para o assistente${icon('chevron-right')}</button>`:''}${quickKinds.filter(k=>modOn(({transaction:'dinheiro',workout:'treino',meal:'alimentacao',note:'notas',goal:'metas'})[k]||'')).map(k=>`<button type="button" data-new="${k}" ${day?`data-day="${day}"`:''}>${icon(kinds[k][1])}${kinds[k][0]}${icon('chevron-right')}</button>`).join('')}`);
}
// Trocar de dia. O dia já trocado volta à origem antes de ir para outro.
const originOf = (r,day) => Object.keys(r.details.moves||{}).find(k=>r.details.moves[k]===day);
function moveSheet(id,from) {
  const r=find(id); if(!r)return;
  const base=from||S.today, near=[...new Set([...weekOf(base),...Array.from({length:7},(_,i)=>shift(base,i+1)),...Array.from({length:7},(_,i)=>shift(S.today,i))])].sort();
  const options=near.filter(d=>d!==from&&d>=(repeats(r)&&from<S.today?weekStart(from):S.today)&&(!repeats(r)||!due(r,d)||d===originOf(r,from)));
  const opt=d=>`<button type="button" data-move-to="${d}" data-move-id="${id}" data-from="${from}">${icon('calendar-days')}${d===S.today?'Hoje':dayNames[weekday(d)-1]}<em>${dayLabel(d)}</em></button>`;
  const extra=repeats(r)?`<button type="button" data-move-to="" data-move-id="${id}" data-from="${from}">${icon('moon-star')}Folga neste dia<em>sai da conta</em></button><button type="button" data-edit="${id}">${icon('repeat-2')}Mudar os dias de sempre${icon('chevron-right')}</button>`
    :`${r.kind==='task'&&from?`<button type="button" data-move-to="" data-move-id="${id}" data-from="${from}">${icon('inbox')}Sem dia</button>`:''}<label class="opt-date">Outra data<input type="date" data-move-date="${id}" data-from="${from}"></label>`;
  const miss=repeats(r)&&from&&from<=S.today&&due(r,from)?(missed(r,from)?`<button type="button" data-miss="${id}" data-on="${from}" data-undo>${icon('undo-2')}Desfazer o não fiz<em>volta a ficar pendente</em></button>`:`<button type="button" class="danger" data-miss="${id}" data-on="${from}">${icon('x')}Não fiz<em>${from===S.today?'hoje':dayLabel(from)}, fica anotado</em></button>`):'';
  sheet(r.title,`${miss}<p class="muted small">${repeats(r)?'Ou troque o dia, só desta vez. Na semana que vem tudo volta ao normal.':'Para que dia vai?'}</p>${options.slice(0,8).map(opt).join('')}${extra}`);
}
async function moveDay(id,from,to) {
  let r=find(id); if(!r||from===to)return; closeSheet(); status('saving');
  try {
    if(!repeats(r)) {
      const save=async(rec,day)=>{swap(await api('save',{id:rec.id,revision:rec.revision,kind:rec.kind,title:rec.title,day,details:rec.details}));render();};
      const old=r.day; await save(r,to); status(''); toast(to?`Foi para ${whenLabel(to).toLowerCase()}.`:'Ficou sem dia.',()=>save(find(id),old)); return;
    }
    const origin=originOf(r,from), start=origin||from, send=async body=>{r=await api('reschedule',{id,revision:r.revision,from:start,...body});swap(r);};
    if(origin)await send({undo:true});
    if(to!==start)await send(to?{to}:{});
    status(''); render(); syncScore();
    toast(to===start?'Voltou ao dia de sempre.':to?`Foi para ${dayNames[weekday(to)-1].toLowerCase()}, só desta vez.`:r.kind==='task'?'Tirado deste dia. Os outros seguem.':'Folga marcada. Esse dia saiu da conta.',to===start?null:()=>unmove(id,start));
  } catch(e) { status(''); toast(e.message); await refresh(true).catch(()=>{}); }
}
async function unmove(id,from) { const r=find(id); swap(await api('reschedule',{id,revision:r.revision,from,undo:true})); render(); syncScore(); }
function routineSheet() {
  sheet('Rotina da manhã',`<p class="muted small">O que você quer marcar de uma vez, ao acordar.</p><form id="routine-form"><div class="checks">${inOrder(records('habit')).map(r=>`<label><input type="checkbox" name="id" value="${r.id}" ${isMorning(r)?'checked':''}><span>${esc(r.title)}</span></label>`).join('')}</div><button type="submit" class="primary full">Guardar</button></form>`);
}
function challengeSheet() {
  const c=S.game?.challenge, list=[...inOrder(records('habit')),...records('workout').filter(repeats)];
  sheet('Montar desafio',`<form id="challenge-form"><label>Nome<input name="title" maxlength="80" value="${esc(c?.title||'Desafio de 60 dias')}" required></label><div class="form-grid"><label>Começa em<input type="date" name="start" value="${c&&!c.finished?c.start:S.today}" required></label><label>Quantos dias<input type="number" name="days" min="7" max="365" value="${c?.days||60}" required></label></div><fieldset class="checks"><legend>O que conta</legend>${list.map(r=>`<label><input type="checkbox" name="id" value="${r.id}" ${c?.habit_ids.includes(r.id)?'checked':''}><span>${esc(r.title)}</span></label>`).join('')||'<p class="muted">Crie um hábito primeiro.</p>'}</fieldset><p class="error" role="alert"></p><button type="submit" class="primary full">Começar</button></form>`);
}
const accountRow = (a={}) => `<div class="account-row"><input name="name" maxlength="80" placeholder="Conta" aria-label="Nome da conta" value="${esc(a.name||'')}"><select name="type" aria-label="Tipo"><option value="conta">Em conta</option><option value="investimento" ${a.type==='investimento'?'selected':''}>Investido</option></select><input name="amount" inputmode="decimal" placeholder="0,00" aria-label="Valor em reais" value="${a.amount_cents!==undefined?(a.amount_cents/100).toFixed(2).replace('.',','):''}">${iconButton('x','Tirar conta','data-account-remove')}</div>`;
function snapshotSheet() {
  const last=networthLine().at(-1);
  sheet('Quanto você tem hoje',`<form id="snapshot-form"><div id="account-rows">${(last?.accounts||[{name:'Nubank'},{name:'Nubank investido',type:'investimento'},{name:'Mercado Pago'}]).map(accountRow).join('')}</div><button type="button" class="text-button" data-account-add>${icon('plus')}Outra conta</button><p class="error" role="alert"></p><button type="submit" class="primary full">Guardar a foto de hoje</button>${last?`<button type="button" class="text-button danger" data-archive="${last.id}">Apagar a foto de ${dayLabel(last.day)}</button>`:''}</form>`,true);
}
function statementSheet() {
  sheet('Importar do Nubank',`<p class="muted">No app do Nubank, exporte o extrato da conta em CSV e escolha o arquivo aqui. Nada é gravado antes de você conferir.</p><label class="primary full file-label">${icon('file-up')}Escolher o CSV<input type="file" id="statement-file" accept=".csv,text/csv"></label>`,true);
}
function statementPreview() {
  const rows=S.statement, fresh=rows.filter(r=>!r.already), cats=[...new Set([...S.settings.categories,...rows.map(r=>r.category)])];
  const note=r=>r.refunded?'devolvido':r.not_spending?'não é gasto':'';
  sheet('Confira antes de guardar',fresh.length?`<p class="muted small">${plural(fresh.length,'lançamento novo','lançamentos novos')}${rows.length-fresh.length?`, ${rows.length-fresh.length} já estavam aqui`:''}. Transferências próprias, aplicações e devoluções vêm desmarcadas.</p><form id="statement-form"><div class="statement">${fresh.map(r=>{const i=rows.indexOf(r);return `<div class="st-row"><label><input type="checkbox" name="pick" value="${i}" ${r.not_spending||r.refunded?'':'checked'}><span title="${esc(r.description)}">${esc(r.title)}<small>${dayLabel(r.day)}${note(r)?`, ${note(r)}`:''}</small></span></label><b class="${r.direction==='income'?'positive':''}">${r.direction==='income'?'+ ':''}${currency(r.amount_cents)}</b><select name="cat-${i}" aria-label="Categoria de ${esc(r.title)}">${cats.map(c=>`<option ${c===r.category?'selected':''}>${esc(c)}</option>`).join('')}</select></div>`;}).join('')}</div><p class="error" role="alert"></p><div class="sheet-foot"><button type="submit" class="primary full" id="statement-go"></button></div></form>`:'<div class="empty"><p>Tudo deste extrato já estava no app.</p></div>',true);
  countStatement();
}
function countStatement() { const b=$('#statement-go'); if(!b)return; const picked=$$('#statement-form [name=pick]:checked').map(x=>S.statement[x.value]), out=picked.filter(r=>r.direction==='expense').reduce((n,r)=>n+r.amount_cents,0); b.disabled=!picked.length; b.textContent=picked.length?`Guardar ${picked.length}, saídas de ${currency(out)}`:'Escolha ao menos um'; }
function redeemSheet(id) {
  const r=find(id); if(!r)return;
  sheet(`Trocar por ${r.title}?`,`<p class="muted">Custa ${num(r.details.price)} pontos. Sobram ${num(S.wallet.balance-r.details.price)} na carteira.</p><div class="actions"><button type="button" class="primary" data-redeem-yes="${id}">${icon('gift')}Trocar agora</button><button type="button" class="secondary close-dialog">Ainda não</button></div>`);
}

/* ---- Editor ---- */
const input = (name,label,type,value='',extra='') => `<label>${label}<input name="${name}" type="${type}" value="${esc(value)}" ${extra}></label>`;
const select = (name,label,options,value) => `<label>${label}<select name="${name}">${Object.entries(options).map(([v,l])=>`<option value="${v}" ${v===String(value)?'selected':''}>${l}</option>`).join('')}</select></label>`;
const choice = (name,label,options,value) => `<fieldset class="choice"><legend>${label}</legend><div>${Object.entries(options).map(([v,l])=>`<label><input type="radio" name="${name}" value="${v}" ${v===value?'checked':''}><span>${l}</span></label>`).join('')}</div></fieldset>`;
const stoneRow = (m={}) => `<div class="stone-row"><input type="hidden" name="ms_done" value="${m.done?1:''}"><input name="ms_title" maxlength="120" placeholder="Marco" aria-label="Marco" value="${esc(m.title||'')}"><input name="ms_day" type="date" aria-label="Prazo do marco" value="${esc(m.day||'')}">${iconButton('x','Tirar marco','data-stone-remove')}</div>`;
function openEditor(kind,id,defaults={}) {
  const r=id?find(id):null, d=r?.details||{};
  S.editing={kind,id,revision:r?.revision,on:defaults.on};
  $('#editor-title').textContent=`${r?'Editar':feminine.includes(kind)?'Nova':'Novo'} ${kinds[kind][0].toLowerCase()}`;
  const labels={wish:'O que você quer',meal:'O que você comeu?',transaction:'Descrição',memory:'O que ele deve lembrar',reward:'O que você quer ganhar'}, value=r?.day??defaults.day, focus=r?'':'autofocus';
  let f=input('title',labels[kind]||'Título','text',r?.title||defaults.title||'',`maxlength="200" ${focus} ${kind==='transaction'?'placeholder="Opcional: sem descrição, usamos a categoria"':'required'}`);
  if(kind==='transaction')f+=`${choice('direction','Tipo',{expense:'Saída',income:'Entrada'},d.direction||'expense')}<div class="form-grid">${input('amount','Valor (R$)','text',d.amount_cents?(d.amount_cents/100).toFixed(2).replace('.',','):'','required inputmode="decimal"')}${input('month','Mês','month',r?r.day.slice(0,7):S.month,'required')}</div><label>Categoria<input name="category" list="categories" value="${esc(d.category||'Outros')}" maxlength="80" required><datalist id="categories">${S.settings.categories.map(c=>`<option value="${esc(c)}">`).join('')}</datalist></label>`;
  if(kind==='goal') {
    const scope=r?d.scope||'objetivo':defaults.scope||'objetivo', y=Number(S.today.slice(0,4)), own=Number((r?.day||'').slice(0,4))||0, years=[...new Set([own,y,y+1].filter(Boolean))].sort(), pick=scope==='ano'&&own?own:S.today.slice(5)>='11-01'?y+1:y;
    f+=`${choice('scope','Tamanho',{ano:'Meta do ano',objetivo:'Objetivo'},scope)}<div data-when="ano" ${scope==='ano'?'':'hidden'}>${select('goal_year','Ano',Object.fromEntries(years.map(n=>[n,n])),pick)}</div><div data-when="objetivo" ${scope==='ano'?'hidden':''}>${input('day','Prazo','date',scope==='ano'?'':value||'')}</div><fieldset class="stones-edit"><legend>Marcos no caminho</legend><div id="stone-rows">${(d.milestones||[]).map(stoneRow).join('')}</div><button type="button" class="text-button" data-stone-add>${icon('plus')}Marco</button></fieldset>${records('habit').length?`<fieldset class="checks"><legend>Hábitos que levam até ela</legend>${inOrder(records('habit')).map(h=>`<label><input type="checkbox" name="habit_ids" value="${h.id}" ${(d.habit_ids||[]).includes(h.id)?'checked':''}><span>${esc(h.title)}</span></label>`).join('')}</fieldset>`:''}`;
  }
  if(kind==='goal')f+=`<fieldset class="goal-number"><legend>Tem um número? (opcional)</legend><div class="form-grid three">${input('target','Meta','number',d.target||'','min="0" max="1000000" placeholder="6"')}${input('unit','De quê','text',d.unit||'','maxlength="30" placeholder="livros"')}${input('count','Já fiz','number',d.count||0,'min="0" max="1000000"')}</div></fieldset>`;
  if(kind==='wish')f+=`<div class="form-grid">${input('wish_price','Preço (R$)','text',d.price_cents?(d.price_cents/100).toFixed(2).replace('.',','):'','inputmode="decimal" placeholder="Opcional"')}${input('wish_saved','Já guardei (R$)','text',d.saved_cents?(d.saved_cents/100).toFixed(2).replace('.',','):'','inputmode="decimal" placeholder="Opcional"')}</div>${input('url','Link','url',d.url||'','maxlength="500" placeholder="https://"')}`;
  if(kind==='reward')f+=input('price','Preço em pontos','number',d.price||600,'min="1" max="1000000" required')+'<p class="muted small">Uma semana boa rende uns 600 pontos.</p>';
  if(['task','habit','workout'].includes(kind)) {
    const rec=d.recurrence||(kind==='habit'?'daily':'once'), start=value??(!r&&kind!=='habit'?S.day:'');
    f+=`${choice('recurrence','Repete',{once:'Uma vez',daily:'Todo dia',weekly:'Semana',monthly:'Mês',interval:'A cada'},rec)}<div data-when="interval" ${rec==='interval'?'':'hidden'}>${input('interval_days','A cada quantos dias','number',d.interval_days||7,'min="1" max="365"')}<p class="muted small">Conta desde a última vez que você fez. Se atrasar, fica para hoje e a próxima se ajusta.</p></div><fieldset class="weekdays" data-when="weekly" ${rec==='weekly'?'':'hidden'}><legend>Dias da semana</legend><div>${days.map((name,i)=>`<label><input type="checkbox" name="weekdays" value="${i+1}" ${(d.weekdays||[]).includes(i+1)?'checked':''}><span>${name}</span></label>`).join('')}</div></fieldset><div data-when="monthly" ${rec==='monthly'?'':'hidden'}>${input('month_day','Dia do mês','number',d.month_day||1,'min="1" max="31"')}</div><div class="form-grid">${input('day',rec==='once'?'Dia':'A partir de','date',start)}${input('time','Horário','time',d.time||'')}</div>`;
    if(kind==='workout')f+=`<div class="form-grid">${select('activity','Atividade',activities,d.activity||'forca')}${input('duration_min','Minutos','number',d.duration_min||'','min="0" max="1440"')}</div><div class="form-grid">${input('distance_km','Distância (km)','text',d.distance_m?dec(d.distance_m/1000):'','inputmode="decimal" placeholder="Corrida, caminhada"')}${fit().routines.length?select('routine','Ficha de força',{'':'Nenhuma',...Object.fromEntries(fit().routines.map(x=>[x.id,esc(x.name)]))},d.routine||''):''}</div>`;
    f+=choice('weight','Quanto pesa',{leve:'Leve, 5',normal:'Normal, 10',pesado:'Pesado, 20'},d.weight||'normal');
    if(kind==='habit')f+=select('auto','Marca sozinho',{'':'Não, eu marco',...autoNames},d.auto||'')+`<p class="muted small">Água usa a meta do Fit. Sem besteira marca no dia seguinte, se houver refeição registrada e nenhuma besteira. Os do Apple Saúde dependem do atalho do iPhone (Ajustes).</p>${input('auto_value','Número do automático (opcional)','number',d.auto_value||'','min="0" max="100000" placeholder="Tela: máx. de minutos (120). Passos: mínimo (8000)"')}`;
    if(kind==='habit')f+=choice('part','Parte do dia',{'':'Auto',manha:'Manhã',dia:'Dia',noite:'Noite'},d.part||'');
    f+=kind==='task'?`<div class="form-grid">${select('area','Área',areas,d.area||defaults.area||'pessoal')}${select('priority','Prioridade',{normal:'Normal',alta:'Alta',baixa:'Baixa'},d.priority||'normal')}</div>`:select('area','Área da vida',Object.fromEntries(Object.entries(lifeAreas).map(([k,v])=>[k,v[0]])),d.area||(kind==='workout'?'corpo':'pessoal'));
  }
  if(kind==='event')f+=`${input('day','Data','date',value||S.day,'required')}<div class="form-grid">${input('time','Começa','time',d.time||'')}${input('end_time','Termina','time',d.end_time||'')}</div>${input('location','Local','text',d.location||'','maxlength="200"')}`;
  if(kind==='meal')f+=`<div class="form-grid">${select('meal','Refeição',mealNames,d.meal||defaults.meal||'almoco')}${input('day','Data','date',value||S.day,'required')}</div><div class="form-grid">${input('time','Horário','time',d.time||'')}${input('protein_g','Proteína (g)','number',d.protein_g||defaults.protein_g||'','min="0" max="500" placeholder="Opcional"')}</div><label class="switch"><span>Foi besteira<small>Apaga o quadrado deste dia</small></span><input type="checkbox" name="junk" ${d.junk||defaults.junk?'checked':''}><i></i></label>`;
  if(kind==='note')f+=input('day','Data','date',value??S.today);
  f+=`<label>${kind==='note'?'Anotação':'Observações'}<textarea name="notes" rows="${kind==='note'?8:3}" maxlength="12000" ${kind==='note'?'placeholder="Comece a linha com [ ] para virar item de lista"':''}>${esc(d.notes||(defaults.list?'[ ] ':''))}</textarea></label>`;
  if(kind==='meal')f+=`<label>Como foi<textarea name="reflection" rows="2" maxlength="8000">${esc(d.reflection||'')}</textarea></label>`;
  if(r&&repeats(r)&&defaults.on&&defaults.on<=S.today&&due(r,defaults.on))f+=missed(r,defaults.on)?`<button type="button" class="text-button" data-miss="${r.id}" data-on="${defaults.on}" data-undo>${icon('undo-2')}Desfazer o não fiz</button>`:`<button type="button" class="text-button" data-miss="${r.id}" data-on="${defaults.on}">${icon('x')}Não fiz ${defaults.on===S.today?'hoje':`em ${dayLabel(defaults.on)}`}</button>`;
  if(r)f+=repeats(r)&&defaults.on?`<button type="button" class="text-button danger" data-archive="${r.id}" data-on="${defaults.on}">${icon('trash-2')}Apagar</button>`:`<button type="button" class="text-button danger" data-archive="${r.id}">${icon('archive')}Arquivar</button>`;
  $('#editor-fields').innerHTML=f; $('#form-error').textContent=''; closeSheet(); if(!$('#editor').open)$('#editor').showModal(); $('#editor').scrollTop=0; icons();
}
function cents(value) {
  let v=String(value).trim().replace(/[R$\s]/g,''); if(/^-?\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(v))v=v.replace(/\./g,''); v=v.replace(',','.');
  if(!/^-?\d+(\.\d{1,2})?$/.test(v))throw new Error('Use um valor como 25,90.');
  const amount=Math.round(Number(v)*100); if(!Number.isSafeInteger(amount))throw new Error('Valor muito alto.'); return amount;
}
async function saveEditor(event) {
  const form=event.target, button=$('[type=submit]',form), {kind,id,revision}=S.editing; button.disabled=true; $('#form-error').textContent='';
  try {
    const fd=new FormData(form), details=Object.fromEntries(fd); let day=fd.get('day')??'';
    for(const k of ['title','day','month','amount','ms_title','ms_day','ms_done','goal_year'])delete details[k];
    if(kind==='transaction'){details.amount_cents=cents(fd.get('amount'));day=`${fd.get('month')}-01`;}
    if(['task','habit','workout'].includes(kind))details.weekdays=fd.getAll('weekdays').map(Number);
    if('duration_min' in details)details.duration_min=Number(details.duration_min);
    if('protein_g' in details)details.protein_g=Number(details.protein_g)||0;
    if('distance_km' in details){details.distance_m=Math.round(toNum(details.distance_km)*1000);delete details.distance_km;}
    if('month_day' in details)details.month_day=Number(details.month_day);
    if('auto_value' in details)details.auto_value=Number(details.auto_value)||0;
    if('interval_days' in details)details.interval_days=Number(details.interval_days)||7;
    if(kind==='wish'){for(const [k,to] of [['wish_price','price_cents'],['wish_saved','saved_cents']]){const v=String(details[k]||'').trim();details[to]=v?cents(v):0;delete details[k];}if(details.price_cents<0||details.saved_cents<0)throw new Error('Use valores positivos.');}
    if('price' in details)details.price=Number(details.price);
    if(kind==='meal')details.junk=fd.get('junk')==='on';
    if(kind==='goal') {
      const dates=fd.getAll('ms_day'), marks=fd.getAll('ms_done');
      details.milestones=fd.getAll('ms_title').map((title,i)=>({title:title.trim(),day:dates[i],done:marks[i]==='1'})).filter(m=>m.title);
      details.habit_ids=fd.getAll('habit_ids'); if(details.scope==='ano')day=`${fd.get('goal_year')}-12-31`;
      details.target=Number(fd.get('target'))||0; details.count=Number(fd.get('count'))||0; details.unit=String(fd.get('unit')||'').trim();
    }
    const payload={kind,title:fd.get('title'),day,details}; if(id)Object.assign(payload,{id,revision});
    const saved=await api('save',payload), list=sideKinds.includes(kind)?'side':'records';
    S[list]=[...S[list].filter(r=>r.id!==saved.id),saved]; S.gameStale=true; $('#editor').close(); status(''); render(); syncScore(); toast(id?'Alteração salva.':'Registro salvo.');
  } catch(e) { $('#form-error').textContent=e.message; } finally { button.disabled=false; }
}
// Guarda um registro já existente com alguns detalhes trocados.
async function patch(r,change) { const saved=await api('save',{id:r.id,revision:r.revision,kind:r.kind,title:r.title,day:r.day,details:{...r.details,...change}}); swap(saved); return saved; }
// Apagar algo que se repete: só aquele dia, dali em diante, ou tudo.
function deleteSheet(id,day) {
  const r=find(id); if(!r)return; $('#editor').close();
  const one=day===S.today?'Só hoje':`Só em ${dayNames[weekday(day)-1].toLowerCase()}, ${dayLabel(day)}`;
  sheet(`Apagar ${r.title}?`,`<p class="muted">Isto se repete. O que sai?</p><button type="button" data-skip-one="${id}" data-on="${day}">${icon('calendar-x')}${esc(one)}<em>os outros seguem</em></button><button type="button" data-end-from="${id}" data-on="${day}">${icon('calendar-off')}Deste dia em diante<em>o que passou fica</em></button><button type="button" class="danger" data-archive="${id}">${icon('trash-2')}Todos os dias<em>pode restaurar</em></button>`);
}
async function endFrom(id,day) {
  const r=find(id); if(!r)return; closeSheet();
  if(r.day&&day<=r.day)return archive(id);
  const before=r.details.until||'';
  try { await patch(r,{until:shift(day,-1)}); S.gameStale=true; render(); syncScore(); toast('Parou aqui. O que passou ficou.',async()=>{await patch(find(id),{until:before});S.gameStale=true;render();syncScore();}); }
  catch(e) { toast(e.message); }
}
async function carryGoal(id) {
  const r=find(id); if(!r)return; const old=r.day, put=async(rec,day)=>{swap(await api('save',{id:rec.id,revision:rec.revision,kind:rec.kind,title:rec.title,day,details:rec.details}));S.gameStale=true;render();};
  try { await put(r,`${goalYear()}-12-31`); toast(`Agora é meta de ${goalYear()}.`,()=>put(find(id),old)); } catch(e) { toast(e.message); }
}
async function archive(id) {
  const r=find(id), list=sideKinds.includes(r.kind)?'side':'records', gone=await api('archive',{id,revision:r.revision,archived:true});
  S[list]=S[list].filter(x=>x.id!==id); S.gameStale=true; $('#editor').close(); closeSheet(); render(); syncScore();
  toast(r.kind==='memory'?'Esquecido.':'Arquivado.',async()=>{const back=await api('archive',{id,revision:gone.revision,archived:false});S[list]=[...S[list],back];S.gameStale=true;render();});
}
const linkUrl = (name,params='') => new URL(`${name}.php?t=${S.settings[name+'_token']}${params}`,location.href).href;
function importSummary(finance,report) { const sum=o=>Object.values(o||{}).reduce((a,b)=>a+(Array.isArray(b)?b.length:b),0), created=sum(report?.created), invalid=sum(report?.invalid); return finance+created===0?'Nada novo para importar: tudo já estava aqui.':`Importação concluída: ${finance} lançamentos e ${created} outros registros.${invalid?` ${invalid} com dados inválidos ficaram de fora.`:''}`; }
function download(content,name,type) { const url=URL.createObjectURL(new Blob([content],{type})), a=document.createElement('a'); a.href=url; a.download=name; a.click(); setTimeout(()=>URL.revokeObjectURL(url),2000); }
function exportCsv() {
  const cell=v=>`"${String(v).replace(/^[=+@\-]/,"'$&").replace(/"/g,'""')}"`;
  const rows=[['Mês','Descrição','Tipo','Categoria','Valor'],...financial().tx.map(r=>[r.day.slice(0,7),r.title,r.details.direction==='income'?'Entrada':'Saída',r.details.category,(r.details.amount_cents/100).toFixed(2).replace('.',',')])];
  download('\ufeff'+rows.map(r=>r.map(cell).join(';')).join('\r\n'),`financas-${S.month}.csv`,'text/csv;charset=utf-8');
}
function exportCalendar() {
  const safe=s=>String(s).replace(/\\/g,'\\\\').replace(/\n/g,'\\n').replace(/,/g,'\\,').replace(/;/g,'\\;'), lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Controle Vida//Agenda//PT-BR','CALSCALE:GREGORIAN'];
  records('event').forEach(r=>{const date=r.day.replaceAll('-',''),time=r.details.time;lines.push('BEGIN:VEVENT',`UID:${r.id}@controlevida`,`DTSTAMP:${new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'')}`,time?`DTSTART;TZID=America/Sao_Paulo:${date}T${time.replace(':','')}00`:`DTSTART;VALUE=DATE:${date}`,`SUMMARY:${safe(r.title)}`,`DESCRIPTION:${safe(r.details.notes||'')}`,`LOCATION:${safe(r.details.location||'')}`);if(time&&r.details.end_time)lines.push(`DTEND;TZID=America/Sao_Paulo:${date}T${r.details.end_time.replace(':','')}00`);lines.push('END:VEVENT');});
  lines.push('END:VCALENDAR'); download(lines.join('\r\n')+'\r\n','controlevida-agenda.ics','text/calendar;charset=utf-8');
}

/* ---- Toques ---- */
function goTalk() { closeSheet(); S.focusChat=true; if(roomy.matches&&S.view!=='chat'&&S.view!=='miro')paintChat(true); else navigate('chat'); }
async function toggleStone(b) {
  const r=find(b.dataset.goal), i=Number(b.dataset.stone), list=r.details.milestones.map((m,n)=>n===i?{...m,done:!m.done}:m), box=b.getBoundingClientRect();
  await patch(r,{milestones:list});
  const g=S.game.goals.find(x=>x.id===r.id), next=list.findIndex(m=>!m.done);
  if(g)Object.assign(g,{milestones:list,current:next<0?null:next,milestones_done:list.filter(m=>m.done).length});
  render(); if(!list[i].done)return;
  burst(box.left+box.width/2,box.top+box.height/2,14);
  if(next<0)toast('Todos os marcos feitos. Marque a meta para ganhar o troféu.');
}
async function redeem(b) {
  const r=find(b.dataset.redeemYes); b.disabled=true;
  try { const out=await api('redeem',{id:r.id,revision:r.revision}); swap(out.reward); S.wallet=out.wallet; render(); moment({big:`−${num(r.details.price)}`,title:`${r.title}: é sua`,text:'Você pagou com o que fez. Aproveite sem culpa.',tone:'gold'}); }
  finally { b.disabled=false; }
}
async function runStrava(b) {
  const route=b.dataset.strava; b.disabled=true; status('saving');
  try { const out=await strava(route); if(out.url){location.href=out.url;return;} await refresh(); toast(route==='sync'?`Strava: ${out.novos} novas atividades, ${out.marcados} treinos marcados.`:'Strava desligado.'); }
  finally { b.disabled=false; status(''); }
}
async function showArchives() {
  S.archived=(await api('list',undefined,{archived:1})).filter(r=>r.status==='archived');
  $('#archives').innerHTML=S.archived.length?S.archived.map(r=>integration(kinds[r.kind]?.[1]||'archive',esc(r.title),kinds[r.kind]?.[0]||'Registro',`<button type="button" class="text-button" data-restore="${r.id}">Restaurar</button>`)).join(''):'<p class="muted small">Nenhum registro arquivado.</p>'; icons();
}
// Cada atributo data- tem uma ação. O botão dispara a primeira que reconhecer.
const actions = {
  themePick:async b=>{const t=applyTheme(b.dataset.themePick);S.settings.theme=t;render();try{await api('prefs',{theme:t});}catch{toast('Tema trocado neste aparelho. Não deu para guardar na conta agora.');}},
  module:async b=>{const k=b.dataset.module,was=S.settings.modules_off||[],next=was.includes(k)?was.filter(x=>x!==k):[...was,k];S.settings.modules_off=next;render();try{S.settings.modules_off=(await api('prefs',{modules_off:next})).modules_off;}catch(e){S.settings.modules_off=was;render();throw e;}},
  view:b=>{closeSheet();navigate(b.dataset.view);},
  go:b=>{const [view,tab]=b.dataset.go.split(':');navigate(view);if(tab){if(view==='fit')S.fitTab=tab;else S.youTab=tab;render();}},
  talk:goTalk,
  quick:b=>quickSheet(b.dataset.quick),
  new:b=>b.dataset.new==='note'?openNote(null,!!b.dataset.list):openEditor(b.dataset.new,null,{meal:b.dataset.meal,area:b.dataset.area,day:b.dataset.day,scope:b.dataset.scope,list:b.dataset.list}),
  note:b=>openNote(b.dataset.note),
  paperCheck:b=>{const li=b.closest('li');li.classList.toggle('on');b.setAttribute('aria-pressed',li.classList.contains('on'));S.paper.dirty=true;savePaper();},
  paperX:b=>{const li=b.closest('li'),prev=li.previousElementSibling;li.remove();S.paper.dirty=true;$('input',prev||$('#note-sheet .paper-list li'))?.focus();},
  paperAdd:()=>{$('#note-sheet .paper-list').insertAdjacentHTML('beforeend',paperItem());icons();$('#note-sheet .paper-item:last-child input').focus();},
  edit:b=>{const r=find(b.dataset.edit);if(r?.kind==='book')return bookSheet(r.id);if(r?.kind==='journal')return journalSheet(r.day);if(r?.kind==='note')return openNote(r.id);if(r)openEditor(r.kind,r.id,{on:b.closest('[data-day]')?.dataset.day||b.closest('[data-drop]')?.dataset.drop||''});},
  skipOne:b=>{$('#editor').close();return moveDay(b.dataset.skipOne,b.dataset.on,'');},
  miss:b=>'undo' in b.dataset?markMissed(b.dataset.miss,b.dataset.on,false):reasonSheet(b.dataset.miss,b.dataset.on),
  missWhy:b=>markMissed(b.dataset.missWhy,b.dataset.on,true,b.dataset.why),
  goalInc:async b=>{const r=find(b.dataset.goalInc);if(!r)return;b.disabled=true;const n=(r.details.count||0)+1;await patch(r,{count:n});S.gameStale=true;render();toast(n>=r.details.target?'Número batido! Quando quiser, marque a meta como cumprida.':`${n} de ${r.details.target}.`,async()=>{await patch(find(r.id),{count:n-1});render();});},
  vacationOff:async b=>{b.disabled=true;await api('vacation',{on:false});await refresh(true);toast('Bem-vindo de volta.');},
  pushOn:b=>{b.disabled=true;return pushOn().finally(()=>{b.disabled=false;});},
  pushTest:async()=>{const r=await api('push_test',{});toast(r.sent?'Mandei. Deve chegar em segundos.':'Nenhum aparelho respondeu. Desligue e ligue de novo.');},
  pushOff:async()=>{await api('push_off',{});const sub=await(await navigator.serviceWorker.ready).pushManager.getSubscription();await sub?.unsubscribe();S.settings.push={devices:0};S.settings.reminders={...(S.settings.reminders||{}),on:false};render();toast('Lembretes desligados.');},
  weekHide:b=>{localStorage.setItem('cv-week-seen',b.dataset.weekHide);render();},
  weekTalk:b=>{localStorage.setItem('cv-week-seen',b.dataset.weekKey);S.draft=b.dataset.weekTalk;goTalk();},
  budgetEdit:()=>budgetSheet(),
  endFrom:b=>endFrom(b.dataset.endFrom,b.dataset.on),
  carry:b=>{b.disabled=true;return carryGoal(b.dataset.carry);},
  check:async b=>{const id=b.dataset.check,day=b.dataset.day||S.day;if(b.dataset.rest){const r=find(id);try{swap(await api('reschedule',{id,revision:r.revision,from:day,undo:true}));}catch(e){toast(e.message);return;}}await mark(id,day,b);},
  routine:b=>{b.disabled=true;return runRoutine(b.dataset.routine);},
  routineEdit:routineSheet,
  dayPick:b=>{S.day=b.dataset.dayPick;render();},
  selectDay:b=>{S.day=b.dataset.selectDay;if(S.agendaTab==='mes')S.month=S.day.slice(0,7);render();},
  shift:b=>{S.day=shift(S.day,Number(b.dataset.shift));if(S.view!=='fit'&&S.day>S.today)S.day=S.today;render();},
  today:()=>{S.day=S.today;render();},
  weekShift:b=>{const n=7*Number(b.dataset.weekShift);S.week=shift(S.week,n);if(S.view==='agenda')S.day=shift(S.day,n);render();},
  thisWeek:()=>{S.week=weekStart(S.today);S.day=S.today;render();},
  monthShift:b=>{S.month=shiftMonth(S.month,Number(b.dataset.monthShift));if(S.view==='agenda')S.day=S.today.startsWith(S.month)?S.today:`${S.month}-01`;if(S.filter.startsWith('cat:'))S.filter='all';render();},
  thisMonth:()=>{S.month=S.today.slice(0,7);S.day=S.today;render();},
  agendaTab:b=>{S.agendaTab=b.dataset.agendaTab;S.month=S.day.slice(0,7);S.week=weekStart(S.day);render();},
  youTab:b=>{S.youTab=b.dataset.youTab;S.search='';render();},
  filter:b=>{S.filter=b.dataset.filter;render();},
  moveTo:b=>moveDay(b.dataset.moveId,b.dataset.from,b.dataset.moveTo),
  move:b=>moveSheet(b.dataset.move,b.dataset.from),
  unmove:b=>unmove(b.dataset.unmove,b.dataset.from),
  restDone:async b=>{const id=b.dataset.restDone,day=b.dataset.from,r=find(id);swap(await api('reschedule',{id,revision:r.revision,from:day,undo:true}));await mark(id,day);},
  junk:async b=>{const r=find(b.dataset.junk);await patch(r,{junk:!r.details.junk});render();},
  todo:async b=>{const r=find(b.dataset.todo),lines=r.details.notes.split('\n'),i=Number(b.dataset.line);lines[i]=lines[i].replace(/\[( |x)\]/i,(_,c)=>c===' '?'[x]':'[ ]');b.classList.toggle('on');await patch(r,{notes:lines.join('\n')});render();},
  stone:toggleStone,
  stoneAdd:()=>{$('#stone-rows').insertAdjacentHTML('beforeend',stoneRow());icons();$('[name=ms_title]',$('#stone-rows').lastElementChild).focus();},
  stoneRemove:b=>b.closest('.stone-row').remove(),
  accountAdd:()=>{$('#account-rows').insertAdjacentHTML('beforeend',accountRow());icons();$('input',$('#account-rows').lastElementChild).focus();},
  accountRemove:b=>b.closest('.account-row').remove(),
  challenge:challengeSheet, snapshot:snapshotSheet, statement:statementSheet,
  wishDone:b=>wishDone(b.dataset.wishDone), wishReward:b=>openEditor('reward',null,{title:find(b.dataset.wishReward)?.title}),
  redeem:b=>redeemSheet(b.dataset.redeem), redeemYes:redeem,
  suggest:async b=>{S.side.push(await api('save',{kind:'reward',title:b.dataset.suggest,day:'',details:{price:Number(b.dataset.price)}}));render();},
  archive:b=>{if($('#note-sheet').open){S.paper=null;$('#note-sheet').close();}return b.dataset.on?deleteSheet(b.dataset.archive,b.dataset.on):archive(b.dataset.archive);},
  say:b=>sendChat(b.dataset.say), chatRetry:()=>sendChat(S.lastSaid||''), chatUnphoto:b=>{S.chatFiles.splice(+b.dataset.chatUnphoto,1);paintChat(true);},
  copyText:async b=>{await navigator.clipboard.writeText(b.dataset.copyText);toast('Copiado.');},
  copyScript:async()=>{const r=await fetch(linkUrl('widget','&script=1'));if(!r.ok)throw new Error('Não foi possível buscar o script.');await navigator.clipboard.writeText(await r.text());toast('Script copiado. Cole no Scriptable.');},
  link:async b=>{const on=b.dataset.enable==='on';await api('link',{name:b.dataset.link,enable:on});await refresh();toast(on?'Endereço criado.':'Endereço desligado.');},
  backup:async()=>download(JSON.stringify(await api('export'),null,2),`controlevida-${S.today}.json`,'application/json'),
  migrate:async b=>{b.disabled=true;try{const r=await api('migrate',{});await refresh();toast(importSummary(r.finance.new_records,r));}finally{b.disabled=false;}},
  strava:runStrava,
  fitTab:b=>{S.fitTab=b.dataset.fitTab;S.day=S.today;S.week=weekStart(S.today);render();},
  fichaNew:()=>fichaSheet(),
  fichaEdit:b=>fichaSheet(b.dataset.fichaEdit),
  fichaStart:b=>{if(S.train){trainPaint();return;}trainStart(b.dataset.fichaStart);},
  fichaDel:async b=>{await fitSave({routines:fit().routines.filter(r=>r.id!==b.dataset.fichaDel)});closeSheet();render();toast('Ficha apagada. Os treinos feitos continuam guardados.');},
  exAdd:()=>{$('#ex-rows').insertAdjacentHTML('beforeend',exRow());icons();$('#ex-rows .ex-row:last-child input').focus();},
  exDel:b=>b.closest('.ex-row').remove(),
  trainOpen:()=>trainPaint(),
  trainHide:()=>{trainRead();trainKeep();$('#train').close();render();},
  trainStep:b=>{trainRead();const [k,n]=b.dataset.trainStep.split(':'),e=S.train.exercises[S.train.i];e.cur[k]=Math.max(k==='reps'?1:0,e.cur[k]+Number(n));trainKeep();trainPaint();},
  trainSet:()=>{trainRead();const t=S.train,e=t.exercises[t.i];e.done.push({...e.cur});t.rest=Date.now()+fit().rest_s*1000;if(e.done.length===e.sets&&t.i<t.exercises.length-1)t.i++;trainKeep();trainPaint();},
  trainUndo:()=>{trainRead();const t=S.train;t.exercises[t.i].done.pop();t.rest=0;trainKeep();trainPaint();},
  trainGo:b=>{trainRead();const t=S.train,n=Number(b.dataset.trainGo);if(n>=0&&n<t.exercises.length)t.i=n;trainKeep();trainPaint();},
  trainSkip:()=>{trainRead();S.train.rest=0;trainKeep();trainPaint();},
  trainEnd:()=>trainEnd(),
  trainDrop:b=>{if(!b.dataset.sure){b.dataset.sure='1';b.textContent='Descartar mesmo?';return;}S.train=null;trainKeep();$('#train').close();render();toast('Treino descartado.');},
  loadOpen:b=>loadSheet(b.dataset.loadOpen),
  sessionsOpen:()=>sessionsSheet(),
  runSetup:()=>runSheet(),
  runOff:async()=>{await fitSave({run:null});closeSheet();render();toast('Plano de corrida tirado.');},
  favAdd:b=>{const f=fit().favorites[Number(b.dataset.favAdd)];return addMeal(f.title,f.meal,{protein_g:f.protein_g,junk:f.junk});},
  favStar:async b=>{const r=find(b.dataset.favStar),list=fit().favorites.slice(),i=favIndex(r);if(i>=0)list.splice(i,1);else list.push({title:r.title,meal:r.details.meal,protein_g:r.details.protein_g||0,junk:!!r.details.junk});await fitSave({favorites:list});render();toast(i>=0?'Saiu das favoritas.':'Favorita guardada: agora é um toque para registrar.');},
  menuEat:b=>{const slot=b.dataset.menuEat,dish=fit().menu[S.day][slot],fav=fit().favorites.find(f=>sameDish(f.title,dish));return addMeal(dish,slot,{protein_g:fav?.protein_g||0});},
  menuEdit:()=>menuSheet(),
  dishesEdit:()=>dishesSheet(),
  marketList:()=>marketList(),
  search:()=>searchSheet(),
  searchOpen:b=>{closeSheet();const r=find(b.dataset.searchOpen);if(!r)return;if(r.kind==='book'){S.youTab='livros';navigate('you');S.youTab='livros';render();return bookSheet(r.id);}if(r.kind==='journal')return journalSheet(r.day);if(r.kind==='note')return openNote(r.id);openEditor(r.kind,r.id,{});},
  searchGo:b=>{closeSheet();const [view,tab]=b.dataset.searchGo.split(':');navigate(view);if(tab){if(view==='fit')S.fitTab=tab;else S.youTab=tab;render();}},
  bookNew:()=>bookSheet(),
  bookUnfile:async b=>{await bookApi('remove',{id:b.dataset.bookUnfile});await refresh(true);bookSheet(b.dataset.bookUnfile);toast('PDF tirado. O livro continua na estante.');},
  journalRate:async b=>{const day=b.dataset.on,n=Number(b.dataset.journalRate),typed=$('[name=text]',b.closest('form'))?.value.trim()??jText(journal(day));await journalSave(day,{rating:journal(day)?.details.rating===n?0:n,text:typed});},
  journalRemove:async b=>{const day=b.dataset.journalRemove;await api('journal',{day,remove:true});closeSheet();journalPut(day,null);toast('Dia apagado da linha do tempo.');},
  journalDay:b=>journalSheet(b.dataset.journalDay),
  tlMode:b=>{S.tlMode=b.dataset.tlMode;render();},
  tlYear:b=>{S.tlYear=(S.tlYear||Number(S.today.slice(0,4)))+Number(b.dataset.tlYear);render();},
  dayUnphoto:async b=>{const day=b.dataset.dayUnphoto,out=await dayApi('delete',{day});journalPut(day,out.record);toast('Foto tirada.');},
  markTake:async b=>{const x=markIdeas().find(i=>i.key===b.dataset.markTake);if(!x)return;await journalSave(x.day,{milestone:x.title});toast('Marco guardado na linha do tempo.');},
  markSkip:b=>{try{localStorage.setItem('cv-marcos-fora',JSON.stringify([...markSkipped(),b.dataset.markSkip].slice(-200)));}catch{}render();},
  journalShift:b=>{S.journalMonth=shiftMonth(S.journalMonth||thisMonth(),Number(b.dataset.journalShift));render();},
  minimalOpen:()=>minimalSheet(),
  minimalOff:async()=>{await api('minimal',{on:false});await refresh(true);toast('Dia mínimo desfeito. Tudo voltou para hoje.');},
  runs:()=>runsSheet(),
  shopToggle:b=>shopToggle(b.dataset.shopToggle),
  shopRemove:async b=>{shopPut(await api('shopping',{remove:[b.dataset.shopRemove]}));},
  shopClear:async()=>{shopPut(await api('shopping',{clear_done:true}));toast('Comprados fora da lista.');},
  shopCopy:async()=>{const text=shopping().filter(x=>!x.done).map(x=>`- ${x.text}`).join('\n');try{await navigator.clipboard.writeText(text);toast('Lista copiada.');}catch{toast('Não deu para copiar.');}},
  focusOpen:()=>focusSheet(),
  focusStop:()=>{const run=focusRun();if(!run)return;const min=Math.floor((Date.now()-run.start)/60000);if(min>=5)focusDone(min);else{focusSet(null);toast('Foco cancelado. Menos de 5 minutos não conta.');}},
  reviewShift:b=>{S.reviewMonth=shiftMonth(reviewMonth(),Number(b.dataset.reviewShift));render();},
  reviewImage:()=>reviewImage(),
  panelEdit:()=>panelSheet(),
  panelToggle:b=>{const p=panelPrefs(),k=b.dataset.panelToggle;panelSave({order:p.order,off:p.off.includes(k)?p.off.filter(x=>x!==k):[...p.off,k]},`[data-panel-toggle="${k}"]`);},
  panelMove:b=>{const p=panelPrefs(),k=b.dataset.panelMove,vis=p.order.filter(x=>!panelBlocks[x][2]||modOn(panelBlocks[x][2])),i=vis.indexOf(k),j=i+Number(b.dataset.dir);if(j<0||j>=vis.length)return;const order=[...p.order],a=order.indexOf(k),c=order.indexOf(vis[j]);[order[a],order[c]]=[order[c],order[a]];panelSave({order,off:p.off},`[data-panel-move="${k}"][data-dir="${b.dataset.dir}"]`);},
  menuAsk:()=>{const w=menuWeek();S.draft=`Monte meu cardápio de almoço e jantar da semana de ${dayLabel(w[0])} a ${dayLabel(w[6])} e grave, com os ingredientes de cada prato.`;goTalk();},
  waterAdd:async b=>{const ml=Math.max(0,(fit().water[S.day]||0)+Number(b.dataset.waterAdd));S.settings.fit=await api('water',{day:S.day,ml});render();},
  targetsEdit:()=>{const t=fit().targets;sheet('Metas do dia',`<form id="targets-form"><div class="form-grid">${input('protein_g','Proteína (g)','number',t.protein_g||'','min="0" max="500" placeholder="Ex.: 120"')}${input('water_l','Água (litros)','text',t.water_ml?dec(t.water_ml/1000):'','inputmode="decimal" placeholder="Ex.: 2,5"')}</div><p class="muted small">Vazio ou zero desliga o contador. A proteína soma o que você anotar em cada refeição.</p><div class="actions"><button type="submit" class="primary">Salvar</button></div></form>`);},
  closetTab:b=>{S.closetTab=b.dataset.closetTab;render();},
  closetCat:b=>{S.closetCat=b.dataset.closetCat;S.closetSub='';render();},
  closetSub:b=>{S.closetSub=b.dataset.closetSub;render();},
  closetUse:b=>{S.closetUse=b.dataset.closetUse;render();},
  pieceUse:async b=>{const [id,u]=b.dataset.pieceUse.split(':'),uso=pieceOf(id)?.uso===u?'':u;S.closet=await closetApi('use',{id,uso});render();pieceSheet(id);toast(uso?`Marcada: ${closetUses[uso]}.`:'Desmarcada.');},
  closetSort:()=>{const k=Object.keys(closetSorts);S.closetSort=k[(k.indexOf(S.closetSort)+1)%k.length];render();},
  piece:b=>pieceSheet(b.dataset.piece),
  pieceWear:async b=>{const id=b.dataset.pieceWear,on=pieceOf(id)?.last!==S.today;S.closet=await closetApi('wear',{id,day:S.today,on});render();pieceSheet(id);toast(on?'Marcada como usada hoje.':'Desmarcada.');},
  lookNew:()=>lookEditor(),
  look:b=>lookSheet(b.dataset.look),
  lookEdit:b=>lookEditor(b.dataset.lookEdit),
  lookWear:async b=>{const id=b.dataset.lookWear,l=S.closet.looks.find(x=>x.id===id),on=!lookWorn(l);S.closet=await closetApi('look_wear',{id,day:S.today,on});closeSheet();render();toast(on?'Look de hoje anotado.':'Desmarcado.');},
  lookDelete:b=>sheet('Apagar este look?',`<p class="muted">As peças continuam no guarda-roupa.</p><div class="actions"><button type="button" class="secondary danger" data-look-yes="${b.dataset.lookDelete}">Apagar</button><button type="button" class="primary close-dialog">Manter</button></div>`),
  lookUnphoto:async b=>{const id=b.dataset.lookUnphoto;S.closet=await closetApi('look_unphoto',{id});render();lookSheet(id);toast('Foto tirada do look.');},
  lookYes:async b=>{S.closet=await closetApi('look_delete',{id:b.dataset.lookYes});closeSheet();render();toast('Look apagado.');},
  pieceDelete:b=>sheet('Apagar esta peça?',`<p class="muted">A foto sai do servidor e não volta.</p><div class="actions"><button type="button" class="secondary danger" data-piece-yes="${b.dataset.pieceDelete}">Apagar</button><button type="button" class="primary close-dialog">Manter</button></div>`),
  pieceYes:async b=>{S.closet=await closetApi('delete',{id:b.dataset.pieceYes});closeSheet();render();toast('Peça apagada.');},
  photoDelete:b=>sheet('Apagar esta foto?',`<p class="muted">Ela sai do servidor e não volta.</p><div class="actions"><button type="button" class="secondary danger" data-photo-yes="${b.dataset.photoDelete}">Apagar</button><button type="button" class="primary close-dialog">Manter</button></div>`),
  photoYes:async b=>{S.photos=await photoApi('delete',{id:b.dataset.photoYes});closeSheet();render();toast('Foto apagada.');},
  logout:async()=>{await api('logout',{});showLogin();location.reload();},
  revoke:async b=>{await api('revoke',{id:b.dataset.revoke});await loadConnections();toast('Conexão revogada.');},
  assistantForget:async()=>{await api('assistant',{api_key:''});await refresh();paintChat();toast('Chave apagada.');},
  archives:showArchives,
  restore:async b=>{const r=S.archived.find(x=>x.id===b.dataset.restore);await api('archive',{id:r.id,revision:r.revision,archived:false});await refresh();toast('Registro restaurado.');},
  exportCsv, exportCalendar
};
document.addEventListener('click',async event=>{
  const el=event.target;
  if(el.matches('dialog')){const box=el.getBoundingClientRect();if(el.id==='moment'||event.clientY<box.top||event.clientY>box.bottom||event.clientX<box.left||event.clientX>box.right)el.close();return;}
  const b=el.closest('button,a'); if(!b)return;
  if(b.classList.contains('close-dialog'))return b.closest('dialog').close();
  const key=Object.keys(actions).find(k=>k in b.dataset); if(!key)return;
  if(b.matches('a'))event.preventDefault();
  try { await actions[key](b); } catch(e) { toast(e.message); }
});
// Foto da conversa que j� saiu do servidor: some em vez de ficar quebrada.
document.addEventListener('error',event=>{if(event.target.matches?.('.msg-photos img'))event.target.remove();},true);
document.addEventListener('change',async event=>{
  const el=event.target, file=el.files?.[0];
  try {
    if(el.name==='recurrence'||el.name==='scope'){$$('[data-when]',el.form).forEach(x=>x.hidden=x.dataset.when!==el.value);if(el.name==='recurrence')$('[name=day]',el.form).closest('label').firstChild.textContent=el.value==='once'?'Dia':'A partir de';}
    if(el.dataset.moveDate&&el.value)await moveDay(el.dataset.moveDate,el.dataset.from,el.value);
    if(el.name==='pick')countStatement();
    if(el.id==='read-habit'){await api('prefs',{read_habit:el.value});S.settings.read_habit=el.value||undefined;toast(el.value?'Guardar a página vai marcar esse hábito.':'A leitura não marca mais nenhum hábito.');return;}
    if(!file)return;
    if(el.id==='chat-file'){const list=[...el.files],csv=list.find(f=>/\.csv$/i.test(f.name)||/csv/.test(f.type));if(csv){if(csv.size>5000000)throw new Error('Arquivo muito grande.');S.statement=(await api('statement_preview',{csv:await csv.text()})).rows;statementPreview();return;}await addChatFiles(list);return;}
    if(el.id==='closet-file')await addPieces([...el.files]);
    if(el.id==='book-file'){const id=el.dataset.for;status('saving');await bookUpload(id,file);await refresh(true);status('');bookSheet(id);toast('PDF guardado.');}
    if(el.id==='book-files'){const list=[...el.files];let ok=0;const bad=[];status('saving');for(const f of list){try{bookFits(f);const b=await api('save',{kind:'book',title:f.name.replace(/\.pdf$/i,'').replace(/[_]+/g,' ').trim().slice(0,200)||'Livro',day:'',details:{}});await bookUpload(b.id,f);ok++;}catch(e){bad.push(e.message);}}await refresh(true);status('');toast(bad.length?`${ok?`${plural(ok,'livro entrou','livros entraram')}. `:''}${bad[0]}`:`${plural(ok,'livro entrou','livros entraram')} na estante.`);}
    if(el.id==='meal-photo')await mealPhoto(file);
    if(el.classList.contains('day-photo-file')){const day=el.dataset.day,body=new FormData();status('saving');body.append('foto',(await chatPhoto(file)).blob,'foto-do-dia');body.append('day',day);const out=await dayApi('upload',body);status('');journalPut(day,out.record);toast('Foto do dia guardada.');}
    if(el.id==='look-photo'){if(file.size>12582912)throw new Error('Imagem muito grande. O limite é 12 MB.');const id=el.dataset.for,body=new FormData();body.append('id',id);body.append('foto',file);status('saving');S.closet=await closetApi('look_photo',body);status('');render();lookSheet(id);toast('Foto guardada no look.');}
    if(el.id==='photo-file'){if(file.size>12582912)throw new Error('Imagem muito grande. O limite é 12 MB.');status('saving');const body=new FormData();body.append('foto',file);body.append('day',S.today);S.photos=await photoApi('upload',body);status('');render();toast('Foto guardada.');}
    if(el.id==='import-file'){if(file.size>5000000)throw new Error('Arquivo muito grande.');const r=await api('import',JSON.parse(await file.text()));await refresh();toast(importSummary(r.new_records,r.state));}
    if(el.id==='statement-file'){S.statement=(await api('statement_preview',{csv:await file.text()})).rows;statementPreview();}
  } catch(e) { status(''); toast(e.message); } finally { if(file)el.value=''; }
});
document.addEventListener('input',event=>{
  const el=event.target;
  if(el.id==='search'){const at=el.selectionStart;S.search=el.value;render();const now=$('#search');now.focus();now.setSelectionRange(at,at);}
  if(el.id==='chat-input'){S.draft=el.value;growInput();}
  if(el.id==='global-search')paintSearch(el.value);
});
const forms = {
  'record-form':(form,fd,event)=>saveEditor(event),
  'chat-form':(form,fd)=>sendChat(String(fd.get('text')||'')),
  'routine-form':async(form,fd)=>{const ids=fd.getAll('id');localStorage.setItem(routineKey,JSON.stringify(ids));for(const r of records('habit')){const on=ids.includes(r.id),p=r.details.part||'';if(on&&p&&p!=='manha')await patch(r,{part:'manha'});else if(!on&&p==='manha')await patch(r,{part:''});}closeSheet();render();},
  'challenge-form':async(form,fd)=>{await api('challenge',{title:fd.get('title'),start:fd.get('start'),days:Number(fd.get('days')),habit_ids:fd.getAll('id')});closeSheet();await loadGame();toast('Desafio no ar.');},
  'snapshot-form':async(form,fd)=>{
    const types=fd.getAll('type'), amounts=fd.getAll('amount'), accounts=fd.getAll('name').map((name,i)=>({name:name.trim(),type:types[i],amount_cents:cents(amounts[i]||'0')})).filter(a=>a.name);
    const same=side('snapshot').find(r=>r.day===S.today), saved=await api('save',{...(same?{id:same.id,revision:same.revision}:{}),kind:'snapshot',title:'Patrimônio',day:S.today,details:{accounts}});
    S.side=[...S.side.filter(r=>r.id!==saved.id),saved]; closeSheet(); render(); toast('Foto do patrimônio guardada.');
  },
  'statement-form':async(form,fd)=>{
    const out=await api('statement_import',{rows:fd.getAll('pick').map(i=>({...S.statement[i],category:fd.get(`cat-${i}`)}))}), last=S.statement.map(r=>r.day).sort().at(-1);
    closeSheet(); S.statement=null; S.month=last.slice(0,7); await refresh(); toast(`${plural(out.created,'lançamento guardado','lançamentos guardados')}.`);
  },
  'strava-form':async(form,fd)=>{await strava('credentials',{client_id:fd.get('client_id'),client_secret:fd.get('client_secret')});await refresh();toast('Credenciais guardadas. Agora toque em Conectar.');},
  'assistant-form':async(form,fd)=>{const body={chat_only:fd.get('chat_only')==='on'};if(fd.get('api_key'))body.api_key=String(fd.get('api_key')).trim();await api('assistant',body);await refresh();paintChat();toast('Assistente atualizado.');},
  'vacation-form':async(form,fd)=>{await api('vacation',{on:true,from:fd.get('from'),to:fd.get('to'),kinds:fd.getAll('kinds')});await refresh(true);toast('Férias marcadas. Bom descanso!');},
  'reminders-form':async(form,fd)=>{S.settings.reminders=await api('reminders',{on:true,morning:fd.get('morning'),evening:fd.get('evening'),weekly:fd.get('weekly')==='on'});toast('Horários salvos.');},
  'ficha-form':async(form,fd)=>{const sets=fd.getAll('ex_sets'),reps=fd.getAll('ex_reps'),kgs=fd.getAll('ex_kg'),exercises=fd.getAll('ex_name').map((name,i)=>({name:String(name).trim(),sets:Number(sets[i])||3,reps:Number(reps[i])||10,kg:toNum(kgs[i])})).filter(e=>e.name);if(!exercises.length)throw new Error('Coloque pelo menos um exercício.');const id=fd.get('ficha'),list=fit().routines.slice(),item={id:id||'',name:String(fd.get('name')).trim(),exercises},i=list.findIndex(r=>r.id===id);if(i>=0)list[i]=item;else list.push(item);await fitSave({routines:list,rest_s:Number(fd.get('rest_s'))||90});closeSheet();render();toast('Ficha salva.');},
  'run-form':async(form,fd)=>{await fitSave({run:{start:weekStart(fd.get('start')),weeks:Number(fd.get('weeks')),from_km:toNum(fd.get('from_km')),to_km:toNum(fd.get('to_km')),per_week:Number(fd.get('per_week'))}});closeSheet();render();toast('Plano de corrida salvo.');},
  'measure-form':async(form,fd)=>{const w=toNum(fd.get('weight_kg')),c=toNum(fd.get('waist_cm'));if(!w&&!c)throw new Error('Informe o peso ou a cintura.');const saved=await api('save',{kind:'measure',title:'Medidas',day:fd.get('day'),details:{notes:'',...(w?{weight_kg:w}:{}),...(c?{waist_cm:c}:{})}});S.side=[...S.side,saved];render();toast('Medida guardada.');},
  'menu-form':async(form,fd)=>{const menu={};for(const d of menuWeek())menu[d]={almoco:String(fd.get(`m:${d}:almoco`)||'').trim(),jantar:String(fd.get(`m:${d}:jantar`)||'').trim()};await fitSave({menu});closeSheet();render();toast('Cardápio salvo.');},
  'dishes-form':async(form,fd)=>{const names=fd.getAll('dish'),ing=fd.getAll('ing'),dishes={};names.forEach((n,i)=>dishes[n]=String(ing[i]||'').trim());await fitSave({dishes});closeSheet();render();toast('Ingredientes guardados.');},
  'targets-form':async(form,fd)=>{await fitSave({targets:{protein_g:Number(fd.get('protein_g'))||0,water_ml:Math.round(toNum(fd.get('water_l'))*1000)}});closeSheet();render();toast('Metas salvas.');},
  'look-form':async(form,fd)=>{const pieces=fd.getAll('p');if(!pieces.length)throw new Error('Escolha pelo menos uma peça.');if(pieces.length>12)throw new Error('Um look leva até 12 peças.');const fresh=!fd.get('look');S.closet=await closetApi('look_save',{id:fd.get('look'),name:String(fd.get('name')||'').trim(),pieces});S.closetTab='looks';closeSheet();render();if(fresh)lookSheet(S.closet.saved);toast(fresh?'Look guardado. Se quiser, anexe uma foto usando ele.':'Look guardado.');},
  'piece-form':async(form,fd)=>{S.closet=await closetApi('update',{id:fd.get('piece'),name:String(fd.get('name')||'').trim(),category:fd.get('category')});closeSheet();render();toast('Peça salva.');},
  'budget-form':async(form,fd)=>{const b={};for(const [k,v] of fd.entries())if(k.startsWith('b:')&&String(v).trim())b[k.slice(2)]=cents(v);S.settings.budgets=await api('budgets',{budgets:b});closeSheet();render();toast('Orçamento salvo.');},
  'settings-form':async(form,fd)=>{await api('settings',{initial_balance_cents:cents(fd.get('balance')),categories:fd.get('categories').split('\n').map(s=>s.trim()).filter(Boolean)});await refresh();toast('Ajustes salvos.');},
  'book-form':async(form,fd)=>{const r=find(fd.get('book')),title=String(fd.get('title')||'').trim();const payload={kind:'book',title,day:'',details:{...(r?.details||{}),author:String(fd.get('author')||'').trim(),pages:Number(fd.get('pages'))||0,status:fd.get('status')}};if(r)Object.assign(payload,{id:r.id,revision:r.revision});const saved=await api('save',payload);await refresh(true);if(r){closeSheet();toast('Livro salvo.');}else{bookSheet(saved.id);toast('Livro na estante. Anexe o PDF se quiser.');}},
  'book-page-form':async(form,fd)=>{const r=find(fd.get('book'));const out=await api('book_progress',{id:r.id,page:Number(fd.get('page')),day:S.today});await refresh(true);closeSheet();if(out.finished)moment({big:'1',title:'Livro terminado',text:`${r.title} foi para os lidos.`,tone:'gold'});else toast(out.read?`${plural(out.read,'página','páginas')} hoje. Página guardada.`:'Página guardada.');},
  'journal-form':async(form,fd)=>{const day=fd.get('day'),text=String(fd.get('text')||'').trim(),r=journal(day);if(!text&&!r?.details.rating&&!jMark(r)&&!jPhoto(r))throw new Error('Escreva uma linha ou dê uma nota.');await journalSave(day,{text});toast('Guardado na linha do tempo.');},
  'milestone-form':async(form,fd)=>{const day=fd.get('day'),milestone=String(fd.get('milestone')||'').trim();await journalSave(day,{milestone});toast(milestone?'Marco guardado.':'Marco tirado.');},
  'minimal-form':async(form,fd,event)=>{const ids=fd.getAll('ids'),on=event.submitter?.value==='on';if(ids.length>3)throw new Error('Escolha até 3 essenciais.');if(on&&!ids.length)throw new Error('Escolha pelo menos 1 essencial.');await api('minimal',on?{ids,on:true}:{ids});await refresh(true);closeSheet();toast(on?'Dia mínimo ativado. Hoje só o essencial conta.':'Essenciais guardados.');},
  'runlog-form':async(form,fd)=>{const km=toNum(fd.get('km')),seconds=parseTime(fd.get('time'));if(km<=0)throw new Error('Informe a distância em km.');const saved=await api('run_log',{day:fd.get('day'),km,seconds});S.records=[...S.records.filter(r=>r.id!==saved.id),saved];S.reviews={};render();runsSheet();toast('Corrida registrada.');},
  'shop-form':async(form,fd)=>{const text=String(fd.get('text')||'').trim();if(!text)return;shopPut(await api('shopping',{add:text.split(',').map(x=>x.trim()).filter(Boolean)}));$('#shop-form input')?.focus();},
  'focus-form':async(form,fd)=>{const r=find(fd.get('what')),min=Number(fd.get('min'))||25;if(!r)return;closeSheet();focusSet({id:r.id,title:r.title,min,start:Date.now(),end:Date.now()+min*60000});toast(`Foco de ${min} min em ${r.title}.`);if('Notification' in window&&Notification.permission==='default')Notification.requestPermission().catch(()=>{});},
  'season-form':async(form,fd)=>{await api('season',{season_start:fd.get('season_start'),stats_from:fd.get('stats_from')});S.game=null;await refresh();toast('Início atualizado.');}
};
document.addEventListener('submit',async event=>{
  const form=event.target, run=forms[form.id]; if(!run)return; event.preventDefault();
  const own=['chat-form','record-form'].includes(form.id), button=$('[type=submit]',form), error=$('.error',form), fd=new FormData(form);
  if(!own)button.disabled=true; if(error)error.textContent='';
  try { await run(form,fd,event); } catch(e) { if(error)error.textContent=e.message; else toast(e.message); } finally { if(!own)button.disabled=false; }
});
// Enter envia; Shift+Enter quebra a linha. No PC, as telas respondem ao teclado.
document.addEventListener('keydown',event=>{
  const el=event.target;
  if(el.id==='chat-input'&&event.key==='Enter'&&!event.shiftKey&&!event.isComposing){event.preventDefault();el.form.requestSubmit();return;}
  if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'&&S.user&&S.view!=='miro'){event.preventDefault();if(!$('dialog[open]'))searchSheet();return;}
  if(event.ctrlKey||event.metaKey||event.altKey||!S.user||$('dialog[open]')||el.matches?.('input,textarea,select,[contenteditable]')||S.view==='miro')return;
  const view=[...mainViews,'you'][Number(event.key)-1];
  if(view)navigate(view);
  else if(event.key==='/'){event.preventDefault();goTalk();}
  else if(event.key==='n'){event.preventDefault();quickSheet();}
  else if(event.key==='b'){event.preventDefault();searchSheet();}
});

/* ---- Gestos: arrastar a linha marca ou muda o dia; puxar a folha fecha. ---- */
let swipe=null, pull=null, drag=null, gestureEnd=0;
document.addEventListener('click',event=>{if(Date.now()-gestureEnd<350){event.preventDefault();event.stopPropagation();}},true);
function dragStart(event) {
  if(event.button)return;
  const grip=event.target.closest('[data-grip]'), top=event.target.closest('.dialog-header'), line=event.target.closest('.row');
  if(grip){event.preventDefault();drag={id:grip.dataset.grip,from:grip.dataset.from,item:grip.closest('article'),x:event.clientX,y:event.clientY};try{grip.setPointerCapture(event.pointerId);}catch{}}
  else if(top&&!event.target.closest('button')&&!wide.matches)pull={dialog:top.closest('dialog'),y:event.clientY,by:0};
  else if(line&&event.pointerType==='touch'&&$('[data-check]',line))swipe={line,inner:$('.row-in',line),x:event.clientX,y:event.clientY,by:0,id:event.pointerId};
}
function dragMove(event) {
  if(swipe&&event.pointerId===swipe.id) {
    const x=event.clientX-swipe.x, y=event.clientY-swipe.y;
    if(!swipe.on) {
      if(Math.abs(y)>10){swipe=null;return;}
      if(Math.abs(x)<12)return;
      swipe.on=true; swipe.canMove='canMove' in swipe.line.dataset; swipe.line.classList.add('swiping');
    }
    swipe.by=Math.max(swipe.canMove?-110:0,Math.min(110,x)); swipe.inner.style.transform=`translateX(${swipe.by}px)`;
    swipe.line.dataset.swipe=swipe.by>72?'mark':swipe.by<-72?'move':swipe.by>0?'right':'left';
  }
  if(pull){pull.by=Math.max(0,event.clientY-pull.y);pull.dialog.style.transform=`translateY(${pull.by}px)`;}
  if(!drag)return;
  if(!drag.ghost) {
    if(Math.hypot(event.clientX-drag.x,event.clientY-drag.y)<6)return;
    drag.item.classList.add('lifted'); drag.ghost=document.createElement('div'); drag.ghost.className='drag-ghost'; drag.ghost.textContent=find(drag.id)?.title||''; document.body.append(drag.ghost);
  }
  drag.ghost.style.transform=`translate(${event.clientX+10}px,${event.clientY+8}px)`;
  if(event.clientY>innerHeight-70)scrollBy(0,16); else if(event.clientY<70)scrollBy(0,-16);
  const over=document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-drop]');
  if(over!==drag.over){drag.over?.classList.remove('over');over?.classList.add('over');drag.over=over;}
}
function dragEnd(cancel) {
  if(swipe) {
    const s=swipe, what=s.line.dataset.swipe; swipe=null;
    if(s.on) {
      gestureEnd=Date.now(); s.inner.style.transform=''; s.line.classList.remove('swiping'); delete s.line.dataset.swipe;
      if(!cancel&&what==='mark')mark(s.line.dataset.row,s.line.dataset.day,$('[data-check]',s.line));
      else if(!cancel&&what==='move')moveSheet(s.line.dataset.row,s.line.dataset.day);
    }
  }
  if(pull) {
    const p=pull; pull=null;
    if(p.by>110&&!cancel)p.dialog.animate([{transform:`translateY(${p.by}px)`},{transform:'translateY(100%)'}],{duration:180,easing:'ease-in'}).onfinish=()=>{p.dialog.close();p.dialog.style.transform='';};
    else if(p.by){p.dialog.animate([{transform:`translateY(${p.by}px)`},{transform:'none'}],{duration:220,easing:ease});p.dialog.style.transform='';}
  }
  if(drag) {
    const d=drag; drag=null; gestureEnd=Date.now(); d.ghost?.remove(); d.item.classList.remove('lifted'); d.over?.classList.remove('over'); if(cancel)return;
    if(!d.ghost)return moveSheet(d.id,d.from);
    if(!d.over)return;
    const to=d.over.dataset.drop, r=find(d.id);
    if(!to&&(repeats(r)||r.kind!=='task'))moveSheet(d.id,d.from); else moveDay(d.id,d.from,to);
  }
}
document.addEventListener('pointerdown',dragStart);
document.addEventListener('pointermove',dragMove);
document.addEventListener('pointerup',()=>dragEnd(false));
document.addEventListener('pointercancel',()=>dragEnd(true));
document.addEventListener('keydown',event=>{const grip=event.target.closest?.('[data-grip]');if(grip&&['Enter',' '].includes(event.key)){event.preventDefault();moveSheet(grip.dataset.grip,grip.dataset.from);}});
// Com o teclado do celular aberto, a barra sai e o chat ocupa o que sobrou.
document.addEventListener('focusin',event=>{if(event.target.id==='chat-input'&&!wide.matches)$('#shell').classList.add('typing');});
document.addEventListener('focusout',event=>{if(event.target.id==='chat-input')setTimeout(()=>{if(document.activeElement?.id!=='chat-input')$('#shell').classList.remove('typing');},120);});
window.visualViewport?.addEventListener('resize',()=>{document.documentElement.style.setProperty('--vh',`${visualViewport.height}px`);const log=$('#chat-log');if(S.view==='chat'&&log){scrollTo(0,0);log.scrollTop=log.scrollHeight;}});

/* ---- Entrada ---- */
if($('#login-form')) {
  $('#login-form').addEventListener('submit',async event=>{event.preventDefault();const button=$('[type=submit]',event.target);button.disabled=true;$('#login-error').textContent='';try{const fd=new FormData(event.target);const data=await api('login',{email:fd.get('email'),password:fd.get('password'),remember:fd.get('remember')==='on'});S.csrf=data.csrf;$('#password').value='';location.reload();}catch(e){$('#login-error').textContent=e.message;}finally{button.disabled=false;}});
  $('#show-password').addEventListener('click',()=>{const p=$('#password');p.type=p.type==='password'?'text':'password';$('#show-password').setAttribute('aria-label',p.type==='password'?'Mostrar senha':'Ocultar senha');});
  $('#connection-status').addEventListener('click',()=>refresh().catch(e=>toast(e.message)));
  window.addEventListener('hashchange',()=>{const view=location.hash.slice(1);if(S.user&&view&&view!==S.view)navigate(view);});
  window.addEventListener('offline',()=>status('offline'));
  window.addEventListener('online',()=>{if(S.user)refresh().catch(e=>toast(e.message));});
  for(const q of [wide,roomy])q.addEventListener('change',()=>{$('#chat-side').replaceChildren();render();});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&S.user&&!$('dialog[open]')&&!cardQueue.size&&!busy.size&&!document.activeElement?.matches?.('input,textarea,[contenteditable]'))refresh(true).catch(()=>{});});
  if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js',{scope:'/controlevida/'}).catch(()=>{});
}
async function start() {
  if(!$('#login-form'))return;
  try {
    const session=await api('session'); S.csrf=session.csrf; if(!session.user)return showLogin();
    const hash=location.hash.slice(1), old=oldViews[hash];
    if(old){S.view=old[0];if(old[1])S[old[1]]=old[2];} else S.view=views[hash]?hash:'today';
    await refresh(true); if(!hash&&S.settings.assistant?.chat_only)navigate('chat');
  } catch(e) { $('#boot').textContent=e.message; }
}

/* Quadro: an open canvas. Post-its hold loose text; live cards mirror what the app already knows. */
const cardColors = {amarelo:'Amarelo',azul:'Azul',verde:'Verde',rosa:'Rosa',branco:'Branco'};
const liveCards = {saldo:['Saldo do mês','wallet'],metas_abertas:['Metas a cumprir','flag'],metas_todas:['Metas','target'],metas_prazo:['Metas por prazo','calendar-clock'],nota_nova:['Criar nota','file-plus-2'],nota_dia:['Nota do dia','notebook-pen'],tarefas_dia:['Tarefas do dia','list-todo'],tarefas_semana:['Tarefas da semana','calendar-check'],pendencias:['Pendências de hoje','list-checks'],habitos:['Hábitos da semana','circle-check'],agenda:['Próximos compromissos','calendar-days'],treinos:['Movimento da semana','activity'],refeicoes:['Alimentação de hoje','utensils']};
// A line that can be ticked and unticked straight from the board.
const cardTask = (r,day,note='') => `<li class="${done(r,day)?'is-done':''}"><button class="card-check ${done(r,day)?'on':''}" data-check="${r.id}" data-day="${day}" aria-pressed="${done(r,day)}" aria-label="${done(r,day)?'Desmarcar':'Concluir'} ${esc(r.title)}">${icon('check')}</button><span>${esc(r.title)}</span>${note?`<small>${esc(note)}</small>`:''}</li>`;
const byDone = (list,day) => list.sort((a,b) => Number(done(a,day))-Number(done(b,day)));
const pickableCards = ['saldo','tarefas_dia','tarefas_semana','pendencias','habitos','agenda',
  'metas_abertas','metas_todas','metas_prazo','nota_dia','nota_nova'];
// Quanto falta, em dias, para o prazo de uma meta.
const prazo = day => {
  if (!day) return 'sem prazo';
  const dias = Math.round((dateObject(day)-dateObject(S.today))/86400000);
  if (dias === 0) return 'é hoje';
  return dias > 0 ? `em ${dias} dia${dias>1?'s':''}` : `${-dias} dia${dias<-1?'s':''} atrás`;
};
const porPrazo = (a,b) => (a.day||'9999-99-99').localeCompare(b.day||'9999-99-99');
const CARD_MIN_W = 150, CARD_MIN_H = 110, CARD_MAX_ZOOM = 2.4, CARD_MIN_ZOOM = 0.3;
const boardCards = () => S.cards.filter(c => (c.details.board||'principal') === 'principal');
const cardOf = id => S.cards.find(c => c.id === id);
const canvasEl = () => $('#canvas');
const refRecord = c => (c.details.ref||'').startsWith('rec:') ? S.records.find(r => r.id === c.details.ref.slice(4)) : null;
const checkable = r => ['task','habit','workout','event','goal'].includes(r.kind);
// The stored title is what lists and backups show; the post-it itself keeps its text in notes.
const cardTitle = c => c.details.ref
  ? (liveCards[c.details.ref]?.[0] || refRecord(c)?.title || 'Card do quadro')
  : ((c.details.notes||'').split('\n').find(l => l.trim()) || 'Post-it').slice(0,120);
const cardList = (items,fallback) => items.length ? `<ul class="card-lines">${items.join('')}</ul>` : `<p class="card-empty">${esc(fallback)}</p>`;
function liveBody(c) {
  const ref = c.details.ref;
  if (ref.startsWith('rec:')) {
    const r = refRecord(c);
    if (!r) return '<p class="card-empty">Esse registro saiu do app.</p>';
    const checked = checkable(r) && done(r,S.today);
    return `<p class="card-label">${icon(kinds[r.kind][1])}${kinds[r.kind][0]}</p><strong class="card-headline">${esc(r.title)}</strong><p class="card-meta">${[r.details.time,r.day?dayLabel(r.day):''].filter(Boolean).map(esc).join(' · ')}</p>${r.details.notes?`<p class="card-body">${esc(r.details.notes)}</p>`:''}${checkable(r)?`<button class="text-button" data-check="${r.id}" data-day="${S.today}">${icon(checked?'rotate-ccw':'check')}${checked?'Feito hoje':'Concluir'}</button>`:''}`;
  }
  const label = `<p class="card-label">${icon(liveCards[ref]?.[1]||'database')}${esc(liveCards[ref]?.[0]||'Card')}</p>`;
  if (ref === 'saldo') {
    const f = financial(S.today.slice(0,7));
    return `${label}<strong class="card-figure">${currency(f.balance)}</strong><dl class="card-dl"><div><dt>Entradas</dt><dd class="positive">${currency(f.income)}</dd></div><div><dt>Saídas</dt><dd>${currency(f.expense)}</dd></div></dl>`;
  }
  if (ref === 'pendencias') {
    const open = ['task','habit','workout'].flatMap(k => records(k)).filter(r => due(r,S.today) && !closed(r,S.today));
    return `${label}<strong class="card-figure">${open.length}<small> para hoje</small></strong>${cardList(open.slice(0,6).map(r => `<li><button data-check="${r.id}" data-day="${S.today}" class="card-check" aria-label="Concluir ${esc(r.title)}">${icon('check')}</button><span>${esc(r.title)}</span></li>`),'Nada em aberto. Dia limpo.')}`;
  }
  if (ref === 'metas_abertas') {
    const list = records('goal').filter(r => !done(r,S.today)).sort(porPrazo);
    return `${label}<strong class="card-figure">${list.length}<small> em aberto</small></strong>${cardList(list.map(r => cardTask(r,r.day||S.today,prazo(r.day))),'Nenhuma meta em aberto.')}`;
  }
  if (ref === 'metas_todas') {
    const list = [...records('goal')].sort((a,b) => Number(done(a,S.today))-Number(done(b,S.today)) || porPrazo(a,b));
    const feitas = list.filter(r => done(r,S.today)).length;
    return `${label}<strong class="card-figure">${feitas}<small> de ${list.length} cumpridas</small></strong>${cardList(list.map(r => cardTask(r,r.day||S.today,r.day?dayLabel(r.day):'')),'Nenhuma meta cadastrada.')}`;
  }
  if (ref === 'metas_prazo') {
    const list = records('goal').filter(r => r.day).sort(porPrazo);
    return `${label}${cardList(list.map(r => cardTask(r,r.day,prazo(r.day))),'Nenhuma meta com prazo marcado.')}`;
  }
  if (ref === 'nota_nova') {
    return `${label}<form class="card-form"><textarea name="note" rows="3" maxlength="12000" aria-label="Nova nota" placeholder="O que merece ficar registrado?"></textarea><button class="text-button" type="submit">${icon('plus')}Guardar nota</button></form>`;
  }
  if (ref === 'nota_dia') {
    const hoje = records('note').filter(r => r.day === S.today);
    return `${label}${hoje.length ? hoje.map(r => `<p class="card-body">${esc(r.details.notes||r.title)}</p>`).join('') : '<p class="card-empty">Nada anotado hoje.</p>'}`;
  }
  if (ref === 'tarefas_dia') {
    const list = records('task').filter(r => due(r,S.today));
    const open = list.filter(r => !done(r,S.today)).length;
    return `${label}<strong class="card-figure">${open}<small> em aberto</small></strong>${cardList(byDone([...list],S.today).map(r => cardTask(r,S.today,r.details.time||'')),'Nenhuma tarefa para hoje.')}`;
  }
  if (ref === 'tarefas_semana') {
    const start = weekStart(S.today), lines = [];
    for (let i = 0; i < 7; i++) {
      const day = shift(start,i);
      byDone(records('task').filter(r => onBoardDay(r,day)),day).forEach(r => lines.push(cardTask(r,day,days[weekday(day)-1])));
    }
    return `${label}${cardList(lines,'Semana sem tarefas marcadas.')}`;
  }
  if (ref === 'habitos') {
    const week = Array.from({length:7},(_,i) => shift(S.today,i-6));
    return `${label}${cardList(inOrder(records('habit')).map(r => `<li><span>${esc(r.title)}</span><span class="card-dots">${week.map(d => `<button class="${done(r,d)?'on':''}" data-check="${r.id}" data-day="${d}" aria-pressed="${done(r,d)}" aria-label="${esc(r.title)} em ${dayLabel(d)}" ${due(r,d)?'':'disabled'}></button>`).join('')}</span></li>`),'Nenhum hábito cadastrado.')}`;
  }
  if (ref === 'agenda') {
    const next = records('event').filter(r => r.day >= S.today && r.status !== 'done').sort((a,b) => (a.day+(a.details.time||'')).localeCompare(b.day+(b.details.time||''))).slice(0,5);
    return `${label}${cardList(next.map(r => `<li><span>${esc(r.title)}</span><small>${esc(dayLabel(r.day))}${r.details.time?' · '+esc(r.details.time):''}</small></li>`),'Agenda livre.')}`;
  }
  if (ref === 'treinos') {
    const since = shift(S.today,-6);
    const list = records('workout').filter(r => r.day >= since && r.day <= S.today && done(r,r.day));
    const minutes = list.reduce((total,r) => total+(r.details.duration_min||0),0);
    return `${label}<strong class="card-figure">${list.length}<small> nos últimos 7 dias</small></strong><p class="card-meta">${minutes} minutos de movimento</p>${cardList(list.slice(0,4).map(r => `<li><span>${esc(r.title)}</span><small>${esc(dayLabel(r.day))}</small></li>`),'Nenhum treino registrado na semana.')}`;
  }
  if (ref === 'refeicoes') {
    const meals = records('meal').filter(r => r.day === S.today);
    return `${label}${cardList(meals.map(r => `<li><span>${esc(r.title)}</span><small>${esc(mealNames[r.details.meal]||'')}</small></li>`),'Nada anotado hoje.')}`;
  }
  return `${label}<p class="card-empty">Card desconhecido.</p>`;
}
function place(el,d) { el.style.left=`${d.x}px`; el.style.top=`${d.y}px`; el.style.width=`${d.w}px`; el.style.height=`${d.h}px`; }
function cardNode(c) {
  const d = c.details, el = document.createElement('article');
  el.className = `card-note tone-${d.color}${d.ref?' is-live':''}`;
  el.dataset.card = c.id;
  place(el,d);
  const dots = Object.entries(cardColors).map(([key,name]) => `<button class="dot tone-${key} ${key===d.color?'on':''}" data-color="${key}" data-card-id="${c.id}" title="${name}" aria-label="Cor ${name}"></button>`).join('');
  el.innerHTML = `<header class="card-bar"><button class="card-grip" data-drag="${c.id}" title="Mover" aria-label="Mover card">${icon('grip-horizontal')}</button><span class="card-tools">${dots}<button class="icon-button" data-card-remove="${c.id}" title="Tirar do quadro" aria-label="Tirar do quadro">${icon('trash-2')}</button></span></header>`
    + (d.ref ? `<div class="card-live">${liveBody(c)}</div>` : `<div class="card-text" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Texto do post-it" data-text="${c.id}">${esc(d.notes||'')}</div>`)
    + `<button class="card-resize" data-resize="${c.id}" title="Redimensionar" aria-label="Redimensionar card" tabindex="-1"></button>`;
  return el;
}
function applyBoard() {
  const sheet = $('#sheet'); if (!sheet) return;
  sheet.style.transform = `translate(${S.board.x}px,${S.board.y}px) scale(${S.board.zoom})`;
  const label = $('[data-board-zoom=reset]'); if (label) label.textContent = `${Math.round(S.board.zoom*100)}%`;
  try { localStorage.setItem('cv-quadro',JSON.stringify(S.board)); } catch {}
}
function mountBoard() {
  const sheet = $('#sheet'); if (!sheet) return;
  const cards = boardCards();
  sheet.replaceChildren(...cards.map(cardNode));
  $('#board-count').textContent = cards.length ? `${cards.length} ${cards.length===1?'card':'cards'}` : 'Quadro vazio';
  applyBoard(); icons();
}
function miroView() {
  return `<div class="board-screen"><div class="canvas" id="canvas"><div class="sheet" id="sheet"></div><p class="canvas-hint">Arraste o fundo para passear · dois dedos, ou Ctrl e a rolagem, para o zoom</p></div><div class="board-tools board-tools-left">${actionButton('arrow-left','Voltar ao Controle Vida','data-view="today"')}<span class="board-brand">Quadro</span><button class="primary compact" data-card-new="">${icon('plus')}<span>Post-it</span></button><button class="secondary compact" data-card-pick>${icon('database')}<span>Trazer do app</span></button></div><div class="board-tools board-tools-right"><span class="board-zoom">${actionButton('zoom-out','Diminuir','data-board-zoom="out"')}<button class="text-button" data-board-zoom="reset" title="Voltar ao tamanho normal">100%</button>${actionButton('zoom-in','Aumentar','data-board-zoom="in"')}${actionButton('scan','Enquadrar tudo','data-board-fit')}</span><small class="muted" id="board-count"></small></div></div>`;
}
renderers.miro = miroView;
try { const saved = JSON.parse(localStorage.getItem('cv-quadro')||'null'); if (saved && Number.isFinite(saved.zoom) && Number.isFinite(saved.x)) S.board = {x:saved.x,y:saved.y,zoom:Math.min(CARD_MAX_ZOOM,Math.max(CARD_MIN_ZOOM,saved.zoom))}; } catch {}

/* Each change is saved on its own, a moment after the hand stops. */
const cardQueue = new Set(); let cardTimer;
function queueCard(id) { cardQueue.add(id); clearTimeout(cardTimer); cardTimer = setTimeout(flushCards,800); }
async function flushCards() {
  if (!cardQueue.size) return;
  const ids = [...cardQueue]; cardQueue.clear(); status('saving');
  try {
    for (const id of ids) {
      const c = cardOf(id); if (!c) continue;
      const saved = await api('save',{id:c.id,revision:c.revision,kind:'card',title:cardTitle(c),day:'',details:c.details});
      c.revision = saved.revision; c.title = saved.title; c.updated_at = saved.updated_at;
    }
    status('');
  } catch(e) { status('error'); toast(e.message); }
}
async function addCard(ref='') {
  const box = canvasEl().getBoundingClientRect();
  const w = ref?300:230, h = ref?220:180, step = (boardCards().length%6)*20;
  const details = {board:'principal',color:ref?'branco':'amarelo',ref,notes:'',w,h,
    x:Math.round((box.width/2-S.board.x)/S.board.zoom-w/2+step), y:Math.round((box.height/2-S.board.y)/S.board.zoom-h/2+step)};
  status('saving');
  const saved = await api('save',{kind:'card',title:ref?(liveCards[ref]?.[0]||'Card do quadro'):'Post-it',day:'',details});
  S.cards.push(saved); status(''); mountBoard();
  if (!ref) $(`[data-text="${saved.id}"]`)?.focus();
}
async function removeCard(id) {
  const c = cardOf(id); if (!c) return;
  await api('archive',{id,revision:c.revision,archived:true});
  S.cards = S.cards.filter(x => x.id !== id); mountBoard(); toast('Card tirado do quadro.');
}
function setCardColor(id,color) {
  const c = cardOf(id); if (!c || c.details.color === color) return;
  c.details.color = color;
  const el = $(`[data-card="${id}"]`);
  el.className = `card-note tone-${color}${c.details.ref?' is-live':''}`;
  $$('.dot',el).forEach(dot => dot.classList.toggle('on',dot.dataset.color === color));
  queueCard(id);
}
function pickCard() {
  $('#quick-menu h2').textContent = 'O que trazer para o quadro?';
  $('#quick-options').innerHTML = pickableCards.map(key => `<button data-card-new="${key}">${icon(liveCards[key][1])}${liveCards[key][0]}${icon('chevron-right')}</button>`).join('');
  $('#quick-menu').showModal(); icons();
}
// Zoom keeps the point under the cursor, or between the fingers, where it is.
function zoomTo(zoom,clientX,clientY) {
  const box = canvasEl().getBoundingClientRect();
  const next = Math.min(CARD_MAX_ZOOM,Math.max(CARD_MIN_ZOOM,zoom)), px = clientX-box.left, py = clientY-box.top;
  S.board.x = px-(px-S.board.x)*(next/S.board.zoom);
  S.board.y = py-(py-S.board.y)*(next/S.board.zoom);
  S.board.zoom = next; applyBoard();
}
function zoomCenter(zoom) { const box = canvasEl().getBoundingClientRect(); zoomTo(zoom,box.left+box.width/2,box.top+box.height/2); }
function fitBoard() {
  const cards = boardCards(), box = canvasEl().getBoundingClientRect();
  if (!cards.length) { S.board = {x:box.width/2-115,y:box.height/2-90,zoom:1}; return applyBoard(); }
  const x1 = Math.min(...cards.map(c => c.details.x)), y1 = Math.min(...cards.map(c => c.details.y));
  const x2 = Math.max(...cards.map(c => c.details.x+c.details.w)), y2 = Math.max(...cards.map(c => c.details.y+c.details.h));
  const zoom = Math.min(1,Math.max(CARD_MIN_ZOOM,Math.min((box.width-72)/(x2-x1),(box.height-72)/(y2-y1))));
  S.board = {zoom,x:(box.width-(x2-x1)*zoom)/2-x1*zoom,y:(box.height-(y2-y1)*zoom)/2-y1*zoom};
  applyBoard();
}
/* One gesture at a time: moving a card, resizing it, panning the sheet or pinching it. */
let gesture = null; const touches = new Map();
const middle = (a,b) => ({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
function cardDown(event) {
  const canvas = event.target.closest('#canvas'); if (!canvas || event.button) return;
  touches.set(event.pointerId,{x:event.clientX,y:event.clientY});
  if (touches.size === 2) {
    const [a,b] = [...touches.values()];
    gesture = {mode:'pinch',dist:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)),zoom:S.board.zoom};
    return;
  }
  const grip = event.target.closest('[data-drag]'), handle = event.target.closest('[data-resize]');
  if (grip) {
    const c = cardOf(grip.dataset.drag), el = grip.closest('[data-card]');
    gesture = {mode:'move',c,el,x:event.clientX,y:event.clientY,ox:c.details.x,oy:c.details.y};
    el.classList.add('is-moving');
  } else if (handle) {
    const c = cardOf(handle.dataset.resize);
    gesture = {mode:'size',c,el:handle.closest('[data-card]'),x:event.clientX,y:event.clientY,ow:c.details.w,oh:c.details.h};
  } else if (event.target === canvas || event.target.id === 'sheet') {
    gesture = {mode:'pan',x:event.clientX,y:event.clientY,ox:S.board.x,oy:S.board.y};
    canvas.classList.add('is-panning');
  } else return;
  try { canvas.setPointerCapture(event.pointerId); } catch {}
}
function cardMove(event) {
  if (touches.has(event.pointerId)) touches.set(event.pointerId,{x:event.clientX,y:event.clientY});
  if (!gesture) return;
  if (gesture.mode === 'pinch') {
    const [a,b] = [...touches.values()]; if (!b) return;
    const point = middle(a,b);
    zoomTo(gesture.zoom*Math.hypot(a.x-b.x,a.y-b.y)/gesture.dist,point.x,point.y);
    return;
  }
  if (gesture.mode === 'pan') {
    S.board.x = gesture.ox+event.clientX-gesture.x; S.board.y = gesture.oy+event.clientY-gesture.y;
    applyBoard(); return;
  }
  const dx = (event.clientX-gesture.x)/S.board.zoom, dy = (event.clientY-gesture.y)/S.board.zoom;
  if (gesture.mode === 'move') { gesture.c.details.x = Math.round(gesture.ox+dx); gesture.c.details.y = Math.round(gesture.oy+dy); }
  else { gesture.c.details.w = Math.round(Math.max(CARD_MIN_W,gesture.ow+dx)); gesture.c.details.h = Math.round(Math.max(CARD_MIN_H,gesture.oh+dy)); }
  gesture.moved = true; place(gesture.el,gesture.c.details);
}
function cardUp(event) {
  touches.delete(event.pointerId);
  if (!gesture) return;
  const last = gesture; gesture = null;
  canvasEl()?.classList.remove('is-panning');
  last.el?.classList.remove('is-moving');
  if (last.moved && last.c) queueCard(last.c.id);
}
document.addEventListener('pointerdown',cardDown);
document.addEventListener('pointermove',cardMove);
document.addEventListener('pointerup',cardUp);
document.addEventListener('pointercancel',cardUp);
document.addEventListener('wheel',event => {
  if (!event.target.closest('#canvas')) return;
  event.preventDefault();
  if (event.ctrlKey || event.metaKey) zoomTo(S.board.zoom*(1-event.deltaY/420),event.clientX,event.clientY);
  else { S.board.x -= event.deltaX; S.board.y -= event.deltaY; applyBoard(); }
},{passive:false});
document.addEventListener('input',event => {
  const field = event.target.closest?.('[data-text]'); if (!field) return;
  const c = cardOf(field.dataset.text); if (!c) return;
  c.details.notes = field.innerText.replace(/ /g,' ').slice(0,12000);
  queueCard(c.id);
});
// Pasted text arrives plain, so a copied page never brings its markup into the board.
document.addEventListener('submit',async event => {
  const form = event.target.closest('.card-form'); if (!form) return;
  event.preventDefault();
  const texto = String(new FormData(form).get('note')||'').trim(); if (!texto) return;
  try {
    const r = await api('save',{kind:'note',title:`Nota de ${dayLabel(S.today)}`,day:S.today,details:{notes:texto}});
    S.records.push(r); form.reset(); mountBoard(); toast('Nota guardada.');
  } catch(e) { toast(e.message); }
});
document.addEventListener('paste',event => {
  if (!event.target.closest?.('[data-text]')) return;
  event.preventDefault();
  document.execCommand('insertText',false,(event.clipboardData?.getData('text/plain')||'').slice(0,8000));
});
document.addEventListener('click',async event => {
  const b = event.target.closest('button'); if (!b) return;
  try {
    if (b.hasAttribute('data-card-new')) { $('#quick-menu').close(); await addCard(b.dataset.cardNew); }
    if (b.hasAttribute('data-card-pick')) pickCard();
    if (b.dataset.cardRemove) await removeCard(b.dataset.cardRemove);
    if (b.dataset.color) setCardColor(b.dataset.cardId,b.dataset.color);
    if (b.dataset.boardZoom) zoomCenter(b.dataset.boardZoom === 'reset' ? 1 : S.board.zoom*(b.dataset.boardZoom === 'in' ? 1.25 : 0.8));
    if (b.hasAttribute('data-board-fit')) fitBoard();
  } catch(e) { status('error'); toast(e.message); }
});

/* Reordenar hábitos: arrastar pela alça move a linha, e a nova ordem é gravada
   em details.order de cada hábito que mudou de lugar. */
let habitDrag = null;
async function saveHabitOrder(ids) {
  status('saving');
  try {
    for (const [position,id] of ids.entries()) {
      const r = S.records.find(x => x.id === id);
      if (!r || r.details.order === position) continue;
      const details = {...r.details, order:position};
      const saved = await api('save',{id:r.id,revision:r.revision,kind:'habit',title:r.title,day:r.day,details});
      S.records = S.records.map(x => x.id === saved.id ? saved : x);
    }
    status('');
  } catch(e) { status('error'); toast(e.message); await refresh().catch(()=>{}); }
  render();
}
document.addEventListener('pointerdown',event => {
  const grip = event.target.closest('[data-habit-move]'); if (!grip || event.button) return;
  const row = grip.closest('.habit-table-row');
  habitDrag = {row,list:row.parentElement};
  row.classList.add('is-moving');
  try { grip.setPointerCapture(event.pointerId); } catch {}
  event.preventDefault();
});
document.addEventListener('pointermove',event => {
  if (!habitDrag) return;
  const over = document.elementFromPoint(event.clientX,event.clientY)?.closest('.habit-table-row');
  if (!over || over === habitDrag.row || over.parentElement !== habitDrag.list) return;
  const rows = [...habitDrag.list.querySelectorAll('.habit-table-row')];
  const antes = rows.indexOf(over) < rows.indexOf(habitDrag.row);
  habitDrag.list.insertBefore(habitDrag.row, antes ? over : over.nextSibling);
  habitDrag.moved = true;
});
for (const fim of ['pointerup','pointercancel']) document.addEventListener(fim,async () => {
  if (!habitDrag) return;
  const d = habitDrag; habitDrag = null;
  d.row.classList.remove('is-moving');
  if (d.moved) await saveHabitOrder([...d.list.querySelectorAll('.habit-table-row')].map(r => r.dataset.habit));
});

start();

{
  const el=$('#note-sheet');
  el.addEventListener('input',e=>{if(S.paper)S.paper.dirty=true;if(e.target.name==='text')growPaper();clearTimeout(S.paperTimer);S.paperTimer=setTimeout(savePaper,1500);});
  el.addEventListener('keydown',e=>{
    const inp=e.target.closest('.paper-item input'), title=e.target.name==='title';
    if(e.key==='Enter'&&title){e.preventDefault();($('.paper-text',el)).focus();return;}
    if(!inp)return;
    const li=inp.closest('li');
    if(e.key==='Enter'&&!e.isComposing){e.preventDefault();li.insertAdjacentHTML('afterend',paperItem());icons();$('input',li.nextElementSibling).focus();S.paper.dirty=true;}
    else if(e.key==='Backspace'&&!inp.value){e.preventDefault();const prev=li.previousElementSibling;li.remove();S.paper.dirty=true;const t=$('input',prev);if(t){t.focus();t.setSelectionRange(t.value.length,t.value.length);}else $('.paper-text',el).focus();}
  });
  el.addEventListener('submit',e=>e.preventDefault());
  el.addEventListener('close',()=>{clearTimeout(S.paperTimer);savePaper().then(()=>{S.paper=null;render();});});
}
