# 產生 index.html（圖示用 Lucide 線條圖示，集中放一份）
I={
'book':'<path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/>',
'cal':'<path d="M8 2v4M16 2v4M3 10h18"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="m9 16 2 2 4-4"/>',
'redo':'<path d="M12 5a3 3 0 1 0-5.997.125 4 4 0 0 0-2.526 5.77 4 4 0 0 0 .556 6.588A4 4 0 1 0 12 18Z"/><path d="M12 5a3 3 0 1 1 5.997.125 4 4 0 0 1 2.526 5.77 4 4 0 0 1-.556 6.588A4 4 0 1 1 12 18Z"/><path fill="none" d="M15 13a4.5 4.5 0 0 1-3-4 4.5 4.5 0 0 1-3 4M17.6 6.5a3 3 0 0 0 .4-1.375M6 5.125A3 3 0 0 0 6.4 6.5M6 18a4 4 0 0 1-1.967-.516M19.967 17.484A4 4 0 0 1 18 18"/>',
'chart':'<rect x="3.500" y="13" width="4" height="8" rx="1.500"/><rect x="10" y="8" width="4" height="13" rx="1.500"/><rect x="16.500" y="3" width="4" height="18" rx="1.500"/>',
'bulb':'<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6M10 22h4"/>','x':'<path d="M18 6 6 18M6 6l12 12"/>',
'edit':'<path d="M21.200 6.800a2.800 2.800 0 0 0-4-4L4 16l-1.500 5.500L8 20z"/><path d="m15 5 4 4"/>',
'swap':'<path d="M8 3 4 7l4 4M4 7h16M16 21l4-4-4-4M20 17H4"/>',
'split':'<path d="M16 3h5v5M8 3H3v5M12 22v-8.300a4 4 0 0 0-1.170-2.870L3 3M15 9l6-6"/>',
'gear':'<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
'back':'<path d="m12 19-7-7 7-7M19 12H5"/>','text':'<path d="M8 16H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v3"/><rect x="8" y="8" width="13" height="13" rx="2"/><path d="M11 12h7M14.500 10.500V12M17 12c-.6 2.500-2.500 4.500-5 5.500M12.300 13.500c.8 1.800 2.400 3.200 4.700 4"/>',
'hand':'<path d="M18 11V6a2 2 0 0 0-4 0M14 10V4a2 2 0 0 0-4 0v2M10 10.500V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.800 0-4.500-.86-5.990-2.340l-3.600-3.600a2 2 0 0 1 2.830-2.820L7 15"/>',
'clock':'<path d="M3 12a9 9 0 1 0 9-9 9.750 9.750 0 0 0-6.740 2.740L3 8M3 3v5h5M12 7v5l3.500 2"/>',
'left':'<path d="m15 18-6-6 6-6"/>','right':'<path d="m9 18 6-6-6-6"/>',
'search':'<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>','plus':'<path d="M5 12h14M12 5v14"/>','minus':'<path d="M5 12h14"/>','check':'<path d="M20 6 9 17l-5-5"/>',
'star':'<path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z"/>',
'play':'<path d="M6 3l14 9-14 9z"/>','pause':'<path d="M8 4v16M16 4v16"/>',
'rew':'<path d="m11 17-5-5 5-5M18 17l-5-5 5-5"/>','fwd':'<path d="m6 17 5-5-5-5M13 17l5-5-5-5"/>',
'vol':'<path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>','mute':'<path d="M11 5 6 9H2v6h4l5 4zM22 9l-6 6M16 9l6 6"/>',
'full':'<path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/>',
'loop':'<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8M21 3v5h-5M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16M8 16H3v5"/>',
'speed':'<path d="M4.500 19a9.500 9.500 0 1 1 15 0"/><path d="m12 14.500 4-5"/><circle cx="12" cy="14.500" r="1.400" fill="currentColor"/><path d="M6.300 14h.01M7.800 9.800h.01M12 7.800h.01"/>',
'flip':'<path d="M12 3v2.500M12 9v2.500M12 15v2.500M12 20.500v.5"/><path d="M8.500 7v10H2.800z"/><path fill="currentColor" d="M15.500 7v10h5.700z"/>',
}

