import {T,V,C,cl,mix,ss,TAU,R,sr,M,mat,Bld,Buf,TR,mesh,S,tube,el,cap,sym,sdf,surf,grad,sculpt,fur,curls,inst} from './engine.js';
const paint=(base,L)=>{const b=C(base),P=L.map(q=>({...q,k:C(q.col)}));return(p,n)=>{const c=b.clone();for(const q of P){let w;if(q.fn)w=q.fn(p,n);else{const r=q.r,d=Math.min(Math.hypot((p[0]-q.c[0])/r[0],(p[1]-q.c[1])/r[1],(p[2]-q.c[2])/r[2]),q.s?Math.hypot((p[0]+q.c[0])/r[0],(p[1]-q.c[1])/r[1],(p[2]-q.c[2])/r[2]):9);w=1-ss(1-(q.f??.35),1,d)}c.lerp(q.k,w*(q.a??1))}return c}};
const sp=(x,y,z,r,col,o={})=>({c:[x,y,z],r:Array.isArray(r)?r:[r,r,r],col,s:x!==0,...o});
const eyeM={};const eyeMat=i=>eyeM[i]??=i[0]==='!'?mat({iris:i.slice(1),spec:1.7,sheen:0,def:{EYE:1}}):mat({iris:i,gloss:0,spec:i[0]==='!'?1.6:.8,sheen:0,def:{EYE:1}});
const DARK=C('#1c0d0a');

/* 눈: 납작한 아몬드형 렌즈 + 눈꺼풀 선 + 가는 속눈썹 */
const lash=(bf,a,b,r,s)=>{const A=V(...a),B=V(...b),m=A.clone().lerp(B,.55);m.y-=A.distanceTo(B)*.16;const g=new T.TubeGeometry(new T.QuadraticBezierCurve3(A,m,B),7,r,5,false),P=g.attributes.position;for(let i=0;i<=7;i++){const k=Math.pow(1-i/7,.7),c=new T.QuadraticBezierCurve3(A,m,B).getPoint(i/7);for(let j=0;j<=5;j++){const q=i*6+j;P.setXYZ(q,mix(c.x,P.getX(q),k),mix(c.y,P.getY(q),k),mix(c.z,P.getZ(q),k))}}bf.add(g,DARK)};
const alm=x=>Math.pow(Math.max(0,1-x*x),.12);
const lens=(()=>{const g=new T.SphereGeometry(1,44,32),P=g.attributes.position,N=g.attributes.normal;for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i);P.setXYZ(i,x*1.04,y*alm(x)*(y>0?.93:.9),z*.46);N.setXYZ(i,x*.7,y*.7,z);}g.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(P.count*3).fill(1),3));return g})();
const eyeUnit=(iris,s,ll)=>{const g=new T.Group();g.add(mesh(lens,eyeMat(iris),false));const bf=new Buf(),up=[],dn=[];for(let i=0;i<=22;i++){const a=i/22*Math.PI,x=Math.cos(a),y=Math.sin(a)*alm(x);up.push([x*1.05,y*.95,.07+.05*Math.sin(a)]);dn.push([x*1.05,-y*.92,.06+.04*Math.sin(a)])}bf.add(tube(up,.046,44,7),DARK);bf.add(tube(dn,.02,44,6),DARK);
 lash(bf,[s*.96,.2,.1],[s*(1.05+.2*ll),.2+.17*ll,.1],.05,s);g.add(mesh(bf.geo(),M.matte,false));return g};

