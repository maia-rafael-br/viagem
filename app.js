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
 tela.innerHTML='<div class="corpo alto"><h1>Guardando no celular</h1><p>Não feche o app.</p><div class="barra"><i></i></div></div>';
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
// Avião visto por trás, rota tracejada e destino. A cena vem do arquivo de dados, sempre com o destino em 285,262
const voo=r=>{const c=T.cenas[r.c];return`<div class="voo-cena"><picture><source media="(prefers-color-scheme:dark)" srcset="${c.n}"><img src="${c.d}" alt=""></picture><svg viewBox="0 0 390 620" aria-hidden="true"><defs>
<linearGradient id="fu"><stop stop-color="var(--av2)"/><stop offset=".45" stop-color="var(--av1)"/><stop offset="1" stop-color="var(--av3)"/></linearGradient><linearGradient id="ra" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
<path class="tr" d="M212 318Q240 284 279 265"/><circle class="halo" cx="285" cy="262" r="13"/><circle class="alvo" cx="285" cy="262" r="6"/><g transform="translate(300 247)"><rect class="et" width="54" height="30" rx="15"/><text x="27" y="20" text-anchor="middle">${X(r.para)}</text></g>
<g transform="translate(184 358) scale(.86 .74) rotate(34)"><path d="M-33 18h5l2 150h-9zM28 18h5l2 150h-9z" fill="url(#ra)"/><path d="M-6-10-92 30-94 38-6 26ZM6-10 92 30 94 38 6 26Z" fill="var(--av2)"/><path d="M-6-10-92 30-91 32-6-2ZM6-10 92 30 91 32 6-2Z" fill="var(--av1)"/><rect x="-36" y="0" width="11" height="21" rx="5" fill="var(--av3)"/><rect x="25" y="0" width="11" height="21" rx="5" fill="var(--av3)"/><path d="M-4 58-34 76-34 82-3 74ZM4 58 34 76 34 82 3 74Z" fill="var(--av2)"/><path d="M0-72C7-66 10-50 10-30L9 44C8 66 4 80 0 86-4 80-8 66-9 44L-10-30C-10-50-7-66 0-72Z" fill="url(#fu)"/><path d="M-5-58Q0-63 5-58L4-54Q0-57-4-54Z" fill="#22344a"/><path d="M0 40 2.500 52 3 88-3 88-2.500 52Z" fill="#e0593e"/><circle class="luz" cx="-93" cy="35" r="3" fill="#ff5a4d"/><circle class="luz" cx="93" cy="35" r="3" fill="#6cf0a0"/></g></svg></div>`};
const SELO={ok:'Confirmado',pend:'Falta confirmar',ideia:'Sugestão'};
const gde=v=>v.g||T.guias?.find(g=>g.ev.includes(v.p))?.id;
// ---- Lojas: aviso até 30 min antes de abrir ou fechar, na hora de Paris ----
const paris=()=>{const o={};for(const p of new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date()))o[p.type]=p.value;return{d:`${o.year}-${o.month}-${o.day}`,m:+o.hour*60+ +o.minute}};
const min=s=>+s.slice(0,2)*60+ +s.slice(3);
function sit(p,dd){const n=paris(),d=dd||n.d,h=p.h[D(d).getDay()];if(!h)return{t:d==n.d?'Fechada hoje':'Fechada neste dia',k:'nao'};let[a,b]=h.split('-');
 if(d!=n.d)return{t:`${a} às ${b}`,k:''};if(p.pausa){const[c,e]=p.pausa.split('-');if(n.m<min(c))b=c;else a=e}const A=min(a)-n.m,B=min(b)-n.m;
 return A>30?{t:'Abre às '+a,k:''}:A>0?{t:`Abre em ${A} min`,k:'ja',v:'Abre',f:A}:B>30?{t:'Aberta até '+b,k:'sim'}:B>0?{t:`Fecha em ${B} min`,k:'ja',v:'Fecha',f:B}:{t:'Já fechou',k:'nao'}}
