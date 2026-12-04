# Jahaz Ka Suraakh v3 (Ink + Blender, owner 2026-12-04): the whole ship is a real 3D world in the ink palette with
# Freestyle outlines; the people are our ink SVG puppets drawn in Remotion on the anchors this script writes.
# One continuous camera per scene flies through the ship (hold floor, ladder, hatch, deck, around the hull, up the mast);
# scenes join by soft dips in Remotion. Nominal timeline = Urdu voice (scripts/film-clock.ts):
#   s1 0-175 · s2 175-356 · s3 356-479 · s4 479-640 · s5 640-753 · s6 753-903 · s7 903-1079 · s8 1079-1198 · s9 1198-1598
#   (s9 holds 100 frames past the voice for the end card)
# Blender frame = nominal + 1. Ship-local metres: x along the keel (bow +x), y port(-)/starboard(+), z up, waterline 0.
#   blender -b -P blender/anim/jahaz-ka-suraakh.py -- --out /tmp/jz --w 270 --samples 8 --frames 1-1498
# Islamic rules: no Prophet / angel anywhere; only ordinary unnamed passengers (2D, in Remotion).
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *  # noqa: E402,F403

FRAMES = 1598  # nominal frames (blender-anim.yml reads this line)
K = start(fps=30, frames=(1, FRAMES), seed=7)
sc = bpy.context.scene

INK = "#1b1530"
FLOOR, DECK = -1.4, 1.2  # hold floor, main deck (ship-local z)
L = 12.8  # half length
HATCH = (3.3, 4.7, -0.7, 0.7)  # x0 x1 y0 y1
HOLE = (6.6, -1.15)
S = {"s1": 1, "s2": 176, "s3": 357, "s4": 480, "s5": 641, "s6": 754, "s7": 904, "s8": 1080, "s9": 1199}


# ---------------------------------------------------------------- materials (flat ink colours)
def flat(name, color, c2=None, bands=0.0, axis="X", rough=0.9, emit=None, strength=0.0):
    """Matte palette colour; bands>0 = hard two-colour plank stripes along an axis (object space)."""
    m = mat(name, color, rough, emit=emit, strength=strength)
    b = m.node_tree.nodes["Principled BSDF"]
    try:
        b.inputs["Specular IOR Level"].default_value = 0.15
    except KeyError:
        pass
    if bands and c2:
        nt = m.node_tree
        tc = nt.nodes.new("ShaderNodeTexCoord")
        wv = nt.nodes.new("ShaderNodeTexWave")
        wv.wave_type = "BANDS"
        wv.bands_direction = axis
        wv.wave_profile = "SAW"
        wv.inputs["Scale"].default_value = bands
        wv.inputs["Distortion"].default_value = 0.6
        wv.inputs["Detail"].default_value = 1.0
        rp = nt.nodes.new("ShaderNodeValToRGB")
        rp.color_ramp.interpolation = "CONSTANT"
        rp.color_ramp.elements[0].color = hexc(color)
        rp.color_ramp.elements[1].position = 0.86
        rp.color_ramp.elements[1].color = hexc(c2)
        nt.links.new(tc.outputs["Object"], wv.inputs["Vector"])
        nt.links.new(wv.outputs["Fac"], rp.inputs["Fac"])
        nt.links.new(rp.outputs["Color"], b.inputs["Base Color"])
    return m


M = {
    "hull": flat("hull", "#d4625c", "#a8434a", bands=1.6, axis="Z"),
    "hullIn": flat("hullIn", "#8a5a3c", "#5a3a2c", bands=1.8, axis="Z"),
    "floor": flat("floor", "#e2b46a", "#9a6a42", bands=2.2, axis="Y"),
    "deck": flat("deck", "#f5c64f", "#c4903c", bands=2.2, axis="Y"),
    "beam": flat("beam", "#5a3a2c"),
    "rib": flat("rib", "#3b2a66"),
    "mast": flat("mast", "#8a5a3c"),
    "sail": flat("sail", "#f2e5c6", "#ee8676", bands=0.35, axis="X"),
    "rope": flat("rope", "#c9a46a"),
    "barrel": flat("barrel", "#b06a3c", "#5a3a2c", bands=2.4, axis="Z"),
    "sack": flat("sack", "#f2e5c6"),
    "pot": flat("pot", "#ee8676"),
    "teal": flat("teal", "#2f6f79"),
    "blue": flat("blueC", "#2c3c94"),
    "gash": flat("gash", "#120c1e", rough=1.0),
    "lamp": mat("lamp", "#fde39a", 0.4, emit="#ffd27a", strength=18),
    "iron": flat("iron", "#3b2a66"),
}


def beam_mat():
    """Fake god-ray: transparent warm emission (cheap, no volume)."""
    m = bpy.data.materials.new("ray")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    tr = nt.nodes.new("ShaderNodeBsdfTransparent")
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = hexc("#fff1c4")
    em.inputs["Strength"].default_value = 1.0
    mx = nt.nodes.new("ShaderNodeMixShader")
    mx.inputs["Fac"].default_value = 0.13
    nt.links.new(tr.outputs[0], mx.inputs[1])
    nt.links.new(em.outputs[0], mx.inputs[2])
    nt.links.new(mx.outputs[0], out.inputs["Surface"])
    m.blend_method = "BLEND"
    return m, mx


