# Patterns for the toon-mahal sample, drawn with numpy (no downloaded textures): zellij star tiles, a carpet,
# jaali lattice masks, brocade, block-print cloth, ceiling rosettes, marble. Each returns (rgb HxWx3 in 0..1, height HxW).
import numpy as np

SQ2 = 2 ** 0.5


def _hex(h):
    h = h.lstrip("#")
    return np.array([int(h[i : i + 2], 16) / 255 for i in (0, 2, 4)], dtype=np.float32)


def _grid(w, h, rx, ry):
    u = (np.arange(w, dtype=np.float32) + 0.5) / w * rx
    v = (np.arange(h, dtype=np.float32) + 0.5) / h * ry
    return np.meshgrid(u, v)


def _noise(h, w, seed, scale=1.0):
    rng = np.random.default_rng(seed)
    n = rng.random((h, w), dtype=np.float32)
    # cheap blur for a woven / plaster feel
    for _ in range(2):
        n = (n + np.roll(n, 1, 0) + np.roll(n, 1, 1) + np.roll(n, -1, 0) + np.roll(n, -1, 1)) / 5
    return (n - n.mean()) * scale


def _star_field(x, y, r=0.3):
    ax, ay = np.abs(x), np.abs(y)
    s1 = np.maximum(ax, ay)
    s2 = (ax + ay) / SQ2
    return np.minimum(s1, s2)


def star_tile(n=1024, reps=2, star="#1d4f9c", field="#f3ead6", ros="#e8a23a", line="#c9a23f", corner="#2aa39a", dot="#b3262e"):
    X, Y = _grid(n, n, reps, reps)
    x, y = X % 1 - 0.5, Y % 1 - 0.5
    st = _star_field(x, y)
    rho = np.hypot(x, y)
    th = np.arctan2(y, x)
    img = np.empty((n, n, 3), np.float32)
    img[:] = _hex(field)
    hgt = np.zeros((n, n), np.float32)
    r = 0.3
    img[st < r] = _hex(star)
    rr = 0.14 * (0.72 + 0.28 * np.abs(np.cos(4 * th)))
    img[rho < rr] = _hex(ros)
    img[rho < 0.045] = _hex(dot)
    cx, cy = np.abs(np.abs(x) - 0.5), np.abs(np.abs(y) - 0.5)
    cor = (cx + cy) < 0.11
    img[cor & (st >= r)] = _hex(corner)
    ln = (np.abs(st - r) < 0.016) | (np.abs(rho - rr) < 0.007) | (np.abs(cx + cy - 0.11) < 0.008)
    img[ln] = _hex(line)
    hgt[ln] = 1.0
    img *= 1 + _noise(n, n, 3, 0.35)[..., None]
    return np.clip(img, 0, 1), hgt


def jaali(n=1024, reps=3):
    """Lattice mask, 1 = stone, 0 = hole (8-point stars and crosses with a thick interlace)."""
    X, Y = _grid(n, n, reps, reps)
    x, y = X % 1 - 0.5, Y % 1 - 0.5
    st = _star_field(x, y)
    rho = np.hypot(x, y)
    cx, cy = np.abs(np.abs(x) - 0.5), np.abs(np.abs(y) - 0.5)
    solid = (np.abs(st - 0.3) < 0.045) | (np.abs(rho - 0.12) < 0.03) | (np.abs(cx + cy - 0.12) < 0.03) | (rho < 0.04)
    m = solid.astype(np.float32)
    return np.dstack([m, m, m]), m


def stained(n=512, reps=3):
    """Coloured glass for the right-hand windows: the jaali holes filled with turquoise, amber, ruby."""
    X, Y = _grid(n, n, reps, reps)
    x, y = X % 1 - 0.5, Y % 1 - 0.5
    st = _star_field(x, y)
    rho = np.hypot(x, y)
    img = np.empty((n, n, 3), np.float32)
    img[:] = _hex("#29b3b0")
    img[st < 0.3] = _hex("#f2a93b")
    img[rho < 0.12] = _hex("#c8323e")
    lead = (np.abs(st - 0.3) < 0.03) | (np.abs(rho - 0.12) < 0.02)
    img[lead] = _hex("#3a2a1a") * 0.3
    return img, lead.astype(np.float32)


