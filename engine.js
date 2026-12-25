import * as T from 'three';
export {T};
/* 화질: 0 선명(노트북), 1 가볍게(휴대폰·태블릿), 2 최소(메모리가 모자라 한 번 꺼진 기기) */
const gs=k=>{try{return localStorage.getItem(k)}catch(e){return null}},UA=navigator.userAgent,PH=/iPhone|iPad|iPod|Android/i.test(UA)||(/Macintosh/.test(UA)&&navigator.maxTouchPoints>1);
export const LITE=(()=>{const q=new URLSearchParams(location.search).get('gfx')??gs('sr-gfx'),died=gs('sr-boot')==='1'?1:0;let on=q==='0'||q==='1'||q==='2'?+q:PH||(navigator.deviceMemory||8)<4?1:0;if(PH&&died)on=2;return{on,phone:PH,fur:[1,.34,.18][on],fw:[1,1.55,2][on],tree:[1,.6,.4][on],px:[1.5,1.15,.8][on],sh:[2048,1024,512][on],ms:[4,2,0][on]}})();
export const V=(x,y,z)=>new T.Vector3(x,y,z), C=h=>new T.Color(h);
export const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), mix=(a,b,t)=>a+(b-a)*t, ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
export const TAU=Math.PI*2;
export const back=x=>{x=cl(x);const c=1.9;return 1+(c+1)*(x-1)**3+c*(x-1)**2};
export const elastic=x=>x<=0?0:x>=1?1:2**(-9*x)*Math.sin((x*9-.75)*TAU/3)+1;
let seed=7;export const sr=s=>{seed=s};export const R=(a=1,b)=>{seed=(seed*1664525+1013904223)>>>0;const u=seed/4294967296;return b===undefined?u*a:a+(b-a)*u};

/* ---------- shader ---------- */
const v3=()=>({value:V(0,0,0)}),c3=()=>({value:new T.Color()});
export const U={uT:{value:0},uL:v3(),uLC:c3(),uSky:c3(),uGnd:c3(),uRim:c3(),uS0:c3(),uS1:c3(),uS2:c3(),uFog:{value:.02},uShM:{value:new T.Matrix4()},uShT:{value:null},uShR:{value:1},
 uPP:{value:[0,1,2,3].map(()=>new T.Vector4(0,-99,0,1))},uPC:{value:[0,1,2,3].map(()=>new T.Color(0))},uMoon:v3(),uStar:{value:1},uAur:{value:0},uExp:{value:1.25},uOn:{value:99},uPx:{value:900}};
