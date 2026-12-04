# Shared toolkit for animated Blender worlds (skill blender-world). A film script blender/anim/<film-id>.py does:
#   import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from kit import *
#   K = start(fps=30, frames=(1, N))            # reads --out --w --samples --frames --anchors
#   ... build the world with mat/prim/box/cyl/blob/crowd/tree/palm, light with sky(), cameras with camera/keycam ...
#   finish(CUTS, points)                        # CUTS=[(frame, cam), ...]; points(fr) -> {name: Vector} puppet spots
# Rules (owner, 2026-12-02): only the characters are 2D (drawn in Remotion on the exported anchors); everything else
# is real 3D and alive (water, smoke, birds, far crowds). No 3D people near the camera. Camera always moves; shots
# flow by camera moves and match moves, not hard cuts. Frames: <out>/fNNNN.png on the film's NOMINAL timeline.
import json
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


class K:
    out = ""
    w = 720
    samples = 20
    f0 = 1
    f1 = 1
    anchors = ""


def start(fps=30, frames=(1, 300), seed=5):
    """Empty scene, timeline and args. --frames A-B renders a chunk (GitHub matrix), --anchors <file> writes anchors."""
    random.seed(seed)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.fps = fps
    K.out = arg("--out", "out/anim")
    K.w = arg("--w", 720)
    K.samples = arg("--samples", 20)
    fr = arg("--frames", "%d-%d" % frames)
    K.f0, K.f1 = (int(x) for x in fr.split("-"))
    K.anchors = arg("--anchors", "")
    sc.frame_start, sc.frame_end = K.f0, K.f1
    return K


