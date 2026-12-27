/* Realistic-image button: image-to-image of the design the page just rendered.
   Sends a high-resolution capture of HIS canvas to a free FLUX Kontext space and
   shows a visible progress state while it works. No silent substitution. */
(function () {
  if (window.__renderPatch) return;
  window.__renderPatch = true;

  var SPACES = [
    'https://black-forest-labs-flux-1-kontext-dev.hf.space'
  ];
  var PROMPT = 'Turn this 3D kitchen design into a real photograph of a real kitchen. ' +
    'Keep exactly the same layout, the same cabinet positions and widths, the same appliance placement and the same colours. ' +
    'Bright airy interior, natural daylight from a window, realistic aluminium and glass materials, subtle reflections on the worktop, ' +
    'soft shadows, professional interior photography, sharp focus, no text, no watermark, no user interface.';

  function json(o, s) { return new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json' } }); }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function toDataUrl(b) {
    return new Promise(function (res, rej) {
      var fr = new FileReader();
      fr.onload = function () { res(fr.result); };
      fr.onerror = rej;
      fr.readAsDataURL(b);
    });
  }
  var originalFetch = window.fetch.bind(window);

  /* a bigger, cleaner capture than the small on-screen canvas */
  function capture() {
    var c = document.querySelector('canvas');
    if (!c) return null;
    var w = c.width, h = c.height;
    try {
      if (typeof renderer !== 'undefined' && renderer && typeof scene !== 'undefined' && scene && typeof camera !== 'undefined' && camera) {
        var big = 1400;
        var bh = Math.round(big * (h / w));
        renderer.setSize(big, bh, false);
        if (camera.aspect !== undefined) { camera.aspect = big / bh; camera.updateProjectionMatrix(); }
        renderer.render(scene, camera);
        var out = document.createElement('canvas');
        out.width = big; out.height = bh;
        out.getContext('2d').drawImage(renderer.domElement, 0, 0, big, bh);
        renderer.setSize(w, h, false);
        if (camera.aspect !== undefined) { camera.aspect = w / h; camera.updateProjectionMatrix(); }
        renderer.render(scene, camera);
        return out.toDataURL('image/jpeg', 0.92).split(',')[1];
      }
    } catch (e) {}
    var o2 = document.createElement('canvas');
    o2.width = w; o2.height = h;
    var g = o2.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
    g.drawImage(c, 0, 0);
    return o2.toDataURL('image/jpeg', 0.92).split(',')[1];
  }

  /* progress chip, our own element, nothing in his markup changes */
  var chip = null, timer = null;
  function startProgress() {
    stopProgress();
    chip = document.createElement('div');
    chip.id = 'ksProgress';
    chip.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:120px;z-index:70;background:#123f36;color:#fff;' +
      'padding:12px 18px;border-radius:999px;font:inherit;font-size:13.5px;font-weight:600;box-shadow:0 10px 24px rgba(0,0,0,.25)';
    chip.textContent = 'بنحوّل التصميم لصورة واقعية… 0ث';
    document.body.appendChild(chip);
    var t0 = Date.now();
    timer = setInterval(function () {
      if (!chip) return;
      var s = Math.round((Date.now() - t0) / 1000);
      chip.textContent = 'بنحوّل التصميم لصورة واقعية… ' + s + 'ث';
    }, 1000);
  }
  function stopProgress() {
    if (timer) { clearInterval(timer); timer = null; }
    if (chip && chip.parentNode) chip.parentNode.removeChild(chip);
    chip = null;
  }

  function b64ToBlob(b64) {
    var bin = atob(b64), n = bin.length, a = new Uint8Array(n);
    for (var i = 0; i < n; i++) a[i] = bin.charCodeAt(i);
    return new Blob([a], { type: 'image/jpeg' });
  }

  async function runSpace(base, b64) {
    var fd = new FormData();
    fd.append('files', b64ToBlob(b64), 'design.jpg');
    var up = await originalFetch(base + '/gradio_api/upload?upload_id=' + Math.random().toString(36).slice(2), { method: 'POST', body: fd });
    if (!up.ok) throw new Error('upload ' + up.status);
    var path = (await up.json())[0];
    var call = await originalFetch(base + '/gradio_api/call/infer', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ data: [{ path: path, meta: { _type: 'gradio.FileData' } }, PROMPT, 0, true, 2.5, 30] })
    });
    if (!call.ok) throw new Error('call ' + call.status);
    var eid = (await call.json()).event_id;
    for (var i = 0; i < 90; i++) {
      await sleep(2000);
      var r = await originalFetch(base + '/gradio_api/call/infer/' + eid);
      if (!r.ok) continue;
      var t = await r.text();
      var m = t.match(/https:\/\/[^"\\]*image\.(webp|png|jpg|jpeg)/);
      if (m) {
        var img = await originalFetch(m[0]);
        if (!img.ok) throw new Error('download ' + img.status);
        return await toDataUrl(await img.blob());
      }
      if (/event:\s*error/.test(t)) throw new Error('space error');
    }
    throw new Error('timeout');
  }

  window.fetch = function (input, init) {
    var url = (typeof input === 'string') ? input : ((input && input.url) || '');
    if (url.indexOf('/api/render') === -1) return originalFetch(input, init);
    return (async function () {
      startProgress();
      try {
        var b64 = capture();
        if (!b64) { stopProgress(); return json({ error: 'الصورة مش جاهزة، جرّب تاني' }, 400); }
        var lastErr = null;
        for (var i = 0; i < SPACES.length; i++) {
          try {
            var out = await runSpace(SPACES[i], b64);
            stopProgress();
            return json({ image: out, mode: 'image-to-image' }, 200);
          } catch (e) { lastErr = e; }
        }
        stopProgress();
        return json({ error: 'خدمة التحويل مزدحمة دلوقتي، جرّب تاني بعد دقيقة' }, 503);
      } catch (e) {
        stopProgress();
        return json({ error: 'تعذر تجهيز الصورة، جرّب تاني' }, 502);
      }
    })();
  };

  function addDownload() {
    var lb = document.getElementById('lightbox');
    if (!lb || lb.dataset.dl) return;
    lb.dataset.dl = '1';
    var a = document.createElement('a');
    a.textContent = 'نزّل الصورة';
    a.style.cssText = 'position:absolute;bottom:18px;left:50%;transform:translateX(-50%);background:#123f36;color:#fff;' +
      'padding:12px 22px;border-radius:999px;font:inherit;font-weight:700;text-decoration:none;z-index:2';
    lb.appendChild(a);
    var im = lb.querySelector('img');
    a.addEventListener('click', function (ev) {
      ev.stopPropagation();
      var t = document.createElement('a');
      t.href = im.src; t.download = 'مطبخ-واقعي-' + Date.now() + '.jpg';
      document.body.appendChild(t); t.click(); t.remove();
    });
    im.addEventListener('click', function (ev) { ev.stopPropagation(); });
  }
  document.addEventListener('click', function () { setTimeout(addDownload, 60); }, true);
  setInterval(addDownload, 1500);
})();
