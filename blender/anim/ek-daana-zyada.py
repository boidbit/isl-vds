# Ek Daana Zyada (Ink + Blender, owner 2026-12-05): an old grain shop at the head of a narrow lane, built once as a real
# 3D world in the ink palette with Freestyle outlines. The people (Abba, little Yusuf, grown Yusuf, neighbours) are ink
# SVG puppets drawn in Remotion on the anchors this script writes. One camera flies through shop and lane; scenes join
# by soft dips/dissolves in Remotion. Nominal timeline = the Urdu voice (scripts/film-clock.ts), see S below.
# Metres: x across the shop (+x = right as seen from the lane), y into the shop (front opening at y=0, lane at y<0), z up.
#   blender -b -P blender/anim/ek-daana-zyada.py -- --out /tmp/edz --w 270 --samples 8 --frames 1-60
# An original story (tasawwur), not a Hadith: only ordinary people; nothing religious is depicted.
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *  # noqa: E402,F403

from ek_daana_zyada_clock import FRAMES as CLOCK_FRAMES, S, W  # noqa: E402  (python3 scripts/clock-py.py ek-daana-zyada)

FRAMES = 2345  # nominal frames (blender-anim.yml reads this line; must equal the clock's FRAMES)
assert FRAMES == CLOCK_FRAMES, "update FRAMES to %d" % CLOCK_FRAMES
K = start(fps=30, frames=(1, FRAMES), seed=11)
sc = bpy.context.scene
INK = "#1b1530"
# flashback (childhood) = s1..s4; the shop is shut in s5; today = s6..s11
PAST = (S["s1"], S["s5"] - 1)


# ---------------------------------------------------------------- materials (flat ink colours)
def flat(name, color, c2=None, bands=0.0, axis="X", rough=0.9, emit=None, strength=0.0, metal=0.0):
    m = mat(name, color, rough, metal=metal, emit=emit, strength=strength)
    b = m.node_tree.nodes["Principled BSDF"]
    try:
        b.inputs["Specular IOR Level"].default_value = 0.15 if not metal else 0.6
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
    "wall": flat("wall", "#ee8676", "#d4625c", bands=0.9, axis="Z"),
    "wallIn": flat("wallIn", "#f2e5c6", "#e2c99a", bands=0.7, axis="Z"),
    "wallB": flat("wallB", "#2f6f79"),
    "wallY": flat("wallY", "#f5c64f", "#d9a43c", bands=0.8, axis="Z"),
    "wallC": flat("wallC", "#f2e5c6"),
    "floor": flat("floor", "#c9a46a", "#9a6a42", bands=2.4, axis="Y"),
    "lane": flat("lane", "#e2b46a", "#b88a52", bands=1.2, axis="Y"),
    "wood": flat("wood", "#8a5a3c", "#5a3a2c", bands=3.0, axis="Z"),
    "woodL": flat("woodL", "#b06a3c", "#8a5a3c", bands=3.0, axis="X"),
    "dark": flat("dark", "#1b1530", rough=1.0),
    "shutter": flat("shutter", "#5b7fb0", "#3b5a88", bands=7.0, axis="Z"),
    "rust": flat("rust", "#a8634a", "#6b3a2c", bands=7.0, axis="Z"),
    "brass": flat("brass", "#e8b04a", rough=0.35, metal=0.8),
    "brassD": flat("brassD", "#b8862e", rough=0.4, metal=0.8),
    "iron": flat("iron", "#3b2a66"),
    "sack": flat("sack", "#f2e5c6", "#d9c49a", bands=4.0, axis="Z"),
    "grain": flat("grain", "#f0b440", "#c98a24", bands=18.0, axis="X"),
    "cloth": flat("cloth", "#d4625c", "#a8434a", bands=5.0, axis="X"),
    "cap": flat("cap", "#fbf6ea"),
    "tin": flat("tin", "#2c3c94"),
    "tin2": flat("tin2", "#2f6f79"),
    "pot": flat("pot", "#ee8676"),
    "glass": flat("glass", "#9fc6d6"),
    "leaf": flat("leaf", "#2f6f79", "#22525a", bands=3.0),
    "pigeon": flat("pigeon", "#8c94c4"),
    "paper": flat("paper", "#f2e0a8"),
    "lampG": mat("lampG", "#fde39a", 0.4, emit="#ffd27a", strength=6),
}


def hide_outside(o, f0, f1):
    """Visible only from f0 to f1 (Blender frames)."""
    for fr, v in ((1, False), (f0, True), (f1 + 1, False)):
        if fr < 1:
            continue
        o.hide_render = not v
        o.keyframe_insert("hide_render", frame=fr)
    if f0 <= 1:
        o.hide_render = False
        o.keyframe_insert("hide_render", frame=1)


def hide_during(o, f0, f1):
    o.hide_render = False
    o.keyframe_insert("hide_render", frame=1)
    o.hide_render = True
    o.keyframe_insert("hide_render", frame=f0)
    o.hide_render = False
    o.keyframe_insert("hide_render", frame=f1 + 1)


def step_keys(o):
    if o.animation_data and o.animation_data.action:
        for fc in o.animation_data.action.fcurves:
            for kp in fc.keyframe_points:
                kp.interpolation = "CONSTANT"


