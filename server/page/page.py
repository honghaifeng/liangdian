#!/usr/bin/env python3
"""路线详情页（服务端渲染）——按 54traveler C7021 手机端版面复刻。
只读 SQLite，监听 127.0.0.1:8790，由 nginx 的 /r/ 反代。"""
import json
import re
import sqlite3
import sys
import time
from html import escape
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs

DB = "/opt/liangdian-api/var/app.db"

CSS = """
*{margin:0;padding:0;box-sizing:border-box;-webkit-tap-highlight-color:transparent}
:root{--ink:#1d2129;--ink2:#4e5969;--sub:#86909c;--line:#e5e6eb;--red:#e60012;--bg:#f2f3f5}
html,body{overflow-x:hidden;background:#e9ebee}
body{font-family:"PingFang SC",-apple-system,BlinkMacSystemFont,sans-serif;color:var(--ink);-webkit-font-smoothing:antialiased}
.frame{width:100%;max-width:420px;margin:0 auto;background:#fff;min-height:100vh;position:relative}
.nav{position:sticky;top:0;z-index:40;height:44px;display:flex;align-items:center;padding:0 12px;background:#fff;border-bottom:1px solid #f2f3f5}
.nav .back{font-size:18px;width:24px}
.nav .t{flex:1;text-align:center;font-size:15.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 4px}
.nav .cap{width:74px;height:28px;border:1px solid #e5e6eb;border-radius:14px;display:flex;align-items:center;justify-content:space-around;font-size:13px;color:#333}
.hero{position:relative;width:100%;aspect-ratio:390/470;overflow:hidden}
.hero img{width:100%;height:100%;object-fit:cover;display:block}
.hero .dots{position:absolute;left:0;right:0;bottom:10px;display:flex;justify-content:center;gap:6px}
.hero .dots i{width:6px;height:6px;border-radius:50%;background:rgba(255,255,255,.55)}
.hero .dots i.on{background:#fff;width:14px;border-radius:3px}
.hero .all{position:absolute;right:10px;bottom:28px;z-index:2;background:rgba(0,0,0,.45);color:#fff;font-size:11px;padding:4px 8px;border-radius:10px;cursor:pointer}
.viewer{position:fixed;inset:0;z-index:120;background:#111;overflow:auto;padding:48px 0 24px}
.viewer img{display:block;width:100%;margin-bottom:8px}
.viewer .close{position:fixed;top:12px;right:14px;z-index:121;color:#fff;font-size:28px;line-height:1;padding:4px 8px}
.viewer .count{position:fixed;top:18px;left:16px;z-index:121;color:#fff;font-size:13px}
.head{padding:16px 16px 0}
.head h1{font-size:19px;font-weight:600;line-height:1.5;letter-spacing:-.01em}
.head h1 em{font-style:normal;display:block;font-size:13px;font-weight:400;color:var(--ink2);margin-top:4px}
.head .abbr{font-size:14px;color:var(--ink2);line-height:1.7;margin-top:6px}
.tags{display:flex;flex-wrap:wrap;gap:5px;margin-top:10px}
.tags span{display:inline-block;padding:4px 8px;font-size:12px;color:var(--ink2);background:var(--bg);border-radius:4px}
.level{display:flex;align-items:center;gap:4px;font-size:14px;color:var(--sub);margin-top:10px}
.level b{font-weight:400;color:var(--ink2)}
.rule{width:100%;height:0;margin:16px 0;border-top:1px solid var(--line)}
.meta{padding:0 16px}
.meta .row{display:flex;gap:8px;font-size:14px;color:var(--ink2);line-height:1.9;align-items:flex-start}
.meta .row .k{color:var(--sub);flex:none}
.meta .row .v{flex:1}
.meta .row .v b{font-weight:500;color:var(--ink)}
.meta .stops{margin-top:8px;font-size:14px;color:var(--ink2);line-height:1.9}
.meta .stops .k{color:var(--sub);margin-right:4px}
.guar{margin:14px 16px 0;padding:11px 12px;background:#fbfbfc;border-radius:6px;display:flex;align-items:center;gap:10px;font-size:13px;color:var(--ink2)}
.guar b{font-size:13px;color:var(--ink);font-weight:600;flex:none}
.guar .i{display:flex;gap:10px;flex:1;overflow:hidden;white-space:nowrap}
.guar .i span:before{content:"·";color:var(--red);margin-right:2px}
.guar .arrow{color:var(--sub);font-size:12px}
.period{padding:18px 16px 20px}
.period .hd{font-size:15px;font-weight:600}
.period .hd small{font-size:11px;color:var(--sub);font-weight:400;margin-left:6px}
.months{display:flex;gap:8px;margin:12px 0 10px;overflow-x:auto}
.months b{flex:none;font-size:12px;font-weight:400;color:var(--sub);padding:5px 10px;border:1px solid var(--line);border-radius:3px}
.months b.on{color:var(--red);border-color:var(--red);font-weight:500}
.dates{display:flex;gap:8px;overflow-x:auto;padding-bottom:4px}
.dates .d{flex:none;width:78px;border:1px solid var(--line);border-radius:4px;padding:8px 0;text-align:center}
.dates .d .w{font-size:10px;color:var(--sub);line-height:1.4}
.dates .d .n{font-size:13px;font-weight:600;line-height:1.6;margin-top:2px}
.dates .d .p{font-size:10px;color:var(--sub);line-height:1.5}
.dates .d .s{font-size:10px;color:var(--red);line-height:1.6}
.dates .d.on{border-color:var(--red);background:#fff5f5}
.dates .d.dis{opacity:.45}
.months b,.dates .d,.guar,.bar .l,.nav .back{cursor:pointer}
.team{margin-top:14px;padding:10px 12px;border:1px solid var(--line);border-radius:4px;font-size:13px;color:var(--ink2);display:flex;justify-content:space-between}
.team b{font-weight:500;color:var(--ink)}
.range{margin-top:12px;font-size:13px;color:var(--ink2);line-height:1.8}
.range .cut{font-size:11px;color:var(--sub)}
.buy{margin-top:12px;display:flex;align-items:center;gap:10px}
.buy .pr{flex:1;font-size:13px;color:var(--sub)}
.buy .pr b{font-size:24px;color:var(--ink);font-weight:600;margin-right:2px}
.buy button{background:var(--red);color:#fff;border:0;border-radius:4px;font-size:15px;padding:11px 26px;font-weight:500}
.tabs{position:sticky;top:44px;z-index:30;display:flex;background:#fff;border-bottom:1px solid var(--line);padding:0 8px}
body.mini .nav{display:none}
body.mini .tabs{top:0}
#hl,#it,#fee,#nt{scroll-margin-top:90px}
body.mini #hl,body.mini #it,body.mini #fee,body.mini #nt{scroll-margin-top:48px}
.tabs a{flex:none;padding:10px 14px;font-size:14px;font-weight:500;color:var(--ink2);text-decoration:none;position:relative}
.tabs a.on{color:var(--red)}
.tabs a.on:after{content:"";position:absolute;left:14px;right:14px;bottom:0;height:2px;background:var(--red);border-radius:2px}
.cover{width:100%;display:block}
.sec{padding:18px 16px 0}
.sec p{font-size:14px;color:var(--ink2);line-height:1.95;margin-bottom:10px;text-align:justify}
.sec p.first{font-size:15px;color:var(--ink);line-height:1.9}
h2.h{font-size:15.5px;font-weight:600;color:var(--ink);margin:26px 0 12px;padding-left:10px;position:relative;line-height:1.5}
h2.h:before{content:"";position:absolute;left:0;top:4px;bottom:4px;width:4px;background:var(--red);border-radius:2px}
h2.h small{display:block;font-size:11px;color:var(--sub);font-weight:400;margin-top:3px}
.moment{padding:12px 16px;background:#fbfbfc;border-radius:6px;margin-bottom:10px}
.moment .t{font-size:14px;font-weight:600;color:var(--ink);margin-bottom:4px}
.moment .x{font-size:13.5px;color:var(--ink2);line-height:1.9}
ul.b{list-style:none;padding:0 16px}
ul.b li{position:relative;padding:7px 0 7px 14px;font-size:14px;color:var(--ink2);line-height:1.85}
ul.b li:before{content:"•";position:absolute;left:0;top:7px;color:var(--red)}
.design{padding:0 16px;margin-top:20px}
.design .n{font-size:13px;color:var(--red);font-weight:600;letter-spacing:.06em}
.design h3{font-size:15px;font-weight:600;line-height:1.6;margin:4px 0 8px}
.design p{font-size:14px;color:var(--ink2);line-height:1.95;text-align:justify}
.design .imgs{display:grid;gap:4px;margin:10px 0 4px}
.design .imgs.g3{grid-template-columns:repeat(3,1fr)}
.design .imgs.g2{grid-template-columns:1fr 1fr}
.design .imgs.g1{grid-template-columns:1fr}
.design .imgs img{width:100%;display:block;aspect-ratio:3/4;object-fit:cover;border-radius:3px}
.design .imgs.g2 img,.design .imgs.g1 img{aspect-ratio:3/2}
.day{padding:14px 16px 0}
.day .top{display:flex;align-items:baseline;gap:8px}
.day .badge{flex:none;width:26px;height:26px;border-radius:50%;background:#fff5f5;color:var(--red);font-size:12px;font-weight:600;display:flex;align-items:center;justify-content:center}
.day h4{font-size:15px;font-weight:600;line-height:1.5;flex:1}
.day .dt{font-size:11px;color:var(--sub);margin:2px 0 8px 34px}
.day img{width:100%;border-radius:4px;display:block;margin-bottom:8px}
.day .txt{font-size:13.5px;color:var(--ink2);line-height:1.9;text-align:justify}
.fee{padding:0 16px}
.fee h3{font-size:15px;font-weight:600;margin:22px 0 10px;padding-left:10px;position:relative}
.fee h3:before{content:"";position:absolute;left:0;top:3px;bottom:3px;width:4px;background:var(--red);border-radius:2px}
.fee .it{margin-bottom:12px}
.fee .it b{display:block;font-size:13px;color:var(--ink);font-weight:500;margin-bottom:2px}
.fee .it p{font-size:13.5px;color:var(--ink2);line-height:1.9;text-align:justify}
.tbl{border:1px solid var(--line);border-radius:4px;overflow:hidden;margin:10px 0 4px}
.tbl .r{display:flex;font-size:13px;border-bottom:1px solid var(--line)}
.tbl .r:last-child{border-bottom:0}
.tbl .r div{padding:9px 10px}
.tbl .r div:first-child{width:52%;color:var(--ink2);background:#fafbfc}
.tbl .r div:last-child{flex:1;color:var(--ink)}
.nlist{padding:0 16px}
.nlist h3{font-size:15px;font-weight:600;margin:18px 0 10px;padding-left:10px;position:relative}
.nlist h3:before{content:"";position:absolute;left:0;top:3px;bottom:3px;width:4px;background:var(--red);border-radius:2px}
.nlist p{font-size:13.5px;color:var(--ink2);line-height:1.9;text-align:justify}
.credit{padding:20px 16px 96px;font-size:11px;color:#a9adb5;line-height:1.9}
.bar{position:fixed;bottom:0;left:0;right:0;max-width:420px;margin:0 auto;background:rgba(255,255,255,.98);border-top:1px solid var(--line);padding:8px 14px;display:flex;align-items:center;gap:10px}
.bar .l{flex:none;text-align:center;font-size:10px;color:var(--sub);line-height:1.35}
.bar .l i{display:block;font-size:16px;font-style:normal;margin-bottom:1px}
.bar .c{flex:1}
.bar .c b{font-size:21px;color:var(--red);font-weight:600}
.bar .c s{font-size:11px;color:var(--sub);text-decoration:none;margin-left:3px}
.bar .c em{display:block;font-size:10px;color:var(--sub);font-style:normal;margin-top:-2px}
.bar button{flex:none;background:var(--red);color:#fff;border:0;border-radius:4px;font-size:15px;font-weight:500;padding:11px 30px}
"""


