# Khaali Ghar ka Chor, toon set (owner, 2026-12-17: "240 par bana kar dikhao... characters purane bs environment naya
# rahega"). The SAME film as khaali-ghar-ka-chor (same voice, same 2D people, same camera), but the three.js world of
# src/three-d/library/KhaaliGhar3D.tsx is rebuilt here as a rich toon set in Blender Cycles (the look of the toon sample
# samples/toon-mahal: hand-made materials drawn with numpy, real moonlight, haze, light shafts, soft bevels, AgX grade).
# It stays a POOR, EMPTY house (the story): the richness is in the craft (mud plaster, reed weave, thatch, palms), not
# in things. Nothing depicts Allah, angels or a Prophet; no 3D people (Malik bin Dinar and the thief are the old 2D puppets).
#
# Camera: blender/anim/khaali-ghar-ka-chor-toon.cams.json (made by the .cams.ts next to this file, in blender-anim.yml):
# for every NOMINAL frame the exact three.js camera (pos, look-at, vertical fov), the set state (mat corner, matka lid,
# basin ripple, dawn) and the puppet spots, so Puppets3D lands on these plates unchanged. Three.js (x, y up, z) is
# Blender (x, -z, y). Invisible proxies at the puppet spots cast real moon shadows.
#
#   blender -b -P blender/anim/khaali-ghar-ka-chor-toon.py -- --out DIR --w 240 --samples 24 --frames 1-1490
#   --frames L:1,31,thumb   (a list; "thumb" = the cover plate at --thumbw px)   --anchors FILE (writes an empty anchors file)
import json
import math
import os
import random
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

FRAMES = 1490
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, os.path.join(ROOT, "samples", "toon-mahal"))
from common import hexc, link, mat_img, mat_simple, new_obj  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []


def arg(n, d):
    return type(d)(argv[argv.index(n) + 1]) if n in argv else d


if "--anchors" in argv:  # blender-anim.yml pack step: this film's puppets follow the camera JSON, not anchors
    p = arg("--anchors", "anchors.json")
    os.makedirs(os.path.dirname(os.path.abspath(p)), exist_ok=True)
    with open(p, "w") as fh:
        json.dump({"frames": {}, "note": "khaali-ghar-ka-chor-toon uses Puppets3D on the three.js camera"}, fh)
    print("ANCHORS skipped (camera-matched film)")
    sys.exit(0)

OUT = arg("--out", "out/khaali-ghar-toon")
W = arg("--w", 240)
TW = arg("--thumbw", 1080)
SAMPLES = arg("--samples", 24)
EXPO = arg("--expo", 0.55)
CHEAP = arg("--cheap", 0)
SPEC = arg("--frames", "1-%d" % FRAMES)
if SPEC.startswith("L:"):
    todo = [x.strip() for x in SPEC[2:].split(",") if x.strip()]
else:
    a, b = (int(x) for x in SPEC.split("-"))
    todo = [str(n) for n in range(a, b + 1)]
    if a == 1:
        todo.append("thumb")
CAMS = json.load(open(arg("--cams", os.path.join(HERE, "khaali-ghar-ka-chor-toon.cams.json"))))
random.seed(11)
R = math.radians

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.fps = 30


def V(x, y, z):
    """three.js point -> Blender."""
    return Vector((x, -z, y))


def VV(p):
    return V(p[0], p[1], p[2])


COLL = {}


def coll(name):
    if name not in COLL:
        c = bpy.data.collections.new(name)
        sc.collection.children.link(c)
        COLL[name] = c
    return COLL[name]


CUR = ["ghar"]


def put(o, name=None):
    c = coll(name or CUR[0])
    for u in list(o.users_collection):
        u.objects.unlink(o)
    c.objects.link(o)
    return o


# ------------------------------------------------------------------ numpy patterns (tileable)
def vnoise(n, cells, seed):
    rng = np.random.default_rng(seed)
    g = rng.random((cells, cells)).astype(np.float32)
    x = np.arange(n, dtype=np.float32) / n * cells
    i0 = np.floor(x).astype(int)
    f = x - i0
    f = f * f * (3 - 2 * f)
    i1 = (i0 + 1) % cells
    a, b, c, d = g[np.ix_(i0, i0)], g[np.ix_(i0, i1)], g[np.ix_(i1, i0)], g[np.ix_(i1, i1)]
    fx, fy = f[None, :], f[:, None]
    return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy


def fbm(n, seed, octs=((3, 0.45), (7, 0.25), (16, 0.17), (40, 0.13))):
    s = sum(w * vnoise(n, c, seed + i * 17) for i, (c, w) in enumerate(octs))
    return (s - s.min()) / (s.max() - s.min() + 1e-6)


def hx(h):
    h = h.lstrip("#")
    return np.array([int(h[i : i + 2], 16) / 255 for i in (0, 2, 4)], np.float32)


def lerpc(a, b, t):
    return a[None, None, :] * (1 - t[..., None]) + b[None, None, :] * t[..., None]


def strokes(img, hgt, n, count, seed, color, length=(6, 14), width=1, h=0.6, alpha=0.8, curl=0.0):
    rng = np.random.default_rng(seed)
    col = hx(color)
    for _ in range(count):
        x, y = rng.random() * n, rng.random() * n
        a = rng.random() * math.pi
        L = rng.uniform(*length)
        for k in range(int(L)):
            a += curl * (rng.random() - 0.5)
            xi, yi = int(x + math.cos(a) * k) % n, int(y + math.sin(a) * k) % n
            for wdt in range(width):
                yy = (yi + wdt) % n
                img[yy, xi] = img[yy, xi] * (1 - alpha) + col * alpha
                hgt[yy, xi] = max(hgt[yy, xi], h)


def plaster(n=512, dark="#8f6b48", light="#d9b88a", straw="#f0d898", seed=1, cracks=10):
    v = fbm(n, seed)
    img = lerpc(hx(dark), hx(light), v ** 0.9)
    hgt = v * 0.55
    # hand-smeared swirls: a second, sharper noise band
    sw = np.abs(np.sin(fbm(n, seed + 5, ((5, 0.6), (11, 0.4))) * 18.0))
    img *= (0.94 + 0.08 * sw)[..., None]
    hgt += sw * 0.12
    strokes(img, hgt, n, 900, seed + 2, straw, (4, 11), 1, 0.9, 0.7)
    strokes(img, hgt, n, cracks, seed + 3, "#4a3322", (30, 70), 1, 0.0, 0.85, curl=0.9)
    return np.clip(img, 0, 1), np.clip(hgt, 0, 1)


def earth(n=512, dark="#5e4c38", light="#a89070", seed=7):
    v = fbm(n, seed)
    img = lerpc(hx(dark), hx(light), v)
    hgt = v * 0.4
    rng = np.random.default_rng(seed)
    yy, xx = np.mgrid[0:n, 0:n]
    for _ in range(260):  # pebbles
        cx, cy, r = rng.random() * n, rng.random() * n, rng.uniform(1.5, 4.5)
        dx = (xx - cx + n / 2) % n - n / 2
        dy = (yy - cy + n / 2) % n - n / 2
        m = dx * dx + dy * dy < r * r
        img[m] = img[m] * 0.35 + hx(["#bcae96", "#7a6a56", "#d8c8a8"][rng.integers(3)]) * 0.65
        hgt[m] = 0.9
    strokes(img, hgt, n, 60, seed + 1, "#3e3024", (25, 60), 1, 0.2, 0.25, curl=0.15)  # broom arcs
    return np.clip(img, 0, 1), np.clip(hgt, 0, 1)


