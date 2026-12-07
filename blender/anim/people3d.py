# Real 3D cartoon people and a horse, built from code (owner, 2026-12-07: "python me characters bana").
# Every body part is a smooth mesh on a joint (empty), so a pose is a set of joint angles and a walk is maths:
#   from people3d import *
#   maa = person("maa", LOOK_MAA, pose="sit")        # joints in maa.j["head"], ["armL"], ...
#   h = horse("horse"); r = person("rider", LOOK_RIDER, pose="ride"); r.root.parent = h.j["saddle"]
#   def tick(fr): h.walk(dist)  ...                 # bpy.app.handlers.frame_change_pre
# Front of every character is local -Y. All objects go to the "people3d" collection (ink outline only on them).
import math

import bmesh
import bpy
from mathutils import Vector

from kit import hexc

R = math.radians
_MATS = {}


def col():
    c = bpy.data.collections.get("people3d")
    if not c:
        c = bpy.data.collections.new("people3d")
        bpy.context.scene.collection.children.link(c)
    return c


def m(color, rough=0.62, sheen=0.0, emit=0.0):
    key = (color, rough, sheen, emit)
    if key in _MATS:
        return _MATS[key]
    mt = bpy.data.materials.new("p3d" + color)
    mt.use_nodes = True
    b = mt.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = hexc(color)
    b.inputs["Roughness"].default_value = rough
    if sheen:
        b.inputs["Sheen Weight"].default_value = sheen
    if emit:
        b.inputs["Emission Color"].default_value = hexc(color)
        b.inputs["Emission Strength"].default_value = emit
    _MATS[key] = mt
    return mt


def empty(name, parent=None, loc=(0, 0, 0), rot=(0, 0, 0)):
    e = bpy.data.objects.new(name, None)
    e.empty_display_size = 0.05
    col().objects.link(e)
    e.parent = parent
    e.location = loc
    e.rotation_euler = tuple(R(a) for a in rot)
    return e


def _obj(name, bm, mat, parent, loc, rot, sub=1):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = True
    me.materials.append(mat)
    o = bpy.data.objects.new(name, me)
    col().objects.link(o)
    o.parent = parent
    o.location = loc
    o.rotation_euler = tuple(R(a) for a in rot)
    if sub:
        md = o.modifiers.new("sub", "SUBSURF")
        md.levels = 1
        md.render_levels = sub
    return o


def lathe(name, prof, mat, parent, loc=(0, 0, 0), rot=(0, 0, 0), sx=1.0, sy=1.0, segs=20, sub=1):
    """Surface of revolution around local Z. prof = [(radius, z), ...] bottom to top; radius 0 closes an end."""
    bm = bmesh.new()
    rings = []
    for r, z in prof:
        rings.append([bm.verts.new((max(r, 1e-4) * math.cos(2 * math.pi * i / segs) * sx, max(r, 1e-4) * math.sin(2 * math.pi * i / segs) * sy, z)) for i in range(segs)])
    for k in range(len(rings) - 1):
        for i in range(segs):
            j = (i + 1) % segs
            bm.faces.new((rings[k][i], rings[k][j], rings[k + 1][j], rings[k + 1][i]))
    for ring, r in ((rings[0], prof[0][0]), (rings[-1], prof[-1][0])):
        if r > 1e-3:
            bm.faces.new(ring)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=3e-4)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return _obj(name, bm, mat, parent, loc, rot, sub)


def ball(name, r, mat, parent, loc=(0, 0, 0), scale=(1, 1, 1), rot=(0, 0, 0), cut=None, sub=1):
    """Ellipsoid. cut(v) -> True deletes that vertex (openings: a face hole in a hijab)."""
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=14, radius=r)
    for v in bm.verts:
        v.co = Vector((v.co.x * scale[0], v.co.y * scale[1], v.co.z * scale[2]))
    if cut:
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if cut(v.co)], context="VERTS")
    return _obj(name, bm, mat, parent, loc, rot, sub)


