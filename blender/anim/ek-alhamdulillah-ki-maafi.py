# Ek Alhamdulillah ki Maafi, toon set (owner, 2026-12-17: "character 1080p and background 240 hi rakho"). The 2D
# puppets of EkAlhamdulillahKiMaafi.tsx (1080p) stand on these Blender Cycles plates (240p), rendered from the exact
# per-frame camera that the .cams.ts next to this file exports. One set, a Baghdad bazaar lane (mud-brick and plaster
# shops in two rows, carved lintels, cloth awnings, a second storey of wooden lattice balconies, a dome and a minaret
# far up the lane), in three moods:
#   fire  the bazaar burning at night: flames in the shop mouths and on the roofs, smoke, rising embers, orange light;
#         Sari's shop and the one beside it stand untouched (the story)
#   lamp  thirty years later, night: inside Sari's shop by one clay lamp; the bazaar outside rebuilt and dark
#   dawn  the rebuilt bazaar at sunrise, warm light, awnings up
# The look of the toon sample (samples/toon-mahal): numpy-drawn materials, soft bevels, hand-made wobble, haze, AgX.
# Nothing depicts Allah, angels or a Prophet; no 3D people (the people are the 2D puppets).
# Three.js (x, y up, z) is Blender (x, -z, y). Invisible proxies at the puppet spots cast real shadows.
#
#   blender -b -P blender/anim/ek-alhamdulillah-ki-maafi.py -- --out DIR --w 240 --samples 24 --frames 1-1320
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

FRAMES = 1320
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
        json.dump({"frames": {}, "note": "ek-alhamdulillah-ki-maafi uses Puppets3D on the three.js camera"}, fh)
    print("ANCHORS skipped (camera-matched film)")
    sys.exit(0)

OUT = arg("--out", "out/ek-alhamdulillah")
W = arg("--w", 240)
TW = arg("--thumbw", 1080)
SAMPLES = arg("--samples", 24)
EXPO = arg("--expo", 0.5)
CHEAP = arg("--cheap", 0)
SPEC = arg("--frames", "1-%d" % FRAMES)
if SPEC.startswith("L:"):
    todo = [x.strip() for x in SPEC[2:].split(",") if x.strip()]
else:
    a, b = (int(x) for x in SPEC.split("-"))
    todo = [str(n) for n in range(a, b + 1)]
    if a == 1:
        todo.append("thumb")
CAMS = json.load(open(arg("--cams", os.path.join(HERE, "ek-alhamdulillah-ki-maafi.cams.json"))))
random.seed(13)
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


CUR = ["set"]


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


