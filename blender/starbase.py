"""Run with blender -b -t 4 --python blender/starbase.py"""
import bpy, math, random
from math import cos, sin, pi, tau
from mathutils import Vector
from pathlib import Path

base = Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
random.seed(121)
materials = {}
def material(key, color, metal=.0, rough=.54, energy=0):
    m = bpy.data.materials.new(key)
    c = tuple(((v/255+.055)/1.055)**2.4 for v in bytes.fromhex(color))+(1,)
    m.use_nodes = True
    p = m.node_tree.nodes.get('Principled BSDF')
    m.diffuse_color = p.inputs['Base Color'].default_value = c
    p.inputs['Metallic'].default_value = metal
    p.inputs['Roughness'].default_value = rough
    if energy:
        p.inputs['Emission Color'].default_value=c
        p.inputs['Emission Strength'].default_value=energy
    materials[key] = m

for i,c in enumerate(['BDC3C7','CDD1D3','D3D6D9','C4CACF','E1E3E4']):
    material('INOX'+str(i),c,.86,.245+i*.011)
material('Heatshield','22262D',.22,.7)
material('Graphite','30343B',.58,.44)
material('Weld','7B858C',.76,.29)
material('Carbon','14171C',.3)
material('Titanium','797A7C',.81,.33)
material('Copper','AC5F38',.7)
material('Tower','5A6269',.63,.47)
material('Truss','889094',.53,.39)
material('Ice','E7E9E7',.24,.35)
material('Ochre','EC8A26',.38)
material('Signal','A93425',.3)
material('Slab','888785')
material('Asphalt','474953')
material('Marsh','4E553D')
material('Dune','AB956F')
material('Soil','686249')
material('White','CACAC5',.2)
material('Beacon','FF3816',energy=6)
material('Lamp','FFD28A',energy=5)
material('Cool','C8E3FF',energy=4)

def obj(name,loc=(0,0,0),parent=None,mesh=None):
    o=bpy.data.objects.new(name,mesh)
    sc.collection.objects.link(o)
    o.location=loc
    o.parent=parent
    if mesh is None: o.empty_display_size=.8
    return o

# A mesh per editable part. Batch all struts of one assembly together.
class Part:
    def __init__(self,parent,name,loc=(0,0,0)):
        self.v,self.f,self.mat,self.smooth=[],[],[],[]
        self.parent,self.name,self.loc=parent,name,loc
    def add(self,verts,faces,m,s=False):
        start=len(self.v)
        self.v.extend(verts)
        for f in faces:
            self.f.append(tuple(start+i for i in f))
            self.mat.append(m)
            self.smooth.append(s)
    def finish(self):
        mesh=bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.v,[],self.f)
        ids=list(dict.fromkeys(self.mat))
        for m in ids: mesh.materials.append(materials[m])
        mesh.polygons.foreach_set('material_index',[ids.index(m) for m in self.mat])
        mesh.polygons.foreach_set('use_smooth',self.smooth)
        mesh.update()
        return obj(self.name,self.loc,self.parent,mesh)
    def beam(self,a,b,w,m='Tower',depth=None):
        a,b=Vector(a),Vector(b)
        z=(b-a).normalized()
        x=z.cross(Vector((0,0,1)) if abs(z.z)<.9999 else Vector((0,1,0))).normalized()*w*.5
        y=z.cross(x).normalized()*(depth or w)*.5
        self.add([p+x*i+y*j for p in (a,b) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]],
                 [(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],m)
    def box(self,x,y,z,w,d,h,m='Tower'):
        self.beam((x,y,z-h/2),(x,y,z+h/2),w,m,d)
    def lathe(self,x,y,profile,m,n=64,start=0,arc=tau):
        vs=[(x+r*cos(start+arc*i/n),y+r*sin(start+arc*i/n),z) for z,r in profile for i in range(n+1)]
        self.add(vs,[(j,j+1,j+n+2,j+n+1) for l in range(len(profile)-1) for j in range(l*(n+1),l*(n+1)+n)],m,True)
    def cyl(self,x,y,z,r,h,m,n=32):
        self.lathe(x,y,[(z,0),(z,r),(z+h,r),(z+h,0)],m,n)
    def ring(self,z,r,h,m,n=64):
        self.lathe(0,0,[(z,r),(z+h,r)],m,n)
    def poly(self,points,z,m):
        self.add([(x,y,z) for x,y in points],[tuple(range(len(points)))],m)

