/* 数字彩票工作台 Service Worker · v53
   本地优先（local-first）：壳命中缓存即渲染，后台一致性由显式版本换壳 + HEAD 比对补；
   Navigation Preload 让 SW 冷启动时浏览器并发发请求，缓存未命中直接复用，少一次往返；
   大文件跨版本复用，按彩种分片后启动只解析当前彩种那一份。 */
var SHELL='yb-lot-shell-v53';
var ASSET='yb-lot-assets-v1';
var BOOT=['./','./index.html','./lottery.html','./manifest.webmanifest','./install.html','./version.txt','./icon-180.png','./icon-192.png','./icon-512.png'];
var BIG=['./彩票模拟试玩选号页.html','./彩票模拟试玩选号页_排列型.html','./组合型四彩种_销量实票开奖统一.html',
 './排列型三彩种_销量实票开奖统一.html','./issues.html','./auto.html','./model.html','./funcs.html','./data.js','./pack.js',
 './pick_data.js','./pick_embed.js','./pick_data_full.js','./pick_d_dlt.js','./pick_d_ssq.js','./pick_d_qlc.js','./pick_d_kl8.js'];

self.addEventListener('install',function(e){self.skipWaiting();
 e.waitUntil(caches.open(SHELL).then(function(c){return Promise.all(BOOT.map(function(u){return c.add(new Request(u,{cache:'no-store'})).catch(function(){})}))}).catch(function(){}));});
self.addEventListener('activate',function(e){e.waitUntil(
 /* SW 冷启动不再独占首屏：浏览器在 SW 启动同时并发请求 */
 (function(){try{if(self.registration.navigationPreload)return self.registration.navigationPreload.enable()}catch(_){}
  return Promise.resolve()})().catch(function(){}).then(function(){return caches.keys()}).then(function(ks){
  /* 只清旧版壳；大文件缓存不动，避免每次升级重下 13MB */
  return Promise.all(ks.filter(function(k){return k.indexOf('yb-lot-shell-')===0&&k!==SHELL}).map(function(k){return caches.delete(k)}))
 }).then(function(){return caches.open(ASSET)}).then(function(c){
  /* 精准失效：改过的文件必须重拉，其余大文件继续复用（修掉「推了新版永远拿旧文件」） */
  /* 不删缓存：删掉后首次点选号页必须走网络，慢网下就是白屏。
     改为 activate 后空闲后台 no-store 覆盖，缓存里始终留一份可用。 */
  setTimeout(function(){
   var WARM=['./彩票模拟试玩选号页.html','./pick_embed.js','./pick_data.js','./pick_d_dlt.js','./pick_d_ssq.js'];
   caches.open(ASSET).then(function(a){
    return WARM.reduce(function(ch,u){return ch.then(function(){return fetch(u,{cache:'no-store'})
     .then(function(r){if(r&&r.ok)return a.put(u,r)}).catch(function(){})})},Promise.resolve())
   }).catch(function(){})
  },1800);
  return Promise.resolve()
 }).then(function(){return self.clients.claim()}).then(function(){
  /* 关键：旧壳里的 controllerchange 被写死的 sessionStorage 版本标记挡住不 reload，
     导致新 SW 已接管、页面却永远停在旧 HTML。这里由 SW 侧主动导航一次（仅换版时发生一次）。 */
  return self.clients.matchAll({type:'window',includeUncontrolled:true}).then(function(cs){
   return Promise.all(cs.map(function(cl){
    try{cl.postMessage({YB_SW_VER:'v53'})}catch(e){}
    try{
     var u=new URL(cl.url);
     if(u.origin===self.location.origin&&!/[?&]yb-no-nav/.test(u.search)&&cl.navigate)
       return cl.navigate(cl.url).catch(function(){});
    }catch(e){}
    return Promise.resolve()
   }))
  })
 }).catch(function(){}))});

