# Shared helpers for the toon-mahal sample: colours, objects, materials (plain and numpy-pattern images).
import bpy
import numpy as np


def hexc(h):
    h = h.lstrip("#")
    c = [int(h[i : i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c] + [1.0]


def link(o):
    sc = bpy.context.scene
    if o.name not in sc.collection.objects:
        sc.collection.objects.link(o)
    return o


def new_obj(name, bm, mats, smooth=True, sub=1):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = smooth
    for m in mats:
        me.materials.append(m)
    o = bpy.data.objects.new(name, me)
    link(o)
    if sub:
        md = o.modifiers.new("sub", "SUBSURF")
        md.levels = sub
        md.render_levels = sub
    return o


_M = {}


def mat_simple(name, color, rough=0.5, metal=0.0, sss=0.0, sss_rad=None, coat=0.0, sheen=0.0, dark=1.0, emit=None, es=0.0,
               transmission=0.0, ior=1.45, alpha=1.0):
    key = (name, color, rough, metal, sss, coat, sheen, dark, emit, es, transmission)
    if key in _M:
        return _M[key]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    c = hexc(color)
    b.inputs["Base Color"].default_value = [c[0] * dark, c[1] * dark, c[2] * dark, 1]
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if sss:
        b.inputs["Subsurface Weight"].default_value = sss
        b.inputs["Subsurface Scale"].default_value = 0.03
        if sss_rad:
            b.inputs["Subsurface Radius"].default_value = sss_rad
    if coat:
        b.inputs["Coat Weight"].default_value = coat
        b.inputs["Coat Roughness"].default_value = 0.15
    if sheen:
        b.inputs["Sheen Weight"].default_value = sheen
    if emit:
        b.inputs["Emission Color"].default_value = hexc(emit)
        b.inputs["Emission Strength"].default_value = es
    if transmission:
        b.inputs["Transmission Weight"].default_value = transmission
        b.inputs["IOR"].default_value = ior
    if alpha < 1:
        b.inputs["Alpha"].default_value = alpha
    _M[key] = m
    return m


_IMG = {}


def image(name, rgb, non_color=False):
    if name in _IMG:
        return _IMG[name]
    h, w = rgb.shape[:2]
    img = bpy.data.images.new(name, w, h, alpha=False)
    a = np.ones((h, w, 4), np.float32)
    a[..., :3] = rgb if rgb.ndim == 3 else rgb[..., None]
    img.pixels.foreach_set(a.ravel())
    if non_color:
        img.colorspace_settings.name = "Non-Color"
    img.pack()
    _IMG[name] = img
    return img


def mat_img(name, pat, coord="Object", scale=(1, 1, 1), proj="BOX", rough=0.5, metal=0.0, bump=0.2, sheen=0.0, coat=0.0,
            rough_from_h=None, emit=0.0, hmetal=None, sss=0.0, offset=(0, 0, 0), rot=(0, 0, 0)):
    """Material from a numpy pattern (rgb, height). coord: Object / Generated / UV. hmetal = metallic on raised parts (gold lines)."""
    rgb, hgt = pat
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if sheen:
        b.inputs["Sheen Weight"].default_value = sheen
    if coat:
        b.inputs["Coat Weight"].default_value = coat
        b.inputs["Coat Roughness"].default_value = 0.1
    if sss:
        b.inputs["Subsurface Weight"].default_value = sss
        b.inputs["Subsurface Scale"].default_value = 0.02
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = scale
    mp.inputs["Location"].default_value = offset
    mp.inputs["Rotation"].default_value = rot
    nt.links.new(tc.outputs[coord], mp.inputs["Vector"])
    t = nt.nodes.new("ShaderNodeTexImage")
    t.image = image(name + "_c", rgb)
    t.projection = proj
    if proj == "BOX":
        t.projection_blend = 0.25
    nt.links.new(mp.outputs[0], t.inputs["Vector"])
    nt.links.new(t.outputs["Color"], b.inputs["Base Color"])
    if emit:
        b.inputs["Emission Strength"].default_value = emit
        nt.links.new(t.outputs["Color"], b.inputs["Emission Color"])
    if bump or hmetal is not None:
        th = nt.nodes.new("ShaderNodeTexImage")
        th.image = image(name + "_h", np.clip(hgt, 0, 1), non_color=True)
        th.projection = proj
        if proj == "BOX":
            th.projection_blend = 0.25
        nt.links.new(mp.outputs[0], th.inputs["Vector"])
        if bump:
            bp = nt.nodes.new("ShaderNodeBump")
            bp.inputs["Strength"].default_value = bump
            bp.inputs["Distance"].default_value = 0.01
            nt.links.new(th.outputs["Color"], bp.inputs["Height"])
            nt.links.new(bp.outputs["Normal"], b.inputs["Normal"])
        if hmetal is not None:
            mr = nt.nodes.new("ShaderNodeMapRange")
            mr.inputs["To Min"].default_value = metal
            mr.inputs["To Max"].default_value = hmetal
            nt.links.new(th.outputs["Color"], mr.inputs["Value"])
            nt.links.new(mr.outputs[0], b.inputs["Metallic"])
            rr = nt.nodes.new("ShaderNodeMapRange")
            rr.inputs["To Min"].default_value = rough
            rr.inputs["To Max"].default_value = 0.25
            nt.links.new(th.outputs["Color"], rr.inputs["Value"])
            nt.links.new(rr.outputs[0], b.inputs["Roughness"])
    return m
