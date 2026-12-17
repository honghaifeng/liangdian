# -*- coding: utf-8 -*-
"""亮点旅行 · 运营工作台页面（纯静态 HTML，数据全部走 /admin/api/*）。"""

ADMIN_HTML = """<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>亮点旅行 · 运营工作台</title>
<style>
*{box-sizing:border-box}
body{margin:0;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif;background:#f6f8f6;color:#1f2d26;font-size:14px}
header{background:linear-gradient(135deg,#0e7a4c,#1aad6e);color:#fff;padding:16px 24px;display:flex;align-items:center;gap:24px;flex-wrap:wrap}
header h1{margin:0;font-size:19px;font-weight:600}
header .sub{font-size:12px;opacity:.85;margin-top:3px}
nav{display:flex;gap:6px;margin-left:auto}
nav a{padding:8px 16px;border-radius:20px;color:#e8fff4;text-decoration:none;font-size:13px;cursor:pointer}
nav a.active{background:rgba(255,255,255,.22);font-weight:600}
main{padding:18px 24px 60px}
section{animation:fade .18s ease}
@keyframes fade{from{opacity:0;transform:translateY(4px)}to{opacity:1}}
.toolbar{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:12px}
.toolbar .spacer{flex:1}
input,select,textarea{font-family:inherit;font-size:13px;padding:7px 10px;border:1px solid #dbe4de;border-radius:8px;background:#fff;color:#1f2d26;outline:none}
input:focus,select:focus,textarea:focus{border-color:#1aad6e;box-shadow:0 0 0 3px rgba(26,173,110,.12)}
button{font-family:inherit;font-size:13px;padding:8px 14px;border-radius:8px;border:1px solid #dbe4de;background:#fff;color:#2b3a32;cursor:pointer}
button:hover{border-color:#b9cdc0}
button.primary{background:#1aad6e;border-color:#1aad6e;color:#fff}
button.primary:hover{background:#159a61}
button.danger{color:#c0392b;border-color:#f0cfc9}
button.mini{padding:5px 10px;font-size:12px;border-radius:6px}
table{width:100%;border-collapse:collapse;background:#fff;border-radius:12px;overflow:hidden;font-size:13px}
th,td{padding:10px 12px;text-align:left;border-bottom:1px solid #eef2ef;vertical-align:middle}
th{background:#f3f7f4;font-weight:600;color:#3d5147;white-space:nowrap}
td.num{text-align:right;font-variant-numeric:tabular-nums}
tr.off td{background:#fbfbfa;color:#93a29a}
.thumb{width:54px;height:40px;border-radius:6px;object-fit:cover;background:#e8efea;display:block}
.pill{display:inline-block;padding:2px 8px;border-radius:10px;font-size:12px;background:#eaf6ef;color:#116941;white-space:nowrap}
.pill.grey{background:#f0f2f0;color:#7b8a82}
.pill.amber{background:#fdf3e2;color:#98600d}
.empty{padding:40px;text-align:center;color:#8a9a91;background:#fff;border-radius:12px}
.modal{position:fixed;inset:0;background:rgba(16,32,24,.42);display:flex;align-items:flex-start;justify-content:center;padding:24px;overflow:auto;z-index:50}
.modal[hidden]{display:none}
.sheet{background:#fff;border-radius:14px;width:100%;max-width:780px;box-shadow:0 24px 60px rgba(0,0,0,.22)}
.sheet header{background:#fff;color:#1f2d26;padding:16px 20px;border-bottom:1px solid #eef2ef;margin:0}
.sheet header h2{margin:0;font-size:16px}
.sheet header .x{margin-left:auto;background:none;border:0;font-size:20px;color:#8a9a91;cursor:pointer;padding:0 4px}
.form{padding:16px 20px}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.grid.three{grid-template-columns:repeat(3,1fr)}
.field{display:flex;flex-direction:column;gap:5px}
.field label{font-size:12px;color:#5c6f65}
.field.wide{grid-column:1/-1}
.field input,.field select,.field textarea{width:100%}
.field textarea{min-height:64px;resize:vertical;line-height:1.5}
.sect{margin:16px 0 8px;font-size:13px;font-weight:600;color:#3d5147;display:flex;align-items:center;gap:8px}
.sect .line{flex:1;height:1px;background:#eef2ef}
.sess{width:100%;font-size:13px}
.sess th{background:#f7faf8;font-size:12px;padding:6px 8px}
.sess td{padding:6px 8px}
.sess input{width:100%;padding:5px 8px}
.sheet footer{padding:12px 20px;border-top:1px solid #eef2ef;display:flex;gap:10px;justify-content:flex-end;background:#fcfdfc;border-radius:0 0 14px 14px}
.hint{font-size:12px;color:#8a9a91;line-height:1.6}
.toast{position:fixed;right:24px;bottom:24px;background:#12271d;color:#eafff5;padding:11px 18px;border-radius:10px;font-size:13px;opacity:0;transform:translateY(8px);transition:.2s;z-index:80}
.toast.show{opacity:1;transform:none}
.toast.err{background:#7c2318}
.catrow{display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid #eef2ef}
.catrow .key{width:130px;color:#8a9a91;font-size:12px;font-family:ui-monospace,monospace}
.catrow input{width:180px}
</style>
</head>
<body>
<header>
  <div>
    <h1>亮点旅行 · 运营工作台</h1>
    <div class="sub" id="sub">线路上新 · 团期余位 · 订单</div>
  </div>
  <nav>
    <a data-tab="orders" class="active">订单</a>
    <a data-tab="routes">路线</a>
    <a data-tab="cats">首页分类</a>
    <a data-tab="config">展示文案</a>
  </nav>
</header>

<main>
  <section id="sec-orders">
    <div class="toolbar">
      <select id="o-status">
        <option value="">全部状态</option>
        <option value="pending">待付款</option>
        <option value="paid">待出行</option>
        <option value="completed">已完成</option>
        <option value="cancelled">已关闭</option>
        <option value="refunded">已退款</option>
      </select>
      <button onclick="loadOrders()">刷新</button>
      <div class="spacer"></div>
      <a href="/admin/orders.csv"><button>导出 CSV</button></a>
    </div>
    <div id="orders-wrap"></div>
  </section>

  <section id="sec-routes" hidden>
    <div class="toolbar">
      <input id="q-route" placeholder="搜索路线名称 / 分类" style="width:240px" oninput="renderRoutes()">
      <select id="q-cat" onchange="renderRoutes()"><option value="">全部分类</option></select>
      <div class="spacer"></div>
      <button class="primary" onclick="openEditor(null)">+ 新建路线</button>
    </div>
    <div id="routes-wrap"></div>
    <p class="hint">改动会立即写入服务器 <code>data/routes.json</code>（自动备份最近 50 份），小程序下次打开即生效。</p>
  </section>

  <section id="sec-config" hidden>
    <div class="toolbar">
      <div class="hint">小程序展示文案（栏目名、快捷入口、详情页标签、筛选项）。保存后小程序下次打开即生效，无需发版。</div>
    </div>
    <div style="background:#fff;border-radius:12px;padding:16px 18px;max-width:860px">
      <textarea id="cfg-json" spellcheck="false" style="width:100%;min-height:420px;font-family:ui-monospace,monospace;font-size:12px;line-height:1.6;padding:12px;border:1px solid #e3ece6;border-radius:8px"></textarea>
      <div style="margin-top:12px;display:flex;gap:10px;align-items:center">
        <button class="primary" onclick="saveConfig()">保存文案</button>
        <button onclick="loadConfig()">重新读取</button>
        <span class="hint">JSON 格式；字段说明见下方对照表</span>
      </div>
      <div class="hint" style="margin-top:14px;line-height:2">
        常用字段：<code>homeSectionTitle</code> 首页栏目标题 ·
        <code>homeMoreText</code> 更多链接文案 ·
        <code>homeBottomTitle</code> 列表末尾提示 ·
        <code>marketChips</code> 快捷入口（action: weekend/toast/board） ·
        <code>homeCards</code> 两张功能卡（action: board/calendar） ·
        <code>detailTabs</code> 详情页标签 ·
        <code>filterChips</code> 各分类筛选项 ·
        <code>trustBadges</code> 信任标签 ·
        <code>promiseTitle</code>/<code>promises</code> 报名无忧 ·
        <code>bannerRouteIds</code> 轮播指定路线 id · <code>servicePhone</code> 客服电话 ·
        <code>detailMode</code> 详情打开方式（<code>native</code> 原生详情页 / <code>web</code> 网页版 /r/{id}）
      </div>
    </div>
  </section>

  <section id="sec-cats" hidden>
    <div class="toolbar">
      <div class="hint">首页分类入口（顺序即展示顺序）。改完点保存，前端读取 <code>/api/categories</code> 后同步。</div>
    </div>
    <div style="background:#fff;border-radius:12px;padding:8px 18px 18px;max-width:640px">
      <div id="cats-wrap"></div>
      <div style="margin-top:14px"><button class="primary" onclick="saveCats()">保存分类</button></div>
    </div>
  </section>
</main>

<div class="modal" id="modal" hidden>
  <div class="sheet">
    <header><h2 id="m-title">新建路线</h2><button class="x" onclick="closeEditor()">×</button></header>
    <div class="form" id="m-body"></div>
    <footer>
      <button onclick="closeEditor()">取消</button>
      <button class="primary" onclick="saveRoute()">保存并生效</button>
    </footer>
  </div>
</div>

<div class="toast" id="toast"></div>

<script>
const LEVELS = ['体验','标准','轻奢','亲子','高端'];
let state = {routes:[], cats:[], orders:[], editing:null};

const $ = s => document.querySelector(s);
const esc = s => String(s==null?'':s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

async function api(path, opt){
  opt = opt || {};
  const res = await fetch(path, Object.assign({credentials:'same-origin'}, opt, {
    headers: Object.assign({'Content-Type':'application/json'}, opt.headers||{})
  }));
  if(!res.ok){
    let msg = 'HTTP ' + res.status;
    try { const d = await res.json(); if(d && d.detail) msg = typeof d.detail === 'string' ? d.detail : JSON.stringify(d.detail); } catch(e){}
    throw new Error(msg);
  }
  if(res.status === 204) return null;
  return res.json();
}

function toast(msg, isErr){
  const t = $('#toast');
  t.textContent = msg;
  t.className = 'toast show' + (isErr ? ' err' : '');
  clearTimeout(t._h);
  t._h = setTimeout(()=>{ t.className = 'toast'; }, 2600);
}

function money(n){ return '¥' + Number(n||0).toLocaleString('zh-CN'); }
function catName(key){ const c = state.cats.find(x=>x.key===key); return c ? c.name : '未分类'; }

/* ---------- tabs ---------- */
document.querySelectorAll('nav a').forEach(a=>{
  a.onclick = ()=>{
    document.querySelectorAll('nav a').forEach(x=>x.classList.remove('active'));
    a.classList.add('active');
    ['orders','routes','cats','config'].forEach(k=>{ $('#sec-'+k).hidden = (k !== a.dataset.tab); });
    if(a.dataset.tab === 'routes') loadRoutes();
    if(a.dataset.tab === 'cats') renderCats();
    if(a.dataset.tab === 'config') loadConfig();
    if(a.dataset.tab === 'orders') loadOrders();
  };
});

/* ---------- orders ---------- */
async function loadOrders(){
  const st = $('#o-status').value;
  try{
    const rows = await api('/admin/api/orders?status=' + encodeURIComponent(st));
    state.orders = rows;
    if(!rows.length){ $('#orders-wrap').innerHTML = '<div class="empty">暂无订单</div>'; return; }
    const body = rows.map(r=>(
      '<tr><td>'+esc(r.id)+'</td><td><span class="pill '+(r.status==='paid'?'':'grey')+'">'+esc(r.statusText)+'</span></td>'
      +'<td>'+esc(r.routeName)+'</td><td>'+esc(r.session)+'</td><td class="num">'+r.people+'</td>'
      +'<td class="num">'+money(r.total)+'</td><td>'+esc(r.name)+'<br><span class="hint">'+esc(r.phone)+'</span></td>'
      +'<td>'+esc(r.createdAt)+'</td><td>'+esc(r.paidAt)+'</td></tr>'
    )).join('');
    $('#orders-wrap').innerHTML = '<table><thead><tr><th>订单号</th><th>状态</th><th>路线</th><th>团期</th>'
      + '<th>人数</th><th>金额</th><th>出行人</th><th>下单时间</th><th>支付时间</th></tr></thead><tbody>'
      + body + '</tbody></table>';
    $('#sub').textContent = '共 ' + rows.length + ' 条订单 · 最近 500 条';
  }catch(e){ toast('订单加载失败：' + e.message, true); }
}
$('#o-status').onchange = loadOrders;

/* ---------- routes ---------- */
async function loadRoutes(){
  try{
    const [routes, cats] = await Promise.all([api('/admin/api/routes'), api('/admin/api/categories')]);
    state.routes = routes; state.cats = cats;
    const sel = $('#q-cat');
    sel.innerHTML = '<option value="">全部分类</option>' + cats.map(c=>'<option value="'+esc(c.key)+'">'+esc(c.name)+'</option>').join('');
    renderRoutes();
  }catch(e){ toast('路线加载失败：' + e.message, true); }
}

function renderRoutes(){
  const q = ($('#q-route').value || '').trim().toLowerCase();
  const cat = $('#q-cat').value;
  let rows = state.routes.slice();
  if(cat) rows = rows.filter(r=>r.category === cat);
  if(q) rows = rows.filter(r=>((r.name||'') + ' ' + catName(r.category)).toLowerCase().includes(q));
  if(!rows.length){ $('#routes-wrap').innerHTML = '<div class="empty">没有匹配的路线</div>'; return; }
  const html = rows.map(r=>{
    const on = r.published !== false;
    const sess = (r.sessions||[]).map(s=>esc(s.date + ' ' + (s.week||'')) + '·余' + esc(s.left)).join('<br>');
    return '<tr class="'+(on?'':'off')+'">'
      + '<td class="num">'+esc(r.sort||0)+'</td>'
      + '<td>'+(on?'<span class="pill">已上架</span>':'<span class="pill grey">已下架</span>')+'</td>'
      + '<td>'+(r.image?'<img class="thumb" src="'+esc(r.image)+'" alt="">':'<div class="thumb"></div>')+'</td>'
      + '<td><b>'+esc(r.name)+'</b><br><span class="hint">ID '+esc(r.id)+(r.duration?' · '+esc(r.duration):'')+(r.departCity?' · '+esc(r.departCity)+'出发':'')+'</span></td>'
      + '<td><span class="pill amber">'+esc(catName(r.category))+'</span></td>'
      + '<td>'+esc(r.level||'-')+'</td>'
      + '<td class="num">'+money(r.price)+'</td>'
      + '<td class="num">'+(r.childPrice?money(r.childPrice):'—')+'</td>'
      + '<td class="hint">'+(sess||'未排期')+'</td>'
      + '<td style="white-space:nowrap">'
      +   '<button class="mini" onclick="openEditor('+r.id+')">编辑</button> '
      +   '<button class="mini" onclick="togglePub('+r.id+','+(!on)+')">'+(on?'下架':'上架')+'</button> '
      +   '<button class="mini" onclick="dupRoute('+r.id+')">复制</button> '
      +   '<button class="mini danger" onclick="delRoute('+r.id+')">删除</button>'
      + '</td></tr>';
  }).join('');
  $('#routes-wrap').innerHTML = '<table><thead><tr><th>排序</th><th>状态</th><th>封面</th><th>路线</th>'
    + '<th>分类</th><th>等级</th><th>成人价</th><th>儿童价</th><th>团期余位</th><th>操作</th></tr></thead><tbody>'
    + html + '</tbody></table>';
  $('#sub').textContent = '共 ' + state.routes.length + ' 条路线 · 上架 ' + state.routes.filter(r=>r.published!==false).length + ' 条';
}

function sessionRow(s){
  s = s || {date:'', week:'', left:99};
  return '<tr>'
    + '<td><input class="s-date" value="'+esc(s.date)+'" placeholder="12.20"></td>'
    + '<td><input class="s-week" value="'+esc(s.week)+'" placeholder="周六"></td>'
    + '<td><input class="s-left" type="number" min="0" value="'+esc(s.left)+'"></td>'
    + '<td style="width:52px"><button class="mini danger" onclick="this.closest(\\'tr\\').remove()">删</button></td></tr>';
}

function itinRow(it){
  it = it || {day:'', title:'', detail:''};
  return '<tr>'
    + '<td style="width:70px"><input class="i-day" value="'+esc(it.day)+'" placeholder="D1"></td>'
    + '<td style="width:150px"><input class="i-title" value="'+esc(it.title)+'" placeholder="上海—南宁"></td>'
    + '<td><input class="i-detail" value="'+esc(it.detail)+'" placeholder="行程要点"></td>'
    + '<td style="width:52px"><button class="mini danger" onclick="this.closest(\\'tr\\').remove()">删</button></td></tr>';
}

function openEditor(id){
  const r = id ? state.routes.find(x=>x.id === id) : null;
  state.editing = r ? JSON.parse(JSON.stringify(r)) : {
    name:'', subtitle:'', image:'', level:'标准', category:(state.cats[0]||{}).key||'',
    price:0, childPrice:0, departCity:'', duration:'', sort:(state.routes.length+1)*10,
    published:true, sessions:[], includes:[], excludes:[], notes:'', itinerary:[],
    sellPoints:[], highlights:[], story:'', tags:[], groupSize:'', ageLimit:'',
    ageRange:'', difficulty:null, stats:'', province:'', visa:''
  };
  const e = state.editing;
  $('#m-title').textContent = r ? ('编辑路线 · ID ' + r.id) : '新建路线';
  $('#m-body').innerHTML =
      '<div class="grid">'
    +   '<div class="field wide"><label>路线名称 *</label><input id="f-name" value="'+esc(e.name)+'" placeholder="如：两国一瀑，一湾海豚｜桂西南・边关海韵 6 天 5 晚"></div>'
    +   '<div class="field wide"><label>一句话卖点</label><input id="f-subtitle" value="'+esc(e.subtitle||'')+'" placeholder="如：德天瀑布 + 中越边关 + 三娘湾白海豚"></div>'
    +   '<div class="field"><label>首页分类 *</label><select id="f-cat">'
    +     state.cats.map(c=>'<option value="'+esc(c.key)+'"'+(c.key===e.category?' selected':'')+'>'+esc(c.name)+'</option>').join('')
    +   '</select></div>'
    +   '<div class="field"><label>等级标签</label><select id="f-level">'
    +     LEVELS.map(l=>'<option'+(l===e.level?' selected':'')+'>'+l+'</option>').join('')
    +   '</select></div>'
    +   '<div class="field"><label>成人价（元）*</label><input id="f-price" type="number" min="0" value="'+esc(e.price)+'"></div>'
    +   '<div class="field"><label>儿童价（元，0 表示不占床/无）</label><input id="f-child" type="number" min="0" value="'+esc(e.childPrice||0)+'"></div>'
    +   '<div class="field"><label>出发城市</label><input id="f-city" value="'+esc(e.departCity||'')+'" placeholder="上海"></div>'
    +   '<div class="field"><label>行程天数</label><input id="f-duration" value="'+esc(e.duration||'')+'" placeholder="6天5晚"></div>'
    +   '<div class="field"><label>排序（越小越前）</label><input id="f-sort" type="number" min="0" value="'+esc(e.sort||0)+'"></div>'
    +   '<div class="field"><label>详情打开方式</label><select id="f-detailmode">'
    +     [['','跟随全站设置'],['native','小程序原生详情页'],['web','网页版 /r/{id}']].map(function(o){
            return '<option value="'+o[0]+'"'+((e.detailMode||'')===o[0]?' selected':'')+'>'+o[1]+'</option>';
          }).join('')
    +   '</select></div>'
    +   '<div class="field"><label>上架状态</label><label class="hint" style="display:flex;gap:8px;align-items:center;height:34px"><input id="f-published" type="checkbox" style="width:auto"'+(e.published!==false?' checked':'')+'> 立即可在小程序看到</label></div>'
    +   '<div class="field wide"><label>封面图（可直接上传，或粘贴 OSS 地址）</label>'
    +     '<input id="f-image" value="'+esc(e.image||'')+'" placeholder="https://...oss-cn-hangzhou.aliyuncs.com/routes/x.jpg">'
    +     '<input type="file" id="f-image-file" accept="image/*" style="margin-top:8px" onchange="uploadCover(this)">'
    +     '<span class="hint" id="f-image-tip"></span></div>'
    + '</div>'
    + '<div class="sect">团期与余位 <span class="line"></span><button class="mini" onclick="addSession()">+ 添加团期</button></div>'
    + '<table class="sess" id="sess-table"><thead><tr><th>日期</th><th>星期</th><th>余位</th><th></th></tr></thead><tbody>'
    + (e.sessions||[]).map(sessionRow).join('') + '</tbody></table>'
    + '<div class="sect">费用包含 <span class="line"></span></div>'
    + '<div class="field"><textarea id="f-includes" placeholder="每行一条">'+esc((e.includes||[]).join('\\n'))+'</textarea></div>'
    + '<div class="sect">费用不含 <span class="line"></span></div>'
    + '<div class="field"><textarea id="f-excludes" placeholder="每行一条">'+esc((e.excludes||[]).join('\\n'))+'</textarea></div>'
    + '<div class="sect">每日行程 <span class="line"></span><button class="mini" onclick="addItin()">+ 添加一天</button></div>'
    + '<table class="sess" id="itin-table"><thead><tr><th>天</th><th>标题</th><th>要点</th><th></th></tr></thead><tbody>'
    + (e.itinerary||[]).map(itinRow).join('') + '</tbody></table>'
    + '<div class="sect">详情页文案（不填则小程序自动隐藏对应区块）<span class="line"></span></div>'
    + '<div class="grid">'
    +   '<div class="field"><label>每期人数</label><input id="f-group" value="'+esc(e.groupSize||'')+'" placeholder="10-20人小团"></div>'
    +   '<div class="field"><label>年龄限制</label><input id="f-age" value="'+esc(e.ageLimit||'')+'" placeholder="6-65岁"></div>'
    +   '<div class="field"><label>适合年龄（亲子）</label><input id="f-agerange" value="'+esc(e.ageRange||'')+'" placeholder="4-12岁"></div>'
    +   '<div class="field"><label>徒步难度（0-5 星）</label><input id="f-difficulty" type="number" min="0" max="5" value="'+esc(e.difficulty==null?'':e.difficulty)+'"></div>'
    +   '<div class="field"><label>里程/爬升</label><input id="f-stats" value="'+esc(e.stats||'')+'" placeholder="12km · 爬升 600m"></div>'
    +   '<div class="field"><label>省份（国内筛选用）</label><input id="f-province" value="'+esc(e.province||'')+'" placeholder="云南"></div>'
    +   '<div class="field"><label>签证（国际线用）</label><input id="f-visa" value="'+esc(e.visa||'')+'" placeholder="免签 / 落地签"></div>'
    +   '<div class="field"><label>标签（每行一条）</label><textarea id="f-tags">'+esc((e.tags||[]).join('\\n'))+'</textarea></div>'
    + '</div>'
    + '<div class="sect">卖点与亮点（每行一条）<span class="line"></span></div>'
    + '<div class="grid">'
    +   '<div class="field"><label>一句话卖点（卡片上展示）</label><textarea id="f-sellpoints">'+esc((e.sellPoints||[]).join('\\n'))+'</textarea></div>'
    +   '<div class="field"><label>亮点（详情页“亮点”标签）</label><textarea id="f-highlights">'+esc((e.highlights||[]).join('\\n'))+'</textarea></div>'
    + '</div>'
    + '<div class="field"><label>领队说（详情页文案）</label><textarea id="f-story" style="min-height:84px">'+esc(e.story||'')+'</textarea></div>'
    + '<div class="sect">成团 / 取消规则与备注 <span class="line"></span></div>'
    + '<div class="field"><textarea id="f-notes" style="min-height:84px">'+esc(e.notes||'')+'</textarea></div>';
  $('#modal').hidden = false;
  document.body.style.overflow = 'hidden';
}

function addSession(){ $('#sess-table tbody').insertAdjacentHTML('beforeend', sessionRow(null)); }
function addItin(){ $('#itin-table tbody').insertAdjacentHTML('beforeend', itinRow(null)); }

function closeEditor(){
  $('#modal').hidden = true;
  document.body.style.overflow = '';
  state.editing = null;
}

function collect(){
  const sessions = [...document.querySelectorAll('#sess-table tbody tr')].map(tr=>({
    date: tr.querySelector('.s-date').value.trim(),
    week: tr.querySelector('.s-week').value.trim(),
    left: parseInt(tr.querySelector('.s-left').value || '0', 10)
  })).filter(s=>s.date);
  const itinerary = [...document.querySelectorAll('#itin-table tbody tr')].map(tr=>({
    day: tr.querySelector('.i-day').value.trim(),
    title: tr.querySelector('.i-title').value.trim(),
    detail: tr.querySelector('.i-detail').value.trim()
  })).filter(x=>x.day || x.title);
  const lines = sel => $('#'+sel).value.split('\\n').map(s=>s.trim()).filter(Boolean);
  return {
    name: $('#f-name').value.trim(),
    subtitle: $('#f-subtitle').value.trim(),
    image: $('#f-image').value.trim(),
    level: $('#f-level').value,
    category: $('#f-cat').value,
    price: parseInt($('#f-price').value || '0', 10),
    childPrice: parseInt($('#f-child').value || '0', 10),
    departCity: $('#f-city').value.trim(),
    duration: $('#f-duration').value.trim(),
    sort: parseInt($('#f-sort').value || '0', 10),
    published: $('#f-published').checked,
    detailMode: $('#f-detailmode').value,
    sessions: sessions,
    includes: lines('f-includes'),
    excludes: lines('f-excludes'),
    notes: $('#f-notes').value.trim(),
    itinerary: itinerary,
    sellPoints: lines('f-sellpoints'),
    highlights: lines('f-highlights'),
    tags: lines('f-tags'),
    story: $('#f-story').value.trim(),
    groupSize: $('#f-group').value.trim(),
    ageLimit: $('#f-age').value.trim(),
    ageRange: $('#f-agerange').value.trim(),
    difficulty: $('#f-difficulty').value === '' ? null : parseInt($('#f-difficulty').value, 10),
    stats: $('#f-stats').value.trim(),
    province: $('#f-province').value.trim(),
    visa: $('#f-visa').value.trim()
  };
}

async function uploadCover(input){
  const file = input.files && input.files[0];
  if(!file) return;
  const tip = $('#f-image-tip');
  const ext = (file.name.split('.').pop()||'jpg').toLowerCase();
  tip.textContent = '上传中…';
  try{
    const p = await api('/admin/api/upload/policy', {method:'POST', body: JSON.stringify({ext})});
    const form = new FormData();
    form.append('key', p.key);
    form.append('policy', p.policy);
    form.append('OSSAccessKeyId', p.accessId);
    form.append('signature', p.signature);
    form.append('success_action_status', '200');
    form.append('file', file);
    const res = await fetch(p.host, {method:'POST', body: form});
    if(!res.ok) throw new Error('OSS 返回 ' + res.status);
    const url = p.host.replace(/\/+$/, '') + '/' + p.key;
    $('#f-image').value = url;
    tip.textContent = '已上传，保存后生效';
  }catch(err){
    tip.textContent = '上传失败：' + err.message;
  }finally{
    input.value = '';
  }
}

async function saveRoute(){
  const data = collect();
  if(!data.name){ toast('请填写路线名称', true); return; }
  if(!data.sessions.length){ toast('至少需要一个团期', true); return; }
  const id = state.editing && state.editing.id;
  try{
    if(id){ await api('/admin/api/routes/' + id, {method:'PUT', body: JSON.stringify(data)}); }
    else { await api('/admin/api/routes', {method:'POST', body: JSON.stringify(data)}); }
    closeEditor();
    await loadRoutes();
    toast(id ? '已保存，前端立即生效' : '新路线已创建并上架');
  }catch(e){ toast('保存失败：' + e.message, true); }
}

async function togglePub(id, next){
  try{
    await api('/admin/api/routes/' + id + '/publish', {method:'POST', body: JSON.stringify({published: next})});
    await loadRoutes();
    toast(next ? '已上架' : '已下架');
  }catch(e){ toast('操作失败：' + e.message, true); }
}

async function dupRoute(id){
  try{
    await api('/admin/api/routes/' + id + '/duplicate', {method:'POST'});
    await loadRoutes();
    toast('已复制为草稿（默认下架）');
  }catch(e){ toast('复制失败：' + e.message, true); }
}

async function delRoute(id){
  const r = state.routes.find(x=>x.id === id);
  if(!confirm('确认删除「' + (r ? r.name : id) + '」？此操作不可撤销（已有订单的路线会被拒绝删除）。')) return;
  try{
    await api('/admin/api/routes/' + id, {method:'DELETE'});
    await loadRoutes();
    toast('已删除');
  }catch(e){ toast('删除失败：' + e.message, true); }
}

/* ---------- categories ---------- */
function renderCats(){
  $('#cats-wrap').innerHTML = state.cats.map((c,i)=>(
    '<div class="catrow"><span class="pill">' + (i+1) + '</span>'
    + '<input class="cat-name" data-key="'+esc(c.key)+'" value="'+esc(c.name)+'">'
    + '<span class="key">key: ' + esc(c.key) + '</span></div>'
  )).join('');
}

async function saveCats(){
  const list = [...document.querySelectorAll('.cat-name')].map(inp=>({key: inp.dataset.key, name: inp.value.trim()}));
  if(list.some(x=>!x.name)){ toast('分类名称不能为空', true); return; }
  try{
    state.cats = await api('/admin/api/categories', {method:'PUT', body: JSON.stringify(list)});
    renderCats(); toast('分类已保存');
  }catch(e){ toast('保存失败：' + e.message, true); }
}

/* ---------- config ---------- */
async function loadConfig(){
  try{
    const cfg = await api('/admin/api/config');
    $('#cfg-json').value = JSON.stringify(cfg, null, 2);
  }catch(e){ toast('读取失败：' + e.message, true); }
}

async function saveConfig(){
  let cfg;
  try{ cfg = JSON.parse($('#cfg-json').value); }
  catch(e){ toast('JSON 格式有误：' + e.message, true); return; }
  try{
    const saved = await api('/admin/api/config', {method:'PUT', body: JSON.stringify(cfg)});
    $('#cfg-json').value = JSON.stringify(saved, null, 2);
    toast('文案已保存，小程序下次打开生效');
  }catch(e){ toast('保存失败：' + e.message, true); }
}

/* ---------- boot ---------- */
loadOrders();
loadRoutes();
</script>
</body>
</html>
"""
