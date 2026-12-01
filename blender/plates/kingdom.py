# Background plates for "Ladka, Jaadugar aur Badshah" (Sahih Muslim 3005): an old kingdom by the sea.
#   blender -b -P blender/plates/kingdom.py -- --shot throne --out public/plates/ladka-jaadugar-badshah [--w 1350] [--samples 48] [--denoise 1]
# One script, five sets far apart in one world (only the set of the shot is built):
#   palace  - teal-tiled throne hall, gold trim, braziers, red carpet, the throne on a dais
#   road    - dusty road through gold fields, the monk's stone hut with a lamp, the magician's dark tower far away
#   peak    - a rocky mountain summit above a valley
#   sea     - a stormy sea (Ocean modifier), the city on a far shore
#   plain   - the great plain at a red sunset: a huge crowd, the king's dais, a lone trunk far away, city walls
# Same toon-ish look as the other plates (painted materials + Freestyle outlines) so our 2D puppets fit in.
# Each shot writes <shot>.png + <shot>.json (anchors in plate px + pxPerM).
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


SHOT = arg("--shot", "throne")
OUT = arg("--out", "public/plates/ladka-jaadugar-badshah")
W = arg("--w", 1350)
SAMPLES = arg("--samples", 48)
DENOISE = arg("--denoise", 1)
random.seed(11)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

# ------------------------------------------------------------------ shots: set, camera, light mood, state
SHOTS = {
    # palace: the hall runs along +y, the throne dais at y = 9
    "throne": dict(set="palace", loc=(0.6, -7.5, 1.55), look=(0.0, 9.0, 2.4), lens=22, f=None, mood="hall", state=""),
    "throne_cu": dict(set="palace", loc=(0.2, 7.0, 2.4), look=(0.0, -10.0, 1.6), lens=30, f=0.8, mood="hall", state=""),
    "hall_cu": dict(set="palace", loc=(1.8, -1.5, 1.6), look=(-0.6, 10.0, 2.3), lens=30, f=0.8, mood="hall", state=""),
    "hall_side": dict(set="palace", loc=(2.9, -3.0, 2.2), look=(-1.0, 9.0, 1.2), lens=22, f=None, mood="hall", state=""),
    # road: runs along +y; the monk's hut at (-3.2, 6.5); the magician's tower far at (14, 70)
    "road": dict(set="road", loc=(1.4, -6.0, 1.7), look=(0.0, 14.0, 1.9), lens=22, f=None, mood="noon", state="lit"),
    "hut": dict(set="road", loc=(2.6, 2.2, 1.45), look=(-3.2, 6.8, 1.3), lens=22, f=None, mood="noon", state="lit"),
    "hut_dusk": dict(set="road", loc=(2.6, 2.2, 1.45), look=(-3.2, 6.8, 1.3), lens=22, f=None, mood="dusk", state="dark"),
    "beast_road": dict(set="road", loc=(-0.6, -3.5, 0.9), look=(0.3, 12.0, 2.3), lens=20, f=None, mood="noon", state="carts"),
    "road_cu": dict(set="road", loc=(1.2, 1.6, 1.5), look=(-6.0, 10.0, 1.6), lens=30, f=0.8, mood="noon", state="lit"),
    # peak: summit at (0, 0, PEAK_Z)
    "peak": dict(set="peak", loc=(11.0, -15.0, 15.5), look=(0.0, 0.0, 22.6), lens=24, f=None, mood="storm", state=""),
    # sea: the boat sits at (0, 10)
    "sea": dict(set="sea", loc=(2.0, -6.0, 2.6), look=(0.0, 14.0, 1.2), lens=22, f=None, mood="storm", state=""),
    # plain: the trunk at (0, 34), the king's dais at (0, 6), the crowd in a ring around the middle
    "plain_wide": dict(set="plain", loc=(9.0, -16.0, 15.0), look=(0.0, 22.0, 0.0), lens=20, f=None, mood="red", state=""),
    "plain_king": dict(set="plain", loc=(0.9, 3.6, 2.7), look=(0.0, 34.0, 1.6), lens=24, f=None, mood="red", state=""),
    "plain_crowd": dict(set="plain", loc=(-14.0, 4.0, 4.0), look=(6.0, 22.0, 1.0), lens=24, f=None, mood="red", state=""),
    "plain_cu": dict(set="plain", loc=(0.0, 8.0, 2.0), look=(8.0, 22.0, 1.6), lens=30, f=0.8, mood="red", state=""),
    "plain_sky": dict(set="plain", loc=(0.0, 4.0, 1.8), look=(0.0, 40.0, 24.0), lens=22, f=None, mood="red", state=""),
}
SH = SHOTS[SHOT]
SET = SH["set"]
MOOD = SH["mood"]
STATE = SH["state"]


