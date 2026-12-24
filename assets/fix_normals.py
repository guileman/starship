# Arregla las normales de los GLB: une vértices, orienta las caras de cada pieza, separa cantos vivos (>38°) y guarda normales por vértice.
# Uso: python fix_normals.py entrada.glb salida.glb [ao.bin]   (posiciones en 16 bits y normales en 8 bits para que no crezca el archivo)
import json,struct,sys,numpy as np
from collections import defaultdict
A=np.cos(np.radians(38))
def read(p):
    d=open(p,'rb').read(); jl=struct.unpack('<I',d[12:16])[0]; J=json.loads(d[20:20+jl]); B=d[28+jl:]
    def acc(i):
        a=J['accessors'][i]; bv=J['bufferViews'][a['bufferView']]; n={'SCALAR':1,'VEC3':3}[a['type']]; t={5126:'f4',5125:'u4',5123:'u2'}[a['componentType']]
        return np.frombuffer(B,t,a['count']*n,bv.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,n)
    for nd in J['nodes']:
        if 'mesh' in nd:
            pr=J['meshes'][nd['mesh']]['primitives'][0]; yield nd['name'],acc(pr['attributes']['POSITION']).astype('f8'),acc(pr['indices']).reshape(-1,3).astype(int)
def fix(P,F):
    q,first,inv=np.unique(np.round(P,4),axis=0,return_index=True,return_inverse=True); W=inv.ravel()[F]
    ok=(W[:,0]!=W[:,1])&(W[:,1]!=W[:,2])&(W[:,0]!=W[:,2]); n0=len(F); F=F[ok]; W=W[ok]
    a,b,c=q[W[:,0]],q[W[:,1]],q[W[:,2]]; fn=np.cross(b-a,c-a); ar=np.linalg.norm(fn,axis=1); ok=ar>1e-10; F=F[ok];W=W[ok];fn=fn[ok];ar=ar[ok]
    E=defaultdict(list)
    for f,(x,y,z) in enumerate(W.tolist()):
        for u,v in((x,y),(y,z),(z,x)): E[(min(u,v),max(u,v))].append((f,u<v))
    adj=[[] for _ in W]; opened=np.zeros(len(W),bool)
    for l in E.values():
        if len(l)==2: (f,s),(g,t)=l; adj[f].append((g,s==t)); adj[g].append((f,s==t))
        elif len(l)==1: opened[l[0][0]]=True
    flip=np.zeros(len(W),bool); seen=np.zeros(len(W),bool); st={'islas':0,'inv':0}
    for s in range(len(W)):
        if seen[s]: continue
        seen[s]=True; isl=[s]; k=0
        while k<len(isl):
            f=isl[k]; k+=1
            for g,d in adj[f]:
                if not seen[g]: seen[g]=True; flip[g]=flip[f]^d; isl.append(g)
        isl=np.array(isl); st['islas']+=1
        if ar[isl][flip[isl]].sum()>ar[isl].sum()/2: flip[isl]^=True
        if not opened[isl].any() and len(isl)>3:
            sg=np.where(flip[isl],-1,1); cen=q[W[isl]].mean((0,1)); vol=(sg*np.einsum('ij,ij->i',q[W[isl,0]]-cen,np.cross(q[W[isl,1]]-cen,q[W[isl,2]]-cen))).sum()
            if vol<-1e-9: flip[isl]^=True
    st['inv']=int(flip.sum()); st['degen']=n0-len(W)
    W[flip]=W[flip][:,::-1]; F=F.copy(); F[flip]=F[flip][:,::-1]; fn[flip]*=-1; fu=fn/ar[:,None]
    # normal por esquina: promedio (área × ángulo) de las caras vecinas con menos de 38°
    ang=np.zeros(W.shape)
    for i in range(3):
        u=q[W[:,(i+1)%3]]-q[W[:,i]]; v=q[W[:,(i+2)%3]]-q[W[:,i]]; ang[:,i]=np.arccos(np.clip((u*v).sum(1)/(np.linalg.norm(u,axis=1)*np.linalg.norm(v,axis=1)+1e-12),-1,1))
    vf=defaultdict(list)
    for f,t in enumerate(W.tolist()):
        for i,v in enumerate(t): vf[v].append((f,i))
    N=np.zeros((len(W),3,3))
    for v,l in vf.items():
        fs=np.array([x[0] for x in l]); ii=np.array([x[1] for x in l]); U=fu[fs]; w=(np.minimum(ar[fs],1.0)*ang[fs,ii])[:,None]*U; M=(U@U.T)>A; n=M.astype('f8')@w; n/=np.linalg.norm(n,axis=1)[:,None]+1e-12; N[fs,ii]=n
    n8=np.round(N.reshape(-1,3)*127).astype('i1'); key=np.column_stack([W.ravel(),n8]); u,fi,iv=np.unique(key,axis=0,return_index=True,return_inverse=True)
    src=F.ravel()[fi]                       # vértice original (para la AO)
    return q[u[:,0]],u[:,1:].astype('i1'),iv.reshape(-1,3),src,st
