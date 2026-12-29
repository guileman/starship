# Materiales de suelo repetibles (4 × 4 m, 1024²) modelados y renderizados con Cycles: arena, matorral, barro agrietado, grava compactada.
# Uso: python suelos.py salida_dir [resolución]   → <n>_col.png (color × oclusión), <n>_nor.png (normal), <n>_alt.png (altura)
import bpy, math, random, sys, numpy as np
from mathutils import Vector, noise, Matrix
OUT=sys.argv[-2] if len(sys.argv)>2 else sys.argv[-1]; RES=int(sys.argv[-1]) if sys.argv[-1].isdigit() else 1024; L=4.0
def per(x,y,f,seed=0,oct=4):       # ruido periódico en el parche (toro en 4D aproximado con mezcla de 4 copias)
    s=0;a=1;t=0
    for o in range(oct):
        n=max(1,round(L*f)); u=x/L; v=y/L
        def N(i,j): return noise.noise(Vector((u*n+i*n+seed*17.3,v*n+j*n+seed*5.1,seed*3.7+o)))
        w=N(0,0)*(1-u)*(1-v)+N(-1,0)*u*(1-v)+N(0,-1)*(1-u)*v+N(-1,-1)*u*v; w/=math.sqrt(((1-u)**2+u*u)*((1-v)**2+v*v))
        s+=a*w;t+=a;a*=.5;f*=2
    return s/t
def clean():
    bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=20; sc.cycles.use_denoising=False; sc.cycles.max_bounces=0
    sc.render.resolution_x=sc.render.resolution_y=RES; sc.view_settings.view_transform='Raw'; sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_depth='16'; sc.render.image_settings.color_mode='RGB'; sc.render.film_transparent=False; sc.cycles.pixel_filter_type='BOX'
    c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.ortho_scale=L; o=bpy.data.objects.new('c',c); o.location=(L/2,L/2,5); sc.collection.objects.link(o); sc.camera=o; return sc
def ground(h,n=420,pad=.35):
    m=round(n*pad/L); N=n+2*m; X=(np.arange(N+1)-m)*L/n; V=[];C={}
    for j in range(N+1):
        for i in range(N+1):
            k=((i-m)%n,(j-m)%n)
            if k not in C: C[k]=h(k[0]*L/n,k[1]*L/n)
            V.append((X[i],X[j],C[k]))
    F=[(j*(N+1)+i,j*(N+1)+i+1,(j+1)*(N+1)+i+1,(j+1)*(N+1)+i) for j in range(N) for i in range(N)]
    me=bpy.data.meshes.new('g'); me.from_pydata(V,[],F); me.polygons.foreach_set('use_smooth',[True]*len(F)); o=bpy.data.objects.new('g',me); bpy.context.scene.collection.objects.link(o); return o
def scatter(protos,items):          # items: (x,y,z,rot,escala,inclinación,proto,color) con copias para que el parche cierre
    for x,y,z,r,s,t,p,mat in items:
        for dx in((0,L) if x<.4 else (0,-L) if x>L-.4 else (0,)):
            for dy in((0,L) if y<.4 else (0,-L) if y>L-.4 else (0,)):
                o=bpy.data.objects.new('i',protos[p][mat]); o.matrix_world=Matrix.Translation((x+dx,y+dy,z))@Matrix.Rotation(r,4,'Z')@Matrix.Rotation(t,4,'X')@Matrix.Scale(s,4); bpy.context.scene.collection.objects.link(o)
