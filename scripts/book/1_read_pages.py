import re, os, subprocess, collections, sys
from multiprocessing import Pool
from PIL import Image
ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..'))
PDF={'Vol 1':'Қазақ елі тарихы 1 том.pdf','Vol 2':'Қазақ елі тарихы 2 том.pdf','Vol 3':'Қазақ елі тарихы 3 том.pdf','Vol 4':'Kazakhstan_History_Vol4_compressed.pdf'}
OUT='/tmp/book'
def needed():
    s=open(ROOT+'/src/data/questions.ts',encoding='utf8').read()
    rows=re.findall(r"question\('([^']+)', (?:'(?:[^'\\]|\\.)*'|\"[^\"]*\"), '([^']+)', '([^']*)', '([^']*)'",s)
    pages=collections.defaultdict(set)
    for id,vol,bp,pp in rows:
        if vol not in PDF: continue
        for a,z in re.findall(r'(\d+)(?:[–-](\d+))?',pp):
            pages[vol]|=set(range(int(a),int(z or a)+1))
    return [(v,p) for v in sorted(pages) for p in sorted(pages[v])]
def work(job):
    vol,p=job; k='v'+vol[-1]
    os.makedirs(f'{OUT}/raw/{k}',exist_ok=True); os.makedirs(f'{OUT}/img/{k}',exist_ok=True); os.makedirs(f'{OUT}/tmp',exist_ok=True)
    txt=f'{OUT}/raw/{k}/{p:03d}.txt'
    ext='jpg' if k=='v4' else 'webp'
    img=f'{OUT}/img/{k}/{p:03d}.{ext}'
    if os.path.exists(txt): return 'skip'
    base=f'{OUT}/tmp/{k}-{p}'
    try:
        if k=='v4':
            if not os.path.exists(img):
                subprocess.run(['pdfimages','-j','-f',str(p),'-l',str(p),f'{ROOT}/{PDF[vol]}',base],check=True)
                os.replace(base+'-000.jpg',img)
            # Volume 4 is a phone photo with glare: enlarge and threshold locally before reading.
            import cv2
            g=cv2.imread(img,0); g=cv2.resize(g,None,fx=3,fy=3,interpolation=cv2.INTER_CUBIC)
            png=base+'.png'; cv2.imwrite(png,cv2.adaptiveThreshold(g,255,cv2.ADAPTIVE_THRESH_GAUSSIAN_C,cv2.THRESH_BINARY,51,18))
        else:
            subprocess.run(['pdftoppm','-r','300','-f',str(p),'-l',str(p),'-gray','-png','-singlefile',f'{ROOT}/{PDF[vol]}',base],check=True)
            png=base+'.png'
            im=Image.open(png); w=1100; im.resize((w,round(im.height*w/im.width)),Image.LANCZOS).save(img,'WEBP',quality=50,method=5)
        r=subprocess.run(['tesseract',png,'-','-l','kaz','--psm','3' if k!='v4' else '4'],capture_output=True,text=True,env={**os.environ,'OMP_THREAD_LIMIT':'1'})
        open(txt,'w',encoding='utf8').write(r.stdout)
        os.remove(png)
        return 'ok'
    except Exception as e:
        return f'ERR {vol} {p} {e}'
if __name__=='__main__':
    jobs=needed(); print(len(jobs),flush=True)
    with Pool(7) as pool:
        for i,r in enumerate(pool.imap_unordered(work,jobs)):
            if r.startswith('ERR'): print(r,flush=True)
            if i%100==0: print(i,flush=True)
    print('DONE',flush=True)
