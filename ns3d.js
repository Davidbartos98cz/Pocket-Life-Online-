/* Nightstalker 3D – souboje ve 3D na vlastním mini WebGL enginu (bez knihoven).
   Sdílí globály z nightstalker.html: D, WP, wp, G, mode, paused, play3d, K, Q, SFX, tone, noise, toast, showScr,
   maxHP, bladeDmg, cyberDmg, dashCd, armor, gainXP, gameOver, nightWon, drawHUD, drawRain, hash, rnd, clamp, cx, cv, W, VH, SC, TOUCH */
'use strict';
(function(){
const cv3=document.createElement('canvas');cv3.id='g3';
cv3.style.cssText='position:fixed;inset:0;width:100%;height:100%;display:none;background:#160c2a';
document.body.insertBefore(cv3,document.body.firstChild);
const gl=cv3.getContext('webgl',{antialias:!TOUCH,alpha:false,powerPreference:'high-performance'})||cv3.getContext('experimental-webgl');
if(!gl){window.N3={start(){toast('3D tu nejde – zařízení nepodporuje WebGL');setTimeout(menu,1200)},hide(){},ui(){}};return}

/* ---------- matice (sloupcové jako ve WebGL) ---------- */
const M=()=>{const m=new Float32Array(16);m[0]=m[5]=m[10]=m[15]=1;return m};
function mul(a,b,o){for(let i=0;i<4;i++)for(let j=0;j<4;j++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+j]*b[i*4+k];o[i*4+j]=s}return o}
function tr(m,x,y,z){for(let i=0;i<4;i++)m[12+i]+=m[i]*x+m[4+i]*y+m[8+i]*z}
function scl(m,x,y,z){for(let i=0;i<4;i++){m[i]*=x;m[4+i]*=y;m[8+i]*=z}}
function rx(m,a){const c=Math.cos(a),s=Math.sin(a);for(let i=0;i<4;i++){const y=m[4+i],z=m[8+i];m[4+i]=y*c+z*s;m[8+i]=z*c-y*s}}
function ry(m,a){const c=Math.cos(a),s=Math.sin(a);for(let i=0;i<4;i++){const x=m[i],z=m[8+i];m[i]=x*c-z*s;m[8+i]=x*s+z*c}}
function rz(m,a){const c=Math.cos(a),s=Math.sin(a);for(let i=0;i<4;i++){const x=m[i],y=m[4+i];m[i]=x*c+y*s;m[4+i]=y*c-x*s}}
function persp(f,a,n,fa,o){const t=1/Math.tan(f/2);o.fill(0);o[0]=t/a;o[5]=t;o[10]=(fa+n)/(n-fa);o[11]=-1;o[14]=2*fa*n/(n-fa);return o}
function look(e,c,o){let zx=e[0]-c[0],zy=e[1]-c[1],zz=e[2]-c[2],l=Math.hypot(zx,zy,zz);zx/=l;zy/=l;zz/=l;
  let xx=zz,xy=0,xz=-zx;l=Math.hypot(xx,xz);xx/=l;xz/=l;const yx=zy*xz-zz*xy,yy=zz*xx-zx*xz,yz=zx*xy-zy*xx;
  o[0]=xx;o[1]=yx;o[2]=zx;o[3]=0;o[4]=xy;o[5]=yy;o[6]=zy;o[7]=0;o[8]=xz;o[9]=yz;o[10]=zz;o[11]=0;
  o[12]=-(xx*e[0]+xy*e[1]+xz*e[2]);o[13]=-(yx*e[0]+yy*e[1]+yz*e[2]);o[14]=-(zx*e[0]+zy*e[1]+zz*e[2]);o[15]=1;return o}
const xf=(m,x,y,z)=>[m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14]];
const STK=[];for(let i=0;i<24;i++)STK.push(M());let sp=0;
const cur=()=>STK[sp];
function push(){STK[sp+1].set(STK[sp]);sp++}
function pop(){sp--}

/* ---------- shadery ---------- */
const HP='#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n';
const VS=`attribute vec3 aP,aN,aC;attribute float aE;uniform mat4 uVP,uM;uniform vec3 uCol,uS;uniform float uE,uU;
varying vec3 vN,vC,vW;varying float vE;
void main(){vec4 w=uM*vec4(aP,1.);vW=w.xyz;vN=mat3(uM)*(aN/(uS*uS));vC=mix(aC,uCol,uU);vE=mix(aE,uE,uU);gl_Position=uVP*w;}`;
const FS=HP+`varying vec3 vN,vC,vW;varying float vE;
uniform vec3 uLD,uLC,uAmb,uFog,uCam,uRim;uniform float uFN,uFF,uFl,uSp,uAl;uniform vec3 uPL[8];uniform vec3 uPC[8];
void main(){vec3 n=normalize(vN);vec3 vd=normalize(uCam-vW);vec3 l=uAmb+uLC*max(dot(n,uLD),0.);vec3 sp=uLC*pow(max(dot(n,normalize(uLD+vd)),0.),24.);
for(int i=0;i<8;i++){vec3 v=uPL[i]-vW;float r=length(v)+.001;vec3 L=v/r;float at=1./(1.+r*r*.12);l+=uPC[i]*max(dot(n,L),0.)*at;sp+=uPC[i]*pow(max(dot(n,normalize(L+vd)),0.),40.)*at;}
float rim=pow(1.-max(dot(n,vd),0.),3.);
vec3 c=vC*l*(1.-vE)+vC*vE*1.5+uRim*rim*(1.-vE)+sp*uSp*(1.-vE)+vec3(uFl);
c=c*1.3/(1.+c*.35);
float f=clamp((length(vW-uCam)-uFN)/(uFF-uFN),0.,1.);gl_FragColor=vec4(mix(c,uFog,f),uAl);}`;
const GVS=`attribute vec3 aP;attribute vec2 aUV;attribute vec4 aC;attribute float aK;uniform mat4 uVP;uniform vec3 uCam;uniform float uFN,uFF,uA;
varying vec2 vUV;varying vec4 vC;varying float vK;
void main(){vUV=aUV;vK=aK;float f=clamp((length(aP-uCam)-uFN)/(uFF-uFN),0.,1.);vC=vec4(aC.rgb,aC.a*(1.-f)*uA);gl_Position=uVP*vec4(aP,1.);}`;
const GFS=HP+`varying vec2 vUV;varying vec4 vC;varying float vK;
void main(){float a;
if(vK<.5){a=max(0.,1.-dot(vUV,vUV));a*=a;}
else if(vK<1.5){a=max(0.,1.-vUV.y*vUV.y);a*=a;}
else if(vK<2.5){float r=length(vUV);a=max(0.,1.-abs(r-.82)*7.)*step(r,1.);}
else{float r=length(vUV);a=step(r,1.)*(1.-r*r);}
gl_FragColor=vec4(vC.rgb*vC.a*a,vC.a*a);}`;
function prog(vs,fs){const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const sh=gl.createShader(t);gl.shaderSource(sh,s);gl.compileShader(sh);
  if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(sh));gl.attachShader(p,sh)}
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
  const u={},a={};const nu=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<nu;i++){const n=gl.getActiveUniform(p,i).name.replace('[0]','');u[n]=gl.getUniformLocation(p,n)}
  const na=gl.getProgramParameter(p,gl.ACTIVE_ATTRIBUTES);for(let i=0;i<na;i++){const n=gl.getActiveAttrib(p,i).name;a[n]=gl.getAttribLocation(p,n)}
  return{p,u,a}}
const PM=prog(VS,FS),PG=prog(GVS,GFS);

/* ---------- geometrie ---------- */
const FACES=[[1,0,0,[[1,-1,-1],[1,1,-1],[1,1,1],[1,-1,1]]],[-1,0,0,[[-1,-1,1],[-1,1,1],[-1,1,-1],[-1,-1,-1]]],
  [0,1,0,[[-1,1,-1],[-1,1,1],[1,1,1],[1,1,-1]]],[0,-1,0,[[-1,-1,1],[-1,-1,-1],[1,-1,-1],[1,-1,1]]],
  [0,0,1,[[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]]],[0,0,-1,[[1,-1,-1],[-1,-1,-1],[-1,1,-1],[1,1,-1]]]];
const HX={};const H=h=>HX[h]||(HX[h]=[parseInt(h.slice(1,3),16)/255,parseInt(h.slice(3,5),16)/255,parseInt(h.slice(5,7),16)/255]);
function box(a,x,y,z,w,h,d,c,e){const X=w/2,Y=h/2,Z=d/2;c=H(c);e=e||0;
  for(const[nx,ny,nz,vs]of FACES)for(const k of[0,1,2,0,2,3]){const v=vs[k];a.push(x+v[0]*X,y+v[1]*Y,z+v[2]*Z,nx,ny,nz,c[0],c[1],c[2],e)}}
function gq(a,P,UV,c,al,k){c=H(c);for(const i of[0,1,2,0,2,3]){const p=P[i];a.push(p[0],p[1],p[2],UV[i][0],UV[i][1],c[0],c[1],c[2],al,k)}}
const UVQ=[[-1,-1],[1,-1],[1,1],[-1,1]];
function gHalo(a,x,y,z,s,c,al){gq(a,[[x-s,y-s,z],[x+s,y-s,z],[x+s,y+s,z],[x-s,y+s,z]],UVQ,c,al,0)}
function gFlat(a,x,y,z,sx,sz,c,al,k){gq(a,[[x-sx,y,z-sz],[x+sx,y,z-sz],[x+sx,y,z+sz],[x-sx,y,z+sz]],UVQ,c,al,k||0)}
function buf(arr){const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(arr),gl.STATIC_DRAW);return b}
const cubeA=[];box(cubeA,0,0,0,1,1,1,'#ffffff',0);const CUBE=buf(cubeA);
function lathe(prof,seg,a0,a1){a0=a0||0;a1=a1===undefined?Math.PI*2:a1;const out=[];
  const N=prof.map((p,i)=>{const q=prof[Math.max(0,i-1)],r=prof[Math.min(prof.length-1,i+1)];const dr=r[0]-q[0],dy=r[1]-q[1],l=Math.hypot(dr,dy)||1;return[dy/l,-dr/l]});
  const V=(k,t)=>{const[r,y]=prof[k],[nr,ny]=N[k],c=Math.cos(t),s=Math.sin(t);return[r*c,y,r*s,nr*c,ny,nr*s]};
  for(let i=0;i<prof.length-1;i++)for(let j=0;j<seg;j++){const t0=a0+(a1-a0)*j/seg,t1=a0+(a1-a0)*(j+1)/seg,q=[V(i,t0),V(i,t1),V(i+1,t1),V(i+1,t0)];
    for(const k of[0,1,2,0,2,3]){const v=q[k];out.push(v[0],v[1],v[2],v[3],v[4],v[5],1,1,1,0)}}
  return out}
const SPHp=[];for(let a=0;a<=12;a++)SPHp.push([.5*Math.sin(Math.PI*a/12),-.5*Math.cos(Math.PI*a/12)]);
const RCp=[[0,-.5],[.36,-.5],[.45,-.47],[.5,-.38],[.5,.38],[.45,.47],[.36,.5],[0,.5]];
const TAPp=[[0,-.5],[.28,-.5],[.36,-.47],[.39,-.4],[.5,.34],[.47,.45],[.38,.5],[0,.5]];
const GAP=.5,OPEN=[Math.PI/2+GAP,Math.PI/2+Math.PI*2-GAP];
const SH={SPH:lathe(SPHp,14),RC:lathe(RCp,12),TAP:lathe(TAPp,12),
  TAPO:lathe([[.42,-.5],[.47,-.1],[.5,.3],[.46,.45],[.32,.52]],12,OPEN[0],OPEN[1]),
  FLO:lathe([[.5,-.5],[.47,-.2],[.41,.25],[.37,.5]],14,OPEN[0],OPEN[1])};
const mk=a=>({b:buf(a),n:a.length/10});
const PB={b:CUBE,n:36},PS=mk(SH.SPH),PR=mk(SH.RC),PT=mk(SH.TAP),PTO=mk(SH.TAPO),PFO=mk(SH.FLO);
function sprim(a,sh,x,y,z,w,h,d,c,e){c=H(c);for(let i=0;i<sh.length;i+=10){let nx=sh[i+3]/w,ny=sh[i+4]/h,nz=sh[i+5]/d;const l=Math.hypot(nx,ny,nz)||1;
  a.push(x+sh[i]*w,y+sh[i+1]*h,z+sh[i+2]*d,nx/l,ny/l,nz/l,c[0],c[1],c[2],e||0)}}