/* 공통 조립 */
export function rig(o){
 o.eye={...o.eye,r:o.eye.r*.7,x:o.eye.x*.95};
 const root=new T.Group(),hip=new T.Group();root.add(hip);hip.position.y=o.leg;const ch={root,hip,o,legs:[],ears:[],eyes:[],arcs:[],parts:{}};
 const hairs=g=>{const q=mesh(g,M.fur,false);q.isHair=1;q.n=g.index.count;return q};
 ch.lod=k=>root.traverse(q=>{if(q.isHair)q.geometry.setDrawRange(0,Math.floor(q.n*k/9)*9)});
 const skin=(par,pr,k,pt,n,fo)=>{const g=sculpt(pr,k,pt,n);const m=mesh(g,M.furB);par.add(m);if(fo.curl){m.add(mesh(curls(g,fo.n,fo.w),M.fur));m.add(hairs(fur(g,fo.n*7,fo.w*2,.007,V(0,0,0),0,.9,.95,1.08)))}else m.add(hairs(fur(g,fo.n*2.3,fo.L,(fo.w||.011)*.74,fo.comb||V(0,-1,-.3),fo.lay??.5,fo.jit??.24,fo.dark??.84,fo.lite??1.1)));return m};
 ch.skin=skin;
 if(o.body)ch.body=skin(hip,o.body,o.bk||.12,paint(o.col,o.bpt||[]),o.bn||38,{L:o.L,n:o.nb||7000,...o.f,...o.bf});
 const nk=ch.neck=new T.Group();nk.position.set(...o.at);hip.add(nk);const hd=ch.head=new T.Group();nk.add(hd);
 const hf=sdf(o.head,o.hk||.12),mask=p=>{let m=1;const e=o.eye;for(const s of[-1,1])m=Math.min(m,ss(e.r*1.0,e.r*1.9,Math.hypot(p.x-s*e.x,p.y-e.y-e.r*.25,(p.z-ch.ez)*.55)));m=Math.min(m,ss(.045,.15,Math.hypot(p.x,p.y-o.nose.y,p.z-ch.nz)));m=Math.min(m,ss(.05,.13,Math.hypot(p.x,p.y-o.nose.y+(o.mouth||.075)+.03,(p.z-ch.nz)*.8)));return m};
 const E=surf(hf,[o.eye.x,o.eye.y,2],[0,0,-1]);ch.ez=E[2];const NZ=surf(hf,[0,o.nose.y,2],[0,0,-1]);ch.nz=NZ[2];
 const hL=o.f?.hL||o.L;ch.hm=skin(hd,o.head,o.hk||.12,paint(o.col,[...(o.hpt||[]),sp(o.eye.x*1.28,o.eye.y-o.eye.r*1.55,ch.ez-.05,[.085,.055,.12],'#ff6f7d',{f:.8,a:.6})]),46,{n:o.nh||8000,...o.f,L:p=>(typeof hL==='function'?hL(p):hL)*(.12+.88*mask(p)),comb:o.f?.hcomb||((p)=>V(p.x*1.5,p.y*.6-.1,-1)),...(o.hf||{})});
 /* 눈 */
 for(const s of[-1,1]){const g=new T.Group(),e=o.eye,n=grad(hf,E);g.position.set(s*(e.x-n[0]*e.r*.1),e.y-n[1]*e.r*.1,ch.ez-n[2]*e.r*(e.out??.1));g.rotation.order='YXZ';g.rotation.y=s*Math.atan2(n[0],n[2])*.9;g.rotation.x=-Math.asin(n[1])*.75;g.rotation.z=s*(e.tilt??.1);
  const b=eyeUnit(e.iris,s,e.lash?1.45:1);b.scale.set(e.r,e.r*(e.tall||1.1),e.r);g.add(b);
  const sm=o.smile||{},ty=[].concat(sm.eyes||'arc'),et=ty[s<0?0:ty.length-1],bf=new Buf(),R0=e.r,th=R0*(sm.th||.085),A=f=>Array.from({length:13},(_,i)=>f(i/12));
  if(et==='arc')bf.add(tube(A(u=>{const a=mix(.1,.9,u)*Math.PI;return[Math.cos(a)*R0*1.02,Math.sin(a)*R0*(sm.hi||.55)-R0*.2,R0*(.34-.08*Math.abs(Math.cos(a)))]}),th,24,8),DARK);
  if(et==='down'){bf.add(tube(A(u=>{const a=mix(.08,.92,u)*Math.PI;return[Math.cos(a)*R0*1.05,-Math.sin(a)*R0*.42+R0*.1,R0*.36]}),th,24,8),DARK);lash(bf,[s*R0*1.0,R0*.02,R0*.34],[s*R0*1.3,-R0*.16,R0*.36],th*.8,s)}
  if(et==='gt'){const p=[[s*R0*.85,R0*.62,R0*.26],[-s*R0*.55,0,R0*.36],[s*R0*.85,-R0*.55,R0*.26]];for(const[a,b]of[[0,1],[1,2]])bf.add(new T.TubeGeometry(new T.LineCurve3(V(...p[a]),V(...p[b])),8,th*1.15,8),DARK);for(const q of p)bf.add(S.ball8,DARK,TR(...q,0,0,0,th*1.15))}
  if(et==='half'){const lg=new T.SphereGeometry(1,40,28),P=lg.attributes.position;for(let i=0;i<P.count;i++){const x=P.getX(i),y=Math.max(P.getY(i),.1-.12*x*s);P.setXYZ(i,x*1.09,y*alm(P.getX(i))*1.02,P.getZ(i)*.52)}lg.computeVertexNormals();const lc=C(sm.lid||o.col);bf.add(lg,lc,TR(0,0,0,0,0,0,[R0,R0*(e.tall||1.1),R0]));bf.add(tube(A(u=>{const x=mix(-1.06,1.06,u);return[x*R0,R0*(.1-.12*x*s),R0*(.5*Math.sqrt(Math.max(0,1-x*x*.8))+.02)]}),th*.75,24,7),DARK)}
  if(!bf.p.length)bf.add(S.ball8,DARK,TR(0,0,-R0,0,0,0,.0001));const arc=mesh(bf.geo(),M.matte,false);arc.ty=et;arc.visible=false;g.add(arc);
  hd.add(g);ch.eyes.push(b);ch.arcs.push(arc)}
 /* 코·입 */
 const f=new Bld(),nr=o.nose.r;f.add('gloss',S.ball,o.nose.col||'#2a1414',0,o.nose.y,ch.nz+nr*.25,-.2,0,0,[nr*1.25,nr*.9,nr*.8]);const my=o.nose.y-(o.mouth||.075),mw=o.mw||.06,q=(x,y)=>{const p=surf(hf,[x,y,2],[0,0,-1]);return[p[0],p[1],p[2]+.004]};
 f.add('matte',tube([q(0,o.nose.y-nr*.6),q(0,my+.02)],.006,6,6),DARK);for(const s of[-1,1])f.add('matte',tube([q(0,my+.018),q(s*mw*.45,my-.004),q(s*mw,my+.006),q(s*mw*1.35,my+.03)],.0075,14,6),DARK);
 if(o.tongue){const p=q(0,my-.022);f.add('matte',S.ball,'#ff7f93',0,p[1]-.012,p[2],-.3,0,0,[.032,.045,.016])}
 if(o.whisk)for(const s of[-1,1])for(let i=0;i<3;i++){const p=q(s*.1,my+.02+i*.02);f.add('matte',tube([p,[s*.24,p[1]+(i-1)*.035,p[2]-.02],[s*.36,p[1]+(i-1)*.075-.02,p[2]-.08]],.0028,8,4),'#fff6ea')}
 hd.add(f.build());
 {const sm=o.smile||{},p=q(0,my-.012),k=sm.m||'talk';if(k){const g=ch.mo=new T.Group();g.position.set(0,my+.004,p[2]-.004);g.rotation.x=.18;const b=new Bld(),w=mw*(sm.mw||.95),h=sm.mh||.06;const D=new T.SphereGeometry(1,24,18),P=D.attributes.position;for(let i=0;i<P.count;i++)if(P.getY(i)>0)P.setY(i,P.getY(i)*.12);D.computeVertexNormals();
  b.add('matte',D,'#5a1020',0,0,0,0,0,0,[w,h,.022]);if(k!=='o')b.add('matte',S.ball,'#ff7d92',0,-h*(k==='pant'?.95:.62),.012,k==='pant'?-.25:0,0,0,[w*.55,h*(k==='pant'?.85:.4),.018]);if(k==='fang')for(const s of[-1,1])b.add('matte',S.cone,'#fffdf6',s*w*.5,-h*.16,.016,Math.PI,0,0,[.007,.024,.007]);if(k==='grin')b.add('matte',S.ball,'#fffdf6',0,-h*.1,.012,0,0,0,[w*.78,h*.16,.014]);g.add(b.build());g.visible=false;hd.add(g)}}
 /* 다리 */
 const LG=o.legs;ch.lg=LG;const mkU=q=>sculpt([cap([0,.03,0],[0,-LG.up*.45,0],LG.r*q,LG.r*mix(1,q,.45)),cap([0,-LG.up*.45,0],[0,-LG.up,0],LG.r*mix(1,q,.45),LG.r*.98)],.06,paint(LG.col||o.col,[]),20),upF=mkU(1.45),upB=mkU(o.leg>.4?2.0:1.6),lo=sculpt([el(0,0,0,LG.r*1.02),cap([0,0,0],[0,-LG.lo+LG.r*.5,0],LG.r*.9,LG.r*.74),el(0,-LG.lo+LG.r*.75,LG.r*.25,LG.r*1.1,LG.r*.8,LG.r*1.3)],.04,paint(LG.col||o.col,[{fn:p=>1-ss(-LG.lo+LG.r*1.2,-LG.lo+LG.r*2.2,p[1]),col:LG.sock||o.col}]),20);
 const ff=(g,n)=>o.f?.curl&&LG.curl?curls(g,n,o.f.w*.8):fur(g,n*2.2,(LG.L||o.L*.6),(o.f?.w||.011)*.62*(o.f?.curl?.4:1),V(0,-1,0),.6,.22,.85,1.08);const ufF=ff(upF,LG.n||500),ufB=ff(upB,(LG.n||500)*1.3),lf=ff(lo,LG.n||500);
 const hoof=LG.hoof?new Bld().add('gloss',S.ball,LG.hoof,0,-LG.lo+LG.r*.35,LG.r*.25,0,0,0,[LG.r*1.12,LG.r*.7,LG.r*1.3]):null;
 for(const[x,z]of[[1,1],[-1,1],[1,-1],[-1,-1]]){const g=new T.Group();g.position.set(x*LG.x,LG.y||0,z>0?LG.zf:LG.zb);const a=mesh(z>0?upF:upB,M.furB);a.add(hairs(z>0?ufF:ufB));g.bk=z<0;g.sx=x;g.add(a);const k=new T.Group();k.position.y=-LG.up;const b=mesh(lo,M.furB);b.add(hairs(lf));k.add(b);if(hoof)k.add(hoof.build());if(LG.pom){const pg=sculpt([el(0,-LG.lo*.42,0,LG.pom)],.05,paint(o.col,[]),14);const pm=mesh(curls(pg,190,o.f.w),M.fur);k.add(pm)}g.add(k);g.k=k;hip.add(g);ch.legs.push(g)}
 /* 귀·꼬리 */
 for(const s of[-1,1]){const e=o.ear,g=new T.Group();g.position.set(s*e.at[0],e.at[1],e.at[2]);g.r0=[e.rot[0],s*e.rot[1],s*e.rot[2]];const w=new T.Group();w.scale.set(s*(e.sc?.[0]||1),e.sc?.[1]||1,e.sc?.[2]||1);w.add(skin(new T.Group(),e.pr,e.k||.06,paint(e.col||o.col,e.pt||[]),26,{L:o.L*.7,n:e.n||900,...o.f,comb:e.comb||V(0,1,0),...(e.f||{})}));g.add(w);hd.add(g);ch.ears.push(g);g.rotation.set(...g.r0)}
 if(o.tail){const g=ch.tail=new T.Group();g.position.set(...o.tail.at);g.r0=o.tail.rot||[0,0,0];skin(g,o.tail.pr,o.tail.k||.05,paint(o.tail.col||o.col,o.tail.pt||[]),28,{L:o.L,n:o.tail.n||900,...o.f,...(o.tail.f||{})});g.rotation.set(...g.r0);hip.add(g)}
 ch.hf=hf;root.isChar=1.3+(o.leg>.8?.6:0);return ch}

