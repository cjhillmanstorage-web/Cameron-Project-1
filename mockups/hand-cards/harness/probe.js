(() => { const c = [...document.querySelectorAll('.pp .hand .card')].find(c => c.textContent.includes('Longsword')); const t = c.querySelector('.tx'); const b = t.style.getPropertyValue('--fz'); const out = [];
 for (const z of [0.85, 0.9, 0.95, 1]) { t.style.setProperty('--fz', z); const l = t.lastElementChild; const wide = [...t.querySelectorAll('*')].filter(e => e.offsetLeft + e.offsetWidth > t.offsetLeft + t.clientWidth + 1).map(e => e.className || e.tagName);
  out.push(z + ' used=' + (l.offsetTop + l.offsetHeight - t.offsetTop) + ' sw=' + t.scrollWidth + '/' + t.clientWidth + ' wide=' + wide.slice(0, 3).join(',')); }
 t.style.setProperty('--fz', b); return out.join('\n'); })()