const COMMON=`
uniform float uT,uFog,uExp,uStar,uAur,uShR,uOn;uniform vec3 uL,uLC,uSky,uGnd,uRim,uS0,uS1,uS2,uMoon;
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
vec3 skyc(vec3 d){vec3 c=mix(uS0,uS1,smoothstep(-.04,.3,d.y));return mix(c,uS2,smoothstep(.18,.8,d.y));}
vec3 tone(vec3 c){c=1.-exp(-max(c,0.)*uExp);return pow(c,vec3(1./2.2));}`;
const VS=`
varying vec3 vN,vW,vC,vL;varying vec4 vS;varying float vH;uniform vec3 uCol;uniform mat4 uShM;
#ifdef SWAY
uniform float uT;
#endif
void main(){vec4 p=vec4(position,1.);vec3 n=normal;vC=uCol;vL=position;vH=0.;
#ifdef USE_COLOR
vC*=color;
#endif
#ifdef USE_INSTANCING
p=instanceMatrix*p;mat3 im=mat3(instanceMatrix);n=im*(n/vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2])));vH=fract(sin(dot(instanceMatrix[3].xyz,vec3(12.9,78.2,37.7)))*43758.5);
#endif
#ifdef USE_INSTANCING_COLOR
vC*=instanceColor;
#endif
mat3 mm=mat3(modelMatrix);vec4 w=modelMatrix*p;vN=mm*(n/vec3(dot(mm[0],mm[0]),dot(mm[1],mm[1]),dot(mm[2],mm[2])));vW=w.xyz;vS=uShM*w;gl_Position=projectionMatrix*viewMatrix*w;}`;
const FS=COMMON+`
varying vec3 vN,vW,vC,vL;varying vec4 vS;varying float vH;uniform sampler2DShadow uShT;uniform vec4 uPP[4];uniform vec3 uPC[4];uniform float uGloss,uSpec,uGlow,uWrap,uSheen,uMetal,uAlpha;uniform vec3 uIris;
float shd(){vec3 q=vS.xyz/vS.w;if(q.x<.002||q.x>.998||q.y<.002||q.y>.998||q.z>1.)return 1.;q.z-=.0022;float r=uShR;return .25*(texture(uShT,q+vec3(r,.4*r,0.))+texture(uShT,q+vec3(-.4*r,r,0.))+texture(uShT,q+vec3(-r,-.4*r,0.))+texture(uShT,q+vec3(.4*r,-r,0.)));}
vec3 envc(vec3 d){vec3 c=mix(uGnd*.8,skyc(d)*1.3+uSky*.35,smoothstep(-.25,.2,d.y));c+=uLC*(smoothstep(.86,.97,dot(d,uL))*2.2+smoothstep(.9,.96,dot(d,normalize(vec3(-uL.x,.5,uL.z))))*.9);c+=vec3(1.,.72,.42)*smoothstep(.12,.0,abs(d.y-.12))*(.35+.35*sin(atan(d.x,d.z)*9.));return c;}
void main(){vec3 N=normalize(vN);vec3 vd=vW-cameraPosition;float dist=length(vd);vec3 E=-vd/dist;float a=0.;vec3 alb=vC;
#ifdef EYE
vec2 q=vL.xy;float r=length(q);vec3 dk=vec3(.012,.006,.006);float g=smoothstep(.45,-.75,q.y)*smoothstep(.22,.8,r)*uSpec;float an=atan(q.y,q.x);float rad=.8+.2*sin(an*38.+sin(an*13.)*2.);alb=mix(dk,uIris*1.35*rad,clamp(g,0.,1.));alb*=1.-.75*smoothstep(.8,1.02,r);alb*=mix(.35,1.,smoothstep(.85,.35,q.y));float hi=max(1.-smoothstep(.17,.25,length((q-vec2(-.26,.34))*vec2(1.,.9))),.5*(1.-smoothstep(.06,.12,length(q-vec2(.3,-.3)))));
#endif
#ifdef FUR
vec3 fp=vL*vec3(150.,38.,150.);vec3 fi=floor(fp),ff=fract(fp);ff=ff*ff*(3.-2.*ff);float fa=mix(mix(h31(fi),h31(fi+vec3(1,0,0)),ff.x),mix(h31(fi+vec3(0,0,1)),h31(fi+vec3(1,0,1)),ff.x),ff.z);alb*=mix(1.,.8+.34*fa,smoothstep(9.,3.,dist));
#endif
#ifdef WIPE
if(vW.x>uOn)discard;
#endif
#ifdef BLD
float wl=0.;vec3 wc=vec3(1.,.68,.32);{vec3 an=abs(N);if(an.y<.5){vec2 uv=(an.x>an.z?vW.zy:vW.xy)/vec2(1.7,2.1);vec2 g=floor(uv),f=fract(uv);float rr=h31(vec3(g,floor(vH*91.)+an.x*7.));wl=step(.2,f.x)*step(f.x,.8)*step(.25,f.y)*step(f.y,.78)*step(.5,rr);wc=rr>.9?vec3(.45,.8,1.):rr>.82?vec3(1.,.45,.7):wc;}}
#endif
#ifdef RIV
{vec2 p=vW.xz;p+=vec2(sin(p.y*.13+uT*.4),cos(p.x*.11-uT*.3))*2.2;vec2 g=vec2(0.);float a=.02,f=.42;for(int i=0;i<5;i++){float q=float(i)*2.4;vec2 d=vec2(cos(q),sin(q));g+=d*cos(dot(p,d)*f+uT*(1.+float(i)*.35)+q*3.)*a;f*=1.63;a*=.92;}N=normalize(N+vec3(g.x,0.,g.y)*1.1);}
#endif
#ifdef WAV
N=normalize(N+vec3(sin(vW.x*.9+uT*1.3)+sin(vW.z*2.1-uT*1.7),0.,cos(vW.z*1.1+uT)+sin(vW.x*2.3+uT*2.))*.035);
#endif
float nl=dot(N,uL),s=shd();float d=smoothstep(-uWrap,1.,nl);vec3 li=mix(uGnd,uSky,N.y*.5+.5)+uLC*d*mix(1.,s,smoothstep(-.1,.15,nl)*.92);
#ifdef PTS
for(int i=0;i<4;i++){vec3 l=uPP[i].xyz-vW;float q2=dot(l,l),k=max(0.,1.-q2/(uPP[i].w*uPP[i].w));li+=uPC[i]*k*k*smoothstep(-.4,1.,dot(N,l)/sqrt(q2+.01));}
#endif
vec3 c=alb*li;float nv=max(dot(N,E),0.),fr=pow(1.-nv,3.);
c+=(uRim+alb*uSky*.8)*fr*uSheen*(.55+.45*N.y);
#if defined(GLOSS)
vec3 rf=reflect(-E,N);vec3 en=envc(rf);float F=.05+.95*pow(1.-nv,4.);c=mix(c+en*F*uGloss,en*alb*1.5,uMetal);
vec3 H=normalize(E+uL);c+=uLC*pow(max(dot(N,H),0.),uSpec)*s*uGloss*1.4;
#endif
#ifdef EYE
c+=vec3(1.)*hi*1.6;a=hi*.12;
#endif
#ifdef SNOW
vec3 cp=floor(vW*34.);float sp=h31(cp);sp=step(.985,sp)*pow(.5+.5*sin(sp*900.+dot(E,vec3(31.,17.,23.))*6.),12.)*smoothstep(16.,3.,dist);c+=sp*1.8*(uLC+.3);a=sp*.5;
#endif
#ifdef BLD
c+=wc*wl*1.1;a=wl*.22;
#endif
#ifdef WAV
{float st=h31(vec3(floor(vW.x*.35),3.,1.)),q=smoothstep(.55,1.,st)*(.5+.5*sin(vW.z*1.4+st*40.+uT*2.));c+=mix(vec3(1.,.6,.3),vec3(.5,.5,1.),fract(st*17.))*q*.5;}
#endif
#ifdef GLOW
float tw=1.;
#ifdef TWINK
tw=.62+.38*sin(uT*(2.2+3.*vH)+vH*40.);
#endif
#ifdef CASC
float lit=smoothstep(uOn-.1,uOn+.35,vW.y);tw*=lit;c*=.35+.65*lit;tw+=lit*2.5*(1.-smoothstep(0.,1.4,vW.y-uOn));
#endif
c+=vC*uGlow*tw*(1.+.8*nv);a=max(a,min(1.,uGlow*.3)*tw);
#endif
float fg=1.-exp(-pow(dist*uFog,1.5));c=mix(c,skyc(vec3(vd.x,max(vd.y,0.)*.6,vd.z)/dist),fg);a*=1.-fg*.6;
gl_FragColor=vec4(tone(c),clamp(a,0.,1.));
#ifdef ALPHA
gl_FragColor.a=uAlpha;
#endif
}`;
export const mats=[];
export const mat=(o={})=>{const d={...o.def};if(o.gloss)d.GLOSS=1;if(o.glow)d.GLOW=1;const m=new T.ShaderMaterial({vertexShader:VS,fragmentShader:FS,defines:d,vertexColors:o.vc!==false,side:o.side||T.FrontSide,transparent:!!o.alpha,depthWrite:!o.alpha,
 uniforms:{...U,uCol:{value:C(o.col||'#fff')},uGloss:{value:o.gloss||0},uSpec:{value:o.spec||60},uGlow:{value:o.glow||0},uWrap:{value:o.wrap??.25},uSheen:{value:o.sheen??.35},uMetal:{value:o.metal||0},uAlpha:{value:o.alpha||1},uIris:{value:C(o.iris||'#6b3a17')}}});if(o.alpha){m.defines.ALPHA=1;m.blending=T.CustomBlending;m.blendSrc=T.SrcAlphaFactor;m.blendDst=T.OneMinusSrcAlphaFactor;m.blendSrcAlpha=T.ZeroFactor;m.blendDstAlpha=T.OneFactor}return m};
