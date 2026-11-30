# Background plates for "Ek khajoor, do betiyan" (first film with Blender backgrounds + our 2D puppets).
#   blender -b -P blender/plates/madinah_dusk.py -- --shot door --out public/plates/ek-khajoor-do-betiyan [--w 1350] [--samples 48] [--denoise 1]
# A Madinah lane at golden dusk: mud-brick houses with palm-beam roofs, a plain palm-wood door with a stone step,
# date palms, sand, warm low sun. Toon-ish: soft flat materials + Freestyle outlines so the 2D puppets fit in.
# Each shot writes <shot>.png and <shot>.json: screen anchors (px in the plate) and pixels-per-metre, so the film
# code can stand a puppet on the step / in the lane at the right size. Plates are 1.25x the video (1350x2400) so
# Remotion can push and pan the camera over them.
import json
import math
import os
import random
import sys

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []


def arg(name, default):
    return type(default)(argv[argv.index(name) + 1]) if name in argv else default


SHOT = arg("--shot", "door")
OUT = arg("--out", "public/plates/ek-khajoor-do-betiyan")
W = arg("--w", 1350)
SAMPLES = arg("--samples", 48)
DENOISE = arg("--denoise", 1)
random.seed(11)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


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
    """Two close colours mixed by soft noise (painted look), light bump."""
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
    """Mud bricks under thin plaster: brick texture, soft colours."""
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
    mix.inputs["Factor"].default_value = 0.45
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


LIME = mat_noise("lime", "#e6dac2", "#f2e8d4", 3, 0.95, 0.15)
BLUE_DOOR = mat_noise("bluedoor", "#2e5a7a", "#3e6e8e", 12, 0.8, 0.1)
GREEN_DOOR = mat_noise("greendoor", "#3e6a4a", "#4e7e5a", 12, 0.8, 0.1)
WALLS = [mat_bricks("wall%d" % i, a, c, mo) for i, (a, c, mo) in enumerate([("#c99868", "#d8aa78", "#b88a5c"), ("#d4a676", "#e2b886", "#c29466"), ("#bf8e60", "#cc9c6c", "#ad7f52")])]
PLASTER = mat_noise("plaster", "#d8ae7e", "#e6c094", 3, 0.95, 0.2)
SAND = mat_noise("sand", "#d9b07c", "#e8c492", 1.6, 1.0, 0.35, 6)
WOOD = mat_noise("wood", "#6a4226", "#8a5a36", 14, 0.85, 0.2, 2)
PALMWOOD = mat_noise("palmwood", "#7a5232", "#96683e", 30, 0.95, 0.4, 4)
FROND = mat_noise("frond", "#4a8a2e", "#6aae3e", 8, 0.8, 0.1)
FROND_DRY = mat_noise("frond_dry", "#8a7a3a", "#a89448", 8, 0.8, 0.1)
DARK = mat_plain("dark", "#1a0f08", 1.0)
STONE = mat_noise("stone", "#a89276", "#c2ab8c", 6, 0.9, 0.3)
CLOTH = mat_noise("curtain", "#7a3a2a", "#94503a", 10, 0.95, 0.05)
POT = mat_noise("pot", "#a85e38", "#c47448", 6, 0.8, 0.1)
SUN_DISC = mat_plain("sun", "#fff0c0", 1.0, "#ffd88a", 30.0)


import bmesh
from mathutils import Matrix


class Batch:
    """Collect many small boxes (leaflets, spines) and build them as one mesh object: fast in background mode."""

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


# ------------------------------------------------------------------ sky + light (warm low sun from -x)
world = bpy.data.worlds.new("dusk")
scene.world = world
world.use_nodes = True
wn = world.node_tree
bg = wn.nodes["Background"]
sky = wn.nodes.new("ShaderNodeTexSky")
sky.sky_type = "NISHITA"
sky.sun_elevation = math.radians(7)
sky.sun_rotation = math.radians(100)  # towards -x (down the lane)
sky.air_density = 1.2
sky.dust_density = 2.5
sky.sun_disc = False
wn.links.new(sky.outputs["Color"], bg.inputs["Color"])
bg.inputs["Strength"].default_value = 0.35

bpy.ops.object.light_add(type="SUN", location=(0, 0, 10))
sun = bpy.context.active_object
sun.data.color = (1.0, 0.84, 0.66)
sun.data.energy = 3.6
sun.data.angle = math.radians(3)
# pointing towards +x and down 14 degrees: long shadows across the lane
sun.rotation_euler = (Vector((1.0, 0.25, -0.25)).to_track_quat("-Z", "Y")).to_euler()
bpy.ops.mesh.primitive_uv_sphere_add(radius=5, location=(-90, -18, 22))
put(bpy.context.active_object, SUN_DISC)

