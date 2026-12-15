#!/usr/bin/env python3
"""Pixel-diff audit: crop both panels from a real screenshot, diff them, and
check that differing pixels cluster at the declared difference spots.
Usage: pixel-diff.py <screenshot.jpg> <scene-index>  (needs Pillow)"""
import json, subprocess, sys
from PIL import Image

shot, scene_index = sys.argv[1], int(sys.argv[2])
img = Image.open(shot).convert('RGB')
left = img.crop((36, 112, 596, 572))
right = img.crop((684, 112, 1244, 572))
assert left.size == right.size == (560, 460), left.size
declared = json.loads(subprocess.check_output(
    ['node', '-e',
     f"import('./game/src/scenes.js').then(m=>console.log(JSON.stringify(m.ALL_SCENES[{scene_index}].differences)))"],
    text=True))
lp, rp = left.load(), right.load()
diff = [(x, y) for y in range(460) for x in range(560)
        if sum(abs(a - b) for a, b in zip(lp[x, y], rp[x, y])) > 90]
print(f'differing pixels: {len(diff)} of {560 * 460} ({len(diff) / (560 * 460):.1%})')
for d in declared:
    near = sum(1 for x, y in diff if abs(x - d['x']) <= d['r'] + 14 and abs(y - d['y']) <= d['r'] + 14)
    print(f"  #{d['index']} {d['type']:8s} at ({d['x']},{d['y']}) r={d['r']}: {near} differing px nearby")
    assert near > 40, f"declared spot {d['index']} shows no pixel difference"
stray = [(x, y) for x, y in diff
         if all(abs(x - d['x']) > d['r'] + 22 or abs(y - d['y']) > d['r'] + 22 for d in declared)]
print(f'stray differing pixels away from every declared spot: {len(stray)}')
assert len(stray) < len(diff) * 0.08, 'too many unexplained pixel differences'
print('PIXEL-DIFF PASS: panels differ at the declared spots and (almost) nowhere else.')
