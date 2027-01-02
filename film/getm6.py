import json,os,sys,urllib.request as u
from concurrent.futures import ThreadPoolExecutor as T
def g(url,p):
    os.makedirs(os.path.dirname(p),exist_ok=True)
    if not os.path.exists(p): r=u.Request(url,headers={'User-Agent':'Mozilla/5.0'}); open(p,'wb').write(u.urlopen(r,timeout=60).read())
for n in sys.argv[1:]:
    d=json.loads(u.urlopen(u.Request(f'https://api.polyhaven.com/files/{n}',headers={'User-Agent':'Mozilla/5.0'})).read())['gltf']['2k']['gltf']; J=[(d['url'],f'm2/{n}/{n}.gltf')]+[(v['url'],f'm2/{n}/{k}') for k,v in d['include'].items()]
    with T(8) as e: list(e.map(lambda a:g(*a),J))
    print(n,len(J))