def weave(n=512, reps=16, c1="#d8b26a", c2="#a37a3c", edge="#5a3c1c", seed=3):
    """Chatai: reed strips over-under (2/2 twill)."""
    rng = np.random.default_rng(seed)
    u = (np.arange(n) + 0.5) / n * reps
    U, Vv = np.meshgrid(u, u)
    iu, iv = np.floor(U).astype(int), np.floor(Vv).astype(int)
    fu, fv = U - iu, Vv - iv
    over = ((iu + iv) // 2) % 2 == 0
    tint = rng.uniform(0.82, 1.12, reps + 1).astype(np.float32)
    t = np.where(over, tint[iv % reps], tint[iu % reps])
    base = np.where(over[..., None], hx(c1)[None, None, :], hx(c2)[None, None, :]) * t[..., None]
    across = np.where(over, fv, fu)
    along = np.where(over, fu, fv)
    shade = 0.75 + 0.35 * np.sin(across * math.pi)
    fib = 0.95 + 0.05 * np.sin(along * 40 + across * 3)
    img = base * (shade * fib)[..., None]
    edge_m = (across < 0.07) | (across > 0.93)
    img[edge_m] = img[edge_m] * 0.4 + hx(edge) * 0.6
    hgt = np.sin(across * math.pi) * 0.8 + over * 0.2
    return np.clip(img, 0, 1), np.clip(hgt, 0, 1)


def thatch(n=512, seed=5):
    rng = np.random.default_rng(seed)
    img = np.zeros((n, n, 3), np.float32)
    hgt = np.zeros((n, n), np.float32)
    cols = [hx("#c8a868"), hx("#9a7a44"), hx("#e0c888"), hx("#7a5c30")]
    x = 0
    while x < n:
        w = int(rng.integers(3, 7))
        c = cols[rng.integers(4)] * rng.uniform(0.85, 1.1)
        prof = np.sin(np.linspace(0, math.pi, w))
        for k in range(w):
            if x + k < n:
                img[:, x + k] = c * (0.6 + 0.4 * prof[k])
                hgt[:, x + k] = prof[k]
        x += w
    img *= (0.9 + 0.2 * vnoise(n, 24, seed + 1))[..., None]
    for y0 in range(0, n, n // 4):  # binding cords
        img[y0 : y0 + 6] = hx("#4a3018") * (0.8 + 0.4 * vnoise(n, 32, seed + 2)[y0 : y0 + 6, :, None])
        hgt[y0 : y0 + 6] = 1.0
    return np.clip(img, 0, 1), hgt


def trunk(n=256, seed=9):
    """Date palm trunk: staggered old leaf bases."""
    u = (np.arange(n) + 0.5) / n
    U, Vv = np.meshgrid(u * 6, u * 10)
    row = np.floor(Vv).astype(int)
    fu = (U + 0.5 * (row % 2)) % 1
    fv = Vv % 1
    d = np.abs(fu - 0.5) * 2 + (1 - fv) * 0.9
    scale = np.clip(1 - d, 0, 1)
    img = lerpc(hx("#3e2c1c"), hx("#9a7652"), np.clip(scale * 1.4, 0, 1))
    img *= (0.85 + 0.25 * vnoise(n, 16, seed))[..., None]
    return np.clip(img, 0, 1), scale


def burlap(n=256, base="#8a7448", seed=4):
    u = (np.arange(n) + 0.5) / n * 48
    U, Vv = np.meshgrid(u, u)
    s = 0.5 + 0.25 * np.sin(U * 2 * math.pi) + 0.25 * np.sin(Vv * 2 * math.pi)
    v = fbm(n, seed)
    img = hx(base)[None, None, :] * (0.7 + 0.45 * s * (0.7 + 0.6 * v))[..., None]
    return np.clip(img, 0, 1), s


def cloth_border(n=512, base="#2f4a3a", line="#b89a5a", dot="#8a3a2a", seed=6, reps=1):
    u = (np.arange(n) + 0.5) / n
    U, Vv = np.meshgrid(u, u)
    v = fbm(n, seed)
    img = hx(base)[None, None, :] * (0.75 + 0.4 * v)[..., None]
    e = np.minimum(np.minimum(U, 1 - U), np.minimum(Vv, 1 - Vv))
    for a, b, c in ((0.04, 0.06, line), (0.09, 0.105, line), (0.12, 0.13, dot)):
        m = (e > a) & (e < b)
        img[m] = hx(c) * (0.8 + 0.3 * v[m])[..., None]
    wear = vnoise(n, 9, seed + 3) > 0.72  # worn patches
    img[wear] = img[wear] * 0.75 + hx("#6a6a52") * 0.25
    return np.clip(img, 0, 1), v * 0.4


def bricks(n=512, seed=12):
    """Mud bricks with plaster patches (masjid walls)."""
    rng = np.random.default_rng(seed)
    u = (np.arange(n) + 0.5) / n
    U, Vv = np.meshgrid(u * 6, u * 12)
    row = np.floor(Vv).astype(int)
    fu = (U + 0.5 * (row % 2)) % 1
    fv = Vv % 1
    mortar = (fu < 0.05) | (fv < 0.1)
    bid = (np.floor(U + 0.5 * (row % 2)).astype(int) * 31 + row * 17) % 97
    tint = rng.uniform(0.82, 1.1, 97).astype(np.float32)[bid]
    img = hx("#c49a6c")[None, None, :] * tint[..., None]
    img[mortar] = hx("#e2cdb0")
    v = fbm(n, seed + 1)
    pl = v > 0.36  # plaster patches over the bricks
    img[pl] = img[pl] * 0.2 + (hx("#efe2cc")[None, :] * (0.9 + 0.15 * v[pl][:, None])) * 0.8
    hgt = np.where(mortar, 0.0, 0.7) * (~pl) + pl * 0.9
    img *= (0.92 + 0.12 * vnoise(n, 50, seed + 2))[..., None]
    return np.clip(img, 0, 1), hgt.astype(np.float32)


def carved_band(n=512, reps=4):
    """Carved plaster band round the mihrab: simple interlaced 8-point stars, plaster on plaster (no colour show)."""
    u = (np.arange(n) + 0.5) / n * reps
    U, Vv = np.meshgrid(u, u)
    x, y = U % 1 - 0.5, Vv % 1 - 0.5
    ax, ay = np.abs(x), np.abs(y)
    st = np.minimum(np.maximum(ax, ay), (ax + ay) / 2 ** 0.5)
    ln = (np.abs(st - 0.3) < 0.04) | (np.hypot(x, y) < 0.07)
    img = np.empty((n, n, 3), np.float32)
    img[:] = hx("#e8d8bc")
    img[ln] = hx("#f8eedc")
    img[~ln & (st < 0.3)] = hx("#cdb894")
    hgt = ln.astype(np.float32)
    return img, hgt


# ------------------------------------------------------------------ materials
def band_mat(m, z_top, dark_mul=0.62, tint="#6a4a30"):
    """Darker mud-wash band below z_top (world height) on a pattern material."""
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    src = b.inputs["Base Color"].links[0].from_socket
    geo = nt.nodes.new("ShaderNodeNewGeometry")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(geo.outputs["Position"], sep.inputs[0])
    mr = nt.nodes.new("ShaderNodeMapRange")
    mr.inputs["From Min"].default_value = z_top - 0.04
    mr.inputs["From Max"].default_value = z_top + 0.04
    mr.inputs["To Min"].default_value = 1.0
    mr.inputs["To Max"].default_value = 0.0
    nt.links.new(sep.outputs["Z"], mr.inputs["Value"])
    mx = nt.nodes.new("ShaderNodeMixRGB")
    mx.blend_type = "MULTIPLY"
    c = hexc(tint)
    k = max(c[:3]) + 1e-6
    mx.inputs["Color2"].default_value = [dark_mul * (0.75 + 0.25 * c[i] / k) for i in range(3)] + [1]
    nt.links.new(mr.outputs[0], mx.inputs["Fac"])
    nt.links.new(src, mx.inputs["Color1"])
    nt.links.new(mx.outputs[0], b.inputs["Base Color"])
    return m


def clay_mat(name, base, band=None, band_z=(0.0, 0.0), rough=0.7):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    b.inputs["Roughness"].default_value = rough
    tc = nt.nodes.new("ShaderNodeTexCoord")
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = 9.0
    nz.inputs["Detail"].default_value = 6.0
    nt.links.new(tc.outputs["Object"], nz.inputs["Vector"])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    c = hexc(base)
    ramp.color_ramp.elements[0].color = [c[0] * 0.72, c[1] * 0.7, c[2] * 0.68, 1]
    ramp.color_ramp.elements[1].color = [min(1, c[0] * 1.18), min(1, c[1] * 1.15), min(1, c[2] * 1.12), 1]
    nt.links.new(nz.outputs["Fac"], ramp.inputs[0])
    col = ramp.outputs[0]
    if band:
        sep = nt.nodes.new("ShaderNodeSeparateXYZ")
        nt.links.new(tc.outputs["Object"], sep.inputs[0])
        lo = nt.nodes.new("ShaderNodeMath")
        lo.operation = "GREATER_THAN"
        lo.inputs[1].default_value = band_z[0]
        hi = nt.nodes.new("ShaderNodeMath")
        hi.operation = "LESS_THAN"
        hi.inputs[1].default_value = band_z[1]
        nt.links.new(sep.outputs["Z"], lo.inputs[0])
        nt.links.new(sep.outputs["Z"], hi.inputs[0])
        mul = nt.nodes.new("ShaderNodeMath")
        mul.operation = "MULTIPLY"
        nt.links.new(lo.outputs[0], mul.inputs[0])
        nt.links.new(hi.outputs[0], mul.inputs[1])
        # a painted zig-zag inside the band
        wave = nt.nodes.new("ShaderNodeTexWave")
        wave.wave_profile = "TRI"
        wave.inputs["Scale"].default_value = 3.0
        wave.inputs["Distortion"].default_value = 0.0
        nt.links.new(tc.outputs["Object"], wave.inputs["Vector"])
        mx = nt.nodes.new("ShaderNodeMixRGB")
        bc = hexc(band)
        mx.inputs["Color2"].default_value = bc
        nt.links.new(mul.outputs[0], mx.inputs["Fac"])
        nt.links.new(col, mx.inputs["Color1"])
        col = mx.outputs[0]
    nt.links.new(col, b.inputs["Base Color"])
    bp = nt.nodes.new("ShaderNodeBump")
    bp.inputs["Strength"].default_value = 0.25
    nt.links.new(nz.outputs["Fac"], bp.inputs["Height"])
    nt.links.new(bp.outputs["Normal"], b.inputs["Normal"])
    return m


M = {
    "wall": band_mat(mat_img("wall", plaster(seed=1), scale=(0.9, 0.9, 0.9), rough=0.92, bump=0.35), 0.5),
    "wall_in": band_mat(mat_img("wall_in", plaster(dark="#7a5a3c", light="#c8a47a", seed=2, cracks=14), scale=(0.9, 0.9, 0.9), rough=0.95, bump=0.35), 0.55),
    "yardwall": band_mat(mat_img("yardwall", plaster(dark="#9a7c58", light="#e0c49a", seed=3, cracks=16), scale=(0.7, 0.7, 0.7), rough=0.92, bump=0.4), 0.45),
    "earth": mat_img("earth", earth(), scale=(0.35, 0.35, 0.35), rough=0.97, bump=0.5),
    "floor": mat_img("floor", earth(dark="#6a543c", light="#a08464", seed=8), scale=(0.5, 0.5, 0.5), rough=0.95, bump=0.35),
    "mat": mat_img("mat", weave(), scale=(1.7, 1.7, 1.7), rough=0.75, bump=0.5, sheen=0.3),
    "mats": mat_img("mats", weave(c1="#e0bc78", c2="#b08848", seed=13), scale=(1.5, 1.5, 1.5), rough=0.75, bump=0.5, sheen=0.3),
    "thatch": mat_img("thatch", thatch(), scale=(1.2, 1.2, 1.2), rough=0.9, bump=0.6),
    "trunk": mat_img("trunk", trunk(), scale=(1.5, 1.5, 0.6), rough=0.9, bump=0.8),
    "beam": clay_mat("beam", "#6a4a2e", rough=0.8),
    "sack": mat_img("sack", burlap(), scale=(1.4, 1.4, 1.4), rough=1.0, bump=0.4, sheen=0.5),
    "shawl": mat_img("shawl", cloth_border(base="#3e5a50", seed=21), coord="Generated", proj="FLAT", rough=0.9, bump=0.1, sheen=0.6),
    "cloth": mat_img("cloth", cloth_border(), coord="Generated", proj="FLAT", rough=0.9, bump=0.1, sheen=0.5),
    "bricks": mat_img("bricks", bricks(), scale=(0.8, 0.8, 0.8), rough=0.93, bump=0.45),
    "carved": mat_img("carved", carved_band(), scale=(2.2, 2.2, 2.2), rough=0.8, bump=0.9),
    "matka": clay_mat("matka", "#a25a32", band="#e8d0a0", band_z=(0.42, 0.5)),
    "clay": clay_mat("clay", "#9a5a38"),
    "clay2": clay_mat("clay2", "#b06a40", band="#3a2414", band_z=(0.25, 0.3)),
    "soot": mat_simple("soot", "#1a120c", rough=0.95),
    "wood": mat_simple("wood", "#4a3220", rough=0.8),
    "rope": mat_simple("rope", "#8a6a3a", rough=1.0),
    "niche": mat_simple("niche", "#4a3a28", rough=1.0),
    "mihrab": mat_img("mihrab", plaster(dark="#8a7050", light="#c8b08a", seed=40, cracks=4), scale=(0.8, 0.8, 0.8), rough=0.9, bump=0.3),
    "stone": clay_mat("stone", "#6e6454", rough=0.9),
    "water": mat_simple("water", "#0a1e1c", rough=0.04, coat=0.0),
    "frond": mat_simple("frond", "#2f6a3a", rough=0.6, sheen=0.4),
    "frond2": mat_simple("frond2", "#4a8a3a", rough=0.6, sheen=0.4),
    "dates": mat_simple("dates", "#b85a1a", rough=0.35, coat=0.4),
    "town": band_mat(mat_img("town", plaster(dark="#6a6a5a", light="#a8a890", seed=30), scale=(0.3, 0.3, 0.3), rough=0.95, bump=0.2), 0.6),
    "town_dawn": mat_img("town_dawn", plaster(dark="#9a8a9a", light="#d8c8d0", seed=31), scale=(0.3, 0.3, 0.3), rough=0.95, bump=0.2),
    "mwall": band_mat(mat_img("mwall", plaster(dark="#c8b49a", light="#f4e8d4", seed=33, cracks=6), scale=(0.6, 0.6, 0.6), rough=0.9, bump=0.3), 0.6, tint="#8a6a4a"),
}


# ------------------------------------------------------------------ geometry helpers (three.js coordinates)
def box3(name, p, s, m, bevel=0.03, roty=0.0, rotx=0.0, rotz=0.0, wob=0.0, cuts=0):
    """Box at three.js centre p, full size s. wob = hand-made wobble (m) on a subdivided box."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    if cuts:
        bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=cuts, use_grid_fill=True)
    hx_, hy, hz = s[0], s[2], s[1]
    for v in bm.verts:
        v.co = Vector((v.co.x * hx_, v.co.y * hy, v.co.z * hz))
    o = new_obj(name, bm, [m], smooth=False, sub=0)
    o.location = V(*p)
    o.rotation_euler = (rotx, -rotz, roty)
    if bevel:
        bv = o.modifiers.new("bev", "BEVEL")
        bv.width = bevel
        bv.segments = 3
        bv.limit_method = "ANGLE"
    if wob:
        tex = bpy.data.textures.new(name + "_w", "CLOUDS")
        tex.noise_scale = 0.6
        d = o.modifiers.new("wob", "DISPLACE")
        d.texture = tex
        d.texture_coords = "GLOBAL"
        d.strength = wob
        d.mid_level = 0.5
    return put(o)


def lathe3(name, prof, m, at, s=1.0, segs=28, sub=1, cap=False):
    bm = bmesh.new()
    rings = []
    for r, z in prof:
        rings.append([bm.verts.new((math.cos(2 * math.pi * i / segs) * r, math.sin(2 * math.pi * i / segs) * r, z)) for i in range(segs)])
    for k in range(len(rings) - 1):
        for i in range(segs):
            j = (i + 1) % segs
            bm.faces.new((rings[k][i], rings[k][j], rings[k + 1][j], rings[k + 1][i]))
    if cap:
        bm.faces.new(list(reversed(rings[-1])))
    bm.faces.new(rings[0])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = new_obj(name, bm, [m], smooth=True, sub=sub)
    so = o.modifiers.new("solid", "SOLIDIFY")
    so.thickness = 0.02
    o.location = V(*at)
    o.scale = (s, s, s)
    return put(o)


def cyl3(name, p, r, h, m, r2=None, axis="y", segs=16, bevel=0.0, smooth=True):
    """Cylinder centred at three.js p along three axis x/y/z."""
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=segs, radius1=r, radius2=r if r2 is None else r2, depth=h)
    o = new_obj(name, bm, [m], smooth=smooth, sub=0)
    o.location = V(*p)
    if axis == "x":
        o.rotation_euler = (0, R(90), 0)
    elif axis == "z":
        o.rotation_euler = (R(90), 0, 0)
    if bevel:
        bv = o.modifiers.new("bev", "BEVEL")
        bv.width = bevel
        bv.segments = 2
    return put(o)


def plane3(name, p, w, h, m, cuts=0, face="z"):
    """Vertical plane w x h facing three +z (or +x)."""
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=max(1, cuts), y_segments=max(1, cuts), size=0.5)
    ext = max(max(abs(v.co.x) for v in bm.verts), 1e-6) * 2
    for v in bm.verts:
        v.co.x, v.co.y = v.co.x / ext, v.co.y / ext
        x, y = v.co.x * w, v.co.y * h
        v.co = Vector((x, 0, y)) if face == "z" else Vector((0, x, y))
    o = new_obj(name, bm, [m], smooth=True, sub=0)
    o.location = V(*p)
    return put(o)


POT = [(0.0, 0.0), (0.16, 0.0), (0.27, 0.12), (0.31, 0.3), (0.27, 0.5), (0.15, 0.62), (0.13, 0.7), (0.16, 0.74)]


def palm(name, at, h, seed, lean=(0.0, 0.0)):
    """Date palm: curved ringed trunk, a crown of drooping fronds with leaflets, date bunches. Returns the crown pivot."""
    rng = random.Random(seed)
    base = V(*at)
    top = base + Vector((lean[0] * h, -lean[1] * h, h))
    bm = bmesh.new()
    n, segs = 14, 12
    rings = []
    for k in range(n + 1):
        t = k / n
        c = base.lerp(top, t) + Vector((lean[0], -lean[1], 0)) * (math.sin(t * math.pi) * 0.25 * h * 0.1)
        r = 0.24 - 0.08 * t
        rings.append([bm.verts.new(c + Vector((math.cos(2 * math.pi * i / segs) * r, math.sin(2 * math.pi * i / segs) * r, 0))) for i in range(segs)])
    for k in range(n):
        for i in range(segs):
            j = (i + 1) % segs
            bm.faces.new((rings[k][i], rings[k][j], rings[k + 1][j], rings[k + 1][i]))
    put(new_obj(name + "_trunk", bm, [M["trunk"]], smooth=True, sub=0))
    piv = bpy.data.objects.new(name + "_crown", None)
    piv.location = top
    put(piv)
    bm = bmesh.new()
    nf = 17
    for i in range(nf):
        az = 2 * math.pi * i / nf + rng.uniform(-0.15, 0.15)
        up = rng.uniform(-0.25, 0.75)  # some fronds rise, the old ones droop
        L = rng.uniform(2.2, 3.1)
        d = Vector((math.cos(az), math.sin(az), 0))
        side = Vector((-d.y, d.x, 0))
        steps = 14
        spine = []
        for k in range(steps + 1):
            t = k / steps
            spine.append(d * (L * t) + Vector((0, 0, up * L * t - 1.15 * L * t * t * 0.55)))
        for k in range(1, steps):
            t = k / steps
            p = spine[k]
            tang = (spine[k + 1] - spine[k - 1]).normalized()
            ll = 0.55 * math.sin(t * math.pi) + 0.12
            for sgn in (1, -1):
                tip = p + side * sgn * ll + tang * 0.18 + Vector((0, 0, -0.18 * ll))
                v0 = bm.verts.new(p)
                v1 = bm.verts.new(p + tang * 0.09)
                v2 = bm.verts.new(tip)
                bm.faces.new((v0, v1, v2))
        # the spine itself
        for k in range(steps):
            a, b = spine[k], spine[k + 1]
            w = 0.035 * (1 - k / steps) + 0.01
            q = [bm.verts.new(a + side * w), bm.verts.new(a - side * w), bm.verts.new(b - side * w), bm.verts.new(b + side * w)]
            bm.faces.new(q)
    fr = new_obj(name + "_fronds", bm, [M["frond"] if seed % 2 else M["frond2"]], smooth=True, sub=0)
    fr.parent = piv
    put(fr)
    for k in range(3):  # date bunches under the crown
        az = rng.uniform(0, 2 * math.pi)
        for j in range(9):
            bm = bmesh.new()
            bmesh.ops.create_uvsphere(bm, u_segments=8, v_segments=6, radius=0.05)
            o = new_obj(name + "_date", bm, [M["dates"]], smooth=True, sub=0)
            o.location = (math.cos(az) * 0.32 + rng.uniform(-0.08, 0.08), math.sin(az) * 0.32 + rng.uniform(-0.08, 0.08), -0.35 - j * 0.05 + rng.uniform(-0.05, 0.05))
            o.parent = piv
            put(o)
    return piv


def hide_from_shadows(o):
    o.visible_shadow = False
    return o


# ================================================================== GHAR (the poor compound at night)
CUR[0] = "ghar"
X0, X1, ZB, ZF, H, T = -2.8, 2.8, -4.3, -0.3, 2.6, 0.3
DOOR_X, DOOR_H = 0.55, 1.9
HX, HZ = 1.25, -2.55
MAT = (0.35, 0, -1.25)
MATKA = (1.95, 0, -2.1)
NICHE = (-0.5, 1.25, -4.28)
BASIN = (-0.55, 0, -1.95)
MALIK = (-1.5, 0, -2.85)
YWZ, YWH = 4.6, 2.3
OVEN = (-2.9, 0, 2.6)
MOON = (46, 103, 165)

# ground + room floor
bm = bmesh.new()
bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=80)
put(new_obj("ground", bm, [M["earth"]], smooth=False, sub=0))
box3("floor", (0, 0.012, (ZB + ZF) / 2), (X1 - X0, 0.024, ZF - ZB), M["floor"], bevel=0)
# room walls (thick, bevelled, hand-made wobble); front wall with the doorway
WB = dict(bevel=0.05, wob=0.025, cuts=6)
box3("w_back", (0, H / 2, ZB - T / 2), (X1 - X0 + 2 * T, H, T), M["wall_in"], **WB)
box3("w_left", (X0 - T / 2, H / 2, (ZB + ZF) / 2), (T, H, ZF - ZB), M["wall_in"], **WB)
box3("w_right", (X1 + T / 2, H / 2, (ZB + ZF) / 2), (T, H, ZF - ZB), M["wall_in"], **WB)
box3("w_fl", ((X0 - T - DOOR_X) / 2, H / 2, ZF + T / 2), (-DOOR_X - X0 + T, H, T), M["wall"], **WB)
box3("w_fr", ((X1 + T + DOOR_X) / 2, H / 2, ZF + T / 2), (X1 + T - DOOR_X, H, T), M["wall"], **WB)
box3("w_lintel", (0, (H + DOOR_H) / 2, ZF + T / 2), (2 * DOOR_X, H - DOOR_H, T), M["wall"], bevel=0.04, wob=0.015, cuts=3)
# door frame: palm-wood posts + lintel, a threshold stone
box3("d_top", (0, DOOR_H + 0.05, ZF + T + 0.02), (2 * DOOR_X + 0.22, 0.12, 0.1), M["beam"], bevel=0.02)
for sx in (-1, 1):
    box3("d_post", (sx * (DOOR_X + 0.03), DOOR_H / 2, ZF + T + 0.02), (0.09, DOOR_H, 0.09), M["beam"], bevel=0.015)
box3("d_sill", (0, 0.04, ZF + T / 2), (2 * DOOR_X, 0.08, T + 0.1), M["stone"], bevel=0.02)
# sack curtain: hung on a rope, tied back on one side (sways with t)
CURTAIN = plane3("curtain", (-DOOR_X + 0.2, DOOR_H / 2 + 0.05, ZF + T + 0.06), 0.46, DOOR_H - 0.12, M["sack"], cuts=10)
for v in CURTAIN.data.vertices:  # folds
    v.co.y += 0.03 * math.sin(v.co.x * 34) * (0.4 + (v.co.z + 0.9) * 0.35)
CURTAIN.modifiers.new("sol", "SOLIDIFY").thickness = 0.01
CUR_PIV = bpy.data.objects.new("cur_piv", None)
CUR_PIV.location = V(-DOOR_X + 0.2, DOOR_H - 0.02, ZF + T + 0.06)
put(CUR_PIV)
CURTAIN.parent = CUR_PIV
CURTAIN.location = Vector((0, 0, -(DOOR_H - 0.12) / 2 + 0.03))
cyl3("c_rope", (0, DOOR_H - 0.02, ZF + T + 0.07), 0.012, 2 * DOOR_X + 0.1, M["rope"], axis="x", segs=6)
# the empty niche (taaq) with a small arched top, and its little shelf
box3("niche", (NICHE[0], NICHE[1], ZB + 0.02), (0.5, 0.55, 0.06), M["niche"], bevel=0)
cyl3("niche_arch", (NICHE[0], NICHE[1] + 0.27, ZB + 0.015), 0.25, 0.05, M["niche"], axis="z", segs=32, smooth=False)
box3("niche_shelf", (NICHE[0], NICHE[1] - 0.3, ZB + 0.08), (0.62, 0.05, 0.16), M["beam"], bevel=0.01)
# a peg with the old shawl: the only other thing in the room
cyl3("peg", (X0 + 0.08, 1.75, -3.0), 0.025, 0.2, M["wood"], axis="x", segs=8)
sh_ = plane3("shawl", (X0 + 0.05, 1.42, -3.0), 0.4, 0.64, M["shawl"], cuts=8, face="x")
for v in sh_.data.vertices:
    v.co.x += 0.03 * math.sin(v.co.y * 20) * (0.5 - v.co.z)
sh_.modifiers.new("sol", "SOLIDIFY").thickness = 0.008
# roof: palm-trunk beams, reed thatch underside, mud on top, a ragged smoke hole
roofY = H + 0.06
for i in range(6):
    cyl3("beam%d" % i, (X0 + 0.45 + i * 0.98, roofY - 0.1, (ZB + ZF) / 2), 0.085 + 0.01 * (i % 2), ZF - ZB + 0.75, M["beam"], axis="z", segs=12)
for i in range(13):  # thin cross poles on the beams
    cyl3("pole%d" % i, (0, roofY - 0.0, ZB + 0.15 + i * 0.32), 0.03, X1 - X0 + 0.6, M["wood"], axis="x", segs=6)
rx0, rx1, rz0, rz1 = X0 - T, X1 + T, ZB - T, ZF + T
a_, b_, c_, d_ = HX - 0.3, HX + 0.3, HZ - 0.3, HZ + 0.3
for nm, p, s in (
    ("r1", ((rx0 + a_) / 2, roofY + 0.05, (rz0 + rz1) / 2), (a_ - rx0, 0.1, rz1 - rz0)),
    ("r2", ((b_ + rx1) / 2, roofY + 0.05, (rz0 + rz1) / 2), (rx1 - b_, 0.1, rz1 - rz0)),
    ("r3", (HX, roofY + 0.05, (rz0 + c_) / 2), (0.6, 0.1, c_ - rz0)),
    ("r4", (HX, roofY + 0.05, (d_ + rz1) / 2), (0.6, 0.1, rz1 - d_)),
):
    box3(nm, p, s, M["thatch"], bevel=0.01)
for nm, p, s in (
    ("m1", ((rx0 + a_) / 2, roofY + 0.16, (rz0 + rz1) / 2), (a_ - rx0 + 0.1, 0.12, rz1 - rz0 + 0.1)),
    ("m2", ((b_ + rx1) / 2, roofY + 0.16, (rz0 + rz1) / 2), (rx1 - b_ + 0.1, 0.12, rz1 - rz0 + 0.1)),
    ("m3", (HX, roofY + 0.16, (rz0 + c_) / 2), (0.6, 0.12, c_ - rz0)),
    ("m4", (HX, roofY + 0.16, (d_ + rz1) / 2), (0.6, 0.12, rz1 - d_)),
):
    box3(nm, p, s, M["yardwall"], bevel=0.04, wob=0.02, cuts=4)
# the reed mat: the near corner flap lifts with `mat` (pivot on its far edge)
box3("mat_main", (MAT[0], 0.028, MAT[2] + 0.12), (1.5, 0.018, 0.76), M["mat"], bevel=0.004)
MAT_PIV = bpy.data.objects.new("mat_piv", None)
MAT_PIV.location = V(MAT[0], 0.028, MAT[2] - 0.26)
put(MAT_PIV)
flap = box3("mat_flap", (MAT[0], 0.028, MAT[2] - 0.39), (1.5, 0.018, 0.26), M["mat"], bevel=0.004)
flap.parent = MAT_PIV
flap.location = Vector((0, 0.13, 0))
# the matka (water pot) and its lid
MATKA_O = lathe3("matka", POT, M["matka"], MATKA, s=1.05)
LID = bpy.data.objects.new("lid", None)
put(LID)
cyl3("lid_plate", (0, 0, 0), 0.19, 0.035, M["clay"], r2=0.17, segs=20, bevel=0.006).parent = LID
cyl3("lid_knob", (0, 0.04, 0), 0.03, 0.05, M["clay"], segs=10).parent = LID
for o in bpy.data.objects:
    if o.parent == LID:
        o.location = Vector((0, 0, 0.0)) if o.name.startswith("lid_plate") else Vector((0, 0, 0.04))
box3("matka_ring", (MATKA[0], 0.03, MATKA[2]), (0.5, 0.06, 0.5), M["stone"], bevel=0.02)
# wudu basin + water + ripple rings + a lota
lathe3("basin", [(0.24, 0.0), (0.27, 0.02), (0.34, 0.2), (0.36, 0.24)], M["clay2"], BASIN, segs=32, sub=1)
WATER = cyl3("water", (BASIN[0], 0.2, BASIN[2]), 0.32, 0.01, M["water"], segs=32, smooth=False)
RINGS = []
for i in range(3):
    rm = mat_simple("ring%d" % i, "#e8fff6", rough=0.2, emit="#e8fff6", es=0.0)
    rm = rm.copy()
    bm = bmesh.new()
    oc = [bm.verts.new((math.cos(2 * math.pi * k / 40), math.sin(2 * math.pi * k / 40), 0)) for k in range(40)]
    ic = [bm.verts.new((0.96 * math.cos(2 * math.pi * k / 40), 0.96 * math.sin(2 * math.pi * k / 40), 0)) for k in range(40)]
    for k in range(40):
        bm.faces.new((oc[k], oc[(k + 1) % 40], ic[(k + 1) % 40], ic[k]))
    ring = new_obj("ring%d" % i, bm, [rm], smooth=True, sub=0)
    ring.location = V(BASIN[0] + 0.04, 0.207, BASIN[2] - 0.02)
    put(ring)
    hide_from_shadows(ring)
    RINGS.append(ring)
lathe3("lota", POT, M["clay"], (BASIN[0] - 0.44, 0, BASIN[2] + 0.1), s=0.42)
# the owner's prayer spot: a small worn cloth in the dark corner
box3("cloth", (MALIK[0], 0.03, MALIK[2] - 0.15), (0.72, 0.012, 1.0), M["cloth"], bevel=0.003)

# ---------------- the yard
box3("y_front", (0, YWH / 2, YWZ + 0.2), (8.8, YWH, 0.4), M["yardwall"], bevel=0.06, wob=0.04, cuts=10)
box3("y_left", (-4.4, YWH / 2, 2.3), (0.4, YWH, 5.2), M["yardwall"], bevel=0.06, wob=0.04, cuts=8)
box3("y_right", (4.4, YWH / 2, 2.3), (0.4, YWH, 5.2), M["yardwall"], bevel=0.06, wob=0.04, cuts=8)
box3("y_cap", (0, YWH + 0.05, YWZ + 0.2), (8.9, 0.1, 0.5), M["yardwall"], bevel=0.04, wob=0.02, cuts=6)
for i, (x, z, h) in enumerate(((1.6, 4.25, 0.32), (2.2, 4.3, 0.22), (1.1, 4.32, 0.18), (2.6, 4.1, 0.12))):
    box3("rubble%d" % i, (x, h / 2, z), (0.5, h, 0.4), M["stone"], bevel=0.02, roty=0.4 * i, wob=0.07, cuts=4)
# tandoor oven: clay cone, sooty mouth, a few dead sticks
lathe3("oven", [(0.56, 0.0), (0.52, 0.3), (0.4, 0.7), (0.24, 0.86), (0.2, 0.88)], M["clay2"], OVEN, segs=28)
cyl3("oven_mouth", (OVEN[0], 0.875, OVEN[2]), 0.2, 0.02, M["soot"], segs=24, smooth=False)
for i in range(5):
    o = cyl3("stick%d" % i, (OVEN[0] + 0.7 + 0.05 * i, 0.03, OVEN[2] - 0.2 + 0.08 * i), 0.018, 0.7 + 0.1 * (i % 2), M["wood"], axis="x", segs=5)
    o.rotation_euler = (0, R(90), R(18 * i - 30))
box3("channel", (2.9, 0.015, 1.8), (0.26, 0.03, 4.6), M["soot"], bevel=0.0)
lathe3("pot_small", POT, M["matka"], (3.4, 0, 3.5), s=0.6)
bp_ = lathe3("pot_broken", POT[:5], M["clay"], (-3.6, 0.15, 3.9), s=0.5)
bp_.rotation_euler = (0, R(80), R(30))
for i in range(4):  # shards
    box3("shard%d" % i, (-3.25 + 0.14 * i, 0.012, 3.65 + 0.11 * (i % 2)), (0.1, 0.02, 0.07), M["clay"], bevel=0.01, roty=0.9 * i)
# palms leaning over the walls, the neighbours' roofs
GHAR_PALMS = [palm("p1", (-5.4, 0, 6.2), 8.5, 3, (0.05, -0.06)), palm("p2", (5.8, 0, 7.6), 9.5, 7, (-0.04, -0.05)),
              palm("p3", (-6.4, 0, -6.5), 9.0, 11, (0.03, 0.04)), palm("p4", (4.6, 0, -7.4), 7.5, 5, (-0.05, 0.03))]
rng = random.Random(4)
for i in range(14):
    side = 1 if i % 2 else -1
    z = -14 + (i // 2) * 5.5 + rng.uniform(0, 2.5)
    h = 2.8 + rng.uniform(0, 1.8)
    x = side * (9.5 + rng.uniform(0, 4))
    box3("town%d" % i, (x, h / 2, z), (4.5 + rng.uniform(0, 3), h, 4.6), M["town"], bevel=0.08, wob=0.06, cuts=3)
    box3("town_par%d" % i, (x, h + 0.15, z), (4.0, 0.3, 0.2), M["town"], bevel=0.03)
for i in range(8):  # roofs beyond the front wall (seen from the wall-top shots)
    x = -12 + i * 3.4 + rng.uniform(-0.5, 0.5)
    h = 2.6 + rng.uniform(0, 1.6)
    box3("townF%d" % i, (x, h / 2, 10 + rng.uniform(0, 6)), (3.0, h, 3.6), M["town"], bevel=0.08, wob=0.05, cuts=3)
# the moon (milk white) far behind the front wall
bm = bmesh.new()
bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=16, radius=9)
moonM = bpy.data.materials.new("moonM")
moonM.use_nodes = True
_n = moonM.node_tree
_n.nodes.remove(_n.nodes["Principled BSDF"])
_em = _n.nodes.new("ShaderNodeEmission")
_nz = _n.nodes.new("ShaderNodeTexNoise")
_nz.inputs["Scale"].default_value = 0.35
_nz.inputs["Detail"].default_value = 4.0
_rp = _n.nodes.new("ShaderNodeValToRGB")
_rp.color_ramp.elements[0].position = 0.42
_rp.color_ramp.elements[0].color = hexc("#b8c8bc")
_rp.color_ramp.elements[1].position = 0.6
_rp.color_ramp.elements[1].color = hexc("#fbfff6")
_n.links.new(_nz.outputs["Fac"], _rp.inputs[0])
_n.links.new(_rp.outputs[0], _em.inputs["Color"])
_em.inputs["Strength"].default_value = 6.0
_n.links.new(_em.outputs[0], _n.nodes["Material Output"].inputs["Surface"])
moon = new_obj("moon", bm, [moonM], smooth=True, sub=0)
moon.location = V(*MOON)
hide_from_shadows(moon)
moon.visible_diffuse = False
put(moon)
# dust in the moon shaft
MOTES = []
mm = mat_simple("mote", "#eafff2", emit="#eafff2", es=2.5)
for k in range(28):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=1, radius=0.006)
    o = new_obj("mote", bm, [mm], smooth=True, sub=0)
    hide_from_shadows(o)
    put(o)
    MOTES.append((o, random.uniform(0, 1), random.uniform(0, 1), random.uniform(0.2, 2.4), random.uniform(0, 6.28)))

# ---------------- ghar light
def light(name, kind, loc, target, energy, color, size=0.5, spot=None, blend=0.3, coll_=None):
    d = bpy.data.lights.new(name, kind)
    d.energy = energy
    d.color = color
    if kind == "AREA":
        d.size = size
    if kind in ("POINT", "SPOT"):
        d.shadow_soft_size = size
    if kind == "SPOT":
        d.spot_size = R(spot)
        d.spot_blend = blend
    if kind == "SUN":
        d.angle = R(size)
    o = bpy.data.objects.new(name, d)
    o.location = loc
    if target is not None:
        o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    put(o, coll_)
    return o


moon_dir = (V(0, 0, 0) - V(*MOON)).normalized()
G_SUN = light("moonlight", "SUN", V(0, 10, 0), V(0, 10, 0) + moon_dir, 1.0, (0.86, 0.96, 0.9), size=1.0)
G_SHAFT = light("shaft", "SPOT", V(HX + 0.45, roofY + 1.3, HZ - 0.6), V(*MAT), 2200, (0.88, 1.0, 0.94), size=0.12, spot=24, blend=0.25)
G_DOOR = light("doorspill", "AREA", V(0, 1.4, 1.2), V(0, 0.4, -1.5), 30, (0.66, 0.86, 0.8), size=1.0)
G_FILL = light("roomfill", "AREA", V(1.6, 2.3, -1.0), V(0.5, 0, -2.6), 45, (0.55, 0.75, 0.72), size=2.5)
G_RIM = light("yardrim", "AREA", V(0, 4.0, 9.0), V(0, 1.2, 2.0), 260, (0.7, 0.9, 0.84), size=4.0)
G_YARD = light("yardsky", "AREA", V(0, 7.0, 2.0), V(0, 0, 2.0), 420, (0.6, 0.78, 0.9), size=9.0)
G_INNER = light("wallbounce", "AREA", V(0, 0.6, 3.6), V(0, 1.6, 6.0), 110, (0.62, 0.8, 0.82), size=6.0)


def volume_box(name, p, s, density, color, aniso=0.4):
    o = box3(name, p, s, mat_simple("dummy", "#ffffff"), bevel=0)
    vm = bpy.data.materials.new(name + "M")
    vm.use_nodes = True
    nt = vm.node_tree
    nt.nodes.remove(nt.nodes["Principled BSDF"])
    pv = nt.nodes.new("ShaderNodeVolumePrincipled")
    pv.inputs["Density"].default_value = density
    pv.inputs["Anisotropy"].default_value = aniso
    pv.inputs["Color"].default_value = hexc(color)
    nt.links.new(pv.outputs[0], nt.nodes["Material Output"].inputs["Volume"])
    o.data.materials.clear()
    o.data.materials.append(vm)
    o.visible_shadow = False
    return o, pv


if not CHEAP:
    G_HAZE, G_HAZE_N = volume_box("room_haze", (0, H / 2, (ZB + ZF) / 2), (X1 - X0 - 0.05, H - 0.05, ZF - ZB - 0.05), 0.03, "#f2fff6", 0.55)
    volume_box("yard_haze", (0, 2.5, 2.3), (8.6, 5.0, 4.5), 0.006, "#dff2ea", 0.3)

# ================================================================== MASJID (old Basra mosque at pearl Fajr)
CUR[0] = "masjid"
QZ, FZ, MX, MH = -8.0, 0.0, 7.0, 3.8
COLS_X, COLS_Z = (-5.4, -1.8, 1.8, 5.4), (-1.6, -4.6)
bm = bmesh.new()
bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=90)
put(new_obj("m_ground", bm, [M["earth"]], smooth=False, sub=0))
box3("m_floor", (0, 0.01, -4.0), (2 * MX, 0.02, 8.2), M["floor"], bevel=0)
for r in range(5):
    box3("m_mat%d" % r, (0, 0.03, -1 - r * 1.4), (2 * MX - 0.4, 0.016, 1.2), M["mats"], bevel=0.004)
box3("m_qibla", (0, MH / 2, QZ - 0.2), (2 * MX + 0.8, MH, 0.4), M["bricks"], bevel=0.04, wob=0.02, cuts=6)
box3("m_mihrab", (0, 1.15, QZ + 0.03), (1.0, 2.3, 0.06), M["mihrab"], bevel=0)
cyl3("m_mihrab_arch", (0, 2.3, QZ + 0.025), 0.5, 0.05, M["mihrab"], axis="z", segs=40, smooth=False)
for sx in (-1, 1):  # carved plaster frame round the mihrab
    box3("m_band_s", (sx * 0.68, 1.4, QZ + 0.06), (0.26, 2.8, 0.06), M["carved"], bevel=0.01)
box3("m_band_t", (0, 2.95, QZ + 0.06), (1.62, 0.3, 0.06), M["carved"], bevel=0.01)
box3("m_left", (-MX - 0.2, MH / 2, -4), (0.4, MH, 8.4), M["mwall"], bevel=0.05, wob=0.02, cuts=6)
box3("m_right", (MX + 0.2, MH / 2, -4), (0.4, MH, 8.4), M["mwall"], bevel=0.05, wob=0.02, cuts=6)
for x in COLS_X:
    for z in COLS_Z + (FZ,):
        cyl3("m_col", (x, MH / 2, z), 0.19, MH, M["mwall"], r2=0.16, segs=18, bevel=0.01)
        box3("m_cap", (x, MH - 0.1, z), (0.5, 0.14, 0.5), M["beam"], bevel=0.02)
for i in range(9):
    cyl3("m_beam%d" % i, (0, MH + 0.02, -0.2 - i * 0.98), 0.09, 2 * MX + 0.8, M["beam"], axis="x", segs=12)
box3("m_roof1", (0, MH + 0.14, -5.2), (2 * MX + 0.8, 0.1, 6.0), M["thatch"], bevel=0.01)
box3("m_roof2", (0, MH + 0.14, -0.9), (2 * MX + 0.8, 0.1, 1.6), M["thatch"], bevel=0.01)
box3("m_roofmud1", (0, MH + 0.26, -5.2), (2 * MX + 0.9, 0.14, 6.1), M["mwall"], bevel=0.04)
box3("m_roofmud2", (0, MH + 0.26, -0.9), (2 * MX + 0.9, 0.14, 1.7), M["mwall"], bevel=0.04)
LAMPS = []
for i, x in enumerate((-3.6, 0.0, 3.6)):
    for j, z in enumerate((-3.1, -6.2)):
        hide_from_shadows(cyl3("lamp_cord", (x, 2.5 + 0.55, z), 0.006, 1.1, M["rope"], segs=4))
        hide_from_shadows(lathe3("lamp", [(0.03, -0.05), (0.12, 0.0), (0.1, 0.05), (0.06, 0.07)], M["clay2"], (x, 2.47, z), segs=18, sub=0))
        fl = mat_simple("flame%d" % (i * 2 + j), "#ffc070", emit="#ffb050", es=40.0).copy()
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=10, v_segments=8, radius=0.025)
        f_ = new_obj("flame", bm, [fl], smooth=True, sub=0)
        f_.location = V(x, 2.58, z)
        f_.scale = (1, 1, 1.7)
        hide_from_shadows(f_)
        put(f_)
        LAMPS.append((light("lampL", "POINT", V(x, 2.62, z), None, 25, (1.0, 0.7, 0.42), size=0.05), fl, i * 2 + j))
# courtyard: low walls, a well with a wooden frame, palms, the town in pearl haze, a minaret
box3("c_front", (0, 0.9, 9), (16, 1.8, 0.4), M["mwall"], bevel=0.05, wob=0.03, cuts=8)
box3("c_left", (-8, 0.9, 4.5), (0.4, 1.8, 9), M["mwall"], bevel=0.05, wob=0.03, cuts=6)
box3("c_right", (8, 0.9, 4.5), (0.4, 1.8, 9), M["mwall"], bevel=0.05, wob=0.03, cuts=6)
lathe3("well", [(0.55, 0.0), (0.56, 0.8), (0.46, 0.8), (0.45, 0.0)], M["bricks"], (-3.5, 0, 5.2), segs=28, sub=0)
for sx in (-1, 1):
    box3("well_post", (-3.5 + sx * 0.5, 1.1, 5.2), (0.07, 1.0, 0.07), M["beam"], bevel=0.01)
cyl3("well_bar", (-3.5, 1.55, 5.2), 0.03, 1.1, M["wood"], axis="x", segs=8)
MASJID_PALMS = [palm("mp1", (4.5, 0, 5.8), 8.0, 13, (-0.03, 0.04)), palm("mp2", (-6.0, 0, 7.5), 9.0, 17, (0.04, 0.02)), palm("mp3", (9.5, 0, 12), 10.0, 19, (-0.02, 0.03))]
rng = random.Random(9)
for i in range(12):
    x = (i - 6) * 6 + rng.uniform(0, 3)
    h = 3 + rng.uniform(0, 4)
    box3("mtown%d" % i, (x, h / 2, 22 + rng.uniform(0, 10)), (4 + rng.uniform(0, 3), h, 4), M["town_dawn"], bevel=0.1, wob=0.06, cuts=3)
box3("minaret", (6.2, 4.5, 1.2), (1.0, 9, 1.0), M["mwall"], bevel=0.04, wob=0.02, cuts=6)
box3("minaret_top", (6.2, 9.2, 1.2), (1.4, 0.3, 1.4), M["beam"], bevel=0.03)
box3("minaret_lantern", (6.2, 9.75, 1.2), (0.7, 0.8, 0.7), M["mwall"], bevel=0.05)
M_SUN = light("dawnsun", "SUN", V(0, 10, 0), V(0, 10, 0) - V(0.45, 0.22, 0.85).normalized() * 1.0 + V(0, 0, 0) * 0, 3.0, (1.0, 0.86, 0.8), size=3.0)
M_SUN.rotation_euler = (-V(0.45, 0.22, 0.85).normalized()).to_track_quat("-Z", "Y").to_euler()
M_GAP = [light("gap%d" % i, "SPOT", V(x, MH + 1.5, -2.25), V(x + 0.9, 0, -0.9), 1500, (1.0, 0.9, 0.92), size=0.2, spot=16, blend=0.4) for i, x in enumerate((-2.0, 3.0))]
M_FILL = light("mfill", "AREA", V(0, 2.6, 1.6), V(0, 1, -5), 120, (1.0, 0.92, 0.9), size=6.0)
if not CHEAP:
    volume_box("m_haze", (0, MH / 2, -3.9), (2 * MX - 0.1, MH - 0.05, 8.0), 0.03, "#fff0f0", 0.45)

# ================================================================== shadow proxies at the puppet spots
CUR[0] = "proxy"
PROX = []
pm = mat_simple("proxyM", "#808080")
for i in range(8):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=12, radius1=0.17, radius2=0.14, depth=1.0)
    o = new_obj("proxy%d" % i, bm, [pm], smooth=True, sub=0)
    o.visible_camera = False
    o.visible_diffuse = False
    o.visible_glossy = False
    o.visible_transmission = False
    o.visible_volume_scatter = False
    o.visible_shadow = True
    put(o)
    PROX.append(o)

# ================================================================== world (sky) with live colours
world = bpy.data.worlds.new("w")
sc.world = world
world.use_nodes = True
wn = world.node_tree
bg = wn.nodes["Background"]
tc = wn.nodes.new("ShaderNodeTexCoord")
sep = wn.nodes.new("ShaderNodeSeparateXYZ")
wn.links.new(tc.outputs["Generated"], sep.inputs[0])
sky = wn.nodes.new("ShaderNodeValToRGB")
sky.color_ramp.elements.new(0.18)
wn.links.new(sep.outputs["Z"], sky.inputs[0])
vor = wn.nodes.new("ShaderNodeTexVoronoi")
vor.feature = "F1"
vor.inputs["Scale"].default_value = 70.0
wn.links.new(tc.outputs["Generated"], vor.inputs["Vector"])
st = wn.nodes.new("ShaderNodeMath")
st.operation = "LESS_THAN"
st.inputs[1].default_value = 0.07
wn.links.new(vor.outputs["Distance"], st.inputs[0])
up = wn.nodes.new("ShaderNodeMath")
up.operation = "GREATER_THAN"
up.inputs[1].default_value = 0.05
wn.links.new(sep.outputs["Z"], up.inputs[0])
stars = wn.nodes.new("ShaderNodeMath")
stars.operation = "MULTIPLY"
wn.links.new(st.outputs[0], stars.inputs[0])
wn.links.new(up.outputs[0], stars.inputs[1])
STAR_K = wn.nodes.new("ShaderNodeMath")
STAR_K.operation = "MULTIPLY"
STAR_K.inputs[1].default_value = 1.5
wn.links.new(stars.outputs[0], STAR_K.inputs[0])
add = wn.nodes.new("ShaderNodeMixRGB")
add.blend_type = "ADD"
add.inputs["Color2"].default_value = (0.9, 1.0, 0.95, 1)
wn.links.new(STAR_K.outputs[0], add.inputs["Fac"])
wn.links.new(sky.outputs[0], add.inputs["Color1"])
wn.links.new(add.outputs[0], bg.inputs["Color"])
# World Generated coords are the view direction: z -1 (down) .. 1 (up), 0 = horizon


def set_sky(low, mid, top, strength, star):
    e = sky.color_ramp.elements
    e[0].position, e[1].position, e[2].position = 0.0, 0.18, 0.9
    e[0].color, e[1].color, e[2].color = low, mid, top
    bg.inputs["Strength"].default_value = strength
    STAR_K.inputs[1].default_value = star


def mixc(a, b, k):
    return [a[i] * (1 - k) + b[i] * k for i in range(3)] + [1.0]


NIGHT = (hexc("#3a6a74"), hexc("#16405a"), hexc("#06142a"))
PREDAWN = (hexc("#a88aa0"), hexc("#5a5880"), hexc("#1c2448"))
FAJR = (hexc("#f2dcd2"), hexc("#b4a8c4"), hexc("#4a5a8a"))

# ================================================================== camera
cd = bpy.data.cameras.new("cam")
cd.sensor_fit = "VERTICAL"
cd.sensor_height = 24.0
cd.clip_start = 0.05
cd.clip_end = 1500
cam = bpy.data.objects.new("cam", cd)
sc.collection.objects.link(cam)
sc.camera = cam
TO_B = Matrix(((1, 0, 0), (0, 0, -1), (0, 1, 0)))  # three -> Blender


def set_cam(c, focus, rng_):
    pos = Vector(c["pos"])
    at = Vector(c["at"])
    roll = R(c.get("roll", 0.0))
    upv = Vector((math.sin(roll), math.cos(roll), 0))
    z = (pos - at).normalized()  # three.js lookAt: camera looks down -z
    x = upv.cross(z)
    if x.length < 1e-6:
        x = Vector((1, 0, 0))
    x.normalize()
    y = z.cross(x)
    rot3 = Matrix((x, y, z)).transposed()
    rotb = TO_B @ rot3
    cam.matrix_world = Matrix.Translation(TO_B @ pos) @ rotb.to_4x4()
    fov = R(c["fov"])
    cd.lens = cd.sensor_height / (2 * math.tan(fov / 2))
    cd.dof.use_dof = rng_ < 40
    if cd.dof.use_dof:
        cd.dof.focus_distance = max(0.2, (Vector(focus) - pos).length)
        cd.dof.aperture_fstop = max(2.2, rng_ * 1.6)


# ================================================================== per-frame state
def smooth(k):
    k = min(1.0, max(0.0, k))
    return k * k * (3 - 2 * k)


def apply(st, w):
    place = st["place"]
    t = st["t"]
    coll("ghar").hide_render = place != "ghar"
    coll("masjid").hide_render = place != "masjid"
    if place == "ghar":
        dawn = st["dawn"]
        moonk = 1 - dawn * 0.6
        lo, mi, tp = (mixc(NIGHT[i], PREDAWN[i], dawn) for i in range(3))
        set_sky(lo, mi, tp, 1.2 + dawn * 1.2, 1.6 * (1 - dawn) + 0.2)
        cloud = 0.85 + 0.15 * math.sin(t * 0.35)
        G_SUN.data.energy = 0.7 * moonk + 0.5 * dawn
        G_SUN.data.color = mixc((0.86, 0.96, 0.9), (0.84, 0.8, 0.95), dawn)[:3]
        G_SHAFT.data.energy = 2200 * cloud * (0.55 + moonk * 0.45)
        G_SHAFT.data.color = mixc((0.88, 1.0, 0.94), (0.86, 0.78, 1.0), dawn)[:3]
        G_DOOR.data.energy = 60 + dawn * 120
        G_DOOR.data.color = mixc((0.66, 0.86, 0.8), (0.8, 0.74, 0.94), dawn)[:3]
        moon.hide_render = dawn > 0.95
        # the curtain sways; the mat corner; the lid; the ripple; palms; dust in the shaft
        cu = math.sin(t * 1.4) * 0.08 + math.sin(t * 3.1) * 0.03
        CUR_PIV.rotation_euler = (cu, 0, cu * 0.3)
        MAT_PIV.rotation_euler = (st["mat"] * 1.05, 0, 0)  # three rot X by -mat*1.05 (near corner lifts)
        lid = st["lid"]
        LID.location = V(MATKA[0] + lid * 0.27, 0.8 + lid * 0.3, MATKA[2])
        LID.rotation_euler = (0, lid * 1.1, 0)
        for i, ring in enumerate(RINGS):
            ph = (t * 0.9 + i / 3) % 1
            r = 0.02 + ph * 0.28
            ring.scale = (r, r, 1)
            ring.hide_render = st["ripple"] < 0.5
            ring.active_material.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 3.0 * (1 - ph)
        for k, pv in enumerate(GHAR_PALMS):
            pv.rotation_euler = (R(1.6 * math.sin(t * 0.7 + k)), R(1.2 * math.cos(t * 0.53 + k)), R(1.0 * math.sin(t * 0.3 + k)))
        a0 = V(HX, roofY, HZ)
        a1 = V(*MAT)
        for o, u, vv, sp, ph in MOTES:
            p = a0.lerp(a1, (u + t * 0.01 * sp) % 1)
            o.location = p + Vector((0.14 * math.sin(ph + t * 0.3 * sp), 0.14 * math.cos(ph * 1.3 + t * 0.21), 0.06 * math.sin(t * 0.5 + ph)))
    else:
        L = 0.55 + st["light"] * 0.45
        lo, mi, tp = (mixc(PREDAWN[i], FAJR[i], L) for i in range(3))
        set_sky(lo, mi, tp, 1.4 + st["light"] * 1.0, 0.0)
        M_SUN.data.energy = 1.5 + st["light"] * 2.5
        for gp in M_GAP:
            gp.data.energy = 900 + st["light"] * 1500
        lev = 1 - st["light"] * 0.5
        for lt, fl, i in LAMPS:
            f = lev * (1 + math.sin(t * 11 + i) * 0.06 + math.sin(t * 23 + i * 2) * 0.04)
            lt.data.energy = 25 * f
            fl.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 40 * f
        for k, pv in enumerate(MASJID_PALMS):
            pv.rotation_euler = (R(1.4 * math.sin(t * 0.6 + k)), R(1.1 * math.cos(t * 0.5 + k)), 0)
    acts = st["actors"]
    for i, o in enumerate(PROX):
        if i < len(acts):
            a = acts[i]
            h = max(0.4, a["h"])
            o.hide_render = False
            o.scale = (1, 1, h)
            o.location = V(a["at"][0], a["at"][1] + h / 2, a["at"][2])
        else:
            o.hide_render = True
    set_cam(st["cam"], st["focus"], st["range"])
    sc.render.resolution_x = w
    sc.render.resolution_y = int(round(w * 16 / 9 / 2) * 2)


# ================================================================== render + grade (as the toon sample)
r = sc.render
r.engine = "CYCLES"
cy = sc.cycles
cy.device = "CPU"
cy.samples = SAMPLES
cy.use_adaptive_sampling = True
cy.adaptive_threshold = 0.03
cy.use_denoising = True
cy.denoiser = "OPENIMAGEDENOISE"
cy.max_bounces = 6
cy.diffuse_bounces = 3
cy.glossy_bounces = 2
cy.transmission_bounces = 2
cy.volume_bounces = 0
cy.caustics_reflective = False
cy.caustics_refractive = False
cy.sample_clamp_indirect = 6.0
cy.volume_step_rate = 4.0
r.use_persistent_data = True
r.use_motion_blur = False
sc.view_settings.view_transform = "AgX"
sc.view_settings.look = "AgX - Medium High Contrast"
sc.view_settings.exposure = EXPO
sc.use_nodes = True
nt = sc.node_tree
for n in list(nt.nodes):
    nt.nodes.remove(n)
rl = nt.nodes.new("CompositorNodeRLayers")
gl = nt.nodes.new("CompositorNodeGlare")
gl.glare_type = "FOG_GLOW"
gl.quality = "HIGH"
gl.threshold = 1.5
gl.size = 7
gl.mix = -0.6
cb_ = nt.nodes.new("CompositorNodeColorBalance")
cb_.correction_method = "LIFT_GAMMA_GAIN"
cb_.lift = (0.99, 1.0, 1.01)
cb_.gamma = (1.0, 1.0, 0.99)
cb_.gain = (1.03, 1.02, 0.97)
comp = nt.nodes.new("CompositorNodeComposite")
nt.links.new(rl.outputs["Image"], gl.inputs["Image"])
nt.links.new(gl.outputs["Image"], cb_.inputs["Image"])
nt.links.new(cb_.outputs["Image"], comp.inputs["Image"])
r.image_settings.file_format = "PNG"
r.image_settings.color_mode = "RGB"
os.makedirs(OUT, exist_ok=True)
if arg("--save", ""):
    apply(CAMS["frames"][0], W)
    bpy.ops.wm.save_as_mainfile(filepath=arg("--save", ""))

for item in todo:
    if item == "thumb":
        st_ = CAMS["thumb"]
        apply(st_, TW)
        cy.samples = max(SAMPLES, 48)
        r.filepath = os.path.join(os.path.abspath(OUT), "thumb.png")
    else:
        n = int(item)
        if n < 1 or n > FRAMES:
            continue
        apply(CAMS["frames"][n - 1], W)
        cy.samples = SAMPLES
        r.filepath = os.path.join(os.path.abspath(OUT), "f%04d.png" % n)
    sc.frame_set(1)
    bpy.ops.render.render(write_still=True)
    print("Fra:%s Finished" % item, flush=True)
print("DONE", SPEC)
