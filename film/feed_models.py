import json,subprocess,os
from concurrent.futures import ThreadPoolExecutor
def c(u,p): 
    os.makedirs(os.path.dirname(p),exist_ok=True); subprocess.run(['curl','-sfL','-m','60','-o',p,u],check=True)
for m in ('digital_wrist_watch','gamepad','Camera_01','round_spectacles','modified_thermos'):
    j=json.loads(subprocess.run(['curl','-sL','-m','30',f'https://api.polyhaven.com/files/{m}'],capture_output=True,text=True).stdout)
    g=j['gltf']['1k']['gltf']; J=[(g['url'],f'models/{m}/{m}.gltf')]+[(v['url'],f'models/{m}/{k}') for k,v in g['include'].items()]
    with ThreadPoolExecutor(3) as e: list(e.map(lambda a:c(*a),J))
    print(m,len(J),sum(os.path.getsize(a[1]) for a in J)//1024,'KB')