def radial(r,t,z): return (cos(t)*r,sin(t)*r,z)
def engines(root,upper):
    p=Part(root,'Raptor • Vac + Sea' if upper else 'Raptor • 33')
    p.cyl(0,0,1.51,4.39,.5,'Carbon',64)
    for n,r,b,off in ([(3,.98,.51,0),(3,2.72,1.13,pi/3)] if upper else [(3,.75,.48,0),(10,1.98,.53,0),(20,3.56,.529,pi/20)]):
        for i in range(n):
            x,y,_=radial(r,off+i*tau/n,0)
            p.lathe(x,y,[(1.3,.1),(.86,b*.56),(0,b*.91),(0,b),(.1,b),(.88,b*.64),(1.11,b*.4),(1.65,b*.52)],'Titanium',20)
            p.cyl(x,y,1.16,b*.41,.14,'Copper',16)
            for j in range(3): p.cyl(x,y,.1+j*.21,b*(1.018-j*.1),.036,'Weld',20)
    p.finish()

boost=obj('SuperHeavy',(0,0,20))
ship=obj('Starship',(0,0,91))
engines(boost,False)
engines(ship,True)
p=Part(boost,'B14 • Anillos y depósitos')
p.ring(.8,4.52,1.3,'Titanium')
for i in range(36):
    z=2+i*1.8
    p.ring(z,4.5,1.8,'INOX'+str(random.choice([0,1,2,3])))
    p.ring(z,4.527,.04,'Weld')
for z in [2,4,9,11,33.5,34,62.2,66.3]: p.ring(z,4.56,.2,'Titanium')
for i in range(84):
    a=tau*i/84
    p.beam(radial(4.53,a,1),radial(4.53,a,11),.089,'Weld')
for i in range(12):
    a=tau*i/12
    h=60 if i in (0,3,6,9) else 33
    p.beam(radial(4.61,a,3),radial(4.61,a,h),.39,'INOX4')
    p.beam(radial(4.61,a,h),radial(4.46,a,h+1),.32,'INOX3')
    p.beam(radial(4.79,a,5),radial(4.79,a,h-.8),.085,'Weld')
    for j in range(6,h,4): p.beam(radial(4.87,a-.04,j),radial(4.87,a+.04,j),.105,'Titanium')
p.finish()
p=Part(boost,'Interetapa ventilada')
p.lathe(0,0,[(66,4.47),(67,4.4),(67.8,3.5),(68.4,2),(68.6,0)],'Weld')
for z,h in [(66.8,.46),(69.9,1.12)]: p.ring(z,4.51,h,'INOX2')
for i in range(24):
    a=i*tau/24
    p.beam(radial(4.38,a,67),radial(4.38,a+.09,70),.32,'INOX3')
    p.beam(radial(4.38,a,67),radial(4.38,a-.09,70),.15,'Weld')
p.finish()
for i in range(4):
    p=Part(boost,'Rejilla '+str(i+1))
    p.box(4.7,0,64,1.22,1.62,2,'Graphite')
    for y in [-1.8,1.8]: p.box(6.75,y,64.6,3.6,.15,1.12,'Carbon')
    for j in range(10):
        p.box(5+.38*j,0,64.6,.073,3.6,.98,'Graphite')
        p.box(6.74,-1.62+.36*j,64.6,3.5,.071,.98,'Graphite')
    p.finish().rotation_euler.z=i*pi/2+.32

p=Part(ship,'S39 • Fuselaje y ojiva')
profile=[(0,4.5),(1.2,4.5)]+[(1.2+1.8*i,4.5) for i in range(1,18)]+[(34,4.47),(36,4.34),(38,4.12),(40,3.78),(42,3.34),(44,2.76),(46,2.08),(48,1.24),(49.55,.48),(49.94,.21),(50,0)]
for i,((z,r),(z1,r1)) in enumerate(zip(profile,profile[1:])):
    p.lathe(0,0,[(z,r),(z1,r1)],'INOX'+str(random.choice([1,2,3,4])))
    if z<43:p.ring(z,r+.019,.031,'Weld')
