/* 차량 물리: 앞뒤 두 축 모델. 단위는 kg, m, s, N */
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t,RHO=1.2,GR=9.81;
const ls=q=>cl(1.045-.045*q,.72,1.05);/* 하중이 커질수록 마찰계수는 조금 줄어든다 */
/* m 질량(운전자·연료 포함), P 최대 출력, ice 엔진만, wb 축거, a 무게중심~앞축, h 무게중심 높이, cl·cd 양력·항력 면적, mu 타이어 마찰, E 배터리 */
export const SPEC={
 f1:{n:'포뮬러 원 2026',m:800,P:750e3,ice:400e3,wb:3.4,w:1.9,len:5.4,a:1.84,h:.29,cl:5.5,cd:1.2,mu:2.0,E:4e6,vmax:99,Iz:1150,gears:8,rpm:12500},
 f2:{n:'포뮬러 투',m:795,P:456e3,ice:456e3,wb:3.135,w:1.9,len:5.22,a:1.7,h:.3,cl:4.3,cd:1.08,mu:1.84,E:0,vmax:93,Iz:1080,gears:6,rpm:8750},
 f3:{n:'포뮬러 쓰리',m:680,P:283e3,ice:283e3,wb:2.88,w:1.885,len:4.97,a:1.56,h:.3,cl:3.2,cd:.92,mu:1.76,E:0,vmax:84,Iz:860,gears:6,rpm:8000}};