const LJ=id=>T.pontos.find(p=>p.id==id),hora=(id,dd='')=>`<span class="hr" data-h="${id}" data-dd="${dd}"></span>`;
const visto=new Set();
function pulsa(){if(!T)return;document.querySelectorAll('.hr').forEach(e=>{const s=sit(LJ(e.dataset.h),e.dataset.dd);e.textContent=s.t;e.className='hr '+s.k});
 const n=paris(),d=T.dias.find(q=>q.d==n.d),G={};for(const v of d?.ev||[])if(v.lj&&!(v.ate&&n.m>=min(v.ate)))for(const id of v.lj){const p=LJ(id),s=sit(p);if(s.v)(G[s.v+s.f]??={v:s.v,f:s.f,p:[]}).p.push(p)}
 const L=Object.values(G).sort((a,b)=>a.f-b.f).map(g=>({t:`${g.p.length>1?g.v+'m':g.v} em ${g.f} min: ${g.p.map(p=>p.n).join(', ')}`,k:g.v+g.p.map(p=>p.id)})),q=$('#lojas-ja');
 if(q){q.hidden=!L.length;q.innerHTML=L.map(l=>`<p>${X(l.t)}</p>`).join('')}
 const novo=L.filter(l=>!visto.has(n.d+l.k));novo.forEach(l=>visto.add(n.d+l.k));if(novo.length&&!q)avisa(novo.map(l=>l.t).join('. '))}
setInterval(()=>{pulsa();if(aba=='dia')pintaFoco()},15000);
// ---- Destaque: o número que mais importa no dia ----
let sel=null;
const HORA=36e5,dias=n=>[[n,n==1?'dia':'dias']],dur=ms=>{const m=Math.max(0,Math.ceil(ms/6e4)),h=Math.floor(m/60);return h?[[h,'h'],[String(m%60).padStart(2,'0'),'m']]:[[m,'min']]};
const maior=d=>d.ev.find(v=>v.m)||d.ev.find(v=>v.t&&v.h)||d.ev.find(v=>v.h),curto=s=>D(s).toLocaleDateString('pt-BR',{weekday:'short',day:'numeric',month:'short'}).replace(/\./g,'').replace(' de ',' ');
function rota(d){const R=d.rotas||[],t=Date.now(),h=hoje();if(sel?.d==d.d)return R[sel.i];if(d.d==h){const r=R.find(r=>new Date(r.chega)>t&&(!r.so||new Date(r.sai)<=t));if(r)return r}return R.find(r=>!r.so)}
function foco(d){const h=hoje(),t=Date.now(),r=rota(d),falta=Math.round((D(d.d)-D(h))/864e5);
 if(r){const a=+new Date(r.sai),b=+new Date(r.chega);
  if(t<a)return{r,pg:0,rot:r.trem?'O trem sai em':'Decolagem em',n:a-t>=48*HORA?dias(falta):dur(a-t),sta:`${r.v} · ${curto(d.d)}, ${r.nd.slice(-5)}`,k:r.s||'ok'};
  if(t<b)return{r,pg:(t-a)/(b-a),rot:r.cid+' em',n:dur(b-t),sta:`Previsto para ${r.np.slice(-5)}, hora local`,k:'ok',p:r.trem?'No trem':'Em voo'};
  if(d.d<h||sel?.d==d.d)return{r,pg:1,rot:'Chegada em '+r.cid,n:[[r.np.slice(-5),'']],sta:`${r.v} · ${curto(d.d)}`,k:'ok',p:'Concluído'}}
 if(d.d==h){const a=agora(),v=d.ev.find(v=>v.h>a);if(v)return{rot:'Próximo compromisso em',n:dur((min(v.h)-min(a))*6e4),sta:`${v.h} · ${v.n}`,k:v.s};
  const q=T.dias[T.dias.indexOf(d)+1],w=q&&maior(q);if(w&&d.ev.some(v=>v.h))return{rot:'Por hoje é só. Amanhã às',n:[[w.h,'']],sta:w.n,k:w.s}}
 const v=maior(d);if(v)return{rot:curto(d.d)+(falta>1?` · faltam ${falta} dias`:falta==1?' · amanhã':''),n:[[v.h,'']],sta:v.n,k:v.s};
 return{rot:extenso(d.d).split(',')[0]+(falta>1?` · faltam ${falta} dias`:''),n:[[+d.d.slice(8),D(d.d).toLocaleDateString('pt-BR',{month:'short'}).replace('.','')]],sta:d.n,...(d.ev.some(v=>v.s=='pend')?{k:'pend'}:{k:'ideia',p:'Sem hora marcada'})}}
