import base64, re, sys, os
root=os.path.dirname(os.path.abspath(__file__))
src=open(f'{root}/src/index.src.html').read()
core=open(f'{root}/src/sim-core.js').read()
glb=base64.b64encode(open(f'{root}/assets/starbase_model.glb','rb').read()).decode()
out=src.replace('// __SIM_CORE__', core).replace('__GLB_B64__', glb)
open(f'{root}/index.html','w').write(out)
print('index.html', round(len(out)/1e6,2), 'MB')
