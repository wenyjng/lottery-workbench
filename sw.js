/* 数字彩票工作台 Service Worker · 球阵优先：大文件缓存命中即返，不与首屏争带宽 */
var CACHE='yb-lot-shell-v43';
var BOOT=['./','./index.html','./lottery.html','./manifest.webmanifest','./install.html','./icon-180.png','./icon-192.png','./icon-512.png'];
/* 大文件：运行时按需缓存，之后命中即返（stale-while-revalidate 由主壳空闲时发消息触发） */
var BIG=['./彩票模拟试玩选号页.html','./彩票模拟试玩选号页_排列型.html','./组合型四彩种_销量实票开奖统一.html',
 './排列型三彩种_销量实票开奖统一.html','./issues.html','./auto.html','./model.html','./funcs.html','./data.js','./pack.js',
 './live_snapshot.json'];
self.addEventListener('install',function(e){self.skipWaiting();
 e.waitUntil(caches.open(CACHE).then(function(c){return Promise.all(BOOT.map(function(u){return c.add(u).catch(function(){})}))}).catch(function(){}));});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(ks){
 return Promise.all(ks.filter(function(k){return k.indexOf('yb-lot-shell-')===0&&k!==CACHE}).map(function(k){return caches.delete(k)}))
}).then(function(){return self.clients.claim()}))});
function isBig(u){var p=u.pathname;
 if(!/\.(html|js)$/.test(p))return false;
 if(p==='/'||/\/index\.html$|\/lottery\.html$|\/sw\.js$|\/install\.html$/.test(p))return false;
 return true}
self.addEventListener('fetch',function(e){var r=e.request,u=new URL(r.url);
 if(r.method!=='GET'||u.origin!==self.location.origin)return;
 if(isBig(u)){
  /* 缓存优先：命中立刻返回，零网络；未命中才下载并写入缓存 */
  e.respondWith(caches.open(CACHE).then(function(c){return c.match(r).then(function(hit){
   if(hit)return hit;
   return fetch(r).then(function(res){if(res&&res.ok){try{c.put(r,res.clone())}catch(_){}}return res})
    .catch(function(){if(r.mode==='navigate')return caches.match('./lottery.html').then(function(y){return y||Response.error()});return Response.error()})
  })}));
  return;
 }
 /* 主壳等小文件：网络优先，保证重拖 zip 后主壳及时更新 */
 e.respondWith(fetch(r).then(function(res){if(res&&res.ok){var cp=res.clone();caches.open(CACHE).then(function(c){c.put(r,cp)}).catch(function(){})}return res
 }).catch(function(){return caches.match(r).then(function(x){if(x)return x;
  if(r.mode==='navigate')return caches.match('./lottery.html').then(function(y){return y||Response.error()});return Response.error()})}));
});
/* 主壳在球阵显示并静置后发 'YB_REVALIDATE'：串行后台更新大文件，不抢首屏 */
self.addEventListener('message',function(e){
 if(e.data==='SKIP_WAITING'){self.skipWaiting();return}
 if(e.data!=='YB_REVALIDATE')return;
 e.waitUntil(caches.open(CACHE).then(function(c){
  var step=function(i){if(i>=BIG.length)return Promise.resolve();
   return fetch(BIG[i],{cache:'no-store'}).then(function(res){if(res&&res.ok)return c.put(BIG[i],res.clone())})
    .catch(function(){}).then(function(){return new Promise(function(r){setTimeout(r,300)})})
    .then(function(){return step(i+1)})};
  return new Promise(function(res){setTimeout(function(){res(step(0))},2500)});
 }).catch(function(){}));
});