/* ---------- město ---------- */
const NEON=['#ff2bd6','#19e6ff','#ffcc33','#ff3b5b','#8a5bff','#2bff9a'];
const BLD=['#150f26','#191230','#100c1e','#1a1428'];
let CH=[],LIGHTS=[],VENTS=[],CHZ=40;
const chi=z=>Math.max(0,Math.floor((8-z)/CHZ));
function chunk(z){const i=chi(z);while(CH.length<=i)CH.push({g:[],w:[],r:[],s:[]});return CH[i]}
function glyphs(a,x,y,z,n,c,vert,face){ // neonové „písmo“ z čárek
  for(let i=0;i<n;i++){const s=hash(x*7+z*3+i*11+y);
    const gx=vert?0:(i-(n-1)/2)*.5,gy=vert?-i*.55:0;
    const bars=[[0,.18,.32,.05],[0,-.18,.32,.05],[-.14,0,.05,.4],[.14,0,.05,.4],[0,0,.3,.05],[0,0,.05,.4]];
    for(let k=0;k<bars.length;k++)if(hash(s*31+k)>.45){const b=bars[k];
      if(face==='z')box(a,x+gx+b[0],y+gy+b[1],z,b[2],b[3],.06,c,1);else box(a,x,y+gy+b[1],z+gx+b[0],.06,b[3],b[2],c,1)}}}
function buildWorld(n,end){
  CH.forEach(c=>{for(const b of[c.vb,c.gb,c.rb,c.sb])if(b)gl.deleteBuffer(b)});CH=[];LIGHTS=[];VENTS=[];
  const zf=12,zb=end-40;
  for(let z=zf;z>zb;z-=CHZ){const c=chunk(z-1),zc=z-CHZ/2;
    box(c.r,0,-.05,zc,12,.1,CHZ,'#15121f');
    for(const s of[-1,1]){box(c.s,s*7.5,.07,zc,3,.14,CHZ,'#2b2540');box(c.g,s*6.02,.08,zc,.06,.16,CHZ,'#3a3356')}
    for(let k=0;k<5;k++){const h=hash(z*3+k);box(c.r,(hash(z+k*7)-.5)*9,-.045,zc+(h-.5)*CHZ,1+h*2.5,.1,1+hash(k+z)*3,h>.5?'#1b1726':'#120f1a')}}
  for(let z=zf;z>zb;z-=6){const c=chunk(z);box(c.g,0,.012,z,.14,.02,2.6,'#9a96c0',.35);gFlat(c.w,0,.03,z,.25,1.5,'#9a96c0',.08)}
  // budovy
  for(const s of[-1,1]){let z=zf;let i=0;
    while(z>zb){i++;const seed=s*1000+i*17+n*3,bw=6+hash(seed)*8,hgt=8+hash(seed+1)*26,zc=z-bw/2,c=chunk(zc),col=BLD[Math.floor(hash(seed+2)*BLD.length)];
      box(c.g,s*(9+4),hgt/2,zc,8,hgt,bw-.3,col);
      const fx=s*8.98;
      for(let y=4.2;y<hgt-1;y+=2.6)for(let k=-bw/2+1.2;k<bw/2-.8;k+=1.6){const h=hash(seed*13+y*7+k*3);
        if(h>.58)box(c.g,fx,y,zc+k,.05,1.1,.8,h>.93?'#7fe9ff':h>.85?'#ff9fe8':'#ffd27a',.35+.4*hash(h*99))}
      // výloha / roleta
      const nc=NEON[Math.floor(hash(seed+5)*NEON.length)];
      if(hash(seed+6)>.4){box(c.g,fx,1.5,zc,.05,2.2,bw*.65,nc,.22);
        box(c.g,fx-s*.02,2.65,zc,.06,.06,bw*.65,nc,1);box(c.g,fx-s*.02,.38,zc,.06,.06,bw*.65,nc,1);
        gFlat(c.w,s*5.8,.03,zc,1.4,bw*.35,nc,.16);LIGHTS.push({x:s*7.6,y:1.6,z:zc,c:H(nc),i:1.3})}
      else{box(c.g,fx,1.3,zc,.05,2.4,bw*.6,'#2a2638');for(let y=.3;y<2.5;y+=.2)box(c.g,fx-s*.03,y,zc,.02,.04,bw*.6,'#3a3650')}
      // klimatizace
      if(hash(seed+7)>.5)box(c.g,fx-s*.35,3.5+hash(seed+8)*4,zc+bw*.25,.7,.6,1,'#2c2c36');
      // svislá neonová cedule (míří ke kameře)
      if(hash(seed+9)>.35){const y=5+hash(seed+10)*5,len=3+Math.floor(hash(seed+11)*3),sx=s*7.9,c2=NEON[Math.floor(hash(seed+12)*NEON.length)];
        box(c.g,sx,y-(len-1)*.275,zc,1.1,len*.55+.4,.14,'#0d0a16');
        glyphs(c.g,sx,y,zc+.09,len,c2,true,'z');
        box(c.g,sx-.52,y-(len-1)*.275,zc+.09,.05,len*.55+.4,.04,c2,1);box(c.g,sx+.52,y-(len-1)*.275,zc+.09,.05,len*.55+.4,.04,c2,1);
        gHalo(c.w,sx,y-(len-1)*.275,zc+.2,len*.55,c2,.28);gFlat(c.w,sx*.75,.03,zc+1.5,.8,2.4,c2,.22);
        LIGHTS.push({x:sx-s*.6,y:y-1,z:zc+.6,c:H(c2),i:2.2})}
      // vodorovná cedule na fasádě
      else if(hash(seed+13)>.3){const y=4+hash(seed+14)*3,c2=NEON[Math.floor(hash(seed+15)*NEON.length)];
        glyphs(c.g,fx-s*.05,y,zc,4,c2,false,'x');gHalo(c.w,fx-s*.4,y,zc,1.4,c2,.18);LIGHTS.push({x:fx-s*1,y:y,z:zc,c:H(c2),i:1.6})}
      // popelnice, sloupky, pára
      if(hash(seed+16)>.6){box(c.g,s*8.2,.6,zc+bw*.3,.9,1.1,1.5,'#22313a');box(c.g,s*8.2,1.2,zc+bw*.3,1,.08,1.6,'#2e4552')}
      if(hash(seed+17)>.7)VENTS.push({x:s*(4+hash(seed+18)*1.5),z:zc});
      z-=bw;}}
  // sloupky a lampy
  for(let z=zf-4,i=0;z>zb;z-=16,i++){const s=i%2?1:-1,c=chunk(z);
    sprim(c.g,SH.RC,s*6.5,2.8,z,.16,5.6,.16,'#1c1c26');sprim(c.g,SH.RC,s*6.5,.15,z,.3,.3,.3,'#1c1c26');box(c.g,s*6,5.55,z,1.1,.1,.12,'#1c1c26');box(c.g,s*5.45,5.45,z,.6,.08,.28,'#e6f7ff',1);
    gHalo(c.w,s*5.45,5.4,z,1.3,'#cfefff',.35);gFlat(c.w,s*5.2,.03,z+1.6,.9,3.2,'#cfefff',.13);
    LIGHTS.push({x:s*5.3,y:5.1,z,c:[1,.92,.8],i:2.6});
    gq(c.w,[[s*5.45-.25,5.35,z],[s*5.45+.25,5.35,z],[s*5.45+1.7,.05,z],[s*5.45-1.7,.05,z]],[[0,-1],[0,1],[0,1],[0,-1]],'#cfe8ff',.055,1);
    for(const q of[-1.5,1.5]){sprim(c.g,SH.RC,-s*6.3,.45,z+q,.18,.9,.18,'#ffcc33');sprim(c.g,SH.RC,-s*6.3,.55,z+q,.19,.12,.19,'#111111');sprim(c.g,SH.SPH,-s*6.3,.9,z+q,.18,.1,.18,'#ffcc33')}}
  // východ
  {const c=chunk(end-1);for(const s of[-1,1])box(c.g,s*6,2.5,end-1,.3,5,.3,'#2bff9a',1);box(c.g,0,5,end-1,12.3,.3,.3,'#2bff9a',1);
    gHalo(c.w,0,3,end-.6,5,'#2bff9a',.22);LIGHTS.push({x:0,y:3,z:end,c:[.2,1,.6],i:3})}
  // panorama v dálce
  for(let k=0;k<40;k++){const z=zf-k*9,c=chunk(z);for(const s of[-1,1]){const h=20+hash(k*7+s)*40;box(c.g,s*(30+hash(k+s*3)*20),h/2,z,8,h,8,'#120d22');
    if(hash(k*3+s)>.5)box(c.g,s*(26+hash(k+s*3)*20),h,z,.1,1.4,.1,'#ff3b5b',1)}}
  for(const c of CH){c.vb=buf(c.g);c.nv=c.g.length/10;c.gb=buf(c.w);c.ng=c.w.length/10;c.rb=buf(c.r);c.nr=c.r.length/10;c.sb=buf(c.s);c.ns=c.s.length/10;c.g=c.w=c.r=c.s=null}
}

/* ---------- dynamické kreslení ---------- */
let VP=M(),V=M(),P=M(),cam=[0,6,10],camT=[0,1,0];
const TMP=M();
let bound=null;
function dprim(P,x,y,z,w,h,d,c,e,fl){if(bound!==P){gl.bindBuffer(gl.ARRAY_BUFFER,P.b);setAttrs(PM,10,ATT);bound=P}
  TMP.set(cur());tr(TMP,x,y,z);scl(TMP,w,h,d);gl.uniformMatrix4fv(PM.u.uM,false,TMP);gl.uniform3f(PM.u.uS,w,h,d);
  const k=H(c);gl.uniform3f(PM.u.uCol,k[0],k[1],k[2]);gl.uniform1f(PM.u.uE,e||0);gl.uniform1f(PM.u.uFl,fl||0);gl.drawArrays(gl.TRIANGLES,0,P.n)}
function dbox(x,y,z,w,h,d,c,e,fl){dprim(PB,x,y,z,w,h,d,c,e,fl)}
function ds(x,y,z,w,h,d,c,e,fl){dprim(PS,x,y,z,w,h,d,c,e,fl)}
function dr(x,y,z,w,h,d,c,e,fl){dprim(PR,x,y,z,w,h,d,c,e,fl)}
function dl(x,y,z,w,h,d,c,e,fl){dprim(PT,x,y,z,w,h,d,c,e,fl)}
let GD=new Float32Array(80000),gn=0,SD=new Float32Array(8000),sn=0;
let MIR=false,GORE=true;
function gv(x,y,z,u,v,c,a,k){if(MIR)return;if(gn+10>GD.length){const n=new Float32Array(GD.length*2);n.set(GD);GD=n}GD[gn++]=x;GD[gn++]=y;GD[gn++]=z;GD[gn++]=u;GD[gn++]=v;GD[gn++]=c[0];GD[gn++]=c[1];GD[gn++]=c[2];GD[gn++]=a;GD[gn++]=k}
function quad(P4,UV,c,a,k){c=typeof c==='string'?H(c):c;for(const i of[0,1,2,0,2,3]){const p=P4[i];gv(p[0],p[1],p[2],UV[i][0],UV[i][1],c,a,k)}}
function halo(x,y,z,s,c,a){const rx_=V[0]*s,ry_=V[4]*s,rz_=V[8]*s,ux=V[1]*s,uy=V[5]*s,uz=V[9]*s;
  quad([[x-rx_-ux,y-ry_-uy,z-rz_-uz],[x+rx_-ux,y+ry_-uy,z+rz_-uz],[x+rx_+ux,y+ry_+uy,z+rz_+uz],[x-rx_+ux,y-ry_+uy,z-rz_+uz]],UVQ,c,a,0)}
function seg(a0,b0,w,c,al){const dx=b0[0]-a0[0],dy=b0[1]-a0[1],dz=b0[2]-a0[2],mx=(a0[0]+b0[0])/2-cam[0],my=(a0[1]+b0[1])/2-cam[1],mz=(a0[2]+b0[2])/2-cam[2];
  let sx=dy*mz-dz*my,sy=dz*mx-dx*mz,sz=dx*my-dy*mx;const l=Math.hypot(sx,sy,sz)||1;sx*=w/l;sy*=w/l;sz*=w/l;
  quad([[a0[0]-sx,a0[1]-sy,a0[2]-sz],[b0[0]-sx,b0[1]-sy,b0[2]-sz],[b0[0]+sx,b0[1]+sy,b0[2]+sz],[a0[0]+sx,a0[1]+sy,a0[2]+sz]],[[0,-1],[0,-1],[0,1],[0,1]],c,al,1)}
