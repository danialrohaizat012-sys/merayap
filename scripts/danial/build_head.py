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
SKIN = mat('skin', (219, 163, 112)); HAIR = mat('hair', (10, 10, 14), .55); SKIN_D = mat('skin_d', (214, 152, 108))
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
HW, HH, HD = .66, .50, .52
head = rounded_box('Head', (HW, HD, HH), (0, 0, 0), .19, 4)
# slightly narrower jaw: pull the bottom vertices in
bm = bmesh.new(); bm.from_mesh(head.data)
for v in bm.verts:
    t = (v.co.z + HH/2) / HH            # 0 bottom .. 1 top
    k = .86 + .14 * t                    # jaw 10% narrower than the brow
    v.co.x *= k; v.co.y *= (.94 + .06 * t)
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

nose = ico('Nose', .04, (0, -HD/2 - .004, -.05), (1.15, .9, .85), SKIN_D, 2)
for s in (-1, 1):
    ico('Ear%d' % s, .07, (s * (HW/2 * .95 + .02), .0, -.03), (.55, .8, 1.1), SKIN, 1)

# ---- hair: a cap plus swept spikes (cones with a flattened section), like the angular clumps in the reference
def spike(name, base, rot, length, radius, flat=.55, seg=5):
    bpy.ops.mesh.primitive_cone_add(vertices=seg, radius1=radius, radius2=radius*.08, depth=length, location=(0, 0, 0))
    o = bpy.context.object; o.name = name
    for v in o.data.vertices: v.co.z += length / 2; v.co.y *= flat      # base at the origin, tip along +Z
    o.rotation_euler = [math.radians(a) for a in rot]; o.location = base
    bpy.ops.object.transform_apply(location=True, rotation=True); return finish(o, HAIR)
cap = rounded_box('HairCap', (.69, .5, .24), (0, .06, .185), .09, 3); finish(cap, HAIR)
# quiff: swept up and back (rot x tilts the tip toward +Y, which is the back of the head)
for i, (x, y, r, L, R) in enumerate([(-.22, .02, (-30, 0, 24), .15, .12), (-.07, -.0, (-36, 0, 10), .2, .13), (.09, -.0, (-38, 0, -6), .21, .13), (.23, .03, (-30, 0, -24), .15, .11), (-.0, .15, (-62, 0, 0), .17, .13)]):
    spike('Quiff%d' % i, (x, y, .29), r, L, R, .55)
# fringe: pointed locks from the front edge of the cap, ending above the brows
for i, (x, z, r, L, R) in enumerate([(-.25, .255, (150, 0, 18), .12, .075), (-.12, .27, (156, 0, 8), .14, .08), (.02, .275, (158, 0, -4), .15, .085), (.15, .27, (156, 0, -12), .14, .08), (.27, .25, (150, 0, -22), .12, .075)]):
    spike('Fringe%d' % i, (x, -.2, z), r, L, R, .5)
for s in (-1, 1):
    spike('Side%d' % s, (s * .31, -.04, .12), (-168, 0, s * -8), .2, .07, .9)

# join everything into one mesh and export
bpy.ops.object.select_all(action='SELECT')
bpy.context.view_layer.objects.active = head
bpy.ops.object.join()
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_yup=True, export_apply=True)
print('exported', OUT)