# ---------------------------------------------------------------- the shop (4.4 m wide, 4 m deep, 3 m high)
HW, D, H = 2.2, 4.0, 3.0
ground(M["lane"], size=200, z=0.0)
box((0, D / 2, -0.04), (2 * HW, D, 0.08), M["floor"], bevel=0.0)  # shop floor (slightly raised plank floor)
box((0, D / 2, 0.02), (2 * HW - 0.02, D - 0.02, 0.06), M["floor"], bevel=0.0)
box((-HW - 0.1, D / 2, H / 2), (0.2, D, H), M["wallIn"], bevel=0.0)  # left wall (window cut below)
box((HW + 0.1, D / 2, H / 2), (0.2, D, H), M["wallIn"], bevel=0.0)
box((0, D + 0.1, H / 2), (2 * HW + 0.4, 0.2, H), M["wallIn"], bevel=0.0)
box((0, D / 2, H + 0.1), (2 * HW + 0.4, D + 0.2, 0.2), M["wood"], bevel=0.0)
for i in range(6):  # ceiling beams
    box((0, 0.4 + i * 0.7, H - 0.08), (2 * HW, 0.14, 0.16), M["wood"], bevel=0.01)
# window in the left wall: dark opening with bars, light comes through (beam drawn in Remotion)
WIN = (-HW - 0.01, 2.3, 1.5, 0.8, 0.7)  # x, y centre, z centre, width (y), height
box((WIN[0] - 0.02, WIN[1], WIN[2]), (0.24, WIN[3], WIN[4]), mat("winsky", "#fde39a", 1.0, emit="#fde39a", strength=0.9), bevel=0.0)
for k in range(4):
    cyl((WIN[0] + 0.05, WIN[1] - 0.3 + k * 0.2, WIN[2]), 0.02, WIN[4], M["iron"])
box((WIN[0] + 0.12, WIN[1], WIN[2] - WIN[4] / 2 - 0.04), (0.16, WIN[3] + 0.2, 0.08), M["wood"])
# front frame: lintel with a painted signboard, side pillars
box((0, -0.05, H - 0.2), (2 * HW + 0.5, 0.25, 0.4), M["wood"])
box((0, -0.36, H + 0.15), (2.6, 0.06, 0.5), M["wallY"])
for x in (-HW - 0.05, HW + 0.05):
    box((x, -0.05, H / 2), (0.3, 0.3, H), M["wood"])

# counter (front panel + top + shelf; open at the back where the jar lives)
CY0, CY1, CH = 1.0, 1.6, 0.95
box((0, CY0 + 0.03, CH / 2), (3.2, 0.06, CH), M["woodL"])  # front panel
box((0, (CY0 + CY1) / 2, CH), (3.3, CY1 - CY0 + 0.1, 0.07), M["wood"])  # top
for x in (-1.6, 1.6):
    box((x, (CY0 + CY1) / 2, CH / 2), (0.06, CY1 - CY0, CH), M["woodL"])
box((0, (CY0 + CY1) / 2, 0.42), (3.2, CY1 - CY0, 0.04), M["wood"])  # shelf
# things on the counter: wooden measure (paimana), a ledger, a brass bowl
paimana = cyl((1.05, 1.3, CH + 0.1), 0.11, 0.17, M["woodL"], verts=20)
cyl((1.05, 1.3, CH + 0.19), 0.115, 0.02, M["wood"], verts=20)
box((-1.2, 1.3, CH + 0.05), (0.32, 0.24, 0.04), M["paper"], bevel=0.005)
cyl((0.55, 1.25, CH + 0.05), 0.09, 0.05, M["brass"], verts=24)

# shelves on the back wall with tins, pots and hanging bags
for z in (0.9, 1.5, 2.1):
    box((0, D - 0.18, z), (3.8, 0.34, 0.04), M["wood"])
    for i in range(9):
        x = -1.7 + i * 0.42 + random.uniform(-0.04, 0.04)
        kind = random.random()
        if kind < 0.5:
            cyl((x, D - 0.2, z + 0.13), 0.08, 0.24, random.choice([M["tin"], M["tin2"], M["brassD"]]), verts=14)
        elif kind < 0.8:
            blob((x, D - 0.2, z + 0.12), (0.11, 0.11, 0.12), M["pot"])
        else:
            box((x, D - 0.2, z + 0.12), (0.2, 0.14, 0.22), M["sack"])
for i in range(5):
    blob((-1.9 + i * 0.25, D - 0.05, 2.55), (0.09, 0.05, 0.16), M["sack"])

# sacks of grain: open ones at the front (y 0.3-0.8) and stacked ones at the back corners
def sack(x, y, s=1.0, open_=True):
    o = blob((x, y, 0.32 * s), (0.28 * s, 0.26 * s, 0.34 * s), M["sack"])
    if open_:
        blob((x, y, 0.62 * s), (0.22 * s, 0.2 * s, 0.07 * s), M["grain"])
        cyl((x, y, 0.62 * s), 0.235 * s, 0.05, M["sack"], verts=20)
    return o


for x, y, s in ((-1.75, 0.55, 1.0), (-1.2, 0.45, 0.9), (1.75, 0.6, 1.0)):
    sack(x, y, s)
for x, y in ((-1.85, 3.2), (-1.85, 2.6), (1.85, 3.3)):
    sack(x, y, 1.05, open_=False)
    sack(x, y, 0.8, open_=False).location.z += 0.55

