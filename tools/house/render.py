import os,bpy,json,math,sys,_cycles
from mathutils import Vector
from math import *
opts=sys.argv[sys.argv.index('--')+1:]
out=opts[0]
percent,samples,az,el,lift=map(int,opts[1:])
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene
S.render.engine="CYCLES"
S.render.threads_mode='FIXED'
S.render.threads=3
S.cycles.samples=samples
S.cycles.max_bounces=6
S.cycles.transparent_max_bounces=16
S.cycles.diffuse_bounces=2
S.cycles.glossy_bounces=3
S.cycles.sample_clamp_indirect=3
S.cycles.use_denoising=bool(_cycles.with_openimagedenoise)
S.render.resolution_x=1000
S.render.resolution_y=660
S.render.resolution_percentage=percent
S.view_settings.view_transform="Standard"
S.view_settings.exposure=.22
S.world=bpy.data.worlds.new("Sky")
S.world.use_nodes=True
S.world.node_tree.nodes.get('Background').inputs[0].default_value=(0.89,.94,1,1)
S.world.node_tree.nodes.get('Background').inputs[1].default_value=.42
parts=json.load(open("cytron.json"))["parts"]
isroof=lambda p:p['group'] in ('roof','lights','chimney')
if lift<0: parts=[p for p in parts if not isroof(p)]
else:
 for p in parts:
  if isroof(p):p["z"]+=lift
palette={323:0x6bb8bb,0:0x273333,1:0x245792,2:0x498255,3:0x348b91,14:0xf1ad37,15:0xfff9ec,19:0xe9cea2,
 28:0xbb9161,47:0x8bc1c5,70:0x854932,71:0xc2c3bd,72:0x6a7074,288:0x22513d,330:0x9aa052,378:0x839863,
 308:0x48291b,320:0x862f2a,999:0xfffaf2}
def rgba(hex):
 return tuple((((hex>>s&255)/255+.055)/1.055)**2.4 for s in (16,8,0))+(1,)
materials={}
for index,col in palette.items():
 mat=bpy.data.materials.new(str(index))
 mat.use_nodes=True
 bsdf=mat.node_tree.nodes.get("Principled BSDF")
 bsdf.inputs["Base Color"].default_value=rgba(col)
 bsdf.inputs["Roughness"].default_value=.28 if index!=999 else .88
 if index==47:
  bsdf.inputs["Roughness"].default_value=.14
  bsdf.inputs["Alpha"].default_value=.43
 if index==999:bsdf.inputs['Specular IOR Level'].default_value=.08
 materials[index]=mat
verts=[];faces=[];mats=[]
def body(x,y,z,w,d,h,c,n=0):
 i=len(verts)
 if n==0:
  xy=[(-w/2,-d/2),(w/2,-d/2),(w/2,d/2),(-w/2,d/2)]
 else:
  xy=[(cos(2*pi*j/n)*w/2,sin(2*pi*j/n)*d/2) for j in range(n)]
 n=len(xy)
 for zz in [-h/2,h/2]:
  for xx,yy in xy:verts.append((x+xx,-y+yy,z+zz))
 faces.append(list(range(i+n-1,i-1,-1)));faces.append(list(range(i+n,i+2*n)))
 for j in range(n):
  a,b=i+j,i+(j+1)%n
  faces.append((a,b,b+n,a+n))
 mats.extend([list(palette).index(c)]*(n+2))
def cells(p):return ((xx,yy) for xx in range(p['x'],p['x']+p['w']) for yy in range(p['y'],p['y']+p['d']))
covered={(x,y,p['z']) for p in parts for x,y in cells(p)}
for p in parts:
 x,y,z=p["x"]+p["w"]*.5,p["y"]+p["d"]*.5,(p["z"]+p['h']*.5)*.4
 w,d,h=p['w']-.027,p['d']-.027,p['h']*.4-.016
 c=p['color']
 if p['id'] in ['59349','4215b','87552']:
  along=p['d']==1
  t=w if along else d
  def pane(u,v,a,b,h0,off):
   body(x+(u if along else v),y+(v if along else u),z+off,a if along else b,b if along else a,h0,c)
  side=(-1 if p['id']=='59349' else 1)*[1,-1,-1,1][p['rotation']]
  pane(0,side*.37,t-.18,.13,h-.36,0)
  for sig in (-1,1):
   pane(sig*(t/2-.059),0,.118,.91,h-.36,0)
   pane(0,0,t,.96,.18,sig*(h/2-.09))
 else:body(x,y,z,w,d,h,c,32 if p["id"] in ['3941','4032a','14769','4073','98138'] else 0)
 if p['top']:
  for xx,yy in cells(p):
   if (xx,yy,p['z']+p['h']) not in covered: body(xx+.5,yy+.5,(p['z']+p['h'])*.4+.091,.595,.595,.207,c,16)
mesh=bpy.data.meshes.new("Cytron")
mesh.from_pydata(verts,[],faces);mesh.update()
obj=bpy.data.objects.new("Cytron",mesh);S.collection.objects.link(obj)
for col in materials.values():mesh.materials.append(col)
mesh.polygons.foreach_set('material_index',mats)
bev=obj.modifiers.new("Edge","BEVEL")
bev.width=.035;bev.segments=2;bev.limit_method='ANGLE';bev.angle_limit=.55;bev.harden_normals=True
bpy.ops.mesh.primitive_plane_add(size=900,location=(22,-28,0))
ground=bpy.context.object
ground.data.materials.append(materials[999])
def point(ob,pos,aim):
 ob.location=pos;ob.rotation_euler=(Vector(aim)-Vector(pos)).to_track_quat('-Z','Y').to_euler()
orig=Vector((22,-28,0))
def light(pos,size,power,rgb):
 data=bpy.data.lights.new("Softbox","AREA");data.shape='DISK';data.energy=power;data.size=size;data.color=rgb
 ob=bpy.data.objects.new("Studio",data);S.collection.objects.link(ob)
 point(ob,orig+Vector(pos),orig)
light((-86,36,98),74,22100,(1,.939,.86))
light((64,-100,75),84,6600,(.845,.92,1))
light((10,-4,150),95,6100,(1,.985,.965))
data=bpy.data.lights.new('Soft sun','SUN');data.energy=.51;data.angle=.27;data.color=(1,.965,.91)
ob=bpy.data.objects.new('Soft sun',data);S.collection.objects.link(ob)
point(ob,orig+Vector((-54,21,89)),orig)
S.cycles.use_adaptive_sampling=True
S.cycles.adaptive_threshold=.019
S.cycles.adaptive_min_samples=48
a,e=radians(az),radians(el)
v=Vector((sin(a)*cos(e),-cos(a)*cos(e),sin(e)))
data=bpy.data.cameras.new("Camera");data.type='ORTHO'
cam=bpy.data.objects.new("Camera",data);S.collection.objects.link(cam)
S.camera=cam
point(cam,orig+v*180,orig)
inv=cam.rotation_euler.to_matrix().inverted()
prj=[inv@(Vector(pt)-orig) for pt in verts]
lo,hi=[Vector((f(p[0] for p in prj),f(p[1] for p in prj),0)) for f in (min,max)]
data.ortho_scale=max((hi-lo).x/.91,(hi-lo).y/.66/.89)
cam.location+=inv.inverted()@((lo+hi)*.5)
print('Framing',data.ortho_scale,'denoise',S.cycles.use_denoising,'verts',len(verts),'parts',len(parts))
S.render.filepath=os.path.abspath(out+'.png')
S.render.image_settings.file_format='PNG'
S.render.image_settings.color_mode='RGB'
bpy.ops.render.render(write_still=True)
