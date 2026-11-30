# Background plates for "Jurayj ki Gawahi": a hill village of Bani Israel with a small mud-and-stone hermitage on a
# rocky knoll above the village square.
#   blender -b -P blender/plates/hill_village.py -- --shot wide --out public/plates/jurayj-ki-gawahi [--w 1350] [--samples 48] [--denoise 1]
# Every shot carries its own light (noon / dusk / storm / gold) and the hermitage state (intact / broken / rebuilt),
# so one script gives the whole story. Same toon-ish look as madinah_dusk.py (soft painted materials + Freestyle
# outlines) so our 2D puppets fit in. Each shot writes <shot>.png + <shot>.json (anchors in plate px + pxPerM).
import json
import math
import os
import random
import sys

import bmesh
import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Matrix, Vector

argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []


def arg(name, default):
    return type(default)(argv[argv.index(name) + 1]) if name in argv else default


SHOT = arg("--shot", "wide")
OUT = arg("--out", "public/plates/jurayj-ki-gawahi")
W = arg("--w", 1350)
SAMPLES = arg("--samples", 48)
DENOISE = arg("--denoise", 1)
random.seed(7)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

# ------------------------------------------------------------------ shots: camera, light mood, hermitage state
# The village square is around the origin; the knoll (hermitage on top) is at y = 16; the camera mostly looks +y.
SHOTS = {
    # establishing: high over the square, the knoll and its hermitage beyond, hills
    "wide": dict(loc=(7.0, -13.0, 7.0), look=(0.0, 12.0, 2.6), lens=22, f=None, mood="noon", state="intact"),
    # inside the hermitage: prayer mat, lamp niche on the back wall
    "inside": dict(loc=(0.95, 14.95, 3.55), look=(-0.25, 17.1, 2.75), lens=17, f=None, mood="noon", state="intact"),
    # inside, toward the window/door (backlit): behind his face in close-ups
    "inside_cu": dict(loc=(0.0, 16.9, 3.75), look=(0.0, 14.4, 3.7), lens=30, f=0.7, mood="noon", state="intact"),
    # from the window, looking down the path to where his mother stands
    "window_down": dict(loc=(0.0, 14.95, 5.35), look=(0.6, 7.6, 0.2), lens=22, f=None, mood="noon", state="intact"),
    # at the foot of the knoll, low, looking up the path to the window (the mother calls up)
    "foot": dict(loc=(1.6, 5.6, 0.8), look=(0.0, 16.0, 4.6), lens=22, f=None, mood="noon", state="intact"),
    "foot_dusk": dict(loc=(1.6, 5.6, 0.8), look=(0.0, 16.0, 4.6), lens=22, f=None, mood="dusk", state="intact"),
    # behind the mother's face at dusk: down over the village into the low sun (soft)
    "dusk_cu": dict(loc=(0.3, 10.0, 2.1), look=(0.6, -4.0, 0.8), lens=30, f=0.8, mood="dusk", state="intact"),
    # the path up to the door (a woman comes up; he stands in the door)
    "path": dict(loc=(3.4, 9.6, 1.7), look=(0.0, 14.4, 2.9), lens=24, f=None, mood="noon", state="intact"),
    # the square under storm clouds, the hermitage on the knoll behind
    "square_storm": dict(loc=(2.6, -7.5, 0.75), look=(-0.5, 10.0, 2.7), lens=22, f=None, mood="storm", state="intact"),
    # on the knoll: the mob at the hermitage (before / after it is smashed)
    "knoll_storm": dict(loc=(4.6, 8.4, 2.3), look=(0.0, 15.8, 3.4), lens=22, f=None, mood="storm", state="intact"),
    "rubble_storm": dict(loc=(4.6, 8.4, 2.3), look=(0.0, 15.8, 3.4), lens=22, f=None, mood="storm", state="broken"),
    # behind faces in the square, storm (soft)
    "cu_storm": dict(loc=(0.0, 2.0, 1.6), look=(-1.0, -12.0, 2.2), lens=30, f=0.8, mood="storm", state="intact"),
    # the square in golden light after the truth: rubble on the knoll
    "square_gold": dict(loc=(2.6, -7.5, 0.75), look=(-0.5, 10.0, 2.7), lens=22, f=None, mood="gold", state="broken"),
    # behind faces in golden light, toward the knoll (soft)
    "cu_gold": dict(loc=(0.0, -2.0, 1.6), look=(0.0, 16.0, 3.4), lens=30, f=0.8, mood="gold", state="broken"),
    # the hermitage rising again in fresh mud
    "rebuild_gold": dict(loc=(4.2, 9.0, 1.9), look=(0.0, 15.8, 3.1), lens=22, f=None, mood="gold", state="rebuilt"),
}
SH = SHOTS[SHOT]
MOOD = SH["mood"]
STATE = SH["state"]