# 小插圖：霧藍單色，參考設計圖。手放在淺藍圓底裡，其他是實心圖示
# 手形依台灣手語線上辭典的說明畫（一：食指；二：食指、中指；三：食指、中指、無名指）
N='#C8623F';L='#5A3B2C';C='#FCDFCB';W='#FFFBF4';M='#F5C3A6';Y='#EDB155'
def ln(d,w,color): return f'<path d="{d}" fill="none" stroke="{color}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'
def limb(d,w=5.4): return ln(d,w+2.8,L)+ln(d,w,W)
def hand(n,disc=True,extra=''):
    # 右手、掌心朝外：由右到左是食指、中指、無名指、小指
    base=[(30.6,27),(24.9,26),(19.2,27),(14,29)]
    tip={1:[(31.2,9.5)],2:[(33.4,10.5),(23.2,8.5)],3:[(34.6,11.5),(25.4,8),(15.8,11)],5:[(34,11.8),(26,8),(18,9.8),(10.6,16)]}[n]
    up=[f'M{b[0]} {b[1]}L{t[0]} {t[1]}' for b,t in zip(base,tip)]
    palm='M11.4 28.500C11.400 36 13.500 39.500 16.600 42V52H29V42C32.300 39.500 33.300 35 33.300 27.500Q22 22.500 11.400 28.500Z'
    s=''.join(ln(d,8.2,L) for d in up)+f'<path d="{palm}" fill="{W}" stroke="{L}" stroke-width="2.8" stroke-linejoin="round"/>'
    s+=''.join(ln(d,5.4,W) for d in up)+f'<path d="{palm}" fill="{W}"/>'
    if n==5:
        s+=ln('M30.500 38.500 40 28.500',8.2,L)+ln('M29 38.500 40 28.500',5.4,W)
        s+=ln('M15.500 32.500Q21 30.500 27.500 33M27.500 41Q23.500 37 26.500 33',1.1,M)
    else:
        s+=''.join(limb(f'M{x} {y}V{y+4.6}',4.5) for x,y in [(b[0],b[1]+1.2) for b in base[len(up):]])
        s+=limb('M31 37.500Q26.500 39.500 19.500 36.800',4.8)
        s+=''.join(ln(f'M{(b[0]+t[0])/2-1.2:.1f} {(b[1]+t[1])/2:.1f}h2.4',1,M) for b,t in zip(base,tip))
    if not disc: return s
    return f'<circle cx="24" cy="24" r="23.500" fill="{C}"/><g clip-path="url(#disc)">{s}</g>{extra}'