/* 소품 */
export const scarf=(r,c1,c2,tail=1)=>{const g=new T.Group(),b=new Bld(),pt=[];for(let i=0;i<24;i++){const a=i/24*TAU;pt.push([Math.cos(a)*r,Math.sin(a*2)*.012,Math.sin(a)*r*1.05])}const ck=(a)=>{const k=Math.floor((Math.atan2(a.z,a.x)/TAU+1)*14)%2;return C(k?c1:c2)};b.add('matte',tube(pt,r*.3,96,12,true),ck);b.add('matte',tube(pt.map(p=>[p[0]*1.03,p[1]+r*.22,p[2]*1.03]),r*.22,96,10,true),ck);g.add(b.build());if(tail){const t=g.tail=new T.Group();t.position.set(r*.45,-r*.05,r*1.05);const q=new Bld();for(let i=0;i<7;i++)q.add('matte',S.ball,i%2?c1:c2,0,-r*.1-i*r*.24,0,0,0,0,[r*.3,r*.17,r*.1]);for(let i=0;i<5;i++)q.add('matte',S.cyl,c1,(i-2)*r*.12,-r*1.85,0,0,0,0,[r*.035,r*.25,r*.035]);t.add(q.build());g.add(t)}return g};
export const hat=(s=1,col='#d8203f')=>{const g=new T.Group(),b=new Bld(),pts=[[0,0,0],[0,.13,0],[.03,.24,-.01],[.11,.32,-.02],[.2,.31,0]],cv=new T.CatmullRomCurve3(pts.map(p=>V(...p)));const N=22,P=[],Nn=[],I=[];for(let i=0;i<=N;i++){const u=i/N,c=cv.getPoint(u),t=cv.getTangent(u),a=V(0,0,1),bb=V().crossVectors(t,a).normalize(),r=mix(.17,.025,u**.85);for(let j=0;j<=20;j++){const w=j/20*TAU,n=V().addScaledVector(a,Math.cos(w)).addScaledVector(bb,Math.sin(w));P.push(c.x+n.x*r,c.y+n.y*r,c.z+n.z*r);Nn.push(n.x,n.y,n.z)}}for(let i=0;i<N;i++)for(let j=0;j<20;j++){const a=i*21+j,k=a+21;I.push(a,a+1,k,a+1,k+1,k)}const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(P,3));q.setAttribute('normal',new T.Float32BufferAttribute(Nn,3));q.setIndex(I);b.add('matte',q,col);
 const w=C('#fff7f0'),tr=()=>w,ring=[];for(let i=0;i<20;i++)ring.push([Math.cos(i/20*TAU)*.17,.01,Math.sin(i/20*TAU)*.17]);g.add(b.build());const rg=new Buf().add(tube(ring,.045,60,10,true),w).geo(),pg=new Buf().add(S.ball,w,TR(.215,.3,0,0,0,0,.06)).geo();for(const[a,n]of[[rg,2200],[pg,700]]){g.add(mesh(a,M.fur));g.add(mesh(fur(a,n,.035,.006,V(0,0,0),0,.6,.86,1.05),M.fur,false))}g.scale.setScalar(s);return g};
export const bow=(s,col,dot='#fff')=>{const b=new Bld();for(const k of[-1,1]){b.add('matte',S.ball,col,k*.1,0,0,0,0,k*.25,[.1,.07,.05]);b.add('matte',S.ball,col,k*.06,-.09,0,0,0,k*.5,[.035,.08,.018])}b.add('gold',S.ball,'#ffc64d',0,0,.03,0,0,0,.04);const g=b.build();g.scale.setScalar(s);return g};
export const bell=s=>{const b=new Bld();b.add('gold',S.ball,'#ffbe3d',0,0,0,0,0,0,.05).add('matte',S.box,'#3a1a08',0,-.02,.045,0,0,0,[.05,.009,.012]);const g=b.build();g.scale.setScalar(s);return g};
const antler=(pr,col,k=.03)=>{const g=sculpt(pr,k,p=>C(col).lerp(C('#fff0d8'),ss(.1,.6,p[1])*.55),40);return mesh(g,M.matte)};
const bulbs=(list,r)=>{const g=new T.Group();g.m=[];list.forEach(([p,c])=>{const m=mat({glow:1,col:c,gloss:.5});const b=mesh(S.ball,m,false);b.position.set(...p);b.scale.set(r,r*1.25,r);g.add(b);g.m.push(m)});return g};
const BC=['#ff3b5c','#ffc531','#2fe38f','#39b9ff','#ff6bd0'];