export const M={bld:mat({gloss:.18,def:{BLD:1}}),wat:mat({gloss:.8,spec:90,def:{WAV:1}}),riv:mat({gloss:.85,spec:120,sheen:.5,def:{RIV:1}}),matte:mat({side:T.DoubleSide}),fur:mat({wrap:.7,sheen:.6,side:T.DoubleSide}),furB:mat({wrap:.7,sheen:.45,def:{FUR:1}}),script:mat({gloss:.5,spec:70,wrap:.15,sheen:.5,def:{WIPE:1}}),skin:mat({wrap:.6,sheen:.5}),gloss:mat({gloss:1,spec:90,sheen:.2}),gold:mat({gloss:1.2,spec:50,metal:.85,side:T.DoubleSide}),snow:mat({wrap:.5,sheen:.35,def:{SNOW:1}}),glow:mat({glow:2.4}),soft:mat({glow:.3}),twk:mat({glow:3,def:{TWINK:1}}),casc:mat({glow:3.4,def:{TWINK:1,CASC:1}}),
 ice:mat({gloss:.22,spec:200,alpha:.5,sheen:.0})};

/* ---------- geometry builder ---------- */
const mm=new T.Matrix4(),eu=new T.Euler(),qq=new T.Quaternion();
export const TR=(x=0,y=0,z=0,rx=0,ry=0,rz=0,s=1)=>{const sc=Array.isArray(s)?V(...s):V(s,s,s);return new T.Matrix4().compose(V(x,y,z),qq.setFromEuler(eu.set(rx,ry,rz)).clone(),sc)};
export class Buf{constructor(){this.p=[];this.n=[];this.c=[];this.i=[]}
 add(g,col,m){const o=this.p.length/3,P=g.attributes.position,N=g.attributes.normal,K=g.attributes.color,a=V(),nm=m?new T.Matrix3().getNormalMatrix(m):null,c=col&&col.isColor?col:col?C(col):null;for(let i=0;i<P.count;i++){a.fromBufferAttribute(P,i);if(m)a.applyMatrix4(m);this.p.push(a.x,a.y,a.z);a.fromBufferAttribute(N,i);if(nm)a.applyMatrix3(nm).normalize();this.n.push(a.x,a.y,a.z);if(typeof col==='function'){a.fromBufferAttribute(P,i);const k=col(a);this.c.push(k.r,k.g,k.b)}else if(c)this.c.push(c.r,c.g,c.b);else if(K)this.c.push(K.getX(i),K.getY(i),K.getZ(i));else this.c.push(1,1,1)}
  const flip=m&&m.determinant()<0,I=g.index,n=I?I.count:P.count;for(let i=0;i<n;i+=3){const t=[0,1,2].map(k=>o+(I?I.getX(i+k):i+k));if(flip)t.reverse();this.i.push(...t)}return this}
 geo(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));g.setIndex(this.i);g.userData.m=1;return g}}
export const cast=o=>{o.traverse(m=>{if(m.isMesh)m.layers.enable(1)});return o};
export const mesh=(g,m,sh=true)=>{const o=new T.Mesh(g,m);if(sh)o.layers.enable(1);return o};
export class Bld{constructor(){this.b={}}
 add(k,g,col,...t){(this.b[k]??=new Buf()).add(g,col,TR(...t));return this}
 addM(k,g,col,m){(this.b[k]??=new Buf()).add(g,col,m);return this}
 build(){const g=new T.Group();for(const k in this.b)g.add(mesh(this.b[k].geo(),M[k],k!=='glow'));return g}
 geos(){return Object.fromEntries(Object.entries(this.b).map(([k,b])=>[k,b.geo()]))}}
export const inst=(geo,m,list,sh=true)=>{const o=new T.InstancedMesh(geo,m,list.length);o.frustumCulled=false;list.forEach((l,i)=>{o.setMatrixAt(i,l.m);o.setColorAt(i,l.c?(l.c.isColor?l.c:C(l.c)):C('#fff'))});if(sh)o.layers.enable(1);return o};
export const S=LITE.on?{ball:new T.SphereGeometry(1,14,9),ball8:new T.SphereGeometry(1,7,5),hi:new T.SphereGeometry(1,24,16),box:new T.BoxGeometry(1,1,1),cyl:new T.CylinderGeometry(1,1,1,14),cone:new T.ConeGeometry(1,1,14)}:{ball:new T.SphereGeometry(1,24,16),ball8:new T.SphereGeometry(1,10,7),hi:new T.SphereGeometry(1,40,28),box:new T.BoxGeometry(1,1,1),cyl:new T.CylinderGeometry(1,1,1,24),cone:new T.ConeGeometry(1,1,28)};
for(const k in S){const g=S[k];g.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count*3).fill(1),3))}
export const tube=(pts,r,seg=40,rs=10,closed=false)=>new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>V(...p)),closed),seg,r,rs,closed);