function adisc(x,y,z,r,c,a,bill){if(MIR)return;if(sn+60>SD.length){const n=new Float32Array(SD.length*2);n.set(SD);SD=n}c=H(c);
  for(const i of[0,1,2,0,2,3]){const u=UVQ[i];let px,py,pz;if(bill){px=x+(V[0]*u[0]+V[1]*u[1])*r;py=y+(V[4]*u[0]+V[5]*u[1])*r;pz=z+(V[8]*u[0]+V[9]*u[1])*r}else{px=x+u[0]*r;py=y;pz=z+u[1]*r}
    SD[sn++]=px;SD[sn++]=py;SD[sn++]=pz;SD[sn++]=u[0];SD[sn++]=u[1];SD[sn++]=c[0];SD[sn++]=c[1];SD[sn++]=c[2];SD[sn++]=a;SD[sn++]=bill?0:3}}
function flat(x,z,r,c,a,k){quad([[x-r,.03,z-r],[x+r,.03,z-r],[x+r,.03,z+r],[x-r,.03,z+r]],UVQ,c,a,k)}
function shadow(x,z,r,a){if(MIR)return;if(sn+60>SD.length){const n=new Float32Array(SD.length*2);n.set(SD);SD=n}
  for(const i of[0,1,2,0,2,3]){const u=UVQ[i];SD[sn++]=x+u[0]*r;SD[sn++]=.025;SD[sn++]=z+u[1]*r;SD[sn++]=u[0];SD[sn++]=u[1];SD[sn++]=0;SD[sn++]=0;SD[sn++]=0;SD[sn++]=a;SD[sn++]=3}}

/* ---------- postavy ---------- */
const C={pants:'#23222c',coat:'#18181f',hood:'#26252e',skin:'#c39274',blk:'#101013',navy:'#283049',yel:'#e8a01c',wht:'#e6e4e0',metal:'#8d96a3',glove:'#1c1c22'};
let tipW=null,baseW=null;
function weapon(k,w,main){
  const L=k==='hammer'?.9:k==='scythe'?1.25:k==='twin'?.6:k==='red'?1.15:1.0;
  if(k==='hammer'){dr(0,-L/2,0,.06,L,.06,'#2a2a30');dr(0,-L,0,.3,.36,.3,'#3a3320');dr(0,-L+.1,0,.32,.05,.32,w.c,1);dr(0,-L-.1,0,.32,.05,.32,w.c,1)}
  else if(k==='scythe'){dr(0,-L/2+.2,0,.05,L+.4,.05,'#24202e');push();tr(cur(),0,-L,.3);rx(cur(),.25);dbox(0,0,0,.025,.1,.62,w.c2,1);pop();
    push();tr(cur(),0,-L-.17,.75);rx(cur(),.9);dbox(0,0,0,.025,.08,.36,w.c2,1);pop()}
  else{dr(0,-.08,0,.05,.22,.05,'#26262c');dr(0,-.2,0,.14,.025,.12,'#c9b26a');dbox(0,-.21-L/2,0,.025,L,.06,w.c2,1)}
  if(main){baseW=xf(cur(),0,-.22,0);tipW=xf(cur(),0,k==='scythe'?-L-.3:-.2-L,k==='scythe'?.8:0)}
  else{const a=xf(cur(),0,-.22,0),b=xf(cur(),0,-.2-L,0);seg(a,b,.06,w.c,.7)}
}
// noha: stehno, lýtko, bota (pivot v kyčli)
function legP(x,a,knee,pc,shoe,sole,fl){push();tr(cur(),x,1,0);rx(cur(),a);dl(0,-.24,0,.18,.5,.19,pc,0,fl);
  tr(cur(),0,-.47,0);rx(cur(),knee);dl(0,-.22,0,.145,.46,.155,pc,0,fl);ds(0,-.465,.07,.16,.14,.32,shoe,0,fl);dr(0,-.535,.07,.17,.05,.33,sole,0,fl);pop()}
function drawHero(p,t){
  const sp_=Math.hypot(p.vx,p.vz),run=p.ground&&sp_>.6,sw=run?Math.sin(p.walk):0,air=!p.ground,w=wp();
  const fl=(p.inv>0&&p.dash<=0&&Math.floor(t*20)%2)?.35:0;
  push();tr(cur(),p.x,p.y+(run?Math.abs(Math.cos(p.walk))*.05:0),p.z);ry(cur(),p.yaw);if(run)rx(cur(),.1);
  for(const s of[-1,1]){const a=air?-.5*s:sw*.75*-s;legP(s*.11,a,air?.8:(run?Math.max(0,-a)*1.3+.1:.05),C.pants,C.yel,C.wht,fl)}
  const br=Math.sin(t*2)*.008;
  ds(0,1.0,0,.37,.22,.25,C.pants,0,fl);
  dl(0,1.27+br,0,.42,.56,.26,C.hood,0,fl);
  push();tr(cur(),0,1.33+br,.13);rz(cur(),Math.PI/4);dbox(0,0,0,.09,.09,.012,'#a24bff',1);pop();
  dr(0,.99,.005,.39,.07,.25,C.wht,0,fl);for(let k=0;k<4;k++)dbox(-.13+k*.09,.99,.13,.04,.025,.005,'#111111');
  // kabát otevřený vpředu + šos, který vlaje
  dprim(PTO,0,1.24+br,-.005,.52,.64,.34,C.coat,0,fl);
  dprim(PTO,0,1.57+br,-.02,.37,.12,.31,C.coat,0,fl);
  push();tr(cur(),0,.93,-.01);rx(cur(),-(run?.28+sw*.08:.03)-(p.dash>0?.5:0)-(air?.25:0));dprim(PFO,0,-.27,0,.58,.56,.42,C.coat,0,fl);pop();
  for(const s of[-1,1])ds(s*.24,1.5+br,0,.18,.15,.21,C.coat,0,fl);
  dr(0,1.3+br,-.22,.31,.4,.14,'#1f2026',0,fl);
  // hlava: kulich, šátek, oči
  push();tr(cur(),0,br,0);dr(0,1.58,0,.11,.1,.11,C.skin,0,fl);ds(0,1.73,.01,.235,.285,.255,C.skin,0,fl);
  ds(0,1.82,-.005,.262,.2,.272,C.blk,0,fl);dr(0,1.77,-.003,.268,.06,.278,'#1d1d24',0,fl);
  ds(0,1.655,.022,.25,.16,.262,C.navy,0,fl);for(let k=0;k<4;k++)ds(-.08+k*.055,1.66+(k%2)*.025,.15,.02,.02,.008,'#5a6390');
  ds(-.055,1.735,.122,.045,.02,.015,'#ffffff',.35);ds(.055,1.735,.122,.045,.02,.015,'#ffffff',.35);
  ds(-.055,1.737,.13,.016,.016,.008,'#111111');ds(.055,1.737,.13,.016,.016,.008,'#111111');pop();
  // kyber paže (levá = +x)
  push();tr(cur(),.3,1.48+br,0);
  if(p.zap>0)rx(cur(),-1.5);else rx(cur(),-sw*.6+.05);rz(cur(),.08);
  dl(0,-.15,0,.13,.32,.14,C.metal,0,fl);dbox(.066,-.15,0,.01,.22,.04,'#19e6ff',1);ds(0,-.31,0,.11,.1,.11,'#5d6573',0,fl);
  tr(cur(),0,-.31,0);rx(cur(),p.zap>0?0:-.35);
  dl(0,-.14,0,.115,.28,.12,'#7b8594',0,fl);dbox(.058,-.14,0,.01,.18,.035,'#19e6ff',1);ds(0,-.31,0,.12,.12,.12,'#3a404c',0,fl);
  const hand=xf(cur(),0,-.33,0);
  if(D.w==='twin'){push();tr(cur(),0,-.3,0);rx(cur(),-.4);weapon('twin',WP.twin,false);pop()}
  pop();
  if(p.zap>0||Math.random()<.05)for(let k=0;k<2;k++)seg(hand,[hand[0]+rnd(-.2,.2),hand[1]+rnd(-.3,0),hand[2]+rnd(-.2,.2)],.025,'#ffe066',.9);
  // pravá paže se zbraní (-x)
  push();tr(cur(),-.3,1.48+br,0);
  if(p.atk>0){const ph=1-p.atk/p.atkT,e=ph<.5?2*ph*ph:1-Math.pow(-2*ph+2,2)/2;
    if(p.fin){ry(cur(),.15);rx(cur(),-2.9+e*2.7)}else{const dir=p.atkN%2?-1:1;ry(cur(),dir*(1.7-e*3.4));rx(cur(),-1.45)}}
  else rx(cur(),-.25+sw*.5);
  dl(0,-.15,0,.13,.32,.14,C.coat,0,fl);tr(cur(),0,-.31,0);rx(cur(),p.atk>0?0:-.25);dl(0,-.14,0,.115,.28,.12,C.coat,0,fl);
  tr(cur(),0,-.3,0);ds(0,0,0,.11,.12,.11,C.glove,0,fl);
  if(p.atk<=0)rx(cur(),-.7);
  weapon(D.w,w,true);pop();
  pop();
  shadow(p.x,p.z,.55,.55);
  if(tipW){seg(baseW,tipW,D.w==='hammer'?.14:.09,w.c,.55);halo(tipW[0],tipW[1],tipW[2],.28,w.c,.35)}
  halo(p.x+Math.sin(p.yaw)*.13,p.y+1.33,p.z+Math.cos(p.yaw)*.13,.11,'#a24bff',.5);
}
const RED='#6e0008';
const STY={thug:{body:'#2a1a2e',leg:'#1c1520',head:'#201622',shoe:'#151515'},gun:{body:'#2a3242',leg:'#1b2029',head:'#323b4c',shoe:'#121212'},
  brute:{body:'#3a2412',leg:'#21170f',head:'#2c1c10',shoe:'#151515'},enforcer:{body:'#2e3348',leg:'#1c1f2c',head:'#232638',shoe:'#14161f'},
  blade:{body:'#141018',leg:'#0f0c12',head:'#1a1218',shoe:'#0c0c0c'}};