export function baby(){sr(11);const c=rig({col:'#c07f42',leg:.46,L:.042,at:[0,.44,.3],body:[el(0,.1,-.05,.2,.195,.31),el(0,.13,.18,.165,.18,.16),cap([0,.2,.2],[0,.46,.31],.13,.105)],bk:.14,
 bpt:[sp(0,-.06,.1,[.2,.17,.5],'#ffe9cd',{f:.5}),sp(0,.18,.4,[.13,.28,.17],'#ffeed6',{f:.6}),...[[.1,.27,-.05],[.13,.2,.05],[.15,.2,-.14],[.08,.27,-.2],[.17,.12,-.03],[.12,.18,-.27],[.04,.3,-.12],[.17,.1,-.2]].map(p=>sp(...p,.034,'#fff6e6',{f:.3}))],
 head:[el(0,.2,0,.27,.255,.245),el(0,.085,.2,.135,.105,.15),...sym(el(.13,.1,.1,.125,.115,.13))],hk:.12,hpt:[sp(0,.05,.27,[.17,.12,.2],'#fff0da',{f:.5}),sp(.13,.32,.2,[.075,.05,.1],'#ffe6c2',{f:.8,a:.8}),sp(0,.33,.15,[.06,.16,.2],'#9c5f2c',{f:.9,a:.55})],
 smile:{eyes:'arc',hi:.7,m:'open',mw:1.0,mh:.062,mo:'nod'},eye:{x:.142,y:.195,r:.09,iris:'#8a4a1c',tall:1.14},nose:{y:.115,r:.043,col:'#e8506a'},mouth:.072,tongue:0,
 legs:{x:.105,zf:.2,zb:-.23,y:.02,up:.2,lo:.27,r:.055,sock:'#fff0da',hoof:'#4a2416',n:700},
 ear:{at:[.235,.3,-.03],rot:[.1,-.35,-1.05],pr:[el(0,.15,0,.085,.17,.04)],pt:[{fn:(p,n)=>n[2]>.35?ss(.95,.6,Math.hypot(p[0]/.062,(p[1]-.14)/.135)):0,col:'#ffb0a4'}],n:1300},
 tail:{at:[0,.2,-.33],rot:[-.6,0,0],pr:[el(0,.06,0,.055,.09,.05)],pt:[sp(0,.05,-.05,[.05,.1,.05],'#fff6e6')],n:500}});
 for(const s of[-1,1]){const a=antler([cap([s*.1,.4,-.02],[s*.13,.55,-.03],.026,.022),cap([s*.13,.55,-.03],[s*.2,.66,-.02],.022,.017),cap([s*.13,.54,-.03],[s*.08,.63,.02],.019,.015)],'#a87444');c.head.add(a)}
 const b=c.bulb=bulbs([[[-.2,.69,-.02],BC[0]],[[-.08,.66,.02],BC[1]],[[.08,.66,.02],BC[2]],[[.2,.69,-.02],BC[3]]],.036);c.head.add(b);c.glow=k=>b.m.forEach((m,i)=>{m.uniforms.uGlow.value=(Array.isArray(k)?k[i]:k)*3.2+.05});c.glow(.5);
 c.sr=.15;const s=c.scarf=scarf(.15,'#e2264d','#fff3e4');s.position.set(0,.4,.275);s.rotation.x=.35;c.hip.add(s);c.top=.43;c.nm='baby';return c}
export function mom(){sr(12);const c=rig({col:'#d49a5e',leg:.92,L:.05,at:[0,.82,.5],body:[el(0,.14,-.1,.27,.27,.44),el(0,.2,.25,.23,.26,.23),cap([0,.3,.3],[0,.84,.52],.19,.13)],bk:.2,bpt:[sp(0,-.08,.05,[.27,.2,.7],'#fff0dc',{f:.5}),sp(0,.35,.62,[.17,.5,.22],'#fff3e2',{f:.6})],nb:9000,
 head:[el(0,.2,0,.265,.25,.24),el(0,.08,.24,.13,.1,.2),...sym(el(.12,.1,.1,.12,.11,.13))],hpt:[sp(0,.04,.33,[.165,.12,.24],'#fff3e2',{f:.5}),sp(0,.33,.15,[.06,.16,.2],'#b0743a',{f:.9,a:.5})],
 smile:{eyes:'down',mo:'tilt',th:.07},eye:{x:.145,y:.2,r:.082,iris:'#4d7a3a',tall:1.12,lash:1},nose:{y:.115,r:.043,col:'#7a3a35'},
 legs:{x:.15,zf:.28,zb:-.36,y:.04,up:.44,lo:.52,r:.066,sock:'#fff0dc',hoof:'#4a2416',n:900},
 ear:{at:[.235,.29,-.03],rot:[.1,-.35,-1.15],pr:[el(0,.16,0,.08,.18,.04)],pt:[{fn:(p,n)=>n[2]>.35?ss(.95,.6,Math.hypot(p[0]/.058,(p[1]-.15)/.14)):0,col:'#ffb9a8'}],n:1300},
 tail:{at:[0,.25,-.52],rot:[-.7,0,0],pr:[el(0,.07,0,.065,.11,.055)],col:'#fff0dc',n:500}});
 for(const s of[-1,1])c.head.add(antler([cap([s*.09,.4,-.04],[s*.16,.62,-.08],.028,.022),cap([s*.16,.62,-.08],[s*.26,.8,-.06],.022,.015),cap([s*.15,.58,-.07],[s*.07,.72,-.01],.018,.013)],'#b98553'));
 const w=new Bld();for(let i=0;i<26;i++){const a=i/26*TAU,x=Math.cos(a)*.2,z=Math.sin(a)*.18-.02;w.add('matte',S.ball8,['#1f8f5a','#2fb574','#157047'][i%3],x,.43+Math.sin(a)*-.035,z,R(3),R(3),R(3),[.055,.02,.03]);if(i%4===0)w.add('gloss',S.ball,i%8?'#ff2f55':'#ffd35a',x*1.08,.455-Math.sin(a)*.035,z*1.08,0,0,0,.03)}w.add('gloss',S.ball,'#ff7fb0',.12,.47,.17,0,0,0,.045);c.head.add(w.build());
 c.sr=.19;const s=c.scarf=scarf(.19,'#ff5f9e','#ffe3ee');s.position.set(0,.68,.44);s.rotation.x=.4;c.hip.add(s);c.nm='mom';return c}
