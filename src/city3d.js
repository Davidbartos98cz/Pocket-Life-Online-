/* City3D v2: noční městečko z pohledu první osoby. Vyžaduje globální THREE (r128). */
(function(){
'use strict';
var PLACES=[
 // key, emoji, název, barva omítky, šířka, hloubka, výška, střecha (g=sedlová, f=plochá), nápis
 ['home','🏠','Domov','#b9a58a',9,8,8,'g'],
 ['shop','🛒','Obchod','#8fb59a',11,8,6,'g'],
 ['work','💼','Práce','#8d9bb5',10,9,13,'f'],
 ['park','🌳','Park','#2f6b3a',0,0,0,''],
 ['gym','🏋️','Posilovna','#b58a8a',10,8,7,'f'],
 ['forest','🌲','Les','#1f4d2c',0,0,0,''],
 ['street','🕶️','Podsvětí','#6d5f8a',8,8,9,'g'],
 ['mall','🏬','Nákupní čtvrť','#c9ab6a',14,9,10,'f'],
 ['dark','🌑','Černý trh','#55556a',8,7,6,'f'],
 ['base','🏚️','Základna gangu','#8a6a52',9,8,7,'g'],
 ['bank','🏦','Banka','#d4d0c0',11,9,11,'b']
];
var XM=[];
var RING=39, LIMIT=205, RROAD0=21.5, RROAD1=30, PLAZA=20.5;

function mix(a,b,t){return a+(b-a)*t}
function clamp(v,a,b){return Math.max(a,Math.min(b,v))}
function sstep(a,b,x){var t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)}
var _s=12345;function rnd(){_s=(_s*1664525+1013904223)>>>0;return _s/4294967296}

function mk(w,h){var c=document.createElement('canvas');c.width=w;c.height=h;return c}
var MAXA=4;
function tex(c,rep){var t=new THREE.CanvasTexture(c);if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping}t.anisotropy=MAXA;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;return t}

function signTexture(emoji,name){
  var c=mk(512,160),g=c.getContext('2d');
  g.fillStyle='#10131f';g.fillRect(0,0,512,160);
  g.strokeStyle='#fbb52b';g.lineWidth=8;g.strokeRect(6,6,500,148);
  g.textBaseline='middle';g.font='72px sans-serif';g.fillStyle='#fbb52b';g.fillText(emoji,26,86);
  var size=52;g.font='800 '+size+'px sans-serif';
  while(g.measureText(name).width>340&&size>24){size-=2;g.font='800 '+size+'px sans-serif'}
  g.fillStyle='#f2ead8';g.fillText(name,128,84);
  var t=tex(c);t.anisotropy=4;return t;
}
function glowTex(r,g2,b){
  var c=mk(128,128),g=c.getContext('2d'),gr=g.createRadialGradient(64,64,0,64,64,64);
  gr.addColorStop(0,'rgba('+r+','+g2+','+b+',1)');gr.addColorStop(.25,'rgba('+r+','+g2+','+b+',.45)');gr.addColorStop(1,'rgba('+r+','+g2+','+b+',0)');
  g.fillStyle=gr;g.fillRect(0,0,128,128);return tex(c);
}
function moonTex(){
  var c=mk(128,128),g=c.getContext('2d');g.fillStyle='#e8ecf6';g.beginPath();g.arc(64,64,40,0,7);g.fill();
  g.fillStyle='#c9cfde';[[50,52,9],[74,70,12],[62,44,6],[78,50,5],[48,76,7]].forEach(function(q){g.beginPath();g.arc(q[0],q[1],q[2],0,7);g.fill()});
  return tex(c);
}
function cloudTex(){
  var c=mk(256,96),g=c.getContext('2d');
  for(var i=0;i<14;i++){var x=40+rnd()*176,y=30+rnd()*36,r=18+rnd()*24,gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(255,255,255,.55)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,256,96)}
  return tex(c);
}
function cobbleTex(base,seed,tn){tn=tn||[1,1,1];
  var c=mk(256,256),g=c.getContext('2d');g.fillStyle=base;g.fillRect(0,0,256,256);
  _s=seed;
  for(var y=0;y<16;y++)for(var x=0;x<16;x++){
    var off=(y%2)*8,l=84+rnd()*46,px=x*16+off%16,py=y*16;
    g.fillStyle='rgb('+Math.min(255,l*tn[0]|0)+','+Math.min(255,(l+2)*tn[1]|0)+','+Math.min(255,(l+10)*tn[2]|0)+')';g.fillRect(px,py,14,14);
    g.fillStyle='rgba(255,255,255,.07)';g.fillRect(px,py,14,2);g.fillRect(px,py,2,14);
    g.fillStyle='rgba(0,0,0,.14)';g.fillRect(px,py+12,14,2);g.fillRect(px+12,py,2,14);
    if(rnd()<.25){g.fillStyle='rgba(60,80,50,.18)';g.fillRect(px+rnd()*8,py+rnd()*8,4+rnd()*4,3)}
  }
  g.fillStyle='rgba(0,0,0,.28)';for(var i=0;i<16;i++){g.fillRect(0,i*16+14,256,2)}
  for(var n=0;n<500;n++){g.fillStyle='rgba('+(rnd()<.5?'0,0,0':'255,255,255')+','+(rnd()*.07)+')';g.fillRect(rnd()*256,rnd()*256,1.5,1.5)}
  return tex(c,true);
}
function asphaltTex(){
  var c=mk(256,256),g=c.getContext('2d');g.fillStyle='#262831';g.fillRect(0,0,256,256);
  for(var i=0;i<3200;i++){var l=28+rnd()*34;g.fillStyle='rgb('+l+','+l+','+(l+6)+')';var z=1+rnd()*2;g.fillRect(rnd()*256,rnd()*256,z,z)}
  g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=1;for(var k=0;k<5;k++){g.beginPath();var x=rnd()*256,y=rnd()*256;g.moveTo(x,y);for(var j=0;j<6;j++){x+=rnd()*30-15;y+=rnd()*30-15;g.lineTo(x,y)}g.stroke()}
  g.fillStyle='rgba(255,255,255,.04)';for(var m=0;m<6;m++){g.beginPath();g.ellipse(rnd()*256,rnd()*256,10+rnd()*16,5+rnd()*8,rnd()*3,0,7);g.fill()}
  return tex(c,true);
}
// fasáda přední strany jedinečné budovy: okna, obchodní výklady, římsa
function frontFacade(w,h,base,o){
  var ppm=o.ppm||18,cw=Math.min(o.cap||256,Math.round(w*ppm)),ch=Math.min(o.cap||256,Math.round(h*ppm)),sx=cw/w,sy=ch/h;
  var m=mk(cw,ch),g=m.getContext('2d'),e=mk(cw,ch),ge=e.getContext('2d');
  g.fillStyle=base;g.fillRect(0,0,cw,ch);
  for(var i=0;i<cw*ch/90;i++){var a=rnd()*.09;g.fillStyle='rgba('+(rnd()<.5?'0,0,0':'255,255,255')+','+a+')';g.fillRect(rnd()*cw,rnd()*ch,3,3)}
  ge.fillStyle='#000';ge.fillRect(0,0,cw,ch);
  var gh=3.4,cols=Math.max(1,Math.floor(w/3)),cell=w/cols,rows=Math.max(1,Math.floor((h-gh-.5)/3.2)),ch2=(h-gh-.5)/rows;
  var trim=o.trim||'#e8e1cd';
  // římsa
  g.fillStyle=trim;g.fillRect(0,0,cw,.35*sy);g.fillRect(0,(h-gh)*sy-.12*sy,cw,.18*sy);
  for(var r=0;r<rows;r++)for(var c=0;c<cols;c++){
    var cx=(c+.5)*cell*sx,cy=(.5+(r+.5)*ch2)*sy,ww=1.25*sx,wh=1.7*sy;
    g.fillStyle=trim;g.fillRect(cx-ww/2-3,cy-wh/2-3,ww+6,wh+6);
    g.fillStyle='#1b2438';g.fillRect(cx-ww/2,cy-wh/2,ww,wh);
    g.fillStyle=trim;g.fillRect(cx-1,cy-wh/2,2,wh);g.fillRect(cx-ww/2,cy-1,ww,2);
    g.fillStyle='#b8b09a';g.fillRect(cx-ww/2-5,cy+wh/2+3,ww+10,3);
    if(rnd()<.6){ge.fillStyle=rnd()<.8?'#ffd28a':'#a8d4ff';ge.fillRect(cx-ww/2,cy-wh/2,ww/2-1,wh/2-1);ge.fillRect(cx+1,cy-wh/2,ww/2-1,wh/2-1);ge.fillRect(cx-ww/2,cy+1,ww/2-1,wh/2-1);ge.fillRect(cx+1,cy+1,ww/2-1,wh/2-1)}
  }
  // přízemí: sokl, výklady po stranách dveří
  var gy=ch-gh*sy;g.fillStyle='rgba(0,0,0,.28)';g.fillRect(0,gy+gh*sy*.82,cw,gh*sy*.18);
  [[.08,.36],[.64,.92]].forEach(function(p){
    var x0=cw*p[0],ww=cw*(p[1]-p[0]),y0=gy+.5*sy,hh=1.9*sy;
    g.fillStyle=trim;g.fillRect(x0-3,y0-3,ww+6,hh+6);g.fillStyle='#1a2236';g.fillRect(x0,y0,ww,hh);
    ge.fillStyle=o.shop||'#ffcf7a';ge.fillRect(x0,y0,ww,hh);
    g.fillStyle=trim;for(var k=1;k<3;k++)g.fillRect(x0+ww*k/3-1,y0,2,hh);
    ge.fillStyle='#000';for(var k2=1;k2<3;k2++)ge.fillRect(x0+ww*k2/3-1,y0,2,hh);
  });
  var t1=tex(m),t2=tex(e);t1.anisotropy=4;return [t1,t2];
}
var WALLS={};
function wallSet(base){
  if(WALLS[base])return WALLS[base];
  var m=mk(128,256),g=m.getContext('2d'),e=mk(128,256),ge=e.getContext('2d');
  g.fillStyle=base;g.fillRect(0,0,128,256);
  for(var i=0;i<400;i++){g.fillStyle='rgba('+(rnd()<.5?'0,0,0':'255,255,255')+','+rnd()*.07+')';g.fillRect(rnd()*128,rnd()*256,3,3)}
  ge.fillStyle='#000';ge.fillRect(0,0,128,256);
  for(var r=0;r<2;r++){
    var cy=48+r*128;g.fillStyle='#e8e1cd';g.fillRect(40,cy-34,48,68);g.fillStyle='#1b2438';g.fillRect(44,cy-30,40,60);
    g.fillStyle='#e8e1cd';g.fillRect(63,cy-30,2,60);g.fillRect(44,cy-1,40,2);
    if(rnd()<.6){ge.fillStyle='#ffd28a';ge.fillRect(44,cy-30,19,29);ge.fillRect(65,cy+1,19,29)}
  }
  var s=[tex(m,true),tex(e,true)];WALLS[base]=s;return s;
}
function scaleUV(geo,face,su,sv){
  var uv=geo.attributes.uv;for(var i=face*4;i<face*4+4;i++)uv.setXY(i,uv.getX(i)*su,uv.getY(i)*sv);uv.needsUpdate=true;
}

/* ---- lidé: detailní postavy s kloubami, obličejem a oblečením ---- */
var GC={},MC={};
function cylG(rt,rb,h,seg){var k='c'+rt+'_'+rb+'_'+h+'_'+seg;return GC[k]||(GC[k]=new THREE.CylinderGeometry(rt,rb,h,seg||10))}
function sphG(r,ws,hs){var k='s'+r+'_'+ws+'_'+hs;return GC[k]||(GC[k]=new THREE.SphereGeometry(r,ws||12,hs||10))}
function boxG(w,h,d){var k='b'+w+'_'+h+'_'+d;return GC[k]||(GC[k]=new THREE.BoxGeometry(w,h,d))}
function lam(c){return MC[c]||(MC[c]=new THREE.MeshLambertMaterial({color:c}))}
var SKINS=[0xf1c9a5,0xe0ac82,0xc68863,0x8d5a3b,0xf4d3b8,0xd9a77c];
var HAIRS=[0x2b1d14,0x5a3a22,0xc9a24a,0x1a1a1a,0x7a2f2a,0x8a8a8a,0x3a2a1e];
function faceTexture(o){
  var c=mk(256,128),g=c.getContext('2d'),sk='#'+('000000'+o.skin.toString(16)).slice(-6);
  g.fillStyle=sk;g.fillRect(0,0,256,128);
  var cx=64;
  // stíny kolem očí, nos, tváře
  g.fillStyle='rgba(120,60,40,.13)';g.beginPath();g.ellipse(cx-15,60,10,6,0,0,7);g.ellipse(cx+15,60,10,6,0,0,7);g.fill();
  g.fillStyle='rgba(255,120,110,'+(o.fem?'.22':'.12')+')';g.beginPath();g.ellipse(cx-22,76,8,5,0,0,7);g.ellipse(cx+22,76,8,5,0,0,7);g.fill();
  // oči
  [-1,1].forEach(function(s){
    var ex=cx+s*14;g.fillStyle='#f4f1ec';g.beginPath();g.ellipse(ex,62,7.5,4.2,0,0,7);g.fill();
    g.fillStyle=o.eye||'#3a2a1c';g.beginPath();g.arc(ex,62,3.6,0,7);g.fill();g.fillStyle='#050505';g.beginPath();g.arc(ex,62,1.7,0,7);g.fill();
    g.fillStyle='rgba(255,255,255,.8)';g.fillRect(ex-1.5,60,1.6,1.6);
    g.strokeStyle='rgba(0,0,0,.55)';g.lineWidth=1.4;g.beginPath();g.ellipse(ex,62,7.5,4.2,0,Math.PI,0);g.stroke();
    // obočí
    g.strokeStyle='#'+('000000'+o.hair.toString(16)).slice(-6);g.lineWidth=o.fem?2.2:3.4;g.lineCap='round';g.beginPath();g.moveTo(ex-8,52+(s*-1<0?-0.5:0));g.quadraticCurveTo(ex,48,ex+8,51);g.stroke();
  });
  // nos
  g.strokeStyle='rgba(110,55,35,.5)';g.lineWidth=2;g.beginPath();g.moveTo(cx,64);g.lineTo(cx-2,79);g.lineTo(cx+3,80);g.stroke();
  g.fillStyle='rgba(80,35,20,.35)';g.beginPath();g.arc(cx-3,81,1.6,0,7);g.arc(cx+4,81,1.6,0,7);g.fill();
  // ústa
  g.strokeStyle=o.fem?'#b0324a':'#8a4a3a';g.lineWidth=o.fem?3.6:2.6;g.lineCap='round';g.beginPath();g.moveTo(cx-9,93);g.quadraticCurveTo(cx,97+(o.mood||0),cx+9,93);g.stroke();
  if(o.beard){g.fillStyle='rgba(30,20,15,.45)';for(var i=0;i<260;i++){var bx=cx-26+Math.random()*52,by=82+Math.random()*34;if(Math.hypot(bx-cx,by-98)<28)g.fillRect(bx,by,1.4,1.4)}}
  if(o.glasses){g.strokeStyle='#15151a';g.lineWidth=2.2;[-1,1].forEach(function(s){g.beginPath();g.rect(cx+s*14-10,54,20,15);g.stroke()});g.beginPath();g.moveTo(cx-4,60);g.lineTo(cx+4,60);g.stroke()}
  if(o.scar){g.strokeStyle='rgba(150,70,70,.8)';g.lineWidth=2;g.beginPath();g.moveTo(cx+14,50);g.lineTo(cx+22,78);g.stroke()}
  var t=new THREE.CanvasTexture(c);t.anisotropy=2;return t;
}
function human(o){
  var s=o.h||1,fem=!!o.fem,wd=o.w||1,g=new THREE.Group();
  var skin=lam(o.skin),top=lam(o.top),bot=lam(o.bot),shoe=lam(o.shoe||0x17171c),hair=lam(o.hair);
  var R={root:g,s:s};
  var hip=new THREE.Group();hip.position.y=.93*s;g.add(hip);R.hip=hip;
  var pel=new THREE.Mesh(cylG(fem?.17:.15,fem?.19:.16,.2*s,12),bot);pel.scale.set(wd,1,.72);hip.add(pel);
  function leg(x){
    var th=new THREE.Group();th.position.set(x*wd,-.02,0);hip.add(th);
    var tm=new THREE.Mesh(cylG(.088,.066,.46*s,9),bot);tm.position.y=-.23*s;th.add(tm);
    var sh=new THREE.Group();sh.position.y=-.46*s;th.add(sh);
    var sm=new THREE.Mesh(cylG(.062,.05,.43*s,9),bot);sm.position.y=-.215*s;sh.add(sm);
    var ft=new THREE.Mesh(boxG(.1,.075,.27),shoe);ft.position.set(0,-.44*s,.07);sh.add(ft);
    return {t:th,s:sh};
  }
  R.legL=leg(-.085);R.legR=leg(.085);
  var sp=new THREE.Group();sp.position.y=.1*s;hip.add(sp);R.spine=sp;
  var tor=new THREE.Mesh(cylG(fem?.15:.2,fem?.12:.145,.58*s,14),top);tor.scale.set(wd,1,.64);tor.position.y=.3*s;tor.castShadow=true;sp.add(tor);
  
  if(o.coat||o.dress){var hem=new THREE.Mesh(cylG(fem?.16:.17,o.dress?.28:.23,(o.dress?.46:.5)*s,14),o.dress?top:top);hem.scale.set(wd,1,.8);hem.position.y=-.14*s;hip.add(hem)}
  if(o.apron){var ap=new THREE.Mesh(boxG(.3,.6*s,.02),lam(o.apron));ap.position.set(0,.18*s,.135);sp.add(ap)}
  if(o.tie){var tie=new THREE.Mesh(boxG(.045,.32*s,.015),lam(o.tie));tie.position.set(0,.4*s,.128);sp.add(tie)}
  if(o.belt!==false){var bl=new THREE.Mesh(cylG(.162,.162,.04,14),lam(o.beltC||0x1a1a1a));bl.scale.set(wd,1,.72);bl.position.y=.02*s;hip.add(bl)}
  if(o.vest){var vs=new THREE.Mesh(cylG(.205,.15,.38*s,14),lam(o.vest));vs.scale.set(wd*1.04,1,.68);vs.position.y=.38*s;sp.add(vs)}
  if(o.badge){var bd=new THREE.Mesh(boxG(.05,.05,.015),lam(0xd9b44a));bd.position.set(.09,.46*s,.13);sp.add(bd)}
  if(o.backpack){var bp=new THREE.Mesh(boxG(.26,.34,.15),lam(o.backpack));bp.position.set(0,.34*s,-.17);sp.add(bp)}
  if(o.camera){var cm=new THREE.Mesh(boxG(.12,.08,.06),lam(0x15151a));cm.position.set(.06,.3*s,.15);sp.add(cm)}
  var neck=new THREE.Mesh(cylG(.05,.056,.12*s,8),skin);neck.position.y=.63*s;sp.add(neck);
  var hd=new THREE.Group();hd.position.y=.76*s;sp.add(hd);R.head=hd;
  var fm=new THREE.MeshLambertMaterial({map:faceTexture(o)});
  var head=new THREE.Mesh(sphG(.118,18,14),fm);head.scale.set(.92,1.12,1);hd.add(head);
  [-1,1].forEach(function(sx){var ear=new THREE.Mesh(sphG(.025,6,5),skin);ear.position.set(sx*.108,-.01,0);hd.add(ear)});
  // vlasy
  var hs=o.hairStyle;
  if(hs!==2){
    var cap=new THREE.Mesh(new THREE.SphereGeometry(.128,16,10,0,Math.PI*2,0,Math.PI*(fem||hs===1?.62:.52)),hair);cap.scale.set(.95,1.14,1.06);cap.position.set(0,.008,-.012);cap.rotation.x=-.18;hd.add(cap);
    if(hs===1||fem&&hs!==3){var lg=new THREE.Mesh(cylG(.1,.075,.26*s,10),hair);lg.scale.set(1,1,.55);lg.position.set(0,-.1,-.07);hd.add(lg)}
    if(hs===4){var pt=new THREE.Mesh(cylG(.025,.04,.2,6),hair);pt.position.set(0,-.02,-.15);pt.rotation.x=.5;hd.add(pt)}
  }
  if(o.hat==='cap'||o.hat==='cop'){
    var hm=lam(o.hatC||0x1a1a22);var cp=new THREE.Mesh(new THREE.SphereGeometry(.13,14,8,0,Math.PI*2,0,Math.PI*.5),hm);cp.scale.set(.98,.8,1.06);cp.position.set(0,.045,-.005);hd.add(cp);
    var vz=new THREE.Mesh(boxG(.16,.012,.1),hm);vz.position.set(0,.04,.12);hd.add(vz);
    if(o.hat==='cop'){var bd2=new THREE.Mesh(boxG(.04,.04,.01),lam(0xd9b44a));bd2.position.set(0,.09,.125);hd.add(bd2)}
  }
  if(o.hat==='beanie'){var bn=new THREE.Mesh(new THREE.SphereGeometry(.13,14,8,0,Math.PI*2,0,Math.PI*.55),lam(o.hatC||0x444a55));bn.scale.set(.98,1,1.06);bn.position.set(0,.03,-.005);hd.add(bn)}
  if(o.hat==='hood'){var hdd=new THREE.Mesh(new THREE.SphereGeometry(.14,14,10,0,Math.PI*2,0,Math.PI*.72),top);hdd.scale.set(1,1.12,1.1);hdd.position.set(0,0,-.02);hd.add(hdd)}
  // ruce
  function arm(x){
    var sh=new THREE.Group();sh.position.set(x*wd,.53*s,0);sp.add(sh);
    var cp2=new THREE.Mesh(sphG(.062,8,6),top);sh.add(cp2);
    var um=new THREE.Mesh(cylG(.05,.044,.3*s,8),top);um.position.y=-.16*s;sh.add(um);
    var el=new THREE.Group();el.position.y=-.31*s;sh.add(el);
    var fm2=new THREE.Mesh(cylG(.042,.034,.27*s,8),o.short?skin:top);fm2.position.y=-.14*s;el.add(fm2);
    var hn=new THREE.Mesh(sphG(.042,8,6),skin);hn.position.y=-.29*s;el.add(hn);
    return {s:sh,e:el,h:hn};
  }
  R.armL=arm(-.235);R.armR=arm(.235);
  // předměty v ruce visí svisle: skupina v dlani se každý snímek natočí proti rotaci paže (dřív se kývaly a zajížděly do nohou)
  var hang=null;function hg(){if(!hang){hang=new THREE.Group();R.armR.h.add(hang);R.hang=hang}return hang}
  if(o.briefcase){var bc=new THREE.Mesh(boxG(.08,.26,.36),lam(0x3a2a1e));bc.position.set(.02,-.17,0);hg().add(bc)}
  if(o.cane){var cn=new THREE.Mesh(cylG(.012,.012,.9*s,5),lam(0x5a3a22));cn.position.set(0,-.43*s,.02);hg().add(cn)}
  if(o.bag){var bg=new THREE.Mesh(boxG(.09,.2,.22),lam(o.bag));bg.position.set(.02,-.13,0);hg().add(bg)}
  // deštník
  var umb=new THREE.Group();var uc=new THREE.Mesh(new THREE.ConeGeometry(.7,.24,14,1,true),new THREE.MeshLambertMaterial({color:[0x2a3a8a,0x8a2a3a,0x2a2a30,0x2a6a4a][(o.seed||0)%4],side:THREE.DoubleSide}));uc.position.y=1.02*s;umb.add(uc);
  var up=new THREE.Mesh(cylG(.013,.013,1.02*s,5),lam(0x22232b));up.position.y=.5*s;umb.add(up);
  var uk=new THREE.Mesh(cylG(.022,.022,.11,6),lam(0x15151a));uk.position.y=.02;umb.add(uk);
  // deštník je přímo v dlani pravé ruky; skupina se každý snímek natočí proti rotaci paže, takže tyč zůstává svislá a stříška nad hlavou
  umb.visible=false;R.armR.h.add(umb);R.umb=umb;
  g.scale.set(1,1,1);mergeKids(g);
  return R;
}
// výkon: v každé skupině postavy sloučí nehybné díly se stejným materiálem do jednoho meshe (méně kreslicích volání, vzhled beze změny)
var _mkV=null,_mkN=null;
function mergeKids(root){
  if(!_mkV){_mkV=new THREE.Vector3();_mkN=new THREE.Matrix3()}
  var groups=[];root.traverse(function(o){if(o.children.length>1)groups.push(o)});
  groups.forEach(function(g){
    var B={};g.children.slice().forEach(function(o){if(!o.isMesh||o.children.length||Array.isArray(o.material)||o.material.visible===false||!o.geometry.index||!o.geometry.attributes.uv||!o.geometry.attributes.normal)return;
      o.updateMatrix();var k=o.material.uuid+(o.castShadow?'s':'n')+(o.receiveShadow?'r':'x');(B[k]||(B[k]={m:o.material,cs:o.castShadow,rs:o.receiveShadow,l:[]})).l.push(o)});
    Object.keys(B).forEach(function(k){
      var b=B[k];if(b.l.length<2)return;var np=0,ni=0;b.l.forEach(function(o){np+=o.geometry.attributes.position.count;ni+=o.geometry.index.count});if(np>65535)return;
      var pos=new Float32Array(np*3),nor=new Float32Array(np*3),uv=new Float32Array(np*2),idx=new Uint16Array(ni),po=0,io=0;
      b.l.forEach(function(o){var ge=o.geometry,pa=ge.attributes.position,na=ge.attributes.normal,ua=ge.attributes.uv,ix=ge.index;_mkN.getNormalMatrix(o.matrix);
        for(var i=0;i<pa.count;i++){_mkV.fromBufferAttribute(pa,i).applyMatrix4(o.matrix);var q=(po+i)*3;pos[q]=_mkV.x;pos[q+1]=_mkV.y;pos[q+2]=_mkV.z;_mkV.fromBufferAttribute(na,i).applyMatrix3(_mkN).normalize();nor[q]=_mkV.x;nor[q+1]=_mkV.y;nor[q+2]=_mkV.z;uv[(po+i)*2]=ua.getX(i);uv[(po+i)*2+1]=ua.getY(i)}
        for(var j=0;j<ix.count;j++)idx[io+j]=ix.getX(j)+po;po+=pa.count;io+=ix.count;g.remove(o)});
      var geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('normal',new THREE.BufferAttribute(nor,3));geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));geo.setIndex(new THREE.BufferAttribute(idx,1));geo.computeBoundingSphere();
      var me=new THREE.Mesh(geo,b.m);me.castShadow=b.cs;me.receiveShadow=b.rs;g.add(me);
    });
  });
}
// animace: ph fáze chůze, a síla (0 stojí, 1 chodí, 1.5 běží), t čas, talk gestikulace
function animHuman(R,ph,a,t,talk,seed){
  var s=R.s,sw=Math.sin(ph);
  R.hip.position.y=.93*s+Math.abs(Math.cos(ph))*.03*a;
  R.legL.t.rotation.x=-sw*.7*a;R.legR.t.rotation.x=sw*.7*a;
  R.legL.s.rotation.x=Math.max(0,Math.sin(ph+1.3))*.95*a+.04;R.legR.s.rotation.x=Math.max(0,Math.sin(ph+1.3+Math.PI))*.95*a+.04;
  R.spine.rotation.y=sw*.1*a;R.spine.rotation.x=a>1.1?.22:(.02*a);
  R.armL.s.rotation.x=sw*.55*a;R.armR.s.rotation.x=-sw*.55*a;
  R.armL.e.rotation.x=-(.15+.4*a);R.armR.e.rotation.x=-(.15+.4*a);
  if(a<.05){
    R.spine.scale.y=1+Math.sin(t*1.8+seed)*.01;
    R.head.rotation.y=Math.sin(t*.5+seed)*.45;R.head.rotation.x=Math.sin(t*.37+seed*2)*.06;
  }else{R.spine.scale.y=1;R.head.rotation.y*=.85;R.head.rotation.x=0}
  if(R.umb&&R.umb.visible){R.armR.s.rotation.x=-.35;R.armR.e.rotation.x=-1.25}
  if(talk&&!(R.umb&&R.umb.visible)){
    R.armR.s.rotation.x=-.9+Math.sin(t*5+seed)*.22;R.armR.e.rotation.x=-1.05+Math.sin(t*6)*.2;
    R.armL.s.rotation.x=-.3+Math.sin(t*3.5+1)*.12;R.head.rotation.x=Math.sin(t*4)*.05;
  }
  var ra=-(R.spine.rotation.x+R.armR.s.rotation.x+R.armR.e.rotation.x);if(R.hang)R.hang.rotation.x=ra;if(R.umb.visible)R.umb.rotation.x=ra;
}
var NAMEM=['Petr','Jan','Martin','Tomáš','Lukáš','David','Jakub','Marek','Ondřej','Filip','Karel','Josef','Radek','Michal','Zdeněk','Aleš'],NAMEF=['Jana','Lenka','Eva','Petra','Tereza','Kateřina','Lucie','Hana','Marie','Veronika','Anna','Zuzana','Markéta','Ivana'],SURN=['Novák','Svoboda','Dvořák','Černý','Procházka','Kučera','Veselý','Horák','Němec','Marek','Pospíšil','Král','Beneš','Fiala','Sedláček'];
function fsur(n){return /ý$/.test(n)?n.replace(/ý$/,'á'):/á$/.test(n)?n:n+'ová'}
var ROLES={
 citizen:{l:'Občan',w:5,wal:[8,70]},oldie:{l:'Důchodce',w:2,wal:[5,45]},biz:{l:'Byznysmen',w:2,wal:[120,600]},tourist:{l:'Turista',w:2,wal:[60,250]},
 student:{l:'Student',w:3,wal:[5,50]},dealer:{l:'Dealer',w:2,wal:[60,320]},homeless:{l:'Bezdomovec',w:2,wal:[0,15]},thug:{l:'Floutek',w:1,wal:[20,140]},
 trader:{l:'Prodejce',w:1,wal:[80,260]},cop:{l:'Policista',w:2,wal:[30,120]},thief:{l:'Kapsář',w:1,wal:[20,90]}
};
function lookFor(role,fem,seed){
  function pk(a){return a[Math.floor(rnd()*a.length)]}
  var o={fem:fem,seed:seed,skin:pk(SKINS),hair:pk(HAIRS),hairStyle:fem?(rnd()<.35?4:1):(rnd()<.15?2:0),eye:pk(['#3a2a1c','#2a5a8a','#3a6a4a','#5a3a1c']),
    h:fem?.93+rnd()*.1:.97+rnd()*.12,w:.92+rnd()*.2,bot:pk([0x2a3a5a,0x3a3a44,0x4a3a2a,0x23262e]),top:pk([0x8a3a3a,0x3a5a8a,0x4a7a4a,0xa08a3a,0x6a4a8a,0xc8c8cc,0xd07a3a,0x2f6f6f]),shoe:pk([0x17171c,0x3a2a1e,0xd0d0d0]),
    beard:!fem&&rnd()<.3,glasses:rnd()<.15,short:rnd()<.35};
  if(fem&&rnd()<.4)o.dress=true;
  switch(role){
    case 'oldie':o.hair=0xb8b8b8;o.hairStyle=fem?4:2;o.h*=.94;o.coat=true;o.top=pk([0x8a7a5a,0x5a4a3a,0x6a6a72]);o.cane=true;o.short=false;o.glasses=true;break;
    case 'biz':o.top=0x20242e;o.bot=0x20242e;o.tie=pk([0xa02a2a,0x2a4aa0,0x1a1a1a]);o.briefcase=true;o.coat=!fem&&rnd()<.4;o.short=false;o.shoe=0x0f0f12;o.hairStyle=fem?1:0;break;
    case 'tourist':o.top=pk([0xe04a2a,0x2a9ae0,0xe0c02a]);o.hat='cap';o.hatC=pk([0xe0e0e0,0xe04a2a]);o.backpack=pk([0x2a5a2a,0x2a2a8a]);o.camera=true;o.short=true;break;
    case 'student':o.top=pk([0x5a5a8a,0x8a5a5a,0x3a7a6a,0x2a2a2a]);o.hat=rnd()<.4?'hood':null;o.backpack=pk([0xa04a2a,0x2a4aa0,0x222222]);o.short=false;break;
    case 'dealer':o.top=0x16161c;o.bot=0x1a1a20;o.hat=rnd()<.6?'hood':'cap';o.hatC=0x111;o.short=false;o.scar=rnd()<.4;o.glasses=false;break;
    case 'homeless':o.top=pk([0x5a4a3a,0x4a4a44,0x6a5a46]);o.bot=0x3a342c;o.hat='beanie';o.hatC=pk([0x4a4a55,0x6a3a2a]);o.bag=0x4a3a2a;o.beard=!fem;o.short=false;o.shoe=0x3a2a1e;o.coat=true;break;
    case 'thug':o.top=pk([0x15151a,0x8a1a1a]);o.bot=0x15151a;o.hat='cap';o.hatC=0x15151a;o.short=false;o.w*=1.12;o.scar=rnd()<.5;o.beard=!fem;break;
    case 'trader':o.top=0xd8d2c0;o.apron=0x2a6a3a;o.short=true;o.hat=null;break;
    case 'cop':o.top=0x1b2a4a;o.bot=0x16213a;o.hat='cop';o.hatC=0x0f1830;o.badge=true;o.short=false;o.beltC=0x2a2a2a;o.vest=0x2a3550;o.shoe=0x0f0f12;o.hairStyle=fem?4:0;break;
    case 'thief':o.top=0x1a1a22;o.bot=0x20202a;o.hat='hood';o.short=false;o.glasses=false;break;
  }
  return o;
}
function labelSprite(name,role){
  var c=mk(320,72),g=c.getContext('2d');g.fillStyle='rgba(8,10,18,.78)';var r=14;g.beginPath();g.moveTo(r,4);g.lineTo(316-r,4);g.quadraticCurveTo(316,4,316,4+r);g.lineTo(316,68-r);g.quadraticCurveTo(316,68,316-r,68);g.lineTo(r,68);g.quadraticCurveTo(4,68,4,68-r);g.lineTo(4,4+r);g.quadraticCurveTo(4,4,r,4);g.fill();
  g.strokeStyle='#fbb52b';g.lineWidth=2;g.stroke();
  g.fillStyle='#f2ead8';g.font='800 26px sans-serif';g.textBaseline='middle';g.textAlign='center';g.fillText(name,160,26);
  g.fillStyle='#fbb52b';g.font='600 20px sans-serif';g.fillText(role,160,50);
  var sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex(c),transparent:true,depthTest:false,depthWrite:false,opacity:0}));sp.scale.set(1.15,.26,1);sp.renderOrder=20;return sp;
}