def mat(col,var=.12,scale=60,ao=.12):    # emisión = color × variación × oclusión
    m=bpy.data.materials.new('m'); m.use_nodes=True; t=m.node_tree; t.nodes.clear(); out=t.nodes.new('ShaderNodeOutputMaterial'); e=t.nodes.new('ShaderNodeEmission'); t.links.new(e.outputs[0],out.inputs[0])
    A=t.nodes.new('ShaderNodeAmbientOcclusion'); A.samples=8; A.inputs['Distance'].default_value=ao; g=t.nodes.new('ShaderNodeNewGeometry'); n=t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=scale; n.inputs['Detail'].default_value=3
    t.links.new(g.outputs['Position'],n.inputs['Vector']); oi=t.nodes.new('ShaderNodeObjectInfo'); ad=t.nodes.new('ShaderNodeMath'); ad.operation='ADD'; t.links.new(n.outputs[0],ad.inputs[0]); t.links.new(oi.outputs['Random'],ad.inputs[1])
    mr=t.nodes.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value=.4; mr.inputs['From Max'].default_value=1.6; mr.inputs['To Min'].default_value=1-var*2; mr.inputs['To Max'].default_value=1+var*2; t.links.new(ad.outputs[0],mr.inputs[0])
    pw=t.nodes.new('ShaderNodeMath'); pw.operation='POWER'; pw.inputs[1].default_value=1.3; t.links.new(A.outputs['AO'],pw.inputs[0]); mu=t.nodes.new('ShaderNodeMath'); mu.operation='MULTIPLY'; t.links.new(mr.outputs[0],mu.inputs[0]); t.links.new(pw.outputs[0],mu.inputs[1])
    vm=t.nodes.new('ShaderNodeVectorMath'); vm.operation='SCALE'; vm.inputs[0].default_value=col; t.links.new(mu.outputs[0],vm.inputs['Scale']); t.links.new(vm.outputs[0],e.inputs[0]); return m
def rock(seed,sub=2):
    me=bpy.data.meshes.new('r'); import bmesh; b=bmesh.new(); bmesh.ops.create_icosphere(b,subdivisions=sub,radius=1); sx,sy,sz=random.uniform(.7,1.2),random.uniform(.7,1.2),random.uniform(.35,.7)
    for v in b.verts: k=1+.35*noise.noise(v.co*1.3+Vector((seed*9,0,0))); v.co=Vector((v.co.x*k*sx,v.co.y*k*sy,v.co.z*k*sz))
    for f in b.faces: f.smooth=True
    b.to_mesh(me); b.free(); return me
def tuft(blades,hmax,spread,w):
    V=[];F=[]
    for b in range(blades):
        a=random.uniform(0,6.283); r=random.random()**.7*spread*.35; x0,y0=r*math.cos(a),r*math.sin(a); a+=random.gauss(0,.6); h=hmax*random.uniform(.45,1); be=random.uniform(.5,1.3)*spread; k=len(V); S=5; wx,wy=-math.sin(a),math.cos(a)
        for i in range(S+1):
            t=i/S; q=w*(1-t**2.2)+.0004; cx=x0+math.cos(a)*be*t**1.6; cy=y0+math.sin(a)*be*t**1.6; z=h*(t-.45*t**2.6)
            V+= [(cx-wx*q,cy-wy*q,z),(cx+wx*q,cy+wy*q,z)]
        F+=[(k+2*i,k+2*i+1,k+2*i+3,k+2*i+2) for i in range(S)]
    me=bpy.data.meshes.new('t'); me.from_pydata(V,[],F); return me
def withmats(me,ms):
    r=[]
    for m in ms: c=me.copy(); c.materials.clear(); c.materials.append(m); r.append(c)
    return r
def shoot(name,zlo,zhi):
    sc=bpy.context.scene; sc.render.filepath=f'{OUT}/{name}_col.png'; bpy.ops.render.render(write_still=True)
    for kind in('nor','alt'):
        m=bpy.data.materials.new(kind); m.use_nodes=True; t=m.node_tree; t.nodes.clear(); out=t.nodes.new('ShaderNodeOutputMaterial'); e=t.nodes.new('ShaderNodeEmission'); t.links.new(e.outputs[0],out.inputs[0]); g=t.nodes.new('ShaderNodeNewGeometry')
        if kind=='nor':      # la cara vista siempre apunta hacia arriba
            s=t.nodes.new('ShaderNodeVectorMath'); s.operation='MULTIPLY_ADD'; s.inputs[1].default_value=(.5,.5,.5); s.inputs[2].default_value=(.5,.5,.5); t.links.new(g.outputs['Normal'],s.inputs[0]); t.links.new(s.outputs[0],e.inputs[0])
        else:
            s=t.nodes.new('ShaderNodeSeparateXYZ'); t.links.new(g.outputs['Position'],s.inputs[0]); r=t.nodes.new('ShaderNodeMapRange'); r.inputs[1].default_value=zlo; r.inputs[2].default_value=zhi; t.links.new(s.outputs[2],r.inputs[0]); t.links.new(r.outputs[0],e.inputs[0])
        sc.view_layers[0].material_override=m; sc.cycles.samples=12; sc.render.filepath=f'{OUT}/{name}_{kind}.png'; bpy.ops.render.render(write_still=True)
    print('LISTO',name,flush=True)
