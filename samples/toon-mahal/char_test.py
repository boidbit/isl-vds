# Quick look at the toon character alone (studio light): frame 1 arms down, frame 2 hand on heart.
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Vector

from common import hexc
import looks
from toon import FLAT, RELAX, Toon

argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
out = argv[0] if argv else "/tmp/ct"
W = int(argv[1]) if len(argv) > 1 else 400
cam_mode = argv[2] if len(argv) > 2 else "med"

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
t = Toon("hero", looks.hero())
looks.pose_down(t, 1)
looks.pose_heart(t, 2)
for f in (1, 2):
    t.head_rot(0, 8 if f == 1 else 20, 0, f)
    t.eyes_look(0, 4, f)
    t.lid(-40, f)
    t.brow(0.0 if f == 1 else 0.012, 0, f)
    t.mouth_shape(0.0 if f == 1 else 0.7, 0.5, f)

w = bpy.data.worlds.new("w")
sc.world = w
w.use_nodes = True
w.node_tree.nodes["Background"].inputs["Color"].default_value = (0.25, 0.2, 0.18, 1)
w.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.6
for loc, e, c in [((-1.5, -2.0, 2.0), 250, (1, 0.9, 0.8)), ((1.6, 1.2, 1.8), 220, (1, 0.85, 0.6)), ((1.8, -1.5, 1.0), 80, (0.7, 0.8, 1))]:
    bpy.ops.object.light_add(type="AREA", location=loc)
    l = bpy.context.active_object
    l.data.energy = e
    l.data.size = 1.0
    l.data.color = c
    l.rotation_euler = (Vector((0, 0, 1.0)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
cd = bpy.data.cameras.new("c")
cd.sensor_fit = "VERTICAL"
cam = bpy.data.objects.new("c", cd)
sc.collection.objects.link(cam)
sc.camera = cam
pos = {"med": ((0.35, -1.9, 1.0), (0, 0, 0.95), 50), "face": ((0.15, -1.4, 1.2), (0, 0, 1.17), 50),
       "hand": ((0.1, -0.7, 0.85), (0.0, -0.1, 0.8), 50), "full": ((0.5, -3.2, 0.8), (0, 0, 0.7), 40),
       "side": ((-1.6, -1.0, 1.0), (0, 0, 0.9), 45)}[cam_mode]
cam.location = pos[0]
cam.rotation_euler = (Vector(pos[1]) - Vector(pos[0])).to_track_quat("-Z", "Y").to_euler()
cd.lens = pos[2]
r = sc.render
r.engine = "CYCLES"
sc.cycles.samples = 24
sc.cycles.use_denoising = True
r.resolution_x = W
r.resolution_y = int(W * 16 / 9)
sc.view_settings.view_transform = "AgX"
sc.view_settings.look = "AgX - Punchy"
for f in (1, 2):
    sc.frame_set(f)
    r.filepath = "%s_%s_%d.png" % (out, cam_mode, f)
    bpy.ops.render.render(write_still=True)
print("OK")
