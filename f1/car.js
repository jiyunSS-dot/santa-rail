/* 직접 그린 오픈휠 경주차. 앞=+z, 왼쪽=+x, 실제 치수(길이 약 5.4m, 폭 1.9m) */
import {LITE,T,V,C,mix,ss,TAU,M,Bld,Buf,mesh,S,tube,TR} from '../engine.js';import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
const rbox=(x,y,z,r)=>new RoundedBoxGeometry(x,y,z,2,r);
const HP=Math.PI/2;
/* 단면을 이어 만든 매끈한 몸통: [z,가로 반폭,아래,위,모서리(2=타원,5=네모),중심 x] */
const loft=(L,m=18)=>{const p=[],i=[];for(const[z,w,b,t,e=2.6,x=0]of L)for(let j=0;j<=m;j++){const a=j/m*TAU,c=Math.cos(a),s=Math.sin(a),k=v=>Math.sign(v)*Math.abs(v)**(2/e);p.push(x+k(c)*w,(b+t)/2+k(s)*(t-b)/2,z)}const n=m+1;for(let r=0;r<L.length-1;r++)for(let j=0;j<m;j++){const a=r*n+j;i.push(a,a+1,a+n,a+1,a+n+1,a+n)}for(const[r,f]of[[0,1],[L.length-1,0]]){const o=p.length/3,[z,,b,t,,x=0]=L[r];p.push(x,(b+t)/2,z);for(let j=0;j<m;j++){const a=r*n+j;f?i.push(o,a+1,a):i.push(o,a,a+1)}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(i);g.computeVertexNormals();return g};
/* 휘어진 날개판 */
const wing=(w,cz,y,ch,th,curve,sweep=0,n=14)=>{const p=[],i=[],K=[[-.5,0],[-.2,th],[.25,th*.8],[.5,.0],[.25,-th*.1],[-.2,-th*.2]];for(let a=0;a<=n;a++){const u=a/n*2-1,x=u*w/2,q=Math.abs(u);for(const[k,h]of K)p.push(x,y+h+curve*q*q,cz-k*ch*(1-.12*q)-sweep*q)}const m=K.length;for(let a=0;a<n;a++)for(let j=0;j<m;j++){const b=(j+1)%m,o=a*m;i.push(o+j,o+m+j,o+b,o+b,o+m+j,o+m+b)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(i);const h=g.toNonIndexed();h.computeVertexNormals();return h};
const D='#15131c';
export function carMesh(c1,c2,num=1){const g=new T.Group(),b=new Bld(),W=1.9;
 /* 코와 조종석, 엔진 덮개 */
 b.add('gloss',loft([[2.62,.1,.2,.3],[2.45,.14,.17,.36],[1.9,.19,.16,.5,3],[1.35,.27,.15,.62,3.4],[.8,.36,.13,.68,3.8],[.35,.42,.11,.66,4],[-.25,.44,.1,.62,4],[-.5,.42,.1,.66,3.6]]),c1);
 b.add('gloss',loft([[-.36,.2,.5,.92,3],[-.62,.3,.12,1.02,2.8],[-1.1,.27,.12,.96,2.6],[-1.7,.19,.14,.76,2.5],[-2.25,.11,.2,.5,2.4],[-2.5,.06,.24,.38]]),c1);
 b.add('gloss',loft([[-.42,.13,.84,1.05,3],[-.5,.15,.82,1.08,3]]),D).add('gloss',loft([[-.7,.018,.8,1.1,2],[-1.5,.016,.74,1.02,2],[-2.0,.012,.5,.86,2]]),c2);
 /* 옆구리 흡기구와 바닥판 */
 for(const s of[-1,1]){b.add('gloss',loft([[.62,.2,.24,.56,3.4,s*.58],[.35,.27,.17,.6,3.2,s*.6],[-.3,.29,.13,.56,3,s*.58],[-1,.22,.12,.42,2.8,s*.48],[-1.65,.1,.12,.27,2.6,s*.33]]),c2);b.add('gloss',loft([[.64,.17,.29,.52,3.4,s*.58],[.6,.17,.29,.52,3.4,s*.58]]),D);b.add('gloss',loft([[.75,.05,.05,.09,4,s*.74],[.3,.2,.045,.085,4,s*.7],[-1.35,.2,.045,.085,4,s*.7],[-1.6,.1,.05,.085,4,s*.55]]),D);
  b.add('gloss',rbox(.24,.09,.1,.03),c1,s*.62,.78,.42,0,s*.2,0).add('gloss',S.box,D,s*.62,.78,.365,0,s*.2,0,[.2,.07,.012]).add('gloss',S.cyl,D,s*.5,.72,.42,0,0,s*1.1,[.012,.24,.012]);
  /* 서스펜션 */
  for(const[z,zz,y]of[[1.72,1.45,.42],[1.72,1.95,.2],[-1.68,-1.35,.4],[-1.68,-1.95,.22]])b.add('gloss',tube([[s*.16,y,zz],[s*.62,y*.96+.02,z]],.018,3,5),D)}
 b.add('gloss',loft([[1.2,.3,.04,.1,5],[.4,.72,.04,.075,5],[-1.5,.68,.04,.075,5],[-2.2,.4,.06,.12,4]]),D);
 /* 앞날개 */
 b.add('gloss',wing(W-.06,2.46,.1,.36,.03,.03,.16),c2).add('gloss',wing(W-.12,2.24,.17,.22,.025,.05,.14),c1).add('gloss',wing(W-.18,2.07,.24,.16,.022,.06,.12),c2);
 for(const s of[-1,1])b.add('gloss',loft([[2.6,.008,.06,.2,5,s*.93],[2.2,.01,.05,.32,5,s*.945],[1.95,.008,.08,.3,5,s*.93]],8),c1).add('gloss',S.cyl,D,s*.12,.2,2.42,0,0,0,[.02,.16,.05]);
 /* 뒷날개 */
 b.add('gloss',wing(W*.8,-2.36,.86,.34,.035,-.05,.0),c1).add('gloss',wing(W*.8,-2.56,.98,.2,.025,-.03),c2).add('gloss',wing(W*.7,-2.32,.42,.2,.02,0),D);for(const s of[-1,1])b.add('gloss',loft([[-2.12,.01,.3,.95,6,s*.76],[-2.4,.012,.25,1.08,6,s*.765],[-2.7,.01,.36,1.08,6,s*.76]],8),c2);b.add('gloss',S.box,D,0,.62,-2.36,0,0,0,[.03,.5,.16]);
 /* 좌석 */
 /* 낮은 바람막이 */b.add('gloss',tube([[-.36,.66,.1],[-.3,.8,.42],[0,.86,.56],[.3,.8,.42],[.36,.66,.1]],.03,24,8),D);b.add('gloss',loft([[.42,.26,.6,.7,4],[-.42,.3,.6,.72,4]]),'#0b0a10');
 b.add('glow',S.box,'#ff2438',0,.36,-2.52,0,0,0,[.1,.16,.03]).add('gold',S.ball,'#ffc64d',0,.34,2.66,0,0,0,[.05,.05,.03]);
 g.add(b.build());
 /* 바퀴 */
 const wh=[];for(const[s,z,w,r]of[[1,1.72,.3,.36],[-1,1.72,.3,.36],[1,-1.68,.4,.36],[-1,-1.68,.4,.36]]){const st=new T.Group(),sp=new T.Group(),q=new Bld(),n=LITE.on?18:30,P=[];for(const[x,k]of[[-.5,.62],[-.5,.9],[-.42,1],[.42,1],[.5,.9],[.5,.62]])P.push(new T.Vector2(r*k,x*w));q.add('gloss',new T.LatheGeometry(P,n).rotateZ(HP),'#1a1820');for(const e of[-1,1]){q.add('matte',new T.TorusGeometry(r*.83,.014,4,n).rotateY(HP),'#ffd21f',e*w*.5,0,0).add('gloss',new T.CylinderGeometry(r*.62,r*.62,.02,n).rotateZ(HP),e*s>0?c2:'#2a2733',e*w*.46,0,0);if(e*s>0)for(let i=0;i<5;i++)q.add('gold',S.box,'#ffc64d',e*w*.48,Math.cos(i/5*TAU)*r*.3,Math.sin(i/5*TAU)*r*.3,-i/5*TAU,0,0,[.02,r*.5,.05])}sp.add(q.build());st.add(sp);st.position.set(s*(W/2-w/2),r,z);g.add(st);wh.push({st,sp,r,f:z>0})}
 const fl=new Bld();fl.add('glowD',S.cone,'#7fd8ff',0,-.5,0,Math.PI,0,0,[.11,1,.11]).add('glowD',S.cone,'#fff',0,-.35,0,Math.PI,0,0,[.06,.7,.06]);const f=fl.build();f.position.set(0,.34,-2.56);f.rotation.x=HP;f.visible=false;g.add(f);g.fl=f;g.wh=wh;return g}