p.ring(0,4.51,.29,'Graphite')
p.finish()
p=Part(ship,'Escudo térmico')
p.lathe(0,0,[(z,r+.064) for z,r in profile],'Heatshield',48,-3.9,2.98)
for a in [-3.9,-.92]:
    for (z,r),(z1,r1) in zip(profile,profile[1:]):
        p.beam(radial(r+.08,a,z),radial(r1+.08,a,z1),.12,'Graphite')
p.lathe(0,0,[(48,1.32),(49.55,.57),(49.94,.27),(50.07,0)],'Carbon')
for z in [7.2,19,29]:
    p.box(3.81,-2.48,z,.2,.2,.59,'Graphite')
p.finish()
for side in [0,1]:
    for front in [False,True]:
        p=Part(ship,('Aleta frontal ' if front else 'Aleta trasera ')+str(side+1))
        outline=[(4.23,34),(7.79,34.6),(7.65,37.5),(2.51,44.2),(2.4,43)] if front else [(4.28,.6),(8.92,.78),(8.86,9.2),(4.5,16.8),(4.28,16.8)]
        vs=[(x,y,z) for y in (-.29,.29) for x,z in outline]
        p.add(vs,[(0,1,2,3,4),(9,8,7,6,5)],'INOX2')
        for i in range(5):
            j=(i+1)%5
            p.add(vs,[(i,i+5,j+5,j)],'Heatshield')
            p.beam(vs[i],vs[j],.15,'Graphite')
        p.beam(vs[0],vs[3],.61,'Graphite')
        for k in range(1,6):
            x=4.55+.64*k
            lo,hi=(34.6,41.6-.84*k) if front else (1,16.52-1.12*k)
            p.beam((x,-.3,lo),(x,-.3,hi),.038,'Weld')
        p.finish().rotation_euler.z=-.08+side*pi

tower=obj('Mechazilla',(-28,5,0))
p=Part(tower,'Cimientos')
p.box(0,0,5.1,18,18,10.2,'Slab')
p.box(0,0,11,16,16,2,'Graphite')
p.finish()
p=Part(tower,'Torre • Celosía')
corners=[(-6,-6),(6,-6),(6,6),(-6,6)]
for i,(x,y) in enumerate(corners):
    a,b=corners[(i+1)%4]
    p.box(x,y,80,1.22,1.22,138)
    p.box(x*1.11,y*1.11,80,.24,.24,138,'Truss')
    for j in range(18):
        z=12+j*7.5
        p.beam((x,y,z),(a,b,z),.51,'Truss')
        p.beam((x,y,z),(a,b,z+7.5),.43,'Tower')
        p.beam((a,b,z),(x,y,z+7.5),.4,'Tower')
        p.box(x,y,z,1.43,1.43,1.8,'Truss')
    p.cyl(x,y,148,.19,1.45,'Beacon')
for j in range(19):
    z=12+j*7.5
    p.box(0,0,z,12.4,12.4,.39,'Graphite')
    p.beam((-4,-4,z),(4,-4,z+7.5),1.59,'Tower',.28)
    if j%3==0 or j==17:
        p.box(0,0,z,15.1,15.1,.62,'Truss')
        for i,(x,y) in enumerate(corners):
            a,b=corners[(i+1)%4]
            for h in [.54,1.4]:
                p.beam((x*1.24,y*1.24,z+h),(a*1.24,b*1.24,z+h),.086,'Ochre')
            for k in range(7):
                f=k/7
                p.box((x*(1-f)+a*f)*1.24,(y*(1-f)+b*f)*1.24,z+.81,.09,.09,1.31,'Tower')
            p.box(x*1.26,y*1.26,z-.29,.42,.42,.32,'Lamp')