for(const k in SPEC){SPEC[k].ls=ls;SPEC[k].id=k}
const PK=.118;/* 접지력이 가장 큰 미끄럼각 약 6.8도 */
const tire=a=>Math.sin(1.5*Math.atan(1.732*a/PK));
const wrap=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a};
export class Car{constructor(S,tr){this.S=S;this.tr=tr;this.in={st:0,th:0,br:0,dr:false,bo:false};this.reset(0,0)}
 reset(s,d,u=0){const p=this.tr.pt(s,d);Object.assign(this,{x:p.x,y:p.y,psi:Math.atan2(p.ty,p.tx),u,v:0,r:0,st:0,de:0,ax:0,ay:0,E:this.S.E,hint:p.i,off:0,hit:0,be:0,drift:0,dq:0,dt0:0,slip:0,tow:0,lock:0,spin:0,pw:0,el:0,dir:1});this.p=this.tr.at(this.x,this.y,this.hint);this.z=this.p.z;this.prog=s;this.lastS=this.p.s;return this}
 step(dt){const S=this.S,I=this.in,tr=this.tr,p=this.p,a=S.a,b=S.wb-S.a,m=S.m,V=Math.hypot(this.u,this.v),u=this.u,au=Math.max(Math.abs(u),4);
  /* 노면 */
  const RH=RHO*(tr.air||1),ad=p.d>0?p.d-p.wl:-p.d-p.wr;this.off=cl(ad/1.2+.1,0,1);const og=cl((ad-1.1)/1.2),mu=S.mu*(1-.5*og)*(this.grip||1);this.og=og;
  /* 하중: 자중 + 공기가 누르는 힘 + 오르막 압축 */
  const df=.5*RH*S.cl*u*u*(1-.3*this.tow*.5),ve=cl(V*V*p.zz,-7,16),N=Math.max(m*2,m*(GR+ve)+df),tf=m*this.ax*S.h/S.wb,Nf=Math.max(300,m*(GR+ve)*b/S.wb+df*.45-tf),Nr=Math.max(300,m*(GR+ve)*a/S.wb+df*.55+tf),q0=m*GR/2,mf=mu*ls(Nf/q0),mr=mu*ls(Nr/q0);
  const amax=(mf*Nf+mr*Nr)/m;this.amax=amax;
  /* 핸들: 앞바퀴가 나아가는 방향을 기준으로 가장 잘 버티는 각까지만 꺾는다. 뒤가 흐르면 저절로 맞핸들이 된다 */
  const fwd=u>1,dr=I.dr&&V>12&&Math.abs(this.st)>.12;this.drift=mix(this.drift,dr?1:0,1-Math.exp(-dt*(dr?7:4.5)));const D=this.drift;
  const rt=(Math.sign(I.st)!==Math.sign(this.st)||Math.abs(I.st)<Math.abs(this.st)?7:mix(5.2,3.2,cl((V-15)/60)))*(this.sr||1);this.st+=cl(I.st-this.st,-rt*dt,rt*dt);
  const lk=.42,low=cl((V-4)/8),vf=Math.atan2(this.v+a*this.r,au),des=fwd?mix(this.st*lk,vf+this.st*PK*(1.02+.1*D),low):this.st*lk;const dm=cl(des,-lk,lk);this.de+=cl(dm-this.de,-6*dt,6*dt);const de=this.de;
  /* 미끄럼각과 옆 힘 */
  const sg=u<0?-1:1,af=vf-de*sg,ar=Math.atan2(this.v-b*this.r,au);let cf=-tire(af),cr=-tire(ar)*(1-.2*D);
  /* 앞뒤 힘 */
  let Pel=0;if(S.E){const kmh=u*3.6,tp=I.bo?(kmh<337?350:Math.max(0,350-(kmh-337)*20)):kmh<290?350:Math.max(0,1800-5*kmh);const want=I.th>.05&&this.E>0?(I.bo?1:this.E>S.E*.12?(u<70?.9:.55):0)*I.th:0;Pel=want*tp*1e3}this.el=Pel;
  const P=S.ice*I.th*.96+Pel*.96;let Fx=u>-1?P/Math.max(9,u):0;const lim=mr*Nr,sy=Math.sqrt(Math.max(.05,1-cr*cr));if(this.tc!==0)Fx=Math.min(Fx,lim*mix(sy*.97,.62,D));else Fx=Math.min(Fx,lim*1.15);this.spin=Fx>lim*.93?1:0;
  let Fbf=0,Fbr=0;if(I.br>0){if(u>.8){Fbf=I.br*mf*Nf*.97;Fbr=I.br*mr*Nr*mix(.9,.45,D)}else if(u>-14)Fx=-I.br*m*5}
  if(I.th>0&&u<-.5)Fbf=Fbr=m*4;
  const ef=Math.sqrt(Math.max(.12,1-(Fbf/(mf*Nf))**2)),er=Math.sqrt(Math.max(D>.3?.3:.12,1-((Fbr+Math.max(0,Fx))/(mr*Nr))**2));
  const Yf=cf*mf*Nf*ef,Yr=cr*mr*Nr*er,s=Math.sign(u)||1,xf=-Fbf*s,xr=Fx-Fbr*s,cd=Math.cos(de),sd=Math.sin(de);
  const drag=.5*RH*S.cd*(1-.34*this.tow)*(1+.9*Math.abs(Math.sin(this.be))*2)*V*this.u,roll=m*(.12+2.6*og)*cl(V/2)*s;
  /* 자세 안정: 평소에는 핸들이 원하는 회전만 남기고, 드리프트 중에는 목표 차체각을 유지한다 */
  const be=V>5?Math.atan2(this.v,Math.abs(u)):0;this.be=be;const bt=-this.st*(.13+.06*cl(I.th)),/* 평소에 차체각이 6도를 넘으면 회전을 풀어 되돌린다 */ov=Math.sign(be)*Math.max(0,Math.abs(be)-.1),rn=cl(this.st*amax*.98/au,-2.4,2.4)*cl(1-Math.max(0,-ov*Math.sign(this.st))*3.2,.15,1)+ov*5,rd=cl(this.ay/au,-2.4,2.4)+(be-bt)*7,r0=mix(rn,rd,D),Mz=S.Iz*mix(3.4+Math.min(5,Math.abs(ov)*34),9,D)*(r0-this.r)*low*(1-.35*og);
  const Fu=xr+xf*cd-Yf*sd-drag-roll-m*GR*p.sl*this.dir,Fv=Yr+Yf*cd+xf*sd;this.ax=mix(this.ax,(xr+xf*cd-drag)/m,1-Math.exp(-dt*18));this.ay=Fv/m;
  this.u+=(Fu/m+this.v*this.r)*dt;this.v+=(Fv/m-u*this.r)*dt;this.r+=((a*(Yf*cd+xf*sd)-b*Yr+Mz)/S.Iz)*dt;
  if(V<6){const k=1-Math.exp(-dt*12*(1-low));this.v*=1-k;this.r=mix(this.r,this.u*Math.tan(de)/S.wb,k)}if(Math.abs(this.u)<.25&&I.th<.02&&I.br<.02)this.u*=.9;
  const c=Math.cos(this.psi),sn=Math.sin(this.psi);this.x+=(this.u*c-this.v*sn)*dt;this.y+=(this.u*sn+this.v*c)*dt;this.psi=wrap(this.psi+this.r*dt);
  /* 배터리: 제동 에너지를 되돌려 받는다. 드리프트도 조금 채운다 */
  if(S.E){let re=Math.min(350e3,(Fbf+Fbr)*Math.max(0,u)*.85);/* 코너에서 가속을 다 쓰지 않을 때 남는 엔진 힘으로도 충전한다 */if(I.th<.93&&I.br<.05&&u>14)re+=260e3*(1-.55*I.th);if(D>.5&&this.good)re+=170e3;this.E=cl(this.E+(re-Pel)*dt,0,S.E)}
  /* 드리프트 각 점수: 차체각 7~17도가 알맞다 */
  const deg=Math.abs(be)*57.3;this.good=D>.45&&deg>7&&deg<17&&V>14;this.dt0=D>.45?this.dt0+dt:0;this.dq=D>.45?cl(this.dq+(this.good?dt*.55:-dt*.5)):this.dq;
  this.slip=Math.max(Math.abs(ar)/PK,Math.abs(af)/PK*.8,Fbf>0?I.br*.7:0);this.G=[this.ax/GR,this.ay/GR];
  this.loc();this.wall()}
 loc(){const tr=this.tr,p=tr.at(this.x,this.y,this.p.i,this.p);let q=p.s-this.lastS;if(q>tr.L/2)q-=tr.L;if(q<-tr.L/2)q+=tr.L;this.prog+=q;this.lastS=p.s;this.z=p.z;this.dir=Math.cos(this.psi)*p.tx+Math.sin(this.psi)*p.ty}
 wall(){const p=this.p,hw=this.S.w/2,rel=wrap(this.psi-Math.atan2(p.ty,p.tx)),ex=hw*Math.abs(Math.cos(rel))+this.S.len*.42*Math.abs(Math.sin(rel)),L=p.wl+p.ol-ex,R=-(p.wr+p.or-ex);let o=0;if(p.d>L)o=p.d-L;else if(p.d<R)o=p.d-R;if(!o)return;const nx=-p.ty,ny=p.tx;this.x-=nx*o;this.y-=ny*o;const c=Math.cos(this.psi),s=Math.sin(this.psi);let wx=this.u*c-this.v*s,wy=this.u*s+this.v*c,vn=wx*nx+wy*ny,vt=wx*p.tx+wy*p.ty,q=Math.sign(o);if(vn*q>0){const im=Math.abs(vn);vt-=Math.sign(vt)*Math.min(Math.abs(vt),im*.42+.04);vn=-vn*.22;this.hit=Math.max(this.hit,im);wx=vn*nx+vt*p.tx;wy=vn*ny+vt*p.ty;this.u=wx*c+wy*s;this.v=-wx*s+wy*c;/* 벽을 따라 차 머리를 돌려 준다 */const f=vt>=0?rel:wrap(rel-Math.PI);this.r=mix(this.r,-f*2.6,.35)}this.loc()}}
