# Looks (original designs) and arm poses for the toon-mahal sample.
from mathutils import Vector

import patterns as P
from common import mat_img, mat_simple
from toon import FLAT, RELAX


def hero():
    gold = mat_simple("gold", "#d9a441", rough=0.28, metal=1.0)
    return dict(
        skin="#c98a5c", blush="#d9765f", iris="#6b3f1a", hairc="#1b1210",
        kurta=mat_img("kurta_hero", P.block_print(reps=7), coord="Object", scale=(5, 5, 5), rough=0.75, sheen=0.4, bump=0.05),
        vest=mat_img("vest_hero", P.brocade(reps=4), coord="Object", scale=(6, 6, 6), rough=0.55, bump=0.15, hmetal=0.9, sheen=0.2),
        trim=gold, trimc=gold,
        pyjama=mat_simple("pyj", "#f1ebe0", rough=0.8, sheen=0.3),
        shoe=mat_img("jutti", P.brocade(reps=3, base="#7a1d2a", gold="#e2b350", flower="#2f8f86"), scale=(14, 14, 14), rough=0.5, hmetal=0.8),
        hat="topi",
        capm=mat_img("topi_hero", P.brocade(reps=3, base="#1d6c8f", gold="#f0c25a", flower="#f2f0e6"), scale=(9, 9, 9), rough=0.45, hmetal=0.9, bump=0.2),
    )


def elder():
    gold = mat_simple("gold2", "#c99a45", rough=0.35, metal=1.0)
    return dict(
        scale=1.06, skin="#b97a52", blush="#c96a55", iris="#4a2c14", hairc="#d9d2c6", beard="#e6e0d4",
        kurta=mat_simple("kurta_elder", "#efe4cf", rough=0.8, sheen=0.4),
        vest=mat_img("vest_elder", P.brocade(reps=4, base="#6e1426", gold="#d8a94a", flower="#e7d7b0"), scale=(6, 6, 6), rough=0.55, hmetal=0.8),
        trim=gold, trimc=gold,
        pyjama=mat_simple("pyj2", "#e8e1d2", rough=0.8),
        shoe=mat_simple("shoe2", "#3b2416", rough=0.5),
        hat="pagdi", capm=mat_simple("pagdi", "#c4572b", rough=0.7, sheen=0.5),
    )


def boy():
    gold = mat_simple("gold3", "#d9a441", rough=0.3, metal=1.0)
    return dict(
        scale=0.78, skin="#d39a6a", blush="#e07f66", iris="#5a3515", hairc="#20140f",
        kurta=mat_img("kurta_boy", P.block_print(reps=7, base="#3f8fd1", motif="#f2e7cf", leaf="#f2b134"), scale=(5, 5, 5), rough=0.75, sheen=0.3),
        vest=None, trim=gold, trimc=gold,
        pyjama=mat_simple("pyj3", "#f3efe6", rough=0.8),
        shoe=mat_simple("shoe3", "#8a3b1f", rough=0.5),
        hat="topi", capm=mat_simple("topi_boy", "#f6f1e6", rough=0.7, sheen=0.3),
    )


def pose_down(t, fr, sway=0.0, sides=(1, -1)):
    for s in sides:
        S = t.shoulder[s]
        W = S + Vector((s * 0.045, -0.028 + sway * s, -0.424))
        t.arm_pose(s, W, (s * 0.25, 1.0, -0.1), (s * 0.1, -0.06, -1.0), (-s, 0.35, 0.0))
        t.hand[s].pose(RELAX, thumb=(14, 18, 12), thumb_in=6)
        t.key_arm(s, fr)
        t.hand[s].key(fr)


def pose_heart(t, fr, s=-1, breath=0.0):
    """Right palm flat on the left chest, thumb up, elbow down and out."""
    W = Vector((-0.004, -0.165 - breath, 0.79))
    t.arm_pose(s, W, (s * 0.7, 0.25, -1.0), (0.93, -0.05, 0.36), (0, 1, 0))
    t.hand[s].pose(FLAT, spread=0.3, thumb=(4, 6, 4), thumb_in=-8)
    t.key_arm(s, fr)
    t.hand[s].key(fr)


def pose_behind(t, fr):
    """Hands held together behind the back (elder)."""
    for s in (1, -1):
        W = Vector((s * 0.04, 0.2, 0.6))
        t.arm_pose(s, W, (s * 1.0, 0.2, -0.6), (-s * 0.8, 0.2, -0.5), (0, 1, 0))
        t.hand[s].pose(RELAX, thumb=(20, 20, 14))
        t.key_arm(s, fr)
        t.hand[s].key(fr)
