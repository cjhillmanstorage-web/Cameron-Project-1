// force a chosen hand and re-render
(() => { const S = window.DEMO.S, G = S.G; const P = G.players.find(p => p.hand) || G.players[0];
 const ids = ['s_longsword','d_tracker','d_initiate','d_towerkeeper','s_rescue','d_skyherald','d_gate'];
 while (P.hand.length < ids.length) { const u = Object.keys(G.c).find(k => G.c[k].zone === 'deck' && G.c[k].owner === P.i); if (!u) break; G.c[u].zone='hand'; P.hand.push(isNaN(+u)?u:+u); }
 P.hand.slice(0, ids.length).forEach((u, k) => { G.c[u].id = ids[k]; });
 P.hand.length = ids.length; P.mana = 9; window.DEMO.render(); return P.hand.map(u => G.c[u].id).join(','); })()