def hexc(h, a=1.0):
    h = h.lstrip("#")
    c = [int(h[i : i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c] + [a]


def mat_plain(name, color, rough=0.9, emit=None, strength=0.0, metal=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = hexc(color)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if emit:
        b.inputs["Emission Color"].default_value = hexc(emit)
        b.inputs["Emission Strength"].default_value = strength
    return m


def mat_noise(name, c1, c2, scale=4.0, rough=0.95, bump=0.15, detail=3.0, metal=0.0):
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
    b.inputs["Metallic"].default_value = metal
    return m


def mat_tiles(name, c1, c2, grout, scale=2.5):
    """Square glazed tiles (checker of two tones) with thin grout."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    tc = nt.nodes.new("ShaderNodeTexCoord")
    br = nt.nodes.new("ShaderNodeTexBrick")
    br.offset = 0.0
    br.inputs["Color1"].default_value = hexc(c1)
    br.inputs["Color2"].default_value = hexc(c2)
    br.inputs["Mortar"].default_value = hexc(grout)
    br.inputs["Scale"].default_value = scale
    br.inputs["Mortar Size"].default_value = 0.015
    br.inputs["Brick Width"].default_value = 0.5
    br.inputs["Row Height"].default_value = 0.5
    bp = nt.nodes.new("ShaderNodeBump")
    bp.inputs["Strength"].default_value = 0.2
    nt.links.new(tc.outputs["Object"], br.inputs["Vector"])
    nt.links.new(br.outputs["Color"], b.inputs["Base Color"])
    nt.links.new(br.outputs["Fac"], bp.inputs["Height"])
    nt.links.new(bp.outputs["Normal"], b.inputs["Normal"])
    b.inputs["Roughness"].default_value = 0.35
    return m


SAND = mat_noise("sandstone", "#c99a64", "#dcb07a", 3, 0.9, 0.25)
STONE = mat_noise("stone", "#9a8a78", "#b4a28c", 5, 0.95, 0.5)
DARKSTONE = mat_noise("darkstone", "#3a3440", "#4a4252", 4, 0.9, 0.4)
GROUND = mat_noise("ground", "#b48048", "#c99658", 1.4, 1.0, 0.35, 6)
FIELD = mat_noise("field", "#c9a040", "#dcb450", 3.0, 1.0, 0.3, 5)
GRASS = mat_noise("grass", "#6a8a34", "#86a040", 2.0, 1.0, 0.3, 5)
WOOD = mat_noise("wood", "#6a4226", "#8a5a36", 14, 0.85, 0.2, 2)
LEAF = mat_noise("leaf", "#4f7a34", "#6a9440", 6, 0.85, 0.2)
GOLD = mat_noise("gold", "#c8962a", "#f0c450", 8, 0.3, 0.1, 2, 0.9)
TEAL = mat_tiles("teal", "#1f6f78", "#2a8a8e", "#e8dcc0")
FLOORT = mat_tiles("floor", "#e6d8bc", "#c9b48e", "#8a7454", 1.2)
RED = mat_noise("carpet", "#8e1c24", "#a8262e", 10, 0.95, 0.05)
PURPLE = mat_noise("purple", "#4a2a6a", "#5e3880", 10, 0.9, 0.05)
DARK = mat_plain("dark", "#1a0f08", 1.0)
HILLS = mat_noise("hills", "#6a84a0", "#7a92ac", 2, 1.0, 0.1)
FIRE = mat_plain("fire", "#ffb040", 0.5, "#ff8a20", 30.0)
LAMP = mat_plain("lamp", "#ffd890", 0.5, "#ffb050", 18.0)
GREENGLOW = mat_plain("greenglow", "#60ff90", 0.5, "#40ff70", 25.0)
SUN_DISC = mat_plain("sun", "#fff0c0", 1.0, "#ffd88a", 30.0)
CLOUD = mat_plain("cloud", "#ffffff", 1.0)
STORMCLOUD = mat_plain("stormcloud", "#4a4e58", 1.0)
WATER = mat_plain("water", "#1e4a5a", 0.12)
CLOTHS = [mat_noise("cloth%d" % i, a, b, 10, 0.95, 0.05) for i, (a, b) in enumerate([
    ("#b83a2a", "#c84a34"), ("#2f6aa8", "#3a7ab8"), ("#d8a030", "#e8b040"), ("#e8dcc0", "#f4ead6"),
    ("#5e8a3a", "#6e9a48"), ("#7a4a8c", "#8a5a9c"), ("#8a6a4a", "#9a7a5a")])]
SKIN = mat_noise("skin", "#c98a58", "#d99a66", 6, 0.8, 0.05)


class Batch:
    def __init__(self):
        self.bm = bmesh.new()

    def box(self, center, size, quat=None):
        q = quat.to_matrix().to_4x4() if quat else Matrix.Identity(4)
        mat = Matrix.Translation(center) @ q @ Matrix.Diagonal((size[0], size[1], size[2], 1.0))
        bmesh.ops.create_cube(self.bm, size=1.0, matrix=mat)

    def cyl(self, center, r, h, segs=8):
        mat = Matrix.Translation(center)
        bmesh.ops.create_cone(self.bm, cap_ends=True, segments=segs, radius1=r, radius2=r * 0.8, depth=h, matrix=mat)

    def ball(self, center, r):
        mat = Matrix.Translation(center) @ Matrix.Diagonal((r, r, r, 1.0))
        bmesh.ops.create_icosphere(self.bm, subdivisions=1, radius=1.0, matrix=mat)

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


def cyl(loc, r, h, m, verts=16, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, location=loc, vertices=verts, rotation=rot)
    return put(bpy.context.active_object, m)


def blob(loc, scale, m, sub=2):
    bpy.ops.mesh.primitive_ico_sphere_add(radius=1, location=loc, subdivisions=sub)
    o = bpy.context.active_object
    o.scale = scale
    return put(o, m)


def point_light(loc, energy, color=(1.0, 0.65, 0.35), radius=0.1):
    bpy.ops.object.light_add(type="POINT", location=loc)
    pl = bpy.context.active_object
    pl.data.color = color
    pl.data.energy = energy
    pl.data.shadow_soft_size = radius
    return pl


def ground(m, size=400, z=0.0, at=(0, 0)):
    bpy.ops.mesh.primitive_plane_add(size=1, location=(at[0], at[1], z))
    g = bpy.context.active_object
    g.scale = (size, size, 1)
    bpy.ops.object.transform_apply(scale=True)
    return put(g, m)


def far_hills(n=16, r0=120, r1=170, a0=30, a1=150, m=None):
    for i in range(n):
        a = math.radians(a0 + (a1 - a0) * i / max(1, n - 1))
        r = random.uniform(r0, r1)
        h = random.uniform(18, 40)
        blob((math.cos(a) * r, math.sin(a) * r, -4), (random.uniform(30, 55), 25, h), m or HILLS, 2)


def tree(x, y, s=1.0, z0=0.0, m=LEAF):
    cyl((x, y, z0 + 1.2 * s), 0.16 * s, 2.4 * s, WOOD, 8)
    for (a, b, c, r) in [(0, 0, 2.7, 1.25), (0.75, 0.3, 2.4, 0.9), (-0.7, -0.2, 2.45, 0.95), (0.1, -0.25, 3.3, 0.85)]:
        blob((x + a * s, y + b * s, z0 + c * s), (r * s, r * s, r * 0.85 * s), m, 2)


def palm(x, y, s=1.0):
    for k in range(6):
        cyl((x + k * 0.05 * s, y, (0.5 + k) * s), 0.18 * s * (1 - k * 0.06), 1.0 * s, WOOD, 8)
    top = Vector((x + 0.3 * s, y, 6.2 * s))
    for k in range(9):
        a = k / 9 * math.tau
        for j, (dist, drop) in enumerate([(0.8, 0.25), (2.0, 0.85)]):
            d = Vector((math.cos(a) * dist, math.sin(a) * dist, -drop * dist * 0.5))
            box(top + d * s, (1.4 * s, 0.45 * s * (1 - j * 0.3), 0.06), LEAF, 0.0, rot=(0, 0.25 + j * 0.5, a))


def city(cx, cy, n=24, spread=18, face=-1):
    """A far city: sandstone blocks, a few domes and towers."""
    for i in range(n):
        x = cx + random.uniform(-spread, spread)
        y = cy + random.uniform(-4, 6)
        h = random.uniform(3, 8)
        box((x, y, h / 2), (random.uniform(3, 6), random.uniform(3, 5), h), SAND, 0.05)
        if i % 5 == 0:
            blob((x, y, h + 0.6), (1.6, 1.6, 1.6), GOLD if i % 10 == 0 else SAND, 2)
    for k in range(3):
        cyl((cx + (k - 1) * spread * 0.6, cy + 2, 7), 0.9, 14, SAND, 12)
        blob((cx + (k - 1) * spread * 0.6, cy + 2, 14.5), (1.2, 1.2, 1.6), TEAL, 2)


# ================================================================== set: palace (throne hall)
def build_palace():
    HL, HWD, HT = 26.0, 12.0, 8.5  # length (y from -12 to 14), width, height
    ground(FLOORT, 40)
    # walls: teal tiles below, sandstone above, gold band between
    for sx in (-1, 1):
        box((sx * HWD / 2, 1.0, 1.6), (0.4, HL, 3.2), TEAL, 0.0)
        box((sx * HWD / 2, 1.0, 3.2 + (HT - 3.2) / 2), (0.4, HL, HT - 3.2), SAND, 0.0)
        box((sx * (HWD / 2 - 0.22), 1.0, 3.25), (0.08, HL, 0.18), GOLD, 0.0)
        # tall arched windows high up, glowing with daylight
        for y in (-8, -3, 2, 7):
            box((sx * (HWD / 2 - 0.19), y, 5.6), (0.04, 1.2, 2.4), mat_plain("win%d%d" % (sx, y), "#fff2d0", 1.0, "#ffe0a0", 6.0), 0.0)
    box((0, 14.0, HT / 2), (HWD, 0.4, HT), SAND, 0.0)  # back wall
    box((0, 13.78, 1.6), (HWD, 0.06, 3.2), TEAL, 0.0)
    # the arched niche behind the throne: dark purple curtain + gold frame
    box((0, 13.7, 3.6), (4.2, 0.1, 6.0), PURPLE, 0.0)
    box((0, 13.62, 6.7), (4.6, 0.14, 0.3), GOLD, 0.02)
    for sx in (-1, 1):
        box((sx * 2.2, 13.62, 3.6), (0.24, 0.14, 6.2), GOLD, 0.02)
    blob((0, 13.6, 7.0), (2.3, 0.1, 1.2), GOLD, 2)
    box((0, -12.0, HT / 2), (HWD, 0.4, HT), SAND, 0.0)  # front wall (behind the camera mostly)
    box((0, 1.0, HT + 0.2), (HWD + 0.4, HL + 0.4, 0.4), mat_noise("ceil", "#6a3a2a", "#7a4a34", 6), 0.0)
    # beams across the ceiling
    for y in range(-11, 14, 2):
        box((0, y, HT - 0.2), (HWD, 0.25, 0.3), WOOD, 0.02)
    # two rows of columns with gold capitals
    for sx in (-1, 1):
        for y in (-9, -5, -1, 3, 7, 11):
            cyl((sx * 3.8, y, HT / 2), 0.38, HT, SAND, 20)
            cyl((sx * 3.8, y, 0.2), 0.55, 0.4, GOLD, 20)
            cyl((sx * 3.8, y, HT - 0.6), 0.55, 0.5, GOLD, 20)
    # the dais (3 steps), the throne
    for k in range(3):
        box((0, 10.5 + k * 0.5, 0.15 + k * 0.3), (6.0 - k * 1.2, 4.0 - k * 1.0, 0.3), SAND, 0.02)
        box((0, 10.5 + k * 0.5 - (2.0 - k * 0.5) + 0.03, 0.29 + k * 0.3), (6.0 - k * 1.2, 0.06, 0.03), GOLD, 0.0)
    TZ = 0.9
    box((0, 12.2, TZ + 0.3), (1.6, 1.2, 0.6), GOLD, 0.05)   # seat
    box((0, 12.75, TZ + 1.5), (1.6, 0.2, 2.4), GOLD, 0.05)  # back
    blob((0, 12.75, TZ + 2.8), (0.9, 0.12, 0.5), GOLD, 2)
    box((0, 12.15, TZ + 0.64), (1.4, 1.0, 0.1), RED, 0.03)  # cushion
    for sx in (-1, 1):
        box((sx * 0.85, 12.2, TZ + 0.75), (0.16, 1.2, 0.3), GOLD, 0.03)
    # red carpet down the hall
    box((0, -1.0, 0.012), (2.4, 22.0, 0.02), RED, 0.0)
    for sx in (-1, 1):
        box((sx * 1.15, -1.0, 0.025), (0.1, 22.0, 0.01), GOLD, 0.0)
    # braziers with fire on both sides of the carpet + banners on the columns
    for sx in (-1, 1):
        for y in (-6, 1, 8):
            cyl((sx * 2.6, y, 0.55), 0.12, 1.1, GOLD, 12)
            cyl((sx * 2.6, y, 1.15), 0.45, 0.25, GOLD, 16)
            blob((sx * 2.6, y, 1.4), (0.32, 0.32, 0.45), FIRE, 2)
            point_light((sx * 2.6, y, 1.8), 180, (1.0, 0.6, 0.3), 0.3)
        for y in (-5, 3, 11):
            box((sx * 3.8 - sx * 0.42, y, 5.2), (0.04, 1.0, 3.0), RED, 0.0)
            box((sx * 3.8 - sx * 0.44, y, 6.8), (0.06, 1.1, 0.12), GOLD, 0.0)
    # courtiers' cushions along the walls
    for sx in (-1, 1):
        for y in (-4, 0, 4):
            box((sx * 5.0, y, 0.2), (1.2, 1.6, 0.4), CLOTHS[(y + 4 + (sx + 1)) % 6], 0.08)
    # daylight through the windows (soft area lights)
    for sx in (-1, 1):
        bpy.ops.object.light_add(type="AREA", location=(sx * 4.5, 1.0, 6.2))
        a = bpy.context.active_object
        a.data.size = 3.0
        a.data.size_y = 20.0
        a.data.shape = "RECTANGLE"
        a.data.energy = 1400
        a.data.color = (1.0, 0.9, 0.75)
        a.rotation_euler = (0, math.radians(sx * 55), 0)
    return {
        "throne": (0, 11.6, 0.9),
        "dais_front": (0, 8.2, 0.0),
        "dais_l": (-1.6, 8.0, 0.0),
        "dais_r": (1.7, 8.1, 0.0),
        "carpet_mid": (0, 3.0, 0.0),
        "carpet_near": (0.2, -1.5, 0.0),
        "carpet_l": (-1.6, 2.4, 0.0),
        "carpet_r": (1.6, 2.2, 0.0),
        "side_l": (-3.0, 5.2, 0.0),
        "side_r": (2.8, 4.8, 0.0),
    }


# ================================================================== set: road (monk's hut, magician's tower)
def build_road():
    ground(GROUND, 400)
    # gold fields on both sides of the road, a low stone wall along them
    for sx in (-1, 1):
        box((sx * 26, 30, 0.04), (40, 120, 0.08), FIELD, 0.0)
        for i in range(60):
            box((sx * (6.2 + random.uniform(-0.1, 0.1)), -10 + i * 1.3, 0.3), (0.5, 1.2, 0.6), STONE, 0.05, rot=(0, 0, random.uniform(-0.1, 0.1)))
    # road ruts (darker strips) and pebbles
    for sx in (-0.7, 0.7):
        box((sx, 30, 0.01), (0.35, 120, 0.01), mat_noise("rut%d" % int(sx * 10), "#8a5e34", "#9a6a3e", 3), 0.0)
    for i in range(80):
        x, y = random.uniform(-3, 3), random.uniform(-8, 40)
        s = random.uniform(0.05, 0.15)
        blob((x, y, s * 0.3), (s * 1.4, s, s * 0.6), STONE, 1)
    # the monk's hut: small round stone hut with a domed roof, a door, a lamp in a niche
    HX, HY = -3.6, 7.2
    bpy.ops.mesh.primitive_cylinder_add(radius=1.6, depth=2.4, location=(HX, HY, 1.2), vertices=24)
    hut = put(bpy.context.active_object, STONE)
    blob((HX, HY, 2.4), (1.75, 1.75, 1.2), mat_noise("hutroof", "#d8c4a0", "#e6d4b2", 3), 2)
    # door opening (dark) facing the road (+x) and a slight turn toward the camera
    box((HX + 1.52, HY - 0.35, 0.95), (0.12, 0.85, 1.7), DARK, 0.0, rot=(0, 0, math.radians(-20)))
    # mat in front of the door, a water pot, a small bench
    box((HX + 2.3, HY - 0.6, 0.02), (1.3, 1.0, 0.03), RED, 0.0, rot=(0, 0, math.radians(-15)))
    blob((HX + 1.8, HY + 0.9, 0.3), (0.25, 0.25, 0.32), mat_noise("pot", "#a85e38", "#c47448", 6, 0.8, 0.1), 2)
    box((HX + 1.4, HY - 1.6, 0.25), (1.2, 0.4, 0.08), WOOD, 0.01)
    if STATE != "dark":
        blob((HX + 1.62, HY + 0.45, 1.55), (0.07, 0.07, 0.07), LAMP, 2)
        point_light((HX + 1.9, HY + 0.45, 1.6), 60, (1.0, 0.7, 0.4), 0.05)
    box((HX + 1.6, HY + 0.45, 1.5), (0.12, 0.3, 0.3), DARK, 0.0)
    tree(HX - 1.2, HY + 2.6, 1.15)
    tree(HX - 3.5, HY - 1.0, 0.9)
    # trees and palms along the road
    for (x, y, s) in [(5.5, 2.0, 1.1), (7.0, 14.0, 1.3), (-7.5, 18.0, 1.2), (6.5, 26.0, 1.0), (-6.8, 32.0, 1.25)]:
        tree(x, y, s)
    for (x, y, s) in [(8.5, 8.0, 1.0), (-9.0, 11.0, 1.1), (9.5, 21.0, 0.95)]:
        palm(x, y, s)
    # the magician's tower far away on a rise: dark stone, green glowing window at the top
    TX, TY = 14.0, 70.0
    blob((TX, TY, -2), (18, 14, 7), GROUND, 2)
    cyl((TX, TY, 12), 2.4, 20, DARKSTONE, 16)
    bpy.ops.mesh.primitive_cone_add(radius1=3.0, radius2=0.0, depth=6, location=(TX, TY, 25), vertices=16)
    put(bpy.context.active_object, PURPLE)
    box((TX - 2.3, TY, 18.5), (0.3, 1.0, 2.0), GREENGLOW, 0.0)
    point_light((TX - 3.5, TY, 18.5), 3000, (0.3, 1.0, 0.45), 0.5)
    far_hills(16, 130, 180, 40, 140)
    if STATE == "carts":
        # carts and baskets left on the road where people stopped, a dropped basket of fruit
        for (x, y, r) in [(1.2, 3.0, 0.2), (-1.6, 1.0, -0.3)]:
            box((x, y, 0.7), (1.4, 2.2, 0.5), WOOD, 0.03, rot=(0, 0, r))
            for sy in (-1, 1):
                cyl((x + sy * 0.8, y, 0.45), 0.45, 0.1, WOOD, 16, rot=(0, math.radians(90), r))
        for i in range(6):
            blob((random.uniform(-1, 1.5), random.uniform(4.5, 6.5), 0.08), (0.08, 0.08, 0.08), mat_plain("fruit%d" % i, "#d84a2a", 0.6), 1)
    return {
        "road_near": (0.0, 0.5, 0.0),
        "road_mid": (0.2, 6.0, 0.0),
        "road_far": (0.3, 13.0, 0.0),
        "road_l": (-1.6, 3.0, 0.0),
        "road_r": (1.8, 2.5, 0.0),
        "hut_door": (HX + 2.1, HY - 0.4, 0.0),
        "hut_mat": (HX + 2.4, HY - 0.7, 0.0),
        "hut_road": (HX + 3.8, HY - 1.2, 0.0),
        "cart_l": (-2.4, 1.6, 0.0),
        "cart_r": (2.2, 3.6, 0.0),
    }


# ================================================================== set: peak
PEAK_Z = 22.0


def build_peak():
    ground(mat_noise("valley", "#5e7a3a", "#6e8a48", 1.0, 1.0, 0.2, 6), 600, -60)
    # the mountain: a displaced cone, flattened top
    bpy.ops.mesh.primitive_cone_add(radius1=40, radius2=4.5, depth=PEAK_Z + 60, location=(0, 4, (PEAK_Z - 60) / 2), vertices=48)
    m = bpy.context.active_object
    sub = m.modifiers.new("sub", "SUBSURF")
    sub.levels = 3
    sub.subdivision_type = "SIMPLE"
    d = m.modifiers.new("disp", "DISPLACE")
    d.texture = bpy.data.textures.new("mt", "CLOUDS")
    d.texture.noise_scale = 3.0
    d.strength = 1.6
    put(m, STONE)
    # summit: a flat ledge of rock where people stand
    box((0, 0, PEAK_Z - 0.3), (6.0, 4.0, 0.6), STONE, 0.15)
    for i in range(26):
        a = random.uniform(0, math.tau)
        r = random.uniform(2.5, 5.5)
        s = random.uniform(0.3, 1.0)
        box((math.cos(a) * r, math.sin(a) * r + 1.5, PEAK_Z - 0.4 - random.uniform(0, 1.2)), (s * 1.5, s, s), STONE, 0.1, rot=(random.uniform(0, 1), random.uniform(0, 1), random.uniform(0, 3)))
    # far peaks: big hazy blobs down in the valley (they only show as soft shapes behind the summit)
    for i in range(14):
        a = math.radians(i * 360 / 14)
        r = random.uniform(140, 200)
        blob((math.cos(a) * r, math.sin(a) * r, -60), (random.uniform(35, 55), 30, random.uniform(55, 80)), HILLS, 3)
    return {
        "summit": (0.0, -0.4, PEAK_Z),
        "summit_l": (-1.6, -0.2, PEAK_Z),
        "summit_r": (1.8, 0.2, PEAK_Z),
        "edge": (2.4, -1.4, PEAK_Z),
    }


# ================================================================== set: sea
def build_sea():
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 40, 0))
    s = bpy.context.active_object
    oc = s.modifiers.new("ocean", "OCEAN")
    oc.size = 2.0
    oc.spatial_size = 60
    oc.resolution = 14
    oc.wave_scale = 1.6
    oc.choppiness = 1.4
    oc.wind_velocity = 22
    oc.random_seed = 3
    oc.repeat_x = 3
    oc.repeat_y = 3
    put(s, WATER)
    # foam-ish lighter water far away (horizon band)
    ground(mat_plain("seafar", "#2a5a6a", 0.4), 900, -0.4, (0, 300))
    city(0, 190, 26, 40)
    far_hills(12, 230, 280, 60, 120)
    return {
        "boat": (0.0, 10.0, 0.0),
        "boat_l": (-1.2, 10.4, 0.0),
        "boat_r": (1.2, 9.8, 0.0),
        "near": (0.6, 4.0, 0.0),
    }


# ================================================================== set: plain (the crowd, the dais, the trunk)
def build_plain():
    ground(GROUND, 500)
    # trodden sand in the middle
    bpy.ops.mesh.primitive_cylinder_add(radius=24, depth=0.02, location=(0, 22, 0.01), vertices=64)
    put(bpy.context.active_object, mat_noise("trodden", "#c99a60", "#d8aa70", 2, 1.0, 0.2))
    # the lone trunk far away (bare, dead tree stump)
    cyl((0, 34, 2.4), 0.24, 4.8, WOOD, 12)
    for (dx, dz, r) in [(0.18, 3.6, -0.5), (-0.15, 4.3, 0.6)]:  # two short broken branch stubs (no crossbar)
        cyl((dx, 34, dz), 0.06, 0.5, WOOD, 8, rot=(0, r, 0))
    # the king's dais: stone steps, a red canopy on gold poles
    box((0, 6, 0.3), (4.4, 3.4, 0.6), SAND, 0.03)
    box((0, 6, 0.75), (3.4, 2.6, 0.3), SAND, 0.03)
    box((0, 6, 0.92), (3.0, 2.2, 0.04), RED, 0.0)
    for sx in (-1, 1):
        box((sx * 2.6, 5.0, 1.8), (0.06, 0.06, 3.6), WOOD, 0.0)
        box((sx * 2.6 + sx * 0.4, 5.0, 3.2), (0.8, 0.02, 1.2), RED, 0.0)
    # the crowd: thousands in a horseshoe around the middle, facing the trunk
    batches = [Batch() for _ in CLOTHS]
    heads = Batch()
    for ring in range(26):
        r = 9.0 + ring * 0.8
        n = int(r * 2.6)
        for i in range(n):
            a = math.radians(-160 + 320 * (i + random.uniform(-0.3, 0.3)) / n)
            x = math.sin(a) * r * 1.2
            y = 22 + math.cos(a) * r * -0.95 + 4
            if abs(x) < 5.5 and y < 12:
                continue  # an aisle in front of the dais
            if abs(x) < 3.0 and y > 30:
                continue  # space around the trunk
            h = random.uniform(1.45, 1.8)
            batches[random.randrange(len(CLOTHS))].cyl((x, y, h * 0.4), 0.24, h * 0.8)
            heads.ball((x, y, h * 0.88), 0.13)
            if random.random() < 0.5:
                batches[3 if random.random() < 0.6 else 2].ball((x, y, h * 0.94), 0.14)  # turban
    for i, b in enumerate(batches):
        b.build("crowd%d" % i, CLOTHS[i])
    heads.build("heads", SKIN)
    # city walls and gate behind the crowd, towers, the palace domes
    for i in range(18):
        x = -54 + i * 6.4
        box((x, 72, 4.5), (6.4, 2.4, 9.0), SAND, 0.03)
        for k in range(3):
            box((x - 2 + k * 2, 72, 9.4), (0.9, 2.4, 0.8), SAND, 0.02)
    for x in (-40, -14, 14, 40):
        cyl((x, 72, 7), 2.2, 14, SAND, 16)
        blob((x, 72, 14.4), (2.4, 2.4, 1.8), TEAL, 2)
    box((0, 71.8, 4.0), (6.0, 2.8, 8.0), DARK, 0.0)
    city(0, 84, 30, 40)
    blob((0, 86, 16), (8, 8, 7), GOLD, 3)
    for (x, y, s) in [(-30, 40, 1.4), (32, 46, 1.3), (-38, 20, 1.2), (36, 14, 1.1), (-26, 4, 1.0)]:
        palm(x, y, s)
    far_hills(16, 150, 200, 20, 160)
    return {
        "dais": (0.0, 6.0, 0.9),
        "dais_front": (0.0, 3.8, 0.0),
        "aisle": (0.0, 1.0, 0.0),
        "trunk": (0.0, 33.5, 0.0),
        "crowd_front": (6.0, 15.0, 0.0),
        "crowd_l": (-7.0, 14.0, 0.0),
        "crowd_r": (8.5, 16.0, 0.0),
        "crowd_near": (0.0, 9.0, 0.0),
    }


ANCHORS = {"palace": build_palace, "road": build_road, "peak": build_peak, "sea": build_sea, "plain": build_plain}[SET]()

# ------------------------------------------------------------------ sky + light per mood
MOODS = {
    #        elev, azimuth, sun energy, sun colour, sky strength, tint mix, tint colour, exposure
    "noon": (55, 150, 4.2, (1.0, 0.96, 0.9), 0.5, 0.0, (0.3, 0.3, 0.3, 1), -0.1),
    "dusk": (4, 250, 3.4, (1.0, 0.5, 0.28), 0.5, 0.6, (0.9, 0.38, 0.3, 1), 0.3),
    "storm": (30, 205, 1.3, (0.75, 0.82, 0.95), 0.4, 0.8, (0.18, 0.21, 0.27, 1), 0.2),
    "red": (5, 20, 4.0, (1.0, 0.45, 0.22), 0.5, 0.5, (0.95, 0.32, 0.18, 1), 0.25),
    "hall": (40, 120, 1.0, (1.0, 0.9, 0.7), 0.3, 0.0, (0.3, 0.3, 0.3, 1), 0.2),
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
if SET != "palace":
    bpy.ops.object.light_add(type="SUN", location=(0, 0, 10))
    sun = bpy.context.active_object
    sun.data.color = scol
    sun.data.energy = energy
    sun.data.angle = math.radians(4 if MOOD != "storm" else 20)
    sun.rotation_euler = (-sun_dir).to_track_quat("-Z", "Y").to_euler()
    if MOOD in ("dusk", "red"):
        p = sun_dir * 260
        bpy.ops.mesh.primitive_uv_sphere_add(radius=9, location=p)
        put(bpy.context.active_object, SUN_DISC)
    # clouds: soft puffs, or a low dark storm deck (above the peak for the peak set)
    zc = PEAK_Z if SET == "peak" else 0.0
    for i in range(16 if MOOD == "storm" else 9):
        a2 = math.radians(random.uniform(15, 165))
        r = random.uniform(70, 150) + (90 if SET == "peak" else 0)
        z = zc + (random.uniform(30, 55) if MOOD != "storm" else random.uniform(18, 32) + (14 if SET == "peak" else 0))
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
cam.data.clip_end = 2000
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
ls.select_crease = SET != "plain"  # thousands of crowd pieces: silhouettes only
if ls.linestyle is None:
    ls.linestyle = bpy.data.linestyles.new("ink")
ls.linestyle.color = (0.22, 0.14, 0.12)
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
H = r.resolution_y
meta = {"shot": SHOT, "set": SET, "mood": MOOD, "state": STATE, "w": W, "h": H, "anchors": {}}
for name, p in ANCHORS.items():
    v = world_to_camera_view(scene, cam, Vector(p))
    v2 = world_to_camera_view(scene, cam, Vector(p) + Vector((0, 0, 1.0)))
    if v.z <= 0:
        continue
    meta["anchors"][name] = {"x": round(v.x * W, 1), "y": round((1 - v.y) * H, 1), "pxPerM": round(abs(v2.y - v.y) * H, 1)}
with open(os.path.join(OUT, SHOT + ".json"), "w") as fh:
    json.dump(meta, fh, indent=1)
print("PLATE", SHOT, json.dumps(meta))