/* 차끼리 부딪힘: 길이 방향 원 세 개로 닿는 곳을 찾고, 무게와 회전을 주고받는다 */
export function bump(A,B,on){const dx=B.x-A.x,dy=B.y-A.y;if(dx*dx+dy*dy>36||Math.abs(A.z-B.z)>2.5)return false;let best=null,bd=0;const cs=k=>{const c=Math.cos(k.psi),s=Math.sin(k.psi),e=k.S.len*.34;return[-e,0,e].map(q=>[k.x+c*q,k.y+s*q])},a=cs(A),b=cs(B),R=(A.S.w+B.S.w)/2;for(const p of a)for(const q of b){const x=q[0]-p[0],y=q[1]-p[1],d=Math.hypot(x,y);if(R-d>bd){bd=R-d;best=[x/(d||1),y/(d||1),(p[0]+q[0])/2,(p[1]+q[1])/2]}}if(!best)return false;const[nx,ny,X,Y]=best,ma=A.S.m*(A.mk||1),mb=B.S.m*(B.mk||1),t=ma+mb;A.x-=nx*bd*mb/t;A.y-=ny*bd*mb/t;B.x+=nx*bd*ma/t;B.y+=ny*bd*ma/t;
 const W=k=>{const c=Math.cos(k.psi),s=Math.sin(k.psi);return[k.u*c-k.v*s,k.u*s+k.v*c]},va=W(A),vb=W(B),ra=[X-A.x,Y-A.y],rb=[X-B.x,Y-B.y],rv=[vb[0]-B.r*rb[1]-va[0]+A.r*ra[1],vb[1]+B.r*rb[0]-va[1]-A.r*ra[0]],vn=rv[0]*nx+rv[1]*ny;if(vn<0){const ca=ra[0]*ny-ra[1]*nx,cb=rb[0]*ny-rb[1]*nx,ia=A.S.Iz*(A.mk||1)*1.6,ib=B.S.Iz*(B.mk||1)*1.6,j=-(1.28)*vn/(1/ma+1/mb+ca*ca/ia+cb*cb/ib),tx=-ny,ty=nx,vt=rv[0]*tx+rv[1]*ty,jt=cl(-vt/(1/ma+1/mb),-j*.22,j*.22),P=(k,s,m,I,r)=>{const jx=(nx*j+tx*jt)*s,jy=(ny*j+ty*jt)*s,v=s<0?va:vb;v[0]+=jx/m;v[1]+=jy/m;k.r=cl(k.r+(r[0]*jy-r[1]*jx)/I,-3.2,3.2);const c=Math.cos(k.psi),q=Math.sin(k.psi);k.u=v[0]*c+v[1]*q;k.v=-v[0]*q+v[1]*c};P(A,-1,ma,ia,ra);P(B,1,mb,ib,rb);on?.(A,B,-vn,X,Y)}return true}