# the stool little Yusuf stands on (right end of the counter, shop side)
STOOL = (1.85, 1.9, 0.55)
cyl((STOOL[0], STOOL[1], STOOL[2] - 0.02), 0.2, 0.05, M["woodL"], verts=16)
for a in range(4):
    ang = a * math.pi / 2 + 0.6
    cyl((STOOL[0] + 0.13 * math.cos(ang), STOOL[1] + 0.13 * math.sin(ang), STOOL[2] / 2), 0.025, STOOL[2], M["wood"], verts=8)

# Abba's cap on a peg (right wall) - only "today" (in the past he wears it)
cyl((HW - 0.02, 2.8, 1.85), 0.015, 0.14, M["wood"], verts=8, rot=(0, math.pi / 2, 0))
CAP = prim("uv_sphere", (HW - 0.12, 2.8, 1.8), M["cap"], radius=0.11, segments=24, ring_count=12)
CAP.scale = (0.6, 1.0, 0.55)
hide_during(CAP, 1, S["s5"] - 1)

# ---------------------------------------------------------------- the hanging scale (tarazu)
SC = (-0.35, 1.3)  # x, y under the beam
PIV = Vector((SC[0], SC[1], 1.85))
cyl((SC[0], SC[1], (H + 1.85) / 2), 0.012, H - 1.85, M["iron"], verts=6)  # rod from the ceiling
BAL = link(bpy.data.objects.new("BAL", None))
BAL.location = PIV
arm = cyl((0, 0, 0), 0.018, 0.9, M["brass"], verts=10, rot=(0, math.pi / 2, 0))
arm.parent = BAL
cyl((0, 0, 0.05), 0.03, 0.1, M["brass"], verts=10).parent = BAL
PANS = []
for side in (-1, 1):
    hook = link(bpy.data.objects.new("hook%d" % side, None))
    hook.parent = BAL
    hook.location = (side * 0.45, 0, 0)
    for a in range(3):  # three chains
        ang = a * 2 * math.pi / 3
        ch = cyl((0.11 * math.cos(ang) / 2, 0.11 * math.sin(ang) / 2, -0.25), 0.004, 0.5, M["iron"], verts=4,
                 rot=(0.2 * math.sin(ang), -0.2 * math.cos(ang), 0))
        ch.parent = hook
    pan = link(bpy.data.objects.new("pan%d" % side, None))
    pan.parent = hook
    pan.location = (0, 0, -0.5)
    dish = prim("uv_sphere", (0, 0, 0), M["brass"], radius=0.17, segments=32, ring_count=16)
    dish.scale = (1, 1, 0.28)
    dish.parent = pan
    PANS.append((hook, pan))
# a small heap of grain in the right pan (the customer's grain) and brass weights in the left
heap = blob((0, 0, 0.03), (0.11, 0.11, 0.04), M["grain"])
heap.parent = PANS[1][1]
for i, r in enumerate((0.045, 0.035)):
    cyl((-0.04 + i * 0.07, 0, 0.04), r, 0.05, M["brassD"], verts=12).parent = PANS[0][1]


def tilt(fr, deg):
    """Balance beam angle (deg, + = right pan down); the pans stay hanging straight."""
    BAL.rotation_euler = (0, math.radians(deg), 0)
    BAL.keyframe_insert("rotation_euler", frame=fr)
    for hook, _ in PANS:
        hook.rotation_euler = (0, -math.radians(deg), 0)
        hook.keyframe_insert("rotation_euler", frame=fr)


# ---------------------------------------------------------------- the brass jar(s)
def jar(name, loc, s=1.0):
    root = link(bpy.data.objects.new(name, None))
    root.location = loc
    body = prim("uv_sphere", (0, 0, 0.12 * s), M["brass"], radius=0.12 * s, segments=32, ring_count=16)
    body.scale = (1, 1, 1.15)
    body.parent = root
    neck = cyl((0, 0, 0.27 * s), 0.065 * s, 0.07 * s, M["brass"], verts=24)
    neck.parent = root
    lip = cyl((0, 0, 0.31 * s), 0.08 * s, 0.02 * s, M["brassD"], verts=24)
    lip.parent = root
    band = cyl((0, 0, 0.12 * s), 0.123 * s, 0.025 * s, M["brassD"], verts=32)
    band.parent = root
    return root


JAR_HOME = (0.9, 1.35, 0.44)  # on the shelf under the counter
JAR = jar("JAR", JAR_HOME)
# its fill (grains seen through the mouth) grows over the years: a disc rising inside the neck
JFILL = cyl((0, 0, 0.29), 0.06, 0.012, M["grain"], verts=20)
JFILL.parent = JAR
# the red cloth wrapped round it "today" (hidden once Yusuf pulls it off)
CLOTH = blob((0, 0, 0.17), (0.17, 0.17, 0.22), M["cloth"], sub=2)
CLOTH.parent = JAR
NEWJAR = jar("NEWJAR", (0.55, 1.35, 0.44))
NJFILL = cyl((0, 0, 0.035), 0.075, 0.01, M["grain"], verts=20)  # the first grain(s) at the bottom
NJFILL.parent = NEWJAR

# the grain heap poured on the counter (s7), grows from nothing; scattered grains around it
PILE = prim("cone", (0.3, 1.3, CH + 0.035), M["grain"], radius1=0.26, depth=0.12, vertices=32)
PILE.location.z += 0.06