function create(canvas,opt){
  opt=opt||{};
  if(typeof THREE==='undefined')return null;
  var renderer;
  try{renderer=new THREE.WebGLRenderer({canvas:canvas,antialias:!MOB&&(window.devicePixelRatio||1)<2,powerPreference:'high-performance'});}catch(e){return null}
  if(!renderer||!renderer.getContext())return null;
  try{MAXA=Math.min(8,renderer.capabilities.getMaxAnisotropy()||4)}catch(e){}
  var QL='auto';try{QL=localStorage.getItem('pl_q3')||'auto'}catch(e){}if(window.__Q)QL=window.__Q==='low'?'mid':'high';
  var MOB=QL==='high'?false:QL==='low'||QL==='mid'?true:(/Android|iPhone|iPad|Mobi/i.test(navigator.userAgent)||('ontouchstart' in window&&Math.min(screen.width,screen.height)<900));
  var pr=Math.min(window.devicePixelRatio||1,MOB?1.5:2),SB=MOB?28:34;
  renderer.setPixelRatio(pr);
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;try{renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08}catch(e){}
  var _tg=null;function TOONG(){if(!_tg){var d=new Uint8Array([105,105,105,170,170,170,255,255,255]);_tg=new THREE.DataTexture(d,3,1,THREE.RGBFormat);_tg.minFilter=_tg.magFilter=THREE.NearestFilter;_tg.generateMipmaps=false;_tg.needsUpdate=true}return _tg}
  if(!THREE.__pbr){THREE.__pbr=1;var _ML=THREE.MeshLambertMaterial,_MS=THREE.MeshStandardMaterial,MCH={},pbr=!MOB;
    THREE.MeshLambertMaterial=function(p){
      var key=null;if(p){var ok=true,ks=Object.keys(p);for(var i=0;i<ks.length;i++){var k=ks[i];if((k!=='color'&&k!=='emissive'&&k!=='emissiveIntensity')||typeof p[k]!=='number'){ok=false;break}}if(ok)key=JSON.stringify(p)}
      if(key&&MCH[key])return MCH[key];
      // komiks: kreslené (toon) stínování se 3 odstíny a sytější barvy
      var q=Object.assign({},p||{});if(typeof q.color==='number'){var hc=new THREE.Color(q.color),hsl={};hc.getHSL(hsl);hc.setHSL(hsl.h,Math.min(1,hsl.s*1.35+(hsl.s>.08?.06:0)),Math.min(.92,hsl.l*1.04+.02));q.color=hc}
      delete q.roughness;delete q.metalness;delete q.envMapIntensity;var m=new THREE.MeshToonMaterial(Object.assign({gradientMap:TOONG()},q));if(key)MCH[key]=m;return m;
    }}
  var scene=new THREE.Scene();
  var vg=document.createElement('div');vg.style.cssText='position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at center,transparent 42%,rgba(10,0,25,.65) 100%)';
  if(canvas.parentNode)canvas.parentNode.insertBefore(vg,canvas.nextSibling);
  var gradeOff=false,gradeStr='',NOIR=new THREE.Color(0x1a0d2e);
  if(!MOB)try{
    var es=new THREE.Scene(),eg=new THREE.SphereGeometry(50,32,20),epa=eg.attributes.position,ecl=new Float32Array(epa.count*3),ec=new THREE.Color();
    for(var ei=0;ei<epa.count;ei++){var ey=epa.getY(ei)/50;if(ey>0)ec.setHSL(.6,.55,.42+.35*(1-ey));else ec.setHSL(.09,.12,.26+ey*.12);ecl[ei*3]=ec.r;ecl[ei*3+1]=ec.g;ecl[ei*3+2]=ec.b}
    eg.setAttribute('color',new THREE.BufferAttribute(ecl,3));es.add(new THREE.Mesh(eg,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide})));
    var esun=new THREE.Mesh(new THREE.SphereGeometry(6,12,8),new THREE.MeshBasicMaterial({color:0xfff4d8}));esun.position.set(25,32,15);es.add(esun);
    var pmg=new THREE.PMREMGenerator(renderer);scene.environment=pmg.fromScene(es,.03).texture;pmg.dispose();
  }catch(e){}
  function setEnv(f,rainy){var k=(.05+f*.26)*(rainy?.7:1);for(var i=0;i<XM.length;i++)XM[i].envMapIntensity=k}
  var cam=new THREE.PerspectiveCamera(72,1,.25,520);
  scene.fog=new THREE.Fog(0x070b1a,25,150);
  scene.background=new THREE.Color(0x070b1a);

  var hemi=new THREE.HemisphereLight(0x8fa6ff,0x1a1a22,.5);scene.add(hemi);
  var sunL=new THREE.DirectionalLight(0xfff0cc,.5);scene.add(sunL);scene.add(sunL.target);
  var big=Math.min(window.innerWidth,window.innerHeight)>700;sunL.castShadow=true;sunL.shadow.mapSize.set(MOB?1024:big?2048:1536,MOB?1024:big?2048:1536);if(MOB)renderer.shadowMap.autoUpdate=false;
  var sc=sunL.shadow.camera;sc.left=-SB;sc.right=SB;sc.top=SB;sc.bottom=-SB;sc.near=1;sc.far=260;sunL.shadow.bias=-.0006;
  var phone=new THREE.PointLight(0x6fa8ff,0,14,1.6);scene.add(phone);

  // ---- obloha ----
  var skyGeo=new THREE.SphereGeometry(300,24,16),skyCol=new Float32Array(skyGeo.attributes.position.count*3);
  skyGeo.setAttribute('color',new THREE.BufferAttribute(skyCol,3));
  var skyMat=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide,fog:false,depthWrite:false});
  var sky=new THREE.Mesh(skyGeo,skyMat);sky.renderOrder=-10;scene.add(sky);
  var sunS=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(255,230,160),fog:false,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));sunS.scale.set(90,90,1);scene.add(sunS);
  var moonS=new THREE.Sprite(new THREE.SpriteMaterial({map:moonTex(),fog:false,transparent:true,depthWrite:false}));moonS.scale.set(22,22,1);scene.add(moonS);
  var moonG=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(160,190,255),fog:false,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));moonG.scale.set(80,80,1);scene.add(moonG);
  var cTex=cloudTex(),clouds=[];
  for(var ci=0;ci<14;ci++){
    var cm=new THREE.Sprite(new THREE.SpriteMaterial({map:cTex,fog:false,transparent:true,depthWrite:false,opacity:.6}));
    var ca=rnd()*Math.PI*2,cr=150+rnd()*100;cm.position.set(Math.sin(ca)*cr,70+rnd()*60,-Math.cos(ca)*cr);cm.scale.set(120+rnd()*80,40+rnd()*25,1);scene.add(cm);clouds.push({s:cm,a:ca,r:cr,sp:.004+rnd()*.006});
  }
  var starMat=new THREE.PointsMaterial({color:0xffffff,size:1.7,sizeAttenuation:false,transparent:true,opacity:1,fog:false,depthWrite:false});
  var sg2=new THREE.BufferGeometry(),sv=[];for(var si=0;si<500;si++){var u=rnd()*Math.PI*2,v=rnd()*1.3+.08,R=280;sv.push(Math.cos(u)*Math.cos(v)*R,Math.sin(v)*R,Math.sin(u)*Math.cos(v)*R)}
  sg2.setAttribute('position',new THREE.Float32BufferAttribute(sv,3));var stars=new THREE.Points(sg2,starMat);scene.add(stars);

  // ---- země ----
  function disc(r0,r1,y,mat,seg){var m=r0>0?new THREE.Mesh(new THREE.RingGeometry(r0,r1,seg||72),mat):new THREE.Mesh(new THREE.CircleGeometry(r1,seg||72),mat);m.rotation.x=-Math.PI/2;m.position.y=y;m.receiveShadow=true;scene.add(m);return m}
  var grass=disc(0,500,-.02,new THREE.MeshLambertMaterial({color:0x3a6e34}),48);
  var cT=cobbleTex('#5a4636',7,[1.55,1.18,.82]);cT.repeat.set(14,14);
  var cobM=new THREE.MeshLambertMaterial({map:cT,color:0xffffff});
  var cob=disc(0,PLAZA,.03,cobM);
  var cT2=cobbleTex('#4e4846',11,[1.32,1.16,1.0]);cT2.repeat.set(30,30);var pav=disc(RROAD1,RING+4.2,.06,new THREE.MeshLambertMaterial({map:cT2}));
  var aT=asphaltTex();aT.repeat.set(24,24);var roadM=new THREE.MeshLambertMaterial({map:aT});
  var road=disc(PLAZA+.4,RROAD1,.04,roadM);
  disc(RROAD1,RROAD1+.4,.09,new THREE.MeshLambertMaterial({color:0x7a7a84}));
  disc(PLAZA,PLAZA+.4,.09,new THREE.MeshLambertMaterial({color:0x7a7a84}));
  var outer=disc(RING+4.2,62,.02,new THREE.MeshLambertMaterial({map:cT2}));
  // pruhy na silnici (přerušované)
  var dashG=new THREE.BoxGeometry(.2,.02,1.6),dashM=new THREE.MeshBasicMaterial({color:0xe0c46a}),dashes=new THREE.InstancedMesh(dashG,dashM,56),dm=new THREE.Object3D();
  for(var di=0;di<56;di++){var da=di/56*Math.PI*2;dm.position.set(Math.sin(da)*25.7,.07,-Math.cos(da)*25.7);dm.rotation.y=Math.PI/2-da;dm.updateMatrix();dashes.setMatrixAt(di,dm.matrix)}
  scene.add(dashes);

  var homeSign=null,colliders=[],windowMats=[],bulbMats=[],hit=[],places={},doors={},spawns={},neons=[],lampLights=[],poolMats=[],halos=[];
  function addBox(x,z,hw,hd,rot){var c={x:x,z:z,hw:hw,hd:hd,c:Math.cos(rot),s:-Math.sin(rot),off:false};colliders.push(c);return c}

  var roofTile=new THREE.MeshLambertMaterial({color:0x8a3a2c}),roofSlate=new THREE.MeshLambertMaterial({color:0x3a3d48}),roofFlat=new THREE.MeshLambertMaterial({color:0x22242c}),trimM=new THREE.MeshLambertMaterial({color:0xcfc8b4});
  var prism=new THREE.CylinderGeometry(1,1,1,3);prism.rotateZ(Math.PI/2);prism.rotateX(-Math.PI/2);
  function gable(grp,w,d,h,rh,mat){var r=new THREE.Mesh(prism,mat);r.scale.set(w+.8,rh/1.5,(d+1.2)/1.732);r.position.y=h+rh/3;r.castShadow=true;grp.add(r);
    var ch=new THREE.Mesh(new THREE.BoxGeometry(.9,rh*.9,.9),new THREE.MeshLambertMaterial({color:0x6a5048}));ch.position.set(w*.28,h+rh*.8,d*.15);grp.add(ch)}

  // ---- budova: tělo, střecha, dveře, markýza ----
  var bGroups=[];
  function building(grp,w,d,h,base,roof,shop,castS){
    bGroups.push(grp);
    var fr=frontFacade(w,h,base,{shop:shop}),wl=wallSet(base);
    var geo=new THREE.BoxGeometry(w,h,d);
    scaleUV(geo,0,d/4,h/6.4);scaleUV(geo,1,d/4,h/6.4);scaleUV(geo,4,w/4,h/6.4);
    var mFront=new THREE.MeshLambertMaterial({map:fr[0],emissive:0xffffff,emissiveMap:fr[1],emissiveIntensity:0});
    var mSide=new THREE.MeshLambertMaterial({map:wl[0],emissive:0xffffff,emissiveMap:wl[1],emissiveIntensity:0});
    var mTop=new THREE.MeshLambertMaterial({color:0x22242c});
    windowMats.push(mFront,mSide);
    var b=new THREE.Mesh(geo,[mSide,mSide,mTop,mTop,mSide,mFront]);b.position.y=h/2;b.castShadow=castS!==false;b.userData.keep=1;b.receiveShadow=true;grp.add(b);
    if(roof==='g'){gable(grp,w,d,h,3.2,roofTile)}
    else if(roof==='b'){
      var pm=new THREE.Mesh(new THREE.BoxGeometry(w+.6,.5,d+.6),trimM);pm.position.y=h+.25;grp.add(pm);
      for(var c=0;c<4;c++){var col=new THREE.Mesh(new THREE.CylinderGeometry(.4,.45,h-1.5,12),trimM);col.position.set(-w*.33+c*w*.22,(h-1.5)/2+.4,-d/2-1.6);col.castShadow=true;grp.add(col)}
      var ped=new THREE.Mesh(prism,trimM);ped.scale.set(w*.9,1.1,1.2);ped.position.set(0,h-.7,-d/2-1.6);ped.rotation.y=0;grp.add(ped);
      var st=new THREE.Mesh(new THREE.BoxGeometry(w*.9,.4,3.2),trimM);st.position.set(0,.2,-d/2-1.6);grp.add(st);
      var rf=new THREE.Mesh(new THREE.BoxGeometry(w+.4,.5,d+.4),roofFlat);rf.position.y=h+.7;grp.add(rf);
    }else{
      var par=new THREE.Mesh(new THREE.BoxGeometry(w+.5,.9,d+.5),new THREE.MeshLambertMaterial({color:0x2a2c34}));par.position.y=h+.45;par.castShadow=true;grp.add(par);
      for(var a=0;a<2;a++){var ac=new THREE.Mesh(new THREE.BoxGeometry(1.6,1,1.4),new THREE.MeshLambertMaterial({color:0x5a5e68}));ac.position.set(-w*.25+a*w*.35,h+1.4,d*.15);grp.add(ac)}
    }
    // dveře + markýza
    var door=new THREE.Mesh(new THREE.BoxGeometry(1.9,2.9,.3),new THREE.MeshLambertMaterial({color:0x3a2412,emissive:0x2a1608}));door.position.set(0,1.45,-d/2-.12);grp.add(door);
    var df=new THREE.Mesh(new THREE.BoxGeometry(2.3,3.2,.2),trimM);df.position.set(0,1.6,-d/2-.02);grp.add(df);
    var aw=new THREE.Mesh(new THREE.BoxGeometry(3.4,.18,1.4),new THREE.MeshLambertMaterial({color:0x8a2a2a}));aw.position.set(0,3.3,-d/2-.75);aw.rotation.x=.2;aw.castShadow=true;grp.add(aw);
    var dl=new THREE.Mesh(new THREE.SphereGeometry(.16,8,8),new THREE.MeshBasicMaterial({color:0xffd98a}));dl.position.set(0,3.05,-d/2-.35);grp.add(dl);bulbMats.push(dl.material);
    return b;
  }

  var wallCols=['#cfc3a8','#a9b8a0','#b8a0a0','#c4b48e','#9fb0c4','#d2b79a','#b6b0c8'];
  // ---- hlavní místa ----
  var N=PLACES.length,ptypes=[];
  PLACES.forEach(function(p,i){
    var key=p[0],ang=(i/N)*Math.PI*2+0.2;
    var cx=Math.sin(ang)*RING,cz=-Math.cos(ang)*RING;
    var dir=new THREE.Vector3(-Math.sin(ang),0,Math.cos(ang));
    var grp=new THREE.Group();grp.position.set(cx,0,cz);grp.rotation.y=Math.atan2(dir.x,dir.z)+Math.PI;scene.add(grp);
    var w=p[4],d=p[5],h=p[6],hb,signY,signZ;
    if(w){
      building(grp,w,d,h,p[3],p[7],key==='dark'||key==='street'?'#c06ad8':key==='bank'?'#fff0c0':null);
      hb=new THREE.Mesh(new THREE.BoxGeometry(w,h+3,d),new THREE.MeshBasicMaterial({visible:false}));hb.position.y=(h+3)/2;
      signY=Math.min(h-1.2,4.9);signZ=-d/2-.18;
      addBox(cx,cz,w/2+.5,d/2+.5,grp.rotation.y);
    }else{
      var isF=key==='forest';
      var base=new THREE.Mesh(new THREE.BoxGeometry(18,.3,14),new THREE.MeshLambertMaterial({color:isF?0x14301c:0x1f4a2a}));base.position.y=.15;base.receiveShadow=true;grp.add(base);
      var pm=new THREE.MeshLambertMaterial({color:0x3a2616});
      [-3.4,3.4].forEach(function(x){var po=new THREE.Mesh(new THREE.BoxGeometry(.5,5.4,.5),pm);po.position.set(x,2.7,-6.8);po.castShadow=true;grp.add(po)});
      var tm=new THREE.MeshLambertMaterial({color:isF?0x1c5a2e:0x2f8a44}),trm=new THREE.MeshLambertMaterial({color:0x3a2616});
      for(var t=0;t<(isF?22:11);t++){
        var tx=(rnd()-.5)*16,tz=(rnd()-.5)*10+1.5,th=isF?6+rnd()*5:3.4+rnd()*2.2;
        var tr=new THREE.Mesh(new THREE.CylinderGeometry(.25,.35,th*.45,6),trm);tr.position.set(tx,th*.22,tz);grp.add(tr);
        var cr=isF?new THREE.Mesh(new THREE.ConeGeometry(1.7,th*.8,8),tm):new THREE.Mesh(new THREE.SphereGeometry(1.5+rnd()*.6,8,6),tm);cr.position.set(tx,th*.6,tz);cr.castShadow=true;grp.add(cr);
      }
      if(!isF){var bench=new THREE.Mesh(new THREE.BoxGeometry(2.4,.4,.7),pm);bench.position.set(-3,.5,-4.5);grp.add(bench);
        var lakeM=new THREE.Mesh(new THREE.CylinderGeometry(2.2,2.2,.06,20),new THREE.MeshLambertMaterial({color:0x2a5f8a,emissive:0x0a2a44}));lakeM.position.set(4,.33,.5);grp.add(lakeM)}
      hb=new THREE.Mesh(new THREE.BoxGeometry(18,8,14),new THREE.MeshBasicMaterial({visible:false}));hb.position.y=4;
      d=14;w=18;signY=5.7;signZ=-6.8;
      addBox(cx,cz,9,7,grp.rotation.y);
    }
    hb.userData.key=key;grp.add(hb);hit.push(hb);
    var sg=new THREE.Mesh(new THREE.PlaneGeometry(6.4,2),new THREE.MeshBasicMaterial({map:signTexture(p[1],p[2]),side:THREE.DoubleSide}));
    sg.position.set(0,signY,signZ-.05);sg.rotation.y=Math.PI;grp.add(sg);if(key==='home')homeSign=sg;
    if(key==='dark'||key==='street'){
      var nm=new THREE.MeshBasicMaterial({color:key==='dark'?0xc06aff:0x4affb0});
      var nb=new THREE.Mesh(new THREE.BoxGeometry(6.8,.12,.12),nm);nb.position.set(0,signY-1.25,signZ-.15);grp.add(nb);
      var nb2=nb.clone();nb2.position.y=signY+1.25;grp.add(nb2);neons.push(nm);
    }
    var po=dir.clone();
    places[key]={pos:new THREE.Vector3(cx,0,cz),w:w,d:d,ang:ang,dir:dir,name:p[2],emoji:p[1],group:grp};
    doors[key]=new THREE.Vector3(cx+dir.x*(d/2+2.4),0,cz+dir.z*(d/2+2.4));
    spawns[key]=new THREE.Vector3(cx+dir.x*(RING-18.8),0,cz+dir.z*(RING-18.8));
  });

  // ---- vložené domy mezi místy a kostel ----
  var gaps=[];
  for(var gi=0;gi<N;gi++){
    var a0=PLACES[gi],a1=PLACES[(gi+1)%N];
    var gw=2*Math.PI*RING/N-((a0[4]||18)/2+(a1[4]||18)/2);
    gaps.push({i:gi,gw:gw,ang:((gi+.5)/N)*Math.PI*2+0.2});
  }
  var best=0;gaps.forEach(function(g,k){if(g.gw>gaps[best].gw)best=k});
  var busStopAng=null;
  gaps.forEach(function(g,k){
    if(g.gw<5.5)return;
    var isCh=(k===best),w=Math.min(isCh?10:12,g.gw-3.2),d=7+rnd()*2,h=isCh?9:6+Math.floor(rnd()*3)*3.2;
    var cx=Math.sin(g.ang)*RING,cz=-Math.cos(g.ang)*RING,dir=new THREE.Vector3(-Math.sin(g.ang),0,Math.cos(g.ang));
    var grp=new THREE.Group();grp.position.set(cx,0,cz);grp.rotation.y=Math.atan2(dir.x,dir.z)+Math.PI;scene.add(grp);
    building(grp,w,d,h,isCh?'#d8c9a4':wallCols[k%wallCols.length],isCh?'g':(k%3===0?'f':'g'),null);
    addBox(cx,cz,w/2+.4,d/2+.4,grp.rotation.y);
    if(isCh){
      var tw=new THREE.Mesh(new THREE.BoxGeometry(4.6,22,4.6),new THREE.MeshLambertMaterial({color:0xd8c9a4,emissive:0xffffff,emissiveMap:wallSet('#d8c9a4')[1],emissiveIntensity:0}));windowMats.push(tw.material);
      tw.material.map=wallSet('#d8c9a4')[0];scaleUV(tw.geometry,0,1,3);scaleUV(tw.geometry,1,1,3);scaleUV(tw.geometry,4,1,3);scaleUV(tw.geometry,5,1,3);
      tw.position.set(0,h+7,d*.1);tw.castShadow=true;grp.add(tw);
      var sp=new THREE.Mesh(new THREE.ConeGeometry(3.6,9,8),new THREE.MeshLambertMaterial({color:0x3a2a28}));sp.position.set(0,h+22,d*.1);sp.castShadow=true;grp.add(sp);
      var ck=mk(128,128),cg=ck.getContext('2d');cg.fillStyle='#f4ecd0';cg.beginPath();cg.arc(64,64,56,0,7);cg.fill();cg.strokeStyle='#222';cg.lineWidth=5;cg.beginPath();cg.arc(64,64,56,0,7);cg.stroke();cg.lineWidth=7;cg.beginPath();cg.moveTo(64,64);cg.lineTo(64,24);cg.stroke();cg.beginPath();cg.moveTo(64,64);cg.lineTo(92,74);cg.stroke();
      var clk=new THREE.Mesh(new THREE.CircleGeometry(1.7,24),new THREE.MeshBasicMaterial({map:tex(ck)}));clk.position.set(0,h+16,d*.1-2.35);clk.rotation.y=Math.PI;grp.add(clk);
      var cross=new THREE.Mesh(new THREE.BoxGeometry(.15,1.6,.15),new THREE.MeshLambertMaterial({color:0xd9b44a}));cross.position.set(0,h+27.4,d*.1);grp.add(cross);
    }
  });
  // autobusová zastávka (u některé mezery)
  (function(){
    var k=(best+4)%gaps.length,g=gaps[k],r=RROAD1+1.6,x=Math.sin(g.ang)*r,z=-Math.cos(g.ang)*r;
    var grp=new THREE.Group();grp.position.set(x,0,z);grp.rotation.y=Math.atan2(-Math.sin(g.ang),Math.cos(g.ang))+Math.PI;scene.add(grp);
    var gm=new THREE.MeshLambertMaterial({color:0x3a3f4a}),glM=new THREE.MeshLambertMaterial({color:0x6a88aa,transparent:true,opacity:.35});
    for(var s=-1;s<=1;s+=2){var pl=new THREE.Mesh(new THREE.BoxGeometry(.12,2.8,.12),gm);pl.position.set(s*2.2,1.4,0);grp.add(pl)}
    var rf=new THREE.Mesh(new THREE.BoxGeometry(5,.14,2.2),gm);rf.position.y=2.85;rf.castShadow=true;grp.add(rf);
    var gl=new THREE.Mesh(new THREE.BoxGeometry(4.6,2.2,.05),glM);gl.position.set(0,1.4,.9);grp.add(gl);
    var bn=new THREE.Mesh(new THREE.BoxGeometry(2.4,.1,.5),gm);bn.position.set(0,.6,.6);grp.add(bn);
    var dc=mk(256,128),dg=dc.getContext('2d');dg.fillStyle='#050505';dg.fillRect(0,0,256,128);dg.fillStyle='#ff9a2a';dg.font='700 20px monospace';dg.fillText('MHD Trutnov',10,26);dg.font='700 22px monospace';dg.fillText('4  Střena     2 min',10,62);dg.fillText('6  25. R. H.   6 min',10,92);dg.fillText('9  anl. nádr. 13 min',10,120);
    var dp=new THREE.Mesh(new THREE.PlaneGeometry(1.9,.95),new THREE.MeshBasicMaterial({map:tex(dc)}));dp.position.set(2.8,2.0,.3);grp.add(dp);
    var sgn=new THREE.Mesh(new THREE.BoxGeometry(.8,.9,.1),new THREE.MeshBasicMaterial({color:0x1d4a9e}));sgn.position.set(2.8,3.0,.3);grp.add(sgn);
    addBox(x,z,2.6,1.2,grp.rotation.y);
  })();

  // ---- fontána, stromy, lavičky, koše uprostřed ----
  var stone=new THREE.MeshLambertMaterial({color:0x7c7c86});
  var fo=new THREE.Mesh(new THREE.CylinderGeometry(3.8,4.2,1,28),stone);fo.position.y=.5;fo.castShadow=true;scene.add(fo);[0,Math.PI/4].forEach(function(r0){addBox(0,0,3.3,3.3,r0)});
  var wa=new THREE.Mesh(new THREE.CylinderGeometry(3.4,3.4,.12,28),new THREE.MeshLambertMaterial({color:0x2a6a9a,emissive:0x0c3050}));wa.position.y=1.02;scene.add(wa);
  var fo2=new THREE.Mesh(new THREE.CylinderGeometry(.5,.7,2.4,12),stone);fo2.position.y=2.1;fo2.castShadow=true;scene.add(fo2);
  var fo3=new THREE.Mesh(new THREE.CylinderGeometry(1.5,1.5,.25,20),stone);fo3.position.y=3.2;scene.add(fo3);
  colliders.push({x:0,z:0,hw:4.4,hd:4.4,c:1,s:0});
  var tmat=new THREE.MeshLambertMaterial({color:0x2c6e3a}),tmat2=new THREE.MeshLambertMaterial({color:0x3c7a2a}),trm2=new THREE.MeshLambertMaterial({color:0x3a2616});
  for(var ti=0;ti<9;ti++){
    var ta=ti/9*Math.PI*2+.3,tr2=13.5,tx=Math.sin(ta)*tr2,tz=-Math.cos(ta)*tr2;
    var tt=new THREE.Mesh(new THREE.CylinderGeometry(.25,.4,3,7),trm2);tt.position.set(tx,1.5,tz);tt.castShadow=true;scene.add(tt);addBox(tx,tz,.35,.35,0);
    var tc=new THREE.Mesh(new THREE.SphereGeometry(2.4,10,8),ti%2?tmat:tmat2);tc.position.set(tx,4.2,tz);tc.scale.y=.9;tc.castShadow=true;scene.add(tc);
    // lavička vedle stromu
    var bn=new THREE.Mesh(new THREE.BoxGeometry(2.2,.5,.7),new THREE.MeshLambertMaterial({color:0x5a3c24}));bn.position.set(Math.sin(ta+.14)*(tr2+3.4),.5,-Math.cos(ta+.14)*(tr2+3.4));bn.rotation.y=-(ta+.14);scene.add(bn);addBox(bn.position.x,bn.position.z,1.1,.4,bn.rotation.y);
    var bb=new THREE.Mesh(new THREE.BoxGeometry(2.2,.6,.12),bn.material);bb.position.copy(bn.position);bb.position.y=.9;bb.rotation.y=bn.rotation.y;bb.translateZ(.3);scene.add(bb);
    var bk=new THREE.Mesh(new THREE.CylinderGeometry(.28,.28,.8,8),new THREE.MeshLambertMaterial({color:0x303640}));bk.position.set(Math.sin(ta-.12)*(tr2+3.4),.4,-Math.cos(ta-.12)*(tr2+3.4));scene.add(bk);addBox(bk.position.x,bk.position.z,.28,.28,0);
  }

  // ---- lampy (plaza + chodník) ----
  var poleM=new THREE.MeshLambertMaterial({color:0x22232b}),haloTex=glowTex(255,214,140),poolTex=glowTex(255,200,120);
  var streakTex=(function(){var c=mk(32,256),g=c.getContext('2d'),gr=g.createLinearGradient(0,0,0,256);gr.addColorStop(0,'rgba(255,205,140,0)');gr.addColorStop(.15,'rgba(255,205,140,.9)');gr.addColorStop(.45,'rgba(255,190,120,.45)');gr.addColorStop(1,'rgba(255,180,110,0)');
    g.fillStyle=gr;g.fillRect(0,0,32,256);var gx=g.getImageData(0,0,32,256),d=gx.data;for(var y=0;y<256;y++)for(var x=0;x<32;x++){var k=1-Math.abs(x-15.5)/16;d[(y*32+x)*4+3]*=k*k*(.75+Math.random()*.25)}g.putImageData(gx,0,0);return tex(c)})();
  var streakM=new THREE.MeshBasicMaterial({map:streakTex,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0}),streakG=new THREE.PlaneGeometry(1.1,10);streakG.rotateX(-Math.PI/2);streakG.translate(0,0,5.4);
  var beamM=new THREE.MeshBasicMaterial({map:glowTex(255,240,210),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0}),beamG=new THREE.PlaneGeometry(3.4,11);beamG.rotateX(-Math.PI/2);
  var lampObjs=[],lampT=0,fc2=0,shOpt=0;
  function lamp(x,z){
    var po=new THREE.Mesh(new THREE.CylinderGeometry(.09,.14,5.2,6),poleM);po.position.set(x,2.6,z);po.castShadow=!MOB;po.userData.merge=1;scene.add(po);addBox(x,z,.16,.16,0);
    if(!lamp.bm){lamp.bm=new THREE.MeshBasicMaterial({color:0xffe0a0});bulbMats.push(lamp.bm)}var bm=lamp.bm;
    var bu=new THREE.Mesh(new THREE.SphereGeometry(.35,10,8),bm);bu.position.set(x,5.3,z);bu.userData.merge=1;scene.add(bu);
    var hs=new THREE.Sprite(new THREE.SpriteMaterial({map:haloTex,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0}));hs.position.set(x,5.3,z);hs.scale.set(5.5,5.5,1);scene.add(hs);halos.push(hs);
    var pm=new THREE.MeshBasicMaterial({map:poolTex,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0});
    var pl=new THREE.Mesh(new THREE.PlaneGeometry(13,13),pm);pl.rotation.x=-Math.PI/2;pl.position.set(x,.11,z);scene.add(pl);poolMats.push(pm);
    var rs2=new THREE.Mesh(streakG,streakM);rs2.position.set(x,.125,z);rs2.visible=false;scene.add(rs2);lampObjs.push({x:x,z:z,hs:hs,pl:pl,bu:bu,rs:rs2});
  }
  for(var l=0;l<12;l++){var la=l/12*Math.PI*2+.1;lamp(Math.sin(la)*18.6,-Math.cos(la)*18.6)}
  for(var l2=0;l2<22;l2++){var la2=l2/22*Math.PI*2+.2+Math.PI/22;lamp(Math.sin(la2)*(RROAD1+.9),-Math.cos(la2)*(RROAD1+.9))}
  var plights=[];
  for(var q=0;q<4;q++){var pl2=new THREE.PointLight(0xffc880,0,36,1.5);pl2.position.set(Math.sin(q*1.57)*14,5,-Math.cos(q*1.57)*14);scene.add(pl2);plights.push(pl2)}

  // kaluže
  var puddleM=new THREE.MeshBasicMaterial({color:0x0b0f1c,transparent:true,opacity:0,depthWrite:false}),puddles=[];
  for(var pu=0;pu<26;pu++){var pa=rnd()*Math.PI*2,pr2=PLAZA+1+rnd()*8;var pm2=new THREE.Mesh(new THREE.CircleGeometry(.8+rnd()*1.6,14),puddleM);pm2.rotation.x=-Math.PI/2;pm2.userData.merge=1;pm2.position.set(Math.sin(pa)*pr2,.1,-Math.cos(pa)*pr2);scene.add(pm2)}
  for(var pu2=0;pu2<14;pu2++){var pa2=rnd()*Math.PI*2,pr3=3+rnd()*15;var pm3=new THREE.Mesh(new THREE.CircleGeometry(.7+rnd()*1.2,14),puddleM);pm3.rotation.x=-Math.PI/2;pm3.userData.merge=1;pm3.position.set(Math.sin(pa2)*pr3,.06,-Math.cos(pa2)*pr3);scene.add(pm3)}

  // ---- kulisy za městem: domy, strom, kopec s hradem ----
  var bgBox=new THREE.BoxGeometry(1,1,1),bgW=wallSet('#c9bfa6'),bgMat=new THREE.MeshLambertMaterial({map:bgW[0],emissive:0xffffff,emissiveMap:bgW[1],emissiveIntensity:0});windowMats.push(bgMat);
  var NB=90,bgI=new THREE.InstancedMesh(bgBox,bgMat,NB),bgR=new THREE.InstancedMesh(prism,roofTile,NB),om=new THREE.Object3D(),oc=new THREE.Color();
  for(var bi=0;bi<NB;bi++){
    var ba=rnd()*Math.PI*2,br=136+rnd()*34,bw=10+rnd()*10,bd=9+rnd()*7,bh=8+rnd()*14;
    om.position.set(Math.sin(ba)*br,bh/2,-Math.cos(ba)*br);om.rotation.set(0,rnd()*3,0);om.scale.set(bw,bh,bd);om.updateMatrix();bgI.setMatrixAt(bi,om.matrix);
    om.position.y=bh+1.4;om.scale.set(bw+.8,1.6/1.5*1.4,(bd+1)/1.732);om.updateMatrix();bgR.setMatrixAt(bi,om.matrix);
    bgI.setColorAt(bi,oc.setHSL(.08+rnd()*.05,.2+rnd()*.15,.55+rnd()*.15));
  }
  scene.add(bgI);scene.add(bgR);
  var NT=240,tI=new THREE.InstancedMesh(new THREE.ConeGeometry(1,1,7),new THREE.MeshLambertMaterial({color:0x173522}),NT);
  for(var tk=0;tk<NT;tk++){var tka=rnd()*Math.PI*2,tkr=130+rnd()*75,tkh=10+rnd()*12;om.rotation.set(0,0,0);om.position.set(Math.sin(tka)*tkr,tkh/2,-Math.cos(tka)*tkr);om.scale.set(4+rnd()*3,tkh,4+rnd()*3);om.updateMatrix();tI.setMatrixAt(tk,om.matrix)}
  scene.add(tI);
  var hill=new THREE.Mesh(new THREE.ConeGeometry(52,34,18),new THREE.MeshLambertMaterial({color:0x15301c}));hill.position.set(170,17,-190);scene.add(hill);
  var casM=new THREE.MeshLambertMaterial({color:0xcdb592,emissive:0xffffff,emissiveMap:wallSet('#cdb592')[1],emissiveIntensity:0});casM.map=wallSet('#cdb592')[0];windowMats.push(casM);
  var cg1=new THREE.Mesh(new THREE.BoxGeometry(22,11,9),casM);cg1.position.set(170,40,-190);scene.add(cg1);
  [-9,9].forEach(function(x){var tw=new THREE.Mesh(new THREE.CylinderGeometry(3.2,3.4,18,10),casM);tw.position.set(170+x,43,-190);scene.add(tw);var tc=new THREE.Mesh(new THREE.ConeGeometry(4.2,8,10),new THREE.MeshLambertMaterial({color:0x8a2a22}));tc.position.set(170+x,56,-190);scene.add(tc)});
  var cr=new THREE.Mesh(prism,roofTile);cr.scale.set(24,4,5.8);cr.position.set(170,48.6,-190);scene.add(cr);
  var mtn=new THREE.InstancedMesh(new THREE.ConeGeometry(1,1,6),new THREE.MeshLambertMaterial({color:0x101828}),18);
  for(var mi=0;mi<18;mi++){var ma=mi/18*Math.PI*2,mh=40+rnd()*50;om.position.set(Math.sin(ma)*340,mh/2-4,-Math.cos(ma)*340);om.scale.set(70+rnd()*50,mh,70+rnd()*40);om.updateMatrix();mtn.setMatrixAt(mi,om.matrix)}
  scene.add(mtn);

  // ---- vozidla ----
  var gWheel=new THREE.CylinderGeometry(.34,.34,.26,12);gWheel.rotateZ(Math.PI/2);
  var wheelM=new THREE.MeshLambertMaterial({color:0x111216}),headM=new THREE.MeshBasicMaterial({color:0xfff2c0}),tailM=new THREE.MeshBasicMaterial({color:0xff2a2a}),glassM=new THREE.MeshLambertMaterial({color:0x1a2230});glassM.roughness=.06;glassM.metalness=.75;
  function car(color,len){
    len=len||4.2;var g=new THREE.Group();
    var bmat=new THREE.MeshLambertMaterial({color:color});bmat.roughness=.3;bmat.metalness=.55;
    var body=new THREE.Mesh(new THREE.BoxGeometry(1.9,.75,len),bmat);body.position.y=.7;body.castShadow=true;g.add(body);
    var cab=new THREE.Mesh(new THREE.BoxGeometry(1.65,.62,len*.5),glassM);cab.position.set(0,1.3,-.1);cab.castShadow=true;g.add(cab);
    var roof=new THREE.Mesh(new THREE.BoxGeometry(1.7,.08,len*.46),body.material);roof.position.set(0,1.64,-.1);g.add(roof);
    [[-.85,len*.32],[.85,len*.32],[-.85,-len*.32],[.85,-len*.32]].forEach(function(p){var w=new THREE.Mesh(gWheel,wheelM);w.position.set(p[0],.34,p[1]);g.add(w)});
    [-.6,.6].forEach(function(x){var hl=new THREE.Mesh(new THREE.BoxGeometry(.45,.2,.08),headM);hl.position.set(x,.8,len/2+.02);g.add(hl);var tl=new THREE.Mesh(new THREE.BoxGeometry(.4,.18,.08),tailM);tl.position.set(x,.8,-len/2-.02);g.add(tl)});
    mergeLocal(g);return g;
  }
  function mergeLocal(g){
    var B={};g.children.slice().forEach(function(o){if(!o.isMesh||Array.isArray(o.material)||!o.geometry.index)return;o.updateMatrix();(B[o.material.uuid]||(B[o.material.uuid]={m:o.material,cs:o.castShadow,l:[]})).l.push(o)});
    var v=new THREE.Vector3(),nm=new THREE.Matrix3();
    Object.keys(B).forEach(function(k){
      var b=B[k];if(b.l.length<2)return;var np=0,ni=0;b.l.forEach(function(o){np+=o.geometry.attributes.position.count;ni+=o.geometry.index.count});
      var pos=new Float32Array(np*3),nor=new Float32Array(np*3),uv=new Float32Array(np*2),idx=new Uint16Array(ni),po=0,io=0;
      b.l.forEach(function(o){var ge=o.geometry,pa=ge.attributes.position,na=ge.attributes.normal,ua=ge.attributes.uv,ix=ge.index;nm.getNormalMatrix(o.matrix);
        for(var i=0;i<pa.count;i++){v.fromBufferAttribute(pa,i).applyMatrix4(o.matrix);var q=(po+i)*3;pos[q]=v.x;pos[q+1]=v.y;pos[q+2]=v.z;v.fromBufferAttribute(na,i).applyMatrix3(nm).normalize();nor[q]=v.x;nor[q+1]=v.y;nor[q+2]=v.z;uv[(po+i)*2]=ua.getX(i);uv[(po+i)*2+1]=ua.getY(i)}
        for(var j=0;j<ix.count;j++)idx[io+j]=ix.getX(j)+po;po+=pa.count;io+=ix.count;g.remove(o)});
      var geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('normal',new THREE.BufferAttribute(nor,3));geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));geo.setIndex(new THREE.BufferAttribute(idx,1));
      var me=new THREE.Mesh(geo,b.m);me.castShadow=b.cs;g.add(me);
    });
  }
  var carCols=[0xb03030,0x2f5fa8,0xdadde4,0x2a2c34,0x4a8a5a,0xc8a83a,0x7a3a8a];
  var TL={t:0,red:null,grn:null};
  var lanes=[{r:24,sp:.2,ph:0,v:[],hold:1},{r:27.2,sp:.15,ph:0,v:[],hold:1}];
  for(var ci2=0;ci2<5;ci2++){var cc=car(carCols[ci2%carCols.length]);scene.add(cc);lanes[0].v.push({m:cc,off:ci2/5*Math.PI*2})}
  // autobus na vnější lajně
  var bus=new THREE.Group();
  var bb2=new THREE.Mesh(new THREE.BoxGeometry(2.6,3,11),new THREE.MeshLambertMaterial({color:0xe8ecf4,emissive:0x223055,emissiveIntensity:.15}));bb2.position.y=2;bb2.castShadow=true;bus.add(bb2);
  var bs=new THREE.Mesh(new THREE.BoxGeometry(2.64,1,11.02),new THREE.MeshLambertMaterial({color:0x1d4aa0}));bs.position.y=.9;bus.add(bs);
  var bw=new THREE.Mesh(new THREE.BoxGeometry(2.66,1.1,9.4),new THREE.MeshBasicMaterial({color:0x2a3550}));bw.position.y=2.6;bus.add(bw);
  var bwi=new THREE.Mesh(new THREE.BoxGeometry(2.68,.9,9),new THREE.MeshBasicMaterial({color:0xffe9b0,transparent:true,opacity:0}));bwi.position.y=2.6;bus.add(bwi);
  [-1,1].forEach(function(s){var hl=new THREE.Mesh(new THREE.BoxGeometry(.5,.35,.1),headM);hl.position.set(s*.8,1.1,5.52);bus.add(hl);[[-4,s],[4,s]].forEach(function(p){var wh=new THREE.Mesh(gWheel,wheelM);wh.position.set(p[1]*1.3,.5,p[0]);bus.add(wh)})});
  scene.add(bus);lanes[1].v.push({m:bus,off:0});
  var polCar=car(0xe8ecf4);var pstripe=new THREE.Mesh(new THREE.BoxGeometry(1.92,.3,2.2),new THREE.MeshLambertMaterial({color:0x1d3a8a}));pstripe.position.y=.8;polCar.add(pstripe);
  var siR=new THREE.Mesh(new THREE.BoxGeometry(.5,.18,.3),new THREE.MeshBasicMaterial({color:0xff2020})),siB=new THREE.Mesh(new THREE.BoxGeometry(.5,.18,.3),new THREE.MeshBasicMaterial({color:0x2060ff}));
  siR.position.set(-.45,1.75,-.1);siB.position.set(.45,1.75,-.1);polCar.add(siR);polCar.add(siB);
  var siL=new THREE.PointLight(0xff3030,0,20,1.6);siL.position.set(0,2.2,0);polCar.add(siL);
  polCar.visible=false;scene.add(polCar);lanes[1].v.push({m:polCar,off:Math.PI,police:true});
  // zaparkovaná auta u chodníku
  var parked=[],hitCars=[];
  function regCar(m,own,tier,len){
    var c={m:m,own:own,tier:tier,len:len,id:parked.length};
    c.col=addBox(m.position.x,m.position.z,1.1,len/2+.1,m.rotation.y);
    var hbx=new THREE.Mesh(new THREE.BoxGeometry(2.4,2,len+.5),new THREE.MeshBasicMaterial({visible:false}));hbx.position.y=1;hbx.userData.car=c;m.add(hbx);hitCars.push(hbx);c.hb=hbx;
    parked.push(c);return c;
  }
  function unregCar(c){scene.remove(c.m);var k=colliders.indexOf(c.col);if(k>=0)colliders.splice(k,1);k=hitCars.indexOf(c.hb);if(k>=0)hitCars.splice(k,1);k=parked.indexOf(c);if(k>=0)parked.splice(k,1)}
  for(var pc=0;pc<8;pc++){var pca=((pc%N)+.5)/N*Math.PI*2+.2,c3=car(carCols[(pc+2)%carCols.length],4.0);c3.position.set(Math.sin(pca)*28.9,0,-Math.cos(pca)*28.9);c3.rotation.y=Math.PI/2-pca+(pc%2?0:Math.PI);scene.add(c3);regCar(c3,false,0,4.0)}

  // ---- ROZŠÍŘENÍ MĚSTA: vnější čtvrti, okruhy, třídy, park s jezerem, průmyslová zóna ----
  function discS(r0,r1,y,mat,seg,baseR){var m=disc(r0,r1,y,mat,seg);var uv=m.geometry.attributes.uv,f=r1/baseR;for(var i=0;i<uv.count;i++)uv.setXY(i,(uv.getX(i)-.5)*f+.5,(uv.getY(i)-.5)*f+.5);uv.needsUpdate=true;return m}
  var XA=[Math.PI/4,3*Math.PI/4,5*Math.PI/4,7*Math.PI/4],xCurb=new THREE.MeshLambertMaterial({color:0x7a7a84}),xPv=new THREE.MeshLambertMaterial({map:cT2});
  function angD(a,b){var d=a-b;return Math.abs(Math.atan2(Math.sin(d),Math.cos(d)))}
  function nearAve(x,z,m){for(var k=0;k<4;k++){var A=XA[k],al=x*Math.sin(A)-z*Math.cos(A),la=Math.abs(x*Math.cos(A)+z*Math.sin(A));if(al>40&&la<m)return true}return false}
  var XRING=[[76,72,80],[109,105,113],[142,138,146],[176,172,180]];
  XRING.forEach(function(q){
    discS(q[1],q[2],.04,roadM,120,30);
    discS(q[1]-3,q[1],.06,xPv,120,43.2);discS(q[2],q[2]+3,.06,xPv,120,43.2);
    discS(q[1],q[1]+.3,.09,xCurb,120,30);discS(q[2]-.3,q[2],.09,xCurb,120,30);
    var n=Math.round(2*Math.PI*q[0]/4.2),im=new THREE.InstancedMesh(dashG,dashM,n);
    for(var i=0;i<n;i++){var a=i/n*Math.PI*2;dm.position.set(Math.sin(a)*q[0],.08,-Math.cos(a)*q[0]);dm.rotation.y=Math.PI/2-a;dm.updateMatrix();im.setMatrixAt(i,dm.matrix)}
    im.frustumCulled=false;scene.add(im);
  });
  var avG=new THREE.PlaneGeometry(9,66);avG.rotateX(-Math.PI/2);(function(){var uv=avG.attributes.uv;for(var i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*.15,uv.getY(i)*1.1)})();
  var avS=new THREE.PlaneGeometry(3,66);avS.rotateX(-Math.PI/2);(function(){var uv=avS.attributes.uv;for(var i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*.035,uv.getY(i)*.78)})();
  XA.forEach(function(A){
    var th=Math.PI-A,ux=Math.sin(A),uz=-Math.cos(A),px=Math.cos(A),pz=Math.sin(A);
    var m=new THREE.Mesh(avG,roadM);m.rotation.y=th;m.position.set(ux*94,.05,uz*94);m.receiveShadow=true;scene.add(m);
    [-6,6].forEach(function(o){var s=new THREE.Mesh(avS,xPv);s.rotation.y=th;s.position.set(ux*94+px*o,.065,uz*94+pz*o);s.receiveShadow=true;scene.add(s)});
    var m2=new THREE.Mesh(avG,roadM);m2.rotation.y=th;m2.scale.z=.7;m2.position.set(ux*150,.05,uz*150);m2.receiveShadow=true;scene.add(m2);
    [-6,6].forEach(function(o){var s=new THREE.Mesh(avS,xPv);s.rotation.y=th;s.scale.z=.7;s.position.set(ux*150+px*o,.065,uz*150+pz*o);s.receiveShadow=true;scene.add(s)});
    var m3=new THREE.Mesh(avG,roadM);m3.rotation.y=th;m3.scale.z=.62;m3.position.set(ux*189,.05,uz*189);m3.receiveShadow=true;scene.add(m3);
    [-6,6].forEach(function(o){var s=new THREE.Mesh(avS,xPv);s.rotation.y=th;s.scale.z=.62;s.position.set(ux*189+px*o,.065,uz*189+pz*o);s.receiveShadow=true;scene.add(s)});
    var im=new THREE.InstancedMesh(dashG,dashM,36);
    for(var i=0;i<36;i++){dm.position.set(ux*(63+i*4),.09,uz*(63+i*4));dm.rotation.y=th;dm.updateMatrix();im.setMatrixAt(i,dm.matrix)}
    im.frustumCulled=false;scene.add(im);
  });
  // domy: šablony se správným mapováním textur
  var XV=[[8,8,7],[10,9,9],[12,9,8],[14,10,11],[10,10,14],[12,10,17],[14,10,20],[9,9,12]];
  var XROWS=[[66,8],[89.5,6],[100,6],[119,4],[129.5,3],[154,8],[164.5,6],[188,8],[198.5,6]],XL=[];
  var xMat=new THREE.MeshLambertMaterial({map:wallSet('#d0c4aa')[0],emissive:0xffffff,emissiveMap:wallSet('#d0c4aa')[1],emissiveIntensity:0});windowMats.push(xMat);
  XROWS.forEach(function(rw){
    var r=rw[0],a=rnd()*.12;
    while(a<Math.PI*2-.1){
      var vi=Math.floor(rnd()*rw[1]),v=XV[vi],w=v[0],ac=a+w/2/r,x=Math.sin(ac)*r,z=-Math.cos(ac)*r;
      a+=(w+3+rnd()*5)/r;
      if(angD(ac,Math.PI)<.42||angD(ac,0)<.42)continue;
      if(nearAve(x,z,4.5+Math.max(v[0],v[1])*.6+1.5))continue;
      XL.push({vi:vi,x:x,z:z,ac:ac});
    }
  });
  var RP={ac:[],tank:[],ch:[]};
  XV.forEach(function(v,vi){
    var L=XL.filter(function(q){return q.vi===vi});if(!L.length)return;
    var w=v[0],d=v[1],h=v[2],geo=new THREE.BoxGeometry(w,h,d);
    scaleUV(geo,0,d/4,h/6.4);scaleUV(geo,1,d/4,h/6.4);scaleUV(geo,4,w/4,h/6.4);scaleUV(geo,5,w/4,h/6.4);
    var im=new THREE.InstancedMesh(geo,xMat,L.length),rf=new THREE.InstancedMesh(h>12?bgBox:prism,h>12?roofFlat:(vi%2?roofSlate:roofTile),L.length),o=new THREE.Object3D(),c=new THREE.Color();
    L.forEach(function(q,i){
      o.position.set(q.x,h/2,q.z);o.rotation.set(0,-q.ac,0);o.scale.set(1,1,1);o.updateMatrix();im.setMatrixAt(i,o.matrix);
      im.setColorAt(i,c.setHSL(.06+rnd()*.12,.12+rnd()*.25,.62+rnd()*.3));
      if(h>12){o.position.y=h+.25;o.scale.set(w+.4,.5,d+.4)}else{o.position.y=h+1.4;o.scale.set(w+.8,1.49,(d+1)/1.732)}
      o.updateMatrix();rf.setMatrixAt(i,o.matrix);
      addBox(q.x,q.z,w/2,d/2,-q.ac);
      // střešní detaily (shora je vidět hlavně střecha)
      var cs=Math.cos(-q.ac),sn=Math.sin(-q.ac);function rp(lx,lz){return [q.x+lx*cs+lz*sn,q.z-lx*sn+lz*cs]}
      if(h>12){var n2=1+Math.floor(rnd()*3);for(var ri=0;ri<n2;ri++){var pp=rp((rnd()-.5)*(w-3),(rnd()-.5)*(d-3));RP.ac.push([pp[0],h+.95,pp[1],-q.ac+(rnd()<.5?0:1.57)])}
        if(rnd()<.45){var pt=rp((rnd()-.5)*(w-4),(rnd()-.5)*(d-4));RP.tank.push([pt[0],h+1.6,pt[1],0])}}
      else{var pc=rp((rnd()-.5)*w*.6,(rnd()<.5?-1:1)*d*.22);RP.ch.push([pc[0],h+2.1,pc[1],-q.ac])}
    });
    im.frustumCulled=false;rf.frustumCulled=false;im.castShadow=!MOB;im.receiveShadow=!MOB;rf.castShadow=!MOB;scene.add(im);scene.add(rf);
  });
  (function(){var o=new THREE.Object3D();
    function inst(list,geo,mat){if(!list.length)return;var im=new THREE.InstancedMesh(geo,mat,list.length);list.forEach(function(q,i){o.position.set(q[0],q[1],q[2]);o.rotation.set(0,q[3],0);o.updateMatrix();im.setMatrixAt(i,o.matrix)});im.frustumCulled=false;im.castShadow=!MOB;scene.add(im)}
    inst(RP.ac,new THREE.BoxGeometry(1.6,1.0,1.1),new THREE.MeshLambertMaterial({color:0xb8bcc6}));
    inst(RP.tank,new THREE.CylinderGeometry(1.1,1.1,2.2,10),new THREE.MeshLambertMaterial({color:0x8a5a3a}));
    inst(RP.ch,new THREE.BoxGeometry(.7,1.6,.7),new THREE.MeshLambertMaterial({color:0x8a3a2a}));
    // hydranty a popelnice podél chodníků, semafory na křižovatkách tříd s okruhy
    var hyd=[],bin=[];for(var t=0;t<(MOB?90:160);t++){var rr=[70.2,81.8,103.2,114.8,136.2,147.8,170.2,181.8][Math.floor(rnd()*8)],aa=rnd()*6.28,x=Math.sin(aa)*rr,z=-Math.cos(aa)*rr;if(nearAve(x,z,7)||blocked(x,z,.9)||Math.hypot(x,z-92)<15.5)continue;(rnd()<.4?hyd:bin).push([x,rnd()<.4?.35:.45,z,rnd()*6]);addBox(x,z,.3,.3,0)}
    hyd.forEach(function(q){q[1]=.35});bin.forEach(function(q){q[1]=.5});
    inst(hyd,new THREE.CylinderGeometry(.16,.2,.7,8),new THREE.MeshLambertMaterial({color:0xd8302a}));
    inst(bin,new THREE.BoxGeometry(.6,1.0,.6),new THREE.MeshLambertMaterial({color:0x2f6a3a}));
    var tlp=[];XA.forEach(function(A){[[70.5,1],[81.5,-1],[103.5,1],[114.5,-1],[136.5,1],[147.5,-1],[170.5,1],[181.5,-1]].forEach(function(q){[-1,1].forEach(function(sd){var px2=Math.cos(A),pz2=Math.sin(A),x=Math.sin(A)*q[0]+px2*6.6*sd,z=-Math.cos(A)*q[0]+pz2*6.6*sd;tlp.push([x,2.1,z,Math.PI-A+(q[1]<0?Math.PI:0)]);addBox(x,z,.15,.15,0)})})});
    inst(tlp,new THREE.CylinderGeometry(.08,.1,4.2,6),new THREE.MeshLambertMaterial({color:0x2a2c32}));
    var head=tlp.map(function(q){return [q[0],4.0,q[2],q[3]]});inst(head,new THREE.BoxGeometry(.35,1.0,.3),new THREE.MeshLambertMaterial({color:0x18191e}));
    TL.red=new THREE.MeshBasicMaterial({color:0xff2a1a});TL.grn=new THREE.MeshBasicMaterial({color:0x1aff5a});var lg=new THREE.SphereGeometry(.1,6,5);
    var rl=new THREE.InstancedMesh(lg,TL.red,head.length),gl=new THREE.InstancedMesh(lg,TL.grn,head.length);head.forEach(function(q,i){o.position.set(q[0],q[1]+.28,q[2]);o.rotation.set(0,q[3],0);o.translateZ(.16);o.updateMatrix();rl.setMatrixAt(i,o.matrix);o.position.y=q[1]-.28;o.updateMatrix();gl.setMatrixAt(i,o.matrix)});rl.frustumCulled=gl.frustumCulled=false;scene.add(rl);scene.add(gl);
  })();
  // průmyslová zóna (sever): haly a kontejnery
  var whM=new THREE.MeshLambertMaterial({color:0x5d6672}),whR=new THREE.MeshLambertMaterial({color:0x2c3038});
  XROWS.forEach(function(rw){
    if(rw[0]!==89.5&&rw[0]!==100)return;
    var r=rw[0],a=-.4;
    while(a<.4){
      var w=[22,28,18][Math.floor(rnd()*3)],d=10,h=7+Math.floor(rnd()*3),ac=a+w/2/r,x=Math.sin(ac)*r,z=-Math.cos(ac)*r;a+=(w+4)/r;
      if(ac>.4||nearAve(x,z,4.5+w*.5+1.5))continue;
      var g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=-ac;
      var b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),whM);b.position.y=h/2;b.castShadow=true;b.receiveShadow=true;g.add(b);
      var rr=new THREE.Mesh(new THREE.BoxGeometry(w+.4,.5,d+.4),whR);rr.position.y=h+.25;g.add(rr);
      var dr=new THREE.Mesh(new THREE.BoxGeometry(5,4.2,.3),new THREE.MeshLambertMaterial({color:0x2f4f6a}));dr.position.set(0,2.1,d/2+.1);g.add(dr);
      var dr2=dr.clone();dr2.position.z=-d/2-.1;g.add(dr2);
      scene.add(g);addBox(x,z,w/2,d/2,-ac);
    }
  });
  var xCont=new THREE.InstancedMesh(new THREE.BoxGeometry(6.1,2.6,2.4),new THREE.MeshLambertMaterial({color:0xffffff}),30),xcn=0,xCol=[0xb03a2e,0x2e6db0,0x3a8a4a,0xc8a22a,0x7a7e86,0xa8501e];
  for(var ck=0;ck<60&&xcn<30;ck++){
    var cr0=rnd()<.5?63.5+rnd()*5.5:117+rnd()*5,ca=(rnd()*.8-.4),cx=Math.sin(ca)*cr0,cz=-Math.cos(ca)*cr0;
    if(nearAve(cx,cz,9)||blocked(cx,cz,3.5))continue;
    var cro=-ca+(rnd()<.5?0:Math.PI/2),xo=new THREE.Object3D();xo.position.set(cx,1.3,cz);xo.rotation.y=cro;xo.updateMatrix();xCont.setMatrixAt(xcn,xo.matrix);xCont.setColorAt(xcn,new THREE.Color(xCol[Math.floor(rnd()*xCol.length)]));
    addBox(cx,cz,3.1,1.3,cro);xcn++;
  }
  xCont.count=xcn;xCont.frustumCulled=false;xCont.castShadow=true;scene.add(xCont);
  // park s jezerem (jih)
  var LK={x:0,z:92,r:11.5};
  var lake=new THREE.Mesh(new THREE.CircleGeometry(LK.r,40),new THREE.MeshLambertMaterial({color:0x1b4f7c,emissive:0x0a2a45,transparent:true,opacity:.92,roughness:.04,metalness:.15}));lake.rotation.x=-Math.PI/2;lake.position.set(LK.x,.05,LK.z);scene.add(lake);
  var lrim=new THREE.Mesh(new THREE.RingGeometry(LK.r,LK.r+1.3,40),new THREE.MeshLambertMaterial({color:0x4a4630}));lrim.rotation.x=-Math.PI/2;lrim.position.set(LK.x,.045,LK.z);scene.add(lrim);
  [0,Math.PI/4,Math.PI/2,3*Math.PI/4].forEach(function(r0){addBox(LK.x,LK.z,10.8,4.5,r0)});
  var benchM=new THREE.MeshLambertMaterial({color:0x5a3d22});
  for(var bk=0;bk<6;bk++){
    var bAn=bk/6*Math.PI*2+.3,bx=LK.x+Math.sin(bAn)*(LK.r+3.4),bz=LK.z-Math.cos(bAn)*(LK.r+3.4);
    var bg=new THREE.Group();bg.position.set(bx,0,bz);bg.rotation.y=-bAn+Math.PI;
    var sea=new THREE.Mesh(new THREE.BoxGeometry(1.8,.12,.6),benchM);sea.position.y=.5;bg.add(sea);
    var bak=new THREE.Mesh(new THREE.BoxGeometry(1.8,.5,.1),benchM);bak.position.set(0,.85,-.28);bg.add(bak);
    [-.7,.7].forEach(function(lx){var lg=new THREE.Mesh(new THREE.BoxGeometry(.1,.5,.5),poleM);lg.position.set(lx,.25,0);bg.add(lg)});
    scene.add(bg);
  }
  var xT=[];
  for(var tk2=0;tk2<400&&xT.length<80;tk2++){
    var tr=63+rnd()*60,ta=Math.PI+(rnd()*.9-.45),tx=Math.sin(ta)*tr,tz=-Math.cos(ta)*tr;
    if(Math.hypot(tx-LK.x,tz-LK.z)<LK.r+7.5||nearAve(tx,tz,7)||Math.abs(tr-76)<6.5||Math.abs(tr-109)<6.5)continue;
    xT.push([tx,tz,5+rnd()*4]);
  }
  var xTr=new THREE.InstancedMesh(new THREE.CylinderGeometry(.22,.34,2.6,6),new THREE.MeshLambertMaterial({color:0x4a3320}),xT.length),xCr=new THREE.InstancedMesh(new THREE.ConeGeometry(1,1,7),new THREE.MeshLambertMaterial({color:0xffffff}),xT.length),xo2=new THREE.Object3D();
  xT.forEach(function(q,i){
    xo2.rotation.set(0,0,0);xo2.scale.set(1,1,1);xo2.position.set(q[0],1.3,q[1]);xo2.updateMatrix();xTr.setMatrixAt(i,xo2.matrix);
    xo2.position.y=2+q[2]/2;xo2.scale.set(2.2+q[2]*.2,q[2],2.2+q[2]*.2);xo2.updateMatrix();xCr.setMatrixAt(i,xo2.matrix);
    xCr.setColorAt(i,new THREE.Color().setHSL(.33+rnd()*.06,.4+rnd()*.2,.16+rnd()*.1));
    addBox(q[0],q[1],.5,.5,0);
  });
  xTr.frustumCulled=false;xCr.frustumCulled=false;xTr.castShadow=!MOB;xCr.castShadow=!MOB;scene.add(xTr);scene.add(xCr);
  // lampy na okruzích a u jezera
  [[70.6,10],[103.6,14],[136.6,MOB?12:18],[170.6,MOB?14:22]].forEach(function(q){for(var li=0;li<q[1];li++){var la=(li+.5)/q[1]*Math.PI*2,lx=Math.sin(la)*q[0],lz=-Math.cos(la)*q[0];if(nearAve(lx,lz,8)||Math.hypot(lx-LK.x,lz-LK.z)<LK.r+2)continue;lamp(lx,lz)}});
  [.8,3.9].forEach(function(an){lamp(LK.x+Math.sin(an)*(LK.r+6.5),LK.z-Math.cos(an)*(LK.r+6.5))});
  // provoz na okruzích
  [[74,0],[78,1],[107,0],[111,1],[140,0],[144,1],[174,0],[178,1]].forEach(function(q,qi){
    var ln={r:q[0],sp:5.2/q[0],ph:rnd()*6,v:[],hold:1,k:24/q[0]},n=qi<2?6:qi<4?8:(MOB?5:8);
    for(var i=0;i<n;i++){var cc2=car(carCols[(i+qi*2)%carCols.length],i%3===0?4.6:4.2),bm2=new THREE.Mesh(beamG,beamM);bm2.position.set(0,.13,(i%3===0?4.6:4.2)/2+5.6);cc2.add(bm2);scene.add(cc2);ln.v.push({m:cc2,off:i/n*Math.PI*2+rnd()*.2})}
    lanes.push(ln);
  });
  // zaparkovaná auta na třídách
  for(var pk=0;pk<18;pk++){
    var pA=XA[pk%4],pal=pk<8?70+rnd()*45:pk<12?130+rnd()*28:pk<16?160+rnd()*8:186+rnd()*14,plat=(pk<4?-1:1)*3.1,pc2=car(carCols[(pk+1)%carCols.length],4.0);
    pc2.position.set(Math.sin(pA)*pal+Math.cos(pA)*plat,0,-Math.cos(pA)*pal+Math.sin(pA)*plat);pc2.rotation.y=Math.PI-pA+(plat>0?0:Math.PI);scene.add(pc2);regCar(pc2,false,0,4.0);
  }

  // ---- ŽIVÝ SVĚT: ptáci, holubi, kouř z komínů, fontána, kachny, světlušky, tráva ----
  (function(){
    var c=mk(256,256),g=c.getContext('2d');g.fillStyle='#24391f';g.fillRect(0,0,256,256);
    for(var i=0;i<3200;i++){g.fillStyle='hsla('+(80+rnd()*50)+','+(22+rnd()*28)+'%,'+(12+rnd()*16)+'%,'+(.25+rnd()*.5)+')';g.fillRect(rnd()*256,rnd()*256,1+rnd()*2,2+rnd()*5)}
    for(var j=0;j<40;j++){g.fillStyle='rgba(60,50,30,.18)';g.beginPath();g.arc(rnd()*256,rnd()*256,3+rnd()*9,0,7);g.fill()}
    var t=tex(c,true);t.repeat.set(120,120);grass.material.map=t;grass.material.color.set(0xffffff);grass.material.needsUpdate=true;
  })();
  var LFs=[],LFw=new THREE.Vector3();
  // ptáci
  var birds=[],birdM=new THREE.MeshLambertMaterial({color:0x1c1c22,side:THREE.DoubleSide});
  for(var bi2=0;bi2<(MOB?6:12);bi2++){
    var bgp=new THREE.Group(),bb=new THREE.Mesh(new THREE.BoxGeometry(.16,.12,.4),birdM);bgp.add(bb);
    var wl=new THREE.Group(),wr=new THREE.Group();
    var w1=new THREE.Mesh(new THREE.PlaneGeometry(.7,.28),birdM);w1.rotation.x=-Math.PI/2;w1.position.x=-.35;wl.add(w1);
    var w2=w1.clone();w2.position.x=.35;wr.add(w2);bgp.add(wl);bgp.add(wr);
    bgp.visible=false;scene.add(bgp);
    birds.push({g:bgp,wl:wl,wr:wr,r:25+rnd()*70,h:20+rnd()*20,a:rnd()*6.28,sp:(.9+rnd()*.5)*(rnd()<.5?1:-1),ph:rnd()*6});
  }
  // holubi na náměstí
  var pigeons=[],pgM=new THREE.MeshLambertMaterial({color:0x7a808c}),pgH=new THREE.MeshLambertMaterial({color:0x4a5a78});
  for(var pi2=0;pi2<(MOB?5:10);pi2++){
    var pg=new THREE.Group(),pbd=new THREE.Mesh(new THREE.BoxGeometry(.22,.2,.38),pgM);pbd.position.y=.2;pg.add(pbd);
    var phd=new THREE.Mesh(new THREE.SphereGeometry(.07,8,6),pgH);phd.position.set(0,.34,.2);pg.add(phd);
    var pwl=new THREE.Mesh(new THREE.BoxGeometry(.32,.03,.2),pgM);pwl.position.set(0,.3,0);pg.add(pwl);
    var pa=rnd()*6.28,pd7=7+rnd()*11;pg.position.set(Math.sin(pa)*pd7,0,-Math.cos(pa)*pd7);pg.rotation.y=rnd()*6.28;scene.add(pg);
    pigeons.push({g:pg,hd:phd,wing:pwl,st:0,u:0,sx:0,sz:0,tx:0,tz:0,ph:rnd()*6,wait:rnd()*3});
  }
  // komíny s kouřem
  var smokes=[],smTex=cTex,chM=new THREE.MeshLambertMaterial({color:0x6a4036}),sk=0;
  for(var xi=0;xi<XL.length&&sk<(MOB?4:9);xi+=Math.max(1,Math.floor(XL.length/10))){
    var q=XL[xi],v=XV[q.vi];if(v[2]>12)continue;
    var chx=q.x+Math.cos(q.ac)*v[0]*.25,chz=q.z+Math.sin(q.ac)*v[0]*.25,chy=v[2]+2.2;
    var chm=new THREE.Mesh(new THREE.BoxGeometry(.8,2.4,.8),chM);chm.position.set(chx,chy,chz);scene.add(chm);
    for(var pu2=0;pu2<5;pu2++){
      var sm=new THREE.SpriteMaterial({map:smTex,transparent:true,depthWrite:false,opacity:0,color:0xb8bcc8}),sp=new THREE.Sprite(sm);sp.visible=false;scene.add(sp);
      smokes.push({s:sp,m:sm,x:chx,y:chy+1.2,z:chz,ph:pu2/5});
    }
    sk++;
  }
  // fontána
  var NJ=70,jG=new THREE.BufferGeometry(),jP=new Float32Array(NJ*3);jG.setAttribute('position',new THREE.BufferAttribute(jP,3));
  var jM=new THREE.PointsMaterial({color:0xcfe8ff,size:.16,transparent:true,opacity:.75,depthWrite:false,blending:THREE.AdditiveBlending}),jets=new THREE.Points(jG,jM);jets.frustumCulled=false;scene.add(jets);
  var jPh=[],jTh=[];for(var ji=0;ji<NJ;ji++){jPh.push(rnd());jTh.push(rnd()*6.283)}
  // kachny na jezeře
  var ducks=[],dkM=new THREE.MeshLambertMaterial({color:0xcbb68a}),dkH=new THREE.MeshLambertMaterial({color:0x2a5a3a}),dkB=new THREE.MeshLambertMaterial({color:0xe8a020});
  for(var di2=0;di2<6;di2++){
    var dg=new THREE.Group(),dbd=new THREE.Mesh(new THREE.BoxGeometry(.4,.22,.62),dkM);dbd.position.y=.14;dg.add(dbd);
    var dhd=new THREE.Mesh(new THREE.SphereGeometry(.12,8,6),dkH);dhd.position.set(0,.36,.28);dg.add(dhd);
    var dbk=new THREE.Mesh(new THREE.BoxGeometry(.1,.04,.14),dkB);dbk.position.set(0,.34,.42);dg.add(dbk);
    scene.add(dg);ducks.push({g:dg,r:2.5+rnd()*6,a:rnd()*6.28,sp:(.12+rnd()*.12)*(rnd()<.5?1:-1),ph:rnd()*6,e:.7+rnd()*.5});
  }
  // světlušky
  var NF=MOB?40:80,fG=new THREE.BufferGeometry(),fP=new Float32Array(NF*3),fB=[];
  for(var fi=0;fi<NF;fi++){var fa=rnd()*6.28,fr=5+rnd()*22;fB.push([LK.x+Math.sin(fa)*fr,.6+rnd()*2.6,LK.z-Math.cos(fa)*fr,rnd()*6,.4+rnd()*.8])}
  fG.setAttribute('position',new THREE.BufferAttribute(fP,3));
  var fM=new THREE.PointsMaterial({color:0xd8ff70,size:.38,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}),flies=new THREE.Points(fG,fM);flies.frustumCulled=false;scene.add(flies);
  function lifeTick(dt,t){
    var ts=t/1000,day=hour>=6.5&&hour<18.5,rainy=(wx==='rain'||wx==='storm'),night=hour<5.5||hour>=19.5;
    // ptáci
    birds.forEach(function(b){
      var vis=day&&!rainy;b.g.visible=vis;if(!vis)return;
      b.a+=b.sp*dt*.2*(30/b.r);var x=Math.sin(b.a)*b.r,z=-Math.cos(b.a)*b.r;
      b.g.position.set(x,b.h+Math.sin(ts*.7+b.ph)*1.5,z);b.g.rotation.y=(b.sp>0?Math.PI/2:-Math.PI/2)-b.a;
      var fl=Math.sin(ts*9+b.ph)*.7;b.wl.rotation.z=fl;b.wr.rotation.z=-fl;
    });
    // holubi
    pigeons.forEach(function(p){
      var vis=!night;p.g.visible=vis;if(!vis)return;
      var dx=p.g.position.x-P.x,dz=p.g.position.z-P.z,dd=Math.hypot(dx,dz);
      if(p.st===0){
        p.hd.rotation.x=Math.max(0,Math.sin(ts*5+p.ph))*.9;p.hd.position.y=.34-p.hd.rotation.x*.06;
        p.wait-=dt;if(p.wait<=0){p.wait=1+rnd()*3;p.g.rotation.y+=(rnd()-.5)*1.4;p.g.position.x+=Math.sin(p.g.rotation.y)*.15;p.g.position.z+=Math.cos(p.g.rotation.y)*.15}
        if(dd<3.6){p.st=1;p.u=0;p.sx=p.g.position.x;p.sz=p.g.position.z;var an=Math.atan2(dx,-dz)+(rnd()-.5)*1.2,rr=7+rnd()*6;
          p.tx=P.x+Math.sin(an)*rr;p.tz=P.z-Math.cos(an)*rr;var tr=Math.hypot(p.tx,p.tz);if(tr>19.5){p.tx*=19.5/tr;p.tz*=19.5/tr}if(tr<6){p.tx*=6/Math.max(.1,tr);p.tz*=6/Math.max(.1,tr)}
          p.g.rotation.y=Math.atan2(p.tx-p.sx,p.tz-p.sz)}
      }else{
        p.u+=dt/1.7;var u=Math.min(1,p.u);p.g.position.x=p.sx+(p.tx-p.sx)*u;p.g.position.z=p.sz+(p.tz-p.sz)*u;p.g.position.y=Math.sin(u*Math.PI)*3.4;
        p.wing.rotation.z=Math.sin(ts*32)*.9;if(u>=1){p.st=0;p.g.position.y=0;p.wing.rotation.z=0}
      }
    });
    // kouř
    var cold=wx==='cold'||night||hour<9;
    smokes.forEach(function(s){
      var near=Math.hypot(s.x-P.x,s.z-P.z)<85;s.s.visible=near;if(!near)return;
      var u=(ts*.12+s.ph)%1;s.s.position.set(s.x+u*4.5+Math.sin(ts+s.ph*9)*.3,s.y+u*7,s.z+u*1.2);
      var sc=.9+u*3.6;s.s.scale.set(sc,sc,1);s.m.opacity=Math.sin(u*Math.PI)*(cold?.34:.2);
    });
    // fontána
    if(Math.hypot(P.x,P.z)<60){
      jets.visible=true;
      for(var i=0;i<NJ;i++){var u=(ts*.8+jPh[i])%1;jP[i*3]=Math.cos(jTh[i])*3*u*(i%3?1:.45);jP[i*3+1]=3.4+6*u-8.4*u*u;jP[i*3+2]=Math.sin(jTh[i])*3*u*(i%3?1:.45)}
      jG.attributes.position.needsUpdate=true;
    }else jets.visible=false;
    // kachny + jezero
    var dn=Math.hypot(P.x-LK.x,P.z-LK.z)<70;
    lake.material.opacity=.9+Math.sin(ts*1.3)*.03;
    ducks.forEach(function(d){
      d.g.visible=dn&&!night;if(!d.g.visible)return;
      d.a+=d.sp*dt;var x=LK.x+Math.sin(d.a)*d.r*d.e,z=LK.z-Math.cos(d.a)*d.r;
      d.g.position.set(x,.07+Math.sin(ts*2+d.ph)*.02,z);d.g.rotation.y=Math.atan2(Math.cos(d.a)*d.r*d.e*d.sp,Math.sin(d.a)*d.r*d.sp);
    });
    // světlušky
    var fv=night&&!rainy&&dn;flies.visible=fv;
    if(fv){
      fM.opacity=.55+Math.sin(ts*3)*.2;
      for(var k=0;k<NF;k++){var b=fB[k];fP[k*3]=b[0]+Math.sin(ts*b[4]+b[3])*1.8;fP[k*3+1]=b[1]+Math.sin(ts*b[4]*1.7+b[3])*.5;fP[k*3+2]=b[2]+Math.cos(ts*b[4]*.8+b[3])*1.8}
      fG.attributes.position.needsUpdate=true;
    }
  }

  // ---- chodci / NPC ----
  var walkers=[],hitN=[],wantedN=0;
  function blocked(x,z,m){
    for(var i=0;i<colliders.length;i++){var c=colliders[i];if(c.off)continue;var lx=x-c.x,lz=z-c.z,rx=lx*c.c+lz*c.s,rz=-lx*c.s+lz*c.c;if(Math.abs(rx)<c.hw+m&&Math.abs(rz)<c.hd+m)return true}
    return false;
  }
  function freeSpot(){
    for(var t=0;t<30;t++){var a=rnd()*Math.PI*2,r=3+rnd()*((rnd()<.6?46:LIMIT)-6),x=Math.sin(a)*r,z=-Math.cos(a)*r;if(!blocked(x,z,.8)&&(r<RROAD0-1||r>RROAD1+.5||rnd()<.15))return [x,z]}
    return [8,8];
  }
  function pickRole(){var tot=0,k;for(k in ROLES)tot+=ROLES[k].w;var r=rnd()*tot;for(k in ROLES){r-=ROLES[k].w;if(r<=0)return k}return 'citizen'}
  var bloodM=new THREE.MeshBasicMaterial({color:0x5a0a0a,transparent:true,opacity:.85,depthWrite:false});
  /* ===== Nálady NPC: emoji nad hlavou řídí chování ===== */
  var MOODS={fear:'😨',aggr:'😠',calm:'😌',love:'😍',angry:'😤'},moodTexC={},respV=50;
  function moodTex(m){if(moodTexC[m])return moodTexC[m];var c=mk(64,64),g=c.getContext('2d');g.fillStyle='rgba(8,10,18,.55)';g.beginPath();g.arc(32,32,30,0,7);g.fill();g.font='40px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(MOODS[m],32,35);return moodTexC[m]=tex(c)}
  function pickMood(role){var r=rnd();
    if(role==='thug')return r<.5?'aggr':r<.8?'angry':'calm';
    if(role==='cop')return r<.7?'calm':'angry';
    if(role==='dealer'||role==='homeless')return r<.25?'aggr':r<.45?'angry':r<.6?'fear':r<.7?'love':'calm';
    if(role==='oldie'||role==='tourist')return r<.35?'fear':r<.5?'angry':r<.6?'love':'calm';
    return r<.15?'fear':r<.27?'aggr':r<.42?'angry':r<.55?'love':'calm'}
  function setMood(n,m){if(!n||!MOODS[m]||n.md===m)return;n.md=m;n.mdT=0;if(n.ms){n.ms.material.map=moodTex(m);n.ms.material.needsUpdate=true}}
  function makeNpc(i,role){
    role=role||pickRole();var fem=rnd()<.5;if(role==='thug'||role==='cop')fem=rnd()<.2;
    var sn=SURN[Math.floor(rnd()*SURN.length)],nm=fem?NAMEF[Math.floor(rnd()*NAMEF.length)]+' '+fsur(sn):NAMEM[Math.floor(rnd()*NAMEM.length)]+' '+sn;
    var rr=ROLES[role],wal=Math.round(rr.wal[0]+rnd()*(rr.wal[1]-rr.wal[0]));
    var rig=human(lookFor(role,fem,i));rig.root.rotation.order='YXZ';
    var pos=freeSpot();rig.root.position.set(pos[0],0,pos[1]);rig.root.rotation.y=rnd()*6;scene.add(rig.root);
    var hb=new THREE.Mesh(cylG(.5,.5,1.9,8),new THREE.MeshBasicMaterial({visible:false}));hb.position.y=.95;rig.root.add(hb);
    var lab=labelSprite(nm,rr.l);lab.position.set(0,2.12*rig.s,0);lab.visible=false;rig.root.add(lab);
    var md=pickMood(role),ms=new THREE.Sprite(new THREE.SpriteMaterial({map:moodTex(md),transparent:true,depthWrite:false}));ms.scale.set(.34,.34,1);ms.position.set(0,2.48*rig.s,0);rig.root.add(ms);
    var n={id:i,name:nm,role:role,label:rr.l,fem:fem,seed:nm,wallet:wal,rapport:0,alive:true,present:true,dead:false,rig:rig,lab:lab,hb:hb,
      md:md,md0:md,mdT:0,ms:ms,hp:role==='cop'?130:role==='thug'?120:100,cool2:0,cool3:0,punch:0,
      t:{x:pos[0],z:pos[1]},sp:(.9+rnd()*.6)*(role==='oldie'?.6:1),wait:rnd()*3,ph:rnd()*6,mode:'walk',mt:0,talking:false,cool:0,fall:0,deadT:0,fx:0,fz:0};
    hb.userData.npc=n;hitN.push(hb);walkers.push(n);return n;
  }
  var ROLEMIX=['cop','cop','dealer','trader','thief','oldie','biz','tourist','student','student','homeless','thug'];
  for(var wI=0;wI<(MOB?15:32);wI++)makeNpc(wI,wI<ROLEMIX.length?ROLEMIX[wI]:null);
  function scare(x,z,r,sec,except){
    walkers.forEach(function(n){if(!n.alive||!n.present||n===except||n.role==='cop')return;var d=Math.hypot(n.rig.root.position.x-x,n.rig.root.position.z-z);if(d<r){setMood(n,'fear');n.mode='flee';n.mt=sec*(.7+rnd()*.6);n.fx=x;n.fz=z;n.talking=false}});
  }

  // ===== krev: kapky s gravitací, skvrny na zemi (max 70, nejstarší se recyklují), rostoucí kaluže =====
  var BLD={drops:[],splats:[],pools:[],tx:null,mat:null,dm:null,geo:null,
    t:function(){if(!this.tx){var c=mk(128,128),g=c.getContext('2d');g.fillStyle='#7a0a0a';for(var i=0;i<14;i++){var a=Math.random()*6.28,r=Math.random()*34,x=64+Math.cos(a)*r,y=64+Math.sin(a)*r;g.globalAlpha=.75+Math.random()*.25;g.beginPath();g.arc(x,y,8+Math.random()*20*(1-r/50),0,7);g.fill()}
      g.fillStyle='#4a0606';g.globalAlpha=.7;g.beginPath();g.arc(64,64,18,0,7);g.fill();g.globalAlpha=1;g.fillStyle='#8a1010';for(var j=0;j<10;j++){var a2=Math.random()*6.28,r2=40+Math.random()*20;g.beginPath();g.arc(64+Math.cos(a2)*r2,64+Math.sin(a2)*r2,2+Math.random()*4,0,7);g.fill()}
      this.tx=new THREE.CanvasTexture(c)}return this.tx},
    pm:function(){if(!this.mat)this.mat=new THREE.MeshBasicMaterial({map:this.t(),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4});return this.mat},
    pg:function(){if(!this.geo)this.geo=new THREE.PlaneGeometry(2.2,2.2);return this.geo}};
  var dropG=null,dropM=null;
  function bleed(x,y,z,n,pw){
    if(!dropG){dropG=new THREE.SphereGeometry(.05,5,4);dropM=new THREE.MeshBasicMaterial({color:0x9a0c0c})}
    n=Math.min(n,MOB?14:26);
    for(var i=0;i<n;i++){var m=new THREE.Mesh(dropG,dropM);m.position.set(x,y,z);var a=rnd()*6.28,sp=(1+rnd()*3.2)*(pw||1);scene.add(m);
      BLD.drops.push({m:m,vx:Math.cos(a)*sp,vy:1+rnd()*3*(pw||1),vz:Math.sin(a)*sp,l:2})}
    splat(x,z,.5+rnd()*.5);
  }
  function splat(x,z,sz){var m;if(BLD.splats.length>=70){m=BLD.splats.shift()}else{m=new THREE.Mesh(BLD.pg(),BLD.pm());m.rotation.x=-Math.PI/2;m.renderOrder=2;scene.add(m)}
    m.position.set(x,.1+rnd()*.008,z);m.rotation.z=rnd()*6.28;m.scale.setScalar(sz);BLD.splats.push(m)}
  function bloodTick(dt){
    for(var i=BLD.drops.length-1;i>=0;i--){var d=BLD.drops[i];d.vy-=14*dt;d.m.position.x+=d.vx*dt;d.m.position.y+=d.vy*dt;d.m.position.z+=d.vz*dt;d.l-=dt;
      if(d.m.position.y<=.1||d.l<=0){if(d.m.position.y<=.1&&rnd()<.35)splat(d.m.position.x,d.m.position.z,.12+rnd()*.25);scene.remove(d.m);BLD.drops.splice(i,1)}}
    for(var j=0;j<BLD.pools.length;j++){var p=BLD.pools[j];if(p.scale.x<p.userData.grow)p.scale.setScalar(Math.min(p.userData.grow,p.scale.x+dt*.12))}
  }
  // zranění hráče: červený okraj obrazovky
  var hurtEl=document.createElement('div');hurtEl.style.cssText='position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .5s;background:radial-gradient(ellipse at center,transparent 45%,rgba(160,0,0,.75) 100%)';
  if(canvas.parentNode)canvas.parentNode.insertBefore(hurtEl,canvas.nextSibling);var hurtT=0;
  function hurtFx(a){hurtEl.style.transition='none';hurtEl.style.opacity=Math.min(1,.35+a*.04);clearTimeout(hurtT);hurtT=setTimeout(function(){hurtEl.style.transition='opacity .9s';hurtEl.style.opacity=0},90);
    if(!D&&!IN&&a>=3)bleed(P.x,1.1,P.z,Math.min(10,a|0),.7)}
  function killNpc(n){
    if(!n||n.dead)return;n.alive=false;n.dead=true;n.talking=false;n.deadT=0;n.lab.visible=false;n.ms.visible=false;
    var b=new THREE.Mesh(BLD.pg(),BLD.pm());b.rotation.x=-Math.PI/2;b.rotation.z=rnd()*6.28;b.position.set(n.rig.root.position.x,.11,n.rig.root.position.z);b.scale.setScalar(.2);b.userData.grow=1.5+rnd()*.8;b.renderOrder=2;scene.add(b);n.blood=b;BLD.pools.push(b);
    bleed(n.rig.root.position.x,1.1,n.rig.root.position.z,22,1.4);
    scare(n.rig.root.position.x,n.rig.root.position.z,24,10,n);
  }
  function removeNpc(n){n.present=false;n.alive=false;n.talking=false;n.rig.root.visible=false}
  function fleeNpc(n,sec){n.mode='flee';n.mt=sec||6;n.fx=P.x;n.fz=P.z;n.talking=false}
  function copsNear(r){var c=0;walkers.forEach(function(n){if(n.role==='cop'&&n.alive&&n.present&&Math.hypot(n.rig.root.position.x-P.x,n.rig.root.position.z-P.z)<r)c++});return c}

  // ---- společník z gangu ----
  var fol=null;
  function setGang(g){
    if(fol){scene.remove(fol.rig.root);fol=null}
    if(!g)return;
    var role=g.role==='fist'?'thug':g.role==='crack'?'student':'dealer',rig=human(lookFor(role,false,99));rig.root.rotation.order='YXZ';
    var lab=labelSprite(g.n,'Tvůj gang');lab.position.set(0,2.12*rig.s,0);rig.root.add(lab);
    rig.root.position.set(P.x+1.5,0,P.z+1.5);scene.add(rig.root);fol={rig:rig,lab:lab,ph:0};
  }

  // ---- déšť a sníh ----
  var NR=MOB?700:1600,rainPos=new Float32Array(NR*6),rainG=new THREE.BufferGeometry();
  for(var ri=0;ri<NR;ri++){var rx=(rnd()-.5)*40,ry=rnd()*24,rz=(rnd()-.5)*40;rainPos.set([rx,ry,rz,rx,ry-.9,rz],ri*6)}
  rainG.setAttribute('position',new THREE.BufferAttribute(rainPos,3));
  var rainMat=new THREE.LineBasicMaterial({color:0xaabbd8,transparent:true,opacity:.35}),rain=new THREE.LineSegments(rainG,rainMat);rain.frustumCulled=false;rain.visible=false;scene.add(rain);
  var NS=1200,snowPos=new Float32Array(NS*3),snowG=new THREE.BufferGeometry();
  for(var sn=0;sn<NS;sn++)snowPos.set([(rnd()-.5)*40,rnd()*24,(rnd()-.5)*40],sn*3);
  snowG.setAttribute('position',new THREE.BufferAttribute(snowPos,3));
  var snow=new THREE.Points(snowG,new THREE.PointsMaterial({color:0xffffff,size:3,sizeAttenuation:false,transparent:true,opacity:.85}));snow.frustumCulled=false;snow.visible=false;scene.add(snow);

  // ---- stav ----
  var P={x:0,z:-9,yaw:0,pitch:0,tx:null,tz:null,pending:null,pn:null,pcar:null,bob:0,lookT:0},D=null;
  cam.position.set(P.x,1.7,P.z);
  var sunDir=new THREE.Vector3(0,1,0),rs=1,stuck=0,stuckT=0,lastProg=1e9,near=null,running=false,raf=0,last=0,hour=22,wx='sun',wanted=false,flash=0,nextFlash=5,W=1,H=1,dragMoved=false,down=null,fT=0,fN=0,lowQ=false,fpsV=0,fpsA=0,fpsN=0;
  if(QL==='low'){lowQ=true;gradeOff=true;rs=.75;renderer.shadowMap.enabled=false}
  var skyTop=new THREE.Color(),skyHor=new THREE.Color(),tmpC=new THREE.Color();
  var ray=new THREE.Raycaster(),ndc=new THREE.Vector2(),gnd=new THREE.Plane(new THREE.Vector3(0,1,0),0);

  function applyWorld(){
    var ang=(hour-6)/24*Math.PI*2,el=Math.sin(ang),f=sstep(-.12,.35,el),n=1-f;
    var du=clamp(1-Math.abs(el)/.28,0,1)*(1-Math.abs(f-.4));
    var rainy=(wx==='rain'||wx==='storm'),snowy=(wx==='cold');
    var oc=rainy?1:snowy?.7:0;
    // barvy oblohy
    var zN=new THREE.Color(0x050813),zD=new THREE.Color(0x4a86d6),hN=new THREE.Color(0x16223f),hD=new THREE.Color(0xaed4f2),dusk=new THREE.Color(0xf08a4a),duskZ=new THREE.Color(0x2c3a78);
    skyTop.copy(zN).lerp(zD,f);skyHor.copy(hN).lerp(hD,f);
    skyTop.lerp(duskZ,du*.6);skyHor.lerp(dusk,du*.75);
    var gD=new THREE.Color(0x6d7684),gN=new THREE.Color(0x10141f),gr=gN.clone().lerp(gD,f);
    skyTop.lerp(gr,oc*.85);skyHor.lerp(gr.clone().multiplyScalar(1.15),oc*.9);
    var pos=skyGeo.attributes.position;
    for(var i=0;i<pos.count;i++){var y=pos.getY(i)/300,t=clamp(y*1.6,0,1);tmpC.copy(skyHor).lerp(skyTop,t);if(y<0)tmpC.copy(skyHor).multiplyScalar(.6);skyCol[i*3]=tmpC.r;skyCol[i*3+1]=tmpC.g;skyCol[i*3+2]=tmpC.b}
    skyGeo.attributes.color.needsUpdate=true;
    scene.fog.color.copy(skyHor).multiplyScalar(.92);scene.background.copy(skyHor);
    setEnv(f,rainy);try{roadM.roughness=rainy?.28:mix(.78,.42,n);cobM.roughness=rainy?.4:mix(.88,.6,n);roadM.metalness=mix(0,.18,n);renderer.toneMappingExposure=1.08+n*.14}catch(e){}scene.fog.near=mix(28,10,oc);scene.fog.far=mix(270,rainy?90:snowy?75:210,oc?1:0)||270;
    if(!oc)scene.fog.far=mix(170,290,f);
    // neon noir: fialová mlha, sytost, kontrast, vinětace
    // realistická noc: teplé světelné znečištění nad městem, jen lehký nádech noir
    var LP=new THREE.Color(0x3a2c2a);skyHor.lerp(LP,n*.45*(1-oc*.5));
    for(var i2=0;i2<pos.count;i2++){var y2=pos.getY(i2)/300,t2=clamp(y2*1.6,0,1);tmpC.copy(skyHor).lerp(skyTop,t2);if(y2<0)tmpC.copy(skyHor).multiplyScalar(.6);skyCol[i2*3]=tmpC.r;skyCol[i2*3+1]=tmpC.g;skyCol[i2*3+2]=tmpC.b}
    skyGeo.attributes.color.needsUpdate=true;scene.fog.color.copy(skyHor).multiplyScalar(.85);scene.background.copy(skyHor);
    scene.fog.color.lerp(NOIR,n*.2);scene.background.lerp(NOIR,n*.15);scene.fog.far=mix(scene.fog.far,165,n*.6);scene.fog.near=mix(scene.fog.near,18,n*.5);
    var gs=gradeOff||lowQ?'':'saturate('+(1.12+n*.1).toFixed(2)+') contrast('+(1.06+n*.08).toFixed(2)+')';
    if(gs!==gradeStr){gradeStr=gs;canvas.style.filter=gs}
    vg.style.opacity=(.18+n*.3).toFixed(2);
    hemi.color.set(f>.3?0xbcd4ff:0x6f86d8);hemi.groundColor.set(f>.3?0x4a4a44:0x14141c);
    hemi.intensity=mix(.55,.95,f)*(1-oc*.25);
    var sdir=new THREE.Vector3(Math.cos(ang),Math.sin(ang),-.3).normalize();
    var mdir=sdir.clone().multiplyScalar(-1);
    var useSun=el>-.05;
    var ldir=useSun?sdir:mdir;if(!useSun)ldir.y=Math.max(ldir.y,.25);
    sunDir.copy(ldir);sunL.position.copy(ldir).multiplyScalar(110).add(sunL.target.position);
    sunL.color.set(useSun?(du>.2?0xffa868:0xfff0cc):0x8fa8ff);
    sunL.intensity=(useSun?mix(.1,1.0,f):.32)*(1-oc*.65);
    sunL.castShadow=!lowQ&&!rainy;
    sunS.position.copy(sdir).multiplyScalar(270);sunS.visible=sdir.y>-.05&&!rainy;sunS.material.opacity=clamp(sdir.y*4+.4,0,1);
    moonS.position.copy(mdir).multiplyScalar(270);moonG.position.copy(moonS.position);moonS.visible=moonG.visible=mdir.y>-.05&&!rainy;moonS.material.opacity=1-oc;
    moonG.material.opacity=.7*(1-oc);
    starMat.opacity=clamp((n-.45)*2.2,0,1)*(1-oc);
    clouds.forEach(function(c){c.s.material.color.copy(skyHor).lerp(new THREE.Color(f>.3?0xffffff:0x2a3350),.45);c.s.material.opacity=mix(.4,.95,oc)*(f>.2?1:.7)});
    windowMats.forEach(function(m){m.emissiveIntensity=clamp(n*1.2+oc*.25*(1-n)*.6,0,1)});
    bulbMats.forEach(function(m){m.color.setHex(n>.3||oc>.5?0xffe0a0:0x3a3a40)});
    var lampOn=clamp(n*1.2+oc*.35,0,1);
    halos.forEach(function(h){h.material.opacity=lampOn*.8});
    poolMats.forEach(function(m){m.opacity=lampOn*(rainy?.62:.45)});
    streakM.opacity=lampOn*(rainy?.75:.28);beamM.opacity=clamp(n*1.3+oc*.3,0,1)*(rainy?.5:.38);
    plights.forEach(function(p){p.intensity=lampOn*1.4});
    phone.intensity=n*.55;
    bwi.material.opacity=n>.3?.9:0;
    puddleM.opacity=rainy?.6:snowy?.25:0;puddleM.visible=puddleM.opacity>0;
    cT.offset.set(0,0);
    cobM.color.setHex(rainy?0x9a8f8a:0xffffff);roadM.color.setHex(rainy?0x7a8298:0xc8d2ec);
    rain.visible=rainy;snow.visible=snowy;rainMat.opacity=wx==='storm'?.5:.35;
    walkers.forEach(function(w,i){w.rig.umb.visible=rainy&&i%2===0||snowy&&i%4===0});
    polCar.visible=wanted;if(!wanted)siL.intensity=0;
  }
  // ===== komiksový průchod: obrysy z hloubky, sytost, rastr (halftone) =====
  var CM={on:false,rt:null,q:null,qs:null,qc:null,sz:new THREE.Vector2()};
  (function(){try{
    var gl=renderer.getContext();if(!(renderer.capabilities.isWebGL2||renderer.extensions.get('WEBGL_depth_texture')))return;
    CM.rt=new THREE.WebGLRenderTarget(4,4,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,format:THREE.RGBAFormat,depthBuffer:true,stencilBuffer:false});
    CM.rt.depthTexture=new THREE.DepthTexture(4,4);CM.rt.depthTexture.type=THREE.UnsignedIntType;CM.rt.texture.generateMipmaps=false;
    CM.q=new THREE.ShaderMaterial({uniforms:{tD:{value:CM.rt.texture},tZ:{value:CM.rt.depthTexture},px:{value:new THREE.Vector2(1/4,1/4)},cn:{value:.25},cf:{value:520},sat:{value:1.18},ht:{value:.16},ink:{value:new THREE.Color(0x0c0a14)},es:{value:.9}},
      vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:['#include <packing>','varying vec2 vUv;uniform sampler2D tD,tZ;uniform vec2 px;uniform float cn,cf,sat,ht,es;uniform vec3 ink;',
        'float Z(vec2 u){return -perspectiveDepthToViewZ(texture2D(tZ,u).x,cn,cf);}',
        'void main(){vec3 c=texture2D(tD,vUv).rgb;float d=Z(vUv);',
        'float m=max(max(abs(Z(vUv+vec2(px.x,0.))-d),abs(Z(vUv-vec2(px.x,0.))-d)),max(abs(Z(vUv+vec2(0.,px.y))-d),abs(Z(vUv-vec2(0.,px.y))-d)));',
        'float e=smoothstep(.012,.035,m/max(d,.5))*(1.-smoothstep(120.,200.,d));',
        'float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,sat);',
        'vec2 q=mat2(.7071,-.7071,.7071,.7071)*gl_FragCoord.xy/4.5;vec2 f=fract(q)-.5;float r=(1.-l)*.62;float dt=1.-smoothstep(r-.07,r+.07,length(f));',
        'c*=1.-ht*dt*(1.-smoothstep(.12,.5,l));',
        'c=mix(c,ink,e*es);gl_FragColor=vec4(c,1.);}'].join('\n'),depthTest:false,depthWrite:false,toneMapped:false});
    CM.qs=new THREE.Scene();CM.qc=new THREE.OrthographicCamera(-1,1,1,-1,0,1);var qm=new THREE.Mesh(new THREE.PlaneGeometry(2,2),CM.q);qm.frustumCulled=false;CM.qs.add(qm);
    CM.on=true;window.__CM=CM;
  }catch(e){CM.on=false}})();
  function cmSize(){if(!CM.on)return;renderer.getDrawingBufferSize(CM.sz);var w=Math.max(4,CM.sz.x|0),h=Math.max(4,CM.sz.y|0);CM.rt.setSize(w,h);var k=MOB?1.3:1.6;CM.q.uniforms.px.value.set(k/w,k/h)}
  function rnd3(sc){
    if(!CM.on||window.__nocomic){renderer.render(sc,cam);return}
    CM.q.uniforms.cn.value=cam.near;CM.q.uniforms.cf.value=cam.far;
    renderer.setRenderTarget(CM.rt);renderer.render(sc,cam);renderer.setRenderTarget(null);
    var sa=renderer.shadowMap.autoUpdate,sn=renderer.shadowMap.needsUpdate;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=false;
    renderer.render(CM.qs,CM.qc);renderer.shadowMap.autoUpdate=sa;renderer.shadowMap.needsUpdate=sn;
  }
  function resize(){
    var r=canvas.getBoundingClientRect();W=Math.max(1,Math.floor(r.width));H=Math.max(1,Math.floor(r.height));
    renderer.setPixelRatio(Math.max(.5,(lowQ?(MOB?1.2:1):pr)*rs));renderer.setSize(W,H,false);cmSize();cam.aspect=W/H;cam.fov=W/H<1?88:72;cam.updateProjectionMatrix();
  }
  /* ===== Záhadná scéna: kadeřnické křeslo, Saša a Pavel Zuřivý ===== */
  var hitM=[],myst={g:null,vis:false,sasa:null,pavel:null,cust:null,pole:null,col:null,spot:null,t0:rnd()*10,bub:[]};
  function mystBubble(txt,col){var c=mk(96,96),g=c.getContext('2d');g.fillStyle='rgba(8,10,18,.82)';g.beginPath();g.arc(48,48,40,0,7);g.fill();g.strokeStyle=col;g.lineWidth=5;g.stroke();g.fillStyle=col;g.font='800 52px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(txt,48,52);
    var s=new THREE.Sprite(new THREE.SpriteMaterial({map:tex(c),transparent:true,depthWrite:false,opacity:0}));s.scale.set(.46,.46,1);return s}
  function poleTex(){var c=mk(32,128),g=c.getContext('2d');for(var i=0;i<8;i++){g.fillStyle=i%2?'#f4f4f4':'#c0242b';g.beginPath();g.moveTo(0,i*16);g.lineTo(32,i*16-16);g.lineTo(32,i*16);g.lineTo(0,i*16+16);g.fill()}
    g.fillStyle='#2c49b0';for(var j=0;j<4;j++){g.beginPath();g.moveTo(0,j*32+8);g.lineTo(32,j*32-8);g.lineTo(32,j*32-2);g.lineTo(0,j*32+14);g.fill()}var t=tex(c,true);t.repeat.set(1,2);return t}
  function buildMyst(){
    var cands=[[-11,-13],[12,-12],[-13,7],[13,9],[0,-17],[-14,-2],[14,-3]],sp=null;
    for(var i=0;i<cands.length;i++){if(!blocked(cands[i][0],cands[i][1],3.2)){sp=cands[i];break}}
    if(!sp)sp=[8,-16];
    var g=new THREE.Group();g.position.set(sp[0],0,sp[1]);var yaw=Math.atan2(-sp[0],-sp[1])+.8;g.rotation.y=yaw;g.visible=false;scene.add(g);myst.g=g;myst.spot=sp;
    // rohožka a křeslo
    var rug=new THREE.Mesh(new THREE.CylinderGeometry(1.9,1.9,.03,24),new THREE.MeshLambertMaterial({color:0x2a2f4a}));rug.position.set(0,.02,-.45);rug.receiveShadow=true;g.add(rug);
    var red=new THREE.MeshLambertMaterial({color:0x7a1020}),chr=new THREE.MeshLambertMaterial({color:0xb8c0cc,emissive:0x16181c});
    function bx(w,h,d,m,x,y,z){var b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);b.position.set(x,y,z);b.castShadow=true;g.add(b);return b}
    var base=new THREE.Mesh(new THREE.CylinderGeometry(.34,.4,.07,16),chr);base.position.y=.05;g.add(base);
    var stem=new THREE.Mesh(new THREE.CylinderGeometry(.07,.09,.32,10),chr);stem.position.y=.24;g.add(stem);
    bx(.64,.13,.6,red,0,.42,0);bx(.62,.86,.13,red,0,.9,-.28);bx(.32,.17,.1,red,0,1.4,-.3);
    bx(.09,.07,.52,chr,.37,.63,0);bx(.09,.07,.52,chr,-.37,.63,0);bx(.06,.2,.06,chr,.37,.52,.2);bx(.06,.2,.06,chr,-.37,.52,.2);bx(.5,.045,.3,chr,0,.17,.52);
    // kadeřnická tyč
    var pt=poleTex(),pole=new THREE.Mesh(new THREE.CylinderGeometry(.1,.1,1.5,14),new THREE.MeshLambertMaterial({map:pt,emissive:0x333333}));pole.position.set(2.1,.85,.3);pole.castShadow=true;g.add(pole);myst.pole=pt;
    var pb=new THREE.Mesh(new THREE.CylinderGeometry(.16,.18,.12,14),chr);pb.position.set(2.1,.08,.3);g.add(pb);var pc=new THREE.Mesh(new THREE.SphereGeometry(.15,12,8),new THREE.MeshLambertMaterial({color:0xf8f0d0,emissive:0x88805a}));pc.position.set(2.1,1.68,.3);g.add(pc);
    // vozík s nůžkami
    bx(.5,.05,.34,chr,1.45,.66,-.2);bx(.04,.62,.04,chr,1.23,.33,-.33);bx(.04,.62,.04,chr,1.67,.33,-.33);bx(.04,.62,.04,chr,1.23,.33,-.07);bx(.04,.62,.04,chr,1.67,.33,-.07);
    bx(.18,.015,.03,new THREE.MeshLambertMaterial({color:0xe8e8f0}),1.4,.7,-.2);bx(.1,.06,.08,new THREE.MeshLambertMaterial({color:0x3a6a9a}),1.6,.72,-.18);
    // cedule
    var sc=mk(256,64),sg=sc.getContext('2d');sg.fillStyle='#14182a';sg.fillRect(0,0,256,64);sg.strokeStyle='#fbb52b';sg.lineWidth=4;sg.strokeRect(3,3,250,58);sg.fillStyle='#fbb52b';sg.font='800 30px sans-serif';sg.textAlign='center';sg.textBaseline='middle';sg.fillText('✂ KADEŘNICTVÍ',128,34);
    var sign=new THREE.Mesh(new THREE.PlaneGeometry(1.3,.32),new THREE.MeshBasicMaterial({map:tex(sc)}));sign.position.set(2.1,2.05,.3);g.add(sign);
    // zákaznice
    var cu=human({fem:true,seed:7,skin:0xe8c0a0,hair:0xb8b8b8,hairStyle:4,eye:'#3a2a1c',h:.94,w:1,top:0xd8dde8,bot:0x3a3a44,shoe:0x222222,glasses:true});
    cu.hip.position.set(0,.6,-.06);cu.legL.t.rotation.x=-1.5;cu.legR.t.rotation.x=-1.5;cu.legL.s.rotation.x=1.5;cu.legR.s.rotation.x=1.5;
    cu.armL.s.rotation.x=-.5;cu.armR.s.rotation.x=-.5;cu.armL.e.rotation.x=-.55;cu.armR.e.rotation.x=-.55;
    g.add(cu.root);myst.cust=cu;
    var cape=new THREE.Mesh(new THREE.CylinderGeometry(.24,.44,.55,16,1,true),new THREE.MeshLambertMaterial({color:0x9fb4d6,side:THREE.DoubleSide}));cape.position.set(0,.82,.03);cape.castShadow=true;g.add(cape);
    // Saša: zmatená blondýna
    var sa=human({fem:true,seed:3,skin:0xf4d3b8,hair:0xe8cf7a,hairStyle:4,eye:'#2a5a8a',h:1,w:.95,top:0xf2f2f6,bot:0x23262e,shoe:0x17171c,apron:0x2a2a44});
    sa.root.position.set(-.55,0,-.95);g.add(sa.root);myst.sasa=sa;
    // Pavel Zuřivý
    var pv=human({fem:false,seed:11,skin:0xe0ac82,hair:0x14100c,hairStyle:0,eye:'#2a1a10',h:1.1,w:1.08,top:0x26324f,bot:0x1a1c24,shoe:0x0f0f12,tie:0xc9a24a,beard:false,scar:false,coat:false});
    pv.root.position.set(-1.05,0,-1.42);pv.root.rotation.y=.8;g.add(pv.root);myst.pavel=pv;
    // popisky a bubliny
    myst.lab={sasa:labelSprite('Saša','Kadeřnice'),pavel:labelSprite('Pavel Drtina','Narcis'),cust:labelSprite('Zákaznice','Na křesle')};
    myst.lab.sasa.position.set(-.55,2.0,-.95);myst.lab.pavel.position.set(-1.05,2.3,-1.42);myst.lab.cust.position.set(.35,1.6,.1);
    for(var k in myst.lab)g.add(myst.lab[k]);
    myst.bS=mystBubble('…','#f2ead8');myst.bP=mystBubble('♛','#f0c050');myst.bS.position.set(-.2,2.45,-.95);myst.bP.position.set(-1.4,2.65,-1.42);g.add(myst.bS);g.add(myst.bP);
    // kolize a klepací zóny
    var cx=sp[0]+Math.cos(yaw)*(-.45)+Math.sin(yaw)*(-.55),cz=sp[1]-Math.sin(yaw)*(-.45)+Math.cos(yaw)*(-.55);myst.col=addBox(cx,cz,1.15,1.2,yaw);myst.col.off=true;
    function proxy(id,name,label,lx,lz){var w=new THREE.Vector3(sp[0]+Math.cos(yaw)*lx+Math.sin(yaw)*lz,0,sp[1]-Math.sin(yaw)*lx+Math.cos(yaw)*lz);
      var p={id:id,myst:id,alive:true,present:false,name:name,label:label,talking:false,fem:id!=='pavel',rig:{root:{position:w}}};
      var h=new THREE.Mesh(new THREE.CylinderGeometry(.55,.55,2.1,8),new THREE.MeshBasicMaterial({visible:false}));h.position.set(lx,1.05,lz);h.userData.myst=p;g.add(h);hitM.push(h);return p}
    myst.pS=proxy('sasa','Saša','Kadeřnice',-.55,-.95);myst.pP=proxy('pavel','Pavel Drtina','Narcis',-1.05,-1.42);myst.pC=proxy('cust','Zákaznice','Na křesle',0,0);
  }
  function mystWindow(h){return (h>=9.5&&h<12)||(h>=16.5&&h<19)}
  function mystTick(dt,t){
    if(!myst.g)return;
    var on=mystWindow(hour)&&!myst.off;
    if(on!==myst.vis){myst.vis=on;myst.g.visible=on;myst.col.off=!on;myst.pS.present=on;myst.pP.present=on;myst.pC.present=on;if(opt.onEvent)opt.onEvent('mystery',on)}
    if(!on)return;
    var tt=t/1000+myst.t0,dist=Math.hypot(myst.spot[0]-P.x,myst.spot[1]-P.z);
    if(dist>70){myst.g.visible=false;return}myst.g.visible=true;
    myst.pole.offset.y=(tt*.25)%1;
    var cu=myst.cust,sa=myst.sasa,pv=myst.pavel;
    // zákaznice
    cu.spine.scale.y=1+Math.sin(tt*1.5)*.01;cu.head.rotation.y=Math.sin(tt*.35)*.15;cu.head.rotation.x=.05+Math.sin(tt*.5)*.03;
    // Saša: zmatená a vyděšená, svírá se rukama kolem těla, sklopená hlava, zvědavě těká očima, při zvuku sebou trhne
    var ph=Math.sin(tt*2.3),st=Math.pow(Math.max(0,Math.sin(tt*1.1+1)),14);
    sa.spine.scale.y=1+Math.sin(tt*2.4)*.012;sa.spine.rotation.z=Math.sin(tt*27)*.012+Math.sin(tt*.7)*.03;sa.spine.rotation.x=.12+st*.12;
    sa.head.rotation.y=Math.sin(Math.floor(tt*1.6)*2.7)*.6*(1-st)+ph*.05;sa.head.rotation.x=.3+st*.15;sa.head.rotation.z=.12+Math.sin(tt*.5)*.04;
    sa.armL.s.rotation.x=-.65-st*.3;sa.armL.e.rotation.x=-1.75;sa.armR.s.rotation.x=-.55-st*.3+Math.sin(tt*24)*.012;sa.armR.e.rotation.x=-1.95;
    sa.legL.t.rotation.x=0;sa.legR.t.rotation.x=0;sa.legL.s.rotation.x=.03;sa.legR.s.rotation.x=.03;
    // Pavel Drtina: narcis. Brada nahoru, vypne hrudník, upravuje si vlasy a mává rukou, přitom stojí těsně za Sašou
    pv.spine.rotation.x=.1+Math.sin(tt*.6)*.02;pv.spine.rotation.z=Math.sin(tt*.5)*.03;pv.spine.scale.y=1.02+Math.sin(tt*1.4)*.01;
    pv.head.rotation.x=-.14;pv.head.rotation.y=.35+Math.sin(tt*.7)*.18;pv.head.rotation.z=Math.sin(tt*.4)*.05;
    var prim=Math.max(0,Math.sin(tt*.9));pv.armR.s.rotation.x=-.5-prim*.5;pv.armR.e.rotation.x=-1.9-prim*.3;
    pv.armL.s.rotation.x=-.9+Math.sin(tt*1.6)*.28;pv.armL.e.rotation.x=-.5+Math.sin(tt*1.6)*.15;
    pv.legL.t.rotation.x=.05;pv.legR.t.rotation.x=-.08;pv.legL.s.rotation.x=.03;pv.legR.s.rotation.x=.03;
    // bubliny a popisky
    var cyc=(tt%5)/5;myst.bS.material.opacity=cyc<.55?Math.min(1,cyc*8,(.55-cyc)*8):0;myst.bP.material.opacity=(cyc>.25&&cyc<.8)?Math.min(1,(cyc-.25)*8,(.8-cyc)*8):0;
    myst.bS.position.y=2.45+Math.sin(tt*2)*.04;myst.bP.position.y=2.65+Math.sin(tt*5)*.05;
    var lo=dist<7&&dist>1.5?Math.min(1,(7-dist)/2):0;for(var k in myst.lab)myst.lab[k].material.opacity=lo;
  }
  buildMyst();
  /* ===== Pochod Pride: jednou denně na jednom ze tří pravidelných míst ===== */
  var pride={g:null,vis:false,m:[],day:1,spot:0,banner:null,t0:rnd()*10,off:false};
  var PRSPOTS=[{n:'na náměstí',R:14.8,A:0,D:Math.PI*2,loop:true},{n:'u západního chodníku',R:32.6,A:2.5,D:1.0},{n:'u východního chodníku',R:32.6,A:5.65,D:1.0}];
  function prideFlagTex(k){var c=mk(96,64),g=c.getContext('2d'),cols=k?['#5bcefa','#f5a9b8','#ffffff','#f5a9b8','#5bcefa']:['#e40303','#ff8c00','#ffed00','#008026','#004dff','#750787'];
    var h=64/cols.length;for(var i=0;i<cols.length;i++){g.fillStyle=cols[i];g.fillRect(0,i*h,96,h+1)}return tex(c)}
  function prideBannerTex(){var c=mk(512,128),g=c.getContext('2d'),cols=['#e40303','#ff8c00','#ffed00','#008026','#004dff','#750787'];
    for(var i=0;i<6;i++){g.fillStyle=cols[i];g.fillRect(0,i*21.4,512,22)}
    g.fillStyle='rgba(10,12,22,.62)';g.fillRect(40,28,432,72);g.fillStyle='#fff';g.font='800 46px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('PRIDE · LÁSKA JE LÁSKA',256,66);return tex(c)}
  var PTOPS=[0xff5a5a,0xffa63d,0xffe14d,0x4ac26b,0x4a8cff,0xa860e0,0xffffff,0xff7ac0];
  function buildPride(){
    var g=new THREE.Group();g.visible=false;scene.add(g);pride.g=g;
    var flagM=[new THREE.MeshBasicMaterial({map:prideFlagTex(0),side:THREE.DoubleSide}),new THREE.MeshBasicMaterial({map:prideFlagTex(1),side:THREE.DoubleSide})];
    var poleM=new THREE.MeshLambertMaterial({color:0x6a4a2a});
    for(var i=0;i<9;i++){
      var fem=rnd()<.5,o=lookFor('citizen',fem,200+i);o.top=PTOPS[Math.floor(rnd()*PTOPS.length)];if(rnd()<.35){o.hat='cap';o.hatC=PTOPS[Math.floor(rnd()*PTOPS.length)]}
      var rig=human(o);g.add(rig.root);
      var nm=fem?NAMEF[Math.floor(rnd()*NAMEF.length)]+' '+fsur(SURN[Math.floor(rnd()*SURN.length)]):NAMEM[Math.floor(rnd()*NAMEM.length)]+' '+SURN[Math.floor(rnd()*SURN.length)];
      var m={rig:rig,row:Math.floor(i/3),col:i%3-1,ph:rnd()*6,flag:null,bear:false,gone:false};
      if(i===0||i===2){m.bear=true}
      else if(i%2===1||i===4||i===7){var fg=new THREE.Group();var pl=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,1.9,6),poleM);fg.add(pl);var fl=new THREE.Mesh(new THREE.PlaneGeometry(1.1,.72),flagM[i%2]);fl.position.set(.58,.68,0);fg.add(fl);fg.position.set(.36,1.6,.2);rig.root.add(fg);m.flag=fg;m.fl=fl}
      var p={id:'pride'+i,myst:'pride',alive:true,present:false,name:nm,label:'Účastník pochodu',talking:false,fem:fem,m:m,rig:{root:rig.root}};
      var hb=new THREE.Mesh(new THREE.CylinderGeometry(.5,.5,1.9,8),new THREE.MeshBasicMaterial({visible:false}));hb.position.y=.95;hb.userData.myst=p;rig.root.add(hb);hitM.push(hb);m.p=p;pride.m.push(m)}
    var bn=new THREE.Mesh(new THREE.PlaneGeometry(3.2,.8),new THREE.MeshBasicMaterial({map:prideBannerTex(),side:THREE.DoubleSide}));g.add(bn);pride.banner=bn;
    for(var q=0;q<2;q++){var bp=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,2.0,6),poleM);bn.add(bp);bp.position.set(q?1.6:-1.6,-.2,0)}
  }
  function prideWindow(h){return h>=14&&h<16.5}
  function prideTick(dt,t){
    if(!pride.g)return;
    var on=prideWindow(hour)&&!pride.off;
    if(on!==pride.vis){pride.vis=on;pride.g.visible=on;pride.m.forEach(function(m){m.p.present=on&&!m.gone});if(opt.onEvent)opt.onEvent('pride',on,PRSPOTS[pride.day%3].n)}
    if(!on)return;
    var sp=PRSPOTS[pride.day%3],tt=t/1000+pride.t0,a,dir=1;
    if(sp.loop){a=sp.A+tt*.06}else{var T=70,p=(tt%(2*T))/T,u=p<1?p:2-p;dir=p<1?1:-1;a=sp.A+sp.D*(u<.5?2*u*u:1-2*(1-u)*(1-u))}
    var cc=Math.cos(a),ss=Math.sin(a),pxx=sp.R*cc,pzz=sp.R*ss;
    if(Math.hypot(pxx-P.x,pzz-P.z)>95){pride.g.visible=false;return}pride.g.visible=true;
    var movA=sp.loop?1:dir;
    pride.m.forEach(function(m,i){
      if(m.gone){return}
      var ar=a-movA*m.row*1.35/sp.R,r=sp.R+m.col*1.7,x=r*Math.cos(ar),z=r*Math.sin(ar),tx=-Math.sin(ar)*movA,tz=Math.cos(ar)*movA;
      var rt=m.rig.root;rt.position.set(x,0,z);rt.rotation.y=Math.atan2(tx,tz);
      m.ph+=dt*6.2;animHuman(m.rig,m.ph,1,tt,false,i);
      if(m.flag){m.rig.armR.s.rotation.x=-2.55;m.rig.armR.e.rotation.x=-.2;m.fl.rotation.y=Math.sin(tt*5+i)*.28;m.fl.scale.x=1+Math.sin(tt*7+i)*.05}
      if(m.bear){m.rig.armL.s.rotation.x=-2.3;m.rig.armR.s.rotation.x=-2.3;m.rig.armL.e.rotation.x=-.2;m.rig.armR.e.rotation.x=-.2}
      if(m.p.talking){m.rig.root.rotation.y=Math.atan2(P.x-x,P.z-z)}
    });
    var m0=pride.m[0],m2=pride.m[2];if(m0.gone||m2.gone){pride.banner.visible=false}else{pride.banner.visible=true;var b0=m0.rig.root.position,b2=m2.rig.root.position;pride.banner.position.set((b0.x+b2.x)/2,2.35,(b0.z+b2.z)/2);pride.banner.rotation.y=m0.rig.root.rotation.y;pride.banner.scale.x=Math.max(.7,Math.hypot(b0.x-b2.x,b0.z-b2.z)/3.2)}
  }
  function prideHide(p){if(p&&p.m){p.m.gone=true;p.present=false;p.m.rig.root.visible=false;var k=hitM.indexOf(p.m.rig.root.children[p.m.rig.root.children.length-1]);}}
  function setDay(d){pride.day=d|0}
  buildPride();
  function setHour(h){if(Math.abs(h-hour)<.01&&hour!==22)return;hour=h;applyWorld()}
  function setWeather(w){if(w===wx)return;wx=w;applyWorld()}
  function setWanted(n){wantedN=+n||0;var b=wantedN>40;if(b===wanted)return;wanted=b;applyWorld()}
  function setLoc(key){
    if(IN)exitInterior();
    if(D)exitCar();
    var d=spawns[key];if(!d){P.x=0;P.z=-9;P.yaw=0;P.tx=P.tz=null;P.pending=null;P.pn=P.pcar=null;return}
    P.x=d.x;P.z=d.z;P.tx=P.tz=null;P.pending=null;P.pn=P.pcar=null;
    P.yaw=Math.atan2(-(places[key].pos.x-d.x),-(places[key].pos.z-d.z));P.pitch=0;
  }
  function walkTo(x,z,key){var rr=Math.hypot(x,z);if(rr>LIMIT){x*=LIMIT/rr;z*=LIMIT/rr}P.tx=x;P.tz=z;P.pending=key||null;P.pn=null;P.pcar=null}
  function pickAt(cx,cy){
    var r=canvas.getBoundingClientRect();
    ndc.set(((cx-r.left)/r.width)*2-1,-((cy-r.top)/r.height)*2+1);ray.setFromCamera(ndc,cam);
    if(IN){var hi=ray.intersectObjects(IN.hit,false);for(var j=0;j<hi.length;j++){var ud=hi[j].object.userData;
        if(ud.staffN){P.pn=ud.staffN;P.pcar=null;P.pending=null;P.tx=ud.staffN.rig.root.position.x;P.tz=ud.staffN.rig.root.position.z;return}
        if(ud.spot){walkTo(ud.spot.x,ud.spot.z,null);return}
        if(ud.floor){var fp=hi[j].point;walkTo(fp.x,fp.z,null);return}}
      return}
    var hs=ray.intersectObjects(hit.concat(hitN,hitCars,hitM),false);
    for(var i=0;i<hs.length;i++){
      var u=hs[i].object.userData;
      if(u.myst){var mp=u.myst;if(!mp.present||D)continue;P.pn=mp;P.pcar=null;P.pending=null;P.tx=mp.rig.root.position.x;P.tz=mp.rig.root.position.z;return}
      if(u.npc){if(!u.npc.alive||!u.npc.present||D)continue;P.pn=u.npc;P.pcar=null;P.pending=null;P.tx=u.npc.rig.root.position.x;P.tz=u.npc.rig.root.position.z;return}
      if(u.car){if(D)continue;P.pcar=u.car;P.pn=null;P.pending=null;P.tx=u.car.m.position.x;P.tz=u.car.m.position.z;return}
      if(u.key){var k=u.key,d=doors[k];if(D){D.tx=d.x;D.tz=d.z;D.pend=k}else walkTo(d.x,d.z,k);return}
    }
    var pt=new THREE.Vector3();if(ray.ray.intersectPlane(gnd,pt)){if(D){D.tx=pt.x;D.tz=pt.z;D.pend=null}else walkTo(pt.x,pt.z,null)}
  }
  canvas.style.touchAction='none';
  canvas.addEventListener('pointerdown',function(e){down={x:e.clientX,y:e.clientY,t:performance.now(),yaw:P.yaw,pitch:P.pitch,look:D?D.look:0,cy:CY,cd:CD};dragMoved=false;try{canvas.setPointerCapture(e.pointerId)}catch(_){}});
  canvas.addEventListener('pointermove',function(e){
    if(!down)return;var dx=e.clientX-down.x,dy=e.clientY-down.y;
    if(!dragMoved&&Math.hypot(dx,dy)>9)dragMoved=true;
    if(dragMoved){if(TOP&&!IN){if(D)D.look=clamp(down.look-dx*0.006,-3.1,3.1);else CY=down.cy-dx*0.006;CD=clamp(down.cd+dy*0.035,9,32);return}
      if(D){D.look=clamp(down.look+dx*0.006,-1.7,1.7)}else P.yaw=down.yaw+dx*0.006;P.pitch=clamp(down.pitch+dy*0.004,-.6,.6);P.lookT=performance.now()}
  });
  canvas.addEventListener('pointerup',function(e){if(!down)return;var tap=!dragMoved&&performance.now()-down.t<450;down=null;if(tap)pickAt(e.clientX,e.clientY)});
  canvas.addEventListener('pointercancel',function(){down=null});
  var keys={};function kd(e){keys[e.key.toLowerCase()]=1}function ku(e){delete keys[e.key.toLowerCase()]}
  window.addEventListener('keydown',kd);window.addEventListener('keyup',ku);

  // ===== minimapa ve stylu GTA: kruhová, otáčí se s kamerou, detail okolí; klepnutí otevře velkou mapu =====
  var mini=opt.mini,mctx=null,mbg=null,MS=0,MBS=1100,MW=(LIMIT+8),mBig=false,MR=48;
  function wpx(x,z){return [(x+MW)/(2*MW)*MBS,(z+MW)/(2*MW)*MBS]}
  function mapBase(){
    mbg=mk(MBS,MBS);var g=mbg.getContext('2d'),k=MBS/(2*MW),c=wpx(0,0);
    g.fillStyle='#3d6b37';g.fillRect(0,0,MBS,MBS);
    g.fillStyle='#4f7d45';for(var i=0;i<260;i++){var x=rnd()*MBS,y=rnd()*MBS;g.globalAlpha=.25;g.beginPath();g.arc(x,y,4+rnd()*14,0,7);g.fill()}g.globalAlpha=1;
    // chodníky a čtvrti
    g.fillStyle='#b9ac9a';g.beginPath();g.arc(c[0],c[1],(LIMIT+2)*k,0,7);g.fill();
    g.fillStyle='#3d6b37';g.beginPath();g.arc(wpx(LK.x,LK.z)[0],wpx(LK.x,LK.z)[1],(LK.r+14)*k,0,7);g.fill();
    // silnice
    g.strokeStyle='#45484f';g.lineCap='butt';
    g.lineWidth=(RROAD1-PLAZA)*k;g.beginPath();g.arc(c[0],c[1],(PLAZA+RROAD1)/2*k,0,7);g.stroke();
    XRING.forEach(function(q){g.lineWidth=(q[2]-q[1])*k;g.beginPath();g.arc(c[0],c[1],q[0]*k,0,7);g.stroke()});
    g.lineWidth=9*k;XA.forEach(function(A){var a1=wpx(Math.sin(A)*30,-Math.cos(A)*30),a2=wpx(Math.sin(A)*150,-Math.cos(A)*150);g.beginPath();g.moveTo(a1[0],a1[1]);g.lineTo(a2[0],a2[1]);g.stroke()});
    g.strokeStyle='#e8c35a';g.setLineDash([3*k,3*k]);g.lineWidth=Math.max(1,.35*k);
    XRING.forEach(function(q){g.beginPath();g.arc(c[0],c[1],q[0]*k,0,7);g.stroke()});
    XA.forEach(function(A){var a1=wpx(Math.sin(A)*31,-Math.cos(A)*31),a2=wpx(Math.sin(A)*150,-Math.cos(A)*150);g.beginPath();g.moveTo(a1[0],a1[1]);g.lineTo(a2[0],a2[1]);g.stroke()});g.setLineDash([]);
    // náměstí, jezero
    g.fillStyle='#d8b58a';g.beginPath();g.arc(c[0],c[1],PLAZA*k,0,7);g.fill();
    g.fillStyle='#3f8fd0';var lq=wpx(LK.x,LK.z);g.beginPath();g.arc(lq[0],lq[1],LK.r*k,0,7);g.fill();
    g.fillStyle='#6fb6e8';g.beginPath();g.arc(c[0],c[1],3.8*k,0,7);g.fill();
    // budovy (velké kolizní boxy)
    var pc={};parked.forEach(function(p){pc[p.id]=p.col});var pcs=parked.map(function(p){return p.col});
    colliders.forEach(function(cl){if(cl.hw<1.5||cl.hd<1.2||pcs.indexOf(cl)>=0)return;if(Math.hypot(cl.x-LK.x,cl.z-LK.z)<LK.r+1)return;if(Math.hypot(cl.x,cl.z)<5)return;
      var q=wpx(cl.x,cl.z);g.save();g.translate(q[0],q[1]);g.rotate(Math.atan2(cl.s,cl.c));g.fillStyle='#7d7a86';g.fillRect(-cl.hw*k,-cl.hd*k,cl.hw*2*k,cl.hd*2*k);g.fillStyle='#9a97a4';g.fillRect(-cl.hw*k+1,-cl.hd*k+1,cl.hw*2*k-2,cl.hd*2*k-3);g.strokeStyle='#2a2630';g.lineWidth=1;g.strokeRect(-cl.hw*k,-cl.hd*k,cl.hw*2*k,cl.hd*2*k);g.restore()});
    // místa
    for(var kk in places){var q2=wpx(places[kk].pos.x,places[kk].pos.z);g.fillStyle='#f6b83c';g.globalAlpha=.35;g.beginPath();g.arc(q2[0],q2[1],5*k,0,7);g.fill();g.globalAlpha=1}
  }
  // převod bodu na minimapě (px) na svět; mapa je natočená podle kamery (nahoru = směr pohledu)
  function miniRot(){return TOP&&!IN?CY:P.yaw}
  function m2w(sx,sy){if(mBig){return [(sx/MS*2-1)*MW,(sy/MS*2-1)*MW]}var sc=(MS/2-6)/MR,dx=(sx-MS/2)/sc,dy=(sy-MS/2)/sc,r=miniRot(),c=Math.cos(r),s=Math.sin(r);return [P.x+dx*c+dy*s,P.z-dx*s+dy*c]}
  if(mini){
    MS=mini.width;mctx=mini.getContext('2d');
    mini.addEventListener('pointerdown',function(e){
      e.stopPropagation();
      if(!mBig){mBig=true;mini.classList.add('big');mini.width=mini.height=MS=560;drawMini();return}
      var r=mini.getBoundingClientRect(),sx=(e.clientX-r.left)/r.width*MS,sy=(e.clientY-r.top)/r.height*MS;
      if(Math.hypot(sx-MS/2,sy-MS/2)>MS/2-4){closeBig();return}
      var w=m2w(sx,sy),bk=null,bd=12;for(var k in places){var d=Math.hypot(places[k].pos.x-w[0],places[k].pos.z-w[1]);if(d<bd){bd=d;bk=k}}
      if(bk){var dd=doors[bk];walkTo(dd.x,dd.z,bk)}else walkTo(w[0],w[1],null);
      closeBig();
    });
  }
  function closeBig(){mBig=false;if(mini){mini.classList.remove('big');mini.width=mini.height=MS=260;drawMini()}}
  var mFl=0;
  function drawMini(){
    if(!mctx)return;if(!mbg)mapBase();var g=mctx,R0=MS/2;mFl++;
    g.clearRect(0,0,MS,MS);g.save();g.beginPath();g.arc(R0,R0,R0-3,0,7);g.clip();
    var rot=mBig?0:miniRot(),sc=mBig?MS/(2*MW):(R0-6)/MR,k=MBS/(2*MW),cx=mBig?0:P.x,cz=mBig?0:P.z;
    function tp(x,z){var dx=(x-cx)*sc,dz=(z-cz)*sc,c=Math.cos(rot),s=Math.sin(rot);return [R0+dx*c-dz*s,R0+dx*s+dz*c]}
    g.save();g.translate(R0,R0);g.rotate(rot);g.scale(sc/k,sc/k);var bp=wpx(cx,cz);g.drawImage(mbg,-bp[0],-bp[1]);g.restore();
    // trasa
    if(P.tx!==null){var a=tp(P.x,P.z),b2=tp(P.tx,P.tz);g.strokeStyle='#b46cff';g.lineWidth=mBig?3:5;g.lineCap='round';g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b2[0],b2[1]);g.stroke();g.fillStyle='#b46cff';g.beginPath();g.arc(b2[0],b2[1],mBig?5:6,0,7);g.fill()}
    // lidé, auta
    var cf=(mFl>>2)&1;
    walkers.forEach(function(n){if(!n.alive||!n.present)return;var q=tp(n.rig.root.position.x,n.rig.root.position.z);if(Math.hypot(q[0]-R0,q[1]-R0)>R0)return;
      var col=n.role==='cop'?(wanted?(cf?'#ff3b3b':'#3b6bff'):'#3b6bff'):n.md==='aggr'?'#ff5a3a':n.md==='love'?'#ff7ad0':'#f2f2f2';g.fillStyle=col;g.strokeStyle='#000';g.lineWidth=1.5;g.beginPath();g.arc(q[0],q[1],n.role==='cop'?4.5:3.2,0,7);g.fill();g.stroke()});
    parked.forEach(function(c){if(!c.own)return;var q=tp(c.m.position.x,c.m.position.z);g.fillStyle='#fbb52b';g.fillRect(q[0]-5,q[1]-4,10,8);g.strokeStyle='#000';g.strokeRect(q[0]-5,q[1]-4,10,8)});
    // ikony míst (vzpřímené)
    g.font=Math.round(mBig?20:26)+'px sans-serif';g.textAlign='center';g.textBaseline='middle';
    for(var kk in places){var q3=tp(places[kk].pos.x,places[kk].pos.z);var dd=Math.hypot(q3[0]-R0,q3[1]-R0);if(!mBig&&dd>R0-14){var f=(R0-14)/dd;q3=[R0+(q3[0]-R0)*f,R0+(q3[1]-R0)*f];g.globalAlpha=.8}g.fillText(places[kk].emoji,q3[0],q3[1]);g.globalAlpha=1}
    // cíl zakázky
    if(MK.on){var qm=tp(MK.x,MK.z),dm=Math.hypot(qm[0]-R0,qm[1]-R0),lim=R0-16,edge=!mBig&&dm>lim;if(edge){var fm=lim/dm;qm=[R0+(qm[0]-R0)*fm,R0+(qm[1]-R0)*fm]}
      var pr2=(mBig?9:12)+(cf?2:0);g.fillStyle=MK.c;g.strokeStyle='#000';g.lineWidth=3;g.beginPath();g.arc(qm[0],qm[1],pr2,0,7);g.fill();g.stroke();
      if(!edge){g.strokeStyle=MK.c;g.lineWidth=2;g.setLineDash([6,6]);var pa=tp(P.x,P.z);g.beginPath();g.moveTo(pa[0],pa[1]);g.lineTo(qm[0],qm[1]);g.stroke();g.setLineDash([])}
      g.fillStyle='#000';g.font='800 '+(mBig?13:16)+'px sans-serif';g.fillText(MK.ic||'!',qm[0],qm[1]+1)}
    // hráč
    var pp=tp(P.x,P.z);g.save();g.translate(pp[0],pp[1]);g.rotate(rot-P.yaw);var ps=mBig?1:1.5;g.scale(ps,ps);
    g.fillStyle='#fff';g.strokeStyle='#000';g.lineWidth=1.5;g.beginPath();g.moveTo(0,-9);g.lineTo(7,7);g.lineTo(0,3);g.lineTo(-7,7);g.closePath();g.fill();g.stroke();g.restore();
    g.restore();
    // rámeček: při hledanosti bliká červeno-modře, sever
    g.lineWidth=mBig?4:7;g.strokeStyle=wanted?(cf?'#ff3b3b':'#3b6bff'):'#111';g.beginPath();g.arc(R0,R0,R0-4,0,7);g.stroke();
    g.lineWidth=2;g.strokeStyle='rgba(255,255,255,.7)';g.beginPath();g.arc(R0,R0,R0-8,0,7);g.stroke();
    var na=-Math.PI/2+rot,nx=R0+Math.cos(na)*(R0-12),ny=R0+Math.sin(na)*(R0-12);g.fillStyle='#111';g.beginPath();g.arc(nx,ny,mBig?11:14,0,7);g.fill();g.fillStyle='#fff';g.font='700 '+(mBig?14:18)+'px sans-serif';g.fillText('N',nx,ny+1);
    if(mBig){g.fillStyle='rgba(0,0,0,.6)';g.fillRect(R0-190,MS-112,380,34);g.fillStyle='#fff';g.font='600 17px sans-serif';g.fillText('Klepni na cíl · mimo mapu = zavřít',R0,MS-95)}
  }

  function pickWp(){
          var bc=null,bdn=0,ldx=P.tx-P.x,ldz=P.tz-P.z,ll=Math.hypot(ldx,ldz)||1;
          for(var q=.5;q<ll&&!bc;q+=.5){var qx=P.x+ldx/ll*q,qz=P.z+ldz/ll*q;
            for(var ci=0;ci<colliders.length;ci++){var cq=colliders[ci];if(cq.off)continue;var lx0=qx-cq.x,lz0=qz-cq.z,rx0=lx0*cq.c+lz0*cq.s,rz0=-lx0*cq.s+lz0*cq.c;if(Math.abs(rx0)<cq.hw+.5&&Math.abs(rz0)<cq.hd+.5){bc=cq;break}}}
          if(bc){
            var bw=null,bs=1e9;
            [[1,1],[1,-1],[-1,1],[-1,-1]].forEach(function(sg){
              var lx=sg[0]*(bc.hw+1.5),lz=sg[1]*(bc.hd+1.5),wx3=bc.x+lx*bc.c-lz*bc.s,wz3=bc.z+lx*bc.s+lz*bc.c;
              if(!freeAt(wx3,wz3))return;var dp=Math.hypot(wx3-P.x,wz3-P.z);if(dp<2.5)return;for(var vq=1;vq<dp/.6;vq++){if(!freeAt(P.x+(wx3-P.x)*vq*.6/dp,P.z+(wz3-P.z)*vq*.6/dp))return}
              var sc2=dp+Math.hypot(P.tx-wx3,P.tz-wz3);if(sc2<bs){bs=sc2;bw={x:wx3,z:wz3}}});
            if(bw)P.wp=bw;
          }
    return !!P.wp;
  }
  function freeAt(x,z){for(var i=0;i<colliders.length;i++){var c=colliders[i];if(c.off)continue;var lx=x-c.x,lz=z-c.z,rx=lx*c.c+lz*c.s,rz=-lx*c.s+lz*c.c;if(Math.abs(rx)<c.hw+.6&&Math.abs(rz)<c.hd+.6)return false}return Math.hypot(x,z)<LIMIT}
  function collide(m){
    m=m||.6;
    for(var i=0;i<colliders.length;i++){
      var c=colliders[i];if(c.off)continue;
      var lx=P.x-c.x,lz=P.z-c.z,rx=lx*c.c+lz*c.s,rz=-lx*c.s+lz*c.c,hw=c.hw+m,hd=c.hd+m;
      if(Math.abs(rx)<hw&&Math.abs(rz)<hd){
        var px=hw-Math.abs(rx),pz=hd-Math.abs(rz);if(px<pz)rx=(rx<0?-1:1)*hw;else rz=(rz<0?-1:1)*hd;
        P.x=c.x+rx*c.c-rz*c.s;P.z=c.z+rx*c.s+rz*c.c;
      }
    }
    var rr=Math.hypot(P.x,P.z);if(rr>LIMIT){P.x*=LIMIT/rr;P.z*=LIMIT/rr}
  }
  // auto: srážka se kontroluje v předku, středu i zádi (dřív jen kruh kolem středu, takže kapota projížděla zdmi)
  function collideCar(h,hl){
    var sh=Math.sin(h),ch=Math.cos(h),offs=[hl-.9,0,-(hl-.9)];
    for(var pass=0;pass<2;pass++)offs.forEach(function(o){
      var qx=P.x+sh*o,qz=P.z+ch*o,ox=qx,oz=qz;
      for(var i=0;i<colliders.length;i++){var c=colliders[i];if(c.off)continue;
        var lx=qx-c.x,lz=qz-c.z,rx=lx*c.c+lz*c.s,rz=-lx*c.s+lz*c.c,hw=c.hw+1.05,hd=c.hd+1.05;
        if(Math.abs(rx)<hw&&Math.abs(rz)<hd){var px=hw-Math.abs(rx),pz=hd-Math.abs(rz);if(px<pz)rx=(rx<0?-1:1)*hw;else rz=(rz<0?-1:1)*hd;qx=c.x+rx*c.c-rz*c.s;qz=c.z+rx*c.s+rz*c.c}}
      P.x+=qx-ox;P.z+=qz-oz});
    var rr=Math.hypot(P.x,P.z);if(rr>LIMIT){P.x*=LIMIT/rr;P.z*=LIMIT/rr}
  }
  // ---- řízení ----
  var dashG=new THREE.Group(),dmat=new THREE.MeshBasicMaterial({color:0x101116});
  (function(){var d=new THREE.Mesh(new THREE.BoxGeometry(2.2,.2,.7),dmat);d.position.set(0,-.62,-.95);d.rotation.x=.25;dashG.add(d);
    var w=new THREE.Mesh(new THREE.TorusGeometry(.2,.022,8,28),new THREE.MeshBasicMaterial({color:0x0b0b0e}));w.position.set(0,-.4,-.7);w.rotation.x=-1.15;dashG.add(w);
    var m=new THREE.Mesh(new THREE.BoxGeometry(.3,.09,.03),dmat);m.position.set(.1,.55,-.8);dashG.add(m);
    [-1,1].forEach(function(sx){var p=new THREE.Mesh(new THREE.BoxGeometry(.09,1.3,.08),dmat);p.position.set(sx*.95,.1,-.85);p.rotation.z=sx*-.18;dashG.add(p)});
    var gl=new THREE.Mesh(new THREE.PlaneGeometry(.16,.05),new THREE.MeshBasicMaterial({color:0x2f8f5a}));gl.position.set(0,-.5,-.78);gl.rotation.x=-.25;dashG.add(gl);
    var rf=new THREE.Mesh(new THREE.BoxGeometry(2.2,.06,.8),dmat);rf.position.set(0,1.0,-.5);dashG.add(rf);
  })();
  dashG.visible=false;cam.add(dashG);scene.add(cam);
  var headSpot=new THREE.SpotLight(0xfff0c8,0,60,.55,.5,1.1);headSpot.visible=false;scene.add(headSpot);scene.add(headSpot.target);
  var AU=null;
  function engineStart(){try{var AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;if(!AU){var ctx=new AC(),o=ctx.createOscillator(),f=ctx.createBiquadFilter(),g=ctx.createGain();o.type='sawtooth';f.type='lowpass';f.frequency.value=360;g.gain.value=0;o.connect(f);f.connect(g);g.connect(ctx.destination);o.start();AU={ctx:ctx,o:o,g:g}}if(AU.ctx.state==='suspended')AU.ctx.resume()}catch(e){AU=null}}
  function engineSet(v){if(!AU)return;var a=Math.min(1,Math.abs(v)/15),t=AU.ctx.currentTime;AU.o.frequency.setTargetAtTime(36+a*80,t,.1);AU.g.gain.setTargetAtTime(.03+a*.05,t,.1)}
  function engineStop(){if(AU)AU.g.gain.setTargetAtTime(0,AU.ctx.currentTime,.12)}
  function enterCar(c){
    if(D||!c)return;D={c:c,v:0,h:c.m.rotation.y,look:0,tx:null,tz:null,pend:null};
    c.col.off=true;P.x=c.m.position.x;P.z=c.m.position.z;P.tx=P.tz=null;P.pending=null;P.pn=P.pcar=null;P.pitch=0;
    dashG.visible=false;headSpot.visible=true;engineStart();engineSet(0);
    walkers.forEach(function(n){if(n.talking)n.talking=false});
  }
  function exitCar(){
    if(!D)return;var c=D.c,h=D.h;
    P.x=c.m.position.x+Math.cos(h)*2.5;P.z=c.m.position.z-Math.sin(h)*2.5;P.yaw=h;P.pitch=0;
    c.col.x=c.m.position.x;c.col.z=c.m.position.z;c.col.c=Math.cos(h);c.col.s=-Math.sin(h);c.col.off=false;c.m.rotation.y=h;
    D=null;dashG.visible=false;headSpot.visible=false;headSpot.intensity=0;engineStop();collide();
  }
  // vlastní auto a dům
  var ownCar=null,ownTier=0,ownHouse=-1,homeSignKey='';
  function setOwn(o){
    if(IN)return;o=o||{};var tier=o.car|0,house=o.house|0;
    if(tier!==ownTier&&!(D&&ownCar&&D.c===ownCar)){
      if(ownCar){unregCar(ownCar);ownCar=null}
      ownTier=tier;
      if(tier>0){
        var cc=tier===1?car(0x8a8e96,3.9):tier===2?car(0x181a20,4.7):car(0xe8c020,4.3);
        if(tier===2)cc.scale.y=1.12;
        if(tier===3){cc.scale.y=.86;var spl=new THREE.Mesh(new THREE.BoxGeometry(1.7,.08,.5),new THREE.MeshLambertMaterial({color:0x111111}));spl.position.set(0,1.1,-2);cc.add(spl)}
        var a=places.home.ang+.1;cc.position.set(Math.sin(a)*28.9,0,-Math.cos(a)*28.9);cc.rotation.y=Math.PI/2-a;scene.add(cc);
        ownCar=regCar(cc,true,tier,tier===2?4.7:tier===3?4.3:3.9);
        var lb=labelSprite('Tvoje auto',tier===1?'Starý kus':tier===2?'SUV':'Sporťák');lb.position.set(0,2.6,0);lb.material.opacity=.95;lb.visible=true;lb.scale.set(2.4,.54,1);cc.add(lb);
      }
    }
    var nm=house>=3?'Tvoje vila':house===2?'Tvůj dům':house===1?'Tvůj byt':'Domov';
    if(homeSign&&homeSignKey!==nm){
      homeSignKey=nm;ownHouse=house;homeSign.material.map=signTexture('🏠',nm);homeSign.material.needsUpdate=true;places.home.name=nm;
      var gr=places.home.group,hd=places.home.d;
      if(house>=2&&!gr.userData.fence){
        gr.userData.fence=1;var fm=lam(0xe8e2d0);
        for(var f=-4;f<=4;f++){if(Math.abs(f)<1)continue;var pk=new THREE.Mesh(boxG(.1,.9,.1),fm);pk.position.set(f*1.0,.45,-hd/2-3.6);gr.add(pk)}
        var rl=new THREE.Mesh(boxG(9,.08,.06),fm);rl.position.set(0,.8,-hd/2-3.6);gr.add(rl);
        for(var q=-1;q<=1;q+=2){var fb=new THREE.Mesh(boxG(2.4,.3,.5),lam(0x3a2a18));fb.position.set(q*3.2,.15,-hd/2-2.8);gr.add(fb);for(var k=0;k<4;k++){var fl=new THREE.Mesh(sphG(.12,6,5),lam([0xe04a6a,0xe0c02a,0xd0d0ff,0xff8a3a][k]));fl.position.set(q*3.2-.9+k*.6,.4,-hd/2-2.8);gr.add(fl)}}
      }
      if(house>=3&&!gr.userData.villa){
        gr.userData.villa=1;var gm=new THREE.MeshLambertMaterial({color:0xd9b44a,emissive:0x4a3a10});
        [-1,1].forEach(function(sx){var pl=new THREE.Mesh(boxG(.6,2.6,.6),lam(0xcfc8b4));pl.position.set(sx*1.6,1.3,-hd/2-3.6);gr.add(pl);var gb=new THREE.Mesh(sphG(.28,8,6),gm);gb.position.set(sx*1.6,2.9,-hd/2-3.6);gr.add(gb)});
        var tr=new THREE.Mesh(boxG(places.home.w+1,.3,hd+1),gm);tr.position.y=8.1;gr.add(tr);
      }
    }
  }
  function updateNear(){
    var best=null,bd=9;
    for(var k in doors){var d=Math.hypot(doors[k].x-P.x,doors[k].z-P.z);if(d<bd){bd=d;best=k}}
    if(best!==near){near=best;if(opt.onNear)opt.onNear(best,best?places[best].name:'',best?places[best].emoji:'')}
  }
  /* ===== Volný pohyb: virtuální joystick ===== */
  var stick={x:0,y:0};
  function setStick(x,y){stick.x=+x||0;stick.y=+y||0}

  /* ===== Zvuky zbraní ===== */
  var SX=null;
  function sfx(kind,vol){try{
    var AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;if(!SX)SX=new AC();if(SX.state==='suspended')SX.resume();
    var c=SX,t=c.currentTime,len=kind==='shot'?.35:kind==='rifle'?.5:.16,b=c.createBuffer(1,Math.floor(c.sampleRate*len),c.sampleRate),d=b.getChannelData(0);
    for(var i=0;i<d.length;i++){var u=i/d.length;d[i]=(Math.random()*2-1)*Math.pow(1-u,kind==='swing'?1.5:4)}
    var src=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();src.buffer=b;
    f.type=kind==='swing'?'bandpass':'lowpass';f.frequency.value=kind==='swing'?1800:kind==='hit'?400:kind==='rifle'?1400:2200;
    g.gain.value=(vol==null?1:vol)*(kind==='swing'?.18:kind==='hit'?.5:.55);src.connect(f);f.connect(g);g.connect(c.destination);src.start(t);
  }catch(e){}}

  /* ===== Zbraně v ruce (pohled první osoby) ===== */
  var WPN={fist:{dmg:34,rng:2.2,gun:0,cd:.45},knife:{dmg:62,rng:2.4,gun:0,cd:.5},bat:{dmg:52,rng:2.8,gun:0,cd:.7},gun:{dmg:60,rng:60,gun:1,cd:.35},rifle:{dmg:115,rng:95,gun:1,cd:.65}};
  var wpn=null,wpG=new THREE.Group(),wpM={},wpA=0,wpCd=0,flashT=0,FX=[];
  (function(){
    var skin=new THREE.MeshLambertMaterial({color:0xc89a78,emissive:0x2a1a10}),blk=new THREE.MeshLambertMaterial({color:0x1a1a1e,emissive:0x0a0a0c}),
        stl=new THREE.MeshLambertMaterial({color:0xb8bcc4,emissive:0x303238}),wood=new THREE.MeshLambertMaterial({color:0x8a5a2a,emissive:0x24160a});
    function B(g,w,h,d,m,x,y,z,rx,ry,rz){var o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.rotation.set(rx||0,ry||0,rz||0);g.add(o);return o}
    var f=new THREE.Group();B(f,.09,.08,.13,skin,.24,-.27,-.5);B(f,.09,.08,.13,skin,-.24,-.29,-.52);wpM.fist=f;
    var k=new THREE.Group();B(k,.09,.08,.12,skin,.24,-.3,-.52);B(k,.03,.035,.12,blk,.24,-.25,-.56,-.4);B(k,.012,.04,.24,stl,.24,-.19,-.68,-.4);wpM.knife=k;
    var bt=new THREE.Group();B(bt,.09,.08,.12,skin,.26,-.32,-.5);var bc=new THREE.Mesh(new THREE.CylinderGeometry(.04,.022,.85,8),wood);bc.position.set(.3,-.02,-.62);bc.rotation.set(-.5,0,-.35);bt.add(bc);wpM.bat=bt;
    var gn=new THREE.Group();B(gn,.09,.08,.12,skin,.22,-.33,-.5);B(gn,.05,.065,.22,blk,.22,-.25,-.6);B(gn,.04,.1,.05,blk,.22,-.31,-.53,.3);B(gn,.02,.02,.05,stl,.22,-.23,-.72);wpM.gun=gn;
    var rf=new THREE.Group();B(rf,.09,.08,.12,skin,.2,-.34,-.46);B(rf,.06,.08,.62,blk,.2,-.26,-.7);B(rf,.05,.09,.22,wood,.2,-.29,-.33);B(rf,.04,.1,.05,blk,.2,-.33,-.62,.3);
    var br=new THREE.Mesh(new THREE.CylinderGeometry(.014,.014,.34,6),stl);br.rotation.x=Math.PI/2;br.position.set(.2,-.245,-1.15);rf.add(br);B(rf,.03,.04,.12,blk,.2,-.2,-.72);B(rf,.08,.03,.06,skin,.14,-.3,-.95);wpM.rifle=rf;
    for(var q in wpM){wpM[q].visible=false;wpG.add(wpM[q]);wpM[q].traverse(function(o){o.frustumCulled=false;o.renderOrder=30})}
    var fl=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(255,200,90),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));fl.scale.set(.35,.35,1);fl.visible=false;wpG.add(fl);wpM._fl=fl;
  })();
  wpG.visible=false;cam.add(wpG);
  var puffM=new THREE.SpriteMaterial({map:glowTex(170,20,20),transparent:true,depthWrite:false}),sparkM=new THREE.SpriteMaterial({map:glowTex(255,190,90),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
  function puff(x,y,z,m,sz,sc){var sp=new THREE.Sprite(m.clone());sp.position.set(x,y,z);sp.scale.set(sz,sz,1);(sc||scene).add(sp);FX.push({s:sp,l:.45,sz:sz})}
  function setWeapon(w){wpn=WPN[w]?w:null;for(var q in WPN)wpM[q].visible=q===wpn;wpA=0}

  // ===== pohled shora (styl Killzone Liberation) =====
  // TOP: kamera nad hráčem pod úhlem CA, vzdálenost CD, natočení CY (tahem). Hráč je vidět jako postava (PR). V interiérech zůstává 1. osoba.
  var TOP=true,CY=0,CD=MOB?14:16,CA=1.1,CT={x:0,z:-9},PR=null,PRph=0,PRW={},TR=[],ghostM=null,ghostSc=null,ring=null;
  try{var tq=localStorage.getItem('pl_cam');if(tq==='fp')TOP=false}catch(_){}
  function setPlayer(role,fem,seed){
    if(PR&&PR.root.parent)PR.root.parent.remove(PR.root);
    var o=lookFor(ROLES[role]?role:'citizen',!!fem,seed||7);o.briefcase=o.cane=o.bag=false;o.backpack=null;o.camera=false;
    PR=human(o);PR.root.rotation.order='YXZ';scene.add(PR.root);PR.root.traverse(function(m){if(m.isMesh)m.castShadow=true});
    var stl=lam(0x9aa0aa),blk=lam(0x18181c),wd=lam(0x8a5a2a);
    function B(g,w,h,d,m,x,y,z){var b=new THREE.Mesh(boxG(w,h,d),m);b.position.set(x,y,z);g.add(b);return b}
    var k=new THREE.Group();B(k,.03,.1,.03,blk,0,-.02,.02);B(k,.012,.04,.24,stl,0,-.04,.16);PRW.knife=k;
    var bt=new THREE.Group();var bc=new THREE.Mesh(cylG(.045,.025,.85,8),wd);bc.rotation.x=Math.PI/2;bc.position.set(0,-.03,.4);bt.add(bc);PRW.bat=bt;
    var gn=new THREE.Group();B(gn,.05,.26,.07,blk,0,-.13,.02);B(gn,.04,.05,.1,blk,0,-.02,-.04);PRW.gun=gn;
    var rf=new THREE.Group();B(rf,.06,.85,.09,blk,0,-.3,.03);B(rf,.05,.26,.1,wd,0,.2,.02);B(rf,.04,.05,.11,blk,0,-.1,-.06);PRW.rifle=rf;
    for(var q in PRW){PRW[q].visible=false;PR.armR.h.add(PRW[q])}
  }
  function nearestNpc(range){var b=null,bd=1e9;walkers.forEach(function(n){if(!n.alive||!n.present)return;var g=n.rig.root.position,d=Math.hypot(g.x-P.x,g.z-P.z);if(d<range&&d<bd){bd=d;b=n}});return b}
  function losClear(x0,z0,x1,z1){var d=Math.hypot(x1-x0,z1-z0),n=Math.ceil(d/.8);for(var i=1;i<n;i++){var k=i/n;if(blocked(x0+(x1-x0)*k,z0+(z1-z0)*k,0))return false}return true}
  var trM=null;
  function tracer(x0,y0,z0,x1,y1,z1){if(!trM)trM=new THREE.MeshBasicMaterial({color:0xfff0a0,transparent:true,opacity:.9,depthWrite:false});
    var d=Math.hypot(x1-x0,y1-y0,z1-z0);var m=new THREE.Mesh(boxG(.05,.05,1),trM.clone());m.scale.z=d;m.position.set((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);m.lookAt(x1,y1,z1);scene.add(m);TR.push({m:m,l:.09})}
  function prTick(dt,t,spd){
    if(!PR)return;var vis=TOP&&!D&&!IN;PR.root.visible=vis;if(ring)ring.visible=vis;if(!vis)return;
    PR.root.position.set(P.x,0,P.z);var ty=P.yaw+Math.PI,dy=Math.atan2(Math.sin(ty-PR.root.rotation.y),Math.cos(ty-PR.root.rotation.y));PR.root.rotation.y+=dy*Math.min(1,dt*12);
    var a=spd<.3?0:spd>8?1.5:Math.min(1,spd/5.5);PRph+=dt*spd*(spd>8?2.6:4.2);animHuman(PR,PRph,a,t,false,1);
    for(var q in PRW)PRW[q].visible=q===wpn;
    if(wpn&&wpn!=='fist'){var g=WPN[wpn].gun;
      if(g){PR.armR.s.rotation.x=-1.45+wpA*.25;PR.armR.e.rotation.x=-.05;if(wpn==='rifle'){PR.armL.s.rotation.x=-1.25;PR.armL.e.rotation.x=-.5;PR.armL.s.rotation.z=-.35}}
      else{var u=wpA>0?Math.sin((1-wpA)*Math.PI):0;PR.armR.s.rotation.x=-.6-u*1.6;PR.armR.e.rotation.x=-.9+u*.7}
    }else if(wpn==='fist'&&wpA>0){PR.armR.s.rotation.x=-1.5*Math.sin((1-wpA)*Math.PI);PR.armR.e.rotation.x=-.2}
    if(!(wpn==='rifle'))PR.armL.s.rotation.z=0;
    if(ring){ring.position.set(P.x,.06,P.z);ring.rotation.z=t*1.2}
  }
  // ---- zakázky: značka cíle (světelný sloup + kruh na zemi), může sledovat NPC ----
  var MK={g:new THREE.Group(),on:false,x:0,z:0,n:null,c:'#ffd23a',t:0,ic:''};
  (function(){
    var bm=new THREE.MeshBasicMaterial({color:0xffd23a,transparent:true,opacity:.3,depthWrite:false,blending:THREE.AdditiveBlending,fog:false,side:THREE.DoubleSide});
    var bg=new THREE.CylinderGeometry(.9,1.3,46,14,1,true);bg.translate(0,23,0);MK.beam=new THREE.Mesh(bg,bm);
    var rm=new THREE.MeshBasicMaterial({color:0xffd23a,transparent:true,opacity:.85,depthWrite:false,fog:false,side:THREE.DoubleSide});
    var rg=new THREE.RingGeometry(1.7,2.3,36);rg.rotateX(-Math.PI/2);MK.ring=new THREE.Mesh(rg,rm);MK.ring.position.y=.07;
    var ac=document.createElement('canvas');ac.width=ac.height=64;var ag=ac.getContext('2d');ag.fillStyle='#fff';ag.strokeStyle='#000';ag.lineWidth=5;ag.beginPath();ag.moveTo(10,14);ag.lineTo(54,14);ag.lineTo(32,54);ag.closePath();ag.stroke();ag.fill();
    MK.arr=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(ac),color:0xffd23a,fog:false,depthWrite:false}));MK.arr.scale.set(1.7,1.7,1);MK.arr.position.y=3.4;MK.g.add(MK.arr);
    MK.g.add(MK.beam);MK.g.add(MK.ring);MK.g.visible=false;scene.add(MK.g);
  })();
  function setMark(x,z,col,ic){MK.on=true;MK.n=null;MK.x=x;MK.z=z;MK.c=col||'#ffd23a';MK.ic=ic||'';MK.beam.material.color.set(MK.c);MK.ring.material.color.set(MK.c);MK.arr.material.color.set(MK.c);MK.g.visible=true;MK.g.position.set(x,0,z)}
  function markNpc(n,col,ic){var g=n.rig.root.position;setMark(g.x,g.z,col||'#ff3b3b',ic);MK.n=n}
  function clearMark(){MK.on=false;MK.n=null;MK.g.visible=false}
  function markDist(){return MK.on?Math.hypot(MK.x-P.x,MK.z-P.z):-1}
  function mkTick(dt){if(!MK.on)return;MK.t+=dt;
    if(MK.n&&MK.n.present&&MK.n.alive){var g=MK.n.rig.root.position;MK.x=g.x;MK.z=g.z}
    MK.g.position.set(MK.x,0,MK.z);var pu=1+.18*Math.sin(MK.t*5);MK.ring.scale.set(pu,1,pu);MK.arr.position.y=(MK.n?3:3.4)+.45*Math.sin(MK.t*4);MK.beam.material.opacity=(TOP?.22:.3)+.08*Math.sin(MK.t*3);
    MK.g.visible=!IN}
  function randSpot(a,b){var RG=[39,76,109,142,176].filter(function(r){return r>=a-6&&r<=b+6});if(!RG.length)RG=[76];
    for(var i=0;i<80;i++){var r=RG[Math.floor(Math.random()*RG.length)]+(Math.random()-.5)*9,an=Math.random()*6.283,x=Math.cos(an)*r,z=Math.sin(an)*r;
      if(freeAt(x,z)&&Math.hypot(x,z-92)>28&&Math.hypot(x-P.x,z-P.z)>=a*.5)return [x,z]}
    return [0,36]}
  function trTick(dt){for(var i=TR.length-1;i>=0;i--){var r=TR[i];r.l-=dt;r.m.material.opacity=Math.max(0,r.l/.09);if(r.l<=0){scene.remove(r.m);r.m.material.dispose();TR.splice(i,1)}}}
  // obrys hráče za zdí: druhý průchod jen tam, kde je postava zakrytá (GreaterDepth)
  // je hráč schovaný za budovou? (vzorky mezi hráčem a kamerou proti velkým kolizním boxům; výška domu ~9 m)
  var occT=0,occ=false;
  function occluded(){var dx=cam.position.x-P.x,dz=cam.position.z-P.z,dl=Math.hypot(dx,dz)||1;dx/=dl;dz/=dl;var tn=Math.tan(CA);
    for(var d=.8;d<9;d+=.7){if(1.2+d*tn>9.5)break;var x=P.x+dx*d,z=P.z+dz*d;for(var i=0;i<colliders.length;i++){var c=colliders[i];if(c.off||c.hw<1.6||c.hd<1.6)continue;var lx=x-c.x,lz=z-c.z,rx=lx*c.c+lz*c.s,rz=-lx*c.s+lz*c.c;if(Math.abs(rx)<c.hw-.4&&Math.abs(rz)<c.hd-.4)return true}}return false}
  function ghostPass(){
    if(!PR||!PR.root.visible)return;if(--occT<=0){occT=6;occ=occluded()}if(!occ)return;
    if(!ghostSc){ghostSc=new THREE.Scene();ghostM=new THREE.MeshBasicMaterial({color:0x6fd6ff,transparent:true,opacity:.6,depthWrite:false,depthTest:false})}
    var par=PR.root.parent;ghostSc.add(PR.root);ghostSc.overrideMaterial=ghostM;var au=renderer.autoClear,sa=renderer.shadowMap.autoUpdate,sn=renderer.shadowMap.needsUpdate;renderer.autoClear=false;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=false;
    renderer.render(ghostSc,cam);renderer.autoClear=au;renderer.shadowMap.autoUpdate=sa;renderer.shadowMap.needsUpdate=sn;(par||scene).add(PR.root);
  }
  (function(){var c=mk(128,128),g=c.getContext('2d');g.strokeStyle='rgba(120,255,170,.95)';g.lineWidth=9;g.beginPath();g.arc(64,64,50,0,Math.PI*1.6);g.stroke();g.fillStyle='rgba(120,255,170,.95)';g.beginPath();g.moveTo(64,2);g.lineTo(52,22);g.lineTo(76,22);g.fill();
    var tx=new THREE.CanvasTexture(c);ring=new THREE.Mesh(new THREE.PlaneGeometry(1.5,1.5),new THREE.MeshBasicMaterial({map:tx,transparent:true,depthWrite:false,depthTest:false}));ring.rotation.x=-Math.PI/2;ring.renderOrder=40;ring.visible=false;scene.add(ring)})();
  // „řez“ jako v Killzone: blízká ořezová rovina odstřihne střechy a zdi mezi kamerou a hráčem
  function setNear(v){if(Math.abs(cam.near-v)>.05){cam.near=v;cam.updateProjectionMatrix()}}
  function setView(top){TOP=!!top;try{localStorage.setItem('pl_cam',TOP?'top':'fp')}catch(_){}if(TOP){CY=P.yaw}cam.rotation.z=0}
  function fwdNpc(range,cone){
    var fx=-Math.sin(P.yaw),fz=-Math.cos(P.yaw),best=null,bs=1e9;
    walkers.forEach(function(n){if(!n.alive||!n.present)return;var g=n.rig.root.position,dx=g.x-P.x,dz=g.z-P.z,d=Math.hypot(dx,dz);if(d>range||d<.01)return;
      var a=Math.acos(clamp((dx*fx+dz*fz)/d,-1,1));if(a>cone)return;var sc=d+a*12;if(sc<bs){bs=sc;best=n}});
    return best;
  }
  function attack(){
    if(!wpn||wpCd>0||D)return null;var w=WPN[wpn];wpCd=w.cd;wpA=1;
    sfx(w.gun?(wpn==='rifle'?'rifle':'shot'):'swing');if(w.gun)flashT=.07;
    if(IN)return {inside:true,gun:!!w.gun};
    var tgt=null,blockedBy=false,hp=null;
    if(TOP){
      // shora: automatické míření na nejbližší cíl před hráčem (jinak kolem), střelba jen při volném výhledu
      var rg=w.gun?26:w.rng+.9;tgt=fwdNpc(rg,1.0)||nearestNpc(w.gun?14:rg);
      if(tgt){var tp=tgt.rig.root.position;P.yaw=Math.atan2(-(tp.x-P.x),-(tp.z-P.z));if(PR)PR.root.rotation.y=P.yaw+Math.PI;if(w.gun&&!losClear(P.x,P.z,tp.x,tp.z)){blockedBy=true;tgt=null}}
      if(w.gun){var fx=-Math.sin(P.yaw),fz=-Math.cos(P.yaw),mx=P.x+fx*.7,mz=P.z+fz*.7,ex,ez;
        if(tgt){ex=tgt.rig.root.position.x;ez=tgt.rig.root.position.z}else{var L=rg;for(var st=1;st<=rg;st++){if(blocked(P.x+fx*st,P.z+fz*st,0)){L=st;break}}ex=P.x+fx*L;ez=P.z+fz*L;hp={x:ex,y:1.2,z:ez}}
        tracer(mx,1.4,mz,ex,1.2,ez);puff(mx,1.4,mz,sparkM,.5)}
    }else{
    ray.setFromCamera(ndc.set(0,0),cam);ray.far=w.rng;
    var hs=ray.intersectObjects(hitN.concat(hitM,hit),false);ray.far=Infinity;
    for(var i=0;i<hs.length;i++){var u=hs[i].object.userData;if(u.npc){if(!u.npc.alive||!u.npc.present)continue;tgt=u.npc;hp=hs[i].point;break}blockedBy=true;hp=hs[i].point;break}
    if(!tgt&&!blockedBy)tgt=fwdNpc(w.gun?28:w.rng+.5,w.gun?.12:.7);
    }
    if(w.gun){scare(P.x,P.z,34,9);if(opt.onEvent)opt.onEvent('shot',null);if(!tgt&&hp)puff(hp.x,hp.y,hp.z,sparkM,.3)}
    if(!tgt)return {miss:true,gun:!!w.gun};
    var g=tgt.rig.root.position,dmg=w.dmg*(.85+rnd()*.3);tgt.hp-=dmg;puff(g.x,1.3,g.z,puffM,.55);bleed(g.x,1.2,g.z,w.gun?16:wpn==='fist'?5:11,w.gun?1.3:.8);if(!w.gun)sfx('hit',.8);
    if(tgt.hp<=0){killNpc(tgt);if(opt.onAttack)opt.onAttack(tgt,'kill',wpn)}
    else{
      tgt.talking=false;
      if(tgt.role==='cop'||tgt.md==='aggr'||(tgt.role==='thug'&&rnd()<.6)||(tgt.md==='angry'&&rnd()<.3)){setMood(tgt,'aggr');tgt.mode='fight';tgt.mt=15}
      else{setMood(tgt,'fear');fleeNpc(tgt,9)}
      if(!w.gun)scare(P.x,P.z,9,5,tgt);
      if(opt.onAttack)opt.onAttack(tgt,'hurt',wpn);
    }
    return {n:tgt,gun:!!w.gun};
  }
  function wpnTick(dt){
    wpCd=Math.max(0,wpCd-dt);wpA=Math.max(0,wpA-dt*(wpn&&WPN[wpn].gun?6:3.2));
    wpG.visible=!!wpn&&!D&&(!TOP||!!IN);trTick(dt);
    if(wpn){var w=WPN[wpn],sw=Math.sin(P.bob*.5)*.012,bo=Math.abs(Math.sin(P.bob))*.012;
      if(w.gun){wpG.position.set(sw-.1,.06-bo+wpA*.02,wpA*.07);wpG.rotation.set(wpA*.25,0,0)}
      else if(wpn==='fist'||wpn==='knife'){var u=Math.sin(Math.min(1,1-wpA)*Math.PI)*(wpA>0?1:0);wpG.position.set(sw-u*.08-.04,.05-bo+u*.05,-u*.28);wpG.rotation.set(0,0,0)}
      else{var u2=wpA>0?Math.sin((1-wpA)*Math.PI):0;wpG.position.set(sw-.08,.04-bo,0);wpG.rotation.set(-u2*.9,u2*.6,u2*.5)}
    }
    var fl=wpM._fl;flashT=Math.max(0,flashT-dt);fl.visible=flashT>0;if(fl.visible)fl.position.set(wpn==='rifle'?.2:.22,wpn==='rifle'?-.24:-.23,wpn==='rifle'?-1.38:-.8);
    for(var i=FX.length-1;i>=0;i--){var f=FX[i];f.l-=dt;var k=Math.max(0,f.l/.45);f.s.material.opacity=k;f.s.scale.setScalar(f.sz*(1.6-k*.6));if(f.l<=0){if(f.s.parent)f.s.parent.remove(f.s);f.s.material.dispose();FX.splice(i,1)}}
  }

  /* ===== Hledanost: posily policie ===== */
  var copT=0,extraCops=0;
  function starLv(){return wantedN>=85?5:wantedN>=65?4:wantedN>=45?3:wantedN>=25?2:wantedN>=10?1:0}
  function copsTick(dt){
    copT-=dt;if(starLv()<3||copT>0||extraCops>=(MOB?3:5)||D)return;copT=7;
    for(var t=0;t<12;t++){var a=rnd()*Math.PI*2,r=30+rnd()*15,x=P.x+Math.sin(a)*r,z=P.z-Math.cos(a)*r;
      if(Math.hypot(x,z)>LIMIT-3||blocked(x,z,.8))continue;
      var n=makeNpc(walkers.length,'cop');n.rig.root.position.set(x,0,z);n.t.x=x;n.t.z=z;setMood(n,'angry');n.md0='angry';n.mode='chase';extraCops++;
      if(MOB)n.rig.root.traverse(function(o){if(o.isMesh)o.castShadow=false});
      if(opt.onEvent)opt.onEvent('backup',n);break}
  }

  /* ===== Interiéry budov ===== */
  var IN=null,INC={},cityCols=null;
  var INDEF={home:1,shop:1,work:1,gym:1,street:1,mall:1,dark:1,base:1,bank:1};
  function inTex(kind){
    var c=mk(256,256),g=c.getContext('2d'),i;
    if(kind==='wood'){for(i=0;i<8;i++){g.fillStyle='hsl('+(25+rnd()*8)+','+(35+rnd()*15)+'%,'+(26+rnd()*10)+'%)';g.fillRect(0,i*32,256,32);g.fillStyle='rgba(0,0,0,.35)';g.fillRect(0,i*32,256,2);g.fillRect((i*97)%256,i*32,2,32)}
      for(i=0;i<300;i++){g.fillStyle='rgba(0,0,0,.06)';g.fillRect(rnd()*256,rnd()*256,20+rnd()*40,1)}}
    else if(kind==='tile'||kind==='marble'){var a=kind==='tile'?['#d8d8d2','#c4c6c2']:['#e8e4dc','#d6d0c4'];for(i=0;i<4;i++)for(var j=0;j<4;j++){g.fillStyle=a[(i+j)%2];g.fillRect(i*64,j*64,64,64)}
      g.strokeStyle='rgba(60,60,60,.35)';g.lineWidth=2;for(i=0;i<=4;i++){g.beginPath();g.moveTo(i*64,0);g.lineTo(i*64,256);g.moveTo(0,i*64);g.lineTo(256,i*64);g.stroke()}
      if(kind==='marble'){g.strokeStyle='rgba(120,110,100,.25)';for(i=0;i<14;i++){g.beginPath();g.moveTo(rnd()*256,rnd()*256);for(var k=0;k<4;k++)g.lineTo(rnd()*256,rnd()*256);g.stroke()}}}
    else if(kind==='carpet'){g.fillStyle='#3a3f52';g.fillRect(0,0,256,256);for(i=0;i<4000;i++){g.fillStyle='rgba(255,255,255,'+(rnd()*.06)+')';g.fillRect(rnd()*256,rnd()*256,2,2)}}
    else if(kind==='rubber'){g.fillStyle='#1e2024';g.fillRect(0,0,256,256);g.strokeStyle='#2c2f35';g.lineWidth=3;for(i=0;i<=4;i++){g.beginPath();g.moveTo(i*64,0);g.lineTo(i*64,256);g.moveTo(0,i*64);g.lineTo(256,i*64);g.stroke()}}
    else if(kind==='graffiti'){g.fillStyle='#55504a';g.fillRect(0,0,256,256);var cs=['#e0402a','#2ad0e0','#e0d02a','#a02ae0','#2ae06a'];for(i=0;i<9;i++){g.strokeStyle=cs[i%5];g.lineWidth=5+rnd()*8;g.beginPath();g.moveTo(rnd()*256,60+rnd()*140);for(var k2=0;k2<5;k2++)g.quadraticCurveTo(rnd()*256,rnd()*256,rnd()*256,60+rnd()*140);g.stroke()}
      g.font='900 54px sans-serif';g.fillStyle='#f2ead8';g.strokeStyle='#111';g.lineWidth=4;g.strokeText('GANG',40,150);g.fillText('GANG',40,150)}
    else{g.fillStyle='#6a6a6e';g.fillRect(0,0,256,256);for(i=0;i<3000;i++){g.fillStyle='rgba('+(rnd()<.5?0:255)+','+(rnd()<.5?0:255)+','+(rnd()<.5?0:255)+','+(rnd()*.05)+')';g.fillRect(rnd()*256,rnd()*256,3,3)}}
    var t=tex(c,true);return t;
  }
  function textSign(txt,col,bg){var c=mk(512,128),g=c.getContext('2d');g.fillStyle=bg||'#10131f';g.fillRect(0,0,512,128);g.strokeStyle=col;g.lineWidth=6;g.strokeRect(6,6,500,116);g.fillStyle=col;g.font='800 58px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(txt,256,68);return tex(c)}
  function buildInterior(key){
    var sc=new THREE.Scene(),cols=[],hitI=[],spots=[],I={sc:sc,cols:cols,hit:hitI,spots:spots,key:key,staff:[],t0:0};
    sc.background=new THREE.Color(0x050608);
    var DEF={home:[12,10,3.1,'wood','#cdb99a',0xffd9a0],shop:[14,12,3.4,'tile','#e6e8e4',0xf4f8ff],work:[16,12,3.3,'carpet','#c8ccd4',0xeef4ff],gym:[16,12,4,'rubber','#8a8e96',0xffffff],
      street:[14,11,3.2,'wood','#2a2236',0xff7ad8],mall:[22,16,5.5,'marble','#e8e0d0',0xfff4e0],dark:[14,11,3.4,'conc','#4a4440',0xff5a3a],base:[15,12,3.6,'conc','#5a524a',0xffb060],bank:[18,14,5,'marble','#d8d2c0',0xfff0d0]}[key];
    var W=DEF[0],Dp=DEF[1],H=DEF[2];I.W=W;I.D=Dp;
    function M(c,e){return new THREE.MeshLambertMaterial(e?{color:c,emissive:e}:{color:c})}
    function B(w,h,d,m,x,y,z,ry,col){var o=new THREE.Mesh(boxG(w,h,d),m);o.position.set(x,y,z);if(ry)o.rotation.y=ry;sc.add(o);if(col)cols.push({x:x,z:z,hw:(ry?d:w)/2,hd:(ry?w:d)/2,c:1,s:0,off:false});return o}
    function C(rt,rb,h,m,x,y,z,seg){var o=new THREE.Mesh(cylG(rt,rb,h,seg||10),m);o.position.set(x,y,z);sc.add(o);return o}
    // místnost
    var ft=inTex(DEF[3]);ft.repeat.set(W/3,Dp/3);var fl=new THREE.Mesh(new THREE.PlaneGeometry(W,Dp),new THREE.MeshLambertMaterial({map:ft}));fl.rotation.x=-Math.PI/2;sc.add(fl);fl.userData.floor=1;hitI.push(fl);
    var ce=new THREE.Mesh(new THREE.PlaneGeometry(W,Dp),M(0xe8e6e0));ce.rotation.x=Math.PI/2;ce.position.y=H;sc.add(ce);
    var wm=M(new THREE.Color(DEF[4]).getHex()),bm=M(0x2a2420);
    B(W,H,.2,wm,0,H/2,-Dp/2-.1,0,1);B(W,H,.2,wm,0,H/2,Dp/2+.1,0,1);B(.2,H,Dp,wm,-W/2-.1,H/2,0,0,1);B(.2,H,Dp,wm,W/2+.1,H/2,0,0,1);
    B(W,.14,.04,bm,0,.07,-Dp/2+.02);B(W,.14,.04,bm,0,.07,Dp/2-.02);B(.04,.14,Dp,bm,-W/2+.02,.07,0);B(.04,.14,Dp,bm,W/2-.02,.07,0);
    // dveře ven
    B(1.5,2.4,.08,M(0x3a2818),0,1.2,Dp/2-.05);B(1.2,.5,.09,M(0x9ab8d8,0x304a60),0,1.75,Dp/2-.06);B(.08,.08,.1,M(0xd8b048,0x4a3a10),.5,1.1,Dp/2-.12);
    var ex=new THREE.Mesh(new THREE.PlaneGeometry(1.6,.45),new THREE.MeshBasicMaterial({map:textSign('VÝCHOD','#4aff8a'),transparent:true}));ex.position.set(0,2.65,Dp/2-.1);ex.rotation.y=Math.PI;sc.add(ex);
    // světla
    sc.add(new THREE.HemisphereLight(0xffffff,0x3a3430,.75));
    var nl=MOB?2:3;for(var li=0;li<nl;li++){var pl=new THREE.PointLight(DEF[5],key==='dark'||key==='street'?1.1:.9,Math.max(W,Dp)*1.1,1.6);pl.position.set((li-(nl-1)/2)*W/nl,H-.4,0);sc.add(pl);
      B(1.4,.06,.5,new THREE.MeshBasicMaterial({color:DEF[5]}),pl.position.x,H-.03,0)}
    function spot(id,label,x,z){var r=new THREE.Mesh(new THREE.RingGeometry(.45,.62,28),new THREE.MeshBasicMaterial({color:id==='exit'?0x4aff8a:0xfbb52b,transparent:true,opacity:.8,depthWrite:false}));r.rotation.x=-Math.PI/2;r.position.set(x,.03,z);sc.add(r);
      var sp={id:id,label:label,x:x,z:z,r:r};r.userData.spot=sp;hitI.push(r);spots.push(sp);return sp}
    function staff(role,fem,x,z,name,label,ry){var rig=human(lookFor(role,fem,77+I.staff.length));rig.root.rotation.order='YXZ';rig.root.position.set(x,0,z);rig.root.rotation.y=ry||0;sc.add(rig.root);
      var lb=labelSprite(name,label);lb.position.set(0,2.12*rig.s,0);lb.material.opacity=.95;lb.visible=true;rig.root.add(lb);
      var st={name:name,label:label,role:role,fem:fem,seed:name,rig:rig,alive:true,present:true,staff:true,key:key,rapport:0,wallet:0,md:'calm',ph:rnd()*6};
      var hb=new THREE.Mesh(cylG(.5,.5,1.9,8),new THREE.MeshBasicMaterial({visible:false}));hb.position.y=.95;hb.userData.staffN=st;rig.root.add(hb);hitI.push(hb);I.staff.push(st);return st}
    spot('exit','🚪 Odejít ven',0,Dp/2-1.1);
    var wood=M(0x6a4428),dark=M(0x22242a),white=M(0xf0f0ec),metal=M(0x9aa0a8),red=M(0x8a2a2a);
    function shelfRow(x,z,len,rot){B(len,1.9,.5,M(0x7a7e86),x,.95,z,rot,1);for(var i=0;i<(MOB?10:18);i++){var t=(i/((MOB?10:18)-1)-.5)*len*.9,lv=.45+(i%3)*.6;var px=rot?x:x+t,pz=rot?z+t:z;
      B(.28,.3,.3,M([0xd04a3a,0x3a8ad0,0xe0c03a,0x4ab06a,0xe08a3a,0xa04ad0][i%6]),px+(rot?(i%2?.12:-.12):0),lv+.2,pz+(rot?0:(i%2?.12:-.12)))}}
    if(key==='home'){
      B(2.2,.45,3.2,wood,-W/2+1.4,.22,-Dp/2+2,0,1);B(2,.2,3,white,-W/2+1.4,.55,-Dp/2+2);B(2,.22,1.9,M(0x3a5a8a),-W/2+1.4,.62,-Dp/2+2.5);B(1.4,.15,.5,white,-W/2+1.4,.72,-Dp/2+.75);B(2.2,1.1,.1,wood,-W/2+1.4,.75,-Dp/2+.45);
      B(2.6,.45,1,M(0x5a3a5a),W/2-2,.3,1.5,0,1);B(2.6,.6,.25,M(0x5a3a5a),W/2-2,.7,1.95);B(1.4,.04,2.2,M(0x7a2a2a),W/2-2.2,.02,-.2);
      B(1.6,.08,1,wood,1.2,.75,-1.2,0,1);[[.6,-1.9],[1.8,-1.9],[.6,-.5],[1.8,-.5]].forEach(function(q){B(.45,.45,.45,wood,q[0],.25,q[1])});
      B(1.8,.5,.4,dark,-W/2+.4,.25,2,Math.PI/2,1);B(1.6,.9,.06,new THREE.MeshBasicMaterial({color:0x223a6a}),-W/2+.3,1.15,2,Math.PI/2);
      B(3.2,.9,.6,white,W/2-2.2,.45,-Dp/2+.4,0,1);B(.8,1.8,.7,M(0xdadad6),W/2-.5,.9,-Dp/2+.45,0,1);
      B(1.6,1,.05,M(0x9ac0e8,0x3a5a80),-1.5,1.6,-Dp/2+.03);B(1.6,1,.05,M(0x9ac0e8,0x3a5a80),W/2-.03,1.6,-1.5,Math.PI/2);
      C(.25,.3,.4,M(0x7a4a2a),W/2-.5,.2,Dp/2-.6);var pl2=new THREE.Mesh(sphG(.45,8,6),M(0x2a6a3a));pl2.position.set(W/2-.5,.75,Dp/2-.6);sc.add(pl2);
      spot('bed','🛏️ Spát a odpočinout',-W/2+3,-Dp/2+2.4);spot('menu','🏠 Domácnost',1.2,.4);
    }else if(key==='shop'){
      shelfRow(-3,-1,6,0);shelfRow(-3,1.8,6,0);shelfRow(2.4,-1,4,0);
      for(var fi=0;fi<4;fi++){B(1.2,2.1,.7,M(0xdde4ea),-W/2+1.2+fi*1.4,1.05,-Dp/2+.4,0,1);B(1.05,1.5,.02,M(0xa8e0ff,0x4a7a9a),-W/2+1.2+fi*1.4,1.15,-Dp/2+.76)}
      B(2.6,1,.8,M(0x3a6a4a),W/2-2.2,.5,Dp/2-3,0,1);B(.4,.25,.35,dark,W/2-2.8,1.12,Dp/2-3);
      var sn=new THREE.Mesh(new THREE.PlaneGeometry(3,.75),new THREE.MeshBasicMaterial({map:textSign('🛒 POTRAVINY','#fbb52b')}));sn.position.set(0,H-.6,-Dp/2+.02);sc.add(sn);
      staff('trader',rnd()<.5,W/2-2.2,Dp/2-4,'Prodavač','Obchod',0);spot('menu','🛒 Nakoupit',W/2-2.2,Dp/2-1.9);
    }else if(key==='work'){
      for(var r2=0;r2<2;r2++)for(var c2=0;c2<3;c2++){var dx=-4.5+c2*3.6,dz=-2.5+r2*3.2;B(1.8,.08,.9,M(0xd8d2c4),dx,.76,dz,0,1);B(.06,.74,.8,dark,dx-.85,.37,dz);B(.06,.74,.8,dark,dx+.85,.37,dz);
        B(.7,.45,.05,dark,dx,1.06,dz-.25);B(.62,.37,.02,new THREE.MeshBasicMaterial({color:[0x2a6ad0,0x2ad08a,0xd06a2a][c2]}),dx,1.06,dz-.22);B(.5,.5,.5,M(0x2a2a30),dx,.3,dz+.75)}
      B(.2,3.3,5,M(0xa8c8e0,0x203040),W/2-4,1.65,-Dp/2+2.5,0,1);B(2,.08,1,wood,W/2-2,.76,-Dp/2+2,0,1);
      C(.18,.2,1.2,M(0x9ac8e8),-W/2+.6,.6,Dp/2-1.5);var pl3=new THREE.Mesh(sphG(.5,8,6),M(0x2a6a3a));pl3.position.set(-W/2+.6,.6,-Dp/2+.6);sc.add(pl3);
      staff('biz',rnd()<.4,W/2-2,-Dp/2+1.2,'Šéf','Práce',0);spot('menu','💼 Pracovat',W/2-2,-Dp/2+3.4);
    }else if(key==='gym'){
      B(W-1,2.2,.05,M(0xc8d4dc,0x404850),0,1.5,-Dp/2+.05);
      for(var gi=0;gi<3;gi++){var gx=-5+gi*4;B(.5,.45,1.6,dark,gx,.3,-1,0,1);var bar=new THREE.Mesh(cylG(.025,.025,2,6),metal);bar.rotation.z=Math.PI/2;bar.position.set(gx,1.1,-1.6);sc.add(bar);
        [-1,1].forEach(function(sd){var pl4=new THREE.Mesh(cylG(.25,.25,.08,14),dark);pl4.rotation.z=Math.PI/2;pl4.position.set(gx+sd*.85,1.1,-1.6);sc.add(pl4)});B(.06,1.2,.06,metal,gx-.6,.6,-1.6);B(.06,1.2,.06,metal,gx+.6,.6,-1.6)}
      B(3.5,.9,.6,metal,W/2-2.2,.45,2,0,1);for(var di=0;di<7;di++)B(.32,.12,.12,dark,W/2-3.6+di*.45,.96,2);
      B(2,.4,.8,dark,-W/2+1.6,.2,2.6,0,1);B(2,1.2,.1,dark,-W/2+1.6,.8,3);
      var bag=C(.3,.3,1.2,red,0,1.6,2.8);B(.04,1,.04,metal,0,2.7+.3,2.8);
      staff('thug',false,W/2-2,Dp/2-2.4,'Trenér','Posilovna',Math.PI);spot('menu','🏋️ Trénovat',W/2-3,Dp/2-1.6);
    }else if(key==='street'){
      B(5,1.1,.7,wood,-1,.55,-Dp/2+2.2,0,1);B(5.2,.06,.9,M(0x4a2a1a),-1,1.12,-Dp/2+2.2);B(5,2,.3,dark,-1,1.8,-Dp/2+.2);
      for(var bo=0;bo<10;bo++){C(.05,.05,.32,M([0x3a8a3a,0x8a3a2a,0xd0c0a0,0x2a4a8a][bo%4],0x101010),-3.2+bo*.48,1.55+(bo%2)*.45,-Dp/2+.25,6)}
      for(var st2=0;st2<5;st2++)C(.22,.22,.75,red,-3+st2*1,.38,-Dp/2+3.1);
      B(2.6,.8,1.5,M(0x1a6a3a),2.8,.4,1.6,0,1);B(2.8,.1,1.7,wood,2.8,.82,1.6);
      B(.1,.06,W-2,new THREE.MeshBasicMaterial({color:0xff4ad8}),-W/2+.05,H-.3,0,Math.PI/2);B(W-1,.06,.1,new THREE.MeshBasicMaterial({color:0x4affe0}),0,H-.3,-Dp/2+.06);
      B(2.2,.5,.9,red,-W/2+1.3,.3,2.5,0,1);B(2.2,.5,.9,red,-W/2+1.3,.3,.7,0,1);B(1.2,.06,.8,wood,-W/2+1.3,.75,1.6);
      staff('thug',rnd()<.3,-1,-Dp/2+1.2,'Barman','Podsvětí',0);spot('menu','🕶️ Mluvit s podsvětím',-1,-Dp/2+3.6);
    }else if(key==='mall'){
      [[-W/2+.06,Math.PI/2],[W/2-.06,-Math.PI/2]].forEach(function(q,qi){for(var sf=0;sf<3;sf++){var sz=-4.5+sf*4.5;B(3.6,2.6,.06,M([0xe0a0c0,0xa0c8e8,0xe8d080,0xa0e0b0,0xe0b090,0xc0a0e8][qi*3+sf],0x2a2a30),q[0],1.5,sz,q[1]);
        var sg=new THREE.Mesh(new THREE.PlaneGeometry(3,.6),new THREE.MeshBasicMaterial({map:textSign(['MÓDA','BOTY','ELEKTRO','KAVÁRNA','HRAČKY','PARFÉMY'][qi*3+sf],'#fbb52b')}));sg.position.set(q[0]+(qi?-.05:.05),3.3,sz);sg.rotation.y=q[1];sc.add(sg)}});
      C(1.6,1.8,.6,M(0xbab4a8),0,.3,-1,20);var wt=new THREE.Mesh(cylG(1.45,1.45,.05,20),new THREE.MeshLambertMaterial({color:0x3a7ab0,emissive:0x0a2a4a}));wt.position.set(0,.58,-1);sc.add(wt);cols.push({x:0,z:-1,hw:1.8,hd:1.8,c:1,s:0,off:false});
      [[-4,3],[4,3],[-4,-4],[4,-4]].forEach(function(q){B(1.8,.45,.5,wood,q[0],.25,q[1],0,1)});
      B(4,.15,2,metal,0,2.6,-Dp/2+2.5);B(3,1,.9,M(0xe8e0d0),0,.5,Dp/2-3.4,0,1);
      staff('trader',true,0,Dp/2-4.2,'Informace','Nákupní čtvrť',0);spot('menu','🏬 Nakupovat',0,Dp/2-2.2);
    }else if(key==='dark'){
      for(var cr=0;cr<9;cr++){var cx=-W/2+1+(cr%3)*1.1,cz=-Dp/2+1+Math.floor(cr/3)*1.1;B(1,1,1,M(0x6a5030),cx,.5,cz,0,1);if(cr%2)B(.9,.9,.9,M(0x5a4428),cx,1.45,cz)}
      [[1,-2],[3.5,-2],[1,1.2]].forEach(function(q){B(2,.08,1,wood,q[0],.8,q[1],0,1);for(var it=0;it<4;it++)B(.25,.2,.25,M([0x2a2a2a,0x8a8a2a,0x2a6a8a,0x8a2a2a][it]),q[0]-.7+it*.45,.95,q[1])});
      for(var hb2=0;hb2<3;hb2++){var bl=new THREE.Mesh(sphG(.12,8,6),new THREE.MeshBasicMaterial({color:0xff6a3a}));bl.position.set(-3+hb2*3,H-.9,0);sc.add(bl);B(.01,.8,.01,dark,-3+hb2*3,H-.45,0)}
      B(2,1.6,.4,M(0x3a3a40),W/2-1.4,.8,Dp/2-3,0,1);
      staff('dealer',false,3,-3.2,'Překupník','Černý trh',0);spot('menu','🌑 Obchodovat',3,-.9);
    }else if(key==='base'){
      var gt=inTex("graffiti");var gw=new THREE.Mesh(new THREE.PlaneGeometry(W-1,H-.6),new THREE.MeshLambertMaterial({map:gt}));gw.position.set(0,H/2,-Dp/2+.02);sc.add(gw);
      B(2.6,.45,1,M(0x4a3a2a),-3,.3,-2.5,0,1);B(2.6,.6,.25,M(0x4a3a2a),-3,.7,-3);B(2.6,.45,1,M(0x3a4a3a),-3,.3,1,0,1);
      B(1.8,.08,.9,wood,-3,.5,-.8);
      [[4,-3.5],[5,-3.5],[4.5,-2.6]].forEach(function(q){B(.9,.9,.9,M(0x5a4a2a),q[0],.45,q[1],0,1)});
      var brl=C(.35,.35,.9,M(0x6a4a2a),3,.45,2);cols.push({x:3,z:2,hw:.4,hd:.4,c:1,s:0,off:false});var fire=new THREE.Mesh(sphG(.3,8,6),new THREE.MeshBasicMaterial({color:0xffa040}));fire.position.set(3,1,2);sc.add(fire);I.fire=fire;
      var fpl=new THREE.PointLight(0xff8a30,1.2,9,1.6);fpl.position.set(3,1.4,2);sc.add(fpl);I.fpl=fpl;
      B(2.2,.08,.8,wood,W/2-1.6,.8,-1,0,1);B(.9,.05,.12,dark,W/2-1.9,.88,-1.1);B(.5,.07,.1,dark,W/2-1.2,.88,-.85);
      staff('thug',false,W/2-1.6,-2.4,'Strážný','Základna gangu',0);spot('menu','🏚️ Základna',W/2-1.6,.4);
    }else if(key==='bank'){
      for(var co=0;co<4;co++){C(.35,.35,H,M(0xe8e2d4),-6+co*4,H/2,-1,14);cols.push({x:-6+co*4,z:-1,hw:.36,hd:.36,c:1,s:0,off:false})}
      B(W-4,1.1,.8,M(0x6a4a2a),0,.55,-Dp/2+3.6,0,1);B(W-4,1,.04,new THREE.MeshBasicMaterial({color:0xc8e0f0,transparent:true,opacity:.18,depthWrite:false}),0,1.6,-Dp/2+3.4);
      var vd=new THREE.Mesh(cylG(1.3,1.3,.3,24),metal);vd.rotation.x=Math.PI/2;vd.position.set(0,1.6,-Dp/2+.2);sc.add(vd);var vh=new THREE.Mesh(new THREE.TorusGeometry(.5,.06,8,20),M(0xd8b048,0x4a3a10));vh.position.set(0,1.6,-Dp/2+.38);sc.add(vh);
      [[-4,3.5],[-2.6,3.5],[2.6,3.5],[4,3.5]].forEach(function(q){B(.6,.5,.6,M(0x2a3a5a),q[0],.25,q[1])});
      var bs2=new THREE.Mesh(new THREE.PlaneGeometry(4,.8),new THREE.MeshBasicMaterial({map:textSign('🏦 BANKA','#d8b048')}));bs2.position.set(0,H-.8,-Dp/2+.03);sc.add(bs2);
      staff('biz',true,-2.5,-Dp/2+2.5,'Úřednice','Přepážka',0);staff('biz',false,2.5,-Dp/2+2.5,'Úředník','Přepážka',0);staff('cop',false,W/2-1.5,Dp/2-2.5,'Ochranka','Banka',-Math.PI/2);
      spot('menu','🏦 Přepážka',-2.5,-Dp/2+5.2);
    }
    return I;
  }
  function hasInterior(k){return !!INDEF[k]}
  function enterInterior(key){
    if(!INDEF[key])return false;if(D)exitCar();
    if(!INC[key])INC[key]=buildInterior(key);
    if(IN)colliders=cityCols;
    IN=INC[key];IN.near=null;cityCols=colliders;colliders=IN.cols;IN.sc.add(cam);
    P.x=0;P.z=IN.D/2-1.9;P.yaw=0;P.pitch=0;P.tx=P.tz=null;P.pending=null;P.pn=P.pcar=null;P.wp=null;P.vx=P.vz=0;
    walkers.forEach(function(n){n.talking=false});
    if(near!==null){near=null;if(opt.onNear)opt.onNear(null,'','')}
    return true;
  }
  function exitInterior(){
    if(!IN)return;var key=IN.key;colliders=cityCols;scene.add(cam);IN=null;
    if(opt.onSpot)opt.onSpot(null);
    var d=spawns[key];if(d){P.x=d.x;P.z=d.z;P.yaw=Math.atan2(-(places[key].pos.x-d.x),-(places[key].pos.z-d.z))+Math.PI}
    P.tx=P.tz=null;P.pending=null;P.pn=P.pcar=null;P.wp=null;P.vx=P.vz=0;P.pitch=0;
  }
  function inTick(dt,t){
    var ts=t/1000,best=null,bd=1.5;
    IN.spots.forEach(function(s){s.r.material.opacity=.55+Math.sin(ts*3)*.25;var d=Math.hypot(s.x-P.x,s.z-P.z);if(d<bd){bd=d;best=s}});
    if(best!==IN.near){IN.near=best;if(opt.onSpot)opt.onSpot(best)}
    IN.staff.forEach(function(st){var g=st.rig.root,dd=Math.hypot(P.x-g.position.x,P.z-g.position.z);
      if(dd<6){var fy=Math.atan2(P.x-g.position.x,P.z-g.position.z),df=fy-g.rotation.y;df=Math.atan2(Math.sin(df),Math.cos(df));g.rotation.y+=df*Math.min(1,dt*3)}
      animHuman(st.rig,st.ph,0,ts,dd<3,st.ph)});
    if(IN.fire){var k=.8+Math.sin(ts*13)*.12+Math.sin(ts*7.3)*.08;IN.fire.scale.setScalar(k);IN.fpl.intensity=1.1*k}
  }
  // ===== výkon: zmrazení nehybných objektů =====
  // three.js každý snímek přepočítává matici každého objektu ve scéně (~2–3 tisíce). Co se 2 s nehnulo, dostane matrixAutoUpdate=false.
  // Hlídač každý snímek zkontroluje kousek seznamu: kdyby se zmrazený objekt přece jen pohnul, hned se zase rozmrazí. Vzhled se nemění.
  var fzF=0,fzA=null,fzL=[],fzI=0;
  function fzK(o){var p=o.position,r=o.rotation,c=o.scale;return p.x+p.y*1.31+p.z*1.77+r.x*2.13+r.y*2.71+r.z*3.17+c.x*3.7+c.y*4.1+c.z*4.9}
  function fzTick(){
    fzF++;
    if(fzF===60){fzA=new Map();scene.traverse(function(o){fzA.set(o,fzK(o))});return}
    if(fzF===150&&fzA){
      var skip=new Set();function sk(g){if(g)g.traverse(function(o){skip.add(o)})}
      sk(cam);sk(PR&&PR.root);sk(ring);sk(MK.g);walkers.forEach(function(n){sk(n.rig.root)});parked.forEach(function(c){sk(c.m)});lanes.forEach(function(ln){ln.v.forEach(function(v){sk(v.m)})});
      scene.traverse(function(o){if(o===scene||skip.has(o)||!o.matrixAutoUpdate||o.isLight||o.isCamera)return;var k=fzA.get(o);if(k===undefined||k!==fzK(o))return;
        o.updateMatrix();o.matrixAutoUpdate=false;fzL.push([o,k])});
      scene.updateMatrix();scene.matrixAutoUpdate=false;fzA=null;return}
    var n=fzL.length;if(!n)return;
    for(var i=0,m=Math.min(n,90);i<m;i++){if(fzI>=fzL.length)fzI=0;var e=fzL[fzI];
      if(!e[0].parent||fzK(e[0])!==e[1]){e[0].matrixAutoUpdate=true;fzL[fzI]=fzL[fzL.length-1];fzL.pop();continue}fzI++}
  }
  var camFwd=new THREE.Vector3(),frmN=0;
  function frame(t){
    raf=requestAnimationFrame(frame);
    var rdt=(t-last)/1000;if(rdt>0&&rdt<2){fpsA+=rdt;fpsN++;if(fpsA>=.5){fpsV=fpsN/fpsA;fpsA=0;fpsN=0}}
    var dt=Math.min(.05,(t-last)/1000||.016);last=t;frmN++;if(!IN)fzTick();cam.getWorldDirection(camFwd);
    // adaptivní kvalita
    fT+=dt;fN++;if(fN===40){var av=fT/40;
      if(av>.031&&QL==='high'){if(rs>.78){rs=Math.max(.75,rs-.05);resize()}}
      else if(av>.031){if(!gradeOff){gradeOff=true;applyWorld()}else if(rs>.58){rs=Math.max(.55,rs-.1);resize()}else if(!lowQ){lowQ=true;renderer.shadowMap.enabled=false;scene.traverse(function(o){if(o.material){(Array.isArray(o.material)?o.material:[o.material]).forEach(function(m){m.needsUpdate=true})}});applyWorld();resize()}}
      else if(av<.02&&rs<(MOB?.9:1)&&!lowQ){rs=Math.min(MOB?.9:1,rs+.05);resize()}
      fT=0;fN=0}
    // stíny sledují hráče (zaokrouhleno na texely, aby nepulzovaly)
    (function(){var q=(SB*2)/sunL.shadow.mapSize.x*2,sx=Math.round(P.x/q)*q,sz=Math.round(P.z/q)*q;sunL.target.position.set(sx,0,sz);sunL.position.copy(sunDir).multiplyScalar(110).add(sunL.target.position)})();
    var moving=false,arriveKey=null;
    if(D){
      P.vx=P.vz=0;cam.rotation.z=0;var fvd=TOP?(W/H<1?56:44):(W/H<1?78:62)+Math.min(10,Math.abs(D.v)*.4);if(Math.abs(cam.fov-fvd)>.2){cam.fov+=(fvd-cam.fov)*Math.min(1,dt*4);cam.updateProjectionMatrix()}
      var cr=D.c,fwd=keys['w']||keys['arrowup'],bk=keys['s']||keys['arrowdown'],lf=keys['a']||keys['arrowleft'],rt=keys['d']||keys['arrowright'],vt=0,steer=0;
      var smg=Math.hypot(stick.x,stick.y);
      var gas=fwd||stick.y<-.15,brk=bk||stick.y>.15;
      if(fwd||bk||lf||rt||smg>.15){D.tx=null;D.pend=null;steer=(lf?1:0)-(rt?1:0)-(smg>.15?stick.x:0);steer=clamp(steer,-1,1);
        if(gas)vt=22;else if(brk)vt=D.v>1?0:-7;else vt=D.v*.6;D.brk=brk&&D.v>1}
      else if(D.tx!==null){
        var ddx=D.tx-P.x,ddz=D.tz-P.z,ddd=Math.hypot(ddx,ddz);
        if(ddd<(D.pend?6:3.5)){D.tx=null;if(D.pend){arriveKey=D.pend;D.pend=null}}
        else{var wh=Math.atan2(ddx,ddz),df=wh-D.h;df=Math.atan2(Math.sin(df),Math.cos(df));steer=clamp(df*2.2,-1,1);vt=Math.abs(df)>1.3?3.5:(Math.abs(df)>.5?8:14);vt=Math.min(vt,ddd*1.2+1.5)}
      }
      var acc=D.brk?16:(vt>D.v?(D.v<8?7:4.5):5);D.v+=clamp(vt-D.v,-acc*dt,acc*dt);D.brk=false;
      D.st=(D.st||0)+(steer-(D.st||0))*Math.min(1,dt*7);
      var sf=Math.max(clamp(Math.abs(D.v)/3,0,1),(gas||brk)?.5:0),sd=D.v<-.3||(Math.abs(D.v)<=.3&&brk&&!gas)?-1:1;D.h+=D.st*2.3/(1+Math.abs(D.v)/18)*dt*sf*sd;
      P.x+=Math.sin(D.h)*D.v*dt;P.z+=Math.cos(D.h)*D.v*dt;
      var cx0=P.x,cz0=P.z;collideCar(D.h,(D.c.len||4.2)/2);var corr=Math.hypot(P.x-cx0,P.z-cz0),stp=Math.abs(D.v)*dt+1e-4;if(corr>.01){var bump=clamp(corr/stp,0,1);D.v*=1-bump*.7;if(bump>.6&&Math.abs(D.v)>6&&opt.onEvent)opt.onEvent('crash',null)}
      // přejetí chodce
      if(Math.abs(D.v)>3.2)walkers.forEach(function(n){if(!n.alive||!n.present)return;var g=n.rig.root.position;if(Math.hypot(g.x-P.x,g.z-P.z)<1.8){bleed(g.x,.9,g.z,24,2.2);killNpc(n);if(opt.onRunOver)opt.onRunOver(n)}});
      cr.m.position.set(P.x,0,P.z);cr.m.rotation.y=D.h;
      if(!down)D.look*=Math.max(0,1-dt*1.6);
      var cs=Math.sin(D.h),cc=Math.cos(D.h);
      // kamera za autem (třetí osoba), plynule dotahuje směr jízdy
      var cyT=D.h+D.look;if(D.cy===undefined)D.cy=cyT;var dcy=Math.atan2(Math.sin(cyT-D.cy),Math.cos(cyT-D.cy));D.cy+=dcy*Math.min(1,dt*3.2);
      var cdist=6.8+Math.min(2.2,Math.abs(D.v)*.08),chgt=2.7-P.pitch*2.5;
      var tcx=P.x-Math.sin(D.cy)*cdist,tcz=P.z-Math.cos(D.cy)*cdist;
      for(var cq=1;cq<=6;cq++){var qx=P.x+(tcx-P.x)*cq/6,qz=P.z+(tcz-P.z)*cq/6;if(blocked(qx,qz,.3)){var kq=(cq-1)/6;tcx=P.x+(tcx-P.x)*Math.max(.35,kq);tcz=P.z+(tcz-P.z)*Math.max(.35,kq);break}}
      if(!D.cp)D.cp=new THREE.Vector3(tcx,chgt,tcz);D.cp.lerp(new THREE.Vector3(tcx,chgt,tcz),Math.min(1,dt*6));
      cam.position.copy(D.cp);cam.lookAt(P.x+Math.sin(D.cy)*3,1.1,P.z+Math.cos(D.cy)*3);P.yaw=D.h;if(!TOP)setNear(.25);
      if(TOP){var cyT2=D.h+Math.PI+D.look,dcy2=Math.atan2(Math.sin(cyT2-CY),Math.cos(cyT2-CY));CY+=dcy2*Math.min(1,dt*1.8);
        var ld=Math.min(9,Math.abs(D.v)*.35)*(D.v<0?-1:1);CT.x+=(P.x+Math.sin(D.h)*ld-CT.x)*Math.min(1,dt*5);CT.z+=(P.z+Math.cos(D.h)*ld-CT.z)*Math.min(1,dt*5);
        var cd2=CD*1.2+Math.min(8,Math.abs(D.v)*.3),hd2=cd2*Math.cos(CA),hh2=cd2*Math.sin(CA);cam.position.set(CT.x+Math.sin(CY)*hd2,hh2,CT.z+Math.cos(CY)*hd2);cam.lookAt(CT.x,1,CT.z);setNear(cd2*.72);if(PR)PR.root.visible=false;if(ring)ring.visible=false}
      headSpot.position.set(P.x+cs*2.2,1,P.z+cc*2.2);headSpot.target.position.set(P.x+cs*20,.2,P.z+cc*20);headSpot.intensity=(hour<6||hour>=19||wx==='storm'||wx==='rain')?1.7:0;
      engineSet(D.v);
      if(arriveKey){var ak=arriveKey;exitCar();if(opt.onArrive)opt.onArrive(ak)}
    }else{
    var mvx=0,mvz=0,wsp=keys['shift']?9.5:6.2,tvx=0,tvz=0;
    if(keys['w']||keys['arrowup'])mvz-=1;if(keys['s']||keys['arrowdown'])mvz+=1;
    if(keys['a'])mvx-=1;if(keys['d'])mvx+=1;
    if(keys['arrowleft'])stick.kx=-1;else if(keys['arrowright'])stick.kx=1;else stick.kx=0;
    var smv=Math.hypot(stick.x,stick.y),TP=TOP&&!IN;
    if(TP){if(keys['arrowleft'])mvx-=1;if(keys['arrowright'])mvx+=1;stick.kx=0;if(smv>.15){mvx=stick.x;mvz=stick.y;wsp=smv>.97?9.5:6.2*Math.min(1,smv*1.15)}}
    else if(smv>.15){mvz=stick.y;if(Math.abs(stick.y)<.25&&Math.abs(stick.x)>.3)mvz=0;var sy=Math.abs(stick.y);wsp=sy>.94?9.5:6.2*Math.min(1,sy*1.15)}
    var yawIn=TP?0:(keys['q']?1:0)-(keys['e']?1:0)-(smv>.15?stick.x*1.15:0)-stick.kx*1.15;P.yvel=(P.yvel||0)+((yawIn*1.9)-(P.yvel||0))*Math.min(1,dt*10);P.yaw+=P.yvel*dt;
    if(mvx||mvz){
      P.tx=null;P.pending=null;P.pn=P.pcar=null;P.wp=null;
      var ml=Math.hypot(mvx,mvz),s=Math.sin(TP?CY:P.yaw),c=Math.cos(TP?CY:P.yaw);mvx/=ml;mvz/=ml;if(smv>.15&&!(keys['w']||keys['s']||keys['a']||keys['d']||keys['arrowup']||keys['arrowdown'])){mvx*=Math.min(1,ml);mvz*=Math.min(1,ml)}
      tvx=(mvx*c+mvz*s)*wsp;tvz=(-mvx*s+mvz*c)*wsp;
    }else{
      if(P.pn){if(!P.pn.alive||!P.pn.present){P.pn=null;P.tx=P.tz=null}else{P.tx=P.pn.rig.root.position.x;P.tz=P.pn.rig.root.position.z}}
      if(P.tx!==null){
        var dx=P.tx-P.x,dz=P.tz-P.z,dd=Math.hypot(dx,dz),stopR=P.pn?(P.pn.staff?2.6:2.0):(P.pcar?2.9:.5);
        if(dd<stopR){
          var tn=P.pn,tc=P.pcar,tk=P.pending;P.tx=P.tz=null;P.pn=P.pcar=null;P.pending=null;P.wp=null;P.vx=P.vz=0;
          if(tn){tn.talking=true;P.yaw=Math.atan2(-(tn.rig.root.position.x-P.x),-(tn.rig.root.position.z-P.z));P.pitch=0;if(opt.onNpc)opt.onNpc(tn)}
          else if(tc){if(opt.onCar)opt.onCar(tc)}
          else if(tk){if(opt.onArrive)opt.onArrive(tk)}
        }else{
          var sp2=Math.min(6.2,1.4+(dd-stopR)*2.2),ux=dx/dd,uz=dz/dd;
          if(P.wp){var wx2=P.wp.x-P.x,wz2=P.wp.z-P.z,wd=Math.hypot(wx2,wz2);if(wd<1.1){P.wp=null;pickWp()}else{ux=wx2/wd;uz=wz2/wd}}
          tvx=ux*sp2;tvz=uz*sp2;moving=true;
          if(performance.now()-P.lookT>1200){var want=Math.atan2(-dx,-dz),df2=want-P.yaw;df2=Math.atan2(Math.sin(df2),Math.cos(df2));P.yaw+=df2*Math.min(1,dt*4.5);P.pitch+=(0-P.pitch)*Math.min(1,dt*3)}
        }
      }
    }
    // plynulý rozjezd a dojezd
    P.vx=P.vx||0;P.vz=P.vz||0;var ac=Math.min(1,dt*(tvx||tvz?9:14));P.vx+=(tvx-P.vx)*ac;P.vz+=(tvz-P.vz)*ac;
    P.x+=P.vx*dt;P.z+=P.vz*dt;
    var spd0=Math.hypot(P.vx,P.vz);if(spd0>.4)moving=true;else if(!(tvx||tvz)){moving=false}
    walkers.forEach(function(n){if(!n.present||n.dead)return;var g2=n.rig.root.position,dx3=P.x-g2.x,dz3=P.z-g2.z,d3=Math.hypot(dx3,dz3);if(d3<.62&&d3>.001){P.x=g2.x+dx3/d3*.62;P.z=g2.z+dz3/d3*.62}});
    var ox=P.x,oz=P.z;collide();
    var cd=Math.hypot(P.x-ox,P.z-oz);if(cd>.004){var vn=Math.hypot(P.vx,P.vz)||1,nx=(P.x-ox)/cd,nz=(P.z-oz)/cd,vd=P.vx*nx+P.vz*nz;if(vd<0){P.vx-=vd*nx;P.vz-=vd*nz}}
    // obejití překážky: když se chůze zasekne, kus se vyhne bokem
    if(P.tx!==null&&moving&&!P.pn){var prog=Math.hypot(P.tx-P.x,P.tz-P.z);if(prog>lastProg-.5*dt)stuckT+=dt;else stuckT=0;lastProg=prog;
      if(P.wp){stuckT=Math.min(stuckT,.2);P.wpT=(P.wpT||0)+dt;if(P.wpT>7){P.tx=P.tz=null;P.pending=null;P.pcar=null;P.wp=null;P.wpT=0}}
      if(stuckT>.35){
        P.dn=(P.dn||0)+1;stuckT=0;
        if(P.dn>6){P.tx=P.tz=null;P.pending=null;P.pcar=null;P.wp=null;P.dn=0}
        else{
          pickWp();
        }
      }
    }else{stuckT=0;lastProg=1e9;if(P.tx===null){P.dn=0;P.wp=null;P.wpT=0}}
    var spdN=Math.hypot(P.vx,P.vz);
    P.bob+=dt*(5+spdN*.7);
    var bobA=.075*Math.min(1,spdN/6),sway=Math.sin(P.bob*.5)*.012*Math.min(1,spdN/6);
    var camY=1.7+Math.sin(P.bob)*bobA;
    if(TP){
      if(spdN>.6){var fy0=Math.atan2(-P.vx,-P.vz),dfy=Math.atan2(Math.sin(fy0-P.yaw),Math.cos(fy0-P.yaw));P.yaw+=dfy*Math.min(1,dt*10)}
      CT.x+=(P.x-CT.x)*Math.min(1,dt*7);CT.z+=(P.z-CT.z)*Math.min(1,dt*7);
      var hd0=CD*Math.cos(CA),hh0=CD*Math.sin(CA);cam.position.set(CT.x+Math.sin(CY)*hd0,hh0,CT.z+Math.cos(CY)*hd0);cam.lookAt(CT.x,1.1,CT.z);setNear(CD*.74);
      prTick(dt,t/1000,spdN);
    }else{
    cam.position.set(P.x,camY,P.z);setNear(.25);
    cam.rotation.order='YXZ';cam.rotation.y=P.yaw;cam.rotation.x=-P.pitch;cam.rotation.z=sway;
    }
    if(!TP&&PR){PR.root.visible=false;if(ring)ring.visible=false}
    var fv0=TP?(W/H<1?56:44):(W/H<1?88:72)+(keys['shift']&&spdN>7?4:0);if(Math.abs(cam.fov-fv0)>.15){cam.fov+=(fv0-cam.fov)*Math.min(1,dt*5);cam.updateProjectionMatrix()}
    }
    if(IN){wpnTick(dt);inTick(dt,t);rnd3(IN.sc);return}
    phone.position.set(P.x,1.4,P.z);
    updateNear();copsTick(dt);
    // chodci
    var npcCut=75;if(MOB){var dl=[];walkers.forEach(function(n){dl.push(Math.hypot(n.rig.root.position.x-P.x,n.rig.root.position.z-P.z))});dl.sort(function(a,b){return a-b});npcCut=Math.min(40,(dl[5]||40)+.01)}
    walkers.forEach(function(n){
      if(!n.present)return;
      var g=n.rig.root,gp=g.position,dist=Math.hypot(gp.x-P.x,gp.z-P.z),moveA=0;g.visible=dist<npcCut;
      var wl=(!n.dead&&dist<7.5&&dist>1.3&&!D)?Math.min(1,(7.5-dist)/2.5):0;n.lab.material.opacity+=(wl-n.lab.material.opacity)*Math.min(1,dt*6);n.lab.visible=n.lab.material.opacity>.03;n.ms.visible=!n.dead&&dist<20&&!D;
      if(n.dead){
        n.fall=Math.min(1,n.fall+dt*2.4);g.rotation.x=-n.fall*Math.PI/2;gp.y=n.fall*.14;n.deadT+=dt;
        n.rig.legL.t.rotation.z=.22*n.fall;n.rig.legR.t.rotation.z=-.22*n.fall;n.rig.armL.s.rotation.z=.9*n.fall;n.rig.armR.s.rotation.z=-.9*n.fall;
        if(n.deadT>90){n.present=false;g.visible=false;if(n.blood){n.blood.visible=false;scene.remove(n.blood);var bi=BLD.pools.indexOf(n.blood);if(bi>=0)BLD.pools.splice(bi,1);n.blood=null}}
        return;
      }
      if(n.cool>0)n.cool-=dt;
      if(n.mt>0)n.mt-=dt;
      var spd=n.sp,tx=n.t.x,tz=n.t.z,go=true;
      if(n.talking){
        go=false;var fy=Math.atan2(P.x-gp.x,P.z-gp.z),dfy=fy-g.rotation.y;dfy=Math.atan2(Math.sin(dfy),Math.cos(dfy));g.rotation.y+=dfy*Math.min(1,dt*6);
      }else if(n.mode==='flee'){
        var fdx=gp.x-n.fx,fdz=gp.z-n.fz,fl=Math.hypot(fdx,fdz)||1;tx=gp.x+fdx/fl*10;tz=gp.z+fdz/fl*10;spd=3.7;
        if(n.mt<=0){n.mode='walk';n.wait=1}
      }else if(n.mode==='chase'){
        tx=P.x;tz=P.z;spd=3.3;
        if(dist<2&&n.cool<=0){n.cool=14;if(opt.onEvent)opt.onEvent('cop',n)}
        if(dist<1.7)go=false;if(wantedN<25||D)n.mode='walk';
        if(wantedN>=65&&dist<18&&dist>2.2){n.cool2-=dt;if(n.cool2<=0){n.cool2=1.3+rnd()*1.2;n.aim=.35;sfx('shot',Math.max(.1,.5-dist/40));puff(gp.x+Math.sin(g.rotation.y)*.6,1.4,gp.z+Math.cos(g.rotation.y)*.6,sparkM,.35);if(rnd()<.35&&opt.onEvent)opt.onEvent('copshot',n)}}
      }else if(n.mode==='steal'){
        tx=P.x;tz=P.z;spd=2.5;
        if(dist<1.25&&n.cool<=0){n.cool=25;n.mode='flee';n.mt=6;n.fx=P.x;n.fz=P.z;if(opt.onEvent)opt.onEvent('pickpocket',n)}
        if(dist>17||D)n.mode='walk';
      }else if(n.mode==='fight'){
        tx=P.x;tz=P.z;spd=3.4;
        if(dist<1.6){go=false;if(n.cool<=0){n.cool=1.3;n.punch=.35;sfx('hit',.6);if(opt.onEvent)opt.onEvent('hit',n,n.role==='thug'?9:n.role==='cop'?8:5)}}
        if(n.mt<=0||dist>28||D){n.mode='walk';n.wait=1}
      }else if(n.mode==='follow'){
        tx=P.x;tz=P.z;spd=2.4;if(dist<2.3)go=false;
        if(dist<3&&n.cool<=0){n.cool=40;if(opt.onEvent)opt.onEvent('love',n)}
        if(n.mt<=0||dist>20||D||n.md!=='love'){n.mode='walk';n.wait=2}
      }else{
        if(n.role==='cop'&&wantedN>=25&&dist<(wantedN>=65?45:wantedN>=45?32:22)&&!D)n.mode='chase';
        if(n.role==='thief'&&dist<11&&n.cool<=0&&!D)n.mode='steal';
        if(n.mode==='walk'&&!D){
          var armed=!!(wpn&&WPN[wpn].gun),drawn=!!wpn&&wpn!=='fist';n.cool3-=dt;
          if(n.role==='cop'){if(armed&&dist<15&&n.cool3<=0){n.cool3=10;if(opt.onEvent)opt.onEvent('drawn',n)}}
          else if(drawn&&dist<(armed?11:5)&&(n.md!=='aggr'||respV>60||armed)){setMood(n,'fear');n.mode='flee';n.mt=5;n.fx=P.x;n.fz=P.z}
          else if(n.md==='fear'&&dist<3.5){n.mode='flee';n.mt=3;n.fx=P.x;n.fz=P.z}
          else if(n.md==='aggr'&&dist<7&&n.cool<=0){if(respV>75&&rnd()<dt*.4)setMood(n,'fear');else if(rnd()<dt*(.3-respV/400)){n.mode='fight';n.mt=12;n.cool=.8;if(opt.onEvent)opt.onEvent('aggro',n)}}
          else if(n.md==='love'&&dist<9&&dist>2.6&&n.cool<=0&&rnd()<dt*.35){n.mode='follow';n.mt=10}
          else if(n.md==='angry'&&dist<3.2&&n.cool<=0){n.cool=25;if(opt.onEvent)opt.onEvent('insult',n)}
          if(n.md!==n.md0){n.mdT+=dt;if(n.mdT>45&&dist>12)setMood(n,n.md0)}
        }
      }
      if(!go&&(n.mode==='fight'||n.mode==='follow'||n.mode==='chase')){var fy9=Math.atan2(P.x-gp.x,P.z-gp.z),df9=fy9-g.rotation.y;df9=Math.atan2(Math.sin(df9),Math.cos(df9));g.rotation.y+=df9*Math.min(1,dt*6)}
      if(go){
        var dx=tx-gp.x,dz=tz-gp.z,dd=Math.hypot(dx,dz);
        if(n.mode==='walk'&&dd<.5){n.wait-=dt;if(n.wait<=0){var sp1=freeSpot();n.t.x=sp1[0];n.t.z=sp1[1];n.wait=rnd()*4}}
        else if(dd>.05){
          var nx=gp.x+dx/dd*spd*dt,nz=gp.z+dz/dd*spd*dt;
          if(blocked(nx,nz,.35)){if(n.mode==='walk'){var sp2=freeSpot();n.t.x=sp2[0];n.t.z=sp2[1]}else n.mt=Math.min(n.mt,.1)}
          else{gp.x=nx;gp.z=nz;var wy=Math.atan2(dx,dz),dyy=wy-g.rotation.y;dyy=Math.atan2(Math.sin(dyy),Math.cos(dyy));g.rotation.y+=dyy*Math.min(1,dt*8);moveA=spd>3?1.5:Math.min(1,spd/1.1);n.ph+=dt*spd*(spd>3?3.0:4.4)}
        }
      }
      // animace jen pro viditelné postavy; vzdálené a ty za kamerou se animují co 2.–3. snímek (pohyb samotný běží dál každý snímek)
      if(g.visible){var bh=(gp.x-cam.position.x)*camFwd.x+(gp.z-cam.position.z)*camFwd.z<-2;
        if(dist<22&&!bh||(frmN+n.id)%(bh?3:2)===0)animHuman(n.rig,n.ph,moveA,t/1000,n.talking,n.id*1.7)}
      if(n.punch>0){n.punch-=dt;n.rig.armR.s.rotation.x=-1.6;n.rig.armR.e.rotation.x=-.2}
      else if(n.aim>0){n.aim-=dt;n.rig.armR.s.rotation.x=-1.5;n.rig.armR.e.rotation.x=0}
    });
    // společník
    if(fol){
      var fg=fol.rig.root,fp=fg.position;fg.visible=!D;
      var bx=P.x+Math.sin(P.yaw)*2.4+Math.cos(P.yaw)*1.0,bz=P.z+Math.cos(P.yaw)*2.4-Math.sin(P.yaw)*1.0,fdx2=bx-fp.x,fdz2=bz-fp.z,fdd=Math.hypot(fdx2,fdz2),fa=0;
      if(fdd>40){fp.x=bx;fp.z=bz}
      else if(fdd>1.6){var fs=Math.min(7.2,2+fdd*1.4);fp.x+=fdx2/fdd*fs*dt;fp.z+=fdz2/fdd*fs*dt;var fy2=Math.atan2(fdx2,fdz2),fy3=fy2-fg.rotation.y;fy3=Math.atan2(Math.sin(fy3),Math.cos(fy3));fg.rotation.y+=fy3*Math.min(1,dt*8);fa=fs>3?1.5:1;fol.ph+=dt*fs*3.4}
      else{var fy4=Math.atan2(P.x-fp.x,P.z-fp.z),fy5=fy4-fg.rotation.y;fy5=Math.atan2(Math.sin(fy5),Math.cos(fy5));fg.rotation.y+=fy5*Math.min(1,dt*3)}
      fol.lab.material.opacity=.9;fol.lab.visible=Math.hypot(fp.x-P.x,fp.z-P.z)<9&&!D;
      animHuman(fol.rig,fol.ph,fa,t/1000,false,3.3);
    }
    // vozidla: celá lajna zastaví, když jí hráč stojí v cestě
    var pr2=Math.hypot(P.x,P.z),pa=Math.atan2(P.x,-P.z);
    lanes.forEach(function(ln){
      var blockedL=false;
      ln.v.forEach(function(v){if(v.police&&!wanted)return;var a=ln.ph+v.off,df=pa-a;df=Math.atan2(Math.sin(df),Math.cos(df));if(Math.abs(pr2-ln.r)<4&&df>-.06*(ln.k||1)&&df<.32*(ln.k||1))blockedL=true});
      ln.hold+=((blockedL?0:1)-ln.hold)*Math.min(1,dt*3);ln.ph+=ln.sp*ln.hold*dt;
      ln.v.forEach(function(v){var a=ln.ph+v.off;v.m.position.set(Math.sin(a)*ln.r,0,-Math.cos(a)*ln.r);v.m.rotation.y=Math.PI/2-a});
    });
    if(wanted){var bl=Math.floor(t/180)%2;siR.visible=!!bl;siB.visible=!bl;siL.color.setHex(bl?0xff2020:0x2060ff);siL.intensity=3}
    // neony
    neons.forEach(function(m,i){var fl=(Math.sin(t/90+i*3)>.92)?.25:1;m.color.setHex(i?0x4affb0:0xc06aff).multiplyScalar(fl)});
    wa.position.y=1.02+Math.sin(t/500)*.025;
    clouds.forEach(function(c){c.a+=c.sp*dt*.2;c.s.position.x=Math.sin(c.a)*c.r;c.s.position.z=-Math.cos(c.a)*c.r});
    // déšť/sníh kolem kamery
    mystTick(dt,t);prideTick(dt,t);lifeTick(dt,t);
    if(rain.visible){
      rain.position.set(P.x,0,P.z);var a2=rainG.attributes.position.array,sp=wx==='storm'?36:28;
      for(var i=0;i<NR;i++){var j=i*6;a2[j+1]-=sp*dt;a2[j+4]-=sp*dt;if(a2[j+4]<0){var ny=22+rnd()*3;a2[j+1]=ny;a2[j+4]=ny-.9}}
      rainG.attributes.position.needsUpdate=true;
    }
    if(snow.visible){
      snow.position.set(P.x,0,P.z);var a3=snowG.attributes.position.array;
      for(var i2=0;i2<NS;i2++){var j2=i2*3;a3[j2+1]-=1.6*dt;a3[j2]+=Math.sin(t/900+i2)*.3*dt;if(a3[j2+1]<0)a3[j2+1]=24}
      snowG.attributes.position.needsUpdate=true;
    }
    // blesk
    if(wx==='storm'){
      nextFlash-=dt;if(nextFlash<0){flash=1;nextFlash=5+rnd()*9}
      flash=Math.max(0,flash-dt*5);
    }else flash=0;
    if(flash>0){hemi.intensity+=flash*2.2;skyMat.color.setScalar(1+flash*1.6)}else if(skyMat.color.r!==1)skyMat.color.setScalar(1);
    if(wx==='storm'&&flash>0){}else{}
    lampT-=dt;if(lampT<=0){lampT=.4;var hr=MOB?48:70,br=MOB?85:130;for(var li2=0;li2<lampObjs.length;li2++){var lo=lampObjs[li2],ld=Math.hypot(lo.x-P.x,lo.z-P.z);lo.hs.visible=ld<hr;lo.pl.visible=ld<hr*.8;lo.bu.visible=ld<br;lo.rs.visible=ld<hr*.7&&streakM.opacity>.02}}
    if(streakM.opacity>.02)for(var ls=0;ls<lampObjs.length;ls++){var lo2=lampObjs[ls];if(lo2.rs.visible)lo2.rs.rotation.y=Math.atan2(cam.position.x-lo2.x,cam.position.z-lo2.z)}
    if(MOB&&!shOpt){shOpt=1;scene.traverse(function(o){if(o.isMesh&&!o.isInstancedMesh&&!o.userData.keep)o.castShadow=false});
      var kp=function(g){g.traverse(function(m){if(m.isMesh)m.castShadow=true})};walkers.forEach(function(n){kp(n.rig.root)});lanes.forEach(function(ln){ln.v.forEach(function(v){kp(v.m)})});parked.forEach(function(c){kp(c.m)});if(PR)kp(PR.root)}
    if(MOB){fc2++;if(fc2%2===1)renderer.shadowMap.needsUpdate=true}
    wpnTick(dt);bloodTick(dt);mkTick(dt);
    if(TL.red){TL.t+=dt;var ph8=(TL.t%16)<8;TL.red.color.setHex(ph8?0xff2a1a:0x3a0a08);TL.grn.color.setHex(ph8?0x0a2a12:0x1aff5a)}
    rnd3(scene);if(TOP&&!D&&!window.__noghost)ghostPass();
    if(flash>0)applyWorldLight();
    if((fN&1)===0||mBig)drawMini();
  }
  function applyWorldLight(){var ang=(hour-6)/24*Math.PI*2,f=sstep(-.12,.35,Math.sin(ang));hemi.intensity=mix(.55,.95,f)*.75}
  function start(){if(running)return;running=true;last=performance.now();resize();applyWorld();raf=requestAnimationFrame(frame)}
  function stop(){running=false;cancelAnimationFrame(raf)}
  window.addEventListener('resize',resize);
  applyWorld();
  (function mergeStatic(){
    bGroups.forEach(function(g){g.traverse(function(o){if(o.isMesh&&!Array.isArray(o.material)&&(o.material.isMeshLambertMaterial||o.material.isMeshStandardMaterial||o.material.isMeshToonMaterial))o.userData.merge=1})});
    for(var k in places)places[k].group.traverse(function(o){if(o.isMesh&&!Array.isArray(o.material)&&(o.material.isMeshLambertMaterial||o.material.isMeshStandardMaterial||o.material.isMeshToonMaterial))o.userData.merge=1});
    scene.updateMatrixWorld(true);
    var B={},v=new THREE.Vector3(),nm=new THREE.Matrix3(),wp=new THREE.Vector3();
    scene.traverse(function(o){
      if(!o.isMesh||!o.userData.merge||Array.isArray(o.material))return;var g=o.geometry;
      if(!g.index||!g.attributes.uv||!g.attributes.normal)return;
      wp.setFromMatrixPosition(o.matrixWorld);var key=o.material.uuid+(o.castShadow?'s':'n')+(o.receiveShadow?'r':'x')+Math.floor(wp.x/45)+'_'+Math.floor(wp.z/45);
      (B[key]||(B[key]={m:o.material,cs:o.castShadow,rs:o.receiveShadow,l:[]})).l.push(o);
    });
    var made=0;
    Object.keys(B).forEach(function(k){
      var b=B[k];if(b.l.length<2)return;var np=0,ni=0;
      b.l.forEach(function(o){np+=o.geometry.attributes.position.count;ni+=o.geometry.index.count});
      var pos=new Float32Array(np*3),nor=new Float32Array(np*3),uv=new Float32Array(np*2),idx=new(np>65535?Uint32Array:Uint16Array)(ni),po=0,io=0;
      b.l.forEach(function(o){
        var g=o.geometry,pa=g.attributes.position,na=g.attributes.normal,ua=g.attributes.uv,mw=o.matrixWorld,ix=g.index;nm.getNormalMatrix(mw);
        for(var i=0;i<pa.count;i++){
          v.fromBufferAttribute(pa,i).applyMatrix4(mw);var q=(po+i)*3;pos[q]=v.x;pos[q+1]=v.y;pos[q+2]=v.z;
          v.fromBufferAttribute(na,i).applyMatrix3(nm).normalize();nor[q]=v.x;nor[q+1]=v.y;nor[q+2]=v.z;
          uv[(po+i)*2]=ua.getX(i);uv[(po+i)*2+1]=ua.getY(i);
        }
        for(var j=0;j<ix.count;j++)idx[io+j]=ix.getX(j)+po;
        po+=pa.count;io+=ix.count;if(o.parent)o.parent.remove(o);
      });
      var geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('normal',new THREE.BufferAttribute(nor,3));geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));geo.setIndex(new THREE.BufferAttribute(idx,1));
      var me=new THREE.Mesh(geo,b.m);me.castShadow=b.cs;me.receiveShadow=b.rs;me.userData.keep=b.cs?1:0;scene.add(me);made++;
    });
  })();
  setPlayer('citizen',false,7);CY=P.yaw;
  return {setMark:setMark,markNpc:markNpc,clearMark:clearMark,markDist:markDist,mark:function(){return MK.on?{x:MK.x,z:MK.z,n:MK.n}:null},randSpot:randSpot,hurt:hurtFx,bleed:bleed,setPlayer:setPlayer,setView:setView,view:function(){return TOP?'top':'fp'},setStick:setStick,setWeapon:setWeapon,attack:attack,weapon:function(){return wpn},setMood:setMood,setResp:function(r){respV=+r||0},stars:starLv,
    hasInterior:hasInterior,enterInterior:enterInterior,exitInterior:exitInterior,inside:function(){return IN?IN.key:null},sfx:sfx,
    fps:function(){return Math.round(fpsV)},frozen:function(){return fzL.length},cols:function(){return colliders},quality:function(){return QL},mob:function(){return MOB},scene:scene,cam:cam,pride:function(){return pride},prideHide:prideHide,setDay:setDay,myst:function(){return myst},stats:function(){var i=renderer.info;return {calls:i.render.calls,tris:i.render.triangles,geo:i.memory.geometries,tex:i.memory.textures,rs:rs,lowQ:lowQ,objs:(function(){var n=0;scene.traverse(function(){n++});return n})()}},opt:opt,walkTo:walkTo,pos:function(){return [P.x,P.z,P.tx,P.tz,P.vx,P.vz,P.wp?1:0]},cars:function(){return parked},tp:function(x,z,y){P.x=x;P.z=z;if(y!==undefined)P.yaw=y;P.tx=P.tz=null},enterCar:enterCar,exitCar:exitCar,setOwn:setOwn,setGang:setGang,killNpc:killNpc,removeNpc:removeNpc,fleeNpc:fleeNpc,scare:function(r,sec){scare(P.x,P.z,r,sec)},copsNear:copsNear,endTalk:function(n){if(n){n.talking=false;n.wait=1}},state:function(){return {driving:!!D,v:D?D.v:0,own:!!(D&&D.c.own)}},npcs:walkers,look:function(y,p2){P.yaw=y;P.pitch=p2||0},start:start,stop:stop,resize:resize,setHour:setHour,setWeather:setWeather,setWanted:setWanted,setLoc:setLoc,places:places,
    dispose:function(){stop();window.removeEventListener('resize',resize);window.removeEventListener('keydown',kd);window.removeEventListener('keyup',ku);renderer.dispose()}};
}
window.City3D={create:create};
})();
