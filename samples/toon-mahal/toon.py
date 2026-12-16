# Original round-faced toon people for the toon-mahal sample (big head, big glossy eyes, eyelids that blink, brows,
# mouth shapes, real hands: palm + 4 three-joint fingers + thumb, wrist, cuffs). Front of a character = local -Y.
# Arms are a two-bone IK solved in Python per frame; hands are posed with a palm normal + finger direction.
import math

import bmesh
import bpy
from mathutils import Matrix, Quaternion, Vector

from common import hexc, link, mat_simple, mat_img, new_obj

R = math.radians


def empty(name, parent=None, loc=(0, 0, 0)):
    e = bpy.data.objects.new(name, None)
    e.empty_display_size = 0.02
    link(e)
    e.parent = parent
    e.location = loc
    e.rotation_mode = "QUATERNION"
    return e


def _finish(name, bm, mat, parent, loc=(0, 0, 0), rot=None, sub=1, smooth=True):
    o = new_obj(name, bm, [mat] if mat else [], smooth=smooth, sub=sub)
    o.parent = parent
    o.location = loc
    if rot is not None:
        o.rotation_mode = "QUATERNION"
        o.rotation_quaternion = rot
    return o


def ball(name, r, mat, parent, loc=(0, 0, 0), scale=(1, 1, 1), rot=None, keep=None, segs=24, sub=1):
    """UV sphere; keep = lambda v -> bool keeps only matching verts (caps, half balls)."""
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=segs // 2 + 2, radius=r)
    for v in bm.verts:
        v.co = Vector((v.co.x * scale[0], v.co.y * scale[1], v.co.z * scale[2]))
    if keep:
        kill = [v for v in bm.verts if not keep(v.co)]
        bmesh.ops.delete(bm, geom=kill, context="VERTS")
    return _finish(name, bm, mat, parent, loc, rot, sub)


def sq(name, half, mat, parent, loc=(0, 0, 0), e1=0.45, e2=0.45, nu=16, nv=24, warp=None, rot=None, sub=1):
    """Superellipsoid (rounded box) with half sizes (x, y, z); warp(Vector)->Vector shapes it (taper, knuckles)."""
    bm = bmesh.new()
    sg = lambda w, e: math.copysign(abs(w) ** e, w)
    rows = []
    for i in range(1, nu):
        u = -math.pi / 2 + math.pi * i / nu
        row = []
        for j in range(nv):
            v = -math.pi + 2 * math.pi * j / nv
            p = Vector((half[0] * sg(math.cos(u), e1) * sg(math.cos(v), e2), half[1] * sg(math.cos(u), e1) * sg(math.sin(v), e2),
                        half[2] * sg(math.sin(u), e1)))
            row.append(bm.verts.new(warp(p) if warp else p))
        rows.append(row)
    for k in range(len(rows) - 1):
        for j in range(nv):
            jj = (j + 1) % nv
            bm.faces.new((rows[k][j], rows[k][jj], rows[k + 1][jj], rows[k + 1][j]))
    for row, z in ((rows[0], -half[2]), (rows[-1], half[2])):
        c = bm.verts.new(warp(Vector((0, 0, z))) if warp else (0, 0, z))
        for j in range(nv):
            bm.faces.new((row[j], row[(j + 1) % nv], c))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return _finish(name, bm, mat, parent, loc, rot, sub)


