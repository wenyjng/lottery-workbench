/* 数字彩票工作台 Service Worker · v48
   壳缓存（随版本换）与大文件缓存（跨版本复用）分离：
   升级只换小壳，13MB 大文件不重下；后台仅用 HEAD 比对 ETag，变了才重拉。 */
var SHELL='yb-lot-shell-v48';
var ASSET='yb-lot-assets-v1';
var BOOT=['./','./index.html','./lottery.html','./manifest.webmanifest','./install.html','./icon-180.png','./icon-192.png','./icon-512.png'];
var BIG=['./彩票模拟试玩选号页.html','./彩票模拟试玩选号页_排列型.html','./组合型四彩种_销量实票开奖统一.html',
 './排列型三彩种_销量实票开奖统一.html','./issues.html','./auto.html','./model.html','./funcs.html','./data.js','./pack.js','./pick_data.js'];

self.addEventListener('install',function(e){self.skipWaiting();
 e.waitUntil(caches.open(SHELL).then(function(c){return Promise.all(BOOT.map(function(u){return c.add(u).catch(function(){})}))}).catch(function(){}));});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(ks){
 /* 只清旧版壳；大文件缓存不动，避免每次升级重下 13MB */
 return Promise.all(ks.filter(function(k){return k.indexOf('yb-lot-shell-')===0&&k!==SHELL}).map(function(k){return caches.delete(k)}))
}).then(function(){return caches.open(ASSET)}).then(function(c){
 /* 关键修复：缓存优先会让改过的大文件永远拿不到新版，这里精准失效 */
 return Promise.all(['./彩票模拟试玩选号页.html','./pick_data.js'].map(function(u){return c.delete(u).catch(function(){})}))
}).then(function(){return self.clients.claim()}))});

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
  /* 大文件：跨版本缓存优先，命中零网络 */
  e.respondWith(caches.open(ASSET).then(function(c){return c.match(r).then(function(hit){
   if(hit)return hit;
   return fetch(r).then(function(res){if(res&&res.ok){try{c.put(r,res.clone())}catch(_){}}return res})
    .catch(function(){return fallback(r)})
  })}));
  return;
 }
 /* 小壳：缓存优先 + 后台校验（stale-while-revalidate），首屏不再等网络 */
 e.respondWith(caches.open(SHELL).then(function(c){return c.match(r).then(function(hit){
  var net=fetch(r).then(function(res){if(res&&res.ok){var cp=res.clone();c.put(r,cp).catch(function(){})}return res}).catch(function(){});
  if(hit)return hit;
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
