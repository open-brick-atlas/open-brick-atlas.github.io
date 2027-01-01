"""Orthographic studio render of Juist at 1:22500. Input is ../juist.json.
Run blender -b -t 2 -P render.py -- 24 100
"""
import json, math, sys, pathlib
import bpy
from mathutils import Vector

HERE=pathlib.Path(__file__).resolve().parent
plan=json.loads((HERE.parent/'juist.json').read_text())
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
params=sys.argv[sys.argv.index('--')+1:]
scene.render.engine='CYCLES'
scene.cycles.samples=int(params[0])
scene.cycles.max_bounces=4
scene.cycles.diffuse_bounces=2
scene.cycles.glossy_bounces=2
scene.cycles.use_denoising=False
scene.cycles.use_adaptive_sampling=True
scene.cycles.adaptive_threshold=0.018
scene.cycles.device='CPU'
scene.render.resolution_x=1000
scene.render.resolution_y=660
scene.render.resolution_percentage=int(params[1])
scene.render.image_settings.file_format='PNG'
scene.render.filepath=str(HERE/('juist-'+params[1]+'.png'))
scene.view_settings.view_transform='Standard'
scene.view_settings.look='None'
world=scene.world=bpy.data.worlds.new("Soft daylight")
world.use_nodes=True
sky=world.node_tree.nodes.get('Background')
sky.inputs[0].default_value=(0.90,0.93,1.,1.)
sky.inputs[1].default_value=.505

def aim(obj,target):
    obj.rotation_euler=(Vector(target)-obj.location).to_track_quat('-Z','Y').to_euler()
def source(name,pos,watts,width,height,color):
    light=bpy.data.lights.new(name,type='AREA')
    light.shape='RECTANGLE'
    light.energy=watts
    light.size=width
    light.size_y=height
    light.color=color
    obj=bpy.data.objects.new(name,light)
    scene.collection.objects.link(obj)
    obj.location=pos
    aim(obj,(0.,0.,0.))
source('Key',(-76.,74.,116.),91200.,78.,50.,(1.,.945,.862))
source('Softbox',(30.,-70.,106.),31300.,110.,80.,(.93,.97,1.))
source('Edge',(114.,65.,67.),43500.,20.,80.,(1.,.964,.922))

def linear(s):
    v=int(s,16)/255.
    return v/12.92 if v<.04045 else ((v+.055)/1.055)**2.4
def color(hex):
    return tuple(linear(hex[i:i+2]) for i in [1,3,5])+(1.,)
def material(key,hex,roughness,spec):
    mat=bpy.data.materials.new(name=key)
    mat.use_nodes=True
    shader=mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs['Base Color'].default_value=color(hex)
    shader.inputs['Roughness'].default_value=roughness
    shader.inputs['Specular IOR Level'].default_value=spec
    return mat
colors={d[2]:d[1] for d in plan['parts'].values()}
mats={c:material(name,c,.31,.405) for c,name in colors.items()}
bpy.ops.mesh.primitive_plane_add(size=900,location=(0,0,-.0001))
floor=bpy.context.active_object
floor.data.materials.append(material('Studio','#E7E4DE',.78,.11))
# All geometry expressed in units of one 8mm stud. Build the bevel once per size.
meshes={}
def prepare(dim,c):
    if (dim,c) in meshes:return meshes[(dim,c)]
    if dim:
        w,d=dim
        bpy.ops.mesh.primitive_cube_add(size=1)
        obj=bpy.context.active_object
        obj.scale=(w-.018,d-.018,.396)
        bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    else:
        bpy.ops.mesh.primitive_cylinder_add(vertices=32,radius=.300,depth=.228)
        obj=bpy.context.active_object
        for p in obj.data.polygons:p.use_smooth=len(p.vertices)==4
    bevel=obj.modifiers.new(name="Edge fillet",type='BEVEL')
    bevel.segments=3
    bevel.width=.018 if dim else .022
    bevel.harden_normals=True
    bpy.ops.object.modifier_apply(modifier=bevel.name)
    mesh=obj.data
    mesh.materials.append(mats[c])
    meshes[dim,c]=mesh
    bpy.data.objects.remove(obj,do_unlink=True)
    return mesh

def place(mesh,xyz):
    obj=bpy.data.objects.new('Plate',mesh)
    obj.location=xyz
    scene.collection.objects.link(obj)
items=[i for p in plan['pages'] for i in p['items']]
assert len(items)==314
for id,x,y,w,d,h in items:
    c=plan['parts'][id][2]
    prepare((w,d),c)
    prepare(None,c)
for id,x,y,w,d,h in items:
    c=plan['parts'][id][2]
    place(meshes[(w,d),c],(x+w/2-49,12-y-d/2,.4*h-.2))
    if h==3:
        for i in range(w):
            for j in range(d):
                place(meshes[None,c],(x+i-48.5,11.5-y-j,.4*h+.11))

data=bpy.data.cameras.new('Studio camera')
cam=bpy.data.objects.new('Studio camera',data)
scene.collection.objects.link(cam)
scene.camera=cam
data.type='ORTHO'
az=math.radians(38)
alt=math.radians(43)
data.ortho_scale=(98*math.cos(az)+24*math.sin(az))/.915
data.clip_end=900
cam.location=(-165*math.sin(az),-165*math.cos(az),165*math.tan(alt)+.55)
aim(cam,(0.,0.,.55))
bpy.ops.render.render(write_still=True)
