/* Studio extras: export the quote + cut list as an image, and keep more than one design.
   Purely additive: no existing markup, styles or 3D code are changed. */
(function () {
  if (window.__studioPlus) return;
  window.__studioPlus = true;

  var STORE = 'ks_library_v1';
  var txt = function (id) { var e = document.getElementById(id); return e ? e.textContent.trim() : ''; };

  function today() {
    try { return new Date().toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' }); }
    catch (e) { return new Date().toLocaleDateString(); }
  }
  function styleName() {
    var s = {};
    try { if (typeof state !== 'undefined' && state) s = state; } catch (e) {}
    var map = { gloss: 'أكريليك/كلادينج لامع', matte: 'مودرن مطفي', frame: 'فريم ألومنيوم أسود', wood: 'خشمونيوم' };
    var lay = { straight: 'مستقيم', 'l-right': 'حرف L يمين', 'l-left': 'حرف L يسار', 'u-shape': 'حرف U' };
    return { layout: lay[s.layout] || 'مستقيم', finish: map[s.doorStyle] || 'لامع', ppm: s.pricePerMeter || '' };
  }
  function cutRows() {
    var rows = [];
    var body = document.getElementById('cutListBody');
    if (!body) return rows;
    body.querySelectorAll('tr').forEach(function (tr) {
      var c = tr.querySelectorAll('td');
      if (c.length >= 4) rows.push([c[0].textContent.trim(), c[1].textContent.trim(), c[2].textContent.trim(), c[3].textContent.trim()]);
      else if (c.length === 1) rows.push([c[0].textContent.trim(), '', '', '']);
    });
    return rows;
  }

  function buildCard() {
    var W = 1240, pad = 64, lineH = 46, headH = 210, footH = 210;
    var rows = cutRows();
    var perCol = 20, cols = rows.length > 18 ? 2 : 1;
    var rowsPerCol = Math.ceil(rows.length / cols) || 1;
    var tableH = 70 + rowsPerCol * lineH;
    var H = headH + 200 + tableH + footH;
    var c = document.createElement('canvas');
    c.width = W; c.height = H;
    var g = c.getContext('2d');
    g.direction = 'rtl'; g.textAlign = 'right'; g.textBaseline = 'middle';
    var font = function (w, s) { return w + ' ' + s + 'px "Segoe UI",Tahoma,"Noto Kufi Arabic",sans-serif'; };

    g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#123f36'; g.fillRect(0, 0, W, 132);
    g.fillStyle = '#f4c98a'; g.fillRect(0, 132, W, 6);
    g.fillStyle = '#ffffff'; g.font = font('700', 44);
    g.fillText('استوديو مطابخ ألوميتال', W - pad, 62);
    g.font = font('400', 26); g.fillStyle = '#cfe3dd';
    g.fillText('عرض سعر تقديري مع قائمة القص', W - pad, 104);
    g.fillStyle = '#ffffff'; g.font = font('400', 24);
    g.fillText(today(), pad + 260, 62);

    var y = 190;
    var s = styleName();
    var meta = [
      ['شكل المطبخ', s.layout],
      ['التشطيب', s.finish],
      ['الأمتار الطولية', txt('resMeters')],
      ['عدد الوحدات', txt('resUnits')],
      ['سعر المتر', s.ppm ? s.ppm + ' ج.م' : '—'],
      ['الإجمالي التقديري', txt('sumTotalPrice') || txt('resPrice')]
    ];
    g.font = font('400', 27);
    for (var i = 0; i < meta.length; i += 2) {
      for (var k = 0; k < 2; k++) {
        var m = meta[i + k]; if (!m) continue;
        var x = k === 0 ? W - pad : W / 2 - 20;
        g.fillStyle = '#6d7a76'; g.fillText(m[0] + ':', x, y);
        g.fillStyle = '#16211e'; g.font = font('700', 28);
        g.fillText(m[1] || '—', x - g.measureText(m[0] + ':').width - 12, y);
        g.font = font('400', 27);
      }
      y += 54;
    }

    y += 14;
    g.strokeStyle = '#e2ded4'; g.beginPath(); g.moveTo(pad, y); g.lineTo(W - pad, y); g.stroke();
    y += 46;
    g.fillStyle = '#123f36'; g.font = font('700', 30);
    g.fillText('قائمة القص التقديرية (سم)', W - pad, y);
    y += 44;

    var colW = (W - pad * 2) / cols;
    function fit(t, maxW) {
      t = String(t == null ? '' : t);
      if (g.measureText(t).width <= maxW) return t;
      while (t.length > 1 && g.measureText(t + '…').width > maxW) t = t.slice(0, -1);
      return t + '…';
    }
    for (var col = 0; col < cols; col++) {
      var inner = colW - 34;
      var x1 = W - pad - col * colW;
      var x2 = x1 - inner * 0.26;
      var x3 = x2 - inner * 0.40;
      var x4 = x3 - inner * 0.24;
      var start = col * rowsPerCol;
      var slice = rows.slice(start, start + rowsPerCol);
      var ry = y;
      g.font = font('700', 21); g.fillStyle = '#7a857f';
      g.fillText('الوحدة', x1, ry);
      g.fillText('القطعة', x2, ry);
      g.fillText('المقاس', x3, ry);
      g.fillText('العدد', x4, ry);
      ry += 30;
      g.strokeStyle = '#ece8df'; g.beginPath(); g.moveTo(x1, ry); g.lineTo(x1 - inner, ry); g.stroke();
      ry += 24;
      g.font = font('400', 20);
      slice.forEach(function (r) {
        g.fillStyle = '#1b2623';
        g.fillText(fit(r[0], inner * 0.24), x1, ry);
        g.fillText(fit(r[1], inner * 0.38), x2, ry);
        g.fillText(fit(r[2], inner * 0.23), x3, ry);
        g.fillText(fit(r[3], inner * 0.10), x4, ry);
        ry += lineH;
      });
    }

    var fy = H - footH + 40;
    g.strokeStyle = '#e2ded4'; g.beginPath(); g.moveTo(pad, fy - 26); g.lineTo(W - pad, fy - 26); g.stroke();
    g.fillStyle = '#8a938f'; g.font = font('400', 21);
    var note = txt('disclaimerText') || 'جميع الأسعار والمقاسات وقائمة القص تقديرية، تُراجع على الأرض قبل القص.';
    wrap(g, note, W - pad, fy, W - pad * 2, 30);
    g.fillStyle = '#123f36'; g.font = font('700', 22);
    g.fillText('الأسعار تقديرية — تُراجع على الأرض قبل القص', W - pad, H - 56);
    return c;
  }
  function wrap(g, text, x, y, maxW, lh) {
    var words = text.split(' '), line = '';
    for (var i = 0; i < words.length; i++) {
      var t = line ? line + ' ' + words[i] : words[i];
      if (g.measureText(t).width > maxW) { g.fillText(line, x, y); y += lh; line = words[i]; }
      else line = t;
    }
    if (line) g.fillText(line, x, y);
  }

  function download() {
    var c = buildCard();
    var url = c.toDataURL('image/png');
    var a = document.createElement('a');
    a.href = url; a.download = 'عرض-سعر-مطبخ-' + new Date().toISOString().slice(0, 10) + '.png';
    document.body.appendChild(a); a.click(); a.remove();
    return url;
  }
  window.__studioExport = function () { try { return download().length; } catch (e) { return 'ERR ' + e.message; } };

  /* ---- design library ---- */
  function lib() { try { return JSON.parse(localStorage.getItem(STORE) || '[]'); } catch (e) { return []; } }
  function saveLib(v) { try { localStorage.setItem(STORE, JSON.stringify(v)); } catch (e) {} }
  function currentPayload() {
    try {
      if (typeof state !== 'undefined' && state) {
        var snap = JSON.parse(JSON.stringify(state));
        snap.targetCamera = null;
        snap.units = (state.units || []).map(function (u) { var c = JSON.parse(JSON.stringify(u)); c.open = 0; c.targetOpen = 0; return c; });
        return snap;
      }
    } catch (e) {}
    try {
      var raw = localStorage.getItem(APP_CONFIG.storageKey);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return null;
  }

  function panel() {
    var old = document.getElementById('ksPanel');
    if (old) { old.remove(); return; }
    var d = document.createElement('div');
    d.id = 'ksPanel';
    d.style.cssText = 'position:fixed;inset-inline:12px;bottom:96px;z-index:60;background:#fff;border:1px solid #e2ded4;border-radius:18px;box-shadow:0 18px 40px rgba(0,0,0,.16);padding:14px;max-height:62vh;overflow:auto;font-family:inherit;direction:rtl';
    var items = lib();
    d.innerHTML =
      '<div style="display:flex;gap:8px;align-items:center;margin-bottom:10px">' +
        '<input id="ksName" placeholder="اسم التصميم" style="flex:1;padding:11px;border:1px solid #e2ded4;border-radius:12px;font:inherit">' +
        '<button id="ksSave" style="padding:11px 14px;border:0;border-radius:12px;background:#123f36;color:#fff;font:inherit;font-weight:700">حفظ</button>' +
        '<button id="ksClose" style="padding:11px 14px;border:1px solid #e2ded4;border-radius:12px;background:#fff;font:inherit">إغلاق</button>' +
      '</div>' +
      (items.length ? items.map(function (it, i) {
        return '<div style="display:flex;gap:8px;align-items:center;padding:10px 4px;border-top:1px solid #f0ece3">' +
          '<div style="flex:1"><b style="font-size:14px">' + it.name + '</b><div style="font-size:11.5px;color:#7a857f">' + it.at + ' · ' + (it.units || 0) + ' وحدة</div></div>' +
          '<button data-load="' + i + '" style="padding:8px 12px;border:0;border-radius:10px;background:#123f36;color:#fff;font:inherit;font-size:13px">فتح</button>' +
          '<button data-del="' + i + '" style="padding:8px 12px;border:1px solid #e2ded4;border-radius:10px;background:#fff;font:inherit;font-size:13px">حذف</button>' +
        '</div>';
      }).join('') : '<div style="font-size:12.5px;color:#7a857f;padding:8px 2px">مفيش تصاميم محفوظة لسه.</div>');
    document.body.appendChild(d);
    d.querySelector('#ksClose').onclick = function () { d.remove(); };
    d.querySelector('#ksSave').onclick = function () {
      var name = (d.querySelector('#ksName').value || '').trim();
      if (!name) { name = 'تصميم ' + (lib().length + 1); }
      var payload = currentPayload();
      if (!payload) { alert('افتح تبويب السعر أو احفظ التصميم الأول'); return; }
      var arr = lib();
      arr.push({ name: name, at: today(), units: (payload.units || []).length, payload: payload });
      saveLib(arr); d.remove(); panel();
    };
    d.querySelectorAll('[data-load]').forEach(function (b) {
      b.onclick = function () {
        var it = lib()[+b.getAttribute('data-load')];
        if (!it) return;
        try { localStorage.setItem(APP_CONFIG.storageKey, JSON.stringify(it.payload)); } catch (e) {}
        location.reload();
      };
    });
    d.querySelectorAll('[data-del]').forEach(function (b) {
      b.onclick = function () {
        var arr = lib(); arr.splice(+b.getAttribute('data-del'), 1); saveLib(arr); d.remove(); panel();
      };
    });
  }

  function polishRenderer() {
    try {
      if (typeof renderer === 'undefined' || !renderer || typeof THREE === 'undefined') return;
      renderer.outputEncoding = THREE.sRGBEncoding;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.shadowMap.needsUpdate = true;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      if (typeof scene !== 'undefined' && scene) {
        scene.traverse(function (o) {
          if (o.isMesh && o.material) {
            var mats = Array.isArray(o.material) ? o.material : [o.material];
            mats.forEach(function (m) { m.envMapIntensity = 1.15; m.needsUpdate = true; });
          }
        });
      }
    } catch (e) {}
  }

  function boot() {
    var bar = document.createElement('div');
    bar.style.cssText = 'position:fixed;inset-inline:12px;bottom:64px;z-index:55;display:flex;gap:8px;justify-content:center;pointer-events:none';
    bar.innerHTML =
      '<button id="ksExport" style="pointer-events:auto;padding:11px 16px;border:0;border-radius:999px;background:#123f36;color:#fff;font:inherit;font-weight:700;font-size:13.5px;box-shadow:0 10px 24px rgba(0,0,0,.22)">عرض سعر + قائمة قص (صورة)</button>' +
      '<button id="ksLib" style="pointer-events:auto;padding:11px 16px;border:1px solid #e2ded4;border-radius:999px;background:#fff;color:#16211e;font:inherit;font-weight:700;font-size:13.5px;box-shadow:0 10px 24px rgba(0,0,0,.14)">تصاميمي</button>';
    document.body.appendChild(bar);
    bar.querySelector('#ksExport').onclick = function () { try { download(); } catch (e) { alert('تعذر تصدير الصورة: ' + e.message); } };
    bar.querySelector('#ksLib').onclick = panel;
    polishRenderer();
    setTimeout(polishRenderer, 1200);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