def carpet(w=640, h=1920):
    """Runner rug: navy/gold borders with diamonds, crimson field with rosettes, a lobed medallion. Width 1, length 3."""
    L = 3.0
    X, Y = _grid(w, h, 1.0, L)
    e = np.minimum(np.minimum(X, 1 - X), np.minimum(Y, L - Y))
    img = np.empty((h, w, 3), np.float32)
    hgt = np.zeros((h, w), np.float32)
    navy, gold, ivory, red, teal, red2 = (_hex(c) for c in ("#1b2550", "#d6a542", "#f1e4c4", "#a3172a", "#1f7f7a", "#7a0f1f"))
    img[:] = red
    # field lattice of small rosettes on a diagonal grid
    s = 0.085
    p = (X + Y) / s
    q = (X - Y) / s
    fx, fy = p % 1 - 0.5, q % 1 - 0.5
    rho = np.hypot(fx, fy)
    th = np.arctan2(fy, fx)
    pet = rho < 0.32 * (0.6 + 0.4 * np.abs(np.cos(3 * th)))
    img[pet] = ivory
    img[rho < 0.13] = navy
    img[rho < 0.06] = gold
    lat = (np.abs(fx) < 0.025) | (np.abs(fy) < 0.025)
    img[lat & ~pet] = red2
    # medallion
    mx, my = (X - 0.5) / 0.33, (Y - L / 2) / 0.62
    d = np.hypot(mx, my)
    ang = np.arctan2(my, mx)
    edge = 1 + 0.07 * np.cos(14 * ang)
    med = d < edge
    img[med] = navy
    img[np.abs(d - edge) < 0.03] = gold
    inner = d < 0.55 * (1 + 0.12 * np.cos(8 * ang))
    img[inner] = teal
    img[inner & (d < 0.3 * (0.7 + 0.3 * np.abs(np.cos(4 * ang))))] = ivory
    img[d < 0.09] = red
    img[np.abs(d - 0.55 * (1 + 0.12 * np.cos(8 * ang))) < 0.02] = gold
    # borders
    t = np.where(np.minimum(X, 1 - X) < np.minimum(Y, L - Y), Y, X)
    band = (e > 0.035) & (e < 0.135)
    img[e < 0.035] = navy
    img[(e >= 0.02) & (e < 0.035)] = gold
    img[band] = navy
    sb = (e - 0.035) / 0.1
    dia = np.abs((t / 0.11) % 1 - 0.5) * 2 + np.abs(sb - 0.5) * 2
    img[band & (dia < 0.85)] = ivory
    img[band & (dia < 0.55)] = red
    img[band & (dia < 0.25)] = gold
    img[(e >= 0.135) & (e < 0.15)] = gold
    hgt[(e >= 0.135) & (e < 0.15)] = 0.5
    # wool: weave noise + soft rows
    wn = _noise(h, w, 7, 0.5) + 0.04 * np.sin(Y * 900)
    img *= 1 + wn[..., None]
    hgt += 0.5 + wn
    return np.clip(img, 0, 1), hgt


def brocade(n=512, reps=4, base="#1f5a44", gold="#e0b44a", flower="#d8536b"):
    X, Y = _grid(n, n, reps, reps)
    x, y = X % 1, Y % 1
    wv = 0.22 * np.sin(2 * np.pi * y)
    d1 = np.abs(x - 0.5 - wv)
    d2 = np.abs(x - 0.5 + wv)
    img = np.empty((n, n, 3), np.float32)
    img[:] = _hex(base)
    ln = (d1 < 0.035) | (d2 < 0.035)
    img[ln] = _hex(gold)
    for cx, cy in ((0.5, 0.0), (0.5, 1.0), (0.0, 0.5), (1.0, 0.5)):
        r = np.hypot(x - cx, y - cy)
        th = np.arctan2(y - cy, x - cx)
        f = r < 0.11 * (0.7 + 0.3 * np.abs(np.cos(2.5 * th)))
        img[f] = _hex(flower)
        img[r < 0.035] = _hex(gold)
    hgt = ln.astype(np.float32)
    img *= 1 + _noise(n, n, 11, 0.25)[..., None]
    return np.clip(img, 0, 1), hgt


