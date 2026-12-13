// Entry points called by build.js through Playwright.
'use strict';
{
  const sceneFor = id => {
    if (PX.HAND[id]) return PX.HAND[id];
    let sp = PX.SPEC[id]; if (!sp) return null;
    PX.setSeed(PX.hash(id + ':spec')); if (typeof sp === 'function') sp = sp();
    return PX.scene(id, sp);
  };
  const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
  const CACHE = {};
  window.RENDER = ids => {
    const out = {}, errs = {};
    for (const id of ids) {
      try { const S = sceneFor(id); if (!S) { errs[id] = 'no spec'; continue; } const cv = PX.render(S); CACHE[id] = cv; out[id] = b64(new Uint8Array(cv.getContext('2d').getImageData(0, 0, 100, 60).data.buffer)); }
      catch (e) { errs[id] = String(e && e.stack || e); }
    }
    return { out, errs };
  };
  // A contact sheet of rendered cards, scaled up, with labels.
  window.SHEET = (ids, cols = 6, k = 3, title = '', labels = {}) => {
    const pad = 14, lab = 22, tw = 100 * k, th = 60 * k, rows = Math.ceil(ids.length / cols), head = title ? 44 : 10;
    const cv = PX.cvs(cols * (tw + pad) + pad, head + rows * (th + lab + pad) + pad), c = cv.getContext('2d');
    c.fillStyle = '#14100c'; c.fillRect(0, 0, cv.width, cv.height); c.fillStyle = '#f2e6cc'; c.font = '700 22px serif'; if (title) c.fillText(title, pad, 30);
    ids.forEach((id, i) => { const x = pad + (i % cols) * (tw + pad), y = head + ((i / cols) | 0) * (th + lab + pad); const src = CACHE[id]; c.fillStyle = '#c9a24a'; c.fillRect(x - 2, y - 2, tw + 4, th + 4);
      if (src) { c.imageSmoothingEnabled = false; c.drawImage(src, x, y, tw, th); } c.fillStyle = '#f2e6cc'; c.font = '14px sans-serif'; c.fillText((labels[id] || id).slice(0, 40), x, y + th + 16); });
    return cv.toDataURL('image/png');
  };
  window.SPEC_IDS = () => [...new Set([...Object.keys(PX.HAND), ...Object.keys(PX.SPEC)])];
  window.READY = true;
}
