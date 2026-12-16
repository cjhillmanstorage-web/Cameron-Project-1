const rows = [
 '..WW........',
 '..sDWW......',
 '..s..DW.....',
 '..s...DW....',
 'F.s....W..A.',
 '.FSSSSSSSSAA',
 'F.s....W..A.',
 '..s...DW....',
 '..s..DW.....',
 '..sDWW......',
 '..WW........'];
const P = { W:'#b8642a', D:'#6a3412', s:'#8a7a66', S:'#2e2014', A:'#4a5468', F:'#c83a2a' };
const by = {}; rows.forEach((r,y)=>[...r].forEach((c,x)=>{ if(c!=='.') (by[c]=by[c]||[]).push(`M${x} ${y}h1v1h-1z`); }));
const inner = Object.entries(by).map(([c,d])=>`<path d="${d.join('')}" fill="${P[c]}"/>`).join('');
module.exports = inner;
if (require.main === module) { const fs=require('fs'); const s=`<svg viewBox="0 0 12 11" width="SZW" height="SZH" shape-rendering="crispEdges">${inner}</svg>`;
 fs.writeFileSync('bow.html', `<body style="margin:20px;background:#e6d3a8;font:600 13px 'Alegreya Sans',sans-serif;color:#2a1c10">${s.replace('SZW',120).replace('SZH',110)}<p>Deal 1 ${s.replace('SZW',13).replace('SZH',12)} to the enemy unit with the lowest remaining Def. 2 ${s.replace('SZW',16).replace('SZH',15)} big</p></body>`); fs.writeFileSync('bow.svg.txt', inner); }