def block_print(n=512, reps=6, base="#eea43a", motif="#8c1f35", leaf="#2f7d4f"):
    X, Y = _grid(n, n, reps, reps)
    row = np.floor(Y)
    x = (X + 0.5 * (row % 2)) % 1 - 0.5
    y = Y % 1 - 0.5
    r = np.hypot(x, y)
    th = np.arctan2(y, x)
    img = np.empty((n, n, 3), np.float32)
    img[:] = _hex(base)
    pet = r < 0.2 * (0.55 + 0.45 * np.abs(np.cos(2.5 * th)))
    img[pet] = _hex(motif)
    img[r < 0.05] = _hex(leaf)
    lv = np.hypot(x - 0.3, y + 0.3) < 0.05
    img[lv] = _hex(leaf)
    img *= 1 + _noise(n, n, 5, 0.3)[..., None]
    return np.clip(img, 0, 1), pet.astype(np.float32)


def ceiling(n=1024, reps=2):
    X, Y = _grid(n, n, reps, reps)
    x, y = X % 1 - 0.5, Y % 1 - 0.5
    r = np.hypot(x, y)
    th = np.arctan2(y, x)
    img = np.empty((n, n, 3), np.float32)
    img[:] = _hex("#16307a")
    big = r < 0.4 * (0.62 + 0.38 * np.abs(np.cos(6 * th)))
    img[big] = _hex("#cf9d3a")
    img[r < 0.26 * (0.7 + 0.3 * np.abs(np.cos(6 * th + 0.5)))] = _hex("#b8323a")
    img[r < 0.1] = _hex("#f0dfb6")
    st = _star_field(np.abs(x) - 0.5, np.abs(y) - 0.5)
    img[(st < 0.1) & ~big] = _hex("#e7c46a")
    ln = np.abs(r - 0.4 * (0.62 + 0.38 * np.abs(np.cos(6 * th)))) < 0.008
    img[ln] = _hex("#f6e3a8")
    img *= 1 + _noise(n, n, 9, 0.2)[..., None]
    return np.clip(img, 0, 1), big.astype(np.float32)


def marble(n=1024, reps=2):
    """Cream marble with large inlaid stars in honey stone and thin grey veins."""
    X, Y = _grid(n, n, reps, reps)
    x, y = X % 1 - 0.5, Y % 1 - 0.5
    st = _star_field(x, y)
    img = np.empty((n, n, 3), np.float32)
    img[:] = _hex("#efe6d6")
    img[st < 0.26] = _hex("#d9b27e")
    img[st < 0.12] = _hex("#efe6d6")
    ln = (np.abs(st - 0.26) < 0.006) | (np.abs(np.abs(x) - 0.5) < 0.004) | (np.abs(np.abs(y) - 0.5) < 0.004)
    img[ln] = _hex("#8b6a45")
    veins = np.abs(np.sin(X * 9 + 3 * np.sin(Y * 5) + 2 * np.sin(X * 3.1 + Y * 7)))
    img *= (1 - 0.12 * (veins < 0.05))[..., None]
    img *= 1 + _noise(n, n, 13, 0.15)[..., None]
    return np.clip(img, 0, 1), ln.astype(np.float32)


def sandstone(n=512, reps=3):
    """Red sandstone carved with a shallow floral trellis (for arches and spandrels)."""
    X, Y = _grid(n, n, reps, reps)
    x, y = X % 1 - 0.5, Y % 1 - 0.5
    r = np.hypot(x, y)
    th = np.arctan2(y, x)
    img = np.empty((n, n, 3), np.float32)
    img[:] = _hex("#b3523a")
    f = r < 0.3 * (0.6 + 0.4 * np.abs(np.cos(3 * th)))
    img[f] = _hex("#c86a4c")
    ln = (np.abs(r - 0.3 * (0.6 + 0.4 * np.abs(np.cos(3 * th)))) < 0.02) | (np.abs(np.abs(x) - 0.5) < 0.02)
    img[ln] = _hex("#d99a74")
    img *= 1 + _noise(n, n, 17, 0.4)[..., None]
    return np.clip(img, 0, 1), (f | ln).astype(np.float32)
