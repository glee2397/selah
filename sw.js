const VERSION='8d43e973b839';
const BASE=self.registration.scope;
const folder=new URL(BASE).pathname;
const prefix='selah-shell'+(folder==='/'?'':':'+encodeURIComponent(folder))+'-';
const NAME=prefix+VERSION;
const ASSETS=['./','./manifest.webmanifest','./icon-192.png','./icon-512.png','./icon-180.png'];
const key=path=>new URL(path,BASE).href;
self.addEventListener('install',ev=>ev.waitUntil((async()=>{
  const store=await caches.open(NAME);
  const items=await Promise.all(ASSETS.map(async path=>{
    const res=await fetch(key(path),{cache:'reload',credentials:'same-origin'});
    if(!res.ok||res.redirected||res.type==='opaque')throw Error('App file unavailable');
    const data=await res.arrayBuffer();
    if(path==='./'&&!new TextDecoder().decode(data).includes('selah-version="'+VERSION+'"'))throw Error('Invalid app shell');
    if(path.endsWith('.png')&&new Uint8Array(data)[0]!==137)throw Error('Invalid icon');
    if(path.endsWith('.webmanifest'))JSON.parse(new TextDecoder().decode(data));
    const headers=new Headers(res.headers);
    for(const k of ['content-encoding','content-length','transfer-encoding','vary','set-cookie','content-security-policy-report-only'])headers.delete(k);
    headers.set('X-Selah-Version',VERSION);
    return [key(path),new Response(data,{status:200,headers})];
  }));
  await Promise.all(items.map(([k,v])=>store.put(k,v)));
  await self.skipWaiting();
})()));
self.addEventListener('activate',ev=>ev.waitUntil((async()=>{
  await self.clients.claim();
  for(const k of await caches.keys())if(k.startsWith(prefix)&&/^[a-f0-9]{12}$/.test(k.slice(prefix.length))&&k!==NAME)await caches.delete(k);
})()));
self.addEventListener('fetch',ev=>{
  const r=ev.request;
  if(r.method!=='GET')return;
  const u=new URL(r.url);
  const path=u.origin+u.pathname;
  const index=path===BASE||path===key('index.html');
  if(!index&&!ASSETS.some(x=>key(x)===path))return;
  if(u.search&&!index)return;
  ev.respondWith((async()=>{
    // Revalidate the same canonical page on launch. Don't let a captive portal or
    // a connection that stalls replace the last fully installed offline shell.
    if(index){
      const abort=new AbortController();
      const timer=setTimeout(()=>abort.abort(),4500);
      try{
        const page=await fetch(BASE,{cache:'no-cache',credentials:'same-origin',signal:abort.signal});
        if(page.ok&&!page.redirected&&page.type!=='opaque'){
          const html=await page.clone().text();
          if(/data-selah-version="[a-f0-9]{12}"/.test(html)&&html.includes('</html>'))return page;
        }
      }catch{}finally{clearTimeout(timer)}
    }
    const response=await caches.match(index?BASE:path,{cacheName:NAME,ignoreVary:true});
    return response||fetch(r);
  })());
});

self.addEventListener('message',e=>{
  if(e.data==='selah-version')e.source?.postMessage({type:'selah-version',version:VERSION});
});
