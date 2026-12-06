import bpy,numpy as np,json,struct,io,sys
from PIL import Image
H=1.45
# 1) vertices from decimated GLB via bpy
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath='/tmp/dn/dec.glb')
o=[x for x in bpy.data.objects if x.type=='MESH'][0]
me=o.data; me.calc_loop_triangles()
# split to per-vertex-uv unique vertices
uvl=me.uv_layers.active.data
key={};pos=[];uvs=[];idx=[]
nrm_src=me.vertex_normals if hasattr(me,'vertex_normals') else None
nr=[]
for t in me.loop_triangles:
    for li,vi in zip(t.loops,t.vertices):
        u=uvl[li].uv; k=(vi,round(u[0],5),round(u[1],5))
        if k not in key:
            key[k]=len(pos); p=me.vertices[vi].co; pos.append((p.x,p.z,-p.y)); n=me.vertices[vi].normal; nr.append((n.x,n.z,-n.y)); uvs.append((u[0],1-u[1]))
        idx.append(key[k])
P=np.array(pos,np.float32)*H; N=np.array(nr,np.float32); UV=np.array(uvs,np.float32); I=np.array(idx,np.uint32)
print('verts',len(P),'tris',len(I)//3,'bbox',P.min(0),P.max(0))
# 2) joints (normalised height units * H)
piv={'Body':(0,.46,0),'Head':(0,.585,.0),'ArmLeft':(-.19,.50,0),'LegLeft':(-.085,.26,0),'ArmRight':(.19,.50,0),'LegRight':(.085,.26,0)}
names=list(piv); J=len(names)
def sm(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
y=P[:,1]/H; x=P[:,0]/H
W=np.zeros((len(P),J),np.float32)
head=sm(.56,.62,y)                      # 0 body ->1 head
legs=1-sm(.25,.31,y)                     # 1 leg zone
bx=.168+np.clip(y-.45,0,.12)*.4
armx=sm(bx-.008,bx+.008,np.abs(x))*(y>.262)*(1-sm(.545,.575,y))
armx=np.clip(armx,0,1)
leg=legs*(1-armx)
arm=armx
body=np.clip(1-head-leg-arm,0,1)
left=x<0
W[:,0]=body; W[:,1]=head*(1-arm)
W[:,2]=np.where(left,arm,0); W[:,4]=np.where(~left,arm,0)
W[:,3]=np.where(left,leg,0); W[:,5]=np.where(~left,leg,0)
# 4 strongest, normalise
ji=np.argsort(-W,1)[:,:4].astype(np.uint16); jw=np.take_along_axis(W,ji.astype(np.int64),1); jw=jw/np.maximum(jw.sum(1,keepdims=True),1e-6); jw=jw.astype(np.float32)
# drop triangles that bridge a hand to the hip, they stretch into spikes when the arm moves
ar=(W[:,2]+W[:,4]); T=I.reshape(-1,3); a=ar[T]; mixed=((a.max(1)>.02)&(a.min(1)<.98))&(P[T,1].min(1)/H<.37)
print('dropped',int(mixed.sum())); I=T[~mixed].reshape(-1).astype(np.uint32)
# split the crotch so the legs can swing without tearing the pants
T=I.reshape(-1,3); tx=P[T,0]/H; ty=P[T,1]/H
cro=(tx.min(1)<-.004)&(tx.max(1)>.004)&(ty.max(1)<.255); print('crotch dropped',int(cro.sum())); I=T[~cro].reshape(-1).astype(np.uint32)
# remove tiny floating fragments left by the cut
T=I.reshape(-1,3); _,pid=np.unique(np.round(P,4),axis=0,return_inverse=True); pid=pid.reshape(-1); par=list(range(pid.max()+1)); T=T
def f(a):
    while par[a]!=a: par[a]=par[par[a]]; a=par[a]
    return a
for a,b,c in T: a,b,c=pid[a],pid[b],pid[c]; par[f(a)]=f(b); par[f(b)]=f(c)
root=np.array([f(pid[t[0]]) for t in T]); u,cnt=np.unique(root,return_counts=True); small=set(u[cnt<150].tolist())
keep=np.array([r not in small for r in root]); print('fragments removed',int((~keep).sum())); I=T[keep].reshape(-1).astype(np.uint32)
# 3) texture: basecolor from original, 1024
src=open('/root/.claude/uploads/5ed5b00d-d458-5e8b-8325-e25bcb061b7c/85ea5012-danial_chara.glb','rb').read()
l0=struct.unpack('<I',src[12:16])[0]; js=json.loads(src[20:20+l0]); bo=20+l0+8
bv=js['bufferViews'][0]; img=Image.open(io.BytesIO(src[bo+bv.get('byteOffset',0):bo+bv.get('byteOffset',0)+bv['byteLength']])).convert('RGB')
print('tex',img.size); img=img.resize((1024,1024),Image.LANCZOS); b=io.BytesIO(); img.save(b,'JPEG',quality=86); jpg=b.getvalue(); print('jpg',len(jpg))
# 4) animations from old model
old=open('/home/user/merayap/public/models/chibi/danial.glb','rb').read()
ol=struct.unpack('<I',old[12:16])[0]; oj=json.loads(old[20:20+ol]); obo=20+ol+8
def acc(i):
    a=oj['accessors'][i]; v=oj['bufferViews'][a['bufferView']]; n={'SCALAR':1,'VEC3':3,'VEC4':4}[a['type']]
    off=obo+v.get('byteOffset',0)+a.get('byteOffset',0); return np.frombuffer(old,np.float32,a['count']*n,off).reshape(a['count'],n).copy()
oname={i:n.get('name') for i,n in enumerate(oj['nodes'])}
def qx(a): return np.array([np.sin(a/2),0,0,np.cos(a/2)])
def qz(a): return np.array([0,0,np.sin(a/2),np.cos(a/2)])
def qy(a): return np.array([0,np.sin(a/2),0,np.cos(a/2)])
def qm(p,q):
    x1,y1,z1,w1=p; x2,y2,z2,w2=q
    return np.array([w1*x2+x1*w2+y1*z2-z1*y2, w1*y2-x1*z2+y1*w2+z1*x2, w1*z2+x1*y2-y1*x2+z1*w2, w1*w2-x1*x2-y1*y2-z1*z2])
NK=9
def cyc(T,f,rot=True):
    t=np.linspace(0,T,NK+1).astype(np.float32); ph=2*np.pi*t/T
    return t,np.array([f(p) for p in ph],np.float32)
anims=[]
# Idle: calm breathing, slight head sway, arms hang with a small drift
t,H1=cyc(4.8,lambda p: qm(qy(.07*np.sin(p)),qz(.02*np.sin(p*2))))
_,B1=cyc(4.8,lambda p: qm(qx(.012*np.sin(p*2)),qy(.03*np.sin(p))))
_,AL=cyc(4.8,lambda p: qm(qz(-.03-.02*np.sin(p*2)),qx(.03*np.sin(p))))
_,AR=cyc(4.8,lambda p: qm(qz(.03+.02*np.sin(p*2)),qx(-.03*np.sin(p))))
anims.append(('Idle',[('Head','rotation',t,H1),('Body','rotation',t,B1),('ArmLeft','rotation',t,AL),('ArmRight','rotation',t,AR)]))
# Run: bigger limb swing, arms kept off the hips, forward lean and bounce
T=.5
t,LL=cyc(T,lambda p: qx(-.75*np.sin(p))); _,LR=cyc(T,lambda p: qx(.75*np.sin(p)))
_,AL=cyc(T,lambda p: qm(qz(-.22),qx(.65*np.sin(p)))); _,AR=cyc(T,lambda p: qm(qz(.22),qx(-.65*np.sin(p))))
_,BD=cyc(T,lambda p: qm(qx(.14),qy(.08*np.sin(p))))
_,HD=cyc(T,lambda p: qm(qx(-.08),qy(-.06*np.sin(p))))
pb=np.array([piv['Body']])*H; ph_=np.array([piv['Head']])*H
_,BT=cyc(T,lambda p: pb[0]+np.array([0,.022*abs(np.sin(p)),0])); _,HT=cyc(T,lambda p: ph_[0]+np.array([0,.022*abs(np.sin(p)),0]))
anims.append(('Run',[('ArmLeft','rotation',t,AL),('ArmRight','rotation',t,AR),('LegLeft','rotation',t,LL),('LegRight','rotation',t,LR),('Body','rotation',t,BD),('Head','rotation',t,HD),('Body','translation',t,BT.astype(np.float32)),('Head','translation',t,HT.astype(np.float32))]))
# 5) write glb
blob=bytearray(); views=[]; accs=[]
def add(arr,target=None,**kw):
    while len(blob)%4: blob.append(0)
    views.append({'buffer':0,'byteOffset':len(blob),'byteLength':arr.nbytes,**({'target':target} if target else {})}); blob.extend(arr.tobytes())
    a={'bufferView':len(views)-1,'componentType':kw['ct'],'count':kw['count'],'type':kw['type']}
    if 'mm' in kw: a['min'],a['max']=kw['mm']
    accs.append(a); return len(accs)-1
aP=add(P,34962,ct=5126,count=len(P),type='VEC3',mm=(P.min(0).tolist(),P.max(0).tolist()))
aN=add(N,34962,ct=5126,count=len(N),type='VEC3')
aU=add(UV,34962,ct=5126,count=len(UV),type='VEC2')
aJ=add(ji,34962,ct=5123,count=len(ji),type='VEC4')
aW=add(jw,34962,ct=5126,count=len(jw),type='VEC4')
aI=add(I,34963,ct=5125,count=len(I),type='SCALAR')
ibm=np.zeros((J,16),np.float32)
for i,n in enumerate(names):
    m=np.eye(4,dtype=np.float32); m[:3,3]=-np.array(piv[n])*H; ibm[i]=m.T.reshape(-1)  # column-major
aB=add(ibm,None,ct=5126,count=J,type='MAT4')
while len(blob)%4: blob.append(0)
views.append({'buffer':0,'byteOffset':len(blob),'byteLength':len(jpg)}); blob.extend(jpg); imgView=len(views)-1
nodes=[{'name':n,'translation':[float(c*H) for c in piv[n]]} for n in names]
nodes.append({'name':'DanialMesh','mesh':0,'skin':0}); nodes.append({'name':'DanialRoot','children':list(range(J+1))})
nid={n:i for i,n in enumerate(names)}
animsj=[]
for name,ch in anims:
    smp=[];chs=[]
    for nm,path,tin,tout in ch:
        ti=add(tin.reshape(-1).astype(np.float32),None,ct=5126,count=len(tin),type='SCALAR',mm=([float(tin.min())],[float(tin.max())]))
        vo=add(tout.reshape(-1).astype(np.float32),None,ct=5126,count=len(tout),type='VEC4' if tout.shape[1]==4 else 'VEC3')
        smp.append({'input':ti,'output':vo,'interpolation':'LINEAR'}); chs.append({'sampler':len(smp)-1,'target':{'node':nid[nm],'path':path}})
    animsj.append({'name':name,'samplers':smp,'channels':chs})
g={'asset':{'version':'2.0','generator':'merayap-danial'},'scene':0,'scenes':[{'nodes':[J+1]}],'nodes':nodes,
 'meshes':[{'name':'Danial','primitives':[{'attributes':{'POSITION':aP,'NORMAL':aN,'TEXCOORD_0':aU,'JOINTS_0':aJ,'WEIGHTS_0':aW},'indices':aI,'material':0}]}],
 'skins':[{'joints':list(range(J)),'inverseBindMatrices':aB,'skeleton':0}],
 'materials':[{'name':'Danial','pbrMetallicRoughnessTexture':None,'pbrMetallicRoughness':{'baseColorTexture':{'index':0},'metallicFactor':0.0,'roughnessFactor':0.85}}],
 'textures':[{'source':0,'sampler':0}],'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':33071,'wrapT':33071}],
 'images':[{'bufferView':imgView,'mimeType':'image/jpeg','name':'danial_basecolor'}],
 'accessors':accs,'bufferViews':views,'buffers':[{'byteLength':len(blob)}],'animations':animsj}