function drawMan(e,t){
  const dead=e.dead,st=e.st,fl=!dead&&e.hitT>0?.6:0,kind=e.kind||e.type,S=STY[kind]||STY.thug,cut=e.cut||{},boss=e.boss;
  const sw=!dead&&Math.hypot(e.vx,e.vz)>.4?Math.sin(e.t*9):0,sc=e.sc||1;
  const sink=dead&&e.dieT>7?(e.dieT-7)*.5:0;
  push();tr(cur(),e.x,e.y-sink,e.z);ry(cur(),dead?e.fy:e.yaw);if(sc!==1)scl(cur(),sc,sc,sc);
  if(dead){const f=Math.min(1,e.dieT/.55);rx(cur(),-f*f*1.48);tr(cur(),0,f*.12,0)}
  const heavy=kind==='enforcer'||kind==='brute';
  for(const s of[-1,1]){if(cut[s<0?'legR':'legL']){ds(s*.11,.98,0,.16,.07,.18,RED,.15);continue}
    legP(s*.11,dead?.1:sw*.6*s,dead?.1:Math.max(0,-sw*.6*s)*1.1+.05,S.leg,S.shoe,'#2a2a2a',fl)}
  ds(0,1.0,0,.37,.22,.25,S.leg,0,fl);
  dl(0,1.27,0,heavy?.52:.43,.58,heavy?.34:.27,S.body,0,fl);
  if(kind==='gun')dbox(0,1.34,.14,.4,.04,.02,'#ff8a1f',1);
  if(kind==='enforcer'){ds(0,1.3,.17,.18,.18,.06,'#ff2bd6',1);for(const s of[-1,1])ds(s*.32,1.55,0,.3,.22,.34,'#3a4058',0,fl)}
  if(kind==='blade'){push();tr(cur(),0,.93,0);rx(cur(),dead?0:-.15-(e.st==='dash'?.5:0));dprim(PFO,0,-.3,0,.62,.62,.46,'#0e0b10',0,fl);pop();
    dprim(PTO,0,1.25,0,.5,.62,.34,'#0e0b10',0,fl);dr(0,1.56,.02,.3,.08,.3,'#9a0014',.25,fl)}
  if(kind==='thug'||kind==='brute')dprim(PTO,0,1.24,0,heavy?.56:.47,.62,heavy?.38:.31,S.body,0,fl);
  if(cut.head)ds(0,1.57,0,.15,.06,.15,RED,.18);
  else{dr(0,1.58,0,.11,.1,.11,'#6b4a3a',0,fl);
    if(kind==='thug'||kind==='brute'){ds(0,1.73,0,.25,.29,.26,'#5a3d30',0,fl);ds(0,1.75,-.025,.3,.34,.3,S.head,0,fl);dr(0,1.72,.11,.19,.05,.06,dead?'#331018':e.col,dead?0:1)}
    else if(kind==='blade'){ds(0,1.73,0,.25,.29,.26,'#1a1214',0,fl);ds(0,1.7,.07,.22,.22,.14,'#2a0a0e',0,fl);
      ds(-.05,1.74,.14,.05,.02,.02,dead?'#331018':'#ff1a2a',dead?0:1);ds(.05,1.74,.14,.05,.02,.02,dead?'#331018':'#ff1a2a',dead?0:1);dr(0,1.8,0,.27,.04,.27,'#9a0014',.3)}
    else{ds(0,1.74,0,.27,.31,.28,S.head,0,fl);dr(0,1.73,.11,.21,.06,.07,dead?'#331018':e.col,dead?0:1)}}
  // pravá paže (se zbraní)
  if(cut.armR)ds(-.3,1.46,0,.06,.15,.15,RED,.15);
  else{push();tr(cur(),-.32,1.48,0);
    if(dead)rx(cur(),-2.6);
    else if(kind==='blade'){if(st==='wind'||st==='combo'&&e.ct<.3)rx(cur(),-2.6);else if(st==='dash'||st==='combo')rx(cur(),-1.3);else rx(cur(),-.5)}
    else if(kind==='thug'||kind==='brute'||e.disarmed){if(st==='wind')rx(cur(),-2.6);else if(st==='hit')rx(cur(),-.6);else rx(cur(),.2+sw*.4)}
    else if(kind==='enforcer')rx(cur(),st==='spread'?-1.5:st==='slam'?(e.t<.8?-2.8:-.3):-.3);else rx(cur(),-1.5);
    dl(0,-.15,0,heavy?.2:.13,.32,heavy?.2:.14,S.body,0,fl);tr(cur(),0,-.31,0);dl(0,-.14,0,heavy?.18:.115,.28,heavy?.18:.12,S.body,0,fl);
    tr(cur(),0,-.3,0);ds(0,0,0,.11,.12,.11,'#1b1b1f',0,fl);
    if(kind==='thug'||kind==='brute')dr(0,-.25,.0,.05,.6,.05,'#7d7d8a');
    else if(kind==='gun'){dbox(0,-.05,.12,.08,.12,.36,'#111111');dbox(0,-.05,.31,.035,.035,.06,'#ff8a1f',st==='wind'?1:.3)}
    else if(kind==='enforcer'){dr(0,-.12,0,.3,.3,.3,'#14161f')}
    else if(kind==='blade'){rx(cur(),-.6);weapon('red',{c:'#ff1a2a',c2:'#ffd0d4'},false)}
    pop()}
  if(cut.armL)ds(.3,1.46,0,.06,.15,.15,RED,.15);
  else{push();tr(cur(),.32,1.48,0);rx(cur(),dead?-2.3:-sw*.4+(kind==='enforcer'?-.3:0));
    dl(0,-.15,0,heavy?.2:.13,.32,heavy?.2:.14,S.body,0,fl);tr(cur(),0,-.31,0);dl(0,-.14,0,heavy?.18:.115,.28,heavy?.18:.12,S.body,0,fl);tr(cur(),0,-.3,0);ds(0,0,0,.11,.12,.11,'#1b1b1f',0,fl);pop()}
  pop();
  if(!dead){shadow(e.x,e.z,.5*sc,.5);
    if(kind==='enforcer')halo(e.x+Math.sin(e.yaw)*.4,1.3*sc,e.z+Math.cos(e.yaw)*.4,.5,'#ff2bd6',st!=='walk'?.9:.5);
    if(kind==='blade'&&st==='wind'&&e.next==='dash')seg([e.x,.05,e.z],[e.x+e.cdx*11,.05,e.z+e.cdz*11],.35,'#ff1a2a',.5+.3*Math.sin(t*30));
    if(st==='wind'||(boss&&st!=='walk'&&kind!=='blade'))flat(e.x,e.z,boss?1.2*sc:1.1,'#ff3b5b',.6+.3*Math.sin(t*30),2)}
}
function drawPart(q){
  push();tr(cur(),q.x,q.y,q.z);ry(cur(),q.ay);rx(cur(),q.ax);rz(cur(),q.az);if(q.sc!==1)scl(cur(),q.sc,q.sc,q.sc);
  if(q.k==='head'){ds(0,0,0,.25,.29,.26,'#5a3d30');if(q.thug)ds(0,.02,-.025,.3,.34,.3,'#201622');ds(0,-.15,0,.14,.05,.14,RED,.18)}
  else if(q.k==='arm'){dl(0,.05,0,.13,.32,.14,q.body);dl(0,-.2,0,.11,.26,.12,q.body);ds(0,-.36,0,.11,.12,.11,'#1b1b1f');ds(0,.21,0,.14,.05,.15,RED,.18)}
  else if(q.k==='leg'){dl(0,.2,0,.18,.5,.19,q.leg);dl(0,-.25,0,.145,.44,.155,q.leg);ds(0,-.5,.07,.16,.14,.32,'#151515');ds(0,.46,0,.17,.05,.19,RED,.18)}
  else{dr(0,0,0,.25,.08,.2,'#2c3146');ds(.08,.05,0,.06,.06,.06,'#ff2bd6',q.t>12?1:0)}
  pop();
}
function drawDrone(e,t){
  const fl=e.hitT>0?.6:0;
  push();tr(cur(),e.x,e.y,e.z);ry(cur(),e.yaw);
  ds(0,0,0,.72,.22,.72,'#1d2030',0,fl);dr(0,.1,0,.36,.12,.36,'#2c3146',0,fl);
  for(const[a,b]of[[1,1],[1,-1],[-1,1],[-1,-1]]){push();tr(cur(),a*.3,.04,b*.3);ry(cur(),Math.atan2(a,b));dr(0,0,.1,.06,.06,.3,'#2c3146');pop();
    push();tr(cur(),a*.42,.12,b*.42);ry(cur(),t*40);dbox(0,0,0,.5,.008,.05,'#9999aa');pop()}
  ds(0,0,.33,.16,.1,.06,'#ff2bd6',1);pop();
  halo(e.x+Math.sin(e.yaw)*.36,e.y,e.z+Math.cos(e.yaw)*.36,.25,'#ff2bd6',.6);
  shadow(e.x,e.z,.45,.3);flat(e.x,e.z,.6,'#ff2bd6',.12,0);
}
function drawMother(e,t){
  const fl=e.hitT>0?.5:0,pulse=.6+.4*Math.sin(t*4);
  push();tr(cur(),e.x,e.y,e.z);ry(cur(),e.yaw);
  ds(0,0,0,2.4,.9,2.4,'#1b1e2c',0,fl);ds(0,.35,0,1.4,.6,1.4,'#262a3c',0,fl);dr(0,-.05,0,2.7,.1,2.7,'#ff2bd6',pulse);
  for(let k=0;k<4;k++){push();ry(cur(),k*Math.PI/2+.785);dr(0,0,1.5,.16,.16,1.1,'#2c3146',0,fl);push();tr(cur(),0,.18,1.95);ry(cur(),t*30);dbox(0,0,0,1.3,.02,.1,'#9999aa');pop();pop()}
  ds(0,-.1,1.05,.6,.5,.3,e.st==='wind'?'#ffffff':'#ff1a2a',1);pop();
  halo(e.x+Math.sin(e.yaw)*1.1,e.y-.1,e.z+Math.cos(e.yaw)*1.1,.8,'#ff1a2a',.7);
  halo(e.x,e.y-.4,e.z,1.6,'#ff2bd6',.25*pulse);
  shadow(e.x,e.z,1.4,.45);flat(e.x,e.z,2.2,'#ff2bd6',.15,0);
}
/* ---------- herní logika ---------- */
const angd=(a,b)=>{let d=a-b;while(d>Math.PI)d-=Math.PI*2;while(d<-Math.PI)d+=Math.PI*2;return d};
const turn=(a,b,m)=>{const d=angd(b,a);return a+clamp(d,-m,m)};
const reach3=()=>wp().reach/40+.25;
const KB={u:0,d:0,l:0,r:0},J={x:0,y:0};
const KMAP={KeyW:'u',ArrowUp:'u',KeyS:'d',ArrowDown:'d',KeyA:'l',ArrowLeft:'l',KeyD:'r',ArrowRight:'r'};
addEventListener('keydown',e=>{if(play3d&&KMAP[e.code]&&e.target.tagName!=='INPUT'){KB[KMAP[e.code]]=1;e.preventDefault()}});
addEventListener('keyup',e=>{if(KMAP[e.code])KB[KMAP[e.code]]=0});
// joystick
const joy=document.createElement('div');joy.id='joy';
joy.style.cssText='position:fixed;left:0;bottom:0;width:48%;height:62%;z-index:4;display:none;touch-action:none';
joy.innerHTML='<div style="position:absolute;width:120px;height:120px;margin:-60px 0 0 -60px;border-radius:50%;border:2px solid #19e6ff88;background:#0d1b2a55;display:none"></div><div style="position:absolute;width:52px;height:52px;margin:-26px 0 0 -26px;border-radius:50%;background:#19e6ff66;box-shadow:0 0 14px #19e6ff;display:none"></div>';
document.body.appendChild(joy);
const jb=joy.children[0],jk=joy.children[1];let jid=null,jo=null;
const jshow=(x,y,kx,ky)=>{const r=joy.getBoundingClientRect();jb.style.left=(x-r.left)+'px';jb.style.top=(y-r.top)+'px';jk.style.left=(kx-r.left)+'px';jk.style.top=(ky-r.top)+'px'};
joy.addEventListener('pointerdown',e=>{e.preventDefault();ac();jid=e.pointerId;jo=[e.clientX,e.clientY];joy.setPointerCapture(jid);jb.style.display=jk.style.display='block';jshow(e.clientX,e.clientY,e.clientX,e.clientY)});
joy.addEventListener('pointermove',e=>{if(e.pointerId!==jid)return;let dx=e.clientX-jo[0],dy=e.clientY-jo[1];const l=Math.hypot(dx,dy),R=55;if(l>R){dx*=R/l;dy*=R/l}
  J.x=dx/R;J.y=dy/R;jshow(jo[0],jo[1],jo[0]+dx,jo[1]+dy)});
const jend=e=>{if(e.pointerId!==jid)return;jid=null;J.x=J.y=0;jb.style.display=jk.style.display='none'};
joy.addEventListener('pointerup',jend);joy.addEventListener('pointercancel',jend);

// obtížnost roste s každou nocí
let DF={hp:1,dmg:1,spd:1,cd:1,wind:1,bs:1};
function setDF(n){const d=n-1;DF={hp:1+.28*d,dmg:1+.17*d,spd:1+Math.min(.5,.045*d),cd:Math.max(.5,1-.055*d),wind:Math.max(.6,1-.045*d),bs:1+Math.min(.6,.035*d)}}
const BOSSES=[{kind:'enforcer',name:'ENFORCER'},{kind:'blade',name:'ČEPEL'},{kind:'mother',name:'MATKA DRONŮ'}];
function spawn3(type,x,z,y,kind){
  const e={type,x,y:y||0,z,vx:0,vz:0,kx:0,kz:0,yaw:0,t:0,st:'walk',hitT:0,swing:-1,cd:rnd(.6,1.6)*DF.cd,r:.42,h:1.85,bob:rnd(0,6),side:Math.random()<.5?-1:1,kind:kind||type};
  if(type==='thug'){Object.assign(e,{hp:180*DF.hp,dmg:70*DF.dmg,spd:rnd(3,3.8)*DF.spd,xp:20,cr:[12,28],col:'#ff2b6b'});
    if(kind==='brute')Object.assign(e,{hp:420*DF.hp,dmg:105*DF.dmg,spd:2.8*DF.spd,xp:45,cr:[30,60],col:'#ffcc33',sc:1.25,r:.55,h:2.3})}
  if(type==='gun')Object.assign(e,{hp:140*DF.hp,dmg:60*DF.dmg,spd:2.6*DF.spd,xp:26,cr:[16,34],col:'#ff8a1f'});
  if(type==='drone')Object.assign(e,{hp:90*DF.hp,dmg:50*DF.dmg,spd:3.6*DF.spd,xp:16,cr:[10,22],col:'#ff2bd6',y:y||5,h:.3,r:.45,fly:true});
  if(type==='boss'){const b={enforcer:{hp:1500,sc:1.9,r:.95,h:3.5,spd:2.3},blade:{hp:1100,sc:1.15,r:.5,h:2.1,spd:4.6},mother:{hp:1250,sc:1,r:1.3,h:.9,spd:2.2,y:3.2,fly:true}}[kind];
    Object.assign(e,b,{hp:b.hp*(1+.42*(G.n-1)),dmg:120*DF.dmg,spd:b.spd*DF.spd,xp:200+60*G.n,cr:[200+40*G.n,320+60*G.n],col:'#ff3b5b',boss:true,cd:2,name:BOSSES.find(q=>q.kind===kind).name})}
  e.max=e.hp;G.E.push(e);if(e.boss)G.bossRef=e;return e}
