"""Export the original Blender head into a small shared mesh.
Run from project root with blender -b Mr-Finisher.blend -P tools/academy_head.py
The face, sculpted hair and headband stay separate so each bowler can use a different cut.
"""
import bpy
import json
import struct
from pathlib import Path

out = Path(__file__).resolve().parents[1] / 'public/models'
scene = bpy.context.scene
head = next(o for o in scene.objects if o.name.startswith('Head    '))
head.rotation_euler = (0,0,0)
objects = [o for o in head.children if not o.name.startswith('Ribbon') and o.type in ('MESH','CURVE')]
for o in objects:
    if o.type=='CURVE':
        o.data.resolution_u=2
        o.data.bevel_resolution=0
    for mod in o.modifiers:
        if mod.type=='SUBSURF': mod.levels=1
    if o.type=='MESH' and len(o.data.vertices)>4200:
        mod=o.modifiers.new('Web LOD','DECIMATE')
        mod.ratio=0.36
bpy.context.view_layer.update()
deps = bpy.context.evaluated_depsgraph_get()
points=bytearray()
tris=bytearray()
parts=[]
for obj in objects:
    objE=obj.evaluated_get(deps)
    mesh=objE.to_mesh()
    mesh.calc_loop_triangles()
    rot=objE.matrix_world.to_3x3().inverted().transposed()
    group=int(obj.users_collection[0].name[:2])
    for j,mat in enumerate(mesh.materials):
        if not mat:continue
        start=len(tris)//4
        remap={}
        for tri in mesh.loop_triangles:
            if tri.material_index!=j:continue
            for k in tri.vertices:
                if k not in remap:
                    v=mesh.vertices[k]
                    x,y,z=objE.matrix_world @ v.co
                    n=(rot @ v.normal).normalized()
                    remap[k]=len(points)//16
                    points.extend(struct.pack('<3f4b',x,z-143.2,-y,round(n.x*127),round(n.z*127),-round(n.y*127),0))
                tris.extend(struct.pack('<I',remap[k]))
        if remap:parts.append([group,mat.name,obj.name.split('.')[0],start,len(tris)//4-start])
    objE.to_mesh_clear()
(out/'academy.bin').write_bytes(points+tris)
(out/'academy.json').write_text(json.dumps({'vertices':len(points)//16,'parts':parts},ensure_ascii=False))
print('Academy mesh',len(points)//16,len(tris)//12,sorted(set(p[1] for p in parts)))