/* ---------- SDF sculpt ---------- */
const sde=(p,q)=>{const x=p[0]-q.c[0],y=p[1]-q.c[1],z=p[2]-q.c[2],r=q.r;const k0=Math.hypot(x/r[0],y/r[1],z/r[2]),k1=Math.hypot(x/r[0]**2,y/r[1]**2,z/r[2]**2);return k1<1e-9?-Math.min(...r):k0*(k0-1)/k1};
const sdc=(p,q)=>{const a=q.a,b=q.b,d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],e=[p[0]-a[0],p[1]-a[1],p[2]-a[2]];const h=cl((e[0]*d[0]+e[1]*d[1]+e[2]*d[2])/(d[0]**2+d[1]**2+d[2]**2+1e-9));return Math.hypot(e[0]-d[0]*h,e[1]-d[1]*h,e[2]-d[2]*h)-mix(q.ra,q.rb,h)};
export const el=(x,y,z,rx,ry=rx,rz=rx)=>({c:[x,y,z],r:[rx,ry,rz]}),cap=(a,b,ra,rb=ra)=>({a,b,ra,rb}),sym=q=>q.c?[q,{...q,c:[-q.c[0],q.c[1],q.c[2]]}]:[q,{...q,a:[-q.a[0],q.a[1],q.a[2]],b:[-q.b[0],q.b[1],q.b[2]]}];
export const sdf=(pr,k)=>p=>{let d=9;for(const q of pr){const e=q.c?sde(p,q):sdc(p,q),h=Math.max(k-Math.abs(d-e),0)/k;d=Math.min(d,e)-h*h*k*.25}return d};
export const surf=(f,o,d)=>{let t=0;for(let i=0;i<90;i++){const p=[o[0]+d[0]*t,o[1]+d[1]*t,o[2]+d[2]*t],e=f(p);if(e<.0008)return p;t+=e*.8}return[o[0]+d[0]*t,o[1]+d[1]*t,o[2]+d[2]*t]};
export const grad=(f,p)=>{const e=.004,g=[0,1,2].map(i=>{const a=[...p],b=[...p];a[i]+=e;b[i]-=e;return f(a)-f(b)}),l=Math.hypot(...g)||1;return g.map(x=>x/l)};
export function sculpt(pr,k,paint,n=40){n=Math.round(n*.82);const f=sdf(pr,k),lo=[9,9,9],hi=[-9,-9,-9];for(const q of pr)for(let i=0;i<3;i++){const L=q.c?[q.c[i]-q.r[i],q.c[i]+q.r[i]]:[Math.min(q.a[i]-q.ra,q.b[i]-q.rb),Math.max(q.a[i]+q.ra,q.b[i]+q.rb)];lo[i]=Math.min(lo[i],L[0]);hi[i]=Math.max(hi[i],L[1])}
 const h=Math.max(...[0,1,2].map(i=>hi[i]-lo[i]))/n,pad=h*2+k*.15;const D=[0,1,2].map(i=>{lo[i]-=pad;return Math.ceil((hi[i]+pad-lo[i])/h)+1}),[X,Y,Z]=D,id=(x,y,z)=>x+X*(y+Y*z),F=new Float32Array(X*Y*Z);for(let z=0;z<Z;z++)for(let y=0;y<Y;y++)for(let x=0;x<X;x++)F[id(x,y,z)]=f([lo[0]+x*h,lo[1]+y*h,lo[2]+z*h]);
 const vi=new Int32Array(X*Y*Z).fill(-1),P=[],N=[],K=[],I=[];const co=[[0,0,0],[1,0,0],[0,1,0],[1,1,0],[0,0,1],[1,0,1],[0,1,1],[1,1,1]],ed=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
 for(let z=0;z<Z-1;z++)for(let y=0;y<Y-1;y++)for(let x=0;x<X-1;x++){const v=co.map(c=>F[id(x+c[0],y+c[1],z+c[2])]);let m=0;v.forEach(a=>{if(a<0)m++});if(!m||m===8)continue;let s=[0,0,0],c=0;for(const[a,b]of ed)if(v[a]<0!==v[b]<0){const t=v[a]/(v[a]-v[b]);for(let i=0;i<3;i++)s[i]+=mix(co[a][i],co[b][i],t);c++}const p=[lo[0]+(x+s[0]/c)*h,lo[1]+(y+s[1]/c)*h,lo[2]+(z+s[2]/c)*h],g=grad(f,p),e=f(p);for(let i=0;i<3;i++)p[i]-=g[i]*e;vi[id(x,y,z)]=P.length/3;P.push(...p);N.push(...g);const q=paint(p,g);K.push(q.r,q.g,q.b)}
 const quad=(a,b,c,d,fl)=>{if(fl)I.push(a,b,c,a,c,d);else I.push(a,c,b,a,d,c)};
 for(let z=1;z<Z-1;z++)for(let y=1;y<Y-1;y++)for(let x=1;x<X-1;x++){const a=F[id(x,y,z)]<0;if(a!==F[id(x+1,y,z)]<0)quad(vi[id(x,y-1,z-1)],vi[id(x,y,z-1)],vi[id(x,y,z)],vi[id(x,y-1,z)],a);if(a!==F[id(x,y+1,z)]<0)quad(vi[id(x-1,y,z-1)],vi[id(x-1,y,z)],vi[id(x,y,z)],vi[id(x,y,z-1)],a);if(a!==F[id(x,y,z+1)]<0)quad(vi[id(x-1,y-1,z)],vi[id(x,y-1,z)],vi[id(x,y,z)],vi[id(x-1,y,z)],a)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('color',new T.Float32BufferAttribute(K,3));g.setIndex(I);g.f=f;return g}
const seeds=(g,cnt,fn)=>{const P=g.attributes.position,N=g.attributes.normal,K=g.attributes.color,I=g.index,A=[],a=V(),b=V(),c=V();let s=0;for(let i=0;i<I.count;i+=3){a.fromBufferAttribute(P,I.getX(i));b.fromBufferAttribute(P,I.getX(i+1));c.fromBufferAttribute(P,I.getX(i+2));s+=b.sub(a).cross(c.sub(a)).length();A.push(s)}
 for(let j=0;j<cnt;j++){const u=R(s);let l=0,h=A.length-1;while(l<h){const m=l+h>>1;A[m]<u?l=m+1:h=m}let x=R(),y=R();if(x+y>1){x=1-x;y=1-y}const w=[1-x-y,x,y],q=at=>{const r=[0,0,0];for(let k=0;k<3;k++){const t=I.getX(l*3+k);r[0]+=at.getX(t)*w[k];r[1]+=at.getY(t)*w[k];r[2]+=at.getZ(t)*w[k]}return r};fn(V(...q(P)),V(...q(N)).normalize(),q(K))}};
/* 털: comb 방향으로 누운 가는 뿔 */
export function fur(g,cnt,len,w,comb,lay=.45,jit=.35,dark=.72,lite=1.16){cnt=Math.max(40,Math.round(cnt*LITE.fur));w*=LITE.fw;const P=[],N=[],K=[],I=[],t=V(),u=V(),d=V(),p2=V();seeds(g,cnt,(p,n,k)=>{const L=(typeof len==='function'?len(p,n):len)*R(.65,1.25);if(L<.004)return;const cm=typeof comb==='function'?comb(p,n):comb;d.copy(cm).addScaledVector(n,-cm.dot(n)).multiplyScalar(lay).addScaledVector(n,1-lay*.55);d.x+=R(-jit,jit);d.y+=R(-jit,jit);d.z+=R(-jit,jit);d.normalize();t.set(n.y,n.z,n.x).cross(d).normalize();u.crossVectors(d,t);const a0=R(TAU);t.multiplyScalar(Math.cos(a0)).addScaledVector(u,Math.sin(a0));const o=P.length/3,W=w*R(.95,1.65),sh=R(.92,1.08);for(let i=0;i<2;i++){p2.copy(p).addScaledVector(n,-W*.5).addScaledVector(t,i?W:-W);P.push(p2.x,p2.y,p2.z);N.push(n.x,n.y,n.z);K.push(k[0]*dark*sh,k[1]*dark*sh,k[2]*dark*sh)}p2.copy(p).addScaledVector(d,L);P.push(p2.x,p2.y,p2.z);u.copy(n).lerp(d,.35).normalize();N.push(u.x,u.y,u.z);K.push(k[0]*lite*sh,k[1]*lite*sh,k[2]*lite*sh);I.push(o,o+1,o+2)});
 const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(P,3));G.setAttribute('normal',new T.Float32BufferAttribute(N,3));G.setAttribute('color',new T.Float32BufferAttribute(K,3));G.setIndex(I);return G}