# ---------------------------------------------------------------- the shutter (rolls up into a drum above the opening)
SHUT = box((0, 0, 0), (2 * HW, 0.05, H), M["shutter"], bevel=0.0)  # built at the origin, then placed
SHUT.location = (0, -0.12, H / 2)
SHUT_R = box((0, 0, 0), (2 * HW, 0.02, H), M["rust"], bevel=0.0)  # rusty face, only in s5/s6
SHUT_R.location = (0, -0.15, H / 2)
for k in range(9):  # slat ridges
    rib = box((0, -0.178, 0.2 + k * 0.33), (2 * HW, 0.03, 0.03), M["iron"], bevel=0.0)
    rib.parent = SHUT
    rib.matrix_parent_inverse = SHUT.matrix_world.inverted()
HANDLE = box((0, -0.17, 0.25), (0.3, 0.05, 0.05), M["iron"])
HANDLE.parent = SHUT
HANDLE.matrix_parent_inverse = SHUT.matrix_world.inverted()
LOCK = box((0, -0.19, 0.18), (0.09, 0.05, 0.11), M["brassD"])
# facade above the opening: the rolled-up shutter slides up behind it
box((0, -0.28, H + 1.4), (2 * HW + 0.6, 0.12, 2.8), M["wallC"], bevel=0.0)


def shutter(fr, open_):
    """open_ 0 = down, 1 = up behind the facade (the plates slide, nothing is scaled)."""
    for o, y in ((SHUT, -0.12), (SHUT_R, -0.15)):
        o.location = (0, y, H / 2 + open_ * (H - 0.05))
        o.keyframe_insert("location", frame=fr)


