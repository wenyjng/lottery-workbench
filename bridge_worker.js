/* ============================================================
   第三方数据桥 · 中转模板（Cloudflare Worker / 任意 JS 运行时）
   作用：把「别的软件 / 网站」给的数据，转成数字彩票工作台能自动定时拉的格式。
   部署：Cloudflare Dashboard → Workers → 新建 → 粘贴本文件 → 改 UPSTREAM → 部署
        得到 https://xxx.子域.workers.dev
        App「数据源」填 https://xxx.子域.workers.dev/?format=js 并选 kind=js
        或     https://xxx.子域.workers.dev/?format=json 并选 kind=json
   不用 Worker 也行：任何能输出下面两种文本的地方都可以（对象存储 / GitHub Gist /
   Netlify 函数 / 自己服务器 / 定时脚本生成静态文件）。
   ============================================================ */

// ① 填第三方给你的地址：JSON / CSV / 某个软件导出的接口
const UPSTREAM = 'https://第三方.example.com/api/lottery.json';

// ② 若第三方要请求头，在这里补（移动端 UA / Referer / Token 等）
const UP_HEADERS = { 'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 Mobile Safari/604.1' };

// ③ 格式转换：把上游数据改成统一行（字段名见下）
//    开奖号行：{ no:'周二002', key:'bf|2:1', sp:6.75 }
//    宽表行（配合 App 桥接「宽表展开」）：{ no:'周二002', '2:1':6.75, '3:0':11.5 }
//    销量奖池行：{ issue:'26150', sales:307206563, pool:888000000, prizes:[{level:'一等奖',count:3,amount:10000000}] }
//    彩种覆盖：{ lot:'dlt', rows:[{issue:'26150',nums:'…'}, …] }
function toRows(up) {
  // ==== 示例 A：上游本来就是数组 ====
  return Array.isArray(up) ? up : (up.rows || up.data || up.list || up.matches || []);

  // ==== 示例 B：上游是「场次 → 各比分奖金」对象 ====
  // return Object.keys(up).map(no => Object.assign({ no }, up[no]));

  // ==== 示例 C：上游字段名不同，直接在这里改名，App 侧就不用开字段映射 ====
  // return up.list.map(x => ({ no:x.编号, key:x.彩果, sp:Number(x.奖金) }));
}

addEventListener('fetch', e => e.respondWith(handle(e.request)));
async function handle(req) {
  try {
    const r = await fetch(UPSTREAM, { headers: UP_HEADERS });
    if (!r.ok) return new Response('__YB_FEED([]);', { headers: cors('application/javascript') });
    const t = await r.text();
    let up; try { up = JSON.parse(t); } catch (_) { up = csvToObj(t); }
    const rows = toRows(up);
    const isJs = new URL(req.url).searchParams.get('format') === 'js';
    const body = isJs
      ? 'window.__YB_FEED(' + JSON.stringify(rows) + ');'
      : JSON.stringify({ rows, updated: new Date().toISOString() });
    return new Response(body, { headers: cors(isJs ? 'application/javascript' : 'application/json') });
  } catch (err) {
    return new Response(JSON.stringify({ rows: [], error: String(err) }), { headers: cors('application/json') });
  }
}
function cors(ct) {
  return { 'Access-Control-Allow-Origin': '*', 'Content-Type': ct + '; charset=utf-8', 'Cache-Control': 'no-store' };
}
function csvToObj(t) {
  const L = String(t).replace(/\r/g, '').split('\n').filter(x => x.trim());
  if (L.length < 2) return [];
  const hd = L[0].split(',').map(x => x.trim());
  return L.slice(1).map(l => { const a = l.split(','), o = {}; hd.forEach((h, i) => o[h] = a[i]); return o; });
}
