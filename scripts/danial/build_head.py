# Run with a Python that has bpy:  python build_head.py out.glb
import bpy, bmesh, math, sys, os
from mathutils import Vector
sys.path.insert(0, os.path.dirname(__file__))
import face
OUT = sys.argv[-1]
bpy.ops.wm.read_factory_settings(use_empty=True)
FACE_PNG = os.path.join(os.path.dirname(OUT), 'face.png'); face.make(FACE_PNG)

def mat(name, rgb, rough=.85):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*[c/255 for c in rgb], 1); b.inputs['Roughness'].default_value = rough; return m
SKIN = mat('skin', (219, 163, 112)); HAIR = mat('hair', (8, 8, 11), .5); SKIN_D = mat('skin_d', (212, 142, 102))
FACE = bpy.data.materials.new('face'); FACE.use_nodes = True
nt = FACE.node_tree; tex = nt.nodes.new('ShaderNodeTexImage'); tex.image = bpy.data.images.load(FACE_PNG); tex.interpolation = 'Linear'
nt.links.new(tex.outputs['Color'], nt.nodes['Principled BSDF'].inputs['Base Color']); nt.nodes['Principled BSDF'].inputs['Roughness'].default_value = .85

def finish(o, m, smooth=False):
    o.data.materials.append(m)
    for p in o.data.polygons: p.use_smooth = smooth
    return o

def rounded_box(name, size, loc, bevel, seg=2):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc); o = bpy.context.object; o.name = name; o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    bv = o.modifiers.new('bv', 'BEVEL'); bv.width = bevel; bv.segments = seg; bv.limit_method = 'ANGLE'
    bpy.ops.object.modifier_apply(modifier='bv'); return o

# ---- head: wide rounded block. front = -Y (glTF +Z after export)
HW, HH, HD = .64, .56, .54
WIDTH_K = .84
head = rounded_box('Head', (HW, HD, HH), (0, 0, 0), .2, 4)
# slightly narrower jaw: pull the bottom vertices in
bm = bmesh.new(); bm.from_mesh(head.data)
for v in bm.verts:
    t = (v.co.z + HH/2) / HH            # 0 bottom .. 1 top
    k = (.93 + .07 * min(1, t / .5)) * (1 + .03 * math.sin(min(1, t / .8) * math.pi))   # broad jaw, slightly narrower chin
    v.co.x *= k; v.co.y *= (.95 + .05 * t)
bm.to_mesh(head.data); bm.free()
# planar front UVs; front faces get the face texture, everything else skin
bm = bmesh.new(); bm.from_mesh(head.data); bm.normal_update(); uv = bm.loops.layers.uv.verify()
for f in bm.faces:
    for l in f.loops:
        l[uv].uv = ((l.vert.co.x / HW) + .5, (l.vert.co.z / HH) + .5)
    f.material_index = 1 if f.normal.y < -.55 else 0
bm.to_mesh(head.data); bm.free()
head.data.materials.append(SKIN); head.data.materials.append(FACE)
for p in head.data.polygons: p.use_smooth = False

def ico(name, r, loc, scale, m, sub=1):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=r, location=loc); o = bpy.context.object; o.name = name; o.scale = scale
    bpy.ops.object.transform_apply(scale=True); return finish(o, m)

nose = ico('Nose', .046, (0, -HD/2 - .004, -.05), (1.2, .95, .9), SKIN_D, 2)
for s in (-1, 1):
    ico('Ear%d' % s, .085, (s * (HW/2 * .95 + .03), .0, -.03), (.6, .8, 1.1), SKIN, 1)

# ---- hair: a cap plus swept spikes (cones with a flattened section), like the angular clumps in the reference
def spike(name, base, direction, length, radius, flat=.45, seg=4):
    """A flat pointed lock: tip along `direction`, blade width along world X, thin front-to-back."""
    bpy.ops.mesh.primitive_cone_add(vertices=seg, radius1=radius, radius2=radius*.06, depth=length, location=(0, 0, 0))
    o = bpy.context.object; o.name = name
    for v in o.data.vertices: v.co.z += length / 2; v.co.y *= flat
    o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Vector(direction).normalized().to_track_quat('Z', 'Y'); o.location = base
    bpy.ops.object.transform_apply(location=True, rotation=True); return finish(o, HAIR)
cap = rounded_box('HairCap', (.7, .54, .3), (0, .06, .21), .11, 3); finish(cap, HAIR)
# shingled clumps, layered from the sides up to a ridge: broad, short, pointed (like the facets in the reference)
sh = lambda *a, **k: spike(*a, **k)
# side tiers
for sd in (-1, 1):
    sh('SideA%d' % sd, (sd * .33, -.02, .17), (sd * .55, .1, -.75), .12, .13, .8)
    sh('SideB%d' % sd, (sd * .3, .1, .2), (sd * .5, .35, -.6), .12, .13, .8)
    sh('SideC%d' % sd, (sd * .27, -.1, .27), (sd * .6, -.2, -.25), .1, .12, .7)
# mid tier around the crown
for i, (x, y, d, L, R) in enumerate([(-.28, .05, (-.6, .2, .6), .1, .13), (-.16, .02, (.0, .15, 1), .13, .15), (.0, -.0, (.25, .2, .95), .15, .16), (.16, .02, (.45, .2, .85), .14, .15), (.29, .05, (.7, .1, .6), .1, .13), (-.14, .16, (.0, .6, .8), .13, .15), (.06, .17, (.2, .65, .75), .13, .15), (.24, .14, (.5, .55, .6), .12, .14)]):
    sh('Crown%d' % i, (x, y, .3), d, L, R, .75)
# top ridge: tall swept locks
for i, (x, y, d, L, R) in enumerate([(-.1, .04, (.35, .3, .9), .17, .14), (.05, .03, (.5, .3, .8), .2, .15), (.18, .05, (.65, .3, .7), .15, .13)]):
    sh('Ridge%d' % i, (x, y, .34), d, L, R, .7)
# fringe: wide pointed shingles over the forehead, swept to the right, ending above the brows
for i, (x, z, d, L, R) in enumerate([(-.27, .255, (.3, -.45, -.85), .13, .1), (-.14, .27, (.35, -.4, -.85), .16, .12), (.0, .275, (.4, -.4, -.85), .18, .13), (.14, .27, (.4, -.4, -.85), .16, .12), (.27, .255, (.3, -.45, -.85), .13, .1)]):
    sh('Fringe%d' % i, (x, -.17, z), d, L, R, .75)

# join everything into one mesh and export
bpy.ops.object.select_all(action='SELECT')
bpy.context.view_layer.objects.active = head
bpy.ops.object.join()
head.scale = (WIDTH_K, 1, 1); bpy.ops.object.transform_apply(scale=True)   # slim the whole head sideways
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_yup=True, export_apply=True)
print('exported', OUT)
