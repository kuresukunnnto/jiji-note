/* オフライン対応：開いたファイルを端末に保存する。古い版は、新しい版を保存したときに消す */
const CACHE="wmap-v2";
self.addEventListener("install",()=>{self.skipWaiting();});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith("wmap-")&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
async function save(c,req,res){
  await c.put(req,res);const u=new URL(req.url||req,location.href);
  for(const k of await c.keys()){const v=new URL(k.url);if(v.pathname===u.pathname&&v.search!==u.search)await c.delete(k);}
}
self.addEventListener("fetch",e=>{
  const r=e.request;if(r.method!=="GET")return;
  const u=new URL(r.url);if(u.origin!==location.origin||u.searchParams.has("check"))return;
  e.respondWith((async()=>{
    const c=await caches.open(CACHE);
    if(r.mode==="navigate"){                       // ページ本体は新しい版を優先、つながらないときは保存分
      try{const res=await fetch(r);if(res.ok)e.waitUntil(save(c,u.origin+u.pathname,res.clone()));return res;}
      catch(err){const h=await c.match(u.origin+u.pathname);if(h)return h;throw err;}
    }
    const hit=await c.match(r);if(hit&&u.search)return hit;   // 版番号つきは中身が変わらないので保存分だけで足りる
    try{const res=await fetch(r);if(res.ok)e.waitUntil(save(c,r,res.clone()));return res;}
    catch(err){if(hit)return hit;throw err;}
  })());
});
/* はじめて開いたときに読み込んだファイルも、オフライン用に保存する */
self.addEventListener("message",e=>{
  const list=e.data&&e.data.keep;if(!Array.isArray(list))return;
  e.waitUntil((async()=>{const c=await caches.open(CACHE);
    for(const h of list){try{const u=new URL(h);if(u.origin!==location.origin||await c.match(h))continue;const res=await fetch(h);if(res.ok)await save(c,h,res);}catch(_){}}})());
});