# ------------------------------------------------------------------ ground: sand lane (along x), y from -7 to 6
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0, 0))
g = bpy.context.active_object
g.scale = (160, 60, 1)
bpy.ops.object.transform_apply(scale=True)
put(g, SAND)

# ------------------------------------------------------------------ the main house (her door) at y = 0, facing -y
DOOR_W, DOOR_H = 1.0, 2.0
WALL_T = 0.45


def facade(x0, x1, y, h, m, door_x=None, win=True, roof_beams=True):
    """A house front from x0 to x1 standing at y (front face), facing -y."""
    w = x1 - x0
    cx = (x0 + x1) / 2
    if door_x is None:
        box((cx, y + WALL_T / 2, h / 2), (w, WALL_T, h), m, 0.04)
    else:
        lw = door_x - DOOR_W / 2 - x0
        rw = x1 - (door_x + DOOR_W / 2)
        box((x0 + lw / 2, y + WALL_T / 2, h / 2), (lw, WALL_T, h), m, 0.04)
        box((x1 - rw / 2, y + WALL_T / 2, h / 2), (rw, WALL_T, h), m, 0.04)
        box((door_x, y + WALL_T / 2, (h + DOOR_H) / 2 + 0.1), (DOOR_W, WALL_T, h - DOOR_H - 0.2), m, 0.04)
    body0 = 1.2 if door_x is not None else WALL_T  # leave a room behind a door
    box((cx, y + body0 + 3, h / 2 - 0.01), (w - 0.02, 6 - 0.02, h - 0.02), m, 0.0)  # body behind the front
    box((cx, y + (body0 + WALL_T) / 2, h - 0.08), (w - 0.02, body0 - WALL_T + 0.02, 0.16), m, 0.0)  # roof over the room
    box((cx, y - 0.04, h + 0.12), (w + 0.1, 0.5, 0.24), PLASTER, 0.05)  # parapet
    box((cx, y + 0.03, 0.12), (w + 0.04, WALL_T + 0.1, 0.24), STONE, 0.03)  # plinth
    if roof_beams:
        n = int(w / 0.45)
        for k in range(n):
            bx = x0 + 0.25 + k * (w - 0.5) / max(1, n - 1)
            bpy.ops.mesh.primitive_cylinder_add(radius=0.07, depth=0.5, location=(bx, y - 0.15, h - 0.25), rotation=(math.radians(90), 0, 0), vertices=8)
            put(bpy.context.active_object, PALMWOOD)
    if win:
        for wx in (x0 + w * 0.22, x1 - w * 0.22):
            if door_x is not None and abs(wx - door_x) < 1.0:
                continue
            box((wx, y - 0.01, h * 0.72), (0.45, 0.1, 0.4), DARK, 0.01)
            box((wx, y - 0.05, h * 0.72 - 0.24), (0.6, 0.12, 0.07), PALMWOOD, 0.01)
            for gx in (-0.11, 0.0, 0.11):
                box((wx + gx, y - 0.06, h * 0.72), (0.03, 0.04, 0.4), PALMWOOD, 0.0)


# her house (door at x = 0)
facade(-3.2, 3.0, 0.0, 3.1, WALLS[0], door_x=0.0)
# doorway: frame, palm-wood door half open, dark room inside, a curtain edge
box((-DOOR_W / 2 - 0.06, -0.02, DOOR_H / 2), (0.14, 0.18, DOOR_H + 0.1), PALMWOOD, 0.02)
box((DOOR_W / 2 + 0.06, -0.02, DOOR_H / 2), (0.14, 0.18, DOOR_H + 0.1), PALMWOOD, 0.02)
bpy.ops.mesh.primitive_cylinder_add(radius=0.09, depth=DOOR_W + 0.5, location=(0, -0.06, DOOR_H + 0.06), rotation=(0, math.radians(90), 0), vertices=10)
put(bpy.context.active_object, PALMWOOD)
box((0, 0.6, DOOR_H / 2), (DOOR_W, 0.05, DOOR_H), DARK, 0.0)  # the dark room behind
for k in range(5):  # door leaf of planks, swung open inwards on the right hinge
    px = DOOR_W / 2 - 0.1 - k * 0.0
    box((DOOR_W / 2 - 0.05 + 0.0, 0.12 + k * 0.1, DOOR_H / 2 - 0.02), (0.06, 0.1, DOOR_H - 0.06), WOOD, 0.005)