p.box(0,0,149,15.2,14.7,1.09,'Tower')
p.box(0,0,151,12,11,3,'Truss')
for j in range(15):p.box(j*.81-5.7,-5.54,151,.12,.21,3,'Tower')
p.cyl(-3,0,152,.21,10,'Truss',12)
p.cyl(-3,0,162,.28,.55,'Beacon')
p.finish()
p=Part(tower,'Ascensor y tuberías')
p.box(-3,1,80,4.8,7.2,135,'Graphite')
for j in range(6):
    x=-5+j*1.74
    p.cyl(x,6.87,11,.54,136,'Weld' if j%2 else 'Ice',12)
    for z in range(15,146,9):p.cyl(x,6.87,z,.62,.37,'Graphite',12)
for y in [-5,5]:p.box(7,y,79,.49,.58,134,'Titanium')
p.finish()
p=Part(tower,'QuickDisconnect',(6,-1,89))
for y in [-1.4,1.4]:
    for z in [-1.25,1.25]:p.beam((0,y,z),(19,y,z),.53,'Graphite')
    for j in range(7):
        p.beam((j*2.65,y,1.25),((j+1)*2.65,y,-1.25),.3,'Truss')
    p.beam((0,y,-7),(12,y,-1.25),.64,'Tower')
p.box(17,0,0,3,3,4,'Graphite')
p.beam((0,0,0),(19,0,0),1.2,'Ice')
p.finish()
carrier=obj('Carriage',(7.5,0,129),tower)
p=Part(carrier,'Carro de captura')
p.box(0,0,-4,3,16,12,'Tower')
for j in range(9):
    p.box(1.6,-7+j*1.7,-4,.49,.76,12,'Truss')
p.finish()
for side in [-1,1]:
    p=Part(carrier,'ArmL' if side==-1 else 'ArmR',(1,side*6,0))
    for z in [0,-4.3]:
        p.box(14,0,z,29,1.37,.76,'Graphite')
    for j in range(7):
        x=j*4
        p.beam((x,0,0),(x+4,0,-4.3),.47,'Tower')
        p.beam((x,0,-4.3),(x+4,0,0),.33,'Graphite')
        p.box(x,0,-2,.44,.98,4.5,'Graphite')
    p.beam((0,0,-10),(11,0,-4.3),.9,'Graphite')
    p.box(19,0,.67,17,1.63,.69,'Titanium')
    p.box(19,0,1.08,16,.77,.14,'Ochre')
    p.box(28,0,0,.38,1.51,.44,'Beacon')
    p.finish().rotation_euler.z=side*.39-.24

pad=obj('OrbitalLaunchMount')
p=Part(pad,'Plataforma orbital')
for i in range(6):
    t=i*pi/3
    p.beam(radial(9.8,t,0),radial(7,t,16),3.7,'Tower')
    p.beam(radial(10,t,0),radial(9.5,t,3),4.7,'Slab')
    for s in [-.05,.05]:p.beam(radial(11.8,t+s,1),radial(9.07,t+s,16),.29,'Truss')
p.cyl(0,0,15,9.54,4,'Graphite',64)
for z in [15,18,19]: p.cyl(0,0,z,9.87,.24,'Truss',64)
for i in range(36):
    t=i*tau/36
    p.beam(radial(9.58,t,15),radial(9.58,t,19),.21,'Tower')
    p.beam(radial(9.8,t,18),radial(9.8,t,20),.09,'Ochre')
    p.beam(radial(9.8,t,20),radial(9.8,t+tau/36,20),.077,'Ochre')
    p.cyl(*radial(5.81,t,19),.52,1,'Titanium',10)
    if i%3==0:p.cyl(*radial(9.86,t,17.63),.19,.28,'Cool',8)
p.finish()

site=obj('Starbase')
p=Part(site,'Marismas de Boca Chica')
def isle(x,y,w,d,z,n=100):
    phase=random.random()*6
    def coord(a):
        r=1+.13*sin(a*3+phase)+.09*cos(a*5)+random.random()*.09
        return (r*w*cos(a),r*d*sin(a))
    vs=[coord(i*tau/n) for i in range(n)]
    for j,(s,m) in enumerate([(1.12,'Dune'),(1.06,'Soil'),(1,'Marsh')]):
        p.add([(x,y,z+j*.18)]+[(x+u*s,y+v*s,z+j*.18) for u,v in vs],[(0,i+1,(i+1)%n+1) for i in range(n)],m)
