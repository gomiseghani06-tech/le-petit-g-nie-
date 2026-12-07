const CACHE_NAME='petit-genie-v2';
const PAGE_FILES=['./index.html','./petit-genie.html'];
const ASSET_FILES=[
 './manifest.webmanifest',
 './petit-genie-content.json',
 './petit-genie.png',
 './petit-genie.ico',
 './petit-genie-192.png',
 './petit-genie-512.png',
 './ReadexPro-variable.ttf',
 './OFL-ReadexPro.txt'
];

self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(CACHE_NAME);
  let pageCached=false;
  const pageErrors=[];
  for(const path of PAGE_FILES){
   try{
    const response=await fetch(path,{cache:'reload'});
    if(response.ok){await cache.put(path,response);pageCached=true}
   }catch(error){pageErrors.push(`${path}: ${error.message}`)}
  }
  if(!pageCached)throw new Error(`Aucune page de l’application n’a pu être mise en cache. ${pageErrors.join('; ')}`);
  await Promise.all(ASSET_FILES.map(path=>cache.add(path)));
  await self.skipWaiting();
 })());
});

self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(key=>key.startsWith('petit-genie-')&&key!==CACHE_NAME).map(key=>caches.delete(key)));
  await self.clients.claim();
 })());
});

self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET'||new URL(request.url).origin!==self.location.origin)return;
 if(request.mode==='navigate'){
  event.respondWith((async()=>{
   const cache=await caches.open(CACHE_NAME);
   try{
    const response=await fetch(request);
    if(response.ok)await cache.put(request,response.clone());
    return response;
   }catch(error){
    const cached=await cache.match(request)||await cache.match('./index.html')||await cache.match('./petit-genie.html');
    if(cached)return cached;
    throw error;
   }
  })());
  return;
 }
 if(new URL(request.url).pathname.endsWith('/petit-genie-content.json')){
  event.respondWith((async()=>{
   const cache=await caches.open(CACHE_NAME);
   try{
    const response=await fetch(request);
    if(response.ok)await cache.put('./petit-genie-content.json',response.clone());
    return response;
   }catch(error){
    const cached=await cache.match('./petit-genie-content.json');
    if(cached){
     const headers=new Headers(cached.headers);
     headers.set('X-Petit-Genie-Cache','offline');
     return new Response(cached.body,{status:cached.status,statusText:cached.statusText,headers});
    }
    throw error;
   }
  })());
  return;
 }
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE_NAME);
  const cached=await cache.match(request);
  if(cached)return cached;
  const response=await fetch(request);
  if(response.ok)await cache.put(request,response.clone());
  return response;
 })());
});
