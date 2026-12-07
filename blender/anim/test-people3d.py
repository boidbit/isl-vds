# Test: 3D code-built people in the godi-ka-bachcha-bola world. Renders a few stills to --out.
#   blender -b -P blender/anim/test-people3d.py -- --out out/p3d --w 540 --samples 16
import math
import os
import runpy
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import kit  # noqa: E402

kit.finish = lambda *a, **k: None  # build the world only
os.environ.pop("GK_FRAMES", None)
W = runpy.run_path(os.path.join(HERE, "godi-ka-bachcha-bola.py"))

import bpy  # noqa: E402
from mathutils import Vector  # noqa: E402

from people3d import baby, horse, horse_walk, outline, person  # noqa: E402

K, MAA, horse_at = W["K"], W["MAA"], W["horse"]
LOOK_MAA = dict(skin="#c98e62", skin2="#a96d48", robe="#8a2a48", robe2="#8a2a48", head="hijab", headc="#2c3a96", belt="#d7a733", h=1.62, lid=0.42)
LOOK_RIDER = dict(skin="#c58658", robe="#d4a534", robe2="#5f2a86", head="turban", headc="#f3ecdc", headc2="#d7a733", beard="full", hair="#1c120c", belt="#d7a733")
LOOK_BABY = dict(skin="#e0a57a", skin2="#c98a62", hair="#6b4a30")

# mother on the step, facing the street (+X), head bent to the baby
maa = person("maa", LOOK_MAA, pose="sit", loc=MAA, heading=90)
maa.rot("spine", 8, 0, 0)
maa.rot("head", 16, 0, -12)
for sx, side in ((-1, "L"), (1, "R")):
    maa.rot("arm" + side, -28, 0, sx * -8)
    maa.rot("elbow" + side, -78, 0, sx * -52)
bb = baby("baby", maa.j["spine"], (0.0, -0.25, 0.15), (0, -16, 180), LOOK_BABY)
bb.rot("head", -30, 0, 180)

# rider on the horse
hz = horse("horse")
rider = person("rider", LOOK_RIDER, pose="ride")
rider.root.parent = hz.j["saddle"]
rider.rot("spine", -4, 0, 0)
for sx, side in ((-1, "L"), (1, "R")):
    rider.rot("arm" + side, -30, 0, sx * -10)
    rider.rot("elbow" + side, -55, 0, sx * 25)

Y0 = horse_at(W["S"]["s4"])[1]


def tick(sc, *_):
    fr = sc.frame_current
    p = horse_at(fr)
    if p is None:
        hz.root.location = (50, 50, -10)
        return
    hz.root.location = Vector(p)
    horse_walk(hz, Y0 - p[1])
    rider.rot("head", 3 * math.sin(fr * 0.05), 0, 10 * math.sin(fr * 0.03))


bpy.app.handlers.frame_change_pre.append(tick)
outline(px=1.4 * K.w / 1080 * 2)


def frame_at(y):
    best = None
    for fr in range(W["S"]["s4"], W["S"]["s6"]):
        p = horse_at(fr)
        if p and (best is None or abs(p[1] - y) < abs(horse_at(best)[1] - y)):
            best = fr
    return best


sc = bpy.context.scene
cam = kit.camera("testcam", 28)
sc.camera = cam
r = sc.render
r.engine = "CYCLES"
sc.cycles.samples = K.samples
sc.cycles.use_denoising = True
sc.cycles.max_bounces = 4
r.resolution_x, r.resolution_y = K.w, int(K.w * 16 / 9)
sc.view_settings.view_transform = "AgX"
sc.view_settings.look = "AgX - Punchy"
sc.view_settings.exposure = W["EXPO"] + 0.45
os.makedirs(K.out, exist_ok=True)

RX = W["RX"]
BH = lambda: bb.j["head"].matrix_world.translation.copy()
mx = MAA[0]
SHOTS = [
    ("horse-coming", frame_at(13.0), lambda p: ((RX - 1.5, p[1] - 5.2, 0.75), (RX, p[1], 1.45), 30)),
    ("horse-side", frame_at(8.0), lambda p: ((-1.9, p[1] - 2.6, 1.05), (RX, p[1] + 0.2, 1.3), 24)),
    ("maa-medium", 700, lambda p: ((mx + 2.5, 4.3, 1.2), (mx + 0.1, 6.0, 0.75), 34)),
    ("baby-close", 700, lambda p: (tuple(BH() + Vector((0.75, -0.6, 0.18))), tuple(BH() + Vector((0.05, 0.12, -0.04))), 40)),
]
only = os.environ.get("P3D_ONLY")
for name, fr, cf in SHOTS:
    if only and name not in only.split(","):
        continue
    sc.frame_set(fr)
    p = horse_at(fr) or (0, 0, 0)
    loc, tgt, lens = cf(p)
    cam.location = loc
    cam.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    cam.data.lens = lens
    r.filepath = os.path.join(os.path.abspath(K.out), name + ".png")
    bpy.ops.render.render(write_still=True)
    print("SHOT", name, fr)
