/* Realistic-image button: free, keyless route (Pollinations text-to-image).
   Intercepts the page's own /api/render call, so the design is untouched. */
(function(){
  const LAYOUT = {straight:'straight single-wall layout','l-right':'L-shaped layout','l-left':'L-shaped layout','u-shape':'U-shaped layout'};
  const STYLE = {gloss:'high-gloss acrylic cabinet fronts', matte:'matte modern cabinet fronts', frame:'black aluminium-framed glass doors', wood:'wood-effect khashmonium cabinet fronts'};
  function colorWord(hex){
    try{
      const h=(hex||'').replace('#','');
      const r=parseInt(h.substr(0,2),16), g=parseInt(h.substr(2,2),16), b=parseInt(h.substr(4,2),16);
      const mx=Math.max(r,g,b), mn=Math.min(r,g,b), d=mx-mn;
      if (mx<55) return 'matte black';
      if (d<16) return mx>205?'pure white':(mx>150?'light grey':'graphite grey');
      if (r>=g && g>=b) return (mx>185&&d>45)?'warm beige':'warm walnut brown';
      if (b>=r && b>=g) return (mx>175?'pale blue':'navy blue');
      if (g>=r && g>=b) return (mx>170?'sage green':'deep forest green');
      return 'grey';
    }catch(e){ return 'light grey'; }
  }
  function buildPrompt(){
    let s={};
    try{ if(typeof state!=='undefined' && state) s=state; }catch(e){}
    const p=['Photorealistic interior photograph of a modern aluminium kitchen, professional architectural interior photography, eye-level view, sharp focus'];
    p.push(LAYOUT[s.layout]||'straight single-wall layout');
    p.push(STYLE[s.doorStyle]||'high-gloss cabinet fronts');
    p.push(colorWord(s.baseColor)+' lower cabinet fronts');
    if(s.twoTone && s.upperColor) p.push(colorWord(s.upperColor)+' upper cabinets');
    p.push('slim aluminium frames, integrated handle-less gola profile, built-in oven and hob, tall fridge column');
    p.push('polished granite worktop, glossy ceramic wall tiles, warm LED strip under the wall cabinets, soft natural daylight from a side window, realistic shadows and reflections');
    p.push('clean and empty room, no people, no text, no watermark');
    return p.join(', ');
  }
  const originalFetch = window.fetch.bind(window);
  window.fetch = function(input, init){
    const url = (typeof input==='string') ? input : ((input && input.url) || '');
    if (url.indexOf('/api/render') === -1) return originalFetch(input, init);
    return (async function(){
      const prompt = buildPrompt();
      const seed = Math.floor(Math.random()*999999);
      const target = 'https://image.pollinations.ai/prompt/' + encodeURIComponent(prompt) +
        '?width=1024&height=768&nologo=true&model=flux&seed=' + seed;
      let res;
      try { res = await originalFetch(target, {mode:'cors', cache:'no-store'}); }
      catch(e){ return json({error:'تعذر الاتصال بخدمة الصور، جرّب تاني بعد شوية'}, 502); }
      if(!res.ok) return json({error:'خدمة الصور مشغولة دلوقتي (' + res.status + ')، جرّب بعد دقيقة'}, 502);
      const blob = await res.blob();
      if(!blob || blob.size < 2000) return json({error:'الخدمة رجّعت صورة فاضية، جرّب تاني'}, 502);
      const dataUrl = await new Promise(function(resolve, reject){
        const fr = new FileReader();
        fr.onload = function(){ resolve(fr.result); };
        fr.onerror = reject;
        fr.readAsDataURL(blob);
      });
      return json({image:dataUrl}, 200);
    })();
  };
  function json(obj, status){
    return new Response(JSON.stringify(obj), {status:status, headers:{'content-type':'application/json'}});
  }
})();