export function dad(){sr(13);const c=rig({col:'#7d4a28',leg:1.05,L:.06,at:[0,.92,.55],body:[el(0,.18,-.12,.34,.33,.52),el(0,.28,.28,.31,.34,.28),cap([0,.38,.34],[0,.92,.56],.27,.17)],bk:.22,bpt:[sp(0,-.1,.05,[.32,.22,.8],'#e8c79c',{f:.5}),sp(0,.42,.68,[.25,.55,.3],'#ffe9cc',{f:.55})],nb:10000,bf:{L:p=>.055+.1*ss(.2,.55,p.z)*ss(-.1,.4,p.y)*ss(1,.8,p.y)},
 head:[el(0,.21,0,.285,.265,.255),el(0,.09,.25,.155,.125,.2),...sym(el(.13,.1,.1,.13,.12,.14))],hpt:[sp(0,.04,.33,[.19,.14,.24],'#f6dcb8',{f:.5}),sp(0,.34,.15,[.07,.16,.2],'#55301a',{f:.9,a:.6}),sp(.14,.34,.19,[.08,.03,.1],'#4a2814',{f:.6})],
 smile:{eyes:'arc',hi:.3,th:.12,m:'grin',mw:1.25,mh:.06,mo:'nod'},eye:{x:.15,y:.205,r:.076,iris:'#7a4a20',tall:1.05},nose:{y:.135,r:.055,col:'#33170f'},mouth:.085,mw:.075,
 legs:{x:.19,zf:.32,zb:-.42,y:.06,up:.5,lo:.61,r:.085,sock:'#f0d2a8',hoof:'#2e150d',n:1000},
 ear:{at:[.25,.29,-.04],rot:[.1,-.35,-1.2],pr:[el(0,.15,0,.08,.17,.045)],pt:[{fn:(p,n)=>n[2]>.35?ss(.95,.6,Math.hypot(p[0]/.055,(p[1]-.14)/.13)):0,col:'#e8a48c'}],n:1300},
 tail:{at:[0,.3,-.62],rot:[-.7,0,0],pr:[el(0,.07,0,.075,.12,.06)],col:'#f0d2a8',n:500}});
 const tips=[];for(const s of[-1,1]){const p=(x,y,z)=>[s*x,y,z];c.head.add(antler([cap(p(.1,.4,-.05),p(.24,.62,-.12),.042,.036),cap(p(.24,.62,-.12),p(.44,.82,-.12),.036,.03),cap(p(.44,.82,-.12),p(.5,1.08,-.06),.03,.02),cap(p(.22,.58,-.1),p(.2,.8,.04),.028,.018),cap(p(.35,.73,-.12),p(.33,.98,-.04),.028,.018),cap(p(.46,.9,-.1),p(.64,1,-.04),.024,.016)],'#8a5a34',.05));tips.push(p(.5,1.02,-.03),p(.2,.73,.03),p(.33,.9,-.03),p(.62,.92,-.02),p(.42,.74,-.08))}
 const b=new Bld();tips.forEach((t,i)=>{b.add(i%3===2?'gold':'gloss',S.ball,['#ff2f55','#ffc93c','#ffc64d','#23c98a','#3fa9ff'][i%5],t[0],t[1]-.03,t[2]+.03,0,0,0,.05)});c.head.add(b.build());
 const w=bow(1.5,'#18a06a');w.position.set(0,.68,.83);w.rotation.x=-.2;c.hip.add(w);c.nm='dad';return c}
const CAT={cheese:{col:'#f7a24e',st:'#dd7020',w:'#fff8ee',ey:'!#4fc06a',ns:'#ff7f8e',sm:{eyes:'gt',m:'fang',mw:1.0,mh:.055,mo:'giggle'}},tabby:{col:'#a99c92',st:'#4d443f',w:'#fbf4ec',ey:'!#8fd04a',ns:'#e8808a',sm:{eyes:['open','arc'],hi:.5,m:'fang',mw:.7,mh:.034,mo:'tilt'}},white:{col:'#fffaf5',st:'#fffaf5',w:'#ffffff',ey:'!#ffb02e',ns:'#ff9fb0',sm:{eyes:'arc',hi:.75,mo:'sway'}},siam:{col:'#f7e6cf',st:'#f7e6cf',w:'#fff3e2',ey:'!#3aa0ff',ns:'#5a3a36',pt:'#4a2f28',sm:{eyes:'open',mo:'proud'}}};
export function kitten(kind='cheese'){sr({cheese:14,tabby:24,white:34,siam:44}[kind]);const K=CAT[kind],pt=K.pt,stripe=K.st!==K.col&&!pt,P=x=>stripe?x:[];const st=(p)=>ss(.15,.6,Math.sin(p[2]*36+Math.abs(p[0])*7));const c=rig({col:K.col,leg:.2,L:.05,at:[0,.2,.2],body:[el(0,.07,-.05,.155,.155,.25),el(0,.09,.13,.135,.145,.13)],bpt:[...P([{fn:p=>st(p)*ss(.02,.12,p[1]),col:K.st,a:.85}]),sp(0,.02,.22,[.12,.14,.12],K.w,{f:.5}),sp(0,-.08,0,[.13,.1,.3],K.w)],nb:5000,
 head:[el(0,.17,.02,.265,.23,.215),el(0,.085,.17,.1,.07,.08),...sym(el(.125,.09,.1,.115,.095,.11))],hpt:pt?[sp(0,.12,.27,[.15,.15,.16],pt,{f:.75,a:.92})]:[...P([{fn:p=>ss(.2,.7,Math.cos(p[0]*46))*ss(.24,.33,p[1])*ss(-.1,.1,p[2]),col:K.st,a:.9},{fn:p=>ss(.3,.7,Math.sin(p[1]*48))*ss(.17,.23,Math.abs(p[0]))*ss(.25,.18,p[1]),col:K.st,a:.75}]),sp(0,.05,.22,[.15,.095,.15],K.w,{f:.5})],
 smile:K.sm,eye:{x:.125,y:.175,r:.08,iris:K.ey,tall:1.08},nose:{y:.108,r:.021,col:K.ns},mouth:.04,mw:.045,whisk:1,
 legs:{x:.08,zf:.12,zb:-.18,up:.08,lo:.13,r:.046,sock:pt||K.w,n:600},
 ear:{at:[.155,.33,.02],rot:[.05,-.25,-.32],pr:[cap([0,0,0],[0,.13,0],.095,.018)],sc:[1,1,.5],col:pt||K.col,pt:[{fn:(p,n)=>n[2]>.2?ss(1,.6,Math.hypot(p[0]/.06,(p[1]-.04)/.08)):0,col:pt?'#8a5f55':'#ffb9ae'}],n:900,f:{L:.028}},
 tail:{at:[0,.12,-.27],pr:[cap([0,0,0],[0,.08,-.12],.042),cap([0,.08,-.12],[0,.24,-.17],.042),cap([0,.24,-.17],[0,.36,-.1],.044,.038)],col:pt||K.col,pt:pt?[]:[...P([{fn:p=>ss(.2,.6,Math.sin(p[1]*44)),col:K.st,a:.85}]),sp(0,.38,-.08,.06,stripe&&kind==='tabby'?K.st:K.w)],n:1200}});
 if(kind==='cheese')c.hatAt=[.0,.37,0,.95];
 if(kind==="tabby"){const s=scarf(.14,'#1fa873','#fff3e4',0);s.position.set(0,.0,.0);c.neck.add(s)}else if(kind==='siam'){const b=bow(.95,'#e2264d');b.position.set(0,-.02,.2);c.neck.add(b)}else{const b=bell(1.25);b.position.set(0,-.035,.215);c.neck.add(b)}
 if(kind==='white'){const b=bow(.8,'#ff4f93');b.position.set(.14,.39,.08);b.rotation.set(-.2,.3,-.4);c.head.add(b)}
 c.nm=kind;if(kind==='siam')0;return c}
