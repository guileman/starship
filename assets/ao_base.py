import json,struct,numpy as np,math,sys,time
import bpy
from mathutils.bvhtree import BVHTree
from mathutils import Vector
d=open('/home/claude/starship/assets/starbase_model.glb','rb').read()
jl=struct.unpack('<I',d[12:16])[0]; J=json.loads(d[20:20+jl]); B=d[20+jl+8:]
print(J.get('extensionsUsed'))
def acc(i):
    a=J['accessors'][i]; bv=J['bufferViews'][a['bufferView']]
    n={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]; t={5126:'f4',5125:'u4',5123:'u2',5121:'u1',5122:'i2',5120:'i1'}[a['componentType']]
    off=bv.get('byteOffset',0)+a.get('byteOffset',0); st=bv.get('byteStride')
    sz=np.dtype(t).itemsize*n
    if st and st!=sz: return np.stack([np.frombuffer(B,t,n,off+k*st) for k in range(a['count'])])
    return np.frombuffer(B,t,a['count']*n,off).reshape(-1,n)
P={};I={};N={}
for nd in J['nodes']:
    if 'mesh' in nd and nd['name'] in('olm','tower_found','tower_cols','olm_feed'):
        print(nd['name'],{k:v for k,v in nd.items() if k not in('mesh','name')})
        pr=J['meshes'][nd['mesh']]['primitives']; assert len(pr)==1; pr=pr[0]
        P[nd['name']]=acc(pr['attributes']['POSITION']).astype('f8'); I[nd['name']]=acc(pr['indices']).reshape(-1,3).astype(int)
        N[nd['name']]=acc(pr['attributes']['NORMAL']).astype('f8') if 'NORMAL' in pr['attributes'] else None
V=[];F=[];o=0
for k in P: V+=P[k].tolist(); F+=(I[k]+o).tolist(); o+=len(P[k])
# suelo para que las piezas bajas también reciban oclusión desde abajo
V+=[[-90,0,-90],[90,0,-90],[90,0,90],[-90,0,90]]; F+=[[o,o+1,o+2],[o,o+2,o+3]]
bvh=BVHTree.FromPolygons(V,F)
def dirs(n):
    k=np.arange(n)+.5; r=np.sqrt(k/n); a=math.pi*(1+5**.5)*k
    return np.stack([r*np.cos(a),r*np.sin(a),np.sqrt(1-r*r)],1)
def aoAt(p,n,D,R,eps):
    n=n/ (np.linalg.norm(n)+1e-9); t=np.cross(n,[0,1,0] if abs(n[1])<.9 else [1,0,0]); t/=np.linalg.norm(t); b=np.cross(n,t)
    W=D@np.stack([t,b,n]); o=Vector((p+n*eps).tolist()); s=0
    for w in W:
        h=bvh.ray_cast(o,Vector(w.tolist()),R)[3]
        if h is None: s+=1
        else: s+=min(1,(h/R))**1.0*.8
    return s/len(W)
D=dirs(40); t0=time.time(); out={}
for k in('olm','olm_feed','tower_cols'):
    v=P[k]; n=N[k]
    if n is None:
        n=np.zeros_like(v); f=I[k]; c=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]])
        for j in range(3): np.add.at(n,f[:,j],c)
    a=np.array([aoAt(v[i],n[i],D,9,.04) for i in range(len(v))]); out[k]=a; print(k,len(a),np.percentile(a,[5,25,50,75,95]).round(2),round(time.time()-t0))
# oclusión sobre el suelo: 120 x 100 m alrededor de la base y la torre (coordenadas del sitio)
W,H=300,250; X0,X1,Z0,Z1=-80,40,-50,50; D2=dirs(56); g=np.zeros((H,W))
for j in range(H):
    for i in range(W):
        g[j,i]=aoAt(np.array([X0+(i+.5)/W*(X1-X0),0.0,Z0+(j+.5)/H*(Z1-Z0)]),np.array([0,1.,0]),D2,45,.06)
print('suelo',np.percentile(g,[1,10,50,90]).round(2),round(time.time()-t0))
from PIL import Image
Image.fromarray((g*255).clip(0,255).astype('u1')).save('/tmp/ao/suelo.png')
b=b''.join((out[k]*255).clip(0,255).astype('u1').tobytes() for k in('olm','olm_feed','tower_cols')); open('/tmp/ao/vert.bin','wb').write(b); print({k:len(v) for k,v in out.items()},len(b))