def lathe(name, prof, mat, parent, loc=(0, 0, 0), sx=1.0, sy=1.0, segs=32, wob=None, cut=None, cap_top=True, sub=1, rot=None):
    """Surface of revolution around local Z. prof = [(r, z)], bottom first. wob(theta, z) -> dr (cloth folds).
    cut = half-angle (deg) of an opening at the front (-Y), for open vests."""
    bm = bmesh.new()
    rings = []
    for r, z in prof:
        ring = []
        for i in range(segs):
            a = 2 * math.pi * i / segs
            rr = r + (wob(a, z) if wob else 0)
            ring.append(bm.verts.new((math.sin(a) * rr * sx, -math.cos(a) * rr * sy, z)))
        rings.append(ring)
    for k in range(len(rings) - 1):
        for i in range(segs):
            a0 = 2 * math.pi * (i + 0.5) / segs
            if cut is not None:
                d = math.degrees(min(a0, 2 * math.pi - a0))
                if d < cut:
                    continue
            j = (i + 1) % segs
            bm.faces.new((rings[k][i], rings[k][j], rings[k + 1][j], rings[k + 1][i]))
    if cap_top and cut is None:
        bm.faces.new(list(reversed(rings[-1])))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    loose = [v for v in bm.verts if not v.link_faces]
    bmesh.ops.delete(bm, geom=loose, context="VERTS")
    return _finish(name, bm, mat, parent, loc, rot, sub)


def frame_q(z_dir, y_hint):
    """Rotation whose local -Z points along z_dir and local +Y as close as possible to y_hint."""
    zd = -Vector(z_dir).normalized()
    y = Vector(y_hint) - Vector(y_hint).dot(zd) * zd
    if y.length < 1e-6:
        y = Vector((0, 0, 1)) - zd.z * zd
    y.normalize()
    x = y.cross(zd)
    m = Matrix((x, y, zd)).transposed()
    return m.to_quaternion()


# ---------------------------------------------------------------- hands
FINGERS = [  # name, y offset across the palm (index at the thumb side = -Y), segment lengths, radius
    ("index", -0.0235, (0.031, 0.021, 0.018), 0.0106),
    ("middle", -0.0078, (0.034, 0.023, 0.019), 0.0109),
    ("ring", 0.0078, (0.032, 0.021, 0.018), 0.0104),
    ("pinky", 0.0230, (0.025, 0.017, 0.015), 0.0093),
]


