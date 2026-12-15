"""Draws assets/molecule.svg, the still picture of anthraquinone that shows
while the 3D scene loads and stays when a browser has no WebGL.
Same geometry as assets/mol.js. Run: python3 tools/molecule_svg.py"""
import math
from pathlib import Path

RING, CO, CH = 1.40, 1.23, 1.08
D = RING * math.sqrt(3)
atoms, bonds, where, seen = [], [], {}, set()


def add(el, x, y, z=0.0):
    atoms.append([el, x, y, z])
    return len(atoms) - 1


def ring_atom(x, y):
    k = (round(x * 100), round(y * 100))
    if k not in where:
        where[k] = add('C', x, y)
    return where[k]


def bond(a, b, order=1):
    k = (min(a, b), max(a, b))
    if k not in seen:
        seen.add(k)
        bonds.append((a, b, order))


rings = []
for cx in (-D, 0, D):
    ids = []
    for k in range(6):
        t = math.pi / 6 + k * math.pi / 3
        ids.append(ring_atom(cx + RING * math.cos(t), RING * math.sin(t)))
    for k in range(6):
        bond(ids[k], ids[(k + 1) % 6])
    rings.append((cx, ids))
o_top, o_bot = add('O', 0, RING + CO), add('O', 0, -RING - CO)
bond(rings[1][1][1], o_top, 2)
bond(rings[1][1][4], o_bot, 2)
for ring, ks in ((rings[0], (1, 2, 3, 4)), (rings[2], (0, 1, 4, 5))):
    for k in ks:
        t = math.pi / 6 + k * math.pi / 3
        r = RING + CH
        bond(ring[1][k], add('H', ring[0] + r * math.cos(t), r * math.sin(t)))
# two lithium ions, bound to the oxygens
li = [add('Li', 0.7, RING + CO + 1.75, 0.6), add('Li', -0.7, -RING - CO - 1.75, -0.6)]

# turn it a little so it reads as 3D
yaw, pitch = math.radians(-24), math.radians(16)
pts = []
for el, x, y, z in atoms:
    x, z = x * math.cos(yaw) + z * math.sin(yaw), -x * math.sin(yaw) + z * math.cos(yaw)
    y, z = y * math.cos(pitch) - z * math.sin(pitch), y * math.sin(pitch) + z * math.cos(pitch)
    pts.append((x, y, z))

S, W, H = 62, 760, 620
cx0, cy0 = W / 2, H / 2
P = lambda i: (cx0 + pts[i][0] * S, cy0 - pts[i][1] * S)
RAD = {'C': .34, 'O': .38, 'H': .22, 'Li': .30}
COL = {'C': ('#7c8494', '#3a3f49'), 'O': ('#ff8a7a', '#c93626'), 'H': ('#ffffff', '#b9c0cc'), 'Li': ('#8ff0ea', '#11a39c')}

out = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">',
       '<defs>']
for el, (a, b) in COL.items():
    out.append(f'<radialGradient id="g{el}" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="{a}"/><stop offset="1" stop-color="{b}"/></radialGradient>')
out.append('<radialGradient id="glow"><stop offset="0" stop-color="#3fd0c9" stop-opacity=".45"/><stop offset="1" stop-color="#3fd0c9" stop-opacity="0"/></radialGradient>')
out.append('</defs>')
out.append('<g stroke-linecap="round">')
for a, b, order in sorted(bonds, key=lambda t: (pts[t[0]][2] + pts[t[1]][2])):
    (x1, y1), (x2, y2) = P(a), P(b)
    dx, dy = x2 - x1, y2 - y1
    n = math.hypot(dx, dy) or 1
    ox, oy = -dy / n * 4.2, dx / n * 4.2
    offs = [(0, 0)] if order == 1 else [(ox, oy), (-ox, -oy)]
    w = 6.4 if order == 1 else 4.4
    for sx, sy in offs:
        mx, my = (x1 + x2) / 2, (y1 + y2) / 2
        out.append(f'<path d="M{x1+sx:.1f} {y1+sy:.1f}L{mx+sx:.1f} {my+sy:.1f}" stroke="{COL[atoms[a][0]][1]}" stroke-width="{w}"/>')
        out.append(f'<path d="M{mx+sx:.1f} {my+sy:.1f}L{x2+sx:.1f} {y2+sy:.1f}" stroke="{COL[atoms[b][0]][1]}" stroke-width="{w}"/>')
for i in li:
    x, y = P(i)
    out.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="46" fill="url(#glow)"/>')
    j = o_top if i == li[0] else o_bot
    (ax, ay) = P(j)
    out.append(f'<path d="M{ax:.1f} {ay:.1f}L{x:.1f} {y:.1f}" stroke="#3fd0c9" stroke-width="1.6" stroke-dasharray="3 5" opacity=".7"/>')
out.append('</g>')
for i in sorted(range(len(atoms)), key=lambda i: pts[i][2]):
    el = atoms[i][0]
    x, y = P(i)
    out.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{RAD[el]*S:.1f}" fill="url(#g{el})"/>')
out.append('</svg>')
Path(__file__).resolve().parent.parent.joinpath('assets', 'molecule.svg').write_text('\n'.join(out) + '\n')
print('atoms', len(atoms), 'bonds', len(bonds))
