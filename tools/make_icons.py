"""アイコンを作り直す：python3 tools/make_icons.py（Chromeで描いて書き出す）"""
import os; from playwright.sync_api import sync_playwright; from _common import ROOT, launch, serve
srv = serve(ROOT, 8794)
JS = """async()=>{const {texture}=await import('/src/textures.js');const A=await import('/src/art.js');const c=document.createElement('canvas');c.width=c.height=1024;const g=c.getContext('2d');
const L=[['soil',0],['sand',.24],['ice',.44],['rock',.63],['abyss',.81]];for(const [k,y] of L){g.save();g.beginPath();g.moveTo(0,y*1024);for(let x=0;x<=1024;x+=32)g.lineTo(x,y*1024+(y?Math.sin(x/150+y*20)*20:0));g.lineTo(1024,1024);g.lineTo(0,1024);g.clip();const p=g.createPattern(texture(k),'repeat');p.setTransform(new DOMMatrix([1.5,0,0,1.5,0,y*1024]));g.fillStyle=p;g.fillRect(0,0,1024,1024);g.restore()}
g.fillStyle='#0a0705';g.beginPath();g.moveTo(330,0);g.lineTo(694,0);g.lineTo(676,560);g.quadraticCurveTo(512,900,348,560);g.fill();const r=g.createRadialGradient(512,430,20,512,430,430);r.addColorStop(0,'#ffcf8acc');r.addColorStop(1,'#ffcf8a00');g.fillStyle=r;g.fillRect(0,0,1024,1024);
g.fillStyle='#ffd21f';g.fillRect(0,0,1024,1024);g.save();g.beginPath();g.rect(0,0,1024,90);g.rect(0,934,1024,90);g.clip();g.fillStyle='#141414';for(let x=-200;x<1200;x+=170){g.beginPath();g.moveTo(x,90);g.lineTo(x+85,90);g.lineTo(x+175,0);g.lineTo(x+90,0);g.fill();g.beginPath();g.moveTo(x,1024);g.lineTo(x+85,1024);g.lineTo(x+175,934);g.lineTo(x+90,934);g.fill()}g.restore();g.save();g.translate(512,520);g.rotate(-.62);g.scale(350,350);A.pick(g,3);g.restore();const o={};for(const s of [1024,512,192,180]){const d=document.createElement('canvas');d.width=d.height=s;const q=d.getContext('2d');q.imageSmoothingQuality='high';q.drawImage(c,0,0,s,s);o[s]=d.toDataURL('image/png').split(',')[1]}return o}"""
import base64
with sync_playwright() as p:
    b = launch(p); pg = b.new_page(service_workers='block'); pg.goto('http://127.0.0.1:8794/index.html'); o = pg.evaluate(JS); b.close()
for s, f in (('512', 'icon-512.png'), ('192', 'icon-192.png'), ('180', 'apple-touch-icon.png')): open(os.path.join(ROOT, f), 'wb').write(base64.b64decode(o[s]))
srv.shutdown(); print('ok')
