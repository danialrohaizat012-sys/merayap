import bpy,sys
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath='/root/.claude/uploads/5ed5b00d-d458-5e8b-8325-e25bcb061b7c/85ea5012-danial_chara.glb')
o=[x for x in bpy.data.objects if x.type=='MESH'][0]
print('tris',len(o.data.polygons),'dims',o.dimensions, 'loc',o.location,'rot',o.rotation_euler, 'scale', o.scale)
bpy.context.view_layer.objects.active=o
tgt=int(sys.argv[-1])
m=o.modifiers.new('d','DECIMATE');m.ratio=tgt/len(o.data.polygons);m.use_collapse_triangulate=True
bpy.ops.object.modifier_apply(modifier='d')
print('after',len(o.data.polygons))
bpy.ops.object.shade_smooth()
bpy.ops.export_scene.gltf(filepath='/tmp/dn/dec.glb',export_format='GLB',export_image_format='JPEG',export_jpeg_quality=85,use_selection=False)
