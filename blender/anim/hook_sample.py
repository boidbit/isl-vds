# Silent 3D style sample (owner, 2026-12-01: "bina audio ke ek sample video, jaise chaho"): the hook of
# "Ladka, Jaadugar aur Badshah" as a fully animated Blender shot list, clean 3D-explainer look (no outlines):
# soft key + strong rim light, deep shadows, shallow depth of field on macros, motion blur, eased camera moves.
#   blender -b -P blender/anim/hook_sample.py -- --out <dir> [--w 540] [--samples 24] [--frames 1-360]
# Shots (30 fps): 1-90 drone fly-in over the crowd at a red sunset; 91-180 macro: a bow is drawn (tremble);
# 181-240 release, the camera rides with the arrow into the sky; 241-360 the crowd raises its arms, crane up.
# Islamic rules: the boy is never shown (the arrow only flies into the sky); nobody is hit.
import math
import os
import random
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []


def arg(name, default):
    return type(default)(argv[argv.index(name) + 1]) if name in argv else default


FRAMES = 360  # nominal frames (blender-anim.yml reads this line)
OUT = arg("--out", "out/hook-sample")
# --chars2d 1: no 3D people near the camera and no 3D hands; our 2D puppets are drawn over the frames in Remotion
# (composition "sample-hook-2d"). --anchors <file>: write per-frame screen positions of the puppets' spots, no render.
CHARS2D = arg("--chars2d", 0)
ANCH = arg("--anchors", "")
W = arg("--w", 540)
SAMPLES = arg("--samples", 24)
FR = arg("--frames", "1-360")
random.seed(5)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.fps = 30
F0, F1 = (int(x) for x in FR.split("-"))
scene.frame_start, scene.frame_end = F0, F1