isle(-90,-130,320,282,-1.25)
for j in range(170):
    x,y=random.uniform(-3000,3000),random.uniform(-2800,2800)
    if x>350 or x*x+y*y<510**2: continue
    isle(x,y,random.uniform(100,440),random.uniform(40,150),-1.87+j*.003,48)
p.finish()
p=Part(site,'Explanada y caminos')
p.box(-36,-21,-.55,203,160,1,'Slab')
p.cyl(0,0,-.16,39,.16,'Asphalt',64)
for i in range(60):
    for r in [28,37]:
        a=i*tau/60
        p.beam(radial(r,a,.04),radial(r,a+.091,.04),.2,'White' if r==37 else 'Ochre',.035)
for x in range(-134,60,10): p.box(x,-21,-.025,.075,160,.02,'Asphalt')
for y in range(-98,60,10): p.box(-36,y,-.024,203,.068,.02,'Asphalt')
for x in [-59,48]:
    p.box(x,-164,.013,12,423,.09,'Asphalt')
    for y in range(-368,46,7):
        p.box(x,y,.07,.18,3.5,.03,'White')
        if y%3==0:p.box(x+5,y,.14,.36,.36,.18,'Lamp')
    for s in [-5.35,5.35]:p.box(x+s,-164,.062,.17,423,.026,'Ochre')
for y in [-89,44]:
    p.box(-116,y,.009,345,10,.075,'Asphalt')
    for x in range(-282,51,6):p.box(x,y,.058,2.9,.14,.019,'White')
for x in [-116,-82,-40,28,56]:
    for y in [-77,39]:
        h=random.uniform(14,27)
        p.cyl(x,y,0,.18,h,'Tower',10)
        p.box(x,y,h,3,1,1.31,'Graphite')
        for dx in [-1,0,1]:p.box(x+dx,y-.56,h,.78,.27,.72,'Lamp')
        p.cyl(x,y,h+.6,.15,.3,'Beacon',8)
p.finish()
p=Part(site,'Parque de propelentes')
for x,y,r,h in [(-111+j*15,19-k*17,6,30+2*k) for j in range(4) for k in range(2)]+[(31+j*10,28,4,14) for j in range(3)]:
    p.cyl(x,y,0,r+.42,1.5,'Tower')
    p.lathe(x,y,[(1.5,r),(h-.9,r),(h,r*.95),(h+.9,r*.76),(h+1.5,0)],'White',36)
    for z in range(3,h,4):p.cyl(x,y,z,r+.08,.19,'Weld')
    p.cyl(x,y,h+1.1,1,.69,'Tower',16)
    p.cyl(x,y,h+1.8,.24,.34,'Beacon',8)
    p.cyl(x,y-r-.14,.2,.18,h,'Titanium',10)
    for j in range(20):
        a=j*tau/20
        p.cyl(x+cos(a)*r,y+sin(a)*r,h-.63,.057,1.76,'Truss',5)
        p.beam((x+cos(a)*r,y+sin(a)*r,h+1),(x+cos(a+tau/20)*r,y+sin(a+tau/20)*r,h+1),.09,'Truss')
for j in range(8):
    y=-16-j*1.3
    p.beam((-118,y,2),(-10,y,2),.69,'Ice' if j%2 else 'Weld')
    for x in range(-116,-12,6):p.box(x,y,1,.45,1.2,2,'Tower')
for i in range(44):
    x=random.choice([-100,-160,-198,-260])+random.random()*28
    y=random.uniform(-310,-35)
    h=random.uniform(3,14)
    p.box(x,y,h/2,19,11,h,'White')
    p.box(x,y,h,19.46,11.64,.62,'Tower')
    p.box(x,y-5.55,h*.68,15,.18,.44,'Lamp')
