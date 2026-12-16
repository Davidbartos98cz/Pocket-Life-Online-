import sys,re,os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
city=open(os.path.join(ROOT,'src','city3d.js')).read()
CSS='''
#v3d{position:fixed;inset:0;z-index:30;background:#070b1a;display:none}
#v3d.on{display:block}
#v3cv{position:absolute;inset:0;width:100%;height:100%;display:block}
#v3top{position:absolute;top:0;left:0;right:0;display:flex;justify-content:space-between;align-items:flex-start;gap:8px;padding:calc(10px + env(safe-area-inset-top,0px)) calc(12px + env(safe-area-inset-right,0px)) 14px calc(12px + env(safe-area-inset-left,0px));background:linear-gradient(#000b,#0000);pointer-events:none;color:#f2ead8;font:700 13px system-ui,sans-serif}
#v3hud{display:flex;flex-wrap:wrap;gap:4px 12px;text-shadow:0 1px 3px #000}
#v3x{pointer-events:auto;background:#10131fcc;color:#f2ead8;border:1.5px solid #fbb52b;border-radius:10px;padding:8px 14px;font:800 14px system-ui,sans-serif;cursor:pointer;white-space:nowrap}
#v3bot{position:absolute;left:0;right:0;bottom:0;display:grid;justify-items:center;gap:10px;padding:14px calc(14px + env(safe-area-inset-right,0px)) calc(16px + env(safe-area-inset-bottom,0px)) calc(14px + env(safe-area-inset-left,0px));background:linear-gradient(#0000,#000b);pointer-events:none}
#v3hint{color:#d7dcea;font:600 13px system-ui,sans-serif;text-align:center;text-shadow:0 1px 3px #000}
#v3go{pointer-events:auto;background:linear-gradient(#ffc84a,#fbb52b);color:#1b1305;border:0;border-radius:12px;padding:14px 26px;font:800 17px system-ui,sans-serif;cursor:pointer;box-shadow:0 6px 24px #fbb52b55}
#v3go[hidden]{display:none}
#v3r{display:flex;gap:6px;align-items:flex-start}
#v3q{pointer-events:auto;background:#10131fcc;color:#cfd6ea;border:1.5px solid #5a6488;border-radius:10px;padding:8px 10px;font:700 12px system-ui,sans-serif;cursor:pointer;white-space:nowrap;font-variant-numeric:tabular-nums}
#v3qp{display:none;position:absolute;top:calc(52px + env(safe-area-inset-top,0px));right:calc(12px + env(safe-area-inset-right,0px));pointer-events:auto;background:#10131ff2;border:1.5px solid #5a6488;border-radius:12px;padding:10px;width:230px;color:#e8e0cc;font:600 13px system-ui,sans-serif;box-shadow:0 8px 30px #000a;z-index:2}
#v3qp.on{display:block}
#v3job{pointer-events:auto;background:#10131fcc;color:#f2ead8;border:1.5px solid #ffd23a;border-radius:10px;padding:7px 10px;font:700 14px system-ui,sans-serif;cursor:pointer}
#v3l{min-width:0;flex:1}
#v3jt{display:none;margin-top:8px;width:max-content;pointer-events:auto;cursor:pointer;background:#10131fe0;color:#f2ead8;border:2px solid #ffd23a;border-radius:10px;padding:6px 10px;font:700 13px system-ui,sans-serif;max-width:62vw;text-shadow:0 1px 2px #000}
#v3jt small{color:#cfd6ea;font-weight:600}
#v3jt.hot{animation:jth .6s infinite alternate}@keyframes jth{to{background:#5a1410e0}}
#v3pf{pointer-events:auto;background:#10131fcc;color:#f2ead8;border:1.5px solid #5a6488;border-radius:10px;padding:7px 10px;font:700 14px system-ui,sans-serif;cursor:pointer}
#v3ch{position:absolute;left:50%;top:50%;width:22px;height:22px;margin:-11px 0 0 -11px;border:2px solid #fff9;border-radius:50%;pointer-events:none;display:none;box-shadow:0 0 0 1px #0006}
#v3ch:after{content:"";position:absolute;left:50%;top:50%;width:4px;height:4px;margin:-2px;background:#ff5a4a;border-radius:50%}
#v3ch.on{display:block}
#v3pad{position:absolute;left:calc(14px + env(safe-area-inset-left,0px));bottom:calc(104px + env(safe-area-inset-bottom,0px));width:168px;height:168px;display:grid;grid-template-columns:repeat(3,56px);grid-template-rows:repeat(3,56px);z-index:1;touch-action:none;user-select:none;-webkit-user-select:none}
#v3pad button{pointer-events:auto;touch-action:none;border:2px solid #ffffff40;background:#10131fb8;color:#f2ead8;border-radius:14px;font:700 22px system-ui,sans-serif;cursor:pointer;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none}
#v3pad button.on{background:#fbb52bd8;color:#1b1305;border-color:#fbb52b}
#v3pad [data-d=u]{grid-column:2;grid-row:1}#v3pad [data-d=l]{grid-column:1;grid-row:2}#v3pad [data-d=r]{grid-column:3;grid-row:2}#v3pad [data-d=d]{grid-column:2;grid-row:3}
#v3act{position:absolute;right:calc(16px + env(safe-area-inset-right,0px));bottom:calc(92px + env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;align-items:center;gap:12px;z-index:1}
#v3act button{pointer-events:auto;border-radius:50%;cursor:pointer;touch-action:manipulation}
#v3wp{width:62px;height:62px;background:#10131fdd;color:#fff;border:2px solid #fbb52b;font:700 26px system-ui,sans-serif}
#v3fire{width:84px;height:84px;background:radial-gradient(#e0402a,#9a1a10);color:#fff;border:3px solid #ffb0a0;font:800 34px system-ui,sans-serif;box-shadow:0 6px 20px #e0402a66}
#v3fire[hidden]{display:none}
#v3fire:active{transform:scale(.93)}
#ntxt .pf{display:block;margin:4px 0}
#ntxt .pfbar{display:block;height:8px;border-radius:5px;background:#2a3150;overflow:hidden;margin:3px 0 8px}
#ntxt .pfbar i{display:block;height:100%;background:linear-gradient(90deg,#fbb52b,#e0402a)}
#ntxt .pfg{display:grid;grid-template-columns:1fr 1fr;gap:4px 12px;margin-top:6px}
#v3qp p{margin:0 0 8px;color:#9aa3bd;font-size:12px;line-height:1.35}
#v3qp button{display:block;width:100%;text-align:left;margin:4px 0;background:#1b2238;color:#f2ead8;border:1.5px solid #2c3554;border-radius:9px;padding:9px 10px;font:700 13px system-ui,sans-serif;cursor:pointer}
#v3qp button.sel{border-color:#fbb52b;background:#2a2412}
#v3qp button small{display:block;color:#9aa3bd;font-weight:500;font-size:11px;margin-top:2px}
#v3mini{position:absolute;top:calc(58px + env(safe-area-inset-top,0px));right:calc(10px + env(safe-area-inset-right,0px));width:132px;height:132px;border-radius:50%;opacity:.96;touch-action:none;filter:drop-shadow(0 3px 6px rgba(0,0,0,.6))}#v3mini.big{position:fixed;top:50%;left:50%;right:auto;width:min(94vw,80vh);height:min(94vw,80vh);transform:translate(-50%,-50%);opacity:1;z-index:40}
#v3out{pointer-events:auto;background:#b23a2acc;color:#fff;border:0;border-radius:12px;padding:12px 22px;font:800 16px system-ui,sans-serif;cursor:pointer}
#v3out[hidden]{display:none}
#npcd{position:fixed;left:0;right:0;bottom:0;z-index:35;display:none;background:linear-gradient(#141c33,#0c1121);border-top:3px solid #b8862f;border-radius:18px 18px 0 0;padding:14px 14px calc(14px + env(safe-area-inset-bottom,0px));max-height:75vh;overflow:auto;box-shadow:0 -10px 40px #000a}
#npcd.on{display:block}
#nhead{display:flex;gap:10px;align-items:center;margin-bottom:8px}
#nhead small{display:block;color:#9aa3bd;font-size:12px}
#ntxt{color:#e8e0cc;font-size:14px;margin:0 0 10px;line-height:1.4}
'''
MARK='''<div id="v3d" aria-label="3D město"><canvas id="v3cv"></canvas><div id="v3top"><div id="v3l"><div id="v3hud"></div><div id="v3jt"></div></div><div id="v3r"><button id="v3job" aria-label="Zakázky">📱</button><button id="v3pf" aria-label="Profil zločince">📁</button><button id="v3q" aria-label="Kvalita grafiky">⚙️ --</button><button id="v3x">✕ Zavřít 3D</button></div><div id="v3qp"></div></div><canvas id="v3mini" width="260" height="260"></canvas><div id="v3ch"></div><div id="v3pad" aria-label="Šipky pohybu"><button data-d="u" aria-label="Dopředu">▲</button><button data-d="l" aria-label="Doleva">◀</button><button data-d="r" aria-label="Doprava">▶</button><button data-d="d" aria-label="Dozadu">▼</button></div><div id="v3act"><button id="v3fire" hidden aria-label="Útok">💥</button><button id="v3wp" aria-label="Zbraň">✋</button></div><div id="v3bot"><button id="v3out" hidden>🚪 Vystoupit</button><button id="v3go" hidden></button><div id="v3hint">Klepni na budovu nebo na minimapu a dojdeš tam. Tahem prstu se rozhlédneš.</div></div></div><div id="npcd"><div id="nhead"></div><p id="ntxt"></p><div id="nbtn"></div></div>
'''
GLUE=open(os.path.join(ROOT,'src','glue3.js')).read()
import subprocess,os,hashlib
def MINI(code):
    try:
        h=__import__('tempfile').gettempdir()+'/min_'+hashlib.md5(code.encode()).hexdigest()+'.js'
        if os.path.exists(h):return open(h).read()
        import tempfile;T=tempfile.gettempdir();open(T+'/_in.js','w').write(code)
        subprocess.check_call(['npx','--no-install','terser',T+'/_in.js','-c','passes=2','-m','-o',T+'/_out.js'],cwd=ROOT,stderr=subprocess.DEVNULL)
        r=open(T+'/_out.js').read()
        if '</script' in r:return code
        open(h,'w').write(r);return r
    except Exception as e:
        print('minify skipped',e);return code