class Hand:
    """Hand root = wrist. Local frame: fingers along -Z, palm normal = (-s, 0, 0), thumb on the -Y side.
    s = +1 for the left hand (character's left = +X), -1 for the right hand."""

    def __init__(self, name, s, skin, nail, parent):
        self.s = s
        self.root = empty(name + "_wrist", parent)
        # palm: rounded box, narrower at the wrist, knuckle edge wider and slightly arched
        def palm_warp(p):
            t = min(max((-p.z + 0.04) / 0.08, 0), 1)  # 0 at the wrist end, 1 at the knuckles
            k = 0.86 + 0.14 * t
            return Vector((p.x * (1.0 - 0.15 * t) - s * 0.004 * t * t, p.y * k, p.z - 0.0035 * (p.y / 0.037) ** 2 * t))
        self.palm = sq(name + "_palm", (0.0135, 0.0375, 0.041), skin, self.root, loc=(0, -0.001, -0.046), e1=0.55, e2=0.62,
                       warp=palm_warp)
        # thenar (thumb ball) on the palm side, and the wrist
        sq(name + "_thenar", (0.011, 0.016, 0.024), skin, self.root, loc=(-s * 0.005, -0.021, -0.036), e1=0.7, e2=0.7,
           rot=Quaternion((1, 0, 0), R(-25)))
        sq(name + "_wristP", (0.0145, 0.025, 0.02), skin, self.root, loc=(0, 0, 0.002), e1=0.8, e2=0.6)
        self.f = {}
        for fn, y, lens, r in FINGERS:
            base = empty("%s_%s0" % (name, fn), self.root, (s * 0.001, y, -0.082 + (0.004 if fn in ("index", "pinky") else 0)))
            self.f[fn] = self._chain(name + "_" + fn, base, lens, r, skin, nail)
        # thumb: base at the palm edge near the wrist, pointing down-forward-inward
        tb = empty(name + "_thumb0", self.root, (-s * 0.004, -0.029, -0.028))
        self.thumb_dir = Vector((-s * 0.32, -0.42, -0.85)).normalized()
        tb.rotation_quaternion = frame_q(self.thumb_dir, (-s, 0, 0))
        self.thumb_base_q = tb.rotation_quaternion.copy()
        self.f["thumb"] = self._chain(name + "_thumb", tb, (0.026, 0.021, 0.018), 0.0124, skin, nail, nail_axis=Vector((0, -1, 0)))

    def _chain(self, name, base, lens, r, skin, nail, nail_axis=None):
        joints = [base]
        cur = base
        for i, ln in enumerate(lens):
            rr = r * (1 - 0.08 * i)
            last = i == len(lens) - 1
            zs = (ln / 2 + rr * (0.8 if last else 0.7)) / rr
            ball("%s_seg%d" % (name, i), rr, skin, cur, loc=(0, 0, -ln / 2), scale=(1.0, 0.93, zs), segs=14)
            if last:
                # nail on the back of the fingertip (back = +s X side, or +Y for the thumb)
                ax = nail_axis if nail_axis is not None else Vector((self.s, 0, 0))
                ball(name + "_nail", rr * 0.62, nail, cur, loc=tuple(ax * rr * 0.72 + Vector((0, 0, -ln * 0.62))),
                     scale=(0.45 if nail_axis is None else 1, 1 if nail_axis is None else 0.45, 1.25), segs=12, sub=0)
            if not last:
                nxt = empty("%s_j%d" % (name, i + 1), cur, (0, 0, -ln))
                joints.append(nxt)
                cur = nxt
        return joints

    def pose(self, curls, spread=1.0, thumb=(20, 15, 10), thumb_in=0.0):
        """curls: {finger: (deg, deg, deg)} bend toward the palm; thumb: bends toward the palm/fingers."""
        s = self.s
        for fn, y, _l, _r in FINGERS:
            c = curls.get(fn, (10, 12, 8))
            js = self.f[fn]
            sp = {"index": -4, "middle": -1, "ring": 2, "pinky": 6}[fn] * spread
            js[0].rotation_quaternion = Quaternion((1, 0, 0), R(sp)) @ Quaternion((0, 1, 0), s * R(c[0]))
            for k in (1, 2):
                js[k].rotation_quaternion = Quaternion((0, 1, 0), s * R(c[k]))
        js = self.f["thumb"]
        # in thumb-local space: bend toward local +Y side? local +Y was aimed at the palm normal (-s,0,0)
        js[0].rotation_quaternion = self.thumb_base_q @ Quaternion((1, 0, 0), -R(thumb[0])) @ Quaternion((0, 1, 0), s * R(thumb_in))
        js[1].rotation_quaternion = Quaternion((1, 0, 0), -R(thumb[1]))
        js[2].rotation_quaternion = Quaternion((1, 0, 0), -R(thumb[2]))

    def key(self, fr):
        for js in self.f.values():
            for j in js:
                j.keyframe_insert("rotation_quaternion", frame=fr)


RELAX = {"index": (20, 28, 16), "middle": (25, 32, 20), "ring": (30, 35, 22), "pinky": (36, 38, 24)}
FLAT = {"index": (4, 6, 4), "middle": (5, 7, 4), "ring": (6, 8, 5), "pinky": (8, 10, 6)}