APP_JS = r"""
(function () {
  var dataEl = document.getElementById('ld-data');
  var DATA = dataEl ? JSON.parse(dataEl.textContent || '{}') : {};
  var IS_MINI = /miniProgram/i.test(navigator.userAgent);

  // 锚点 tab 跟随滚动
  var links = [].slice.call(document.querySelectorAll('.tabs a'));
  var secs = links.map(function (a) { return document.querySelector(a.getAttribute('href')); });
  addEventListener('scroll', function () {
    var i = 0;
    secs.forEach(function (s, k) { if (s && s.getBoundingClientRect().top < 140) i = k; });
    links.forEach(function (a, k) { a.classList.toggle('on', k === i); });
  }, { passive: true });

  function toast(msg) {
    var t = document.createElement('div');
    t.textContent = msg;
    t.style.cssText = 'position:fixed;left:50%;top:45%;transform:translate(-50%,-50%);background:rgba(0,0,0,.78);color:#fff;font-size:14px;padding:10px 16px;border-radius:8px;z-index:200;max-width:80%;text-align:center';
    document.body.appendChild(t);
    setTimeout(function () { document.body.removeChild(t); }, 2200);
  }

  function post(url, body) {
    return fetch(url, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body || {})
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok) throw new Error(j.detail || ('请求失败 ' + r.status));
        return j;
      });
    });
  }

  // 非微信环境：引导长按识别小程序码，在小程序内完成报名
  function showQrcode() {
    var mask = document.createElement('div');
    mask.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:99;display:flex;align-items:center;justify-content:center;padding:24px';
    mask.innerHTML = '<div style="background:#fff;border-radius:12px;padding:22px 18px;text-align:center;max-width:300px">'
      + '<div style="font-size:16px;font-weight:600;margin-bottom:8px">请在微信中打开</div>'
      + '<div style="font-size:13px;color:#666;line-height:1.7">报名与支付需在微信内完成，长按识别下方小程序码即可</div>'
      + '<img src="/api/wxacode/' + DATA.id + '" style="width:180px;height:180px;margin:14px auto 6px;display:block">'
      + '<button style="margin-top:8px;background:#f2f4f5;border:0;border-radius:6px;padding:8px 18px;font-size:14px">关闭</button></div>';
    mask.firstChild.querySelector('button').onclick = function () { document.body.removeChild(mask); };
    document.body.appendChild(mask);
  }

  // ---------- 报名弹层 ----------
  var sheet = null;
  var state = { session: 0, adults: 1, children: 0, names: {}, phones: {} };

  function sessionLabel(s) {
    return (s.week ? s.week + ' ' : '') + s.date + ((s.left || 0) > 0 ? ' · 余' + s.left : ' · 满');
  }

  function pickSession() {
    for (var i = 0; i < (DATA.sessions || []).length; i++) {
      if ((DATA.sessions[i].left || 0) > 0) return i;
    }
    return 0;
  }

  // ---------- 页面基础交互 ----------
  var selectedSession = pickSession();
  var back = document.querySelector('.nav .back');
  if (back) back.onclick = function () {
    if (history.length > 1) history.back();
    else toast('当前已是第一页');
  };

  var guar = document.querySelector('.guar');
  if (guar) guar.onclick = function () {
    document.querySelector('#nt').scrollIntoView({ behavior: 'smooth' });
  };

  var service = document.querySelector('.bar .l');
  if (service) service.onclick = function () {
    var phone = DATA.servicePhone || '';
    var mask = document.createElement('div');
    mask.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:110;display:flex;align-items:center;justify-content:center;padding:24px';
    mask.innerHTML = '<div style="background:#fff;border-radius:12px;padding:22px;text-align:center;width:280px">'
      + '<div style="font-size:16px;font-weight:600">联系客服</div>'
      + '<div style="font-size:22px;font-weight:600;margin:14px 0 4px">' + phone + '</div>'
      + '<div style="font-size:12px;color:#86909c">服务时间 ' + (DATA.servicePhoneTime || '') + '</div>'
      + '<a href="tel:' + phone + '" style="display:block;background:#e60012;color:#fff;border-radius:6px;padding:10px;margin-top:16px;text-decoration:none">拨打电话</a>'
      + '<button style="margin-top:8px;background:#f2f4f5;border:0;border-radius:6px;padding:8px 18px">关闭</button></div>';
    mask.querySelector('button').onclick = function () { document.body.removeChild(mask); };
    mask.onclick = function (e) { if (e.target === mask) document.body.removeChild(mask); };
    document.body.appendChild(mask);
  };

  // ---------- 图集 ----------
  var gallery = (DATA.gallery || []).length ? DATA.gallery : (DATA.image ? [DATA.image] : []);
  var currentHero = 0;
  var hero = document.querySelector('.hero');
  var heroImg = hero && hero.querySelector('img');
  function showHero(index) {
    if (!gallery.length || !heroImg) return;
    currentHero = (index + gallery.length) % gallery.length;
    heroImg.src = gallery[currentHero];
    hero.querySelectorAll('.dots i').forEach(function (dot, i) {
      dot.classList.toggle('on', i === currentHero);
    });
  }
  function openGallery() {
    if (!gallery.length) return;
    var mask = document.createElement('div');
    mask.className = 'viewer';
    mask.innerHTML = '<span class="count">' + gallery.length + ' 张实拍图</span><span class="close">×</span>'
      + gallery.map(function (url, i) { return '<img src="' + url + '" data-index="' + i + '" alt="">'; }).join('');
    mask.querySelector('.close').onclick = function () {
      document.body.style.overflow = '';
      document.body.removeChild(mask);
    };
    document.body.appendChild(mask);
    document.body.style.overflow = 'hidden';
    var current = mask.querySelector('[data-index="' + currentHero + '"]');
    if (current) current.scrollIntoView();
  }
  if (hero && gallery.length) {
    hero.querySelectorAll('.dots i').forEach(function (dot, i) {
      dot.onclick = function (e) { e.stopPropagation(); showHero(i); };
    });
    var all = hero.querySelector('.all');
    if (all) all.onclick = openGallery;
    heroImg.onclick = openGallery;
    var touchX = 0;
    hero.addEventListener('touchstart', function (e) { touchX = e.touches[0].clientX; }, { passive: true });
    hero.addEventListener('touchend', function (e) {
      var delta = e.changedTouches[0].clientX - touchX;
      if (Math.abs(delta) > 45) showHero(currentHero + (delta < 0 ? 1 : -1));
    }, { passive: true });
    showHero(0);
  }

  // ---------- 月份与团期 ----------
  function selectSession(index) {
    var s = (DATA.sessions || [])[index];
    if (!s || (s.left || 0) <= 0) return;
    selectedSession = index;
    document.querySelectorAll('.dates .d').forEach(function (card) {
      card.classList.toggle('on', Number(card.getAttribute('data-session')) === index);
    });
    var teamLeft = document.querySelector('.team b');
    if (teamLeft) teamLeft.textContent = '余 ' + s.left + ' 名';
    var range = document.querySelector('.range');
    if (range) range.textContent = '已选 ' + (s.week ? s.week + ' ' : '') + s.date;
    if (sheet) {
      state.session = index;
      render();
    }
  }
  function filterMonth(month, chooseFirst) {
    var firstAvailable = -1;
    var selectedVisible = false;
    document.querySelectorAll('.months b').forEach(function (chip) {
      chip.classList.toggle('on', chip.getAttribute('data-month') === month);
    });
    document.querySelectorAll('.dates .d').forEach(function (card) {
      var visible = card.getAttribute('data-month') === month;
      var index = Number(card.getAttribute('data-session'));
      var s = (DATA.sessions || [])[index] || {};
      card.style.display = visible ? '' : 'none';
      if (visible && index === selectedSession) selectedVisible = true;
      if (visible && firstAvailable < 0 && (s.left || 0) > 0) firstAvailable = index;
    });
    if (chooseFirst && !selectedVisible && firstAvailable >= 0) selectSession(firstAvailable);
    var dates = document.querySelector('.dates');
    if (dates) dates.scrollLeft = 0;
  }
  document.querySelectorAll('.months b').forEach(function (chip) {
    chip.onclick = function () { filterMonth(chip.getAttribute('data-month'), true); };
  });
  document.querySelectorAll('.dates .d').forEach(function (card) {
    card.onclick = function () {
      if (card.classList.contains('dis')) return toast('该团期已满，请选择其他日期');
      selectSession(Number(card.getAttribute('data-session')));
    };
  });
  var initialMonth = ((DATA.sessions || [])[selectedSession] || {}).date || '';
  if (initialMonth) filterMonth(initialMonth.slice(0, 2), false);
  selectSession(selectedSession);

  function personRows() {
    var rows = [];
    var i;
    for (i = 0; i < state.adults; i++) rows.push({ key: 'a' + i, label: '成人 ' + (i + 1), type: 'adult' });
    for (i = 0; i < state.children; i++) rows.push({ key: 'c' + i, label: '儿童 ' + (i + 1), type: 'child' });
    return rows;
  }

  function totalPrice() {
    return (DATA.price || 0) * state.adults + (DATA.childPrice || DATA.price || 0) * state.children;
  }

  function readInputs() {
    if (!sheet) return;
    sheet.querySelectorAll('input[data-key]').forEach(function (inp) {
      var key = inp.getAttribute('data-key');
      var idx = inp.getAttribute('data-idx');
      if (inp.getAttribute('data-field') === 'name') state.names[idx] = inp.value;
      else state.phones[idx] = inp.value;
    });
  }

  function render() {
    if (!sheet) return;
    var s = (DATA.sessions || [])[state.session] || {};
    var left = s.left || 0;
    var chips = (DATA.sessions || []).map(function (x, i) {
      var full = (x.left || 0) <= 0;
      var on = i === state.session ? ' on' : '';
      var dis = full ? ' dis' : '';
      return '<span class="chip' + on + dis + '" data-session="' + i + '">' + sessionLabel(x) + '</span>';
    }).join('');
    var rows = personRows().map(function (p) {
      return '<div class="prow"><div class="plabel">' + p.label + '</div>'
        + '<input data-field="name" data-idx="' + p.key + '" placeholder="姓名" value="' + (state.names[p.key] || '') + '">'
        + '<input data-field="phone" data-idx="' + p.key + '" type="tel" maxlength="11" placeholder="手机号" value="' + (state.phones[p.key] || '') + '"></div>';
    }).join('');
    sheet.querySelector('.sessions').innerHTML = chips;
    sheet.querySelector('.persons').innerHTML = rows;
    sheet.querySelector('.stepper-a b').textContent = state.adults;
    sheet.querySelector('.stepper-c b').textContent = state.children;
    sheet.querySelector('.sum b').textContent = '¥' + totalPrice();
    var over = left < state.adults + state.children;
    var jsapi = state.mode === 'jsapi';
    sheet.querySelector('.persons-block').style.display = jsapi ? '' : 'none';
    sheet.querySelector('.paybtn').textContent = over
      ? '该团期余位不足'
      : (jsapi ? ('微信支付 ¥' + totalPrice()) : '去小程序支付');
    sheet.querySelector('.paybtn').disabled = over;
  }

  function closeSheet() {
    if (!sheet) return;
    document.body.removeChild(sheet.parentNode);
    sheet = null;
  }

  function openSheet(mode) {
    if (sheet) return;
    if (!(DATA.sessions || []).length) return toast('团期陆续上线，可先联系客服');
    state.mode = mode;
    state.session = selectedSession;
    state.adults = 1;
    state.children = 0;
    state.names = {};
    state.phones = {};

    var wrap = document.createElement('div');
    wrap.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:100;display:flex;align-items:flex-end;justify-content:center';
    wrap.innerHTML = '<div style="background:#fff;border-radius:14px 14px 0 0;width:100%;max-width:420px;max-height:86vh;overflow:auto;padding:16px 16px calc(16px + env(safe-area-inset-bottom))">'
      + '<div style="display:flex;align-items:center;margin-bottom:10px"><div style="flex:1;font-size:16px;font-weight:600">'
      + (mode === 'jsapi' ? '选择团期与出行人' : '选择团期与人数')
      + '</div><div class="sclose" style="font-size:20px;color:#999;padding:0 4px">×</div></div>'
      + '<div style="font-size:12px;color:#86909c;margin-bottom:6px">团期</div><div class="sessions" style="display:flex;gap:8px;overflow-x:auto;padding-bottom:6px"></div>'
      + '<div style="display:flex;align-items:center;justify-content:space-between;margin-top:12px;font-size:14px">'
      + '<span>成人 <i style="font-style:normal;color:#86909c">¥' + (DATA.price || 0) + '/人</i></span>'
      + '<span class="stepper-a" style="display:flex;align-items:center;gap:12px"><i class="minus" style="font-style:normal;font-size:20px;width:24px;text-align:center">−</i><b>1</b><i class="plus" style="font-style:normal;font-size:20px;width:24px;text-align:center">＋</i></span></div>'
      + '<div style="display:flex;align-items:center;justify-content:space-between;margin-top:10px;font-size:14px">'
      + '<span>儿童 <i style="font-style:normal;color:#86909c">¥' + (DATA.childPrice || DATA.price || 0) + '/人</i></span>'
      + '<span class="stepper-c" style="display:flex;align-items:center;gap:12px"><i class="minus" style="font-style:normal;font-size:20px;width:24px;text-align:center">−</i><b>0</b><i class="plus" style="font-style:normal;font-size:20px;width:24px;text-align:center">＋</i></span></div>'
      + '<div class="persons-block"><div style="font-size:12px;color:#86909c;margin:14px 0 6px">出行人（与身份证一致）</div>'
      + '<div class="persons"></div></div>'
      + '<div style="display:flex;align-items:center;margin-top:16px"><div class="sum" style="flex:1;font-size:13px;color:#86909c">合计 <b style="font-size:20px;color:#e60012">¥0</b></div>'
      + '<button class="paybtn" style="background:#e60012;color:#fff;border:0;border-radius:6px;font-size:15px;font-weight:500;padding:11px 22px">微信支付</button></div>'
      + '<div style="font-size:11px;color:#a9adb5;line-height:1.7;margin-top:8px">支付即视为同意退改规则；订单 30 分钟内未支付将自动关闭。</div>'
      + '</div>';
    document.body.appendChild(wrap);

    sheet = wrap.firstChild;
    var style = document.createElement('style');
    style.textContent = '.chip{flex:none;font-size:12px;color:#4e5969;border:1px solid #e5e6eb;border-radius:4px;padding:7px 10px;white-space:nowrap}'
      + '.chip.on{color:#e60012;border-color:#e60012;background:#fff5f5}'
      + '.chip.dis{color:#c9cdd4;background:#f7f8fa}'
      + '.prow{display:flex;gap:6px;margin-bottom:8px;align-items:center}'
      + '.plabel{flex:none;width:52px;font-size:12px;color:#4e5969}'
      + '.prow input{flex:1;border:1px solid #e5e6eb;border-radius:4px;padding:8px 10px;font-size:14px;outline:none;min-width:0}';
    sheet.appendChild(style);

    sheet.querySelector('.sclose').onclick = closeSheet;
    wrap.onclick = function (e) { if (e.target === wrap) closeSheet(); };

    sheet.querySelector('.sessions').onclick = function (e) {
      var chip = e.target.closest('.chip');
      if (!chip || chip.classList.contains('dis')) return;
      readInputs();
      var index = parseInt(chip.getAttribute('data-session'), 10);
      var date = ((DATA.sessions || [])[index] || {}).date || '';
      if (date) filterMonth(date.slice(0, 2), false);
      selectSession(index);
    };
    sheet.querySelector('.stepper-a .minus').onclick = function () { readInputs(); state.adults = Math.max(1, state.adults - 1); render(); };
    sheet.querySelector('.stepper-a .plus').onclick = function () { readInputs(); state.adults = Math.min(6, state.adults + 1); render(); };
    sheet.querySelector('.stepper-c .minus').onclick = function () { readInputs(); state.children = Math.max(0, state.children - 1); render(); };
    sheet.querySelector('.stepper-c .plus').onclick = function () { readInputs(); state.children = Math.min(4, state.children + 1); render(); };
    sheet.querySelector('.paybtn').onclick = submit;

    render();
  }

  function submit() {
    readInputs();
    if (state.mode !== 'jsapi') return gotoMiniProgram();
    var list = personRows();
    var travelers = [];
    for (var i = 0; i < list.length; i++) {
      var p = list[i];
      var nm = (state.names[p.key] || '').trim();
      var ph = (state.phones[p.key] || '').trim();
      if (!nm) return toast('请填写' + p.label + '姓名');
      if (!/^1\d{10}$/.test(ph)) return toast('请填写' + p.label + '正确手机号');
      travelers.push({ name: nm, phone: ph, type: p.type });
    }
    var btn = sheet.querySelector('.paybtn');
    var old = btn.textContent;
    btn.disabled = true;
    btn.textContent = '提交中…';
    post('/api/h5/orders', { routeId: DATA.id, sessionIndex: state.session, travelers: travelers })
      .then(function (res) {
        closeSheet();
        startPay(res.order, res.payParams);
      })
      .catch(function (err) {
        btn.disabled = false;
        btn.textContent = old;
        toast(err.message || '下单失败');
      });
  }

  // 网页只负责选团期与人数，支付回到小程序内用真实微信支付完成
  function gotoMiniProgram() {
    var query = 'routeId=' + encodeURIComponent(DATA.id)
      + '&sessionIndex=' + state.session
      + '&adults=' + state.adults
      + '&children=' + state.children;
    if (state.mode === 'mini') {
      closeSheet();
      wx.miniProgram.navigateTo({ url: '/pages/order/index?' + query });
      return;
    }
    var btn = sheet && sheet.querySelector('.paybtn');
    if (btn) { btn.disabled = true; btn.textContent = '正在打开小程序…'; }
    fetch('/api/urllink/' + encodeURIComponent(DATA.id) + '?sessionIndex=' + state.session
      + '&adults=' + state.adults + '&children=' + state.children, {
      credentials: 'same-origin'
    })
      .then(function (r) {
        return r.json().then(function (j) {
          if (!r.ok || !j.url) throw new Error((j && j.detail) || '生成小程序链接失败');
          return j.url;
        });
      })
      .then(function (url) { location.href = url; })
      .catch(function (err) {
        if (btn) { btn.disabled = false; btn.textContent = '去小程序支付'; }
        toast(err.message || '打开小程序失败');
        showQrcode();
      });
  }

  function startPay(order, payParams) {
    function go() {
      WeixinJSBridge.invoke('getBrandWCPayRequest', payParams, function (res) {
        var msg = res.err_msg || '';
        if (msg === 'get_brand_wcpay_request:ok') {
          var done = function () { location.replace('/r/paid?order=' + encodeURIComponent(order.id) + '&rid=' + encodeURIComponent(DATA.id)); };
          post('/api/h5/orders/' + encodeURIComponent(order.id) + '/confirm').then(done).catch(done);
        } else if (msg === 'get_brand_wcpay_request:cancel') {
          toast('已取消支付，订单已保留 30 分钟');
        } else {
          toast('支付未完成：' + (msg || '未知错误'));
        }
      });
    }
    if (window.WeixinJSBridge) go();
    else document.addEventListener('WeixinJSBridgeReady', go, false);
  }

  document.querySelectorAll('.js-buy').forEach(function (btn) {
    btn.addEventListener('click', function () {
      // 小程序 web-view 内：选完团期直接跳小程序原生下单页，用 Taro.requestPayment 真实支付
      if (IS_MINI && window.wx && wx.miniProgram && wx.miniProgram.navigateTo) {
        return openSheet('mini');
      }
      if (!/MicroMessenger/i.test(navigator.userAgent)) return showQrcode();
      fetch('/api/h5/session', { credentials: 'same-origin' })
        .then(function (r) { return r.json(); })
        .then(function (s) {
          // 已配置公众号 JSAPI：网页内直接拉起收银台
          if (s.mpEnabled && s.loggedIn) return openSheet('jsapi');
          if (s.mpEnabled && !s.loggedIn) {
            location.href = '/api/h5/oauth?next=' + encodeURIComponent(location.pathname);
            return;
          }
          // 未配置公众号：微信内用 URL Link 一键打开小程序下单页
          openSheet('link');
        })
        .catch(function () { toast('网络异常，请稍后重试'); });
    });
  });
})();
"""