def hexc(h):
    h = h.lstrip("#")
    c = [int(h[i : i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c] + [1.0]


def mat(name, color, rough=0.6, metal=0.0, emit=None, strength=0.0, noise=0.0, c2=None, scale=6.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if noise and c2:
        tc = nt.nodes.new("ShaderNodeTexCoord")
        nz = nt.nodes.new("ShaderNodeTexNoise")
        nz.inputs["Scale"].default_value = scale
        ramp = nt.nodes.new("ShaderNodeValToRGB")
        ramp.color_ramp.elements[0].color = hexc(color)
        ramp.color_ramp.elements[1].color = hexc(c2)
        nt.links.new(tc.outputs["Object"], nz.inputs["Vector"])
        nt.links.new(nz.outputs["Fac"], ramp.inputs["Fac"])
        nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
        bp = nt.nodes.new("ShaderNodeBump")
        bp.inputs["Strength"].default_value = noise
        nt.links.new(nz.outputs["Fac"], bp.inputs["Height"])
        nt.links.new(bp.outputs["Normal"], b.inputs["Normal"])
    else:
        b.inputs["Base Color"].default_value = hexc(color)
    if emit:
        b.inputs["Emission Color"].default_value = hexc(emit)
        b.inputs["Emission Strength"].default_value = strength
    return m


SAND = mat("sand", "#c98e56", 0.95, noise=0.3, c2="#dba468", scale=2)
WALL = mat("wall", "#d09a62", 0.9, noise=0.2, c2="#e0ae76", scale=3)
WOOD = mat("wood", "#5a3218", 0.55, noise=0.2, c2="#7a4a26", scale=20)
LIMB = mat("limb", "#6e3e1e", 0.35, noise=0.15, c2="#9a5a2a", scale=14)
GOLD = mat("gold", "#e0a830", 0.38, 1.0)
STRING = mat("string", "#f4ead6", 0.5)
STEEL = mat("steel", "#c8d0d6", 0.2, 1.0)
FEATHER = mat("feather", "#c0242e", 0.7)
SKIN = mat("skin", "#c98a58", 0.55)
SLEEVE = mat("sleeve", "#7a1a2a", 0.8, noise=0.1, c2="#8e2232", scale=30)
TEAL = mat("teal", "#1f6f78", 0.3)
RED = mat("red", "#9a1c26", 0.8)
SUN = mat("sun", "#fff0c0", 1.0, emit="#ffc070", strength=40)
CLOTHS = [mat("c%d" % i, c, 0.85) for i, c in enumerate(["#b83a2a", "#2f6aa8", "#d8a030", "#e8dcc0", "#5e8a3a", "#7a4a8c", "#8a6a4a", "#1f6f78"])]


def link(o):
    if o.name not in scene.collection.objects:
        scene.collection.objects.link(o)
    return o


def prim(kind, loc, m, **kw):
    getattr(bpy.ops.mesh, "primitive_%s_add" % kind)(location=loc, **kw)
    o = bpy.context.active_object
    o.data.materials.append(m)
    bpy.ops.object.shade_smooth()
    return o


# ------------------------------------------------------------------ ground, walls, sky
bpy.ops.mesh.primitive_plane_add(size=600, location=(0, 0, 0))
bpy.context.active_object.data.materials.append(SAND)
for i in range(22):
    x = -70 + i * 6.6
    prim("cube", (x, 80, 5), WALL, scale=(3.3, 1.4, 5))
    for k in range(3):
        prim("cube", (x - 2 + k * 2, 80, 10.5), WALL, scale=(0.45, 1.4, 0.5))
for x in (-45, -15, 15, 45):
    prim("cylinder", (x, 80, 8), WALL, radius=2.4, depth=16, vertices=24)
    prim("uv_sphere", (x, 80, 16.6), TEAL, radius=2.6, segments=24, ring_count=12)
prim("uv_sphere", (0, 95, 18), GOLD, radius=9, segments=32, ring_count=16)
# the king's dais (stone) at (0, 6) and the lone bare trunk far away at (0, 36)
prim("cube", (0, 6, 0.35), WALL, scale=(2.4, 1.8, 0.35))
prim("cube", (0, 6, 0.85), WALL, scale=(1.8, 1.4, 0.15))
prim("cube", (0, 6, 1.01), RED, scale=(1.6, 1.2, 0.01))
prim("cylinder", (0, 36, 2.4), WOOD, radius=0.25, depth=4.8, vertices=16)

# ------------------------------------------------------------------ the crowd: a horseshoe of people facing the middle
static = {i: bmesh.new() for i in range(len(CLOTHS))}
heads = bmesh.new()
near = []  # (x, y, h, cloth) people close to shot 4's camera get real arms
for ring in range(24):
    r = 10.0 + ring * 0.85
    n = int(r * 2.5)
    for i in range(n):
        a = math.radians(-155 + 310 * (i + random.uniform(-0.3, 0.3)) / n)
        x = math.sin(a) * r * 1.25
        y = 24 + math.cos(a) * r * -0.95
        if abs(x) < 6 and y < 13:
            continue
        h = random.uniform(1.5, 1.85)
        c = random.randrange(len(CLOTHS))
        if ring < 3 and -8 < x < 12 and y < 22:
            near.append((x, y, h, c))
            continue
        bmesh.ops.create_cone(static[c], cap_ends=True, segments=10, radius1=0.27, radius2=0.2, depth=h * 0.8, matrix=Matrix.Translation((x, y, h * 0.4)))
        bmesh.ops.create_icosphere(heads, subdivisions=2, radius=0.14, matrix=Matrix.Translation((x, y, h * 0.9)))
for c, bm in static.items():
    me = bpy.data.meshes.new("crowd%d" % c)
    bm.to_mesh(me)
    bm.free()
    o = link(bpy.data.objects.new("crowd%d" % c, me))
    me.materials.append(CLOTHS[c])
    for p in me.polygons:
        p.use_smooth = True
me = bpy.data.meshes.new("heads")
heads.to_mesh(me)
heads.free()
o = link(bpy.data.objects.new("heads", me))
me.materials.append(SKIN)
for p in me.polygons:
    p.use_smooth = True

# near people: body, head, two arms on shoulder pivots that swing up in a wave (shot 4)
for idx, (x, y, h, c) in enumerate([] if CHARS2D else near):
    body = prim("cone", (x, y, h * 0.4), CLOTHS[c], radius1=0.28, radius2=0.2, depth=h * 0.8, vertices=16)
    prim("uv_sphere", (x, y, h * 0.9), SKIN, radius=0.15, segments=16, ring_count=8)
    if idx % 2:
        prim("uv_sphere", (x, y, h * 0.96), CLOTHS[(c + 3) % len(CLOTHS)], radius=0.16, segments=16, ring_count=8).scale = (1, 1, 0.7)
    face = math.atan2(24 - y, -x) - math.pi / 2  # face the middle of the ring
    delay = 245 + int(abs(x) * 1.2) + random.randint(0, 6)
    for sd in (-1, 1):
        piv = link(bpy.data.objects.new("piv%d_%d" % (idx, sd), None))
        piv.location = (x + math.cos(face) * 0.24 * sd, y + math.sin(face) * 0.24 * sd, h * 0.74)
        piv.rotation_euler = (0, 0, face)
        arm = prim("cylinder", (0, 0, -0.3), CLOTHS[c], radius=0.07, depth=0.6, vertices=10)
        hand = prim("uv_sphere", (0, 0, -0.62), SKIN, radius=0.08, segments=12, ring_count=6)
        arm.parent = piv
        hand.parent = piv
        for fr, ang in [(delay, sd * 0.15), (delay + 8, sd * 2.9), (delay + 14, sd * 2.6), (delay + 22, sd * 2.85)]:
            piv.rotation_euler = (0, ang, face)
            piv.keyframe_insert("rotation_euler", frame=fr)
        # pump the fists while shouting
        for k in range(4):
            piv.rotation_euler = (0, sd * (2.85 - 0.25 * (k % 2)), face)
            piv.keyframe_insert("rotation_euler", frame=delay + 30 + k * 10)

# ------------------------------------------------------------------ the bow rig (macro, shots 2-3) at BOW, aiming +y and up
BOW = Vector((0.0, 6.6, 2.7))
rig = link(bpy.data.objects.new("bowrig", None))
rig.location = BOW
rig.rotation_euler = (math.radians(14), 0, 0)  # aim up a little (+x pitch lifts +y)
# limbs: a bezier curve with a round bevel; the tips bend back as it is drawn
cu = bpy.data.curves.new("limbs", "CURVE")
cu.dimensions = "3D"
cu.bevel_depth = 0.022
cu.bevel_resolution = 4
sp = cu.splines.new("BEZIER")
sp.bezier_points.add(2)
pts = sp.bezier_points
limbs = link(bpy.data.objects.new("limbs", cu))
limbs.parent = rig
cu.materials.append(LIMB)


def set_limbs(draw):
    tip_y = -0.18 - draw * 0.16
    for p, (zz, yy) in zip(pts, [(-0.75, tip_y), (0.0, 0.0), (0.75, tip_y)]):
        p.co = (0, yy, zz)
        p.handle_left_type = p.handle_right_type = "AUTO"


def key_limbs(fr):
    for p in pts:
        p.keyframe_insert("co", frame=fr)


for fr, d in [(1, 0.0), (100, 0.0), (160, 1.0), (180, 1.0), (181, 0.0), (184, 0.15), (187, 0.0)]:
    set_limbs(d)
    key_limbs(fr)
# grip wrap (gold) at the middle
grip = prim("cylinder", (0, 0.0, 0), GOLD, radius=0.03, depth=0.16, vertices=16)
grip.parent = rig
# string: a 3-vertex mesh, the middle vertex is the nock, driven by a hook empty
me = bpy.data.meshes.new("string")
me.from_pydata([(0, -0.18, -0.75), (0, -0.18, 0), (0, -0.18, 0.75)], [(0, 1), (1, 2)], [])
string = link(bpy.data.objects.new("string", me))
string.parent = rig
sk = string.modifiers.new("skin", "SKIN")
for v in me.skin_vertices[0].data:
    v.radius = (0.005, 0.005)
string.data.materials.append(STRING)
nock = link(bpy.data.objects.new("nock", None))
nock.parent = rig
hk = string.modifiers.new("hook", "HOOK")
hk.object = nock
hk.vertex_indices_set([1])
string.modifiers.move(1, 0)  # hook before skin
for fr, ny in [(1, 0.0), (100, 0.0), (160, -0.62), (180, -0.62), (181, 0.0), (183, 0.08), (185, -0.05), (187, 0.02), (190, 0.0)]:
    nock.location = (0, ny, 0)
    nock.keyframe_insert("location", frame=fr)
# tremble while fully drawn (the king's hands shake)
for fr in range(160, 181, 2):
    rig.rotation_euler = (math.radians(14 + random.uniform(-0.5, 0.5)), math.radians(random.uniform(-0.5, 0.5)), 0)
    rig.keyframe_insert("rotation_euler", frame=fr)
# arrow: child of the nock until release, then flies along the rig's +y and climbs
arrow = link(bpy.data.objects.new("arrow", None))
shaft = prim("cylinder", (0, 0.42, 0), WOOD, radius=0.009, depth=0.84, vertices=10, rotation=(math.radians(90), 0, 0))
head = prim("cone", (0, 0.88, 0), STEEL, radius1=0.022, depth=0.08, vertices=12, rotation=(math.radians(-90), 0, 0))
for k in range(3):
    fin = prim("cube", (0, 0.06, 0), FEATHER, scale=(0.002, 0.06, 0.025))
    fin.rotation_euler = (0, k * math.radians(120), 0)
    fin.parent = arrow
shaft.parent = arrow
head.parent = arrow
arrow.parent = nock
arrow.keyframe_insert("location", frame=180)
# after release: unparent by animating a copy path (simple: move the arrow far along its local +y quickly)
for fr, yy, zz in [(180, 0.0, 0.0), (181, 1.5, 0.05), (190, 14.0, 1.2), (205, 40.0, 4.0), (240, 120.0, 14.0)]:
    arrow.location = (0, yy, zz)
    arrow.keyframe_insert("location", frame=fr)
arrow.hide_render = False
# hands: a front fist on the grip and a back fist on the string, with sleeves
fist_f = prim("uv_sphere", (0.0, 0.0, -0.02), SKIN, radius=0.06, segments=20, ring_count=10)
fist_f.scale = (1.3, 1.0, 1.1)
fist_f.parent = rig
sleeve_f = prim("cylinder", (0.0, 0.0, 0), SLEEVE, radius=0.05, depth=0.7, vertices=20)
sleeve_f.rotation_euler = (math.radians(80), 0, math.radians(-25))
sleeve_f.location = (-0.15, -0.3, -0.1)
sleeve_f.parent = rig
fist_b = prim("uv_sphere", (0, -0.02, 0), SKIN, radius=0.055, segments=20, ring_count=10)
fist_b.scale = (1.2, 1.1, 1.0)
fist_b.parent = nock
sleeve_b = prim("cylinder", (0.0, -0.36, -0.08), SLEEVE, radius=0.055, depth=0.6, vertices=20, rotation=(math.radians(80), 0, 0))
sleeve_b.parent = nock
# on release the back hand flies open and back
for fr, loc in [(180, (0, -0.02, 0)), (181, (0.02, -0.08, 0.02)), (186, (0.1, -0.25, 0.08))]:
    fist_b.location = loc
    fist_b.keyframe_insert("location", frame=fr)
if CHARS2D:
    for o in (fist_f, sleeve_f, fist_b, sleeve_b):
        o.hide_render = True
for o in ((fist_b, sleeve_b) if not CHARS2D else ()):
    o.keyframe_insert("hide_render", frame=180)
    o.hide_render = True
    o.keyframe_insert("hide_render", frame=192)
    o.hide_render = False

# ------------------------------------------------------------------ light: red low sun behind (rim), soft sky, warm bounce
world = bpy.data.worlds.new("w")
scene.world = world
world.use_nodes = True
wn = world.node_tree
sky = wn.nodes.new("ShaderNodeTexSky")
sky.sky_type = "NISHITA"
sky.sun_elevation = math.radians(4)
sky.sun_rotation = math.radians(180)  # sun toward +y (behind the trunk, against the camera)
sky.dust_density = 3.0
sky.sun_disc = False
mixn = wn.nodes.new("ShaderNodeMix")
mixn.data_type = "RGBA"
mixn.inputs["Factor"].default_value = 0.45
mixn.inputs["B"].default_value = (0.95, 0.32, 0.16, 1)
wn.links.new(sky.outputs["Color"], mixn.inputs["A"])
wn.links.new(mixn.outputs["Result"], wn.nodes["Background"].inputs["Color"])
wn.nodes["Background"].inputs["Strength"].default_value = 0.35
bpy.ops.object.light_add(type="SUN", location=(0, 0, 10))
sun = bpy.context.active_object
sun.data.energy = 6.0
sun.data.color = (1.0, 0.5, 0.25)
sun.data.angle = math.radians(3)
sun.rotation_euler = (Vector((0.15, -1, -0.12))).to_track_quat("-Z", "Y").to_euler()
prim("uv_sphere", (0, 300, 22), SUN, radius=12, segments=32, ring_count=16)
# fill from the camera side (cool), so shadows stay deep but readable
bpy.ops.object.light_add(type="AREA", location=(6, -6, 8))
fill = bpy.context.active_object
fill.data.energy = 500
fill.data.size = 12
fill.data.color = (0.6, 0.7, 1.0)
fill.rotation_euler = (Vector((0, 8, 2)) - Vector((6, -6, 8))).to_track_quat("-Z", "Y").to_euler()
# a key on the bow for the macro (warm, small: crisp highlights on the limbs)
bpy.ops.object.light_add(type="AREA", location=(BOW.x + 1.2, BOW.y - 1.0, BOW.z + 1.0))
key = bpy.context.active_object
key.data.energy = 60
key.data.size = 0.8
key.data.color = (1.0, 0.85, 0.7)
key.rotation_euler = (BOW - key.location).to_track_quat("-Z", "Y").to_euler()
# clouds
for i in range(6):
    a = math.radians(random.uniform(55, 125))
    r = random.uniform(220, 320)
    s = random.uniform(14, 24)
    o = prim("ico_sphere", (math.cos(a) * r, math.sin(a) * r, random.uniform(35, 60)), mat("cl%d" % i, "#ffd8c0", 1.0), radius=1, subdivisions=3)
    o.scale = (s * 2.6, s * 0.8, s * 0.22)


# ------------------------------------------------------------------ cameras (bound to markers = cuts)
def camera(name, lens):
    c = bpy.data.cameras.new(name)
    c.lens = lens
    c.sensor_fit = "VERTICAL"
    c.clip_start = 0.02
    c.clip_end = 3000
    o = link(bpy.data.objects.new(name, c))
    return o


def look(o, target):
    o.rotation_euler = (Vector(target) - o.location).to_track_quat("-Z", "Y").to_euler()


def keycam(o, fr, loc, target, lens=None, focus=None):
    o.location = loc
    look(o, target)
    o.keyframe_insert("location", frame=fr)
    o.keyframe_insert("rotation_euler", frame=fr)
    if lens:
        o.data.lens = lens
        o.data.keyframe_insert("lens", frame=fr)
    if focus:
        o.data.dof.focus_distance = focus
        o.data.dof.keyframe_insert("focus_distance", frame=fr)


# shot 1: drone fly-in, low over the crowd toward the dais and the trunk beyond
c1 = camera("c1", 18)
keycam(c1, 1, (24, -30, 22), (0, 20, 0))
keycam(c1, 45, (9, -10, 8), (0, 18, 1))
keycam(c1, 90, (1.5, 1.0, 3.4), (0, 30, 1.6))
# shot 2: macro on the bow, slow orbit + push, shallow DOF (crowd and sun melt behind)
c2 = camera("c2", 50)
c2.data.dof.use_dof = True
c2.data.dof.aperture_fstop = 2.0
keycam(c2, 91, BOW + Vector((2.3, -0.1, 0.35)), BOW + Vector((0, -0.2, 0.05)), 35, 2.3)
keycam(c2, 140, BOW + Vector((1.9, -0.45, 0.22)), BOW + Vector((0, -0.42, 0.05)), 22, 1.9)
keycam(c2, 180, BOW + Vector((1.6, -0.5, 0.16)), BOW + Vector((0, -0.45, 0.06)), 22, 1.6)
# shot 3: ride with the arrow (behind and slightly below it), into the red sky
c3 = camera("c3", 28)
c3.data.dof.use_dof = True
c3.data.dof.aperture_fstop = 4.0
c3.data.dof.focus_object = arrow
c3.parent = arrow
for fr, loc in [(181, (0.45, -0.35, 0.1)), (210, (0.6, -0.6, 0.05)), (240, (0.8, -1.0, -0.05))]:
    c3.location = loc
    c3.rotation_euler = (Vector((0.0, 0.5, 0.0)) - Vector(loc)).to_track_quat("-Z", "Z").to_euler()
    c3.keyframe_insert("location", frame=fr)
    c3.keyframe_insert("rotation_euler", frame=fr)
# shot 4: low among the front rows; arms go up; crane up and back to a high wide
c4 = camera("c4", 24)
keycam(c4, 241, (3.0, 9.0, 1.4), (2.0, 20.0, 1.8))
keycam(c4, 300, (3.5, 6.0, 4.5), (1.0, 20.0, 1.5))
keycam(c4, 360, (6.0, -14.0, 24.0), (0.0, 22.0, 0.0), 18)
for o in (c1, c2, c3, c4):
    for fc in (o.animation_data.action.fcurves if o.animation_data and o.animation_data.action else []):
        for kp in fc.keyframe_points:
            kp.interpolation = "BEZIER"
            kp.easing = "AUTO"
# shot 2a (2D version): low on the dais looking up at where the king's face will be, red sky behind (soft)
c2a = camera("c2a", 32)
c2a.data.dof.use_dof = True
c2a.data.dof.aperture_fstop = 1.8
keycam(c2a, 91, (0.35, 7.9, 1.7), (0.0, 5.2, 2.6), None, 2.2)
keycam(c2a, 135, (0.25, 7.6, 1.75), (0.0, 5.2, 2.65), None, 2.0)
CUTS = [(1, c1), (91, c2a), (136, c2), (181, c3), (241, c4)] if CHARS2D else [(1, c1), (91, c2), (181, c3), (241, c4)]
for fr, c in CUTS:
    mk = scene.timeline_markers.new("cut%d" % fr, frame=fr)
    mk.camera = c
scene.camera = c1

# ------------------------------------------------------------------ render
r = scene.render
r.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = SAMPLES
scene.cycles.use_adaptive_sampling = True
scene.cycles.max_bounces = 4
scene.cycles.use_denoising = True
scene.cycles.denoiser = "OPENIMAGEDENOISE"
r.resolution_x = W
r.resolution_y = int(W * 16 / 9)
r.resolution_percentage = 100
r.use_motion_blur = True
r.motion_blur_shutter = 0.5
try:
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Punchy"
except Exception:
    scene.view_settings.view_transform = "Filmic"
    scene.view_settings.look = "High Contrast"
scene.view_settings.exposure = 0.1
r.image_settings.file_format = "PNG"
os.makedirs(OUT, exist_ok=True)
r.filepath = os.path.join(os.path.abspath(OUT), "f")
if ANCH:
    import json
    from bpy_extras.object_utils import world_to_camera_view

    def cam_at(fr):
        cur = CUTS[0][1]
        for f0, c in CUTS:
            if fr >= f0:
                cur = c
        return cur

    out = {"w": 1080, "h": 1920, "frames": {}}
    for fr in range(F0, F1 + 1):
        scene.frame_set(fr)
        cam = cam_at(fr)
        scene.camera = cam
        pts = {"king": Vector((0, 6.3, 1.0)), "sol_l": Vector((-2.9, 6.2, 0)), "sol_r": Vector((2.9, 6.0, 0)), "grip": rig.matrix_world.translation.copy(), "nock": nock.matrix_world.translation.copy(), "kingface": Vector((0, 5.2, 2.6))}
        for i, (x, y, h, c) in enumerate(near):
            pts["p%d" % i] = Vector((x, y, 0))
        row = {"cam": cam.name, "pts": {}}
        for k, pw in pts.items():
            v = world_to_camera_view(scene, cam, pw)
            v2 = world_to_camera_view(scene, cam, pw + Vector((0, 0, 1.0)))
            if v.z <= 0.05:
                continue
            row["pts"][k] = [round(v.x * 1080, 1), round((1 - v.y) * 1920, 1), round(abs(v2.y - v.y) * 1920, 1), round(v.z, 2)]
        out["frames"][fr] = row
    out["people"] = [{"x": x, "y": y, "h": round(h, 2), "c": c} for (x, y, h, c) in near]
    with open(ANCH, "w") as fh:
        json.dump(out, fh)
    print("ANCHORS", ANCH, len(near))
    sys.exit(0)
bpy.ops.render.render(animation=True)
print("DONE", F0, F1)
