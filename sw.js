// Guarda o app inteiro no aparelho. Mude V a cada nova versão da casca.
const V='viagem-6';
const F=['./','index.html','app.css','app.js','manifest.webmanifest','maplibre-gl.js','maplibre-gl.css','style.json','icone-180.png','icone-192.png','icone-512.png','light.json','light.png','light@2x.json','light@2x.png',
...['Regular','Medium','Italic'].flatMap(w=>['0-255','256-511','8192-8447'].map(r=>`fonts/Noto%20Sans%20${w}/${r}.pbf`))];
addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'})))).then(()=>skipWaiting())));
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V&&x.startsWith('viagem-')).map(x=>caches.delete(x)))).then(()=>clients.claim())));
addEventListener('fetch',e=>{if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return;
e.respondWith(caches.open(V).then(async c=>(await c.match(e.request,{ignoreSearch:true}))||(e.request.mode==='navigate'&&await c.match('./'))||fetch(e.request)))});