/* 곱슬: 작은 방울 */
export function curls(g,cnt,r){const b=new Buf(),s=new T.IcosahedronGeometry(1,0);s.setAttribute('normal',s.attributes.position.clone());seeds(g,cnt,(p,n,k)=>{const q=r*R(.7,1.25),l=R(.82,1.12);p.addScaledVector(n,q*.35);b.add(s,new T.Color(k[0]*l,k[1]*l,k[2]*l),TR(p.x,p.y,p.z,R(6),R(6),0,q))});return b.geo()}

/* ---------- 입자 ---------- */
const PF=`varying vec4 vC;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;float a=(1.-smoothstep(SOFT,1.,r))*vC.a;gl_FragColor=vec4(vC.rgb*a,a*GLO);}`;
const pmat=(vs,un,soft,glo)=>new T.ShaderMaterial({vertexShader:vs,fragmentShader:`#define SOFT ${soft}\n#define GLO ${glo}\n`+PF,uniforms:{uT:U.uT,...un},transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendEquation:T.AddEquation});
export function snow(n,box,size,o={}){n=Math.round(n*LITE.tree);const g=new T.BufferGeometry(),p=[],s=[];for(let i=0;i<n;i++){p.push(R(box[0]),R(box[1]),R(box[2]));s.push(R(.5,1.5),R(TAU))}g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('s',new T.Float32BufferAttribute(s,2));
 const m=pmat(`attribute vec2 s;uniform float uT,uZ,uPx;uniform vec3 uB,uC,uK;varying vec4 vC;void main(){vec3 p=position;p.y-=uT*(.55+.35*s.x);p.x+=sin(uT*.7+s.y)*.35+uT*.12;p.z+=cos(uT*.5+s.y)*.3;p=mod(p-uC,uB)-uB*.5+uC;vec4 v=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=min(uZ*s.x*uPx/max(-v.z,.1),uPx*.05);float a=smoothstep(.3,1.4,-v.z)*min(1.,14./(gl_PointSize+6.));vC=vec4(uK,a*OPA);}`.replace('OPA',(o.a||.75).toFixed(3)),{uPx:U.uPx,uZ:{value:size},uB:{value:V(...box)},uC:{value:V(...(o.c||[0,box[1]/2,0]))},uK:{value:C(o.col||'#fff')}},.15,.08);const q=new T.Points(g,m);q.frustumCulled=false;q.renderOrder=5;return q}
