# Blender test (owner, 2026-11-30): 10 s of the "Teen Ghalat Haath" hook made in real 3D with Blender, headless.
#   blender -b -P blender/teen_ghalat_haath_lane.py -- --out out/blender/frame_ --start 1 --end 300 [--res 720] [--samples 24]
# Night lane: cobbles, mud houses, warm lanterns, moon + stars. The giver (sakhi) walks down the lane with the
# pouch, stops at a dark doorway, a sleeve reaches out and takes it (the hook's first "wrong hand").
# Everything is built from primitives + procedural materials (no downloaded assets). Cycles on CPU.
import math
import random
import sys

import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []


def arg(name, default):
    return type(default)(argv[argv.index(name) + 1]) if name in argv else default


OUT = arg("--out", "out/blender/frame_")
START = arg("--start", 1)
END = arg("--end", 300)
RES = arg("--res", 720)  # width; height = 16:9 vertical
SAMPLES = arg("--samples", 24)
DENOISE = arg("--denoise", 1)  # 0 for Blender builds without OpenImageDenoise (e.g. Debian/Ubuntu package)
random.seed(7)

# ------------------------------------------------------------------ reset
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.frame_start, scene.frame_end = 1, 300
scene.render.fps = 30


def hexc(h, a=1.0):
    h = h.lstrip("#")
    c = [int(h[i : i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c] + [a]


# ------------------------------------------------------------------ materials
def mat_plain(name, color, rough=0.8, emit=None, strength=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = hexc(color)
    b.inputs["Roughness"].default_value = rough
    if emit:
        b.inputs["Emission Color"].default_value = hexc(emit)
        b.inputs["Emission Strength"].default_value = strength
    return m


def mat_noise(name, c1, c2, scale=6.0, rough=0.9, bump=0.25, detail=6.0):
    """Plaster / wood: two colours mixed by noise, plus a little bump."""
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
    bp = nt.nodes.new("ShaderNodeBump")
    bp.inputs["Strength"].default_value = bump
    nt.links.new(tc.outputs["Object"], nz.inputs["Vector"])
    nt.links.new(nz.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
    nt.links.new(nz.outputs["Fac"], bp.inputs["Height"])
    nt.links.new(bp.outputs["Normal"], b.inputs["Normal"])
    b.inputs["Roughness"].default_value = rough
    return m


def mat_cobbles():
    """Cobblestones: Voronoi cells = stones (3 tones), dark joints by distance-to-edge, bump."""
    m = bpy.data.materials.new("cobbles")
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (1.0, 1.6, 1.0)
    vor = nt.nodes.new("ShaderNodeTexVoronoi")
    vor.inputs["Scale"].default_value = 3.2
    edge = nt.nodes.new("ShaderNodeTexVoronoi")
    edge.feature = "DISTANCE_TO_EDGE"
    edge.inputs["Scale"].default_value = 3.2
    tone = nt.nodes.new("ShaderNodeValToRGB")
    tone.color_ramp.elements[0].color = hexc("#8a7055")
    tone.color_ramp.elements[1].color = hexc("#cdb08a")
    tone.color_ramp.elements.new(0.5).color = hexc("#a8885f")
    joint = nt.nodes.new("ShaderNodeMapRange")
    joint.inputs["From Min"].default_value = 0.0
    joint.inputs["From Max"].default_value = 0.08
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.inputs["B"].default_value = hexc("#3a2e24")
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = 40
    bp = nt.nodes.new("ShaderNodeBump")
    bp.inputs["Strength"].default_value = 0.6
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], vor.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], edge.inputs["Vector"])
    nt.links.new(vor.outputs["Color"], tone.inputs["Fac"])
    nt.links.new(edge.outputs["Distance"], joint.inputs["Value"])
    # joints dark: factor = 1 - joint
    inv = nt.nodes.new("ShaderNodeMath")
    inv.operation = "SUBTRACT"
    inv.inputs[0].default_value = 1.0
    nt.links.new(joint.outputs["Result"], inv.inputs[1])
    nt.links.new(inv.outputs["Value"], mix.inputs["Factor"])
    nt.links.new(tone.outputs["Color"], mix.inputs["A"])
    nt.links.new(mix.outputs["Result"], b.inputs["Base Color"])
    add = nt.nodes.new("ShaderNodeMath")
    add.operation = "ADD"
    nt.links.new(joint.outputs["Result"], add.inputs[0])
    nz_s = nt.nodes.new("ShaderNodeMath")
    nz_s.operation = "MULTIPLY"
    nz_s.inputs[1].default_value = 0.15
    nt.links.new(nz.outputs["Fac"], nz_s.inputs[0])
    nt.links.new(nz_s.outputs["Value"], add.inputs[1])
    nt.links.new(add.outputs["Value"], bp.inputs["Height"])
    nt.links.new(bp.outputs["Normal"], b.inputs["Normal"])
    b.inputs["Roughness"].default_value = 0.55  # a little sheen so lamp light glints on the stones
    return m


PLASTER = [mat_noise("plaster%d" % i, a, c, 3.5, 0.92, 0.35) for i, (a, c) in enumerate([("#b98a5c", "#d9b07e"), ("#c49468", "#e0bc8a"), ("#a87a50", "#cfa070")])]
WOOD = mat_noise("wood", "#4a2c18", "#7a4a2a", 18, 0.7, 0.2, 2)
DARK = mat_plain("dark", "#0a0806", 1.0)
GLASS = mat_plain("lampglass", "#ffd27a", 0.3, "#ffb04a", 18.0)
WINDOW_LIT = mat_plain("winlit", "#ffcf7a", 0.6, "#ff9a3a", 4.0)
METAL = mat_plain("metal", "#2a2622", 0.45)
SKIN = mat_plain("skin", "#d99a66", 0.6)
ROBE = mat_noise("robe", "#4b5547", "#5f6b5a", 30, 0.9, 0.1)
SHAWL = mat_noise("shawl", "#7a5e40", "#9a7a56", 30, 0.95, 0.1)
CAP = mat_plain("cap", "#efe6d2", 0.8)
BEARD = mat_plain("beard", "#2a1e16", 0.9)
POUCH = mat_noise("pouch", "#a8824e", "#c9a26e", 40, 0.9, 0.3)
TIE = mat_plain("tie", "#7a2a35", 0.8)
THIEF = mat_plain("thiefsleeve", "#2e2b30", 0.9)
EYE = mat_plain("eye", "#140c08", 0.3)
MOON = mat_plain("moon", "#fbf6dc", 1.0, "#fbf6dc", 6.0)


def put(obj, mat):
    obj.data.materials.clear()
    obj.data.materials.append(mat)
    return obj


def box(name, loc, size, mat, bevel=0.03):
    bpy.ops.mesh.primitive_cube_add(location=loc)
    o = bpy.context.active_object
    o.name = name
    o.scale = (size[0] / 2, size[1] / 2, size[2] / 2)
    bpy.ops.object.transform_apply(scale=True)
    if bevel:
        mod = o.modifiers.new("bev", "BEVEL")
        mod.width = bevel
        mod.segments = 2
    return put(o, mat)


def smooth(o):
    for p in o.data.polygons:
        p.use_smooth = True
    return o


# ------------------------------------------------------------------ world: night sky with stars
world = bpy.data.worlds.new("night")
scene.world = world
world.use_nodes = True
wn = world.node_tree
bg = wn.nodes["Background"]
tc = wn.nodes.new("ShaderNodeTexCoord")
grad = wn.nodes.new("ShaderNodeSeparateXYZ")
ramp = wn.nodes.new("ShaderNodeValToRGB")
ramp.color_ramp.elements[0].color = hexc("#2a3060")
ramp.color_ramp.elements[1].color = hexc("#070a1e")
stars = wn.nodes.new("ShaderNodeTexVoronoi")
stars.inputs["Scale"].default_value = 260
sthr = wn.nodes.new("ShaderNodeMapRange")
sthr.inputs["From Min"].default_value = 0.035
sthr.inputs["From Max"].default_value = 0.0
sthr.inputs["To Min"].default_value = 0.0
sthr.inputs["To Max"].default_value = 3.0
addc = wn.nodes.new("ShaderNodeMix")
addc.data_type = "RGBA"
addc.blend_type = "ADD"
addc.inputs["Factor"].default_value = 1.0
wn.links.new(tc.outputs["Generated"], grad.inputs["Vector"])
wn.links.new(grad.outputs["Z"], ramp.inputs["Fac"])
wn.links.new(tc.outputs["Generated"], stars.inputs["Vector"])
wn.links.new(stars.outputs["Distance"], sthr.inputs["Value"])
wn.links.new(ramp.outputs["Color"], addc.inputs["A"])
wn.links.new(sthr.outputs["Result"], addc.inputs["B"])
wn.links.new(addc.outputs["Result"], bg.inputs["Color"])
bg.inputs["Strength"].default_value = 1.0

# moon + cool moonlight
bpy.ops.mesh.primitive_uv_sphere_add(radius=2.2, location=(-9, 70, 26))
smooth(put(bpy.context.active_object, MOON))
bpy.ops.object.light_add(type="SUN", location=(0, 0, 20), rotation=(math.radians(55), math.radians(-25), math.radians(20)))
moon_l = bpy.context.active_object.data
moon_l.color = (0.55, 0.65, 1.0)
moon_l.energy = 0.9
moon_l.angle = math.radians(2)

# ------------------------------------------------------------------ the lane
LANE = 2.2  # half width
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 14, 0))
g = bpy.context.active_object
g.scale = (LANE * 2 + 1, 60, 1)
bpy.ops.object.transform_apply(scale=True)
put(g, mat_cobbles())

