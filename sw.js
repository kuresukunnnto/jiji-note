/* オフライン対応：教材のファイルは最初にまとめて保存し、地図は開いたファイルを端末に保存する。古い版は、新しい版を保存したときに消す */
const CACHE="wmap-v3";
/* 教材(Atlas 地歴公民)が動くのに必要なファイル。js/ を増やしたら足す(tests/content.test.mjs が抜けを調べる) */
const APP=["./","css/app.css","js/app.js","js/core/bank.js","js/core/plan.js","js/core/share.js","js/core/store.js","js/core/weak.js","js/data/chu.js","js/data/civ.js","js/data/essay.js","js/data/geo.js","js/data/geo2.js","js/data/index.js","js/data/japan1.js","js/data/japan2.js","js/data/kt.js","js/data/kt-c.js","js/data/kt-g.js","js/data/kt-h.js","js/data/kt-j.js","js/data/kt-w.js","js/data/land.js","js/data/niji-g.js","js/data/niji-j.js","js/data/niji-w.js","js/data/parse.js","js/data/waza.js","js/data/world1.js","js/data/world2.js","js/data/world3.js","js/ui/dom.js","js/ui/fig.js","js/ui/install.js","js/ui/plan.js","js/ui/player.js","js/ui/update.js","icons/chireki-192.png","icons/chireki.svg","manifest.webmanifest",
 "quiz-data.js?v=202612312201","quiz-know.js?v=202612312201","quiz-east.js?v=202612312200","quiz-am.js?v=202612312200","quiz-ron.js?v=202612312200"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(APP.map(f=>new Request(f,{cache:"reload"})))).then(()=>self.skipWaiting()));});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith("wmap-")&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
async function save(c,req,res){
  await c.put(req,res);const u=new URL(req.url||req,location.href);
  for(const k of await c.keys()){const v=new URL(k.url);if(v.pathname===u.pathname&&v.search!==u.search)await c.delete(k);}
}
/* 版番号のないファイルは、毎回新しいかを確かめる。公開側の「10分間は確かめない」という指定のまま渡すと、開き直しても画面が古い部品を使い続けることがある */
function fresh(res){if(res.status!==200||res.type!=="basic")return res;const h=new Headers(res.headers);h.set("Cache-Control","no-cache");return new Response(res.body,{status:200,headers:h});}
self.addEventListener("fetch",e=>{
  const r=e.request;if(r.method!=="GET")return;
  const u=new URL(r.url);
  if(/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)){   // 書体は変わらないので、保存したものを使う(Lemma 数学と共用)
    e.respondWith(caches.open("moreira-fonts").then(async c=>{const h=await c.match(r);if(h)return h;const n=await fetch(r);c.put(r,n.clone());return n;}));return;}
  if(u.origin!==location.origin||u.searchParams.has("check"))return;
  e.respondWith((async()=>{
    const c=await caches.open(CACHE);
    if(r.mode==="navigate"){                       // ページ本体は新しい版を優先、つながらないときは保存分
      try{const res=await fetch(r,{cache:"no-cache"});if(res.ok)e.waitUntil(save(c,u.origin+u.pathname,res.clone()));return res;}
      catch(err){const h=await c.match(u.origin+u.pathname);if(h)return h;throw err;}
    }
    const hit=await c.match(r);if(hit&&u.search)return hit;   // 版番号つきは中身が変わらないので保存分だけで足りる
    try{const res=await fetch(r,u.search?{}:{cache:"no-cache"});if(res.ok)e.waitUntil(save(c,r,res.clone()));return u.search?res:fresh(res);}
    catch(err){if(hit)return hit;throw err;}
  })());
});
/* はじめて開いたときに読み込んだファイルも、オフライン用に保存する */
self.addEventListener("message",e=>{
  const list=e.data&&e.data.keep;if(!Array.isArray(list))return;
  e.waitUntil((async()=>{const c=await caches.open(CACHE);
    for(const h of list){try{const u=new URL(h);if(u.origin!==location.origin||await c.match(h))continue;const res=await fetch(h);if(res.ok)await save(c,h,res);}catch(_){}}})());
});