/* 폭죽·반짝이: b=[{t,p,r,col,n,g}] */
export function sparks(b){const P=[],D=[],K=[],A=[];for(const q of b){const cs=[].concat(q.col).map(C);for(let i=0;i<q.n;i++){const u=R(-1,1),a=R(TAU),s=Math.sqrt(1-u*u),r=q.r*(q.shell?R(.86,1):R(.15,1)),c=cs[i%cs.length];for(let k=0;k<(q.tr||1);k++){P.push(...q.p);D.push(s*Math.cos(a)*r,(u+(q.up||0))*r,s*Math.sin(a)*r*(q.flat??1));K.push(c.r,c.g,c.b);A.push(q.t+k*.055,q.life||1.6,(q.s||.09)*(1-k*.14),q.g??.5)}}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('d',new T.Float32BufferAttribute(D,3));g.setAttribute('k',new T.Float32BufferAttribute(K,3));g.setAttribute('a',new T.Float32BufferAttribute(A,4));
 const m=pmat(`attribute vec3 d,k;attribute vec4 a;uniform float uT,uPx;varying vec4 vC;void main(){float t=uT-a.x,l=t/a.y;vec3 p=position+d*(1.-exp(-3.2*max(t,0.)));p.y-=a.w*t*t;vec4 v=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;float on=step(0.,t)*step(l,1.);gl_PointSize=on*min(a.z*uPx/max(-v.z,.1),uPx*.06)*(1.-l*.6);vec3 c=pow(k,vec3(.4545));vC=vec4(mix(vec3(1.),c,smoothstep(0.,.25,l)),on*pow(1.-l,1.2)*(.75+.25*sin(uT*30.+d.x*90.)));}`,{uPx:U.uPx},.1,.9);const q=new T.Points(g,m);q.frustumCulled=false;q.renderOrder=6;return q}

/* ---------- 하늘·렌더 ---------- */
export const skyM=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:U,vertexShader:`varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`,
 fragmentShader:COMMON+`varying vec3 vD;void main(){vec3 d=normalize(vD);vec3 c=skyc(d);float a=0.;
 vec3 g=d*90.;vec3 i=floor(g);float h=h31(i);if(h>.972){vec3 o=fract(g)-.5;float s=smoothstep(.32,.0,length(o))*(.6+.4*sin(uT*(1.+3.*fract(h*77.))+h*600.))*smoothstep(.02,.35,d.y)*uStar;c+=s*mix(vec3(1.,.8,.7),vec3(.7,.85,1.),fract(h*431.))*1.6;a=s*.5;}
 if(uAur>0.){float x=atan(d.x,-d.z);float w=x*3.+sin(x*4.+uT*.25)*.6;for(int k=0;k<2;k++){float fk=float(k);float y0=.26+fk*.14+.07*sin(w*1.7+fk*2.+uT*.2);float b=smoothstep(y0-.03,y0+.02,d.y)*exp(-(d.y-y0)*(7.-fk*2.));b*=.78+.22*sin(x*30.+sin(w*3.)*2.+uT*.6);b*=smoothstep(-.9,.5,sin(w*.9+fk*2.1+uT*.1));c+=uAur*b*mix(vec3(.05,.9,.62),vec3(.75,.2,.95),smoothstep(0.,.3,d.y-y0+.06*sin(w)));}}
 float m=dot(d,normalize(uMoon+vec3(1e-5)));if(length(uMoon)>.1){float disc=smoothstep(.9978,.9981,m);vec3 mc=vec3(1.,.93,.78)*(1.-.12*smoothstep(.2,.9,sin(d.x*70.+3.*sin(d.y*60.))*sin(d.y*82.+2.*sin(d.x*50.))));c=mix(c+vec3(1.,.8,.6)*(.22*pow(max(m,0.),60.)+.12*pow(max(m,0.),12.)),mc*1.15,disc);a=max(a,disc*.35);}
 gl_FragColor=vec4(tone(c),a);}`});
export const sky=()=>{const m=new T.Mesh(new T.SphereGeometry(50,32,20),skyM);m.frustumCulled=false;m.isSky=1;m.renderOrder=-1;return m};