lamps = []


def house(side, y0, depth, height, idx):
    x = side * (LANE + 1.5)
    m = PLASTER[idx % 3]
    box("house", (x, y0 + depth / 2, height / 2), (3, depth, height), m, 0.05)
    box("plinth", (side * (LANE + 0.06), y0 + depth / 2, 0.2), (0.12, depth, 0.4), PLASTER[(idx + 1) % 3], 0.02)
    box("parapet", (side * (LANE + 0.1), y0 + depth / 2, height + 0.12), (0.3, depth + 0.05, 0.24), PLASTER[(idx + 2) % 3], 0.03)
    # roof beams poking out
    for k in range(int(depth / 0.6)):
        box("beam", (side * (LANE + 0.05), y0 + 0.3 + k * 0.6, height - 0.35), (0.3, 0.12, 0.12), WOOD, 0.01)
    # door or dark doorway
    dy = y0 + depth * 0.5
    if idx % 2 == 0:
        box("door", (side * (LANE - 0.0), dy, 1.0), (0.1, 1.0, 2.0), WOOD, 0.02)
        box("lintel", (side * (LANE - 0.02), dy, 2.08), (0.16, 1.3, 0.16), WOOD, 0.02)
    # windows (some lit)
    for wy in (y0 + 0.6, y0 + depth - 0.6):
        if wy > dy - 0.7 and wy < dy + 0.7:
            continue
        lit = random.random() < 0.5
        box("win", (side * (LANE + 0.0), wy, 2.9 if height > 3.6 else 2.4), (0.08, 0.55, 0.7), WINDOW_LIT if lit else DARK, 0.01)
        box("winframe", (side * (LANE - 0.02), wy, (2.9 if height > 3.6 else 2.4) - 0.4), (0.12, 0.75, 0.08), WOOD, 0.01)


