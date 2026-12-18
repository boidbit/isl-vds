# Toon studio-look sample (owner, 2026-12-16: "aese video banae ke kya loge... sample banao"): an ORIGINAL round-faced toon
# character in a richly decorated Mughal-style hall. Cycles: low sun through jaali windows into light haze, chandeliers,
# rim light, bounce, shallow depth of field, warm grade. Everything is built from code; the patterns (zellij tiles, carpet,
# jaali, brocade, block print, ceiling rosettes, marble) are drawn with numpy in patterns.py (no downloaded assets).
# 5 s @ 30 fps. Run:  blender -b -P samples/toon-mahal/toon_mahal.py -- --out DIR --w 1080 --samples 96 --frames 1-150
# (or python3.11 with `pip install bpy==4.2.0`). Frames are DIR/fNNNN.png.
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402  (bpy before bmesh for the pip module)
import bmesh
from mathutils import Matrix, Quaternion, Vector

import looks
import patterns as P
from common import hexc, link, mat_img, mat_simple, new_obj
from toon import Toon, lathe, sq

FRAMES = 150
argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []


def arg(n, d):
    return type(d)(argv[argv.index(n) + 1]) if n in argv else d


FRAMES = arg("--len", FRAMES)  # samples/toon-mahal-25d: 300 (10 s)
PEOPLE = arg("--people", 1)  # 0 = empty hall (a 2D puppet is composed on top later)
CAMS = arg("--cams", "")  # per-frame three.js camera JSON (samples/toon-mahal-25d/cams.json); "" = the sample's own move
OUT = arg("--out", "out/toon-mahal")
W = arg("--w", 540)
SAMPLES = arg("--samples", 48)
F0, F1 = (int(x) for x in arg("--frames", "1-%d" % FRAMES).split("-"))
CHEAP = arg("--cheap", 0)  # 1 = no haze/motion blur (quick checks)
random.seed(7)
R = math.radians

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.fps = 30
sc.frame_start, sc.frame_end = F0, F1


def ease(t):
    t = min(max(t, 0.0), 1.0)
    return t * t * (3 - 2 * t)


def lerp(a, b, t):
    return a + (b - a) * t


def span(f, a, b):
    return ease((f - a) / float(b - a))


# ------------------------------------------------------------------ helpers
def box(name, c, half, m, bevel=0.0, rot=None):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=2.0)
    for v in bm.verts:
        v.co = Vector((v.co.x * half[0], v.co.y * half[1], v.co.z * half[2]))
    o = new_obj(name, bm, [m], smooth=False, sub=0)
    o.location = c
    if rot:
        o.rotation_euler = rot
    if bevel:
        b = o.modifiers.new("bev", "BEVEL")
        b.width = bevel
        b.segments = 2
    return o


def arch_profile(w, h0, lobes=0, n=48, cusp=0.06, pointed=0.6):
    """Opening outline (x, z), bottom-left round to bottom-right: pointed arch on posts, optional cusped lobes."""
    c = w / 2 * pointed  # centre offset of each arc (0 = round arch)
    Rr = w / 2 + c
    a1 = math.acos(-c / Rr)  # angle at the apex
    pts = [(-w / 2, 0.0)]
    half = []
    for i in range(n + 1):
        t = i / n
        a = math.pi + (a1 - math.pi) * t  # from pi (left springer) to apex
        x, z = c + Rr * math.cos(a), h0 + Rr * math.sin(a)
        if lobes:
            k = abs(math.sin(lobes * math.pi * t / 2))
            nx, nz = -(x - c) / Rr, -(z - h0) / Rr  # inward normal
            x, z = x + nx * cusp * (1 - k) * 0.5 * (1 if t < 0.97 else 0), z + nz * cusp * (1 - k) * 0.5 * (1 if t < 0.97 else 0)
        half.append((x, z))
    pts += half
    pts += [(-x, z) for x, z in reversed(half[:-1])]
    pts.append((w / 2, 0.0))
    return pts