M = {
    "wall": band_mat(mat_img("wall", plaster(dark="#9a7650", light="#e2c49a", seed=1), scale=(0.8, 0.8, 0.8), rough=0.92, bump=0.35), 0.55),
    "wall2": band_mat(mat_img("wall2", plaster(dark="#a8947a", light="#eee0c6", seed=2, cracks=8), scale=(0.8, 0.8, 0.8), rough=0.9, bump=0.3), 0.55, tint="#7a6046"),
    "wall3": band_mat(mat_img("wall3", plaster(dark="#a07464", light="#e8c4aa", seed=3, cracks=12), scale=(0.8, 0.8, 0.8), rough=0.92, bump=0.35), 0.55, tint="#6a3e30"),
    "inner": mat_img("inner", plaster(dark="#7a5a3c", light="#c8a47a", seed=4, cracks=14), scale=(0.9, 0.9, 0.9), rough=0.95, bump=0.35),
    "char": mat_img("char", plaster(dark="#140e0a", light="#4a3a2e", straw="#5a4030", seed=5, cracks=24), scale=(0.8, 0.8, 0.8), rough=0.98, bump=0.6),
    "bricks": mat_img("bricks", bricks(), scale=(0.8, 0.8, 0.8), rough=0.93, bump=0.45),
    "paving": mat_img("paving", bricks(seed=14), scale=(0.45, 0.45, 0.45), rough=0.9, bump=0.5),
    "earth": mat_img("earth", earth(), scale=(0.35, 0.35, 0.35), rough=0.97, bump=0.5),
    "carved": mat_img("carved", carved_band(), scale=(2.0, 2.0, 2.0), rough=0.8, bump=0.9),
    "lattice": mat_img("lattice", weave(reps=22, c1="#6a4426", c2="#3a2414", edge="#1e120a", seed=17), scale=(2.2, 2.2, 2.2), rough=0.7, bump=0.8),
    "plank": clay_mat("plank", "#7a5634", rough=0.75),
    "beam": clay_mat("beam", "#5e4028", rough=0.8),
    "wood": mat_simple("wood", "#4a3220", rough=0.8),
    "rope": mat_simple("rope", "#8a6a3a", rough=1.0),
    "niche": mat_simple("niche", "#2a1e14", rough=1.0),
    "sack": mat_img("sack", burlap(), scale=(1.4, 1.4, 1.4), rough=1.0, bump=0.4, sheen=0.5),
    "dari": mat_img("dari", cloth_border(base="#7a2a22", line="#d8b060", dot="#2a3a5a", seed=22, reps=2), coord="Generated", proj="FLAT", rough=0.9, bump=0.15, sheen=0.6),
    "awn1": mat_img("awn1", cloth_border(base="#b8862a", line="#5a2a1a", dot="#e8d8a8", seed=23, reps=3), coord="Generated", proj="FLAT", rough=0.85, bump=0.1, sheen=0.6),
    "awn2": mat_img("awn2", cloth_border(base="#2f5a6a", line="#d8c08a", dot="#8a3a2a", seed=24, reps=3), coord="Generated", proj="FLAT", rough=0.85, bump=0.1, sheen=0.6),
    "awn3": mat_img("awn3", cloth_border(base="#8a2a2a", line="#e8d098", dot="#2a4a3a", seed=25, reps=3), coord="Generated", proj="FLAT", rough=0.85, bump=0.1, sheen=0.6),
    "bolt1": mat_simple("bolt1", "#2a5a8a", rough=0.7, sheen=0.6),
    "bolt2": mat_simple("bolt2", "#c8a040", rough=0.7, sheen=0.6),
    "bolt3": mat_simple("bolt3", "#8a2a4a", rough=0.7, sheen=0.6),
    "jar": clay_mat("jar", "#a25a32", band="#e8d0a0", band_z=(0.42, 0.5)),
    "jar2": clay_mat("jar2", "#4a6a7a", band="#e8e0c8", band_z=(0.3, 0.36)),
    "clay": clay_mat("clay", "#9a5a38"),
    "brass": mat_simple("brass", "#c8942a", rough=0.28, metal=1.0),
    "spice_r": clay_mat("spice_r", "#b8401a", rough=0.95),
    "spice_y": clay_mat("spice_y", "#d8a020", rough=0.95),
    "spice_g": clay_mat("spice_g", "#6a7a2a", rough=0.95),
    "spice_b": clay_mat("spice_b", "#6a3a1e", rough=0.95),
    "dome": mat_simple("dome", "#2f7a8a", rough=0.25, coat=0.6),
    "gold": mat_simple("gold", "#d8a83a", rough=0.3, metal=1.0),
    "water": mat_simple("water", "#0a0e10", rough=0.04),
    "trunk": mat_img("trunk", trunk(), scale=(1.5, 1.5, 0.6), rough=0.9, bump=0.8),
    "frond": mat_simple("frond", "#2f6a3a", rough=0.6, sheen=0.4),
    "frond2": mat_simple("frond2", "#4a8a3a", rough=0.6, sheen=0.4),
    "dates": mat_simple("dates", "#b85a1a", rough=0.35, coat=0.4),
    "town": band_mat(mat_img("town", plaster(dark="#7a6a5a", light="#c8b49a", seed=30), scale=(0.3, 0.3, 0.3), rough=0.95, bump=0.2), 0.6),
}
WALLS = [M["wall"], M["wall2"], M["wall3"]]
AWNS = [M["awn1"], M["awn2"], M["awn3"]]


