(() => { const out = []; for (const c of document.querySelectorAll('#spread .card')) { const t = c.querySelector('.tx'); const lh = parseFloat(getComputedStyle(t).lineHeight);
  const name = c.querySelector('.ct b').textContent.slice(0, 12);
  // a line box taller than line-height means an inline symbol pushed lines apart
  const rows = [...t.children].filter(s => !s.classList.contains('tags')).map(s => (s.offsetHeight / lh).toFixed(2));
  // vertical centre of each inline tag/symbol vs the x-height middle of the text beside it
  const off = [...t.querySelectorAll('.tgi,.mn,.dmg')].map(e => { const r = e.getBoundingClientRect(); const rng = document.createRange(); let n = e.previousSibling; while (n && !(n.nodeType === 3 && n.textContent.trim())) n = n.previousSibling; if (!n) return '?'; rng.setStart(n, Math.max(0, n.textContent.trimEnd().length - 1)); rng.setEnd(n, n.textContent.trimEnd().length); const q = rng.getBoundingClientRect(); return Math.round(((r.top + r.bottom) / 2 - (q.top + q.bottom) / 2) * 10) / 10; });
  out.push(name + ' lines/lh=' + rows.join(',') + ' centreOffset=' + off.join(',')); } return out.join('\n'); })()
