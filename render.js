/* Realistic-image button: free, keyless image route (no card, no API key).
   Wraps window.fetch so the page's own /api/render call is answered here.
   The design itself is untouched: this file only supplies the picture. */
(function () {
  var LAYOUT = {
    straight: 'straight single-wall layout',
    'l-right': 'L-shaped layout',
    'l-left': 'L-shaped layout',
    'u-shape': 'U-shaped layout',
    curved: 'curved corner layout'
  };
  var STYLE = {
    gloss: 'high-gloss acrylic cabinet fronts',
    matte: 'matte modern cabinet fronts',
    frame: 'black aluminium-framed glass doors',
    wood: 'wood-effect khashmonium cabinet fronts'
  };
  function colorWord(hex) {
    try {
      var h = (hex || '').replace('#', '');
      var r = parseInt(h.substr(0, 2), 16), g = parseInt(h.substr(2, 2), 16), b = parseInt(h.substr(4, 2), 16);
      var mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
      if (mx < 55) return 'matte black';
      if (d < 16) return mx > 205 ? 'pure white' : (mx > 150 ? 'light grey' : 'graphite grey');
      if (r >= g && g >= b) return (mx > 185 && d > 45) ? 'warm beige' : 'warm walnut brown';
      if (b >= r && b >= g) return mx > 175 ? 'pale blue' : 'navy blue';
      if (g >= r && g >= b) return mx > 170 ? 'sage green' : 'deep forest green';
      return 'light grey';
    } catch (e) { return 'light grey'; }
  }
  function buildPrompt() {
    var s = {};
    try { if (typeof state !== 'undefined' && state) s = state; } catch (e) {}
    var p = ['Photorealistic interior photograph of a modern aluminium kitchen, professional architectural interior photography, eye-level view, sharp focus'];
    p.push(LAYOUT[s.layout] || 'straight single-wall layout');
    p.push(STYLE[s.doorStyle] || 'high-gloss cabinet fronts');
    p.push(colorWord(s.baseColor) + ' lower cabinet fronts');
    if (s.twoTone && s.upperColor) p.push(colorWord(s.upperColor) + ' upper cabinets');
    p.push('slim aluminium frames, handle-less gola profile, built-in oven and hob, tall fridge column');
    p.push('polished granite worktop, glossy ceramic wall tiles, warm LED strip under the wall cabinets, soft natural daylight from a side window, realistic shadows and reflections');
    p.push('clean and empty room, no people, no text, no watermark');
    return p.join(', ');
  }
  function json(obj, status) {
    return new Response(JSON.stringify(obj), { status: status, headers: { 'content-type': 'application/json' } });
  }
  function toDataUrl(blob) {
    return new Promise(function (resolve, reject) {
      var fr = new FileReader();
      fr.onload = function () { resolve(fr.result); };
      fr.onerror = reject;
      fr.readAsDataURL(blob);
    });
  }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  var originalFetch = window.fetch.bind(window);

  async function pollinations(prompt, seed) {
    var u = 'https://image.pollinations.ai/prompt/' + encodeURIComponent(prompt) +
      '?width=1024&height=768&nologo=true&seed=' + seed +
      '&referrer=kitchen-studio&model=flux';
    var r = await originalFetch(u, { mode: 'cors', cache: 'no-store' });
    if (!r.ok) throw new Error('pollinations ' + r.status);
    var b = await r.blob();
    if (!b || b.size < 3000) throw new Error('pollinations empty');
    return b;
  }
  async function a0(prompt) {
    var u = 'https://api.a0.dev/assets/image?text=' + encodeURIComponent(prompt) + '&aspect=16:9&seed=' + Math.floor(Math.random() * 9999);
    var r = await originalFetch(u, { mode: 'cors', cache: 'no-store', redirect: 'follow' });
    if (!r.ok) throw new Error('a0 ' + r.status);
    var b = await r.blob();
    if (!b || b.size < 3000) throw new Error('a0 empty');
    return b;
  }

  window.fetch = function (input, init) {
    var url = (typeof input === 'string') ? input : ((input && input.url) || '');
    if (url.indexOf('/api/render') === -1) return originalFetch(input, init);
    return (async function () {
      var prompt = buildPrompt();
      var seed = Math.floor(Math.random() * 999999);
      var blob = null;
      try { blob = await pollinations(prompt, seed); }
      catch (e1) {
        try { await sleep(6000); blob = await pollinations(prompt, seed + 1); }
        catch (e2) {
          try { blob = await a0(prompt); }
          catch (e3) {
            return json({ error: 'خدمة الصور مشغولة دلوقتي، جرّب تاني بعد دقيقة' }, 502);
          }
        }
      }
      try {
        var dataUrl = await toDataUrl(blob);
        return json({ image: dataUrl, mode: 'text-to-image' }, 200);
      } catch (e) {
        return json({ error: 'تعذر تجهيز الصورة، جرّب تاني' }, 502);
      }
    })();
  };
})();