y = -6.0
idx = 0
for side in (-1, 1):
    y = -6.0
    idx = 0 if side < 0 else 1
    while y < 40:
        d = random.uniform(3.0, 5.0)
        h = random.uniform(3.2, 4.8)
        house(side, y, d, h, idx)
        y += d + 0.02
        idx += 1

# the thief's dark doorway on the right at y = 3
DOOR_Y = 3.0
box("doorway", (LANE + 0.02, DOOR_Y, 1.05), (0.14, 1.1, 2.1), DARK, 0.0)
box("jambL", (LANE - 0.05, DOOR_Y - 0.62, 1.1), (0.18, 0.14, 2.3), WOOD, 0.02)
box("jambR", (LANE - 0.05, DOOR_Y + 0.62, 1.1), (0.18, 0.14, 2.3), WOOD, 0.02)
box("lintel2", (LANE - 0.05, DOOR_Y, 2.26), (0.2, 1.4, 0.18), WOOD, 0.02)

# arch over the lane
for ax in (-1, 1):
    box("archpier", (ax * (LANE - 0.15), 16, 2.2), (0.5, 0.7, 4.4), PLASTER[1], 0.04)
box("archtop", (0, 16, 4.65), (LANE * 2 + 1.0, 0.72, 0.5), PLASTER[2], 0.04)
box("archbeam", (0, 16.0, 4.3), (LANE * 2 - 0.2, 0.3, 0.2), WOOD, 0.02)


