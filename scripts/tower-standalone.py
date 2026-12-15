#!/usr/bin/env python3
"""Make a single-file copy of the tower viewer (public/tower.html), for sharing as a page of its own.

The model lives in public/3d/tower.js and the viewer in public/tower.html, which loads it with the game's
own three.js. This copy instead inlines the model and loads three.js r128 from cdnjs, so it works anywhere.

    python3 scripts/tower-standalone.py [out]     # default: mockups/tower/index.html
"""
import re, sys, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
page = (root / 'public/tower.html').read_text()
model = (root / 'public/3d/tower.js').read_text().replace('export function buildTower', 'function buildTower', 1)
block = re.compile(r'<script type="module">\n// MODEL:BEGIN.*?// MODEL:END\n', re.S)
assert block.search(page), 'model markers missing from public/tower.html'
page = block.sub(lambda m: '<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>\n<script>\n{\n' + model + '\n', page, count=1)
page = page.replace('\n</script>\n</body>', '\n}\n</script>\n</body>', 1)
out = root / (sys.argv[1] if len(sys.argv) > 1 else 'mockups/tower/index.html')
out.write_text(page)
print('wrote', out.relative_to(root) if out.is_relative_to(root) else out)