def torus(name, R1, r2, mat, parent, loc=(0, 0, 0), scale=(1, 1, 1), rot=(0, 0, 0)):
    bm = bmesh.new()
    segs, rs = 28, 10
    rings = []
    for i in range(segs):
        a = 2 * math.pi * i / segs
        rings.append([bm.verts.new(((R1 + r2 * math.cos(2 * math.pi * k / rs)) * math.cos(a) * scale[0], (R1 + r2 * math.cos(2 * math.pi * k / rs)) * math.sin(a) * scale[1], r2 * math.sin(2 * math.pi * k / rs) * scale[2])) for k in range(rs)])
    for i in range(segs):
        for k in range(rs):
            a, b = rings[i], rings[(i + 1) % segs]
            bm.faces.new((a[k], b[k], b[(k + 1) % rs], a[(k + 1) % rs]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return _obj(name, bm, mat, parent, loc, rot, 1)


class Rig:
    def __init__(self, root):
        self.root = root
        self.j = {}

    def rot(self, joint, x=0.0, y=0.0, z=0.0):
        self.j[joint].rotation_euler = (R(x), R(y), R(z))


# ---------- people ----------
# look: skin, robe, robe2 (sleeves/top), belt, hair, head ("turban"|"kufi"|"hijab"), headc, headc2, beard (None|"full"|"short"), h (height m)
def face(rig, head, look, r, child=False):
    s = r / 0.16
    skin2 = look.get("skin2", "#a86a42")
    white, ink = m("#fbf6ec", 0.35), m("#2a1a12", 0.4)
    ew = 1.25 if child else 1.0
    for sx in (-1, 1):
        ball("eyeW", 0.05 * s * ew, white, head, (sx * 0.056 * s * ew, -0.138 * s, 0.018 * s), (0.85, 0.42, 1.08))
        ball("iris", 0.027 * s * ew, ink, head, (sx * 0.054 * s * ew, -0.152 * s, 0.014 * s), (1, 0.6, 1))
        ball("shine", 0.008 * s * ew, m("#ffffff", 0.2, emit=1.5), head, (sx * 0.046 * s * ew + 0.008 * s, -0.17 * s, 0.03 * s))
        lid = look.get("lid", 0.0)
        if lid:
            ER = 0.052 * s * ew
            lv = ER * 1.08 * (1 - 2 * lid)
            ball("lid", ER, m(look["skin"], 0.55), head, (sx * 0.056 * s * ew, -0.136 * s, 0.018 * s), (0.9, 0.48, 1.1), cut=lambda v, lv=lv: v.z < lv)
        rig.j["brow" + ("L" if sx < 0 else "R")] = b = empty("browJ", head, (sx * 0.058 * s, -0.142 * s, 0.088 * s))
        ball("brow", 0.034 * s, m(look.get("hair", "#2a1a12"), 0.8), b, (0, 0, 0), (1, 0.32, 0.26), (0, sx * -8, 0))
        ball("ear", 0.04 * s, m(look["skin"]), head, (sx * 0.155 * s, 0.0, 0.0), (0.45, 0.75, 1.1))
    ball("nose", 0.03 * s, m(skin2, 0.55), head, (0, -0.158 * s, -0.022 * s), (0.75, 0.8, 1.0))
    rig.j["mouth"] = mo = empty("mouthJ", head, (0, -0.148 * s, -0.078 * s))
    ball("mouth", 0.03 * s, m("#5a2218", 0.5), mo, (0, -0.006 * s, 0), (1.1, 0.35, 0.2))
    if not child:
        for sx in (-1, 1):
            ball("cheek", 0.03 * s, m("#d9826a", 0.7), head, (sx * 0.1 * s, -0.12 * s, -0.03 * s), (1, 0.4, 0.7))


def person(name, look, pose="stand", loc=(0, 0, 0), heading=0.0):
    h = look.get("h", 1.75)
    s = h / 1.75
    root = empty(name, None, loc, (0, 0, heading))
    rig = Rig(root)
    skin, robe, top = m(look["skin"], 0.55, sheen=0.2), m(look["robe"], 0.8, sheen=0.4), m(look.get("robe2", look["robe"]), 0.8, sheen=0.4)
    hips_z = {"stand": 0.92, "sit": 0.0, "ride": 0.0}[pose] * s
    hips = rig.j["hips"] = empty("hips", root, (0, 0, hips_z))
    # lower body
    if pose == "stand":
        lathe("robe", [(0.0, -0.9), (0.3, -0.9), (0.31, -0.84), (0.27, -0.5), (0.22, -0.15), (0.195, 0.06)], robe, hips, sx=1.0 * s, sy=0.82 * s, segs=24)
        for sx in (-1, 1):
            f = rig.j["foot" + ("L" if sx < 0 else "R")] = empty("footJ", hips, (sx * 0.09 * s, 0, -0.9 * s))
            ball("foot", 0.07 * s, m("#5b3a24", 0.7), f, (0, -0.06 * s, 0.03 * s), (0.75, 1.55, 0.55))
    else:
        spread = 22 if pose == "ride" else 6
        ball("lap", 0.2 * s, robe, hips, (0, 0.0, 0.04 * s), (1.1, 0.95, 0.55))
        for sx in (-1, 1):
            side = "L" if sx < 0 else "R"
            th = rig.j["thigh" + side] = empty("thighJ", hips, (sx * 0.11 * s, 0, 0.02 * s), (-80 if pose == "sit" else -65, 0, sx * -spread))
            lathe("thigh", [(0.0, -0.46), (0.1, -0.45), (0.105, -0.25), (0.12, 0.0), (0.0, 0.06)], robe, th, sx=s, sy=s)
            kn = rig.j["knee" + side] = empty("kneeJ", th, (0, 0, -0.44 * s), (80 if pose == "sit" else 75, 0, 0))
            ball("knee", 0.1 * s, robe, kn, (0, 0, 0))
            lathe("shin", [(0.0, -0.46), (0.14, -0.45), (0.11, -0.33), (0.085, -0.15), (0.09, 0.0), (0.0, 0.05)], robe, kn, sx=s, sy=s)
            ball("foot", 0.07 * s, m("#5b3a24", 0.7), kn, (0, -0.07 * s, -0.5 * s), (0.75, 1.55, 0.55))
    # torso
    sp = rig.j["spine"] = empty("spine", hips, (0, 0, 0.04 * s))
    lathe("torso", [(0.0, -0.02), (0.2, -0.02), (0.215, 0.14), (0.23, 0.3), (0.2, 0.4), (0.1, 0.46), (0.0, 0.47)], top, sp, sx=s, sy=0.74 * s)
    torus("belt", 0.205 * s, 0.026 * s, m(look.get("belt", "#6b4a2a"), 0.7), sp, (0, 0, 0.05 * s), (1, 0.76, 1))
    lathe("neck", [(0.055, 0.0), (0.05, 0.1)], skin, sp, (0, 0, 0.42 * s), sx=s, sy=s)
    hd = rig.j["head"] = empty("headJ", sp, (0, 0, 0.5 * s))
    r = 0.165 * s
    ball("head", r, skin, hd, (0, 0, r * 0.95), (1.0, 0.96, 1.08))
    fc = empty("faceC", hd, (0, 0, r * 0.95))
    face(rig, fc, look, r)
    hair = m(look.get("hair", "#2a1a12"), 0.85)
    if look.get("beard") == "full":
        ball("beard", r * 0.82, hair, fc, (0, -0.045 * s, -0.11 * s), (1.0, 0.78, 0.78), cut=lambda v: v.z > -0.05 * r)
        ball("moust", 0.045 * s, hair, fc, (0, -0.155 * s, -0.055 * s), (1.3, 0.4, 0.3))
    elif look.get("beard") == "short":
        ball("beard", r * 0.92, hair, fc, (0, -0.02 * s, -0.06 * s), (1.0, 0.84, 0.7), cut=lambda v: v.z > 0.1 * r)
    hc, hc2 = m(look.get("headc", "#f2ead8"), 0.85, sheen=0.3), m(look.get("headc2", look.get("headc", "#f2ead8")), 0.85, sheen=0.3)
    if look.get("head") == "turban":
        ball("cap", r * 1.02, hc2, fc, (0, 0.01 * s, 0.035 * s), (1.0, 1.0, 1.0), cut=lambda v: v.z < -0.05 * r)
        for k, (z, rr) in enumerate(((0.045, 0.158), (0.09, 0.15), (0.13, 0.125))):
            torus("wrap%d" % k, rr * s, 0.038 * s, hc, fc, (0, 0.005 * s, z * s), (1.02, 1.0, 1.0), (k * 6 - 6, 0, 0))
    elif look.get("head") == "kufi":
        ball("kufi", r * 1.03, hc, fc, (0, 0.01 * s, 0.05 * s), (1, 1, 0.9), cut=lambda v: v.z < 0.25 * r)
    elif look.get("head") == "hijab":
        R2 = r * 1.16
        ball("hijab", R2, hc, fc, (0, 0.012 * s, 0.01 * s), (1, 1, 1.06), cut=lambda v: v.y < -0.42 * R2 and -0.72 * R2 < v.z < 0.62 * R2 and abs(v.x) < 0.8 * R2)
        lathe("drape", [(0.24, -0.62), (0.235, -0.5), (0.19, -0.33), (0.14, -0.2), (0.12, -0.08)], hc, fc, sx=s * 1.05, sy=s * 0.82)
    # arms
    for sx in (-1, 1):
        side = "L" if sx < 0 else "R"
        sh = rig.j["arm" + side] = empty("shJ", sp, (sx * 0.215 * s, 0, 0.37 * s))
        lathe("upper", [(0.0, -0.3), (0.058, -0.29), (0.06, -0.05), (0.07, 0.02), (0.0, 0.07)], top, sh, sx=s, sy=s)
        el = rig.j["elbow" + side] = empty("elJ", sh, (0, 0, -0.29 * s))
        ball("elbowB", 0.058 * s, top, el, (0, 0, 0))
        lathe("sleeve", [(0.0, -0.26), (0.072, -0.255), (0.066, -0.12), (0.056, 0.0), (0.0, 0.04)], top, el, sx=s, sy=s)
        hand = rig.j["hand" + side] = empty("handJ", el, (0, 0, -0.27 * s))
        ball("wrist", 0.03 * s, skin, hand, (0, 0, 0.01 * s))
        ball("palm", 0.042 * s, skin, hand, (0, 0, -0.035 * s), (0.85, 0.45, 1.0))
        ball("fingers", 0.036 * s, skin, hand, (0, -0.006 * s, -0.08 * s), (0.85, 0.42, 0.9), (12, 0, 0))
        ball("thumb", 0.018 * s, skin, hand, (-sx * 0.035 * s, -0.02 * s, -0.035 * s), (0.8, 0.8, 1.6), (0, sx * 25, 0))
    rig.s = s
    rig.pose = pose
    return rig


def baby(name, parent, loc, rot, look):
    """Swaddled baby: bundle along local X, head at +X with a face on local -Y."""
    root = empty(name, parent, loc, rot)
    rig = Rig(root)
    cloth = m(look.get("cloth", "#f3ead6"), 0.9, sheen=0.5)
    lathe("bundle", [(0.0, -0.23), (0.07, -0.22), (0.105, -0.1), (0.11, 0.05), (0.1, 0.15), (0.0, 0.2)], cloth, root, (0, 0, 0), (0, 90, 0), sx=1.0, sy=0.85)
    for k in range(3):
        torus("fold%d" % k, 0.1, 0.008, m("#e2d6bc", 0.9), root, (-0.12 + k * 0.1, 0, 0), (1, 0.88, 1), (0, 90, 0))
    hd = rig.j["head"] = empty("bHead", root, (0.23, -0.01, 0.03))
    r = 0.085
    ball("bhead", r, m(look["skin"], 0.5, sheen=0.3), hd, (0, 0, 0), (1, 0.95, 1))
    ball("hood", r * 1.1, cloth, hd, (0.02, 0.02, 0.0), (1, 1, 1), cut=lambda v: v.y < -0.25 * r * 1.1)
    fc = empty("bFace", hd, (0, 0, 0))
    face(rig, fc, look, r, child=True)
    hn = rig.j["hand"] = empty("bHand", root, (0.12, -0.1, 0.06))
    ball("bhand", 0.026, m(look["skin"], 0.5), hn, (0, 0, 0), (1, 0.8, 0.9))
    return rig


# ---------- horse ----------
def horse(name, coat="#2b2321", mane="#120d0c", loc=(0, 0, 0), heading=0.0):
    root = empty(name, None, loc, (0, 0, heading))
    rig = Rig(root)
    c, hm = m(coat, 0.45, sheen=0.3), m(mane, 0.8)
    body = rig.j["body"] = empty("body", root, (0, 0, 1.15))
    lathe("barrel", [(0.0, -0.9), (0.24, -0.84), (0.37, -0.6), (0.39, -0.2), (0.36, 0.15), (0.38, 0.5), (0.3, 0.78), (0.0, 0.9)], c, body, (0, 0, 0), (90, 0, 0), sx=0.85, sy=1.08, segs=24)
    ball("rump", 0.33, c, body, (0, 0.5, 0.1), (0.95, 1.0, 0.9))
    ball("chest", 0.32, c, body, (0, -0.6, 0.02), (0.85, 0.9, 1.0))
    nk = rig.j["neck"] = empty("neckJ", body, (0, -0.66, 0.16), (48, 0, 0))
    lathe("neck", [(0.0, -0.15), (0.3, -0.08), (0.26, 0.2), (0.19, 0.45), (0.15, 0.58), (0.0, 0.66)], c, nk, sx=0.66, sy=1.0)
    box_m = hm
    lathe("mane", [(0.0, -0.02), (0.07, 0.04), (0.065, 0.5), (0.0, 0.68)], box_m, nk, (0, 0.17, 0), sx=0.5, sy=1.3)
    hd = rig.j["head"] = empty("headJ", nk, (0, 0, 0.58), (78, 0, 0))
    lathe("head", [(0.0, -0.1), (0.17, -0.04), (0.16, 0.15), (0.12, 0.38), (0.11, 0.52), (0.0, 0.6)], c, hd, sx=0.68, sy=1.0)
    ball("muzzle", 0.12, c, hd, (0, -0.01, 0.5), (0.82, 0.95, 0.8))
    for sx in (-1, 1):
        ball("eyeW", 0.026, m("#f4efe6", 0.3), hd, (sx * 0.1, 0.03, 0.08), (0.5, 1, 1))
        ball("eye", 0.021, m("#0c0808", 0.25), hd, (sx * 0.108, 0.032, 0.08), (0.5, 0.9, 0.9))
        ball("shine", 0.005, m("#ffffff", 0.2, emit=1.2), hd, (sx * 0.117, 0.02, 0.09))
        lathe("ear", [(0.03, 0.0), (0.035, 0.05), (0.0, 0.15)], c, hd, (sx * 0.07, 0.13, -0.03), (-30, sx * 14, 0), sx=0.8, sy=0.5)
        ball("nostril", 0.014, m("#0a0606", 0.5), hd, (sx * 0.05, -0.06, 0.56), (0.6, 0.6, 1))
    ball("forelock", 0.07, hm, hd, (0, 0.1, 0.06), (0.6, 0.5, 1.3))
    tl = rig.j["tail"] = empty("tailJ", body, (0, 0.82, 0.18), (35, 0, 0))
    lathe("tail", [(0.0, -0.75), (0.05, -0.7), (0.1, -0.4), (0.07, -0.1), (0.05, 0.0), (0.0, 0.04)], hm, tl, sx=0.7, sy=1.0)
    rig.legs = []
    for front, y in ((True, -0.52), (False, 0.55)):
        for sx in (-1, 1):
            side = ("F" if front else "H") + ("L" if sx < 0 else "R")
            hp = rig.j["leg" + side] = empty("legJ", body, (sx * 0.2, y, -0.06))
            prof = [(0.0, -0.56), (0.075, -0.54), (0.11, -0.3), (0.17, -0.05), (0.19, 0.1), (0.0, 0.22)] if front else [(0.0, -0.56), (0.08, -0.54), (0.14, -0.3), (0.22, -0.02), (0.24, 0.12), (0.0, 0.26)]
            lathe("upper", prof, c, hp, sx=0.78, sy=1.0)
            kn = rig.j["knee" + side] = empty("kneeJ", hp, (0, 0, -0.54))
            ball("kneecap", 0.072, c, kn, (0, 0, 0), (0.9, 1, 1.1))
            lathe("lower", [(0.0, -0.4), (0.055, -0.38), (0.045, -0.2), (0.06, 0.0), (0.0, 0.04)], c, kn, sx=0.9, sy=1.0)
            ball("fetlock", 0.06, c, kn, (0, 0.01, -0.36), (0.9, 1.1, 1))
            lathe("hoof", [(0.0, -0.5), (0.075, -0.5), (0.068, -0.41), (0.05, -0.38)], m("#1a1412", 0.5), kn)
            rig.legs.append((side, front))
    # saddle cloth and seat
    lathe("saddle", [(0.0, -0.05), (0.3, -0.04), (0.3, 0.02), (0.0, 0.03)], m("#6a2c8a", 0.6, sheen=0.5), body, (0, 0.02, 0.37), (0, 0, 0), sx=1.3, sy=1.0)
    torus("trim", 0.3, 0.014, m("#d7a733", 0.35, sheen=0.2), body, (0, 0.02, 0.35), (1.3, 1.0, 1))
    rig.j["saddle"] = empty("seat", body, (0, 0.02, 0.42))
    return rig


def horse_walk(rig, dist, stride=1.7):
    """Lateral-sequence walk from distance travelled (m): legs, body bob, head nod, tail sway."""
    p = dist / stride
    off = {"HL": 0.0, "FL": 0.25, "HR": 0.5, "FR": 0.75}
    for side, front in rig.legs:
        t = (p + off[side]) % 1.0
        if t < 0.62:
            a = -22 + 44 * (t / 0.62)
            k = 0.0
        else:
            u = (t - 0.62) / 0.38
            a = 22 - 44 * (0.5 - 0.5 * math.cos(math.pi * u))
            k = (62 if front else -48) * math.sin(math.pi * u)
        rig.rot("leg" + side, a, 0, 0)
        rig.rot("knee" + side, k, 0, 0)
    rig.j["body"].location.z = 1.15 + 0.025 * math.sin(4 * math.pi * p)
    rig.rot("body", 1.2 * math.sin(4 * math.pi * p), 0, 1.5 * math.sin(2 * math.pi * p))
    rig.rot("neck", 48 + 5 * math.sin(4 * math.pi * p + 1.0), 0, 0)
    rig.rot("tail", 35 + 4 * math.sin(2 * math.pi * p), 0, 9 * math.sin(2 * math.pi * p + 0.6))


def person_walk(rig, dist, stride=1.25):
    p = dist / stride
    s = rig.s
    for k, sx in enumerate((-1, 1)):
        ph = 2 * math.pi * p + k * math.pi
        f = rig.j["foot" + ("L" if sx < 0 else "R")]
        f.location.y = -0.22 * s * math.sin(ph)
        f.location.z = -0.9 * s + 0.07 * s * max(0.0, math.cos(ph))
        rig.rot("arm" + ("L" if sx < 0 else "R"), 18 * math.sin(ph + math.pi), 0, sx * -6)
        rig.rot("elbow" + ("L" if sx < 0 else "R"), -12 - 8 * max(0, math.sin(ph)), 0, 0)
    rig.j["hips"].location.z = 0.92 * s + 0.02 * s * abs(math.cos(2 * math.pi * p))
    rig.rot("spine", 3, 0, 4 * math.sin(2 * math.pi * p))


def outline(px=1.6, color="#24160e"):
    """Ink outline only on the 3D people (Freestyle, collection people3d), so they read as cartoon in the world."""
    sc = bpy.context.scene
    sc.render.use_freestyle = True
    sc.render.line_thickness_mode = "ABSOLUTE"
    vl = sc.view_layers[0]
    vl.use_freestyle = True
    fs = vl.freestyle_settings
    fs.crease_angle = R(120)
    ls = fs.linesets[0] if len(fs.linesets) else fs.linesets.new("people")
    ls.select_by_visibility = True
    ls.select_by_edge_types = True
    ls.select_silhouette = ls.select_border = True
    ls.select_crease = False
    ls.select_by_collection = True
    ls.collection = col()
    if ls.linestyle is None:
        ls.linestyle = bpy.data.linestyles.new("people")
    ls.linestyle.color = hexc(color)[:3]
    ls.linestyle.thickness = px
