# Builds cardlook.html from raw/ shots: every place a card is drawn, each example with an ID to refer to.
import re, glob, os, html
from PIL import Image
R='raw'; O='img'
names={}
for f in glob.glob('../../public/fac/*.js')+['../../public/foes.js','../../public/cards.js']:
    t=open(f).read()
    for m in re.finditer(r"id: '([a-z0-9_]+)'[^\n]*?name: '((?:[^'\\]|\\.)*)'", t): names.setdefault(m.group(1), m.group(2).replace("\\'","'"))
    for m in re.finditer(r"[A-Z]\('([a-z0-9_]+)', '[A-Z]', -?\d+, '((?:[^'\\]|\\.)*)'", t): names.setdefault(m.group(1), m.group(2).replace("\\'","'"))
FN={'D':'Drakengarde','A':'Archaviosa','I':'Idavale','L':'Lómen','W':'The West Reaches'}
STATE={'D':['plain','damaged','buffed +2/+1','shielded'],'A':['damaged','buffed +2/+1','shielded'],'I':['plain','damaged','shielded'],'L':['plain','damaged','buffed +2/+1','shielded'],'W':['plain','damaged','buffed +2/+1','shielded']}
def save(src, name, crop=None, w=1600):
    im=Image.open(src).convert('RGB')
    if crop: im=im.crop(crop)
    if im.width>w: im=im.resize((w,int(im.height*w/im.width)), Image.LANCZOS)
    p=os.path.join(O,name+'.jpg'); im.save(p, quality=88); return p
secs=[]
def sec(title, intro, items, cols=1): secs.append((title,intro,items,cols))
F='DAILW'
# Hand
sec('Hand','Your hand at the bottom of the battle screen (P2\'s view, so every faction can be shown). Cards fan and overlap; the hovered one rises.',
    [(f'H{i+1}',f'Hand: {FN[f]}',save(f'{R}/{f}_hand.png',f'H{i+1}',w=1400)) for i,f in enumerate(F)])
sec('Hand: closer looks','Hold Alt over a card for the zoom (left); hovering a card in hand shows only its keyword help, since the card is already on screen (right).',
    [(f'H{6+i}',f'Alt zoom: {FN[f]}',save(f'{R}/{f}_zoom.png',f'H{6+i}',w=600)) for i,f in enumerate('DLW')]+[(f'H9','Hover on a hand card: keyword help',save(f'{R}/A_tip_hand.png','H9',w=600))],cols=4)
# Board in context
sec('Board in play','Ally units of each faction in the near lanes (one plain, one damaged, one buffed, one shielded where there was room), enemy units across from them (plain, damaged, weakened, stunned). Rectangles are ally cards, wedges are enemy cards.',
    [(f'B{i+1}',f'Board: {FN[f]} allies','') if False else (f'B{i+1}',f'Board: {FN[f]} allies vs. enemies',save(f'{R}/{f}_board.png',f'B{i+1}',crop=(240,240,2640,1300),w=1500)) for i,f in enumerate(F)],cols=2)
# Flat faces
def texsheet(kind, label, pre, dedupe):
    items=[]; seen=set(); n=0
    for f in F:
        for t in sorted(glob.glob(f'{R}/{f}_tex_{kind}_*.png')):
            cid=t.split(f'_tex_{kind}_')[1][:-4]
            if dedupe and cid in seen: continue
            seen.add(cid); n+=1
            items.append((f'{pre}{n}', names.get(cid,cid)+('' if dedupe else f' ({FN[f]})'), save(t,f'{pre}{n}',w=300)))
    return items
sec('Ally unit faces on the board, flat','The textures drawn onto ally units on the 3D board, straight from the game, before perspective. Stat diamonds show damage (red number) and buffs (green); the small square at the bottom marks a unit that can still act.',texsheet('ally','Ally','A',False),cols=6)
sec('Enemy unit faces on the board, flat','Enemy units are wedges (narrow toward the centre of the table). Up to two keywords show under the name.',texsheet('enemy','Enemy','E',True),cols=6)
sec('Incoming enemy cards, flat','An enemy card that will enter this round: dashed outline, greyed picture, keyword plates, then "...", the INCOMING plate with Fast or Slow, and hollow stats.',texsheet('incoming','Incoming','N',True),cols=6)
sec('Incoming cards and intents in play','The whole battle screen as round 1 or 2 opens: intent banners across the top, incoming cards on the board.',
    [(f'N{10+i}',f'Battle screen: {FN[f]} game',save(f'{R}/{f}_start.png',f'N{10+i}',w=1500)) for i,f in enumerate('DAW')],cols=2)