# ---------------------------------------------------------------- people
class Toon:
    def __init__(self, name, look, loc=(0, 0, 0), heading=0.0):
        self.name = name
        self.look = look
        sc = look.get("scale", 1.0)
        self.root = empty(name, None, loc)
        self.root.rotation_quaternion = Quaternion((0, 0, 1), heading)
        self.root.scale = (sc, sc, sc)
        sk = look["skin"]
        self.skin = mat_simple(name + "_skin", sk, rough=0.48, sss=0.22, sss_rad=(1.0, 0.4, 0.25), coat=0.08)
        self.nail = mat_simple(name + "_nail", look.get("nailc", "#e9b89e"), rough=0.25, coat=0.4)
        kurta = look["kurta"]
        self.body(kurta)
        self.head()
        self.arms(kurta)

    # -------- body
    def body(self, kurta):
        L, n, r = self.look, self.name, self.root
        fold = lambda a, z: (0.007 * math.sin(9 * a + 1.3) + 0.004 * math.sin(17 * a)) * max(0.0, (0.62 - z) / 0.36)
        lathe(n + "_kurta", [(0.212, 0.26), (0.205, 0.30), (0.19, 0.42), (0.176, 0.56), (0.172, 0.67), (0.182, 0.79), (0.176, 0.875),
                             (0.13, 0.935), (0.058, 0.962)], kurta, r, sx=1.0, sy=0.78, wob=fold, sub=2)
        if L.get("vest"):
            v = lathe(n + "_vest", [(0.186, 0.53), (0.18, 0.64), (0.189, 0.78), (0.181, 0.882), (0.133, 0.942)], L["vest"], r,
                      sx=1.0, sy=0.79, cut=21, sub=1)
            sm = v.modifiers.new("thick", "SOLIDIFY")
            sm.thickness = 0.008
            v.modifiers.move(len(v.modifiers) - 1, 0)
            # gold trim along the opening + hem
            for sgn in (-1, 1):
                a = math.radians(21)
                pts = [(sgn * math.sin(a) * 0.19 * 1.0, -math.cos(a) * 0.19 * 0.79, z) for z in (0.535, 0.65, 0.78, 0.88)]
                tube(n + "_trim%d" % sgn, pts + [(sgn * 0.06, -0.09, 0.95)], 0.006, L["trim"], r)
        # pyjama legs + shoes
        for sgn in (-1, 1):
            lathe(n + "_leg%d" % sgn, [(0.05, 0.055), (0.052, 0.12), (0.058, 0.22), (0.064, 0.32)], L["pyjama"], r,
                  loc=(sgn * 0.078, 0, 0), sx=1, sy=1, segs=16, wob=lambda a, z: 0.003 * math.sin(7 * a + z * 40))
            sh = ball(n + "_shoe%d" % sgn, 0.05, L["shoe"], r, loc=(sgn * 0.082, -0.03, 0.028), scale=(0.85, 1.55, 0.55), segs=20)
            ball(n + "_toe%d" % sgn, 0.018, L["shoe"], r, loc=(sgn * 0.082, -0.112, 0.04), scale=(0.8, 1.6, 0.7), segs=12)
        # neck
        lathe(n + "_neck", [(0.047, 0.90), (0.045, 0.98), (0.05, 1.03)], self.skin, r, segs=20)
        # collar band
        lathe(n + "_collar", [(0.056, 0.93), (0.057, 0.972)], L.get("collar", kurta), r, segs=24, cap_top=False, sy=0.95)

    # -------- head + face
    def head(self):
        L, n = self.look, self.name
        self.neck = empty(n + "_neckJ", self.root, (0, 0, 0.995))
        hd = empty(n + "_head", self.neck, (0, 0, 0.175))
        self.head_e = hd
        R0 = 0.19
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=40, v_segments=28, radius=R0)
        for v in bm.verts:
            x, y, z = v.co
            cheek = 1 + 0.09 * math.exp(-(((z + 0.065) / 0.07) ** 2))
            jaw = 1 + (0.04 * math.exp(-(((z + 0.13) / 0.05) ** 2)) if y < 0 else 0)
            v.co = Vector((x * 1.0 * cheek, y * 0.94 * jaw, z * 1.02))
        head_mat = self.face_mat()
        o = new_obj(n + "_skull", bm, [head_mat], sub=1)
        o.parent = hd
        # ears
        for sgn in (-1, 1):
            ball(n + "_ear%d" % sgn, 0.05, self.skin, hd, loc=(sgn * 0.186, 0.012, -0.01), scale=(0.42, 0.75, 1.05), segs=16)
            ball(n + "_earin%d" % sgn, 0.03, mat_simple(n + "_earin", L["skin"], rough=0.6, dark=0.7), hd,
                 loc=(sgn * 0.2, 0.0, -0.012), scale=(0.25, 0.6, 1.0), segs=12)
        # nose
        ball(n + "_nose", 0.034, self.skin, hd, loc=(0, -0.183, -0.03), scale=(0.95, 0.75, 0.82), segs=18)
        # eyes
        self.eyes, self.lids, self.lowlids, self.brows = [], [], [], []
        eyem = eye_mat(n + "_eye", L.get("iris", "#7a4a1f"))
        lidm = lid_mat(n + "_lid", L["skin"])
        for sgn in (-1, 1):
            c = Vector((sgn * 0.071, -0.123, 0.03))
            pivot = empty(n + "_eyeP%d" % sgn, hd, tuple(c))
            ball(n + "_eye%d" % sgn, 0.058, eyem, pivot, scale=(1, 1, 1.06), segs=48, sub=0)
            self.eyes.append(pivot)
            up = empty(n + "_lidP%d" % sgn, hd, tuple(c))
            ball(n + "_lid%d" % sgn, 0.0612, lidm, up, scale=(1.02, 1, 1.07), keep=lambda v: v.z >= -0.0005, segs=48, sub=0)
            self.lids.append(up)
            lo = empty(n + "_lowP%d" % sgn, hd, tuple(c))
            ball(n + "_low%d" % sgn, 0.0606, self.skin, lo, scale=(1.02, 1, 1.07), keep=lambda v: v.z <= 0.0005, segs=48, sub=0)
            lo.rotation_quaternion = Quaternion((1, 0, 0), R(34))
            self.lowlids.append(lo)
            bp = empty(n + "_browP%d" % sgn, hd, (sgn * 0.074, -0.146, 0.1))
            tube(n + "_brow%d" % sgn, [(-0.034, 0.008, -0.01), (-0.012, 0.0, 0.004), (0.012, 0.0, 0.005), (0.036, 0.012, -0.007)],
                 0.0075, mat_simple(n + "_browm", L.get("hairc", "#1a1110"), rough=0.7), bp)
            self.brows.append(bp)
        # mouth: closed smile line + open D-mouth (dark inside, teeth, tongue)
        self.mouth = empty(n + "_mouth", hd, (0, -0.158, -0.098))
        dark = mat_simple(n + "_mouthin", "#4a1418", rough=0.6)
        ball(n + "_mouthD", 0.04, dark, self.mouth, scale=(1.0, 0.45, 0.8), keep=lambda v: v.z <= 0.0005, segs=24)
        ball(n + "_teeth", 0.03, mat_simple(n + "_teethm", "#f4efe6", rough=0.3), self.mouth, loc=(0, 0.004, -0.004),
             scale=(1.05, 0.42, 0.22), segs=16)
        ball(n + "_tongue", 0.024, mat_simple(n + "_tonguem", "#c4505a", rough=0.5), self.mouth, loc=(0, 0.006, -0.024),
             scale=(1.0, 0.5, 0.4), segs=16)
        self.smile = tube(n + "_smile", [(-0.036, -0.163, -0.086), (-0.018, -0.172, -0.097), (0, -0.174, -0.1), (0.018, -0.172, -0.097),
                                         (0.036, -0.163, -0.086)], 0.0032, mat_simple(n + "_lipline", L["skin"], rough=0.6, dark=0.45), hd)
        self.smile.rotation_mode = "QUATERNION"
        # hair + headwear
        hair = mat_simple(n + "_hair", L.get("hairc", "#1a1110"), rough=0.45, coat=0.3)
        if L.get("hat") == "topi":
            for sgn in (-1, 1):
                ball(n + "_side%d" % sgn, 0.05, hair, hd, loc=(sgn * 0.165, 0.03, 0.06), scale=(0.5, 0.9, 1.1), segs=16)
            ball(n + "_back", 0.16, hair, hd, loc=(0, 0.05, 0.05), scale=(1.12, 0.95, 0.85), keep=lambda v: v.y > -0.02, segs=28)
            cap = lathe(n + "_topi", [(0.183, 0.0), (0.185, 0.035), (0.182, 0.075), (0.16, 0.098), (0.09, 0.112), (0.0, 0.116)],
                        L["capm"], hd, loc=(0, 0.012, 0.098), sx=1.0, sy=0.96, segs=40, sub=1,
                        rot=Quaternion((1, 0, 0), R(-9)))
            lathe(n + "_topiband", [(0.188, 0.0), (0.189, 0.022)], L["trim"], cap, segs=40, cap_top=False)
        elif L.get("hat") == "pagdi":
            ball(n + "_back", 0.165, hair, hd, loc=(0, 0.03, 0.02), scale=(1.1, 0.98, 0.9), keep=lambda v: v.y > 0.0, segs=24)
            pg = lathe(n + "_pagdi", [(0.19, 0.0), (0.2, 0.05), (0.198, 0.1), (0.17, 0.14), (0.08, 0.165), (0.0, 0.168)],
                       L["capm"], hd, loc=(0, 0.01, 0.075), segs=40, rot=Quaternion((1, 0, 0), R(-6)),
                       wob=lambda a, z: 0.006 * math.sin(14 * a + z * 70) * (1 if z < 0.14 else 0))
            lathe(n + "_pagdiband", [(0.202, 0.03), (0.203, 0.05)], L["trim"], pg, segs=40, cap_top=False)
        if L.get("beard"):
            bmat = mat_simple(n + "_beard", L["beard"], rough=0.7)
            ball(n + "_beard", 0.15, bmat, hd, loc=(0, -0.05, -0.09), scale=(1.0, 0.85, 0.9), keep=lambda v: v.z < -0.02 and v.y < 0.06, segs=28)
            for sgn in (-1, 1):
                ball(n + "_mus%d" % sgn, 0.02, bmat, hd, loc=(sgn * 0.026, -0.172, -0.072), scale=(1.6, 0.7, 0.6), segs=12,
                     rot=Quaternion((0, 1, 0), sgn * R(18)))

    def face_mat(self):
        """Skin with soft cheek blush (object coords)."""
        L = self.look
        m = bpy.data.materials.new(self.name + "_face")
        m.use_nodes = True
        nt = m.node_tree
        b = nt.nodes["Principled BSDF"]
        setp(b, rough=0.48, sss=0.22, sss_rad=(1.0, 0.4, 0.25), coat=0.08)
        tc = nt.nodes.new("ShaderNodeTexCoord")
        acc = None
        for sgn in (-1, 1):
            vm = nt.nodes.new("ShaderNodeVectorMath")
            vm.operation = "DISTANCE"
            vm.inputs[1].default_value = (sgn * 0.11, -0.14, -0.06)
            nt.links.new(tc.outputs["Object"], vm.inputs[0])
            acc = vm if acc is None else _mn(nt, "MINIMUM", acc.outputs["Value"], vm.outputs["Value"])
        ramp = nt.nodes.new("ShaderNodeValToRGB")
        ramp.color_ramp.elements[0].position = 0.0
        ramp.color_ramp.elements[0].color = hexc(L.get("blush", "#d8735f"))
        ramp.color_ramp.elements[1].position = 0.06
        ramp.color_ramp.elements[1].color = hexc(L["skin"])
        nt.links.new(acc.outputs["Value"], ramp.inputs["Fac"])
        nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
        return m

    # -------- arms
    def arms(self, kurta):
        n, r = self.name, self.root
        self.L1, self.L2 = 0.235, 0.205
        self.shoulder = {}
        self.upper, self.fore, self.hand = {}, {}, {}
        cuff = self.look.get("trimc", kurta)
        for s in (1, -1):
            S = Vector((s * 0.172, 0.0, 0.868))
            self.shoulder[s] = S
            ball(n + "_shoulder%d" % s, 0.06, kurta, r, loc=tuple(S + Vector((0, 0, -0.01))), scale=(1, 0.95, 1), segs=18)
            up = empty(n + "_up%d" % s, r)
            lathe(n + "_upS%d" % s, [(0.054, -self.L1 - 0.01), (0.056, -0.12), (0.058, 0.0), (0.05, 0.03)], kurta, up, segs=20,
                  wob=lambda a, z: 0.003 * math.sin(6 * a + z * 50))
            self.upper[s] = up
            fo = empty(n + "_fo%d" % s, r)
            lathe(n + "_foS%d" % s, [(0.048, 0.02), (0.05, -0.06), (0.046, -0.15), (0.045, -self.L2 + 0.018)], kurta, fo, segs=20, cap_top=False,
                  wob=lambda a, z: 0.004 * math.sin(5 * a - z * 60))
            lathe(n + "_cuff%d" % s, [(0.049, -self.L2 + 0.004), (0.048, -self.L2 + 0.03)], cuff, fo, segs=20, cap_top=False)
            ball(n + "_forearm%d" % s, 0.026, self.skin, fo, loc=(0, 0, -self.L2 + 0.01), scale=(0.9, 1.0, 1.6), segs=14)
            self.fore[s] = fo
            self.hand[s] = Hand(n + "_hand%d" % s, s, self.skin, self.nail, r)
            self.hand[s].root.rotation_mode = "QUATERNION"

    def arm_pose(self, s, wrist, pole, fingers_dir, palm_n):
        """Two-bone IK in root space; hand frame from finger direction + palm normal."""
        S = self.shoulder[s]
        W = Vector(wrist)
        d = W - S
        dist = min(d.length, self.L1 + self.L2 - 1e-4)
        dn = d.normalized()
        a = (self.L1 ** 2 - self.L2 ** 2 + dist ** 2) / (2 * dist)
        h = math.sqrt(max(self.L1 ** 2 - a * a, 0))
        p = Vector(pole) - Vector(pole).dot(dn) * dn
        p.normalize()
        E = S + dn * a + p * h
        W = S + dn * dist
        self.upper[s].location = S
        self.upper[s].rotation_quaternion = frame_q(E - S, -p)
        self.fore[s].location = E
        self.fore[s].rotation_quaternion = frame_q(W - E, -p)
        f = Vector(fingers_dir).normalized()
        nrm = Vector(palm_n) - Vector(palm_n).dot(f) * f
        nrm.normalize()
        X = -s * nrm
        Z = -f
        Y = Z.cross(X)
        hm = Matrix((X, Y, Z)).transposed().to_quaternion()
        hr = self.hand[s].root
        hr.location = W
        hr.rotation_quaternion = hm

    def key_arm(self, s, fr):
        for o in (self.upper[s], self.fore[s], self.hand[s].root):
            o.keyframe_insert("location", frame=fr)
            o.keyframe_insert("rotation_quaternion", frame=fr)

    # -------- face controls
    def eyes_look(self, yaw, pitch, fr):
        q = Quaternion((0, 0, 1), R(yaw)) @ Quaternion((1, 0, 0), R(pitch))
        for e in self.eyes:
            e.rotation_quaternion = q
            e.keyframe_insert("rotation_quaternion", frame=fr)

    def lid(self, open_deg, fr):
        """open_deg ~ -38 wide open, 0 half, +88 closed."""
        for e in self.lids:
            e.rotation_quaternion = Quaternion((1, 0, 0), R(open_deg))
            e.keyframe_insert("rotation_quaternion", frame=fr)

    def brow(self, up, tilt, fr):
        for i, e in enumerate(self.brows):
            sgn = (-1, 1)[i]
            e.location = (sgn * 0.074, -0.146 + up * 0.2, 0.1 + up)
            e.rotation_quaternion = Quaternion((0, 1, 0), sgn * R(tilt))
            e.keyframe_insert("location", frame=fr)
            e.keyframe_insert("rotation_quaternion", frame=fr)

    def mouth_shape(self, open_, wide, fr):
        """open_ 0 = closed smile line; >0 opens the D mouth."""
        o = max(open_, 0.001)
        self.mouth.scale = (0.55 + 0.6 * wide, 1, o) if open_ >= 0.05 else (0.001, 0.001, 0.001)
        self.mouth.keyframe_insert("scale", frame=fr)
        k = 1.0 if open_ < 0.05 else 0.001
        self.smile.scale = (0.8 + 0.4 * wide, 1, 1) if k > 0.5 else (0.001, 0.001, 0.001)
        self.smile.keyframe_insert("scale", frame=fr)

    def head_rot(self, yaw, pitch, roll, fr):
        q = Quaternion((0, 0, 1), R(yaw)) @ Quaternion((1, 0, 0), R(pitch)) @ Quaternion((0, 1, 0), R(roll))
        self.neck.rotation_quaternion = q
        self.neck.keyframe_insert("rotation_quaternion", frame=fr)