box((-DOOR_W / 2 + 0.18, 0.08, DOOR_H / 2 + 0.05), (0.28, 0.04, DOOR_H - 0.1), CLOTH, 0.01)  # curtain pulled aside
STEP_TOP = 0.2
box((0, -0.32, STEP_TOP / 2), (1.5, 0.6, STEP_TOP), STONE, 0.04)  # threshold step where she sits
# a clay water pot by the door
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.22, location=(-1.15, -0.35, 0.22))
o = bpy.context.active_object
o.scale = (1, 1, 1.1)
put(o, POT)
bpy.ops.mesh.primitive_cylinder_add(radius=0.08, depth=0.12, location=(-1.15, -0.35, 0.48))
put(bpy.context.active_object, POT)

# neighbours along the lane (staggered), and the opposite side of the lane (y = -6.5, facing +y)
x = 3.0
for i in range(6):
    w = random.uniform(3.0, 4.6)
    facade(x, x + w, random.uniform(-0.2, 0.6), random.uniform(2.6, 3.8), LIME if i % 3 == 1 else WALLS[(i + 1) % 3], door_x=x + w * 0.5 if i % 2 else None)
    x += w
x = -3.2
for i in range(7):
    w = random.uniform(3.0, 4.6)
    facade(x - w, x, random.uniform(-0.2, 0.6), random.uniform(2.6, 3.8), LIME if i % 3 == 2 else WALLS[(i + 2) % 3], door_x=x - w * 0.5 if i % 2 == 0 else None)
    x -= w
x = -22.0
for i in range(12):
    w = random.uniform(3.2, 5.0)
    h = random.uniform(2.6, 3.6)
    box((x + w / 2, -6.6 - 3, h / 2), (w - 0.05, 6, h), WALLS[i % 3], 0.04)
    box((x + w / 2, -6.62, h + 0.1), (w, 0.4, 0.2), PLASTER, 0.04)
    if i % 3 == 1:
        box((x + w / 2, -6.58, DOOR_H / 2), (0.9, 0.06, DOOR_H), BLUE_DOOR if i % 2 else GREEN_DOOR, 0.01)
    x += w + random.uniform(0.0, 1.8)


# ------------------------------------------------------------------ date palms
def palm(px, py, h=6.0, lean=(0.0, 0.0), fronds=11, dry=0.25):
    segs = 14
    top = Vector((px + lean[0] * h, py + lean[1] * h, h))
    for k in range(segs):
        t0 = k / segs
        p = Vector((px + lean[0] * h * t0 ** 1.5, py + lean[1] * h * t0 ** 1.5, h * t0 + h / segs / 2))
        bpy.ops.mesh.primitive_cylinder_add(radius=0.2 - 0.06 * t0, depth=h / segs * 1.05, location=p, vertices=10)
        put(bpy.context.active_object, PALMWOOD)
    up = Vector((0, 0, 1))
    green, dryb = Batch(), Batch()
    for f in range(fronds):
        a = f / fronds * math.tau + random.uniform(-0.2, 0.2)
        droop = random.uniform(0.35, 0.8)
        L = random.uniform(2.3, 3.0)
        bt = dryb if random.random() < dry else green
        pts = [top + Vector((math.cos(a) * L * t, math.sin(a) * L * t, 0.55 * L * t - droop * L * t * t * 1.5)) for t in [k / 12 for k in range(13)]]
        for k in range(12):  # spine
            seg = pts[k + 1] - pts[k]
            bt.box((pts[k] + pts[k + 1]) / 2, (0.05, 0.05, seg.length), seg.to_track_quat("Z", "Y"))
        for k in range(1, 12):  # leaflets on both sides, swept forward and drooping
            tang = (pts[k + 1] - pts[k]).normalized()
            side = tang.cross(up).normalized()
            ln = 0.55 * (1 - 0.55 * k / 12)
            for sd in (-1, 1):
                d = (side * sd * 0.8 + tang * 0.55 - up * 0.35).normalized()
                bt.box(pts[k] + d * ln / 2, (ln, 0.07, 0.012), d.to_track_quat("X", "Z"))
    green.build("fronds", FROND)
    dryb.build("fronds_dry", FROND_DRY)
    # date bunches
    for b in range(3):
        a = random.uniform(0, math.tau)
        bpy.ops.mesh.primitive_ico_sphere_add(radius=0.22, location=top + Vector((math.cos(a) * 0.3, math.sin(a) * 0.3, -0.35)), subdivisions=2)
        put(bpy.context.active_object, mat_noise("dates%d" % b, "#7a2e14", "#a8461e", 40, 0.5, 0.6))