def hexc(h, a=1.0):
    h = h.lstrip("#")
    c = [int(h[i : i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c] + [a]


def mat_plain(name, color, rough=0.9, emit=None, strength=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = hexc(color)
    b.inputs["Roughness"].default_value = rough
    if emit:
        b.inputs["Emission Color"].default_value = hexc(emit)
        b.inputs["Emission Strength"].default_value = strength
    return m


def mat_noise(name, c1, c2, scale=4.0, rough=0.95, bump=0.15, detail=3.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    tc = nt.nodes.new("ShaderNodeTexCoord")
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = scale
    nz.inputs["Detail"].default_value = detail
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = hexc(c1)
    ramp.color_ramp.elements[1].color = hexc(c2)
    ramp.color_ramp.elements[0].position = 0.35
    ramp.color_ramp.elements[1].position = 0.65
    bp = nt.nodes.new("ShaderNodeBump")
    bp.inputs["Strength"].default_value = bump
    nt.links.new(tc.outputs["Object"], nz.inputs["Vector"])
    nt.links.new(nz.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
    nt.links.new(nz.outputs["Fac"], bp.inputs["Height"])
    nt.links.new(bp.outputs["Normal"], b.inputs["Normal"])
    b.inputs["Roughness"].default_value = rough
    return m


def mat_bricks(name, c1, c2, mortar):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Rotation"].default_value = (math.radians(90), 0, 0)
    br = nt.nodes.new("ShaderNodeTexBrick")
    br.inputs["Color1"].default_value = hexc(c1)
    br.inputs["Color2"].default_value = hexc(c2)
    br.inputs["Mortar"].default_value = hexc(mortar)
    br.inputs["Scale"].default_value = 3.2
    br.inputs["Mortar Size"].default_value = 0.012
    br.inputs["Brick Width"].default_value = 0.6
    br.inputs["Row Height"].default_value = 0.22
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = 2.0
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.inputs["B"].default_value = hexc(c2)
    bp = nt.nodes.new("ShaderNodeBump")
    bp.inputs["Strength"].default_value = 0.25
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], br.inputs["Vector"])
    nt.links.new(tc.outputs["Object"], nz.inputs["Vector"])
    nt.links.new(br.outputs["Color"], mix.inputs["A"])
    nt.links.new(nz.outputs["Fac"], mix.inputs["Factor"])
    nt.links.new(mix.outputs["Result"], b.inputs["Base Color"])
    nt.links.new(br.outputs["Fac"], bp.inputs["Height"])
    nt.links.new(bp.outputs["Normal"], b.inputs["Normal"])
    b.inputs["Roughness"].default_value = 0.95
    return m


WALLS = [mat_bricks("wall%d" % i, a, c, mo) for i, (a, c, mo) in enumerate([("#c99868", "#d8aa78", "#b88a5c"), ("#d4a676", "#e2b886", "#c29466"), ("#bf8e60", "#cc9c6c", "#ad7f52")])]
HERMIT = mat_bricks("hermit", "#b8a08a", "#c8b098", "#9a8670")  # stone-grey mud bricks: the hermitage stands out
FRESH = mat_noise("freshmud", "#7a5232", "#8e6240", 5, 1.0, 0.3)
PLASTER = mat_noise("plaster", "#d8ae7e", "#e6c094", 3, 0.95, 0.2)
LIME = mat_noise("lime", "#e6dac2", "#f2e8d4", 3, 0.95, 0.15)
GROUND = mat_noise("ground", "#b47c44", "#c99456", 1.4, 1.0, 0.35, 6)
GRASS = mat_noise("grass", "#6a8a34", "#86a040", 2.0, 1.0, 0.3, 5)
ROCK = mat_noise("rock", "#9a8a78", "#b4a28c", 5, 0.95, 0.5)
WOOD = mat_noise("wood", "#6a4226", "#8a5a36", 14, 0.85, 0.2, 2)
LEAF = mat_noise("leaf", "#4f7a34", "#6a9440", 6, 0.85, 0.2)
LEAF2 = mat_noise("leaf2", "#5e8a3a", "#7aa048", 6, 0.85, 0.2)
DARK = mat_plain("dark", "#1a0f08", 1.0)
RUG = mat_noise("rug", "#7a2430", "#94303a", 12, 0.95, 0.05)
CLOTH = [mat_noise("cloth%d" % i, a, b, 10, 0.95, 0.05) for i, (a, b) in enumerate([("#b83a2a", "#c84a34"), ("#2f6aa8", "#3a7ab8"), ("#d8a030", "#e8b040")])]
POT = mat_noise("pot", "#a85e38", "#c47448", 6, 0.8, 0.1)
HILLS = mat_noise("hills", "#6a84a0", "#7a92ac", 2, 1.0, 0.1)
LAMP = mat_plain("lamp", "#ffd890", 0.5, "#ffb050", 18.0)
SUN_DISC = mat_plain("sun", "#fff0c0", 1.0, "#ffd88a", 30.0)
CLOUD = mat_plain("cloud", "#ffffff", 1.0)
STORMCLOUD = mat_plain("stormcloud", "#4a4e58", 1.0)


class Batch:
    def __init__(self):
        self.bm = bmesh.new()

    def box(self, center, size, quat):
        mat = Matrix.Translation(center) @ quat.to_matrix().to_4x4() @ Matrix.Diagonal((size[0], size[1], size[2], 1.0))
        bmesh.ops.create_cube(self.bm, size=1.0, matrix=mat)

    def build(self, name, m):
        me = bpy.data.meshes.new(name)
        self.bm.to_mesh(me)
        self.bm.free()
        o = bpy.data.objects.new(name, me)
        bpy.context.scene.collection.objects.link(o)
        me.materials.append(m)
        return o


def put(o, m):
    o.data.materials.clear()
    o.data.materials.append(m)
    return o


def box(loc, size, m, bevel=0.03, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(location=loc, rotation=rot)
    o = bpy.context.active_object
    o.scale = (size[0] / 2, size[1] / 2, size[2] / 2)
    bpy.ops.object.transform_apply(scale=True)
    if bevel:
        mod = o.modifiers.new("bev", "BEVEL")
        mod.width = bevel
        mod.segments = 2
    return put(o, m)


def blob(loc, scale, m, sub=2):
    bpy.ops.mesh.primitive_ico_sphere_add(radius=1, location=loc, subdivisions=sub)
    o = bpy.context.active_object
    o.scale = scale
    return put(o, m)


# ------------------------------------------------------------------ terrain: flat village + the knoll
KX, KY, KH, KRX, KRY = 0.0, 16.0, 2.2, 9.0, 8.0


def gz(x, y):
    """Ground height at (x, y)."""
    q = 1 - ((x - KX) / KRX) ** 2 - ((y - KY) / KRY) ** 2
    return KH * math.sqrt(q) if q > 0 else 0.0


bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 20, 0))
g = bpy.context.active_object
g.scale = (260, 260, 1)
bpy.ops.object.transform_apply(scale=True)
put(g, GROUND)
# the knoll: a squashed sphere, displaced a little
bpy.ops.mesh.primitive_uv_sphere_add(radius=1, location=(KX, KY, 0), segments=48, ring_count=24)
k = bpy.context.active_object
k.scale = (KRX, KRY, KH)
bpy.ops.object.transform_apply(scale=True)
d = k.modifiers.new("disp", "DISPLACE")
d.texture = bpy.data.textures.new("kn", "CLOUDS")
d.texture.noise_scale = 1.2
d.strength = 0.12
put(k, GROUND)
# grass patches + rocks on the knoll and around the square
for i in range(70):
    a = random.uniform(0, math.tau)
    r = random.uniform(3.6, 9.5)
    x, y = KX + math.cos(a) * r, KY + math.sin(a) * r * 0.9
    if abs(x) < 1.1 and y < KY - 2:
        continue  # keep the path clear
    s = random.uniform(0.15, 0.5)
    blob((x, y, gz(x, y) + s * 0.25), (s * 1.3, s, s * 0.8), ROCK, 1)
for i in range(40):
    x, y = random.uniform(-26, 26), random.uniform(-14, 34)
    if abs(x) < 8 and -6 < y < 8:
        continue  # the square stays open
    s = random.uniform(0.6, 1.6)
    blob((x, y, gz(x, y)), (s * 1.6, s, 0.12), GRASS, 1)
# path up the knoll: flat stones
for i in range(14):
    y = 7.8 + i * 0.48
    x = math.sin(i * 0.7) * 0.25
    box((x, y, gz(x, y) + 0.04), (1.0 + random.uniform(-0.2, 0.2), 0.42, 0.12), ROCK, 0.04, rot=(0, 0, random.uniform(-0.15, 0.15)))

# far hills
for i in range(16):
    a = math.radians(30 + i * 8)
    r = random.uniform(120, 170)
    h = random.uniform(18, 40)
    blob((math.cos(a) * r, math.sin(a) * r, -4), (random.uniform(30, 55), 25, h), HILLS, 2)

# ------------------------------------------------------------------ the hermitage on the knoll (front faces -y)
HW, HH, WT = 2.8, 4.4, 0.3
HB = gz(KX, KY) - 0.2  # base sinks a little into the knoll
FRONT = KY - HW / 2
WIN_Z = HB + 3.3
if STATE == "intact":
    # back + sides
    box((KX, KY + HW / 2 - WT / 2, HB + HH / 2), (HW, WT, HH), HERMIT, 0.03)
    # side walls start behind the front wall (no coplanar faces: they render black in Cycles)
    box((KX - HW / 2 + WT / 2, KY + WT / 2, HB + HH / 2), (WT, HW - WT - 0.02, HH), HERMIT, 0.03)
    box((KX + HW / 2 - WT / 2, KY + WT / 2, HB + HH / 2), (WT, HW - WT - 0.02, HH), HERMIT, 0.03)
    # front with a door (0.95 x 2.1) and a window (0.9 x 0.8) above it
    fy = FRONT + WT / 2
    side_w = (HW - 0.95) / 2
    box((KX - HW / 2 + side_w / 2, fy, HB + HH / 2), (side_w, WT, HH), HERMIT, 0.03)
    box((KX + HW / 2 - side_w / 2, fy, HB + HH / 2), (side_w, WT, HH), HERMIT, 0.03)
    box((KX, fy, HB + 0.2 + 2.1 + (WIN_Z - 0.4 - HB - 2.3) / 2), (0.95, WT, WIN_Z - 0.4 - HB - 2.3), HERMIT, 0.02)
    top0 = WIN_Z + 0.4
    box((KX, fy, (top0 + HB + HH) / 2), (0.95, WT, HB + HH - top0), HERMIT, 0.02)
    box((KX, fy, HB + 0.1), (0.95, WT, 0.2), HERMIT, 0.02)  # threshold
    # roof + parapet + beam ends
    box((KX, KY, HB + HH + 0.08), (HW + 0.1, HW + 0.1, 0.16), PLASTER, 0.02)
    box((KX, KY, HB + HH + 0.3), (HW + 0.25, HW + 0.25, 0.3), PLASTER, 0.04)
    for bx in (-1.0, -0.33, 0.33, 1.0):
        bpy.ops.mesh.primitive_cylinder_add(radius=0.07, depth=0.5, location=(KX + bx, FRONT - 0.15, HB + HH - 0.25), rotation=(math.radians(90), 0, 0), vertices=8)
        put(bpy.context.active_object, WOOD)
    # door leaf open inwards, window sill
    box((KX - 0.42, FRONT + 0.55, HB + 1.25), (0.06, 0.9, 2.05), WOOD, 0.01)
    box((KX, FRONT - 0.06, WIN_Z - 0.42), (1.1, 0.16, 0.08), WOOD, 0.01)
    # inside: floor, prayer mat, lamp niche + lamp, a jug, a shelf
    box((KX, KY, HB + 0.18), (HW - 2 * WT, HW - 2 * WT, 0.04), mat_noise("floor", "#9a7450", "#ad8660", 4), 0.0)
    box((KX - 0.15, KY + 0.35, HB + 0.21), (0.7, 1.25, 0.02), RUG, 0.0)
    box((KX + 0.7, KY + HW / 2 - WT - 0.01, HB + 1.9), (0.42, 0.06, 0.5), DARK, 0.0)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.07, location=(KX + 0.7, KY + HW / 2 - WT - 0.1, HB + 1.75))
    put(bpy.context.active_object, LAMP)
    bpy.ops.object.light_add(type="POINT", location=(KX + 0.7, KY + HW / 2 - WT - 0.35, HB + 1.9))
    pl = bpy.context.active_object
    pl.data.color = (1.0, 0.7, 0.4)
    pl.data.energy = 40
    blob((KX - 0.95, KY + 0.9, HB + 0.42), (0.18, 0.18, 0.24), POT, 2)
    box((KX + 0.95, KY - 0.2, HB + 2.6), (0.35, 0.9, 0.05), WOOD, 0.01)
elif STATE == "broken":
    # jagged stumps of the walls + rubble thrown down the front of the knoll
    for side in range(4):
        for j in range(7):
            t = (j + 0.5) / 7 - 0.5
            if side == 0:
                cx, cy, sx, sy = KX + t * HW, FRONT + WT / 2, HW / 7, WT
            elif side == 1:
                cx, cy, sx, sy = KX + t * HW, KY + HW / 2 - WT / 2, HW / 7, WT
            elif side == 2:
                cx, cy, sx, sy = KX - HW / 2 + WT / 2, KY + t * HW, WT, HW / 7
            else:
                cx, cy, sx, sy = KX + HW / 2 - WT / 2, KY + t * HW, WT, HW / 7
            if side == 0 and abs(t) < 0.2:
                continue
            h = random.uniform(0.25, 1.2 if side else 0.7)
            box((cx, cy, HB + h / 2), (sx, sy, h), HERMIT, 0.04, rot=(random.uniform(-0.05, 0.05), random.uniform(-0.05, 0.05), 0))
    for i in range(60):
        a = random.uniform(-math.pi * 0.95, -math.pi * 0.05)
        r = random.uniform(0.4, 4.5)
        x, y = KX + math.cos(a) * r * 1.2, FRONT + math.sin(a) * r * 0.9 + 0.6
        s = random.uniform(0.12, 0.35)
        box((x, y, gz(x, y) + s * 0.35), (s * 1.6, s * 1.1, s * 0.8), HERMIT, 0.03, rot=(random.uniform(0, 1), random.uniform(0, 1), random.uniform(0, 3)))
    for i in range(4):  # broken roof beams
        x = KX + random.uniform(-1.8, 1.8)
        y = FRONT - random.uniform(0.4, 2.2)
        bpy.ops.mesh.primitive_cylinder_add(radius=0.07, depth=random.uniform(1.0, 2.2), location=(x, y, gz(x, y) + 0.12), rotation=(math.radians(90), 0, random.uniform(0, 3)), vertices=8)
        put(bpy.context.active_object, WOOD)
else:  # rebuilt: fresh dark mud walls rising, poles, baskets of mud
    for (cx, cy, sx, sy) in [
        (KX, KY + HW / 2 - WT / 2, HW, WT),
        (KX - HW / 2 + WT / 2, KY, WT, HW),
        (KX + HW / 2 - WT / 2, KY, WT, HW),
        (KX - HW / 2 + 0.47, FRONT + WT / 2, 0.94, WT),
        (KX + HW / 2 - 0.47, FRONT + WT / 2, 0.94, WT),
    ]:
        box((cx, cy, HB + 1.25), (sx, sy, 2.5), FRESH, 0.05)
    for (px, py) in [(-1.8, FRONT - 0.5), (1.8, FRONT - 0.5), (-1.8, KY + 1.8), (1.8, KY + 1.8)]:
        bpy.ops.mesh.primitive_cylinder_add(radius=0.06, depth=3.6, location=(KX + px, py, HB + 1.6), vertices=8)
        put(bpy.context.active_object, WOOD)
    for i in range(5):
        x, y = KX + random.uniform(-2.4, 2.4), FRONT - random.uniform(0.6, 2.4)
        blob((x, y, gz(x, y) + 0.15), (0.3, 0.3, 0.18), FRESH, 2)
    for i in range(14):  # old stones piled aside
        x, y = KX + 2.6 + random.uniform(0, 1.2), FRONT + random.uniform(-1.5, 1.5)
        s = random.uniform(0.12, 0.3)
        box((x, y, gz(x, y) + s * 0.4), (s * 1.6, s * 1.1, s * 0.8), HERMIT, 0.03, rot=(0, 0, random.uniform(0, 3)))


# ------------------------------------------------------------------ village houses around the square
def house(cx, cy, w, d, h, face, m, door=True, cloth=None):
    """Flat-roofed mud house centred at (cx, cy), front facing `face` (unit x/y direction)."""
    fx, fy = face
    box((cx, cy, h / 2), (w if fy else d, d if fy else w, h), m, 0.04)
    box((cx, cy, h + 0.12), ((w if fy else d) + 0.12, (d if fy else w) + 0.12, 0.24), PLASTER, 0.04)
    front = Vector((cx + fx * (d / 2 + 0.01), cy + fy * (d / 2 + 0.01), 0))
    side = Vector((-fy, fx, 0))
    if door:
        p = front + side * (-w * 0.2)
        box((p.x, p.y, 1.0), (0.9 if fy else 0.06, 0.06 if fy else 0.9, 2.0), DARK, 0.0)
    p = front + side * (w * 0.25)
    box((p.x, p.y, h * 0.66), (0.45 if fy else 0.06, 0.06 if fy else 0.45, 0.4), DARK, 0.0)
    for k in range(int(w / 0.6)):
        q = front + side * (-w / 2 + 0.3 + k * 0.6)
        bpy.ops.mesh.primitive_cylinder_add(radius=0.06, depth=0.45, location=(q.x + fx * 0.15, q.y + fy * 0.15, h - 0.22), rotation=(math.radians(90) if fy else 0, 0 if fy else math.radians(90), 0), vertices=8)
        put(bpy.context.active_object, WOOD)
    if cloth is not None:
        p = front + side * (w * 0.05) + Vector((fx * 0.08, fy * 0.08, 0))
        box((p.x, p.y, 1.75), (1.1 if fy else 0.03, 0.03 if fy else 1.1, 0.8), CLOTH[cloth], 0.0)


house(-9.0, 2.0, 4.6, 4.0, 2.9, (1, 0), WALLS[0], cloth=0)
house(-9.5, -3.6, 4.0, 4.0, 3.3, (1, 0), WALLS[1])
house(-8.6, 7.2, 3.8, 3.6, 2.6, (1, 0), LIME)
house(9.0, 1.0, 4.6, 4.0, 3.0, (-1, 0), WALLS[2], cloth=1)
house(9.6, -4.4, 4.0, 4.0, 2.6, (-1, 0), LIME)
house(8.6, 6.6, 3.8, 3.6, 3.2, (-1, 0), WALLS[0], cloth=2)
house(-4.0, -10.5, 4.4, 4.0, 2.8, (0, 1), WALLS[1])
house(4.6, -11.0, 4.4, 4.0, 3.0, (0, 1), WALLS[2])
for i in range(10):  # more houses further out
    x = random.choice([-1, 1]) * random.uniform(13, 26)
    y = random.uniform(-14, 26)
    house(x, y, random.uniform(3.6, 5), 4, random.uniform(2.5, 3.4), (-1 if x > 0 else 1, 0), WALLS[i % 3] if i % 3 else LIME, door=i % 2 == 0)

# well ring in the square, clay pots, a low wall pen
bpy.ops.mesh.primitive_cylinder_add(radius=0.75, depth=0.65, location=(3.0, -1.2, 0.32), vertices=20)
o = bpy.context.active_object
sol = o.modifiers.new("sol", "SOLIDIFY")
put(o, ROCK)
box((3.0, -1.2, 0.55), (1.2, 0.06, 0.06), WOOD, 0.0)
for (x, y) in [(-6.4, 0.8), (-6.2, 1.5), (6.3, -0.4)]:
    blob((x, y, 0.28), (0.25, 0.25, 0.3), POT, 2)
for i in range(8):
    box((-14.0 + i * 0.9, 12.5, 0.35), (0.85, 0.3, 0.7), ROCK, 0.04)


# ------------------------------------------------------------------ trees
def tree(x, y, s=1.0, m=LEAF):
    z0 = gz(x, y)
    bpy.ops.mesh.primitive_cylinder_add(radius=0.16 * s, depth=2.4 * s, location=(x, y, z0 + 1.2 * s), vertices=8)
    put(bpy.context.active_object, WOOD)
    for (a, b, c, r) in [(0, 0, 2.7, 1.25), (0.75, 0.3, 2.4, 0.9), (-0.7, -0.2, 2.45, 0.95), (0.1, -0.25, 3.3, 0.85), (-0.3, 0.5, 3.0, 0.8)]:
        blob((x + a * s, y + b * s, z0 + c * s), (r * s, r * s, r * 0.85 * s), m, 2)


tree(-5.2, 9.5, 1.1)
tree(7.4, 11.2, 0.95, LEAF2)
tree(-11.5, 11.0, 1.25)
tree(-4.0, 13.2, 0.8, LEAF2)
tree(4.2, 19.0, 1.0)
tree(-6.5, 21.5, 1.2)
tree(11.5, -8.0, 1.1, LEAF2)
tree(-12.5, -8.5, 1.3)
tree(-18.0, 4.0, 1.4)
tree(16.0, 12.0, 1.2, LEAF2)

# ------------------------------------------------------------------ sky + light per mood
MOODS = {
    #        elev, azimuth, sun energy, sun colour, sky strength, tint mix, tint colour, exposure
    "noon": (55, 150, 4.2, (1.0, 0.96, 0.9), 0.5, 0.0, (0.3, 0.3, 0.3, 1), -0.1),
    "dusk": (7, 60, 3.6, (1.0, 0.55, 0.3), 0.45, 0.4, (0.95, 0.42, 0.22, 1), 0.3),
    "storm": (38, 205, 1.4, (0.8, 0.84, 0.95), 0.45, 0.8, (0.2, 0.22, 0.27, 1), 0.15),
    "gold": (12, 60, 3.8, (1.0, 0.74, 0.45), 0.45, 0.4, (1.0, 0.66, 0.3, 1), 0.2),
}
elev, azim, energy, scol, skys, grey, tint, expo = MOODS[MOOD]
world = bpy.data.worlds.new(MOOD)
scene.world = world
world.use_nodes = True
wn = world.node_tree
bg = wn.nodes["Background"]
sky = wn.nodes.new("ShaderNodeTexSky")
sky.sky_type = "NISHITA"
sky.sun_elevation = math.radians(elev)
sky.sun_rotation = math.radians(azim)
sky.air_density = 1.2
sky.dust_density = 2.5 if MOOD != "noon" else 1.2
sky.sun_disc = False
mix = wn.nodes.new("ShaderNodeMix")
mix.data_type = "RGBA"
mix.inputs["Factor"].default_value = grey
mix.inputs["B"].default_value = tint
wn.links.new(sky.outputs["Color"], mix.inputs["A"])
wn.links.new(mix.outputs["Result"], bg.inputs["Color"])
bg.inputs["Strength"].default_value = skys

e, a = math.radians(elev), math.radians(azim)
sun_dir = Vector((-math.sin(a) * math.cos(e), math.cos(a) * math.cos(e), math.sin(e)))  # towards the sun
bpy.ops.object.light_add(type="SUN", location=(0, 0, 10))
sun = bpy.context.active_object
sun.data.color = scol
sun.data.energy = energy
sun.data.angle = math.radians(4 if MOOD != "storm" else 20)
sun.rotation_euler = (-sun_dir).to_track_quat("-Z", "Y").to_euler()
if MOOD in ("dusk", "gold"):
    p = sun_dir * 230
    bpy.ops.mesh.primitive_uv_sphere_add(radius=7, location=p)
    put(bpy.context.active_object, SUN_DISC)

# clouds: soft white puffs, or a low dark storm deck
for i in range(14 if MOOD == "storm" else 8):
    a2 = math.radians(random.uniform(20, 160))
    r = random.uniform(70, 140)
    z = random.uniform(30, 55) if MOOD != "storm" else random.uniform(22, 36)
    s = random.uniform(10, 18) if MOOD != "storm" else random.uniform(16, 26)
    for j in range(3):
        blob((math.cos(a2) * r + (j - 1) * s * 0.9, math.sin(a2) * r, z + random.uniform(-2, 2)), (s, s * 0.6, s * 0.4), STORMCLOUD if MOOD == "storm" else CLOUD, 2)

# ------------------------------------------------------------------ camera
bpy.ops.object.camera_add(location=SH["loc"])
cam = bpy.context.active_object
cam.rotation_euler = (Vector(SH["look"]) - Vector(SH["loc"])).to_track_quat("-Z", "Y").to_euler()
cam.data.lens = SH["lens"]
cam.data.sensor_fit = "VERTICAL"
cam.data.clip_start = 0.05
scene.camera = cam
if SH["f"]:
    cam.data.dof.use_dof = True
    cam.data.dof.focus_distance = SH["f"]
    cam.data.dof.aperture_fstop = 1.8

# ------------------------------------------------------------------ render
r = scene.render
r.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = SAMPLES
scene.cycles.use_adaptive_sampling = True
scene.cycles.max_bounces = 4
scene.cycles.use_denoising = bool(DENOISE)
if DENOISE:
    scene.cycles.denoiser = "OPENIMAGEDENOISE"
r.resolution_x = W
r.resolution_y = int(W * 16 / 9)
r.resolution_percentage = 100
r.use_freestyle = True
r.line_thickness_mode = "RELATIVE"
r.line_thickness = 1.1
fs = scene.view_layers[0].freestyle_settings
ls = fs.linesets[0] if fs.linesets else fs.linesets.new("outline")
ls.select_by_visibility = True
ls.select_by_edge_types = True
ls.select_silhouette = True
ls.select_border = True
ls.select_crease = True
if ls.linestyle is None:
    ls.linestyle = bpy.data.linestyles.new("ink")
ls.linestyle.color = (0.24, 0.16, 0.12)
ls.linestyle.thickness = 2.2
ls.linestyle.alpha = 0.8
try:
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Punchy"
except Exception:
    scene.view_settings.view_transform = "Filmic"
scene.view_settings.exposure = expo
r.image_settings.file_format = "PNG"
os.makedirs(OUT, exist_ok=True)
r.filepath = os.path.join(os.path.abspath(OUT), SHOT + ".png")
bpy.ops.render.render(write_still=True)

# ------------------------------------------------------------------ anchors (plate px + px per metre)
ANCHORS = {
    "mat": (KX - 0.15, KY + 0.35, HB + 0.2),
    "room_front": (KX, FRONT + 0.6, HB + 0.2),
    "door": (KX, FRONT - 0.15, gz(KX, FRONT - 0.15)),
    "door_l": (KX - 1.4, FRONT - 0.6, gz(KX - 1.4, FRONT - 0.6)),
    "door_r": (KX + 1.5, FRONT - 0.7, gz(KX + 1.5, FRONT - 0.7)),
    "path_top": (KX + 0.1, FRONT - 1.8, gz(KX + 0.1, FRONT - 1.8)),
    "path_mid": (KX + 0.2, 11.0, gz(KX + 0.2, 11.0)),
    "path_low": (KX + 0.3, 8.6, gz(KX + 0.3, 8.6)),
    "foot": (KX + 0.4, 7.4, 0.0),
    "foot_l": (KX - 2.0, 7.0, 0.0),
    "foot_r": (KX + 2.4, 7.2, 0.0),
    "sq": (0.0, 0.0, 0.0),
    "sq_l": (-2.6, 0.6, 0.0),
    "sq_r": (2.2, 1.2, 0.0),
    "sq_far": (-0.6, 4.0, 0.0),
    "sq_near": (0.8, -3.2, 0.0),
    "meadow": (-15.0, 9.0, 0.0),
    "far_l": (-6.0, 5.5, 0.0),
}
H = r.resolution_y
meta = {"shot": SHOT, "mood": MOOD, "state": STATE, "w": W, "h": H, "anchors": {}}
for name, p in ANCHORS.items():
    v = world_to_camera_view(scene, cam, Vector(p))
    v2 = world_to_camera_view(scene, cam, Vector(p) + Vector((0, 0, 1.0)))
    if v.z <= 0:
        continue
    meta["anchors"][name] = {"x": round(v.x * W, 1), "y": round((1 - v.y) * H, 1), "pxPerM": round(abs(v2.y - v.y) * H, 1)}
with open(os.path.join(OUT, SHOT + ".json"), "w") as fh:
    json.dump(meta, fh, indent=1)
print("PLATE", SHOT, json.dumps(meta))