def lantern(side, ly, lz=2.7):
    x = side * (LANE - 0.45)
    box("bracket", (side * (LANE - 0.22), ly, lz + 0.42), (0.45, 0.05, 0.05), METAL, 0.0)
    bpy.ops.object.empty_add(location=(x, ly, lz + 0.42))
    pivot = bpy.context.active_object
    bpy.ops.mesh.primitive_cylinder_add(radius=0.11, depth=0.3, location=(x, ly, lz), vertices=6)
    glass = put(bpy.context.active_object, GLASS)
    bpy.ops.mesh.primitive_cone_add(radius1=0.15, radius2=0.02, depth=0.14, location=(x, ly, lz + 0.22), vertices=6)
    cap = put(bpy.context.active_object, METAL)
    bpy.ops.object.light_add(type="POINT", location=(x, ly, lz))
    lt = bpy.context.active_object
    lt.data.color = (1.0, 0.62, 0.28)
    lt.data.energy = 55
    lt.data.shadow_soft_size = 0.08
    for o in (glass, cap, lt):
        o.parent = pivot
        o.matrix_parent_inverse = pivot.matrix_world.inverted()
    # gentle swing
    for fr in range(1, 302, 30):
        pivot.rotation_euler = (math.radians(5 * math.sin(fr / 30 * 1.6 + ly)), 0, 0)
        pivot.keyframe_insert("rotation_euler", frame=fr)
    lamps.append(lt)


for side, ly in ((-1, -1.5), (1, 5.2), (-1, 9.5), (1, 14.0), (-1, 20.0), (1, 26.0)):
    lantern(side, ly)

# ------------------------------------------------------------------ the giver (sakhi): stylised puppet
bpy.ops.object.empty_add(location=(0, 0, 0))
rig = bpy.context.active_object
rig.name = "sakhi"


def part(o, mat):
    put(o, mat)
    smooth(o)
    o.parent = rig
    return o


bpy.ops.mesh.primitive_cone_add(radius1=0.34, radius2=0.2, depth=1.3, location=(0, 0, 0.65), vertices=32)
part(bpy.context.active_object, ROBE)
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.25, location=(0, 0, 1.3))
o = bpy.context.active_object
o.scale = (1.0, 0.8, 0.55)
part(o, SHAWL)
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.15, location=(0, 0, 1.58))
part(bpy.context.active_object, SKIN)
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.155, location=(0, 0, 1.64))
o = bpy.context.active_object
o.scale = (1, 1, 0.62)
part(o, CAP)
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.1, location=(0, -0.07, 1.45))
o = bpy.context.active_object
o.scale = (1.1, 0.9, 0.95)
part(o, BEARD)
for ex in (-0.05, 0.05):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.018, location=(ex, -0.135, 1.6))
    part(bpy.context.active_object, EYE)
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.025, location=(0, -0.15, 1.56))
part(bpy.context.active_object, SKIN)
# arms: shoulder pivots so the front arm can lift the pouch
arms = {}
for sx in (-1, 1):
    bpy.ops.object.empty_add(location=(sx * 0.27, 0, 1.3))
    sh = bpy.context.active_object
    sh.parent = rig
    bpy.ops.mesh.primitive_cylinder_add(radius=0.07, depth=0.6, location=(sx * 0.27, 0, 1.0))
    a = bpy.context.active_object
    put(a, ROBE)
    smooth(a)
    a.parent = sh
    a.matrix_parent_inverse = sh.matrix_world.inverted()
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.065, location=(sx * 0.27, 0, 0.68))
    hnd = bpy.context.active_object
    put(hnd, SKIN)
    hnd.parent = sh
    hnd.matrix_parent_inverse = sh.matrix_world.inverted()
    arms[sx] = (sh, hnd)


