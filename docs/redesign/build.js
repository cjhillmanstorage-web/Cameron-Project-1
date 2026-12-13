// Builds docs/faction-redesign.md from the faction data files in this folder.
// Line formats (fields separated by |):
//   FAC|name|blurb|mechanics
//   RULER|name|title|passive|deck rule        SIG|cost|name|school|copies|text   (follows its ruler)
//   <rarity C/U/R>|cost|<U unit, S spell, E enchant, D edict>|name|tribe or school|Atk/Def|text
//   T|name|tribe|stats|text                    (tokens)
const fs = require('fs'), path = require('path');
const DIR = __dirname, OUT = path.join(DIR, '..', 'faction-redesign.md');
const ORDER = ['D', 'A', 'I', 'L', 'W'];
const TY = { U: 'Unit', S: 'Spell', E: 'Enchant', D: 'Edict' }, RN = { R: 'Rares', U: 'Uncommons', C: 'Commons' };
const cell = s => String(s || '').replace(/\|/g, '/');
let md = fs.readFileSync(path.join(DIR, 'intro.md'), 'utf8') + '\n';
const totals = [];
for (const f of ORDER) {
  const lines = fs.readFileSync(path.join(DIR, f + '.txt'), 'utf8').split('\n').filter(l => l.trim() && !l.startsWith('#')).map(l => l.split('|'));
  const fac = lines.find(l => l[0] === 'FAC'); const cards = lines.filter(l => ['C', 'U', 'R'].includes(l[0]));
  const n = r => cards.filter(c => c[0] === r).length, units = cards.filter(c => c[2] === 'U').length;
  totals.push([fac[1], n('R'), n('U'), n('C'), cards.length, units]);
  md += `\n---\n\n## ${fac[1]}\n\n${fac[2]}\n\n**Mechanics:** ${fac[3]}\n\n**Card count:** ${n('R')} rares, ${n('U')} uncommons, ${n('C')} commons (${cards.length} cards, ${units} units), plus 3 rulers and 3 signature spells.\n\n### Rulers\n\n`;
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i]; if (l[0] !== 'RULER') continue; const s = lines[i + 1];
    md += `#### ${l[1]}, *${l[2]}*\n\n- **Passive:** ${l[3]}\n- **Deck rule:** ${l[4]}\n- **Signature spell: ${s[2]}** (${s[1]} mana, ${s[3]}; ${s[4]}): ${s[5]}\n\n`;
  }
  for (const r of ['R', 'U', 'C']) {
    const list = cards.filter(c => c[0] === r).sort((a, b) => 'USED'.indexOf(a[2]) - 'USED'.indexOf(b[2]) || +a[1] - +b[1] || a[3].localeCompare(b[3]));
    md += `### ${RN[r]} (${list.length})\n\n| Cost | Name | Type | Stats | Text |\n|---|---|---|---|---|\n`;
    for (const c of list) md += `| ${c[1]} | **${cell(c[3])}** | ${TY[c[2]]}${c[4] ? ' · ' + cell(c[4]) : ''} | ${c[5] || ''} | ${cell(c.slice(6).join('/'))} |\n`;
    md += '\n';
  }
  const toks = lines.filter(l => l[0] === 'T');
  if (toks.length) { md += `### Tokens and transformed forms\n\n| Name | Tribe | Stats | Text |\n|---|---|---|---|\n`; for (const t of toks) md += `| ${cell(t[1])} | ${t[2]} | ${t[3]} | ${cell(t[4])} |\n`; md += '\n'; }
}
md += `\n---\n\n## Totals\n\n| Faction | Rares | Uncommons | Commons | Cards | Units |\n|---|---|---|---|---|---|\n` + totals.map(t => `| ${t.join(' | ')} |`).join('\n');
const sum = i => totals.reduce((a, t) => a + t[i], 0);
md += `\n| **All** | **${sum(1)}** | **${sum(2)}** | **${sum(3)}** | **${sum(4)}** | **${sum(5)}** |\n\nPlus 15 rulers and 15 signature spells.\n`;
fs.writeFileSync(OUT, md);
console.log(totals.map(t => t.join(' ')).join('\n'));
