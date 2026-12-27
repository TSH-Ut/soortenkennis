"use strict";
const VERSION="2.0.0";
const PREFIX="vogelgeluiden-"+self.registration.scope+"-";
const CACHE=PREFIX+VERSION;
const shell=["./","./index.html","./style.css?v="+VERSION,"./app.js?v="+VERSION,"./birds.json?v="+VERSION,"./recordings.json?v="+VERSION,"./manifest.webmanifest","./audio_credits.csv"];
const scoped=path=>new URL(path,self.registration.scope).href;

self.addEventListener("install",event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    await cache.addAll(shell.map(p=>new Request(scoped(p),{cache:"reload"})));
    const records=await (await cache.match(scoped("./recordings.json?v="+VERSION))).json();
    // Try precaching audio for offline practice; inability to cache one does not block the app update.
    for(const r of records){
      try{await cache.add(new Request(scoped(r.bestand),{cache:"reload"}));}catch{}
    }
    await self.skipWaiting();
  })());
});
self.addEventListener("activate",event=>{
  event.waitUntil((async()=>{
    for(const key of await caches.keys()){
      if((key.startsWith(PREFIX)&&key!==CACHE)||key==="vogelgeluiden-v1")await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
// Safari and other browsers may read MP3 files using a single HTTP Range request.
// Use only complete cached files and produce a valid 206 (or 416) response.
async function ranged(response,header){
  const m=/^bytes=(\d*)-(\d*)$/i.exec(header.trim());
  if(!m||(!m[1]&&!m[2]))return null;
  const blob=await response.blob(),len=blob.size;
  let start,end;
  if(!m[1]){
    const suffix=Number(m[2]);start=Math.max(0,len-suffix);end=len-1;
    if(suffix<=0)start=len;
  }else{
    start=Number(m[1]);end=m[2]?Math.min(Number(m[2]),len-1):len-1;
  }
  if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start>=len||start>end||start<0){
    return new Response(null,{status:416,headers:{"Content-Range":"bytes */"+len,"Accept-Ranges":"bytes"}});
  }
  return new Response(blob.slice(start,end+1),{status:206,headers:{"Content-Type":response.headers.get("Content-Type")||"audio/mpeg","Content-Range":`bytes ${start}-${end}/${len}`,"Content-Length":String(end-start+1),"Accept-Ranges":"bytes"}});
}
async function handle(request){
  const cache=await caches.open(CACHE);
  const u=new URL(request.url),mp3=u.pathname.toLowerCase().endsWith(".mp3");
  if(request.mode==="navigate"&&(u.pathname===new URL("./",self.registration.scope).pathname||u.pathname===new URL("./index.html",self.registration.scope).pathname)){
    // The complete shell is versioned together, avoiding mismatches with old app.js.
    const entry=await cache.match(scoped("./index.html"));
    return entry||fetch(request);
  }
  const cached=await cache.match(request.url);
  const range=request.headers.get("Range");
  if(range){
    if(mp3&&cached&&cached.status===200){
      const partial=await ranged(cached,range);if(partial)return partial;
    }
    return fetch(request);
  }
  if(cached)return cached;
  const response=await fetch(request);
  if(mp3&&response.status===200){try{await cache.put(request.url,response.clone());}catch{}}
  return response;
}
self.addEventListener("fetch",event=>{
  const request=event.request,u=new URL(request.url);
  if(request.method!=="GET"||!u.href.startsWith(self.registration.scope))return;
  event.respondWith(handle(request));
});
