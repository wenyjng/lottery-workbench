# 数字彩票工作台（联网实时更新 + Git 自动部署）

组合型 / 排列型完整工作台，静态文件原样放在根目录，`index.html` 跳 `lottery.html`。

## 自动部署通道
- 主通道：Netlify，从 `wenyjng/lottery-workbench` 的 `main` 分支导入
- `netlify.toml`：**Build command 留空**、`publish = "."`，文件配置优先于后台设置
- 备用通道：**GitHub Pages**（无额度限制、push 即发布）
  - 仓库 `Settings → Pages → Build and deployment → Deploy from a branch → main / (root) → Save`
  - 地址 `https://wenyjng.github.io/lottery-workbench/`
  - 全站资源均为相对路径、`sw.js` 用 `./sw.js` 注册、manifest `start_url`/`scope` 为相对值，子路径可直接使用
  - `.nojekyll` 避免 Jekyll 处理静态文件
- 每次 push 到 `main` 两条通道各自自动发布，无需重传 zip、无需点 Publish

## 联网实时更新（运行层）
- `auto.html`：打开即读内嵌本地快照 → 并行查 GitHub 每日更新开奖数据集（jsDelivr/raw 带 CORS）+ 公开源
- 每 30 分钟 / 切回前台 / 恢复网络 / 北京时间跨日补拉；幂等签名未变只累计核对，不重复写、不重置选号
- 状态区显示各彩种已录入、台账期次、累计核对、数据源 x/y、最近检查、本次新增；失败只写日志，绝不补造未公告期次
- 写 `YB_LOT_ISSUES` / `YB_RAND_DRAWS` / `YB_DAILY_DRAWS` / `YB_LINK`，各页打开或切彩种自动读入

## 随时优化（代码层）
1. 提一句问题 → 只改**对应同名文件**
2. commit + push 到 `main` → 平台自动发布
3. `sw.js` 里 `yb-lot-shell-vN` 版本号 +1 → 刷新一两次切到新版
4. 域名、桌面图标、`manifest.webmanifest`、`install.html` 全不动

## 当前口径
- 012 只在「和值 → 跨度范围 → 012」与 ⑥ 形态卡；键盘和开奖号码不标路
- 17 个缩水条件、棋形具体描述、骨架**只算前区**（排列型＝主区各位），后区不进任何条件
- 最大/最小遗漏、遗漏比的箱体统计取**全量历史**（不截断近 30 期），其余维度近 30 期
- 展开**不设 30000 注上限**：按索引懒生成、分批过滤、票据分页；应用上限 500 注独立存在
- 内嵌快照截至 2026-12-30 官方公告；不补造新期

## 装桌面图标
手机 Chrome 打开站点 `/install.html` → 「一键安装到桌面」→ standalone 全屏。换平台＝新域名，旧图标需用新地址重装一次。

## 如实边界
官方直连常被浏览器 CORS/WAF 挡，最新期靠内嵌快照 + 公开源逐通道入库兜底；仍是定时快照不是长连接。仅用于模拟试玩与数据管理，不预测开奖号，出票以官方当期公告为准。
