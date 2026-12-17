/* 使い方ガイドの検索・ヘルプ・動画の自動再生。外部ライブラリなし・入力した文字は外に送りません。 */
(function () {
  'use strict';
  var D = window.DT_HELP || { help: [], yomi: {} };
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- 動画：画面に入ったら再生、外れたら止める。操作ボタンは映像の外に置く（JS が動くときだけ） ---------- */
  var vids = $$('.video-item video');
  var userPaused = new WeakMap();
  /* 大きく見る：ページの上に重ねて出す（全画面の機能に頼らないので、どのブラウザでも同じに動く） */
  function openBig(src, opener, done) {
    var v = h('video', { playsinline: '', 'aria-label': src.getAttribute('aria-label') || '', poster: src.getAttribute('poster') });
    v.muted = true; v.loop = true; v.src = src.currentSrc || src.src;
    var t = src.currentTime; v.addEventListener('loadedmetadata', function () { v.currentTime = t; }, { once: true });
    var tog = h('button', { type: 'button', text: '止める' }), rst = h('button', { type: 'button', text: '最初から' });
    var x = h('button', { type: 'button', class: 'vbig-x', text: '×', 'aria-label': '閉じる' });
    var d = h('dialog', { class: 'vbig', 'aria-label': '動画を大きく見る' }, [h('div', { class: 'vbig-in' }, [x, v, h('div', { class: 'vctl' }, [tog, rst])])]);
    function play() { var r = v.play(); if (r && r.catch) r.catch(function () {}); }
    function toggle() { if (v.paused) play(); else v.pause(); }
    function label() { tog.textContent = v.paused ? '再生' : '止める'; }
    v.addEventListener('play', label); v.addEventListener('pause', label);
    tog.addEventListener('click', toggle); v.addEventListener('click', toggle);
    rst.addEventListener('click', function () { v.currentTime = 0; play(); });
    x.addEventListener('click', function () { d.close(); });
    d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
    d.addEventListener('close', function () { v.pause(); d.remove(); opener.focus({ preventScroll: true }); done(); });
    document.body.appendChild(d); d.showModal(); play();
  }
  vids.forEach(function (v) {
    v.removeAttribute('controls'); v.classList.add('jsctl');
    var tog = h('button', { type: 'button', text: '止める', 'aria-label': 'この動画を止める' });
    var rst = h('button', { type: 'button', text: '最初から', 'aria-label': 'この動画を最初から見る' });
    var big = h('button', { type: 'button', text: '大きく見る', 'aria-label': 'この動画を大きな画面で見る' });
    var bar = h('div', { class: 'vctl' }, [tog, rst, big]);
    v.insertAdjacentElement('afterend', bar);
    function label() {
      var p = v.paused;
      tog.textContent = p ? '再生' : '止める';
      tog.setAttribute('aria-label', p ? 'この動画を再生する' : 'この動画を止める');
    }
    function play() { userPaused.set(v, false); var r = v.play(); if (r && r.catch) r.catch(function () {}); }
    function pause() { userPaused.set(v, true); v.pause(); }
    function toggle() { if (v.paused) play(); else pause(); }
    tog.addEventListener('click', toggle);
    v.addEventListener('click', toggle);
    rst.addEventListener('click', function () { v.currentTime = 0; play(); });
    big.addEventListener('click', function () { var wasPaused = v.paused; v.pause(); openBig(v, big, function () { if (!wasPaused) play(); }); });
    v.addEventListener('play', label); v.addEventListener('pause', label);
    label();
  });
  if ('IntersectionObserver' in window && !reduce) {
    var vio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var v = e.target;
        if (e.isIntersecting && e.intersectionRatio >= 0.5) { if (!userPaused.get(v)) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } }
        else if (!v.paused) v.pause();
      });
    }, { threshold: [0, 0.5] });
    vids.forEach(function (v) { vio.observe(v); });
  }

  /* ---------- 正規化（tuner.js の helpNorm と同じ：全角半角・カタカナ・大文字小文字） ---------- */
  function norm(str) {
    return Array.from(String(str)).map(function (c) {
      var n = c.normalize('NFKC'); if (n.length !== c.length) n = c; n = n.toLowerCase();
      var k = n.charCodeAt(0);
      return (k >= 0x30A1 && k <= 0x30F6) ? String.fromCharCode(k - 0x60) : n;
    }).join('');
  }
  var YOMI = D.yomi || {};
  /* ふだんの言い方 → ヘルプの言葉（順位は「見出し一致」より低く扱う） */
  var SYN = {
    '変わらない': ['反映', '更新', '最新', '古い'], '反映されない': ['反映', '更新', '最新', '古い', '変わらない'], '古いまま': ['反映', '更新', '最新', '古い'],
    '消えた': ['消', 'なくな'], '消えてる': ['消', 'なくな'], '押せない': ['押せない', '無効', 'グレー'],
    '大きく': ['大きさ', 'サイズ', '拡大'], '小さく': ['大きさ', 'サイズ', '縮小'], 'ずれる': ['位置', '移動', 'ずらす', '余白'], 'ずれた': ['位置', '移動', 'ずらす', '余白'],
    'やり直し': ['戻', 'やり直'], 'やりなおし': ['戻', 'やり直'], 'まーじ': ['マージ', '取り込'], 'マージ': ['マージ', '取り込'],
    'すまほ': ['スマホ', '端末'], 'ぱねる': ['パネル'], 'きー': ['キー', 'ショートカット'], 'ひっくり返': ['反転'], 'そろえ': ['整列', '揃'],
    'うごかない': ['動かない', '動かせない', '依頼', '処理'], '動かない': ['動かない', '動かせない', '依頼', '処理']
  };
  function groupsOf(q) {
    return norm(q).split(/\s+/).filter(Boolean).map(function (t) {
      var direct = [t].concat((YOMI[t] || []).map(norm));
      var syn = [];
      Object.keys(SYN).forEach(function (k) { var nk = norm(k); if (t === nk || (t.length >= 2 && nk.indexOf(t) === 0)) syn = syn.concat(SYN[k].map(norm)); });
      return { direct: direct, syn: syn.filter(function (x) { return direct.indexOf(x) < 0; }) };
    });
  }

  /* ---------- 検索の元データ ---------- */
  var KINDS = { help: 'パネルのヘルプ', video: '動画', trouble: '困ったとき', key: 'ショートカット', say: 'Claude Code への言い方', guide: 'ガイド' };
  var ORDER = { help: 0, video: 1, trouble: 1, key: 2, say: 2, guide: 3 };
  var VSYN = {
    a: 'はじめて 基本 保存 文字サイズ 大きく 選ぶ', b: '文章 書き換え 直す 文言 誤字 ダブルクリック 編集', c: '依頼 頼む 送る AI 質問 お願い',
    d: '範囲 まとめて 囲む 複数 四角', e: '階層 レイヤー 一覧 選べない 重なり', f: 'ヘルプ 調べる 検索 わからない ？',
    g: '要望 不具合 改善 ツール 送る 写し', h: '更新 最新 反映 パネル 本家 新しい', i: '取り込み依頼 プルリクエスト 本家 出す 広げる'
  };
  /* ヘルプ項目 → 近い動画・ガイドの場所 */
  var HVID = [[/要素を選ぶ|保存する/, 'a'], [/文字を書き換える/, 'b'], [/AIに依頼する|要素を指して/, 'c'], [/範囲を囲んで/, 'd'], [/階層パネル/, 'e'], [/ショートカット一覧/, 'f'],
    [/ツールそのものへの要望/, 'g'], [/マージした直しを/, 'h'], [/写しの直しを本家/, 'i']];
  var HLOC = [[/ツールそのもの|マージした直しを/, 'daily'], [/写しの直しを本家|本家に届いた/, 'share'], [/ショートカット一覧/, 'keys']];
  var index = null;

  function textOf(el) { return (el.textContent || '').replace(/\s+/g, ' ').trim(); }
  function stepsOf(el) {
    var li = $$('li', el).map(textOf);
    if (li.length) return li;
    return $$('p', el).map(textOf);
  }
  function build() {
    index = [];
    D.help.forEach(function (e, i) {
      var vid = null, loc = null;
      HVID.forEach(function (m) { if (!vid && m[0].test(e[1])) vid = m[1]; });
      HLOC.forEach(function (m) { if (!loc && m[0].test(e[1])) loc = m[1]; });
      index.push({ kind: 'help', cat: e[0], title: e[1], steps: e[2], key: e[3], syn: e[4], body: e[2].join(' '), video: vid, loc: loc || ('h-' + i), isHelp: i });
    });
    $$('.video-item').forEach(function (el) {
      var id = el.dataset.vid.charAt(0);
      index.push({ kind: 'video', cat: '動画', title: textOf($('h3', el)), steps: stepsOf($('.vsteps', el)), syn: VSYN[id] || '', body: textOf($('.vsteps', el)), video: el.id, el: el });
    });
    $$('details[data-search]').forEach(function (el) {
      var sm = $('summary', el), bodyEl = el.cloneNode(true); var s2 = $('summary', bodyEl); if (s2) s2.remove();
      index.push({ kind: 'trouble', cat: '困ったとき', title: textOf(sm), steps: stepsOf(bodyEl), syn: el.dataset.syn || '', body: textOf(bodyEl), el: el, loc: el });
    });
    $$('tr[data-search]').forEach(function (el) {
      var tds = $$('td', el);
      if (el.dataset.cat === 'Claude Code への言い方') {
        index.push({ kind: 'say', cat: el.dataset.cat, title: el.dataset.phrase, steps: [textOf(tds[1])], syn: el.dataset.syn || '', body: textOf(tds[1]), phrase: el.dataset.phrase, el: el, loc: el });
      } else if (el.closest('table.keys')) {
        index.push({ kind: 'key', cat: el.dataset.cat, title: textOf($('.op', el).firstChild), steps: [], syn: (el.dataset.syn || '') + ' ' + (el.dataset.keys || ''), body: textOf(el), keyHTML: [tds[1].innerHTML, tds[2].innerHTML], note: $('small', el) ? textOf($('small', el)) : '', el: el, loc: el });
      } else {
        index.push({ kind: 'guide', cat: el.dataset.cat, title: textOf(tds[0]), steps: [textOf(tds[1])], syn: el.dataset.syn || '', body: textOf(el), el: el, loc: el });
      }
    });
    $$('section[id]').forEach(function (sec) {
      if (/^(video|keys|say|trouble|panel-help)$/.test(sec.id)) return;
      var h2 = $('h2', sec); if (!h2) return;
      var first = $('p', sec);
      index.push({ kind: 'guide', cat: 'ガイド', title: textOf(h2), steps: first ? [textOf(first)] : [], syn: '', body: textOf(sec), el: sec, loc: sec });
    });
    [['keys', 'ショートカット一覧', 'キー キーボード 早見表 一覧 ショートカット'], ['say', 'Claude Code への言い方', '言い方 頼み方 AI に頼む 呪文'], ['video', '動画で見る', '動画 ムービー 見る 使い方'], ['trouble', '困ったとき', 'トラブル 困った 直らない']].forEach(function (a) {
      var el = document.getElementById(a[0]);
      if (el) index.push({ kind: 'guide', cat: 'ガイド', title: a[1], steps: [textOf($('p', el))], syn: a[2], body: '', el: el, loc: el, boost: 5 });
    });
    index.forEach(function (e) { e.nt = norm(e.title); e.ns = norm((e.syn || '') + ' ' + (e.key || '') + ' ' + (e.cat || '')); e.nb = norm(e.body || ''); });
  }

  function score(e, groups) {
    var total = 0;
    for (var gi = 0; gi < groups.length; gi++) {
      var g = groups[gi], best = 0;
      g.direct.forEach(function (t) { var s = e.nt.indexOf(t) >= 0 ? 100 : e.ns.indexOf(t) >= 0 ? 60 : e.nb.indexOf(t) >= 0 ? 20 : 0; if (s > best) best = s; });
      g.syn.forEach(function (t) { var s = e.nt.indexOf(t) >= 0 ? 45 : e.ns.indexOf(t) >= 0 ? 30 : e.nb.indexOf(t) >= 0 ? 10 : 0; if (s > best) best = s; });
      if (!best) return 0;
      total += best;
    }
    return total + (e.boost || 0);
  }
  function search(q) {
    if (!index) build();
    var groups = groupsOf(q); if (!groups.length) return { hits: [], terms: [] };
    var terms = []; groups.forEach(function (g) { terms = terms.concat(g.direct); });
    var hits = [];
    index.forEach(function (e, i) { var s = score(e, groups); if (s) hits.push({ e: e, s: s, i: i }); });
    hits.sort(function (a, b) { return b.s - a.s || ORDER[a.e.kind] - ORDER[b.e.kind] || a.i - b.i; });
    return { hits: hits.map(function (h) { return h.e; }), terms: terms };
  }

  /* ---------- 表示 ---------- */
  function h(tag, attrs, kids) {
    var el = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { if (k === 'text') el.textContent = attrs[k]; else el.setAttribute(k, attrs[k]); });
    (kids || []).forEach(function (c) { el.append(c); });
    return el;
  }
  function marked(text, terms) {
    var nt = norm(text), spans = [], frag = document.createDocumentFragment();
    terms.forEach(function (t) { if (!t) return; for (var i = nt.indexOf(t); i >= 0; i = nt.indexOf(t, i + t.length)) spans.push([i, i + t.length]); });
    spans.sort(function (a, b) { return a[0] - b[0]; });
    var pos = 0;
    spans.forEach(function (s) {
      if (s[1] <= pos) return; var a = Math.max(s[0], pos);
      if (a > pos) frag.append(text.slice(pos, a));
      frag.append(h('mark', { text: text.slice(a, s[1]) })); pos = s[1];
    });
    if (pos < text.length) frag.append(text.slice(pos));
    return frag;
  }
  function card(e, terms, id) {
    var head = h('div', { class: 'res-head' }, [h('span', { class: 'tag', text: e.kind === 'help' || e.kind === 'key' || e.kind === 'trouble' ? e.cat : KINDS[e.kind] })]);
    var t = h('h4'); t.append(marked(e.title, terms)); head.append(t);
    if (e.key) head.append(h('kbd', { text: e.key }));
    var c = h('div', { class: 'res', id: id, role: 'option', 'aria-selected': 'false' }, [head]);
    if (e.kind === 'key') {
      var p = h('p', { class: 'one' }); p.innerHTML = 'Mac：' + e.keyHTML[0] + '　Windows：' + e.keyHTML[1]; c.append(p);
      if (e.note) c.append(h('p', { class: 'one', text: e.note }));
    } else if (e.kind === 'say') {
      c.append(h('p', { class: 'one', text: e.steps[0] }));
      c.append(h('div', { class: 'res-act' }, [h('button', { type: 'button', class: 'copy', 'data-text': e.phrase, text: 'この言い方をコピー' })]));
    } else if (e.kind === 'guide' && e.steps.length === 1) {
      c.append(h('p', { class: 'one', text: e.steps[0].length > 110 ? e.steps[0].slice(0, 110) + '…' : e.steps[0] }));
    } else if (e.steps.length) {
      var ol = h('ol'); e.steps.forEach(function (s) { var li = h('li'); li.append(marked(s, terms)); ol.append(li); }); c.append(ol);
    }
    var act = h('div', { class: 'res-act' });
    if (e.video) act.append(h('button', { type: 'button', 'data-go': 'video', text: '動画を見る' }));
    if (e.loc) act.append(h('button', { type: 'button', 'data-go': 'loc', text: e.kind === 'video' ? 'ガイドのこの場所へ' : 'ガイドのこの場所へ' }));
    if (act.children.length) c.append(act);
    c._e = e;
    return c;
  }

  /* ---------- 移動（<details> を開いて、場所をいったん目立たせる） ---------- */
  function resolve(ref) {
    if (!ref) return null;
    if (typeof ref !== 'string') return ref;
    if (/^h-\d+$/.test(ref)) { ensureHelpList(); return document.getElementById(ref); }
    return document.getElementById(ref);
  }
  function goTo(ref) {
    var el = resolve(ref); if (!el) return;
    var d = el.closest ? el.closest('details') : null;
    if (d) d.open = true;
    if (el.tagName === 'DETAILS') el.open = true;
    el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
    setTimeout(function () { el.classList.remove('flash'); }, 2800);
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
    try { el.focus({ preventScroll: true }); } catch (x) {}
  }
  function activate(e, which) {
    var ref = which === 'video' ? 'v-' + e.video : (e.kind === 'video' ? e.el : e.loc);
    if (which === 'video' && e.kind === 'video') ref = e.el;
    closeDialog(true);
    setTimeout(function () { goTo(ref); }, 30);
  }

  /* ---------- 検索の部品（トップの検索欄とダイアログで共用） ---------- */
  var LIMIT_HERO = 5, LIMIT_DIALOG = 12;
  function Box(input, out, count, limit, idp) {
    this.input = input; this.out = out; this.count = count; this.limit = limit; this.idp = idp; this.cur = -1; this.all = false;
    var self = this;
    input.addEventListener('input', function () { self.all = false; self.run(); });
    input.addEventListener('keydown', function (ev) { self.key(ev); });
    out.addEventListener('click', function (ev) {
      var b = ev.target.closest('button'); if (!b) { var c = ev.target.closest('.res'); if (c) self.select($$('.res', out).indexOf(c)); return; }
      var card = b.closest('.res');
      if (b.dataset.go) activate(card._e, b.dataset.go);
      else if (b.dataset.q != null) { input.value = b.dataset.q; self.all = false; self.run(); input.focus(); }
      else if (b.dataset.more) { self.all = true; self.run(); }
      else if (b.dataset.open) { openDialog(input.value, input); }
    });
  }
  Box.prototype.cards = function () { return $$('.res', this.out); };
  Box.prototype.select = function (i) {
    var cs = this.cards(); if (!cs.length) return;
    i = (i + cs.length) % cs.length; this.cur = i;
    cs.forEach(function (c, k) { c.classList.toggle('on', k === i); c.setAttribute('aria-selected', k === i ? 'true' : 'false'); });
    this.input.setAttribute('aria-activedescendant', cs[i].id);
    cs[i].scrollIntoView({ block: 'nearest' });
  };
  Box.prototype.key = function (ev) {
    if (ev.isComposing || ev.keyCode === 229) return;
    if (ev.key === 'Escape' && dlg && dlg.open && this === dbox) { ev.preventDefault(); closeDialog(false); return; }
    if (ev.key === 'ArrowDown') { ev.preventDefault(); this.select(this.cur + 1); }
    else if (ev.key === 'ArrowUp') { ev.preventDefault(); this.select(this.cur < 0 ? -1 : this.cur - 1); }
    else if (ev.key === 'Enter') {
      var cs = this.cards(); if (!cs.length) return; ev.preventDefault();
      var c = cs[this.cur < 0 ? 0 : this.cur], e = c._e;
      activate(e, e.loc ? 'loc' : 'video');
    }
  };
  Box.prototype.run = function () {
    var q = this.input.value, out = this.out; out.textContent = ''; this.cur = -1;
    this.input.removeAttribute('aria-activedescendant');
    if (this.count) this.count.textContent = '';
    if (!norm(q).trim()) { if (this.onEmpty) this.onEmpty(); return; }
    var r = search(q), self = this;
    var msg = r.hits.length ? r.hits.length + '件見つかりました。' + (r.hits.length > this.limit && !this.all ? '上から ' + this.limit + '件を出しています。' : '') : '見つかりませんでした。';
    out.append(h('p', { class: 'res-count', role: 'status', text: msg }));
    if (!r.hits.length) {
      var none = h('div', { class: 'res-none' }, [h('p', { text: '別の言葉でためしてください。たとえば、こんな言い方です。' })]);
      var chips = h('div', { class: 'chips' });
      ['余白', '戻す', '写真', '反映されない', '押せない', 'スマホ'].forEach(function (w) { chips.append(h('button', { type: 'button', 'data-q': w, text: w })); });
      none.append(chips);
      none.append(h('p', { text: 'それでも見つからないときは、Claude Code にこう聞いてみてください。' }));
      none.append(h('p', { class: 'phrase', text: '「design-tuner で「' + q.trim().slice(0, 30) + '」をするには、どうすればいいですか？」' }));
      out.append(none); return;
    }
    var show = this.all ? r.hits : r.hits.slice(0, this.limit);
    show.forEach(function (e, i) { out.append(card(e, r.terms, self.idp + i)); });
    if (r.hits.length > show.length) {
      var more = h('div', { class: 'res-act' }, [h('button', { type: 'button', 'data-more': '1', text: 'ほかの' + (r.hits.length - show.length) + '件も出す' })]);
      if (this.idp === 'rh') more.append(h('button', { type: 'button', 'data-open': '1', text: '大きな画面で見る' }));
      out.append(more);
    }
    out.setAttribute('role', 'listbox');
    this.select(0);
  };

  /* トップの検索欄 */
  var hero = $('#q-hero');
  var heroBox = hero && new Box(hero, $('#res-hero'), null, LIMIT_HERO, 'rh');
  ['余白', '戻す', '反映されない', '押せない', '消えた', 'スマホ', '文字 大きく', 'ショートカット'].forEach(function (w) {
    var b = h('button', { type: 'button', text: w });
    b.addEventListener('click', function () { hero.value = w; heroBox.all = false; heroBox.run(); hero.focus({ preventScroll: true }); });
    $('#chips-hero').append(b);
  });

  /* ダイアログ */
  var dlg = null, dbox = null, opener = null;
  function makeDialog() {
    var input = h('input', { type: 'search', id: 'q-dlg', placeholder: '例：余白、戻す、反映されない', autocomplete: 'off', enterkeyhint: 'search', role: 'combobox', 'aria-expanded': 'true', 'aria-controls': 'res-dlg', 'aria-label': 'やりたいこと・困っていることを入力' });
    var close = h('button', { type: 'button', class: 'help-x', 'aria-label': '閉じる', text: '×' });
    var body = h('div', { class: 'help-body', id: 'res-dlg' });
    var keys = h('div', { class: 'help-keys' }); keys.innerHTML = '<kbd>↑</kbd><kbd>↓</kbd> で選ぶ　<kbd>Enter</kbd> でその場所へ　<kbd>Esc</kbd> で閉じる';
    dlg = h('dialog', { id: 'help', 'aria-labelledby': 'help-ttl' }, [h('div', { class: 'help-in' }, [
      h('div', { class: 'help-top' }, [h('h2', { id: 'help-ttl', text: 'ヘルプ：知りたいことを探す' }), close]),
      h('div', { class: 'help-q' }, [h('label', { for: 'q-dlg', class: 'help-lab', text: 'やりたいこと・困っていることを入力' }), input]), body, keys])]);
    document.body.append(dlg);
    dbox = new Box(input, body, null, LIMIT_DIALOG, 'rd');
    dbox.onEmpty = function () {
      var p = h('p', { class: 'res-count', text: 'よく調べる言葉：' }), chips = h('div', { class: 'chips' });
      ['余白', '戻す', '反映されない', '押せない', '消えた', 'スマホ', '文字 大きく', 'ショートカット'].forEach(function (w) { chips.append(h('button', { type: 'button', 'data-q': w, text: w })); });
      body.append(p, chips);
    };
    close.addEventListener('click', function () { closeDialog(false); });
    dlg.addEventListener('click', function (ev) { if (ev.target === dlg) closeDialog(false); });
    dlg.addEventListener('close', function () { if (opener && opener.focus) { try { opener.focus(); } catch (x) {} } });
  }
  function openDialog(q, from) {
    if (!dlg) makeDialog();
    opener = from || document.activeElement;
    if (!dlg.open) dlg.showModal();
    dbox.input.value = q || ''; dbox.all = false; dbox.run();
    dbox.input.focus(); dbox.input.select();
  }
  function closeDialog(keepFocus) {
    if (dlg && dlg.open) { if (keepFocus) opener = null; dlg.close(); }
  }
  $('#help-open').addEventListener('click', function (ev) { openDialog('', ev.currentTarget); });
  document.addEventListener('keydown', function (ev) {
    if (ev.key !== '/' || ev.ctrlKey || ev.metaKey || ev.altKey || ev.isComposing) return;
    var a = document.activeElement, t = a && a.tagName;
    if (t === 'INPUT' || t === 'TEXTAREA' || t === 'SELECT' || (a && a.isContentEditable)) return;
    if (dlg && dlg.open) return;
    ev.preventDefault(); openDialog('', a);
  });

  /* ---------- パネルのヘルプ全項目（help-data.js から作る） ---------- */
  var helpBuilt = false;
  function ensureHelpList() {
    if (helpBuilt) return; helpBuilt = true;
    var box = $('#panel-help-list'); if (!box) return;
    var cat = '';
    D.help.forEach(function (e, i) {
      if (e[0] !== cat) { cat = e[0]; box.append(h('h3', { text: cat })); }
      var d = h('details', { class: 'ph', id: 'h-' + i }), s = h('summary', { text: e[1] });
      if (e[3]) s.append(' ', h('kbd', { text: e[3] }));
      var ol = h('ol'); e[2].forEach(function (x) { ol.append(h('li', { text: x })); });
      d.append(s, ol); box.append(d);
    });
  }
  ensureHelpList();

  /* ---------- 「Claude Code への言い方」などのコピー（data-text 付きボタン） ---------- */
  var live = $('#live');
  document.addEventListener('click', function (ev) {
    var btn = ev.target.closest && ev.target.closest('button.copy[data-text]'); if (!btn) return;
    var text = btn.dataset.text, old = btn.dataset.label || btn.textContent; btn.dataset.label = old;
    function done(ok) {
      btn.textContent = ok ? 'コピーしました' : 'コピーできませんでした'; btn.classList.toggle('done', ok);
      if (live) live.textContent = ok ? 'コピーしました' : 'コピーできませんでした';
      setTimeout(function () { btn.textContent = old; btn.classList.remove('done'); if (live) live.textContent = ''; }, 2200);
    }
    function fb() { var ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;opacity:0'; document.body.append(ta); ta.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (x) {} ta.remove(); return ok; }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(fb()); });
    else done(fb());
  });
  window.__guideSearch = search;   // 動作確認用
})();
