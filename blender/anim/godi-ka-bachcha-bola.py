# Godi Ka Bachcha Bola (Blender world + 2D people, owner 2026-12-07): a sunlit street of a Bani Israel town in the
# morning, built once as a real 3D world: limestone and mud-brick houses with blue doors, cloth awnings, a fruit stall,
# a well, palms over the roofs and an arched town gate at the far end. The people (mother + baby, the rider on his
# horse, the servant girl and the crowd, bystanders) are 2D puppets drawn in Remotion on the anchors this script writes.
# One camera; shots join by 0.5 s dissolves in Remotion (shots.json), scenes by soft dips. Nominal timeline = the Urdu
# voice (scripts/clock-py.py), see S / W below.
# Metres: x across the street (+x = right as seen from the start of the street), y along it (gate at y = 48), z up.
#   blender -b -P blender/anim/godi-ka-bachcha-bola.py -- --out /tmp/gk --w 270 --samples 8 --frames 1-60
# Islamic rules: only ordinary people of the story; the Prophet ﷺ, who told it, is never depicted in any form.
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *  # noqa: E402,F403

from godi_ka_bachcha_bola_clock import FRAMES as CLOCK_FRAMES, S, W  # noqa: E402  (python3 scripts/clock-py.py godi-ka-bachcha-bola)

FRAMES = 4050  # nominal frames (blender-anim.yml reads this line; must equal the clock's FRAMES)
assert FRAMES == CLOCK_FRAMES, "update FRAMES to %d" % CLOCK_FRAMES
K = start(fps=30, frames=(1, FRAMES), seed=23)
sc = bpy.context.scene
HW = 2.6  # half width of the street
GATE = 48.0

M = {
    "street": mat("street", "#d9c196", 0.95, noise=0.35, c2="#bfa070", scale=3.0),
    "lime": mat("lime", "#ead8b2", 0.9, noise=0.25, c2="#d6bd8e", scale=2.5),
    "mud": mat("mud", "#c99263", 0.95, noise=0.3, c2="#ad7448", scale=3.5),
    "white": mat("white", "#f1e8d6", 0.9, noise=0.15, c2="#e0d2b6", scale=2.0),
    "ochre": mat("ochre", "#ddb06a", 0.9, noise=0.25, c2="#c4924c", scale=3.0),
    "stone": mat("stone", "#cbb48c", 0.9, noise=0.4, c2="#a8916a", scale=5.0),
    "dark": mat("dark", "#2a1d16", 1.0),
    "door": mat("door", "#3d6f8e", 0.7, noise=0.2, c2="#2f5a75", scale=8.0),
    "doorG": mat("doorG", "#5d7f4a", 0.7, noise=0.2, c2="#4a6a3a", scale=8.0),
    "wood": mat("wood", "#6e4a2e", 0.8, noise=0.3, c2="#563820", scale=12.0),
    "woodL": mat("woodL", "#9a6e44", 0.8, noise=0.3, c2="#7e5634", scale=12.0),
    "indigo": mat("indigo", "#34449a", 0.85),
    "saffron": mat("saffron", "#e7a53e", 0.85),
    "terra": mat("terra", "#b9573b", 0.85),
    "cream": mat("cream", "#efe2c4", 0.85),
    "clay": mat("clay", "#b8673f", 0.7, noise=0.2, c2="#9a5232", scale=10.0),
    "palm": mat("palm", "#567f3c", 0.7),
    "palmD": mat("palmD", "#3f6230", 0.7),
    "trunk": mat("trunk", "#7a5a3c", 0.9, noise=0.5, c2="#5e4430", scale=20.0),
    "fruit": mat("fruit", "#e0822e", 0.5),
    "fruitR": mat("fruitR", "#b0302a", 0.5),
    "grape": mat("grape", "#5a2e5e", 0.5),
    "hill": mat("hill", "#c8a87c", 1.0, noise=0.3, c2="#b08e64", scale=1.5),
    "rope": mat("rope", "#8a7050", 0.9),
    "dust": mat("dust", "#e8d2a8", 1.0),
}

# ---------------------------------------------------------------- ground, street edges
ground(M["street"], size=400)
for side in (-1, 1):  # a kerb of worn stones along each side
    box((side * (HW - 0.12), 18, 0.06), (0.24, 70, 0.12), M["stone"], bevel=0.02)
