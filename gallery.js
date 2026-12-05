/* แกลเลอรีงาน 3 ราคา (39 / 45 / 69) · ใช้ร่วมกันที่ /gallery/ และ /reseller/
   ข้อมูลรูปและหมวดแก้ที่หลังบ้าน order.snailshop.org/staff → 🌐 เว็บไซต์ → รูปตัวอย่าง (ตาราง site_cats / site_images · อ่านอย่างเดียว)
   โหลดไม่ได้ / ราคานั้นยังไม่มีรูป → ใช้รูปสำรองในโฟลเดอร์ /img/
   ใช้: SnailGal.load() · SnailGal.mount(element, { onTier }) · SnailGal.onData(fn) · SnailGal.openLB(list, index) */
(function () {
  var SB = 'https://aerkekwwzykppjwpdhvh.supabase.co', KEY = 'sb_publishable_bVSZ-bCC_C-Sd34KvVwe0Q_Z7a7JNaw', CACHE = 'snail_gal';
  var TIERS = ['normal', 'paint', 'y2k'];
  var PRICE = { normal: 39, paint: 45, y2k: 69 };
  var NAME = { normal: 'ธรรมดา', paint: 'เพ้นท์ · การ์ตูน', y2k: 'งานพิเศษ' };
  var CFG = { normal: 'price_normal', paint: 'price_paint', y2k: 'price_y2k' };
  var FALLBACK = {
    normal: { cats: ['หวานๆ', 'แฟรช', 'อลัง', 'ลูกแก้ว', 'เรียบหรู'], imgs: [{ src: '/img/39-1.webp', cats: [] }] },
    paint:  { cats: ['เพ้นท์', 'อะไหล่การ์ตูน'], imgs: [{ src: '/img/45-1.webp', cats: [] }] },
    y2k:    { cats: ['Y2K', 'ปั้น', 'ชบา'], imgs: [{ src: '/img/69-y2k-1.webp', cats: ['Y2K'] }, { src: '/img/69-pan-1.webp', cats: ['ปั้น'] }, { src: '/img/69-chaba-1.webp', cats: ['ชบา'] }] }
  };
  var data = null, subs = [], views = [], loaded = false;

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function cfg() { try { return JSON.parse(localStorage.getItem('snail_cfg')) || {}; } catch (e) { return {}; } }
  function tierOn(t) { var c = cfg()[CFG[t]]; return !(c && c.on === false); }

  function build(raw) {
    var g = {};
    TIERS.forEach(function (t) {
      var cs = (raw.cats || []).filter(function (c) { return c.tier === t; });
      var names = {}; cs.forEach(function (c) { names[c.id] = c.name; });
      var imgs = (raw.imgs || []).filter(function (i) { return i.tier === t && /^[a-z0-9]+\/[A-Za-z0-9_.-]+$/.test(i.path); }).map(function (i) {
        return { path: i.path, src: SB + '/storage/v1/object/public/site-images/' + i.path, cats: (i.cats || []).map(function (id) { return names[id]; }).filter(Boolean) };
      });
      g[t] = { cats: cs.length ? cs.map(function (c) { return c.name; }) : FALLBACK[t].cats, imgs: imgs.length ? imgs : FALLBACK[t].imgs };
    });
    return g;
  }
  function set(g) { data = g; subs.forEach(function (fn) { fn(g); }); views.forEach(function (v) { v.render(); }); }
  function load() {
    if (loaded) return; loaded = true;
    var cached = null;
    try { cached = JSON.parse(localStorage.getItem(CACHE)); } catch (e) {}
    if (cached) set(build(cached));
    var t = setTimeout(function () { if (!data) set(build({})); }, 4000);
    var get = function (q) { return fetch(SB + '/rest/v1/' + q, { headers: { apikey: KEY } }).then(function (r) { if (!r.ok) throw r.status; return r.json(); }); };
    Promise.all([get('site_cats?select=id,tier,name&order=sort,id'), get('site_images?select=tier,path,cats&order=sort,id')]).then(function (res) {
      var raw = { cats: res[0], imgs: res[1] };
      try { localStorage.setItem(CACHE, JSON.stringify(raw)); } catch (e) {}
      clearTimeout(t); set(build(raw));
    }).catch(function () { clearTimeout(t); if (!data) set(build({})); });
  }
  function onData(fn) { subs.push(fn); if (data) fn(data); }

  /* ── เต็มจอ: ปัดนิ้วเปลี่ยนรูป · ถ่างนิ้วซูม (ซูมของเบราว์เซอร์) ── */
  var lb = null, lbList = [], lbIdx = 0;
  function ensureLB() {
    if (lb) return lb;
    lb = el('div', 'sg-lb'); lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', 'รูปผลงานเต็มจอ');
    lb.innerHTML = '<img alt=""><button type="button" class="sg-lb-x" aria-label="ปิด">✕</button>' +
      '<button type="button" class="sg-lb-p" aria-label="รูปก่อนหน้า">‹</button><button type="button" class="sg-lb-n" aria-label="รูปถัดไป">›</button><div class="sg-lb-c"></div>';
    document.body.appendChild(lb);
    lb.onclick = function (e) { if (e.target === lb) closeLB(); };
    lb.querySelector('.sg-lb-x').onclick = closeLB;
    lb.querySelector('.sg-lb-p').onclick = function () { goLB(-1); };
    lb.querySelector('.sg-lb-n').onclick = function () { goLB(1); };
    var x0 = null;
    lb.addEventListener('touchstart', function (e) { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
    lb.addEventListener('touchend', function (e) {
      if (x0 === null || (window.visualViewport && window.visualViewport.scale > 1.05)) return;   // ซูมอยู่ = ไม่เปลี่ยนรูป
      var dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) goLB(dx < 0 ? 1 : -1); x0 = null;
    });
    document.addEventListener('keydown', function (e) {
      if (!lb.classList.contains('open')) return;
      if (e.key === 'Escape') closeLB(); else if (e.key === 'ArrowLeft') goLB(-1); else if (e.key === 'ArrowRight') goLB(1);
    });
    return lb;
  }
  function showLB() {
    var im = lbList[lbIdx]; if (!im) return;
    var i = lb.querySelector('img'); i.src = im.src; i.alt = 'ผลงาน' + (im.cats && im.cats.length ? ' · ' + im.cats.join(', ') : '');
    lb.querySelector('.sg-lb-c').textContent = (lbIdx + 1) + ' / ' + lbList.length + (im.cats && im.cats.length ? ' · ' + im.cats.join(', ') : '');
    lb.querySelector('.sg-lb-p').style.display = lb.querySelector('.sg-lb-n').style.display = lbList.length > 1 ? '' : 'none';
    [lbIdx - 1, lbIdx + 1].forEach(function (k) { var n = lbList[(k + lbList.length) % lbList.length]; if (n) (new Image()).src = n.src; });   // โหลดรูปข้างๆ รอไว้
  }
  function openLB(list, k) { ensureLB(); lbList = list; lbIdx = k || 0; showLB(); lb.classList.add('open'); document.body.style.overflow = 'hidden'; }
  function goLB(d) { lbIdx = (lbIdx + d + lbList.length) % lbList.length; showLB(); }
  function closeLB() { lb.classList.remove('open'); document.body.style.overflow = ''; }

  /* ── แกลเลอรี: แท็บ 3 ราคา · หมวด · รูปใหญ่ปัดได้ · รูปย่อ ── */
  var SHOW_THUMBS = 10;
  function mount(root, opts) {
    opts = opts || {};
    var st = { tier: opts.tier || 'normal', cat: '', all: false, idx: 0 };
    var v = {
      get tier() { return st.tier; },
      setTier: function (t) { st.tier = t; st.cat = ''; st.all = false; st.idx = 0; v.render(); if (opts.onTier) opts.onTier(t); },
      render: render
    };
    function list() { var g = data[st.tier]; return g.imgs.filter(function (i) { return !st.cat || i.cats.indexOf(st.cat) >= 0; }); }
    function render() {
      root.textContent = '';
      if (!data) { root.appendChild(el('div', 'sg-empty', 'กำลังโหลดรูปผลงาน…')); return; }
      var on = TIERS.filter(tierOn);
      if (!on.length) { root.appendChild(el('div', 'sg-empty', 'ตอนนี้ปิดรับออร์เดอร์ชั่วคราว ทัก LINE @snailshop ได้เลยค่ะ')); return; }
      if (on.indexOf(st.tier) < 0) { st.tier = on[0]; st.cat = ''; st.idx = 0; if (opts.onTier) opts.onTier(st.tier); }
      var g = data[st.tier];
      if (g.cats.indexOf(st.cat) < 0) st.cat = '';
      // แท็บราคา
      var tabs = el('div', 'sg-tabs'); tabs.setAttribute('role', 'tablist'); tabs.setAttribute('aria-label', 'ราคาเรทส่ง');
      on.forEach(function (t) {
        var b = el('button', 'sg-tab' + (t === st.tier ? ' on' : '')); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', t === st.tier);
        b.appendChild(el('b', null, PRICE[t] + '฿'));
        b.appendChild(document.createTextNode(t === 'y2k' ? data.y2k.cats.join(' · ') : NAME[t]));
        b.onclick = function () { if (t !== st.tier) v.setTier(t); };
        tabs.appendChild(b);
      });
      root.appendChild(tabs);
      // หมวด
      var chips = el('div', 'sg-chips');
      [''].concat(g.cats).forEach(function (c) {
        var n = c ? g.imgs.filter(function (i) { return i.cats.indexOf(c) >= 0; }).length : g.imgs.length;
        var b = el('button', c === st.cat ? 'on' : '', (c || 'ทั้งหมด') + ' ' + n); b.type = 'button'; b.setAttribute('aria-pressed', c === st.cat);
        b.onclick = function () { st.cat = c; st.all = false; st.idx = 0; render(); };
        chips.appendChild(b);
      });
      root.appendChild(chips);
      var L = list();
      if (!L.length) { root.appendChild(el('div', 'sg-empty', 'ยังไม่มีรูปหมวด "' + st.cat + '" บนเว็บ · ทักถามทีมทาง LINE ได้เลยค่ะ')); return; }
      // รูปใหญ่ ปัดได้
      var wrap = el('div', 'sg-big'), strip = el('div', 'sg-strip'), cnt = el('div', 'sg-count');
      L.forEach(function (im, k) {
        var b = el('button', 'sg-slide'), img = el('img'); b.type = 'button'; b.setAttribute('aria-label', 'ดูรูปที่ ' + (k + 1) + ' เต็มจอ');
        img.src = im.src; img.alt = 'ผลงาน ' + PRICE[st.tier] + '฿' + (im.cats.length ? ' · ' + im.cats.join(', ') : ''); img.decoding = 'async';
        if (Math.abs(k - st.idx) > 1) img.loading = 'lazy';
        b.appendChild(img); b.onclick = function () { openLB(L, k); };
        strip.appendChild(b);
      });
      wrap.appendChild(strip);
      if (L.length > 1) {
        var p = el('button', 'sg-arr sg-prev', '‹'), n = el('button', 'sg-arr sg-next', '›');
        p.type = n.type = 'button'; p.setAttribute('aria-label', 'รูปก่อนหน้า'); n.setAttribute('aria-label', 'รูปถัดไป');
        p.onclick = function () { go(st.idx - 1); }; n.onclick = function () { go(st.idx + 1); };
        wrap.appendChild(p); wrap.appendChild(n);
      }
      wrap.appendChild(cnt);
      root.appendChild(wrap);
      // รูปย่อ
      var grid = el('div', 'sg-thumbs'), cut = !st.all && L.length > SHOW_THUMBS, shown = cut ? SHOW_THUMBS - 1 : L.length;
      if (L.length > 1) {
        for (var k = 0; k < shown; k++) (function (k) {
          var b = el('button', 'sg-th'), img = el('img'); b.type = 'button'; b.setAttribute('aria-label', 'ไปรูปที่ ' + (k + 1));
          img.src = L[k].src; img.alt = ''; img.loading = 'lazy'; b.appendChild(img);
          b.onclick = function () { go(k); };
          grid.appendChild(b);
        })(k);
        if (cut) {
          var more = el('button', 'sg-th sg-more', '+' + (L.length - shown)); more.type = 'button'; more.setAttribute('aria-label', 'ดูรูปย่อทั้งหมด ' + L.length + ' รูป');
          more.onclick = function () { st.all = true; render(); };
          grid.appendChild(more);
        }
        root.appendChild(grid);
      }
      root.appendChild(el('div', 'sg-hint', L.length > 1 ? 'ปัดรูปใหญ่เพื่อดูรูปถัดไป · แตะรูปใหญ่ = เต็มจอ' : 'แตะรูปเพื่อดูเต็มจอ'));
      function mark() {
        cnt.textContent = (st.idx + 1) + ' / ' + L.length;
        Array.prototype.forEach.call(grid.querySelectorAll('.sg-th:not(.sg-more)'), function (t, k) { t.classList.toggle('on', k === st.idx); });
      }
      function go(k) { k = (k + L.length) % L.length; st.idx = k; strip.scrollTo({ left: k * strip.clientWidth, behavior: 'smooth' }); mark(); }
      var raf = null;
      strip.addEventListener('scroll', function () {
        if (raf) return;
        raf = requestAnimationFrame(function () { raf = null; var k = Math.round(strip.scrollLeft / Math.max(1, strip.clientWidth)); if (k !== st.idx) { st.idx = k; mark(); } });
      }, { passive: true });
      requestAnimationFrame(function () { strip.scrollLeft = st.idx * strip.clientWidth; mark(); });
    }
    views.push(v);
    render();
    return v;
  }
  function refresh() { views.forEach(function (v) { v.render(); }); }

  var css = '.sg-tabs{display:flex;gap:8px;margin-bottom:10px}' +
    '.sg-tab{flex:1;min-width:0;border:1.5px solid #F5CFD9;background:#fff;border-radius:14px;padding:8px 4px;text-align:center;font-family:inherit;font-size:12px;color:#8a6070;cursor:pointer;line-height:1.3}' +
    '.sg-tab b{display:block;font-size:21px;font-weight:900;color:#3D2030}.sg-tab.on{border-color:#b5006e;background:#b5006e;color:#fff}.sg-tab.on b{color:#fff}' +
    '.sg-chips{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}' +
    '.sg-chips button{padding:5px 12px;border-radius:20px;border:1.5px solid #F5CFD9;background:#fff;color:#3D2030;font-family:inherit;font-size:13px;cursor:pointer}' +
    '.sg-chips button.on{border-color:#b5006e;color:#b5006e;background:#fff0f8;font-weight:700}' +
    '.sg-big{position:relative;border-radius:14px;overflow:hidden;background:#FFF7FA;border:1px solid #F5CFD9}' +
    '.sg-strip{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;-webkit-overflow-scrolling:touch;scrollbar-width:none}.sg-strip::-webkit-scrollbar{display:none}' +
    '.sg-slide{flex:0 0 100%;scroll-snap-align:center;border:0;padding:0;background:none;cursor:zoom-in;height:min(78vw,420px)}' +
    '.sg-slide img{width:100%;height:100%;object-fit:contain;display:block}' +
    '.sg-count{position:absolute;right:10px;bottom:10px;background:rgba(0,0,0,.55);color:#fff;border-radius:20px;padding:3px 10px;font-size:12px;pointer-events:none}' +
    '.sg-arr{position:absolute;top:50%;transform:translateY(-50%);width:36px;height:36px;border-radius:50%;border:0;background:rgba(255,255,255,.85);color:#b5006e;font-size:22px;cursor:pointer;line-height:36px;padding:0}' +
    '.sg-prev{left:8px}.sg-next{right:8px}@media (hover:none){.sg-arr{display:none}}' +
    '.sg-thumbs{display:grid;grid-template-columns:repeat(5,1fr);gap:5px;margin-top:6px}' +
    '.sg-th{aspect-ratio:1;border:2px solid transparent;border-radius:8px;overflow:hidden;padding:0;background:#f3e9ee;cursor:pointer}.sg-th.on{border-color:#b5006e}' +
    '.sg-th img{width:100%;height:100%;object-fit:cover;display:block}.sg-more{font-family:inherit;font-weight:700;color:#8a6070;font-size:14px}' +
    '.sg-hint{font-size:11px;color:#8a6070;margin:6px 0 4px}' +
    '.sg-empty{border:1.5px dashed #f0d0e0;border-radius:10px;background:#fdf5f9;color:#8a6070;font-size:13px;text-align:center;padding:28px 12px;line-height:1.6}' +
    '.sg-lb{display:none;position:fixed;inset:0;z-index:9998;background:rgba(15,8,12,.94);align-items:center;justify-content:center;touch-action:pan-x pan-y pinch-zoom}.sg-lb.open{display:flex}' +
    '.sg-lb img{max-width:96vw;max-height:84vh;border-radius:10px}' +
    '.sg-lb button{position:absolute;background:rgba(255,255,255,.16);color:#fff;border:0;border-radius:50%;width:44px;height:44px;font-size:22px;cursor:pointer;font-family:inherit}' +
    '.sg-lb-x{top:14px;right:14px}.sg-lb-p{left:10px;top:50%}.sg-lb-n{right:10px;top:50%}' +
    '.sg-lb-c{position:absolute;bottom:16px;left:0;right:0;text-align:center;color:#ddd;font-size:13px}';
  var s = document.createElement('style'); s.textContent = css; document.head.appendChild(s);

  window.SnailGal = { load: load, onData: onData, mount: mount, refresh: refresh, openLB: openLB, tierOn: tierOn,
    TIERS: TIERS, PRICE: PRICE, NAME: NAME, FALLBACK: FALLBACK, get data() { return data; } };
})();