function startWave3(w,i){
  w.started=true;G.lock={zmin:w.z-11,zmax:w.z+7};
  if(w.boss){const B=BOSSES[(G.n-1)%3];SFX.boss();toast('⚠ '+B.name+' ⚠');spawn3('boss',0,w.z-14,B.kind==='mother'?6:0,B.kind);
    const adds=Math.min(4,Math.floor(G.n/2));for(let k=0;k<adds;k++){const q=spawn3(k%2?'drone':'thug',rnd(-5,5),w.z-12-k,k%2?6:0);q.delay=3+k*2}return}
  const n=G.n,cnt=Math.min(12,2+Math.floor(n*.7)+i);
  for(let k=0;k<cnt;k++){let t='thug',kd;const r=Math.random();if((i>0||n>2)&&r<.3+Math.min(.15,n*.02))t='gun';if(n>=2&&r>.78-Math.min(.15,n*.015))t='drone';
    if(t==='thug'&&n>=4&&Math.random()<Math.min(.4,.07*(n-3)))kd='brute';
    const side=k%3===2,sx=k%2?-8.6:8.6,e=spawn3(t,side?sx:rnd(-6,6),side?w.z-3-rnd(0,5):w.z-13-k*1.2,t==='drone'?6:0,kd);e.delay=k*Math.max(.3,.55*DF.cd)}
}
function nearest(x,z,r,filt){let b=null,bd=r;for(const e of G.E){if(e.dead||e.delay>0||(filt&&!filt(e)))continue;const d=Math.hypot(e.x-x,e.z-z);if(d<bd){bd=d;b=e}}return b}
function bleed(x,y,z,n,ux,uz,sp){
  if(!GORE){for(let i=0;i<n;i++)G.P.push({x,y,z,vx:ux*sp+rnd(-2,2),vy:rnd(0,4),vz:uz*sp+rnd(-2,2),t:rnd(.3,.6),c:'#ff2bd6',s:.07});return}
  for(let i=0;i<n;i++)G.blood.push({x:x+rnd(-.1,.1),y:y+rnd(-.1,.1),z:z+rnd(-.1,.1),vx:ux*sp*rnd(.3,1.4)+rnd(-1.5,1.5),vy:rnd(.5,5),vz:uz*sp*rnd(.3,1.4)+rnd(-1.5,1.5),s:rnd(.04,.11)});
  if(G.blood.length>400)G.blood.splice(0,G.blood.length-400)}
function sparks(x,y,z,n){for(let i=0;i<n;i++)G.P.push({x,y,z,vx:rnd(-5,5),vy:rnd(0,6),vz:rnd(-5,5),t:rnd(.2,.5),c:Math.random()<.5?'#ffe066':'#ffffff',s:.06})}
const PARTPOS={head:[0,1.72,0],armR:[-.33,1.3,0],armL:[.33,1.3,0],legR:[-.12,.6,0],legL:[.12,.6,0]};
function sever(e,k,ux,uz){
  if(!GORE||e.fly||(e.cut&&e.cut[k]))return;e.cut=e.cut||{};e.cut[k]=1;
  const sc=e.boss?1.9:1,lp=PARTPOS[k],c=Math.cos(e.yaw),s=Math.sin(e.yaw);
  const x=e.x+(lp[0]*c+lp[2]*s)*sc,y=e.y+lp[1]*sc,z=e.z+(-lp[0]*s+lp[2]*c)*sc;
  G.parts.push({k:k==='head'?'head':k.startsWith('arm')?'arm':'leg',x,y,z,vx:ux*rnd(2,5)+rnd(-1.5,1.5),vy:rnd(3,6.5),vz:uz*rnd(2,5)+rnd(-1.5,1.5),
    ax:0,ay:e.yaw,az:0,wx:rnd(-9,9),wy:rnd(-6,6),wz:rnd(-9,9),t:14,bl:2.2,sc,thug:e.type==='thug',body:e.boss?'#343a52':e.type==='thug'?'#2a1830':'#283040',leg:e.type==='thug'?'#1b1420':'#1a1e26',r:.13*sc});
  if(G.parts.length>40)G.parts.shift();
  bleed(x,y,z,26,ux,uz,3.5);noise(.15,.16,300);tone(140,.12,'sawtooth',.05,70);
  e.stump=3;if(k==='armR'){e.disarmed=true;e.dmg*=.6}
}
function hurt3(e,dmg,ux,uz,kb,col,src){
  if(e.dead)return;e.hp-=dmg;e.hitT=.15;
  if(!e.boss){e.kx=ux*kb;e.kz=uz*kb;if(e.st==='wind'&&Math.random()<.5){e.st='walk';e.cd=.6}}
  G.T.push({x:e.x,y:e.y+e.h+.3,z:e.z,v:Math.round(dmg),t:1,c:col||'#fff'});
  const hy=e.y+e.h*(e.fly?.5:.62);
  if(e.fly)sparks(e.x,hy,e.z,12);
  else{bleed(e.x,hy,e.z,src==='zap'?5:e.boss?10:16,ux,uz,src==='blunt'?5:3);if(src==='zap')sparks(e.x,hy,e.z,6)}
  SFX.hit();G.shake=Math.max(G.shake,e.boss?5:3);
  const blade=src==='blade';
  if(blade&&!e.boss&&e.hp>0&&e.hp<e.max*.55&&Math.random()<.35)sever(e,Math.random()<.65?'armR':'armL',ux,uz);
  if(e.hp<=0){e.dead=true;G.kills++;
    const c=Math.round(rnd(e.cr[0],e.cr[1])*(1+.1*(G.n-1))),nc=Math.min(8,Math.ceil(c/8));
    for(let i=0;i<nc;i++)G.coins.push({x:e.x,y:e.y+1,z:e.z,vx:rnd(-3,3),vy:rnd(4,7),vz:rnd(-3,3),v:Math.round(c/nc),t:9});
    gainXP(e.xp);
    if(e.fly){sparks(e.x,e.y,e.z,40);for(let i=0;i<3;i++)G.parts.push({k:'metal',x:e.x,y:e.y,z:e.z,vx:rnd(-4,4),vy:rnd(2,5),vz:rnd(-4,4),ax:0,ay:0,az:0,wx:rnd(-9,9),wy:rnd(-9,9),wz:rnd(-9,9),t:14,bl:0,sc:1,r:.05});noise(.3,.2,500)}
    else{e.dieT=0;e.fy=e.yaw;e.kx=ux*kb*1.5;e.kz=uz*kb*1.5;
      bleed(e.x,hy,e.z,e.boss?70:40,ux,uz,4.5);
      if(blade||e.boss){const r=Math.random();if(G.p.fin||r<.4||e.boss)sever(e,'head',ux,uz);if(r>.45)sever(e,r>.75?(Math.random()<.5?'legL':'legR'):'armL',ux,uz)}}
    if(e.boss){G.shake=14;G.bossRef=null;toast('BOSS PORAŽEN')}}
}
function hurtP(d,sx,sz){
  const p=G.p;if(p.inv>0||p.dead)return;
  d=Math.round(d*(1-armor()));p.hp-=d;p.inv=.6;p.hurtT=.25;
  const dx=p.x-sx,dz=p.z-sz,l=Math.hypot(dx,dz)||1;p.vx=dx/l*6;p.vz=dz/l*6;p.vy=3;p.ground=false;
  G.T.push({x:p.x,y:p.y+2.1,z:p.z,v:-d,t:1,c:'#ff3b5b'});bleed(p.x,p.y+1.2,p.z,8,dx/l,dz/l,2.5);G.shake=6;G.flash=.25;SFX.hurt();
  if(p.hp<=0){p.hp=0;p.dead=true;setTimeout(gameOver,900)}
}
function zap3(){
  const p=G.p;SFX.zap();G.shake=5;const n=2+Math.floor(D.up.cyber/3);
  let from=[p.x+Math.sin(p.yaw)*.5,p.y+1.2,p.z+Math.cos(p.yaw)*.5];const hit=[];
  for(let k=0;k<n;k++){let best=null,bd=1e9;
    for(const e of G.E){if(e.dead||e.delay>0||hit.includes(e))continue;const dx=e.x-from[0],dz=e.z-from[2],d=Math.hypot(dx,dz);
      if(k===0&&d>1.5&&Math.abs(angd(Math.atan2(dx,dz),p.yaw))>1.3)continue;if(d<(k?6.5:11)&&d<bd){bd=d;best=e}}
    if(k===0&&!best)best=nearest(p.x,p.z,6);
    const to=best?[best.x,best.y+best.h*.55,best.z]:[from[0]+Math.sin(p.yaw)*6,from[1],from[2]+Math.cos(p.yaw)*6];
    G.bolts.push({a:from,b:to,t:.3});if(!best)break;hit.push(best);
    if(k===0)p.yaw=Math.atan2(best.x-p.x,best.z-p.z);
    hurt3(best,cyberDmg()*(k?.7:1),Math.sin(p.yaw),Math.cos(p.yaw),3,'#ffcc33','zap');from=to}
}
function bullet(x,y,z,tx,ty,tz,spd,dmg,c,big){const dx=tx-x,dy=ty-y,dz=tz-z,l=Math.hypot(dx,dy,dz)||1;G.B.push({x,y,z,vx:dx/l*spd,vy:dy/l*spd,vz:dz/l*spd,dmg,t:2.6,c,big});SFX.shot()}

function newNight3(){
  const n=D.night,segs=Math.min(6,2+Math.floor(n/2)),boss=true,waves=[];setDF(n);
  for(let i=0;i<segs;i++)waves.push({z:-(26+i*32),done:false,started:false});
  if(boss)waves.push({z:-(26+segs*32),boss:true,done:false,started:false});
  const end=waves[waves.length-1].z-24;
  G={is3d:true,n,waves,end,lock:null,
    p:{x:0,y:0,z:4,vx:0,vy:0,vz:0,yaw:Math.PI,hp:maxHP(),en:100,ground:true,atk:0,atkT:.28,atkN:0,combo:0,comboT:0,swing:0,dash:0,dashCd:0,inv:0,zap:0,walk:0,hurtT:0,fin:false},
    E:[],B:[],P:[],T:[],bolts:[],coins:[],rings:[],trail:[],parts:[],blood:[],pools:[],bombs:[],kills:0,crGain:0,xpGain:0,shake:0,revived:false,t:0,bossRef:null,flash:0};
  GORE=D.gore!==false;buildWorld(n,end);cam=[0,3,8];
}