const numero=n=>n.map(([a,u])=>`${X(a)}${u?`<small>${X(u)}</small>`:''}`).join(' ');
function pintaFoco(){const q=$('#foco');if(!q)return;const f=foco(T.dias[dia]);if((f.r?.v||'')!=q.dataset.r)return vDia();q.innerHTML=`<p>${X(f.rot)}</p><div class="maior">${numero(f.n)}</div><p class="sta">${X(f.sta)}</p>`;
 const p=$('#pil');p.className='vidro pil '+(f.k||'ideia');p.textContent=f.p||SELO[f.k]||SELO.ideia;const b=$('#prog');if(b)b.style.setProperty('--p',f.pg)}
const IC={cama:'<path d="M3 18V7M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-7v5"/><circle cx="7" cy="11" r="1.600"/>',bilhete:'<path d="M3 7h18v4a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4zM14 7v11"/>',alerta:'<circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16.500v.1"/>',gente:'<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20a6.500 6.500 0 0 1 13 0M16 4.800a3.500 3.500 0 0 1 0 6.400M18.500 14.500a6.500 6.500 0 0 1 3 5.500"/>',aviao:'<path d="m21 3-7.500 18-3-8-7.500-3z"/>',seta:'<path d="m15 5-7 7 7 7"/>'};
const ic=k=>`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`;
const linha=(i,n,v,a='')=>a?`<button class="det" ${a}>${ic(i)}<span>${n}</span><b>${X(v)}</b></button>`:`<div class="det">${ic(i)}<span>${n}</span><b>${X(v)}</b></div>`;
function vDia(){const d=T.dias[dia],h=hoje(),eHoje=d.d===h,a=agora();let atual=-1;if(eHoje)d.ev.forEach((v,i)=>{if(v.h&&v.h<=a)atual=i});
 const r=foco(d).r,ce=r&&T.cenas?.[r.c],R=(d.rotas||[]).filter(q=>!q.so||q==r),pd=d.ev.filter(v=>v.s=='pend').length,tk=d.ev.filter(v=>v.t).length,tem=T.fotos?.[d.f];
 const giro=(i,l,c)=>`<button class="vidro giro ${c}" ${T.dias[i]?`data-dia="${i}"`:'disabled'} aria-label="${l}">${ic('seta')}</button>`;
 tela.innerHTML=`<header class="heroi ${d.l} ${ce?'ceu':tem?'com-foto':'liso'}" style="--y:${+tem?.y||0}px">${ce?voo(r):tem?foto(d):cena(d.l)}
 <div class="barra-topo">${giro(dia-1,'Dia anterior','')}<div id="pil" class="vidro pil"></div>${giro(dia+1,'Próximo dia','prox')}</div><div id="foco" data-r="${X(r?.v||'')}"></div>
 <div class="vidro painel">${r?`<div class="rota"><b>${X(r.de)}</b><b>${X(r.para)}</b><div id="prog" class="${r.trem?'trem':''}"><i></i><svg viewBox="0 0 24 24" aria-hidden="true">${r.trem?'<circle cx="12" cy="12" r="6"/>':'<path d="M22 12c0-1-1-1.700-2.500-1.700H15L9.500 2H7l2.600 8.300H5L3 7.500H1.500L2.700 12l-1.200 4.500H3l2-2.800h4.600L7 22h2.500l5.500-8.300h4.500C21 13.700 22 13 22 12z"/>'}</svg></div><small>${X(r.nd)}</small><small>${X(r.np)}</small></div>
 ${R.length>1?`<div class="trechos">${R.map(q=>`<button data-rota="${d.rotas.indexOf(q)}" aria-current="${q==r}">${X(q.v)}</button>`).join('')}</div>`:''}${linha('gente','Quem vai',r.q)}`:linha('cama','Noite',d.dorme)}${tk?linha('bilhete','Ingressos',tk==1?'1 para abrir':tk+' para abrir','data-aba="tk"'):''}${r?'':linha('alerta','A confirmar',pd?pd==1?'1 item':pd+' itens':'Nada')}</div></header>
 <div id="faixa"><div class="fila" id="dias">${T.dias.map((q,i)=>`<button class="disco ${q.l}" data-dia="${i}" aria-current="${i==dia}" aria-label="${X(extenso(q.d))}"><b>${+q.d.slice(8)}</b>${D(q.d).toLocaleDateString('pt-BR',{weekday:'short'}).replace('.','')}</button>`).join('')}</div></div>
 <div class="corpo ${d.l}"><p class="data">${X(extenso(d.d))}${eHoje?' · hoje':''}</p><h1>${X(d.n)}</h1>${ce&&tem?`<img class="foto-dia" src="${tem.i}" style="object-position:${X(tem.p||'50% 40%')}" alt="">`:''}${eHoje?'<div id="lojas-ja" role="status" hidden></div>':''}${d.ev.map((v,i)=>`<article class="ev ${eHoje&&i<atual&&v.h?'passou':''} ${i==atual?'agora':''}"><div class="num">${X(v.h)}</div><div><h3>${X(v.n)}</h3>${v.x?`<p>${X(v.x)}</p>`:''}${v.lj?`<div class="ljs">${v.lj.map(id=>`<button data-pt="${id}"><b>${X(LJ(id).n)}</b>${hora(id,d.d)}</button>`).join('')}</div>`:''}${v.s?`<span class="selo ${v.s}">${SELO[v.s]}</span>`:''}
 ${v.t||v.p||v.g?`<div class="acoes">${v.t?`<button class="bt forte" data-tk="${v.t}">Abrir ingresso</button>`:''}${v.p?`<button class="bt" data-pt="${v.p}">Ver no mapa</button>`:''}${gde(v)?`<button class="bt" data-guia="${gde(v)}">Guia e mapas</button>`:''}</div>`:''}</div></article>`).join('')}
 <p class="dorme">Noite: <b>${X(d.dorme)}</b></p><label for="nota">Anotações do dia</label><textarea id="nota" placeholder="Nome do motorista, número do quarto, gastos"></textarea></div>`;
 $('#nota').value=loc.get('nota-'+d.d)||'';$('#nota').oninput=e=>loc.set('nota-'+d.d,e.target.value);
 const c=$('.disco[aria-current=true]'),f=$('#dias');f.scrollLeft=c.offsetLeft-f.clientWidth/2+24;pintaFoco();presa()}