disc=lambda s:f'<circle cx="24" cy="24" r="23.500" fill="{C}"/><g clip-path="url(#disc)">{s}</g>'
A={
'h1':hand(1),'h2':hand(2),'h3':hand(3),
'wave':hand(5,extra=ln('M4.500 17.500q-1 4.500 1 8.500M43 15q1.800 3 1.500 6.500',1.8,N)),
'book':f'<path fill="{N}" d="M22.800 13.200C18 9.800 11.500 8.700 5.600 9.300A2 2 0 0 0 4 11.300V34.500a1.600 1.600 0 0 0 1.800 1.600C12 35.500 18 36.500 22.800 39.500zM25.200 13.200C30 9.800 36.500 8.700 42.400 9.300A2 2 0 0 1 44 11.300V34.500a1.600 1.600 0 0 1-1.800 1.600C36 35.500 30 36.500 25.200 39.500z"/>'+ln('M8.500 16q5-.2 10 2M8.500 22q5-.2 10 2M29.500 18q5-2.200 10-2M29.500 24q5-2.200 10-2',1.7,M)+ln('M5 40.500c7-.6 13.500.3 19 3 5.500-2.700 12-3.600 19-3',2.2,N),
'cal':f'<path fill="{N}" d="M13 9h22a7 7 0 0 1 7 7v3H6v-3a7 7 0 0 1 7-7z"/><path fill="{W}" stroke="{N}" stroke-width="2.6" stroke-linejoin="round" d="M7.300 19.500h33.400V35a6 6 0 0 1-6 6H13.300a6 6 0 0 1-6-6z"/>'+ln('M16 5.500v7M32 5.500v7',3.4,N)+ln('m17.500 30 4.800 4.600 8.700-9',3.2,N),
'cards':f'<g transform="translate(1.200 1.200) scale(1.900)" fill="{C}" stroke="{N}" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round">{I["redo"]}</g>',
'chart':f'<rect x="6" y="25" width="9.500" height="17" rx="3" fill="{M}"/><rect x="19.250" y="16" width="9.500" height="26" rx="3" fill="#EE9A72"/><rect x="32.500" y="6" width="9.500" height="36" rx="3" fill="{N}"/>',
'bulb':f'<path fill="{N}" d="M24 4.500a14.500 14.500 0 0 0-9 25.900c1.700 1.400 2.500 2.800 2.700 4.600h12.600c.2-1.800 1-3.200 2.700-4.600A14.500 14.500 0 0 0 24 4.500z"/><path fill="{N}" d="M18 37.500h12v1.800a4.500 4.500 0 0 1-4.500 4.500h-3A4.500 4.500 0 0 1 18 39.300z"/>'+ln('M20 34v-9l-3-3.500M28 34v-9l3-3.500M20 25h8',1.8,C),
'film':f'<path fill="{N}" d="M5 20h38v17a5 5 0 0 1-5 5H10a5 5 0 0 1-5-5z"/><path fill="{N}" d="M4.600 16.800 3.700 12a2.500 2.500 0 0 1 2-2.900l32.500-5.900a2.500 2.500 0 0 1 2.900 2l.9 4.900z"/>'+ln('m12 8.500 4.500 5.500M21.500 6.800 26 12.300M31 5.100l4.500 5.500M12 20.500l-3.500 5M22 20.500l-3.500 5M32 20.500l-3.500 5',2.6,W)+f'<path fill="{W}" d="m21 29 7.500 4.300-7.500 4.300z"/>',
'pen':f'<path fill="{N}" d="M31.500 6.700a5 5 0 0 1 7.100 0l2.700 2.700a5 5 0 0 1 0 7.100l-2.600 2.600-9.800-9.800zM26.800 11.400l9.800 9.800L18 39.800l-9.800-9.800zM6.800 32.700l8.500 8.500-8.700 2.400a1.800 1.800 0 0 1-2.200-2.200z"/>'+ln('m15.500 30.500 13.500-13.500',1.8,M),
'star':f'<path fill="{Y}" stroke="{Y}" stroke-width="3" stroke-linejoin="round" d="M24 6l5.300 11.200 12.200 1.600-9 8.500 2.300 12.200L24 33.500l-10.800 6 2.300-12.200-9-8.500 12.200-1.600z"/>'+ln('M15 21.500q4-.3 6-1.200',2,'#F6DDBD'),
}
SP=lambda x,y:ln(f'M{x} {y}l1.800-4.500M{x+5} {y+2.5}l4.300-2.800',2.6,Y)
A['tap']=hand(1,extra=SP(38,7))
A['cup']=f'<g transform="rotate(8 24 24)">'+ln('M14 13H8.500c-.5 7 2.500 11 8 12M34 13h5.500c.5 7-2.500 11-8 12',3,Y)+f'<path fill="{Y}" d="M13 8h22a1.500 1.500 0 0 1 1.500 1.600C36 20 33 28.500 26.500 30.500V36h-5v-5.500C15 28.500 12 20 11.500 9.600A1.500 1.500 0 0 1 13 8z"/><path fill="#D09A5E" d="M18 35h12l1.500 4h-15z"/><rect x="13.500" y="38.500" width="21" height="4.500" rx="1.800" fill="#7A6A60"/><path fill="{W}" d="m24 12.500 1.900 3.900 4.300.6-3.100 3 .7 4.300-3.800-2-3.800 2 .7-4.300-3.100-3 4.300-.6z"/></g>'+ln('M6 9 3.500 4.500M11 5l-.8-4',2,Y)
A['kib']=f'<path fill="#F0B765" stroke="{L}" stroke-width="2.6" stroke-linejoin="round" d="M33 24c5-7 9-8.500 11.500-8-1.500 5-1.500 11 0 16-2.500.5-6.500-1-11.500-8z"/><path fill="#F0B765" stroke="{L}" stroke-width="2.600" d="M3.500 24C8 15 14 11.500 20 11.500S32 16 36 24C32 32 26 36.500 20 36.500S8 33 3.500 24z"/><circle cx="12.500" cy="22" r="2" fill="{L}"/>'+ln('M19 18q4 6 0 12M26 19.500q3 4.500 0 9',2,'#C98B3C')
A['yarn']=f'<circle cx="24" cy="24" r="19" fill="#F08A6C" stroke="{L}" stroke-width="2.600"/>'+ln('M9 18Q24 8 40 17M6.500 27Q24 13 42 27M10 35Q26 20 38 36M20 42Q17 26 27 6',2.4,'#C95A3C')
A['can']=f'<path fill="#7FA893" stroke="{L}" stroke-width="2.4" d="M6 14v21c0 4 8 7 18 7s18-3 18-7V14"/><ellipse cx="24" cy="14" rx="18" ry="7" fill="#FFF7EA" stroke="{L}" stroke-width="2.400"/>'+ln('M18 14q6-3 12 0',2,L)+f'<path fill="{W}" d="m16 26 1-5 4 2.500h6l4-2.500 1 5c1 6-3 10-8 10s-9-4-8-10z"/>'+ln('M21 29v1M27 29v1M23 32.500h2',1.8,L)
A['shape']=A['h2']
A['place']=disc(f'<path fill="{N}" d="M7 50c0-13 7-18 17-18s17 5 17 18z"/><circle cx="24" cy="19.500" r="9" fill="{W}" stroke="{L}" stroke-width="1.6"/><path fill="{L}" d="M14.700 19c-.8-7.500 4-11 9.300-11s10.100 3.500 9.300 11c-2-1.500-3-3.500-3.500-5.500-3 2-9 2.200-12 .8-.4 2-1.300 3.500-3.100 4.700z"/><circle cx="24" cy="38" r="3.600" fill="{Y}" stroke="{W}" stroke-width="1.6"/>')
A['move']=disc(f'<g transform="translate(-5 0)">{hand(1,False)}</g>')+ln('M33.500 14c4.500 1.500 7 5 7 10M36.800 21l3.700 3.700 3.200-4',2.2,N)
A['palm']=hand(5,extra=f'<circle cx="22.500" cy="35.500" r="5" fill="none" stroke="{Y}" stroke-width="2.200"/><circle cx="22.500" cy="35.500" r="1.700" fill="{Y}"/>')
A['lr']=f'<rect x="4" y="9" width="17.500" height="23" rx="5" fill="{M}"/><rect x="26.500" y="9" width="17.500" height="23" rx="5" fill="{N}"/>'+ln('M15 16.500l-4.500 4 4.500 4M33 16.500l4.500 4-4.500 4',2.4,W)+ln('M8 39.500h32M12 35.500l-4 4 4 4M36 35.500l4 4-4 4',2.3,N)
A['face']=disc(f'<circle cx="24" cy="24.500" r="14.500" fill="{W}" stroke="{L}" stroke-width="1.600"/>'+ln('M15.500 19.500q2.800-2.600 5.500-.8M27 18.700q2.700-1.800 5.500.8M18.500 23.500v1.800M29.500 23.500v1.800M19.500 30.500q4.500 4 9 0',1.8,L))
sym='<clipPath id="disc"><circle cx="24" cy="24" r="23.500"/></clipPath>'+''.join(f'<symbol id="a-{k}" viewBox="0 0 48 48">{v}</symbol>' for k,v in A.items())+''.join(f'<symbol id="i-{k}" viewBox="0 0 24 24">{v}</symbol>' for k,v in I.items())
ic=lambda k:f'<svg class="ic" aria-hidden="true"><use href="#i-{k}"/></svg>'
import re
ar=lambda k:f'<svg class="art" aria-hidden="true"><use href="#a-{k}"/></svg>'
import os,sys
HERE=os.path.dirname(os.path.abspath(__file__));ROOT=os.path.dirname(HERE)
V='1'   # 改了程式或樣式就加 1，手機才不會讀到舊的
T=open(HERE+'/template.html',encoding='utf8').read().replace('{V}',V)
S=open(HERE+'/scene.svg',encoding='utf8').read()
T=T.replace('<!--SCENE-->',S).replace('<!--SCENE2-->',re.sub(r'(id="|url\(#|href="#)(sky|pine)',r'\1\g<2>2',S))
T=re.sub(r'\{\{a:(\w+)\}\}',lambda m:ar(m[1]),T)
T=re.sub(r'\{\{(\w+)\}\}',lambda m:ic(m[1]),T).replace('<!--ICONS-->',f'<svg width="0" height="0" style="position:absolute" aria-hidden="true">{sym}</svg>')
open(ROOT+'/index.html','w',encoding='utf8').write(T)
open(ROOT+'/sw.js','w',encoding='utf8').write(open(HERE+'/sw.js',encoding='utf8').read().replace('{V}',V))