function update3(dt){
  const p=G.p;G.t+=dt;
  for(const k in Q)Q[k]=Math.max(0,Q[k]-dt);
  if(G.shake>0)G.shake=Math.max(0,G.shake-dt*30);if(G.flash>0)G.flash-=dt;
  let mx=J.x,mz=J.y;if(KB.l)mx-=1;if(KB.r)mx+=1;if(KB.u)mz-=1;if(KB.d)mz+=1;
  const ml=Math.hypot(mx,mz);if(ml>1){mx/=ml;mz/=ml}const mv=ml>.18;
  if(!p.dead){
    p.inv-=dt;p.dashCd-=dt;p.comboT-=dt;p.hurtT-=dt;p.zap-=dt;p.en=Math.min(100,p.en+dt*14);
    if(p.dash>0){p.dash-=dt;p.vx=Math.sin(p.yaw)*17;p.vz=Math.cos(p.yaw)*17;
      G.P.push({x:p.x,y:p.y+rnd(.3,1.6),z:p.z,vx:0,vy:0,vz:0,t:.25,c:'#19e6ff',s:.1})}
    else if(p.hurtT<=0){const s=p.atk>0&&p.ground?1.8:6.2,k=Math.min(1,dt*(p.ground?12:5));p.vx+=(mx*s-p.vx)*k;p.vz+=(mz*s-p.vz)*k;
      if(mv&&p.atk<=0)p.yaw=turn(p.yaw,Math.atan2(mx,mz),dt*14)}
    if(Q.j&&p.ground){Q.j=0;p.vy=8.2;p.ground=false;tone(300,.1,'sine',.05,600)}
    if(Q.d&&p.dashCd<=0&&p.dash<=0){Q.d=0;if(mv)p.yaw=Math.atan2(mx,mz);p.dash=.2;p.dashCd=dashCd();p.inv=Math.max(p.inv,.28);SFX.dash()}
    if((Q.a||K.a)&&p.atk<=0){Q.a=0;const w=wp();
      p.combo=p.comboT>0?(p.combo+1)%w.combo:0;p.atk=w.t;p.atkT=w.t;p.atkN=p.combo;p.fin=p.combo===w.combo-1;p.comboT=w.t+.3;p.swing++;SFX.slash();
      if(D.w==='hammer')tone(90,.2,'sawtooth',.08,50);
      const tg=nearest(p.x,p.z,reach3()+3.5);if(tg)p.yaw=Math.atan2(tg.x-p.x,tg.z-p.z);else if(mv)p.yaw=Math.atan2(mx,mz);
      p.vx+=Math.sin(p.yaw)*2.5;p.vz+=Math.cos(p.yaw)*2.5;if(!p.ground)p.vy=Math.max(p.vy,1.5);G.trail.length=0}
    if(Q.s&&p.zap<=0){Q.s=0;if(p.en>=35){p.en-=35;p.zap=.35;zap3()}else toast('MÁLO ENERGIE')}
    if(p.atk>0){p.atk-=dt;const ph=1-p.atk/p.atkT,w=wp();
      if(ph>.25&&ph<.8){const r=reach3()*(p.fin?1.15:1),cone=p.fin?Math.PI:1.3,dmg=bladeDmg()*w.dm*(p.fin?1.6:1);
        for(const e of G.E){if(e.dead||e.swing===p.swing||e.delay>0)continue;const dx=e.x-p.x,dz=e.z-p.z,d=Math.hypot(dx,dz)||.01;
          if(d<r+e.r&&Math.abs(angd(Math.atan2(dx,dz),p.yaw))<cone&&Math.abs((e.y+e.h*.5)-(p.y+1))<2.4){e.swing=p.swing;const dd=dmg*rnd(.9,1.1);
            hurt3(e,dd,dx/d,dz/d,(p.fin?7:4)*(D.w==='hammer'?1.5:1),p.fin?'#ffcc33':w.c2,D.w==='hammer'?'blunt':'blade');if(D.w==='scythe')p.hp=Math.min(maxHP(),p.hp+dd*.05)}}
        if(p.fin&&D.w==='hammer'&&p.quake!==p.swing){p.quake=p.swing;G.shake=10;noise(.3,.15,80);
          G.rings.push({x:p.x,z:p.z,r:.4,max:4.8,sp:13,c:'#ffcc33',own:1,hit:[],dmg:bladeDmg()*.8})}}}
  }
  p.vy-=22*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;
  if(p.y<=0){p.y=0;p.vy=0;p.ground=true}
  if(p.ground&&Math.hypot(p.vx,p.vz)>.5)p.walk+=dt*Math.hypot(p.vx,p.vz)*1.7;
  p.x=clamp(p.x,-8.3,8.3);
  if(G.lock){p.z=clamp(p.z,G.lock.zmin+.8,G.lock.zmax-.8);
    if(G.E.every(e=>e.dead)){const w=G.waves.find(w=>w.started&&!w.done);if(w){w.done=true;G.lock=null;if(!w.boss)toast('ČISTO → POKRAČUJ')}}}
  else{p.z=clamp(p.z,G.end-2,8);const i=G.waves.findIndex(w=>!w.started);
    if(i>=0&&p.z<G.waves[i].z+6)startWave3(G.waves[i],i);
    if(i<0&&G.waves.every(w=>w.done)&&p.z<G.end+1.5)nightWon()}
  // nepřátelé
  for(const e of G.E){if(e.dead)continue;if(e.delay>0){e.delay-=dt;continue}
    e.t+=dt;e.hitT-=dt;e.cd-=dt;
    const dx=p.x-e.x,dz=p.z-e.z,d=Math.hypot(dx,dz)||.01,ux=dx/d,uz=dz/d,k=Math.min(1,dt*5);
    e.yaw=turn(e.yaw,Math.atan2(dx,dz),dt*((e.st==='charge'||e.st==='dash')?0:8));
    let tx=0,tz=0;
    if(e.type==='thug'||e.disarmed){
      if(e.st==='walk'){if(d>1.3*(e.sc||1)){tx=ux*e.spd;tz=uz*e.spd}if(d<1.7*(e.sc||1)&&e.cd<=0&&!p.dead){e.st='wind';e.t=0}}
      else if(e.st==='wind'){if(e.t>.5*DF.wind*(e.kind==='brute'?1.3:1)){e.st='hit';e.t=0;if(d<2.1*(e.sc||1)&&p.y<1.3){hurtP(e.dmg,e.x,e.z);if(e.kind==='brute'){G.shake=8}}}}
      else if(e.st==='hit'&&e.t>.3){e.st='walk';e.cd=rnd(.9,1.6)*DF.cd}}
    else if(e.type==='gun'){
      const want=d>9?1:d<5.5?-1:0;tx=ux*want*e.spd-uz*e.side*1.1;tz=uz*want*e.spd+ux*e.side*1.1;
      if(Math.random()<dt*.4)e.side*=-1;
      if(e.st==='walk'&&e.cd<=0&&d<15&&!p.dead){e.st='wind';e.t=0}
      else if(e.st==='wind'){tx=tz=0;if(e.t>.75*DF.wind){e.st='walk';e.cd=rnd(1.6,2.6)*DF.cd;bullet(e.x+Math.sin(e.yaw)*.6,1.3,e.z+Math.cos(e.yaw)*.6,p.x,1.3,p.z,14*DF.bs,e.dmg,'#ff8a1f')}}}
    else if(e.type==='drone'){
      const hy=2.3+Math.sin(e.t*2+e.bob)*.25;e.y+=(hy-e.y)*Math.min(1,dt*2);
      const want=d>6?1:d<3.5?-1:0;tx=ux*want*e.spd-uz*e.side*2;tz=uz*want*e.spd+ux*e.side*2;
      if(e.cd<=0&&d<11&&!p.dead){e.cd=rnd(1.8,2.8)*DF.cd;bullet(e.x,e.y-.1,e.z,p.x,p.y+1,p.z,11*DF.bs,e.dmg,'#ff2bd6')}}
    else if(e.kind==='blade'){ // ČEPEL: rychlý šermíř
      if(e.st==='walk'){if(d>2){tx=ux*e.spd;tz=uz*e.spd}else{tx=-uz*e.side*2;tz=ux*e.side*2}
        if(e.cd<=0&&!p.dead){e.t=0;e.st='wind';const r=Math.random();e.next=d>4||r<.35?'dash':r<.75?'combo':'stars';e.cdx=ux;e.cdz=uz}}
      else if(e.st==='wind'){if(e.next==='dash'){e.cdx=ux;e.cdz=uz}if(e.t>(e.next==='dash'?.6:.35)*DF.wind){e.st=e.next;e.t=0;e.ct=0;e.cn=0;e.hitOnce=0;e.fired=0}}
      else if(e.st==='dash'){tx=e.cdx*20;tz=e.cdz*20;if(!e.hitOnce&&d<1.4&&p.y<1.5){e.hitOnce=1;hurtP(e.dmg*1.1,e.x,e.z)}
        if(e.t>.38){e.st='walk';e.cd=rnd(.8,1.5)*DF.cd}}
      else if(e.st==='combo'){e.ct+=dt;tx=ux*2;tz=uz*2;if(e.ct>.32*DF.wind){e.ct=0;e.cn++;SFX.slash();if(d<2.4&&p.y<1.5)hurtP(e.dmg*.55,e.x,e.z);if(e.cn>=3){e.st='walk';e.cd=rnd(1,1.7)*DF.cd}}}
      else if(e.st==='stars'){if(!e.fired){e.fired=1;const a0=Math.atan2(dx,dz);for(let q=-2;q<=2;q++){const a=a0+q*.22;bullet(e.x,1.3,e.z,e.x+Math.sin(a)*10,1.3,e.z+Math.cos(a)*10,13*DF.bs,e.dmg*.45,'#ff1a2a')}}
        if(e.t>.5){e.st='walk';e.cd=rnd(.9,1.6)*DF.cd}}}
    else if(e.kind==='mother'){ // MATKA DRONŮ: létá, bombarduje, sestupuje
      const low=e.st==='low',hy=low?1.5:3.2+Math.sin(e.t*1.5)*.3;e.y+=(hy-e.y)*Math.min(1,dt*(low?4:1.5));
      const want=d>7?1:d<4.5?-1:0;tx=ux*want*e.spd-uz*e.side*1.6;tz=uz*want*e.spd+ux*e.side*1.6;
      if(e.st==='walk'&&e.cd<=0&&!p.dead){const r=Math.random();e.t=0;e.fired=0;e.st=r<.35?'bombs':r<.6?'ring':r<.8?'spawn':'low'}
      else if(e.st==='bombs'){tx*=.3;tz*=.3;if(e.t>.3*e.fired+.2&&e.fired<4){e.fired++;const bx=clamp(p.x+p.vx*.5+rnd(-1.5,1.5),-8,8),bz=p.z+p.vz*.5+rnd(-1.5,1.5);G.bombs.push({x:bx,z:bz,r:1.5,t:1*DF.wind,t0:1*DF.wind,dmg:e.dmg*.7});tone(900,.1,'square',.04,500)}
        if(e.fired>=4&&e.t>1.4){e.st='walk';e.cd=rnd(1.2,2)*DF.cd}}
      else if(e.st==='ring'){tx*=.2;tz*=.2;if(e.t>.6&&!e.fired){e.fired=1;for(let q=0;q<14;q++){const a=q/14*Math.PI*2;bullet(e.x,e.y-.2,e.z,e.x+Math.sin(a)*10,1.1,e.z+Math.cos(a)*10,8*DF.bs,e.dmg*.5,'#ff2bd6',1)}}
        if(e.t>1){e.st='walk';e.cd=rnd(1.2,2)*DF.cd}}
      else if(e.st==='spawn'){if(!e.fired){e.fired=1;if(G.E.filter(q=>!q.dead&&q.type==='drone').length<3)for(let q=0;q<2;q++)spawn3('drone',e.x+rnd(-2,2),e.z+rnd(-2,2),e.y)}
        if(e.t>.8){e.st='walk';e.cd=rnd(1,1.8)*DF.cd}}
      else if(e.st==='low'){tx=ux*1.2;tz=uz*1.2;if(e.t>2.6){e.st='walk';e.cd=rnd(1,2)*DF.cd}}}
    else if(e.type==='boss'){
      if(e.st==='walk'){if(d>2.5){tx=ux*e.spd;tz=uz*e.spd}
        if(e.cd<=0&&!p.dead){const r=Math.random();e.t=0;e.fired=0;if(r<.4){e.st='charge';e.cdx=ux;e.cdz=uz}else if(r<.72)e.st='spread';else e.st='slam'}}
      else if(e.st==='charge'){if(e.t<.6){}else{tx=e.cdx*15;tz=e.cdz*15;if(d<1.6&&p.y<1.5)hurtP(e.dmg,e.x,e.z)}
        const out=G.lock&&(e.z<G.lock.zmin+1.2||e.z>G.lock.zmax-1.2)||Math.abs(e.x)>7.6;
        if(e.t>1.5||(out&&e.t>.7)){e.st='walk';e.cd=rnd(1.2,2)*DF.cd}}
      else if(e.st==='spread'){if(e.t>.6&&!e.fired){e.fired=1;const a0=Math.atan2(dx,dz);
          for(let q=-3;q<=3;q++){const a=a0+q*.16;bullet(e.x,2.3,e.z,e.x+Math.sin(a)*10,1.1,e.z+Math.cos(a)*10,10,e.dmg*.6,'#ff2bd6',1)}}
        if(e.t>1.1){e.st='walk';e.cd=rnd(1.2,2.2)*DF.cd}}
      else if(e.st==='slam'){if(e.t>.8&&!e.fired){e.fired=1;G.shake=12;noise(.4,.2,100);
          G.rings.push({x:e.x,z:e.z,r:.8,max:12,sp:8.5,c:'#19e6ff',dmg:e.dmg*.7});
          if(G.E.filter(q=>!q.dead&&q.type==='drone').length<2)spawn3('drone',rnd(-5,5),G.lock?G.lock.zmin+1:e.z-8,6)}
        if(e.t>1.4){e.st='walk';e.cd=rnd(1.4,2.4)*DF.cd}}}
    if((e.boss&&e.st==='charge'&&e.t>=.6)||e.st==='dash'){e.vx=tx;e.vz=tz}else{e.vx+=(tx-e.vx)*k;e.vz+=(tz-e.vz)*k}
    if(e.type==='thug'&&e.st!=='walk'){e.vx*=.8;e.vz*=.8}
    if(G.lock){if(e.z<G.lock.zmin+1)e.vz=Math.max(e.vz,e.spd);else if(e.z>G.lock.zmax-1)e.vz=Math.min(e.vz,-e.spd)}
    e.x+=(e.vx+e.kx)*dt;e.z+=(e.vz+e.kz)*dt;e.kx*=Math.pow(.02,dt);e.kz*=Math.pow(.02,dt);
    e.x=clamp(e.x,-8,8);
    if(G.lock&&e.z>G.lock.zmin+1&&e.z<G.lock.zmax-1)e.z=clamp(e.z,G.lock.zmin+1,G.lock.zmax-1);
    if(!e.fly){if(e.y>0)e.y=Math.max(0,e.y-dt*8);const pd=Math.hypot(e.x-p.x,e.z-p.z),m=e.r+.35;
      if(pd<m&&pd>0){const s=(m-pd);e.x+=(e.x-p.x)/pd*s;e.z+=(e.z-p.z)/pd*s}}
    else if(e.y>3.6&&e.kind!=='mother')e.y-=dt*3;
  }
  const al=G.E.filter(e=>!e.dead&&!e.fly&&!(e.delay>0));
  for(let i=0;i<al.length;i++)for(let j=i+1;j<al.length;j++){const a=al[i],b=al[j],dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz),m=(a.r+b.r)*.95;
    if(d<m&&d>0){const s=(m-d)/2;a.x-=dx/d*s;a.z-=dz/d*s;b.x+=dx/d*s;b.z+=dz/d*s}}
  for(const e of G.E){
    if(e.dead&&e.dieT!==undefined){e.dieT+=dt;e.x+=e.kx*dt;e.z+=e.kz*dt;e.kx*=Math.pow(.01,dt);e.kz*=Math.pow(.01,dt);e.x=clamp(e.x,-8.3,8.3);
      if(GORE&&e.dieT<2.5&&Math.random()<dt*14)bleed(e.x-Math.sin(e.fy)*.8,.3,e.z-Math.cos(e.fy)*.8,1,0,0,.3)}
    else if(!e.dead&&e.stump>0){e.stump-=dt;if(Math.random()<dt*22){const k=e.cut.head?[0,1.6]:e.cut.armR?[-.31,1.45]:[.31,1.45],c=Math.cos(e.yaw),s=Math.sin(e.yaw);
      bleed(e.x+k[0]*c,k[1],e.z-k[0]*s,1,(Math.random()-.5),(Math.random()-.5),1.5)}}}
  G.E=G.E.filter(e=>!e.dead||(e.dieT!==undefined&&e.dieT<9.5));
  for(const q of G.parts){q.t-=dt;q.vy-=20*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;q.ax+=q.wx*dt;q.ay+=q.wy*dt;q.az+=q.wz*dt;
    if(q.y<q.r+.02){q.y=q.r+.02;q.vy*=-.3;q.vx*=.55;q.vz*=.55;q.wx*=.5;q.wy*=.5;q.wz*=.5;
      if(Math.abs(q.vy)<.6){q.ax+=(Math.round(q.ax/(Math.PI/2))*(Math.PI/2)-q.ax)*Math.min(1,dt*8);q.az+=(Math.round(q.az/(Math.PI/2))*(Math.PI/2)-q.az)*Math.min(1,dt*8)}}
    q.x=clamp(q.x,-8.6,8.6);
    if(q.bl>0){q.bl-=dt;if(Math.random()<dt*25)bleed(q.x,q.y,q.z,1,0,0,.5)}
    if(q.t<1)q.y-=dt*.6}
  G.parts=G.parts.filter(q=>q.t>0);
  for(const b of G.blood){b.vy-=18*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;
    if(b.y<.03){b.dead=1;let m=null;for(const o of G.pools)if(Math.abs(o.x-b.x)<.35&&Math.abs(o.z-b.z)<.35){m=o;break}
      if(m)m.tr=Math.min(1.1,m.tr+b.s*.35);else{G.pools.push({x:b.x,z:b.z,r:.02,tr:b.s*2.2,a:.9});if(G.pools.length>160)G.pools.shift()}}}
  G.blood=G.blood.filter(b=>!b.dead);
  for(const o of G.pools)o.r+=(o.tr-o.r)*Math.min(1,dt*3);
  // střely
  for(const b of G.B){b.t-=dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;
    const dx=b.x-p.x,dz=b.z-p.z,dxz=Math.hypot(dx,dz);
    if(!p.dead&&!b.deflect){
      if(p.atk>0&&dxz<1.7&&Math.abs(angd(Math.atan2(dx,dz),p.yaw))<1.3&&Math.abs(b.y-(p.y+1))<1.3){
        const tg=nearest(b.x,b.z,30);b.deflect=1;b.c='#19e6ff';const tx=tg?tg.x:b.x-b.vx,ty=tg?tg.y+tg.h*.5:b.y,tz=tg?tg.z:b.z-b.vz,l=Math.hypot(tx-b.x,ty-b.y,tz-b.z)||1;
        b.vx=(tx-b.x)/l*17;b.vy=(ty-b.y)/l*17;b.vz=(tz-b.z)/l*17;b.t=2;SFX.coin()}
      else if(dxz<.45&&Math.abs(b.y-(p.y+1))<.95){hurtP(b.dmg,b.x-b.vx,b.z-b.vz);b.t=0}}
    if(b.deflect)for(const e of G.E){if(!e.dead&&!(e.delay>0)&&Math.hypot(b.x-e.x,b.z-e.z)<e.r+.3&&b.y>e.y-.3&&b.y<e.y+e.h+.3){hurt3(e,b.dmg*1.5,Math.sign(b.vx)*.5,Math.sign(b.vz)*.5,3,'#19e6ff','shot');b.t=0;break}}
    if(b.y<0||Math.abs(b.x)>9)b.t=0}
  G.B=G.B.filter(b=>b.t>0);
  // rázové vlny
  for(const r of G.rings){r.r+=r.sp*dt;
    if(r.own){for(const e of G.E){if(e.dead||r.hit.includes(e)||e.fly)continue;const d=Math.hypot(e.x-r.x,e.z-r.z);if(Math.abs(d-r.r)<.7){r.hit.push(e);hurt3(e,r.dmg,(e.x-r.x)/(d||1),(e.z-r.z)/(d||1),5,'#ffcc33','blunt')}}}
    else if(!r.hp&&!p.dead){const d=Math.hypot(p.x-r.x,p.z-r.z);if(Math.abs(d-r.r)<.45&&p.y<.4){r.hp=1;hurtP(r.dmg,r.x,r.z)}}}
  G.rings=G.rings.filter(r=>r.r<r.max);
  for(const b of G.bombs){b.t-=dt;if(b.t<=0){b.done=1;G.shake=Math.max(G.shake,6);noise(.3,.18,120);sparks(b.x,.3,b.z,18);
    for(let i=0;i<10;i++)G.P.push({x:b.x,y:.2,z:b.z,vx:rnd(-4,4),vy:rnd(2,6),vz:rnd(-4,4),t:rnd(.3,.6),c:'#ff8a1f',s:.18});
    if(!p.dead&&Math.hypot(p.x-b.x,p.z-b.z)<b.r&&p.y<1.2)hurtP(b.dmg,b.x,b.z)}}
  G.bombs=G.bombs.filter(b=>!b.done);
  // mince
  for(const c of G.coins){c.t-=dt;c.vy-=20*dt;c.x+=c.vx*dt;c.y+=c.vy*dt;c.z+=c.vz*dt;if(c.y<.15){c.y=.15;c.vy*=-.4;c.vx*=.7;c.vz*=.7}
    const dx=p.x-c.x,dz=p.z-c.z,d=Math.hypot(dx,dz);if(c.t<8.6&&d<3.6){c.x+=dx*dt*6;c.z+=dz*dt*6;c.y+=(p.y+.8-c.y)*dt*4}
    if(d<.8){c.t=0;G.crGain+=c.v;D.cr+=c.v;SFX.coin()}}
  G.coins=G.coins.filter(c=>c.t>0);
  for(const q of G.P){q.t-=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;q.vy-=9*dt}
  G.P=G.P.filter(q=>q.t>0);if(G.P.length>500)G.P.splice(0,G.P.length-500);
  for(const t of G.T){t.t-=dt;t.y+=dt*.9}G.T=G.T.filter(t=>t.t>0);
  for(const b of G.bolts)b.t-=dt;G.bolts=G.bolts.filter(b=>b.t>0);
  // pára z kanálů
  for(const v of VENTS)if(Math.abs(v.z-p.z)<30&&Math.random()<dt*6)G.P.push({x:v.x+rnd(-.3,.3),y:.1,z:v.z+rnd(-.3,.3),vx:rnd(-.2,.2),vy:rnd(1,1.6),vz:rnd(-.2,.2),t:rnd(1.2,2),c:'#8890b0',s:.5,steam:1});
}