export const texM=(cv,glow=.12)=>{const t=new T.CanvasTexture(cv);t.anisotropy=4;return new T.ShaderMaterial({side:T.DoubleSide,uniforms:{t:{value:t}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`uniform sampler2D t;varying vec2 v;void main(){vec4 c=texture2D(t,v);if(c.a<.4)discard;gl_FragColor=vec4(c.rgb,${glow.toFixed(2)});}`})};
export class Render{constructor(cv){const r=this.r=new T.WebGLRenderer({canvas:cv,antialias:false,powerPreference:'high-performance'});r.outputColorSpace=T.LinearSRGBColorSpace;r.setClearColor(0,0);r.autoClear=false;
  const rt=(w,h,o={})=>new T.WebGLRenderTarget(w,h,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false,...o});this.rt=rt;
  this.main=rt(16,16,{samples:LITE.ms,depthBuffer:true});this.main.scissorTest=true;this.sh=rt(LITE.sh,LITE.sh,{depthBuffer:true});const d=this.sh.depthTexture=new T.DepthTexture(LITE.sh,LITE.sh,T.UnsignedIntType);d.compareFunction=T.LessEqualCompare;d.minFilter=d.magFilter=T.LinearFilter;U.uShT.value=d;
  this.shM=new T.ShaderMaterial({side:T.DoubleSide,vertexShader:`void main(){vec4 p=vec4(position,1.);\n#ifdef USE_INSTANCING\np=instanceMatrix*p;\n#endif\ngl_Position=projectionMatrix*modelViewMatrix*p;}`,fragmentShader:`void main(){gl_FragColor=vec4(1.);}`});
  this.lc=new T.OrthographicCamera(-1,1,1,-1,.1,220);this.lc.layers.set(1);this.a=rt(16,16);this.b=rt(16,16);this.c=rt(16,16);this.d=rt(16,16);
  this.qs=new T.Scene();this.qc=new T.OrthographicCamera(-1,1,1,-1,0,1);this.q=new T.Mesh(new T.PlaneGeometry(2,2));this.q.frustumCulled=false;this.qs.add(this.q);
  const q=(fs,u)=>new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:u,vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:'varying vec2 v;'+fs});
  this.dn=q(`uniform sampler2D t;uniform vec2 px;void main(){vec4 c=.25*(texture2D(t,v+px*vec2(1,1))+texture2D(t,v+px*vec2(-1,1))+texture2D(t,v+px*vec2(1,-1))+texture2D(t,v+px*vec2(-1,-1)));float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c.rgb*min(1.,c.a*1.5+smoothstep(.92,1.,l)*.08),1.);}`,{t:{value:null},px:{value:new T.Vector2()}});
  this.bl=q(`uniform sampler2D t;uniform vec2 px;void main(){vec4 c=texture2D(t,v)*.2;for(int i=1;i<5;i++){float f=float(i);float w=i==1?.16:i==2?.12:i==3?.075:.045;c+=w*(texture2D(t,v+px*f*1.4)+texture2D(t,v-px*f*1.4));}gl_FragColor=c;}`,{t:{value:null},px:{value:new T.Vector2()}});
  this.cp=q(`uniform sampler2D t,b1,b2;uniform vec2 uSp;uniform float uSplit;uniform vec4 uA,uB;bool inR(vec4 r){return v.x>r.x&&v.y>r.y&&v.x<r.x+r.z&&v.y<r.y+r.w;}void main(){vec2 c0=vec2(.5);float sp=uSp.x;if(uSplit>.5){c0.x=v.x<.5?.25:.75;sp=v.x<.5?uSp.x:uSp.y;}bool pp=inR(uA)||inR(uB);if(pp)sp=0.;vec3 c=texture2D(t,v).rgb;vec2 d=v-c0;if(uSplit>.5)d.x*=2.;float rr=dot(d,d);if(sp>.01){vec2 s=(v-c0)*sp*.05*smoothstep(.03,.3,rr);float w=1.;for(int i=1;i<7;i++){vec2 e=v-s*float(i)*.5;bool q=e.x>uA.x&&e.y>uA.y&&e.x<uA.x+uA.z&&e.y<uA.y+uA.w||e.x>uB.x&&e.y>uB.y&&e.x<uB.x+uB.z&&e.y<uB.y+uB.w;if(!q){c+=texture2D(t,e).rgb;w+=1.;}}c/=w;}
   c+=texture2D(b1,v).rgb*.75+texture2D(b2,v).rgb*.8;c=min(c,vec3(1.));c=mix(c,c*c*(3.-2.*c),.28);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.12);if(!pp)c*=1.-rr*.38;gl_FragColor=vec4(c,1.);}`,{t:{value:null},b1:{value:null},b2:{value:null},uSp:{value:new T.Vector2()},uSplit:{value:0},uA:{value:new T.Vector4()},uB:{value:new T.Vector4()}})}
 size(w,h,q){this.w=w;this.h=h;this.r.setPixelRatio(1);const W=Math.max(2,Math.round(w*q)),H=Math.max(2,Math.round(h*q));this.r.setSize(W,H,false);this.W=W;this.H=H;this.main.setSize(W,H);for(const k of'abcd')this[k].setSize(Math.ceil(W/(k<'c'?4:8)),Math.ceil(H/(k<'c'?4:8)))}
 pass(m,o,u){for(const k in u)m.uniforms[k].value=u[k];this.q.material=m;this.r.setRenderTarget(o);this.r.render(this.qs,this.qc)}
 shadow(sc,t,s){const r=this.r,l=this.lc;l.left=-s;l.right=s;l.top=s;l.bottom=-s;l.position.copy(t).addScaledVector(U.uL.value,100);l.lookAt(t);l.updateProjectionMatrix();l.updateMatrixWorld();U.uShR.value=.05/s;U.uShM.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(l.projectionMatrix).multiply(l.matrixWorldInverse);sc.overrideMaterial=this.shM;r.setRenderTarget(this.sh);r.clear();r.render(sc,l);sc.overrideMaterial=null}
 view(sc,cam,x,y,w,h){const m=this.main,a=[x*this.W,y*this.H,w*this.W,h*this.H].map(Math.round);m.viewport.set(...a);m.scissor.set(...a);U.uPx.value=a[3];this.r.setRenderTarget(m);this.r.clear();this.r.render(sc,cam)}
 end(sp0,sp1,split,A=[0,0,0,0],B=[0,0,0,0]){this.cp.uniforms.uA.value.set(...A);this.cp.uniforms.uB.value.set(...B);const v=(w,h)=>new T.Vector2(w,h),w=this.W,h=this.H;this.pass(this.dn,this.a,{t:this.main.texture,px:v(1/w,1/h)});this.pass(this.bl,this.b,{t:this.a.texture,px:v(4/w,0)});this.pass(this.bl,this.a,{t:this.b.texture,px:v(0,4/h)});this.pass(this.bl,this.c,{t:this.a.texture,px:v(10/w,0)});this.pass(this.bl,this.d,{t:this.c.texture,px:v(0,10/h)});
  this.pass(this.cp,null,{t:this.main.texture,b1:this.a.texture,b2:this.d.texture,uSp:v(sp0,sp1),uSplit:split?1:0})}}