del g['materials'][0]['pbrMetallicRoughnessTexture']
jb=json.dumps(g).encode(); jb+=b' '*((4-len(jb)%4)%4)
while len(blob)%4: blob.append(0)
out=sys.argv[-1]
open(out,'wb').write(struct.pack('<III',0x46546C67,2,12+8+len(jb)+8+len(blob))+struct.pack('<II',len(jb),0x4E4F534A)+jb+struct.pack('<II',len(blob),0x004E4942)+bytes(blob))
print('wrote',out,len(blob)//1024,'KB')
print('right arm verts>.5', int((W[:,4]>.5).sum()), 'left', int((W[:,2]>.5).sum()), 'body', int((W[:,0]>.5).sum()), 'head', int((W[:,1]>.5).sum()), 'legs', int((W[:,3]>.5).sum()+(W[:,5]>.5).sum()))
print('arm x range', P[W[:,4]>.5,0].min()/H, P[W[:,4]>.5,0].max()/H, 'y', P[W[:,4]>.5,1].min()/H, P[W[:,4]>.5,1].max()/H)

from PIL import ImageDraw
dbg=Image.new('RGB',(900,600),'white'); d=ImageDraw.Draw(dbg)
for (px,py,pz),w in zip(P,W):
    c=(int(255*(w[2]+w[4])),int(255*(w[1])),int(255*(w[3]+w[5])))
    d.point((450+px/H*800,580-py/H*560),fill=c)
dbg.save('/tmp/dn/w.png')