def load(rid):
    con = sqlite3.connect(f"file:{DB}?mode=ro", uri=True)
    row = con.execute("SELECT payload,published FROM catalog_routes WHERE id=?", (rid,)).fetchone()
    if not row:
        con.close()
        return None
    used = con.execute(
        """SELECT session_index,SUM(adults+children) AS used FROM orders
        WHERE route_id=? AND (status IN ('paid','completed') OR (status='pending' AND expire_at>?))
        GROUP BY session_index""",
        (rid, int(time.time() * 1000)),
    ).fetchall()
    con.close()
    item = json.loads(row[0])
    item["id"] = rid
    item["published"] = bool(row[1])
    usage = {entry[0]: entry[1] for entry in used}
    for index, session in enumerate(item.get("sessions", [])):
        session["left"] = max(0, int(session.get("left") or 0) - usage.get(index, 0))
    return item


def load_service():
    result = {"servicePhone": "13914501327", "servicePhoneTime": "9:00-21:00"}
    con = sqlite3.connect(f"file:{DB}?mode=ro", uri=True)
    rows = con.execute(
        "SELECT key,value FROM app_config WHERE key IN ('servicePhone','servicePhoneTime')"
    ).fetchall()
    con.close()
    for key, value in rows:
        try:
            result[key] = json.loads(value)
        except json.JSONDecodeError:
            result[key] = value
    return result