/* 상대 차 운전: 주행선을 바라보고 달리며, 앞차가 있으면 옆으로 비켜 추월한다 */
export class Driver{constructor(c,pr,sk=.95){this.c=c;this.pr=pr;this.sk=sk;this.o=0;this.to=0;this.t=Math.random()*9}
 step(dt,cars){const c=this.c,tr=c.tr,p=c.p,n=tr.n,ds=tr.ds,V=Math.hypot(c.u,c.v),I=c.in;this.t+=dt;
  /* 추월과 방어: 앞 28m 안에 느린 차가 있으면 빈쪽으로 */
  let blk=null,bd=30;for(const q of cars)if(q!==c){let e=q.prog-c.prog;const L=tr.L;e=((e%L)+L)%L;if(e>L/2)e-=L;if(e>1&&e<bd&&Math.abs(q.p.d-p.d)<2.5&&q.u<c.u+3){bd=e;blk=q}}
  const j0=Math.floor(p.s/ds),j1=(j0+Math.round((14+V*.55)/ds))%n,ld=tr.d[j1]+this.o;if(blk){const l=tr.wl[j1]-1.4-blk.p.d,r=blk.p.d+tr.wr[j1]-1.4;this.sd??=l>r?1:-1;const w=blk.p.d+this.sd*2.7;this.to=w-tr.d[j1]}else{this.sd=undefined;this.to*=Math.exp(-dt*.9)}this.o+=cl(this.to-this.o,-3.4*dt,3.4*dt);
  const la=6+V*.32,s=p.s+la,k=Math.floor(s/ds)%n,dd=cl(tr.d[k]+this.o,-(tr.wr[k]-1.15),tr.wl[k]-1.15),T=tr.pt(s,dd),an=Math.atan2(T.y-c.y,T.x-c.x),e=wrap(an-c.psi-c.be*.6),kd=2*Math.sin(e)/la,ay=kd*V*V;
  I.st=V<9?cl(e*2.6,-1,1):cl(ay/(c.amax||20)*1.12+e*.35,-1,1);
  /* 속도: 앞쪽의 한계 속도를 미리 본다 */
  let vt=1e9;const N=Math.ceil((V*.12+4)/ds);for(let q=0;q<=N;q++)vt=Math.min(vt,this.pr.v[(j0+q)%n]);const f=this.sk*(1-Math.min(.1,Math.abs(this.o)*.02));vt*=f;const dv=vt-V;I.th=dv>0?cl(dv*.9+.15):0;I.br=dv<-.6?cl(-dv*.32):0;if(c.og>.4)I.th=Math.min(I.th,.6);if(blk&&bd<6.5&&c.u>blk.u+.5&&Math.abs(this.o-this.to)>1){I.th=0;I.br=Math.max(I.br,.25)}I.dr=false;I.bo=this.sk>.9&&c.E>c.S.E*.5&&blk!==null;
  /* 갇히면 뒤로 뺀다 */
  if(V<1.5&&I.th>.5)this.sx=(this.sx||0)+dt;else this.sx=Math.max(0,(this.sx||0)-dt*.5);if(this.sx>1.4){this.bk=1.2;this.sx=0}if(this.bk>0){this.bk-=dt;I.th=0;I.br=1;I.st=-I.st}}}