const presa=()=>{const f=$('#faixa');if(f)f.classList.toggle('presa',scrollY>8&&f.getBoundingClientRect().top<=1)};addEventListener('scroll',presa,{passive:true});
function vTk(){tela.innerHTML=`<div class="corpo alto"><h1>Ingressos</h1><p class="data">Abrem sem internet. Toque e deslize para passar de pessoa.</p>${T.ingressos.map(t=>`<button class="tk ${X(t.l||'cidade')}" data-tk="${t.id}"><b>${X(t.n)}</b>${X(t.q)}<small>${X(t.x)}</small></button>`).join('')}</div>`}
const lig=(n,w)=>`<a class="bt" href="${w?'https://wa.me/'+n.replace(/\D/g,''):'tel:'+n}">${w?'WhatsApp':'Ligar'}</a>`;
function vGuia(){const lin=(a,b,c='')=>`<div class="lin"><div>${X(a)}<small>${X(b)}</small></div>${c}</div>`;
 tela.innerHTML=`<div class="corpo alto"><h1>Guia</h1>
 ${T.guias?`<h2>Mapas e guias dos lugares</h2><div class="gs">${T.guias.map(g=>`<button class="tk ${X(g.l)}" data-guia="${g.id}"><b>${X(g.n)}</b><small>${X(g.q)}</small></button>`).join('')}</div>`:''}
 ${T.pontos.some(p=>p.c=='loja')?`<h2>Lojas</h2>${[...new Set(T.pontos.filter(p=>p.c=='loja').map(p=>p.g))].map(g=>`<h3>${X(g)}</h3>${T.pontos.filter(p=>p.c=='loja'&&p.g==g).map(p=>`<div class="lin"><div>${X(p.n)} ${hora(p.id)}<small>${X(p.x)}</small></div><button class="bt" data-pt="${p.id}">Mapa</button></div>`).join('')}`).join('')}<p class="dorme">Situação de agora, na hora de Paris. Horários vistos em 22/dez: conferir antes de ir, principalmente no domingo.</p>`:''}
 <h2>Emergência</h2>${T.emerg.map(([n,t])=>lin(n,t,lig(t))).join('')}<p class="dorme">${X(T.emergObs)}</p>
 <h2>Voos</h2>${T.voos.map(v=>`<div class="lin"><div><b>${X(v[1])}</b> · ${X(v[2])}<small>${X(v[0])}</small></div><div class="num dir">${X(v[3])}<br>${X(v[4])}</div></div>`).join('')}<p class="dorme">${X(T.voosObs)}</p>
${T.fidel?` <h2>Programas de fidelidade</h2><div class="fid cab">${T.fidel[0].map(k=>`<span>${X(k)}</span>`).join('')}</div>${T.fidel.slice(1).map(([n,...v])=>`<div class="fid"><b>${X(n)}</b>${v.map(k=>/\d/.test(k)?`<span class="sel">${X(k)}</span>`:`<small>${X(k)}</small>`).join('')}</div>`).join('')}`:''}
 <h2>Hotéis</h2>${T.hoteis.map(([n,q,p,x])=>`<div class="lin"><div><b>${X(n)}</b><small>${X(q)}<br>${X(x)}<br>${X(T.pontos.find(k=>k.id==p)?.x)}</small></div><button class="bt" data-pt="${p}">Mapa</button></div>`).join('')}
 <h2>Contatos</h2>${T.contatos.map(([n,t,w])=>lin(n,t,lig(t,w))).join('')}
 <h2>Na neve</h2>${T.regras.map(([a,b])=>lin(a,b)).join('')}
 <h2>Em francês</h2>${T.frases.map(([a,b,c,u])=>`<div class="lin"><div><small>${X(a)}</small><b>${X(b)}</b>${c?`<span class="fala">${X(c)}</span>`:''}${u?`<small>${X(u)}</small>`:''}</div></div>`).join('')}
 <h2>Levar minhas anotações</h2><p>Passa as anotações e as pendências marcadas para outro ícone deste app. No antigo, toque em Copiar. No novo, toque em Colar.</p><p class="dorme" id="qtas"></p><div class="acoes"><button class="bt" id="copiar">Copiar</button><button class="bt" id="colar">Colar</button></div><div id="caixa" hidden><textarea id="texto" aria-label="Texto das anotações"></textarea><div class="acoes"><button class="bt" id="juntar">Adicionar ao app</button></div></div>
 <h2>Uso sem internet</h2><p id="estado">Conferindo…</p><p class="dorme">Dados de ${X(T.versao)}. Mapas © colaboradores do OpenStreetMap.</p><button class="bt" id="trocar">Atualizar os dados</button></div>`;
 $('#trocar').onclick=()=>$('#arquivo').click();estado();levar()}