def _mn(nt, op, a, b):
    m = nt.nodes.new("ShaderNodeMath")
    m.operation = op
    nt.links.new(a, m.inputs[0])
    nt.links.new(b, m.inputs[1])

    class W:
        outputs = {"Value": m.outputs[0]}

    return W


def setp(b, rough=0.5, sss=0.0, sss_rad=None, coat=0.0, metal=0.0, sheen=0.0):
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if sss:
        b.inputs["Subsurface Weight"].default_value = sss
        b.inputs["Subsurface Scale"].default_value = 0.03
        if sss_rad:
            b.inputs["Subsurface Radius"].default_value = sss_rad
    if coat:
        b.inputs["Coat Weight"].default_value = coat
        b.inputs["Coat Roughness"].default_value = 0.2
    if sheen:
        b.inputs["Sheen Weight"].default_value = sheen


def eye_mat(name, iris):
    """Sclera / iris / pupil by angle from local -Y, with a glossy coat for catchlights."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    b.inputs["Roughness"].default_value = 0.3
    b.inputs["Coat Weight"].default_value = 1.0
    b.inputs["Coat Roughness"].default_value = 0.02
    tc = nt.nodes.new("ShaderNodeTexCoord")
    nrm = nt.nodes.new("ShaderNodeVectorMath")
    nrm.operation = "NORMALIZE"
    nt.links.new(tc.outputs["Object"], nrm.inputs[0])
    dot = nt.nodes.new("ShaderNodeVectorMath")
    dot.operation = "DOT_PRODUCT"
    dot.inputs[1].default_value = (0, -1, 0)
    nt.links.new(nrm.outputs[0], dot.inputs[0])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    cr = ramp.color_ramp
    cr.interpolation = "EASE"
    stops = [(0.0, "#f2ece4"), (0.80, "#efe7dc"), (0.845, "#2b1a10"), (0.86, hx_dark(iris, 0.8)), (0.93, iris), (0.955, hx_light(iris)),
             (0.962, "#0b0706"), (1.0, "#050404")]
    cr.elements[0].position, cr.elements[0].color = stops[0][0], hexc(stops[0][1])
    cr.elements[1].position, cr.elements[1].color = stops[-1][0], hexc(stops[-1][1])
    for p, c in stops[1:-1]:
        e = cr.elements.new(p)
        e.color = hexc(c)
    nt.links.new(dot.outputs["Value"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
    return m


def hx_dark(h, k):
    h = h.lstrip("#")
    c = [int(int(h[i : i + 2], 16) * k) for i in (0, 2, 4)]
    return "#%02x%02x%02x" % tuple(c)


def hx_light(h):
    h = h.lstrip("#")
    c = [min(255, int(int(h[i : i + 2], 16) * 1.5 + 30)) for i in (0, 2, 4)]
    return "#%02x%02x%02x" % tuple(c)


def lid_mat(name, skin):
    """Eyelid skin with a dark lash line along the rim (local z ~ 0)."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    setp(b, rough=0.5, sss=0.15, sss_rad=(1.0, 0.4, 0.25))
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Object"], sep.inputs[0])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.006
    ramp.color_ramp.elements[0].color = hexc("#1a0f0c")
    ramp.color_ramp.elements[1].position = 0.012
    ramp.color_ramp.elements[1].color = hexc(skin)
    nt.links.new(sep.outputs["Z"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
    return m


def tube(name, pts, r, mat, parent):
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = r
    cu.bevel_resolution = 4
    cu.use_fill_caps = True
    sp = cu.splines.new("NURBS")
    sp.points.add(len(pts) - 1)
    for p, c in zip(sp.points, pts):
        p.co = (c[0], c[1], c[2], 1)
    sp.use_endpoint_u = True
    sp.order_u = 3
    o = bpy.data.objects.new(name, cu)
    o.data.materials.append(mat)
    link(o)
    o.parent = parent
    return o