def make_pouch(loc):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.09, location=loc)
    p = bpy.context.active_object
    p.scale = (1, 1, 1.1)
    smooth(put(p, POUCH))
    bpy.ops.mesh.primitive_cone_add(radius1=0.05, radius2=0.02, depth=0.07, location=(loc[0], loc[1], loc[2] + 0.1))
    n = bpy.context.active_object
    put(n, POUCH)
    n.parent = p
    n.matrix_parent_inverse = p.matrix_world.inverted()
    bpy.ops.mesh.primitive_torus_add(major_radius=0.035, minor_radius=0.012, location=(loc[0], loc[1], loc[2] + 0.09))
    tie = bpy.context.active_object
    put(tie, TIE)
    tie.parent = p
    tie.matrix_parent_inverse = p.matrix_world.inverted()
    return p


# his pouch hangs from the left (-x) hand: after he turns to the door that hand is on the camera side
sh_r, hand_r = arms[-1]
pouch = make_pouch((-0.27, 0, 0.56))
pouch.parent = sh_r
pouch.matrix_parent_inverse = sh_r.matrix_world.inverted()

# ------------------------------------------------------------------ animation (frames at 30 fps)
# 1-200: walks from y=11 towards the camera (-y) to the doorway (y=3), facing -y; 200-225 turns right to the door;
# 225-250 lifts the pouch; 250-265 the sleeve reaches out of the dark and takes it; 265-300 the hand pulls back.
WALK_END = 200
for fr in range(1, 301, 2):
    if fr <= WALK_END:
        k = (fr - 1) / (WALK_END - 1)
        yy = 11 - 8 * k
        step = fr / 30 * 2 * math.pi * 0.95
        rig.location = (0.6 + 0.04 * math.sin(step / 2), yy, abs(math.sin(step)) * 0.035)
        rig.rotation_euler = (0, math.radians(2.5 * math.sin(step)), 0)
        sh_l = arms[1][0]
        sh_l.rotation_euler = (math.radians(14 * math.sin(step)), 0, 0)
        sh_r.rotation_euler = (math.radians(-10 + 6 * math.sin(step + math.pi)), 0, 0)
    else:
        turn = min(1.0, (fr - WALK_END) / 25)
        turn = turn * turn * (3 - 2 * turn)
        rig.location = (0.6 + 0.35 * turn, 3.0, 0)
        rig.rotation_euler = (0, 0, math.radians(90 * turn))  # turn to face +x (the door)
        lift = max(0.0, min(1.0, (fr - 225) / 25))
        lift = lift * lift * (3 - 2 * lift)
        drop = max(0.0, min(1.0, (fr - 268) / 20))
        sh_r.rotation_euler = (math.radians(-10 - 70 * lift * (1 - drop)), 0, 0)
    for o in (rig, sh_r, arms[1][0]):
        o.keyframe_insert("location" if o is rig else "rotation_euler", frame=fr)
        if o is rig:
            o.keyframe_insert("rotation_euler", frame=fr)

# the thief's sleeve: a dark arm from the doorway
TY, TZ = 2.73, 1.1  # where his lifted hand holds the pouch out
bpy.ops.object.empty_add(location=(LANE + 0.4, TY, TZ))
tpiv = bpy.context.active_object
bpy.ops.mesh.primitive_cylinder_add(radius=0.08, depth=0.9, location=(LANE - 0.05, TY, TZ), rotation=(0, math.radians(90), 0))
sleeve = smooth(put(bpy.context.active_object, THIEF))
sleeve.parent = tpiv
sleeve.matrix_parent_inverse = tpiv.matrix_world.inverted()
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.07, location=(LANE - 0.52, TY, TZ))
th_hand = put(bpy.context.active_object, mat_plain("thiefskin", "#c58654", 0.6))
th_hand.parent = tpiv
th_hand.matrix_parent_inverse = tpiv.matrix_world.inverted()
for fr, dx in ((1, 0.9), (240, 0.9), (256, -0.05), (266, -0.05), (292, 0.9)):
    tpiv.location = (LANE + 0.4 + dx, TY, TZ)
    tpiv.keyframe_insert("location", frame=fr)