def hexc(h):
    h = h.lstrip("#")
    c = [int(h[i : i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c] + [1.0]


def mat(name, color, rough=0.6, metal=0.0, emit=None, strength=0.0, noise=0.0, c2=None, scale=6.0, alpha=1.0):
    """Principled material; noise+c2 = painted two-tone noise with bump; emit = glowing (fire, lamps, sun)."""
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
    if alpha < 1:
        b.inputs["Alpha"].default_value = alpha
    return m


def link(o):
    sc = bpy.context.scene
    if o.name not in sc.collection.objects:
        sc.collection.objects.link(o)
    return o


def prim(kind, loc, m, smooth=True, **kw):
    """bpy.ops.mesh.primitive_<kind>_add with a material: cube, uv_sphere, ico_sphere, cylinder, cone, plane, torus."""
    getattr(bpy.ops.mesh, "primitive_%s_add" % kind)(location=loc, **kw)
    o = bpy.context.active_object
    o.data.materials.append(m)
    if smooth:
        bpy.ops.object.shade_smooth()
    return o


def box(loc, size, m, bevel=0.03, rot=(0, 0, 0)):
    o = prim("cube", loc, m, smooth=False, rotation=rot)
    o.scale = (size[0] / 2, size[1] / 2, size[2] / 2)
    bpy.ops.object.transform_apply(scale=True)
    if bevel:
        mod = o.modifiers.new("bev", "BEVEL")
        mod.width = bevel
        mod.segments = 2
    return o


def cyl(loc, r, h, m, verts=16, rot=(0, 0, 0)):
    return prim("cylinder", loc, m, radius=r, depth=h, vertices=verts, rotation=rot)


def blob(loc, scale, m, sub=2):
    o = prim("ico_sphere", loc, m, radius=1, subdivisions=sub)
    o.scale = scale
    return o


def ground(m, size=600, z=0.0):
    return prim("plane", (0, 0, z), m, smooth=False, size=size)


def tree(x, y, s=1.0, z0=0.0, wood=None, leaf=None):
    wood = wood or mat("wood_t", "#5a3218", 0.6)
    leaf = leaf or mat("leaf_t", "#4f7a34", 0.8, noise=0.2, c2="#6a9440")
    cyl((x, y, z0 + 1.2 * s), 0.16 * s, 2.4 * s, wood, 8)
    for (a, b, c, r) in [(0, 0, 2.7, 1.25), (0.75, 0.3, 2.4, 0.9), (-0.7, -0.2, 2.45, 0.95), (0.1, -0.25, 3.3, 0.85)]:
        blob((x + a * s, y + b * s, z0 + c * s), (r * s, r * s, r * 0.85 * s), leaf, 2)


def crowd_batch(spots, cloths, skin, name="crowd"):
    """Far 3D extras in one mesh per cloth colour: spots = [(x, y, height)]. Never near the camera (2D there)."""
    bms = [bmesh.new() for _ in cloths]
    heads = bmesh.new()
    for i, (x, y, h) in enumerate(spots):
        b = bms[i % len(cloths)]
        bmesh.ops.create_cone(b, cap_ends=True, segments=10, radius1=0.27, radius2=0.2, depth=h * 0.8, matrix=Matrix.Translation((x, y, h * 0.4)))
        bmesh.ops.create_icosphere(heads, subdivisions=2, radius=0.14, matrix=Matrix.Translation((x, y, h * 0.9)))
    for i, (b, m) in enumerate(zip(bms + [heads], list(cloths) + [skin])):
        me = bpy.data.meshes.new("%s%d" % (name, i))
        b.to_mesh(me)
        b.free()
        o = link(bpy.data.objects.new("%s%d" % (name, i), me))
        me.materials.append(m)
        for p in me.polygons:
            p.use_smooth = True


def birds(n, center, radius, z, f0, f1, m=None):
    """A flock circling (alive sky): small dark V shapes on keyframed circles."""
    m = m or mat("bird", "#2a1e18", 0.8)
    for i in range(n):
        o = prim("cone", center, m, radius1=0.25, depth=0.12, vertices=3)
        o.scale = (1, 0.35, 1)
        ph = random.uniform(0, math.tau)
        rr = radius * random.uniform(0.7, 1.2)
        for fr in range(f0, f1 + 1, 10):
            a = ph + (fr - f0) * 0.02
            o.location = (center[0] + math.cos(a) * rr, center[1] + math.sin(a) * rr, z + math.sin(a * 3) * 1.5)
            o.rotation_euler = (0, 0, a + math.pi / 2)
            o.keyframe_insert("location", frame=fr)
            o.keyframe_insert("rotation_euler", frame=fr)


def smoke(loc, f0, f1, m=None, n=8, height=6.0):
    """Rising soft puffs (fire, chimney, dust): spheres that rise, grow and fade by scale."""
    m = m or mat("smoke", "#8a8078", 1.0, alpha=0.5)
    for i in range(n):
        o = blob(loc, (0.3, 0.3, 0.3), m, 2)
        period = 60
        for fr in range(f0, f1 + 1, 6):
            k = (((fr - f0) / period) + i / n) % 1.0
            o.location = (loc[0] + math.sin(k * 6 + i) * 0.4, loc[1], loc[2] + k * height)
            s = 0.3 + k * 1.2
            o.scale = (s, s, s * 0.8) if k < 0.95 else (0.01, 0.01, 0.01)
            o.keyframe_insert("location", frame=fr)
            o.keyframe_insert("scale", frame=fr)


SKY = {
    #        elev, azimuth, sun energy, sun colour, sky strength, tint mix, tint colour, exposure
    "noon": (55, 150, 4.2, (1.0, 0.96, 0.9), 0.5, 0.0, (0.3, 0.3, 0.3, 1), 0.0),
    "gold": (12, 60, 4.0, (1.0, 0.74, 0.45), 0.45, 0.35, (1.0, 0.66, 0.3, 1), 0.15),
    "dusk": (5, 250, 3.6, (1.0, 0.5, 0.28), 0.45, 0.55, (0.9, 0.38, 0.3, 1), 0.25),
    "red": (4, 180, 6.0, (1.0, 0.5, 0.25), 0.35, 0.45, (0.95, 0.32, 0.16, 1), 0.1),
    "storm": (30, 205, 1.4, (0.75, 0.82, 0.95), 0.4, 0.8, (0.18, 0.21, 0.27, 1), 0.2),
    "night": (-8, 120, 0.0, (0.6, 0.7, 1.0), 0.15, 0.85, (0.05, 0.07, 0.16, 1), 0.4),
    "hall": (40, 120, 0.0, (1.0, 0.9, 0.7), 0.25, 0.0, (0.3, 0.3, 0.3, 1), 0.2),
}


def sky(mood, sun_toward=None, fill=True):
    """Nishita sky + sun (+ visible sun disc at dusk/red) + a cool fill from the camera side. Returns exposure."""
    elev, azim, energy, scol, skys, grey, tint, expo = SKY[mood]
    sc = bpy.context.scene
    world = bpy.data.worlds.new(mood)
    sc.world = world
    world.use_nodes = True
    wn = world.node_tree
    sk = wn.nodes.new("ShaderNodeTexSky")
    sk.sky_type = "NISHITA"
    sk.sun_elevation = math.radians(max(elev, 0.5))
    sk.sun_rotation = math.radians(azim)
    sk.dust_density = 3.0 if mood in ("dusk", "red", "gold") else 1.2
    sk.sun_disc = False
    mx = wn.nodes.new("ShaderNodeMix")
    mx.data_type = "RGBA"
    mx.inputs["Factor"].default_value = grey
    mx.inputs["B"].default_value = tint
    wn.links.new(sk.outputs["Color"], mx.inputs["A"])
    wn.links.new(mx.outputs["Result"], wn.nodes["Background"].inputs["Color"])
    wn.nodes["Background"].inputs["Strength"].default_value = skys
    if energy > 0:
        e, a = math.radians(elev), math.radians(azim)
        d = Vector(sun_toward) if sun_toward else Vector((-math.sin(a) * math.cos(e), math.cos(a) * math.cos(e), math.sin(e)))
        bpy.ops.object.light_add(type="SUN", location=(0, 0, 10))
        s = bpy.context.active_object
        s.data.energy = energy
        s.data.color = scol
        s.data.angle = math.radians(3 if mood != "storm" else 20)
        s.rotation_euler = (-d.normalized()).to_track_quat("-Z", "Y").to_euler()
        if mood in ("dusk", "red", "gold"):
            prim("uv_sphere", tuple(d.normalized() * 300), mat("sun", "#fff0c0", 1.0, emit="#ffc070", strength=40), radius=12, segments=32, ring_count=16)
    if fill:
        bpy.ops.object.light_add(type="AREA", location=(6, -8, 8))
        f = bpy.context.active_object
        f.data.energy = 500
        f.data.size = 12
        f.data.color = (0.65, 0.72, 1.0)
        f.rotation_euler = (Vector((0, 8, 1)) - Vector((6, -8, 8))).to_track_quat("-Z", "Y").to_euler()
    return expo


def camera(name, lens=24, fstop=None):
    c = bpy.data.cameras.new(name)
    c.lens = lens
    c.sensor_fit = "VERTICAL"
    c.clip_start = 0.02
    c.clip_end = 3000
    if fstop:
        c.dof.use_dof = True
        c.dof.aperture_fstop = fstop
    return link(bpy.data.objects.new(name, c))


def keycam(o, fr, loc, target, lens=None, focus=None):
    """Camera key: position, look-at target, optional lens and focus distance. Keys ease (Bezier)."""
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    o.keyframe_insert("location", frame=fr)
    o.keyframe_insert("rotation_euler", frame=fr)
    if lens:
        o.data.lens = lens
        o.data.keyframe_insert("lens", frame=fr)
    if focus:
        o.data.dof.focus_distance = focus
        o.data.dof.keyframe_insert("focus_distance", frame=fr)


def _cam_at(cuts, fr):
    cur = cuts[0][1]
    for f0, c in cuts:
        if fr >= f0:
            cur = c
    return cur


def ink_lines(px=2.0, color="#1b1530", crease=140):
    """Freestyle outlines (ink style): silhouettes, borders, creases; px at 1080 wide, scaled to the render width."""
    sc = bpy.context.scene
    sc.render.use_freestyle = True
    sc.render.line_thickness_mode = "ABSOLUTE"
    vl = sc.view_layers[0]
    vl.use_freestyle = True
    fs = vl.freestyle_settings
    fs.crease_angle = math.radians(crease)
    ls = fs.linesets[0] if len(fs.linesets) else fs.linesets.new("ink")
    ls.select_by_visibility = True
    ls.select_by_edge_types = True
    ls.select_silhouette = ls.select_border = ls.select_crease = True
    if ls.linestyle is None:
        ls.linestyle = bpy.data.linestyles.new("ink")
    ls.linestyle.color = hexc(color)[:3]
    ls.linestyle.thickness = max(0.6, px * K.w / 1080)
    ls.linestyle.chaining = "PLAIN"


def finish(cuts, points, expo=0.1, look="AgX - Punchy", motion_blur=True, view="AgX"):
    """Bind cameras to cut markers, then either write anchors (--anchors) or render the frames (PNG).
    view="Standard" keeps flat palette colours true (ink style)."""
    sc = bpy.context.scene
    for f0, c in cuts:
        sc.timeline_markers.new("cut%d" % f0, frame=f0).camera = c
    sc.camera = cuts[0][1]
    if K.anchors:
        from bpy_extras.object_utils import world_to_camera_view

        out = {"w": 1080, "h": 1920, "frames": {}}
        for fr in range(K.f0, K.f1 + 1):
            sc.frame_set(fr)
            cam = _cam_at(cuts, fr)
            sc.camera = cam
            row = {"cam": cam.name, "pts": {}}
            for k, pw in points(fr).items():
                pw = Vector(pw)
                v = world_to_camera_view(sc, cam, pw)
                v2 = world_to_camera_view(sc, cam, pw + Vector((0, 0, 1.0)))
                if v.z <= 0.05:
                    continue
                row["pts"][k] = [round(v.x * 1080, 1), round((1 - v.y) * 1920, 1), round(abs(v2.y - v.y) * 1920, 1), round(v.z, 2)]
            out["frames"][str(fr)] = row
        os.makedirs(os.path.dirname(os.path.abspath(K.anchors)), exist_ok=True)
        with open(K.anchors, "w") as fh:
            json.dump(out, fh)
        print("ANCHORS", K.anchors)
        return
    r = sc.render
    r.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = K.samples
    sc.cycles.use_adaptive_sampling = True
    sc.cycles.max_bounces = 4
    sc.cycles.use_denoising = True
    sc.cycles.denoiser = "OPENIMAGEDENOISE"
    r.resolution_x = K.w
    r.resolution_y = int(K.w * 16 / 9)
    r.resolution_percentage = 100
    r.use_motion_blur = motion_blur
    r.motion_blur_shutter = 0.5
    try:
        sc.view_settings.view_transform = view
        sc.view_settings.look = look if view == "AgX" else "None"
    except Exception:
        sc.view_settings.view_transform = "Filmic"
    sc.view_settings.exposure = expo
    r.image_settings.file_format = "PNG"
    os.makedirs(K.out, exist_ok=True)
    r.filepath = os.path.join(os.path.abspath(K.out), "f")
    bpy.ops.render.render(animation=True)
    print("DONE", K.f0, K.f1)
