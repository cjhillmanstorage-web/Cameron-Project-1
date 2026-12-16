(() => { document.querySelector('#tip') && (document.querySelector('#tip').hidden = true);
 const h = document.querySelector('.pp .hand'); const w3 = document.querySelector('.w3') || document.body;
 const cw = getComputedStyle(h.querySelector('.card')).width, ch = getComputedStyle(h.querySelector('.card')).height;
 const d = document.createElement('div'); d.id = 'spread';
 d.style.cssText = 'position:fixed;left:0;right:0;top:0;bottom:0;z-index:9999;display:flex;gap:14px;justify-content:center;align-items:center;background:#120e18';
 for (const c of h.querySelectorAll('.card')) { const k = c.cloneNode(true); k.style.cssText = `width:${cw};height:${ch};transform:none;margin:0;flex:none`; k.classList.remove('clip'); d.appendChild(k); }
 h.closest('.pp').appendChild(d); return cw + ' ' + ch; })()