/* 움직이지 않는 모양은 그래픽 메모리에 올린 뒤 본체 메모리에서 지운다 */
export const slim=root=>{if(!LITE.on)return;const f=function(){this.array=null};root.traverse(m=>{const g=m.geometry;if(!g||!g.userData.m||g.userData.keep||g.userData.slim||!m.isMesh)return;g.userData.slim=1;if(!g.boundingSphere)g.computeBoundingSphere();for(const k in g.attributes){const a=g.attributes[k];if(a.usage===T.StaticDrawUsage&&!a.isInterleavedBufferAttribute)a.onUpload(f)}if(g.index)g.index.onUpload(f)})};
/* 동적 입자 */
export class Parts{constructor(n,add){this.n=n;this.i=0;this.d=[];const g=this.g=new T.BufferGeometry();this.P=new Float32Array(n*3);this.K=new Float32Array(n*4);this.Z=new Float32Array(n);g.setAttribute('position',new T.BufferAttribute(this.P,3));g.setAttribute('k',new T.BufferAttribute(this.K,4));g.setAttribute('z',new T.BufferAttribute(this.Z,1));
  const m=new T.ShaderMaterial({uniforms:{uPx:U.uPx},vertexShader:`attribute vec4 k;attribute float z;uniform float uPx;varying vec4 c;void main(){c=k;vec4 v=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;gl_PointSize=min(z*uPx*projectionMatrix[1][1]*.5/max(-v.z,.2),uPx*.25);}`,fragmentShader:`varying vec4 c;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;float a=(1.-smoothstep(${add?'.1':'.35'},1.,r))*c.a;gl_FragColor=${add?'vec4(c.rgb*a,a*.8)':'vec4(c.rgb,a)'};}`,transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:add?T.OneFactor:T.SrcAlphaFactor,blendDst:add?T.OneFactor:T.OneMinusSrcAlphaFactor,blendSrcAlpha:add?T.OneFactor:T.ZeroFactor,blendDstAlpha:T.OneFactor});
  this.o=new T.Points(g,m);this.o.frustumCulled=false;this.o.renderOrder=6;for(let i=0;i<n;i++)this.d.push({l:0})}
 emit(p,v,col,size,life,o={}){const q=this.d[this.i];q.l=q.L=life;q.x=p.x;q.y=p.y;q.z=p.z;q.vx=v.x;q.vy=v.y;q.vz=v.z;q.c=col;q.s=size;q.g=o.g||0;q.gr=o.gr||0;q.dr=o.dr||0;q.a=o.a??1;this.i=(this.i+1)%this.n}
 step(dt){for(let i=0;i<this.n;i++){const q=this.d[i];if(q.l>0){q.l-=dt;const k=Math.exp(-q.dr*dt);q.vx*=k;q.vy=q.vy*k-q.g*dt;q.vz*=k;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;q.s+=q.gr*dt;const f=Math.max(0,q.l/q.L);this.P[i*3]=q.x;this.P[i*3+1]=q.y;this.P[i*3+2]=q.z;this.K[i*4]=q.c.r;this.K[i*4+1]=q.c.g;this.K[i*4+2]=q.c.b;this.K[i*4+3]=f*q.a;this.Z[i]=q.s}else if(this.Z[i]){this.Z[i]=0;this.K[i*4+3]=0}}for(const k of['position','k','z'])this.g.attributes[k].needsUpdate=true}}
export const env=o=>{U.uL.value.set(...(o.L||[.5,.8,.5])).normalize();for(const[k,u]of[['LC','uLC'],['sky','uSky'],['gnd','uGnd'],['rim','uRim'],['S0','uS0'],['S1','uS1'],['S2','uS2']]){const a=[].concat(o[k]||'#000');U[u].value.copy(C(a[0])).multiplyScalar(a[1]??1)}U.uFog.value=o.fog??.02;U.uMoon.value.set(...(o.moon||[0,0,0]));U.uStar.value=o.star??1;U.uAur.value=o.aur||0;U.uExp.value=o.exp||1.25;U.uOn.value=-99};
/* 두 환경 사이를 섞는다: 물 위 ↔ 물속 */
const EV=o=>{const c=k=>{const a=[].concat(o[k]||'#000');return C(a[0]).multiplyScalar(a[1]??1)};return{L:V(...(o.L||[.5,.8,.5])).normalize(),c:['LC','sky','gnd','rim','S0','S1','S2'].map(c),n:[o.fog??.02,o.star??1,o.aur||0,o.exp||1.25],m:V(...(o.moon||[0,0,0]))}},EC=new Map();
export const envMix=(a,b,t)=>{const A=EC.get(a)||EC.set(a,EV(a)).get(a),B=EC.get(b)||EC.set(b,EV(b)).get(b);U.uL.value.copy(A.L).lerp(B.L,t).normalize();['uLC','uSky','uGnd','uRim','uS0','uS1','uS2'].forEach((k,i)=>U[k].value.copy(A.c[i]).lerp(B.c[i],t));['uFog','uStar','uAur','uExp'].forEach((k,i)=>U[k].value=mix(A.n[i],B.n[i],t));if(t<.5)U.uMoon.value.copy(A.m);else U.uMoon.value.copy(B.m)};
export const pl=(i,p,r,c,k=1)=>{U.uPP.value[i].set(p[0],p[1],p[2],r);U.uPC.value[i].copy(C(c)).multiplyScalar(k)};
