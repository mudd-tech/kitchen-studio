/* Realistic-image button: image-to-image.
   Takes the picture the page already rendered of HIS design (the canvas crop it posts to
   /api/render) and sends it to a free FLUX Kontext space on Hugging Face, so the layout,
   units and colours come back as a photo of the same kitchen.
   Falls back to a free text-to-image service only if the edit route fails. */
(function () {
  if (window.__renderPatch) return;
  window.__renderPatch = true;

  var SPACE = 'https://black-forest-labs-flux-1-kontext-dev.hf.space';
  var PROMPT = 'Turn this 3D kitchen design into a photorealistic interior photograph. ' +
    'Keep exactly the same layout, the same unit positions and widths, the same appliance placement and the same colours. ' +
    'Aluminium cabinet frames, stone worktop, glossy wall tiles, warm LED strip lighting, soft daylight, realistic shadows and reflections. ' +
    'Professional interior photography, no people, no text, no watermark.';

  function json(obj, status) {
    return new Response(JSON.stringify(obj), { status: status, headers: { 'content-type': 'application/json' } });
  }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function toDataUrl(blob) {
    return new Promise(function (res, rej) {
      var fr = new FileReader();
      fr.onload = function () { res(fr.result); };
      fr.onerror = rej;
      fr.readAsDataURL(blob);
    });
  }
  var originalFetch = window.fetch.bind(window);

  function base64ToBlob(b64, mime) {
    var bin = atob(b64);
    var len = bin.length;
    var bytes = new Uint8Array(len);
    for (var i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type: mime || 'image/jpeg' });
  }

  async function editImage(b64) {
    var blob = base64ToBlob(b64, 'image/jpeg');
    var fd = new FormData();
    fd.append('files', blob, 'design.jpg');
    var upRes = await originalFetch(SPACE + '/gradio_api/upload?upload_id=' + Math.random().toString(36).slice(2), { method: 'POST', body: fd });
    if (!upRes.ok) throw new Error('upload ' + upRes.status);
    var upJson = await upRes.json();
    var path = Array.isArray(upJson) ? upJson[0] : (upJson && upJson[0]);
    if (!path) throw new Error('upload empty');

    var callRes = await originalFetch(SPACE + '/gradio_api/call/infer', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ data: [{ path: path, meta: { _type: 'gradio.FileData' } }, PROMPT, 0, true, 2.5, 28] })
    });
    if (!callRes.ok) throw new Error('call ' + callRes.status);
    var callJson = await callRes.json();
    var eid = callJson && callJson.event_id;
    if (!eid) throw new Error('no event');

    var url = null;
    for (var i = 0; i < 45 && !url; i++) {
      await sleep(2000);
      var r = await originalFetch(SPACE + '/gradio_api/call/infer/' + eid);
      if (!r.ok) continue;
      var txt = await r.text();
      var m = txt.match(/event:\s*complete[\s\S]*?data:\s*(\[[\s\S]*?\])/);
      if (m) {
        try {
          var payload = JSON.parse(m[1]);
          var first = payload && payload[0];
          url = (first && (first.url || (first[0] && first[0].url))) || null;
        } catch (e) {}
        if (!url) throw new Error('no image in result');
        break;
      }
      var err = txt.match(/event:\s*error[\s\S]*?data:\s*("[^"]*")/);
      if (err) throw new Error('space error');
    }
    if (!url) throw new Error('timeout');
    var imgRes = await originalFetch(url);
    if (!imgRes.ok) throw new Error('download ' + imgRes.status);
    return await toDataUrl(await imgRes.blob());
  }

  async function textFallback() {
    var p = 'Photorealistic interior photograph of a modern aluminium kitchen, professional architectural interior photography, ' +
      'glossy cabinet fronts, stone worktop, warm LED lighting, soft daylight, no people, no text, no watermark';
    var u = 'https://image.pollinations.ai/prompt/' + encodeURIComponent(p) +
      '?width=1024&height=768&nologo=true&seed=' + Math.floor(Math.random() * 999999) + '&referrer=kitchen-studio';
    var r = await originalFetch(u, { mode: 'cors', cache: 'no-store' });
    if (!r.ok) throw new Error('text ' + r.status);
    return await toDataUrl(await r.blob());
  }

  window.fetch = function (input, init) {
    var url = (typeof input === 'string') ? input : ((input && input.url) || '');
    if (url.indexOf('/api/render') === -1) return originalFetch(input, init);
    return (async function () {
      var b64 = null;
      try { var body = init && init.body ? JSON.parse(init.body) : null; b64 = body && body.image; } catch (e) {}
      if (!b64) return json({ error: 'لم يتم تجهيز صورة التصميم، جرّب تاني' }, 400);
      try {
        var dataUrl = await editImage(b64);
        return json({ image: dataUrl, mode: 'image-to-image' }, 200);
      } catch (e1) {
        try {
          var alt = await textFallback();
          return json({ image: alt, mode: 'text-to-image' }, 200);
        } catch (e2) {
          return json({ error: 'خدمة الصور مشغولة دلوقتي، جرّب تاني بعد دقيقة' }, 502);
        }
      }
    })();
  };

  /* a download control for the picture, added to his lightbox without touching its markup */
  function addDownload() {
    var lb = document.getElementById('lightbox');
    if (!lb || lb.dataset.dl) return;
    lb.dataset.dl = '1';
    var btn = document.createElement('a');
    btn.textContent = 'نزّل الصورة';
    btn.style.cssText = 'position:absolute;bottom:18px;left:50%;transform:translateX(-50%);background:#123f36;color:#fff;' +
      'padding:12px 22px;border-radius:999px;font:inherit;font-weight:700;text-decoration:none;z-index:2';
    lb.appendChild(btn);
    var im = lb.querySelector('img');
    btn.addEventListener('click', function (ev) {
      ev.stopPropagation();
      var a = document.createElement('a');
      a.href = im.src;
      a.download = 'مطبخ-واقعي-' + Date.now() + '.jpg';
      document.body.appendChild(a); a.click(); a.remove();
    });
    im.addEventListener('click', function (ev) { ev.stopPropagation(); });
  }
  document.addEventListener('click', function () { setTimeout(addDownload, 60); }, true);
  setInterval(addDownload, 1500);
})();