# ---------------------------------------------------------------- the lane (dead end: the shop is at its head)
def house(x0, x1, y0, y1, h, m, seed):
    random.seed(seed)
    box(((x0 + x1) / 2, (y0 + y1) / 2, h / 2), (abs(x1 - x0), abs(y1 - y0), h), m, bevel=0.0)
    face = x0 if abs(x0) < abs(x1) else x1  # the side that faces the lane
    sgn = 1 if face > 0 else -1
    for k in range(int(abs(y1 - y0) // 2.2)):
        y = min(y0, y1) + 1.1 + k * 2.2
        for z in (1.3, 3.6) if h > 4.5 else (1.3,):
            if random.random() < 0.75:
                box((face - sgn * 0.02, y, z + 0.4), (0.06, 0.8, 1.0), M["dark"], bevel=0.0)
                box((face - sgn * 0.06, y, z - 0.12), (0.12, 1.0, 0.08), M["wood"], bevel=0.0)
        if random.random() < 0.35:
            box((face - sgn * 0.02, y + 0.6, 1.05), (0.06, 0.9, 2.1), random.choice([M["wallB"], M["wood"]]), bevel=0.0)
    if h > 4.5 and random.random() < 0.6:  # a little balcony
        box((face - sgn * 0.4, (y0 + y1) / 2, 3.0), (0.8, min(2.4, abs(y1 - y0) - 0.4), 0.1), M["wood"])
        box((face - sgn * 0.78, (y0 + y1) / 2, 3.35), (0.05, min(2.4, abs(y1 - y0) - 0.4), 0.7), M["woodL"])


# houses flanking the shop front, then both sides of the lane going away (-y)
house(-8.0, -HW - 0.2, -0.2, D + 0.3, 4.6, M["wall"], 1)
house(HW + 0.2, 8.0, -0.2, D + 0.3, 5.4, M["wallY"], 2)
LANE_W = 1.9  # half width of the lane in front of the shop
y = -0.2
cols = [M["wall"], M["wallC"], M["wallY"], M["wallB"], M["wallIn"]]
i = 0
while y > -34:
    L = random.uniform(3.0, 5.0)
    house(-9.0, -LANE_W - random.uniform(0, 0.4), y, y - L, random.uniform(3.6, 6.6), cols[i % 5], 10 + i)
    house(LANE_W + random.uniform(0, 0.4), 9.0, y, y - L * random.uniform(0.8, 1.2), random.uniform(3.6, 6.6), cols[(i + 2) % 5], 40 + i)
    y -= L
    i += 1
# far end: a neem tree in a little square and a wall, washing line over the lane
tree(0.0, -37.0, s=1.6, wood=M["wood"], leaf=M["leaf"])
box((0, -40, 2), (20, 0.4, 4), M["wallC"], bevel=0.0)
for k in range(6):
    box((-1.5 + k * 0.6, -12.0, 3.0 - 0.05 * abs(k - 2.5)), (0.4, 0.02, 0.55), random.choice([M["cloth"], M["wallC"], M["tin2"]]), bevel=0.0)
cyl((0, -12.0, 3.25), 0.008, 4.4, M["iron"], verts=4, rot=(0, math.pi / 2, 0))
# a parked bicycle against the right wall and a hand cart on the left
cyl((LANE_W - 0.15, -5.0, 0.35), 0.33, 0.04, M["iron"], verts=20, rot=(0, math.pi / 2, 0))
cyl((LANE_W - 0.15, -6.0, 0.35), 0.33, 0.04, M["iron"], verts=20, rot=(0, math.pi / 2, 0))
box((LANE_W - 0.15, -5.5, 0.62), (0.04, 1.1, 0.05), M["tin"])
box((-LANE_W + 0.6, -15.0, 0.6), (0.9, 1.6, 0.12), M["woodL"])
for yy in (-14.5, -15.5):
    cyl((-LANE_W + 0.6, yy, 0.3), 0.3, 1.0, M["wood"], verts=16, rot=(0, math.pi / 2, 0))
# pigeons on the shutter drum (s5)
PIGEONS = []
for k, x in enumerate((-1.2, -0.9, 0.6, 1.4)):
    pg = blob((x, -0.15, H + 0.18), (0.09, 0.14, 0.08), M["pigeon"])
    hd = prim("uv_sphere", (x, -0.27, H + 0.25), M["pigeon"], radius=0.045, segments=12, ring_count=8)
    PIGEONS += [pg, hd]
    for o in (pg, hd):
        hide_outside(o, S["s5"], S["s6"] - 1)
        for fr in range(S["s5"], S["s6"], 9 + k):  # little pecking bob
            o.location.z += 0.02 if (fr // (9 + k)) % 2 else -0.02
            o.keyframe_insert("location", frame=fr)
# sky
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
rpw.color_ramp.elements[1].position = 0.8
SKIES = {
    "day": ("#7fa3e8", "#4a6fd8", 1.0),
    "eve": ("#fde39a", "#f4a35a", 0.8),
    "grey": ("#a9a7c6", "#6f6f9a", 0.7),
    "morn": ("#fdeec4", "#8fb2ea", 1.0),
}
bpy.ops.object.light_add(type="SUN", location=(0, 0, 20))
SUN = bpy.context.active_object
SUN.data.angle = math.radians(4)
bpy.ops.object.light_add(type="AREA", location=(3, -10, 6))
FILL = bpy.context.active_object
FILL.data.size = 10
FILL.rotation_euler = (Vector((0, 2, 1)) - Vector((3, -10, 6))).to_track_quat("-Z", "Y").to_euler()
bpy.ops.object.light_add(type="POINT", location=(0.6, 2.4, 2.6))
INNER = bpy.context.active_object  # warm bulb inside the shop
INNER.data.shadow_soft_size = 0.6
SUNS = {  # direction, sun energy, colour, fill energy, inner bulb energy
    "day": ((0.55, 0.45, -0.7), 3.4, (1.0, 0.93, 0.8), 500, 120),
    "eve": ((0.9, 0.2, -0.35), 2.8, (1.0, 0.7, 0.45), 300, 220),
    "grey": ((0.3, 0.5, -0.8), 1.0, (0.8, 0.82, 1.0), 450, 0),
    "dusty": ((0.55, 0.45, -0.7), 3.4, (1.0, 0.92, 0.78), 400, 40),
    "morn": ((0.7, 0.55, -0.45), 3.6, (1.0, 0.88, 0.7), 500, 120),
}


def mood(fr, sky_name, sun_name=None):
    lo, hi, st = SKIES[sky_name]
    e = rpw.color_ramp.elements
    e[0].color, e[1].color = hexc(lo), hexc(hi)
    e[0].keyframe_insert("color", frame=fr)
    e[1].keyframe_insert("color", frame=fr)
    bg = wn.nodes["Background"].inputs["Strength"]
    bg.default_value = st
    bg.keyframe_insert("default_value", frame=fr)
    d, en, col, fe, ie = SUNS[sun_name or sky_name]
    SUN.rotation_euler = Vector(d).to_track_quat("-Z", "Y").to_euler()
    SUN.data.energy, SUN.data.color = en, col
    FILL.data.energy = fe
    INNER.data.energy = ie
    INNER.data.color = (1.0, 0.8, 0.55)
    SUN.keyframe_insert("rotation_euler", frame=fr)
    SUN.data.keyframe_insert("energy", frame=fr)
    SUN.data.keyframe_insert("color", frame=fr)
    FILL.data.keyframe_insert("energy", frame=fr)
    INNER.data.keyframe_insert("energy", frame=fr)


# ---------------------------------------------------------------- word clock helpers
def wp(key, i, n):
    """Blender frame of word i of n (as written in film.json) in line key; robust to Whisper splitting words."""
    ws = W[key]
    return ws[min(len(ws) - 1, max(0, round(i * (len(ws) - 1) / max(1, n - 1))))]


def end(key):
    return W[key][-1] + 8


NEXT = {"s1": "s2", "s2": "s3", "s3": "s4", "s4": "s5", "s5": "s6", "s6": "s7", "s7": "s8", "s8": "s9", "s9": "s10", "s10": "s11", "s11": None}


def last(sid):
    return (S[NEXT[sid]] - 1) if NEXT[sid] else FRAMES


# ---------------------------------------------------------------- moods (sky + sun + bulb)
for fr, sky_, sun_ in [
    (1, "day", "day"), (S["s4"] - 1, "day", "day"), (S["s4"], "eve", "eve"), (S["s5"] - 1, "eve", "eve"),
    (S["s5"], "grey", "grey"), (S["s6"] - 1, "grey", "grey"), (S["s6"], "morn", "dusty"), (S["s10"] - 1, "morn", "dusty"),
    (S["s10"], "morn", "morn"), (W["s10#2"][0] - 6, "morn", "morn"), (W["s10#2"][0], "eve", "eve"), (FRAMES, "eve", "eve"),
]:
    mood(fr, sky_, sun_)

# ---------------------------------------------------------------- shutter, rust, jar, cloth, pile, scale
shutter(1, 1.0)
shutter(S["s4"] - 1, 1.0)
shutter(S["s4"], 0.45)
shutter(S["s5"] - 1, 0.45)
shutter(S["s5"], 0.0)
OPEN0 = wp("s6#0", 6, 7)
shutter(OPEN0 - 2, 0.0)
shutter(OPEN0 + 26, 1.0)
hide_outside(SHUT_R, S["s5"], OPEN0 + 26)
LOCK.hide_render = True
LOCK.keyframe_insert("hide_render", frame=1)
LOCK.hide_render = False
LOCK.keyframe_insert("hide_render", frame=S["s5"])
LOCK.hide_render = True
LOCK.keyframe_insert("hide_render", frame=OPEN0 - 4)

# jar fill: low in the past, full "today"
JFILL.location.z = 0.1
JFILL.keyframe_insert("location", frame=1)
JFILL.location.z = 0.3
JFILL.keyframe_insert("location", frame=S["s5"])
step_keys(JFILL)
hide_outside(CLOTH, S["s5"], wp("s7#0", 7, 14))
# jar: on the shelf; s7 lifted onto the counter and tipped; s8/s9 upright next to the heap; s10 back home
POUR = wp("s7#0", 9, 14)
JAR.location = JAR_HOME
JAR.keyframe_insert("location", frame=1)
JAR.keyframe_insert("location", frame=POUR - 16)
JAR.rotation_euler = (0, 0, 0)
JAR.keyframe_insert("rotation_euler", frame=POUR - 2)
JAR.location = (0.45, 1.3, CH + 0.035)
JAR.keyframe_insert("location", frame=POUR - 2)
JAR.rotation_euler = (math.radians(-105), 0, 0)
JAR.location = (0.45, 1.42, CH + 0.16)
JAR.keyframe_insert("location", frame=POUR + 12)
JAR.keyframe_insert("rotation_euler", frame=POUR + 12)
JAR.keyframe_insert("rotation_euler", frame=S["s8"] - 1)
JAR.keyframe_insert("location", frame=S["s8"] - 1)
JAR.rotation_euler = (0, 0, 0)
JAR.location = (0.78, 1.3, CH + 0.035)
JAR.keyframe_insert("rotation_euler", frame=S["s8"])
JAR.keyframe_insert("location", frame=S["s8"])
JAR.keyframe_insert("location", frame=S["s10"] - 1)
JAR.keyframe_insert("rotation_euler", frame=S["s10"] - 1)
JAR.location = JAR_HOME
JAR.keyframe_insert("location", frame=S["s10"])
for fc in JAR.animation_data.action.fcurves:
    for kp in fc.keyframe_points:
        if kp.co[0] in (S["s8"], S["s10"], S["s8"] - 1, S["s10"] - 1):
            kp.interpolation = "CONSTANT"
PILE.scale = (0.01, 0.01, 0.01)
PILE.keyframe_insert("scale", frame=POUR)
PILE.scale = (1, 1, 1)
PILE.keyframe_insert("scale", frame=POUR + 30)
hide_outside(PILE, POUR, S["s10"] - 1)
# the new jar appears on the shelf as Yusuf sets it down ("rakha")
SET = wp("s10#0", 15, 16)
hide_outside(NEWJAR, SET - 10, FRAMES)
NEWJAR.location.z = 0.6
NEWJAR.keyframe_insert("location", frame=SET - 10)
NEWJAR.location.z = 0.44
NEWJAR.keyframe_insert("location", frame=SET)
hide_outside(NJFILL, wp("s10#2", 6, 7), FRAMES)

# the scale: a slow living sway, and a dip each time a grain lands in the right pan
DROP1 = wp("s1#0", 9, 14) + 10
DROP2 = wp("s10#1", 7, 9) + 10
tilt(1, -1.0)
for fr in range(1, FRAMES, 45):
    if abs(fr - DROP1) > 40 and abs(fr - DROP2) > 40:
        tilt(fr, 1.2 * math.sin(fr / 23.0))
for d in (DROP1, DROP2):
    tilt(d - 1, -0.8)
    tilt(d + 4, 3.0)
    tilt(d + 14, 1.4)
    tilt(d + 30, 2.0)

# ---------------------------------------------------------------- one camera, keyed through every shot
PAN_R = (0.1, 1.3, 1.36)
ABBA = (-0.25, 2.1, 0.0)
KID = (STOOL[0], STOOL[1], STOOL[2])
KID4 = (1.7, 2.55, 0.0)
Y_CNT = (0.75, 2.05, 0.0)
Y_FRONT = (0.25, 0.35, 0.0)
MACRO = [(0, (0.42, 0.55, 1.66), PAN_R, 16), (0.62, (0.32, 0.68, 1.58), PAN_R, 18), (1.0, (0.32, 0.42, 1.78), (0.0, 1.4, 1.45), 15)]
s6b = W["s6#1"][0]
# Shots: (first frame, [(fraction of the shot, camera, target, lens), ...]). A shot ends where the next begins; the
# camera jumps there (Remotion hides the jump with a 0.5 s dissolve or a scene dip). Inside a shot the camera glides.
# Lens: vertical sensor 24 mm, so 16 = wide interior, 20-24 = medium, 28-36 = face.
SHOTS = [
    # s1 hook: macro on the right pan, a grain drops on "daana", slight pull back on "kyun"
    (S["s1"], MACRO),
    # s2: arc from the open sack to little Yusuf on his stool
    (S["s2"], [(0, (1.45, 0.05, 1.05), (1.8, 1.9, 1.25), 16), (1, (1.0, 0.2, 1.25), (1.6, 1.95, 1.3), 16)]),
    # s2 line 2: Yusuf asks, the camera pans across to Abba
    (W["s2#1"][0] - 3, [(0, (0.9, 0.35, 1.35), (1.85, 1.9, 1.45), 18), (0.45, (0.85, 0.38, 1.36), (1.5, 1.95, 1.45), 18), (1, (0.65, 0.45, 1.4), (-0.25, 2.1, 1.5), 20)]),
    # s3: over little Yusuf's shoulder onto Abba's smiling face, slow push
    (S["s3"], [(0, (2.25, 1.75, 1.75), (-0.25, 2.1, 1.55), 28), (1, (1.95, 1.8, 1.72), (-0.25, 2.1, 1.58), 34)]),
    # s4 evening: low behind the counter, jar in front, half-closed shutter glowing; into the jar mouth on "daana"
    (S["s4"], [(0, (1.3, 2.4, 0.32), (0.9, 1.35, 0.55), 16), (0.55, (1.12, 2.0, 0.5), (0.9, 1.35, 0.62), 18), (0.75, (0.96, 1.62, 0.92), (0.9, 1.36, 0.74), 20), (1, (0.98, 1.66, 0.95), (0.9, 1.36, 0.74), 22)]),
    # s4 line 2: little Yusuf's puzzled face at the back of the shop
    (W["s4#1"][0] - 3, [(0, (1.25, 1.75, 1.0), (1.7, 2.55, 1.0), 24), (1, (1.32, 1.85, 1.02), (1.7, 2.55, 1.0), 28)]),
    # s5 grey: the empty lane, the rusted shutter with pigeons, slow dolly right and in
    (S["s5"], [(0, (-1.0, -11.5, 1.6), (0.0, 0.0, 1.6), 24), (1, (0.8, -6.5, 1.9), (0.0, 0.0, 1.8), 24)]),
    # s6: low at the padlock; the shutter rolls up on "khola", the camera rises with it and glides in through the dust
    (S["s6"], None),
    # s7: over Yusuf's shoulder down onto the jar (cloth off on "jar"), then straight down at the counter for the pour
    (S["s7"], None),
    # s8: close on the jar (the note is drawn in Remotion)
    (S["s8"], [(0, (0.86, 0.62, 1.28), (0.78, 1.3, 1.14), 18), (1, (0.84, 0.7, 1.26), (0.78, 1.3, 1.14), 20)]),
    # s8 line 2: Yusuf's face from across the counter, slow push
    (W["s8#1"][0] - 3, [(0, (0.6, 1.02, 1.6), (0.75, 2.05, 1.62), 28), (1, (0.62, 1.12, 1.6), (0.75, 2.05, 1.62), 34)]),
    # s9: from inside, behind Yusuf, out to the gathered neighbours; crane back
    (S["s9"], [(0, (1.9, 1.2, 1.65), (0.0, -2.0, 1.3), 18), (1, (1.95, 2.4, 2.05), (0.0, -2.0, 1.2), 16)]),
    # s9 line 2: outside, pan from the old Khala to Yusuf
    (W["s9#1"][0] - 3, [(0, (1.05, -2.25, 1.55), (-0.45, -0.9, 1.45), 24), (0.35, (0.98, -2.2, 1.56), (-0.3, -0.7, 1.48), 24), (1, (0.85, -2.1, 1.58), (0.25, 0.35, 1.62), 26)]),
    # s10: low behind the counter at the shelf; the new jar is set down
    (S["s10"], [(0, (0.1, 2.55, 0.55), (0.7, 1.35, 0.5), 16), (1, (0.32, 2.15, 0.56), (0.62, 1.35, 0.5), 18)]),
    # s10 line 2: the replay - the same macro as the first shot, now Yusuf's hand
    (W["s10#1"][0] - 3, MACRO),
    # s10 line 3: dusk, looking down into the new jar as the first grain falls
    (W["s10#2"][0] - 3, [(0, (0.62, 2.15, 1.05), (0.55, 1.35, 0.5), 18), (1, (0.6, 2.0, 1.0), (0.55, 1.35, 0.5), 20)]),
    # s11: the level scale drifting in warm light
    (S["s11"], [(0, (-0.1, 0.2, 1.75), (-0.35, 1.3, 1.45), 18), (1, (-0.6, 0.3, 1.65), (-0.35, 1.3, 1.42), 20)]),
    # s11 line 2 + end card: Yusuf's face held in warm light
    (W["s11#1"][0] - 3, [(0, (0.62, 1.0, 1.62), (0.75, 2.05, 1.62), 30), (1, (0.64, 1.12, 1.62), (0.75, 2.05, 1.63), 36)]),
]
# the two shots keyed on exact words (absolute frames)
S6 = [
    (S["s6"], (0.38, -0.88, 0.22), (0.0, -0.19, 0.28), 22),
    (OPEN0 - 2, (0.34, -0.95, 0.3), (0.0, -0.1, 0.4), 22),
    (OPEN0 + 26, (0.25, -1.7, 0.75), (0.0, 0.8, 1.8), 16),
    (s6b, (0.1, -1.3, 1.55), (-0.2, 3.0, 1.4), 16),
    (wp("s6#1", 6, 11), (0.05, 0.45, 1.55), (-0.5, 3.5, 1.4), 16),
    (wp("s6#1", 10, 11), (0.32, 0.4, 1.5), (-0.35, 1.3, 1.62), 20),
]
S7 = [
    (S["s7"], (1.08, 2.62, 1.75), (0.9, 1.35, 0.9), 20),
    (wp("s7#0", 7, 14), (1.02, 2.5, 1.55), (0.9, 1.35, 0.5), 22),
    (POUR - 10, (0.85, 2.3, 1.7), (0.5, 1.3, 1.0), 20),
    (POUR + 4, (0.38, 1.18, 2.45), (0.38, 1.31, 1.0), 26),
]
CAM = camera("cam", lens=20, fstop=8.0)
SHOT_STARTS = []
for i, (f0, ks) in enumerate(SHOTS):
    f1 = (SHOTS[i + 1][0] - 1) if i + 1 < len(SHOTS) else FRAMES
    SHOT_STARTS.append(f0)
    if ks is None:
        ab = S6 if f0 == S["s6"] else S7
        ab = ab + [(f1,) + ab[-1][1:]]
    else:
        ab = [(round(f0 + p * (f1 - f0)), loc, tgt, lens) for p, loc, tgt, lens in ks]
    for fr, loc, tgt, lens in ab:
        keycam(CAM, fr, loc, tgt, lens=lens, focus=(Vector(tgt) - Vector(loc)).length)
LAST_OF_SHOT = {s - 1 for s in SHOT_STARTS[1:]}
for src in (CAM.animation_data.action, CAM.data.animation_data.action):
    for fc in src.fcurves:
        for kp in fc.keyframe_points:
            kp.handle_left_type = kp.handle_right_type = "AUTO_CLAMPED"
            if int(round(kp.co[0])) in LAST_OF_SHOT:
                kp.interpolation = "CONSTANT"
CUTS = [(1, CAM)]
if K.anchors:  # shot starts for the Remotion dissolves
    with open(os.path.join(os.path.dirname(os.path.abspath(K.anchors)), "shots.json"), "w") as fh:
        json.dump(SHOT_STARTS, fh)

# ---------------------------------------------------------------- puppet spots (world metres, every frame)
CNT = [(x, y, z) for x in (-1.63, 1.63) for y in (CY0, CY1 + 0.05) for z in (0.0, CH + 0.035)]


def lerp3(a, b, p):
    p = max(0.0, min(1.0, p))
    return tuple(a[i] + (b[i] - a[i]) * p for i in range(3))


def yusuf(fr):
    if fr < S["s6"]:
        return (-0.3, -0.55, 0.0)
    if fr < S["s7"]:  # walks in during the second line, to the left of the camera
        return lerp3((-0.3, -0.55, 0.0), (-0.75, 0.75, 0.0), (fr - s6b) / 70.0)
    if fr < S["s9"]:
        return Y_CNT
    if fr < S["s10"]:
        return Y_FRONT
    if fr < W["s10#1"][0] - 4:
        return (-0.35, 2.05, 0.0)
    return Y_CNT


def win_pts():
    d = Vector(SUNS["dusty"][0]).normalized()
    out = {}
    corners = [(WIN[1] - WIN[3] / 2, WIN[2] - WIN[4] / 2), (WIN[1] + WIN[3] / 2, WIN[2] - WIN[4] / 2), (WIN[1] + WIN[3] / 2, WIN[2] + WIN[4] / 2), (WIN[1] - WIN[3] / 2, WIN[2] + WIN[4] / 2)]
    for k, (yy, zz) in enumerate(corners):
        p0 = Vector((-HW, yy, zz))
        out["wc%d" % k] = p0
        out["wf%d" % k] = p0 + d * (zz / -d.z)
    return out


WP = win_pts()


def points(fr):
    pr = PANS[1][1].matrix_world.translation.copy()
    pts = {
        "abba": Vector(ABBA), "abba4": Vector((0.45, 1.95, 0.0)), "cust": Vector((-0.45, 0.45, 0.0)), "kid": Vector(KID), "kid4": Vector(KID4),
        "yusuf": Vector(yusuf(fr)), "khala": Vector((-0.45, -0.9, 0.0)), "mochi": Vector((0.75, -1.2, 0.0)),
        "kid1": Vector((1.25, -1.7, 0.0)), "kid2": Vector((-1.15, -1.9, 0.0)), "old": Vector((0.05, -2.8, 0.0)),
        "cust2": Vector((-0.5, 0.4, 0.0)),
        "pan": pr, "panHand": pr + Vector((0.0, -0.02, 0.32)),
        "jar": JAR.matrix_world @ Vector((0, 0, 0.32)), "jarBase": JAR.matrix_world.translation.copy(),
        "newjar": NEWJAR.matrix_world @ Vector((0, 0, 0.32)), "newjarIn": NEWJAR.matrix_world @ Vector((0, 0, 0.05)),
        "pile": PILE.matrix_world.translation.copy(), "cnt": Vector((0, (CY0 + CY1) / 2, CH / 2)),
    }
    for k, c in enumerate(CNT):
        pts["c%d" % k] = Vector(c)
    pts.update(WP)
    return pts
ink_lines(px=2.2, color=INK)
if os.environ.get("EDZ_DEBUG"):
    exec(open(os.environ["EDZ_DEBUG"]).read())
    if not os.environ.get("EDZ_GO"):
        raise SystemExit
finish(CUTS, points, expo=0.0, view="Standard", motion_blur=True)
