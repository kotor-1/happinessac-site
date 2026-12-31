/* オンラインパーソナル（online-personal.html）
   1. 練習の映像：いま映っている練習の名前と、進み具合を出す
   2. 申し込みフォーム：体験フォームと同じ受付プログラムに、種類「質問」として送る。
      内容の1行目に「【オンラインパーソナルの申し込み】」と入るので、表とメールで見分けられる */
(function () {
  'use strict';
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  /* ---------- 練習の映像 ---------- */
  (function () {
    var box = document.querySelector('[data-reel]'); if (!box) return;
    var v = box.querySelector('video'), name = box.querySelector('.on-reel__name'), bar = box.querySelector('.on-reel__bar'), btn = box.querySelector('.on-reel__btn');
    var M = JSON.parse(box.getAttribute('data-marks')), END = +box.getAttribute('data-end'), cur = -1, stopped = false, seen = true;
    var fills = M.map(function () { var li = el('li'), i = el('i'); li.appendChild(i); bar.appendChild(li); return i; });
    function paint() {
      var t = v.currentTime, i = 0; while (i < M.length - 1 && t >= M[i + 1][1] - 0.02) i++;
      if (i !== cur) { cur = i; name.textContent = M[i][0]; }
      var a = M[i][1], b = i < M.length - 1 ? M[i + 1][1] : END;
      fills.forEach(function (f, k) { f.style.transform = 'scaleX(' + (k < i ? 1 : k > i ? 0 : Math.min(1, Math.max(0, (t - a) / (b - a)))) + ')'; });
    }
    function loop() { paint(); if (!v.paused) requestAnimationFrame(loop); }
    function face() { btn.classList.toggle('is-stopped', v.paused); btn.setAttribute('aria-label', v.paused ? '動画を再生する' : '動画を止める'); }
    function go() { var p = v.play(); if (p && p.catch) p.catch(face); }
    v.muted = true; v.addEventListener('play', function () { face(); loop(); }); v.addEventListener('pause', face);
    btn.hidden = false; btn.addEventListener('click', function () { stopped = !v.paused; if (stopped) v.pause(); else go(); });
    stopped = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); // 動きを減らす設定の人には、押すまで流さない
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { seen = es[es.length - 1].isIntersecting; if (!seen) v.pause(); else if (!stopped) go(); }).observe(box);
    paint(); face(); if (!stopped) go();
  })();

  /* ---------- 申し込みフォーム ---------- */
  var form = document.getElementById('online-form'); if (!form) return;
  var ENDPOINT = form.getAttribute('data-endpoint') || '', DEMO = form.hasAttribute('data-demo'), T0 = Date.now(), started = false, sending = false;
  var ID = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : 'i' + T0 + Math.random().toString(36).slice(2);
  function $(s, r) { return (r || form).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || form).querySelectorAll(s)); }
  function val(n) { var e = $('[name="' + n + '"]:checked'); return e ? e.value : ''; }
  function text(id) { return $('#' + id).value.replace(/\s+/g, ' ').trim(); }
  function track(n, p) { try { if (typeof window.gtag === 'function') window.gtag('event', n, p); } catch (e) {} }
  function mailOk(s) { return /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]{2,}$/.test(s); }
  function adult() { return val('grade') === '18歳以上'; }
  function events() { return $$('[name="event"]:checked').map(function (e) { return e.value; }); }

  function checks() {
    var c = [['on-grade', !!val('grade')], ['on-ev', !!events().length], ['on-name', !!text('on-name')]];
    if (!adult()) c.push(['on-guardian', !!text('on-guardian')]);
    return c.concat([['on-mail', mailOk(text('on-mail'))], ['on-agreebox', $('#on-agree').checked]]);
  }
  function progress() {
    var c = checks(), left = c.filter(function (x) { return !x[1]; }).length, ok = {}; c.forEach(function (x) { ok[x[0]] = x[1]; });
    $('.tk-lane__track').style.setProperty('--p', (1 - left / c.length).toFixed(3)); $('.tk-lane__text').textContent = left ? 'あと' + left + 'つ' : 'あとは送るだけ';
    ['on-grade', 'on-ev', 'on-agreebox'].forEach(function (id) { $('#' + id).classList.toggle('is-done', !!ok[id]); });
    $('#on-contact').classList.toggle('is-done', !!(ok['on-name'] && ok['on-mail'] && (adult() || ok['on-guardian'])));
  }
  function mode() { var a = adult(); $('#on-guardian-f').hidden = a; $('#on-minor').hidden = a; $('#on-name-l').textContent = a ? 'お名前（ひらがな）' : '選手のお名前（ひらがな）'; $('#on-mail-l').textContent = a || !val('grade') ? 'メールアドレス' : '保護者の方のメールアドレス'; progress(); }

  var MSG = { 'on-grade': '学年を選んでください。', 'on-ev': '種目を選んでください。', 'on-name': 'お名前を入れてください。', 'on-guardian': '保護者の方のお名前を入れてください。', 'on-mail': 'メールアドレスを確認してください。', 'on-agreebox': '確認のチェックを入れてください。' };
  function host(id) { var e = $('#' + id); return e.closest('.tk-field') || e; }
  function unmark(h) { var p = h && $('.tk-err', h); if (p) p.remove(); if (h) h.classList.remove('tk-bad'); }
  function validate() {
    $$('.tk-bad').forEach(unmark); var bad = checks().filter(function (x) { return !x[1]; }).map(function (x) { return x[0]; });
    bad.forEach(function (id) { var h = host(id), p = el('p', 'tk-err', MSG[id]); p.setAttribute('role', 'alert'); h.appendChild(p); h.classList.add('tk-bad'); });
    if (bad.length) { var h = host(bad[0]), f = $('input,textarea', h); window.scrollTo({ top: h.getBoundingClientRect().top + window.pageYOffset - (window.innerWidth < 960 ? 76 : 166), behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); if (f) f.focus({ preventScroll: true }); }
    return !bad.length;
  }

  function body() {
    var from = '', who = text('on-name') + (adult() ? '（18歳以上）' : ' さん（' + val('grade') + '）'), memo = $('#on-memo').value.trim(); try { from = sessionStorage.getItem('ha.from') || ''; } catch (e) {}
    return { action: 'apply', id: ID, ms: Date.now() - T0, homepage: $('[name="homepage"]').value, kind: '質問', place: '', kids: [], days: [], consult: false, guardian: adult() ? text('on-name') : text('on-guardian'), mail: text('on-mail'), tel: '', know: val('know'),
      memo: ['【オンラインパーソナルの申し込み】', '選手　' + who, '種目　' + events().join('、')].concat(memo ? ['', memo] : []).join('\n').slice(0, 1000), agree: true, from: from };
  }
  function busy(on) { sending = on; var b = $('.tk-send'); b.disabled = on; $('b', b).textContent = on ? '送っています' : '月5,500円で申し込む'; }
  function fail(msg) { var p = $('#on-fail'); p.textContent = msg; p.hidden = false; }
  function send(b) {
    if (DEMO) return new Promise(function (r) { setTimeout(function () { r({ ok: true, mailed: true }); }, 900); });
    var c = window.AbortController ? new AbortController() : null, t = setTimeout(function () { if (c) c.abort(); }, 45000);
    return fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(b), signal: c ? c.signal : undefined, redirect: 'follow' }).then(function (r) { return r.json(); }).finally(function () { clearTimeout(t); });
  }
  function done(b, r) {
    var d = document.getElementById('on-done'), dl = d.querySelector('dl'), L = b.memo.split('\n'); dl.textContent = '';
    [['選手', L[1].slice(3)], ['種目', L[2].slice(3)], ['料金', '月額5,500円（税込）']].forEach(function (x) { dl.appendChild(el('dt', '', x[0])); dl.appendChild(el('dd', '', x[1])); });
    document.getElementById('on-next').textContent = '内容を確認して、' + b.mail + ' に、お支払いの方法とBANDの招待をお送りします。';
    document.getElementById('on-mailnote').textContent = r.mailed ? '確認のメールを送りました。happiness.ac1@gmail.com から届きます。見当たらないときは、迷惑メールのフォルダも見てください。' : '確認のメールを送れませんでした。メールアドレスが違うかもしれません。お手数ですが、LINEからご連絡ください。';
    form.hidden = true; d.hidden = false; d.querySelector('h2').focus({ preventScroll: true }); document.getElementById('apply').scrollIntoView({ block: 'start' });
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault(); if (sending) return; $('#on-fail').hidden = true; if (!validate()) return; var b = body(); busy(true);
    send(b).then(function (r) {
      busy(false); if (r && r.ok) { track('online_apply', { form_kind: 'オンライン' }); done(b, r); return; }
      if (r && r.code === 'fast') T0 -= 5000; fail((r && r.message) || '送れませんでした。もう一度押してください。');
    }).catch(function () { busy(false); fail('つながりませんでした。電波のよいところで、もう一度押してください。それでも送れないときは、LINEからご連絡ください。'); });
  });
  form.addEventListener('input', function (e) { var h = e.target.closest('.tk-bad'); if (h) unmark(h); progress(); });
  form.addEventListener('change', function (e) { if (!started) { started = true; track('online_form_start', {}); } var h = e.target.closest('.tk-bad'); if (h) unmark(h); if (e.target.name === 'grade') mode(); else progress(); });
  // もう一度押すと外れる（どこで知りましたか）
  $$('[name="know"]').forEach(function (r) { r.addEventListener('click', function () { if (r.dataset.on) { r.checked = false; delete r.dataset.on; } else { $$('[name="know"]').forEach(function (x) { delete x.dataset.on; }); r.dataset.on = '1'; } }); });
  mode();
})();