def parse_design(h):
    m = re.match(r"\s*(\d+)\s*[｜|]\s*(.+)", h)
    if not m:
        return ("", h, "")
    num, rest = m.group(1), m.group(2)
    if "：" in rest:
        t, b = rest.split("：", 1)
    elif ":" in rest:
        t, b = rest.split(":", 1)
    else:
        t, b = rest, ""
    return (num, t.strip(), b.strip())


def render_item(p, mini=False):
    price = p.get("price") or 0
    tags = "".join(f"<span>{escape(t)}</span>" for t in (p.get("tags") or [])[:5])
    name = escape(p.get("name", "").split("｜")[0])
    sub = p.get("subtitle") or ""
    story = [x for x in (p.get("story") or "").split("\n") if x.strip()]
    moments = p.get("moments") or []
    why = p.get("whyUs") or p.get("why") or []
    bullets = p.get("sellPoints") or []
    imgs = p.get("designImages") or []
    dayimg = p.get("dayImages") or {}
    ses = p.get("sessions") or []
    gal = p.get("gallery") or []
    hero_images = gal or ([p.get("image")] if p.get("image") else [])
    default_session = next((i for i, s in enumerate(ses) if (s.get("left") or 0) > 0), 0)
    service = load_service()

    # 成团人数与发团星期从路线数据推导，避免写死
    group_size = (p.get("groupSize") or "").strip()
    _weeks = []
    for _s in ses:
        _w = (_s.get("week") or "").strip()
        if _w and _w not in _weeks:
            _weeks.append(_w)
    sched = ("每" + "、".join(_weeks)) if _weeks else "定期"

    _full = p.get("name", "")
    HEAD_MAIN = _full.split("｜")[0]
    _tail = _full.split("｜")[1] if "｜" in _full else ""
    HEAD_SUB = " · ".join([x for x in [_tail, sub] if x])

    stops = p.get("routeStops") or []
    stops_html = ""
    if stops:
        stops_html = ('<div class="stops"><span class="k">行程点：</span>%s</div>'
                      % escape(" - ".join(stops)))

    cards = []
    for i, s in enumerate(ses):
        left = s.get("left") or 0
        on = " on" if i == default_session else ""
        dis = "" if left > 0 else " dis"
        cards.append(
            f'<div class="d{on}{dis}" data-session="{i}" data-month="{escape(s.get("date", "")[:2])}">'
            f'<div class="w">{escape(s.get("week",""))}</div>'
            f'<div class="n">{escape(s.get("date",""))}</div>'
            f'<div class="p">¥{price}</div>'
            f'<div class="s">{"余 "+str(left) if left > 0 else "已满"}</div></div>')
    months = []
    for s in ses:
        mm = s.get("date", "")[:2]
        if mm and mm not in months:
            months.append(mm)
    import datetime as _dt
    now_m = _dt.date.today().month
    now_y = _dt.date.today().year
    def _yl(m):
        return now_y + 1 if int(m) < now_m else now_y
    current = ses[default_session] if ses else {}
    current_label = (current.get("week", "") + " " + current.get("date", "")).strip()
    current_month = current.get("date", "")[:2]
    months_html = "".join(
        f'<b data-month="{m}" class="{"on" if m == current_month else ""}">{int(m)}月({_yl(m)})</b>'
        for m in months)

    designs = []
    for i, h in enumerate(p.get("highlights") or []):
        num, t, b = parse_design(h)
        im = imgs[i] if i < len(imgs) else []
        grid = ""
        if im:
            cls = "g%d" % min(len(im), 3)
            grid = '<div class="imgs %s">%s</div>' % (cls, "".join(f'<img src="{u}" alt="">' for u in im))
        designs.append(
            f'<div class="design"><div class="n">{escape(num)}</div>'
            f'<h3>{escape(t)}</h3><p>{escape(b)}</p>{grid}</div>')

    days_html = []
    rows = []
    for d in (p.get("itinerary") or []):
        detail = d.get("detail", "")
        m = re.search(r"([\d,]+\s*KM)[，,；;]?\s*行车约?\s*([\d.]+)\s*H", detail)
        km = m.group(1) if m else ""
        hr = (m.group(2) + "H") if m else ""
        meals = "含早餐" if "含早" in detail else ("不含餐" if "不含餐" in detail else "")
        stay = ""
        ms = re.search(r"住[:：]?\s*([^。；;]+)", detail)
        if ms:
            stay = ms.group(1).strip()
        meta = " · ".join([x for x in [km, hr, meals, ("住 " + stay) if stay else ""] if x])
        img = dayimg.get(d.get("day", ""), "")
        body = re.sub(r"^.*?。", "", detail, count=1) if "。" in detail else detail
        title = d.get("title", "")
        days_html.append(
            f'<div class="day"><div class="top"><div class="badge">{escape(d.get("day",""))}</div>'
            f'<h4>{escape(title)}</h4></div>'
            f'<div class="dt">{escape(meta)}</div>'
            f'{f"<img src={chr(34)}{img}{chr(34)} alt={chr(34)}{chr(34)}>" if img else ""}'
            f'<div class="txt">{escape(body.strip())}</div></div>')
        rows.append(
            f'<div class="r"><div>{escape(d.get("day",""))} {escape(title.split("—")[0][:14])}</div>'
            f'<div>{escape(" · ".join([x for x in [km, hr] if x]))}</div></div>')

    notes = {}
    for line in (p.get("notes") or "").split("\n"):
        line = line.strip()
        m = re.match(r"【(.+?)】(.*)", line)
        if m:
            notes[m.group(1)] = m.group(2)

    fb = p.get("feeBlocks") or {}
    fee_inc = "".join(f'<div class="it"><b>{escape(x["k"])}</b><p>{escape(x["v"])}</p></div>'
                      for x in fb.get("includes", []))
    fee_exc = "".join(f'<div class="it"><b>{escape(x["k"])}</b><p>{escape(x["v"])}</p></div>'
                      for x in fb.get("excludes", []))
    refund = "".join(f'<div class="r"><div>{escape(a)}</div><div>{escape(b)}</div></div>'
                     for a, b in (p.get("refund") or []))
    mom_html = "".join(
        '<div class="moment"><div class="t">%s</div><div class="x">%s</div></div>'
        % (escape(m.get("t", "")), escape(m.get("x", ""))) for m in moments)

    # 供前端下单用的真实数据（价格、团期余位），避免页面里再写死一份
    pay_data = {
        "id": p.get("id"),
        "name": p.get("name", ""),
        "price": price,
        "childPrice": p.get("childPrice") or price,
        "image": p.get("image", ""),
        "gallery": hero_images,
        "servicePhone": service["servicePhone"],
        "servicePhoneTime": service["servicePhoneTime"],
        "sessions": [
            {"date": s.get("date", ""), "week": s.get("week", ""), "left": s.get("left", 0)}
            for s in ses
        ],
    }
    pay_json = json.dumps(pay_data, ensure_ascii=False).replace("</", "<\\/")
    hero_dots = "".join(
        f'<i class="{"on" if i == 0 else ""}"></i>' for i in range(len(hero_images))
    )

    return f"""<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{name}｜亮点旅行</title>
<meta name="description" content="{escape(sub)}">
<style>{CSS}</style></head><body class="{'mini' if mini else ''}"><div class="frame">
<div class="nav"><div class="back">‹</div><div class="t">{name}</div><div class="cap">••• ⊙</div></div>

<div class="hero"><img src="{hero_images[0] if hero_images else ''}" alt="{name}">
<div class="dots">{hero_dots}</div>
<div class="all">查看全部 {len(hero_images)} 张</div></div>

<div class="head">
  <h1>{escape(HEAD_MAIN)}<em>{escape(HEAD_SUB)}</em></h1>
  <div class="abbr">{escape(p.get('slogan',''))}</div>
  <div class="tags">{tags}</div>
  <div class="level">ⓘ <b>{escape(p.get('level',''))}</b> 级别 · {escape(p.get('groupSize',''))}一台车</div>
</div>
<div class="rule" style="margin:14px 16px"></div>
<div class="meta">
  <div class="row"><span class="k">◎</span><span class="v"><b>集合地：</b>{escape(p.get('departCity','') or '成都')}（双流机场 / 火车站，2 人起接）</span></div>
  <div class="row"><span class="k">◎</span><span class="v"><b>解散地：</b>{escape(p.get('departCity','') or '成都')}</span></div>
  {stops_html}
  <div class="row" style="margin-top:10px"><span class="k">ⓘ</span><span class="v">{escape(p.get('ageRange','青中年'))}客群 · 每个团最多 {escape(str(p.get('groupSize','2-6人')).split('-')[-1].replace('人',''))} 人</span></div>
</div>
<div class="guar"><b>成团保障</b><div class="i"><span>{group_size or '小团出行'}</span><span>{sched}发团</span><span>24 小时客服</span></div><div class="arrow">›</div></div>

<div class="period">
  <div class="hd">团期选择<small>{sched}发班</small></div>
  <div class="months">{months_html}</div>
  <div class="dates">{''.join(cards)}</div>
  <div class="team"><span>1 队 <b>余 {current.get('left', 0)} 名</b></span><span>{escape(p.get('groupSize',''))}</span></div>
  <div class="range">{('已选 ' + current_label) if current_label else '团期陆续上线，可先咨询客服'}</div>
  <div class="buy"><div class="pr"><b>¥{price}</b>起 / 人</div><button class="js-buy" data-id="{p.get('id')}">立即报名</button></div>
</div>

<nav class="tabs"><a href="#hl" class="on">亮点</a><a href="#it">行程</a><a href="#fee">费用</a><a href="#nt">须知</a></nav>

<div id="hl">
  <img class="cover" src="{p.get('openingImage','')}" alt="">
  <div class="sec">{''.join(f'<p class="{"first" if i==0 else ""}">{escape(x)}</p>' for i, x in enumerate(story))}</div>
  <div class="sec" style="padding-bottom:0"><h2 class="h">这一路的三个瞬间</h2></div>
  <div style="padding:0 16px">{mom_html}</div>
  <div class="sec"><h2 class="h">为什么和我们一起去</h2>{''.join(f'<p>{escape(x)}</p>' for x in why)}</div>
  <div class="sec"><h2 class="h">30 秒了解亮点</h2></div>
  <img class="cover" src="{gal[3] if len(gal)>3 else p.get('image','')}" alt="">
  <ul class="b">{''.join(f'<li>{escape(x)}</li>' for x in bullets)}</ul>
  <div class="sec"><h2 class="h">路线设计</h2></div>
  {''.join(designs)}
  <div class="sec"><h2 class="h">行程概览<small>里程与车程一览，每天的时间都写在行程里</small></h2></div>
  <div style="padding:0 16px"><div class="tbl">{''.join(rows)}</div>
  <p style="font-size:11px;color:var(--sub);margin-top:6px">里程与车程取自路线原始行程单，实际以当日路况为准。</p></div>
</div>

<div id="it" style="padding-top:6px">
  <div class="sec"><h2 class="h">行程 Day By Day</h2>
  <p style="font-size:12px;color:var(--sub)">{escape(p.get('duration',''))} · {escape(p.get('departCity',''))}往返</p></div>
  {''.join(days_html)}
</div>

<div id="fee" style="margin-top:22px"><div class="fee">
  <h3>费用包含</h3>{fee_inc}
  <h3>费用不含</h3>{fee_exc}
</div></div>

<div id="nt" style="margin-top:6px">
  <div class="fee"><h3>退改规则</h3><div class="tbl">{refund}</div>
  <p style="font-size:11.5px;color:var(--sub);margin-top:6px">如上述比例低于实际损失，按实际发生费用扣除后退还。</p></div>
  <div class="nlist">
    <h3>门票参考</h3><p>{escape(notes.get('门票参考',''))}</p>
    <h3>预定须知</h3><p>{escape(notes.get('预定须知',''))}</p>
    <h3>出行必备</h3><p>{escape(notes.get('出行必备',''))}</p>
  </div>
</div>

<div class="credit">版面参照 54traveler.com 产品页 C7021 手机端结构；文案与数据取自已上线路线（ID {p.get('id')}）。<br>
风景图来自 Wikimedia Commons，CC BY / CC BY-SA 授权：四姑娘山双桥沟 © Polyphys；九寨沟长海 © 陈博洋；五花海 / 珍珠滩 © Chensiyuan；树正瀑布 © Suicasmo（CC0）；黄龙彩池 © xiquinhosilva；达古冰川索道 © aisccd；毕棚沟 © Culantor Lin；巴朗山 © Leeshan Chung。</div>

<div class="bar"><div class="l"><i>☏</i>客服</div>
<div class="c"><b>¥{price}</b><s>起/人</s><em>{sched}发团</em></div>
<button class="js-buy" data-id="{p.get('id')}">立即报名</button></div>
</div>
<script id="ld-data" type="application/json">{pay_json}</script>
<script src="https://res.wx.qq.com/open/js/jweixin-1.6.0.js"></script>
<script src="/r/app.js?v=2"></script>
</body></html>"""