def prism(name, pts, depth, axis="y", m=None, at=(0, 0, 0)):
    """Extrude an (x, z) outline; axis y = outline in the XZ plane, axis x = outline in the YZ plane."""
    bm = bmesh.new()
    vs0, vs1 = [], []
    for x, z in pts:
        if axis == "y":
            vs0.append(bm.verts.new((x, -depth / 2, z)))
            vs1.append(bm.verts.new((x, depth / 2, z)))
        else:
            vs0.append(bm.verts.new((-depth / 2, x, z)))
            vs1.append(bm.verts.new((depth / 2, x, z)))
    bm.faces.new(vs0)
    bm.faces.new(list(reversed(vs1)))
    n = len(pts)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((vs0[i], vs0[j], vs1[j], vs1[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = new_obj(name, bm, [m] if m else [], smooth=False, sub=0)
    o.location = at
    return o


CUT = bpy.data.collections.new("cutters")
sc.collection.children.link(CUT)
CUT.hide_render = True


def cutter(o):
    for c in o.users_collection:
        c.objects.unlink(o)
    CUT.objects.link(o)
    o.hide_render = True
    return o


def boolean(o, coll):
    b = o.modifiers.new("cut", "BOOLEAN")
    b.operation = "DIFFERENCE"
    b.operand_type = "COLLECTION"
    b.collection = coll
    b.solver = "EXACT"


# ------------------------------------------------------------------ materials
gold = mat_simple("goldS", "#d4a23e", rough=0.25, metal=1.0)
brass = mat_simple("brass", "#b98a3c", rough=0.32, metal=1.0)
plaster = mat_simple("plaster", "#efdcc0", rough=0.85)
floor_m = mat_img("marble", P.marble(reps=2), coord="Object", scale=(0.7, 0.7, 0.7), rough=0.18, coat=0.3, bump=0.03)
tile_m = mat_img("zellij", P.star_tile(reps=2), coord="Object", scale=(1.6, 1.6, 1.6), rough=0.22, coat=0.5, bump=0.1, hmetal=0.9)
sand_m = mat_img("sandstone", P.sandstone(reps=3), coord="Object", scale=(2.2, 2.2, 2.2), rough=0.7, bump=0.25)
ceil_m = mat_img("ceiling", P.ceiling(reps=2), coord="Object", scale=(0.85, 0.85, 0.85), rough=0.5, bump=0.15, hmetal=0.85)
carpet_m = mat_img("carpet", P.carpet(), coord="Generated", scale=(1, 2.2, 1), proj="FLAT", rough=0.95, sheen=0.6, bump=0.25)
velvet = mat_simple("velvet", "#9e1328", rough=0.55, sheen=1.0)
jaali_rgb, jaali_mask = P.jaali(reps=3)


# ------------------------------------------------------------------ the hall
XW, Y0, Y1, ZC = 4.6, -6.0, 12.0, 4.7  # outer half width, front/back wall, ceiling
XA = 2.6  # arcade line
BAYS = [-3.0, 0.5, 4.0, 7.5, 11.0]  # pier centres along y

floor = box("floor", (0, (Y0 + Y1) / 2, -0.05), (XW, (Y1 - Y0) / 2, 0.05), floor_m)
ceil = box("ceiling", (0, (Y0 + Y1) / 2, ZC + 0.05), (XW, (Y1 - Y0) / 2, 0.05), ceil_m)
# coffer beams
for y in BAYS:
    box("beam%.1f" % y, (0, y, ZC - 0.12), (XA + 0.2, 0.12, 0.12), gold, bevel=0.02)
for x in (-XA, XA):
    box("beamL%.1f" % x, (x, (Y0 + Y1) / 2, ZC - 0.12), (0.14, (Y1 - Y0) / 2, 0.12), gold, bevel=0.02)

# arcades: slab from floor to ceiling, arched openings between piers; dado tiles as a separate skin on the piers
for sx in (-1, 1):
    slab = box("arcade%d" % sx, (sx * XA, (Y0 + Y1) / 2, ZC / 2), (0.22, (Y1 - Y0) / 2, ZC / 2), sand_m)
    cs = bpy.data.collections.new("arch_cut%d" % sx)
    sc.collection.children.link(cs)
    cs.hide_render = True
    prof = arch_profile(2.85, 2.45, lobes=7, cusp=0.22)
    for i in range(len(BAYS) - 1):
        yc = (BAYS[i] + BAYS[i + 1]) / 2
        c = prism("ac%d_%d" % (sx, i), prof, 1.0, axis="x", at=(sx * XA, yc, -0.01))
        for col in c.users_collection:
            col.objects.unlink(c)
        cs.objects.link(c)
        c.hide_render = True
        # gold edge tube around each arch (inner rim), marigold garland swag across the front
        pts = [(sx * (XA - 0.23), yc + x, z) for x, z in prof[1:-1]]
        cu = bpy.data.curves.new("rim", "CURVE")
        cu.dimensions = "3D"
        cu.bevel_depth = 0.035
        sp = cu.splines.new("POLY")
        sp.points.add(len(pts) - 1)
        for p, q in zip(sp.points, pts):
            p.co = (q[0], q[1], q[2], 1)
        ob = bpy.data.objects.new("rim%d_%d" % (sx, i), cu)
        ob.data.materials.append(gold)
        link(ob)
    # front copy of the cutters for the far face too (one deep prism handles both faces)
    boolean(slab, cs)
    # pier dado skins (tiles) and capitals
    for y in BAYS:
        box("dado%d_%.1f" % (sx, y), (sx * XA, y, 0.6), (0.245, 0.235, 0.6), tile_m, bevel=0.01)
        box("dadocap%d_%.1f" % (sx, y), (sx * XA, y, 1.22), (0.26, 0.25, 0.04), gold, bevel=0.01)
        box("cap%d_%.1f" % (sx, y), (sx * XA, y, 2.42), (0.26, 0.25, 0.05), gold, bevel=0.015)
        box("base%d_%.1f" % (sx, y), (sx * XA, y, 0.04), (0.27, 0.26, 0.04), gold, bevel=0.01)

# outer walls with jaali windows (left: sun comes in; right: stained glass glowing)
WIN = [(-1.25), (2.25), (5.75), (9.25)]
for sx in (-1, 1):
    wall = box("wall%d" % sx, (sx * XW, (Y0 + Y1) / 2, ZC / 2), (0.15, (Y1 - Y0) / 2, ZC / 2), plaster)
    box("walldado%d" % sx, (sx * (XW - 0.16), (Y0 + Y1) / 2, 0.55), (0.02, (Y1 - Y0) / 2, 0.55), tile_m)
    cw = bpy.data.collections.new("win_cut%d" % sx)
    sc.collection.children.link(cw)
    cw.hide_render = True
    wp = arch_profile(1.35, 1.6, lobes=5, cusp=0.12)
    for i, y in enumerate(WIN):
        c = prism("wc%d_%d" % (sx, i), wp, 0.6, axis="x", at=(sx * XW, y, 1.75))
        for col in c.users_collection:
            col.objects.unlink(c)
        cw.objects.link(c)
        c.hide_render = True
        # jaali screen in the opening
        jm = bpy.data.materials.new("jaali%d" % sx)
        jm.use_nodes = True
        nt = jm.node_tree
        bs = nt.nodes["Principled BSDF"]
        bs.inputs["Base Color"].default_value = hexc("#efe2c8")
        bs.inputs["Roughness"].default_value = 0.6
        tcn = nt.nodes.new("ShaderNodeTexCoord")
        mp = nt.nodes.new("ShaderNodeMapping")
        mp.inputs["Scale"].default_value = (0.9, 0.9, 0.9)
        nt.links.new(tcn.outputs["Object"], mp.inputs[0])
        sepn = nt.nodes.new("ShaderNodeSeparateXYZ")
        nt.links.new(mp.outputs[0], sepn.inputs[0])
        comb = nt.nodes.new("ShaderNodeCombineXYZ")
        nt.links.new(sepn.outputs["Y"], comb.inputs["X"])
        nt.links.new(sepn.outputs["Z"], comb.inputs["Y"])
        ti = nt.nodes.new("ShaderNodeTexImage")
        from common import image

        ti.image = image("jaali_mask", jaali_mask, non_color=True)
        ti.interpolation = "Closest"
        nt.links.new(comb.outputs[0], ti.inputs["Vector"])
        if sx < 0:
            tr = nt.nodes.new("ShaderNodeBsdfTransparent")
            mix = nt.nodes.new("ShaderNodeMixShader")
            nt.links.new(ti.outputs["Color"], mix.inputs["Fac"])
            nt.links.new(tr.outputs[0], mix.inputs[1])
            nt.links.new(bs.outputs[0], mix.inputs[2])
            nt.links.new(mix.outputs[0], nt.nodes["Material Output"].inputs["Surface"])
        else:
            st_rgb, _l = P.stained(reps=3)
            tg = nt.nodes.new("ShaderNodeTexImage")
            tg.image = image("stained", st_rgb)
            nt.links.new(comb.outputs[0], tg.inputs["Vector"])
            em = nt.nodes.new("ShaderNodeEmission")
            em.inputs["Strength"].default_value = 6.0
            nt.links.new(tg.outputs["Color"], em.inputs["Color"])
            mix = nt.nodes.new("ShaderNodeMixShader")
            nt.links.new(ti.outputs["Color"], mix.inputs["Fac"])
            nt.links.new(em.outputs[0], mix.inputs[1])
            nt.links.new(bs.outputs[0], mix.inputs[2])
            nt.links.new(mix.outputs[0], nt.nodes["Material Output"].inputs["Surface"])
        bm = bmesh.new()
        prof = wp
        vs = [bm.verts.new((0, x, z)) for x, z in prof]
        bm.faces.new(vs)
        jo = new_obj("jaali%d_%d" % (sx, i), bm, [jm], smooth=False, sub=0)
        jo.location = (sx * XW, y, 1.75)
    boolean(wall, cw)

# back wall with the grand arch to a sunlit garden; front wall behind the camera
back = box("backwall", (0, Y1, ZC / 2), (XW, 0.2, ZC / 2), sand_m)
cb = bpy.data.collections.new("back_cut")
sc.collection.children.link(cb)
cb.hide_render = True
bp = arch_profile(3.0, 2.7, lobes=9, cusp=0.25)
c = prism("bc", bp, 1.0, axis="y", at=(0, Y1, -0.01))
for col in c.users_collection:
    col.objects.unlink(c)
cb.objects.link(c)
boolean(back, cb)
box("frontwall", (0, Y0, ZC / 2), (XW, 0.15, ZC / 2), plaster)
# garden beyond: bright sky card, cypresses, a fountain basin glint
skym = mat_simple("skycard", "#ffe2b0", emit="#ffd9a0", es=7.0)
box("skycard", (0, Y1 + 9, 4), (14, 0.1, 8), skym)
gm = mat_simple("garden", "#7d9a4a", rough=0.9)
box("lawn", (0, Y1 + 5, -0.02), (10, 5, 0.02), gm)
cyp = mat_simple("cypress", "#3f5e2b", rough=0.85)
for x in (-2.4, -1.2, 1.2, 2.4):
    lathe("cyp%.1f" % x, [(0.32, 0.0), (0.36, 0.8), (0.3, 2.2), (0.12, 3.6), (0.0, 4.2)], cyp, None, loc=(x, Y1 + 3.5, 0), segs=16)

# carpet runner + side rugs
cp = box("carpet", (0, 2.0, 0.008), (0.85, 7.0, 0.008), carpet_m)

# chandeliers
flame = mat_simple("flame", "#ffcf7a", emit="#ffb34d", es=40.0)
wax = mat_simple("wax", "#f4ead6", rough=0.5, sss=0.4)
crystal = mat_simple("crystal", "#ffffff", rough=0.02, transmission=1.0, ior=1.5)
CHANDS = []


def chandelier(x, y, z, s=1.0, lights=True):
    root = bpy.data.objects.new("chand", None)
    link(root)
    root.location = (x, y, ZC)
    root.rotation_mode = "XYZ"
    chain = lathe("chain", [(0.012, -(ZC - z)), (0.012, 0)], brass, root, segs=8, cap_top=False)
    for k, (rr, zz, n) in enumerate([(0.62 * s, -(ZC - z), 14), (0.4 * s, -(ZC - z) + 0.34 * s, 10), (0.22 * s, -(ZC - z) + 0.62 * s, 6)]):
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=False, segments=32, radius1=rr, radius2=rr * 0.9, depth=0.06 * s)
        ring = new_obj("ring", bm, [brass], sub=1)
        ring.parent = root
        ring.location = (0, 0, zz)
        lathe("bowl%d" % k, [(0.0, -0.1 * s), (rr * 0.5, -0.05 * s), (rr * 0.95, 0.0)], brass, root, loc=(0, 0, zz - 0.03 * s), segs=24)
        for i in range(n):
            a = 2 * math.pi * i / n
            px, py = math.cos(a) * rr, math.sin(a) * rr
            lathe("cnd", [(0.02 * s, 0), (0.02 * s, 0.1 * s)], wax, root, loc=(px, py, zz + 0.02), segs=8)
            sq("fl", (0.012 * s, 0.012 * s, 0.026 * s), flame, root, loc=(px, py, zz + 0.15 * s), e1=0.9, e2=1.0, nu=6, nv=8, sub=0)
            if k == 0:
                for d in range(2):
                    ob = sq("cr", (0.015 * s, 0.015 * s, 0.03 * s), crystal, root, loc=(math.cos(a + 0.2) * rr, math.sin(a + 0.2) * rr, zz - 0.08 * s - d * 0.07 * s),
                            e1=0.6, e2=0.5, nu=6, nv=6, sub=0)
    if lights:
        for k in range(3):
            bpy.ops.object.light_add(type="POINT", location=(0, 0, 0))
            l = bpy.context.active_object
            l.data.energy = 18 * s
            l.data.color = (1.0, 0.72, 0.42)
            l.data.shadow_soft_size = 0.08
            l.parent = root
            a = 2 * math.pi * k / 3
            l.location = (math.cos(a) * 0.5 * s, math.sin(a) * 0.5 * s, -(ZC - z) + 0.2 * s)
    CHANDS.append(root)
    return root


chandelier(0, 2.4, 3.2, 1.0)
chandelier(0, 7.0, 3.3, 0.9)
chandelier(0, 11.0, 3.4, 0.8, lights=False)

# hanging lamps in the arcade openings (coloured glass)
for sx in (-1, 1):
    for i in range(len(BAYS) - 1):
        yc = (BAYS[i] + BAYS[i + 1]) / 2
        gl = mat_simple("lampglass%d" % ((i + sx) % 3), ("#2fb7ae", "#e5583f", "#f0b23a")[(i + sx) % 3], rough=0.2,
                        emit=("#2fb7ae", "#e5583f", "#f0b23a")[(i + sx) % 3], es=8.0)
        lathe("lampchain", [(0.006, 3.1), (0.006, ZC)], brass, None, loc=(sx * XA, yc, 0), segs=6, cap_top=False)
        lathe("lamp", [(0.0, -0.18), (0.09, -0.12), (0.12, 0.0), (0.06, 0.1), (0.03, 0.14)], gl, None, loc=(sx * XA, yc, 3.0), segs=16)
        lathe("lampcap", [(0.06, 0.1), (0.07, 0.13), (0.0, 0.2)], brass, None, loc=(sx * XA, yc, 3.0), segs=16)

# velvet drapes tied at each pier, swaying a little (animated displace)
wind = bpy.data.objects.new("wind", None)
link(wind)
wind.location = (0, 0, 0)
wind.keyframe_insert("location", frame=1)
wind.location = (0.3, 0.6, 0.4)
wind.keyframe_insert("location", frame=FRAMES)
tex = bpy.data.textures.new("ripple", "CLOUDS")
tex.noise_scale = 0.6
for sx in (-1, 1):
    for y in BAYS[:-1]:
        for side in (-1, 1):
            yy = y + side * 0.42
            if yy < -3.5:
                continue
            prof = []
            for k in range(13):
                z = 3.55 - k * 0.29
                wdt = 0.26 if z > 1.4 else 0.11 + 0.15 * (1.4 - z) / 1.4
                if z < 0.5:
                    wdt = 0.13 + 0.1 * (0.5 - z) / 0.5
                prof.append((wdt, z))
            prof = list(reversed(prof))
            d = lathe("drape", prof, velvet, None, loc=(sx * (XA - 0.24), yy + side * 0.08, 0), sx=0.55, sy=1.0, segs=28,
                      wob=lambda a, z: 0.03 * math.sin(10 * a), cap_top=True)
            dm = d.modifiers.new("sway", "DISPLACE")
            dm.texture = tex
            dm.texture_coords = "OBJECT"
            dm.texture_coords_object = wind
            dm.strength = 0.04
        # gold tieback
        lathe("tie", [(0.13, -0.03), (0.13, 0.03)], gold, None, loc=(sx * (XA - 0.24), y - 0.42, 1.4), segs=16, cap_top=False)
        lathe("tie", [(0.13, -0.03), (0.13, 0.03)], gold, None, loc=(sx * (XA - 0.24), y + 0.42, 1.4), segs=16, cap_top=False)

# brass urns with marigolds, bolsters and floor cushions along the aisles
marigold = mat_simple("marigold", "#f39a1e", rough=0.7, sheen=0.5)
for sx in (-1, 1):
    for y in (-1.25, 2.25, 5.75):
        lathe("urn", [(0.0, 0.0), (0.12, 0.02), (0.2, 0.18), (0.22, 0.32), (0.14, 0.5), (0.1, 0.58), (0.13, 0.64)], brass, None,
              loc=(sx * 1.75, y, 0), segs=28, cap_top=False)
        for k in range(16):
            a = random.uniform(0, 2 * math.pi)
            rr = random.uniform(0, 0.16)
            sq("mg", (0.045, 0.045, 0.035), marigold, None, loc=(sx * 1.75 + math.cos(a) * rr, y + math.sin(a) * rr, 0.66 + random.uniform(0, 0.12)),
               e1=0.8, e2=0.8, nu=6, nv=8, sub=0)
cush_m = [mat_img("cush%d" % i, P.brocade(reps=3, base=b, gold="#e3b24f", flower=f), scale=(5, 5, 5), rough=0.6, sheen=0.5, hmetal=0.8)
          for i, (b, f) in enumerate([("#7a1630", "#f2e7d0"), ("#16496e", "#f0a33a"), ("#2c6e3f", "#e85d6a")])]
for sx in (-1, 1):
    for i, y in enumerate((-2.6, 1.0, 4.4, 7.8)):
        sq("gaddi", (0.55, 0.6, 0.08), cush_m[i % 3], None, loc=(sx * 3.6, y + 1.2, 0.08), e1=0.3, e2=0.3, sub=1)
        sq("bolster", (0.12, 0.5, 0.12), cush_m[(i + 1) % 3], None, loc=(sx * 4.25, y + 1.2, 0.26), e1=1.0, e2=0.3,
           rot=Quaternion((1, 0, 0), 0), sub=1)

# rose petals on the carpet near him
petal = mat_simple("petal", "#c8203a", rough=0.5, sheen=0.4)
for k in range(40):
    sq("petal", (0.02, 0.016, 0.002), petal, None, loc=(random.uniform(-0.75, 0.75), random.uniform(-1.6, 2.5), 0.018),
       e1=1.0, e2=1.0, nu=4, nv=8, rot=Quaternion((0, 0, 1), random.uniform(0, 6.28)), sub=0)

# ------------------------------------------------------------------ people
if PEOPLE:
    hero = Toon("hero", looks.hero())
    elder = Toon("elder", looks.elder(), loc=(-1.25, 5.4, 0), heading=R(28))
    boy = Toon("boy", looks.boy(), loc=(1.05, 4.6, 0), heading=R(-35))

    # hero timeline: stands, hears/feels the hall, looks up at the light, awe, hand to heart, a soft smile
    for f in range(1, FRAMES + 1, 2):
        up = span(f, 26, 62)
        back = span(f, 112, 150)
        pitch = lerp(lerp(-3, 20, up), 14, back)
        yaw = lerp(lerp(6, -4, up), -1, back)
        roll = lerp(0, 3.5, span(f, 70, 140))
        breath = 0.004 * math.sin(f / 30 * 2 * math.pi * 0.28)
        hero.head_rot(yaw, pitch + breath * 80, roll, f)
        hero.root.location = (0, 0, breath * 0.5)
        hero.root.keyframe_insert("location", frame=f)
        hero.eyes_look(lerp(lerp(8, -6, span(f, 22, 50)), 0, back), lerp(lerp(-4, 14, span(f, 22, 50)), 6, back), f)
        hero.brow(lerp(lerp(0, 0.014, span(f, 34, 58)), 0.006, span(f, 100, 130)), lerp(0, -6, span(f, 34, 58)), f)
        o = span(f, 56, 74) * (1 - 0.3 * span(f, 104, 128))
        hero.mouth_shape(0.0 if f < 56 else max(0.06, 0.8 * o), lerp(0.25, 0.75, span(f, 100, 130)), f)
        # lids: open wider in awe, blinks at 16 and 120
        base = lerp(-28, -40, span(f, 34, 58))
        bl = max(0.0, 1 - abs(f - 17) / 4.0) + max(0.0, 1 - abs(f - 121) / 4.0)
        hero.lid(lerp(base, 90, min(bl, 1)), f)
        # arms
        looks.pose_down(hero, f, sway=0.004 * math.sin(f / 22.0), sides=(1,))
        t = span(f, 66, 96)
        if t <= 0.0:
            looks.pose_down(hero, f, sway=0.004 * math.sin(f / 22.0), sides=(-1,))
        elif t >= 1.0:
            looks.pose_heart(hero, f, breath=breath)
        else:
            # blend: lift through a midpoint in front of the belly so the hand never cuts through the body
            S = hero.shoulder[-1]
            down = S + Vector((-0.045, -0.028, -0.424))
            heart = Vector((-0.004, -0.165, 0.79))
            mid = Vector((-0.09, -0.2, 0.62))
            q = (1 - t) ** 2 * down + 2 * (1 - t) * t * mid + t * t * heart
            fd = Vector((-0.1, -0.06, -1.0)).lerp(Vector((0.93, -0.05, 0.36)), t)
            pn = Vector((1, 0.35, 0)).lerp(Vector((0, 1, 0)), t)
            hero.arm_pose(-1, q, Vector((-0.25, 1.0, -0.1)).lerp(Vector((-0.7, 0.25, -1.0)), t), fd, pn)
            from toon import FLAT, RELAX

            hero.hand[-1].pose({k: tuple(lerp(a, b, t) for a, b in zip(RELAX[k], FLAT[k])) for k in RELAX}, spread=lerp(1, 0.3, t),
                               thumb=(lerp(14, 4, t), lerp(18, 6, t), lerp(12, 4, t)), thumb_in=lerp(6, -8, t))
            hero.key_arm(-1, f)
            hero.hand[-1].key(f)

    for who, ph in ((elder, 0.0), (boy, 1.3)):
        for f in range(1, FRAMES + 1, 6):
            who.head_rot(10 * math.sin(f / 40 + ph), 14 + 4 * math.sin(f / 33 + ph), 0, f)
            who.eyes_look(0, 10, f)
            who.lid(-30 if who is boy else -12, f)
            who.brow(0.006, 0, f)
            who.mouth_shape(0.0, 0.4, f)
        if who is elder:
            looks.pose_behind(elder, 1)
        else:
            looks.pose_down(boy, 1)
    for who in (elder, boy):  # background blinks
        for f0 in (40, 110) if who is elder else (70,):
            for f, a in ((f0 - 3, -20), (f0, 90), (f0 + 3, -20)):
                who.lid(a, f)

# ------------------------------------------------------------------ light
world = bpy.data.worlds.new("w")
sc.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs["Color"].default_value = hexc("#ffd7a3")
world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.25

sun_dir = Vector((1.0, -0.42, -0.36)).normalized()
bpy.ops.object.light_add(type="SUN", location=(0, 0, 10))
sun = bpy.context.active_object
sun.data.energy = 14.0
sun.data.color = (1.0, 0.78, 0.52)
sun.data.angle = R(1.2)
sun.rotation_euler = sun_dir.to_track_quat("-Z", "Y").to_euler()


def area(name, loc, target, energy, size, color, spot=None):
    bpy.ops.object.light_add(type="AREA", location=loc)
    l = bpy.context.active_object
    l.name = name
    l.data.energy = energy
    l.data.size = size
    l.data.color = color
    l.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    if spot:
        l.data.spread = R(spot)
    return l


area("rim", (0.9, 1.7, 2.1), (0, 0, 1.2), 70, 0.7, (1.0, 0.86, 0.65), spot=60)
area("rimL", (-1.1, 1.4, 1.6), (0, 0, 1.1), 35, 0.6, (1.0, 0.75, 0.5), spot=60)
area("key", (-1.0, -1.6, 2.1), (0, 0, 1.15), 55, 1.2, (1.0, 0.9, 0.78))
area("fill", (1.6, -2.0, 1.2), (0, 0, 1.0), 28, 2.0, (0.72, 0.8, 1.0))
area("garden", (0, Y1 + 0.5, 3.0), (0, Y1 - 4, 1.0), 300, 3.5, (1.0, 0.85, 0.62))
for sx in (1,):
    for y in WIN:
        area("glass", (sx * (XW - 0.4), y, 2.6), (0, y, 1.0), 25, 1.0, (0.6, 0.95, 0.9))

# haze
if not CHEAP:
    vol = box("haze", (0, (Y0 + Y1) / 2, ZC / 2), (XW - 0.2, (Y1 - Y0) / 2 - 0.25, ZC / 2 - 0.02), mat_simple("dummy", "#ffffff"))
    vm = bpy.data.materials.new("hazeM")
    vm.use_nodes = True
    nt = vm.node_tree
    nt.nodes.remove(nt.nodes["Principled BSDF"])
    pv = nt.nodes.new("ShaderNodeVolumePrincipled")
    pv.inputs["Density"].default_value = 0.007
    pv.inputs["Anisotropy"].default_value = 0.45
    pv.inputs["Color"].default_value = hexc("#fff1df")
    nt.links.new(pv.outputs[0], nt.nodes["Material Output"].inputs["Volume"])
    vol.data.materials.clear()
    vol.data.materials.append(vm)
    vol.visible_shadow = False

# dust motes drifting in the light
mote = mat_simple("mote", "#fff3d6", emit="#ffe0a8", es=6.0)
for k in range(90):
    p0 = Vector((random.uniform(-1.4, 1.4), random.uniform(-1.2, 2.5), random.uniform(0.6, 2.6)))
    o = sq("mote", (0.0035, 0.0035, 0.0035), mote, None, loc=tuple(p0), e1=1, e2=1, nu=4, nv=6, sub=0)
    o.visible_shadow = False
    o.keyframe_insert("location", frame=1)
    o.location = p0 + Vector((random.uniform(0.05, 0.2), random.uniform(-0.1, 0.1), random.uniform(-0.12, 0.08)))
    o.keyframe_insert("location", frame=FRAMES)
    for fc in o.animation_data.action.fcurves:
        for kp in fc.keyframe_points:
            kp.interpolation = "LINEAR"

# chandelier sway
for i, c in enumerate(CHANDS):
    for f in range(1, FRAMES + 1, 10):
        c.rotation_euler = (R(0.6 * math.sin(f / 25 + i)), R(0.5 * math.cos(f / 31 + i)), 0)
        c.keyframe_insert("rotation_euler", frame=f)

# ------------------------------------------------------------------ camera: one continuous push-in and arc, low angle
cd = bpy.data.cameras.new("cam")
cd.sensor_fit = "VERTICAL"
cd.sensor_height = 24
cd.dof.use_dof = True
cd.dof.aperture_fstop = 1.8
cd.dof.aperture_blades = 7
cam = bpy.data.objects.new("cam", cd)
link(cam)
sc.camera = cam
if not CAMS:
    for f in range(1, FRAMES + 1, 3):
        t = ease((f - 1) / (FRAMES - 1))
        loc = Vector((lerp(0.62, 0.2, t), lerp(-3.3, -1.32, t), lerp(0.98, 1.05, t)))
        loc += Vector((0.006 * math.sin(f / 17), 0, 0.004 * math.sin(f / 23)))
        tgt = Vector((lerp(0.05, 0.0, t), lerp(0.8, 0.0, t), lerp(1.42, 1.06, t)))
        cam.location = loc
        cam.rotation_euler = (tgt - loc).to_track_quat("-Z", "Y").to_euler()
        cam.keyframe_insert("location", frame=f)
        cam.keyframe_insert("rotation_euler", frame=f)
        cd.lens = lerp(22, 32, t)
        cd.keyframe_insert("lens", frame=f)
        cd.dof.focus_distance = (Vector((0, -0.17, 1.2)) - loc).length
        cd.dof.keyframe_insert("focus_distance", frame=f)
else:
    import json

    TO_B = Matrix(((1, 0, 0), (0, 0, -1), (0, 1, 0)))  # three.js (x, y up, z) -> Blender (x, -z, y)
    camj = json.load(open(CAMS))["frames"]
    cd.dof.aperture_fstop = 2.4
    # invisible stand-in at the puppet's spot: casts the real hall shadow under the 2D man
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=16, radius1=0.2, radius2=0.15, depth=1.0)
    prox = new_obj("proxy", bm, [mat_simple("proxyM", "#808080")], smooth=True, sub=0)
    for flag in ("visible_camera", "visible_diffuse", "visible_glossy", "visible_transmission", "visible_volume_scatter"):
        setattr(prox, flag, False)
    prev = None
    for st in camj:
        f = st["f"] + 1
        c = st["cam"]
        pos, at = Vector(c["pos"]), Vector(c["at"])
        roll = R(c.get("roll", 0.0))
        upv = Vector((math.sin(roll), math.cos(roll), 0))
        z = (pos - at).normalized()
        x = upv.cross(z).normalized()
        y = z.cross(x)
        rot = TO_B @ Matrix((x, y, z)).transposed()
        cam.location = TO_B @ pos
        cam.rotation_euler = rot.to_euler("XYZ", prev) if prev else rot.to_euler("XYZ")
        prev = cam.rotation_euler.copy()
        cam.keyframe_insert("location", frame=f)
        cam.keyframe_insert("rotation_euler", frame=f)
        cd.lens = cd.sensor_height / (2 * math.tan(R(c["fov"]) / 2))
        cd.keyframe_insert("lens", frame=f)
        cd.dof.focus_distance = max(0.3, (Vector(st["focus"]) - pos).length)
        cd.dof.keyframe_insert("focus_distance", frame=f)
        a, h = Vector(st["actor"]["at"]), st["actor"]["h"]
        prox.location = TO_B @ a + Vector((0, 0, h * 0.5))
        prox.scale = (1, 0.7, h)
        prox.keyframe_insert("location", frame=f)
        prox.keyframe_insert("scale", frame=f)

# ------------------------------------------------------------------ render + grade
r = sc.render
r.engine = "CYCLES"
cy = sc.cycles
cy.device = "CPU"
cy.samples = SAMPLES
cy.use_adaptive_sampling = True
cy.adaptive_threshold = 0.02
cy.use_denoising = True
cy.denoiser = "OPENIMAGEDENOISE"
cy.max_bounces = 8
cy.diffuse_bounces = 3
cy.glossy_bounces = 3
cy.transmission_bounces = 6
cy.volume_bounces = 0
cy.transparent_max_bounces = 16
cy.caustics_reflective = False
cy.caustics_refractive = False
cy.sample_clamp_indirect = 6.0
cy.volume_step_rate = 4.0
cy.volume_preview_step_rate = 4.0
r.resolution_x = W
r.resolution_y = int(round(W * 16 / 9 / 2) * 2)
r.use_motion_blur = not CHEAP
r.motion_blur_shutter = 0.4
sc.view_settings.view_transform = "AgX"
sc.view_settings.look = "AgX - Medium High Contrast"
sc.view_settings.exposure = arg("--expo", 0.35)

sc.use_nodes = True
nt = sc.node_tree
for n in list(nt.nodes):
    nt.nodes.remove(n)
rl = nt.nodes.new("CompositorNodeRLayers")
gl = nt.nodes.new("CompositorNodeGlare")
gl.glare_type = "FOG_GLOW"
gl.quality = "HIGH"
gl.threshold = 0.9
gl.size = 8
gl.mix = -0.75
cb_ = nt.nodes.new("CompositorNodeColorBalance")
cb_.correction_method = "LIFT_GAMMA_GAIN"
cb_.lift = (0.985, 0.99, 1.03)
cb_.gamma = (1.0, 0.99, 0.97)
cb_.gain = (1.06, 1.0, 0.9)
vig = nt.nodes.new("CompositorNodeEllipseMask")
vig.width = 0.95
vig.height = 0.75
bl = nt.nodes.new("CompositorNodeBlur")
bl.size_x = bl.size_y = int(W * 0.25)
bl.use_relative = False
mx = nt.nodes.new("CompositorNodeMixRGB")
mx.blend_type = "MULTIPLY"
mx.inputs["Fac"].default_value = 0.35
comp = nt.nodes.new("CompositorNodeComposite")
nt.links.new(rl.outputs["Image"], gl.inputs["Image"])
nt.links.new(gl.outputs["Image"], cb_.inputs["Image"])
nt.links.new(vig.outputs["Mask"], bl.inputs["Image"])
nt.links.new(cb_.outputs["Image"], mx.inputs[1])
nt.links.new(bl.outputs["Image"], mx.inputs[2])
nt.links.new(mx.outputs["Image"], comp.inputs["Image"])

r.image_settings.file_format = "PNG"
os.makedirs(OUT, exist_ok=True)
r.filepath = os.path.join(os.path.abspath(OUT), "f")
if arg("--save", ""):
    bpy.ops.wm.save_as_mainfile(filepath=arg("--save", ""))
bpy.ops.render.render(animation=True)
print("DONE", F0, F1)