def write(p,M):
    B=b'';V=[];Ac=[];Me=[];No=[]
    def add(b,**k):
        nonlocal B; B+=b'\0'*(-len(B)%4); V.append({'buffer':0,'byteOffset':len(B),'byteLength':len(b),**k}); B+=b; return len(V)-1
    for name,P,N,I in M:
        lo=P.min(0); s=np.maximum(P.max(0)-lo,1e-6); q=np.round((P-lo)/s*65535).astype('u2'); q4=np.zeros((len(P),4),'u2'); q4[:,:3]=q; n4=np.zeros((len(P),4),'i1'); n4[:,:3]=N
        Ac.append({'bufferView':add(q4.tobytes(),byteStride=8,target=34962),'componentType':5123,'normalized':True,'count':len(P),'type':'VEC3','min':q.min(0).tolist(),'max':q.max(0).tolist()})
        Ac.append({'bufferView':add(n4.tobytes(),byteStride=4,target=34962),'componentType':5120,'normalized':True,'count':len(P),'type':'VEC3'})
        big=len(P)>65535; Ac.append({'bufferView':add(I.astype('u4' if big else 'u2').tobytes(),target=34963),'componentType':5125 if big else 5123,'count':I.size,'type':'SCALAR'})
        Me.append({'name':name,'primitives':[{'attributes':{'POSITION':len(Ac)-3,'NORMAL':len(Ac)-2},'indices':len(Ac)-1}]}); No.append({'name':name,'mesh':len(Me)-1,'translation':lo.tolist(),'scale':s.tolist()})
    J={'asset':{'version':'2.0'},'extensionsUsed':['KHR_mesh_quantization'],'extensionsRequired':['KHR_mesh_quantization'],'scene':0,'scenes':[{'nodes':list(range(len(No)))}],'nodes':No,'meshes':Me,'accessors':Ac,'bufferViews':V,'buffers':[{'byteLength':len(B)}]}
    j=json.dumps(J,separators=(',',':')).encode(); j+=b' '*(-len(j)%4); B+=b'\0'*(-len(B)%4)
    open(p,'wb').write(struct.pack('<4sII',b'glTF',2,28+len(j)+len(B))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(B),b'BIN\0')+B)
if __name__=='__main__':
    ao=np.frombuffer(open(sys.argv[3],'rb').read(),'u1') if len(sys.argv)>3 else None; off={'olm':(0,31445),'olm_feed':(31445,31461),'tower_cols':(31461,31853)}; out=[];na={}
    for n,P,F in read(sys.argv[1]):
        if n in('ship_engines','booster_engines'): continue      # sin uso: los motores van en archivos aparte
        p,N,I,src,st=fix(P,F); print(f'{n:22s} vért {len(P)}→{len(p)} tris {len(F)}→{len(I)}',st); out.append((n,p,N,I))
        if ao is not None and n in off: a=ao[off[n][0]:off[n][1]]; na[n]=a[src].tobytes()
    write(sys.argv[2],out)
    if na: open(sys.argv[3]+'.new','wb').write(b''.join(na[k] for k in off)); print({k:len(na[k]) for k in off})
