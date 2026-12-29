/* 体験・問い合わせフォーム（contact.html）
   送り先は Googleスプレッドシート「HappinessAC ホームページの数字と体験申し込み」の受付プログラム。
   練習が休みの日・受付の停止は、そのスプレッドシートの「休みの日」「設定」で変えられる。 */
(function () {
  'use strict';
  var form = document.getElementById('taiken-form');
  if (!form) return;
  var ENDPOINT = form.getAttribute('data-endpoint') || '', DEMO = form.hasAttribute('data-demo');
  var YOUBI = '日月火水木金土', T0 = Date.now(), started = false, sending = false;
  var ID = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : 'i' + T0 + Math.random().toString(36).slice(2);
  // 曜日と時間。「クラス・会費」のページと同じ（0=日 … 6=土）。4月に時間割が変わるときは、受付プログラムの WEEK と一緒に直す
  var TIMES = {
    '秦野': {
      young: { 6: ['16:30', '17:45'] },
      child: { 2: ['17:30', '19:00'], 3: ['17:30', '19:00'], 4: ['17:00', '18:30'], 6: ['17:00', '18:30'] },
      teen: { 2: ['17:30', '19:45'], 3: ['17:30', '19:45'], 4: ['17:00', '20:00'], 6: ['17:00', '20:00'] }
    },
    '大和': { child: { 6: ['17:00', '18:00'], 0: ['17:30', '19:00'] }, teen: { 6: ['17:00', '19:00'], 0: ['17:30', '19:30'] } }
  };
  var rule = { start: form.getAttribute('data-start') || '', span: 28, end: '2027-03-31', off: (form.getAttribute('data-off') || '').split(',').filter(Boolean).map(function (d) { return d.trim().split(' '); }) };

  function $(s, r) { return (r || form).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || form).querySelectorAll(s)); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function val(name) { var e = $('[name="' + name + '"]:checked'); return e ? e.value : ''; }
  function kind() { return val('kind'); }
  function group(g) { return g === '未就学' ? 'young' : /^小/.test(g) ? 'child' : g ? 'teen' : ''; }
  function track(name, p) { try { if (typeof window.gtag === 'function') window.gtag('event', name, p); } catch (e) {} }

  /* ---------- 日にち ---------- */
  function list() { // 日本の日付で、明後日から
    var place = val('place'), g = val('grade'), t = (TIMES[place] || {})[group(g)], out = [];
    if (!t || (place === '大和' && g === '高校生以上')) return out;
    var d = new Date(Date.now() + 9 * 36e5), first = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
    var from = rule.start ? Math.max(first + 2 * 864e5, Date.parse(rule.start + 'T00:00:00Z')) : first + 2 * 864e5;
    for (var i = 0; i < rule.span; i++) {
      var x = new Date(from + i * 864e5), iso = x.toISOString().slice(0, 10), h = t[x.getUTCDay()];
      if (!h || iso > rule.end) continue;
      if (rule.off.some(function (o) { return o[0] === iso && (o[1] === '全部' || o[1] === place); })) continue;
      out.push({ date: iso, md: (x.getUTCMonth() + 1) + '/' + x.getUTCDate(), y: YOUBI[x.getUTCDay()], a: h[0], b: h[1] });
    }
    return out;
  }
  function drawDays() {
    var box = $('#tk-daybox'), note = $('#tk-daynote'), place = val('place'), g = val('grade'), had = $$('[name="day"]:checked').map(function (e) { return e.value; }), consult = !!$('[name="consult"]:checked');
    box.textContent = ''; note.hidden = true;
    var wait = $('#tk-days .tk-hint'); wait.hidden = !(place && g);
    if (!place || !g) { note.textContent = (g ? '会場' : place ? '学年' : '学年と会場') + 'を選ぶと、日にちが出ます。'; note.hidden = false; return; }
    if (place === '平塚') { wait.hidden = true; note.textContent = '平塚クラスは2027年の春に始まる予定です。3月に体験会を2回行います。日にちが決まったら、メールでお知らせします。'; note.hidden = false; return; }
    var a = list();
    if (!a.length) { wait.hidden = true; note.textContent = place === '大和' && g === '未就学' ? '小学校に入る前のお子さまのクラスは、秦野の土曜にあります。大和をご希望の方は、このまま送ってください。ご相談のうえ決めます。' : place === '大和' && g === '高校生以上' ? '高校生以上の方のクラスは、秦野にあります。大和をご希望の方は、このまま送ってください。ご相談のうえ決めます。' : '日にちは、メールでご相談して決めます。このまま送ってください。'; note.hidden = false; return; }
    a.forEach(function (d) {
      var l = el('label', 'tk-opt'), i = el('input'), s = el('span'), b = el('b', '', d.md); i.type = 'checkbox'; i.name = 'day'; i.value = d.date + ' ' + d.a; i.checked = had.indexOf(i.value) >= 0;
      i.setAttribute('aria-label', d.md + '（' + d.y + '）' + d.a + 'から' + d.b + 'まで'); b.appendChild(el('i', '', d.y)); s.appendChild(b); s.appendChild(el('small', '', d.a + '–' + d.b)); l.appendChild(i); l.appendChild(s); box.appendChild(l);
    });
    var l = el('label', 'tk-opt tk-wide'), i = el('input'), s = el('span', '', 'この中に行ける日がない・相談したい'); i.type = 'checkbox'; i.name = 'consult'; i.checked = consult; l.appendChild(i); l.appendChild(s); box.appendChild(l);
    if (place === '秦野' && /^小[1-4]$/.test(g)) { note.textContent = '土曜の16:30から17:45には、小学4年生までの「総合クラス」もあります。こちらがよい方は、「質問・伝えておきたいこと」に書いてください。'; note.hidden = false; }
    limit();
  }
  function limit() { var on = $$('[name="day"]:checked').length; $$('[name="day"]').forEach(function (e) { e.disabled = on >= 3 && !e.checked; }); }
  function free() { return val('place') === '平塚' || !list().length; }

  /* ---------- きょうだい・お友だち ---------- */
  var n = 0;
  function addKid() {
    if ($$('.tk-more').length >= 4) return;
    n++; var w = el('div', 'tk-more'), a = el('div', 'tk-field'), la = el('label', '', 'お名前（ひらがな）'), ia = el('input'), b = el('div', 'tk-field'), lb = el('label', '', '学年'), sb = el('select'), x = el('button', 'tk-x', '消す');
    ia.type = 'text'; ia.id = 'tk-kid' + n; ia.maxLength = 40; ia.autocomplete = 'off'; la.htmlFor = ia.id; ia.setAttribute('data-kid', ''); sb.id = 'tk-kg' + n; lb.htmlFor = sb.id; sb.setAttribute('data-grade', '');
    sb.appendChild(new Option('選ぶ', '')); $$('[name="grade"]').forEach(function (g) { sb.appendChild(new Option(g.value, g.value)); });
    x.type = 'button'; x.addEventListener('click', function () { w.remove(); $('#tk-add').hidden = false; $('#tk-add').focus(); });
    a.appendChild(la); a.appendChild(ia); b.appendChild(lb); b.appendChild(sb); w.appendChild(a); w.appendChild(b); w.appendChild(x); $('#tk-kids').appendChild(w); ia.focus();
    $('#tk-add').hidden = $$('.tk-more').length >= 4;
  }

  /* ---------- 進み具合 ---------- */
  function mailOk(s) { return /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]{2,}$/.test(s); }
  function text(id) { return $('#' + id).value.replace(/\s+/g, ' ').trim(); }
  function checks() {
    var c = [['tk-guardian', !!text('tk-guardian')], ['tk-mail', mailOk(text('tk-mail'))]];
    if (kind() === '質問') return [['tk-memo', !!text('tk-memo')]].concat(c);
    return [['tk-grade', !!val('grade')], ['tk-place', !!val('place')], ['tk-days', !!val('place') && !!val('grade') && (free() || !!$$('[name="day"]:checked').length || !!$('[name="consult"]:checked'))], ['tk-name', !!text('tk-name')]].concat(c, [['tk-agreebox', $('#tk-agree').checked]]);
  }
  function progress() {
    var c = checks(), left = c.filter(function (x) { return !x[1]; }).length;
    $('.tk-lane__track').style.setProperty('--p', (1 - left / c.length).toFixed(3));
    $('.tk-lane__text').textContent = left ? 'あと' + left + 'つ' : 'あとは送るだけ';
    var ok = {}; c.forEach(function (x) { ok[x[0]] = x[1]; });
    ['tk-grade', 'tk-place', 'tk-days'].forEach(function (id) { $('#' + id).classList.toggle('is-done', !!ok[id]); });
    $('#tk-contact').classList.toggle('is-done', !!(ok['tk-guardian'] && ok['tk-mail'] && (kind() === '質問' || ok['tk-name'])));
  }
  function mode() {
    var q = kind() === '質問';
    $$('[data-only="体験"]').forEach(function (e) { e.hidden = q; });
    $('#tk-memolabel').textContent = q ? '質問の内容' : '質問・伝えておきたいこと'; $('#tk-memohint').hidden = q; $('#tk-memosmall').hidden = q;
    $('#tk-memo').placeholder = q ? '' : 'ケガや体調のこと、いましているスポーツなど';
    var memo = $('#tk-memobox'), contact = $('#tk-contact'); if (q) contact.parentNode.insertBefore(memo, contact); else $('#tk-know').after(memo);
    $('#tk-contact .tk-no span').textContent = q ? '2' : '4'; $('#tk-memono').hidden = !q; $('.tk-send b').textContent = q ? '質問を送る' : '体験を申し込む';
    drawDays(); progress();
  }

  /* ---------- 足りないところ ---------- */
  var MSG = { 'tk-memo': '質問の内容を入れてください。', 'tk-guardian': 'お名前を入れてください。', 'tk-mail': 'メールアドレスを確認してください。', 'tk-grade': '学年を選んでください。', 'tk-place': '会場を選んでください。', 'tk-days': '行きたい日を選んでください。', 'tk-name': 'お子さまのお名前を入れてください。', 'tk-agreebox': '確認のチェックを入れてください。' };
  function host(id) { var e = $('#' + id); return e.closest('.tk-field') || e; }
  function mark(id, msg) { var h = host(id), p = $('.tk-err', h); if (!p) { p = el('p', 'tk-err'); p.setAttribute('role', 'alert'); h.appendChild(p); } p.textContent = msg; h.classList.add('tk-bad'); }
  function unmark(h) { var p = h && $('.tk-err', h); if (p) p.remove(); if (h) h.classList.remove('tk-bad'); }
  function validate() {
    $$('.tk-bad').forEach(unmark); var bad = checks().filter(function (x) { return !x[1]; }).map(function (x) { return x[0]; });
    if (kind() === '体験') $$('.tk-more').forEach(function (w) { var i = $('[data-kid]', w), s = $('[data-grade]', w); if (!i.value.trim() || !s.value) { mark(i.id, 'お名前と学年を入れてください。'); bad.push(i.id); } });
    var tel = text('tk-tel').replace(/[^\d]/g, ''); if (tel && (tel.length < 10 || tel.length > 11)) { mark('tk-tel', '電話番号を確認してください。'); bad.push('tk-tel'); }
    bad.forEach(function (id) { if (MSG[id] && (id !== 'tk-days' || (val('place') && val('grade')))) mark(id, MSG[id]); });
    bad = bad.filter(function (id) { return !$('#' + id).hidden; });
    if (bad.length) { var h = host(bad[0]), top = h.getBoundingClientRect().top + window.pageYOffset - 90; window.scrollTo({ top: top, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); var f = $('input:not([type=hidden]),textarea,select', h); if (h.matches('input,textarea,select')) f = h; if (f) f.focus({ preventScroll: true }); }
    return !bad.length;
  }

  /* ---------- 送る ---------- */
  function body() {
    var q = kind() === '質問', kids = q ? [] : [{ name: text('tk-name'), grade: val('grade') }].concat($$('.tk-more').map(function (w) { return { name: $('[data-kid]', w).value.trim(), grade: $('[data-grade]', w).value }; })), from = '';
    try { from = sessionStorage.getItem('ha.from') || ''; } catch (e) {}
    return { action: 'apply', id: ID, ms: Date.now() - T0, homepage: $('[name="homepage"]').value, kind: kind(), place: q ? '' : val('place'), kids: kids, days: q ? [] : $$('[name="day"]:checked').map(function (e) { var p = e.value.split(' '); return { date: p[0], time: p[1] }; }), consult: !q && (free() || !!$('[name="consult"]:checked')), guardian: text('tk-guardian'), mail: text('tk-mail'), tel: text('tk-tel'), know: val('know'), memo: $('#tk-memo').value.trim(), agree: q || $('#tk-agree').checked, from: from };
  }
  function busy(on) { sending = on; var b = $('.tk-send'); b.disabled = on; $('b', b).textContent = on ? '送っています' : kind() === '質問' ? '質問を送る' : '体験を申し込む'; }
  function fail(msg) { var p = $('#tk-fail'); p.textContent = msg; p.hidden = false; }
  function send(b) {
    if (DEMO) return new Promise(function (r) { setTimeout(function () { r({ ok: true, no: '見本', mailed: true }); }, 900); });
    var c = window.AbortController ? new AbortController() : null, t = setTimeout(function () { if (c) c.abort(); }, 45000);
    return fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(b), signal: c ? c.signal : undefined, redirect: 'follow' }).then(function (r) { return r.json(); }).finally(function () { clearTimeout(t); });
  }
  function dayText() { return $$('[name="day"]:checked').map(function (e) { return e.getAttribute('aria-label').replace(/から.*/, '〜'); }).join('、'); }
  function done(b, r) {
    var d = document.getElementById('tk-done'), dl = $('dl', d), q = b.kind === '質問'; dl.textContent = '';
    function row(k, v) { if (v) { dl.appendChild(el('dt', '', k)); dl.appendChild(el('dd', '', v)); } }
    $('h2', d).textContent = q ? '質問を受け付けました' : '体験の申し込みを受け付けました';
    $('#tk-next', d).textContent = q ? '内容を確認して、' + b.mail + ' にご連絡します。' : b.place === '平塚' ? '3月の体験会の日が決まったら、' + b.mail + ' にお知らせします。' : '日にちを確認して、' + b.mail + ' にご連絡します。';
    $('#tk-mailnote', d).textContent = r.mailed ? '確認のメールを送りました。happiness.ac1@gmail.com から届きます。見当たらないときは、迷惑メールのフォルダも見てください。' : '確認のメールを送れませんでした。メールアドレスが違うかもしれません。お手数ですが、LINEからご連絡ください。';
    if (!q) { row('会場', b.place); row('行きたい日', b.place === '平塚' ? '' : dayText() || '相談して決めます'); row('お子さま', b.kids.map(function (k) { return k.name + ' さん（' + k.grade + '）'; }).join('、')); }
    row('お名前', b.guardian + ' 様'); form.hidden = true; d.hidden = false; $('h2', d).focus({ preventScroll: true }); document.getElementById('form').scrollIntoView({ block: 'start' });
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault(); if (sending) return; $('#tk-fail').hidden = true; if (!validate()) return;
    var b = body(); busy(true);
    send(b).then(function (r) {
      busy(false);
      if (r && r.ok) { track('generate_lead', { form_kind: b.kind, form_place: b.place }); done(b, r); return; }
      if (r && r.code === 'fast') T0 -= 5000;
      if (r && r.code === 'day') load();
      fail((r && r.message) || '送れませんでした。もう一度押してください。');
    }).catch(function () { busy(false); fail('つながりませんでした。電波のよいところで、もう一度押してください。それでも送れないときは、LINEからご連絡ください。'); });
  });

  form.addEventListener('input', function (e) { var h = e.target.closest('.tk-bad'); if (h) unmark(h); progress(); });
  form.addEventListener('change', function (e) {
    var t = e.target; if (!started) { started = true; track('taiken_form_start', { form_kind: kind() }); }
    var h = t.closest('.tk-bad'); if (h) unmark(h);
    if (t.name === 'kind') mode(); else if (t.name === 'place' || t.name === 'grade') drawDays();
    if (t.name === 'day') { limit(); var c = $('[name="consult"]'); if (c && t.checked) c.checked = false; } if (t.name === 'consult' && t.checked) { $$('[name="day"]:checked').forEach(function (x) { x.checked = false; }); limit(); }
    progress();
  });
  $('#tk-add').addEventListener('click', addKid);
  // もう一度押すと外れる（どこで知りましたか）
  $$('[name="know"]').forEach(function (r) { r.addEventListener('click', function () { if (r.dataset.on) { r.checked = false; delete r.dataset.on; progress(); } else { $$('[name="know"]').forEach(function (x) { delete x.dataset.on; }); r.dataset.on = '1'; } }); });

  /* ---------- 休みの日・受付の停止を読む ---------- */
  function load() {
    if (DEMO || !ENDPOINT) return;
    fetch(ENDPOINT).then(function (r) { return r.json(); }).then(function (r) {
      if (!r || !r.ok) return; rule = { start: r.start || rule.start, span: r.span || 28, end: r.end || rule.end, off: r.off || [] }; drawDays(); progress();
      if (!r.open) { fail('ただいま、フォームの受付を止めています。LINEからご連絡ください。'); $('.tk-send').disabled = true; }
    }).catch(function () {});
  }
  // ほかのページから会場や用件を指定して開く（contact.html?place=hiratsuka#form など）
  var q = new URLSearchParams(location.search), P = { hadano: '秦野', yamato: '大和', hiratsuka: '平塚' }[q.get('place')], K = q.get('kind');
  if (P) { var pe = $('[name="place"][value="' + P + '"]'); if (pe) pe.checked = true; }
  if (K === 'question' || K === 'online') { $('[name="kind"][value="質問"]').checked = true; if (K === 'online') $('#tk-memo').value = 'オンラインパーソナルについて\n'; }
  mode(); load();
})();
