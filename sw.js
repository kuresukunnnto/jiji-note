/* オフライン対応：一度開いたファイルを端末に保存し、次からはすぐ表示（裏で新しい版を取りにいく） */
const CACHE="wmap-v1";
self.addEventListener("install",e=>{self.skipWaiting();});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener("fetch",e=>{
  const r=e.request;if(r.method!=="GET")return;
  const u=new URL(r.url);if(u.origin!==location.origin)return;
  e.respondWith(caches.open(CACHE).then(async c=>{
    const hit=await c.match(r);
    const net=fetch(r).then(res=>{if(res&&res.ok)c.put(r,res.clone());return res;}).catch(()=>hit);
    if(r.mode==="navigate")return net.then(res=>res||hit);   // ページ本体は新しい版を優先
    return hit||net;                                          // ほかのファイルは版番号つきなので保存分をすぐ使う
  }));
});
