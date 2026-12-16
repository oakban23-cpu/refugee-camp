"""Black-box tests against an isolated Node process with two temporary directories."""
import gzip,json,os,socket,subprocess,time,tempfile,urllib.request,urllib.error
from pathlib import Path
from contextlib import contextmanager
ROOT=Path(__file__).resolve().parents[2]

@contextmanager
def run(data,backup):
    with socket.socket() as s:
        s.bind(('127.0.0.1',0))
        port=s.getsockname()[1]
    proc=subprocess.Popen(['node','server.js'],cwd=ROOT,env=dict(os.environ,
        DATA_DIR=str(data),SAVE_BACKUP_DIR=str(backup),PORT=str(port)))
    base=f'http://127.0.0.1:{port}'
    try:
        for _ in range(200):
            try:
                if urllib.request.urlopen(base+'/health').read()==b'ok':break
            except OSError:time.sleep(.025)
        else:raise RuntimeError('startup failed')
        def post(action,payload,status=200):
            try:res=urllib.request.urlopen(base+'/api/acc/'+action,json.dumps(payload).encode())
            except urllib.error.HTTPError as e:res=e
            obj=json.load(res)
            assert res.status==status,(action,res.status,obj.get('err'),obj.get('reason'))
            return obj
        yield base,post,proc
    finally:
        if proc.poll() is None:proc.terminate()
        proc.wait(timeout=6)

def page(url):
    html=(ROOT/'public/index.html').read_bytes()
    for ae in ['br','gzip','br;q=0, gzip;q=0']:
        res=urllib.request.urlopen(urllib.request.Request(url,headers={'Accept-Encoding':ae}))
        data=res.read()
        if ae=='br':assert res.headers['Content-Encoding']=='br' and data==(ROOT/'public/index.html.br').read_bytes()
        elif ae=='gzip':assert gzip.decompress(data)==html
        else:assert data==html
        try:urllib.request.urlopen(urllib.request.Request(url,headers={'If-None-Match':res.headers['ETag']}))
        except urllib.error.HTTPError as e:assert e.code==304 and not e.read()
        else:raise AssertionError('missed cache')

with tempfile.TemporaryDirectory() as tmp:
    data,backup=Path(tmp)/'game',Path(tmp)/'copy'
    user=dict(a='test123',pin='8314')
    save=Path('saves/test123.json')
    char=dict(cls='melee',lv=3,xp=2,gold=1234,inv=dict(hp=3),bag=[dict(sl='w',L=2,u=0,r=1,st=dict(dm=.07))])
    with run(data,backup) as (url,post,proc):
        page(url)
        auth=dict(a=user['a'],t=post('register',user)['t'])
        payload=dict(auth,r=0,data=dict(chars=dict(melee=char)))
        assert post('save',payload)['rev']==1
        assert (data/save).read_bytes()==(backup/save).read_bytes()
        proc.kill()
        proc.wait()
    (data/'accounts.json').unlink()
    (data/save).write_text('{')
    with run(data,backup) as (_,post,proc):
        assert post('load',auth)['data']==payload['data']
        payload['r']=1
        for bad in [dict(gold=-1),dict(gold=5000000),dict(lv=95),dict(xp=999999),dict(inv=dict(mp=1000)),dict(bag=[dict(sl='a',L=22,r=6,u=30,st=dict(dm=500))])]:
            q=dict(payload,data=dict(chars=dict(melee={**char,**bad})))
            assert post('save',q,422)['err']=='invalidSave'
        assert post('load',auth)['rev']==1
        assert post('save',payload)['rev']==2
        (data/save).unlink()
        assert post('load',auth)['rev']==2
        (data/save).write_text('broken')
        (backup/save).write_text('broken')
        assert post('load',auth)['rev']==1
        for folder in (data,backup):
            (folder/save).write_text('broken')
        (data/(str(save)+'.bak')).unlink()
        post('load',auth,503)
        time.sleep(1.55)
        post('save',payload,503)
        assert (data/save).read_text()=='broken'
        assert post('delete',dict(auth,confirm=user['a'],pin=user['pin']))['ok']
        for folder in (data,backup):
            assert not (folder/save).exists()
            assert user['a'] not in json.loads((folder/'accounts.json').read_text())
print('HTTP compression, cache, crash recovery, validation, corruption handling and account deletion OK')