PAID_HTML = """<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>支付结果｜亮点旅行</title>
<style>%(css)s
.paid{padding:64px 24px 0;text-align:center}
.paid .ic{font-size:44px;line-height:1;margin-bottom:14px}
.paid h1{font-size:19px;font-weight:600;margin-bottom:8px}
.paid p{font-size:13.5px;color:#4e5969;line-height:2}
.paid .no{font-size:12px;color:#86909c;margin-top:14px;word-break:break-all}
.paid .back{display:block;margin:26px auto 0;width:180px;background:#e60012;color:#fff;border-radius:6px;
font-size:15px;padding:11px 0;text-decoration:none}
</style></head><body><div class="frame"><div class="paid">
<div class="ic">✅</div><h1 id="ttl">支付成功</h1>
<p id="desc">我们已收到你的报名，客服会在 24 小时内与你确认集合信息。</p>
<div class="no" id="no">订单号 %(order)s</div>
<a class="back" href="/r/%(rid)s">返回路线</a>
</div></div>
<script>
(function(){
  var oid=%(order_js)s;
  fetch('/api/h5/orders/'+encodeURIComponent(oid),{credentials:'same-origin'})
    .then(function(r){return r.json();})
    .then(function(o){
      if(o && o.status==='paid'){
        document.getElementById('desc').textContent='已支付 ¥'+o.total+'，客服会在 24 小时内与你确认集合信息。';
      }else if(o && o.status==='pending'){
        document.getElementById('ttl').textContent='支付处理中';
        document.getElementById('desc').textContent='微信正在确认支付结果，稍后在订单中可见；如已扣款请勿重复支付。';
      }
    }).catch(function(){});
})();
</script></body></html>"""


