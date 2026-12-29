/* 体験・問い合わせフォーム（contact.html）
   送り先は Googleスプレッドシート「HappinessAC ホームページの数字と体験申し込み」の受付プログラム。
   練習が休みの日・日にちの決まった体験会・受付の停止は、そのスプレッドシートの「休みの日」「体験会の日」「設定」で変えられる。 */
(function () {
  'use strict';
  var form = document.getElementById('taiken-form');
  if (!form) return;
  var ENDPOINT = form.getAttribute('data-endpoint') || '', DEMO = form.hasAttribute('data-demo');
  var YOUBI = '日月火水木金土', T0 = Date.now(), started = false, sending = false;
  var ID = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : 'i' + T0 + Math.random().toString(36).slice(2);
  // 曜日と時間。「クラス・会費」のページと同じ（0=日 … 6=土）。4月に時間割が変わるときは、受付プログラムの CLASSES と一緒に直す
  // n は名前、s は説明、g は選べる学年、t は曜日ごとの時間。選べるクラスが2つ以上ある学年は、先にクラスを選ぶ
  var CLASSES = {
    '秦野': [
      { n: '通常クラス', s: '走る・跳ぶ・投げる', g: /^小/, t: { 2: ['17:30', '19:00'], 3: ['17:30', '19:00'], 4: ['17:00', '18:30'], 6: ['17:00', '18:30'] } },
      { n: 'アスリートクラス', s: '競技志向・長めの練習', g: /^小/, t: { 2: ['17:30', '19:45'], 3: ['17:30', '19:45'], 4: ['17:00', '20:00'], 6: ['17:00', '20:00'] } },
      { n: '総合クラス', s: '小学4年生まで・土曜だけ', g: /^(未就学|小[1-4])$/, t: { 6: ['16:30', '17:45'] } },
      { n: '中高生クラス', s: '', g: /^[中高]/, t: { 2: ['17:30', '19:45'], 3: ['17:30', '19:45'], 4: ['17:00', '20:00'], 6: ['17:00', '20:00'] } }
    ],
    '大和': [
      { n: '小学生クラス', s: '走る・跳ぶ・投げる', g: /^小/, t: { 6: ['17:00', '18:00'], 0: ['17:30', '19:00'] } },
      { n: 'アスリートクラス', s: '競技志向・長めの練習', g: /^小/, t: { 6: ['17:00', '19:00'], 0: ['17:30', '19:30'] } },
      { n: '中学生クラス', s: '', g: /^中/, t: { 6: ['17:00', '19:00'], 0: ['17:30', '19:30'] } }
    ]
  };
  var rule = { start: form.getAttribute('data-start') || '', span: 28, end: '2027-03-31', off: rows('data-off'), trial: rows('data-trial') };

  function rows(name) { return (form.getAttribute(name) || '').split(',').filter(Boolean).map(function (d) { return d.trim().split(' '); }); }
  function $(s, r) { return (r || form).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || form).querySelectorAll(s)); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function val(name) { var e = $('[name="' + name + '"]:checked'); return e ? e.value : ''; }
  function kind() { return val('kind'); }
  function group(g) { return g === '未就学' ? 'young' : /^小/.test(g) ? 'child' : g ? 'teen' : ''; }
  function track(name, p) { try { if (typeof window.gtag === 'function') window.gtag('event', name, p); } catch (e) {} }

  /* ---------- 日にち ---------- */
  function today() { return new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10); } // 日本の日付
  function closed(iso, place) { return rule.off.some(function (o) { return o[0] === iso && (o[1] === '全部' || o[1] === place); }); }
  // 日にちの決まった体験会（平塚）。1つが [日にち, 会場, クラス, はじまり, おわり]。中学生からはアドバンスだけ
  function trials(all) {
    var place = val('place'), g = group(val('grade')), t = today();
    return rule.trial.filter(function (x) { return x[1] === place && x[0] > t && !closed(x[0], place) && (all || (g === 'child' || (g === 'teen' && x[2] !== 'ベーシック'))); });
  }
  function md(iso) { var x = new Date(iso + 'T00:00:00Z'); return { md: (x.getUTCMonth() + 1) + '/' + x.getUTCDate(), long: (x.getUTCMonth() + 1) + '月' + x.getUTCDate() + '日', y: YOUBI[x.getUTCDay()] }; }
  function classes() { var g = val('grade'); return (CLASSES[val('place')] || []).filter(function (c) { return c.g.test(g); }); }
  function cls() { var a = classes(), n = val('cls'); return a.filter(function (c) { return c.n === n; })[0] || a[0] || null; }
  // クラスの選択肢。学年か会場が変わったときだけ作り直す
  function drawClass() {
    var box = $('#tk-clsbox'), a = classes(), now = cls(); $('#tk-cls').hidden = a.length < 2; box.textContent = ''; if (a.length < 2) return;
    a.forEach(function (c) { var l = el('label', 'tk-opt'), i = el('input'), s = el('span'); i.type = 'radio'; i.name = 'cls'; i.value = c.n; i.checked = c === now; s.appendChild(el('b', '', c.n)); s.appendChild(el('small', '', c.s)); l.appendChild(i); l.appendChild(s); box.appendChild(l); });
  }
  function list() { // 日本の日付で、明後日から
    var place = val('place'), c = cls(), t = c && c.t, out = [];
    if (!t) return out;
    var d = new Date(Date.now() + 9 * 36e5), first = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
    var from = rule.start ? Math.max(first + 2 * 864e5, Date.parse(rule.start + 'T00:00:00Z')) : first + 2 * 864e5;
    for (var i = 0; i < rule.span; i++) {
      var x = new Date(from + i * 864e5), iso = x.toISOString().slice(0, 10), h = t[x.getUTCDay()];
      if (!h || iso > rule.end) continue;
      if (closed(iso, place)) continue;
      out.push({ date: iso, md: (x.getUTCMonth() + 1) + '/' + x.getUTCDate(), y: YOUBI[x.getUTCDay()], a: h[0], b: h[1] });
    }
    return out;
  }
  function drawDays() {
    var box = $('#tk-daybox'), note = $('#tk-daynote'), place = val('place'), g = val('grade'), had = $$('[name="day"]:checked').map(function (e) { return e.value; }), consult = !!$('[name="consult"]:checked');
    box.textContent = ''; note.hidden = true; box.classList.toggle('is-trial', place === '平塚');
    var wait = $('#tk-days .tk-hint'); wait.hidden = !(place && g); wait.textContent = '日にちは、3つまで選べます。練習が休みの日と重なったときは、別の日をご案内します。';
    if (place === '平塚') { drawTrials(box, note, wait, had, consult); return; }
    if (!place || !g) { note.textContent = (g ? '会場' : place ? '学年' : '学年と会場') + 'を選ぶと、日にちが出ます。'; note.hidden = false; return; }
    var a = list(), c = cls();
    if (!a.length) { wait.hidden = true; note.textContent = place === '大和' && g === '未就学' ? '小学校に入る前のお子さまのクラスは、秦野の土曜にあります。大和をご希望の方は、このまま送ってください。ご相談のうえ決めます。' : place === '大和' && g === '高校生以上' ? '高校生以上の方のクラスは、秦野にあります。大和をご希望の方は、このまま送ってください。ご相談のうえ決めます。' : '日にちは、メールでご相談して決めます。このまま送ってください。'; note.hidden = false; return; }
    a.forEach(function (d) {
      var l = el('label', 'tk-opt'), i = el('input'), s = el('span'), b = el('b', '', d.md); i.type = 'checkbox'; i.name = 'day'; i.value = d.date + ' ' + d.a + ' ' + c.n; i.checked = had.some(function (h) { return h.slice(0, 10) === d.date; });
      i.setAttribute('aria-label', d.md + '（' + d.y + '）' + d.a + 'から' + d.b + 'まで'); i.setAttribute('data-text', d.md + '（' + d.y + '）' + d.a + '〜' + d.b + ' ' + c.n); b.appendChild(el('i', '', d.y)); s.appendChild(b); s.appendChild(el('small', '', d.a + '–' + d.b)); l.appendChild(i); l.appendChild(s); box.appendChild(l);
    });
    box.appendChild(talk(consult));
    if (g === '未就学') { note.textContent = '小学校に入る前のお子さまは、土曜の「総合クラス」を体験します。'; note.hidden = false; }
    limit();
  }
  function talk(on) { var l = el('label', 'tk-opt tk-wide'), i = el('input'), s = el('span', '', 'この中に行ける日がない・相談したい'); i.type = 'checkbox'; i.name = 'consult'; i.checked = on; l.appendChild(i); l.appendChild(s); return l; }
  function drawTrials(box, note, wait, had, consult) {
    var g = val('grade'), all = trials(true), a = trials(), dates = [];
    (g ? a : all).forEach(function (x) { if (dates.indexOf(x[0]) < 0) dates.push(x[0]); }); dates.sort();
    wait.hidden = true; note.hidden = false;
    if (!all.length) { note.textContent = '平塚の体験会は終わりました。4月からの平塚クラスの体験をご希望の方は、このまま送ってください。ご相談のうえ、日にちを決めます。'; return; }
    if (!g) { note.textContent = '平塚の体験会は、' + dates.map(function (d) { var m = md(d); return m.long + '（' + m.y + '）'; }).join('と') + 'です。学年を選ぶと、クラスと時間が出ます。'; return; }
    if (!a.length) { note.textContent = '小学校に入る前のお子さまのクラスは、秦野の土曜にあります。4月に小学1年生になるお子さまなど、平塚をご希望の方は、このまま送ってください。ご相談のうえ決めます。'; return; }
    wait.hidden = false; wait.textContent = dates.length > 1 ? 'どちらか1日でも、2日ともでもかまいません。' : '';
    dates.forEach(function (d) {
      var m = md(d), w = el('div', 'tk-tday'), h = el('p', 'tk-tdate', m.md), c = el('div', 'tk-tcls'); w.setAttribute('role', 'group'); w.setAttribute('aria-label', m.long + '（' + m.y + '）'); h.setAttribute('aria-hidden', 'true'); h.appendChild(el('i', '', m.y));
      a.filter(function (x) { return x[0] === d; }).forEach(function (x) {
        var l = el('label', 'tk-opt'), i = el('input'), s = el('span'); i.type = 'checkbox'; i.name = 'day'; i.value = d + ' ' + x[3] + ' ' + x[2]; i.checked = had.indexOf(i.value) >= 0;
        i.setAttribute('aria-label', m.md + '（' + m.y + '）' + x[2] + ' ' + x[3] + 'から' + x[4] + 'まで'); i.setAttribute('data-text', m.md + '（' + m.y + '）' + x[3] + '〜' + x[4] + ' ' + x[2]);
        s.appendChild(el('b', '', x[2])); s.appendChild(el('small', '', x[3] + '–' + x[4])); l.appendChild(i); l.appendChild(s); c.appendChild(l);
      });
      w.appendChild(h); w.appendChild(c); box.appendChild(w);
    });
    box.appendChild(talk(consult));
    note.textContent = group(g) === 'teen' ? '中学生からは、アドバンスの練習を体験します。' : 'ベーシックは、走る・跳ぶ・投げるの基礎の練習です。アドバンスは、ベーシックと同じ練習のあとに、専門的な練習が続きます。';
    limit();
  }
  function limit() { var on = $$('[name="day"]:checked').length; $$('[name="day"]').forEach(function (e) { e.disabled = on >= 3 && !e.checked; }); }
  function free() { return val('place') === '平塚' ? !trials().length : !list().length; }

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
    $('#tk-memobox').classList.toggle('is-done', kind() === '質問' && !!ok['tk-memo']);
  }
  function mode() {
    var q = kind() === '質問';
    $$('[data-only="体験"]').forEach(function (e) { e.hidden = q; });
    $('#tk-memolabel').textContent = q ? '質問の内容' : '質問・伝えておきたいこと'; $('#tk-memohint').hidden = q; $('#tk-memosmall').hidden = q;
    $('#tk-memo').placeholder = q ? '' : 'ケガや体調のこと、いましているスポーツなど';
    var memo = $('#tk-memobox'), contact = $('#tk-contact'); if (q) contact.parentNode.insertBefore(memo, contact); else $('#tk-know').after(memo);
    $('#tk-contact .tk-no span').textContent = q ? '2' : '4'; $('#tk-memono').hidden = !q; $('.tk-send b').textContent = q ? '質問を送る' : '体験を申し込む';
    drawClass(); drawDays(); progress();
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
    return { action: 'apply', id: ID, ms: Date.now() - T0, homepage: $('[name="homepage"]').value, kind: kind(), place: q ? '' : val('place'), kids: kids, days: q ? [] : $$('[name="day"]:checked').map(function (e) { var p = e.value.split(' '); return { date: p[0], time: p[1], cls: p[2] || '' }; }), consult: !q && (free() || !!$('[name="consult"]:checked')), guardian: text('tk-guardian'), mail: text('tk-mail'), tel: text('tk-tel'), know: val('know'), memo: $('#tk-memo').value.trim(), agree: q || $('#tk-agree').checked, from: from };
  }
  function busy(on) { sending = on; var b = $('.tk-send'); b.disabled = on; $('b', b).textContent = on ? '送っています' : kind() === '質問' ? '質問を送る' : '体験を申し込む'; }
  function fail(msg) { var p = $('#tk-fail'); p.textContent = msg; p.hidden = false; }
  function send(b) {
    if (DEMO) return new Promise(function (r) { setTimeout(function () { r({ ok: true, no: '見本', mailed: true }); }, 900); });
    var c = window.AbortController ? new AbortController() : null, t = setTimeout(function () { if (c) c.abort(); }, 45000);
    return fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(b), signal: c ? c.signal : undefined, redirect: 'follow' }).then(function (r) { return r.json(); }).finally(function () { clearTimeout(t); });
  }
  function dayText() { return $$('[name="day"]:checked').map(function (e) { return e.getAttribute('data-text'); }).join('\n'); }
  function done(b, r) {
    var d = document.getElementById('tk-done'), dl = $('dl', d), q = b.kind === '質問'; dl.textContent = '';
    function row(k, v) { if (v) { dl.appendChild(el('dt', '', k)); dl.appendChild(el('dd', '', v)); } }
    $('h2', d).textContent = q ? '質問を受け付けました' : '体験の申し込みを受け付けました';
    $('#tk-next', d).textContent = q ? '内容を確認して、' + b.mail + ' にご連絡します。' : '日にちを確認して、' + b.mail + ' にご連絡します。';
    $('#tk-mailnote', d).textContent = r.mailed ? '確認のメールを送りました。happiness.ac1@gmail.com から届きます。見当たらないときは、迷惑メールのフォルダも見てください。' : '確認のメールを送れませんでした。メールアドレスが違うかもしれません。お手数ですが、LINEからご連絡ください。';
    if (!q) { row('会場', b.place); row('行きたい日', dayText() || '相談して決めます'); row('お子さま', b.kids.map(function (k) { return k.name + ' さん（' + k.grade + '）'; }).join('、')); }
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
    if (t.name === 'kind') mode(); else if (t.name === 'place' || t.name === 'grade') { drawClass(); drawDays(); } else if (t.name === 'cls') drawDays();
    if (t.name === 'day') { var sib = t.closest('.tk-tcls'); if (sib && t.checked) $$('[name="day"]', sib).forEach(function (x) { if (x !== t) x.checked = false; }); limit(); var c = $('[name="consult"]'); if (c && t.checked) c.checked = false; } if (t.name === 'consult' && t.checked) { $$('[name="day"]:checked').forEach(function (x) { x.checked = false; }); limit(); }
    progress();
  });
  $('#tk-add').addEventListener('click', addKid);
  // もう一度押すと外れる（どこで知りましたか）
  $$('[name="know"]').forEach(function (r) { r.addEventListener('click', function () { if (r.dataset.on) { r.checked = false; delete r.dataset.on; progress(); } else { $$('[name="know"]').forEach(function (x) { delete x.dataset.on; }); r.dataset.on = '1'; } }); });

  // 体験会が全部終わったら、会場の説明から日にちを外す
  function placeNote() { var e = $('[name="place"][value="平塚"]'), s = e && $('small', e.parentNode), t = today(); if (s && !rule.trial.some(function (x) { return x[1] === '平塚' && x[0] > t; })) s.textContent = 'レモンガススタジアム平塚 金（4月から）'; }

  /* ---------- 休みの日・受付の停止を読む ---------- */
  function load() {
    if (DEMO || !ENDPOINT) return;
    fetch(ENDPOINT).then(function (r) { return r.json(); }).then(function (r) {
      if (!r || !r.ok) return; rule = { start: r.start || rule.start, span: r.span || 28, end: r.end || rule.end, off: r.off || [], trial: r.trial || rule.trial }; drawDays(); placeNote(); progress();
      if (!r.open) { fail('ただいま、フォームの受付を止めています。LINEからご連絡ください。'); $('.tk-send').disabled = true; }
    }).catch(function () {});
  }
  // ほかのページから会場や用件を指定して開く（contact.html?place=hiratsuka#form など）
  var q = new URLSearchParams(location.search), P = { hadano: '秦野', yamato: '大和', hiratsuka: '平塚' }[q.get('place')], K = q.get('kind');
  if (P) { var pe = $('[name="place"][value="' + P + '"]'); if (pe) pe.checked = true; }
  if (K === 'question' || K === 'online') { $('[name="kind"][value="質問"]').checked = true; if (K === 'online') $('#tk-memo').value = 'オンラインパーソナルについて\n'; }
  mode(); placeNote(); load();
})();