const longEar=(L,w,col,n)=>({pr:[cap([0,0,0],[0,-L*.45,0],w*.62,w),cap([0,-L*.45,0],[0,-L,0],w,w*.72)],sc:[1,1,.42],col,n});
export function dachs(){sr(15);const c=rig({col:'#8a3f1d',leg:.17,L:.02,at:[0,.17,.42],f:{w:.008,n:7000},head:[el(0,.17,.0,.215,.195,.2),el(0,.09,.2,.1,.082,.17),...sym(el(.1,.1,.08,.1,.09,.12))],hpt:[sp(0,.04,.28,[.13,.085,.22],'#e8a05c',{f:.5}),sp(.085,.27,.16,[.042,.032,.08],'#f0b06c',{f:.6})],
 smile:{eyes:'open',m:'pant',mw:.95,mh:.066,mo:'pant'},eye:{x:.108,y:.18,r:.07,iris:'#7a3c12',tall:1.1},nose:{y:.125,r:.04,col:'#1d0f0d'},mouth:.07,mw:.06,tongue:0,
 legs:{x:.1,zf:.34,zb:-.4,up:.05,lo:.13,r:.05,sock:'#e8a05c',n:500},
 ear:{at:[.17,.27,-.02],rot:[.05,.35,.28],...longEar(.27,.085,'#5f2710',1200),comb:V(0,-1,0)},
 tail:{at:[0,.1,-.5],rot:[.4,0,0],pr:[cap([0,0,0],[0,.12,-.14],.034,.026),cap([0,.12,-.14],[0,.28,-.2],.026,.012)],n:500}});
 const F=c.frontG=new T.Group(),B=c.backG=new T.Group();c.hip.add(F,B);const br=paint('#8a3f1d',[sp(0,.05,.52,[.12,.13,.1],'#e8a05c',{f:.5})]);const k={L:.02,n:2600,w:.008};
 c.skin(F,[el(0,.06,.36,.145,.145,.16),cap([0,.08,.36],[0,.2,.43],.11,.1)],.08,br,28,k);c.skin(B,[el(0,.06,-.38,.14,.14,.16)],.08,br,26,k);
 const kn=new Buf(),pts=[];for(let i=0;i<=48;i++){const u=i/48;pts.push(new T.Vector2(.155+.012*Math.abs(Math.sin(u*48*Math.PI/4))-(u<.03||u>.97?-.012:0),mix(-.5,.5,u)))}const L=new T.LatheGeometry(pts,40);kn.add(L,a=>{const u=a.y+.5,z=Math.floor((u+.03*Math.abs(((Math.atan2(a.x,a.z)/TAU*12)%1+1)%1-.5))*9);return C(['#e2264d','#fff1e0','#1f9e76','#fff1e0','#ffbe3d','#fff1e0'][z%6])},TR(0,0,0,Math.PI/2,0,0));
 c.mid=mesh(kn.geo(),M.matte);c.mid.position.set(0,.06,0);c.hip.add(c.mid);c.str=1;
 c.stretch=s=>{const h=(.62*s)/2;c.mid.scale.set(1,1,h*2);c.mid.position.z=.31-h;const d=.62*(s-1);B.position.z=-d;c.tail.position.z=-.5-d;c.legs[2].position.z=c.legs[3].position.z=-.4-d};c.stretch(1);const b=bell(1.1);b.position.set(0,.02,.13);c.neck.add(b);c.nm='dachs';return c}
export function poodle(){sr(16);const o={curl:1,w:.023,n:260};const c=rig({col:'#ffbf9e',leg:.27,L:.02,at:[0,.3,.2],f:o,body:[el(0,.1,-.06,.15,.15,.2),el(0,.13,.1,.17,.175,.15)],bn:26,nb:900,
 head:[el(0,.17,.0,.2,.19,.19),el(0,.1,.17,.085,.072,.13),...sym(el(.09,.1,.07,.09,.08,.1))],hpt:[],hf:{curl:0,n:5000,L:.022,w:.009},
 smile:{eyes:['down','open'],m:'o',mw:.5,mh:.032,mo:'sway'},eye:{x:.1,y:.175,r:.07,iris:'#5a3018',tall:1.12,lash:1,out:-.22},nose:{y:.125,r:.034,col:'#2a1216'},mouth:.06,mw:.045,
 legs:{x:.09,zf:.13,zb:-.17,up:.1,lo:.17,r:.042,n:420,pom:.066},ear:{at:[.17,.24,-.03],rot:[0,0,.22],pr:[el(0,-.14,0,.09,.16,.07)],n:330,col:'#f79f7e'},
 tail:{at:[0,.2,-.24],rot:[-.3,0,0],pr:[cap([0,0,0],[0,.14,-.04],.02),el(0,.2,-.05,.08)],n:260}});
 const g=sculpt([el(0,.37,-.02,.2,.15,.18)],.05,paint('#ffbf9e',[]),18);c.head.add(mesh(curls(g,620,.026),M.fur));c.head.add(mesh(g,M.fur));
 for(const s of[-1,1]){const b=bow(.62,'#ff4f93');b.position.set(s*.19,.3,.08);b.rotation.y=s*.4;c.head.add(b)}
 const t=new Buf(),sh=new T.PlaneGeometry(1,1,96,5);{const P=sh.attributes.position,N=sh.attributes.normal;for(let i=0;i<P.count;i++){const a=(P.getX(i)+.5)*TAU,u=P.getY(i)+.5,r=mix(.17,.36,u),y=mix(.0,.03,u)+Math.sin(a*16)*.03*u;P.setXYZ(i,Math.cos(a)*r,y,Math.sin(a)*r);N.setXYZ(i,Math.cos(a)*.3,1,Math.sin(a)*.3)}}t.add(sh,'#ff3f92');t.add(sh,'#ff9cc8',TR(0,.03,0,0,.1,0,[.86,1,.86]));const tu=mesh(t.geo(),M.matte);tu.position.set(0,.12,-.1);tu.rotation.x=Math.PI/2-.15;c.hip.add(tu);c.tutu=tu;c.nm='poodle';return c}
export function pom(){sr(17);const c=rig({col:'#fff4e6',leg:.17,L:.13,at:[0,.2,.17],f:{w:.0125,lay:.42,jit:.3,dark:.88,lite:1.04,hL:p=>.05+.1*ss(.24,.05,p.z)},body:[el(0,.09,-.03,.19,.18,.22)],nb:7500,bpt:[sp(0,.1,-.2,[.3,.3,.2],'#ffe2bd',{f:.9,a:.6})],
 head:[el(0,.15,0,.215,.195,.185),el(0,.085,.165,.07,.058,.075),...sym(el(.1,.08,.08,.1,.085,.1))],hpt:[],nh:8500,
 smile:{eyes:'arc',hi:.65,m:'pant',mw:1.05,mh:.05,mo:'nod'},eye:{x:.098,y:.155,r:.063,iris:'#4a2512',tall:1.05},nose:{y:.105,r:.03,col:'#241012'},mouth:.047,mw:.042,tongue:0,
 legs:{x:.085,zf:.1,zb:-.13,up:.05,lo:.12,r:.04,n:500,L:.03},ear:{at:[.12,.3,.02],rot:[0,-.2,-.35],pr:[cap([0,0,0],[0,.07,0],.06,.022)],sc:[1,1,.55],pt:[{fn:(p,n)=>n[2]>.2?ss(1,.5,Math.hypot(p[0]/.04,(p[1]-.03)/.055)):0,col:'#ffc0b0'}],n:700,f:{L:.03}},
 tail:{at:[0,.22,-.2],pr:[el(0,.06,0,.09,.1,.07)],n:1800,f:{L:.15}}});
 const s=c.scarf=scarf(.15,'#2a7de1','#ffffff',0);s.position.set(0,-.04,.04);s.scale.set(1.5,1.3,1.5);c.neck.add(s);c.nm='pom';return c}

