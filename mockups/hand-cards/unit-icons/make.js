const fs = require('fs');
const PAL = { H:'#ffffff', W:'#dfe7f2', S:'#8f9db3', G:'#f0c060', D:'#a8701e', B:'#7a4422', b:'#4a2812', R:'#d04030', r:'#8a2018', K:'#2a2f3c', L:'#c0c8d6' };
const grid = () => Array.from({length:16}, () => Array(16).fill('.'));
const put = (g,x,y,c) => { if (x>=0&&x<16&&y>=0&&y<16) g[y][x]=c; };
const fromRows = rows => rows.map(r => r.padEnd(16,'.').split(''));
const D = {};
// 1. Diagonal sword, reworked: short guard so it does not read as an X
D['Sword, diagonal'] = fromRows([
 '..............HH',
 '.............HWS',
 '............HWS.',
 '...........HWS..',
 '..........HWS...',
 '.........HWS....',
 '........HWS.....',
 '.......HWS......',
 '...GG.HWS.......',
 '....GGWS........',
 '....DGG.........',
 '....bBDGG.......',
 '...bB...D.......',
 '..bB............',
 '.GG.............',
 '.DD.............']);
// 2. Upright sword
D['Sword, upright'] = fromRows([
 '.......HW.......',
 '.......HWS......',
 '.......HWS......',
 '.......HWS......',
 '.......HWS......',
 '.......HWS......',
 '.......HWS......',
 '.......HWS......',
 '.......HWS......',
 '...GGGGGGGGGG...',
 '...DDDDBbDDDD...',
 '.......Bb.......',
 '.......bB.......',
 '.......Bb.......',
 '......GGGD......',
 '.......DD.......']);
// 3. Crossed swords
D['Crossed swords'] = fromRows([
 'HH............HH',
 'SWH..........HWS',
 '.SWH........HWS.',
 '..SWH......HWS..',
 '...SWH....HWS...',
 '....SWH..HWS....',
 '.....SWHHWS.....',
 '......SHHS......',
 '.....SWHHWS.....',
 '..GG.SW..WS.GG..',
 '...GGW....WGG...',
 '...GGG....GGG...',
 '..BbG......GbB..',
 '.bB..........Bb.',
 'GG............GG',
 'DD............DD']);
// 4. Knight's helm
D['Helm'] = fromRows([
 '.......RR.......',
 '......RrR.......',
 '.....LWWWWS.....',
 '....LWHWWWWS....',
 '...LWHWWWWWSS...',
 '...LWWWWWWWSS...',
 '...KKKKKKKKKK...',
 '...LWWWKKWWSS...',
 '...LWWWKKWWSS...',
 '...LWWWKKWWSS...',
 '...LWWWKKWWSS...',
 '....LWWWWWWS....',
 '.....SSSSSS.....',
 '................',
 '................',
 '................']);
// 5. Shield
D['Shield'] = fromRows([
 '..GGGGGGGGGGGG..',
 '..GRRRRRRRRRrD..',
 '..GRRRRWWRRRrD..',
 '..GRRRRWWRRRrD..',
 '..GRWWWWWWWWrD..',
 '..GRWWWWWWWWrD..',
 '..GRRRRWWRRRrD..',
 '..GRRRRWWRRRrD..',
 '..GRRRRWWRRRrD..',
 '...GRRRWWRRrD...',
 '...GRRRWWRRrD...',
 '....GRRRRRrD....',
 '.....GRRRrD.....',
 '......GRrD......',
 '.......GD.......',
 '................']);
const svg = (g, sz) => `<svg viewBox="0 0 16 16" width="${sz}" height="${sz}" shape-rendering="crispEdges">${g.flatMap((r,y)=>r.map((c,x)=>c==='.'?'':`<rect x="${x}" y="${y}" width="1" height="1" fill="${PAL[c]}"/>`)).join('')}</svg>`;
let h = `<body style="margin:0;background:#120e18;color:#efe4cc;font:15px system-ui"><style>.r{display:flex;gap:30px;padding:24px 30px;flex-wrap:wrap}.c{display:flex;flex-direction:column;align-items:center;gap:8px;width:170px}.b{display:grid;place-items:center;background:rgba(10,8,16,.82);box-shadow:0 0 0 2px #05040a,inset 0 0 0 2px rgba(255,240,210,.18)}.n{font-weight:600}.sm{display:flex;gap:14px;align-items:center}</style><div class=r>`;
Object.entries(D).forEach(([n,g],i) => { h += `<div class=c><div class=b style="width:140px;height:140px">${svg(g,128)}</div><span class=n>${i+1}. ${n}</span><div class=sm><div class=b style="width:20px;height:20px">${svg(g,14)}</div><div class=b style="width:28px;height:28px">${svg(g,24)}</div></div></div>`; });
fs.writeFileSync('sheet.html', h + '</div></body>');
fs.writeFileSync('icons.json', JSON.stringify(Object.fromEntries(Object.entries(D).map(([n,g])=>[n, svg(g,14)]))));
