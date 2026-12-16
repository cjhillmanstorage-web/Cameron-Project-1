(() => [...document.querySelectorAll('.pp .hand .card')].map(c => { const t = c.querySelector('.tx'); const l = t.lastElementChild; const pb = parseFloat(getComputedStyle(t).paddingBottom);
 // overlap: any text rect intersecting a gem rect (using unrotated offsets via a rotated-free clone is hard; check line rects against gems in the spread instead)
 return c.querySelector('.ct b').textContent.slice(0, 14) + ' fz=' + (t.style.getPropertyValue('--fz') || 1) + ' used=' + (l.offsetTop + l.offsetHeight - t.offsetTop) + '/' + (t.clientHeight - pb); }).join('\n'))()