/* 연기: a={t,walk,amp,hop,yaw,pit,roll,happy,blink,wag,ear} */
export const TALK={};
export function act(c,a={}){const t=a.t||0,tk=TALK[c.nm]||0,L=c.lg.up+c.lg.lo,w=a.walk||0,am=a.amp??.5;
 const ph=w*TAU;c.legs.forEach((g,i)=>{const o=ph+((i===0||i===3)?0:Math.PI),s=Math.sin(o)*am*(w?1:0),q=c.o.leg>.4?1:.75,st=(i===0?-.09:i===1?.05:i===2?.07:-.06)*q,A=(g.bk?-.42:.13)*q+st,B=(g.bk?.72:-.17)*q;g.rotation.x=A+s+(a.leg?.[i]||0);g.rotation.z=g.sx*(.05+(g.bk?.03:0));g.scale.y=L/(c.lg.up*Math.cos(A)+c.lg.lo*Math.cos(A+B));g.k.rotation.x=B+(w?Math.max(0,Math.cos(o))*am*1.5:0)+(a.knee?.[i]||0)});
 const hop=a.hop||0,sq=a.sq||0;c.hip.position.y=c.o.leg+(w?Math.abs(Math.sin(ph))*L*.07*am*2:Math.sin(t*2.1)*.005)+(a.dy||0);c.root.position.y=(a.y||0)+hop;c.hip.scale.set(1-sq*.5,1+sq,1-sq*.5);c.hip.rotation.set(a.bp||0,0,a.br||0);if(hop>.02)c.legs.forEach((g,i)=>{const k=Math.min(1,hop*4/L);g.rotation.x=mix(g.rotation.x,i<2?-.7:.7,k);g.k.rotation.x=mix(g.k.rotation.x,i<2?.9:.3,k)});
 c.neck.rotation.set((a.pit||0)*.4-(a.bp||0)*.7,(a.yaw||0)*.35,(a.roll||0)*.3);c.head.rotation.set((a.pit||0)*.6+Math.sin(t*1.7)*.02+(w?Math.sin(ph*2)*.04:0),(a.yaw||0)*.65,(a.roll||0)*.7+Math.sin(t*1.1)*.025);
 const bt=(t+(a.bo||0))%3.3,bl=a.closed?1:bt<.16?Math.sin(bt/.16*Math.PI):0,hp=a.happy||0;const sm=c.o.smile||{},H=hp>.5;c.isH=H;c.eyes.forEach((e,i)=>{const ty=c.arcs[i].ty,sh=H&&ty!=='open'&&ty!=='half',shut=!!(sh||a.closed);e.visible=!shut;const k=(H&&ty==='open'?1.06:1)*(a.wide||1);e.scale.y=c.o.eye.r*(c.o.eye.tall||1.1)*(1-bl*.92*(H&&ty==='half'?0:1))*k;e.scale.x=c.o.eye.r*k;const v=!!(shut||(H&&ty==='half'));c.arcs[i].visible=v;const z=a.closed&&!H&&ty==='arc';c.arcs[i].rotation.z=z?Math.PI:0;c.arcs[i].position.y=z?-c.o.eye.r*.1:0});
 if(c.mo){const hm=H&&sm.m;c.mo.visible=!!(hm||tk>.06);c.mo.scale.y=tk>.06?.22+1.15*tk:.86+.2*Math.sin(t*(sm.m==='pant'?17:7)+(a.bo||0));c.mo.scale.x=tk>.06?.8+.2*Math.sin(t*19):1;if(tk>.06){c.head.rotation.x-=.05*tk;c.head.rotation.z+=.03*Math.sin(t*5)}}
 if(H){const m=sm.mo;if(m==='pant')c.head.rotation.x+=.045*Math.sin(t*17);if(m==='tilt')c.head.rotation.z+=.2;if(m==='sway')c.head.rotation.z+=.13*Math.sin(t*3.2);if(m==='nod')c.head.rotation.x+=.07*Math.sin(t*6.3);if(m==='proud'){c.head.rotation.x-=.16;c.head.rotation.z+=.06*Math.sin(t*1.6)}if(m==='giggle')c.head.rotation.z+=.05*Math.sin(t*22)}
 const fl=(a.ear||0)+(w?Math.sin(ph*2)*.12:0)+hop*.5;c.ears.forEach((e,i)=>{const s=i?1:-1;e.rotation.set(e.r0[0],e.r0[1],e.r0[2]+s*(fl*(c.o.ear.pr[0].b?.[1]<0||c.o.f?.curl?1:-.5)+Math.sin(t*2.3+i)*.03))});
 if(c.tail){const g=c.tail;g.rotation.set(g.r0[0],g.r0[1]+Math.sin(t*(a.wagS||13))*(a.wag??.35),g.r0[2])}if(c.scarf?.tail){const tl=c.scarf.tail;if(c.tr===undefined){c.scarf.updateMatrix();const f=sdf(c.o.body,c.o.bk||.12),rr=c.sr,q=new T.Vector3(),e=new T.Euler();c.tr=-1.5;for(let a=.2;a>-1.5;a-=.02){let ok=true;for(let i=1;i<=10&&ok;i++){q.set(0,-rr*.2*i,-rr*.1).applyEuler(e.set(a,0,.1)).add(tl.position).applyMatrix4(c.scarf.matrix);if(f([q.x,q.y,q.z])<c.o.L*.62+.006)ok=false}if(ok){c.tr=a;break}}}tl.rotation.set(c.tr-(w?.07+.07*Math.sin(ph*2):.015*(1+Math.sin(t*2)))-hop*.5,0,Math.sin(t*3)*.07+.1)}}
export const put=(c,x,z,ry=0,s)=>{c.root.position.x=x;c.root.position.z=z;c.root.rotation.y=ry;if(s)c.root.scale.setScalar(s);return c};

export const stride=(c,a=.45)=>4*(c.lg.up+c.lg.lo)*Math.sin(a)*.85;