/* ---------- render ---------- */
let scale=TOUCH?Math.min(devicePixelRatio||1,1.3):Math.min(devicePixelRatio||1,2),slow=0;
function fit(){const w=Math.round(innerWidth*scale),h=Math.round(innerHeight*scale);if(cv3.width!==w||cv3.height!==h){cv3.width=w;cv3.height=h}}
const PLU=new Float32Array(24),PCU=new Float32Array(24);
function setAttrs(pr,stride,list){for(let i=0;i<6;i++)gl.disableVertexAttribArray(i);let off=0;for(const[n,s]of list){const l=pr.a[n];if(l!==undefined&&l>=0){gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,s,gl.FLOAT,false,stride*4,off*4)}off+=s}}
const FOG=[.09,.05,.17];
const MIRM=M();MIRM[5]=-1;const VPm=M(),I4=M();
const ATT=[['aP',3],['aN',3],['aC',3],['aE',1]],GL=[['aP',3],['aUV',2],['aC',4],['aK',1]];
let REFL=true;
function drawStatic(near,key,cnt){const u=PM.u;bound=null;gl.uniform1f(u.uU,0);gl.uniformMatrix4fv(u.uM,false,I4);gl.uniform1f(u.uFl,0);gl.uniform3f(u.uS,1,1,1);
  for(const c of near){if(!c[cnt])continue;gl.bindBuffer(gl.ARRAY_BUFFER,c[key]);setAttrs(PM,10,ATT);gl.drawArrays(gl.TRIANGLES,0,c[cnt])}}
function drawDyn(p,t){gl.uniform1f(PM.u.uU,1);bound=null;STK[0].set(I4);sp=0;
  if(!p.dead||Math.floor(t*10)%2)drawHero(p,t);
  for(const e of G.E){if(e.delay>0)continue;if(e.dead){if(e.dieT!==undefined)drawMan(e,t);continue}if(e.type==='drone')drawDrone(e,t);else if(e.kind==='mother')drawMother(e,t);else drawMan(e,t)}
  for(const q of G.parts)drawPart(q);
  for(const c of G.bombs)flat(c.x,c.z,c.r*(1.05-c.t/c.t0*.3),'#ff3b5b',.7+.3*Math.sin(t*25),2);
  for(const c of G.coins){push();tr(cur(),c.x,c.y,c.z);ry(cur(),t*5+c.x);rx(cur(),Math.PI/2);dr(0,0,0,.24,.05,.24,'#ffcc33',.7);pop();halo(c.x,c.y,c.z,.3,'#ffcc33',.4)}}
