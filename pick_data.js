/* 组合型历史开奖数据 · 按彩种分片（local-first / 按需加载）
   旧版 490KB 全量包拆成 4 个 100~154KB 分片，启动只解析当前彩种；
   切彩种时再补对应分片，pick_data_full.js 为分片失败时的全量兜底。 */
window.__YB_PICK_DATA__ = {"v": 1, "exportedAt": "2026-12-17 07:17", "authoritative": false, "note": "全量历史开奖数据包；只补不删，不覆盖任何已录期次；2026-12-17 按官方开奖公告联网核验补录至 12-16 已开奖期"};
window.YB_PICK_CHUNKS = {"dlt": "pick_d_dlt.js", "ssq": "pick_d_ssq.js", "qlc": "pick_d_qlc.js", "kl8": "pick_d_kl8.js"};
window.YB_PICK_LOADING = {};
window.YB_PICK_LOAD = function(lot,cb){
 var P=window.__YB_PICK_DATA__;lot=String(lot||'dlt');
 if(P.draws&&P.draws[lot]){if(cb)cb();return}
 var u=window.YB_PICK_CHUNKS[lot];if(!u){if(cb)cb();return}
 if(window.YB_PICK_LOADING[lot]){if(cb)window.YB_PICK_LOADING[lot].push(cb);return}
 var q=window.YB_PICK_LOADING[lot]=cb?[cb]:[];
 var done=function(ok){delete window.YB_PICK_LOADING[lot];
  q.forEach(function(f){try{f(ok)}catch(e){}});
  try{window.dispatchEvent(new CustomEvent('yb-pick-chunk',{detail:{lot:lot,ok:ok}}))}catch(e){}};
 var fallback=function(){var f=document.createElement('script');f.src='pick_data_full.js';f.async=true;
  f.onload=function(){done(true)};f.onerror=function(){done(false)};document.head.appendChild(f)};
 var s=document.createElement('script');s.src=u;s.async=true;
 s.onload=function(){done(true)};s.onerror=fallback;
 document.head.appendChild(s);
};
/* bootstrap 只挂壳，不触发重绘；分片到位时由分片脚本派发 yb-pick-data 一次重算 */
(function(){try{if(typeof DATA!=='undefined')DATA=window.__YB_PICK_DATA__}catch(e){}})();
window.YB_PICK_LOAD((window.ST&&window.ST.lot)||'dlt');