const hairM=g=>{const q=mesh(g,M.fur,false);q.isHair=1;q.n=g.index.count;return q};
export const lodOf=root=>{const h=[];root.traverse(q=>{if(q.isHair)h.push(q)});return k=>h.forEach(q=>q.geometry.setDrawRange(0,Math.floor(q.n*k/9)*9))};
/* 산타 */
export function santa(){sr(18);const root=new T.Group(),hip=new T.Group(),c={root,hip,arms:[]};root.add(hip);hip.position.y=.42;const red='#d61f3c',wh=C('#fffaf4'),RD=C(red);
 const add=(par,pr,k,col,n,m=M.skin)=>{const g=sculpt(pr,k,typeof col==='function'?col:()=>col,n);const q=mesh(g,m);par.add(q);return q};
 const fuzz=(q,n,L,o={})=>{q.add(hairM(fur(q.geometry,n,L,o.w||.009,o.comb||V(0,0,0),o.lay||0,o.jit??.6,.92,1.04)));return q};
 fuzz(add(hip,[el(0,.42,0,.5,.52,.44),el(0,.85,0,.33,.3,.3)],.2,RD,40),9000,.022);
 const ring=(r,y,rr,sx=1,par=hip)=>{const p=[];for(let i=0;i<28;i++)p.push([Math.cos(i/28*TAU)*r*sx,y,Math.sin(i/28*TAU)*r]);const g=new Buf().add(tube(p,rr,72,10,true),wh).geo();const q=mesh(g,M.fur);par.add(q);q.add(hairM(fur(g,5000,.05,.009,V(0,0,0),0,.6,.9,1.05)))};ring(.39,.02,.085,1.13);
 const b=new Bld(),bt=[];for(let i=0;i<28;i++)bt.push([Math.cos(i/28*TAU)*.505,.4,Math.sin(i/28*TAU)*.445]);b.add('gloss',tube(bt,.055,72,8,true),'#2a1512');b.add('gold',new T.TorusGeometry(.085,.022,8,4),'#ffc64d',0,.4,.49,0,0,Math.PI/4);for(const y of[.62,.76])b.add('gold',S.ball,'#ffc64d',0,y,.44-(y-.62)*.55,0,0,0,.035);hip.add(b.build());
 for(const s of[-1,1]){const l=new T.Group();l.position.set(s*.2,.02,0);add(l,[cap([0,0,0],[0,-.2,0],.17,.14)],.05,RD,18);const bb=new Bld().add('gloss',S.ball,'#2a1512',0,-.34,.07,0,0,0,[.15,.12,.22]).add('gloss',S.cyl,'#2a1512',0,-.25,0,0,0,0,[.135,.12,.135]);l.add(bb.build());hip.add(l);
  const a=new T.Group();a.position.set(s*.34,.86,0);fuzz(add(a,[cap([0,0,0],[s*.1,-.28,.02],.13,.115),cap([s*.1,-.28,.02],[s*.1,-.44,.12],.115,.11)],.06,RD,24),2600,.02);const cu=add(a,[el(s*.1,-.47,.15,.135,.06,.13)],.05,wh,16,M.fur);fuzz(cu,1600,.045);const mt=add(a,[el(s*.1,-.57,.21,.1,.115,.1),el(s*.03,-.53,.25,.04,.06,.045)],.05,C('#1c9a6c'),20);hip.add(a);c.arms.push(a)}
 const nk=c.neck=new T.Group();nk.position.set(0,1.1,.02);hip.add(nk);const h=c.head=new T.Group();nk.add(h);
 const sk=C('#ffcfb0'),bl=C('#ff8f86'),hp=[el(0,.23,0,.29,.28,.27),...sym(el(.13,.17,.14,.11,.095,.11))];const hf=sdf(hp,.1);add(h,hp,.1,p=>sk.clone().lerp(bl,.75*(1-ss(.05,.12,Math.hypot(Math.abs(p[0])-.16,p[1]-.17,(p[2]-.23)*.6)))),36);
 const be=c.be=add(h,[el(0,.0,.13,.24,.19,.15),el(0,-.17,.16,.16,.16,.11),...sym(el(.21,.13,.05,.09,.16,.12))],.1,wh,36,M.fur);be.add(hairM(fur(be.geometry,15000,.085,.0085,V(0,-1,.2),.6,.3,.88,1.04)));
 const mo=add(h,[...sym(cap([.03,.115,.29],[.17,.075,.25],.05,.022))],.03,wh,28,M.fur);mo.add(mesh(fur(mo.geometry,4200,.05,.008,p=>V(Math.sign(p.x),-.35,0),.75,.2,.9,1.05),M.fur,false));
 const lm=c.mo=new T.Group();{const b=new Bld();b.add('matte',S.ball,'#6a1424',0,0,0,0,0,0,[.075,.05,.05]).add('matte',S.ball,'#ff8a96',0,-.022,.022,0,0,0,[.045,.024,.035]);lm.add(b.build());lm.position.set(0,.045,.285);lm.visible=false;h.add(lm)}const f=new Bld();f.add('skin',S.ball,'#ff9a8c',0,.185,.315,0,0,0,[.058,.05,.05]);h.add(f.build());
 c.eyes=[];c.arcs=[];for(const s of[-1,1]){const g=new T.Group(),p=surf(hf,[.105,.265,2],[0,0,-1]);g.position.set(s*.105,.265,p[2]);g.rotation.y=s*.25;const e=mesh(S.hi,eyeMat('#6b4a2a'),false);e.scale.set(.036,.044,.02);g.add(e);const pts=[];for(let i=0;i<=8;i++){const a=mix(.1,.9,i/8)*Math.PI;pts.push([Math.cos(a)*.045,Math.sin(a)*.03-.008,.014])}const arc=mesh(new Buf().add(tube(pts,.0075,16,6),DARK).geo(),M.matte,false);arc.visible=false;g.add(arc);h.add(g);c.eyes.push(e);c.arcs.push(arc);const br=add(h,[cap([s*.06,.345,.25],[s*.155,.345,.215],.021,.016)],.01,wh,16,M.fur);br.add(mesh(fur(br.geometry,700,.03,.006,V(s,.2,0),.6,.3,.9,1.05),M.fur,false))}
 c.hatAt=[0,.37,-.03,1.62];c.o={};root.isChar=1.8;
 c.act=(a={})=>{const t=a.t||0;root.position.y=(a.y||0)+(a.hop||0);hip.position.y=.42;hip.scale.set(1-(a.sq||0)*.4,1+(a.sq||0)+Math.sin(t*2)*.008,1);hip.rotation.set(a.bp||0,0,(a.br||0)+Math.sin(t*1.3)*.015);h.rotation.set(a.pit||0,a.yaw||0,(a.roll||0)+Math.sin(t*1.1)*.02);c.arms.forEach((g,i)=>{const A=(i?a.R:a.L)||[0,0];g.rotation.set(-A[0],0,(i?1:-1)*(A[1]+.12))});const hp=a.happy||0,bl=(t%3.7)<.15;c.eyes.forEach((e,i)=>{e.visible=hp<.5;e.scale.y=.044*(bl?.1:1);c.arcs[i].visible=hp>=.5});const tk=TALK.santa||0;c.mo.visible=hp>=.5||tk>.06;c.mo.scale.y=tk>.06?.4+.95*tk:.8+.25*Math.abs(Math.sin(t*4));h.rotation.x+=tk>.06?-.05*tk:0};return c}