def unpatch(s):
    if 'id="v3d"' not in s: return s
    a=s.index('\n#v3d{position:fixed');b=s.index('#v3go[hidden]{display:none}\n')+len('#v3go[hidden]{display:none}\n')
    m=s.find('#v3mini{position:absolute');
    if m!=-1 and m>b: b=s.index('\n',m)+1
    n=s.find('#ntxt{');
    if n!=-1: b=max(b,s.index('\n',n)+1)
    s=s[:a]+s[b:]
    a=s.index('<div id="v3d" aria-label');b=s.index('\n',a)+1
    s=s[:a]+s[b:]
    s=s.replace('<button class="loc" id="b3d" aria-label="3D město">🧭 3D</button>','').replace('<button class="loc" id="bprof" aria-label="Profil zločince">📁 Profil</button>','')
    k=s.find('<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js')
    a=k if k!=-1 else s.index('<!--c3d-->');b=s.index('</body>')
    s=s[:a]+s[b:]
    return s
def patch(path):
    s=unpatch(open(path).read())
    assert s.count('</style>')>=1
    s=s.replace('</style>',CSS+'</style>',1)
    a='<script>\nlet room=null'
    assert s.count(a)==1,path
    s=s.replace(a,MARK+a,1)
    b='<button class="loc" id="mbtn"'
    assert s.count(b)==1
    s=s.replace(b,'<button class="loc" id="b3d" aria-label="3D město">🧭 3D</button><button class="loc" id="bprof" aria-label="Profil zločince">📁 Profil</button>'+b,1)
    assert s.count('</body>')==1
    s=s.replace('</body>','<!--c3d--><script>\n'+MINI(city+GLUE)+'</script>\n</body>',1)
    open(path,'w').write(s);print(path,'patched',len(s))
for p in (sys.argv[1:] or [os.path.join(ROOT,'index.html')]):patch(p)