# the pouch changes hands at frame 262: his copy hides, a copy in the thief's fist appears at the same spot
p2 = make_pouch((LANE - 0.55, TY, TZ - 0.13))
p2.parent = tpiv  # local offset from the pivot (the pivot is keyframed, so no stale world-matrix inverse)
p2.matrix_parent_inverse.identity()
p2.location = (-0.95, 0, -0.13)


def show(objs, fr, on):
    for o in objs:
        o.hide_render = not on
        o.keyframe_insert("hide_render", frame=fr)
        for c in o.children:
            c.hide_render = not on
            c.keyframe_insert("hide_render", frame=fr)


show([pouch], 1, True)
show([pouch], 262, False)
show([p2], 1, False)
show([p2], 262, True)

# ------------------------------------------------------------------ camera: low, in front of him, dolly back; then
# crosses the lane to an over-the-shoulder at the doorway and pushes in on the hands. Rotation is computed per frame
# (look-at with world-up, no roll) so the horizon stays level.
bpy.ops.object.camera_add(location=(0, 0, 1.2))
cam = bpy.context.active_object
scene.camera = cam
cam.data.lens = 30
cam.data.sensor_fit = "VERTICAL"
keys = [
    (1, (-0.1, 7.6, 1.05), (0.6, 11, 1.55)),
    (150, (-0.2, 1.9, 1.15), (0.6, 5.0, 1.45)),
    (205, (-0.3, 0.4, 1.3), (0.8, 3.0, 1.35)),
    (240, (0.5, 0.9, 1.5), (1.4, 2.85, 1.25)),
    (300, (1.2, 1.6, 1.45), (1.75, 2.8, 1.12)),
]


def sample(fr):
    for (f0, c0, t0), (f1, c1, t1) in zip(keys, keys[1:]):
        if f0 <= fr <= f1:
            k = (fr - f0) / (f1 - f0)
            k = k * k * (3 - 2 * k)
            return Vector(c0).lerp(Vector(c1), k), Vector(t0).lerp(Vector(t1), k)
    return Vector(keys[-1][1]), Vector(keys[-1][2])


for fr in range(1, 301):
    c, tg = sample(fr)
    cam.location = c
    cam.rotation_euler = (tg - c).to_track_quat("-Z", "Y").to_euler()
    cam.keyframe_insert("location", frame=fr)
    cam.keyframe_insert("rotation_euler", frame=fr)

# ------------------------------------------------------------------ dust motes in the lamp light
for i in range(40):
    bpy.ops.mesh.primitive_ico_sphere_add(radius=0.008, location=(random.uniform(-1.8, 1.8), random.uniform(0, 12), random.uniform(0.4, 2.8)))
    d = bpy.context.active_object
    put(d, mat_plain("mote%d" % i, "#ffd9a0", 1, "#ffcf8a", 3.0))
    base = d.location.copy()
    for fr in (1, 150, 300):
        d.location = base + Vector((0.1 * math.sin(fr / 40 + i), 0, 0.15 * math.sin(fr / 55 + i * 2)))
        d.keyframe_insert("location", frame=fr)

# ------------------------------------------------------------------ render settings
r = scene.render
r.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = SAMPLES
scene.cycles.use_adaptive_sampling = True
scene.cycles.adaptive_threshold = 0.05
scene.cycles.max_bounces = 4
scene.cycles.use_denoising = bool(DENOISE)
if DENOISE:
    scene.cycles.denoiser = "OPENIMAGEDENOISE"
r.resolution_x = RES
r.resolution_y = int(RES * 16 / 9)
r.resolution_percentage = 100
r.use_motion_blur = True
r.motion_blur_shutter = 0.5
r.image_settings.file_format = "PNG"
r.filepath = OUT
try:
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
except Exception:
    scene.view_settings.view_transform = "Filmic"
scene.view_settings.exposure = 0.6
scene.frame_start, scene.frame_end = START, END
bpy.ops.render.render(animation=True)
