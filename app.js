{
const $=s=>document.querySelector(s),X=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const tela=$('#tela');let T=null,aba='dia',dia=0,mapa=null;
// ---- Armazenamento no aparelho ----
const abre=new Promise((ok,no)=>{const r=indexedDB.open('viagem',1);r.onupgradeneeded=()=>{r.result.createObjectStore('kv');r.result.createObjectStore('mapa')};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const pede=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const ler=async(s,k)=>pede((await abre).transaction(s).objectStore(s).get(k));
const por=async(s,k,v)=>pede((await abre).transaction(s,'readwrite').objectStore(s).put(v,k));
const conta=async s=>pede((await abre).transaction(s).objectStore(s).count());
const loc={get:k=>{try{return localStorage.getItem(k)}catch{return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch{}}};
const avisa=t=>{const a=$('#aviso');a.textContent=t;a.hidden=false;clearTimeout(avisa.t);avisa.t=setTimeout(()=>a.hidden=true,4000)};
// ---- Carregar o arquivo de dados ----
async function importar(f,prog){
 const h=new DataView(await f.slice(0,8).arrayBuffer());
 if(f.size<9||h.getUint32(0)!==0x56474d31)throw Error('Este não é o arquivo da viagem. Escolha o viagem.dat.');
 const n=h.getUint32(4,true),{t,m}=JSON.parse(await f.slice(8,8+n).text()),b=8+n,L=Object.entries(m),db=await abre;
 const [uk,uv]=L[L.length-1]||['',[0,0]];if(f.size<b+uv[0]+uv[1])throw Error('O arquivo chegou incompleto. Envie de novo.');
 for(let i=0;i<L.length;i+=40){const g=L.slice(i,i+40),a=g[0][1][0],z=g[g.length-1][1],buf=await f.slice(b+a,b+z[0]+z[1]).arrayBuffer();
  await new Promise((ok,no)=>{const x=db.transaction('mapa','readwrite');for(const[k,[o,l]]of g)x.objectStore('mapa').put(buf.slice(o-a,o-a+l),k);x.oncomplete=ok;x.onerror=x.onabort=()=>no(x.error||Error('Sem espaço no aparelho.'))});
  prog(Math.min(1,(i+40)/L.length))}
 t.blocos=L.length;await por('kv','t',t);try{await navigator.storage.persist()}catch{}
 return t}
$('#arquivo').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;fechaMapa();$('#abas').hidden=true;
 tela.innerHTML='<div class="corpo" style="padding-top:calc(40px + var(--top))"><h1>Guardando no celular</h1><p>Não feche o app.</p><div class="barra"><i></i></div></div>';
 try{T=await importar(f,p=>$('.barra i').style.width=p*100+'%');if(mapa){mapa.remove();mapa=null}inicio();avisa('Pronto. Roteiro, ingressos e mapas estão no celular.')}
 catch(x){T=await ler('kv','t').catch(()=>null);inicio();avisa(x.message||'Não deu certo. Tente de novo.')}};
// ---- Datas ----
const hoje=()=>{const d=new Date();return`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const agora=()=>new Date().toTimeString().slice(0,5),D=s=>{const[a,m,d]=s.split('-');return new Date(a,m-1,d)};
const extenso=s=>D(s).toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'});
// ---- Telas ----
const CENA={
voo:'<path d="M0 70Q100 40 200 62T400 50V96H0Z" fill="#fff" opacity=".14"/><path d="M0 84Q120 60 230 80T400 72V96H0Z" fill="#fff" opacity=".2"/><path d="m262 44 60-22c8-3 15 1 12 6l-30 14-16 26-8 2 6-24-18 6-6 9-6 1 2-12-8-9 5-1z" fill="#fff"/>',
cidade:'<path d="M0 80h40V62h26v18h34V68h40v28H0zM250 78h36V60h30v18h30V66h54v30H250z" fill="#fff" opacity=".2"/><path d="M198.500 0c1 30-2.500 62-32.500 96h18c4-12 10-17 16-17s12 5 16 17h18c-30-34-33.500-66-32.500-96zm-8.500 60h20l3 9h-26z" fill="#fff" fill-rule="evenodd"/>',
castelo:'<path d="M0 88Q200 50 400 88v8H0z" fill="#fff" opacity=".2"/><path d="M150 96V60h6V48l7-16 7 16v12h10V34l8-20 8 20h8V22l9-22 9 22v12h8l8-20 8 20v26h10V48l7-16 7 16v12h6v36h-28V80a14 14 0 0 0-28 0v16z" transform="translate(-8 0)" fill="#fff"/><circle cx="60" cy="24" r="2" fill="#ffc531"/><circle cx="330" cy="16" r="2.5" fill="#ffc531"/><circle cx="110" cy="10" r="1.5" fill="#ffc531"/>',
neve:'<path d="M0 96 70 44l50 34 60-60 70 58 50-40 100 60z" fill="#fff" opacity=".28"/><path d="M90 96 205 8l125 88z" fill="#fff"/><path d="M205 8l125 88h-90l-18-34 6-16z" fill="#0b6f94" opacity=".28"/><path d="M20 30 390 6M150 21v12h12V21zM290 12v12h12V12z" stroke="#ffc531" stroke-width="2" fill="#ffc531"/>',
sol2:'<circle cx="300" cy="46" r="28" fill="#ffc531"/><path d="M0 86Q200 72 400 86v10H0z" fill="#fff" opacity=".3"/><path d="M96 96c4-24 2-40-4-54-14-6-24 0-30 10 2-14 14-22 28-18-6-10-18-10-26-6 8-12 24-10 32 2 6-12 20-14 30-6-10-2-20 2-24 10 14-4 26 4 28 18-6-10-16-16-28-12 4 16 6 34 2 56z" fill="#fff"/>'};
const cena=l=>`<svg viewBox="0 0 400 96" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${CENA[l]||CENA.voo}</svg>`;
const foto=o=>{const f=T.fotos?.[o.f];return f?`<img class="capa" src="${f.i}" style="object-position:${X(f.p||'50% 40%')}" alt="">`:''};
const SELO={ok:'Confirmado',pend:'Falta confirmar',ideia:'Sugestão'};
const gde=v=>v.g||T.guias?.find(g=>g.ev.includes(v.p))?.id;
// ---- Lojas: aviso até 30 min antes de abrir ou fechar, na hora de Paris ----
const paris=()=>{const o={};for(const p of new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date()))o[p.type]=p.value;return{d:`${o.year}-${o.month}-${o.day}`,m:+o.hour*60+ +o.minute}};
const min=s=>+s.slice(0,2)*60+ +s.slice(3);
function sit(p,dd){const n=paris(),d=dd||n.d,h=p.h[D(d).getDay()];if(!h)return{t:d==n.d?'Fechada hoje':'Fechada neste dia',k:'nao'};const[a,b]=h.split('-');
 if(d!=n.d)return{t:`${a} às ${b}`,k:''};const A=min(a)-n.m,B=min(b)-n.m;
 return A>30?{t:'Abre às '+a,k:''}:A>0?{t:`Abre em ${A} min`,k:'ja',v:'Abre',f:A}:B>30?{t:'Aberta até '+b,k:'sim'}:B>0?{t:`Fecha em ${B} min`,k:'ja',v:'Fecha',f:B}:{t:'Já fechou',k:'nao'}}
const LJ=id=>T.pontos.find(p=>p.id==id),hora=(id,dd='')=>`<span class="hr" data-h="${id}" data-dd="${dd}"></span>`;
const visto=new Set();
function pulsa(){if(!T)return;document.querySelectorAll('.hr').forEach(e=>{const s=sit(LJ(e.dataset.h),e.dataset.dd);e.textContent=s.t;e.className='hr '+s.k});
 const n=paris(),d=T.dias.find(q=>q.d==n.d),G={};for(const v of d?.ev||[])if(v.lj&&!(v.ate&&n.m>=min(v.ate)))for(const id of v.lj){const p=LJ(id),s=sit(p);if(s.v)(G[s.v+s.f]??={v:s.v,f:s.f,p:[]}).p.push(p)}
 const L=Object.values(G).sort((a,b)=>a.f-b.f).map(g=>({t:`${g.p.length>1?g.v+'m':g.v} em ${g.f} min: ${g.p.map(p=>p.n).join(', ')}`,k:g.v+g.p.map(p=>p.id)})),q=$('#lojas-ja');
 if(q){q.hidden=!L.length;q.innerHTML=L.map(l=>`<p>${X(l.t)}</p>`).join('')}
 const novo=L.filter(l=>!visto.has(n.d+l.k));novo.forEach(l=>visto.add(n.d+l.k));if(novo.length&&!q)avisa(novo.map(l=>l.t).join('. '))}
setInterval(pulsa,15000);
function vDia(){const d=T.dias[dia],h=hoje(),eHoje=d.d===h,a=agora();let atual=-1;if(eHoje)d.ev.forEach((v,i)=>{if(v.h&&v.h<=a)atual=i});
 const falta=Math.round((D(T.inicio)-D(h))/864e5);
 tela.innerHTML=`<header class="topo ${d.l} ${T.fotos?.[d.f]?'com-foto':''}">${foto(d)}<p>${X(extenso(d.d))}${eHoje?' · hoje':''}</p><h1>${X(d.n)}</h1>${falta>0?`<p>${falta==1?'Falta 1 dia':`Faltam ${falta} dias`} para embarcar</p>`:''}${T.fotos?.[d.f]?'':cena(d.l)}</header>
 <div class="fila" id="dias">${T.dias.map((q,i)=>`<button class="disco ${q.l}" data-dia="${i}" aria-current="${i==dia}" aria-label="${X(extenso(q.d))}"><b>${+q.d.slice(8)}</b>${D(q.d).toLocaleDateString('pt-BR',{weekday:'short'}).replace('.','')}</button>`).join('')}</div>
 <div class="corpo ${d.l}">${eHoje?'<div id="lojas-ja" role="status" hidden></div>':''}${d.ev.map((v,i)=>`<article class="ev ${eHoje&&i<atual&&v.h?'passou':''} ${i==atual?'agora':''}"><div class="num">${X(v.h)}</div><div><h3>${X(v.n)}</h3>${v.x?`<p>${X(v.x)}</p>`:''}${v.lj?`<div class="ljs">${v.lj.map(id=>`<button data-pt="${id}"><b>${X(LJ(id).n)}</b>${hora(id,d.d)}</button>`).join('')}</div>`:''}${v.s?`<span class="selo ${v.s}">${SELO[v.s]}</span>`:''}
 ${v.t||v.p||v.g?`<div class="acoes">${v.t?`<button class="bt forte" data-tk="${v.t}">Abrir ingresso</button>`:''}${v.p?`<button class="bt" data-pt="${v.p}">Ver no mapa</button>`:''}${gde(v)?`<button class="bt" data-guia="${gde(v)}">Guia e mapas</button>`:''}</div>`:''}</div></article>`).join('')}
 <p class="dorme">Noite: <b>${X(d.dorme)}</b></p><label for="nota">Anotações do dia</label><textarea id="nota" placeholder="Nome do motorista, número do quarto, gastos"></textarea></div>`;
 $('#nota').value=loc.get('nota-'+d.d)||'';$('#nota').oninput=e=>loc.set('nota-'+d.d,e.target.value);
 const c=$('.disco[aria-current=true]'),f=$('#dias');f.scrollLeft=c.offsetLeft-f.clientWidth/2+24;if(atual>0)requestAnimationFrame(()=>scrollTo(0,$('.ev.agora').getBoundingClientRect().top+scrollY-110))}
function vTk(){tela.innerHTML=`<div class="corpo" style="padding-top:calc(24px + var(--top))"><h1 style="font-size:33px;margin-bottom:6px">Ingressos</h1><p style="color:var(--soft);margin-bottom:18px">Abrem sem internet. Toque e deslize para passar de pessoa.</p>${T.ingressos.map(t=>`<button class="tk ${X(t.l||'cidade')}" data-tk="${t.id}"><b>${X(t.n)}</b>${X(t.q)}<small>${X(t.x)}</small></button>`).join('')}</div>`}
const lig=(n,w)=>`<a class="bt" href="${w?'https://wa.me/'+n.replace(/\D/g,''):'tel:'+n}">${w?'WhatsApp':'Ligar'}</a>`;
function vGuia(){const f=new Set(JSON.parse(loc.get('feito')||'[]')),lin=(a,b,c='')=>`<div class="lin"><div>${X(a)}<small>${X(b)}</small></div>${c}</div>`;
 tela.innerHTML=`<div class="corpo" style="padding-top:calc(24px + var(--top))"><h1 style="font-size:33px">Guia</h1>
 ${T.guias?`<h2>Mapas e guias dos lugares</h2><div class="gs">${T.guias.map(g=>`<button class="tk ${X(g.l)}" data-guia="${g.id}"><b>${X(g.n)}</b><small>${X(g.q)}</small></button>`).join('')}</div>`:''}
 ${T.pontos.some(p=>p.c=='loja')?`<h2>Lojas</h2>${[...new Set(T.pontos.filter(p=>p.c=='loja').map(p=>p.g))].map(g=>`<h3>${X(g)}</h3>${T.pontos.filter(p=>p.c=='loja'&&p.g==g).map(p=>`<div class="lin"><div>${X(p.n)} ${hora(p.id)}<small>${X(p.x)}</small></div><button class="bt" data-pt="${p.id}">Mapa</button></div>`).join('')}`).join('')}<p class="dorme">Situação de agora, na hora de Paris. Horários vistos em 22/dez: conferir antes de ir, principalmente no domingo.</p>`:''}
 <h2>Emergência</h2>${T.emerg.map(([n,t])=>lin(n,t,lig(t))).join('')}<p class="dorme">${X(T.emergObs)}</p>
 <h2>Falta resolver</h2>${T.pend.map(([n,x,u])=>`<label class="pd ${u?'urg':''}"><input type="checkbox" data-pd="${X(n)}" ${f.has(n)?'checked':''}><span><b>${X(n)}</b><small>${X(x)}</small></span></label>`).join('')}
 <h2>Voos</h2>${T.voos.map(v=>`<div class="lin"><div><b>${X(v[1])}</b> · ${X(v[2])}<small>${X(v[0])}</small></div><div style="text-align:right" class="num">${X(v[3])}<br>${X(v[4])}</div></div>`).join('')}<p class="dorme">${X(T.voosObs)}</p>
 <h2>Hotéis</h2>${T.hoteis.map(([n,q,p,x])=>`<div class="lin"><div><b>${X(n)}</b><small>${X(q)}<br>${X(x)}<br>${X(T.pontos.find(k=>k.id==p)?.x)}</small></div><button class="bt" data-pt="${p}">Mapa</button></div>`).join('')}
 <h2>Contatos</h2>${T.contatos.map(([n,t,w])=>lin(n,t,lig(t,w))).join('')}
 <h2>Na neve</h2>${T.regras.map(([a,b])=>lin(a,b)).join('')}
 <h2>Em francês</h2>${T.frases.map(([a,b,c])=>`<div class="lin"><div><small>${X(a)}</small><b>${X(b)}</b>${c?`<span class="fala">${X(c)}</span>`:''}</div></div>`).join('')}
 <h2>Uso sem internet</h2><p id="estado">Conferindo…</p><p class="dorme">Dados de ${X(T.versao)}. Mapas © colaboradores do OpenStreetMap.</p><button class="bt" id="trocar">Atualizar os dados</button></div>`;
 $('#trocar').onclick=()=>$('#arquivo').click();estado()}
async function estado(){const n=await conta('mapa'),c='caches'in window?(await caches.keys()).some(k=>k.startsWith('viagem-')):false,sw=!!navigator.serviceWorker?.controller,p=await navigator.storage?.persisted?.().catch(()=>false);const e=$('#estado');if(!e)return;
 const bom=c&&sw&&n>=T.blocos;e.dataset.ok=bom;e.textContent=bom?`Tudo guardado no celular: roteiro, ${T.ingressos.length} documentos e ${n} blocos de mapa.${p?'':' Abra o app de vez em quando até a viagem, para o celular não limpar os dados.'}`:'Ainda não está pronto. Feche e abra o app uma vez com internet.'}
function vVazio(){$('#abas').hidden=true;const inst=matchMedia('(display-mode:standalone)').matches||navigator.standalone;
 tela.innerHTML=`<header class="topo neve"><h1>Viagem</h1><p>Roteiro, ingressos e mapas sem internet.</p>${cena('neve')}</header><div class="corpo">${inst?'<p>Escolha o arquivo viagem.dat, que está em Arquivos. Ele fica só neste celular.</p>':'<h2>Primeiro, coloque na tela de início</h2><ol><li>Toque em Compartilhar no Safari.</li><li>Escolha “Adicionar à Tela de Início”.</li><li>Abra o app pelo ícone novo e carregue o arquivo por lá.</li></ol><p>O arquivo carregado aqui no navegador não passa para o ícone.</p>'}<div class="acoes"><button class="bt ${inst?'forte':''} neve" id="carregar">Carregar o arquivo</button></div></div>`;$('#carregar').onclick=()=>$('#arquivo').click()}
// ---- Visor de ingressos ----
let trava=null;async function abreTk(id){const t=T.ingressos.find(k=>k.id==id),v=$('#visor');v.className='';
 v.innerHTML=`<header><b>${X(t.n)}</b><br>${X(t.q)}<button class="x" aria-label="Fechar">×</button></header><div class="trilho">${t.pg.map(p=>`<div>${p.q?`<h2>${X(p.n)}</h2><img class="q" src="${p.q}" alt="Código de ${X(p.n)}">`:''}<img class="f" src="${p.f}" alt="Página completa, ${X(p.n)}"></div>`).join('')}</div><div class="pes">${t.pg.map((p,i)=>`<button data-i="${i}" aria-current="${!i}">${X(p.n)}</button>`).join('')}</div>`;
 v.hidden=false;const r=v.querySelector('.trilho'),bs=[...v.querySelectorAll('.pes button')];bs.forEach((b,i)=>b.onclick=()=>r.scrollTo({left:i*r.clientWidth}));
 r.onscroll=()=>{const i=Math.round(r.scrollLeft/r.clientWidth);bs.forEach((b,j)=>b.setAttribute('aria-current',i==j))};
 v.querySelector('.x').onclick=()=>{v.hidden=true;v.innerHTML='';trava?.release?.();trava=null};
 try{trava=await navigator.wakeLock?.request('screen')}catch{}}
// ---- Guias dos lugares e visor com zoom ----
function abreGuia(id){const g=T.guias.find(k=>k.id==id),v=$('#visor');v.className='guia '+g.l;
 v.innerHTML=`<header><b>${X(g.n)}</b><br>${X(g.q)}<button class="x" aria-label="Fechar">×</button></header><div class="rola"><div class="mps">${g.mapas.map(m=>`<button data-lupa="${X(m.k)}" data-n="${X(m.n)}"><img src="${m.t}" alt=""><b>${X(m.n)}</b></button>`).join('')}</div>
 ${g.lk?`<div class="acoes">${g.lk.map(([n,u])=>`<a class="bt" href="${X(u)}" ${u.startsWith('http')?'target="_blank" rel="noopener"':''}>${X(n)}</a>`).join('')}</div>`:''}
 ${g.b.map(([t,L])=>`<h2>${X(t)}</h2><ul>${L.map(l=>`<li>${X(l)}</li>`).join('')}</ul>`).join('')}<p class="dorme">${X(g.f)}</p></div>`;
 v.hidden=false;v.querySelector('.x').onclick=()=>{v.hidden=true;v.innerHTML='';v.className=''}}
async function abreLupa(k,n){const b=await ler('mapa',k);if(!b)return avisa('Este mapa não está no celular. Atualize os dados.');
 const u=URL.createObjectURL(new Blob([b],{type:'image/jpeg'})),d=$('#lupa');d.innerHTML=`<img alt="${X(n)}" draggable="false"><p>${X(n)}</p><button class="x" aria-label="Fechar">×</button><div class="zm"><button aria-label="Aproximar">+</button><button aria-label="Afastar">−</button></div>`;d.hidden=false;
 const i=d.querySelector('img');i.src=u;try{await i.decode()}catch{}
 const W=()=>d.clientWidth,H=()=>d.clientHeight,w=i.naturalWidth,h=i.naturalHeight,min=Math.min(W()/w,H()/h),max=Math.max(1.6,min*4);let s=Math.min(max,Math.max(min,H()*.62/h)),x=(W()-w*s)/2,y=(H()-h*s)/2;
 const lim=(p,t,v)=>t<=v?(v-t)/2:Math.min(0,Math.max(v-t,p)),pinta=()=>{x=lim(x,w*s,W());y=lim(y,h*s,H());i.style.transform=`translate(${x}px,${y}px) scale(${s})`},zoom=(f,cx,cy)=>{const q=Math.min(max,Math.max(Math.min(W()/w,H()/h),s*f));x=cx-(cx-x)*q/s;y=cy-(cy-y)*q/s;s=q;pinta()};
 const P=new Map();let toque=0;const meio=()=>{const a=[...P.values()];return a.length<2?{x:a[0].x,y:a[0].y,d:0}:{x:(a[0].x+a[1].x)/2,y:(a[0].y+a[1].y)/2,d:Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)}};
 i.onpointerdown=e=>{i.setPointerCapture(e.pointerId);P.set(e.pointerId,{x:e.clientX,y:e.clientY});if(P.size==1){if(e.timeStamp-toque<300)zoom(2,e.clientX,e.clientY);toque=e.timeStamp}};
 i.onpointermove=e=>{if(!P.has(e.pointerId))return;const a=meio();P.set(e.pointerId,{x:e.clientX,y:e.clientY});const b=meio();x+=b.x-a.x;y+=b.y-a.y;if(a.d&&b.d)zoom(b.d/a.d,b.x,b.y);else pinta()};
 i.onpointerup=i.onpointercancel=e=>P.delete(e.pointerId);d.onwheel=e=>{e.preventDefault();zoom(e.deltaY<0?1.15:.87,e.clientX,e.clientY)};
 const [m,n2]=d.querySelectorAll('.zm button');m.onclick=()=>zoom(1.6,W()/2,H()/2);n2.onclick=()=>zoom(.62,W()/2,H()/2);onresize=()=>{if(!d.hidden)pinta()};
 d.querySelector('.x').onclick=()=>{d.hidden=true;d.innerHTML='';URL.revokeObjectURL(u);onresize=null};pinta()}
// ---- Mapa ----
const LUG=()=>T.lugares||[['Mapa',[2,46],5]];
const descomp=async b=>new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
async function criaMapa(){
 maplibregl.addProtocol('off',async r=>{const b=await ler('mapa',r.url.slice(6));if(!b)throw Error('fora da área salva');return{data:await descomp(b)}});
 const s=await(await fetch('style.json')).json(),base=new URL('./',location.href).href;s.glyphs=base+'fonts/{fontstack}/{range}.pbf';s.sprite=base+'light';
 mapa=new maplibregl.Map({container:'mapa',style:s,center:LUG()[0][1],zoom:LUG()[0][2],maxZoom:18,attributionControl:{compact:true}});window.__mapa=mapa;
 mapa.on('error',()=>{});mapa.addControl(new maplibregl.NavigationControl({showCompass:false}));
 const g=new maplibregl.GeolocateControl({positionOptions:{enableHighAccuracy:true},trackUserLocation:true});mapa.addControl(g);g.on('error',()=>avisa('Sem localização. Libere em Ajustes, Privacidade, Serviços de Localização.'));
 mapa.on('load',()=>{
  mapa.addSource('pts',{type:'geojson',data:{type:'FeatureCollection',features:T.pontos.map(p=>({type:'Feature',properties:{n:p.n},geometry:{type:'Point',coordinates:[p.lo,p.la]}}))}});
  const rot=()=>mapa.addLayer({id:'pts',type:'symbol',source:'pts',minzoom:11.5,layout:{'text-field':['get','n'],'text-font':['Noto Sans Medium'],'text-size':14,'text-anchor':'top','text-offset':[0,.3],'text-max-width':9},paint:{'text-color':'#14202c','text-halo-color':'#fff','text-halo-width':2}});
  if(!T.pistas)return rot();
  mapa.addSource('pistas',{type:'geojson',data:T.pistas});mapa.addSource('lifts',{type:'geojson',data:T.lifts});
  mapa.addLayer({id:'pistas',type:'line',source:'pistas',minzoom:11,layout:{'line-cap':'round','line-join':'round'},paint:{'line-width':['interpolate',['linear'],['zoom'],11,1.5,15,5],'line-color':['match',['get','c'],'novice','#2e9b4f','easy','#1f6fd6','intermediate','#d9252a','advanced','#14202c','expert','#14202c','#8a8a8a']}});
  mapa.addLayer({id:'lifts',type:'line',source:'lifts',minzoom:11,paint:{'line-width':1.8,'line-color':'#6b4a9e','line-dasharray':[3,2]}});
  const nome=(id,c)=>mapa.addLayer({id:id+'-n',type:'symbol',source:id,minzoom:13,layout:{'symbol-placement':'line','text-field':['get','n'],'text-font':['Noto Sans Medium'],'text-size':13},paint:{'text-color':c,'text-halo-color':'#fff','text-halo-width':1.6}});nome('pistas','#14202c');nome('lifts','#4b2f7a');rot()});
 for(const p of T.pontos){const o=document.createElement('button');o.setAttribute('aria-label',p.n);o.style.cssText='width:44px;height:44px;display:grid;place-items:center';o.innerHTML=`<span class="pino ${p.c}"></span>`;o.onclick=e=>{e.stopPropagation();ficha(p)};new maplibregl.Marker({element:o,anchor:'bottom'}).setLngLat([p.lo,p.la]).addTo(mapa)}
 mapa.on('click',()=>$('#ficha').hidden=true);
 mapa.on('moveend',async()=>{const z=Math.min(15,Math.floor(mapa.getZoom()));if(z<8)return;const c=mapa.getCenter(),n=2**z,r=c.lat*Math.PI/180,k=`${z}/${Math.floor((c.lng+180)/360*n)}/${Math.floor((1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*n)}`;if(!await ler('mapa',k))avisa('Aqui o mapa salvo não tem detalhe. Afaste um pouco.')})}
function ficha(p){const f=$('#ficha');f.innerHTML=`<button class="x" aria-label="Fechar">×</button><h3>${X(p.n)}</h3>${p.h?hora(p.id):''}<p>${X(p.x)}</p><div class="acoes">${p.tel?`<a class="bt" href="tel:${p.tel}">Ligar</a>`:''}<a class="bt" href="https://maps.apple.com/?daddr=${p.la},${p.lo}" target="_blank" rel="noopener">Rota (com internet)</a>${T.guias?.some(g=>g.pontos.includes(p.id))?`<button class="bt" data-guia="${T.guias.find(g=>g.pontos.includes(p.id)).id}">Guia e mapas</button>`:''}</div>`;f.hidden=false;pulsa();f.querySelector('.x').onclick=()=>f.hidden=true}
async function vMapa(id){$('#lugares').innerHTML=LUG().map((l,i)=>`<button data-l="${i}">${X(l[0])}</button>`).join('');tela.innerHTML='';$('#mapa-tela').hidden=false;try{if(!mapa)await criaMapa();else mapa.resize()}catch{avisa('O mapa não abriu neste aparelho.');return}
 if(id){const p=T.pontos.find(k=>k.id==id);mapa.jumpTo({center:[p.lo,p.la],zoom:15});ficha(p)}}
const fechaMapa=()=>{$('#mapa-tela').hidden=true;$('#ficha').hidden=true};
$('#lugares').onclick=e=>{const l=LUG()[e.target.dataset.l];if(l&&mapa){$('#ficha').hidden=true;mapa.jumpTo({center:l[1],zoom:l[2]})}};
// ---- Navegação ----
const ABA=[['dia','Roteiro','<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 2v5M16 2v5"/>'],['mapa','Mapa','<path d="M12 22s7-7 7-12a7 7 0 0 0-14 0c0 5 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>'],['tk','Ingressos','<path d="M3 7h18v4a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4zM14 7v11"/>'],['guia','Guia','<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.1"/>']];
$('#abas').innerHTML=ABA.map(([i,n,s])=>`<button data-aba="${i}"><svg viewBox="0 0 24 24" aria-hidden="true">${s}</svg>${n}</button>`).join('');
function mostra(a,id){aba=a;document.querySelectorAll('#abas button').forEach(b=>b.setAttribute('aria-current',b.dataset.aba==a));if(a!='mapa')fechaMapa();({dia:vDia,mapa:()=>vMapa(id),tk:vTk,guia:vGuia})[a]();pulsa();scrollTo(0,0)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-aba],[data-dia],[data-tk],[data-pt],[data-guia],[data-lupa]');if(!b)return;const d=b.dataset;if(d.aba)mostra(d.aba);else if(d.dia){dia=+d.dia;mostra('dia')}else if(d.tk)abreTk(d.tk);else if(d.guia)abreGuia(d.guia);else if(d.lupa)abreLupa(d.lupa,d.n);else mostra('mapa',d.pt)});
document.addEventListener('change',e=>{const k=e.target.dataset.pd;if(!k)return;const f=new Set(JSON.parse(loc.get('feito')||'[]'));e.target.checked?f.add(k):f.delete(k);loc.set('feito',JSON.stringify([...f]))});
function hojeIdx(){const h=hoje(),i=T.dias.findIndex(d=>d.d===h);return i<0?0:i}
function inicio(){if(!T)return vVazio();$('#abas').hidden=false;dia=hojeIdx();mostra('dia')}
let ult=hoje();document.addEventListener('visibilitychange',()=>{if(document.hidden||!T)return;pulsa();if(ult!==hoje()){ult=hoje();dia=hojeIdx()}if(aba=='dia'&&$('#visor').hidden&&document.activeElement?.id!='nota')mostra('dia')});
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');
ler('kv','t').then(t=>{T=t||null;inicio()}).catch(()=>{vVazio();avisa('Este navegador não deixou guardar dados. Saia do modo privado.')});
}