# ---------------------------------------------------------------- ship (everything parented to SHIP, which rocks / sinks)
SHIP = link(bpy.data.objects.new("SHIP", None))


def own(o):
    o.parent = SHIP
    return o


def half_w(x):
    return 3.6 * max(0.0, 1 - (x / L) ** 2) ** 0.55


def sheer(x):
    return 1.5 + 1.0 * (x / L) ** 2


def keel(x):
    return -2.4 + 2.2 * (abs(x) / L) ** 3


def hull_half(side, name):
    """Superellipse hull section lofted along x; side=+1 starboard (y>0), -1 port."""
    bm = bmesh.new()
    nx, nt = 44, 14
    rows = []
    for i in range(nx + 1):
        x = -L + 2 * L * i / nx
        B, zt, kz = max(half_w(x), 0.04), sheer(x), keel(x)
        D = zt - kz
        row = []
        for j in range(nt + 1):
            th = (math.pi / 2) * j / nt  # 0 = top of the side, pi/2 = keel
            c, s_ = math.cos(th), math.sin(th)
            y = side * B * (c ** (2 / 2.6) if c > 0 else 0)
            z = zt - D * (s_ ** (2 / 2.6))
            row.append(bm.verts.new((x, y, z)))
        rows.append(row)
    for i in range(nx):
        for j in range(nt):
            q = [rows[i][j], rows[i + 1][j], rows[i + 1][j + 1], rows[i][j + 1]]
            bm.faces.new(q if side > 0 else q[::-1])
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = link(bpy.data.objects.new(name, me))
    o.data.materials.append(M["hull"])
    o.data.materials.append(M["hullIn"])
    sol = o.modifiers.new("thick", "SOLIDIFY")
    sol.thickness = 0.14
    sol.material_offset = 1
    sol.offset = -1 if side > 0 else 1
    for p in o.data.polygons:
        p.use_smooth = True
    return own(o)


HULL_S = hull_half(1, "hullS")
HULL_P = hull_half(-1, "hullP")  # the near (port) wall: hidden for the cutaway in s7

