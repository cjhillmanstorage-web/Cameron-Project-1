// The Dragon Tower: the interface (screens, buttons, online play) around the 3D table. The rules live in ../engine.js;
// the board is drawn by world.js, which keeps an invisible box over each space so pointing and dragging work as before.
'use strict';
{
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const D = id => CARDS[id];
  const W3 = window.World3D && window.World3D.ok ? window.World3D : null;
  // Seat colours: heraldic tinctures (azure, vert, or, purpure), never the foe's red.
  const PCOL = ['#2f5fae', '#3f7d3a', '#b8862a', '#7b4294'];
  const RARN = { C: 'Common', U: 'Uncommon', R: 'Rare', S: 'Signature', X: 'Ultra' };
  const SPEEDS = { slow: 1200, normal: 650, fast: 260, instant: 0 };
  const KW = {
    Guard: 'An attacker that has this among its blockers must attack a blocker with Guard.',
    Lurk: 'Can\'t be attacked while the attacker has a blocker without Lurk. It still blocks empty lanes.',
    Sneak: 'Can attack an empty lane it threatens, even when it has blockers.',
    Nimble: 'When it attacks, it ignores Guard and Lurk.',
    Overrun: 'Damage beyond the target\'s remaining Def goes through to the other side\'s life.',
    Retaliate: 'Whenever an attack damages this, it deals damage equal to its Atk to the attacker.',
    Charge: 'Can move or attack in the round it enters the Board.',
    Immobile: 'Can\'t move by itself; effects can still move it.',
    Swift: 'Can Mobilise twice each round; at least one must be a move.',
    Teleport: 'Moves to any empty space on its side of the Board.',
    Ethereal: 'Removed from the battle when it resolves (a spell) or is destroyed (a unit), instead of going to the Graveyard.',
    Escalate: 'When this resolves, its foe\'s Threat goes up by 1, so the foe reveals more cards each round.',
    CantAttack: 'This unit can\'t attack.',
    Grow: 'At the end of each round, this gets +1/+1 for the rest of the battle.',
    Wither: 'At the end of each round, this takes 1 damage unless it\'s Shielded.',
    Underdog: 'Deals 1 extra damage when it attacks a unit with higher Atk.',
    Undying: 'When this is destroyed, summon a 1/1 Husk into its space.',
    Transform: 'The card becomes its Dragon form. A Drakmetamorph you burn Transforms as it goes into your deck, so you draw its Dragon later, and it stays a Dragon for the rest of the battle. A unit that Transforms on the Board turns back when it leaves the Board.',
    Drakmetamorph: 'A person of the dragon-blooded houses who can take the form of a Dragon. Burn one to shuffle its Dragon into your deck.',
    Company: 'Counts the friendly units in the lanes right beside this one.',
    Risen: 'Brought back from the Graveyard. It\'s removed from the battle when it leaves the Board.',
    Order: 'An ability you use in your Main Phase, once per round. A unit can\'t use its Order in the round it enters unless it has Charge. Cooldown N: after use, it\'s ready again N rounds later.',
    Cooldown: 'After this Order is used, it can\'t be used again for that many rounds.',
    Inspire: 'The unit gets +1/+1 for this battle and counts as Inspired.',
    Inspired: 'Has been Inspired at least once this battle.',
    Edict: 'A Sanctioned decree that stays in play as a passive. You can have 2 Edicts; a new one replaces your oldest.',
    Slay: 'Triggers when this unit destroys an enemy unit by attacking it.',
    Combo: 'Applies if you have already cast a spell this round.',
    'Spell Power': 'Your spells that deal damage deal that much more.',
    Study: 'Whenever you cast a spell, gain 1 Insight.',
    Insight: 'A resource that some cards spend (up to 10).',
    Discover: 'Choose 1 of 3 random cards. It\'s added to your hand for this battle only.',
    Adventure: 'Play it as a spell for its Adventure cost first. The card then waits on its Adventure, and you can play it as a unit later this battle.',
    Monarch: 'One player holds the crown. The Monarch draws an extra card in each Recoup Phase. The crown passes on when an enemy hits the Monarch\'s life.',
    Rooted: 'A unit is Rooted once it has been on the board since an earlier round. Some cards make a unit Rooted early.',
    Lock: 'A Locked unit can\'t attack this round, and loses its abilities and keywords until the end of the next round. A Locked intent doesn\'t resolve this round and returns next round.',
    Reveal: 'Turn a hidden enemy intent face up. If none is hidden, look at the top card of the foe\'s deck.',
    Ambush: 'Played face down. It flips when an enemy enters or attacks its lane, and its Ambush text resolves. Face down, the enemy treats its space as empty.',
    Shift: 'Push an enemy unit one lane into an empty space: onto your trap if it can, otherwise right, then left.',
    Devour: 'On play: destroy the weakest friendly unit beside this (tokens first). This gets its Atk and Def.',
    'Last Words': 'Triggers when this unit is destroyed.',
    Bloodied: 'Applies while the unit is damaged.',
    Flashback: 'You can cast it from your Graveyard for its Flashback cost. Then it\'s removed from the battle.',
    Overload: 'Next round you have that much less mana.',
    Curse: 'A bad card shuffled into your deck. Cleanse removes Curses from your hand.',
    Cleanse: 'Remove the Curses from your hand.',
    Vanguard: 'Applies while this is your leftmost unit.',
    Bonded: 'Applies while a friendly unit of the same tribe is beside this.',
    Flank: 'Applies while this is in a shared lane (a lane two players share).',
    Opposed: 'Applies while an enemy unit is opposite this.',
    Signature: 'Your ruler\'s own spell. Its copies wait in your Ruler Zone, and some can be played only once per round.',
  };
  const SCHOOL = { Sanctioned: 'Magic the Barbitos allow: the Crown and the Spires teach it openly.', Folk: 'Old magic of the countryside and the forests, outside the Barbitos\' rules.', Forbidden: 'Magic the Barbitos outlaw: necromancy, hexes and blood rites. Purity cards care whether you\'ve cast any.' };
  const kwName = k => (k === 'CantAttack' ? 'Can\'t attack' : k);
  const kwHelp = k => KW[k] || (/^Mobile (\d+)$/.test(k) ? `Can move up to ${k.split(' ')[1]} lanes left or right.` : /^Spell Power (\d+)$/.test(k) ? `Your spells that deal damage deal ${k.split(' ')[2]} more.` : /^Overload (\d+)$/.test(k) ? `When you play it, you have ${k.split(' ')[1]} less mana next round.` : '');
  const ST = { stun: ['Stunned', () => 'Skips its next chance to Mobilise.'], shield: ['Shielded', n => `Prevents the next ${n} damage dealt to it. Lasts until used up or the round ends.`],
    emp: ['Empowered', n => `+${n} Atk this round.`], weak: ['Weakened', n => `−${n} Atk this round.`], exp: ['Exposed', n => `Takes ${n} extra damage from each attack this round.`] };

  // ---------- app state ----------
  const FACS = ['D', 'A', 'I', 'L', 'W'];
  const defaultsP = i => { const f = FACS[i % FACS.length]; return { faction: f, ruler: RULERS.find(r => r.fac === f).id }; };
  let S = { screen: 'setup', setup: { n: 2, players: [0, 1, 2, 3].map(defaultsP), mode: 'run', enc: 'scrappers', asc: 1 }, run: null, G: null, evt: null, packs: null };
  const UI = { dv: {}, order: {}, ordRound: 0, pi: 0, sel: null, hover: null, speed: 'normal', tools: false, paused: false, help: false, peek: false, mull: {}, undo: [], cd: null, pv: null, pvVer: -1, ver: 0, deckPi: 0 };
  try { const sp = localStorage.getItem('coop-demo-speed'); if (sp && SPEEDS[sp] != null) UI.speed = sp; } catch (e) { /* storage unavailable */ }

  // ---------- your collection: unlocked cards, rulers and saved decks ----------
  // Everyone owns every common (3 of each). A new account starts with 3 random rulers, each from a different faction; packs unlock the rest.
  // You need an account to play. Your collection lives in your account (and is cached in this browser).
  const LIMS = { C: 3, U: 2, R: 1 };
  const PROF_KEY = 'dragon-tower-profile-1', ACC_KEY = 'dragon-tower-account-1';
  // Before this change everyone owned the first ruler of each faction: accounts made then keep those rulers.
  const OLD_BASE = FACS.map(f => RULERS.find(r => r.fac === f).id);
  const START_RULERS = 3;
  const startRulers = () => shuffled(FACS).slice(0, START_RULERS).map(f => { const rs = RULERS.filter(r => r.fac === f); return rs[rint(rs.length)].id; });
  const blankProf = () => ({ v: 2, coll: {}, rulers: [], decks: [], credited: [] });
  const cleanProf = o => {
    const p = blankProf(); if (!o || typeof o !== 'object') return p;
    if (o.v !== 2) p.rulers.push(...OLD_BASE);
    if (o.coll && typeof o.coll === 'object') for (const [k, n] of Object.entries(o.coll)) { const d = D(k); if (d && !d.token && d.fac && LIMS[d.rar] && Number.isInteger(n) && n > 0) p.coll[k] = Math.min(n, LIMS[d.rar]); }
    if (Array.isArray(o.rulers)) p.rulers = [...new Set([...p.rulers, ...o.rulers.filter(r => RULERS.some(x => x.id === r))])];
    if (Array.isArray(o.decks)) p.decks = o.decks.filter(d => d && typeof d.name === 'string' && FACS.includes(d.faction) && Array.isArray(d.cards)).slice(0, 60)
      .map(d => ({ id: String(d.id || rid8()), name: d.name.slice(0, 40), faction: d.faction, ruler: RULERS.some(r => r.id === d.ruler && r.fac === d.faction) ? d.ruler : RULERS.find(r => r.fac === d.faction).id, cards: d.cards.filter(c => D(c) && !D(c).token).slice(0, 60) }));
    if (Array.isArray(o.credited)) p.credited = o.credited.filter(x => typeof x === 'string').slice(-40);
    return p;
  };
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  function rid8() { return Math.random().toString(36).slice(2, 10); }
  const ACC = { token: '', name: '', open: false, busy: false, err: '', tab: 'up' };
  UI.menu = 'title'; // title, main, solo or online (the deckbuilder is UI.decks)
  try { const a = JSON.parse(localStorage.getItem(ACC_KEY) || 'null'); if (a && a.token && a.name) { ACC.token = a.token; ACC.name = a.name; ACC.dev = !!a.dev; } } catch (e) { /* storage unavailable */ }
  // The stand-alone edition (window.DT_LOCAL, as published outside the game server) has no accounts:
  // your collection and decks stay in this browser, and there are no testing tools.
  const LOCAL = !!window.DT_LOCAL;
  if (LOCAL) { ACC.token = 'local'; ACC.name = ''; }
  // Developer tools (docs/dev-tools.md) are only for developer accounts, as the server says on sign-in and on every load.
  // devAll: this page runs the game (offline, or hosting), so the tools may change it.
  const devOK = () => !!ACC.dev && !LOCAL;
  const devAll = () => devOK() && ON.mode !== 'client';
  const profKey = () => (ACC.token ? PROF_KEY + ':' + ACC.name.toLowerCase() : PROF_KEY);
  let PROF = !ACC.token ? blankProf() : (() => { try { return cleanProf(JSON.parse(localStorage.getItem(profKey()) || 'null')); } catch (e) { return blankProf(); } })();
  const ownsCard = id => { const d = D(id); if (!d || d.token || !d.fac) return 0; return d.rar === 'C' ? 3 : PROF.coll[id] || 0; };
  const ownsRuler = id => PROF.rulers.includes(id);
  const ownedIn = f => RULERS.filter(r => r.fac === f && ownsRuler(r.id));
  // An account with no rulers (a brand-new one) is dealt its 3 starting rulers.
  // Seats you play must use a ruler you own: move them onto your rulers, a different one per seat where possible.
  let fixSent = 0;
  function fixMine() {
    if (!ACC.token || !PROF.rulers.length || S.screen !== 'setup') return;
    const st = S.setup; let k = 0;
    for (let i = 0; i < 4; i++) {
      if (!mySeat(i)) continue;
      const wid = PROF.rulers[k++ % PROF.rulers.length], p = st.players[i], want = RULERS.find(r => r.id === wid);
      if (ownsRuler(p.ruler)) continue;
      if (isClient()) { if (i < st.n && Date.now() - fixSent > 3000) { fixSent = Date.now(); doCmd({ k: 'sfac', i, v: want.fac, r: want.id, coll: sentColl() }); } }
      else { p.faction = want.fac; p.ruler = want.id; p.deck = null; p.deckId = ''; p.deckName = ''; }
    }
  }
  // A developer account (the server says which) owns every card and ruler, including ones added later.
  function devFill() {
    let ch = false;
    for (const d of PLAYER_CARDS) if (d.fac && !d.token && d.rar !== 'C' && LIMS[d.rar] && (PROF.coll[d.id] || 0) < LIMS[d.rar]) { PROF.coll[d.id] = LIMS[d.rar]; ch = true; }
    for (const r of RULERS) if (!PROF.rulers.includes(r.id)) { PROF.rulers.push(r.id); ch = true; }
    if (ch) saveProf();
  }
  function ensureStart() { if (ACC.dev) { devFill(); return false; } if (!ACC.token || PROF.rulers.length) return false; PROF.rulers = startRulers(); saveProf(); return true; }
  const ownedColl = () => { const o = {}; for (const d of PLAYER_CARDS) { const n = ownsCard(d.id); if (n) o[d.id] = n; } return o; };
  // What a follower sends the host: its uncommons and rares only, since everyone owns every common.
  const sentColl = () => { const o = {}; for (const [k, n] of Object.entries(ownedColl())) if (D(k).rar !== 'C') o[k] = n; return o; };
  let profT = 0;
  function saveProf() {
    try { localStorage.setItem(profKey(), JSON.stringify(PROF)); } catch (e) { /* ignore */ }
    if (!ACC.token || LOCAL) return;
    clearTimeout(profT);
    profT = setTimeout(() => api('PUT', 'data', { data: PROF }).catch(() => { ACC.err = 'Could not save to your account. It will try again on your next change.'; }), 600);
  }
  async function api(method, path, bodyObj) {
    const r = await fetch('/api/' + path, { method, headers: Object.assign({ 'Content-Type': 'application/json' }, ACC.token ? { Authorization: 'Bearer ' + ACC.token } : {}), body: bodyObj ? JSON.stringify(bodyObj) : undefined });
    let j = null; try { j = await r.json(); } catch (e) { /* not JSON */ }
    if (!r.ok) { const e = new Error((j && j.error) || 'The server could not be reached.'); e.status = r.status; throw e; }
    return j;
  }
  function setAccount(token, name, data, dev) {
    ACC.token = token; ACC.name = name; ACC.dev = !!(token && dev);
    try { if (token) localStorage.setItem(ACC_KEY, JSON.stringify({ token, name, dev: ACC.dev })); else localStorage.removeItem(ACC_KEY); } catch (e) { /* ignore */ }
    PROF = token ? cleanProf(data) : blankProf();
    try { localStorage.setItem(profKey(), JSON.stringify(PROF)); } catch (e) { /* ignore */ }
  }
  async function accSubmit(kind) {
    const name = ($('#accname') || {}).value || '', pass = ($('#accpass') || {}).value || '';
    ACC.busy = true; ACC.err = ''; render();
    try {
      // A new account starts fresh, with 3 random rulers from different factions.
      const fresh = kind === 'up' ? Object.assign(blankProf(), { rulers: startRulers() }) : null;
      const j = await api('POST', kind === 'up' ? 'signup' : 'login', kind === 'up' ? { name: name.trim(), pass, data: fresh } : { name: name.trim(), pass });
      setAccount(j.token, j.name, j.data || fresh, j.dev); loadName(); ensureStart(); fixMine(); ACC.open = false; ACC.pv = ''; UI.menu = 'main';
      toast(kind === 'up' ? `Account created. Welcome, ${j.name}. Your rulers: ${PROF.rulers.map(r => RULERS.find(x => x.id === r).name).join(', ')}.` : `Signed in as ${j.name}.`);
    } catch (e) { ACC.err = e.message; }
    ACC.busy = false; render();
  }
  async function accSignOut() {
    try { if (ACC.token) await api('POST', 'logout'); } catch (e) { /* signed out here either way */ }
    setAccount('', '', null); loadName(); ACC.open = false; ACC.tab = 'in'; UI.menu = 'title'; UI.decks = false; toast('Signed out.'); render();
  }
  // On load, refresh the account's collection from the server.
  if (ACC.token && !LOCAL) api('GET', 'me').then(j => { if (!!j.dev !== !!ACC.dev) setAccount(ACC.token, ACC.name, j.data, j.dev); PROF = cleanProf(j.data); try { localStorage.setItem(profKey(), JSON.stringify(PROF)); } catch (e) { /* ignore */ } ensureStart(); fixMine(); render(); })
    .catch(e => { if (e.status === 401) { setAccount('', '', null); loadName(); toast('Your sign-in has expired. Please sign in again.'); render(); } });
  function accountView() {
    const f = ACC.tab === 'up';
    const body = ACC.token
      ? `<p>Signed in as <b>${esc(ACC.name)}</b>${ACC.dev ? ' (developer: everything unlocked)' : ''}</p>
         <label class="dname">Display name <input id="nname" type="text" maxlength="16" autocomplete="nickname" value="${esc(ON.me)}" placeholder="${esc(nm(ACC.name))}"></label>
         <p class="muted small">Shown to other players at online tables.</p>
         <ul class="accstats"><li><b>${PROF.rulers.length}</b>/${RULERS.length} rulers</li><li><b>${Object.keys(PROF.coll).length}</b> uncommon or rare cards</li><li><b>${PROF.decks.length}</b> decks</li></ul>
         <div class="row">${btn('accout', 'Sign out')}${btn('accclose', 'Close', '', 'primary')}</div>`
      : `<div class="seg" role="tablist">${btn('acctab', 'Sign in', `data-v="in" role="tab" aria-selected="${!f}"`, f ? '' : 'on')}${btn('acctab', 'Create account', `data-v="up" role="tab" aria-selected="${f}"`, f ? 'on' : '')}</div>
         <p class="muted">${f ? 'No email needed: pick a name and a password. You start with every common card and 3 random rulers, each from a different faction. Packs unlock the rest.' : 'Sign in to load your unlocked cards and decks on any device.'}</p>
         <form class="accform" data-a="accform" data-v="${f ? 'up' : 'in'}" onsubmit="return false">
           <label>Name <input id="accname" autocomplete="username" maxlength="20" required value="${esc(ACC.nv || '')}"></label>
           <label>Password <input id="accpass" type="password" autocomplete="${f ? 'new-password' : 'current-password'}" maxlength="200" required value="${esc(ACC.pv || '')}"></label>
           ${ACC.err ? `<p class="bad" role="alert">${esc(ACC.err)}</p>` : ''}
           <div class="row">${btn('accgo', ACC.busy ? 'Please wait…' : f ? 'Create account' : 'Sign in', `data-v="${f ? 'up' : 'in'}" ${ACC.busy ? 'disabled' : ''}`, 'primary')}${btn('accclose', 'Cancel')}</div>
         </form>`;
    return `<div class="ov" data-a="accclose-bg"><div class="dlg acc" role="dialog" aria-label="Account"><h2>${ACC.token ? 'Your account' : f ? 'Create an account' : 'Sign in'}</h2>${body}</div></div>`;
  }

  // ---------- online play (transport in net.js) ----------
  // mode: off, host (this page runs the game) or client (this page follows a host).
  // seats (host side): null = open, played by the host; { host: true } = the host's own; { peer, name } = another page.
  const ON = { mode: 'off', status: 'connecting', room: null, T: null, link: null, code: null, seats: [null, null, null, null], me: '', peer: null,
    tables: [], peers: [], hostHere: false, conn: true, err: '', local: null, known: {}, miss: {}, adv: '', sweep: 0, offConn: null };
  const nm = v => String(v == null ? '' : v).replace(/[^\p{L}\p{N} ._-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16);
  // Your display name at online tables: kept for each account on this browser, and your account name until you change it.
  const nameKey = () => 'coop-demo-name' + (ACC.token && !LOCAL ? ':' + ACC.name.toLowerCase() : '');
  function loadName() { let v = ''; try { v = localStorage.getItem(nameKey()) || ''; } catch (e) { /* storage unavailable */ } ON.me = nm(v) || nm(ACC.name) || ''; }
  loadName();
  const online = () => ON.mode !== 'off';
  const isHost = () => ON.mode === 'host';
  const isClient = () => ON.mode === 'client';
  const seatList = () => (isClient() ? (S.M && Array.isArray(S.M.seats) ? S.M.seats : []) : ON.seats);
  const nSeats = () => (S.run ? S.run.players.length : S.setup.n);
  // Seats nobody plays are AI teammates: offline, every seat but yours (P1); online, every seat nobody has taken.
  // The host's page (or yours, offline) runs them.
  function isAI(pi) { if (UI.devAI && S.screen === 'battle' && devAll()) return true; if (!online()) return pi !== 0; return !seatList()[pi]; }
  // Can this page act for player pi? Offline, only for your own seat.
  function mySeat(pi) {
    if (!online()) return pi === 0;
    const st = seatList()[pi];
    if (isHost()) return !!st && !!st.host;
    return !!(st && st.peer && st.peer === ON.peer);
  }
  // While setting up, the host (or you, offline) also picks the AI teammates' factions and rulers.
  const setsSeat = i => mySeat(i) || (isAI(i) && !isClient());
  const firstMine = G => { const s = G.seats.find(pi => mySeat(pi)); return s != null ? s : G.seats[0]; };
  // Who plays seat pi, for labels: "you", a name, or "open".
  function seatWho(pi) {
    const st = seatList()[pi];
    if (mySeat(pi)) return 'you';
    if (!st) return 'AI teammate';
    return nm(st.name) || 'Player';
  }
  const pLabel = pi => (online() ? `P${pi + 1} · ${seatWho(pi)}` : `P${pi + 1}${isAI(pi) ? ' · AI' : ''}`);

  // ---------- run setup ----------
  const starterDeck = (f, rid) => (STARTERS[rid] || STARTERS[f]).slice();
  const starterColl = f => Object.fromEntries(PLAYER_CARDS.filter(d => d.fac === f && d.rar === 'C').map(d => [d.id, 3]));
  const rint = n => Math.floor(Math.random() * n);
  const shuffled = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rint(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const EVENTS = [
    { id: 'camp', name: 'Quiet camp', mode: 'each', text: 'A sheltered spot to rest. Each player chooses one option for themselves.',
      opts: [{ id: 'rest', label: 'Rest', text: 'You gain 6 life.' }, { id: 'train', label: 'Train', text: 'Choose 1 of 2 uncommon or rare cards from your faction (you see them once you commit to Train). It joins your collection.' }, { id: 'scrounge', label: 'Scrounge', text: 'Take a random uncommon card from another faction. It joins your collection.' }] },
    { id: 'shrine', name: 'Old shrine', mode: 'vote', text: 'The party votes on one blessing. A tie is broken at random.',
      opts: [{ id: 'mend', label: 'Blessing of mending', text: 'You gain 4 life for each player.' }, { id: 'fortune', label: 'Blessing of fortune', text: 'Each player gets a random rare card from their faction. It joins their collection.' }] },
  ];
  // ---------- the campaign: Ascensions unlocked on this browser ----------
  // Each player keeps the highest Ascension they have unlocked in their own browser (Ascension 1 is always open).
  const ASC_KEY = 'dragon-tower-ascension';
  const myAsc = () => { let v = 1; try { v = parseInt(localStorage.getItem(ASC_KEY), 10) || 1; } catch (e) { /* storage unavailable */ } return Math.max(1, Math.min(CAMPAIGN.ASC, v)); };
  function unlockAsc(n) { n = Math.min(CAMPAIGN.ASC, n); if (n <= myAsc()) return false; try { localStorage.setItem(ASC_KEY, String(n)); } catch (e) { /* storage unavailable */ } return true; }
  // The records of the players seated at this table: online, each seated person's (sent to the host when they sit down); offline, yours.
  // AI teammates have no record of their own.
  function tableAscs() {
    if (!online()) return [myAsc()];
    return seatList().slice(0, nSeats()).filter(Boolean).map(x => (x.host && isHost() ? myAsc() : Math.max(1, Math.min(CAMPAIGN.ASC, x.asc | 0 || 1))));
  }
  // An Ascension the table may pick: built, and unlocked by at least one seated player.
  const ascOpen = n => CAMPAIGN.ready(n) && (devAll() || tableAscs().some(a => a >= n));
  // Who to credit when a boss falls: every seated person's page unlocks the next Ascension for itself.
  const seatKey = x => (x && x.host ? 'host' : x && x.peer ? x.peer : null);
  function seatedKeys() { if (!online()) return ['local']; return ON.seats.slice(0, nSeats()).map(seatKey).filter(Boolean); }
  function myKey() { if (!online()) return 'local'; return isHost() ? 'host' : ON.peer; }
  // A follower's page tells the host its record whenever it's seated and the host has a different one.
  let ascSent = 0;
  function sendAsc() {
    if (!isClient() || S.screen !== 'setup') return;
    const me = seatList().find(x => x && x.peer === ON.peer); if (!me || me.asc === myAsc() || Date.now() - ascSent < 2500) return;
    // Until the link is ready, or until the host's copy shows it, try again shortly.
    ascSent = Date.now(); if (ON.link && ON.link.ready) ON.link.req({ k: 'asc', v: myAsc() });
    clearTimeout(sendAsc.t); sendAsc.t = setTimeout(sendAsc, 2600);
  }
  // ---------- cutscenes (not built yet) ----------
  // The one hook for the cutscenes to come. kind 'story': longer scenes and anything with dialogue, played until they've been
  // watched all the way through once (online: while anyone at the table hasn't seen it; the lobby's "Always play all cutscenes"
  // plays them again). kind 'flavour': short scenes that play on every run (the bridge, the stairs, a campfire).
  // It does nothing yet. Called at the start of a run, before each floor, after each event and between floors.
  function playCutscene(id, kind) { return { id, kind, played: false }; }

  function newRun() {
    // Two to four seats: any seat nobody plays is an AI teammate.
    S.setup.n = Math.max(2, Math.min(4, S.setup.n || 2));
    const st = S.setup, n = st.n;
    const players = st.players.slice(0, n).map((p, i) => {
      // This page's seats play from this page's collection; a follower's seat from the collection its page sent.
      const coll = mySeat(i) ? ownedColl() : p.coll && Object.keys(p.coll).length ? { ...p.coll } : starterColl(p.faction);
      let deck = Array.isArray(p.deck) && p.deck.length ? p.deck.slice() : starterDeck(p.faction, p.ruler);
      const cnt = {}; deck = deck.filter(id => (cnt[id] = (cnt[id] || 0) + 1) <= DECK.allowed(p.ruler, D(id), coll[id] || 0));
      if (DECK.problems(p.ruler, deck).length) deck = starterDeck(p.faction, p.ruler);
      return { name: 'P' + (i + 1), faction: p.faction, ruler: p.ruler, deck, coll, gained: [] };
    });
    let plan;
    // A Full run climbs one Ascension: 5 floors, with an event after the 2nd and the 4th.
    let asc = null;
    if (st.mode === 'run') {
      asc = ascOpen(st.asc) ? st.asc : 1;
      plan = CAMPAIGN.plan(asc, Math.random, () => EVENTS[rint(EVENTS.length)].id);
    } else { const enc = ENCOUNTERS.find(e => e.id === st.enc); plan = [{ k: enc.kind, enc: enc.id }]; }
    S.run = { id: rid8(), n, players, life: 30 * n, max: 30 * n, stop: 0, plan, won: 0, mode: st.mode, over: false, result: null, ascension: asc };
    S.packs = null;
    if (asc) playCutscene(`ascension-${asc}`, 'story');
    startStop();
  }
  function startStop() {
    const R = S.run, st = R.plan[R.stop];
    UI.sel = null; UI.undo = []; UI.cd = null; UI.mull = {};
    if (R.mode === 'run' && st.k !== 'event') playCutscene(`floor-${st.floor}`, 'story');
    if (st.k === 'event') { S.screen = 'event'; S.G = null; S.evt = { id: st.ev, choice: {}, offer: {}, picked: {}, stage: 'choose', result: '' }; aiEvent(); render(); save(); return; }
    S.G = E.newBattle({ players: R.players.map(p => ({ name: p.name, faction: p.faction, ruler: p.ruler, deck: p.deck })), enc: st.enc, life: R.life, lifeMax: R.max, seed: rint(2 ** 31), ring: true });
    UI.pi = firstMine(S.G); UI.focusLanes = true; UI.ai = {};
    S.screen = 'battle'; changed(); render(); save(); aiSoon();
  }
  function finishBattle() {
    const R = S.run, G = S.G;
    R.life = Math.max(0, G.life);
    if (G.phase === 'won') { R.won++; R.stop++; if (R.stop >= R.plan.length) { R.over = true; R.result = 'won'; } }
    else { R.over = true; R.result = 'lost'; }
    // The boss has fallen: the next Ascension opens for everyone seated at the table now.
    if (R.over && R.result === 'won' && R.mode === 'run' && R.ascension) R.unlock = { asc: R.ascension + 1, who: seatedKeys() };
    if (R.over) { if (R.mode === 'run') openPacks(); else { S.screen = 'setup'; S.run = null; S.G = null; render(); save(); } return; }
    if (R.mode === 'run' && R.plan[R.stop].k !== 'event') playCutscene(`climb-to-${R.plan[R.stop].floor}`, 'flavour');
    startStop();
  }
  // Packs (rulebook 13.3): 2 cards per battle won, 1 from your faction and 1 from a random faction (any of the other four).
  // Proposed rates: ruler 1 in 35, rare 1 in 20. One of the boss's two cards, chosen at random, is rare or better.
  // Duplicate protection: never a card you already own as many copies of as a deck can hold, or a ruler you own.
  const PACK_LIM = { U: 2, R: 1 };
  function openPacks() {
    const R = S.run;
    S.packs = R.players.map((p, i) => {
      const own = { ...p.coll }, rulers = new Set([p.ruler, ...(mySeat(i) ? PROF.rulers : [])]), out = [];
      const avail = (f, rar) => PLAYER_CARDS.filter(d => d.fac === f && d.rar === rar && (own[d.id] || 0) < PACK_LIM[rar]);
      for (let b = 0; b < R.won; b++) {
        const boss = R.result === 'won' && b === R.won - 1, bslot = rint(2) ? 'own' : 'rand';
        for (const slot of ['own', 'rand']) {
          const others = FACS.filter(x => x !== p.faction), f = slot === 'own' ? p.faction : others[rint(others.length)], sure = boss && slot === bslot;
          if (Math.random() < 1 / 35) {
            const rs = RULERS.filter(r => r.fac === f && !rulers.has(r.id));
            if (rs.length) { const r = rs[rint(rs.length)]; rulers.add(r.id); out.push({ id: r.id, rar: 'X', slot, boss: sure }); continue; }
          }
          let rar = sure || Math.random() < 1 / 20 ? 'R' : 'U', pool = avail(f, rar), moved = false;
          const other = rar === 'R' ? 'U' : 'R', elsewhere = shuffled((slot === 'own' ? others : others.filter(x => x !== f)));
          // Fallbacks (plan S8): the other rarity, then another faction. The boss's guaranteed card looks for a rare elsewhere first.
          const tries = sure ? [...elsewhere.map(g => [g, rar]), [f, other], ...elsewhere.map(g => [g, other])] : [[f, other], ...elsewhere.map(g => [g, rar]), ...elsewhere.map(g => [g, other])];
          for (const [g, r] of tries) { if (pool.length) break; pool = avail(g, r); rar = r; moved = true; }
          if (!pool.length) { out.push({ none: true, slot }); continue; }
          const d = pool[rint(pool.length)]; own[d.id] = (own[d.id] || 0) + 1;
          out.push({ id: d.id, rar: d.rar, slot, boss: sure, moved });
        }
      }
      return out;
    });
    UI.rev = {}; UI.revJust = null;
    S.packs.forEach((cards, i) => { if (isAI(i)) UI.rev[i] = cards.length; });
    S.screen = 'pack'; S.G = null; render(); save();
  }

  // ---------- saving ----------
  let saveT = 0;
  function save() {
    if (isClient()) return;
    clearTimeout(saveT);
    saveT = setTimeout(() => { try { localStorage.setItem('dragon-tower-save-1', JSON.stringify(S)); } catch (e) { /* ignore */ } }, 400);
  }
  const loadSaved = () => { try { const s = localStorage.getItem('dragon-tower-save-1'); return s ? JSON.parse(s) : null; } catch (e) { return null; } };

  // ---------- game loop ----------
  let timer = 0, cdTimer = 0;
  const delay = () => SPEEDS[UI.speed];
  function changed() { UI.ver++; }
  function schedule(ms) { clearTimeout(timer); if (isClient()) return; timer = setTimeout(tick, ms == null ? delay() : ms); }
  function tick() {
    const G = S.G; if (!G || S.screen !== 'battle' || isClient()) return;
    if (G.phase === 'won' || G.phase === 'lost' || G.phase === 'mull') { render(); if (G.phase === 'mull') aiSoon(); return; }
    if (UI.paused) { render(); return; }
    if (G.queue.length) { E.resolveNext(G); changed(); render(); schedule(); return; }
    if (G.phase === 'main') {
      if (E.allPassed(G)) {
        // With only one person at the table (the rest AI teammates), the round goes on at once; otherwise a short countdown.
        if (G.players.filter(p => !isAI(p.i)).length <= 1) { UI.sel = null; E.endMain(G); changed(); render(); schedule(delay() / 2); }
        else startCountdown();
      } else aiSoon();
      return;
    }
    const before = G.phase + G.stage;
    E.advance(G); changed();
    if (G.phase === 'main') { UI.undo = []; UI.sel = null; }
    render(); save();
    const into = before !== G.phase + G.stage;
    schedule(into && G.phase === 'enemy' && G.queue.length ? delay() * 1.4 : G.queue.length ? delay() / 2 : !into ? delay() / 2 : delay() / 3);
  }
  // ---------- AI teammates ----------
  // Each AI seat mulligans nothing, then plays one action at a time (the bot in bot.js), then passes.
  let aiT = 0, BOTI = null;
  const bot = () => BOTI || (BOTI = BOT.make({ E, CARDS }));
  function aiSoon(ms) { if (isClient() || aiT) return; aiT = setTimeout(aiTick, ms == null ? Math.max(300, delay() * 0.8) : ms); }
  function aiTick() {
    aiT = 0; if (isClient()) return;
    if (S.screen === 'event' && S.evt && S.run) { if (aiEvent()) { render(); save(); } return; }
    const G = S.G; if (!G || S.screen !== 'battle' || UI.paused) return;
    const ais = G.seats.filter(pi => isAI(pi)); if (!ais.length) return;
    if (G.phase === 'mull') {
      let ch = false; for (const pi of ais) if (!G.players[pi].mull) { E.mulligan(G, pi, []); ch = true; }
      if (ch) { changed(); render(); if (G.phase !== 'mull') schedule(300); }
      return;
    }
    if (G.phase !== 'main' || G.queue.length) return;
    const A = (UI.ai = UI.ai || {}), B = bot();
    for (const pi of ais) {
      const P = G.players[pi], a = A[pi] && A[pi].r === G.round ? A[pi] : (A[pi] = { r: G.round, n: 0, burnt: false });
      if (P.disc.length) { act(() => E.choose(G, pi, 0, E.autoPick(G, pi, P.disc[0].ids)), pi); aiSoon(); return; }
      if (P.passed) continue;
      if (!a.burnt) { const b = B.chooseBurn(G, pi); if (b) { act(() => E.burn(G, pi, b), pi); aiSoon(); return; } a.burnt = true; }
      const c = a.n < 25 ? B.best(G, pi) : null;
      if (c) {
        a.n++; let ok = true;
        act(() => { const r = B.apply(G, pi, c); if (r === false) ok = false; return r; }, pi, c.k === 'play' || c.k === 'abil', c.k === 'abil' ? c.uid : undefined);
        if (ok) { aiSoon(); return; }
      }
      E.setPass(G, pi, true); changed(); render(); schedule(50); aiSoon(); return;
    }
  }
  // AI teammates at an event: rest (or a vote for mending) while life is down, otherwise a card; then done with their deck.
  function aiEvent() {
    const R = S.run, V = S.evt, ev = EVENTS.find(e => e.id === V.id); let ch = false;
    R.players.forEach((p, i) => {
      if (!isAI(i)) return;
      if (V.stage === 'choose' && !V.choice[i]) { V.choice[i] = ev.mode === 'vote' ? (R.life < R.max ? 'mend' : 'fortune') : R.life < R.max ? 'rest' : 'scrounge'; ch = true; }
      if (V.stage === 'deck') { V.ready = V.ready || {}; if (!V.ready[i]) { V.ready[i] = true; ch = true; } }
    });
    if (ch && V.stage === 'deck' && online() && R.players.every((p, i) => V.ready[i] && !deckProblems(p).length)) afterEvent();
    return ch;
  }
  // The event is over: on to the next floor.
  function afterEvent() {
    const R = S.run, done = R.plan[R.stop];
    playCutscene(`after-event-${done.floor}`, 'story');
    R.stop++;
    if (R.plan[R.stop]) playCutscene(`climb-to-${R.plan[R.stop].floor}`, 'flavour');
    startStop();
  }
  // Keep the table's chosen Ascension one it may pick (after someone sits down, stands up or sends their record).
  function fixAsc() { const st = S.setup; if (ascOpen(st.asc)) return; for (let n = CAMPAIGN.ASC; n >= 1; n--) if (ascOpen(n)) { st.asc = n; return; } st.asc = 1; }
  function startCountdown() {
    if (UI.cd || isClient()) return;
    UI.cd = Date.now() + 3000;
    clearInterval(cdTimer);
    cdTimer = setInterval(() => {
      const G = S.G;
      if (!G || G.phase !== 'main' || !E.allPassed(G) || G.queue.length) { UI.cd = null; clearInterval(cdTimer); render(); return; }
      if (Date.now() >= UI.cd) { UI.cd = null; clearInterval(cdTimer); UI.sel = null; E.endMain(G); changed(); render(); schedule(delay() / 2); return; }
      const el = $('#cd'); if (el) el.textContent = Math.ceil((UI.cd - Date.now()) / 1000);
      if (isHost() && ON.link) ON.link.dirty();
    }, 200);
    render();
  }
  function act(fn, pi, now, src) {
    const G = S.G; const snap = JSON.stringify(G), was = G.queue.length;
    if (fn() === false) return;
    UI.undo.push({ snap, pi }); if (UI.undo.length > 40) UI.undo.shift();
    // A card or ability played while nothing is waiting resolves straight away, without a stop in the Queue.
    // Anything it sets off (triggers) still lines up in the Queue as usual.
    if (now && !was && !UI.paused && G.queue.length && E.isP(G.queue[0].who)) { E.resolveNext(G); MO.direct = { src: src || null }; }
    changed(); render(); schedule();
  }
  function preview() {
    if (UI.pvVer !== UI.ver) { UI.pv = S.G && S.G.phase === 'main' ? E.preview(S.G) : null; UI.pvVer = UI.ver; }
    return UI.pv;
  }

  // ---------- small views ----------
  const pc = pi => PCOL[pi % 4];
  const typeLine = d => {
    if (d.type === 'ruler') return `Ruler · Ultra · ${FACTIONS[d.fac].name}`;
    if (d.enemy) return `${cap(d.type)} · Enemy`;
    if (d.token || d.form) return `${cap(d.type)}${d.tribe ? ' · ' + d.tribe : ''} · ${d.form ? 'Transformed' : 'Token'}`;
    return `${cap(d.type)}${d.tribe ? ' · ' + d.tribe : ''}${d.school ? ' · ' + d.school : ''} · ${RARN[d.rar] || ''}${d.fac ? ' · ' + FACTIONS[d.fac].name : ''}`;
  };
  const cap = s => s[0].toUpperCase() + s.slice(1);
  const art = (id, cls = 'art') => window.ART ? `<span class="${cls}" aria-hidden="true">${ART(id)}</span>` : '';

  const sigNote = r => `${D(r.sig).cost} mana, ${r.sigN > 1 ? r.sigN + ' copies' : '1 copy'}${r.sigOnce ? ', play only once per round' : ''}`;
  function cardLines(d) {
    const L = [];
    if (d.type === 'ruler') { L.push('Passive: ' + d.passive); L.push(`Signature: ${D(d.sig).name} (${sigNote(d)}). ${D(d.sig).text}`); if (d.deckRule) L.push('Deck: ' + d.deckRule.text); return L; }
    if (d.enemy && d.type === 'unit' && d.place) L.push(PLACE[d.place]);
    if (d.text) L.push(d.text);
    if (d.costText) L.push(d.costText);
    if (d.adv) L.push(d.adv.text);
    for (const h of ['onPlay', 'ambush', 'act', 'slay', 'onAttack', 'breach', 'onEnter', 'onCast', 'onDie', 'onDeath', 'startRound', 'endMain', 'endRound', 'aura', 'spaceAura']) if (d[h] && d[h].text) L.push(d[h].text);
    if (d.upkeep) L.push(d.upkeep.text);
    if (d.aiText) L.push(d.aiText);
    if (d.noBurn) L.push('Can\'t be burned.');
    if (d.burn) L.push(d.burn.text);
    if (d.burnInstead) L.push(d.burnInstead.text);
    return L;
  }
  // A small pixel symbol in the top-right corner says what kind of card it is.
  const TYPEICON = {
    unit: ['Unit', '<path d="M5 1h1v1h-1zM4 2h1v1h-1zM3 3h1v1h-1z" fill="#ffffff"/><path d="M6 1h1v1h-1zM7 1h1v1h-1zM8 1h1v1h-1zM9 1h1v1h-1zM5 2h1v1h-1zM6 2h1v1h-1zM7 2h1v1h-1zM8 2h1v1h-1zM9 2h1v1h-1zM10 2h1v1h-1zM4 3h1v1h-1zM5 3h1v1h-1zM6 3h1v1h-1zM7 3h1v1h-1zM8 3h1v1h-1zM9 3h1v1h-1zM10 3h1v1h-1zM11 3h1v1h-1zM3 4h1v1h-1zM4 4h1v1h-1zM5 4h1v1h-1zM6 4h1v1h-1zM7 4h1v1h-1zM8 4h1v1h-1zM9 4h1v1h-1zM10 4h1v1h-1zM11 4h1v1h-1zM2 5h1v1h-1zM3 5h1v1h-1zM4 5h1v1h-1zM5 5h1v1h-1zM6 5h1v1h-1zM7 5h1v1h-1zM8 5h1v1h-1zM9 5h1v1h-1zM10 5h1v1h-1zM11 5h1v1h-1zM2 6h1v1h-1zM3 6h1v1h-1zM2 7h1v1h-1zM3 7h1v1h-1zM4 7h1v1h-1zM5 7h1v1h-1zM10 7h1v1h-1zM11 7h1v1h-1zM2 8h1v1h-1zM3 8h1v1h-1zM4 8h1v1h-1zM5 8h1v1h-1zM10 8h1v1h-1zM11 8h1v1h-1zM2 9h1v1h-1zM3 9h1v1h-1zM4 9h1v1h-1zM5 9h1v1h-1zM10 9h1v1h-1zM11 9h1v1h-1zM2 10h1v1h-1zM3 10h1v1h-1zM4 10h1v1h-1zM5 10h1v1h-1zM10 10h1v1h-1zM11 10h1v1h-1zM3 11h1v1h-1zM4 11h1v1h-1zM5 11h1v1h-1zM10 11h1v1h-1zM11 11h1v1h-1zM4 12h1v1h-1zM5 12h1v1h-1zM10 12h1v1h-1z" fill="#c9d3e2"/><path d="M10 1h1v1h-1zM11 2h1v1h-1zM12 3h1v1h-1zM12 4h1v1h-1zM12 5h1v1h-1zM13 5h1v1h-1zM12 6h1v1h-1zM13 6h1v1h-1zM12 7h1v1h-1zM13 7h1v1h-1zM12 8h1v1h-1zM13 8h1v1h-1zM12 9h1v1h-1zM13 9h1v1h-1zM12 10h1v1h-1zM13 10h1v1h-1zM2 11h1v1h-1zM12 11h1v1h-1zM3 12h1v1h-1zM11 12h1v1h-1zM4 13h1v1h-1zM5 13h1v1h-1zM10 13h1v1h-1z" fill="#7d8aa0"/><path d="M4 6h1v1h-1zM5 6h1v1h-1zM6 6h1v1h-1zM7 6h1v1h-1zM8 6h1v1h-1zM9 6h1v1h-1zM10 6h1v1h-1zM11 6h1v1h-1zM6 7h1v1h-1zM7 7h1v1h-1zM8 7h1v1h-1zM9 7h1v1h-1zM6 8h1v1h-1zM7 8h1v1h-1zM8 8h1v1h-1zM9 8h1v1h-1zM6 9h1v1h-1zM7 9h1v1h-1zM8 9h1v1h-1zM9 9h1v1h-1zM6 10h1v1h-1zM7 10h1v1h-1zM8 10h1v1h-1zM9 10h1v1h-1zM6 11h1v1h-1zM7 11h1v1h-1zM8 11h1v1h-1zM9 11h1v1h-1zM6 12h1v1h-1zM7 12h1v1h-1zM8 12h1v1h-1zM9 12h1v1h-1z" fill="#1e2330"/>'],
    spell: ['Spell', '<path d="M7 0h2v4H7zM7 12h2v4H7zM0 7h4v2H0zM12 7h4v2h-4zM6 4h4v8H6zM4 6h8v4H4z" fill="#c9a8ff"/><path d="M7 5h2v6H7zM5 7h6v2H5z" fill="#fff"/><path d="M2 2h2v2H2zM12 12h2v2h-2zM12 2h2v2h-2zM2 12h2v2H2z" fill="#8a6ae0"/>'],
    enchant: ['Enchant', '<path d="M7 0h2v2h2v2h2v2h2v4h-2v2h-2v2H9v2H7v-2H5v-2H3v-2H1V6h2V4h2V2h2z" fill="#4fd6c8"/><path d="M7 3h2v2h2v2h1v2h-1v2H9v2H7v-2H5V9H4V7h1V5h2z" fill="#173a44"/><path d="M7 6h2v4H7z" fill="#bff8f0"/>'],
  };
  function typeIcon(t) {
    const x = TYPEICON[t]; if (!x) return '';
    return `<span class="typ typ-${t}" title="${x[0]}" aria-label="${x[0]}"><svg viewBox="0 0 16 16" width="14" height="14" shape-rendering="crispEdges">${x[1]}</svg></span>`;
  }
  // The tags in a card's rules box: Signature first, then its creature types (or school), then its keywords.
  function cardTags(d, kws) {
    const t = [];
    if (d.rar === 'S') t.push(['sig', 'Signature']);
    for (const w of String(d.tribe || d.school || '').split(/[\s·,]+/).filter(Boolean)) t.push(['tribe', w]);
    for (const k of kws) t.push(['kw', kwName(k)]);
    return t.length ? `<span class="tags">${t.map(([c, n]) => `<i class="tg ${c}">${esc(n)}</i>`).join('')}</span>` : '';
  }
  // ---------- rules text: symbols and inline tags ----------
  // "deal N damage" becomes N and a bow; "N-mana" becomes a small mana gem; a token's name is quoted;
  // creature types and keywords a card grants become small pale tags; other game terms are bold.
  const BOW = `<i class="dmg" title="damage" aria-label="damage"><svg viewBox="0 0 12 11" shape-rendering="crispEdges"><path d="M2 0h1v1h-1zM3 0h1v1h-1zM4 1h1v1h-1zM5 1h1v1h-1zM6 2h1v1h-1zM7 3h1v1h-1zM7 4h1v1h-1zM7 6h1v1h-1zM7 7h1v1h-1zM6 8h1v1h-1zM4 9h1v1h-1zM5 9h1v1h-1zM2 10h1v1h-1zM3 10h1v1h-1z" fill="#b8642a"/><path d="M2 1h1v1h-1zM2 2h1v1h-1zM2 3h1v1h-1zM2 4h1v1h-1zM2 6h1v1h-1zM2 7h1v1h-1zM2 8h1v1h-1zM2 9h1v1h-1z" fill="#8a7a66"/><path d="M3 1h1v1h-1zM5 2h1v1h-1zM6 3h1v1h-1zM6 7h1v1h-1zM5 8h1v1h-1zM3 9h1v1h-1z" fill="#6a3412"/><path d="M0 4h1v1h-1zM1 5h1v1h-1zM0 6h1v1h-1z" fill="#c83a2a"/><path d="M10 4h1v1h-1zM10 5h1v1h-1zM11 5h1v1h-1zM10 6h1v1h-1z" fill="#4a5468"/><path d="M2 5h1v1h-1zM3 5h1v1h-1zM4 5h1v1h-1zM5 5h1v1h-1zM6 5h1v1h-1zM7 5h1v1h-1zM8 5h1v1h-1zM9 5h1v1h-1z" fill="#2e2014"/></svg></i>`;
  let RX = null;
  function textRx() {
    if (RX) return RX;
    const kws = new Set(), tribes = new Set();
    for (const id in CARDS) { const c = CARDS[id];
      for (const k of c.kw || []) if (k !== 'CantAttack') kws.add(kwName(k).replace(/ \d+$/, ''));
      for (const w of String(c.tribe || '').split(/[\s·,]+/)) if (w) tribes.add(w); }
    const bold = new Set(['Burn', 'Mobilise', 'Summon', 'Shielded', 'Empowered', 'Weakened', 'Exposed', 'Stunned', 'Stun']);
    for (const k of Object.keys(KW)) if (k !== 'CantAttack' && !kws.has(k) && k !== 'Signature') bold.add(k);
    for (const k of kws) bold.delete(k);
    const alt = a => [...a].sort((x, y) => y.length - x.length).map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
    RX = { tribe: new RegExp(`\\((${alt(tribes)})\\)`, 'g'), kw: new RegExp(`\\b(${alt(kws)})( \\d+)?\\b`, 'g'),
      bold: new RegExp(`\\b(${alt(bold)})(?: \\d+)?\\b|(^|\\. |&quot;)([A-Z][A-Za-z\u2019&#39; -]{1,22}):`, 'g') };
    return RX;
  }
  // Applies fn to the text between tags only, so later passes never touch markup an earlier pass made.
  const onText = (h, fn) => h.split(/(<[^>]+>)/).map((x, i) => (i % 2 ? x : fn(x))).join('');
  function richLine(l) {
    const R = textRx();
    let h = esc(l);
    h = h.replace(/\b[Dd]eal (\d+|X) damage\b/g, `$1 ${BOW}`).replace(/\b[Dd]eal (\d+|X)(?= instead| to\b)/g, `$1 ${BOW}`).replace(/\b[Dd]eal damage\b/g, BOW)
      .replace(/\b(\d+|X) damage\b/g, `$1 ${BOW}`);
    h = h.replace(/\b(an?) (\d+|X)-mana\b/g, 'a <i class="mn">$2</i>').replace(/\b(\d+|X)-mana\b/g, '<i class="mn">$1</i>');
    // token names are held aside so a keyword in a name ("Royal Guard") is not made a tag
    const names = [];
    h = h.replace(/(\d+\/\d+) ((?:[A-Z][\w\u2019-]*)(?: (?:of the|of|the|[A-Z][\w\u2019-]*))*?)(?= \(| with\b| into\b|[.,;]|$)/g, (m, st, n) => `${st} \u0001${names.push(n) - 1}\u0002`);
    h = onText(h, x => x.replace(R.tribe, '<i class="tgi tribe">$1</i>'));
    // one pass for keywords and bold terms, so a tag's own word is never bolded again
    h = onText(h, x => x.replace(new RegExp(R.kw.source + '|' + R.bold.source, 'g'), (m, k, kn, b, pre, lab) =>
      k ? `<i class="tgi kw">${k}${kn || ''}</i>` : b ? `<b class="kwb">${m}</b>` : `${pre}<b class="kwb">${lab}</b>:`));
    return h.replace(/\u0001(\d+)\u0002/g, (m, i) => `<span class="tok">\u2018${names[i]}\u2019</span>`);
  }
  function cardFace(d, o = {}) {
    const kws = o.kw || d.kw;
    const cost = o.cost != null ? o.cost : d.cost;
    const costEl = d.token ? '' : d.enemy ? `<span class="tcost" title="Threat cost">${d.tc || 1}</span>` : d.type !== 'ruler' ? `<span class="cost${o.cost != null && o.cost < d.cost ? ' cheap' : ''}">${cost}</span>` : '';
    const atk = o.stats ? o.stats.atk : d.atk, def = o.stats ? o.stats.rem : d.def;
    const fc = d.enemy ? 'var(--enemy)' : d.rar === 'S' || d.type === 'ruler' ? 'var(--gold)' : d.token ? 'var(--muted)' : `var(--f${d.fac || 'D'})`;
    const spd = d.enemy && !d.token ? `<span class="spd ${d.speed}">${d.speed === 'fast' ? 'Fast' : 'Slow'}</span>` : '';
    const gem = RARN[d.rar] && !d.enemy && d.rar !== 'S' ? `<i class="gem r-${d.rar}" title="${RARN[d.rar]}"></i>` : '';
    const unit = d.type === 'unit';
    // Frame, cost gem, picture with the type symbol, a slim name strip, then the rules box: tags first, then the text.
    return `<span class="frame" style="--fc:${fc}" aria-hidden="true"></span>${costEl}
      ${window.ART ? `<span class="art" style="--fc:${fc}">${ART(d.id)}${spd}${typeIcon(d.type)}</span>` : spd}<span class="ct${d.name.length > 17 ? ' long' : ''}" style="--fc:${fc}">${gem}<b>${esc(d.name)}</b></span>
      ${o.tag ? `<span class="ttag">${esc(o.tag)}</span>` : ''}
      <span class="tx${unit ? ' hasst' : ''}">${cardTags(d, kws)}${cardLines(d).map(l => `<span>${richLine(l)}</span>`).join('')}</span>
      ${unit ? `<span class="cs"><span class="atk" title="Atk">${atk}</span><span class="def" title="Def">${def}</span></span>` : ''}`;
  }
  // Definitions of every keyword, status and term on a card, for the hover card.
  function termsHTML(d, kw, st) {
    const rows = [], seen = new Set();
    const add = (a, b, key = a) => { if (b && !seen.has(key)) { seen.add(key); rows.push([a, b]); } };
    for (const k of kw) add(kwName(k), kwHelp(k), kwName(k).toLowerCase());
    if (st) for (const k of Object.keys(ST)) if (st[k]) add(ST[k][0] + (k === 'stun' ? '' : ' ' + st[k]), ST[k][1](st[k]), 'st:' + k);
    // Keywords and terms named in the card's own text, so a card in hand explains what it gives or does.
    const tx = d.type === 'ruler' ? '' : cardLines(d).join(' ');
    for (const k of Object.keys(KW)) if (k !== 'CantAttack' && new RegExp('\\b' + k + '\\b', 'i').test(tx)) add(k, KW[k], k.toLowerCase());
    if (/can't attack/i.test(tx)) add('Can\'t attack', KW.CantAttack, 'can\'t attack');
    if (d.school) add(d.school, SCHOOL[d.school], 'school');
    for (const sc of Object.keys(SCHOOL)) if (sc !== d.school && new RegExp('\\b' + sc + '\\b').test(tx)) add(sc, SCHOOL[sc], 'school:' + sc);
    if (/\bRisen\b/.test(tx)) add('Risen', KW.Risen, 'risen');
    const mob = tx.match(/\bMobile (\d+)/); if (mob) add('Mobile ' + mob[1], kwHelp('Mobile ' + mob[1]), 'mobile ' + mob[1].toLowerCase());
    if (/\bstun(ned|s)?\b/i.test(tx)) add('Stunned', ST.stun[1](), 'st:stun');
    for (const [k, re] of [['shield', /\bShielded (\d+)/i], ['emp', /\bEmpowered (\d+)/i], ['weak', /\bWeakened (\d+)/i], ['exp', /\bExposed (\d+)/i]]) {
      const m = tx.match(re); if (m) add(ST[k][0] + ' ' + m[1], ST[k][1](m[1]), 'st:' + k);
    }
    if (/\bMobilise/i.test(tx)) add('Mobilise', 'Once per round, a unit can move or attack.');
    if (/\bsummon/i.test(tx)) add('Summon', 'Creates a token unit on the Board. Tokens leave the game when they leave the Board.');
    if (/\bthreaten/i.test(tx)) add('Threaten', 'Its own lane and the lane on each side.');
    if (d.breach || /\bBreach:/.test(tx)) add('Breach', 'Happens whenever this deals combat damage to the other side\'s life.');
    if (/\(→\)|\(←\)/.test(tx) && !d.tie) add('Tie arrow', 'If more than one option is equally good, (→) picks the rightmost and (←) the leftmost.');
    if (d.burn) add('Burn', 'Extra effect when you burn this card onto your mana.');
    if (d.noBurn) add('Can\'t be burned', 'You can\'t burn this card onto your mana.');
    if (d.onAttack) rows.push(['Attack', 'Triggers when this attacks, so it resolves before the attack does.']);
    if (d.upkeep) rows.push(['Fail', 'If you can\'t pay at the start of a round, this is destroyed.']);
    if (d.enemy && !d.token) rows.push([d.speed === 'fast' ? 'Fast' : 'Slow', d.speed === 'fast' ? 'Resolves before enemy units act.' : 'Resolves after enemy units act.']);
    if (d.tie) rows.push([`Tie arrow ${d.tie}`, `When a rule on this card ties, it picks the ${d.tie === '→' ? 'rightmost' : 'leftmost'} option.`]);
    if (d.rar === 'S') rows.push(['Signature card', 'Starts in your Ruler Zone. Play it once per battle; if it fizzles, it goes back and can be played again.']);
    if (d.token) rows.push(['Token', 'Made by an effect. It leaves the game when it leaves the Board.']);
    return rows.length ? `<dl class="terms">${rows.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl>` : '';
  }
  const btn = (a, label, extra = '', cls = '') => `<button type="button" class="b ${cls}" data-a="${a}" ${extra}>${label}</button>`;

  // ---------- menus ----------
  // Title Screen (account) → Main Screen (Play online, Play solo, Deckbuilder) → each sub-screen.
  // UI.menu is this page's own place in the menus; the shared state only says the table is setting up.
  const LOGO = (cls = '') => `<div class="logo ${cls}"><i class="sigil" aria-hidden="true"></i><h1>The Dragon Tower</h1><p>A co-op lane battler</p></div>`;
  const subHead = (title, extra = '', back = 'back') => `<div class="subhead">${btn(back, '<span aria-hidden="true">◂</span> Back', '', 'quiet')}<h2>${title}</h2><span class="grow"></span>${extra}</div>`;
  function titleView() {
    let panel;
    if (ACC.token) {
      panel = LOCAL ? btn('continue', 'Play', '', 'primary big')
        : `<p class="who">Signed in as</p><p class="accname">${esc(ACC.name)}</p>${btn('continue', 'Play', '', 'primary big')}
          <button type="button" class="linkb" data-a="swapacc">Not you? Use another account</button>`;
    } else {
      const f = ACC.tab !== 'in';
      panel = `<div class="seg tabs" role="tablist">${btn('acctab', 'New account', `data-v="up" role="tab" aria-selected="${f}"`, f ? 'on' : '')}${btn('acctab', 'Sign in', `data-v="in" role="tab" aria-selected="${!f}"`, f ? '' : 'on')}</div>
        <form class="accform" data-a="accform" data-v="${f ? 'up' : 'in'}" onsubmit="return false">
          <label>Name <input id="accname" autocomplete="username" maxlength="20" required value="${esc(ACC.nv || '')}"></label>
          <label>Password <input id="accpass" type="password" autocomplete="${f ? 'new-password' : 'current-password'}" maxlength="200" required value="${esc(ACC.pv || '')}"></label>
          ${ACC.err ? `<p class="bad" role="alert">${esc(ACC.err)}</p>` : ''}
          ${btn('accgo', ACC.busy ? 'Please wait…' : f ? 'Create account' : 'Sign in', `data-v="${f ? 'up' : 'in'}" ${ACC.busy ? 'disabled' : ''}`, 'primary big')}
        </form>${f ? '<p class="muted small">No email needed. You start with every common card and 3 rulers.</p>' : ''}`;
    }
    return `<main class="title">${LOGO()}<section class="tpanel" aria-label="Account">${panel}</section><p class="tfoot">Playtest build</p></main>`;
  }
  function mainView() {
    const saved = isClient() ? null : loadSaved(), canResume = saved && saved.screen && saved.screen !== 'setup' && saved.run;
    const open = ON.status === 'ready' ? tableList().filter(t => t.open || t.room).length : 0;
    const tile = (a, pic, name, sub, badge = '') => `<button type="button" class="mtile" data-a="${a}">${art(pic, 'mart')}<b>${name}</b><span>${sub}</span>${badge}</button>`;
    return `<main class="menu mainmenu">${online() ? '' : tablesBanner()}${LOGO('small')}
      <nav class="mtiles" aria-label="Main menu">
        ${tile('goonline', 'e_warlord', 'Play online', online() ? `At table ${esc(ON.code)}` : 'Host or join a table', open && !online() ? `<em class="mbadge">${open} open</em>` : '')}
        ${tile('gosolo', 'e_golem', 'Play solo', 'With AI teammates')}
        ${tile('godecks', 'e_warlock', 'Deckbuilder', plural(PROF.decks.length, 'deck', 'decks'))}
      </nav>
      ${canResume ? `<div class="mresume">${btn('resume', 'Continue saved game', '', 'big')}</div>` : ''}</main>`;
  }
  function soloView() { return `<main class="menu sub">${subHead('Play solo')}${setupPanel()}</main>`; }
  function onlineView() {
    if (!online()) return `<main class="menu sub">${subHead('Play online')}${lobbyHTML()}</main>`;
    const leave = isHost() ? btn('n-close', 'Close table') : btn('n-leave', 'Leave table');
    return `<main class="menu sub">${subHead(`Table ${esc(ON.code)}`, btn('n-invite', 'Copy invite link', 'data-i="-1"') + leave)}${seatsPanel()}${setupPanel()}</main>`;
  }
  // The settings for a game: seats, factions, rulers, decks, mode. Online, the host sets the table and each player their own seat.
  function setupPanel() {
    fixMine(); sendAsc(); if (!isClient()) fixAsc();
    if (isHost()) for (const x of ON.seats) if (x && x.host) x.asc = myAsc();
    const st = S.setup, dis = isClient() ? 'disabled' : '';
    const encOpts = ENCOUNTERS.map(e => `<option value="${e.id}" ${st.enc === e.id ? 'selected' : ''}>${esc(e.name)}</option>`).join('');
    const pl = st.players.slice(0, st.n).map((p, i) => {
      const rulers = RULERS.filter(r => r.fac === p.faction), dd = setsSeat(i) ? '' : 'disabled';
      const locked = r => mySeat(i) && !ownsRuler(r.id);
      const decks = mySeat(i) ? PROF.decks.filter(d => d.faction === p.faction && !DECK.problems(p.ruler, d.cards).length) : [];
      const deckSel = mySeat(i) ? `<label class="sel">Deck <select data-a="sdeck" data-i="${i}">${[`<option value="">Starter deck</option>`, ...decks.map(d => `<option value="${esc(d.id)}" ${p.deckId === d.id ? 'selected' : ''}>${esc(d.name)}</option>`)].join('')}</select></label>
        ${btn('godecks', 'Edit decks', '', 'quiet')}` : `<span class="muted">${p.deckName && !isAI(i) ? 'Deck: ' + esc(p.deckName) : 'Starter deck'}</span>`;
      return `<div class="pset" style="--pc:${pc(i)}">
        <h3>P${i + 1} <span class="who">${esc(seatWho(i))}</span></h3>
        <div class="seg facs" role="group" aria-label="Faction for player ${i + 1}">${FACS.map(f => { const no = mySeat(i) && !ownedIn(f).length; return `<button type="button" class="${p.faction === f ? 'on' : ''}" data-a="sfac" data-i="${i}" data-v="${f}" title="${esc(FACTIONS[f].blurb)}" ${dd || (no ? 'disabled' : '')}>${FACTIONS[f].name}${no ? ' 🔒' : ''}</button>`; }).join('')}</div>
        <div class="rulers">${rulers.map(r => `<button type="button" class="ruler-pick ${p.ruler === r.id ? 'on' : ''} ${locked(r) ? 'locked' : ''}" data-a="sruler" data-i="${i}" data-v="${r.id}" data-h="d:${r.id}" ${dd || (locked(r) ? 'disabled' : '')}>${art(r.id, 'rart')}
          <b>${esc(r.name)}</b><i class="rtitle">${esc(r.title)}</i>${locked(r) ? '<span class="lock">Locked</span>' : `<span class="pass">${esc(r.passive)}</span>`}</button>`).join('')}</div>
        <div class="row deckrow">${deckSel}</div>
      </div>`;
    }).join('');
    const count = isClient() || online() ? '' : `<div class="opt1"><span class="lbl">Players</span><div class="seg" role="group" aria-label="Number of players">${[2, 3, 4].map(n => `<button type="button" class="${st.n === n ? 'on' : ''}" data-a="sn" data-v="${n}" ${dis}>${n}</button>`).join('')}</div></div>`;
    const mode = `<div class="opt1"><span class="lbl">Mode</span><div class="seg" role="group" aria-label="Mode"><button type="button" class="${st.mode === 'run' ? 'on' : ''}" data-a="smode" data-v="run" ${dis}>Full run</button><button type="button" class="${st.mode === 'battle' ? 'on' : ''}" data-a="smode" data-v="battle" ${dis}>Single battle</button></div>
      ${st.mode === 'run' ? '<span class="muted" title="Floors 1 and 2: battles, then an event. Floor 3: a battle. Floor 4: an elite, then an event. Floor 5: the boss. Life carries over, and you open a pack at the end.">5 floors, then a pack</span>' : `<select id="enc" data-a="senc" aria-label="Encounter" ${dis}>${encOpts}</select>`}</div>`;
    const go = isClient() ? `<p class="muted">Waiting for ${esc(nm(S.M && S.M.host) || 'the host')} to start.</p>` : btn('start', 'Start', '', 'primary big');
    return `<section class="cfg setupp"><div class="opts">${count}${mode}<span class="grow"></span>${go}</div>${st.mode === 'run' ? ascPicker() : ''}<div class="psets">${pl}</div></section>`;
  }
  // The Ascension picker: 20 Ascensions of 5 floors. Open ones are built and unlocked by someone at the table;
  // the indicator shows the highest one everyone has unlocked.
  function ascPicker() {
    const st = S.setup, recs = tableAscs(), most = Math.max(...recs), all = Math.min(...recs), cur = st.asc || 1, fl = CAMPAIGN.floorsOf(cur);
    const cells = Array.from({ length: CAMPAIGN.ASC }, (_, i) => {
      const n = i + 1, built = CAMPAIGN.ready(n), unl = most >= n || devAll(), ok = built && unl, f = CAMPAIGN.floorsOf(n);
      const why = !built ? 'not built yet' : !unl ? 'locked' : n > all ? 'unlocked by someone at the table' : 'unlocked';
      return `<button type="button" class="ascb ${n === cur ? 'on' : ''} ${!built ? 'unbuilt' : !unl ? 'locked' : ''} ${ok && n > all ? 'some' : ''}" data-a="sasc" data-v="${n}" ${ok && !isClient() ? '' : 'disabled'}
        aria-pressed="${n === cur}" title="Ascension ${n}: floors ${f[0]} to ${f[4]} (${why})"><b>${n}</b><small>${!built ? 'not built yet' : !unl ? '🔒 locked' : `floors ${f[0]}–${f[4]}`}</small></button>`;
    }).join('');
    const who = online() ? (recs.length > 1 ? `Everyone has unlocked up to <b>Ascension ${all}</b>` : `${isClient() ? 'The seated player has' : 'You have'} unlocked up to <b>Ascension ${all}</b>`) : `You have unlocked up to <b>Ascension ${all}</b>`;
    const boss = CAMPAIGN.bossOf(cur);
    return `<div class="ascpick" role="group" aria-label="Ascension"><div class="ascrow"><span class="lbl">Ascension</span><span class="ascind" title="The highest Ascension unlocked by the player who has unlocked the fewest">${who}${online() && most > all ? ` · up to ${most} by someone` : ''}</span></div>
      <div class="ascgrid">${cells}</div>
      <p class="muted ascnow">Ascension ${cur}: floors ${fl[0]} to ${fl[4]} of the Dragon Tower. Three battles, an elite and ${boss ? esc(boss.name) : 'the boss'}, with an event after floors ${fl[1]} and ${fl[3]}. Beat the boss to unlock Ascension ${Math.min(CAMPAIGN.ASC, cur + 1)} for everyone at the table.</p></div>`;
  }

  // ---------- battle screen ----------
  const PHASES = [['recoup', 'Recoup'], ['main', 'Main'], ['enemy', 'Enemy'], ['end', 'End']];
  // The floor the board stands at: the current fight's, or during an event the floor just finished. Testing tools can move the view.
  function curFloor() {
    const R = S.run; if (!R || R.mode !== 'run' || !R.ascension) return 0;
    if (R.testFloor) return R.testFloor;
    const st = R.plan[Math.min(R.stop, R.plan.length - 1)]; return st ? st.floor : 0;
  }
  // Everything the outdoor setting shows, worked out from the run state alone, so every page at an online table sees the same:
  // the floor, the five rings of this Ascension (won gold, current red, future pale) and the time of day. Dawn at the first floor,
  // dusk at the boss, one step per floor and per event (7 stops: 0..6).
  function towerScene() {
    const R = S.run;
    if (!R || R.mode !== 'run' || !R.ascension || !['battle', 'event', 'pack'].includes(S.screen)) return null;
    const floor = curFloor(), asc = CAMPAIGN.ascOf(floor), fl = CAMPAIGN.floorsOf(asc), at = fl.indexOf(floor);
    let won, step;
    if (R.testFloor) { won = at; step = [0, 1, 3, 4, 6][at]; }
    else {
      const last = R.stop >= R.plan.length, st = R.plan[Math.min(R.stop, R.plan.length - 1)];
      const beaten = last || st.k === 'event' || (S.screen === 'battle' && S.G && S.G.phase === 'won') || (S.screen === 'pack' && R.result === 'won');
      won = at + (beaten ? 1 : 0); step = Math.min(6, R.stop);
    }
    return { floor, asc, rings: fl.map((f, i) => ({ floor: f, state: i < won ? 'won' : i === at ? 'now' : 'future', boss: i === 4 })), time: step / 6, top: CAMPAIGN.FLOORS };
  }
  // A stop on the run's track: 'Floor 7', 'Floor 9 · Elite', 'Floor 10 · Boss' or 'Event'.
  function stopName(s) {
    const k = { battle: 'Battle', event: 'Event', elite: 'Elite', boss: 'Boss' }[s.k] || '';
    if (s.k === 'event' || !s.floor) return k;
    return s.k === 'battle' ? `Floor ${s.floor}` : `Floor ${s.floor} · ${k}`;
  }
  function topBar() {
    const R = S.run, brand = '<span class="brand"><i class="sigil" aria-hidden="true"></i>The Dragon Tower</span>';
    const acct = ACC.token && !LOCAL ? btn('acc', `<span class="accdot" aria-hidden="true"></span>${esc(ACC.name)}`, 'title="Your account"', 'quiet') : '';
    // Two picture settings: models (the tower, the gatehouse, the board, the room) and scenery (sky, land, sea, clouds).
    const pxSel = (kind, label, title) => `<label class="sel small">${label} <select id="pix-${kind}" title="${title}">${[['pixel', 'Pixel'], ['chunky', 'Chunky'], ['crisp', 'Fine']].map(([k, n]) => `<option value="${k}" ${W3.pixel(kind) === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`;
    const pix = W3 ? pxSel('models', 'Models', 'How the tower, the gatehouse, the board and the room are drawn') + pxSel('scenery', 'Scenery', 'How the sky, mountains, plains, sea and clouds are drawn') : '';
    const books = btn('rules', 'Rulebook') + btn('help', 'Help');
    if (!R || S.screen === 'setup' || S.screen === 'wait' || UI.decks) return `<button type="button" class="brandb" data-a="${UI.decks ? 'dbback' : 'back'}" title="Main menu">${brand}</button><span class="grow"></span>${acct}${books}`;
    const track = R.plan.map((s, i) => `<li class="${i < R.stop ? 'done' : i === R.stop ? 'now' : ''} k-${s.k}">${esc(stopName(s))}</li>`).join('');
    const ascl = R.mode === 'run' && R.ascension ? `<span class="asctag" title="Floors ${CAMPAIGN.floorsOf(R.ascension)[0]} to ${CAMPAIGN.floorsOf(R.ascension)[4]} of the Dragon Tower">Ascension ${R.ascension}${R.testFloor ? ` · viewing floor ${R.testFloor}` : ''}</span>` : '';
    return `${brand}${ascl}<ol class="track" aria-label="Run">${track}</ol><span class="grow"></span>
      ${isClient() ? '' : `<label class="sel small">Speed <select id="speed" data-a="speed">${Object.keys(SPEEDS).map(k => `<option value="${k}" ${UI.speed === k ? 'selected' : ''}>${cap(k)}</option>`).join('')}</select></label>`}
      ${pix}${S.screen === 'battle' && devAll() ? btn('tools', UI.tools ? 'Hide tools' : 'Dev tools', '', UI.tools ? 'on' : '') : ''}${books}${isClient() ? '' : btn('quit', isHost() ? 'Back to the table' : 'Menu')}`;
  }
  // The online strip: the table, its seats, and how to invite people.
  function onlineBar() {
    if (!online()) return '';
    const n = nSeats(), seats = seatList();
    const chips = Array.from({ length: n }, (_, i) => (seats[i] ? `<li style="--pc:${pc(i)}"><b>P${i + 1}</b> ${esc(seatWho(i))}</li>`
      : `<li style="--pc:${pc(i)}" class="open"><button type="button" data-a="n-invite" data-i="${i}" title="Copy an invite link to seat P${i + 1}"><b>P${i + 1}</b> open · copy invite</button></li>`)).join('');
    const seated = new Set(seats.slice(0, n).filter(x => x && x.peer).map(x => x.peer));
    const watch = ON.peers.filter(p => p.kind === 'viewer' && !p.sameTab && !seated.has(p.peer) && !(p.presence && p.presence.role === 'host')).length;
    let note = '';
    if (isClient() && !ON.hostHere) note = '<p class="bad">The host has left the table. The game waits here until they reopen it.</p>';
    else if (!ON.conn) note = '<p class="bad">Connection lost. Reconnecting…</p>';
    else if (isClient() && !mySeatAny()) {
      const open = Array.from({ length: n }, (_, i) => i).filter(i => !seats[i]);
      note = `<p class="muted">You're watching.${open.length ? ' Take an open seat to play: ' + open.map(i => btn('n-seat', `Take P${i + 1}`, `data-i="${i}"`)).join(' ') : ''}</p>`;
    }
    return `<section class="online" aria-label="Online table"><div class="orow"><span class="otag">${isHost() ? 'Hosting' : 'Online'}</span><span>Table <b>${esc(ON.code)}</b>${isClient() && S.M && S.M.host ? ` · host ${esc(nm(S.M.host))}` : ''}</span>
      <ol class="chips">${chips}</ol>${watch ? `<span class="muted">${watch} watching</span>` : ''}<span class="grow"></span>
      ${btn('n-invite', 'Copy invite link', 'data-i="-1"')}${isHost() ? btn('n-close', 'Close table') : btn('n-leave', 'Leave table')}</div>${note}</section>`;
  }
  const mySeatAny = () => Array.from({ length: nSeats() }, (_, i) => i).some(i => { const st = seatList()[i]; return st && st.peer === ON.peer; });
  function phaseLabel(G) {
    if (G.phase === 'mull') return 'Mulligan';
    if (G.phase === 'enemy') return 'Enemy Phase: ' + ({ fast: 'fast intents', units: 'enemy units act', slow: 'slow intents', done: 'slow intents' }[G.stage] || '');
    if (G.phase === 'endmain') return 'End of Main Phase';
    return { recoup: 'Recoup Phase', main: 'Main Phase', end: 'End Phase', won: 'Victory', lost: 'Defeat' }[G.phase] || G.phase;
  }
  // The top of the table: the foe's crest with enemy life as a ring, the round medallion, and any special rule.
  // The face on the foe's crest: the encounter's own picture (enc.art), or the grunt.
  const foeArt = id => { const e = ENCOUNTERS.find(x => x.id === id); return (e && e.art) || 'e_grunt'; };
  const PHASEHINT = { recoup: 'Draw a card and refill your mana.', main: 'Play cards, move and attack. Pass when you\'re done.', enemy: 'Fast intents, then enemy units act, then slow intents.', end: 'End-of-round effects resolve.' };
  function hudHTML(G, pv) {
    const enc = ENCOUNTERS.find(e => e.id === G.enc) || {}, foes = Object.values(G.foes), multi = G.players.length > 1;
    const pct = Math.max(0, Math.min(100, (100 * G.elife) / G.emax));
    const thr = f => (f.boss && multi ? G.seats.map(pi => `${esc(G.players[pi].name)} <b>${E.threatOf(G, f.k, pi)}</b>`).join(' · ') : `<b>${E.threatOf(G, f.k, f.facing != null ? f.facing : G.seats[0])}</b>`);
    const chips = foes.map(f => `<span class="thr" data-h="f:${f.k}" tabindex="0">${foes.length > 1 && f.facing != null ? `<i style="--pc:${pc(f.facing)}">vs ${esc(G.players[f.facing].name)}</i>` : ''}Threat ${thr(f)}<small>Deck ${f.deck.length}</small></span>`).join('');
    const after = pv && pv.elife ? `<span class="pvl good" title="If everyone passes now">→ ${Math.max(0, pv.elifeAfter)} if all pass</span>` : '';
    const peek = UI.peek ? `<span class="peek">Next: ${foes.map(f => f.deck.slice(0, 4).map(u => esc(E.cname(G, u))).join(', ') || 'empty').join(' | ')}</span>` : '';
    const crest = `<div class="foecrest"><div class="crest lifebox enemy" style="--p:${pct}"><span class="face">${art(foeArt(G.enc), 'fa')}</span><b>${Math.max(0, G.elife)}</b></div>
      <div class="fbox"><h2>${esc(enc.foe || foes[0].name)}</h2><span class="emax">Enemy life ${Math.max(0, G.elife)} / ${G.emax}</span>${after}<div class="chips">${chips}</div>${peek}</div></div>`;
    const ph = G.phase === 'endmain' ? 'main' : G.phase;
    const steps = PHASES.map(([k, n]) => `<li class="${ph === k ? 'now' : ''}">${n}</li>`).join('');
    const medal = `<div class="medal ph"><div class="mring" aria-label="Round ${G.round}"><small>Round</small><b>${G.round}</b></div><span class="pl">${esc(phaseLabel(G))}</span><ol class="steps">${steps}</ol></div>`;
    const cdn = isClient() ? (S.M && S.M.cd) || 0 : UI.cd ? Math.max(0, Math.ceil((UI.cd - Date.now()) / 1000)) : 0;
    const right = `${cdn ? `<p class="cdown">Everyone has passed. The Main Phase ends in <b id="cd">${cdn}</b>. Any player can withdraw.</p>` : ''}
      ${enc.rule ? `<span class="rulechip" data-h="x:rule" tabindex="0"><b>Special rule</b>${G.phased ? '<i>Phase 2</i>' : ''}</span>` : ''}`;
    return `${crest}${medal}<div class="hudr">${right}</div>`;
  }
  // The players' shared life, as a flask of light, and what passing now would cost.
  function lifeOrb(G, pv) {
    const pct = Math.max(0, Math.min(100, (100 * G.life) / G.lifeMax));
    let pvt = '';
    if (pv) {
      const names = us => us.map(u => esc(E.cname(G, u))).join(', ');
      if (pv.outcome === 'lose') pvt += '<p class="pvo lose">If everyone passes now, <b>the players lose</b> this round.</p>';
      else if (pv.outcome === 'win') pvt += '<p class="pvo win">If everyone passes now, <b>the players win</b> this round.</p>';
      pvt += pv.life ? `<p class="pvl bad">→ <b>${pv.lifeAfter}</b> if all pass</p>` : '<p class="pvl good">Safe if all pass</p>';
      if (pv.lost.length) pvt += `<p class="pvx bad">You lose ${names(pv.lost)}</p>`;
      if (pv.killed.length) pvt += `<p class="pvx good">Enemies lose ${names(pv.killed)}</p>`;
    }
    // Party life as a target. Each revealed intent aimed at the players' life clamps onto the gem as a bomb
    // with a lit fuse, and the life it will take shows as a red, cracked band at the top of the liquid.
    const atLife = G.intents.map((I, i) => ({ I, i })).filter(({ I }) => !I.done && !I.hidden && !I.cancelled && !I.locked && I.tgt && I.tgt.k === 'player');
    const dmgOf = I => { const m = /deal (\d+) damage/i.exec(D(G.c[I.uid].id).text || ''); return m ? +m[1] : 0; };
    const dmg = Math.min(G.life, atLife.reduce((t, { I }) => t + dmgOf(I), 0));
    const band = dmg ? `<span class="liqhit" style="--hb:${Math.min((100 * (G.life - dmg)) / G.lifeMax, Math.max(0, (100 * G.life) / G.lifeMax - 18))};--hh:${Math.max((100 * dmg) / G.lifeMax, Math.min(18, (100 * G.life) / G.lifeMax))}" aria-hidden="true"></span>` : '';
    const bombs = atLife.map(({ I, i }, k) => `<span class="lbomb ${D(G.c[I.uid].id).speed}" style="--k:${k}" data-h="i:${i}" data-ii="${i}" tabindex="0" aria-label="${esc(E.cname(G, I.uid))} will hit Party life for ${dmgOf(I) || 'some'}">${art(G.c[I.uid].id, 'lbart')}<i class="fuse" aria-hidden="true"></i><b>−${dmgOf(I) || '?'}</b></span>`).join('');
    return `<div class="lifewrap ${dmg ? 'threat' : ''}"><div class="lifeorb lifebox ally" style="--p:${pct}" aria-label="Party life ${G.life} of ${G.lifeMax}${dmg ? `, ${dmg} incoming` : ''}"><span class="liq" aria-hidden="true"></span>${band}<span class="lv"><b>${G.life}</b><small>${dmg ? `<em>−${dmg} incoming</em>` : `/ ${G.lifeMax}`}</small></span></div>${bombs}</div>
      <span class="olab">Party life</span>${pv ? `<div class="pv">${pvt}</div>` : ''}`;
  }
  // ---------- developer tools panel (docs/dev-tools.md) ----------
  // A floating window over the battle: it covers part of the screen but moves nothing, so the layout stays as players see it.
  // Every field keeps its value in UI.dv (by its data-dv name). The operations are DEVKIT's (public/devkit.js), so whatever
  // the panel builds, a scenario or scripts/dev.js can build too.
  const DV_TABS = [['battle', 'Battle'], ['cards', 'Cards'], ['units', 'Units'], ['foes', 'Foes'], ['scen', 'Scenario'], ['run', 'Run']];
  const dvv = (k, d = '') => (UI.dv && UI.dv[k] != null ? UI.dv[k] : d);
  const dIn = (k, label, o = {}) => `<label class="dvf ${o.cls || ''}">${label}<input data-dv="${k}" id="dv-${k}" type="${o.type || 'text'}" ${o.list ? `list="${o.list}"` : ''} ${o.size ? `size="${o.size}"` : ''} ${o.min != null ? `min="${o.min}"` : ''} placeholder="${esc(o.ph || '')}" value="${esc(dvv(k))}"></label>`;
  const dChk = (k, label) => `<label class="dvc"><input type="checkbox" data-dv="${k}" id="dv-${k}" ${dvv(k) ? 'checked' : ''}>${label}</label>`;
  const dSel = (k, label, opts, d) => `<label class="dvf">${label}<select data-dv="${k}" id="dv-${k}">${opts.map(([v, t]) => `<option value="${esc(v)}" ${String(dvv(k, d)) === String(v) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
  const dBtn = (op, label, cls = '') => btn('dv', label, `data-v="${op}"`, cls);
  const dRow = (...x) => `<div class="dvrow">${x.join('')}</div>`;
  function toolsBar() {
    const G = S.G, tab = UI.dvTab || 'battle', n = G ? G.players.length : 2;
    const head = `<div class="dvhead"><b>Dev tools</b>${G ? dSel('p', 'Acting for', G.players.map((P, i) => [i + 1, `P${i + 1} · ${D(P.ruler).name}`]), UI.pi + 1) : ''}<span class="grow"></span>
      ${dBtn('side', UI.dvSide === 'l' ? 'Move right' : 'Move left', 'small')}${dBtn('min', UI.dvMin ? 'Open' : 'Fold', 'small')}${btn('tools', 'Close', '', 'small')}</div>`;
    if (UI.dvMin) return `<section class="devpanel min ${UI.dvSide === 'l' ? 'left' : ''}" aria-label="Dev tools">${head}</section>`;
    const tabs = `<div class="dvtabs" role="tablist">${DV_TABS.map(([k, t]) => btn('dvtab', t, `data-v="${k}" role="tab" aria-selected="${tab === k}"`, tab === k ? 'on' : '')).join('')}</div>`;
    const lanes = G ? G.N : 28, cardIn = dIn('card', 'Card', { list: 'tcards', size: 20, ph: 'name or id' }) + devList();
    let body = '';
    if (tab === 'battle') body = [
      dRow(btn('t-pause', UI.paused ? 'Resume Queue' : 'Pause Queue', '', UI.paused ? 'on' : ''), btn('t-step', 'Step once'), dBtn('resolve', 'Resolve Queue')),
      dRow('<span class="lbl">Skip to</span>', dBtn('skip:main', 'Next Main Phase'), dBtn('skip:enemy', 'Enemy Phase'), dBtn('skip:end', 'End of round')),
      dRow(dIn('round', 'Round', { type: 'number', min: 1, ph: G ? G.round : '' }), dBtn('round', 'Set')),
      dRow(dIn('life', 'Party life', { type: 'number', min: 0, ph: G ? G.life : '' }), dIn('lifeMax', 'max', { type: 'number', min: 1, ph: G ? G.lifeMax : '' }), dIn('elife', 'Enemy life', { type: 'number', min: 0, ph: G ? G.elife : '' }), dIn('emax', 'max', { type: 'number', min: 1, ph: G ? G.emax : '' }), dBtn('life', 'Set')),
      dRow(btn('t-heal', 'Heal players'), btn('t-edmg', 'Enemy life −5'), btn('t-win', 'Win battle'), btn('t-lose', 'Lose battle')),
      dRow(dBtn('ai', UI.devAI ? 'AI plays every seat: on' : 'AI plays every seat', UI.devAI ? 'on' : ''), btn('t-peek', UI.peek ? 'Hide foe decks' : 'Peek at foe decks', '', UI.peek ? 'on' : ''), dBtn('seed', 'New random seed')),
      '<p class="muted small">Undo takes back each change. Speed is in the top bar.</p>'].join('');
    else if (tab === 'cards') body = [
      dRow(cardIn, dSel('where', 'to', [['hand', 'Hand'], ['top', 'Top of deck'], ['bottom', 'Bottom of deck'], ['shuffle', 'Shuffled into deck'], ['grave', 'Graveyard'], ['sig', 'Ruler Zone'], ['edict', 'Proclaimed as an Edict'], ['curse', 'Shuffled in as a Curse']], 'hand'), dIn('times', '×', { type: 'number', min: 1, size: 2, ph: '1' }), dBtn('add', 'Add', 'primary')),
      dRow(btn('t-draw', 'Draw a card'), dBtn('empty:hand', 'Empty hand'), dBtn('empty:deck', 'Empty deck'), dBtn('empty:grave', 'Empty Graveyard'), dBtn('empty:edicts', 'Remove Edicts')),
      dRow(dIn('mana', 'Mana', { type: 'number', min: 0, ph: G ? G.players[UI.pi].mana : '' }), dIn('max', 'max', { type: 'number', min: 0, ph: G ? G.players[UI.pi].max : '' }), dIn('insight', 'Insight', { type: 'number', min: 0, ph: G ? G.players[UI.pi].insight : '' }), dIn('overload', 'Overload', { type: 'number', min: 0, ph: G ? G.players[UI.pi].overload : '' }), dBtn('player', 'Set')),
      dRow(dBtn('mana10', 'Mana 10'), btn('t-mana', '+1 mana'), btn('t-max', '+1 max mana'), dBtn('crown', 'Make Monarch')),
      G ? `<p class="muted small">Targets for the selected card: ${esc(devTry(() => DEVKIT.targets(G, UI.pi + 1, devCardId()).join(', ')) || 'add it to the hand first')}</p>` : '',
      dRow(dIn('tgt', 'Play it at', { size: 8, ph: 'a3, e3, i2…' }), dChk('free', 'free'), dBtn('play', 'Play the card'), dBtn('burn', 'Burn it'))].join('');
    else if (tab === 'units') body = [
      dRow(cardIn, dSel('side', 'side', [['e', 'Enemy'], ['a', 'Friendly']], 'e'), dIn('lane', 'Lane', { type: 'number', min: 1, ph: `1–${lanes} (any)` })),
      dRow(dIn('dmg', 'Damage', { type: 'number', min: 0, size: 3 }), dIn('atk', '+Atk', { type: 'number', size: 3 }), dIn('def', '+Def', { type: 'number', size: 3 }), dIn('kw', 'Keywords', { size: 16, ph: 'Guard, Swift' }), dChk('round', 'this round only')),
      dRow(dIn('shield', 'Shield', { type: 'number', min: 0, size: 3 }), dIn('emp', 'Empower', { type: 'number', min: 0, size: 3 }), dIn('weak', 'Weaken', { type: 'number', min: 0, size: 3 }), dIn('exp', 'Expose', { type: 'number', min: 0, size: 3 }), dChk('stun', 'Stunned'), dChk('lock', 'Locked')),
      dRow(dChk('fresh', 'entered this round'), dChk('hidden', 'face down'), dChk('triggers', 'run its on-play'), dChk('replace', 'replace what is there'), dBtn('unit', 'Put unit', 'primary'), dBtn('space', 'Put on space')),
      `<p class="muted small">Change a unit on the board: name it by space (a3 = friendly lane 3, e3 = enemy lane 3). The options above apply to it.</p>`,
      dRow(dIn('ref', 'Unit', { size: 5, ph: 'e3' }), dBtn('set', 'Change'), dIn('to', 'to lane', { type: 'number', min: 1, size: 3 }), dBtn('move', 'Move'), dIn('n', 'by', { type: 'number', min: 1, size: 3 }), dBtn('hurt', 'Damage'), dBtn('kill', 'Destroy'), dBtn('remove', 'Remove')),
      dRow(dBtn('ready', 'Ready it (can Mobilise)'), dIn('atkt', 'Mobilise at', { size: 5, ph: 'e3 or l3' }), dBtn('mob', 'Attack'), dBtn('mobmove', 'Move to "to lane"'), dBtn('abil', 'Use its Order')),
      dRow(dBtn('clear:e', 'Clear enemy units'), dBtn('clear:a', 'Clear friendly units'))].join('');
    else if (tab === 'foes') body = [
      `<p class="muted small">For the foe facing the acting player.</p>`,
      dRow(dIn('threat', 'Threat', { type: 'number', min: 1, size: 3 }), dBtn('threat', 'Set')),
      dRow(dIn('fcard', 'Enemy card', { list: 'tcards', size: 20, ph: 'e_wolf' }), dChk('fhide', 'hidden'), dIn('flane', 'lane', { type: 'number', min: 1, size: 3, ph: 'auto' }), dBtn('intent', 'Reveal as an intent now', 'primary'), dBtn('ftop', 'Put on top of its deck')),
      dRow(dBtn('clearI', 'Clear this player\'s intents'), dBtn('clearIall', 'Clear all intents'), dBtn('reveal', 'Reveal hidden intents'))].join('');
    else if (tab === 'scen') body = [
      `<p class="muted small">A scenario builds a whole situation at once (keys in docs/dev-tools.md). Apply it to this battle, or start a new battle from it (its enc and rulers).</p>`,
      `<textarea data-dv="scen" id="dv-scen" rows="9" spellcheck="false" placeholder='{ "enemy": [{ "id": "e_direwolf", "lane": 3 }], "players": [{ "hand": ["d_tracker"], "mana": 5 }] }'>${esc(dvv('scen'))}</textarea>`,
      dRow(dBtn('scen', 'Apply to this battle', 'primary'), dBtn('scennew', 'New battle from it'), dBtn('scenex', 'Example')),
      dRow(dBtn('copy', 'Copy state'), dBtn('paste', 'Load state'), dBtn('scencopy', 'Copy as scenario'))].join('');
    else if (tab === 'run') body = [
      dRow(dSel('enc', 'Encounter', ENCOUNTERS.map(e => [e.id, e.name]), S.setup.enc), dBtn('battle', 'Start this battle', 'primary')),
      dRow(dIn('asc', 'Ascension', { type: 'number', min: 1, size: 3, ph: '1' }), dBtn('newrun', 'Start a Full run')),
      S.run && S.run.mode === 'run' ? dRow(`<label class="dvf">Floor <input id="tfloor" type="number" min="1" max="${CAMPAIGN.FLOORS}" value="${UI.tfloor || S.run.testFloor || curFloor() || 1}"></label>`, btn('t-floor', 'Jump to floor')) : '',
      S.run ? dRow(dSel('ev', 'Event', EVENTS.map(e => [e.id, e.name]), EVENTS[0].id), dBtn('event', 'Go to this event'), dIn('won', 'Packs for', { type: 'number', min: 1, size: 3, ph: '5' }), dBtn('packs', 'battles won: open packs')) : '',
      S.run ? dRow(dIn('rlife', 'Run life', { type: 'number', min: 1, size: 4, ph: S.run.life }), dBtn('rlife', 'Set')) : ''].join('');
    return `<section class="devpanel ${UI.dvSide === 'l' ? 'left' : ''}" aria-label="Dev tools">${head}${tabs}<div class="dvbody">${body}</div></section>`;
  }
  // Every card by name, for the card boxes (built once).
  let devListHTML = '';
  function devList() {
    if (!devListHTML) devListHTML = `<datalist id="tcards">${Object.values(CARDS).filter(d => d.type !== 'ruler' && d.name).sort((a, b) => a.name.localeCompare(b.name))
      .map(d => `<option value="${esc(d.id)}">${esc(d.name)}${d.enemy ? ' (enemy)' : d.fac ? ' · ' + esc(FACTIONS[d.fac].name) : ''}</option>`).join('')}</datalist>`;
    return devListHTML;
  }
  // A card from a card box: an id, or a name (exact first, then the first that starts with it).
  function devCard(q) {
    q = String(q || '').trim().toLowerCase(); if (!q) return null;
    const all = Object.values(CARDS).filter(d => d.type !== 'ruler' && d.name);
    return all.find(d => d.id.toLowerCase() === q) || all.find(d => d.name.toLowerCase() === q) || all.find(d => d.name.toLowerCase().startsWith(q)) || null;
  }
  const devCardId = (k = 'card') => { const d = devCard(dvv(k)); if (!d) throw new Error('Pick a card from the list first.'); return d.id; };
  const devTry = f => { try { return f(); } catch (e) { return ''; } };
  const num = k => { const v = dvv(k); return v === '' || v == null ? null : +v; };
  // Runs one change on the battle. A change that fails is taken back whole, and says why.
  function devRun(fn) {
    const G = S.G; if (!G) { toast('Start a battle first (Run tab).'); return; }
    const snap = JSON.stringify(G); let err = null;
    act(() => { try { fn(G); } catch (e) { err = e; return false; } });
    if (err) { S.G = JSON.parse(snap); changed(); render(); toast(esc(err.message)); }
  }
  function devScenario() { const t = String(dvv('scen')).trim(); if (!t) throw new Error('Write or paste a scenario first.'); try { return JSON.parse(t); } catch (e) { throw new Error('The scenario is not valid JSON: ' + e.message); } }
  const DV_EXAMPLE = { enc: 'wolves', life: 20, players: [{ clearHand: true, hand: ['d_tracker'], mana: 5, max: 5 }], ally: [{ id: 'd_squire', lane: 3, dmg: 1, status: { shield: 2 } }], enemy: [{ id: 'e_direwolf', lane: 3 }, { id: 'e_wolf', lane: 4 }], intents: [{ p: 1, id: 'e_wolf' }] };
  // Copy text, or show it to copy by hand.
  const devCopy = (txt, what) => (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => toast(`${what} copied.`), () => { window.prompt(`Copy the ${what.toLowerCase()}:`, txt); });
  function devAct(op) {
    const K = window.DEVKIT, p = UI.pi + 1, opts = () => ({ dmg: num('dmg'), atk: num('atk') || 0, def: num('def') || 0, kw: String(dvv('kw')).split(',').map(x => x.trim()).filter(Boolean), until: dvv('round') ? 'round' : undefined,
      status: { shield: num('shield') || 0, emp: num('emp') || 0, weak: num('weak') || 0, exp: num('exp') || 0, stun: !!dvv('stun') }, lock: !!dvv('lock'), fresh: !!dvv('fresh'), hidden: !!dvv('hidden'), triggers: !!dvv('triggers'), replace: !!dvv('replace'), p });
    const [k, arg] = op.split(':');
    switch (k) {
      case 'side': UI.dvSide = UI.dvSide === 'l' ? 'r' : 'l'; break;
      case 'min': UI.dvMin = !UI.dvMin; break;
      case 'resolve': devRun(G => K.resolve(G)); return;
      case 'skip': devRun(G => K.skip(G, arg)); return;
      case 'round': devRun(G => K.battle(G, { round: num('round') })); return;
      case 'life': devRun(G => K.battle(G, { life: num('life'), lifeMax: num('lifeMax'), elife: num('elife'), emax: num('emax') })); return;
      case 'seed': devRun(G => K.battle(G, { seed: Math.floor(Math.random() * 2 ** 31) })); return;
      case 'ai': UI.devAI = !UI.devAI; aiSoon(50); break;
      case 'add': devRun(G => { const id = devCardId(); for (let i = 0; i < Math.max(1, Math.min(30, num('times') || 1)); i++) K.add(G, p, id, dvv('where', 'hand')); }); return;
      case 'empty': devRun(G => K.empty(G, p, arg)); return;
      case 'player': devRun(G => K.player(G, p, { mana: num('mana'), max: num('max'), insight: num('insight'), overload: num('overload') })); return;
      case 'mana10': devRun(G => { const P = G.players[UI.pi]; K.player(G, p, { max: Math.max(P.max, 10), mana: Math.max(P.max, 10) }); }); return;
      case 'crown': devRun(G => K.crown(G, p)); return;
      case 'play': devRun(G => K.play(G, p, devCardId(), dvv('tgt') || null, { free: !!dvv('free') })); return;
      case 'burn': devRun(G => K.burn(G, p, devCardId())); return;
      case 'unit': devRun(G => K.unit(G, dvv('side', 'e'), devCardId(), num('lane'), opts())); return;
      case 'space': devRun(G => { const l = num('lane'); if (!l) throw new Error('Give the lane of the space.'); K.space(G, dvv('side', 'e'), devCardId(), l, { p, hidden: !!dvv('hidden') }); }); return;
      case 'set': devRun(G => K.set(G, dvv('ref'), opts())); return;
      case 'move': devRun(G => K.move(G, dvv('ref'), num('to'))); return;
      case 'hurt': devRun(G => K.hurt(G, dvv('ref'), num('n') || 1)); return;
      case 'kill': devRun(G => K.kill(G, dvv('ref'))); return;
      case 'remove': devRun(G => K.remove(G, dvv('ref'))); return;
      case 'ready': devRun(G => K.set(G, dvv('ref'), { ready: true })); return;
      case 'mob': devRun(G => K.mob(G, p, dvv('ref'), 'atk', dvv('atkt') || null)); return;
      case 'mobmove': devRun(G => K.mob(G, p, dvv('ref'), 'move', num('to'))); return;
      case 'abil': devRun(G => K.abil(G, p, dvv('ref'), dvv('tgt') || null)); return;
      case 'clear': devRun(G => K.clear(G, arg)); return;
      case 'threat': devRun(G => K.threat(G, p, num('threat') || 1)); return;
      case 'intent': devRun(G => K.intent(G, p, devCardId('fcard'), { hidden: !!dvv('fhide'), lane: num('flane') })); return;
      case 'ftop': devRun(G => K.foeTop(G, p, [devCardId('fcard')])); return;
      case 'clearI': devRun(G => K.clearIntents(G, p)); return;
      case 'clearIall': devRun(G => K.clearIntents(G)); return;
      case 'reveal': devRun(G => K.revealAll(G)); return;
      case 'scen': devRun(G => K.apply(G, devScenario())); return;
      case 'scennew': try { DEVAPI.scenario(devScenario()); } catch (e) { toast(esc(e.message)); } return;
      case 'scenex': UI.dv.scen = JSON.stringify(DV_EXAMPLE, null, 1); break;
      case 'scencopy': if (S.G) devCopy(JSON.stringify(devAsScenario(S.G), null, 1), 'Scenario'); return;
      case 'copy': if (S.G) devCopy(JSON.stringify({ v: 1, G: S.G, run: S.run }), 'Battle state'); return;
      case 'paste': {
        const txt = window.prompt('Paste a battle state (from Copy state):'); if (!txt) return;
        let o; try { o = JSON.parse(txt); } catch (e) { toast('That isn\'t a battle state.'); return; }
        try { DEVAPI.load(o); toast('Battle state loaded.'); } catch (e) { toast(esc(e.message)); } return; }
      case 'battle': DEVAPI.start({ enc: dvv('enc', S.setup.enc), rulers: S.run ? S.run.players.map(x => x.ruler) : undefined, tools: true }); return;
      case 'newrun': DEVAPI.start({ mode: 'run', asc: num('asc') || 1, rulers: S.run ? S.run.players.map(x => x.ruler) : undefined, tools: true }); return;
      case 'event': { const R = S.run; if (!R) return; clearTimeout(timer); UI.cd = null; S.G = null; S.screen = 'event'; S.evt = { id: dvv('ev', EVENTS[0].id), choice: {}, offer: {}, picked: {}, stage: 'choose', result: '' }; aiEvent(); break; }
      case 'packs': { const R = S.run; if (!R) return; clearTimeout(timer); UI.cd = null; R.won = Math.max(1, num('won') || 5); R.over = true; R.result = 'won'; openPacks(); return; }
      case 'rlife': { const R = S.run, v = num('rlife'); if (!R || !(v > 0)) return; R.life = v; R.max = Math.max(R.max, v); if (S.G) { S.G.life = v; S.G.lifeMax = Math.max(S.G.lifeMax, v); changed(); } break; }
      default: return;
    }
    render(); save();
  }
  // The battle as it stands, written as a scenario (the board, hands, numbers and intents; not decks or Graveyards).
  function devAsScenario(G) {
    const unit = u => { const c = G.c[u], s = E.stats(G, u), o = { id: c.id, lane: c.lane + 1 }; if (c.dmg) o.dmg = c.dmg; if (c.hidden) o.hidden = true; if (c.entered === G.round) o.fresh = true; for (const k of ['shield', 'emp', 'weak', 'exp']) if (c.st && c.st[k]) (o.status = o.status || {})[k] = c.st[k];
      const m = (c.mods || []).reduce((a, x) => ({ atk: a.atk + (x.atk || 0), def: a.def + (x.def || 0), kw: [...a.kw, ...(x.kw || [])] }), { atk: 0, def: 0, kw: [] }); if (m.atk) o.atk = m.atk; if (m.def) o.def = m.def; if (m.kw.length) o.kw = [...new Set(m.kw)]; void s; return o; };
    return { enc: G.enc, rulers: G.players.map(P => P.ruler), round: G.round, life: G.life, lifeMax: G.lifeMax, elife: G.elife, emax: G.emax,
      players: G.players.map(P => ({ clearHand: true, hand: P.hand.map(u => G.c[u].id), mana: P.mana, max: P.max, insight: P.insight || undefined, monarch: G.monarch === P.i || undefined })),
      ally: G.ally.filter(Boolean).map(unit), enemy: G.enemy.filter(Boolean).map(unit),
      intents: G.intents.filter(I => !I.done).map(I => ({ p: I.for + 1, id: G.c[I.uid].id, hidden: I.hidden || undefined })) };
  }
  // Enemy intents for this round, as a row of tokens over the board.
  function intentsRail(G) {
    const its = G.intents.map((I, i) => intentCard(G, I, i)).join('');
    return `<section class="rail" aria-label="Enemy intents">${its || '<span class="muted">No intents this round.</span>'}</section>`;
  }
  // An intent says what it will do, and why it chose what it chose; the hover card has the rest.
  function intentCard(G, I, i) {
    const d = D(G.c[I.uid].id), now = E.intentNow(G, I), q = G.queue[0];
    const front = q && q.type === 'intent' && q.idx === i;
    const pick = UI.sel && selTargets().some(t => t.k === 'intent' && t.idx === i);
    if (I.hidden && !I.done) return `<div class="intent hidden ${d.speed}" data-h="i:${i}" data-ii="${i}" tabindex="0" style="--pc:${pc(I.for)}"><span class="ic"><span class="qmark">?</span></span>
      <span class="ib"><span class="ih"><b>Hidden intent</b>${G.players.length > 1 ? `<span class="for">${esc(G.players[I.for].name)}</span>` : ''}</span><span class="why">Reveal turns it face up.</span></span><span class="spd ${d.speed}">${d.speed === 'fast' ? 'Fast' : 'Slow'}</span></div>`;
    const line = I.locked ? 'Locked: it won\'t resolve this round.' : I.cancelled ? 'Cancelled: back to the bottom of the deck.' : I.done ? 'Resolved.' : now ? `Now: ${now}.` : I.why ? I.why + '.' : cardLines(d)[0] || '';
    return `<div class="intent ${d.speed} ${I.done ? 'done' : ''} ${I.cancelled ? 'cancelled' : ''} ${front ? 'qsrc' : ''} ${pick ? 'pick' : ''}" data-h="i:${i}" data-ii="${i}" ${pick ? `data-a="itgt" data-i="${i}" role="button"` : ''} tabindex="0" style="--pc:${pc(I.for)}">
      <span class="ic">${art(d.id, 'ia')}<span class="tcost" title="Threat cost">${d.tc || 1}</span></span>
      <span class="ib"><span class="ih"><b>${esc(d.name)}</b>${d.type === 'unit' ? `<span class="mini">${d.atk}/${d.def}</span>` : ''}${G.players.length > 1 ? `<span class="for">${esc(G.players[I.for].name)}</span>` : ''}</span>
      <span class="why ${now && !I.done ? 'now' : ''}">${esc(line)}</span></span><span class="spd ${d.speed}">${d.speed === 'fast' ? 'Fast' : 'Slow'}</span></div>`;
  }
  // What the front item of the Queue acts from and on, so the board can show it.
  function frontRefs(G) {
    const it = G.queue[0], r = {}; if (!it) return r;
    const side = u => G.c[u] && G.c[u].side;
    if (it.type === 'mob' || it.type === 'abil') {
      r.src = it.uid;
      if (it.act === 'move') r.sp = side(it.uid) + '-' + it.lane;
      else if (it.tgt && it.tgt.k === 'unit') r.tgt = it.tgt.uid;
      else if (it.tgt && it.tgt.k === 'lane') r.sp = (side(it.uid) === 'a' ? 'e' : 'a') + '-' + it.tgt.lane;
    } else if (it.type === 'play') {
      if (it.tgt.k === 'unit') r.tgt = it.tgt.uid; else if (it.tgt.k === 'space' || it.tgt.k === 'espace') r.sp = (it.tgt.side || 'a') + '-' + it.tgt.lane;
    } else if (it.type === 'trig' || it.type === 'sys') r.src = it.src;
    else if (it.type === 'intent') { const I = G.intents[it.idx]; if (I.lane != null) r.sp = I.side + '-' + I.lane; if (I.tgt && I.tgt.k === 'unit') r.tgt = I.tgt.uid; }
    return r;
  }
  // targets for the current selection, in a common shape
  // Some cards take two choices: two units (Twin Bolts), or a unit and where to Shift it. Step 1 offers each
  // first choice once; once you've chosen it (UI.sel.t1), step 2 offers the second.
  function selTargets() {
    const G = S.G, s = UI.sel, T = rawTargets(); if (!s) return T;
    if (!T.some(t => t.uid2 || t.to != null)) return T;
    if (s.t1 == null) { const seen = new Set(); return T.filter(t => !seen.has(t.uid) && seen.add(t.uid)).map(t => ({ k: 'unit', uid: t.uid, step: 1 })); }
    return T.filter(t => t.uid === s.t1).map(t => (t.uid2 ? { k: 'unit', uid: t.uid2, full: t } : { k: 'dest', side: G.c[t.uid].side, lane: t.to, full: t }));
  }
  // A step-1 choice only records the choice; anything else is the play itself.
  function stepPick(t) { if (!t || !t.step) return false; UI.sel.t1 = t.uid; render(); return true; }
  function rawTargets() {
    const G = S.G, s = UI.sel; if (!s || !G || G.phase !== 'main') return [];
    if (s.k === 'card') { const P = G.players[s.pi]; return E.playTargets(G, s.pi, s.uid).filter(t => E.cost(G, s.pi, s.uid, t) <= P.mana); }
    if (s.k === 'unit') { const o = E.mobOptions(G, s.uid); return [...o.atk.map(t => ({ ...t, atk: 1 })), ...o.mv.map(l => ({ k: 'move', lane: l }))]; }
    if (s.k === 'abil') return E.abilTargets(G, s.pi, s.uid);
    return [];
  }
  function spaceTarget(T, side, lane, uid) {
    if (uid) { const t = T.find(x => x.k === 'unit' && x.uid === uid); if (t) return t; }
    return T.find(x => (x.k === 'dest' && x.side === side && x.lane === lane) || (x.k === 'space' && side === 'a' && x.lane === lane) || (x.k === 'espace' && x.side === side && x.lane === lane) || (x.k === 'lane' && side === 'e' && x.lane === lane) || (x.k === 'move' && side === 'a' && x.lane === lane)) || null;
  }
  function unitTile(G, uid, pv, tg, Q) {
    const c = G.c[uid], d = D(c.id), s = E.stats(G, uid), side = c.side;
    const ctl = E.ctl(G, uid);
    const choice = side === 'a' && G.phase === 'main' && E.hasMobChoice(G, uid);
    const canAct = choice && mySeat(ctl);
    // Floats while it still has a Mobilise it can use, until the last one it used has resolved.
    const ready = side === 'a' && (choice || G.queue.some(it => it.type === 'mob' && it.uid === uid));
    const left = side === 'a' ? Math.max(0, E.maxMob(G, uid) - c.mob) : 0;
    const fresh = c.entered === G.round && !s.kw.includes('Charge');
    const st = c.st || {};
    const tags = [];
    if (st.stun) tags.push('<i class="bad">Stunned</i>');
    if (st.shield) tags.push(`<i class="sh">Shield ${st.shield}</i>`);
    if (st.emp) tags.push(`<i class="good">+${st.emp} Atk</i>`);
    if (st.weak) tags.push(`<i class="bad">−${st.weak} Atk</i>`);
    if (st.exp) tags.push(`<i class="bad">Exposed ${st.exp}</i>`);
    if (c.hidden) tags.push('<i class="sh">Face down: Ambush</i>');
    if (E.locked(G, uid)) tags.push('<i class="bad">Locked</i>');
    if (c.insp) tags.push(`<i class="good">Inspired${c.insp > 1 ? ' ×' + c.insp : ''}</i>`);
    if (side === 'a' && d.act && d.act.order) { const cl = E.cdLeft(G, uid); tags.push(cl ? `<i class="cd">Order: ${cl} round${cl > 1 ? 's' : ''}</i>` : c.actUsed ? '<i class="cd">Order used</i>' : '<i class="ord">Order ready</i>'); }
    if (side === 'a' && fresh) tags.push('<i class="new">New: acts next round</i>');
    const falls = pv && (pv.lost.includes(uid) || pv.killed.includes(uid));
    const atkMod = s.atk - (d.atk || 0), defMod = s.def - (d.def || 0);
    let condU = false; try { condU = side === 'a' && !!(d.aura && d.aura.fn && /^[A-Z][a-z]+:/.test(d.text || '') && d.aura.fn(G, uid, uid)); } catch (e) { condU = false; }
    const cls = ['u', side, condU ? 'cond' : '', UI.sel && UI.sel.uid === uid ? 'sel' : '', canAct ? 'can' : '', ready ? 'ready' : '', falls ? 'falls' : '', tg ? 'tg' : '', side === 'a' && ctl === UI.pi ? 'mine' : '',
      Q.src === uid ? 'qsrc' : '', Q.tgt === uid ? 'qtgt' : '', UI.drag && UI.drag.uid === uid ? (UI.drag.aim ? 'aiming' : 'dragging') : ''].join(' ');
    return `<div class="${cls}" data-uid="${uid}" data-h="u:${uid}" style="--pc:${side === 'a' ? pc(ctl) : 'var(--enemy)'}">
      ${art(d.id, 'uart')}<span class="un">${esc(d.name)}</span>
      ${s.kw.length ? `<span class="ukw">${s.kw.map(k => esc(kwName(k))).join(' · ')}</span>` : ''}
      ${tags.length ? `<span class="utags">${tags.join('')}</span>` : ''}
      ${falls ? '<span class="fall">Falls this round</span>' : ''}
      ${tg ? `<span class="tgl">Targeted: ${esc(tg)}</span>` : ''}
      <span class="us"><span class="atk ${atkMod > 0 ? 'up' : atkMod < 0 ? 'dn' : ''}">${s.atk}</span>
        ${side === 'a' ? `<span class="mob" title="${choice ? 'Mobilise left' : 'Nothing to do with a Mobilise right now'}">${fresh || E.neverMobs(G, uid) ? '' : Array.from({ length: E.maxMob(G, uid) }, (_, k) => `<i class="${k < left && !st.stun ? (choice ? 'on' : 'idle') : ''}"></i>`).join('')}</span>` : ''}
        <span class="def ${c.dmg ? 'hurt' : ''} ${defMod > 0 ? 'up' : defMod < 0 ? 'dn' : ''}">${s.rem}${c.dmg ? `<small>/${s.def}</small>` : ''}</span></span>
    </div>`;
  }
  function lanesHTML(G, pv) {
    const T = selTargets(), selKind = UI.sel ? UI.sel.k : '', Q = frontRefs(G);
    const inc = {};
    if (pv) for (const e of pv.ev) if (e.k === 'atk' && e.side === 'e') { const key = e.tgt.k === 'unit' ? 'u' + e.tgt.uid : 'l' + e.tgt.lane; inc[key] = (inc[key] || 0) + e.n; }
    const ghost = {}, eghost = {}, tgBy = {};
    // Where each intent will really land, as the forecast plays the round out from here (a filled space or a
    // target that's gone changes it). Without a forecast, what the intent said when it was revealed.
    const res = {}; if (pv) for (const e of pv.ev) if (e.k === 'ires') res[e.idx] = e;
    G.intents.forEach((I, i) => {
      if (I.done) return; const d = D(G.c[I.uid].id);
      if (I.hidden || I.locked) return;
      const r = res[i];
      if (d.type === 'unit') { const l = r ? r.lane : I.lane; if (l != null) ghost[l] = i; }
      if (d.type === 'enchant') eghost[I.side + I.lane] = { d, i };
      const tu = r ? r.tgt : I.tgt && I.tgt.k === 'unit' ? I.tgt.uid : null;
      if (tu) tgBy[tu] = (tgBy[tu] ? tgBy[tu] + ', ' : '') + d.name;
    });
    const mine = new Set(E.lanesOf(G, UI.pi));
    let h = '';
    for (let l = 0; l < G.N; l++) {
      const own = G.lanes[l].owners;
      const label = G.players.length === 1 ? '' : own.map(p => `<i style="--pc:${pc(p)}">${esc(G.players[p].name)}</i>`).join('');
      const sp = side => {
        const uid = (side === 'a' ? G.ally : G.enemy)[l], en = (side === 'a' ? G.aen : G.een)[l];
        const tt = spaceTarget(T, side, l, uid);
        let tcls = '';
        if (tt) tcls = tt.atk || tt.k === 'lane' ? 't-atk' : tt.k === 'move' || tt.k === 'dest' ? 't-move' : selKind === 'card' && D(G.c[UI.sel.uid].id).type !== 'spell' ? 't-play' : 't-spell';
        let body = '';
        if (uid) body = unitTile(G, uid, pv, side === 'a' ? tgBy[uid] : '', Q);
        else if (side === 'e' && ghost[l] != null) { const i = ghost[l], I = G.intents[i], d = D(G.c[I.uid].id), front = G.queue[0] && G.queue[0].type === 'intent' && G.queue[0].idx === i;
          body = `<div class="ghost ${front ? 'qsrc' : ''}" data-h="i:${i}">${art(G.c[I.uid].id, 'uart')}<span class="un">${esc(d.name)}</span><span class="gnote">${d.speed === 'fast' ? 'Fast' : 'Slow'}: enters here</span><span class="us"><span class="atk">${d.atk}</span><span class="def">${d.def}</span></span></div>`; }
        else if (tt) body = `<span class="empty">${tt.k === 'lane' ? 'Attack this lane' : tt.k === 'move' ? 'Move here' : tt.k === 'dest' ? 'Shift it here' : tt.k === 'espace' ? 'Put it here' : 'Play here'}</span>`;
        const enc = en ? `<span class="ench ${E.isP(G.c[en].owner) ? 'p' : 'f'}" data-h="e:${en}">${esc(E.cname(G, en))}</span>` : '';
        const eg = eghost[side + l] ? `<span class="ench incoming" data-h="i:${eghost[side + l].i}">${esc(eghost[side + l].d.name)} incoming</span>` : '';
        const hit = side === 'a' ? (uid ? inc['u' + uid] : inc['l' + l]) : 0;
        const hitTag = hit ? `<span class="hit">${uid ? '−' + hit : '−' + hit + ' life'}</span>` : '';
        const key = side + '-' + l;
        return `<div class="sp ${side} ${uid ? 'occ' : ''} ${tcls} ${side === 'a' && mine.has(l) ? 'mine' : ''} ${Q.sp === key ? 'qtgt' : ''}" data-a="sp" data-side="${side}" data-lane="${l}" data-sp="${key}" data-h="l:${l}"${tcls ? ' tabindex="0" role="button"' : ''}>${side === 'e' ? enc : ''}${body}${side === 'a' ? enc + eg : ''}${hitTag}</div>`;
      };
      h += `<div class="lane ${own.length > 1 ? 'shared' : ''}" style="--pc:${pc(own[0])};--pc2:${pc(own[1] != null ? own[1] : own[0])}" data-label="${esc(label.replace(/<[^>]+>/g, ' '))}">${sp('e')}${sp('a')}</div>`;
    }
    return h;
  }
  function burnBlock(G, P, uid) {
    if (!P.hand.includes(uid)) return 'Only cards in your hand can be burned.';
    if (G.c[uid].burned) return 'Already burned this battle.';
    if (D(G.c[uid].id).noBurn) return 'This card can\'t be burned.';
    if (P.burnedRound) return E.extraBurns(G, P.i) && (P.burnsR || 1) < 1 + E.extraBurns(G, P.i) ? 'Your second burn this round must be a Drakmetamorph.' : 'You\'ve already burned this round.';
    return '';
  }
  // Hand order is a display choice on this screen only: the engine's hand order is untouched.
  function handOrder(P) {
    const o = UI.order[P.i] || [], at = u => { const k = o.indexOf(u); return k < 0 ? 1e6 + P.hand.indexOf(u) : k; };
    return [...P.hand].sort((a, b) => at(a) - at(b));
  }
  function moveInHand(pi, uid, to) {
    const P = S.G.players[pi], cur = handOrder(P).filter(u => u !== uid);
    cur.splice(Math.max(0, Math.min(cur.length, to)), 0, uid); UI.order[pi] = cur;
  }
  function seatTabs(G) {
    return G.players.length > 1 ? `<div class="ptabs" role="tablist">${G.seats.map(pi => { const Q = G.players[pi]; return `<button type="button" role="tab" aria-selected="${pi === UI.pi}" class="ptab ${pi === UI.pi ? 'on' : ''}" data-a="ptab" data-i="${pi}" style="--pc:${pc(pi)}"><b>${esc(online() ? pLabel(pi) : Q.name + (isAI(pi) ? " · AI" : ""))}</b> ${Q.mana}/${Q.max} mana · ${Q.hand.length} cards${Q.passed ? ' · <em>Passed</em>' : ''}</button>`; }).join('')}</div>` : '';
  }
  // The mana pool's fire: tongues of flame and rising embers, kept inside the pool's rim by its round mask.
  const POOLFIRE = '<span class="mp-fire" aria-hidden="true">' + '<i class="f"></i>'.repeat(6) + '<i class="e"></i>'.repeat(6) + '</span>';
  // Short animations that must survive the panel being redrawn: each remembers when its change happened,
  // and a redraw resumes it with a negative delay. A value seen for the first time does not animate.
  const FX = {};
  function fxAge(key, val, ms) {
    const now = performance.now(), r = FX[key];
    if (!r) { FX[key] = { v: val, t: -1e9 }; return null; }
    if (r.v !== val) { r.v = val; r.t = now; r.from = !val; }
    const age = now - r.t; return age < ms ? `--fx:-${(age / 1000).toFixed(3)}s` : null;
  }
  function playerPanel(G) {
    const P = G.players[UI.pi], main = G.phase === 'main';
    const me = mySeat(P.i);
    const pn = Math.max(P.max, P.mana, 1), pips = Array.from({ length: Math.max(P.max, P.mana) }, (_, k) => `<i class="${k < P.mana ? 'on' : ''}" style="--k:${k};--n:${pn}"></i>`).join('');
    const held = UI.sel && UI.sel.k === 'card' && UI.sel.pi === P.i ? UI.sel.uid : null;
    const canB = held && E.canBurn(G, P.i, held), bmsg = held ? (canB ? 'Drop here to burn: +1 max mana' : burnBlock(G, P, held)) : P.burnedRound ? 'Burned this round' : 'Burn ready';
    // The pool burns while this round's burn is still unused; burning a card puts it out in a puff of smoke.
    const fire = me && !P.burnedRound && P.hand.length > 0;
    const gk = (S.run ? S.run.stop : '') + ':' + G.enc + ':' + P.i;
    const burnFx = fxAge('burn:' + gk, !!P.burnedRound, 2600), burning = burnFx && P.burnedRound;
    const passFx = fxAge('pass:' + gk, !!P.passed, 800);
    const sig = P.rz[0] || null, extra = [...P.adv, ...P.grave.filter(u => E.zoneOf(G, P.i, u) === 'grave')];
    const order = [...(sig ? [sig] : []), ...extra, ...handOrder(P)], n = order.length;
    // Fan: each card turns a little around a point below the hand, like cards held in a hand.
    const step = n > 1 ? Math.min(2.6, 12 / (n - 1)) : 0;
    const cards = order.map((u, i) => { const r = (i - (n - 1) / 2) * step; return handCard(G, P, u, u === sig, `--r:${r.toFixed(2)}deg;--y:${(r * r * 0.3).toFixed(1)}px;--z:${i + 1}`); }).join('');
    const pile = (k, label, list) => `<button type="button" class="pile ${k}" data-a="pile" data-v="${k}" title="Look at your ${label.toLowerCase()}${k === 'deck' ? ' (shown in cost order, not draw order)' : ''}"><span class="stack"><i aria-hidden="true"></i><i aria-hidden="true"></i><i aria-hidden="true"></i><b>${list.length}</b></span><span>${label}</span></button>`;
    const passTitle = G.players.length > 1 ? 'Pass (E): the Main Phase ends once everyone has passed' : 'Pass (E): end the Main Phase';
    const rd = D(P.ruler), pool = fire ? 'lit' : 'dark';
    // One row along the bottom: the ruler, then the hand between the mana pool and End turn, then the deck
    // and graveyard. The hand's zone has a fixed width, so a bigger hand only overlaps more and nothing moves.
    return `<section class="pp" style="--pc:${pc(P.i)}">
      <div class="pbar">
        <div class="pruler">${pstat(G, P)}<span class="rport ${rd.cond && rd.cond(G, P.i) ? 'cond' : ''}" data-h="r:${P.i}" tabindex="0" aria-label="Ruler: ${esc(rd.name)}"><span class="rframe">${art(P.ruler, 'rpa')}<i class="gem t"></i><i class="gem l"></i><i class="gem r"></i></span><span class="rname"><b>${esc(rd.name)}</b>${rd.title ? `<small>${esc(rd.title)}</small>` : ''}</span></span></div>
        <div class="hzone">
          <div class="hwrap">${discoverHTML(G, P, me)}<div class="abar">${actionBar(G)}</div>
            <div class="hand fan" aria-label="${esc(P.name)}'s hand. Drag a card sideways, or press Alt and an arrow key, to reorder it. Number keys pick a card.">${cards || '<span class="muted">No cards in hand.</span>'}</div>
          </div>
          <div class="pmana">
            <div class="mana orb pool ${pool} ${burning ? 'burnfx' : ''} ${held ? (canB ? 'canburn' : 'noburn') : ''} ${P.burnedRound ? 'spent' : ''}" ${burning ? `style="${burnFx}"` : ''} data-a="manaburn" ${canB ? 'tabindex="0" role="button"' : ''} aria-label="Mana ${P.mana} of ${P.max}. ${esc(bmsg)}" title="Mana. While the pool burns you may still burn a card this round: drag it here for +1 maximum mana and 1 mana now.">
              <span class="mp-rim" aria-hidden="true"></span><span class="mp-hole" aria-hidden="true">${fire || burning ? POOLFIRE : ''}<span class="mp-cold"></span></span>${burning ? '<span class="smoke" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>' : ''}<span class="ring" aria-hidden="true">${pips}</span><b>${P.mana}<small>/${P.max}</small></b><span class="ol">${held ? (canB ? 'Burn' : 'No burn') : P.burnedRound ? 'Burned' : 'Mana'}</span></div>
          </div>
          <div class="ppass">${btn('pass', `<span class="coin3d" aria-hidden="true"><span class="cf front"><span>End<br>turn</span><small>Pass · E</small></span><span class="cf back"><span>Passed</span><small>Withdraw</small></span></span><span class="coinshine" aria-hidden="true"></span><span class="sr">${P.passed ? 'Passed. Withdraw your pass' : 'End turn: pass'}</span>`, `${main && me ? '' : 'disabled'} title="${passTitle}" aria-pressed="${!!P.passed}"${passFx ? ` style="${passFx}"` : ''}`, 'passbtn ' + (P.passed ? 'on' : 'primary') + (passFx ? (P.passed ? ' flipon' : ' flipoff') : ''))}</div>
        </div>
        <div class="ppiles"><div class="ptop">${G.players.length > 1 ? `<div class="pwho" aria-label="Who has passed">${G.players.map(Q => `<i class="${Q.passed ? 'done' : ''}" style="--pc:${pc(Q.i)}" title="${esc(Q.name)}: ${Q.passed ? 'has passed and is waiting' : 'still playing'}"><b>${esc(Q.name)}</b>${Q.passed ? 'Passed' : 'Playing'}</i>`).join('')}</div>` : ''}<div class="pmini">${btn('undo', 'Undo', `title="Undo (Ctrl+Z)" ${canUndo() && main ? '' : 'disabled'}`, 'quiet')}${btn('hsort', 'Sort', `title="Sort your hand by cost" ${me && P.hand.length > 1 ? '' : 'disabled'}`, 'quiet')}</div></div>${pile('deck', 'Deck', P.deck)}${pile('grave', 'Graveyard', P.grave)}</div>
      </div>
    </section>`;
  }
  // Insight, the crown, Overload and Edicts: shown only when they matter.
  function pstat(G, P) {
    const chips = [];
    if (P.insight) chips.push(`<i class="ins" data-h="x:insight" tabindex="0" title="Insight">Insight <b>${P.insight}</b></i>`);
    if (G.monarch === P.i) chips.push('<i class="crown" data-h="x:monarch" tabindex="0">Monarch</i>');
    if (P.overload) chips.push(`<i class="bad" data-h="x:overload" tabindex="0">Overload ${P.overload} next round</i>`);
    else if (P.ovNow) chips.push(`<i class="bad" data-h="x:overload" tabindex="0">Overloaded: −${P.ovNow} mana</i>`);
    // Edicts hang as banners, art and name on each: shown only while you have one in force.
    if (P.edicts.length) {
      const own = P.edicts.filter(u => !G.c[u].shared), max = E.edictMax(G, P.i), shared = P.edicts.filter(u => G.c[u].shared);
      const ban = u => `<i class="edban ${G.c[u].shared ? 'shared' : ''}" data-h="e:${u}" data-edict="${u}" tabindex="0">${art(G.c[u].id, 'edart')}<span>${esc(E.cname(G, u))}${G.c[u].shared ? '<small>shared</small>' : ''}</span></i>`;
      chips.push(`<span class="edicts" aria-label="Edicts ${own.length} of ${max}"><b class="edhead">Edicts ${own.length}/${max}</b>${own.map(ban).join('')}${shared.map(ban).join('')}</span>`);
    }
    if (P.peek) chips.push(`<i class="muted">Foe's next card: ${esc(D(P.peek).name)}</i>`);
    return chips.length ? `<span class="pstat">${chips.join('')}</span>` : '';
  }
  // A pending Discover: pick one of the cards to add it to your hand.
  function discoverHTML(G, P, me) {
    const ch = P.disc && P.disc[0]; if (!ch) return '';
    return `<div class="discover" role="group" aria-label="Discover"><b>${esc(ch.why || 'Discover')}: choose one${ch.cmod ? ` (it costs ${-ch.cmod} less this round)` : ''}.</b>
      <div class="dopts">${ch.ids.map((id, k) => `<button type="button" class="card" data-a="disc" data-k="${k}" data-h="d:${id}" ${me ? '' : 'disabled'}>${cardFace(D(id), { short: true })}</button>`).join('')}</div>${P.disc.length > 1 ? `<span class="muted">${P.disc.length - 1} more to choose after this.</span>` : ''}</div>`;
  }
  function canUndo() {
    if (isClient()) return !!(S.M && S.M.undo >= 0 && mySeat(S.M.undo));
    const top = UI.undo[UI.undo.length - 1];
    return !!top && (!online() || mySeat(top.pi));
  }
  // A card whose condition holds right now glows gently: Combo once you've cast a spell this round,
  function condOn(G, P, d) {
    const t = d.text || '';
    return /Combo:/.test(t) && P.n.spellsR > 0;
  }
  function handCard(G, P, uid, isSig, fan = '') {
    const c = G.c[uid], d = D(c.id);
    const can = E.canPlay(G, P.i, uid) && mySeat(P.i), mc = E.minCost(G, P.i, uid);
    const z = E.zoneOf(G, P.i, uid), rd = D(P.ruler);
    const tag = isSig ? `Ruler Zone${P.rz.length > 1 ? ' ×' + P.rz.length : ''}${rd.sigOnce ? (P.sigR === G.round ? ' · used this round' : ' · once a round') : ''}` : z === 'adv' ? 'Adventure: play the unit' : z === 'grave' ? 'Flashback' : c.burned ? 'Burned' : c.disc ? 'Discovered' : '';
    const on = UI.sel && UI.sel.uid === uid;
    return `<button type="button" class="card ${condOn(G, P, d) ? 'cond' : ''} ${isSig ? 'sig' : ''} ${z === 'adv' || z === 'grave' ? 'xzone' : ''} ${can ? 'play' : ''} ${on ? 'sel' : ''} ${UI.drag && UI.drag.uid === uid ? (UI.drag.aim ? 'aiming' : 'dragging') : ''}" data-a="hand" data-uid="${uid}" data-h="c:${uid}" aria-pressed="${!!on}"${fan ? ` style="${fan}"` : ''}>${cardFace(d, { cost: isFinite(mc) ? mc : E.cost(G, P.i, uid, null), tag, short: true })}</button>`;
  }
  function actionBar(G) {
    const s = UI.sel, P = G.players[UI.pi];
    // Nothing to say while idle: the bar only appears while something is picked up, dragged or chosen.
    if (G.phase !== 'main') return G.phase === 'mull' ? '<span class="muted">Mulligan first.</span>' : '';
    if (!mySeat(UI.pi)) return `<span class="muted">You're looking at ${esc(pLabel(UI.pi))}'s hand. ${isAI(UI.pi) ? 'An AI teammate plays this seat.' : 'Only the person in that seat can act for it.'}</span>`;
    if (UI.drag) return `<span id="dragmsg">${esc(dragMsg(null))}</span>`;
    if (!s) return '';
    if (s.k === 'card') {
      const d = D(G.c[s.uid].id), T = selTargets();
      const msg = T.length ? (T[0].k === 'none' ? 'Drop it on the board to play it.' : T[0].k === 'intent' ? 'Choose a highlighted enemy intent above the board.' : T[0].step ? (D(G.c[s.uid].id).shiftTo ? 'Choose the unit to Shift.' : 'Choose the first unit.') : T[0].full ? (T[0].k === 'dest' ? 'Now choose where to Shift it.' : 'Now choose the second unit.') : 'Drop it on a highlighted space.') : !isFinite(E.minCost(G, UI.pi, s.uid)) ? 'No legal target right now.' : 'Not enough mana to play it.';
      // An Adventure that needs no target is played with a button; one that targets a unit, by clicking the unit.
      const advT = T.find(t => t.adv && t.k === 'none'), advU = !advT && T.some(t => t.adv);
      const advB = advT ? btn('advgo', `Adventure: ${esc(d.adv.name || d.name)} (${E.cost(G, UI.pi, s.uid, advT)} mana)`, '', 'warm') : '';
      return `<b>${esc(d.name)}</b> <span class="muted">${advU ? 'Click a highlighted unit to play its Adventure, or a space to play the unit.' : msg}${E.canBurn(G, UI.pi, s.uid) ? ' Or drop it on your mana to burn it.' : ''}</span> ${advB} ${btn('cancel', 'Cancel')}`;
    }
    if (s.k === 'unit') {
      const c = G.c[s.uid], d = D(c.id), o = E.mobOptions(G, s.uid);
      const why = c.zone !== 'board' ? '' : c.st.stun ? 'It\'s Stunned.' : c.entered === G.round && !E.stats(G, s.uid).kw.includes('Charge') ? 'It entered this round, so it can\'t act yet.' : c.mob >= E.maxMob(G, s.uid) ? 'It has already Mobilised this round.' : E.neverMobs(G, s.uid) ? 'It can\'t move or attack.' : !E.hasMobChoice(G, s.uid) ? 'It has no legal move or target right now.' : '';
      const ab = d.act && E.canActivate(G, UI.pi, s.uid) ? btn('abil', esc(d.act.text) + ` (${E.actCost(G, UI.pi, s.uid)} mana)`, '', 'warm') : '';
      return `<b>${esc(d.name)}</b> <span class="muted">${o.atk.length || o.mv.length ? `${o.atk.length ? 'Red: attack.' : ''} ${o.mv.length ? 'Blue: move.' : ''}` : why || 'No legal moves or attacks.'}</span> ${ab} ${btn('cancel', 'Cancel')}`;
    }
    if (s.k === 'abil') return `<b>${esc(D(G.c[s.uid].id).name)}</b> <span class="muted">Choose a target for its ability.</span> ${btn('cancel', 'Cancel')}`;
    return '';
  }
  // The Queue: a column of tokens; the top one resolves next.
  function queueBar(G) {
    const shown = G.queue.slice(0, 14);
    const items = shown.map((it, i) => { const p = E.isP(it.who), who = p ? pc(it.who) : 'var(--enemy)';
      return `<li class="qi ${it.kind} ${p ? '' : 'foe'} ${i === 0 ? 'now' : ''}" style="--pc:${who}" data-q="${it.q}" data-h="q:${i}" tabindex="0"><span class="qb" aria-hidden="true">${p ? 'P' + (it.who + 1) : '☠'}</span>
        <span class="qt"><span class="qk">${i === 0 ? 'Resolves next' : it.kind === 'trig' ? 'Trigger' : 'Then'}</span><span class="qd">${esc(it.desc)}</span></span></li>`; }).join('');
    const more = G.queue.length > shown.length ? `<li class="qmore">+${G.queue.length - shown.length} more</li>` : '';
    return `<section class="qbar ${G.queue.length ? 'busy' : ''}" aria-label="Queue"><h3>Queue <span class="qn">${G.queue.length}</span>${(isClient() ? S.M && S.M.paused : UI.paused) ? '<span class="paused">Paused</span>' : ''}</h3>
      ${G.queue.length ? `<ol>${items}${more}</ol>` : '<p class="qempty">Empty. Played cards, moves and enemy intents wait here, then resolve from the top.</p>'}</section>`;
  }
  // The Queue and the Log share one panel. The Log waits behind its tab, and the panel turns back to
  // the Queue whenever something new joins it.
  function sidePanel(G) {
    if (G.queue.length > (UI.lastQn || 0) && UI.stab === 'log') UI.stab = 'q';
    UI.lastQn = G.queue.length;
    const onLog = UI.stab === 'log';
    if (onLog) UI.logSeen = G.log.length;
    const unread = !onLog && G.log.length > (UI.logSeen || 0);
    const paused = (isClient() ? S.M && S.M.paused : UI.paused) ? '<span class="paused">Paused</span>' : '';
    return `<aside class="side tab-${onLog ? 'log' : 'q'}"><div class="sidein"><div class="stabs" role="tablist">
        <button type="button" role="tab" class="stab ${onLog ? '' : 'on'}" aria-selected="${!onLog}" data-a="stab" data-v="q">Queue <span class="qn">${G.queue.length}</span>${paused}</button>
        <button type="button" role="tab" class="stab ${onLog ? 'on' : ''}" aria-selected="${onLog}" data-a="stab" data-v="log">Log${unread ? '<i class="dot" aria-label="new entries"></i>' : ''}</button></div>
      ${queueBar(G)}${logHTML(G)}</div></aside>`;
  }
  function logHTML(G) {
    const rows = G.log.slice(-120).map(e => `<li class="${e.c}">${esc(e.m)}</li>`).join('');
    return `<section class="panel log"><h3>Log</h3><ol id="log">${rows}</ol></section>`;
  }
  function tipHTML(key) {
    const G = S.G, [k, a] = key.split(':');
    const big = (d, o) => `<div class="card big ${d.enemy ? 'en' : ''}">${cardFace(d, o)}</div>`;
    if (k === 'd') { const d = D(a); return d ? big(d) + termsHTML(d, d.kw) : ''; }
    if (!G) return '';
    if (k === 'u' && G.c[a] && G.c[a].zone === 'board') return unitTip(G, a) + laneTip(G, G.c[a].lane, true);
    if (k === 'l' && G.lanes[+a]) return laneTip(G, +a, false);
    if (k === 'c' && G.c[a]) return handTip(G, a, !!(tip.el && tip.el.closest && tip.el.closest('.pp .hand')));
    if (k === 'e' && G.c[a] && (G.c[a].zone === 'ench' || G.c[a].zone === 'board' || G.c[a].zone === 'edict')) return enchTip(G, a, big);
    if (k === 'i' && G.intents[+a] && G.intents[+a].hidden && !G.intents[+a].done) return '<p class="tl"><b>Hidden intent</b></p><p>A boss keeps some of its plans secret. Reveal turns it face up; Lómen\'s Oracles are the counter.</p>';
    if (k === 'i' && G.intents[+a]) {
      const I = G.intents[+a], d = D(G.c[I.uid].id), now = E.intentNow(G, I);
      const head = [Object.keys(G.foes).length > 1 ? esc(E.who(G, I.foe)) : '', G.players.length > 1 ? 'for ' + esc(G.players[I.for].name) : '', I.done ? 'resolved' : ''].filter(Boolean).join(', ');
      return `${head ? `<p class="tl">${head[0].toUpperCase() + head.slice(1)}.</p>` : ''}${I.why ? `<p class="why">${esc(I.why)}.</p>` : ''}${now ? `<p class="why now">Now: ${esc(now)}.</p>` : ''}${big(d)}${termsHTML(d, d.kw)}`;
    }
    if (k === 'q' && G.queue[+a]) {
      const it = G.queue[+a], src = it.type === 'intent' ? G.intents[it.idx].uid : it.uid || it.src, d = src && G.c[src] ? D(G.c[src].id) : null;
      return `<p class="tl"><b>${+a === 0 ? 'Resolves next' : `Number ${+a + 1} in the Queue`}:</b> ${esc(it.desc)}.</p>${d ? big(d) : ''}`;
    }
    if (k === 'r' && G.players[+a]) return big(D(G.players[+a].ruler));
    if (k === 'x' && { insight: 1, monarch: 1, overload: 1 }[a]) return `<p class="tl"><b>${{ insight: 'Insight', monarch: 'Monarch', overload: 'Overload' }[a]}</b></p><p>${esc(KW[{ insight: 'Insight', monarch: 'Monarch', overload: 'Overload' }[a]])}</p>`;
    if (k === 'x' && a === 'rule') { const enc = ENCOUNTERS.find(e => e.id === G.enc); return enc && enc.rule ? `<p class="tl"><b>Special rule</b></p><p>${esc(enc.rule)}</p>${G.phased ? '<p class="why now">Phase 2 has begun.</p>' : ''}` : ''; }
    if (k === 'f' && G.foes[a]) {
      const f = G.foes[a];
      return `<p class="tl"><b>Threat</b></p><p>Each round, ${esc(f.name)} reveals cards for ${f.boss ? 'each player' : esc(G.players[f.facing].name)} from the top of its deck until the next card's threat cost won't fit in its Threat. It always reveals at least one.</p><p>Escalate cards raise its Threat by 1 when they resolve${f.boss ? ', for the player they were revealed for' : ''}.</p><p class="muted">Deck ${f.deck.length} · Graveyard ${f.grave.length}</p>`;
    }
    return '';
  }
  // Hover card for a lane enchant: where it is, what it does and what it's doing right now.
  function enchTip(G, uid, big) {
    const c = G.c[uid], d = D(c.id), bits = [];
    if (E.isP(c.owner) && G.players.length > 1) bits.push(`Played by ${esc(G.players[c.owner].name)}.`);
    const unit = (c.side === 'a' ? G.ally : G.enemy)[c.lane];
    const L = unit && E.stats(G, unit).layers.find(x => x.src === d.name && x.on === 'space');
    if (L && L.label) bits.push(`Now: ${esc(E.cname(G, unit))} ${esc(L.label)}.`);
    if (d.tax) bits.push(`Enchanting over it costs ${d.tax} more.`);
    return `${big(d)}${bits.length ? `<p class="why">${bits.join(' ')}</p>` : ''}${termsHTML(d, d.kw)}`;
  }
  // The Enchants on a lane, both spaces and any on their way, each cut to what it does and what it's doing now.
  // No Enchant on the lane: no panel (and nothing extra under a unit's own card).
  function laneTip(G, l, brief) {
    // "Enchant an enemy space in or next to your lanes: the next unit … takes 2 damage." → "The next unit … takes 2 damage."
    // Enemy Enchants say only where they go ("Goes on …"); their effect is the text of their ability.
    const short = d => {
      let t = d.text || '';
      if (/^Goes on/i.test(t)) { const h = Object.values(d).find(v => v && typeof v === 'object' && typeof v.text === 'string' && v.text); if (h) t = h.text; }
      t = t.replace(/^Enchant[^:]*:\s*/i, ''); t = t.charAt(0).toUpperCase() + t.slice(1);
      return t.length > 80 ? t.slice(0, 78).replace(/\s+\S*$/, '') + '…' : t;
    };
    const rows = [];
    for (const side of ['e', 'a']) {
      const en = (side === 'a' ? G.aen : G.een)[l]; if (!en) continue;
      const c = G.c[en], d = D(c.id), unit = (side === 'a' ? G.ally : G.enemy)[l];
      const L = unit && E.stats(G, unit).layers.find(x => x.src === d.name && x.on === 'space');
      const now = L && L.label ? `${E.cname(G, unit)} ${L.label}` : unit ? '' : 'Waiting for a unit';
      rows.push(`<li class="${E.isP(c.owner) ? 'p' : 'f'}">${art(d.id, 'lt-art')}<span><b>${esc(d.name)}</b> <small>${side === 'a' ? 'your space' : 'enemy space'}</small><br>${esc(short(d))}${now ? `<em>${esc(now)}</em>` : ''}</span></li>`);
    }
    G.intents.forEach(I => {
      if (I.done || I.hidden) return; const d = D(G.c[I.uid].id);
      if (d.type === 'enchant' && I.lane === l) rows.push(`<li class="lt-inc">${art(d.id, 'lt-art')}<span><b>${esc(d.name)}</b> <small>incoming</small><br>${esc(short(d))}</span></li>`);
    });
    if (!rows.length) return '';
    return `<div class="lanetip ${brief ? 'brief' : ''}"><p class="lth"><b>Lane ${l + 1} Enchants</b></p><ul>${rows.join('')}</ul></div>`;
  }
  function unitTip(G, uid) {
    const c = G.c[uid], d = D(c.id), s = E.stats(G, uid), ctl = E.ctl(G, uid), bits = [];
    if (c.side === 'a' && G.players.length > 1 && c.owner !== ctl) bits.push(`Owned by ${esc(G.players[c.owner].name)}, controlled by ${esc(G.players[ctl].name)}.`);
    if (c.dmg) bits.push(`${c.dmg} damage taken (Def ${s.def}).`);
    const ls = s.layers.filter(L => L.src !== 'Status');
    const layers = ls.length ? `<ol class="layers">${ls.map(L => `<li><b>${esc(L.label || '')}</b> <span class="muted">from ${esc(L.src || 'an effect')}${L.on === 'space' ? '' : L.dur ? ', ' + esc(L.dur) : ''}</span></li>`).join('')}</ol>` : '';
    return `${bits.length ? `<p class="tl">${bits.join(' ')}</p>` : ''}<div class="card big ${c.side === 'e' ? 'en' : ''}">${cardFace(d, { stats: s, kw: s.kw })}</div>${termsHTML(d, s.kw, c.st)}${layers}`;
  }
  function handTip(G, uid, inHand) {
    const c = G.c[uid], d = D(c.id), P = E.isP(c.owner) ? G.players[c.owner] : null, notes = [];
    const mc = P ? E.minCost(G, P.i, uid) : d.cost;
    if (P && isFinite(mc) && mc !== d.cost) notes.push(`Costs ${mc} now. ${D(P.ruler).name}: ${D(P.ruler).passive}`);
    if (c.burned) notes.push('Burned this battle, so it can\'t be burned again.');
    const rest = notes.map(n => `<p class="note">${esc(n)}</p>`).join('') + termsHTML(d, d.kw);
    if (inHand) return rest ? `<div class="tipside">${rest}</div>` : '';
    return `<div class="card big ${d.enemy ? 'en' : ''}">${cardFace(d, { cost: isFinite(mc) ? mc : d.cost })}</div>${rest}`;
  }

  function mullView(G) {
    const todo = G.seats.filter(pi => !G.players[pi].mull && mySeat(pi));
    if (!todo.length) {
      const wait = G.seats.filter(pi => !G.players[pi].mull).map(pLabel);
      return `<div class="ov"><div class="dlg" role="dialog" aria-label="Mulligan"><h2>Waiting</h2><p>Waiting for ${esc(wait.join(', '))} to choose ${wait.length > 1 ? 'their opening hands' : 'an opening hand'}.</p></div></div>`;
    }
    if (!todo.includes(UI.pi)) UI.pi = todo[0];
    const P = G.players[UI.pi], sel = UI.mull[UI.pi] || [];
    return `<div class="ov"><div class="dlg wide" role="dialog" aria-label="Mulligan">
      <h2>${G.players.length > 1 ? esc(P.name) + ': ' : ''}your opening hand</h2>
      <p>Pick any cards to redraw. They go to the bottom of your deck, and you draw that many. You get one mulligan.</p>
      <div class="hand">${P.hand.map(u => `<button type="button" class="card ${sel.includes(u) ? 'redraw' : ''}" data-a="mull" data-uid="${u}" data-h="c:${u}" aria-pressed="${sel.includes(u)}">${cardFace(D(G.c[u].id))}${sel.includes(u) ? '<span class="burnok redrawmk">Redraw</span>' : ''}</button>`).join('')}</div>
      <div class="row">${btn('mullgo', sel.length ? `Redraw ${sel.length} card${sel.length > 1 ? 's' : ''}` : 'Keep this hand', '', 'primary big')}</div></div></div>`;
  }
  function resultView(G) {
    const R = S.run, won = G.phase === 'won';
    const last = R.stop >= R.plan.length - 1;
    const next = !won ? (R.mode === 'run' ? 'Open your pack' : 'Back to the menu') : R.mode !== 'run' ? 'Back to the menu' : last ? 'Open your pack' : 'Continue the run';
    return `<div class="ov"><div class="dlg" role="dialog" aria-label="Battle over">
      <h2 class="${won ? 'good' : 'bad'}">${won ? 'Victory' : 'Defeat'}</h2>
      <p>${won ? `Enemy life reached 0 in round ${G.round}.` : `The players' life reached 0 in round ${G.round}.`} The players' life is ${Math.max(0, G.life)} of ${G.lifeMax}${won ? ' and carries over to the next battle.' : '.'}</p>
      ${R.mode === 'run' ? `<p class="muted">${won && !last && R.plan[R.stop + 1] ? `Next: ${esc(stopName(R.plan[R.stop + 1]))}. ` : ''}Battles won this run: ${R.won + (won ? 1 : 0)}. Your end-of-run pack holds 2 cards for each.</p>` : ''}
      <div class="row">${online() && !isHost() && !mySeatAny() ? '<span class="muted">Waiting for a player to continue.</span>' : btn('next', next, '', 'primary big')}</div></div></div>`;
  }
  function battleView() {
    const G = S.G, pv = preview(), T = selTargets(), anywhere = T.length === 1 && T[0].k === 'none';
    const ph = G.phase === 'endmain' ? 'main' : G.phase;
    return `<main class="game table ph-${ph}">${UI.tools ? toolsBar() : ''}
      <section class="hud">${hudHTML(G, pv)}</section>
      <div class="lifec">${G.players.length > 1 ? `<div class="lside">${seatTabs(G)}</div>` : ''}${lifeOrb(G, pv)}</div>
      <div class="centre">${intentsRail(G)}
        <div class="boardwrap ${anywhere ? 'tnone' : ''}"><div class="board">${lanesHTML(G, pv)}</div>
          <div class="spin" role="group" aria-label="Turn the table">${btn('spinl', '<i class="ar l"></i>', 'title="Turn the table left (←)" aria-label="Turn left"', 'quiet')}${btn('spinhome', G.players.length > 1 ? 'Your lanes' : 'Centre', 'title="Turn back to your lanes (Home)"', 'quiet')}${btn('spinr', '<i class="ar r"></i>', 'title="Turn the table right (→)" aria-label="Turn right"', 'quiet')}</div></div></div>
      ${sidePanel(G)}
      ${playerPanel(G)}</main>
      ${G.phase === 'mull' ? mullView(G) : ''}${G.phase === 'won' || G.phase === 'lost' ? resultView(G) : ''}`;
  }
  // ---------- event screen ----------
  function eventView() {
    const R = S.run, V = S.evt, ev = EVENTS.find(e => e.id === V.id);
    let body = '';
    if (V.stage === 'choose') {
      const players = R.players.map((p, i) => {
        const ch = V.choice[i];
        const dd = mySeat(i) ? '' : 'disabled';
        const offer = V.offer[i] ? `<div class="offer">${V.offer[i].map(id => `<button type="button" class="card ${V.picked[i] === id ? 'sel' : ''}" data-a="epick" data-i="${i}" data-v="${id}" data-h="d:${id}" ${dd}>${cardFace(D(id))}</button>`).join('')}</div>` : '';
        return `<div class="pset" style="--pc:${pc(i)}"><h3>${esc(pLabel(i))} · ${FACTIONS[p.faction].name}</h3>
          <div class="opts">${ev.opts.map(o => `<button type="button" class="opt ${ch === o.id ? 'on' : ''}" data-a="echoose" data-i="${i}" data-v="${o.id}" ${dd || (V.offer[i] && o.id !== 'train' ? 'disabled title="You committed to Train."' : '')}><b>${esc(o.label)}</b><span>${esc(o.text)}</span></button>`).join('')}</div>${offer}</div>`;
      }).join('');
      const ready = R.players.every((p, i) => V.choice[i] && (V.choice[i] !== 'train' || V.picked[i]));
      body = `<p>${esc(ev.text)}${ev.mode === 'vote' ? ' Each player casts a vote.' : ''}</p><div class="psets">${players}</div>
        <div class="row">${btn('eapply', ev.mode === 'vote' ? 'Count the votes' : 'Confirm choices', ready && (!isClient() || mySeatAny()) ? '' : 'disabled', 'primary big')}<span class="muted">Your life: ${R.life} of ${R.max}.</span></div>`;
    } else {
      body = `<p class="good">${esc(V.result)}</p><p>Once every choice is made, each player can change their deck (rulebook 13.4.2). Rulers can't change.</p>${deckEditor()}${gainReveal(V)}`;
    }
    return `<main class="eventpage"><section class="hero ev"><h1>${esc(ev.name)}</h1><p class="muted">Event · ${ev.mode === 'vote' ? 'group vote' : 'each player chooses for themselves'}</p></section><section class="cfg">${body}</section></main>`;
  }
  // The cards an event just gave: dealt face down, then flipped one after another, before the deck editor.
  // Shown once per event on this page (UI.gainSeen), and only cards, so Rest or Mending shows nothing here.
  function gainReveal(V) {
    const G2 = V.gains || []; if (!G2.length || UI.gainSeen === V.id + V.result) return '';
    const R = S.run;
    const cards = G2.map((g, k) => `<div class="egc" style="--dl:${400 + k * 450}ms"><div class="pk open just r-${D(g.id).rar || 'U'}"><div class="pkin"><span class="pkback r-${D(g.id).rar || 'U'}"><i class="pksig" aria-hidden="true"></i><b>The Dragon Tower</b></span><div class="pkfront"><div class="card r-${D(g.id).rar}" data-h="d:${g.id}" tabindex="0">${cardFace(D(g.id))}</div></div></div></div>
      <span class="egwho" style="--pc:${pc(g.i)}"><b>${esc(pLabel(g.i))}</b> · ${esc(g.how)}</span></div>`).join('');
    return `<div class="ov evgain"><div class="dlg wide" role="dialog" aria-label="Cards gained"><h2>${G2.length > 1 ? 'Cards gained' : 'Card gained'}</h2><p class="muted">${G2.length > 1 ? 'They join' : 'It joins'} ${R.players.length > 1 ? 'each player\'s' : 'your'} collection, marked New in the deck editor.</p>
      <div class="egrid">${cards}</div><div class="row">${btn('egainok', 'Continue to the deck editor', '', 'primary big')}</div></div></div>`;
  }
  const LIM = { C: 3, U: 2, R: 1 };
  function deckEditor() {
    const R = S.run, V = S.evt, pi = R.players[UI.deckPi] ? UI.deckPi : 0, p = R.players[pi], ready = V.ready || {};
    const valid = deckProblems(p);
    const tabs = R.players.length > 1 ? `<div class="ptabs">${R.players.map((q, i) => `<button type="button" class="ptab ${i === pi ? 'on' : ''}" data-a="dtab" data-i="${i}" style="--pc:${pc(i)}"><b>${esc(pLabel(i))}</b> ${q.deck.length} cards${ready[i] ? ' · done' : ''}</button>`).join('')}</div>` : '';
    const go = online()
      ? `${mySeat(pi) ? btn('eready', ready[pi] ? 'Not done yet' : 'Done with this deck', `data-i="${pi}" data-v="${ready[pi] ? 0 : 1}" ${valid.length ? 'disabled' : ''}`, ready[pi] ? 'on' : 'primary big') : ''}<span class="muted">The run continues when every player is done.</span>`
      : btn('edone', 'Continue the run', R.players.every(q => !deckProblems(q).length) ? '' : 'disabled', 'primary big');
    return `${tabs}${builder({ pool: p.coll, faction: p.faction, ruler: p.ruler, deck: p.deck, add: 'dplus', rem: 'dminus', dis: !mySeat(pi), gained: p.gained,
      head: `<h3>${esc(pLabel(pi))}'s deck</h3><p class="muted">Cards you gained this run are marked New. Your ruler can't change during a run.</p>`,
      foot: `${valid.length ? `<span class="bad">${esc(valid.join(' '))}</span>` : ''}${go}` })}`;
  }
  // ---------- the deckbuilder: your cards on the left, the deck on the right ----------
  // Shared by the main menu (your collection) and rest sites (the run's collection).
  const DB = { mode: 'list', q: '', fac: 'own', ty: 'all', edit: null, name: '', newFac: 'D', confirm: '' };
  function builder(o) {
    const counts = {}; for (const id of o.deck) counts[id] = (counts[id] || 0) + 1;
    const gained = new Set(o.gained || []);
    const q = DB.q.trim().toLowerCase();
    const pool = PLAYER_CARDS.filter(d => d.fac && LIMS[d.rar] && (DB.fac === 'all' ? true : DB.fac === 'own' ? d.fac === o.faction : d.fac === DB.fac)
      && (DB.ty === 'all' || d.type === DB.ty) && (!q || (d.name + ' ' + (d.text || '') + ' ' + (d.tribe || '') + ' ' + (d.school || '')).toLowerCase().includes(q))
      && ((o.pool[d.id] || 0) > 0 || o.locked))
      .sort((a, b) => (a.cost - b.cost) || a.name.localeCompare(b.name));
    const full = o.deck.length >= 60;
    const tiles = pool.map(d => {
      const own = d.rar === 'C' && d.fac === o.faction ? Math.max(o.pool[d.id] || 0, 3) : o.pool[d.id] || 0, why = DECK.illegal(o.ruler, d, o.deck), lim = DECK.allowed(o.ruler, d, own), n = counts[d.id] || 0, can = !o.dis && own && !why && n < lim && !full;
      return `<div class="dbcard ${own ? '' : 'locked'} ${n ? 'in' : ''} ${can ? '' : 'maxed'} ${why ? 'illegal' : ''}" ${why ? `title="${esc(why)}"` : ''}>
        <button type="button" class="card mini" data-a="${o.add}" data-v="${d.id}" data-h="d:${d.id}" ${can ? '' : 'aria-disabled="true"'} aria-label="Add ${esc(d.name)}">${cardFace(d, { short: true })}${gained.has(d.id) ? '<span class="dbnew">New</span>' : ''}</button>
        <span class="dbn">${!own ? 'Locked' : why ? 'Not allowed' : `${n} / ${lim}`}</span></div>`;
    }).join('') || '<p class="muted">No cards match.</p>';
    const facTabs = [['own', FACTIONS[o.faction].name], ['all', 'All factions'], ...FACS.filter(f => f !== o.faction).map(f => [f, FACTIONS[f].name])];
    const filters = `<div class="dbfilters">
      <div class="seg small" role="group" aria-label="Faction">${facTabs.map(([k, l]) => `<button type="button" class="${DB.fac === k ? 'on' : ''}" data-a="dbfac" data-v="${k}">${esc(l)}</button>`).join('')}</div>
      <div class="seg small" role="group" aria-label="Type">${[['all', 'All'], ['unit', 'Units'], ['spell', 'Spells'], ['enchant', 'Enchants']].map(([k, l]) => `<button type="button" class="${DB.ty === k ? 'on' : ''}" data-a="dbty" data-v="${k}">${l}</button>`).join('')}</div>
      <label class="dbsearch"><span class="sr">Search</span><input id="dbq" type="search" placeholder="Search names and rules" value="${esc(DB.q)}" autocomplete="off"></label></div>`;
    // the deck: grouped by cost, with a mana curve
    const ids = Object.keys(counts).sort((a, b) => (D(a).cost - D(b).cost) || D(a).name.localeCompare(D(b).name));
    const rows = ids.map(id => { const d = D(id); return `<li><button type="button" class="dbrow" data-a="${o.rem}" data-v="${id}" data-h="d:${id}" ${o.dis ? 'disabled' : ''} aria-label="Remove one ${esc(d.name)}" style="--fc:var(--f${d.fac})">
      <span class="dbc">${d.cost}</span><b>${esc(d.name)}</b>${gained.has(id) ? '<i class="dbnew">New</i>' : ''}<span class="dbx">×${counts[id]}</span></button></li>`; }).join('');
    const curve = [0, 1, 2, 3, 4, 5, 6].map(c => o.deck.filter(id => c === 6 ? D(id).cost >= 6 : D(id).cost === c).length), cmax = Math.max(4, ...curve);
    const types = ['unit', 'spell', 'enchant'].map(t => `${o.deck.filter(id => D(id).type === t).length} ${t}${t === 'unit' ? 's' : t === 'spell' ? 's' : 's'}`).join(' · ');
    const probs = DECK.problems(o.ruler, o.deck), ok = !probs.length, R0 = RULERS.find(x => x.id === o.ruler);
    return `<div class="dbwrap">
      <section class="dbpool">${filters}<div class="dbgrid">${tiles}</div></section>
      <aside class="dbdeck">${o.head || ''}
        <div class="dbcount ${ok ? 'good' : 'bad'}"><b>${o.deck.length}</b> cards <span class="muted">(${DECK.size(o.ruler)}–60; up to 3 of a common, 2 of an uncommon, 1 of a rare)</span></div>
        ${R0 && R0.deckRule ? `<p class="dbrule" data-h="d:${R0.id}"><b>${esc(R0.name)}:</b> ${esc(R0.deckRule.text)} <span class="muted">(hover for their full rules)</span></p>` : ''}${probs.length ? `<ul class="dbprobs">${probs.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
        <div class="dbcurve" aria-label="Mana curve">${curve.map((n, c) => `<span style="--h:${(n / cmax) * 100}%"><i>${n || ''}</i><b>${c === 6 ? '6+' : c}</b></span>`).join('')}</div>
        <p class="muted dbtypes">${types}</p>
        <ol class="dblist">${rows || '<li class="muted">Click cards on the left to add them.</li>'}</ol>
        <div class="dbfoot">${o.foot || ''}</div></aside></div>`;
  }
  // The deckbuilder is this browser's own view (UI.decks), not part of the shared game state, so anyone at
  // an online table, host or guest, can open it without changing what the others see.
  function openDecks() { if (!ownedIn(DB.newFac).length) DB.newFac = (FACS.find(f => ownedIn(f).length) || DB.newFac); UI.decks = true; DB.mode = 'list'; DB.edit = null; render(); }
  function decksView() {
    if (DB.mode === 'edit' && DB.edit) {
      const E2 = DB.edit, rulers = RULERS.filter(r => r.fac === E2.faction);
      const probs = DECK.problems(E2.ruler, E2.cards);
      const head = `<label class="dbname">Deck name <input id="dbname" maxlength="40" value="${esc(DB.name)}"></label>
        <div class="dbruler"><span>Ruler</span><div class="seg small">${rulers.map(r => `<button type="button" class="${E2.ruler === r.id ? 'on' : ''}" data-a="dbruler" data-v="${r.id}" data-h="d:${r.id}" ${ownsRuler(r.id) ? '' : 'disabled title="Locked: found in packs"'}>${esc(r.name)}${ownsRuler(r.id) ? '' : ' 🔒'}</button>`).join('')}</div></div>`;
      const foot = `${probs.length ? `<span class="bad">${esc(probs.join(' '))}</span>` : ''}${btn('dbsave', 'Save deck', probs.length ? 'disabled' : '', 'primary')}${btn('dbstarter', 'Start from the starter deck')}${btn('dbclear', 'Clear')}${btn('dbcancel', 'Cancel')}`;
      return `<main class="menu sub decks">${subHead(`${E2.id ? 'Edit deck' : 'New deck'} · ${esc(FACTIONS[E2.faction].name)}`, '<span class="muted">Click a card to add it, or to take it out of the deck list. Hold Alt for a closer look.</span>', 'dbcancel')}
        <section class="cfg">${builder({ pool: ownedColl(), faction: E2.faction, ruler: E2.ruler, deck: E2.cards, add: 'dbadd', rem: 'dbrem', locked: true, head, foot })}</section></main>`;
    }
    const list = PROF.decks.map(d => { const r = RULERS.find(x => x.id === d.ruler); return `<div class="dbitem" style="--fc:var(--f${d.faction})"><span data-h="d:${d.ruler}">${art(d.ruler, 'rart')}</span>
      <div><b>${esc(d.name)}</b><span class="muted">${esc(FACTIONS[d.faction].name)} · ${esc(r ? r.name : '')} · ${d.cards.length} cards${d.cards.length < 30 ? ' (unfinished)' : ''}</span></div>
      <div class="row">${btn('dbedit', 'Edit', `data-v="${esc(d.id)}"`, 'primary')}${btn('dbcopy', 'Copy', `data-v="${esc(d.id)}"`)}${DB.confirm === d.id ? btn('dbdel', 'Really delete?', `data-v="${esc(d.id)}"`, 'danger') : btn('dbdelask', 'Delete', `data-v="${esc(d.id)}"`)}</div></div>`; }).join('');
    const nOwned = Object.keys(PROF.coll).length, nAll = PLAYER_CARDS.filter(d => d.fac && (d.rar === 'U' || d.rar === 'R')).length;
    return `<main class="menu sub decks">${subHead('Deckbuilder', `<span class="muted">${nOwned}/${nAll} uncommons and rares · ${PROF.rulers.length}/${RULERS.length} rulers</span>`, 'dbback')}
      <section class="cfg"><div class="row"><h2>New deck</h2><div class="seg" role="group" aria-label="Faction">${FACS.map(f => `<button type="button" class="${DB.newFac === f ? 'on' : ''}" data-a="dbnewfac" data-v="${f}" ${ownedIn(f).length ? '' : 'disabled title="Locked: you have no ruler from this faction yet. Rulers are found in packs."'}>${esc(FACTIONS[f].name)}${ownedIn(f).length ? '' : ' 🔒'}</button>`).join('')}</div>${btn('dbnew', 'Build a deck', ownedIn(DB.newFac).length ? '' : 'disabled', 'primary')}</div>
        <h2>Your decks</h2><div class="dbitems">${list || '<p class="muted">No decks yet.</p>'}</div>
</section></main>`;
  }
  function dbClick(a, t) {
    const v = t.dataset.v, E2 = DB.edit;
    switch (a) {
      case 'dbfac': DB.fac = v; return true;
      case 'dbty': DB.ty = v; return true;
      case 'dbnewfac': DB.newFac = v; return true;
      case 'dbnew': { const r0 = ownedIn(DB.newFac)[0]; if (!r0) return true; DB.edit = { id: '', faction: DB.newFac, ruler: r0.id, cards: starterDeck(DB.newFac, r0.id) }; } DB.name = `${FACTIONS[DB.newFac].name} deck`; DB.mode = 'edit'; DB.fac = 'own'; DB.q = ''; return true;
      case 'dbedit': case 'dbcopy': { const d = PROF.decks.find(x => x.id === v); if (!d) return true; DB.edit = { id: a === 'dbedit' ? d.id : '', faction: d.faction, ruler: ownsRuler(d.ruler) ? d.ruler : (ownedIn(d.faction)[0] || {}).id || d.ruler, cards: d.cards.slice() }; DB.name = a === 'dbcopy' ? d.name + ' (copy)' : d.name; DB.mode = 'edit'; DB.fac = 'own'; DB.q = ''; return true; }
      case 'dbdelask': DB.confirm = v; return true;
      case 'dbdel': PROF.decks = PROF.decks.filter(x => x.id !== v); DB.confirm = ''; saveProf(); toast('Deck deleted.'); return true;
      case 'dbback': UI.decks = false; DB.mode = 'list'; UI.menu = UI.deckFrom || 'main'; return true;
      case 'dbcancel': DB.mode = 'list'; DB.edit = null; return true;
      case 'dbruler': if (E2 && ownsRuler(v) && RULERS.some(r => r.id === v && r.fac === E2.faction)) E2.ruler = v; return true;
      case 'dbclear': if (E2) E2.cards = []; return true;
      case 'dbstarter': if (E2) E2.cards = starterDeck(E2.faction, E2.ruler); return true;
      case 'dbadd': { if (!E2) return true; const d = D(v), n = E2.cards.filter(x => x === v).length; if (!d || n >= DECK.allowed(E2.ruler, d, ownsCard(v)) || E2.cards.length >= 60 || DECK.illegal(E2.ruler, d, E2.cards)) return true; E2.cards.push(v); return true; }
      case 'dbrem': { if (!E2) return true; const k = E2.cards.lastIndexOf(v); if (k >= 0) E2.cards.splice(k, 1); return true; }
      case 'dbsave': {
        if (!E2 || DECK.problems(E2.ruler, E2.cards).length) return true;
        const name = (DB.name || '').trim().slice(0, 40) || `${FACTIONS[E2.faction].name} deck`;
        if (E2.id) { const d = PROF.decks.find(x => x.id === E2.id); if (d) Object.assign(d, { name, ruler: E2.ruler, cards: E2.cards.slice() }); }
        else PROF.decks.push({ id: rid8(), name, faction: E2.faction, ruler: E2.ruler, cards: E2.cards.slice() });
        saveProf(); toast(`Saved “${esc(name)}”.`); DB.mode = 'list'; DB.edit = null; return true;
      }
    }
    return false;
  }
  function deckProblems(p) {
    return DECK.problems(p.ruler, p.deck).map(x => `${p.name}: ${x}`);
  }
  function applyEvent() {
    const R = S.run, V = S.evt, ev = EVENTS.find(e => e.id === V.id), n = R.players.length;
    const gains = [];
    const gain = (p, id, how) => { p.coll[id] = (p.coll[id] || 0) + 1; p.gained.push(id); gains.push({ i: R.players.indexOf(p), id, how }); };
    const res = [];
    if (ev.mode === 'each') {
      R.players.forEach((p, i) => {
        const c = V.choice[i];
        if (c === 'rest') { const b = R.life; R.life = Math.min(R.max, R.life + 6); res.push(`${p.name} rests: life +${R.life - b}.`); }
        if (c === 'train') { gain(p, V.picked[i], 'Train'); res.push(`${p.name} gains ${D(V.picked[i]).name}.`); }
        if (c === 'scrounge') { const pool = PLAYER_CARDS.filter(d => d.fac !== p.faction && d.rar === 'U'); const d = pool[rint(pool.length)]; gain(p, d.id, 'Scrounge'); res.push(`${p.name} finds ${d.name}.`); }
      });
    } else {
      const tally = {}; Object.values(V.choice).forEach(v => (tally[v] = (tally[v] || 0) + 1));
      const max = Math.max(...Object.values(tally)); const top = Object.keys(tally).filter(k => tally[k] === max);
      const win = top[rint(top.length)];
      res.push(`Votes: ${ev.opts.map(o => `${o.label} ${tally[o.id] || 0}`).join(', ')}.${top.length > 1 ? ' A tie, broken at random.' : ''}`);
      if (win === 'mend') { const b = R.life; R.life = Math.min(R.max, R.life + 4 * n); res.push(`Blessing of mending: life +${R.life - b}.`); }
      else R.players.forEach(p => { const pool = PLAYER_CARDS.filter(d => d.fac === p.faction && d.rar === 'R'); const d = pool[rint(pool.length)]; gain(p, d.id, 'Blessing of fortune'); res.push(`${p.name} gains ${d.name}.`); });
    }
    V.result = res.join(' '); V.gains = gains; V.stage = 'deck'; UI.deckPi = 0;
  }

  // ---------- pack screen ----------
  // Cards come out face down: random-faction cards in the left column, your own faction's on the right.
  // Reveal them one by one; rares and rulers get a bigger show. Reveal state is local to this page.
  const packOrder = cards => { const L = [], Rt = []; cards.forEach((x, k) => (x.slot === 'own' ? Rt : L).push(k)); const o = []; for (let i = 0; i < Math.max(L.length, Rt.length); i++) { if (L[i] != null) o.push(L[i]); if (Rt[i] != null) o.push(Rt[i]); } return o; };
  function revealNext(i, all) {
    const cards = S.packs && S.packs[i]; if (!cards) return;
    const order = packOrder(cards), R = (UI.rev = UI.rev || {});
    const n = R[i] || 0; if (n >= order.length) return;
    R[i] = all ? order.length : n + 1;
    UI.revJust = all ? null : i + ':' + order[n];
    const x = cards[order[n]];
    clearTimeout(UI.revT); UI.revT = setTimeout(() => { UI.revJust = null; }, 2600);
    if (!all && x && x.rar === 'X') { const f = document.createElement('div'); f.className = 'pkflashfx'; document.body.appendChild(f); setTimeout(() => f.remove(), 2600); }
  }
  // Pack cards are yours to keep: each page adds its own seats' cards to its collection, once per run.
  function creditPacks() {
    const R = S.run; if (!R || !S.packs) return 0; let n = 0;
    S.packs.forEach((cards, i) => {
      const key = (R.id || 'run') + ':' + i; if (!mySeat(i) || PROF.credited.includes(key)) return;
      for (const x of cards) { if (!x || x.none) continue; if (x.rar === 'X') { if (!PROF.rulers.includes(x.id)) PROF.rulers.push(x.id); } else PROF.coll[x.id] = Math.min(LIMS[D(x.id).rar] || 1, (PROF.coll[x.id] || 0) + 1); n++; }
      PROF.credited.push(key); PROF.credited = PROF.credited.slice(-40);
    });
    if (n) saveProf();
    return n;
  }
  function packView() {
    creditPacks();
    const R = S.run, rev = UI.rev || {};
    const ps = R.players.map((p, i) => {
      const cards = S.packs[i], order = packOrder(cards), shown = new Set(order.slice(0, rev[i] || 0)), next = order[rev[i] || 0];
      const face = k => {
        const x = cards[k], key = i + ':' + k, open = shown.has(k), just = UI.revJust === key;
        const back = `<span class="pkback r-${x.rar || 'U'}"><i class="pksig" aria-hidden="true"></i><b>The Dragon Tower</b></span>`;
        const front = x.none ? `<div class="card none"><b>Nothing left</b><span class="muted">Duplicate protection: every card this slot could give is already at its limit.</span></div>`
          : `<div class="card r-${x.rar}" data-h="d:${x.id}" tabindex="0">${cardFace(D(x.id), { tag: (x.boss ? 'Boss guarantee' : '') + (x.moved ? (x.boss ? ' · ' : '') + 'moved by duplicate protection' : '') })}<span class="rar r-${x.rar}">${RARN[x.rar]}</span></div>`;
        const fx = just && (x.rar === 'R' || x.rar === 'X') ? `<span class="pkbeam" aria-hidden="true"></span>${x.rar === 'X' ? '<span class="pkrays" aria-hidden="true"></span>' : ''}<span class="pksparks" aria-hidden="true">${Array.from({ length: x.rar === 'X' ? 16 : 9 }, (_, j) => `<i style="--a:${(j * (360 / (x.rar === 'X' ? 16 : 9))).toFixed(0)}deg;--d:${(60 + (j * 37) % 70)}px"></i>`).join('')}</span>` : '';
        const label = just && (x.rar === 'R' || x.rar === 'X') ? `<span class="pkcall r-${x.rar}">${x.rar === 'X' ? 'Ultra · Ruler!' : 'Rare!'}</span>` : '';
        return `<div class="pk r-${x.rar || 'U'} ${open ? 'open' : ''} ${just ? 'just' : ''} ${!open && k === next ? 'nextup' : ''}">${fx}<div class="pkin">${back}<div class="pkfront">${open ? front : ''}</div></div>${label}
          ${!open && k === next && mySeat(i) ? `<button type="button" class="pkhit" data-a="reveal" data-i="${i}" aria-label="Reveal the next card"></button>` : ''}</div>`;
      };
      const col = (slot, title) => `<div class="pkcol ${slot}"><h4>${title}</h4><div class="pkcards">${cards.map((x, k) => (x.slot === slot ? face(k) : '')).join('')}</div></div>`;
      const left = order.length - (rev[i] || 0);
      return `<div class="pset pkset" style="--pc:${pc(i)}"><h3>${esc(pLabel(i))}'s pack · ${cards.length} cards</h3>
        ${cards.length ? `<div class="pkgrid">${col('rand', 'Random faction')}${col('own', `${esc(FACTIONS[p.faction].name)}`)}</div>
        <div class="row">${left ? btn('reveal', `Reveal next (${left} left)`, `data-i="${i}"`, 'primary') + btn('revealall', 'Reveal all', `data-i="${i}"`) : '<span class="muted">All cards revealed.</span>'}</div>` : '<p class="muted">No battles won, so the pack is empty.</p>'}</div>`;
    }).join('');
    return `<main class="eventpage packpage"><section class="hero ${R.result === 'won' ? 'ev' : 'lost'}"><h1>${R.result === 'won' ? (R.ascension ? `Ascension ${R.ascension} is climbed` : 'The tower is climbed') : 'The climb ends here'}</h1>
      ${R.unlock && R.unlock.asc <= CAMPAIGN.ASC ? `<p class="good">Ascension ${R.unlock.asc} is unlocked for everyone who was seated when the boss fell.</p>` : ''}
      <p>${R.won} battle${R.won === 1 ? '' : 's'} won, so each player opens a pack of ${2 * R.won} cards: on the left, cards from a random other faction; on the right, cards from their own. Each card has a 1 in 35 chance of being a ruler and a 1 in 20 chance of being rare, and one of the boss's two cards, chosen at random, is always rare or better.</p>
      <p class="muted">Duplicate protection: a pack never gives a card you already own 2 of (uncommon) or 1 of (rare), or a ruler you own. Every card here is added to ${LOCAL ? 'your collection in this browser' : ACC.token ? `your account's collection (${esc(ACC.name)})` : 'your collection on this browser. <button type="button" class="linkb" data-a="acc">Sign in or create an account</button> to keep it on any device'}.</p></section>
      <section class="cfg"><div class="psets">${ps}</div><div class="row">${isClient() ? btn('n-leave', 'Leave table', '', 'primary big') + '<span class="muted">Or stay: the host can start another game at this table.</span>' : btn('quit', isHost() ? 'Back to the table' : 'Back to the menu', '', 'primary big')}</div></section></main>`;
  }
  // ---------- climbing the tower between encounters ----------
  function climb(R) {
    const old = document.querySelector('.climb'); if (old) old.remove();
    const st = R.plan[R.stop], what = { battle: 'Battle', event: 'Event', elite: 'Elite', boss: 'Boss' }[st.k] || '';
    const el = document.createElement('div'); el.className = 'climb'; el.setAttribute('role', 'status');
    el.innerHTML = `<div class="climbsc" aria-hidden="true"><div class="cwall"></div><div class="cstairs">${Array.from({ length: 11 }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</div>
      <div class="cwin"></div><div class="climber"><i class="ch"></i><i class="cb"></i><i class="cl"></i><i class="cr"></i><i class="ct2"></i></div></div>
      <p class="ctext"><b>Up the Dragon Tower</b><span>Next: ${esc(what)} · stop ${R.stop + 1} of ${R.plan.length}</span></p>`;
    if (R.ascension && st.floor) { el.className = 'climb lite'; el.innerHTML = `<p class="ctext"><b>${st.k === 'event' ? 'A pause on the stairs' : `Floor ${st.floor}`}</b><span>Ascension ${R.ascension} · ${esc(what)}</span></p>`; }
    else if (R.ascension) { el.className = 'climb lite'; el.innerHTML = `<p class="ctext"><b>A pause on the stairs</b><span>Ascension ${R.ascension} · Event</span></p>`; }
    document.body.appendChild(el);
    const done = () => el.remove();
    el.addEventListener('click', done);
    setTimeout(done, matchMedia('(prefers-reduced-motion: reduce)').matches ? 900 : 2600);
  }
  function climbCheck() {
    const R = S.run, on = R && R.mode === 'run' && !R.over && (S.screen === 'battle' || S.screen === 'event');
    if (on && UI.climbStop != null && R.stop > UI.climbStop) climb(R);
    UI.climbStop = R ? R.stop : null;
  }
  // ---------- motion: show what changed between two screens ----------
  // Before each redraw we note where things were; after it we compare and animate the difference:
  // cards drawn from the deck, played into the Queue, Queue items resolving onto the board, and phase changes.
  const MO = { prev: null, live: [], quiet: false, bq: [], bt: 0, tw: {} };
  const motionOff = () => UI.speed === 'instant' || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const MK = () => ({ slow: 1.15, normal: .85, fast: .5 }[UI.speed] || .85);
  const rectOf = el => { if (!el) return null; const r = el.getBoundingClientRect(); return r.width ? { x: r.left, y: r.top, w: r.width, h: r.height } : null; };
  const ctr = r => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
  // What the last drawn screen showed: the game state may already have moved on by the time we look.
  function moModel() {
    const G = S.G; if (S.screen !== 'battle' || !G || G.phase === 'mull' || !G.players[UI.pi]) return null;
    const P = G.players[UI.pi];
    return { G, pi: UI.pi, round: G.round, phase: G.phase, stage: G.stage, life: G.life, elife: G.elife, lifeMax: G.lifeMax, emax: G.emax, mana: P.mana, max: P.max,
      front: G.queue[0] ? G.queue[0].q : null, queue: G.queue.map(it => ({ q: it.q, type: it.type, uid: it.uid, who: it.who, idx: it.idx })), intKey: (G.intents || []).map(I => I.id + ':' + I.for).join(',') };
  }
  function moSnap() {
    const M = MO.model; MO.model = null;
    if (!M || S.screen !== 'battle' || S.G !== M.G || motionOff()) return null;
    const m = Object.assign({}, M, { hand: {}, units: {}, q: {}, ints: {} });
    document.querySelectorAll('.pp .hand [data-a="hand"][data-uid]').forEach(el => { m.hand[el.dataset.uid] = { r: rectOf(el), html: el.outerHTML }; });
    document.querySelectorAll('.board .u[data-uid]').forEach(el => { m.units[el.dataset.uid] = { r: rectOf(el), html: el.outerHTML, side: el.classList.contains('e') ? 'e' : 'a' }; });
    for (const it of M.queue) { const el = document.querySelector(`.qbar [data-q="${it.q}"]`); m.q[it.q] = Object.assign({ r: rectOf(el), html: el ? el.outerHTML : '' }, it); }
    document.querySelectorAll('.rail [data-ii]').forEach(el => { m.ints[el.dataset.ii] = { r: rectOf(el), html: el.outerHTML }; });
    m.deck = rectOf($('.pp .pile.deck .stack')); m.grave = rectOf($('.pp .pile.grave .stack')); m.orb = rectOf($('.pp .mana.orb'));
    return m;
  }
  // A class that must outlive redraws: re-applied after each one, with the clock carried over.
  function moLive(sel, cls, dur, wait = 0, prep = null) {
    const t0 = performance.now() + wait, L = { sel, cls, t0, end: t0 + dur, prep }; MO.live.push(L); moApply();
    setTimeout(() => { if (!MO.live.includes(L)) return; MO.live.splice(MO.live.indexOf(L), 1); document.querySelectorAll(sel).forEach(el => { el.classList.remove(cls); el.style.animationDelay = ''; }); }, wait + dur + 20);
  }
  function moApply() {
    const now = performance.now();
    MO.live = MO.live.filter(L => now < L.end + 30);
    for (const L of MO.live) for (const el of document.querySelectorAll(L.sel)) {
      if (!el.classList.contains(L.cls)) { if (L.prep) L.prep(el); el.style.animationDelay = Math.round(L.t0 - now) + 'ms'; el.classList.add(L.cls); }
    }
  }
  // Something flying over the page, from one box to another.
  function moFly(html, from, to, { dur = 420, wait = 0, cls = '', flip = false, arc = -40, scaleTo = null, fade = false } = {}) {
    const layer = $('#fx'); if (!layer || !from || !to) return;
    const f = document.createElement('div'); f.className = 'flight ' + cls; f.innerHTML = moClean(html);
    Object.assign(f.style, { left: from.x + 'px', top: from.y + 'px', width: from.w + 'px', height: from.h + 'px' });
    f.style.setProperty('--fd', dur + 'ms'); f.style.setProperty('--fw', wait + 'ms');
    layer.appendChild(f);
    const a = ctr(from), b = ctr(to), sx = scaleTo != null ? scaleTo : to.w / from.w, sy = scaleTo != null ? scaleTo : to.h / from.h;
    const dx = b.x - a.x, dy = b.y - a.y;
    const k = [
      { transform: `translate(0,0) scale(1)${flip ? ' rotateY(180deg)' : ''}`, opacity: 1 },
      { transform: `translate(${dx * .5}px,${dy * .5 + arc}px) scale(${(1 + sx) / 2 * 1.08},${(1 + sy) / 2 * 1.08})${flip ? ' rotateY(90deg)' : ''}`, opacity: 1, offset: .5 },
      { transform: `translate(${dx}px,${dy}px) scale(${sx},${sy})`, opacity: fade ? 0 : 1 }];
    f.animate(k, { duration: dur, delay: wait, easing: 'cubic-bezier(.45,.05,.3,1)', fill: 'both' }).onfinish = () => f.remove();
    setTimeout(() => f.remove(), dur + wait + 400);
  }
  function lifePop(side, n) {
    const layer = document.body, r = rectOf($(side === 'a' ? '.lifeorb' : '.crest')); if (!r) return;
    const f = document.createElement('div'); f.className = 'lifepop ' + (n < 0 ? 'hurt' : 'heal') + ' ' + side; f.textContent = (n > 0 ? '+' : '−') + Math.abs(n);
    f.style.left = (r.x + r.w + 34) + 'px'; f.style.top = (r.y + r.h / 2) + 'px'; layer.appendChild(f); setTimeout(() => f.remove(), 1700);
    const orb = $(side === 'a' ? '.lifeorb' : '.crest'); if (orb && n < 0) { orb.classList.remove('lifeshake'); void orb.offsetWidth; orb.classList.add('lifeshake'); }
    if (n < 0 && side === 'a') { // the bomb that was clamped to the gem goes off
      const b = document.createElement('div'); b.className = 'lifeboom'; b.style.left = (r.x + r.w / 2) + 'px'; b.style.top = (r.y + r.h / 2) + 'px';
      b.innerHTML = Array.from({ length: 12 }, (_, k) => `<i style="--a:${k * 30}deg;--d:${50 + (k * 23) % 40}px"></i>`).join(''); layer.appendChild(b); setTimeout(() => b.remove(), 1100);
    }
  }
  function moRing(r, cls = '', wait = 0) {
    const layer = $('#fx'); if (!layer || !r) return; const c = ctr(r);
    const f = document.createElement('div'); f.className = 'impact ' + cls; f.style.left = c.x + 'px'; f.style.top = c.y + 'px'; f.style.animationDelay = wait + 'ms';
    layer.appendChild(f); setTimeout(() => f.remove(), wait + 900);
  }
  function moGhost(html, r, cls, dur) {
    const layer = $('#fx'); if (!layer || !r) return;
    const f = document.createElement('div'); f.className = 'flight ' + cls; f.innerHTML = moClean(html);
    Object.assign(f.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' });
    layer.appendChild(f); setTimeout(() => f.remove(), dur);
  }
  const backHTML = '<div class="cback"><i></i></div>';
  // A copy for the effects layer: no data attributes (so nothing mistakes it for the real thing) and no motion classes.
  const MOCLS = new Set(['ready', 'h-wait', 'q-in', 'u-enter', 'i-deal', 'lunge', 'lunge-a', 'lunge-e', 'hitfx', 'healfx', 'strike', 'now', 'sel', 'aiming', 'dragging', 'qsrc', 'qtgt', 'tg']);
  const moClean = html => html.replace(/ (data-[a-z]+|id|tabindex|role|aria-[a-z]+)="[^"]*"/g, '').replace(/ class="([^"]*)"/g, (m, c) => ` class="${c.split(/\s+/).filter(x => !MOCLS.has(x)).join(' ')}"`).replace(/animation-delay:[^;"]*;?/g, '');
  function moTween(key, sel, from, to, dur) {
    if (from === to) return; const t0 = performance.now(); MO.tw[key] = t0;
    const step = () => { if (MO.tw[key] !== t0) return; const p = Math.min(1, (performance.now() - t0) / dur), v = Math.round(from + (to - from) * (1 - Math.pow(1 - p, 3)));
      const el = document.querySelector(sel); if (el) el.textContent = v; if (p < 1) requestAnimationFrame(step); else delete MO.tw[key]; };
    requestAnimationFrame(step);
  }
  // Where a batch of events landed on the table: units, spaces, life totals.
  function effTargets(evs) {
    const tgts = [];
    const add = el => { const r = rectOf(el); if (r && !tgts.some(t => Math.abs(t.x - r.x) < 2 && Math.abs(t.y - r.y) < 2)) tgts.push(r); };
    for (const e of evs) {
      if (['enter', 'ench', 'dmg', 'heal', 'shield', 'status', 'move'].includes(e.k)) add(document.querySelector(`.board [data-uid="${e.uid}"]`) || document.querySelector(`.board [data-sp="${e.side}-${e.lane}"]`));
      else if (e.k === 'die') add(document.querySelector(`.board [data-sp="${e.side}-${e.lane}"]`));
      else if (e.k === 'life') add($(e.side === 'a' ? '.lifeorb' : '.crest'));
      else if (e.k === 'atk' && e.tgt) add(e.tgt.k === 'unit' ? document.querySelector(`.board [data-uid="${e.tgt.uid}"]`) : document.querySelector(`.board [data-sp="${e.side === 'e' ? 'a' : 'e'}-${e.tgt.lane}"]`));
    }
    return tgts;
  }
  function moAfter(evs) {
    const p = MO.prev, G = S.G; MO.prev = null;
    const quiet = MO.quiet; MO.quiet = false;
    const direct = MO.direct; MO.direct = null;
    if (!p || quiet || !G || S.screen !== 'battle' || motionOff() || G.round < p.round) { moApply(); MO.model = moModel(); return 0; }
    const K = MK(), P = G.players[UI.pi], sameSeat = p.pi === UI.pi;
    // Life hits get a big number on the life gem, above any phase banner, so a hit on the players is never missed.
    for (const e of evs) if (e.k === 'life' && e.n) lifePop(e.side, e.n);
    // Edicts: a new one unfurls; one whose effect resolves flashes and sends sparks to what it changed.
    for (const e of evs) if (e.k === 'edict' || e.k === 'edictfx') {
      const b = document.querySelector(`.edban[data-edict="${e.uid}"]`); if (!b) continue;
      const cls = e.k === 'edict' ? 'edin' : 'edflash'; b.classList.remove(cls); void b.offsetWidth; b.classList.add(cls);
      if (e.k === 'edictfx') { const s0 = rectOf(b); for (const r of effTargets(evs).slice(0, 5)) { moFly('<i class="spark"></i>', { x: s0.x + s0.w / 2 - 9, y: s0.y + s0.h / 2 - 9, w: 18, h: 18 }, { x: r.x + r.w / 2 - 9, y: r.y + r.h / 2 - 9, w: 18, h: 18 }, { dur: 520 * K, cls: 'sparkf edspark', arc: -80 }); moRing(r, 'ed', 480 * K); } }
    }
    const T = { fly: 460 * K, draw: 520 * K, res: 420 * K };
    let resWait = 0;
    // 1. The front of the Queue resolved: it flies at what it changed.
    const qNow = new Set(G.queue.map(it => it.q));
    if (p.front != null && !qNow.has(p.front) && p.q[p.front] && p.q[p.front].r) {
      const old = p.q[p.front], tgts = [];
      const add = el => { const r = rectOf(el); if (r && !tgts.some(t => Math.abs(t.x - r.x) < 2 && Math.abs(t.y - r.y) < 2)) tgts.push(r); };
      for (const e of evs) {
        if (['enter', 'ench', 'dmg', 'heal', 'shield', 'status', 'move'].includes(e.k)) add(document.querySelector(`.board [data-uid="${e.uid}"]`) || document.querySelector(`.board [data-sp="${e.side}-${e.lane}"]`));
        else if (e.k === 'die') add(document.querySelector(`.board [data-sp="${e.side}-${e.lane}"]`));
        else if (e.k === 'life') add($(e.side === 'a' ? '.lifeorb' : '.crest'));
        else if (e.k === 'atk' && e.tgt) add(e.tgt.k === 'unit' ? document.querySelector(`.board [data-uid="${e.tgt.uid}"]`) : document.querySelector(`.board [data-sp="${e.side === 'e' ? 'a' : 'e'}-${e.tgt.lane}"]`));
      }
      const foe = typeof old.who !== 'number';
      moGhost(old.html, old.r, 'qgone', T.res + 200);
      for (const r of tgts.slice(0, 4)) { moFly('<i class="spark"></i>', { x: old.r.x + 8, y: old.r.y + old.r.h / 2 - 9, w: 18, h: 18 }, { x: r.x + r.w / 2 - 9, y: r.y + r.h / 2 - 9, w: 18, h: 18 }, { dur: T.res, cls: 'sparkf' + (foe ? ' foe' : ''), arc: -60 }); moRing(r, foe ? 'foe' : '', T.res - 40); }
      if (tgts.length) resWait = T.res - 60;
    }
    // 1b. Attackers lunge forward at their target on the table; the hit lands as they make contact.
    { const atks = evs.filter(e => e.k === 'atk');
      if (atks.length) { const dur = 560 * K, wait = Math.max(0, resWait - 0.42 * dur); if (W3) W3.events(atks, wait, dur); resWait = Math.max(resWait, wait + 0.42 * dur); } }
    // 1c. An ability used with nothing waiting: it fires straight from the unit.
    if (direct && direct.src) {
      const s0 = rectOf(document.querySelector(`.board .u[data-uid="${direct.src}"]`)), tg = effTargets(evs).filter(r => !s0 || Math.abs(r.x - s0.x) > 2 || Math.abs(r.y - s0.y) > 2);
      if (s0) { moRing(s0, '', 0); for (const r of tg.slice(0, 5)) { moFly('<i class="spark"></i>', { x: s0.x + s0.w / 2 - 9, y: s0.y + s0.h / 2 - 9, w: 18, h: 18 }, { x: r.x + r.w / 2 - 9, y: r.y + r.h / 2 - 9, w: 18, h: 18 }, { dur: T.res, cls: 'sparkf', arc: -50 }); moRing(r, '', T.res - 40); } if (tg.length) resWait = Math.max(resWait, T.res - 40); }
    }
    // 2. Units: new ones drop onto the table, moved ones slide round the ring, gone ones burn away (world.js).
    const unitsNow = {};
    document.querySelectorAll('.board .u[data-uid]').forEach(el => { unitsNow[el.dataset.uid] = el; });
    if (W3) W3.events(evs.filter(e => e.k !== 'atk'), resWait);
    // 3. The hand, if we're still looking at the same player's.
    const qNew = G.queue.filter(it => !p.q[it.q]);
    const handNow = {}; document.querySelectorAll('.pp .hand [data-a="hand"][data-uid]').forEach(el => { handNow[el.dataset.uid] = el; });
    const claimed = new Set();
    if (sameSeat) {
      // cards that left the hand
      for (const uid in p.hand) {
        if (handNow[uid]) continue;
        const was = p.hand[uid], from = (DR.drop && DR.drop.uid === uid && performance.now() - DR.drop.t < 900) ? DR.drop.r : was.r; if (!from) continue;
        const it = qNew.find(x => x.uid === uid && x.type === 'play');
        const qel = it && document.querySelector(`.qbar [data-q="${it.q}"]`);
        if (qel) { claimed.add(it.q); const qr = rectOf(qel); moFly(was.html, from, qr, { dur: T.fly, cls: 'cardf', arc: -50, fade: true, scaleTo: Math.max(.3, qr.h / from.h * 1.5) }); moLive(`.qbar [data-q="${it.q}"]`, 'q-in', 300 * K, T.fly * .75); continue; }
        const c = G.c[uid];
        // Played with nothing waiting: a spell or enchantment flies straight out over the table and strikes.
        if (direct && !unitsNow[uid] && !(c && c.burned)) {
          const tg = effTargets(evs);
          if (tg.length) {
            const cx = tg.reduce((a, r) => a + r.x + r.w / 2, 0) / tg.length, cy = tg.reduce((a, r) => a + r.y + r.h / 2, 0) / tg.length - 40;
            const w = from.w * .62, h = from.h * .62;
            moFly(was.html, from, { x: cx - w / 2, y: cy - h / 2, w, h }, { dur: T.fly, cls: 'cardf castf', arc: -60, fade: true });
            for (const r of tg.slice(0, 5)) { moFly('<i class="spark"></i>', { x: cx - 9, y: cy - 9, w: 18, h: 18 }, { x: r.x + r.w / 2 - 9, y: r.y + r.h / 2 - 9, w: 18, h: 18 }, { dur: T.res * .8, wait: T.fly * .8, cls: 'sparkf', arc: -30 }); moRing(r, '', T.fly * .8 + T.res * .8 - 40); }
            resWait = Math.max(resWait, T.fly * .8 + T.res * .8 - 40);
            continue;
          }
        }
        if (c && c.burned) { moFly(was.html, from, p.orb || rectOf($('.pp .mana.orb')), { dur: T.fly, cls: 'cardf burnf', fade: true, scaleTo: .3 }); moRing(rectOf($('.pp .mana.orb')), 'mana', T.fly - 60); continue; }
        if (P.grave.includes(uid)) { moFly(was.html, from, rectOf($('.pp .pile.grave .stack')), { dur: T.fly, cls: 'cardf', fade: true, scaleTo: .25 }); continue; }
        if (unitsNow[uid]) moFly(was.html, from, rectOf(unitsNow[uid]), { dur: T.fly, cls: 'cardf', fade: true });
      }
      // cards that arrived: from the deck, or back from the Queue when they fizzled
      let n = 0;
      for (const uid in handNow) {
        if (p.hand[uid]) continue;
        const el = handNow[uid], to = rectOf(el); if (!to) continue;
        const back = Object.values(p.q).find(x => x.uid === uid && x.type === 'play' && x.r);
        const wait = n++ * 110 * K;
        moLive(`.pp .hand [data-uid="${uid}"]`, 'h-wait', T.draw + wait);
        if (back) moFly(el.outerHTML, back.r, to, { dur: T.draw, wait, cls: 'cardf', arc: -30 });
        else { const d = p.deck || rectOf($('.pp .pile.deck .stack')); if (d) moFly(`<div class="flipper"><div class="fb">${backHTML}</div><div class="ff">${el.outerHTML}</div></div>`, { x: d.x + d.w / 2 - to.w / 2 * .3, y: d.y + d.h / 2 - to.h / 2 * .3, w: to.w * .3, h: to.h * .3 }, to, { dur: T.draw, wait, cls: 'drawf', arc: -80 }); }
      }
    }
    // 4. Other new Queue items: an orb from the unit, or the intent's token.
    for (const it of qNew) {
      if (claimed.has(it.q)) continue;
      const sel = `.qbar [data-q="${it.q}"]`, to = rectOf(document.querySelector(sel)); if (!to) continue;
      let from = null, html = '<i class="spark"></i>', cls = 'sparkf';
      if (it.type === 'intent' && p.ints[it.idx]) { from = p.ints[it.idx].r; html = p.ints[it.idx].html; cls = 'intf'; }
      else if (it.uid && (unitsNow[it.uid] || p.units[it.uid])) { const r = rectOf(unitsNow[it.uid]) || p.units[it.uid].r; if (r) from = { x: r.x + r.w / 2 - 9, y: r.y + r.h / 2 - 9, w: 18, h: 18 }; }
      if (from) { const t = cls === 'intf' ? to : { x: to.x + 8, y: to.y + to.h / 2 - 9, w: 18, h: 18 }; moFly(html, from, t, { dur: T.fly * .9, cls, arc: -30, fade: cls !== 'intf' ? false : true }); moLive(sel, 'q-in', 300 * K, T.fly * .7); }
      else moLive(sel, 'q-in', 300 * K);
    }
    // Queue items that stayed slide up as the front one leaves.
    G.queue.forEach(it => { const was = p.q[it.q]; if (!was || !was.r) return; const el = document.querySelector(`.qbar [data-q="${it.q}"]`), r = rectOf(el); if (r && Math.abs(r.y - was.r.y) > 2) el.animate([{ transform: `translateY(${was.r.y - r.y}px)` }, { transform: 'none' }], { duration: 300 * K, easing: 'ease-out' }); });
    // The item that has just moved to the front lights up; the count on the tab bumps.
    if (G.queue.length && G.queue[0].q !== p.front && p.q[G.queue[0].q]) moLive(`.qbar [data-q="${G.queue[0].q}"]`, 'q-front', 520 * K, 120 * K);
    if (G.queue.length !== Object.keys(p.q).length) moLive('.stab .qn', 'qn-bump', 360);
    // 5. A new round: the medallion turns, intents are dealt from the foe's crest.
    if (G.round !== p.round) moLive('.medal .mring', 'mflip', 700 * K);
    const intKey = (G.intents || []).map(I => I.id + ':' + I.for).join(',');
    if (intKey !== p.intKey && intKey) {
      const prep = el => { const c = rectOf($('.crest')), r = rectOf(el); if (c && r) { el.style.setProperty('--fx', Math.round(c.x + c.w / 2 - r.x - r.w / 2) + 'px'); el.style.setProperty('--fy', Math.round(c.y + c.h / 2 - r.y - r.h / 2) + 'px'); } };
      document.querySelectorAll('.rail [data-ii]').forEach((el, i) => moLive(`.rail [data-ii="${el.dataset.ii}"]`, 'i-deal', 560 * K + 40, 160 * K + i * 150 * K, prep));
    }
    // 6. Phases and steps.
    if (G.phase !== p.phase || G.stage !== p.stage) { moLive('.steps li.now', 'step-on', 600); moLive('.medal .pl', 'pl-swap', 500); }
    // 7. Numbers: life and mana count to their new values.
    const lifeEl = $('.lifeorb'), crestEl = $('.crest');
    if (G.life !== p.life && lifeEl) { moTween('life', '.lifeorb .lv b', p.life, G.life, 700); lifeEl.style.setProperty('--p', Math.max(0, p.life) / p.lifeMax * 100); requestAnimationFrame(() => requestAnimationFrame(() => { const e2 = $('.lifeorb'); if (e2) e2.style.setProperty('--p', Math.max(0, G.life) / G.lifeMax * 100); })); if (G.life < p.life) moLive('.lifeorb', 'hurt', 520); }
    if (G.elife !== p.elife && crestEl) { moTween('elife', '.crest>b', Math.max(0, p.elife), Math.max(0, G.elife), 700); crestEl.style.setProperty('--p', Math.max(0, p.elife) / p.emax * 100); requestAnimationFrame(() => requestAnimationFrame(() => { const e2 = $('.crest'); if (e2) e2.style.setProperty('--p', Math.max(0, G.elife) / G.emax * 100); })); if (G.elife < p.elife) moLive('.crest', 'hurt', 520); }
    if (sameSeat && P.mana > p.mana) { const pips = document.querySelectorAll('.pp .mana.orb .ring i.on'); pips.forEach((el, k) => { if (k >= p.mana) moLive(`.pp .mana.orb .ring i:nth-child(${k + 1})`, 'pip-on', 400 + (k - p.mana) * 90 * K, (k - p.mana) * 90 * K); }); moLive('.pp .mana.orb', 'orb-fill', 600); }
    moApply(); MO.model = moModel();
    return resWait;
  }
  // ---------- render ----------
  let lastEvs = [];
  function render() {
    const app = $('#app');
    const keep = {}; for (const s of ['.boardwrap', '.hand', '.side', '.log ol', '.devpanel .dvbody']) { const el = $(s); if (el) keep[s] = [el.scrollLeft, el.scrollTop]; }
    const focusA = document.activeElement && document.activeElement.dataset ? [document.activeElement.dataset.a, document.activeElement.dataset.uid, document.activeElement.dataset.i, document.activeElement.dataset.v] : null;
    const inp = document.activeElement && ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName) ? [document.activeElement.id, document.activeElement.selectionStart, document.activeElement.selectionEnd] : null;
    // A boss fell: every page whose player was seated then records the next Ascension as unlocked, once.
    { const R0 = S.run, u = R0 && R0.unlock; if (u && UI.unlockSeen !== R0.id) { UI.unlockSeen = R0.id;
      if (Array.isArray(u.who) && u.who.includes(myKey()) && u.asc <= CAMPAIGN.ASC && unlockAsc(u.asc)) setTimeout(() => toast(`<b>Ascension ${u.asc} unlocked.</b> ${CAMPAIGN.ready(u.asc) ? 'Pick it in the lobby next time.' : 'It is not built yet.'}`), 400); } }
    const top = $('#topin'); if (top) top.innerHTML = topBar();
    if (S.screen === 'decks') S.screen = 'setup'; // older saves kept the deckbuilder as a screen
    if (S.screen !== 'setup' && S.screen !== 'wait') UI.decks = false; // the game started: leave the deckbuilder
    if (online() && UI.menu === 'title') UI.menu = 'online'; // an invite link took this page straight to a table
    const title = !ACC.token || (UI.menu === 'title' && S.screen === 'setup');
    document.body.classList.toggle('titlescr', title);
    if (!UI.introChecked) { UI.introChecked = true; if (title && W3 && W3.intro) W3.intro(); } // the opening shot of the tower, once per visit
    // the table strip, except where the table's own seats are already on the page
    let html = ACC.token && !title && !(S.screen === 'setup' && UI.menu === 'online' && !UI.decks) ? onlineBar() : '';
    if (title) html += titleView();
    else if (UI.decks) html += decksView();
    else if (S.screen === 'wait') html += waitView();
    else if (S.screen === 'setup') html += UI.menu === 'solo' && !online() ? soloView() : UI.menu === 'online' ? onlineView() : mainView();
    else if (S.screen === 'battle') html += battleView();
    else if (S.screen === 'event') html += eventView();
    else if (S.screen === 'pack') html += packView();

    if (UI.pile && S.screen === 'battle' && S.G) html += pileView();
    if (UI.help) html += helpView();
    if (ACC.open && ACC.token) html += accountView();
    MO.prev = moSnap();
    app.innerHTML = html;
    w3sync();
    for (const s in keep) { const el = $(s); if (el) { el.scrollLeft = keep[s][0]; el.scrollTop = keep[s][1]; } }
    if (UI.focusLanes && S.screen === 'battle' && S.G) { UI.focusLanes = false; if (W3) W3.focus(E.lanesOf(S.G, UI.pi)); }
    const lg = $('#log'); if (lg) lg.scrollTop = lg.scrollHeight;
    if (inp && inp[0]) { const el = document.getElementById(inp[0]); if (el) { el.focus({ preventScroll: true }); try { el.setSelectionRange(inp[1], inp[2]); } catch (e) { /* not a text field */ } } }
    else if (focusA && focusA[0]) { const sel = `[data-a="${focusA[0]}"]` + (focusA[1] ? `[data-uid="${focusA[1]}"]` : '') + (focusA[2] ? `[data-i="${focusA[2]}"]` : '') + (focusA[3] ? `[data-v="${focusA[3]}"]` : ''); const el = document.querySelector(sel); if (el) el.focus({ preventScroll: true }); }
    fitTable(); holdBoard(); fitHand(); fitCards(); banner(); climbCheck();
    { const w = $('.boardwrap'); if (w) w.classList.toggle('canpan', w.scrollWidth > w.clientWidth + 2); }
    if (ZM.on) zoomShow();
    if (S.screen === 'battle' && S.G) {
      drawArrows(); const evs = (S.G.ev || []).splice(0); if (isHost() && ON.link) ON.link.events(evs);
      const all = UI.evIn ? evs.concat(UI.evIn) : evs; UI.evIn = null;
      const w = moAfter(all); if (w) setTimeout(() => fxEvents(all), w); else fxEvents(all);
    } else { MO.prev = null; moApply(); }
    if (isHost()) { if (ON.link) ON.link.dirty(); advertise(); }
    if (tip.key) { const el = document.querySelector(`[data-h="${tip.key}"]`); if (el) { tip.el = el; const h = tipHTML(tip.key); if (h) { $('#tip').innerHTML = h; placeTip(el); } else hideTip(); } else hideTip(); }
    if (UI.drag) { const r = DR.over; markOver(r ? dropAt(r.x, r.y) : null); }
  }
  // The 3D table: tell it what to draw, and where on the page the board sits.
  function w3view() {
    if (!W3) return;
    const bw = S.screen === 'battle' && S.G ? $('.boardwrap') : null;
    if (bw) { const r = bw.getBoundingClientRect(); W3.setView({ x: r.left, y: r.top, w: r.width, h: r.height }); } else W3.setView({ x: 0, y: 0, w: innerWidth, h: innerHeight });
  }
  function w3sync() {
    if (!W3) return;
    w3view();
    // A Full run is fought outdoors, round the Dragon Tower; a single battle stays in the tower room with the foe's banner.
    const sc = towerScene(); if (W3.scene) W3.scene(sc);
    const G = S.screen === 'battle' ? S.G : null;
    if (!G) { W3.sync(null); return; }
    const enc = ENCOUNTERS.find(e => e.id === G.enc) || {};
    W3.sync(G, { board: $('.board'), pc, pi: UI.pi, foe: sc ? null : foeArt(G.enc), foeName: enc.foe || '', gid: (S.run ? S.run.stop : '') + ':' + G.enc + ':' + G.seats.join(''), focus: E.lanesOf(G, UI.pi) });
  }
  // Keep the board steady (see the note below).
  function holdBoard() {
    if (S.screen !== 'battle' || !S.G || S.G.round < UI.ordRound) UI.order = {};
    UI.ordRound = S.G && S.screen === 'battle' ? S.G.round : 0;
    const b = S.screen === 'battle' && S.G ? $('.board') : null;
    const key = b ? `${window.innerWidth}x${window.innerHeight}` : '';
    if (!b || key !== UI.sphKey || S.G.round < UI.sphRound) { UI.sph = 0; UI.sphKey = key; }
    if (!b) return;
    UI.sphRound = S.G.round;
    // Spaces now take their size from the table (the board fills its frame), never from what's on them,
    // so nothing a unit shows can move the board.
  }
  // Fan the hand: cards overlap enough to fit, and only scroll when they would get too thin to pick.
  // The hand's zone has a fixed width between the mana pool and End turn, so a bigger hand overlaps more
  // and nothing around it moves. Each side keeps room for the fan's tilt and a hovered card's growth.
  // The battle fills the window below whatever sits above it: the top bar wraps to two rows on narrower
  // windows, and the table strip can join it, so measure rather than assume one row (it pushed the hand off screen).
  function fitTable() {
    const g = $('.game.table'); if (!g) return;
    const t = Math.max(0, Math.round(g.getBoundingClientRect().top + scrollY)) + 'px';
    if (document.documentElement.style.getPropertyValue('--toph') !== t) document.documentElement.style.setProperty('--toph', t);
  }
  function fitHand() {
    const h = $('.pp .hand.fan'); if (!h) return;
    const cs = h.querySelectorAll('.card'), n = cs.length; if (!n) return;
    const cw = cs[0].offsetWidth, chh = cs[0].offsetHeight;
    // keep room on each side for the fan's tilt, a hovered card's growth and its neighbours stepping
    // aside, so the hand never covers the Queue or the deck and graveyard beside it
    const step = n > 1 ? Math.min(2.6, 12 / (n - 1)) : 0, rE = ((n - 1) / 2 * step) * Math.PI / 180;
    // how much of the hand hangs below the bottom edge: the hover lift raises a card by this much more
    h.classList.remove('scroll');
    const hang = Math.max(0, Math.round(chh + 12 - h.clientHeight));
    h.style.setProperty('--hang', hang + 'px');
    const tilt = (cw / 2) * Math.cos(rE) + (0.4 * chh + hang + 140) * Math.sin(rE) - cw / 2;
    const A = Math.ceil(Math.max(0.06 * cw, Math.max(0, tilt) + 14) + 4);
    const W = h.clientWidth - 24 - 2 * A;
    // Cards always overlap by at least 40% of a card, so a small hand stays together in the middle.
    let ov = n > 1 ? Math.min(-Math.round(cw * 0.4), (W - n * cw) / (n - 1)) : 0, scroll = false;
    if (cw + ov < 24) { scroll = true; ov = 6; }
    h.classList.toggle('scroll', scroll);
    if (scroll) h.style.setProperty('--hang', '0px');
    for (const c of cs) { const t = c.querySelector('.tx'); if (!t) continue; fitText(t); c.classList.toggle('clip', t.scrollHeight > t.clientHeight + 1); }
    h.style.setProperty('--ov', Math.floor(ov) + 'px');
  }
  // A banner as each phase begins, saying what happens in it. They queue up, so a quick Recoup
  // still gets its moment before the Main Phase banner replaces it; enemy steps get a smaller ribbon.
  const STAGEHINT = { fast: ['Fast intents', 'Fast enemy cards resolve first.'], units: ['Enemy units act', 'Each enemy unit attacks or moves, left to right.'], slow: ['Slow intents', 'Slow enemy cards resolve last.'] };
  function banner() {
    const G = S.G;
    if (S.screen !== 'battle' || !G) { UI.bkey = ''; MO.bq = []; document.querySelectorAll('#fx .banner').forEach(x => x.remove()); return; }
    const key = G.round + ':' + G.phase + ':' + (G.phase === 'enemy' ? G.stage : ''); if (key === UI.bkey) return;
    const was = UI.bkey; UI.bkey = key;
    if (G.phase === 'mull' || G.phase === 'won' || G.phase === 'lost') return;
    if (was === '' && G.phase !== 'main') return;
    if (motionOff()) return;
    const ph = G.phase === 'endmain' ? null : G.phase, wasPh = was.split(':')[1];
    const r = G.round, st = G.stage;
    if (ph === 'recoup') MO.bq.push({ cls: 'recoup', small: 'A new round', big: 'Round ' + r, hint: PHASEHINT.recoup, dur: 1000, ok: g => g.round === r && g.phase === 'recoup' });
    else if (ph === 'main') { MO.bq = MO.bq.filter(B => B.cls === 'recoup'); MO.bq.push({ cls: 'main', small: 'Round ' + r, big: 'Main Phase', hint: PHASEHINT.main, dur: 1500, ok: g => g.round === r && g.phase === 'main' }); }
    else if (ph === 'enemy' && wasPh !== 'enemy') MO.bq.push({ cls: 'enemy', small: 'Round ' + r, big: 'Enemy Phase', hint: PHASEHINT.enemy, dur: 1200, ok: g => g.round === r && g.phase === 'enemy' });
    if (ph === 'enemy' && STAGEHINT[st] && G.queue.length) { const [b, h] = STAGEHINT[st]; MO.bq.push({ cls: 'enemy stage', small: 'Enemy Phase', big: b, hint: h, dur: 900, ok: g => g.round === r && g.phase === 'enemy' && g.stage === st }); }
    if (MO.bq.length > 3) MO.bq.splice(0, MO.bq.length - 3);
    pumpBanner();
  }
  function pumpBanner() {
    const now = performance.now(); if (now < MO.bt || !MO.bq.length) return;
    const layer = $('#fx'); if (!layer) { MO.bq = []; return; }
    let B = MO.bq.shift(); while (B && B.ok && !(S.G && B.ok(S.G))) B = MO.bq.shift(); if (!B) return;
    const K = Math.max(.6, MK()), dur = B.dur * K * (MO.bq.length ? .7 : 1);
    layer.querySelectorAll('.banner').forEach(x => x.remove());
    const b = document.createElement('div'); b.className = 'banner ' + B.cls; b.style.animationDuration = Math.round(dur + 250) + 'ms';
    b.innerHTML = `<small>${B.small}</small><b>${B.big}</b><span class="bh">${B.hint}</span>`;
    layer.appendChild(b); setTimeout(() => b.remove(), dur + 300);
    MO.bt = now + dur; setTimeout(pumpBanner, dur + 10);
  }
  function pileView() {
    const G = S.G, P = G.players[UI.pile.pi]; if (!P) { UI.pile = null; return ''; }
    const deck = UI.pile.k === 'deck';
    const ids = (deck ? [...P.deck] : [...P.grave].reverse()).map(u => G.c[u].id);
    if (deck) ids.sort((a, b) => D(a).cost - D(b).cost || D(a).name.localeCompare(D(b).name));
    const cards = ids.map(id => { const d = D(id); return `<div class="card r-${d.rar || 'C'}" data-h="d:${id}" tabindex="0">${cardFace(d, { short: true })}</div>`; }).join('');
    const who = G.players.length > 1 ? esc(pLabel(P.i)) + '\'s ' : 'Your ';
    return `<div class="ov" data-a="closepile-bg"><div class="dlg wide pileview" role="dialog" aria-label="${deck ? 'Deck' : 'Graveyard'}">
      <h2>${who}${deck ? 'deck' : 'graveyard'} <span class="muted">· ${ids.length} card${ids.length === 1 ? '' : 's'}</span></h2>
      <p class="muted">${deck ? 'Shown in cost order, not draw order.' : 'Most recent first.'}</p>
      ${ids.length ? `<div class="offer">${cards}</div>` : `<p>${deck ? 'The deck is empty.' : 'Nothing here yet.'}</p>`}
      <div class="row">${btn('closepile', 'Close', '', 'primary')}</div></div></div>`;
  }
  function drawArrows() {
    if (!W3) return;
    const pv = UI.pv, seen = new Set(), list = [];
    if (pv && S.G) for (const e of pv.ev) {
      if (e.k !== 'atk' || e.side !== 'e' || !e.tgt) continue;
      const key = e.uid + ':' + (e.tgt.k === 'unit' ? e.tgt.uid : 'l' + e.tgt.lane); if (seen.has(key)) continue; seen.add(key);
      list.push({ from: e.lane, to: e.tgt.lane, life: e.tgt.k === 'lane' });
    }
    W3.arrows(list);
  }
  function fxEvents(evs) {
    if (!evs.length || UI.speed === 'instant') return;
    const layer = $('#fx'); if (!layer) return;
    const count = {};
    const spawn = (el, txt, cls) => {
      if (!el) return; const r = el.getBoundingClientRect(); if (!r.width) return;
      const k = Math.round(r.left) + ':' + Math.round(r.top); count[k] = (count[k] || 0) + 1;
      const f = document.createElement('div'); f.className = 'float ' + cls; f.textContent = txt;
      f.style.left = r.left + r.width / 2 + 'px'; f.style.top = r.top + r.height / 3 + (count[k] - 1) * 18 + 'px';
      layer.appendChild(f); setTimeout(() => f.remove(), 1300);
    };
    // A short shake and flash on the unit itself, so a hit reads at a glance.
    const flash = (uid, cls) => { const el = document.querySelector(`.u[data-uid="${uid}"]`); if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); setTimeout(() => el.classList.remove(cls), 520); };
    for (const e of evs) {
      if (e.k === 'dmg') { spawn(document.querySelector(`[data-uid="${e.uid}"]`), '−' + e.n, 'dmg'); flash(e.uid, 'hitfx'); }
      else if (e.k === 'heal') { spawn(document.querySelector(`[data-uid="${e.uid}"]`), '+' + e.n, 'heal'); flash(e.uid, 'healfx'); }
      else if (e.k === 'shield') spawn(document.querySelector(`[data-uid="${e.uid}"]`), 'Shield −' + e.n, 'sh');
      else if (e.k === 'life') spawn($(e.side === 'a' ? '.lifebox.ally' : '.lifebox.enemy'), (e.n > 0 ? '+' : '−') + Math.abs(e.n), e.n > 0 ? 'heal' : 'dmg');
      else if (e.k === 'die') spawn(document.querySelector(`[data-sp="${e.side}-${e.lane}"]`), 'Destroyed', 'dmg');
      else if (e.k === 'fizzle') spawn(document.querySelector(`[data-uid="${e.uid}"]`) || $('.abar'), 'Fizzled', 'sh');
      else if (e.k === 'status') spawn(document.querySelector(`[data-uid="${e.uid}"]`), { stun: 'Stunned', shield: 'Shield +' + e.n, emp: '+' + e.n + ' Atk', exp: 'Exposed', weak: '−' + e.n + ' Atk' }[e.s] || e.s, e.s === 'stun' || e.s === 'exp' ? 'dmg' : 'heal');
      else if (e.k === 'phase') spawn($('.lifebox.enemy'), 'Phase 2', 'dmg');
      else if (e.k === 'threat') spawn(document.querySelector(`[data-h="f:${e.foe}"]`), 'Threat ' + e.n, 'dmg');
    }
  }
  function helpView() {
    const rules = UI.help === 'rules';
    return `<div class="ov" data-a="closehelp-bg"><div class="dlg wide help" role="dialog" aria-label="${rules ? 'Rulebook' : 'Help'}">${$(rules ? '#rulestext' : '#helptext').innerHTML}<div class="row">${btn('closehelp', 'Close', '', 'primary')}</div></div></div>`;
  }

  // ---------- input ----------
  function selectUnit(uid) {
    const G = S.G, c = G.c[uid];
    if (c.side === 'a' && !mySeat(E.ctl(G, uid))) { UI.sel = null; return; }
    if (c.side === 'a') UI.pi = E.ctl(G, uid);
    UI.sel = { k: 'unit', uid, pi: UI.pi };
  }
  function boardClick(side, lane, uid) {
    const G = S.G, s = UI.sel;
    if (G.phase === 'main' && s) {
      const T = selTargets(), t = T.length === 1 && T[0].k === 'none' && s.k === 'card' ? T[0] : spaceTarget(T, side, lane, uid);
      if (t) {
        if (stepPick(t)) return;
        if (s.k === 'card') { doCmd({ k: 'play', pi: s.pi, uid: s.uid, t: t.full || t }); UI.sel = null; render(); return; }
        if (s.k === 'unit') { const pi = E.ctl(G, s.uid); doCmd({ k: 'mob', pi, uid: s.uid, ch: t.k === 'move' ? { act: 'move', lane: t.lane } : { act: 'atk', tgt: t } }); if (isClient() || !E.canMob(S.G, s.uid)) UI.sel = null; render(); return; }
        if (s.k === 'abil') { doCmd({ k: 'abil', pi: s.pi, uid: s.uid, t: t.full || t }); UI.sel = null; render(); return; }
      }
    }
    if (uid && G.c[uid].side === 'a') { if (s && s.uid === uid) UI.sel = null; else selectUnit(uid); }
    else UI.sel = null;
    render();
  }
  function onClick(e) {
    if (Date.now() < DR.quietUntil) return;
    const t = e.target.closest('[data-a]'); if (!t) return;
    const a = t.dataset.a, G = S.G, st = S.setup;
    if (t.disabled) return;
    if (a.startsWith('db') && dbClick(a, t)) { render(); return; }
    if (a === 'dv' || a === 'dvtab' || a.startsWith('t-')) { if (!devAll()) return; if (a === 'dv') { devAct(t.dataset.v); return; } if (a === 'dvtab') { UI.dvTab = t.dataset.v; render(); return; } if (!G && a !== 't-floor') return; }
    switch (a) {
      case 'spinl': if (W3) W3.turn(-1); return;
      case 'spinr': if (W3) W3.turn(1); return;
      case 'spinhome': if (W3 && S.G) W3.focus(E.lanesOf(S.G, UI.pi)); return;
      case 'sn': doCmd({ k: 'sn', v: +t.dataset.v }); break;
      case 'sfac': doCmd({ k: 'sfac', i: +t.dataset.i, v: t.dataset.v, r: (ownedIn(t.dataset.v)[0] || {}).id, coll: isClient() ? sentColl() : undefined }); break;
      case 'sruler': doCmd({ k: 'sruler', i: +t.dataset.i, v: t.dataset.v, coll: isClient() ? sentColl() : undefined }); break;
      case 'godecks': UI.deckFrom = UI.menu; openDecks(); break;
      case 'smode': doCmd({ k: 'smode', v: t.dataset.v }); break;
      case 'sasc': doCmd({ k: 'sasc', v: +t.dataset.v }); break;
      case 'start': if (isClient()) return; newRun(); return;
      case 'resume': { if (isClient()) return; const s = loadSaved(); if (s) { S = s; UI.undo = []; UI.sel = null; UI.cd = null; if (isHost()) fixSeats(); if (S.G) { UI.pi = firstMine(S.G); changed(); } render(); schedule(300); } return; }
      case 'n-host': hostTable(); return;
      case 'n-reopen': reopenTable(); return;
      case 'n-join': joinTable(t.dataset.v, t.dataset.i != null ? +t.dataset.i : -1); return;
      case 'n-invite': copyInvite(+t.dataset.i); return;
      case 'n-retry': startOnline(); return;
      case 'n-see': UI.menu = 'online'; render(); return;
      case 'n-leave': leaveTable(); return;
      case 'n-close': closeTable(); return;
      case 'n-seat': doCmd({ k: 'seat', i: +t.dataset.i, asc: myAsc() }); if (S.G && +t.dataset.i >= 0) UI.pi = +t.dataset.i; break;
      case 'help': UI.help = 'help'; break;
      case 'rules': UI.help = 'rules'; break;
      case 'continue': UI.menu = 'main'; break;
      case 'swapacc': accSignOut(); return;
      case 'gosolo': if (online()) { UI.menu = 'online'; break; } UI.menu = 'solo'; break;
      case 'goonline': UI.menu = 'online'; break;
      case 'back': UI.menu = 'main'; break;
      case 'acc': ACC.open = true; ACC.err = ''; break;
      case 'accclose': ACC.open = false; break;
      case 'accclose-bg': if (e.target === t) ACC.open = false; else return; break;
      case 'acctab': ACC.tab = t.dataset.v; ACC.err = ''; break;
      case 'accgo': accSubmit(t.dataset.v); return;
      case 'accout': accSignOut(); return;
      case 'closehelp': UI.help = false; break;
      case 'pile': if (!G) return; UI.pile = { pi: UI.pi, k: t.dataset.v === 'grave' ? 'grave' : 'deck' }; UI.sel = null; break;
      case 'closepile': UI.pile = null; break;
      case 'closepile-bg': if (e.target === t) UI.pile = null; else return; break;
      case 'closehelp-bg': if (e.target === t) UI.help = false; else return; break;
      case 'quit': UI.pile = null; if (isClient()) { leaveTable(); UI.menu = 'online'; return; } clearTimeout(timer); UI.menu = isHost() ? 'online' : 'main'; S.screen = 'setup'; S.G = null; S.run = null; S.packs = null; S.evt = null; UI.cd = null; if (isHost()) fixSeats(); save(); break;
      case 'tools': if (!devAll()) return; UI.tools = !UI.tools; break;
      case 'stab': UI.stab = t.dataset.v; break;
      case 'ptab': UI.pi = +t.dataset.i; UI.sel = null; UI.focusLanes = true; break;
      case 'hand': {
        if (!G || G.phase !== 'main' || !mySeat(UI.pi)) return;
        const uid = t.dataset.uid;
        UI.sel = UI.sel && UI.sel.uid === uid ? null : { k: 'card', uid, pi: UI.pi };
        break;
      }
      case 'disc': { if (!G || !mySeat(UI.pi)) return; doCmd({ k: 'disc', pi: UI.pi, k2: +t.dataset.k }); break; }
      case 'manaburn': { const s = UI.sel; if (!s || s.k !== 'card' || !E.canBurn(G, s.pi, s.uid)) return; doCmd({ k: 'burn', pi: s.pi, uid: s.uid }); UI.sel = null; break; }
      case 'abil': { if (!UI.sel) break; const T = E.abilTargets(G, UI.pi, UI.sel.uid); if (T.length === 1 && T[0].k === 'none') { doCmd({ k: 'abil', pi: UI.pi, uid: UI.sel.uid, t: T[0] }); UI.sel = null; } else UI.sel = { k: 'abil', uid: UI.sel.uid, pi: UI.pi }; break; }
      case 'reveal': revealNext(+t.dataset.i); break;
      case 'revealall': revealNext(+t.dataset.i, true); break;
      case 'cancel': UI.sel = null; break;
      case 'pass': { if (!G || !mySeat(UI.pi)) return; const v = !G.players[UI.pi].passed; doCmd({ k: 'pass', pi: UI.pi, v }); UI.sel = null;
        if (v && G.players.length > 1) { const nx = G.seats.find(pi => pi !== UI.pi && !G.players[pi].passed && mySeat(pi)); if (nx != null) UI.pi = nx; }
        render(); return; }
      case 'undo': doCmd({ k: 'undo' }); UI.sel = null; break;
      case 'hsort': { const G = S.G, P = G && G.players[UI.pi]; if (!P) return; UI.order[UI.pi] = [...P.hand].sort((a, b) => { const x = D(G.c[a].id), y = D(G.c[b].id); return x.cost - y.cost || x.name.localeCompare(y.name); }); break; }
      case 'advgo': { const s = UI.sel; if (!s || s.k !== 'card' || G.phase !== 'main') return; const tt = rawTargets().find(x => x.adv && x.k === 'none'); if (!tt) return; doCmd({ k: 'play', pi: s.pi, uid: s.uid, t: tt }); UI.sel = null; break; }
      case 'itgt': { const s = UI.sel; if (!s || G.phase !== 'main') return; const tt = selTargets().find(x => x.k === 'intent' && x.idx === +t.dataset.i); if (!tt) return;
        if (s.k === 'card') doCmd({ k: 'play', pi: s.pi, uid: s.uid, t: tt }); else if (s.k === 'abil') doCmd({ k: 'abil', pi: s.pi, uid: s.uid, t: tt }); UI.sel = null; break; }
      case 'sp': { boardClick(t.dataset.side, +t.dataset.lane, e.target.closest('[data-uid]') ? e.target.closest('[data-uid]').dataset.uid : null); if (W3 && W3.face && !e.button) W3.face(+t.dataset.lane); return; }
      case 'mull': { if (!mySeat(UI.pi)) return; const u = t.dataset.uid, arr = UI.mull[UI.pi] = UI.mull[UI.pi] || []; const i = arr.indexOf(u); if (i >= 0) arr.splice(i, 1); else arr.push(u); break; }
      case 'mullgo': { doCmd({ k: 'mull', pi: UI.pi, uids: UI.mull[UI.pi] || [] }); if (!isClient() && S.G.phase !== 'mull') { UI.pi = firstMine(S.G); UI.focusLanes = true; } break; }
      case 'next': doCmd({ k: 'next' }); return;
      case 't-pause': if (isClient()) return; UI.paused = !UI.paused; if (!UI.paused) schedule(50); break;
      case 't-step': if (G.queue.length) E.resolveNext(G); else if (G.phase !== 'main') E.advance(G); changed(); break;
      case 't-mana': act(() => { G.players[UI.pi].mana++; }); return;
      case 't-max': act(() => { G.players[UI.pi].max++; G.players[UI.pi].mana++; }); return;
      case 't-draw': act(() => { E.draw(G, UI.pi, 1); E.check(G); }); return;
      case 't-heal': act(() => { G.life = G.lifeMax; }); return;
      case 't-edmg': act(() => { G.elife -= 5; E.check(G); }); return;
      case 't-win': act(() => { G.elife = 0; E.check(G); }); return;
      case 't-lose': act(() => { G.life = 0; E.check(G); }); return;
      case 't-peek': UI.peek = !UI.peek; break;
      case 't-floor': { const el = $('#tfloor'); doCmd({ k: 't-floor', v: el ? +el.value : 1 }); UI.tfloor = ''; return; }
      case 'echoose': doCmd({ k: 'echoose', i: +t.dataset.i, v: t.dataset.v }); break;
      case 'epick': doCmd({ k: 'epick', i: +t.dataset.i, v: t.dataset.v }); break;
      case 'eapply': doCmd({ k: 'eapply' }); break;
      case 'egainok': if (S.evt) UI.gainSeen = S.evt.id + S.evt.result; render(); break;
      case 'dtab': UI.deckPi = +t.dataset.i; break;
      case 'dplus': doCmd({ k: 'dplus', i: UI.deckPi, v: t.dataset.v }); break;
      case 'dminus': doCmd({ k: 'dminus', i: UI.deckPi, v: t.dataset.v }); break;
      case 'eready': doCmd({ k: 'eready', i: +t.dataset.i, v: t.dataset.v === '1' }); break;
      case 'edone': doCmd({ k: 'edone' }); return;
      default: return;
    }
    render();
  }
  // A Dev tools field keeps its value across redraws.
  function devField(el) { UI.dv = UI.dv || {}; UI.dv[el.dataset.dv] = el.type === 'checkbox' ? el.checked : el.value; }
  function onChange(e) {
    const t = e.target;
    if (t.id === 'pix-models' || t.id === 'pix-scenery') { if (W3) W3.setPixel(t.id.slice(4), t.value); return; }
    if (t.id === 'nname') { setName(t.value); return; }
    if (['dbname', 'dbq', 'accname', 'accpass', 'tfloor'].includes(t.id)) return; // kept up to date as you type
    if (t.dataset && t.dataset.dv) { devField(t); if (t.dataset.dv === 'p') { UI.pi = Math.max(0, (+t.value || 1) - 1); UI.sel = null; } if (t.type === 'checkbox' || t.tagName === 'SELECT') render(); return; }
    if (t.id === 'speed') { if (isClient()) return; UI.speed = t.value; try { localStorage.setItem('coop-demo-speed', UI.speed); } catch (x) { /* ignore */ } schedule(); }
    if (t.id === 'enc') doCmd({ k: 'senc', v: t.value });
    if (t.dataset && t.dataset.a === 'sdeck') {
      const d = PROF.decks.find(x => x.id === t.value);
      doCmd({ k: 'sdeck', i: +t.dataset.i, id: d ? d.id : '', name: d ? d.name : '', cards: d ? d.cards.slice() : null, ruler: d ? d.ruler : null, coll: isClient() ? sentColl() : undefined });
    }
    render();
  }
  // ---------- hover cards ----------
  // A card keeps its size when it is looked at closely: the smallest text zoom (down to 70%) at which its rules fit.
  // Rules text has one standard size and shrinks only as far as it must to fit its box. On units the box stops at the
  // top of Atk and Def: the strip between them is kept clear for Enchant and other information.
  // Measured from the last line, not scrollHeight: a flex box's scrollHeight can leave out its bottom padding,
  // and that padding is what keeps text clear of Atk and Def. Offsets ignore the hand's tilt.
  function txFits(t) {
    const l = t.lastElementChild; if (!l) return true;
    const pb = parseFloat(getComputedStyle(t).paddingBottom) || 0;
    return l.offsetTop + l.offsetHeight - t.offsetTop <= t.clientHeight - pb + 0.5 && t.scrollWidth <= t.clientWidth + 1;
  }
  // The search ends right at the size where the last word would wrap, so round down and keep a 1% margin:
  // rounding up by a hair, or a slightly different text renderer, would push it onto a line under Atk and Def.
  const fitSafe = lo => Math.max(0.5, Math.floor((lo - 0.01) * 1000) / 1000);
  // A few cards have more rules than fit even at the smallest text size. Those get a shorter picture
  // (class longtx) and are fitted again, rather than letting text run under Atk and Def.
  function fitText(t) {
    const card = t.closest('.card'); if (card) card.classList.remove('longtx');
    t.style.removeProperty('--fz');
    const fits = () => txFits(t);
    if (fits()) return 1;
    const search = () => { let lo = 0.5, hi = 1;
      while (hi - lo > 0.01) { const m = (lo + hi) / 2; t.style.setProperty('--fz', m); if (fits()) lo = m; else hi = m; }
      return lo; };
    let lo = search();
    if (lo === 0.5 && card) { t.style.setProperty('--fz', 0.5); if (!fits()) { card.classList.add('longtx'); t.style.removeProperty('--fz'); lo = fits() ? 1 : search(); } }
    const z = lo >= 1 ? 1 : fitSafe(lo); if (z < 1) t.style.setProperty('--fz', z); else t.style.removeProperty('--fz'); return z;
  }
  // Every card outside the hand gets the same fitted text as it would have in the hand. Done for all of them at once:
  // each step sets every card's text size, then measures them all, so a screen of cards costs a few layouts, not
  // a few per card. A card's result is remembered by its text and box size, so redraws don't measure it again.
  const FITC = new Map();
  function fitBatch(list) {
    const lo = list.map(() => 0.5), hi = list.map(() => 1);
    for (let n = 0; n < 6 && list.length; n++) {
      list.forEach((t, i) => t.style.setProperty('--fz', (lo[i] + hi[i]) / 2));
      list.forEach((t, i) => { const m = (lo[i] + hi[i]) / 2; if (txFits(t)) lo[i] = m; else hi[i] = m; });
    }
    return lo;
  }
  function fitCards(root = document) {
    const txs = [...root.querySelectorAll('.card:not(.big) .tx')].filter(t => !t.closest('.fan') && t.isConnected);
    if (!txs.length) return;
    const todo = [], set = (t, z, long) => { t.closest('.card').classList.toggle('longtx', long); if (z < 1) t.style.setProperty('--fz', z); else t.style.removeProperty('--fz'); };
    for (const t of txs) { t.closest('.card').classList.remove('longtx');
      const k = t.clientWidth + 'x' + t.clientHeight + '|' + t.innerHTML; t._fk = k;
      if (!t.clientWidth) continue;
      if (FITC.has(k)) { const f = FITC.get(k); set(t, f.z, f.long); }
      else { t.style.removeProperty('--fz'); todo.push(t); } }
    const big = todo.filter(t => !txFits(t));
    for (const t of todo) if (!big.includes(t)) FITC.set(t._fk, { z: 1, long: false });
    const lo = fitBatch(big);
    // the ones still too long at the smallest size: shorter picture, then fit again
    const long = big.filter((t, i) => { if (lo[i] > 0.5) return false; t.style.setProperty('--fz', 0.5); return !txFits(t); });
    long.forEach(t => { t.closest('.card').classList.add('longtx'); t.style.removeProperty('--fz'); });
    const longBig = long.filter(t => !txFits(t)), lo2 = fitBatch(longBig);
    big.forEach((t, i) => { if (long.includes(t)) return; const z = fitSafe(lo[i]); set(t, z, false); FITC.set(t._fk, { z, long: false }); });
    long.forEach(t => { const k = longBig.indexOf(t), z = k < 0 ? 1 : fitSafe(lo2[k]); set(t, z, true); FITC.set(t._fk, { z, long: true }); });
    if (FITC.size > 3000) FITC.clear();
  }
  // A size measured before the card fonts arrived is wrong once they do: measure again.
  if (document.fonts) document.fonts.addEventListener('loadingdone', () => { FITC.clear(); fitCards(); fitHand(); });
  const tip = { key: null, el: null, t: 0, touch: 0 };
  function placeTip(el) {
    const t = $('#tip'); if (!t || t.hidden) return;
    if (innerWidth < 640) { t.classList.add('dock'); t.style.left = t.style.top = ''; return; }
    t.classList.remove('dock');
    const r = el.getBoundingClientRect(), w = t.offsetWidth, h = t.offsetHeight;
    let x = r.right + 10; if (x + w > innerWidth - 8) x = r.left - w - 10; if (x < 8) x = Math.max(8, Math.min(innerWidth - w - 8, r.left));
    let y = r.top; if (y + h > innerHeight - 8) y = innerHeight - h - 8; if (y < 8) y = 8;
    t.style.left = x + 'px'; t.style.top = y + 'px';
  }
  function showTip(el) {
    // The page may have been redrawn during the hover delay: use the element that is on screen now.
    if (!el.isConnected) { el = document.querySelector(`[data-h="${el.dataset.h}"]`); if (!el) return hideTip(); }
    tip.el = el; const h = tipHTML(el.dataset.h); if (!h) return hideTip();
    tip.key = el.dataset.h;
    const t = $('#tip'); t.innerHTML = h; t.hidden = false; for (const tx of t.querySelectorAll('.card.big .tx')) fitText(tx); placeTip(el);
  }
  function hideTip() { clearTimeout(tip.t); tip.key = null; tip.el = null; const t = $('#tip'); if (t) t.hidden = true; }
  // Hold Alt to see the card under the pointer at a large size.
  const ZM = { on: false, el: null };
  function zoomShow() {
    let el = ZM.el; if (el && !el.isConnected && el.dataset) el = document.querySelector(`[data-h="${el.dataset.h}"]`);
    let z = $('#zoom'); const tmp = document.createElement('div'); tmp.innerHTML = el && el.dataset ? tipHTML(el.dataset.h) : '';
    const card = tmp.querySelector('.card.big');
    if (!card) { if (z) z.remove(); return; }
    if (!z) { z = document.createElement('div'); z.id = 'zoom'; z.setAttribute('aria-hidden', 'true'); document.body.appendChild(z); }
    if (z.dataset.h !== el.dataset.h) { z.dataset.h = el.dataset.h; z.innerHTML = ''; z.appendChild(card); for (const tx of card.querySelectorAll('.tx')) fitText(tx); }
  }
  function zoomOff() { ZM.on = false; const z = $('#zoom'); if (z) z.remove(); }
  document.addEventListener('keydown', e => { if (e.key === 'Alt') { e.preventDefault(); if (!ZM.on) { ZM.on = true; hideTip(); zoomShow(); } } });
  document.addEventListener('keyup', e => { if (e.key === 'Alt') { e.preventDefault(); zoomOff(); } });
  window.addEventListener('blur', zoomOff);
  function onOver(e) {
    ZM.el = e.target.closest ? e.target.closest('[data-h]') : null;
    if (ZM.on) { zoomShow(); return; }
    if (UI.drag || Date.now() - tip.touch < 900) return;
    const el = e.target.closest('[data-h]'); clearTimeout(tip.t);
    if (!el) { if (tip.key) tip.t = setTimeout(hideTip, 120); return; }
    if (el.dataset.h === tip.key) { tip.el = el; return; }
    tip.t = setTimeout(() => showTip(el), tip.key ? 60 : 260);
  }
  function onOut(e) {
    const to = e.relatedTarget && e.relatedTarget.closest ? e.relatedTarget.closest('[data-h]') : null;
    if (to) return; clearTimeout(tip.t); if (tip.key) tip.t = setTimeout(hideTip, 120);
  }

  // ---------- drag and drop: cards to the board or the mana pool, units to their targets ----------
  const DR = { st: null, ghost: null, aim: null, over: null, lp: 0, quietUntil: 0 };
  // The aiming arrow: a curve from the dragged unit or card to the pointer, coloured by what a drop there would do.
  function drawAim(d, x, y, r) {
    const a = DR.aim; if (!a) return;
    const src = d.kind === 'card' ? document.querySelector(`.pp .hand [data-uid="${d.uid}"]`) : document.querySelector(`.u.a[data-uid="${d.uid}"]`);
    if (!src) return;
    const b = src.getBoundingClientRect(), sx = b.left + b.width / 2, sy = d.kind === 'card' ? b.top + 10 : b.top + b.height / 2;
    const cx = sx + (x - sx) * 0.15, cy = Math.min(sy, y) - Math.max(40, Math.abs(x - sx) * 0.25);
    let tx = x - cx, ty = y - cy; const L = Math.hypot(tx, ty) || 1; tx /= L; ty /= L;
    const bx = x - tx * 16, by = y - ty * 16, nx = -ty * 10, ny = tx * 10;
    a.querySelector('.tail').setAttribute('d', `M${sx},${sy} Q${cx},${cy} ${bx},${by}`);
    a.querySelector('.head').setAttribute('d', `M${x},${y} L${bx + nx},${by + ny} L${bx - nx},${by - ny} Z`);
    const tipc = a.querySelector('.tip'); tipc.setAttribute('cx', sx); tipc.setAttribute('cy', sy);
    const k = !r ? 'none' : r.burn === false ? 'none' : r.burn ? 'ok' : r.t.k === 'move' ? 'move' : d.kind === 'unit' || r.t.atk || (r.t.k === 'unit' && S.G.c[r.t.uid] && S.G.c[r.t.uid].side === 'e') ? 'atk' : 'ok';
    a.setAttribute('class', 'aim aim-' + k);
  }
  function dropAt(x, y) {
    const G = S.G, s = UI.sel; if (!G || !s) return null;
    const el = document.elementFromPoint(x, y); if (!el) return null;
    const T = selTargets();
    if (s.k === 'card') {
      const m = el.closest('.mana'); if (m) return { el: m, burn: E.canBurn(G, s.pi, s.uid) };
      if (T.length === 1 && T[0].k === 'none' && el.closest('.boardwrap')) return { el: el.closest('.boardwrap'), t: T[0] };
      const it = el.closest('.intent.pick'); if (it) { const tt = T.find(x => x.k === 'intent' && x.idx === +it.dataset.ii); if (tt) return { el: it, t: tt }; }
    }
    const sp = el.closest('.sp'); if (!sp) return null;
    const side = sp.dataset.side, lane = +sp.dataset.lane, uid = (side === 'a' ? G.ally : G.enemy)[lane];
    const t = spaceTarget(T, side, lane, uid); return t ? { el: sp, t } : null;
  }
  function dragMsg(r) {
    const G = S.G, s = UI.sel; if (!s) return '';
    const name = D(G.c[s.uid].id).name;
    if (!r) return s.k === 'card' ? `${name}: drop it on a highlighted space${E.canBurn(G, s.pi, s.uid) ? ', or on your mana to burn it' : ''}.` : `${name}: drop it on a red space to attack or a blue one to move.`;
    if (r.burn === true) return `Burn ${name}: +1 max mana, and 1 mana now.`;
    if (r.burn === false) return burnBlock(G, G.players[s.pi], s.uid) || `${name} can't be burned.`;
    const t = r.t;
    if (s.k === 'card') return `Play ${name}${t.k === 'unit' ? ' on ' + E.cname(G, t.uid) : t.k === 'none' ? '' : ' into ' + E.ln(t.lane)} (${E.cost(G, s.pi, s.uid, t)} mana).`;
    if (t.k === 'move') return `Move ${name} to ${E.ln(t.lane)}.`;
    return `${name} attacks ${t.k === 'unit' ? E.cname(G, t.uid) : 'the empty ' + E.ln(t.lane)}.`;
  }
  // Where a dragged hand card would land if dropped back on the hand: before the first card whose middle is right of the pointer.
  function handDrop(x, y, d) {
    if (!d || d.kind !== 'card' || d.sig) return null;
    const h = $('.pp .hand'); if (!h) return null;
    const r = h.getBoundingClientRect(); if (x < r.left || x > r.right || y < r.top - 12 || y > r.bottom + 12) return null;
    const els = [...h.querySelectorAll('[data-a="hand"]:not(.sig)')].filter(el => el.dataset.uid !== d.uid);
    // Cards overlap in the fan, so use the middle of the part of each card you can see.
    const bs = els.map(el => el.getBoundingClientRect());
    let idx = bs.findIndex((b, i) => x < (b.left + Math.min(b.right, bs[i + 1] ? bs[i + 1].left : b.right)) / 2);
    if (idx < 0) idx = els.length;
    return { idx, el: els[idx] || null, last: els[els.length - 1] || null };
  }
  function markHand(hd) {
    document.querySelectorAll('.insb,.insa').forEach(x => x.classList.remove('insb', 'insa'));
    if (!hd) return;
    if (hd.el) hd.el.classList.add('insb'); else if (hd.last) hd.last.classList.add('insa');
  }
  function markOver(r) {
    document.querySelectorAll('.dropover').forEach(x => x.classList.remove('dropover'));
    if (r && r.el && r.burn !== false) r.el.classList.add('dropover');
    const m = $('#dragmsg'); if (m) m.textContent = dragMsg(r);
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // a quiet line for screen readers
  function say(text) {
    let el = document.getElementById('saybox');
    if (!el) { el = document.createElement('div'); el.id = 'saybox'; el.className = 'sr'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite'); document.body.appendChild(el); }
    el.textContent = ''; setTimeout(() => { el.textContent = text; }, 30);
  }
  // ---------- pings: middle-click, Ctrl+click or G over a space marks it for everyone at the table ----------
  const PING = { last: 0, n: (Math.random() * 1e6) | 0, seen: {} };
  function pingSpace(sp) {
    const G = S.G; if (!G || S.screen !== 'battle' || !sp || !W3 || !W3.ping) return false;
    const now = Date.now(); if (now - PING.last < 450) return true; PING.last = now;
    const key = sp.dataset.sp, pi = online() ? (mySeatAny() ? UI.pi : -1) : UI.pi, col = pi >= 0 ? pc(pi) : '#e8dcc0';
    W3.ping(key, col);
    if (online() && ON.T) ON.T.presence({ ping: { n: ++PING.n, sp: key, pi } }).catch(() => {});
    const who = online() && pi >= 0 ? pLabel(pi) + ' pinged' : 'Pinged';
    const [side, l] = key.split('-'); say(`${who} ${side === 'e' ? 'the foe\'s space' : 'the ally space'} in lane ${+l + 1}.`);
    return true;
  }
  function seePings(ch) {
    for (const p of ch.peers) {
      if (p.sameTab || p.isMe) continue;
      const g = p.presence && p.presence.ping, had = PING.seen[p.peer];
      if (!g || typeof g !== 'object') { if (had === undefined) PING.seen[p.peer] = null; continue; }
      PING.seen[p.peer] = g.n;
      if (had === undefined || had === g.n || !S.G || S.screen !== 'battle' || !W3) continue;
      const pi = Number.isInteger(g.pi) && S.G.players[g.pi] ? g.pi : -1, key = /^[ae]-\d{1,2}$/.test(g.sp || '') ? g.sp : null; if (!key) continue;
      W3.ping(key, pi >= 0 ? pc(pi) : '#e8dcc0');
      const [side, l] = key.split('-'); say(`${pi >= 0 ? pLabel(pi) : 'Someone'} pinged ${side === 'e' ? 'the foe\'s space' : 'an ally space'} in lane ${+l + 1}.`);
    }
  }
  function onDown(e) {
    // a ping: middle button, or Ctrl / Cmd with the main button, on a space of the table
    if (e.pointerType === 'mouse' && (e.button === 1 || (e.button === 0 && (e.ctrlKey || e.metaKey)))) {
      const sp = e.target.closest && e.target.closest('.board .sp');
      if (sp && S.G && S.screen === 'battle') { e.preventDefault(); DR.quietUntil = Date.now() + 300; pingSpace(sp); return; }
    }
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (e.pointerType === 'touch') {
      tip.touch = Date.now();
      if (tip.key && !e.target.closest('#tip')) hideTip();
      const h = e.target.closest('[data-h]'); clearTimeout(DR.lp);
      if (h) DR.lp = setTimeout(() => { if (!DR.st || !DR.st.started) { DR.st = null; showTip(h); DR.quietUntil = Date.now() + 700; } }, 480);
    }
    const G = S.G; if (!G || S.screen !== 'battle' || G.phase === 'mull') return;
    const main = G.phase === 'main', card = e.target.closest('.pp [data-a="hand"]'), unit = e.target.closest('.u.a[data-uid]');
    if (card && !mySeat(UI.pi)) return;
    if (unit && !card && !mySeat(E.ctl(G, unit.dataset.uid))) return;
    // Outside the Main Phase a hand card can still be dragged, but only to reorder the hand.
    if (card) DR.st = { kind: 'card', uid: card.dataset.uid, pi: UI.pi, x0: e.clientX, y0: e.clientY, ro: !main, sig: card.classList.contains('sig') };
    else if (main && unit && E.canMob(G, unit.dataset.uid)) DR.st = { kind: 'unit', uid: unit.dataset.uid, pi: E.ctl(G, unit.dataset.uid), x0: e.clientX, y0: e.clientY };
    // Anywhere else on the table, click and drag turns the ring.
    const w = !DR.st && e.target.closest('.boardwrap') && !e.target.closest('button');
    if (w && W3) { if (DR.pan) { W3.spinEnd(); DR.pan = null; } if (W3.spinStart(e.clientX)) DR.pan = { x0: e.clientX, moved: false, id: e.pointerId }; }
  }
  function beginDrag(d) {
    const G = S.G; d.started = true; clearTimeout(DR.lp); hideTip();
    if (d.kind === 'unit') UI.pi = d.pi;
    if (!d.ro) UI.sel = { k: d.kind, uid: d.uid, pi: d.pi };
    // Units, and cards that pick a unit, aim with an arrow; everything else is carried as a card.
    const T = d.ro ? [] : selTargets();
    d.aim = d.kind === 'unit' || (d.kind === 'card' && T.length > 0 && T.every(t => t.k === 'unit'));
    UI.drag = d;
    if (d.aim) {
      const a = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); a.setAttribute('class', 'aim'); a.setAttribute('aria-hidden', 'true');
      a.innerHTML = '<path class="tail"/><path class="head"/><circle class="tip" r="5"/>';
      $('#fx').appendChild(a); DR.aim = a; render(); return;
    }
    const g = document.createElement('div'); g.className = 'dragghost';
    g.innerHTML = d.kind === 'card' ? `<div class="card">${cardFace(D(G.c[d.uid].id), { short: true })}</div>` : `<div class="u a" style="--pc:${pc(d.pi)}"><span class="un">${esc(E.cname(G, d.uid))}</span></div>`;
    $('#fx').appendChild(g); DR.ghost = g;
    render();
  }
  function onMove(e) {
    const P = DR.pan;
    // a button let go where the page could not hear it (outside the window, over a menu): the turn ends here
    if (P && e.pointerType === 'mouse' && !(e.buttons & 1)) { endDrag(e, false); return; }
    if (P && P.id != null && e.pointerId !== P.id) return;
    if (P) { const dx = e.clientX - P.x0; if (!P.moved && Math.abs(dx) < 5) return; if (!P.moved) { P.moved = true; document.body.classList.add('spinning'); hideTip(); } e.preventDefault(); W3.spinMove(e.clientX); return; }
    const d = DR.st; if (!d) return;
    if (!d.started) { if (Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 8) return; beginDrag(d); }
    e.preventDefault();
    if (DR.ghost) DR.ghost.style.transform = `translate(${e.clientX - 40}px, ${e.clientY - 30}px)`;
    DR.over = { x: e.clientX, y: e.clientY };
    const hd = d.aim ? null : handDrop(e.clientX, e.clientY, d); markHand(hd);
    if (hd) { markOver(null); const m = $('#dragmsg'); if (m) m.textContent = 'Drop to put it here in your hand.'; }
    else { const r = d.ro ? null : dropAt(e.clientX, e.clientY); markOver(r); if (d.aim) drawAim(d, e.clientX, e.clientY, r); }
    const hw = $('.pp .hand'); if (hw && hd) { const r = hw.getBoundingClientRect(); if (e.clientX < r.left + 40) hw.scrollLeft -= 12; else if (e.clientX > r.right - 40) hw.scrollLeft += 12; }
    const w = $('.boardwrap'); if (w && W3) { const r = w.getBoundingClientRect(); if (e.clientY > r.top && e.clientY < r.bottom) { if (e.clientX < r.left + 56) W3.nudge(1); else if (e.clientX > r.right - 56) W3.nudge(-1); } }
  }
  function endDrag(e, cancel) {
    clearTimeout(DR.lp);
    if (DR.pan) { if (DR.pan.moved) DR.quietUntil = Date.now() + 150; document.body.classList.remove('spinning'); if (W3) W3.spinEnd(); DR.pan = null; }
    const d = DR.st; DR.st = null; if (!d || !d.started) return;
    const G = S.G, hd = cancel ? null : handDrop(e.clientX, e.clientY, d), r = cancel || hd || d.ro ? null : dropAt(e.clientX, e.clientY);
    if (DR.ghost && d.kind === 'card') { const gr = DR.ghost.getBoundingClientRect(); DR.drop = { uid: d.uid, t: performance.now(), r: { x: gr.left, y: gr.top, w: gr.width, h: gr.height } }; }
    if (DR.ghost) DR.ghost.remove(); if (DR.aim) DR.aim.remove(); DR.ghost = null; DR.aim = null; DR.over = null; UI.drag = null; DR.quietUntil = Date.now() + 250;
    if (hd && G) moveInHand(d.pi, d.uid, hd.idx);
    else if (r && G && G.phase === 'main') {
      if (r.burn === true) doCmd({ k: 'burn', pi: d.pi, uid: d.uid });
      else if (r.t && r.t.step && d.kind === 'card') { UI.sel = { k: 'card', uid: d.uid, pi: d.pi, t1: r.t.uid }; render(); return; }
      else if (r.t && d.kind === 'card') doCmd({ k: 'play', pi: d.pi, uid: d.uid, t: r.t.full || r.t });
      else if (r.t && d.kind === 'unit') doCmd({ k: 'mob', pi: d.pi, uid: d.uid, ch: r.t.k === 'move' ? { act: 'move', lane: r.t.lane } : { act: 'atk', tgt: r.t } });
    }
    UI.sel = null; render();
  }
  document.addEventListener('click', onClick);
  { const tt = document.getElementById('toast'); if (tt) tt.addEventListener('click', e => { if (e.target.closest('.tx')) { tt.hidden = true; clearTimeout(toastT); } }); }
  document.addEventListener('change', onChange);
  document.addEventListener('input', e => { if (e.target.id === 'nname') ON.me = nm(e.target.value) || nm(ACC.name) || ''; if (e.target.id === 'accname') ACC.nv = e.target.value; if (e.target.id === 'accpass') ACC.pv = e.target.value; if (e.target.id === 'dbq') { DB.q = e.target.value; render(); } if (e.target.id === 'dbname') DB.name = e.target.value; if (e.target.id === 'tfloor') UI.tfloor = e.target.value; if (e.target.dataset && e.target.dataset.dv) devField(e.target); });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.closest && e.target.closest('.accform')) { e.preventDefault(); accSubmit(e.target.closest('.accform').dataset.v); } });
  document.addEventListener('mouseover', onOver);
  document.addEventListener('mouseout', onOut);
  document.addEventListener('focusin', e => { const el = e.target.closest && e.target.closest('[data-h]'); if (el && !UI.drag && e.target.matches(':focus-visible')) showTip(el); });
  document.addEventListener('focusout', () => { if (tip.key) hideTip(); });
  document.addEventListener('pointerdown', onDown);
  document.addEventListener('pointermove', onMove, { passive: false });
  document.addEventListener('pointerup', e => endDrag(e, false));
  document.addEventListener('pointercancel', e => endDrag(e, true));
  window.addEventListener('blur', () => { if (DR.pan) endDrag({ clientX: 0, clientY: 0 }, true); });
  document.addEventListener('auxclick', e => { if (e.button === 1 && e.target.closest && e.target.closest('.board .sp')) e.preventDefault(); });
  // the scroll wheel over the table draws the camera in or out
  document.addEventListener('wheel', e => {
    if (!W3 || !W3.zoom || S.screen !== 'battle' || !S.G || e.ctrlKey) return;
    const t = e.target; if (!t.closest || !(t.closest('.boardwrap') || t.closest('.board') || t === document.getElementById('world') || t === document.body || t.closest('.game.table') === t)) return;
    if (t.closest('.pp,.side,.qwrap,.logwrap,.dlg,.ov,#tip,.tabs')) return;
    e.preventDefault(); const dy = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaMode === 2 ? e.deltaY * 400 : e.deltaY; W3.zoom(clamp(dy, -240, 240));
  }, { passive: false });
  document.addEventListener('pointerover', e => { const sp = e.target.closest && e.target.closest('.board .sp'); UI.hsp = sp ? sp.dataset.sp : null; });
  document.addEventListener('keydown', e => {
    if (e.altKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && S.G && e.target.closest && e.target.closest('.pp [data-a="hand"]:not(.sig)')) {
      const uid = e.target.dataset.uid, P = S.G.players[UI.pi];
      if (mySeat(UI.pi) && P.hand.includes(uid)) { e.preventDefault(); const o = handOrder(P); moveInHand(UI.pi, uid, o.indexOf(uid) + (e.key === 'ArrowLeft' ? -1 : 1)); render(); }
      return;
    }
    if (e.key === 'Escape') { const tt = document.getElementById('toast'); if (tt && !tt.hidden) { tt.hidden = true; return; } if (DR.st && DR.st.started) { endDrag(e, true); return; } if (UI.help) UI.help = false; else if (UI.pile) UI.pile = null; else UI.sel = null; hideTip(); render(); return; }
    if (S.screen === 'battle' && S.G && !UI.help && !UI.pile && !(e.target.closest && e.target.closest('input,textarea,select,[contenteditable]'))) {
      const press = sel => { const el = document.querySelector(sel); if (el && !el.disabled) { e.preventDefault(); DR.quietUntil = 0; el.click(); return true; } return false; };
      if (!e.ctrlKey && !e.metaKey && !e.altKey && /^[1-9]$/.test(e.key) && S.G.phase === 'main') {
        const el = document.querySelectorAll('.pp .hand [data-a="hand"]')[+e.key - 1]; if (el) { e.preventDefault(); DR.quietUntil = 0; el.focus({ preventScroll: true }); el.click(); } return;
      }
      if (!e.ctrlKey && !e.metaKey && !e.altKey && (e.key === 'e' || e.key === 'E')) { press('.pp [data-a="pass"]'); return; }
      if (!e.ctrlKey && !e.metaKey && !e.altKey && (e.key === 'g' || e.key === 'G')) {
        const sp = (e.target.closest && e.target.closest('.board .sp')) || (UI.hsp ? document.querySelector(`.board .sp[data-sp="${UI.hsp}"]`) : null);
        if (sp) { e.preventDefault(); pingSpace(sp); } return;
      }
      if (W3 && !e.ctrlKey && !e.metaKey && !e.altKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !(e.target.closest && e.target.closest('.hand,select'))) { e.preventDefault(); W3.turn(e.key === 'ArrowLeft' ? -1 : 1); return; }
      if (W3 && e.key === 'Home') { e.preventDefault(); W3.focus(E.lanesOf(S.G, UI.pi)); return; }
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && (e.key === 'z' || e.key === 'Z')) { press('.pp [data-a="undo"]'); return; }
    }
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('[data-a]:not(button)')) { e.preventDefault(); onClick({ target: e.target }); }
  });
  // Right-click cancels a drag or a selection, as in most card games.
  document.addEventListener('contextmenu', e => {
    if (S.screen !== 'battle' || !(UI.sel || (DR.st && DR.st.started))) return;
    e.preventDefault();
    if (DR.st && DR.st.started) endDrag(e, true); else { DR.st = null; UI.sel = null; render(); }
  });
  window.addEventListener('resize', () => { fitTable(); w3view(); if (S.screen === 'battle') { drawArrows(); fitHand(); } hideTip(); });
  window.addEventListener('scroll', () => { if (tip.el) placeTip(tip.el); }, { passive: true });

  // ---------- commands: every change to the game goes through runCmd, so the host can run a follower's too ----------
  const ownK = (o, k) => typeof k === 'string' && !!o && Object.prototype.hasOwnProperty.call(o, k);
  // A target as a command carries it: only the fields a target can have, each checked.
  const tgtOf = t => (t && typeof t === 'object' ? { k: String(t.k), uid: typeof t.uid === 'string' ? t.uid : undefined, lane: Number.isInteger(t.lane) ? t.lane : undefined, side: typeof t.side === 'string' ? t.side : undefined,
    adv: t.adv ? 1 : undefined, uid2: typeof t.uid2 === 'string' ? t.uid2 : undefined, to: Number.isInteger(t.to) ? t.to : undefined, idx: Number.isInteger(t.idx) ? t.idx : undefined } : null);
  function doCmd(c) {
    if (isClient()) { if (!ON.link || !ON.link.req(c)) { ON.err = 'Not connected to the host yet.'; render(); } return; }
    runCmd(c, null);
  }
  // A follower's page sends its collection with its setup choices; the host keeps a checked copy for the run.
  function takeColl(p, c, from) {
    if (from == null || !c.coll || typeof c.coll !== 'object') return;
    const o = {}; for (const [k, n] of Object.entries(c.coll)) { const d = D(k); if (d && !d.token && d.fac && LIMS[d.rar] && Number.isInteger(n) && n > 0) o[k] = Math.min(n, LIMS[d.rar]); }
    for (const d of PLAYER_CARDS) if (d.fac && d.rar === 'C') o[d.id] = 3;
    p.coll = o;
  }
  // May this command act for seat pi? from is null for this page, or the follower's peer.
  function may(pi, from) {
    if (!Number.isInteger(pi) || pi < 0 || pi >= nSeats()) return false;
    if (from == null) return mySeat(pi) || (isAI(pi) && S.screen === 'setup');
    const st = ON.seats[pi]; return !!(st && st.peer === from.peer);
  }
  const seated = from => from == null || ON.seats.some((st, i) => i < nSeats() && st && st.peer === from.peer);
  function runCmd(c, from) {
    if (!c || typeof c.k !== 'string') return;
    const G = S.G, st = S.setup, V = S.evt, R = S.run, local = from == null;
    switch (c.k) {
      case 'sn': if (!local || S.screen !== 'setup' || ![2, 3, 4].includes(c.v)) return; st.n = c.v; fixSeats(); break;
      case 'smode': if (!local || S.screen !== 'setup' || !['run', 'battle'].includes(c.v)) return; st.mode = c.v; break;
      case 'senc': if (!local || S.screen !== 'setup' || !ENCOUNTERS.some(e => e.id === c.v)) return; st.enc = c.v; break;
      case 'sfac': { if (S.screen !== 'setup' || !may(c.i, from) || !FACS.includes(c.v)) return; const p = st.players[c.i]; p.faction = c.v; const r0 = RULERS.find(r => r.id === c.r && r.fac === c.v); p.ruler = (r0 || RULERS.find(r => r.fac === c.v)).id; p.deck = null; p.deckId = ''; p.deckName = ''; takeColl(p, c, from); break; }
      case 'sruler': { if (S.screen !== 'setup' || !may(c.i, from)) return; const r = RULERS.find(x => x.id === c.v); if (!r || r.fac !== st.players[c.i].faction) return; st.players[c.i].ruler = c.v; takeColl(st.players[c.i], c, from); break; }
      case 'sdeck': { if (S.screen !== 'setup' || !may(c.i, from)) return; const p = st.players[c.i]; takeColl(p, c, from);
        if (!c.id || !Array.isArray(c.cards)) { p.deck = null; p.deckId = ''; p.deckName = ''; break; }
        const cards = c.cards.filter(x => typeof x === 'string' && D(x) && !D(x).token && D(x).fac).slice(0, 60); if (cards.length < 25) return;
        p.deck = cards; p.deckId = String(c.id).slice(0, 16); p.deckName = nm(c.name) || 'Custom deck';
        const r = RULERS.find(x => x.id === c.ruler); if (r && r.fac === p.faction) p.ruler = r.id;
        break; }
      case 'seat': takeSeat(from, c.i); { const x = ON.seats[c.i]; if (x && from && x.peer === from.peer && c.asc) { x.asc = Math.max(1, Math.min(CAMPAIGN.ASC, c.asc | 0)); } } if (S.screen === 'setup') fixAsc(); break;
      case 'play': case 'burn': case 'abil': case 'mob': {
        if (!G || S.screen !== 'battle' || G.phase !== 'main' || !may(c.pi, from) || !G.players[c.pi] || !ownK(G.c, c.uid)) return;
        const pi = c.pi, u = c.uid, ch = c.ch || {};
        if (c.k === 'play') act(() => E.play(G, pi, u, tgtOf(c.t)), pi, true);
        else if (c.k === 'burn') act(() => E.burn(G, pi, u), pi);
        else if (c.k === 'abil') act(() => E.activate(G, pi, u, tgtOf(c.t)), pi, true, u);
        else act(() => E.mobilise(G, pi, u, ch.act === 'move' ? { act: 'move', lane: ch.lane } : { act: 'atk', tgt: tgtOf(ch.tgt) }), pi);
        return;
      }
      case 'disc': { if (!G || !may(c.pi, from) || !G.players[c.pi] || !G.players[c.pi].disc.length) return; act(() => E.choose(G, c.pi, 0, +c.k2), c.pi); return; }
      case 'pass': if (!G || G.phase !== 'main' || !may(c.pi, from) || !G.players[c.pi]) return; E.setPass(G, c.pi, !!c.v); if (!c.v) UI.cd = null; changed(); schedule(50); break;
      case 'mull': { if (!G || G.phase !== 'mull' || !may(c.pi, from) || !G.players[c.pi] || G.players[c.pi].mull) return; const P = G.players[c.pi];
        E.mulligan(G, c.pi, Array.isArray(c.uids) ? [...new Set(c.uids)].filter(u => P.hand.includes(u)) : []); changed(); if (G.phase !== 'mull') schedule(300); break; }
      case 'undo': { const top = UI.undo[UI.undo.length - 1]; if (!G || G.phase !== 'main' || !top || (online() && !may(top.pi, from))) return;
        UI.undo.pop(); S.G = JSON.parse(top.snap); UI.cd = null; MO.quiet = true; changed(); fixSel(); break; }
      case 'next': if (!G || S.screen !== 'battle' || (G.phase !== 'won' && G.phase !== 'lost') || !seated(from)) return; finishBattle(); return;
      case 'echoose': { if (S.screen !== 'event' || !V || V.stage !== 'choose' || !may(c.i, from)) return; const ev = EVENTS.find(e => e.id === V.id); if (!ev.opts.some(o => o.id === c.v)) return;
        // Train is a commitment: once you've seen its cards you can't switch away (and so can't reroll them).
        if (V.offer[c.i] && c.v !== 'train') return;
        V.choice[c.i] = c.v;
        if (c.v === 'train' && !V.offer[c.i]) {
          const p = R.players[c.i], room = d => (p.coll[d.id] || 0) < LIM[d.rar];
          const pool = rar => shuffled(PLAYER_CARDS.filter(d => d.fac === p.faction && d.rar === rar && room(d)));
          const U = pool('U'), Rr = pool('R'), out = [];
          for (let k = 0; k < 2; k++) { const src = (Math.random() < 0.25 && Rr.length) || !U.length ? Rr : U; const d = src.shift(); if (d) out.push(d.id); }
          V.offer[c.i] = out;
        }
        break; }
      case 'epick': if (S.screen !== 'event' || !V || V.stage !== 'choose' || !may(c.i, from) || !V.offer[c.i] || !V.offer[c.i].includes(c.v)) return; V.picked[c.i] = c.v; break;
      case 'eapply': if (S.screen !== 'event' || !V || V.stage !== 'choose' || !seated(from) || !R.players.every((p, i) => V.choice[i] && (V.choice[i] !== 'train' || V.picked[i]))) return; applyEvent(); save(); break;
      case 'dplus': case 'dminus': {
        if (S.screen !== 'event' || !V || V.stage !== 'deck' || !may(c.i, from)) return;
        const p = R.players[c.i]; if (!ownK(p.coll, c.v)) return;
        const n = p.deck.filter(x => x === c.v).length, dv = D(c.v), lim = !DECK.illegal(p.ruler, dv, p.deck) ? DECK.allowed(p.ruler, dv, p.coll[c.v]) : 0;
        if (c.k === 'dplus') { if (n >= lim || p.deck.length >= 60) return; p.deck.push(c.v); } else { if (!n) return; p.deck.splice(p.deck.lastIndexOf(c.v), 1); }
        if (V.ready) delete V.ready[c.i];
        break; }
      case 'eready': { if (S.screen !== 'event' || !V || V.stage !== 'deck' || !may(c.i, from)) return; V.ready = V.ready || {};
        if (c.v && !deckProblems(R.players[c.i]).length) V.ready[c.i] = true; else delete V.ready[c.i];
        if (R.players.every((p, i) => V.ready[i] && !deckProblems(p).length)) { afterEvent(); return; }
        break; }
      case 'edone': if (!local || online() || S.screen !== 'event' || !V || V.stage !== 'deck' || !R.players.every(q => !deckProblems(q).length)) return; afterEvent(); return;
      case 'asc': { if (!isHost() || from == null || S.screen !== 'setup') return; const k = ON.seats.findIndex(x => x && x.peer === from.peer); if (k < 0) return;
        const v = Math.max(1, Math.min(CAMPAIGN.ASC, c.v | 0)); if (ON.seats[k].asc === v) return; ON.seats[k].asc = v; fixAsc(); break; }
      case 'sasc': if (!local || S.screen !== 'setup' || !ascOpen(c.v | 0)) return; st.asc = c.v | 0; break;
      // Testing tools: jump to any floor. In a built Ascension the run moves to that floor's fight (a fresh plan if the Ascension
      // changes); anywhere else only the view moves there, so the setting can be checked before its foes exist.
      case 't-floor': { if (!local || !devAll() || !R || R.mode !== 'run') return; const f = c.v | 0; if (f < 1 || f > CAMPAIGN.FLOORS) return;
        const a = CAMPAIGN.ascOf(f);
        if (!CAMPAIGN.ready(a)) { R.testFloor = f; break; }
        if (a !== R.ascension) { R.ascension = a; R.plan = CAMPAIGN.plan(a, Math.random, () => EVENTS[rint(EVENTS.length)].id); }
        R.testFloor = null; R.stop = R.plan.findIndex(x => x.floor === f && x.k !== 'event'); startStop(); return; }
      default: return;
    }
  }
  // After a change arrives, drop a selection that no longer makes sense.
  function fixSel() {
    const s = UI.sel, G = S.G; if (!s) return;
    if (!G || G.phase !== 'main' || !ownK(G.c, s.uid)) { UI.sel = null; return; }
    if (s.k === 'card') { const P = G.players[s.pi]; if (!P || !E.zoneOf(G, s.pi, s.uid)) UI.sel = null; }
    else { const c = G.c[s.uid]; if (c.zone !== 'board' || c.side !== 'a') UI.sel = null; }
  }

  // ---------- online: seats ----------
  const peerName = p => nm(p && p.presence && p.presence.name) || 'Player';
  function takeSeat(from, i) {
    if (!isHost()) return;
    const cur = ON.seats.findIndex(x => x && (from ? x.peer === from.peer : x.host));
    if (i === -1) { if (from && cur >= 0) ON.seats[cur] = null; return; }
    if (!Number.isInteger(i) || i < 0 || i >= nSeats() || ON.seats[i]) return;
    const rec = cur >= 0 ? ON.seats[cur] : from ? { peer: from.peer, name: peerName(from) } : { host: true, name: ON.me };
    if (cur >= 0) ON.seats[cur] = null;
    ON.seats[i] = rec;
  }
  function fixSeats() {
    if (!isHost()) return;
    const n = nSeats(), free = () => ON.seats.findIndex((x, k) => k < n && !x);
    for (let i = n; i < 4; i++) if (ON.seats[i]) { const j = free(); if (j >= 0) ON.seats[j] = ON.seats[i]; ON.seats[i] = null; }
    if (!ON.seats.some(x => x && x.host)) { const j = free(); if (j >= 0) ON.seats[j] = { host: true, name: ON.me }; }
  }
  // The table's seats before the game starts. An open seat is a button that copies an invite link to it.
  function seatsPanel() {
    const n = nSeats(), seats = seatList(), host = isHost(), watcher = isClient() && !mySeatAny();
    const tiles = Array.from({ length: n }, (_, i) => {
      const st = seats[i], p = S.setup.players[i];
      if (!st) return `<li class="seat open" style="--pc:${pc(i)}">
        <button type="button" class="seatbtn" data-a="n-invite" data-i="${i}"><b>P${i + 1}</b><span>Open seat · AI teammate</span><small>Copy invite</small></button>
        ${watcher || (host && i === n - 1 && n > 2) ? `<div class="seatx">${watcher ? btn('n-seat', 'Sit here', `data-i="${i}"`, 'primary') : ''}${host && i === n - 1 && n > 2 ? btn('sn', 'Remove seat', `data-v="${n - 1}"`) : ''}</div>` : ''}</li>`;
      const me = mySeat(i) && (host ? !!st.host : st.peer === ON.peer), r = RULERS.find(x => x.id === p.ruler);
      return `<li class="seat" style="--pc:${pc(i)}"><div class="seatbtn"><b>P${i + 1}</b><span>${esc(nm(st.name) || 'Player')}${st.host ? ' <i class="tag">Host</i>' : ''}${me ? ' <i class="tag you">You</i>' : ''}</span>
        <small>${esc(FACTIONS[p.faction].name)}${r ? ` · ${esc(r.name)}` : ''}${host && st.peer && ON.miss[st.peer] ? ' · reconnecting…' : ''}</small></div>
        ${isClient() && me ? `<div class="seatx">${btn('n-seat', 'Watch instead', 'data-i="-1"')}</div>` : ''}</li>`;
    }).join('');
    const add = host && n < 4 ? `<li class="seat add"><button type="button" class="seatbtn" data-a="sn" data-v="${n + 1}"><b>+</b><span>Add a seat</span><small>Up to 4</small></button></li>` : '';
    return `<section class="cfg seats" aria-label="Seats"><div class="row"><h2>Seats</h2>
      <p class="muted">${watcher ? 'You\'re watching: choose Sit here to play.' : 'Open seats are played by AI. Click one to copy an invite.'}</p></div>
      <ol class="seatgrid">${tiles}${add}</ol></section>`;
  }
  function hostPeers(ps, ch) {
    ON.peers = ch.peers;
    // Peers who already hold a seat go first, and a seat is only reclaimed by name when its own peer is really gone,
    // so a watcher who shares a player's name can't take the seat of a player who is still here.
    const here = new Set(ch.peers.map(p => p.peer)), holds = p => ON.seats.some(x => x && x.peer === p.peer);
    ps = ps.slice().sort((a, b) => holds(b) - holds(a));
    for (const p of ps) {
      delete ON.miss[p.peer];
      if (!p.presence || p.presence.role !== 'player') continue;
      const name = peerName(p), at = ON.seats.findIndex(x => x && x.peer === p.peer);
      if (at >= 0) { if (ON.seats[at].name !== name) ON.seats[at] = { peer: p.peer, name }; continue; }
      if (ON.known[p.peer]) continue;
      ON.known[p.peer] = true;
      const back = ON.seats.findIndex(x => x && x.peer && ON.miss[x.peer] && !here.has(x.peer) && x.name === name);
      if (back >= 0) { delete ON.miss[ON.seats[back].peer]; ON.seats[back] = { peer: p.peer, name }; continue; }
      const w = p.presence.want;
      let free = Number.isInteger(w) && w >= 0 && w < nSeats() && !ON.seats[w] ? w : ON.seats.findIndex((x, k) => k < nSeats() && !x);
      if (free < 0 && S.screen === 'setup' && S.setup.n < 4) { S.setup.n++; fixSeats(); free = ON.seats.findIndex((x, k) => k < nSeats() && !x); }
      if (free >= 0) ON.seats[free] = { peer: p.peer, name };
    }
    for (const p of ch.left) if (ON.seats.some(x => x && x.peer === p.peer)) ON.miss[p.peer] = Date.now();
    render();
  }
  // A player who has been gone for 20 seconds gives their seat back to the host.
  function sweepSeats() {
    let gone = false;
    ON.seats.forEach((x, i) => { if (x && x.peer && ON.miss[x.peer] && Date.now() - ON.miss[x.peer] > 20000) { ON.seats[i] = null; delete ON.miss[x.peer]; delete ON.known[x.peer]; gone = true; } });
    if (gone) render();
  }
  function shareView() {
    const top = UI.undo[UI.undo.length - 1];
    return { screen: S.screen, setup: S.setup, run: S.run, G: S.G ? { ...S.G, ev: [] } : null, evt: S.evt, packs: S.packs,
      M: { seats: ON.seats, host: ON.me, cd: UI.cd ? Math.max(0, Math.ceil((UI.cd - Date.now()) / 1000)) : 0, undo: top && S.G && S.G.phase === 'main' ? top.pi : -1, paused: UI.paused } };
  }
  function advertise() {
    if (!isHost() || !ON.room) return;
    const n = nSeats(), seats = ON.seats.slice(0, n), st = S.setup, R = S.run;
    const mode = R ? R.mode : st.mode, enc = ENCOUNTERS.find(e => e.id === (R && R.mode === 'battle' ? R.plan[0].enc : st.enc));
    const tbl = { code: ON.code, name: ON.me, n, taken: seats.filter(Boolean).length, phase: S.screen === 'setup' ? 'setup' : 'playing',
      seats: seats.map(x => (x ? x.name : null)), hs: seats.findIndex(x => x && x.host), mode, enc: mode === 'battle' && enc ? enc.name : '', where: whereNow() };
    const j = JSON.stringify(tbl) + JSON.stringify(ON.seats);
    if (j === ON.adv) return; ON.adv = j;
    ON.room.presence({ tbl }).catch(() => {});
    try { localStorage.setItem('coop-demo-table', JSON.stringify({ code: ON.code, seats: ON.seats })); } catch (e) { /* ignore */ }
  }
  function lastTable() {
    try {
      const t = JSON.parse(localStorage.getItem('coop-demo-table') || 'null');
      if (!t || !/^[a-z0-9]{6}$/.test(t.code) || !Array.isArray(t.seats)) return null;
      const seats = [0, 1, 2, 3].map(i => { const x = t.seats[i]; return !x ? null : x.host ? { host: true, name: ON.me } : typeof x.peer === 'string' ? { peer: x.peer, name: nm(x.name) || 'Player' } : null; });
      return { code: t.code, seats };
    } catch (e) { return null; }
  }
  function tableOf(p) {
    const t = p.presence && p.presence.tbl; if (!t || typeof t !== 'object' || !/^[a-z0-9]{6}$/.test(t.code)) return null;
    const n = Math.max(1, Math.min(4, Math.floor(+t.n) || 1));
    const txt = v => (typeof v === 'string' ? v.replace(/[<>"&`]/g, '').slice(0, 60) : '');
    const seats = Array.isArray(t.seats) ? Array.from({ length: n }, (_, i) => { const x = t.seats[i]; return typeof x === 'string' && x ? nm(x) || 'Player' : null; }) : null;
    const taken = seats ? seats.filter(Boolean).length : Math.max(0, Math.min(n, Math.floor(+t.taken) || 0)), phase = t.phase === 'setup' ? 'setup' : 'playing';
    return { code: t.code, name: nm(t.name) || 'Someone', n, taken, open: n - taken, room: phase === 'setup' && n < 4, phase, seats,
      hs: Number.isInteger(t.hs) && t.hs >= 0 && t.hs < n ? t.hs : -1, mode: t.mode === 'battle' ? 'battle' : t.mode === 'run' ? 'run' : '', enc: txt(t.enc), where: txt(t.where) };
  }
  // Where a table's game has got to, in a few words, for the list of open tables.
  function whereNow() {
    const R = S.run, G = S.G;
    if (S.screen === 'setup' || !R) return 'Setting up';
    const s0 = R.plan[R.stop] || { k: 'battle' }, stop = R.mode === 'run' ? `Ascension ${R.ascension || 1}, ${stopName(s0)}` : '';
    const add = x => (stop ? `${stop}, ${x}` : cap(x));
    if (S.screen === 'battle' && G) return add(G.phase === 'mull' ? 'mulligans' : G.phase === 'won' || G.phase === 'lost' ? G.phase : `round ${G.round}`);
    if (S.screen === 'pack') return 'Opening packs';
    return stop || 'Playing';
  }
  // Invite links open the artifact's own page with the table (and seat) in its hash.
  const inviteURL = i => `${window.DT_SHARE_URL || location.origin + location.pathname}#table-${ON.code}${i >= 0 ? '-p' + (i + 1) : ''}`;
  let toastT = 0;
  function toast(html, keep) {
    const el = document.getElementById('toast'); if (!el) return;
    el.innerHTML = `<div class="tmsg">${html}</div><button type="button" class="b tx" aria-label="Close">Close</button>`;
    el.hidden = false; clearTimeout(toastT);
    if (!keep) toastT = setTimeout(() => { el.hidden = true; }, 9000);
  }
  function legacyCopy(text) {
    const back = document.activeElement, a = document.createElement('textarea');
    a.value = text; a.setAttribute('readonly', ''); a.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0';
    document.body.appendChild(a); a.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    a.remove(); if (back && back.focus) back.focus();
    return ok;
  }
  // Must run inside the click handler: the browser only lets a click write to the clipboard.
  function copyInvite(i) {
    if (!online() || !ON.code) return;
    const url = inviteURL(i), what = i >= 0 ? `seat P${i + 1}` : 'this table';
    const done = ok => {
      if (ok) toast(`<b>Invite link for ${what} copied.</b> Send it to whoever you want to play with: it opens this table${i >= 0 ? ` and seats them in P${i + 1} if it's still open` : ''}.`);
      else {
        toast(`<b>Copy this invite link for ${what}:</b> <input id="invurl" type="text" readonly value="${esc(url)}" aria-label="Invite link">`, true);
        const f = document.getElementById('invurl'); if (f) { f.focus(); f.select(); }
      }
    };
    let p = null;
    try { p = navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(url) : null; } catch (e) { p = null; }
    if (p && p.then) p.then(() => done(true), () => done(legacyCopy(url)));
    else done(legacyCopy(url));
  }
  const setHash = h => { try { if (h ? location.hash !== '#' + h : location.hash) location.hash = h; } catch (e) { /* ignore */ } };
  function setName(v) {
    ON.me = nm(v) || nm(ACC.name) || '';
    try { if (nm(v) && nm(v) !== nm(ACC.name)) localStorage.setItem(nameKey(), nm(v)); else localStorage.removeItem(nameKey()); } catch (e) { /* ignore */ }
  }

  // ---------- online: hosting, joining, leaving ----------
  function watchConn(T) {
    let t = 0;
    const off = T.onConnection(ok => { clearTimeout(t); if (ok) { if (!ON.conn) { ON.conn = true; render(); } } else t = setTimeout(() => { ON.conn = false; render(); }, 2000); });
    const offP = T.onPeers ? T.onPeers(seePings, () => {}) : () => {};
    PING.seen = {};
    ON.offConn = () => { clearTimeout(t); off(); offP(); };
  }
  function netFail(e) {
    const code = (e && e.code) || 'error';
    if (isClient()) { leaveTable(); ON.err = `Lost the table (${code}).`; render(); }
    else if (isHost()) { closeTable(true); ON.err = `The table closed (${code}). Your game is still here: reopen the table to carry on together.`; render(); }
  }
  async function hostTable(code, seats) {
    if (!ON.room || online() || ON.busy) return false;
    if (!ON.me) { ACC.open = true; render(); const f = $('#nname'); if (f) f.focus(); return false; }
    ON.busy = true; ON.err = ''; render();
    code = code || NET.rid(6);
    let T = null;
    try { T = NET.scope(ON.room, code); await T.emit('st', { hello: 1 }); }
    catch (e) {
      ON.busy = false; if (T) T.leave().catch(() => {});
      ON.err = `Couldn't open a table (${(e && e.code) || 'error'}). Try again in a moment.`;
      render(); return false;
    }
    ON.busy = false; ON.mode = 'host'; ON.T = T; ON.code = code; ON.known = {}; ON.miss = {}; ON.hostHere = true; ON.conn = true; ON.adv = '';
    ON.seats = seats || [{ host: true, name: ON.me }, null, null, null];
    for (const x of ON.seats) if (x && x.peer) ON.miss[x.peer] = Date.now();
    fixSeats();
    ON.link = NET.host(T, { name: ON.me, view: shareView, onReq: (p, c) => { runCmd(c, p); render(); }, onPeers: hostPeers, onError: netFail });
    watchConn(T);
    ON.sweep = setInterval(sweepSeats, 2000);
    setHash('table-' + code);
    render();
    return true;
  }
  async function reopenTable() {
    const t = lastTable(), s = loadSaved(); if (!t) return;
    if (s && s.screen) { S = s; UI.undo = []; UI.sel = null; UI.cd = null; }
    if (await hostTable(t.code, t.seats)) { if (S.G) { UI.pi = firstMine(S.G); changed(); } render(); schedule(300); }
  }
  async function joinTable(code, want = -1) {
    if (!ON.room || online() || ON.busy || !/^[a-z0-9]{6}$/.test(code || '')) return;
    ON.busy = true; ON.err = ''; render();
    let T = null;
    try { T = NET.scope(ON.room, code); }
    catch (e) { ON.busy = false; ON.err = `Couldn't join that table (${(e && e.code) || 'error'}).`; render(); return; }
    ON.busy = false;
    clearTimeout(timer); clearInterval(cdTimer); UI.cd = null;
    ON.local = S; ON.mode = 'client'; ON.T = T; ON.last = null; ON.code = code; ON.hostHere = false; ON.peer = null; ON.peers = []; ON.conn = true;
    S = { screen: 'wait', setup: JSON.parse(JSON.stringify(S.setup)), run: null, G: null, evt: null, packs: null, M: null };
    UI.sel = null; UI.tools = false; UI.paused = false; UI.undo = []; UI.mull = {}; UI.peek = false;
    ON.link = NET.follow(T, { name: ON.me || 'Player', want, onState, onHost: hp => { ON.hostHere = !!hp; render(); },
      onPeers: peers => { ON.peers = peers; const me = peers.find(p => p.sameTab); if (me) ON.peer = me.peer; render(); }, onError: netFail });
    watchConn(T);
    setHash('table-' + code);
    render();
  }
  function onState(st, evs) {
    if (!st || typeof st !== 'object' || !st.setup) return;
    // The follower patches its state in place, so compare with what this page last showed.
    const L = ON.last || {}, was = L.screen, wasPhase = L.phase, wasStage = L.stage;
    S = st;
    ON.last = { screen: S.screen, phase: S.G && S.G.phase, stage: S.evt && S.evt.stage };
    sendAsc();
    if (S.G && !Array.isArray(S.G.ev)) S.G.ev = [];
    changed();
    if (S.G && S.screen === 'battle' && (was !== 'battle' || (wasPhase === 'mull' && S.G.phase !== 'mull') || !S.G.players[UI.pi])) { UI.pi = firstMine(S.G); UI.focusLanes = true; UI.sel = null; if (was !== 'battle') UI.mull = {}; }
    if (S.evt && S.evt.stage === 'deck' && wasStage !== 'deck' && S.run) { const i = S.run.players.findIndex((p, k) => mySeat(k)); UI.deckPi = i >= 0 ? i : 0; }
    fixSel();
    UI.evIn = evs && evs.length ? evs : null;
    try { render(); } catch (e) { console.warn('Render failed', e); }
  }
  function endLink() {
    if (ON.link) ON.link.close(); ON.link = null;
    if (ON.offConn) ON.offConn(); ON.offConn = null;
    if (ON.T) ON.T.leave().catch(() => {}); ON.T = null;
    clearInterval(ON.sweep); ON.sweep = 0;
    ON.code = null; ON.peers = []; ON.hostHere = false; ON.conn = true;
  }
  function leaveTable() {
    if (!isClient()) return;
    endLink(); ON.mode = 'off';
    S = ON.local || { screen: 'setup', setup: S.setup, run: null, G: null, evt: null, packs: null };
    delete S.M; ON.local = null;
    UI.sel = null; UI.undo = []; UI.cd = null; UI.mull = {};
    if (S.G) { UI.pi = S.G.seats[0]; changed(); schedule(300); }
    setHash(''); render();
  }
  function closeTable(keep) {
    if (!isHost()) return;
    endLink(); ON.mode = 'off'; ON.seats = [null, null, null, null]; ON.adv = '';
    if (ON.room) ON.room.presence({ tbl: null }).catch(() => {});
    if (!keep) { try { localStorage.removeItem('coop-demo-table'); } catch (e) { /* ignore */ } setHash(''); }
    if (S.G) UI.pi = S.G.seats[0];
    render();
  }

  // ---------- online: views ----------
  function waitView() {
    return `<main class="eventpage"><section class="hero"><h1>Joining table ${esc(ON.code || '')}</h1>
      <p>${ON.hostHere ? 'Getting the game from the host…' : 'Waiting for the host. If they closed this table, leave it and pick another.'}</p></section></main>`;
  }
  // Open tables, the most joinable first: open seats, then tables still setting up.
  function tableList() {
    const score = t => (t.open ? 0 : t.room ? 1 : 2) * 2 + (t.phase === 'setup' ? 0 : 1);
    return ON.tables.slice().sort((a, b) => score(a) - score(b) || a.name.localeCompare(b.name));
  }
  const seatsWord = k => `${k} open seat${k === 1 ? '' : 's'}`;
  function tableCard(t) {
    const dis = ON.busy ? 'disabled' : '';
    const badge = t.open ? `<span class="badge on">${seatsWord(t.open)}</span>` : t.room ? '<span class="badge on">Room for more</span>' : '<span class="badge">Full</span>';
    const what = [t.phase === 'setup' ? 'Setting up' : 'Playing', t.mode === 'run' ? 'Full run' : t.mode === 'battle' ? `Single battle${t.enc ? ': ' + esc(t.enc) : ''}` : '', t.phase === 'setup' ? '' : esc(t.where)].filter(Boolean).join(' · ');
    const seats = t.seats ? `<ol class="tseats">${t.seats.map((x, i) => (x ? `<li style="--pc:${pc(i)}"><b>P${i + 1}</b> ${esc(x)}${i === t.hs ? ' <small>host</small>' : ''}</li>`
      : `<li style="--pc:${pc(i)}" class="open"><button type="button" data-a="n-join" data-v="${t.code}" data-i="${i}" ${dis}><b>P${i + 1}</b> open · join this seat</button></li>`)).join('')}</ol>`
      : `<p class="muted">${t.taken} of ${t.n} seat${t.n > 1 ? 's' : ''} taken</p>`;
    return `<li class="tcard"><div class="th"><b>${esc(t.name)}'s table</b>${badge}<span class="grow"></span><span class="muted code">${t.code}</span></div>
      <p class="muted">${what}</p>${seats}
      <div class="tgo">${btn('n-join', t.open || t.room ? 'Join' : 'Watch', `data-v="${t.code}" ${dis}`, t.open || t.room ? 'primary' : '')}</div></li>`;
  }
  // A strip at the top of the start screen, so open tables are seen before anything else.
  function tablesBanner() {
    if (ON.status === 'none' && /^#table-[a-z0-9]{6}/.test(location.hash || '')) return `<section class="tbanner" aria-label="Invite"><span class="otag">Invite</span>
      <span>You were invited to a table, but ${LOCAL ? 'online play isn\'t available in this view' : 'the game server can\'t be reached right now'}.</span><span class="grow"></span>${btn('n-see', 'Why')}</section>`;
    if (ON.status !== 'ready' || !ON.tables.length) return '';
    const list = tableList(), k = list.length, t = list[0], open = list.filter(x => x.open || x.room).length;
    const msg = k === 1 ? `<b>${esc(t.name)}'s table</b> is open · ${t.open ? seatsWord(t.open) : t.room ? 'room for more' : 'full'} · ${t.phase === 'setup' ? 'setting up' : 'playing'}`
      : `<b>${k} tables</b> are open${open ? ` · ${open} you can join` : ''}`;
    return `<section class="tbanner" aria-label="Open tables"><span class="otag">Live</span><span>${msg}</span><span class="grow"></span>
      ${k === 1 && (t.open || t.room) ? btn('n-join', 'Join', `data-v="${t.code}" ${ON.busy ? 'disabled' : ''}`, 'primary') : ''}${btn('n-see', k === 1 ? 'See the table' : 'See tables')}</section>`;
  }
  function lobbyHTML() {
    let body;
    if (ON.status === 'connecting') body = '<p class="muted">Connecting…</p>';
    else if (ON.status !== 'ready' && LOCAL) body = `<p class="muted">Online play isn't available in this view.</p><div class="row">${btn('n-retry', 'Try again')}</div>`;
    else if (ON.status !== 'ready') body = `<p class="bad">Couldn't reach the game server.</p><div class="row">${btn('n-retry', 'Try again', '', 'primary')}</div>`;
    else {
      const last = lastTable(), saved = loadSaved(), list = tableList();
      const tables = list.length ? `<ul class="tables">${list.map(tableCard).join('')}</ul>` : '<p class="muted empty">No open tables. Host one and invite your friends.</p>';
      body = `<div class="hostrow"><span class="muted">Playing as <b>${esc(ON.me)}</b></span>
        ${btn('n-host', 'Host a table', ON.busy ? 'disabled' : '', 'primary')}${last && saved && saved.screen ? btn('n-reopen', 'Reopen your last table', ON.busy ? 'disabled' : '') : ''}</div>
        ${ON.err ? `<p class="bad">${esc(ON.err)}</p>` : ''}
        <h3 tabindex="-1">Open tables${list.length ? ` <span class="badge">${list.length}</span>` : ''}</h3>${tables}`;
    }
    return `<section class="cfg lobby" id="lobby" aria-label="Play online">${body}</section>`;
  }
  async function startOnline() {
    if (ON.room) return;
    ON.status = 'connecting'; if (S.screen === 'setup' && !online()) render();
    let room = null;
    try { room = window.ROOM ? await window.ROOM.connect() : null; } catch (e) { room = null; }
    ON.room = room; ON.status = room ? 'ready' : 'none';
    if (room) {
      room.onPeers(ch => {
        const seen = new Set();
        ON.tables = ch.peers.filter(p => p.kind === 'viewer' && !p.sameTab).map(tableOf).filter(t => t && !seen.has(t.code) && seen.add(t.code));
        if (S.screen === 'setup' && !online()) render();
      }, () => { if (!online()) { ON.status = 'none'; render(); } });
      const fromHash = () => {
        const m = /^#table-([a-z0-9]{6})(?:-p([1-4]))?$/.exec(location.hash || '');
        if (m && !online()) { const last = lastTable(); if (!(last && last.code === m[1])) joinTable(m[1], m[2] ? +m[2] - 1 : -1); }
      };
      fromHash();
      if (!startOnline.hashed) { startOnline.hashed = true; window.addEventListener('hashchange', () => { if (ON.room) fromHash(); }); }
    }
    if (S.screen === 'setup') render();
  }

  // ---------- boot ----------
  const startApp = data => {
    if (data && data.S && data.S.screen) { S = data.S; if (S.G) { UI.pi = S.G.seats[0]; changed(); schedule(300); } }
    render();
  };
  if (LOCAL) ensureStart();
  startApp({});
  // Deckbuilder cards, and the cards events and packs deal, all share one size; rules text too long for its box is marked (a fade and an arrow)
  // and scrolls slowly while the card is hovered, then springs back.
  (() => {
    let pend = false;
    const mark = () => { pend = false; document.querySelectorAll('.dbgrid .card.mini .tx, .pkfront .card .tx').forEach(tx => tx.classList.toggle('more', tx.scrollHeight > tx.clientHeight + 8)); };
    new MutationObserver(() => { if (!pend) { pend = true; requestAnimationFrame(mark); } }).observe(document.getElementById('app'), { childList: true, subtree: true });
    let cur = null;
    const stop = () => { if (!cur) return; cancelAnimationFrame(cur.raf); clearTimeout(cur.t); cur.tx.scrollTop = 0; cur.tx.classList.remove('rolling'); cur = null; };
    document.addEventListener('pointerover', e => {
      const card = e.target.closest && e.target.closest('.dbgrid .card.mini, .pkfront .card'); const tx = card && card.querySelector('.tx');
      if (cur && (!tx || cur.tx !== tx)) stop();
      if (!tx || cur || tx.scrollHeight <= tx.clientHeight + 8) return;
      const d = tx.scrollHeight - tx.clientHeight, me = cur = { tx };
      tx.classList.add('rolling');
      me.t = setTimeout(() => { const t0 = performance.now(), dur = Math.max(900, d * 45);
        const step = now => { if (cur !== me) return; const p = Math.min(1, (now - t0) / dur); tx.scrollTop = d * p; if (p < 1) me.raf = requestAnimationFrame(step); };
        me.raf = requestAnimationFrame(step); }, 450);
    });
  })();
  // Like devRun, but a failure is thrown to the caller (the console) instead of shown.
  function devRunOrThrow(fn) { const G = S.G, snap = JSON.stringify(G); let err = null; act(() => { try { fn(G); } catch (e) { err = e; return false; } }); if (err) { S.G = JSON.parse(snap); changed(); render(); throw err; } }
  // The developer console (docs/dev-tools.md): window.DEV exists only for developer accounts, on the page that runs the game.
  // Handy from the browser console and from Playwright (page.evaluate) to reach any battle in one step.
  const DEVAPI = {
    get G() { return S.G; }, get S() { return S; }, E, CARDS, ENCOUNTERS, RULERS, CAMPAIGN,
    // start({ mode: 'battle' | 'run', enc, asc, rulers: [ids], n, tools, speed, mulligan }): leaves whatever is on and starts at once.
    start(o = {}) {
      const st = S.setup, rulers = (o.rulers || []).map(id => RULERS.find(r => r.id === id) || (() => { throw new Error('No ruler ' + id); })());
      st.n = Math.max(2, Math.min(4, o.n || rulers.length || st.n || 2));
      rulers.forEach((r, i) => { st.players[i] = { faction: r.fac, ruler: r.id }; });
      st.mode = o.mode === 'run' ? 'run' : 'battle';
      if (o.enc) { if (!ENCOUNTERS.some(e => e.id === o.enc)) throw new Error('No encounter ' + o.enc); st.enc = o.enc; }
      if (o.asc) st.asc = o.asc;
      if (W3 && W3.skipIntro) W3.skipIntro();
      clearTimeout(timer); UI.decks = false; UI.paused = false; UI.tools = !!o.tools; S.screen = 'setup'; S.G = null; S.run = null; S.packs = null; S.evt = null;
      newRun(); if (o.speed) DEVAPI.speed(o.speed);
      // Everyone keeps their opening hand unless { mulligan: true }.
      if (S.G && S.G.phase === 'mull' && !o.mulligan) { for (const P of S.G.players) E.mulligan(S.G, P.i, []); UI.pi = firstMine(S.G); changed(); render(); schedule(); }
      return S.G;
    },
    // Every DEVKIT operation, on the live battle, with undo: DEV.do('unit', 'e', 'e_wolf', 3) is DEVKIT.unit(G, 'e', 'e_wolf', 3).
    do(name, ...a) { const K = window.DEVKIT; if (typeof K[name] !== 'function') throw new Error('No DEVKIT operation ' + name); let r; devRunOrThrow(G => { r = K[name](G, ...a); }); return r; },
    give(id, p = UI.pi + 1, where = 'hand') { return DEVAPI.do('add', p, id, where); },
    unit(id, lane, foe, o = {}) { return DEVAPI.do('unit', foe ? 'e' : 'a', id, lane, { p: UI.pi + 1, ...o }); },
    life(n) { return DEVAPI.do('battle', { life: n }); },
    mana(n = 10) { const P = S.G.players[UI.pi]; return DEVAPI.do('player', UI.pi + 1, { max: Math.max(P.max, n), mana: Math.max(P.max, n) }); },
    reveal() { return DEVAPI.do('revealAll'); },
    clear(side = 'e') { return DEVAPI.do('clear', side); },
    apply(sc) { return DEVAPI.do('apply', sc); },
    // A new battle built from a scenario: its enc and rulers start the battle, the rest is applied to it.
    scenario(sc = {}) { DEVAPI.start({ enc: sc.enc, rulers: sc.rulers, tools: UI.tools, speed: sc.speed }); if (sc.seed) S.G.seed = sc.seed >>> 0; DEVAPI.apply(sc); return S.G; },
    ai(on = true) { UI.devAI = !!on; aiSoon(50); render(); },
    asScenario() { return devAsScenario(S.G); },
    win() { act(() => { S.G.elife = 0; E.check(S.G); }); },
    lose() { act(() => { S.G.life = 0; E.check(S.G); }); },
    floor(n) { doCmd({ k: 't-floor', v: n }); },
    speed(v) { if (SPEEDS[v] == null) throw new Error('Speeds: ' + Object.keys(SPEEDS).join(', ')); UI.speed = v; schedule(); },
    state() { return JSON.parse(JSON.stringify({ v: 1, G: S.G, run: S.run })); },
    load(o) { const g = o && (o.G || o); if (!g || !g.players || !g.c) throw new Error('Not a battle state'); S.G = g; UI.sel = null; UI.undo = []; S.screen = 'battle'; changed(); render(); save(); schedule(); },
  };
  for (const k of ['do', 'give', 'unit', 'life', 'mana', 'reveal', 'clear', 'apply', 'ai', 'asScenario', 'win', 'lose', 'floor', 'speed', 'load']) { const f = DEVAPI[k]; DEVAPI[k] = (...x) => { if (!devAll()) throw new Error('Developer accounts only, on the page that runs the game.'); if (!S.G && k !== 'floor' && k !== 'speed') throw new Error('Start a battle first: DEV.start({ enc: \'wolves\' })'); return f(...x); }; }
  { const f = DEVAPI.scenario; DEVAPI.scenario = o => { if (!devAll()) throw new Error('Developer accounts only, on the page that runs the game.'); return f(o); }; }
  { const f = DEVAPI.start; DEVAPI.start = o => { if (!devAll()) throw new Error('Developer accounts only, on the page that runs the game.'); return f(o); }; }
  Object.defineProperty(window, 'DEV', { get: () => (devOK() ? DEVAPI : undefined), configurable: true });
  window.DEMO = { get S() { return S; }, UI, ON, render, tick, ref: { cardFace, fitCards, fitText, KW, SCHOOL, ST, kwHelp, kwName, RARN, termsHTML }, view: () => (isHost() ? shareView() : S) };
  startOnline();
}
