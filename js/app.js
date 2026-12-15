/* Trang ôn phỏng vấn – logic hiển thị. Dữ liệu nằm trong js/data.js (window.DATA). */
(function () {
  'use strict';

  var $ = function (s) { return document.querySelector(s); };
  var list = $('#list');

  if (!window.DATA) {
    list.innerHTML = '<p class="empty">Không tìm thấy dữ liệu (js/data.js). Hãy chạy lại: node build/build.js</p>';
    return;
  }

  var GROUPS = window.DATA.groups;
  var S = window.DATA.sections;
  var KEY = 'pv-hcvp-learned';
  var CHEV = '<svg class="chev" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 7.5l5 5 5-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  // bỏ dấu tiếng Việt để tìm kiếm không phân biệt dấu
  function norm(s) {
    return s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[đĐ]/g, 'd').toLowerCase();
  }
  function strip(h) {
    return h.replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ');
  }

  /* ---- chuẩn bị dữ liệu ---- */
  var ITEMS = new Map();
  S.forEach(function (s) {
    s.items.forEach(function (x) {
      x.sec = s;
      x.hay = norm((x.num || '') + ' ' + strip(x.title) + ' ' + strip(x.html));
      ITEMS.set(x.id, x);
    });
  });

  /* ---- trạng thái ---- */
  var learned = new Set();
  try { learned = new Set(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch (e) { /* trình duyệt chặn lưu trữ */ }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(Array.from(learned))); } catch (e) { /* bỏ qua */ } }

  var st = { tab: 'chuyen-mon', q: '', lv: 'all', todo: false, open: new Set() };

  /* ---- lọc ---- */
  function match(x) {
    if (st.q && !st.q.split(/\s+/).every(function (w) { return x.hay.indexOf(w) >= 0; })) return false;
    if (x.ref) return st.lv === 'all' && !st.todo;
    if (st.lv !== 'all' && x.lv !== st.lv) return false;
    if (st.todo && learned.has(x.id)) return false;
    return true;
  }
  function inView(s) { return st.q || s.group === st.tab; }
  function visible() {
    return S.filter(inView).reduce(function (a, s) { return a.concat(s.items.filter(match)); }, []);
  }
  function groupItems(g) {
    return S.filter(function (s) { return s.group === g; }).reduce(function (a, s) { return a.concat(s.items); }, []);
  }

  /* ---- vẽ giao diện ---- */
  function figs() {
    $('#figs').innerHTML = GROUPS.map(function (g) {
      var all = groupItems(g.id);
      if (g.id === 'cam-nang') {
        return '<div class="fig"><b>' + all.length + '</b><span>' + esc(g.fig) + '</span></div>';
      }
      var ok = all.filter(function (x) { return learned.has(x.id); }).length;
      var p = all.length ? ok / all.length * 100 : 0;
      return '<div class="fig"><b>' + all.length + '</b><span>' + esc(g.fig) +
        ' · đã thuộc ' + ok + '</span><div class="bar" aria-hidden="true"><i style="width:' + p.toFixed(1) + '%"></i></div></div>';
    }).join('');
  }

  function tabs() {
    $('#tabs').innerHTML = GROUPS.map(function (g) {
      var n = groupItems(g.id).filter(match).length;
      var cur = !st.q && st.tab === g.id;
      return '<a href="#' + g.id + '"' + (cur ? ' aria-current="page"' : '') + '>' + esc(g.name) + '<small>' + n + '</small></a>';
    }).join('');
  }

  function body(x) {
    var foot = x.ref ? '' :
      '<div class="qf"><button class="btn" type="button" data-learn="' + x.id + '" aria-pressed="' + learned.has(x.id) + '">' +
      (learned.has(x.id) ? 'Đã thuộc · bỏ đánh dấu' : 'Đánh dấu đã thuộc') + '</button>' +
      '<button class="btn" type="button" data-close="' + x.id + '">Đóng câu này</button></div>';
    return x.html + foot;
  }

  function item(x) {
    var open = st.open.has(x.id), ok = learned.has(x.id);
    return '<article class="q' + (ok ? ' ok' : '') + '" id="' + x.id + '">' +
      '<h3><button class="qb" type="button" id="b-' + x.id + '" aria-expanded="' + open + '" aria-controls="p-' + x.id + '" data-id="' + x.id + '">' +
      '<span class="num">' + (x.ref ? 'Mục' : esc(x.num)) + '</span>' +
      '<span class="t">' + x.title + '</span>' +
      '<span class="meta">' + (ok ? '<span class="done">Đã thuộc</span>' : '') +
      (x.lv ? '<span class="lv ' + x.lv + '">' + esc(x.lvName) + '</span>' : '') + CHEV + '</span>' +
      '</button></h3>' +
      '<div class="qp" id="p-' + x.id + '" role="region" aria-labelledby="b-' + x.id + '"' + (open ? '' : ' hidden') + '>' +
      (open ? body(x) : '') + '</div></article>';
  }

  function render() {
    figs();
    tabs();
    var secs = S.filter(inView)
      .map(function (s) { return { s: s, its: s.items.filter(match) }; })
      .filter(function (o) { return o.its.length; });
    var total = secs.reduce(function (a, o) { return a + o.its.length; }, 0);

    $('#nav').innerHTML = secs.length ? '<ol>' + secs.map(function (o) {
      return '<li><a href="#' + o.s.id + '" data-sec="' + o.s.id + '"><small>' + esc(o.s.label) + '</small>' +
        esc(o.s.title) + ' (' + o.its.length + ')</a></li>';
    }).join('') + '</ol>' : '';

    var head = st.q ? '<p class="msg">Tìm thấy <b>' + total + '</b> kết quả cho “' + esc($('#q').value.trim()) + '” trong cả ba nhóm.</p>' : '';
    list.innerHTML = head + (secs.length ? secs.map(function (o) {
      var s = o.s;
      return '<section id="' + s.id + '" aria-labelledby="h-' + s.id + '">' +
        '<div class="sh"><span class="lab">' + esc(s.label) + '</span><h2 id="h-' + s.id + '">' + esc(s.title) + '</h2>' +
        '<span class="n">' + o.its.length + ' ' + (s.group === 'cam-nang' ? 'mục' : 'câu') + '</span></div>' +
        (s.intro ? '<div class="note">' + s.intro + '</div>' : '') +
        o.its.map(item).join('') + '</section>';
    }).join('') : '<p class="empty">Không có câu hỏi nào khớp với bộ lọc. Hãy thử từ khóa khác hoặc chọn “Tất cả”.</p>');
  }

  // Mở / đóng một câu. force = true (mở), false (đóng), bỏ trống (đảo trạng thái)
  function toggle(id, force) {
    var x = ITEMS.get(id);
    if (!x) return;
    var open = force === undefined ? !st.open.has(id) : force;
    if (open) st.open.add(id); else st.open.delete(id);
    var b = document.getElementById('b-' + id), p = document.getElementById('p-' + id);
    if (!b || !p) return;
    b.setAttribute('aria-expanded', open);
    if (open && !p.innerHTML) p.innerHTML = body(x);
    p.hidden = !open;
  }

  function setLevel(lv) {
    st.lv = lv;
    Array.prototype.forEach.call($('#lv').children, function (b) { b.setAttribute('aria-pressed', b.dataset.lv === lv); });
  }
  function clearSearch() {
    st.q = ''; $('#q').value = ''; $('#clr').hidden = true;
  }

  /* ---- sự kiện ---- */
  list.addEventListener('click', function (e) {
    var qb = e.target.closest('.qb');
    if (qb) { toggle(qb.dataset.id); return; }

    var l = e.target.closest('[data-learn]');
    if (l) {
      var id = l.dataset.learn;
      if (learned.has(id)) learned.delete(id); else learned.add(id);
      save();
      document.getElementById(id).outerHTML = item(ITEMS.get(id));
      figs(); tabs();
      document.getElementById('b-' + id).scrollIntoView({ block: 'nearest' });
      return;
    }

    var c = e.target.closest('[data-close]');
    if (c) {
      var cid = c.dataset.close;
      toggle(cid, false);
      var btn = document.getElementById('b-' + cid);
      btn.focus({ preventScroll: true });
      btn.scrollIntoView({ block: 'nearest' });
    }
  });

  $('#nav').addEventListener('click', function (e) {
    var a = e.target.closest('[data-sec]');
    if (!a) return;
    e.preventDefault();
    var el = document.getElementById(a.dataset.sec);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  var tq;
  $('#q').addEventListener('input', function (e) {
    clearTimeout(tq);
    tq = setTimeout(function () {
      st.q = norm(e.target.value.trim());
      $('#clr').hidden = !e.target.value;
      render();
    }, 150);
  });
  $('#clr').addEventListener('click', function () { clearSearch(); render(); $('#q').focus(); });

  $('#lv').addEventListener('click', function (e) {
    var b = e.target.closest('[data-lv]');
    if (!b) return;
    setLevel(b.dataset.lv);
    render();
  });
  $('#todo').addEventListener('change', function (e) { st.todo = e.target.checked; render(); });

  $('#openAll').addEventListener('click', function () {
    visible().forEach(function (x) { toggle(x.id, true); });
  });
  $('#closeAll').addEventListener('click', function () {
    st.open.clear();
    document.querySelectorAll('.qb').forEach(function (b) { toggle(b.dataset.id, false); });
  });

  $('#rnd').addEventListener('click', function () {
    var v = visible().filter(function (x) { return !x.ref; });
    var pool = v.filter(function (x) { return !learned.has(x.id); });
    var arr = pool.length ? pool : v;
    if (!arr.length) return;
    var x = arr[Math.floor(Math.random() * arr.length)];
    toggle(x.id, true);
    document.getElementById(x.id).scrollIntoView({ behavior: 'smooth', block: 'start' });
    document.getElementById('b-' + x.id).focus({ preventScroll: true });
  });

  // Khi in trang: nạp sẵn nội dung mọi câu đang hiển thị
  window.addEventListener('beforeprint', function () {
    visible().forEach(function (x) {
      var p = document.getElementById('p-' + x.id);
      if (p && !p.innerHTML) p.innerHTML = body(x);
    });
  });

  /* ---- điều hướng bằng #: #chuyen-mon, #ung-xu, #cam-nang, hoặc mã câu như #cm-12, #ux-5 ---- */
  function route() {
    var h = decodeURIComponent(location.hash.slice(1));
    if (GROUPS.some(function (g) { return g.id === h; })) {
      st.tab = h;
      if (st.q) clearSearch();
      render();
      window.scrollTo(0, 0);
      return;
    }
    var sec = S.find(function (s) { return s.id === h; });
    var x = ITEMS.get(h) || (sec && sec.items[0]);
    if (x) {
      st.tab = x.sec.group;
      clearSearch();
      setLevel('all');
      st.todo = false; $('#todo').checked = false;
      if (ITEMS.get(h)) st.open.add(h);
      render();
      var el = document.getElementById(h);
      if (el) el.scrollIntoView({ block: 'start' });
      return;
    }
    render();
  }
  window.addEventListener('hashchange', route);
  route();
})();