# gunwale rail on top of each side
for side in (1, -1):
    pts = [(x, side * half_w(x), sheer(x) + 0.08) for x in [-L + 2 * L * i / 30 for i in range(31)]]
    cu = bpy.data.curves.new("rail%d" % side, "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = 0.09
    sp = cu.splines.new("POLY")
    sp.points.add(len(pts) - 1)
    for k, p in enumerate(pts):
        sp.points[k].co = (*p, 1)
    o = own(link(bpy.data.objects.new("rail%d" % side, cu)))
    o.data.materials.append(M["beam"])
    if side < 0:
        RAIL_P = o


def plank_floor(z, mat_, x0, x1, holes=(), name="floor"):
    """A deck / floor of boxes that fills the hull width at height z, leaving rectangular holes (x0 x1 y0 y1)."""
    xs = [x0]
    for h in holes:
        xs += [h[0], h[1]]
    xs.append(x1)
    xs = sorted(set(xs))
    out = []
    for a, b in zip(xs[:-1], xs[1:]):
        xm = (a + b) / 2
        w = min(half_w(a), half_w(b)) - 0.08
        hole = next((h for h in holes if h[0] <= xm <= h[1]), None)
        spans = [(-w, w)] if not hole else [(-w, hole[2]), (hole[3], w)]
        for y0, y1 in spans:
            o = box(((a + b) / 2, (y0 + y1) / 2, z - 0.06), (b - a, y1 - y0, 0.12), mat_, bevel=0.01)
            o.name = name
            out.append(own(o))
    return out


plank_floor(FLOOR, M["floor"], -9.2, 9.6, name="floor")
DECKS = plank_floor(DECK, M["deck"], -11.2, 11.6, holes=[HATCH], name="deck")
# hatch coaming + raised stern deck
for (cx, cy, sx, sy) in [(4.0, -0.76, 1.6, 0.12), (4.0, 0.76, 1.6, 0.12), (3.24, 0, 0.12, 1.64), (4.76, 0, 0.12, 1.64)]:
    own(box((cx, cy, DECK + 0.12), (sx, sy, 0.24), M["beam"], bevel=0.02))
own(box((-9.3, 0, DECK + 0.55), (3.6, 2 * half_w(-9.3) - 0.3, 1.1), M["deck"], bevel=0.04))
own(box((-9.3, 0, DECK + 1.12), (3.8, 2 * half_w(-9.3) - 0.1, 0.1), M["beam"], bevel=0.02))
# deck beams seen from the hold, bulkheads, ribs
for x in [-8 + 1.6 * i for i in range(11)]:
    if HATCH[0] - 0.2 < x < HATCH[1] + 0.2:
        continue
    own(box((x, 0, DECK - 0.22), (0.18, 2 * half_w(x) - 0.2, 0.22), M["beam"], bevel=0.02))
for x in (-9.25, 9.65):
    own(box((x, 0, (FLOOR + DECK) / 2), (0.12, 2 * half_w(x) - 0.1, DECK - FLOOR), M["hullIn"], bevel=0.02))
for x in [-8.4 + 0.8 * i for i in range(23)]:
    for side in (1, -1):
        w = half_w(x)
        z0, z1 = FLOOR, DECK
        cu = bpy.data.curves.new("rib", "CURVE")
        cu.dimensions = "3D"
        cu.bevel_depth = 0.06
        sp = cu.splines.new("POLY")
        n = 6
        sp.points.add(n - 1)
        for k in range(n):
            z = z0 + (z1 - z0) * k / (n - 1)
            # inner face of the hull at this height (same superellipse)
            zt, kz = sheer(x), keel(x)
            sv = max(0.0, min(1.0, (zt - z) / (zt - kz)))
            th = math.asin(sv ** (2.6 / 2))
            yy = side * (w * math.cos(th) ** (2 / 2.6) - 0.2)
            sp.points[k].co = (x, yy, z, 1)
        o = own(link(bpy.data.objects.new("rib", cu)))
        o.data.materials.append(M["rib"])

# ladder from the hold floor up through the hatch
LAD_B, LAD_T = (5.0, FLOOR), (4.55, DECK + 0.35)
for yy in (-0.32, 0.32):
    a = Vector((LAD_B[0], yy, LAD_B[1]))
    b = Vector((LAD_T[0], yy, LAD_T[1]))
    d = b - a
    o = cyl((a + b) / 2, 0.045, d.length, M["beam"], verts=8)
    o.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
    own(o)
for k in range(9):
    p = (k + 0.5) / 9
    x = LAD_B[0] + (LAD_T[0] - LAD_B[0]) * p
    z = LAD_B[1] + (LAD_T[1] - LAD_B[1]) * p
    own(cyl((x, 0, z), 0.03, 0.66, M["beam"], verts=8, rot=(math.pi / 2, 0, 0)))

# cargo in the hold: barrels, sacks, pots, rope coil
def barrel(x, y, z=FLOOR, s=1.0, lying=False):
    o = prim("cylinder", (x, y, z + (0.32 if lying else 0.45) * s), M["barrel"], radius=0.32 * s, depth=0.9 * s, vertices=20)
    if lying:
        o.rotation_euler = (math.pi / 2, 0, 0.3)
    for dz in (-0.3, 0.3):
        r = prim("torus", (0, 0, dz * s), M["iron"], major_radius=0.33 * s, minor_radius=0.025 * s)
        r.parent = o
    return own(o)


for (x, y, s, ly) in [(-7.6, 1.5, 1, False), (-6.9, 1.7, 0.9, False), (-7.3, 0.9, 1, True), (-7.8, -1.4, 1, False), (-7.0, -1.6, 0.9, False), (7.9, 1.2, 0.9, False), (8.3, 0.5, 0.8, False)]:
    barrel(x, y, s=s, lying=ly)
for (x, y) in [(-5.4, 1.9), (-5.0, 2.1), (-4.6, 1.95), (-5.2, 1.7), (1.4, 2.0), (1.0, 2.15)]:
    o = blob((x, y, FLOOR + 0.22), (0.38, 0.28, 0.24), M["sack"], sub=2)
    own(o)
for (x, y) in [(-1.6, -1.9), (-1.2, -2.05), (7.5, -1.4)]:
    own(prim("uv_sphere", (x, y, FLOOR + 0.25), M["pot"], radius=0.25, segments=16, ring_count=10))
    own(cyl((x, y, FLOOR + 0.5), 0.1, 0.16, M["pot"], verts=12))
own(prim("torus", (-3.0, -1.9, FLOOR + 0.05), M["rope"], major_radius=0.35, minor_radius=0.06))
own(prim("torus", (-3.0, -1.9, FLOOR + 0.15), M["rope"], major_radius=0.3, minor_radius=0.06))

# lantern hanging from a deck beam (+ its light)
LANT = (1.6, 0.2, DECK - 0.95)
own(cyl((LANT[0], LANT[1], (LANT[2] + DECK) / 2), 0.01, DECK - LANT[2], M["rope"], verts=6))
own(box(LANT, (0.2, 0.2, 0.28), M["lamp"], bevel=0.02))
own(box((LANT[0], LANT[1], LANT[2] + 0.17), (0.26, 0.26, 0.05), M["iron"], bevel=0.01))
bpy.ops.object.light_add(type="POINT", location=(LANT[0], LANT[1], LANT[2] - 0.1))
LAMP = own(bpy.context.active_object)
LAMP.data.energy = 140
LAMP.data.color = (1.0, 0.72, 0.4)
LAMP.data.shadow_soft_size = 0.15
# second warm fill near the hero's corner so faces + floor read in the dark hold
bpy.ops.object.light_add(type="POINT", location=(6.2, 0.4, DECK - 0.4))
own(bpy.context.active_object).data.energy = 60
bpy.context.active_object.data.color = (1.0, 0.8, 0.55)

# (sun beams through the hatch are drawn in Remotion: soft 2D rays are cheaper and cleaner than 3D slabs)

# the hole: a dark gash on the floor that grows (s1 shows it started; s6 it cracks; s8 stays small)
GASH = own(box((HOLE[0], HOLE[1], FLOOR + 0.005), (0.7, 0.24, 0.03), M["gash"], bevel=0.005))
GASH.rotation_euler = (0, 0, 0.4)
# splinters around the hole (fixed, they grow with it)
for k in range(7):
    a_ = 0.4 + (k - 3) * 0.5
    sp_ = box((0.3 * math.cos(a_) * (1 if k % 2 else -1), 0.14 * math.sin(a_), 0.03), (0.22, 0.035, 0.025), M["floor"], bevel=0.004)
    sp_.rotation_euler = (0.25 * (k % 3 - 1), 0.3, a_ * 1.7)
    sp_.parent = GASH
for fr, s in [(1, 0.35), (12, 0.45), (36, 0.55), (60, 0.65), (84, 0.75), (176, 0.75), (480, 0.2), (641, 0.2), (690, 0.45), (754, 0.45), (860, 0.5), (903, 0.95), (904, 0.8), (1079, 1.8), (1080, 0.6), (1598, 0.6)]:
    GASH.scale = (s, s, 1)
    GASH.keyframe_insert("scale", frame=fr)

# flood water inside the hold for the s7 "if" replay
WATER = mat("hold-water", "#2648b4", 0.15, alpha=0.82)
WATER.blend_method = "BLEND"
FLOOD = own(box((0.2, 0, FLOOR), (18.8, 2 * half_w(0) - 0.3, 0.04), WATER, bevel=0))
for fr, z in [(1, 0.001), (975, 0.001), (1040, 1.0), (1079, 1.0), (1080, 0.001)]:
    FLOOD.scale = (1, 1, z * 60 + 0.001)
    FLOOD.location = (0.2, 0, FLOOR + z * 1.2)
    FLOOD.keyframe_insert("scale", frame=fr)
    FLOOD.keyframe_insert("location", frame=fr)

# mast, yard, sail (billows with a wave modifier), stays, bowsprit, deck cargo
own(cyl((-1.0, 0, DECK + 6.0), 0.17, 12.0, M["mast"], verts=16))
own(cyl((-1.0, 0, DECK + 10.8), 0.09, 7.2, M["mast"], verts=10, rot=(math.pi / 2, 0, 0)))
own(cyl((-1.0, 0, DECK + 12.2), 0.25, 0.4, M["beam"], verts=12))
bpy.ops.mesh.primitive_grid_add(x_subdivisions=16, y_subdivisions=16, size=1, location=(-0.85, 0, DECK + 7.2))
SAIL = own(bpy.context.active_object)
SAIL.scale = (6.6, 6.6, 1)
SAIL.rotation_euler = (0, math.pi / 2, 0)
SAIL.data.materials.append(M["sail"])
sw = SAIL.modifiers.new("billow", "WAVE")
sw.height, sw.width, sw.speed, sw.narrowness = 0.18, 1.6, 0.04, 1.2
SAIL.modifiers.new("cloth-thick", "SOLIDIFY").thickness = 0.02
for a, b in [((-1.0, 0, DECK + 12.0), (L - 0.2, 0, sheer(L - 0.2) + 0.3)), ((-1.0, 0, DECK + 12.0), (-L + 0.3, 0, sheer(-L) + 0.3)), ((-1.0, 0, DECK + 11), (-1.0, 3.4, DECK + 0.1)), ((-1.0, 0, DECK + 11), (-1.0, -3.4, DECK + 0.1))]:
    a, b = Vector(a), Vector(b)
    d = b - a
    o = cyl((a + b) / 2, 0.022, d.length, M["rope"], verts=6)
    o.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
    own(o)
o = cyl((L + 1.2, 0, sheer(L) + 0.4), 0.11, 3.2, M["mast"], verts=10)
o.rotation_euler = (0, math.radians(72), 0)
own(o)
for (x, y) in [(6.8, 1.6), (7.4, 1.3), (-5.5, -1.9)]:
    barrel(x, y, z=DECK, s=0.8)
for (x, y) in [(1.6, 2.2), (2.1, 2.3), (-3.5, 2.4)]:
    own(blob((x, y, DECK + 0.2), (0.36, 0.26, 0.22), M["sack"]))
# the water bucket + rope at the port rail (where the lower men fetch water)
own(cyl((2.6, -2.9, DECK + 0.2), 0.2, 0.36, M["barrel"], verts=16))
own(cyl((2.6, -2.9, DECK + 0.5), 0.012, 0.3, M["rope"], verts=6))

# ---------------------------------------------------------------- the 3D axe (only when it falls in s8)
AXE = own(link(bpy.data.objects.new("AXE", None)))
h = own(cyl((0, 0, 0), 0.03, 0.8, M["beam"], verts=8))
h.parent = AXE
hd = own(box((0.08, 0, 0.36), (0.2, 0.04, 0.14), M["iron"], bevel=0.01))
hd.parent = AXE
for o in (h, hd):
    o.hide_render = True
    o.keyframe_insert("hide_render", frame=1)
    o.hide_render = False
    o.keyframe_insert("hide_render", frame=1146)
    o.hide_render = True
    o.keyframe_insert("hide_render", frame=1199)
for fr, loc, rot in [(1146, (6.25, -0.2, 0.0), (0.3, 0.2, 0.0)), (1156, (6.4, -0.35, FLOOR + 0.05), (1.45, 0.4, 0.6)), (1160, (6.45, -0.38, FLOOR + 0.12), (1.35, 0.4, 0.7)), (1165, (6.47, -0.4, FLOOR + 0.04), (1.55, 0.4, 0.72))]:
    AXE.location, AXE.rotation_euler = loc, rot
    AXE.keyframe_insert("location", frame=fr)
    AXE.keyframe_insert("rotation_euler", frame=fr)

# ---------------------------------------------------------------- ship motion: gentle rock; s7 replay sinks and tilts
def ship_pose(fr):
    t = fr / 30
    z = 0.06 * math.sin(t * 1.3)
    roll = math.radians(1.3 * math.sin(t * 0.9 + 0.4))
    pitch = math.radians(0.6 * math.sin(t * 0.7))
    if 1008 <= fr <= 1079:
        k = (fr - 1008) / 71
        k = k * k * (3 - 2 * k)
        z -= 3.6 * k
        roll -= math.radians(14) * k
        pitch += math.radians(7) * k
    return (0, 0, z), (roll, pitch, 0)


for fr in range(1, FRAMES + 1):
    loc, rot = ship_pose(fr)
    SHIP.location, SHIP.rotation_euler = loc, rot
    SHIP.keyframe_insert("location", frame=fr)
    SHIP.keyframe_insert("rotation_euler", frame=fr)
for fc in SHIP.animation_data.action.fcurves:
    for kp in fc.keyframe_points:
        kp.interpolation = "LINEAR"

# cutaway: the port wall + rail vanish in s7 while the camera is outside
for o in (HULL_P, RAIL_P):
    for fr, hid in [(1, False), (972, True), (1080, False)]:
        o.hide_render = hid
        o.keyframe_insert("hide_render", frame=fr)

# ---------------------------------------------------------------- sea (ocean waves; hidden inside the hull footprint)
bpy.ops.mesh.primitive_plane_add(size=2, location=(0, 0, 0))
SEA = bpy.context.active_object
oc = SEA.modifiers.new("ocean", "OCEAN")
oc.geometry_mode = "GENERATE"
oc.resolution = 9
oc.spatial_size = 50
oc.repeat_x = oc.repeat_y = 6
oc.wave_scale = 0.55
oc.wind_velocity = 9
oc.choppiness = 0.5
oc.time = 0
oc.keyframe_insert("time", frame=1)
oc.time = FRAMES / 30 * 0.9
oc.keyframe_insert("time", frame=FRAMES)
for fc in SEA.animation_data.action.fcurves:
    for kp in fc.keyframe_points:
        kp.interpolation = "LINEAR"
SEA.location = (-150, -150, 0)


def sea_mat():
    m = bpy.data.materials.new("sea")
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    b.inputs["Roughness"].default_value = 0.85
    # two-tone ink water: dark troughs, lighter crests, white caps
    geo = nt.nodes.new("ShaderNodeNewGeometry")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(geo.outputs["Position"], sep.inputs[0])
    rp = nt.nodes.new("ShaderNodeValToRGB")
    rp.color_ramp.interpolation = "CONSTANT"
    e = rp.color_ramp.elements
    e[0].color = hexc("#1c3289")
    e[1].position = 0.55
    e[1].color = hexc("#2648b4")
    e3 = e.new(0.84)
    e3.color = hexc("#4a6fd8")
    e4 = e.new(0.975)
    e4.color = hexc("#ebe8f5")
    mr = nt.nodes.new("ShaderNodeMapRange")
    mr.inputs["From Min"].default_value = -0.5
    mr.inputs["From Max"].default_value = 0.55
    nt.links.new(sep.outputs["Z"], mr.inputs["Value"])
    nt.links.new(mr.outputs["Result"], rp.inputs["Fac"])
    nt.links.new(rp.outputs["Color"], b.inputs["Base Color"])
    # mask: inside the ship's footprint (ship-local ellipse) the sea is transparent, so no water in the hold;
    # "cut" = the near half of the sea is removed for the s7 cutaway (an aquarium section)
    tc = nt.nodes.new("ShaderNodeTexCoord")
    tc.object = SHIP
    sp_ = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Object"], sp_.inputs[0])

    def math_(op, a, b_=None, v=None):
        n = nt.nodes.new("ShaderNodeMath")
        n.operation = op
        if isinstance(a, float):
            n.inputs[0].default_value = a
        else:
            nt.links.new(a, n.inputs[0])
        if b_ is not None:
            if isinstance(b_, float):
                n.inputs[1].default_value = b_
            else:
                nt.links.new(b_, n.inputs[1])
        return n.outputs[0]

    ex = math_("POWER", math_("DIVIDE", sp_.outputs["X"], L + 0.3), 2.0)
    ey = math_("POWER", math_("DIVIDE", sp_.outputs["Y"], 3.75), 2.0)
    inside = math_("LESS_THAN", math_("ADD", ex, ey), 1.0)
    keep = nt.nodes.new("ShaderNodeValue")
    keep.name = "mask_on"
    keep.outputs[0].default_value = 1.0
    hide1 = math_("MULTIPLY", inside, keep.outputs[0])
    wsep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(geo.outputs["Position"], wsep.inputs[0])
    near = math_("MULTIPLY", math_("LESS_THAN", wsep.outputs["Y"], -0.2), math_("LESS_THAN", math_("ABSOLUTE", wsep.outputs["X"]), 15.0))
    near = math_("MULTIPLY", near, math_("GREATER_THAN", wsep.outputs["Y"], -9.0))
    cut = nt.nodes.new("ShaderNodeValue")
    cut.name = "cut_on"
    cut.outputs[0].default_value = 0.0
    hide2 = math_("MULTIPLY", near, cut.outputs[0])
    vis = math_("MULTIPLY", math_("SUBTRACT", 1.0, hide1), math_("SUBTRACT", 1.0, hide2))
    tr = nt.nodes.new("ShaderNodeBsdfTransparent")
    mx = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(vis, mx.inputs["Fac"])
    nt.links.new(tr.outputs[0], mx.inputs[1])
    nt.links.new(b.outputs[0], mx.inputs[2])
    nt.links.new(mx.outputs[0], nt.nodes["Material Output"].inputs["Surface"])
    m.blend_method = "BLEND"
    return m, keep, cut


SEA_M, MASK_ON, CUT_ON = sea_mat()
SEA.data.materials.append(SEA_M)
far = prim("plane", (0, 0, -0.25), SEA_M, smooth=False, size=4000)
for fr, mk, ct in [(1, 1.0, 0.0), (972, 1.0, 1.0), (1030, 0.0, 1.0), (1080, 1.0, 0.0)]:
    MASK_ON.outputs[0].default_value = mk
    CUT_ON.outputs[0].default_value = ct
    MASK_ON.outputs[0].keyframe_insert("default_value", frame=fr)
    CUT_ON.outputs[0].keyframe_insert("default_value", frame=fr)
for fc in SEA_M.node_tree.animation_data.action.fcurves:
    for kp in fc.keyframe_points:
        kp.interpolation = "CONSTANT"
# the sea's cut face for the cutaway (a slice of water in front of the sunken ship)
SLICE_M = mat("slice", "#2648b4", 0.2, alpha=0.55)
SLICE_M.blend_method = "BLEND"
SLICE = box((0, -9.0, -6.0), (30, 0.05, 12.0), SLICE_M, bevel=0)
for fr, hid in [(1, True), (972, False), (1080, True)]:
    SLICE.hide_render = hid
    SLICE.keyframe_insert("hide_render", frame=fr)
# far islands / birds for depth on the outside shots
isl = flat("island", "#2f6f79")
for (x, y, s) in [(-260, 420, 40), (180, 520, 60), (420, 380, 30)]:
    o = blob((x, y, -s * 0.55), (s * 2.2, s, s), isl, sub=3)
birds(9, (0, 40, 0), 30, 18, 1, FRAMES, m=flat("bird", INK))

# ---------------------------------------------------------------- light + sky (flat ink gradient, keyed per mood)
world = bpy.data.worlds.new("ink-sky")
sc.world = world
world.use_nodes = True
wn = world.node_tree
tcw = wn.nodes.new("ShaderNodeTexCoord")
sepw = wn.nodes.new("ShaderNodeSeparateXYZ")
wn.links.new(tcw.outputs["Generated"], sepw.inputs[0])
rpw = wn.nodes.new("ShaderNodeValToRGB")
wn.links.new(sepw.outputs["Z"], rpw.inputs["Fac"])
wn.links.new(rpw.outputs["Color"], wn.nodes["Background"].inputs["Color"])
rpw.color_ramp.elements[0].position = 0.5
rpw.color_ramp.elements[1].position = 0.75
SKIES = {
    "day": ("#4a6fd8", "#3d66d6", 1.0),
    "storm": ("#4b5fc0", "#2c3c94", 0.8),
    "gold": ("#fde39a", "#f4a35a", 0.7),
}
bpy.ops.object.light_add(type="SUN", location=(0, 0, 20))
SUN = bpy.context.active_object
SUN.data.angle = math.radians(4)
bpy.ops.object.light_add(type="AREA", location=(10, -16, 12))
FILL = bpy.context.active_object
FILL.data.size = 20
FILL.rotation_euler = (Vector((0, 0, 0)) - Vector((10, -16, 12))).to_track_quat("-Z", "Y").to_euler()
SUNS = {
    "day": ((-0.5, 0.35, -0.8), 3.2, (1.0, 0.93, 0.8), 900, (0.6, 0.7, 1.0)),
    "storm": ((-0.2, 0.5, -0.6), 1.6, (0.75, 0.8, 1.0), 700, (0.6, 0.65, 1.0)),
    "gold": ((-0.9, -0.2, -0.35), 3.0, (1.0, 0.82, 0.6), 800, (0.7, 0.78, 1.0)),
}


def mood(fr, name):
    lo, hi, st = SKIES[name]
    e = rpw.color_ramp.elements
    e[0].color, e[1].color = hexc(lo), hexc(hi)
    e[0].keyframe_insert("color", frame=fr)
    e[1].keyframe_insert("color", frame=fr)
    bg = wn.nodes["Background"].inputs["Strength"]
    bg.default_value = st
    bg.keyframe_insert("default_value", frame=fr)
    d, en, col, fe, fcol = SUNS[name]
    SUN.rotation_euler = Vector(d).to_track_quat("-Z", "Y").to_euler()
    SUN.data.energy, SUN.data.color = en, col
    FILL.data.energy, FILL.data.color = fe, fcol
    SUN.keyframe_insert("rotation_euler", frame=fr)
    SUN.data.keyframe_insert("energy", frame=fr)
    SUN.data.keyframe_insert("color", frame=fr)
    FILL.data.keyframe_insert("energy", frame=fr)
    FILL.data.keyframe_insert("color", frame=fr)


for fr, nm in [(1, "day"), (960, "day"), (1000, "storm"), (1079, "storm"), (1080, "day"), (1290, "day"), (1400, "gold")]:
    mood(fr, nm)
sun_disc = prim("uv_sphere", (-600, -150, 110), mat("sun", "#fff3c4", 1.0, emit="#ffd27a", strength=6), radius=26, segments=32, ring_count=16)

# ---------------------------------------------------------------- cameras: A rides the ship (inside shots), B is free (outside)
CA = camera("camA", lens=22)
CA.parent = SHIP
CB = camera("camB", lens=28)


def path(cam, keys):
    """keys: (frame, loc, target, lens). Bezier, auto-clamped (no overshoot); a scene jump = keys one frame apart."""
    for fr, loc, tgt, lens in keys:
        keycam(cam, fr, loc, tgt, lens=lens)
    for src in (cam.animation_data.action, cam.data.animation_data.action):
        for fc in src.fcurves:
            for kp in fc.keyframe_points:
                kp.handle_left_type = kp.handle_right_type = "AUTO_CLAMPED"


HX, HY = 6.0, -0.45  # hero spot
path(CA, [
    # s1 hook: on the floor beside the hole, the axe bites the plank; then slide back along the floor to show the hold
    (S["s1"], (6.2, 1.75, -0.95), (6.35, -0.8, -0.8), 22),
    (88, (6.05, 1.6, -1.0), (6.3, -0.8, -0.75), 22),
    (150, (1.4, 0.6, -0.5), (6.0, -0.6, -0.5), 22),
    (175, (-1.2, 0.1, -0.3), (5.8, -0.5, -0.5), 24),
    # s3 water: up the ladder inside the hatch with the man and his bucket, then out on deck facing the upper men
    (S["s3"], (3.4, -0.66, -0.8), (5.0, 0.1, -0.35), 18),
    (372, (3.4, -0.66, -0.65), (4.95, 0.1, -0.2), 18),
    (425, (3.45, -0.62, 1.8), (4.7, 0.1, 1.9), 18),
    (450, (5.9, -1.2, 2.65), (2.0, 0.4, 2.0), 20),
    (479, (5.6, -1.6, 2.55), (1.2, 0.6, 1.9), 22),
    # s4 the idea: wide low hold, push to the lower men, tilt down to the plank, then up at the hatch light
    (S["s4"], (-2.6, -1.3, -0.85), (3.8, 0.2, -0.55), 20),
    (530, (0.2, -1.0, -0.75), (3.6, 0.3, -0.45), 22),
    (560, (5.9, -0.9, 0.15), (6.4, -1.0, -1.4), 24),
    (585, (6.3, -0.95, 0.25), (6.55, -1.05, -1.4), 24),
    (640, (5.7, -0.5, -1.15), (4.1, 0.0, 1.7), 20),
    # s5 the axe: very low angle, the man raises the axe against the hatch light; tilt to the hatch as the upper men come down
    (S["s5"], (7.45, -1.75, -1.25), (6.0, -0.35, 0.45), 18),
    (682, (7.35, -1.7, -1.2), (5.6, -0.3, 0.65), 18),
    (712, (6.8, -1.4, -1.05), (4.2, 0.0, 1.5), 18),
    (753, (6.4, -1.5, -0.7), (4.7, 0.0, 0.1), 20),
    # s6 the answer: over the upper man's shoulder onto the hero; then down to the crack
    (S["s6"], (3.55, 1.0, 0.45), (6.1, -0.55, 0.15), 34),
    (835, (3.95, 1.35, 0.25), (6.1, -0.6, 0.05), 34),
    (870, (6.2, 0.2, -0.65), (6.55, -1.0, -1.35), 26),
    (903, (6.75, -0.35, -1.05), (6.6, -1.15, -1.4), 30),
    # s8 stopped: close on the arm, low angle as the axe drops, then back to show everyone in the hold
    (S["s8"], (7.9, -1.95, 0.2), (5.65, -0.25, 0.0), 26),
    (1112, (7.7, -1.9, -0.6), (5.7, -0.3, 0.2), 22),
    (1130, (7.4, -1.75, -1.0), (6.0, -0.35, 0.3), 20),
    (1150, (7.0, -1.2, -0.9), (6.3, -0.4, -1.0), 22),
    (1198, (0.6, 0.9, 0.35), (5.6, -0.3, -0.5), 22),
    # s9 ending: up through the hatch, up the mast, out to the ship small on a gold sea
    (S["s9"], (3.9, -0.3, -0.7), (3.95, 0.05, 2.6), 18),
    (1270, (3.9, -0.3, 1.9), (2.5, 0.0, 3.6), 18),
    (1330, (2.2, -3.0, 7.0), (-1.0, 0.0, 9.5), 22),
    (1400, (6.0, -12.0, 16.0), (-1.0, 0.0, 6.0), 24),
    (1500, (16.0, -30.0, 22.0), (0.0, 0.0, 2.5), 26),
    (1598, (18.0, -33.0, 23.0), (0.0, 0.0, 2.5), 26),
])
path(CB, [
    # s2 the ship: fly over the sea around the stern to the port side, rise over the deck, drop into the hatch
    (S["s2"], (-34.0, -24.0, 5.0), (0.0, 0.0, 1.5), 28),
    (260, (2.0, -30.0, 6.5), (0.0, 0.0, 1.5), 28),
    (300, (14.0, -15.0, 11.0), (1.0, 0.0, 1.5), 26),
    (335, (6.5, -4.5, 7.0), (4.0, 0.0, 0.2), 24),
    (356, (4.3, -0.4, 4.6), (4.05, 0.0, -1.4), 20),
    # s7 the replay: in the hold on the upper men, then out through the (vanishing) port wall; the ship floods and sinks
    (S["s7"], (2.3, 1.4, 0.3), (5.4, -0.4, 0.15), 30),
    (962, (2.6, 1.0, 0.25), (5.4, -0.5, 0.05), 30),
    (1000, (3.5, -8.5, 0.9), (2.5, 0.0, -0.4), 22),
    (1079, (4.0, -21.0, 5.0), (1.0, 0.0, -2.6), 24),
])
CUTS = [(1, CA), (S["s2"], CB), (S["s3"], CA), (S["s7"], CB), (S["s8"], CA)]

# ---------------------------------------------------------------- puppet spots (ship-local -> world, every frame)
SPOTS = {
    "hero": (HX, HY, FLOOR),
    "low1": (3.3, 1.35, FLOOR),
    "low2": (2.3, -1.15, FLOOR),
    "low3": (4.6, 1.55, FLOOR),
    "up1": (1.6, 0.9, DECK),
    "up2": (0.2, -1.6, DECK),
    "up3": (-2.4, 1.3, DECK),
    "up4": (2.9, -2.4, DECK),
    "deck_low1": (5.6, 0.9, DECK),  # the lower men on deck at the end
    "deck_low2": (6.8, -0.9, DECK),
    "hole": (HOLE[0], HOLE[1], FLOOR),
    "lantern": LANT,
    "hatch": (4.0, 0.0, DECK),
    "deck_hero": (4.9, -1.3, DECK),
    # hatch light: 4 corners of the opening and where the sun lands on the floor (2D god-rays in Remotion)
    "hc0": (3.35, -0.65, DECK), "hc1": (4.65, -0.65, DECK), "hc2": (4.65, 0.65, DECK), "hc3": (3.35, 0.65, DECK),
    "hf0": (4.25, -0.65, FLOOR), "hf1": (5.55, -0.65, FLOOR), "hf2": (5.55, 0.65, FLOOR), "hf3": (4.25, 0.65, FLOOR),
    "bucket": (2.6, -2.9, DECK),
}


def climber(fr):
    """The man with the bucket in s3: ladder foot -> up the rungs -> steps onto the deck."""
    if fr < 372:
        return (LAD_B[0] + 0.25, -0.05, FLOOR)
    if fr < 425:
        p = (fr - 372) / 53
        return (LAD_B[0] + (LAD_T[0] - LAD_B[0]) * p + 0.22, 0.0, FLOOR + (DECK + 0.05 - FLOOR) * p)
    p = min(1.0, (fr - 425) / 18)
    return (4.8 + 0.6 * p, 0.0 + 0.3 * p, DECK)


def descender(fr, delay):
    """Upper men coming down the ladder in s5 (from the hatch rim to the floor), then standing by the ladder;
    in s8 the first one has stepped up beside the hero to hold his arm."""
    if fr >= 1080 and delay == 0:
        return (6.05, 0.55, FLOOR)
    a, b = 700 + delay, 735 + delay
    if fr < a:
        return (4.2 - delay * 0.01, -0.95 + delay * 0.04, DECK)
    if fr < b:
        p = (fr - a) / (b - a)
        return (LAD_T[0] + (LAD_B[0] - LAD_T[0]) * p + 0.2, -0.1, DECK + (FLOOR - DECK) * p)
    return (4.7 - delay * 0.02, 0.55 - delay * 0.05, FLOOR)


def points(fr):
    mw = SHIP.matrix_world
    pts = {k: mw @ Vector(v) for k, v in SPOTS.items()}
    pts["climber"] = mw @ Vector(climber(fr))
    pts["desc1"] = mw @ Vector(descender(fr, 0))
    pts["desc2"] = mw @ Vector(descender(fr, 14))
    return pts


ink_lines(px=2.4, color=INK)
finish(CUTS, points, expo=0.0, view="Standard", motion_blur=True)