sec('Hover cards on the board','Hovering a unit or an intent shows the full card with its keyword help.',
    [(f'T{i+1}',l,save(f'{R}/{f}_tip_{k}.png',f'T{i+1}',w=600)) for i,(f,k,l) in enumerate([('D','ally','Hover: ally unit (Drakengarde)'),('L','ally','Hover: ally unit (Lómen)'),('D','enemy','Hover: enemy unit'),('W','enemy','Hover: enemy unit (wolf)'),('A','intent','Hover: intent banner'),('W','intent','Hover: intent banner (incoming wolf)')])],cols=6)
sec('Deck builder','After an event each player can change their deck. Every card is one size; long text fades with an arrow and scrolls on hover.',
    [('D1','Deck editor: whole screen',save(f'{R}/ev_deck.png','D1',w=1500)),('D2','Card pool: your faction',save(f'{R}/ev_deck_pool.png','D2',w=1300)),('D3','Card pool: Drakengarde filter',save(f'{R}/ev_deck_pool_D.png','D3',w=1300)),('D4','Card pool: The West Reaches filter',save(f'{R}/ev_deck_pool_W.png','D4',w=1300))],cols=2)
sec('Rewards','Cards offered and gained at events.',
    [('R1','Train: pick one of the offered cards',save(f'{R}/ev_offer_crop.png','R1',w=1000)),('R2','Cards gained: dealt face down, then flipped',save(f'{R}/ev_gained_crop.png','R2',w=1300))])
# HTML
css='''@page{size:A4 landscape;margin:12mm}body{font-family:DejaVu Sans,Arial,sans-serif;color:#222;font-size:10.5pt}
h1{font-size:24pt;margin:0 0 6pt}h2{font-size:16pt;margin:0 0 4pt;border-bottom:2px solid #c9a24e;padding-bottom:3pt}
.sec{page-break-before:always}.intro{color:#555;margin:0 0 8pt}
.grid{display:grid;gap:8pt 10pt}.it{break-inside:avoid;margin-bottom:6pt}
.it img{width:100%;display:block;border:1px solid #bbb;background:#111}.lab{font-size:9.5pt;margin-top:2pt}.lab b{background:#c9a24e;color:#000;padding:0 4pt;margin-right:4pt;border-radius:2pt}
.one .it img{max-height:150mm;object-fit:contain}'''
h=[f'<!doctype html><meta charset="utf-8"><style>{css}</style>']
h.append('''<h1>The Dragon Tower: how cards look, everywhere</h1><p class="intro">Every place a card is drawn, with real screenshots from the game as it is on main today (1440×900 window, Models: Fine, Scenery: Chunky).
Each example has an ID (H1, B2, E5...) so suggestions can point at it: "E3: keywords too small", "all ally board faces: show the faction colour more", and so on.</p>
<ul><li><b>H</b>: the hand, Alt zoom, hover help</li><li><b>B</b>: the board in play</li><li><b>A</b>: ally unit faces as drawn on the 3D board (flat)</li><li><b>E</b>: enemy unit faces (flat)</li>
<li><b>N</b>: incoming enemy cards (flat, and on screen)</li><li><b>T</b>: hover cards over units and intents</li><li><b>D</b>: the deck builder</li><li><b>R</b>: rewards (event card offer, cards gained)</li></ul>
<p class="intro">Ally cards are rectangles framed in their faction's colour; enemy cards are red wedges. In the DOM (hand, hover, deck builder) cards are HTML; on the board they are pictures drawn onto 3D cards.</p>''')
for t,intro,items,cols in secs:
    h.append(f'<div class="sec"><h2>{html.escape(t)}</h2><p class="intro">{html.escape(intro)}</p><div class="grid {"one" if cols==1 else ""}" style="grid-template-columns:repeat({cols},1fr)">')
    for i,l,p in items: h.append(f'<div class="it"><img src="{os.path.abspath(p)}"><div class="lab"><b>{i}</b>{html.escape(l)}</div></div>')
    h.append('</div></div>')
open('cardlook.html','w').write('\n'.join(h)); print('items',sum(len(s[2]) for s in secs))