function glowPass(vp,eye,a,near){gl.useProgram(PG.p);gl.uniformMatrix4fv(PG.u.uVP,false,vp);gl.uniform3fv(PG.u.uCam,eye);gl.uniform1f(PG.u.uFN,12);gl.uniform1f(PG.u.uFF,58);gl.uniform1f(PG.u.uA,a);
  gl.enable(gl.BLEND);gl.depthMask(false);gl.blendFunc(gl.ONE,gl.ONE);
  for(const c of near){if(!c.ng)continue;gl.bindBuffer(gl.ARRAY_BUFFER,c.gb);setAttrs(PG,10,GL);gl.drawArrays(gl.TRIANGLES,0,c.ng)}
  if(gn){gl.bindBuffer(gl.ARRAY_BUFFER,DB);setAttrs(PG,10,GL);gl.drawArrays(gl.TRIANGLES,0,gn/10)}
  gl.depthMask(true);gl.disable(gl.BLEND)}
function render3(t,dt){
  fit();const p=G.p,asp=cv3.width/cv3.height;
  // kamera blízko za zády, lehce přes pravé rameno
  const back=asp<1?4.4:3.3,hi=asp<1?2.9:2.3,k=Math.min(1,dt*6);
  cam[0]+=(p.x+.55-cam[0])*k;cam[1]+=(hi+p.y*.5-cam[1])*k;cam[2]+=(p.z+back-cam[2])*k;
  camT=[cam[0]-.3,1.35+p.y*.4,cam[2]-back-5];
  const sh=G.shake*.02,eye=[cam[0]+rnd(-sh,sh),cam[1]+rnd(-sh,sh),cam[2]];
  persp((asp<1?74:60)*Math.PI/180,asp,.08,110,P);look(eye,camT,V);mul(P,V,VP);
  // světla: 0 zbraň, 1 hráč, 2 výboj/boss, 3–7 nejbližší lampy a neony
  PLU.fill(0);PCU.fill(0);
  const w=wp(),wc=H(w.c);const bp=tipW||[p.x,1.2,p.z];PLU.set([bp[0],bp[1],bp[2]],0);PCU.set([wc[0]*.8,wc[1]*.8,wc[2]*.8],0);
  PLU.set([p.x+.8,2.8,p.z+2.2],3);PCU.set([.75,.7,.95],3);
  if(G.bolts.length){PLU.set(G.bolts[0].b,6);PCU.set([3,2.6,1.2],6)}
  else if(G.bossRef&&!G.bossRef.dead){const e=G.bossRef;PLU.set([e.x,2.4,e.z+.8],6);PCU.set([1.2,.2,1],6)}
  const fz=p.z-6,ls=LIGHTS.filter(l=>Math.abs(l.z-fz)<26).sort((a,b)=>Math.abs(a.z-fz)+Math.abs(a.x-p.x)*.3-Math.abs(b.z-fz)-Math.abs(b.x-p.x)*.3).slice(0,5);
  ls.forEach((l,i)=>{const f=clamp(1-(Math.abs(l.z-fz)-16)/10,0,1)*l.i;PLU.set([l.x,l.y,l.z],(i+3)*3);PCU.set([l.c[0]*f,l.c[1]*f,l.c[2]*f],(i+3)*3)});
  gl.viewport(0,0,cv3.width,cv3.height);gl.clearColor(FOG[0],FOG[1],FOG[2],1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);
  gl.useProgram(PM.p);const u=PM.u;
  gl.uniformMatrix4fv(u.uVP,false,VP);gl.uniform3f(u.uLD,.3,.86,.42);gl.uniform3f(u.uLC,.14,.15,.28);gl.uniform3f(u.uAmb,.1,.085,.16);
  gl.uniform3fv(u.uFog,FOG);gl.uniform3fv(u.uCam,eye);gl.uniform3f(u.uRim,.3,.17,.55);gl.uniform1f(u.uFN,12);gl.uniform1f(u.uFF,58);
  gl.uniform3fv(u.uPL,PLU);gl.uniform3fv(u.uPC,PCU);gl.uniform1f(u.uSp,.35);gl.uniform1f(u.uAl,1);
  const ci=chi(p.z),near=[];for(let i=Math.max(0,ci-1);i<=Math.min(CH.length-1,ci+2);i++)near.push(CH[i]);
  gn=0;sn=0;tipW=null;
  drawStatic(near,'vb','nv');drawDyn(p,t);
  // efekty do bufferů
  if(G.lock)for(const z of[G.lock.zmin,G.lock.zmax])for(let y=.3;y<2.4;y+=.45)seg([-8.6,y,z],[8.6,y,z],.05,'#ff2bd6',.45+.25*Math.sin(t*6+y*3));
  if(p.atk>0&&tipW){G.trail.push({a:baseW,b:tipW});if(G.trail.length>7)G.trail.shift()}else if(G.trail.length)G.trail.shift();
  for(let i=1;i<G.trail.length;i++){const A=G.trail[i-1],B=G.trail[i],al=i/G.trail.length*.8;
    quad([A.a,A.b,B.b,B.a],[[0,1],[0,0],[0,0],[0,1]],w.c2,al,1);quad([A.a,A.b,B.b,B.a],[[0,1],[0,0],[0,0],[0,1]],w.c,al*.6,1)}
  for(const b of G.B){const s=b.big?.16:.08;seg([b.x-b.vx*.04,b.y-b.vy*.04,b.z-b.vz*.04],[b.x,b.y,b.z],s,b.c,1);halo(b.x,b.y,b.z,s*2.6,b.c,.6);if(!b.deflect)shadow(b.x,b.z,.15,.3)}
  for(const r of G.rings)flat(r.x,r.z,r.r+.4,r.c,.9,2);
  for(const b of G.bolts){let a=b.a;const n=7;for(let k=1;k<=n;k++){const f=k/n,nx=k===n?b.b:[b.a[0]+(b.b[0]-b.a[0])*f+rnd(-.3,.3),b.a[1]+(b.b[1]-b.a[1])*f+rnd(-.3,.3),b.a[2]+(b.b[2]-b.a[2])*f+rnd(-.3,.3)];
    seg(a,nx,.06,'#fff6c2',b.t/.3);seg(a,nx,.2,'#ffe066',b.t/.3*.5);a=nx}}
  for(const e of G.E)if(!e.dead&&!(e.delay>0)&&e.type==='gun'&&!e.disarmed&&e.st==='wind')seg([e.x+Math.sin(e.yaw)*.6,1.3,e.z+Math.cos(e.yaw)*.6],[p.x,1.3,p.z],.02,'#ff8a1f',.6);
  for(const q of G.P){const a=clamp(q.t*2,0,1);if(q.steam)halo(q.x,q.y,q.z,q.s*(2.2-q.t),'#6a6f8a',a*.12);else halo(q.x,q.y,q.z,q.s,q.c,a)}
  for(const o of G.pools)adisc(o.x,.022,o.z,o.r,'#4a0006',o.a,false);
  for(const b of G.blood)adisc(b.x,b.y,b.z,b.s,'#8a0010',.95,true);
  if(gn){gl.bindBuffer(gl.ARRAY_BUFFER,DB);gl.bufferData(gl.ARRAY_BUFFER,GD.subarray(0,gn),gl.DYNAMIC_DRAW)}
  // odraz v mokré silnici
  if(REFL){mul(VP,MIRM,VPm);gl.useProgram(PM.p);gl.uniformMatrix4fv(u.uVP,false,VPm);MIR=true;drawStatic(near,'vb','nv');drawDyn(p,t);MIR=false;glowPass(VPm,eye,.5,near);gl.useProgram(PM.p);gl.uniformMatrix4fv(u.uVP,false,VP)}
  // silnice a chodníky (průsvitné = lesk)
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.uniform1f(u.uSp,1.5);
  gl.uniform1f(u.uAl,REFL?.72:1);drawStatic(near,'rb','nr');gl.uniform1f(u.uAl,REFL?.86:1);drawStatic(near,'sb','ns');
  gl.uniform1f(u.uAl,1);gl.uniform1f(u.uSp,.35);gl.disable(gl.BLEND);
  // stíny + krev (tmavé), pak záře
  if(sn){gl.useProgram(PG.p);gl.uniformMatrix4fv(PG.u.uVP,false,VP);gl.uniform3fv(PG.u.uCam,eye);gl.uniform1f(PG.u.uFN,12);gl.uniform1f(PG.u.uFF,58);gl.uniform1f(PG.u.uA,1);
    gl.enable(gl.BLEND);gl.depthMask(false);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    gl.bindBuffer(gl.ARRAY_BUFFER,DB2);gl.bufferData(gl.ARRAY_BUFFER,SD.subarray(0,sn),gl.DYNAMIC_DRAW);setAttrs(PG,10,GL);gl.drawArrays(gl.TRIANGLES,0,sn/10);gl.depthMask(true);gl.disable(gl.BLEND)}
  glowPass(VP,eye,1,near);
}
const DB=gl.createBuffer(),DB2=gl.createBuffer();
function proj(x,y,z){const m=VP,w=m[3]*x+m[7]*y+m[11]*z+m[15];if(w<.1)return null;
  return[((m[0]*x+m[4]*y+m[8]*z+m[12])/w*.5+.5)*W,(1-((m[1]*x+m[5]*y+m[9]*z+m[13])/w*.5+.5))*VH]}
function overlay(dt){
  cx.setTransform(1,0,0,1,0,0);cx.clearRect(0,0,cv.width,cv.height);cx.setTransform(SC,0,0,SC,0,0);
  cx.textAlign='center';
  for(const e of G.E){if(e.dead||e.delay>0)continue;const s=proj(e.x,e.y+e.h+(e.boss?3.4:.35),e.z);if(!s)continue;
    if(!e.boss&&e.hp<e.max){cx.fillStyle='#0009';cx.fillRect(s[0]-20,s[1],40,5);cx.fillStyle=e.col;cx.fillRect(s[0]-20,s[1],40*e.hp/e.max,5)}
    if(e.st==='wind'&&e.type==='thug'){cx.fillStyle='#ff3b5b';cx.font='900 22px system-ui';cx.fillText('!',s[0],s[1]-6)}}
  for(const tx of G.T){const s=proj(tx.x,tx.y,tx.z);if(!s)continue;cx.globalAlpha=clamp(tx.t*1.5,0,1);cx.font='900 19px system-ui';cx.fillStyle='#000';cx.fillText(tx.v,s[0]+1,s[1]+1);cx.fillStyle=tx.c;cx.fillText(tx.v,s[0],s[1])}
  cx.globalAlpha=1;cx.textAlign='left';
  for(const e of G.E){if(e.dead||e.delay>0||e.z<G.p.z+.3)continue;const x=clamp(W/2+(e.x-G.p.x)*45,30,W-30),y=VH-14;
    cx.fillStyle='#ff3b5bcc';cx.beginPath();cx.moveTo(x,y);cx.lineTo(x-11,y-12);cx.lineTo(x+11,y-12);cx.fill()}
  drawRain(dt);
  const vg=cx.createRadialGradient(W/2,VH/2,VH*.4,W/2,VH/2,W*.8);vg.addColorStop(0,'#0000');vg.addColorStop(1,'#0008');cx.fillStyle=vg;cx.fillRect(0,0,W,VH);
  if(G.flash>0){cx.fillStyle='rgba(255,40,80,'+G.flash+')';cx.fillRect(0,0,W,VH)}
  if(mode==='play')drawHUD();
}
let last=performance.now(),running=false,acc=0,cnt=0;
function loop(now){requestAnimationFrame(loop);
  let dt=Math.min(.033,(now-last)/1000);last=now;if(!play3d||!G||!G.is3d)return;
  const busy=window.__adPause||(window.BXAds&&BXAds.busy),stop=paused||busy||mode!=='play';
  if(!stop)update3(dt);
  try{render3(now/1000,dt)}catch(err){console.error(err)}
  overlay(stop?0:dt);
  // adaptivní rozlišení
  acc+=dt;cnt++;if(acc>2){const avg=acc/cnt;if(avg>1/38&&scale>.6){scale*=.85;if(scale<.8)REFL=false}else if(avg<1/57&&scale<(TOUCH?1.3:2))scale=Math.min(TOUCH?1.3:2,scale*1.08);acc=0;cnt=0}
}
window.N3={J,
  start(){play3d=true;cv3.style.display='block';newNight3();mode='play';paused=false;showScr(null);toast('3D NOC '+G.n+' · '+'★'.repeat(Math.min(5,1+Math.floor((G.n-1)/2))));
    if(!running){running=true;last=performance.now();requestAnimationFrame(loop)}},
  hide(){cv3.style.display='none';joy.style.display='none';J.x=J.y=0},
  ui(play){joy.style.display=play&&play3d&&TOUCH?'block':'none';if(!play){J.x=J.y=0;jid=null;jb.style.display=jk.style.display='none';KB.u=KB.d=KB.l=KB.r=0}}
};
})();
