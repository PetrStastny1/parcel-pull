import json,os,subprocess,sys
def get(u):
    return subprocess.run(['curl','-sS','-m','120','-A','Mozilla/5.0',u],capture_output=True).stdout
def save(u,p):
    os.makedirs(os.path.dirname(p),exist_ok=True)
    if not os.path.exists(p): open(p,'wb').write(get(u))
for a in sys.argv[1:]:
    kind,name=a.split(':')
    j=json.loads(get(f'https://api.polyhaven.com/files/{name}'))
    d=f'ph/{name}'
    if kind=='m':
        g=j['gltf']['1k']['gltf']; save(g['url'],f'{d}/{name}.gltf')
        for k,v in g['include'].items():
            assert '..' not in k and not k.startswith('/')
            save(v['url'],f'{d}/{k}')
    elif kind=='t':
        for m in ('Diffuse','nor_gl','Rough'):
            if m in j: save(j[m]['1k']['jpg']['url'],f'{d}/{m}.jpg')
    elif kind=='h':
        save(j['hdri']['4k']['hdr']['url'],f'{d}/{name}.hdr')
    elif kind=='p':
        save(f'https://cdn.polyhaven.com/asset_img/primary/{name}.png?height=200',f'{d}/thumb.png')
    print(name, subprocess.run(['du','-sh',d],capture_output=True,text=True).stdout.split()[0],flush=True)