class H(BaseHTTPRequestHandler):
    server_version = "liangdian-page/1.0"

    def do_GET(self):
        path, _, query = self.path.partition("?")
        if path == "/r/app.js":
            return self._send(200, APP_JS, "application/javascript; charset=utf-8", cache=300)
        if path.rstrip("/") == "/r/paid":
            params = parse_qs(query)
            order = (params.get("order") or [""])[0]
            rid = (params.get("rid") or ["0"])[0]
            if not order:
                return self._send(302, "", location="/")
            body = PAID_HTML % {
                "css": CSS,
                "order": escape(order),
                "order_js": json.dumps(order),
                "rid": rid if rid.isdigit() else "0",
            }
            return self._send(200, body, "text/html; charset=utf-8")

        m = re.match(r"^/r/(\d+)/?$", path)
        if not m:
            if path in ("/", "/health"):
                return self._send(200, "ok")
            return self._send(404, "not found")
        item = load(int(m.group(1)))
        if not item or not item.get("published", True):
            return self._send(404, "路线不存在")
        is_mini = "miniprogram" in self.headers.get("User-Agent", "").lower()
        body = render_item(item, mini=is_mini)
        self._send(200, body, "text/html; charset=utf-8")

    def _send(self, code, body, ctype="text/plain; charset=utf-8", cache=0, location=None):
        data = body.encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(data)))
        if location:
            self.send_header("Location", location)
        self.send_header("Cache-Control", "max-age=%d" % cache if cache else "no-cache")
        self.end_headers()
        if data:
            self.wfile.write(data)

    def log_message(self, fmt, *args):
        sys.stderr.write("%s - %s\n" % (self.address_string(), fmt % args))


if __name__ == "__main__":
    ThreadingHTTPServer(("127.0.0.1", 8790), H).serve_forever()
