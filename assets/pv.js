/* トップページのPV
   - 写真の枠の中で、音のない短い映像を流す（画面から外れたら止める）
   - 「PVを見る」で、音つきの本編を開く
   このファイルが動かなくても、写真はそのまま見え、「PVを見る」は動画ファイルを直接開く */
(function () {
  'use strict';
  var root = document.documentElement;
  var box = document.querySelector('[data-pv]');
  if (!box) return;
  var loop = box.querySelector('.hero__loop');
  var hold = box.querySelector('.pv-hold');
  var open = box.querySelector('.pv-open');
  var dialog = document.getElementById('pv');
  var film = dialog && dialog.querySelector('.pv__film');

  /* ---------- 写真の枠の中の映像 ---------- */
  var stopped = false;   // 見ている人が止めた
  var inView = true;
  function sync() {
    if (!loop || !loop.getAttribute('src')) return;
    if (!stopped && inView && !document.hidden && !(dialog && dialog.open)) {
      var p = loop.play();
      if (p && p.catch) p.catch(function () {});   // 省電力などで流せない時は、写真のまま
    } else loop.pause();
  }
  function startLoop() {
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var net = navigator.connection || {};
    if (!loop || reduce || net.saveData || /2g$/.test(net.effectiveType || '')) return;
    loop.muted = true;
    loop.setAttribute('src', loop.getAttribute('data-src'));
    loop.addEventListener('playing', function () {
      box.classList.add('is-moving');
      if (hold) hold.hidden = false;
    }, { once: true });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (e) {
        inView = e[e.length - 1].isIntersecting;
        sync();
      }, { threshold: 0.2 }).observe(box);
    }
    document.addEventListener('visibilitychange', sync);
    sync();
  }
  if (hold) hold.addEventListener('click', function () {
    stopped = !stopped;
    hold.setAttribute('aria-pressed', String(stopped));
    hold.setAttribute('aria-label', stopped ? '映像を動かす' : '映像を止める');
    sync();
  });
  // オープニングが終わり、写真が出そろってから流し始める（最初の1.5秒は同じ集合写真）
  function whenShown() {
    if (!root.classList.contains('intro-on')) { setTimeout(startLoop, 1400); return; }
    var watch = new MutationObserver(function () {
      if (root.classList.contains('intro-on')) return;
      watch.disconnect();
      setTimeout(startLoop, 700);
    });
    watch.observe(root, { attributes: true, attributeFilter: ['class'] });
  }
  if (document.readyState === 'complete') whenShown();
  else window.addEventListener('load', whenShown);

  /* ---------- PV本編 ---------- */
  if (!open || !dialog || !dialog.showModal || !film) return;
  open.addEventListener('click', function (e) {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    film.poster = film.getAttribute('data-poster');
    dialog.showModal();
    root.classList.add('pv-on');
    sync();
    film.currentTime = 0;
    var p = film.play();
    if (p && p.catch) p.catch(function () {});
  });
  dialog.addEventListener('click', function (e) {
    // 動画の外側か「閉じる」を押したら閉じる
    if (e.target === dialog || e.target.classList.contains('pv__box') || e.target.closest('[data-pv-close]')) dialog.close();
  });
  dialog.addEventListener('close', function () {
    film.pause();
    root.classList.remove('pv-on');
    sync();
  });
  window.addEventListener('pageshow', function (e) { if (e.persisted && dialog.open) dialog.close(); });
})();