for j in range(28):
    x=random.uniform(-125,34)
    y=random.choice([-68,-61,-57,-47])
    p.box(x,y,1.32,5.6,2.5,2.64,random.choice(['Tower','Graphite','White','Signal']))
    for k in range(6): p.box(x-2.5+k,y-1.29,1.38,.1,.12,2.44,'Truss')
p.finish()
for j,(x,y,h) in enumerate([(-144,65,76),(-210,110,94),(110,48,37),(-166,-98,50),(186,105,41)]):
    p=Part(site,'Antena '+str(j))
    for s in [-1,1]:
        p.beam((x+s*2,y,0),(x+s*.4,y,h),.31,'Truss')
        for k in range(16):
            p.beam((x+s*(2-.1*k),y,h*k/16),(x-s*(1.9-.1*k),y,h*(k+1)/16),.13,'Signal' if k%4<2 else 'White')
    p.cyl(x,y,h,.44,.56,'Beacon',10)
    p.finish()
sc.unit_settings.system='METRIC'
bpy.ops.export_scene.gltf(filepath=str(base/'public/starbase.glb'), export_format='GLB',export_yup=True,export_tangents=False,export_cameras=False,export_lights=False)

# Studio setup and backdrop for the native scene. The web version uses an animated sea.
material('Golfo','426882',.56,.22)
p=Part(site,'Golfo de México')
p.box(0,0,-2.55,18000,18000,.9,'Golfo')
p.finish()
world=bpy.data.worlds.new('Atardecer')
world.use_nodes=True
sc.world=world
nodes=world.node_tree.nodes
link=world.node_tree.links.new
env=nodes.new('ShaderNodeTexImage')
env.image=bpy.data.images.load(str(base/'public/cielo.jpg'))
env.image.pack()
env.extension='EXTEND'
texcoord=nodes.new('ShaderNodeTexCoord')
axes=nodes.new('ShaderNodeSeparateXYZ')
link(texcoord.outputs['Generated'],axes.inputs[0])
uv=nodes.new('ShaderNodeCombineXYZ')
texcoord.location=(-1360,0)
axes.location=(-1140,0)
for i,op,scale,bias in [(0,'ARCTAN2',1/tau,.5),(1,'ARCSINE',1/1.16,.08/1.16)]:
    angle=nodes.new('ShaderNodeMath')
    angle.location=(-935,-i*240)
    angle.operation=op
    link(axes.outputs[i*2],angle.inputs[0])
    if i==0: link(axes.outputs[1],angle.inputs[1])
    remap=nodes.new('ShaderNodeMath')
    remap.location=(-740,-i*240)
    remap.operation='MULTIPLY_ADD'
    link(angle.outputs[0],remap.inputs[0])
    remap.inputs[1].default_value=scale
    remap.inputs[2].default_value=bias
    link(remap.outputs[0],uv.inputs[i])
uv.location=(-550,0)
env.location=(-350,0)
link(uv.outputs[0],env.inputs['Vector'])
link(env.outputs[0],nodes.get('Background').inputs[0])
bpy.ops.object.light_add(type='SUN',location=(0,100,140))
sun=bpy.context.object
sun.rotation_euler=Vector((.065,-1,-.24)).to_track_quat('-Z','Y').to_euler()
sun.data.energy=5
sun.data.color=(1,.62,.31)
sun.data.angle=.06
bpy.ops.object.camera_add(location=(88,-211,48))
cam=bpy.context.object
cam.rotation_euler=(Vector((-8,0,77))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.lens=26
cam.data.clip_end=20000
sc.camera=cam
sc.render.engine='CYCLES'
sc.cycles.samples=32
sc.cycles.use_denoising=True
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        area.spaces.active.region_3d.view_perspective='CAMERA'
        area.spaces.active.overlay.show_overlays=False
        area.spaces.active.shading.color_type='MATERIAL'
        area.spaces.active.clip_end=20000
        area.spaces.active.shading.light='STUDIO'
        area.spaces.active.shading.show_cavity=True
sc.render.resolution_x=1920
sc.render.resolution_y=1080
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(base/'blender/Starbase.blend'),compress=True)