def flame_mat(name, hot=1.0):
    """Emission flame: white-yellow core at the bottom, deep orange at the top, ragged noisy edges (4D noise, W = time)."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.remove(nt.nodes["Principled BSDF"])
    out = nt.nodes["Material Output"]
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Generated"], sep.inputs[0])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    e = ramp.color_ramp.elements
    e[0].position, e[0].color = 0.0, hexc("#fff4c0")
    e[1].position, e[1].color = 1.0, hexc("#b8300a")
    mid = e.new(0.42)
    mid.color = hexc("#ff9a2a")
    nt.links.new(sep.outputs["Z"], ramp.inputs[0])
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Strength"].default_value = 14.0 * hot
    nt.links.new(ramp.outputs[0], em.inputs["Color"])
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.noise_dimensions = "4D"
    nz.inputs["Scale"].default_value = 2.6
    nz.inputs["Detail"].default_value = 3.0
    nt.links.new(tc.outputs["Object"], nz.inputs["Vector"])
    # fac = clamp((noise - 0.32 - z * 0.35) * 7)
    m1 = nt.nodes.new("ShaderNodeMath")
    m1.operation = "MULTIPLY"
    m1.inputs[1].default_value = 0.35
    nt.links.new(sep.outputs["Z"], m1.inputs[0])
    m2 = nt.nodes.new("ShaderNodeMath")
    m2.operation = "SUBTRACT"
    nt.links.new(nz.outputs["Fac"], m2.inputs[0])
    nt.links.new(m1.outputs[0], m2.inputs[1])
    m3 = nt.nodes.new("ShaderNodeMath")
    m3.operation = "SUBTRACT"
    m3.inputs[1].default_value = 0.3
    nt.links.new(m2.outputs[0], m3.inputs[0])
    m4 = nt.nodes.new("ShaderNodeMath")
    m4.operation = "MULTIPLY"
    m4.use_clamp = True
    m4.inputs[1].default_value = 7.0
    nt.links.new(m3.outputs[0], m4.inputs[0])
    tr_ = nt.nodes.new("ShaderNodeBsdfTransparent")
    mx = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(m4.outputs[0], mx.inputs["Fac"])
    nt.links.new(tr_.outputs[0], mx.inputs[1])
    nt.links.new(em.outputs[0], mx.inputs[2])
    nt.links.new(mx.outputs[0], out.inputs["Surface"])
    return m, em, nz


# ================================================================== the bazaar lane
CUR[0] = "set"
H = 3.0  # shop height (the upper storey sits on it)
H2 = 2.6
FL = 0.22  # raised shop floor (chabutra)
LEFT = [(6.0, "a"), (3.0, "a"), (0.0, "sari"), (-3.0, "burn"), (-6.0, "burn"), (-9.0, "burn"), (-12.0, "a"), (-15.0, "a")]
RIGHT = [(7.5, "a"), (4.5, "a"), (1.5, "burn"), (-1.5, "burn"), (-4.5, "burn"), (-7.5, "burn"), (-10.5, "a"), (-13.5, "a")]
FIRE_ONLY = []  # shown only in the fire mood
NOT_FIRE = []  # hidden in the fire mood (burnt awnings and goods)
LAMP_ONLY = []  # the closed shutters at night (lamp mood)
BURN_SWAP = []  # (object, normal material): turned to char in the fire mood
FLAMES = []  # (object, emission node, noise node, base scale, phase)
FIRE_L = []  # (light, base energy, phase)
rng = random.Random(5)

bm = bmesh.new()
bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=90)
put(new_obj("ground", bm, [M["earth"]], smooth=False, sub=0))
box3("lane", (0, 0.012, -4.0), (4.0, 0.024, 30.0), M["paving"], bevel=0)
box3("gutter", (0, 0.026, -4.0), (0.22, 0.01, 30.0), M["niche"], bevel=0)


def goods(side, zc, kind, burn, sari=False):
    """Things in a shop: sacks with heaps of spice, jars on shelves, cloth bolts."""
    objs = []
    xb = side * 4.82
    for k, y in enumerate((0.95, 1.55, 2.15)):  # shelves on the back wall
        objs.append(box3("shelf", (xb, y, zc), (0.36, 0.05, 2.4), M["plank"], bevel=0.01))
        for j in range(5 if sari else 4):
            z = zc - 1.0 + j * (2.0 / (4 if sari else 3))
            if kind == "cloth" and k > 0:
                objs.append(cyl3("bolt", (xb + side * 0.02, y + 0.12, z), 0.1, 0.34, M["bolt%d" % (1 + (j + k) % 3)], axis="x", segs=14, bevel=0.01))
            else:
                objs.append(lathe3("jar", POT, M["jar" if (j + k) % 2 else "jar2"], (xb, y + 0.025, z), s=0.32 + 0.06 * ((j + k) % 3)))
    heaps = [("spice_r", -0.85), ("spice_y", -0.35)] if not sari else [("spice_r", -0.95), ("spice_y", -0.55)]
    if kind != "cloth":
        for nm, dz in heaps:  # baskets of spice at the shop mouth
            x = side * 2.32
            objs.append(lathe3("basket", [(0.16, 0.0), (0.24, 0.05), (0.27, 0.22)], M["sack"], (x, FL, zc + dz), segs=20, sub=0))
            objs.append(cyl3("heap", (x, FL + 0.27, zc + dz), 0.25, 0.22, M[nm], r2=0.03, segs=18, bevel=0.0))
    for i in range(2):  # sacks in the back corners
        objs.append(box3("sack", (side * 4.35, FL + 0.32, zc + (1.0 if i else -0.95)), (0.45, 0.64, 0.42), M["sack"], bevel=0.08, wob=0.04, cuts=3, roty=0.3 * i))
    if burn:
        NOT_FIRE.extend(objs)
    return objs


def shop(side, zc, kind, idx):
    burn = kind == "burn"
    wm = WALLS[idx % 3]
    sx = side
    back = box3("back", (sx * 5.15, H / 2, zc), (0.3, H, 3.0), M["inner"], bevel=0.04, wob=0.015, cuts=4)
    ceil = box3("ceil", (sx * 3.5, H - 0.05, zc), (3.0, 0.1, 2.7), M["beam"], bevel=0.01)
    floor = box3("chabutra", (sx * 3.5, FL / 2, zc), (3.0, FL, 2.62), M["plank"], bevel=0.02)
    lint = box3("lintel", (sx * 2.15, H - 0.3, zc), (0.3, 0.6, 2.62), wm, bevel=0.04, wob=0.01, cuts=3)
    band = box3("lintel_band", (sx * 1.99, H - 0.32, zc), (0.02, 0.3, 2.3), M["carved"], bevel=0)
    for i in range(3):
        cyl3("ceil_beam", (sx * 3.5, H - 0.16, zc - 0.9 + i * 0.9), 0.06, 3.0, M["beam"], axis="x", segs=8)
    up = box3("upper", (sx * 3.65, H + H2 / 2, zc), (3.3, H2, 3.0), wm, bevel=0.05, wob=0.02, cuts=5)
    par = box3("parapet", (sx * 2.1, H + H2 + 0.18, zc), (0.3, 0.36, 3.0), wm, bevel=0.04)
    for dz in (-0.6, 0.6):  # upper windows (dark, arched)
        box3("win", (sx * 1.985, H + 1.2, zc + dz), (0.04, 0.8, 0.5), M["niche"], bevel=0)
        cyl3("win_arch", (sx * 1.985, H + 1.6, zc + dz), 0.25, 0.04, M["niche"], axis="x", segs=20, smooth=False)
    if idx % 2 == 0:  # a wooden lattice balcony over the lane
        box3("balc", (sx * 1.72, H + 1.15, zc), (0.5, 1.3, 1.9), M["lattice"], bevel=0.02)
        box3("balc_base", (sx * 1.72, H + 0.45, zc), (0.62, 0.12, 2.0), M["beam"], bevel=0.02)
        box3("balc_top", (sx * 1.72, H + 1.85, zc), (0.62, 0.1, 2.0), M["beam"], bevel=0.02)
    # the awning: striped cloth on two wooden brackets
    aw = box3("awning", (sx * 1.45, H - 0.8, zc), (1.15, 0.025, 2.5), AWNS[(idx + (1 if side > 0 else 0)) % 3], bevel=0, rotz=sx * 0.32)
    br = [box3("bracket", (sx * 1.6, H - 1.05, zc + dz), (0.8, 0.06, 0.06), M["wood"], bevel=0.01, rotz=-sx * 0.55) for dz in (-1.15, 1.15)]
    if burn:
        NOT_FIRE.extend([aw] + br)
        for o in (back, ceil, floor, lint, up, par):
            BURN_SWAP.append((o, o.data.materials[0]))
    # night: closed wooden shutters (every shop but Sari's)
    if kind != "sari":
        sh_ = box3("shutter", (sx * 2.06, (H - 0.6) / 2 + 0.02, zc), (0.06, H - 0.62, 2.6), M["plank"], bevel=0.01)
        LAMP_ONLY.append(sh_)
        for dz in (-0.65, 0.0, 0.65):
            LAMP_ONLY.append(box3("shutter_bar", (sx * 2.1, (H - 0.6) / 2, zc + dz), (0.03, H - 0.7, 0.05), M["wood"], bevel=0))
    goods(side, zc, "cloth" if idx % 3 == 1 else "spice", burn, sari=kind == "sari")
    if burn:
        # fire: in the shop mouth, at the upper windows, on the roof; two lights
        for k, (dx, y, dz, hgt) in enumerate(((2.7, FL, -0.75, 1.9), (3.3, FL, 0.25, 2.3), (2.5, FL, 0.95, 1.6), (2.15, H + 0.85, -0.6, 1.1), (2.15, H + 0.85, 0.6, 1.0), (3.4, H + H2, -0.6, 2.2), (3.9, H + H2, 0.55, 2.6))):
            fm, em, nz = flame_mat("flame", 1.0 if k < 3 else 0.8)
            bm = bmesh.new()
            bmesh.ops.create_uvsphere(bm, u_segments=14, v_segments=10, radius=0.5)
            for v in bm.verts:
                v.co.z += 0.5
                v.co.x *= 1.0 - 0.55 * max(0.0, v.co.z - 0.4)  # narrower to the tip
                v.co.y *= 1.0 - 0.55 * max(0.0, v.co.z - 0.4)
            o = new_obj("flame", bm, [fm], smooth=True, sub=0)
            sc_ = (0.55 * hgt / 1.8 + 0.25, 0.55 * hgt / 1.8 + 0.25, hgt)
            o.location = V(sx * dx, y, zc + dz)
            o.scale = sc_
            hide_from_shadows(o)
            o.visible_diffuse = False
            put(o)
            FIRE_ONLY.append(o)
            FLAMES.append((o, em, nz, sc_, rng.uniform(0, 6.28)))
        FIRE_L.append((light("fireL", "POINT", V(sx * 2.7, 1.4, zc), None, 320, (1.0, 0.42, 0.12), size=0.6), 320, rng.uniform(0, 6.28)))
        FIRE_L.append((light("fireR", "POINT", V(sx * 3.4, H + H2 + 1.2, zc), None, 350, (1.0, 0.36, 0.1), size=0.8), 350, rng.uniform(0, 6.28)))
        # a fallen burnt beam
        fb = cyl3("fallen", (sx * 1.6, 0.18, zc + 0.4), 0.09, 1.8, M["char"], axis="x", segs=8)
        fb.rotation_euler = (R(12), R(78), R(24))
        FIRE_ONLY.append(fb)
    return zc


# piers between the shops (each once), with a carved strip on the front
for side, row in ((-1, LEFT), (1, RIGHT)):
    zs = sorted({round(z + d, 3) for z, _ in row for d in (-1.5, 1.5)})
    for i, zp in enumerate(zs):
        box3("pier", (side * 3.5, H / 2, zp), (3.0, H, 0.4), WALLS[i % 3], bevel=0.05, wob=0.02, cuts=4)
        box3("pier_strip", (side * 1.99, 1.4, zp), (0.02, 2.4, 0.26), M["carved"], bevel=0)
    for i, (zc, kind) in enumerate(row):
        shop(side, zc, kind, i + (0 if side < 0 else 1))

# Sari's shop: a dari on the chabutra, the hanging balance, the lamp (lamp mood)
box3("dari", (-3.45, FL + 0.006, 0.05), (2.3, 0.012, 2.2), M["dari"], bevel=0.002)
cyl3("bal_rod", (-3.9, 2.55, -0.85), 0.008, 0.6, M["rope"], segs=4)
cyl3("bal_bar", (-3.9, 2.25, -0.85), 0.012, 0.6, M["brass"], axis="z", segs=8)
for dz in (-0.28, 0.28):
    cyl3("bal_str", (-3.9, 2.05, -0.85 + dz), 0.004, 0.4, M["rope"], segs=4)
    lathe3("bal_pan", [(0.0, 0.0), (0.11, 0.01), (0.14, 0.04)], M["brass"], (-3.9, 1.84, -0.85 + dz), segs=20, sub=0)
LAMP = (-3.12, FL, 0.42)
lathe3("lamp_tray", [(0.0, 0.0), (0.12, 0.0), (0.14, 0.02)], M["brass"], LAMP, segs=20, sub=0)
lathe3("lamp", [(0.03, 0.0), (0.07, 0.02), (0.075, 0.05), (0.04, 0.07)], M["clay"], (LAMP[0], LAMP[1] + 0.02, LAMP[2]), segs=18, sub=0)
LAMP_FM = mat_simple("lamp_fl", "#ffc070", emit="#ffb050", es=40.0).copy()
bm = bmesh.new()
bmesh.ops.create_uvsphere(bm, u_segments=10, v_segments=8, radius=0.018)
LAMP_FL = new_obj("lamp_flame", bm, [LAMP_FM], smooth=True, sub=0)
LAMP_FL.location = V(LAMP[0] + 0.06, LAMP[1] + 0.12, LAMP[2])
LAMP_FL.scale = (1, 1, 1.9)
hide_from_shadows(LAMP_FL)
put(LAMP_FL)
LAMP_L = light("lampL", "POINT", V(LAMP[0] + 0.06, LAMP[1] + 0.2, LAMP[2]), None, 30, (1.0, 0.66, 0.36), size=0.04)
LAMP_FILL = light("lampFill", "AREA", V(-3.0, 2.4, 0.2), V(-3.6, 0, 0.0), 14, (1.0, 0.7, 0.45), size=1.6)
# shelves with jars and a hanging cloth on both side walls of Sari's shop (seen behind him in the close shots)
for sz in (-1.22, 1.22):
    for k, y in enumerate((1.05, 1.65)):
        box3("sshelf", (-3.75, y, sz), (1.9, 0.05, 0.3), M["plank"], bevel=0.01)
        for j in range(4):
            lathe3("sjar", POT, M["jar" if (j + k) % 2 else "jar2"], (-4.45 + j * 0.45, y + 0.025, sz), s=0.3 + 0.06 * ((j + k + (sz > 0)) % 3))
    box3("scloth", (-2.75, 1.9, sz * 1.04), (0.7, 1.1, 0.02), M["awn3" if sz > 0 else "awn2"], bevel=0)

# the ends of the lane: a gate with a dome and a minaret beyond (far, -z), a house across the near end (+z)
for sx in (-1, 1):
    box3("gate_tower", (sx * 2.9, 3.6, -17.6), (1.7, 7.2, 1.7), M["bricks"], bevel=0.06, wob=0.03, cuts=5)
    box3("gate_cap", (sx * 2.9, 7.35, -17.6), (2.0, 0.3, 2.0), M["wall2"], bevel=0.04)
box3("gate_top", (0, 5.6, -17.6), (4.2, 1.8, 1.2), M["bricks"], bevel=0.05, wob=0.02, cuts=4)
box3("gate_band", (0, 5.6, -16.98), (3.6, 0.5, 0.02), M["carved"], bevel=0)
cyl3("gate_arch", (0, 4.7, -17.0), 1.15, 0.05, M["niche"], axis="z", segs=32, smooth=False)
cyl3("drum", (-2.5, 4.0, -26), 3.2, 8.0, M["wall2"], segs=32)
bm = bmesh.new()
bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=16, radius=3.4)
dome = new_obj("dome", bm, [M["dome"]], smooth=True, sub=0)
dome.location = V(-2.5, 8.0, -26)
dome.scale = (1, 1, 1.15)
put(dome)
cyl3("finial", (-2.5, 12.3, -26), 0.08, 1.4, M["gold"], segs=8)
cyl3("minaret", (4.2, 8.0, -23), 0.75, 16.0, M["bricks"], r2=0.6, segs=20)
cyl3("min_balc", (4.2, 13.2, -23), 1.05, 0.25, M["wall2"], segs=20)
cyl3("min_top", (4.2, 16.4, -23), 0.45, 1.6, M["wall2"], segs=16)
box3("end_house", (0, 3.2, 10.8), (12, 6.4, 1.0), M["wall3"], bevel=0.06, wob=0.03, cuts=6)
box3("end_door", (0.4, 1.1, 10.28), (1.1, 2.2, 0.04), M["plank"], bevel=0.01)
for x in (-2.4, 2.6):
    box3("end_win", (x, 4.2, 10.28), (0.7, 1.0, 0.04), M["niche"], bevel=0)
# washing lines and cloths across the lane where it is not burning
# (the near line hangs right in front of the high wide of the fire, where its unlit cloths read as black boxes: not
# in the fire mood)
for z in (5.4, -12.8):
    hl = [cyl3("line", (0, H + 1.9, z), 0.008, 4.4, M["rope"], axis="x", segs=4)]
    for i in range(4):
        hl.append(box3("hang", (-1.4 + i * 0.95, H + 1.55, z), (0.55, 0.7, 0.01), AWNS[i % 3], bevel=0))
    if z > 0:
        NOT_FIRE.extend(hl)
# a handcart near the end
box3("cart", (1.3, 0.55, 6.3), (1.0, 0.12, 1.6), M["plank"], bevel=0.02, roty=0.2)
for dz in (-0.5, 0.5):
    cyl3("wheel", (1.85, 0.4, 6.3 + dz), 0.4, 0.08, M["wood"], axis="x", segs=20)
# palms over the roofs; the town beyond the rows
PALMS = [palm("pa%d" % i, (sx * (7.2 + rng.uniform(0, 1.5)), 0, z), 9.0 + rng.uniform(0, 2), 3 + i, (rng.uniform(-0.05, 0.05), rng.uniform(-0.05, 0.05))) for i, (sx, z) in enumerate(((-1, 4.5), (1, -2.0), (-1, -10.5), (1, 9.0), (1, -14.0)))]
for i in range(18):
    sx = 1 if i % 2 else -1
    z = -24 + (i // 2) * 4.2 + rng.uniform(0, 2)
    h = 6.0 + rng.uniform(0, 3.5)
    box3("town%d" % i, (sx * (9.5 + rng.uniform(0, 4)), h / 2, z), (4.0 + rng.uniform(0, 2), h, 4.0), M["town"], bevel=0.08, wob=0.05, cuts=3)
# puddles from the buckets (fire mood)
for i, (x, z, r_) in enumerate(((0.75, -3.9, 0.5), (1.15, -4.9, 0.35), (0.2, -2.6, 0.3))):
    p_ = cyl3("puddle", (x, 0.03, z), r_, 0.004, M["water"], segs=24, smooth=False)
    p_.scale = (1.0, 0.7, 1.0)
    FIRE_ONLY.append(p_)

# ---------------- the fire's smoke, glow and embers
SMOKE = []


def smoke_box(name, p, s, dens, color):
    o = box3(name, p, s, mat_simple("dummy", "#ffffff"), bevel=0)
    vm = bpy.data.materials.new(name + "M")
    vm.use_nodes = True
    nt = vm.node_tree
    nt.nodes.remove(nt.nodes["Principled BSDF"])
    pv = nt.nodes.new("ShaderNodeVolumePrincipled")
    pv.inputs["Color"].default_value = hexc(color)
    pv.inputs["Anisotropy"].default_value = 0.3
    tc = nt.nodes.new("ShaderNodeTexCoord")
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.noise_dimensions = "4D"
    nz.inputs["Scale"].default_value = 0.9
    nz.inputs["Detail"].default_value = 4.0
    nt.links.new(tc.outputs["Object"], nz.inputs["Vector"])
    mr = nt.nodes.new("ShaderNodeMapRange")
    mr.inputs["From Min"].default_value = 0.42
    mr.inputs["From Max"].default_value = 0.72
    mr.inputs["To Min"].default_value = 0.0
    mr.inputs["To Max"].default_value = dens
    nt.links.new(nz.outputs["Fac"], mr.inputs["Value"])
    nt.links.new(mr.outputs[0], pv.inputs["Density"])
    nt.links.new(pv.outputs[0], nt.nodes["Material Output"].inputs["Volume"])
    o.data.materials.clear()
    o.data.materials.append(vm)
    o.visible_shadow = False
    FIRE_ONLY.append(o)
    SMOKE.append(nz)
    return o


if not CHEAP:
    smoke_box("smoke_hi", (0.8, 7.0, -5.0), (13.0, 5.0, 13.0), 0.16, "#4a3e36")
    smoke_box("smoke_lane", (0.3, 2.6, -6.5), (4.2, 5.2, 11.0), 0.05, "#4a3a32")
EMB = []
emm = mat_simple("ember", "#ffb040", emit="#ffa030", es=60.0)
for k in range(90):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=1, radius=0.012)
    o = new_obj("ember", bm, [emm], smooth=True, sub=0)
    hide_from_shadows(o)
    put(o)
    FIRE_ONLY.append(o)
    side = 1 if k % 2 else -1
    EMB.append((o, side * rng.uniform(0.2, 3.5), rng.uniform(-9.5, 2.5), rng.uniform(0, 7), rng.uniform(0.5, 1.6), rng.uniform(0, 6.28)))
GLOW = light("glow", "AREA", V(0.4, 3.4, -5.0), V(0.4, 9, -5.0), 1200, (1.0, 0.4, 0.12), size=8.0)  # lights the smoke from below
FACE = light("facefire", "POINT", V(0.9, 1.8, -1.2), None, 140, (1.0, 0.5, 0.2), size=0.8)  # the burning shops across the lane on Sari
FIRE_L.append((GLOW, 1200, 1.3))
FIRE_L.append((FACE, 140, 2.1))
# moon / sun, sky fill
SUN = light("sun", "SUN", V(0, 10, 0), None, 0.3, (0.6, 0.7, 1.0), size=1.5)
FILL = light("skyfill", "AREA", V(0, 7.5, 1.0), V(0, 0, 1.0), 120, (0.55, 0.65, 0.9), size=10.0)
HAZE = None
if not CHEAP:
    HAZE, HAZE_N = volume_box("haze", (0, 2.6, -3.0), (4.0, 5.2, 26.0), 0.008, "#f4e4d0", 0.4)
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


def smooth(k):
    k = min(1.0, max(0.0, k))
    return k * k * (3 - 2 * k)


FIRE_SKY = (hexc("#7a3214"), hexc("#2a1610"), hexc("#06060c"))
NIGHT_SKY = (hexc("#24365a"), hexc("#0e1a34"), hexc("#03060e"))
DAWN0 = (hexc("#c88a7a"), hexc("#6a6a8a"), hexc("#202848"))
DAWN1 = (hexc("#ffd8a8"), hexc("#f0b090"), hexc("#6a7aa8"))


def aim_sun(o, toward):
    """Point a sun lamp so its light comes FROM the three.js direction `toward`."""
    o.rotation_euler = (-V(*toward).normalized()).to_track_quat("-Z", "Y").to_euler()


def apply(st, w):
    mood = st["mood"]
    t = st["t"]
    fire = st["fire"]
    dawn = st["dawn"]
    isf = mood == "fire"
    for o in FIRE_ONLY:
        o.hide_render = not isf
    for o in NOT_FIRE:
        o.hide_render = isf
    for o in LAMP_ONLY:
        o.hide_render = mood != "lamp"
    for o, m in BURN_SWAP:
        o.data.materials[0] = M["char"] if isf else m
    LAMP_FL.hide_render = mood != "lamp"
    if isf:
        set_sky(FIRE_SKY[0], FIRE_SKY[1], FIRE_SKY[2], 1.0, 0.3)
        for o, em, nz, s0, ph in FLAMES:
            fl = 1 + 0.12 * math.sin(t * 9 + ph) + 0.08 * math.sin(t * 17 + ph * 2)
            o.scale = (s0[0] * (1 + 0.06 * math.sin(t * 7 + ph)), s0[1] * (1 + 0.06 * math.cos(t * 6 + ph)), s0[2] * (0.6 + 0.4 * fire) * fl)
            nz.inputs["W"].default_value = t * 1.6 + ph
            em.inputs["Strength"].default_value = 8.0 * fl
        for lt, e0, ph in FIRE_L:
            lt.data.energy = e0 * fire * (1 + 0.15 * math.sin(t * 11 + ph) + 0.1 * math.sin(t * 23 + ph * 1.7))
        for nz in SMOKE:
            nz.inputs["W"].default_value = t * 0.25
        for o, x, z, y0, sp, ph in EMB:
            y = (y0 + t * sp) % 7.0
            o.location = V(x + 0.3 * math.sin(t * 1.3 + ph + y), 0.3 + y, z + 0.3 * math.cos(t + ph))
            k = max(0.2, 1 - y / 7.0)
            o.scale = (k, k, k)
        aim_sun(SUN, (0.3, 0.6, 0.5))
        SUN.data.energy = 0.25
        SUN.data.color = (0.6, 0.7, 1.0)
        FILL.data.energy = 40
        FILL.data.color = (0.55, 0.5, 0.8)
        LAMP_L.data.energy = 0
        LAMP_FILL.data.energy = 0
        if HAZE:
            HAZE_N.inputs["Density"].default_value = 0.006
            HAZE_N.inputs["Color"].default_value = hexc("#8a6a58")
    else:
        for lt, e0, ph in FIRE_L:
            lt.data.energy = 0
        if mood == "lamp":
            set_sky(NIGHT_SKY[0], NIGHT_SKY[1], NIGHT_SKY[2], 0.7, 1.4)
            aim_sun(SUN, (0.5, 0.7, 0.4))
            SUN.data.energy = 0.4
            SUN.data.color = (0.62, 0.74, 1.0)
            FILL.data.energy = 30
            FILL.data.color = (0.5, 0.6, 0.9)
            fl = 1 + 0.07 * math.sin(t * 11) + 0.05 * math.sin(t * 23 + 1.3)
            LAMP_L.data.energy = 30 * fl
            LAMP_FILL.data.energy = 14 * fl
            LAMP_FM.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 40 * fl
            if HAZE:
                HAZE_N.inputs["Density"].default_value = 0.004
                HAZE_N.inputs["Color"].default_value = hexc("#d8e0f0")
        else:
            lo, mi, tp = (mixc(DAWN0[i], DAWN1[i], dawn) for i in range(3))
            set_sky(lo, mi, tp, 1.4 + dawn * 0.8, 0.0)
            aim_sun(SUN, (-0.18, 0.2 + dawn * 0.12, -1.0))
            SUN.data.energy = 2.0 + 2.6 * dawn
            SUN.data.color = (1.0, 0.8, 0.6)
            FILL.data.energy = 240
            FILL.data.color = (0.75, 0.8, 1.0)
            LAMP_L.data.energy = 0
            LAMP_FILL.data.energy = 0
            if HAZE:
                HAZE_N.inputs["Density"].default_value = 0.01
                HAZE_N.inputs["Color"].default_value = hexc("#ffe8c8")
    for k, pv in enumerate(PALMS):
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