function isBig(u){var p=u.pathname;
 if(!/\.(html|js)$/.test(p))return false;
 if(p==='/'||/\/index\.html$|\/lottery\.html$|\/sw\.js$|\/install\.html$/.test(p))return false;
 return true}
function fallback(r){return caches.match(r).then(function(x){if(x)return x;
 if(r.mode==='navigate')return caches.match('./lottery.html').then(function(y){return y||Response.error()});
 return Response.error()})}

self.addEventListener('fetch',function(e){var r=e.request,u=new URL(r.url);
 if(r.method!=='GET'||u.origin!==self.location.origin)return;
 if(isBig(u)){
  /* 大文件（含按彩种分片）：跨版本缓存优先，命中零网络；未命中才落盘 */
  e.respondWith(caches.open(ASSET).then(function(c){return c.match(r).then(function(hit){
   if(hit)return hit;
   return fetch(r).then(function(res){if(res&&res.ok){try{c.put(r,res.clone())}catch(_){}}return res})
    .catch(function(){return fallback(r)})
  })}));
  return;
 }
 var pre=e.preloadResponse;
 /* 根治「推了新版手机永远停旧壳」：HTML 导航走 NetworkFirst（1.2s 超时回退缓存），
    浏览器并发的 navigation preload 已把网络等待摊薄；缓存仍后台落盘供离线用。 */
 if(r.mode==='navigate'){
  e.respondWith(caches.open(SHELL).then(function(c){
   var net=(pre?pre.then(function(x){return x||fetch(r)}):fetch(r))
    .then(function(res){if(res&&res.ok){var cp=res.clone();c.put(r,cp).catch(function(){})}return res}).catch(function(){});
   try{e.waitUntil(net)}catch(_){}
   var t=new Promise(function(res){setTimeout(function(){res(null)},1200)});
   return Promise.race([net,t]).then(function(res){
    if(res)return res;
    return c.match(r).then(function(h){return h||fallback(r)})
   })
  }));
  return;
 }
 /* 其余小壳资源：缓存优先 + 后台校验落盘 */
 e.respondWith(caches.open(SHELL).then(function(c){return c.match(r).then(function(hit){
  if(hit)return hit;
  var net=(pre?pre.then(function(x){return x||fetch(r)}):fetch(r))
   .then(function(res){if(res&&res.ok){var cp=res.clone();c.put(r,cp).catch(function(){})}return res}).catch(function(){});
  /* 无 waitUntil 时 respondWith 之后 SW 可能被终止，后台更新被丢弃＝缓存永不刷新 */
  try{e.waitUntil(net)}catch(_){}
  return net.then(function(res){return res||fallback(r)})
 })}));
});

/* 主壳静置后发 YB_REVALIDATE：仅 HEAD 比对标识，内容变了才下载，不再全量霸带宽 */
self.addEventListener('message',function(e){
 if(e.data==='SKIP_WAITING'){self.skipWaiting();return}
 if(e.data!=='YB_REVALIDATE')return;
 e.waitUntil(caches.open(ASSET).then(function(c){
  var tag=function(res){return res?(res.headers.get('etag')||res.headers.get('last-modified')||''):''};
  var step=function(i){if(i>=BIG.length)return Promise.resolve();
   return c.match(BIG[i]).then(function(old){
    return fetch(BIG[i],{method:'HEAD',cache:'no-store'}).then(function(h){
     var a=tag(old),b=tag(h);
     if(!h.ok||!a||!b||a===b)return;
     return fetch(BIG[i],{cache:'no-store'}).then(function(res){if(res&&res.ok)return c.put(BIG[i],res.clone())}).catch(function(){})
    }).catch(function(){})
   }).then(function(){return new Promise(function(r){setTimeout(r,300)})})
    .then(function(){return step(i+1)})};
  return new Promise(function(res){setTimeout(function(){res(step(0))},3000)});
 }).catch(function(){}));
});