// ---- Levar anotações para outro ícone (cada ícone do iPhone guarda as suas) ----
const MARCA='ANOTACOES-VIAGEM:';
const minhas=()=>({n:Object.fromEntries(T.dias.map(d=>[d.d,loc.get('nota-'+d.d)]).filter(x=>x[1]?.trim())),f:[...feito()]});
const soma=(n,f)=>`${n} ${n==1?'dia com anotação':'dias com anotação'} e ${f} ${f==1?'pendência marcada':'pendências marcadas'}`;
function junta(t){let v;try{const i=t.indexOf(MARCA);if(i<0)throw 0;v=JSON.parse(t.slice(i+MARCA.length).trim());if(!v||typeof v.n!='object'||!v.n||!Array.isArray(v.f))throw 0}catch{return null}
 let n=0;for(const d of T.dias){const x=v.n[d.d],k='nota-'+d.d;if(typeof x!='string'||!x.trim())continue;n++;const j=loc.get(k)||'';if(!j.includes(x))loc.set(k,!j.trim()||x.includes(j)?x:j+'\n'+x);if(!loc.get(k)?.includes(x))return null}
 const h=v.f.filter(x=>typeof x=='string');loc.set('feito',JSON.stringify([...new Set([...feito(),...h])]));conta2();return soma(n,h.length)}