R=random.uniform
def pebbles(n,smin,smax,h,ms,np_=14): return [(x:=R(0,L),y:=R(0,L),h(x,y)+R(-.3,.3)*(s:=smin*(smax/smin)**(random.random()**2.2))*.5,R(0,6.28),s,R(-.3,.3),random.randrange(np_),random.randrange(ms)) for _ in range(n)]
random.seed(4)
# 1 arena: ondulación del viento, grumos, conchillas y ramitas
clean(); hf=lambda x,y:.018*math.sin((x*2+per(x,y,.5,1,2)*2.2)*2*math.pi*5/L*1.0+0)*(.6+.8*per(x,y,.6,2,2))+.05*per(x,y,.5,3)+.006*per(x,y,9,4)
g=ground(hf); g.data.materials.append(mat((.62,.54,.40),.1,220,.05)); P=[withmats(rock(i),[mat((.72,.66,.55),.2),mat((.42,.36,.28),.2),mat((.85,.82,.75),.1)]) for i in range(14)]
scatter(P,pebbles(5200,.0025,.022,hf,3)); shoot('arena',-.09,.09)
# 2 matorral: suelo seco con matas de pasto costero, hojarasca
clean(); hf=lambda x,y:.07*per(x,y,.7,5)+.012*per(x,y,7,6); g=ground(hf); g.data.materials.append(mat((.40,.33,.23),.22,90,.12))
P=[withmats(rock(i,1),[mat((.45,.38,.28),.2),mat((.30,.25,.18),.2)]) for i in range(8)]; scatter(P,pebbles(1800,.004,.025,hf,2,8))
gm=[mat((.27,.29,.12),.3,30,.16),mat((.45,.41,.20),.28,30,.16),mat((.19,.24,.10),.3,30,.16),mat((.60,.52,.32),.2,30,.16)]; T=[withmats(tuft(random.randint(34,60),R(.16,.42),R(.12,.27),R(.0025,.0055)),gm) for i in range(16)]
it=[]
while len(it)<620:
    x,y=R(0,L),R(0,L); d=per(x,y,.8,8,3)
    if d>R(-.35,.18): it.append((x,y,hf(x,y)-.01,R(0,6.28),R(.55,1.35),R(-.15,.15),random.randrange(16),random.choice([0,0,1,1,2,3])))
scatter(T,it); shoot('matorral',-.08,.36)
# 3 barro agrietado: placas con bordes levantados y grietas
clean(); K=11; pts=[[(R(.05,.95),R(.05,.95)) for i in range(K)] for j in range(K)]; tilt=[[(R(-1,1),R(-1,1),R(0,1)) for i in range(K)] for j in range(K)]
def hm(x,y):
    u=x/L*K+.55*per(x,y,1.6,11,3); v=y/L*K+.55*per(x,y,1.6,12,3); i,j=math.floor(u),math.floor(v); D=[]
    for b in(-1,0,1):
        for a in(-1,0,1): p=pts[(j+b)%K][(i+a)%K]; dx,dy=i+a+p[0]-u,j+b+p[1]-v; D.append((math.hypot(dx,dy),dx,dy,(i+a)%K,(j+b)%K))
    D.sort(); e=D[1][0]-D[0][0]; t=tilt[D[0][4]][D[0][3]]; c=min(1,e/.13); return -.035*(1-c)**2+.012*c*max(0,1-e/.5)+.006*(t[0]*D[0][1]+t[1]*D[0][2])+.006*t[2]+.004*per(x,y,10,13)
g=ground(hm,560); g.data.materials.append(mat((.42,.37,.30),.14,120,.05)); P=[withmats(rock(i,1),[mat((.55,.5,.42),.2)]) for i in range(6)]; scatter(P,pebbles(900,.002,.012,hm,1,6)); shoot('barro',-.045,.035)
# 4 grava compactada (explanadas y caminos)
clean(); hf=lambda x,y:.02*per(x,y,.8,15)+.006*per(x,y,12,16); g=ground(hf); g.data.materials.append(mat((.48,.43,.35),.16,160,.05)); P=[withmats(rock(i),[mat((.55,.50,.42),.2),mat((.38,.34,.29),.2),mat((.68,.64,.57),.15),mat((.47,.38,.29),.2)]) for i in range(18)]
scatter(P,pebbles(15000,.004,.034,hf,4,18)); shoot('grava',-.035,.045)