# a shallow gutter in the middle
box((0, 18, 0.005), (0.3, 70, 0.01), M["stone"], bevel=0.0)

# ---------------------------------------------------------------- houses
def arch_door(x, y, z0, w, h, sgn, m=None):
    """A dark arched opening on a facade facing the street (sgn = +1 facade at -x side facing +x)."""
    box((x, y, z0 + h / 2), (0.08, w, h), m or M["dark"], bevel=0.0)
    cyl((x, y, z0 + h), w / 2, 0.08, m or M["dark"], verts=20, rot=(0, math.pi / 2, 0))


def house(side, y0, y1, h, m, seed, door=True):
    random.seed(seed)
    face = side * HW
    depth = 6.0
    x = side * (HW + depth / 2)
    box((x, (y0 + y1) / 2, h / 2), (depth, abs(y1 - y0), h), m, bevel=0.04)
    box((x, (y0 + y1) / 2, h + 0.18), (depth + 0.1, abs(y1 - y0) + 0.1, 0.36), m, bevel=0.03)  # parapet band
    sgn = -side
    fx = face + sgn * 0.0
    L = abs(y1 - y0)
    if door:  # a blue or green arched door with a stone frame
        yd = min(y0, y1) + L * random.uniform(0.3, 0.7)
        box((fx + sgn * 0.03, yd, 1.15), (0.06, 1.5, 2.5), M["stone"], bevel=0.02)
        arch_door(fx + sgn * 0.06, yd, 0.0, 1.1, 1.8, sgn, random.choice([M["door"], M["doorG"], M["wood"]]))
    for k in range(max(1, int(L // 2.4))):  # small windows with wooden sills
        yw = min(y0, y1) + 1.2 + k * 2.4
        if random.random() < 0.7 and h > 3.6:
            arch_door(fx + sgn * 0.05, yw, 2.6, 0.55, 0.65, sgn)
            box((fx + sgn * 0.12, yw, 2.55), (0.2, 0.75, 0.07), M["woodL"], bevel=0.0)
    for k in range(int(L // 1.6)):  # roof beams sticking out
        if random.random() < 0.6:
            cyl((fx + sgn * 0.25, min(y0, y1) + 0.8 + k * 1.6, h - 0.35), 0.07, 0.6, M["wood"], verts=8, rot=(0, math.pi / 2, 0))
    if random.random() < 0.5:  # a cloth awning on two poles
        col = random.choice([M["indigo"], M["saffron"], M["terra"], M["cream"]])
        ya = min(y0, y1) + L * random.uniform(0.25, 0.75)
        aw = box((fx + sgn * 0.8, ya, 2.35), (1.6, min(2.4, L - 0.4), 0.04), col, bevel=0.0, rot=(sgn * 0.18, 0, 0))
        aw.rotation_euler = (0, -sgn * 0.2, 0)
        for dy in (-1, 1):
            cyl((fx + sgn * 1.55, ya + dy * min(1.1, L / 2 - 0.3), 1.1), 0.035, 2.3, M["wood"], verts=8)
    if random.random() < 0.6:  # clay pots by the wall
        for k in range(random.randint(1, 3)):
            yy = min(y0, y1) + random.uniform(0.4, L - 0.4)
            prim("uv_sphere", (fx + sgn * 0.35, yy, 0.28), M["clay"], radius=0.28, segments=16, ring_count=10).scale = (1, 1, 1.1)
            cyl((fx + sgn * 0.35, yy, 0.6), 0.12, 0.14, M["clay"], verts=14)


cols = [M["lime"], M["mud"], M["white"], M["ochre"], M["lime"], M["mud"]]
for side in (-1, 1):
    y = -14.0
    i = 0 if side < 0 else 3
    while y < GATE - 3:
        L = random.uniform(3.2, 5.5)
        if side < 0 and y < 6.0 < y + L:  # the mother's house: a plain lime house with stone steps
            L = max(L, 6.5 - y + 1.2)
        house(side, y, y + L, random.uniform(3.4, 6.2), cols[i % len(cols)], 100 * (side + 2) + i)
        y += L + random.uniform(0.0, 0.35)
        i += 1

# the mother's steps: two worn stone steps in front of a door on the left at y = 6
STEP_X = -HW
box((STEP_X + 0.45, 6.0, 0.16), (0.9, 1.9, 0.32), M["stone"], bevel=0.03)
box((STEP_X + 0.2, 6.0, 0.44), (0.4, 1.9, 0.24), M["stone"], bevel=0.03)
arch_door(STEP_X + 0.03, 6.0, 0.56, 1.2, 1.9, 1, M["door"])
aw = box((STEP_X + 0.8, 6.0, 2.75), (1.7, 2.6, 0.04), M["indigo"], bevel=0.0)
aw.rotation_euler = (0, 0.22, 0)
for dy in (-1.2, 1.2):
    cyl((STEP_X + 1.6, 6.0 + dy, 1.25), 0.035, 2.5, M["wood"], verts=8)
prim("uv_sphere", (STEP_X + 0.3, 7.25, 0.62), M["clay"], radius=0.24, segments=16, ring_count=10)
# a basket of bread on the lower step
cyl((STEP_X + 0.7, 4.9, 0.4), 0.22, 0.14, M["woodL"], verts=16)

# ---------------------------------------------------------------- the street's life: stall, well, cloth lines, palms
# fruit stall on the right at y = 12
box((HW - 0.7, 12.0, 0.45), (1.0, 2.2, 0.9), M["woodL"], bevel=0.02)
for k in range(14):
    prim("uv_sphere", (HW - 0.95 + (k % 4) * 0.17, 11.2 + (k // 4) * 0.45, 0.98), random.choice([M["fruit"], M["fruitR"], M["grape"]]), radius=0.09, segments=10, ring_count=6)
st = box((HW - 0.5, 12.0, 2.3), (1.6, 2.6, 0.04), M["saffron"], bevel=0.0)
st.rotation_euler = (0, -0.2, 0)
for dy in (-1.2, 1.2):
    cyl((HW - 1.25, 12.0 + dy, 1.1), 0.035, 2.3, M["wood"], verts=8)
# the well on a small widening at y = 24 (left)
cyl((-1.7, 24.0, 0.4), 0.7, 0.8, M["stone"], verts=24)
cyl((-1.7, 24.0, 0.81), 0.55, 0.02, M["dark"], verts=24)
for dx in (-0.65, 0.65):
    box((-1.7 + dx, 24.0, 1.2), (0.1, 0.1, 1.6), M["wood"], bevel=0.01)
box((-1.7, 24.0, 2.0), (1.5, 0.1, 0.1), M["wood"], bevel=0.01)
cyl((-1.7, 24.0, 1.4), 0.008, 1.2, M["rope"], verts=4)
cyl((-1.7, 24.0, 0.85), 0.12, 0.18, M["clay"], verts=12)
# cloth lines across the street
for yy, h in ((16.0, 4.0), (31.0, 4.4)):
    cyl((0, yy, h), 0.01, 2 * HW + 0.4, M["rope"], verts=4, rot=(0, math.pi / 2, 0))
    for k in range(7):
        box((-2.0 + k * 0.62, yy, h - 0.32), (0.45, 0.02, 0.6), random.choice([M["indigo"], M["saffron"], M["cream"], M["terra"]]), bevel=0.0)


def palm(x, y, h=7.0, seed=0):
    random.seed(seed)
    lean = random.uniform(-0.12, 0.12)
    for k in range(8):
        z = k * h / 8
        cyl((x + lean * z, y, z + h / 16), 0.2 - k * 0.012, h / 8 + 0.02, M["trunk"], verts=10)
    tx, tz = x + lean * h, h
    for k in range(9):
        a = k * 2 * math.pi / 9 + random.uniform(-0.2, 0.2)
        leaf = blob((tx + math.cos(a) * 1.3, y + math.sin(a) * 1.3, tz - 0.35), (1.6, 0.32, 0.07), M["palm"] if k % 2 else M["palmD"], sub=2)
        leaf.rotation_euler = (math.sin(a) * 0.45, -math.cos(a) * 0.45, a)
    for k in range(5):
        prim("uv_sphere", (tx + random.uniform(-0.2, 0.2), y + random.uniform(-0.2, 0.2), tz - 0.5), M["fruit"], radius=0.12, segments=8, ring_count=6)


for k, (x, y) in enumerate([(-6.5, 9), (6.0, 15), (-7.0, 27), (6.8, 36), (-5.5, 42), (7.5, 2), (-8.0, -4), (5.0, 50), (-4.5, 53)]):
    palm(x, y, random.uniform(6.5, 8.5), seed=k)

# ---------------------------------------------------------------- the town gate and the hills beyond
for dx in (-3.6, 3.6):
    box((dx, GATE, 3.6), (2.4, 2.4, 7.2), M["ochre"], bevel=0.05)
    box((dx, GATE, 7.45), (2.7, 2.7, 0.5), M["ochre"], bevel=0.03)
box((0, GATE, 6.3), (4.9, 2.0, 1.8), M["ochre"], bevel=0.04)
cyl((0, GATE, 5.2), 2.4, 2.0, M["ochre"], verts=32, rot=(math.pi / 2, 0, 0))
box((0, GATE, 4.8), (4.8, 2.0, 0.6), M["ochre"], bevel=0.0)  # fills the arch top so the opening is round
for x in (-9.0, 9.0):
    box((x, GATE, 2.5), (9.5, 1.2, 5.0), M["mud"], bevel=0.04)
for k, (x, y, s) in enumerate([(-30, 95, 18), (10, 110, 24), (45, 90, 16), (-60, 120, 26), (70, 130, 22)]):
    blob((x, y, -s * 0.35), (s * 1.6, s * 0.8, s * 0.6), M["hill"], sub=3)

# far crowd outside the gate and at the far end of the street (alive, never near the camera)
crowd_batch([(random.uniform(-2.0, 2.0), random.uniform(38, 46), random.uniform(1.55, 1.8)) for _ in range(16)], [M["cream"], M["indigo"], M["terra"], M["saffron"]], M["mud"], name="farCrowd")
birds(9, (0, 30, 0), 14, 14, 1, FRAMES)
birds(6, (6, 10, 0), 9, 11, 1, FRAMES)

# ---------------------------------------------------------------- light: warm morning, sun low on the right behind the camera
EXPO = sky("gold", sun_toward=(0.72, -0.42, 0.55))


# ---------------------------------------------------------------- word clock helpers
def wp(key, i, n):
    """Blender frame of word i of n (as written in film.json) in line key; robust to Whisper splitting words."""
    ws = W[key]
    return ws[min(len(ws) - 1, max(0, round(i * (len(ws) - 1) / max(1, n - 1))))]


def first(key):
    return W[key][0]


ORDER = ["s1", "s2", "s3", "s4", "s5", "s6", "s7", "s8", "s9", "s10"]


def last(sid):
    i = ORDER.index(sid)
    return (S[ORDER[i + 1]] - 1) if i + 1 < len(ORDER) else FRAMES


def lerp3(a, b, p):
    p = max(0.0, min(1.0, p))
    p = p * p * (3 - 2 * p)
    return tuple(a[i] + (b[i] - a[i]) * p for i in range(3))


def path(fr, keys):
    """keys = [(frame, (x, y, z)), ...] sorted; eased between keys, held outside."""
    if fr <= keys[0][0]:
        return keys[0][1]
    for (f0, a), (f1, b) in zip(keys, keys[1:]):
        if fr <= f1:
            return lerp3(a, b, (fr - f0) / max(1, f1 - f0))
    return keys[-1][1]


# ---------------------------------------------------------------- where the people are (frames from the voice)
MAA = (STEP_X + 0.32, 6.0, 0.56)  # seat point on the top step (hips); feet on the ground in front
MAA_FEET = (STEP_X + 1.0, 6.0, 0.0)
RX = 0.95  # the rider keeps to the right half of the street
HORSE_KEYS = [
    (S["s4"], (RX, 40.0, 0.0)),
    (wp("s4#1", 0, 6), (RX, 19.0, 0.0)),
    (first("s4#2"), (RX, 11.0, 0.0)),
    (first("s5#0"), (RX, 7.6, 0.0)),
    (first("s5#1"), (RX, 4.2, 0.0)),
    (last("s5"), (RX, -9.0, 0.0)),
]
# s9: the rider replayed (the baby's words), the same path again
HORSE_REPLAY = [(S["s9"], (RX, 22.0, 0.0)), (first("s9#1"), (RX, 6.0, 0.0))]


def horse(fr):
    if S["s9"] <= fr < first("s9#1") + 12:
        return path(fr, HORSE_REPLAY)
    if S["s4"] <= fr <= last("s5"):
        return path(fr, HORSE_KEYS)
    return None


KX = 0.75  # the girl and the crowd come down the street on the right
GIRL_KEYS = [
    (S["s6"], (KX, 22.0, 0.0)),
    (first("s6#1"), (KX, 16.0, 0.0)),
    (first("s6#2"), (KX, 12.0, 0.0)),
    (first("s7#0"), (KX, 9.5, 0.0)),
    (first("s7#1"), (KX, 7.6, 0.0)),
    (last("s7"), (KX, 5.6, 0.0)),
]
HOOK_AT = first("s7#1") + 25  # the hook (s1) shows this very moment, before we know why
GIRL_END = (0.9, 3.4, 0.0)  # s10: she kneels alone in the dust (the crowd has gone on)


def girl(fr):
    if fr < S["s2"]:
        return path(HOOK_AT + (fr - 1) * 0.35, GIRL_KEYS)
    if S["s6"] <= fr <= last("s7"):
        return path(fr, GIRL_KEYS)
    if S["s9"] <= fr <= last("s9") and fr >= first("s9#1") - 6:  # flash of her face during the reveal
        return path(first("s6#2") + (fr - first("s9#1")) * 0.3, GIRL_KEYS)
    if fr >= S["s10"]:
        return GIRL_END
    return None


CROWD_OFF = [(-0.6, 0.9), (0.55, 1.1), (-0.3, -0.9), (0.7, -0.6), (0.05, 1.7), (-0.95, 0.2)]
BYSTANDERS = [(-1.9, 9.5), (2.0, 14.0), (-1.85, 17.5), (1.9, 20.5), (-1.8, 13.0), (1.95, 8.6)]

# dust kicked up by the horse and the crowd (soft puffs that follow the feet)
DUST = []
for k in range(10):
    d = prim("uv_sphere", (0, -50, -5), M["dust"], radius=0.35, segments=10, ring_count=6)
    d.data.materials[0] = mat("dust%d" % k, "#ead6ae", 1.0, alpha=0.55)
    DUST.append(d)


def key_dust():
    for fr in range(1, FRAMES + 1, 3):
        src = horse(fr) or girl(fr)
        for k, d in enumerate(DUST):
            if src is None or fr >= S["s10"]:
                d.location = (0, -50, -5)
                d.scale = (0.01, 0.01, 0.01)
            else:
                age = ((fr + k * 7) % 36) / 36.0
                d.location = (src[0] + math.sin(k * 2.1) * 0.5, src[1] + 0.3 + age * 1.2, 0.15 + age * 0.9)
                s = 0.4 + age * 1.6
                d.scale = (s, s, s * 0.7)
            d.keyframe_insert("location", frame=fr)
            d.keyframe_insert("scale", frame=fr)


key_dust()

# ---------------------------------------------------------------- shots (one camera; a new shot = a dissolve in Remotion)
# each entry: (start frame, [(fraction of the shot, camera loc, look-at target, lens), ...]) or a callable for
# shots that follow a moving person.
FACE = (MAA[0] + 0.05, MAA[1], 1.12)
BABY = (MAA[0] + 0.25, MAA[1] - 0.05, 0.98)


def follow(fn, off, tgt_off, lens):
    return ("follow", fn, off, tgt_off, lens)


SHOTS = [
    # s1 hook: on the ground among the crowd's feet, the camera creeps forward through the dust
    (1, [(0, (KX + 0.2, 2.2, 0.28), (KX, 9.0, 0.7), 20), (1, (KX + 0.1, 3.4, 0.34), (KX, 9.0, 0.8), 22)]),
    # s1: close on the baby at his mother's breast; he lets go and turns (we do not see at whom)
    (wp("s1#0", 4, 16), [(0, (MAA[0] + 1.25, 5.25, 0.95), BABY, 50), (1, (MAA[0] + 1.1, 5.35, 0.98), BABY, 58)]),
    # s1 line 2: the crowd from behind, high, the girl in the dust between their legs
    (first("s1#1"), follow(girl, (1.4, -2.6, 2.4), (0, 0, 0.8), 30)),
    # s2: crane up over the whole town in gold light, the gate far away
    (S["s2"], [(0, (0.2, -6.0, 1.8), (0.0, 20.0, 2.2), 22), (1, (0.0, -15.0, 15.0), (0.0, 24.0, 1.0), 20)]),
    # s3: glide down the street to the mother on her step
    (S["s3"], [(0, (1.6, -4.0, 1.7), (MAA[0], 6.0, 0.9), 26), (1, (0.4, 2.0, 1.35), (MAA[0], 6.0, 0.9), 30)]),
    # s3: the baby's small hand on the indigo dupatta (close), slow push
    (wp("s3#0", 8, 15), [(0, (MAA[0] + 1.35, 5.2, 0.92), BABY, 45), (1, (MAA[0] + 1.15, 5.35, 0.95), BABY, 55)]),
    # s4: low in the street looking up to the gate; the rider grows out of the dust
    (S["s4"], [(0, (0.3, 3.0, 0.35), (RX, 24.0, 2.0), 30), (1, (0.25, 3.3, 0.55), (RX, 18.0, 1.9), 34)]),
    # s4 line 2: travelling beside the horse as the people bow on both sides
    (first("s4#1"), follow(horse, (-1.9, -3.2, 1.6), (0, 2.0, 1.4), 26)),
    # s4 line 3: over the mother's shoulder to the rider passing, her eyes light up
    (first("s4#2"), [(0, (MAA[0] - 0.05, 5.0, 1.35), (RX, 9.5, 1.8), 30), (1, (MAA[0] + 0.05, 5.15, 1.32), (RX, 8.0, 1.8), 34)]),
    # s5: from behind the baby to the rider (the baby's point of view)
    (S["s5"], [(0, (MAA[0] + 0.2, 6.75, 1.0), (RX, 7.0, 1.9), 34), (1, (MAA[0] + 0.25, 6.65, 0.98), (RX, 5.0, 1.9), 38)]),
    # s5 line 2: the mother's face, frozen; the rider leaves behind the camera
    (first("s5#1"), [(0, (-0.4, 5.55, 1.08), FACE, 48), (1, (-0.65, 5.65, 1.1), FACE, 55)]),
    # s6: handheld wide from the middle of the street: the crowd drags the girl towards us
    (S["s6"], [(0, (0.4, -1.0, 1.35), (KX, 16.0, 1.2), 26), (1, (0.5, 0.4, 1.4), (KX, 13.0, 1.1), 28)]),
    # s6 line 2: inside the crowd, walking backwards ahead of them
    (first("s6#1"), follow(girl, (1.2, -3.0, 1.55), (0, 0, 1.1), 30)),
    # s6 line 3: low and close on her face: Hasbiyallahu wa ni'mal wakeel
    (first("s6#2"), follow(girl, (-0.85, -1.5, 0.85), (0, 0, 1.15), 45)),
    # s7: the mother pulls her son close (medium, street side)
    (S["s7"], [(0, (-0.8, 4.95, 1.05), (MAA[0], 6.0, 0.95), 34), (1, (-0.95, 5.1, 1.05), (MAA[0], 6.0, 0.95), 38)]),
    # s7 line 2: the hook shot again, now it swings round behind the baby: he is looking at the girl
    (first("s7#1"), [(0, (MAA[0] + 1.25, 5.25, 0.95), BABY, 50), (0.45, (MAA[0] + 0.6, 6.9, 1.0), (KX, 7.0, 1.0), 40), (1, (MAA[0] + 0.25, 6.8, 1.02), (KX, 6.0, 1.0), 36)]),
    # s8: straight down on mother and child, slow turn
    (S["s8"], [(0, (MAA[0] + 0.55, 5.9, 4.2), (MAA[0] + 0.45, 6.0, 0.5), 32), (1, (MAA[0] + 0.45, 6.15, 3.7), (MAA[0] + 0.45, 6.0, 0.5), 34)]),
    # s8 line 2: slow push into her face: "Kyun?"
    (first("s8#1"), [(0, (-0.35, 5.5, 1.08), FACE, 40), (1, (-1.05, 5.75, 1.1), FACE, 58)]),
    # s9: the rider replayed from behind and low: people shrink back from him
    (S["s9"], follow(horse, (0.35, 3.6, 0.6), (0, -6.0, 1.6), 24)),
    # s9 line 2: the girl's face again (the baby's words over it)
    (first("s9#1") - 3, follow(girl, (-0.8, -1.45, 0.9), (0, 0, 1.15), 48)),
    # s9 line 3: the baby, close and calm
    (first("s9#2") - 3, [(0, (MAA[0] + 1.2, 5.3, 0.96), BABY, 55), (1, (MAA[0] + 1.05, 5.4, 0.98), BABY, 62)]),
    # s10: the girl alone in the dust lifts her head into the warm light; the camera rises
    (S["s10"], [(0, (GIRL_END[0] + 0.1, GIRL_END[1] - 1.6, 0.55), (GIRL_END[0], GIRL_END[1], 0.9), 34), (1, (GIRL_END[0] + 0.05, GIRL_END[1] - 1.9, 1.15), (GIRL_END[0], GIRL_END[1], 0.95), 40)]),
    # s10 line 2 + end card: held on her face in warm light
    (first("s10#1") - 3, [(0, (GIRL_END[0] - 0.05, GIRL_END[1] - 1.25, 0.95), (GIRL_END[0], GIRL_END[1], 0.92), 50), (1, (GIRL_END[0] - 0.08, GIRL_END[1] - 1.1, 0.96), (GIRL_END[0], GIRL_END[1], 0.92), 56)]),
]

CAM = camera("cam", lens=24, fstop=5.6)
SHOT_STARTS = []
for i, (f0, ks) in enumerate(SHOTS):
    f1 = (SHOTS[i + 1][0] - 1) if i + 1 < len(SHOTS) else FRAMES
    SHOT_STARTS.append(f0)
    if isinstance(ks, tuple) and ks[0] == "follow":
        _, fn, off, toff, lens = ks
        step = 6
        frs = list(range(f0, f1, step)) + [f1]
        for fr in frs:
            p = fn(fr) or fn(f0) or (0, 10, 0)
            loc = (p[0] + off[0], p[1] + off[1], off[2])
            tgt = (p[0] + toff[0], p[1] + toff[1], toff[2])
            keycam(CAM, fr, loc, tgt, lens=lens, focus=(Vector(tgt) - Vector(loc)).length)
    else:
        for p, loc, tgt, lens in ks:
            fr = round(f0 + p * (f1 - f0))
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
def points(fr):
    pts = {"maa": Vector(MAA), "maaFeet": Vector(MAA_FEET), "face": Vector(FACE), "baby": Vector(BABY)}
    h = horse(fr)
    if h:
        pts["horse"] = Vector(h)
        pts["horseAhead"] = Vector((h[0], h[1] - 1.0, 0.0))  # facing on screen
    g = girl(fr)
    if g:
        pts["girl"] = Vector(g)
        pts["girlAhead"] = Vector((g[0], g[1] - 1.0, 0.0))
        if fr < S["s10"]:
            for k, (dx, dy) in enumerate(CROWD_OFF):
                pts["c%d" % k] = Vector((g[0] + dx, g[1] + dy, 0.0))
    for k, (x, y) in enumerate(BYSTANDERS):
        pts["b%d" % k] = Vector((x, y, 0.0))
    return pts


if K.anchors:  # camera per frame for the code frame check (scripts/frame-check.ts via visuals.inspect)
    cams = {}
    for fr in range(K.f0, K.f1 + 1):
        sc.frame_set(fr)
        mw = CAM.matrix_world
        fwd = mw.to_quaternion() @ Vector((0, 0, -1))
        cams[str(fr)] = [round(v, 3) for v in list(mw.translation) + list(mw.translation + fwd * 3)] + [round(CAM.data.lens, 1)]
    with open(os.path.join(os.path.dirname(os.path.abspath(K.anchors)), "cam.json"), "w") as fh:
        json.dump(cams, fh)
if os.environ.get("GK_FRAMES") and not K.anchors:  # local preview of chosen frames only
    want = [int(x) for x in os.environ["GK_FRAMES"].split(",")]
    sc.frame_start = sc.frame_end = K.f0 = K.f1 = want[0]
    finish(CUTS, points, expo=EXPO)
    for fr in want[1:]:
        sc.frame_start = sc.frame_end = fr
        bpy.ops.render.render(animation=True)
    raise SystemExit
finish(CUTS, points, expo=EXPO)