function levar(){const q=()=>{const m=minhas();$('#qtas').textContent='Neste ícone: '+soma(Object.keys(m.n).length,m.f.length)+'.'},cx=(t,b)=>{$('#caixa').hidden=false;$('#juntar').hidden=!b;$('#texto').value=t;$('#texto').focus();$('#texto').select()};q();
 const poe=t=>{const r=junta(t);if(r){$('#caixa').hidden=true;q();avisa('Pronto. Recebi '+r+'.')}return r};
 $('#copiar').onclick=async()=>{const m=minhas();if(!Object.keys(m.n).length&&!m.f.length)return avisa('Não há anotações nem pendências marcadas neste ícone.');const t=MARCA+JSON.stringify(m);
  try{await navigator.clipboard.writeText(t);avisa('Copiado. Agora abra o ícone novo e toque em Guia, Colar.')}catch{cx(t,false);avisa('Selecione o texto todo e copie.')}};
 $('#colar').onclick=async()=>{let t='';try{t=await navigator.clipboard.readText()}catch{}if(!poe(t)){cx('',true);avisa('Cole aqui o texto copiado no ícone antigo.')}};
 $('#juntar').onclick=()=>{if(!poe($('#texto').value))avisa('Este texto não veio do botão Copiar. Nada foi mudado.')}}
// ---- Pendências ----
const feito=()=>new Set(JSON.parse(loc.get('feito')||'[]')),abertas=()=>{const f=feito();return T.pend.filter(p=>!f.has(p[0]))};
function conta2(){const b=$('[data-aba=pend] i');if(b){const n=T?abertas().length:0;b.textContent=n;b.hidden=!n}}
function vPend(){const f=feito(),A=abertas(),u=A.filter(p=>p[2]),item=([n,x,g])=>`<label class="pd ${g?'urg':''}"><input type="checkbox" data-pd="${X(n)}" ${f.has(n)?'checked':''}><span><b>${X(n)}</b><small>${X(x)}</small></span></label>`,gr=(t,L)=>L.length?`<h2>${t}</h2>${L.map(item).join('')}`:'';
 tela.innerHTML=`<div class="corpo alto"><h1>Pendências</h1><p class="data rotulo">${A.length==1?'Falta resolver':'Faltam resolver'}</p><div class="maior">${A.length}<small>${A.length==1?'item':'itens'}</small></div><p class="data">${u.length?u.length==1?'1 é urgente':u.length+' são urgentes':A.length?'Nenhum urgente':'Tudo resolvido'}</p>${gr('Urgentes',u)}${gr('Depois',A.filter(p=>!p[2]))}${gr('Resolvidas',T.pend.filter(p=>f.has(p[0])))}</div>`}
async function estado(){const n=await conta('mapa'),c='caches'in window?(await caches.keys()).some(k=>k.startsWith('viagem-')):false,sw=!!navigator.serviceWorker?.controller,p=await navigator.storage?.persisted?.().catch(()=>false);const e=$('#estado');if(!e)return;
 const bom=c&&sw&&n>=T.blocos;e.dataset.ok=bom;e.textContent=bom?`Tudo guardado no celular: roteiro, ${T.ingressos.length} documentos e ${n} blocos de mapa.${p?'':' Abra o app de vez em quando até a viagem, para o celular não limpar os dados.'}`:'Ainda não está pronto. Feche e abra o app uma vez com internet.'}