palm(-3.6, -0.9, 5.6, (0.05, -0.02))
palm(4.2, 1.2, 6.8, (-0.04, 0.02))
palm(-9.0, -3.2, 7.2, (0.03, 0.0))
palm(-16.0, -2.0, 6.0, (-0.02, 0.02))
palm(7.5, -5.0, 5.2, (0.0, 0.03))
palm(-30.0, -4.0, 7.5)
palm(-24.0, 1.5, 6.5)

# a few stones and dry tufts on the sand
for i in range(60):
    sx, sy = random.uniform(-30, 12), random.uniform(-6.0, -0.6)
    bpy.ops.mesh.primitive_ico_sphere_add(radius=random.uniform(0.03, 0.09), location=(sx, sy, 0.0), subdivisions=1)
    put(bpy.context.active_object, STONE)

# ------------------------------------------------------------------ cameras (one per shot)
SHOTS = {
    # establishing: the lane at dusk, her door left of centre, palms, the sun low in the lane
    "wide": dict(loc=(4.6, -6.0, 1.45), look=(-1.2, -0.4, 1.7), lens=22, f=None),
    # her doorway: step, door, wall; she stands/sits here
    "door": dict(loc=(0.35, -4.4, 1.15), look=(0.0, 0.0, 1.05), lens=32, f=None),
    # low on the threshold, background soft: inserts of the dates and hands
    "low": dict(loc=(0.25, -0.25, 0.45), look=(-6.0, -4.2, 0.75), lens=38, f=0.6),
    # reverse: from the doorway out into the lane and the sunset (behind her and the girls in close-ups)
    "reverse": dict(loc=(0.1, -0.1, 1.05), look=(-8.0, -3.6, 1.35), lens=30, f=1.4),
    # the end: low in the lane looking into the sun; she walks away with the girls
    "end": dict(loc=(5.0, -2.9, 0.55), look=(-10.0, -3.1, 1.6), lens=24, f=None),
}
ANCHORS = {
    "step": (0.0, -0.32, STEP_TOP),
    "door_floor": (0.0, 0.0, STEP_TOP),
    "lane_door": (0.0, -1.6, 0.0),
    "lane_mid": (-2.0, -3.2, 0.0),
    "lane_far": (-8.0, -3.1, 0.0),
    "lane_near": (2.5, -3.0, 0.0),
}
sh = SHOTS[SHOT]
bpy.ops.object.camera_add(location=sh["loc"])
cam = bpy.context.active_object
cam.rotation_euler = (Vector(sh["look"]) - Vector(sh["loc"])).to_track_quat("-Z", "Y").to_euler()
cam.data.lens = sh["lens"]
cam.data.sensor_fit = "VERTICAL"
scene.camera = cam
if sh["f"]:
    cam.data.dof.use_dof = True
    cam.data.dof.focus_distance = sh["f"]
    cam.data.dof.aperture_fstop = 2.0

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
ls = scene.view_layers[0].freestyle_settings.linesets.new("outline") if not scene.view_layers[0].freestyle_settings.linesets else scene.view_layers[0].freestyle_settings.linesets[0]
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
    scene.view_settings.look = "AgX - Medium High Contrast"
except Exception:
    scene.view_settings.view_transform = "Filmic"
scene.view_settings.exposure = 0.3
r.image_settings.file_format = "PNG"
os.makedirs(OUT, exist_ok=True)
r.filepath = os.path.join(os.path.abspath(OUT), SHOT + ".png")
bpy.ops.render.render(write_still=True)

# anchors: plate pixels (origin top-left) + pixels per metre (vertical, at that point)
H = r.resolution_y
meta = {"shot": SHOT, "w": W, "h": H, "anchors": {}}
for name, p in ANCHORS.items():
    v = world_to_camera_view(scene, cam, Vector(p))
    v2 = world_to_camera_view(scene, cam, Vector(p) + Vector((0, 0, 1.0)))
    if v.z <= 0:
        continue
    meta["anchors"][name] = {"x": round(v.x * W, 1), "y": round((1 - v.y) * H, 1), "pxPerM": round(abs(v2.y - v.y) * H, 1)}
with open(os.path.join(OUT, SHOT + ".json"), "w") as fh:
    json.dump(meta, fh, indent=1)
print("PLATE", SHOT, json.dumps(meta))
