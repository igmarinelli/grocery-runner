"""Bake the two Blender loaf materials into reusable browser assets."""
import bpy, sys, json, pathlib, bmesh
root=pathlib.Path(__file__).resolve().parents[1]
out=root/'game'/'assets'
out.mkdir(parents=True,exist_ok=True)
sc=bpy.context.scene
sc.render.engine='CYCLES'
sc.cycles.samples=2
sc.render.bake.margin=6
layout=[]
for item in list(sc.objects):
    kind=item.name.split('.')[0]
    if kind in ('Italian','Sourdough') and item.data.name.startswith('Loaf'):
        layout.append([kind,*item.location,*item.rotation_euler])
    if item.name not in ('Italian.001','Sourdough.001'):
        bpy.data.objects.remove(item, do_unlink=True)
(out/'loaves.json').write_text(json.dumps(layout,indent=2))
for kind in ['Italian','Sourdough']:
    ob=bpy.data.objects[kind+'.001']
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.view_layer.objects.active=ob
    ob.select_set(True)
    d=ob.data
    nx,ny=192,96
    assert len(d.vertices)==nx*(ny+1)
    uv=d.uv_layers.new(name='Surface')
    for poly in d.polygons:
        row,col=divmod(poly.index,nx)
        for loop,(du,dv) in zip(poly.loop_indices,((0,0),(1,0),(1,1),(0,1))):
            uv.data[loop].uv=(.01+.98*(col+du)/nx,.01+.98*(row+dv)/ny)
    tex=bpy.data.images.new(kind+'_albedo',width=1024,height=768,alpha=False)
    for mat in d.materials:
        nodes=mat.node_tree.nodes
        node=nodes.new('ShaderNodeTexImage')
        node.image=tex
        nodes.active=node
    bpy.ops.object.bake(type='DIFFUSE',pass_filter={'COLOR'})
    tex.filepath_raw=str(out/(kind+'.jpg'))
    tex.file_format='JPEG'
    tex.save()
    d.materials.clear()
    material=bpy.data.materials.new(kind)
    material.diffuse_color=(1,1,1,1)
    d.materials.append(material)
    ob.location=(0,0,0)
    ob.rotation_euler=(0,0,0)
    bm=bmesh.new()
    bm.from_mesh(d)
    bmesh.ops.remove_doubles(bm,verts=bm.verts[:],dist=.0002)
    bm.to_mesh(d)
    bm.free()
    mod=ob.modifiers.new('Browser','DECIMATE')
    mod.ratio=.31
    bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.ops.export_scene.gltf(filepath=str(out/(kind+'.glb')),export_format='GLB',use_selection=True,export_materials='NONE',export_yup=True)