function vVazio(){$('#abas').hidden=true;const inst=matchMedia('(display-mode:standalone)').matches||navigator.standalone;
 tela.innerHTML=`<header class="topo neve"><h1>Viagem</h1><p>Roteiro, ingressos e mapas sem internet.</p>${cena('neve')}</header><div class="corpo neve">${inst?'<p>Escolha o arquivo viagem.dat, que está em Arquivos. Ele fica só neste celular.</p>':'<h2>Primeiro, coloque na tela de início</h2><ol><li>Toque em Compartilhar no Safari.</li><li>Escolha “Adicionar à Tela de Início”.</li><li>Abra o app pelo ícone novo e carregue o arquivo por lá.</li></ol><p>O arquivo carregado aqui no navegador não passa para o ícone.</p>'}<div class="acoes"><button class="bt ${inst?'forte':''} neve" id="carregar">Carregar o arquivo</button></div></div>`;$('#carregar').onclick=()=>$('#arquivo').click()}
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
const ABA=[['dia','Roteiro','<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 2v5M16 2v5"/>'],['mapa','Mapa','<path d="M12 22s7-7 7-12a7 7 0 0 0-14 0c0 5 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>'],['tk','Ingressos','<path d="M3 7h18v4a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4zM14 7v11"/>'],['guia','Guia','<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.1"/>'],['pend','Pendências','<path d="M9 5h11M9 12h11M9 19h11M3.500 5l1 1 2-2.200M3.500 12l1 1 2-2.200M3.500 19l1 1 2-2.200"/>']];
$('#abas').innerHTML=ABA.map(([i,n,s])=>`<button data-aba="${i}"><svg viewBox="0 0 24 24" aria-hidden="true">${s}</svg>${n}${i=='pend'?'<i hidden></i>':''}</button>`).join('');
function mostra(a,id){aba=a;document.querySelectorAll('#abas button').forEach(b=>b.setAttribute('aria-current',b.dataset.aba==a));if(a!='mapa')fechaMapa();({dia:vDia,mapa:()=>vMapa(id),tk:vTk,guia:vGuia,pend:vPend})[a]();conta2();pulsa();scrollTo(0,0)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-aba],[data-dia],[data-tk],[data-pt],[data-guia],[data-lupa],[data-rota]');if(!b)return;const d=b.dataset;if(d.aba)mostra(d.aba);else if(d.rota){sel={d:T.dias[dia].d,i:+d.rota};vDia()}else if(d.dia){dia=+d.dia;sel=null;mostra('dia')}else if(d.tk)abreTk(d.tk);else if(d.guia)abreGuia(d.guia);else if(d.lupa)abreLupa(d.lupa,d.n);else mostra('mapa',d.pt)});
document.addEventListener('change',e=>{const k=e.target.dataset.pd;if(!k)return;const f=new Set(JSON.parse(loc.get('feito')||'[]'));e.target.checked?f.add(k):f.delete(k);loc.set('feito',JSON.stringify([...f]));conta2();if(aba=='pend'){const y=scrollY;vPend();scrollTo(0,y)}});
function hojeIdx(){const h=hoje(),i=T.dias.findIndex(d=>d.d===h);return i<0?0:i}
function inicio(){if(!T)return vVazio();$('#abas').hidden=false;dia=hojeIdx();mostra('dia')}
let ult=hoje();document.addEventListener('visibilitychange',()=>{if(document.hidden||!T)return;pulsa();if(ult!==hoje()){ult=hoje();dia=hojeIdx()}if(aba=='dia'&&$('#visor').hidden&&document.activeElement?.id!='nota')mostra('dia')});
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');
ler('kv','t').then(t=>{T=t||null;inicio()}).catch(()=>{vVazio();avisa('Este navegador não deixou guardar dados. Saia do modo privado.')});
}
