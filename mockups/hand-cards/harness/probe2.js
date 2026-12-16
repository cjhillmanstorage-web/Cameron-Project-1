(() => { const c = [...document.querySelectorAll('.pp .hand .card')].find(c => c.textContent.includes('Ember-Eyed')); const t = c.querySelector('.tx'); const b = t.style.getPropertyValue('--fz'); const out = ['clientH ' + t.clientHeight + ' pb ' + getComputedStyle(t).paddingBottom];
 for (const z of [0.64, 0.66, 0.68, 0.7, 0.72]) { t.style.setProperty('--fz', z); const l = t.lastElementChild;
  out.push(z + ' used=' + (l.offsetTop + l.offsetHeight - t.offsetTop) + ' sw=' + t.scrollWidth + '/' + t.clientWidth + ' spans=' + [...t.children].map(s => s.offsetHeight).join(',')); }
 t.style.setProperty('--fz', b); return out.join('\n'); })()
