/* 실제 서킷 데이터 → 계산용 배열. 좌표는 m, x=동, y=북, z=높이. 왼쪽이 + */
const cl=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t;
const cum=(a,k)=>{let s=0;return a.map(v=>(s+=v)/k)};
/* 닫힌 곡선용 3차 보간(캐트멀롬) */
const cr=(a,i,f)=>{const n=a.length,p=a[(i-1+n)%n],q=a[i%n],r=a[(i+1)%n],s=a[(i+2)%n];return .5*(2*q+(r-p)*f+(2*p-5*q+4*r-s)*f*f+(3*q-p-3*r+s)*f*f*f)};
const smooth=(a,k)=>{const n=a.length,w=[];let t=0;for(let i=-k;i<=k;i++){const e=Math.exp(-.5*(i/(k/2))**2);w.push(e);t+=e}return a.map((_,i)=>{let s=0;for(let j=-k;j<=k;j++)s+=a[(i+j+n)%n]*w[j+k];return s/t})};
export class Track{constructor(o,opt={}){this.o=o;this.id=o.id;this.L=o.L;this.air=opt.air||1;const x=cum(o.x,100),y=cum(o.y,100),z=cum(o.z,100),wr=cum(o.wr,10),wl=cum(o.wl,10),d=cum(o.d,10),N=o.n,F=2,n=this.n=N*F,A=()=>new Float64Array(n);this.ds=o.L/n;
  for(const k of['x','y','z','wr','wl','d','tx','ty','k','sl','zz','v0'])this[k]=A();
  for(let i=0;i<n;i++){const j=Math.floor(i/F),f=(i%F)/F;this.x[i]=cr(x,j,f);this.y[i]=cr(y,j,f);this.z[i]=cr(z,j,f);this.wr[i]=mix(wr[j],wr[(j+1)%N],f);this.wl[i]=mix(wl[j],wl[(j+1)%N],f);this.d[i]=cr(d,j,f);this.v0[i]=mix(o.v[j],o.v[(j+1)%N],f)/3.6}
  this.der(this);
  /* 급한 머리핀에서는 주행선이 안쪽 연석에 너무 붙지 않게 한다 */for(let q=0;q<3;q++){for(let i=0;i<n;i++){const k=this.k[i];if(k*this.d[i]>0){const m=Math.max(0,1/Math.abs(k)-9.5);if(Math.abs(this.d[i])>m)this.d[i]=Math.sign(this.d[i])*m}}this.d=Float64Array.from(smooth([...this.d],5))}
  /* 높이의 기울기와 휘어짐(오르막 압축, 언덕 꼭대기에서 가벼워짐) */
  const zs=smooth([...this.z],6);for(let i=0;i<n;i++){const a=zs[(i-1+n)%n],b=zs[(i+1)%n];this.z[i]=zs[i];this.sl[i]=(b-a)/(2*this.ds);this.zz[i]=(a-2*zs[i]+b)/this.ds**2}this.zz=Float64Array.from(smooth([...this.zz],6));
  /* 주행선 */
  const R=this.R={x:A(),y:A(),tx:A(),ty:A(),k:A()};for(let i=0;i<n;i++){R.x[i]=this.x[i]-this.ty[i]*this.d[i];R.y[i]=this.y[i]+this.tx[i]*this.d[i]}this.der(R);
  /* 양옆 여유 폭: 가까운 다른 구간과 겹치지 않게 줄인다 */
  const mx=opt.run??9,mn=opt.wall??.7;this.ol=A().fill(mx);this.or=A().fill(mx);const sk=Math.ceil(70/this.ds);
  for(let i=0;i<n;i+=2)for(let j=0;j<n;j+=3){let q=Math.abs(i-j);q=Math.min(q,n-q);if(q<sk)continue;const dx=this.x[j]-this.x[i],dy=this.y[j]-this.y[i];if(Math.abs(dx)>50||Math.abs(dy)>50)continue;const D=Math.hypot(dx,dy);if(D>50||Math.abs(this.z[i]-this.z[j])>3.2)continue;const lat=-dx*this.ty[i]+dy*this.tx[i],lon=Math.abs(dx*this.tx[i]+dy*this.ty[i]);if(lon>8)continue;const g=(Math.abs(lat)-(lat>0?this.wl[i]:this.wr[i])-Math.max(this.wl[j],this.wr[j]))/2-.4,a=lat>0?this.ol:this.or;for(const e of[i,i+1])a[e%n]=Math.min(a[e%n],Math.max(mn,g))}
  /* 굽이 안쪽 반지름보다 넓을 수 없다 */
  for(let i=0;i<n;i++){const r=1/Math.max(1e-4,Math.abs(this.k[i]));if(this.k[i]>0)this.ol[i]=Math.min(this.ol[i],Math.max(mn,r*.86-this.wl[i]));else this.or[i]=Math.min(this.or[i],Math.max(mn,r*.86-this.wr[i]))}
  const lo=a=>{const b=[...a];for(let i=0;i<n;i++)for(let j=-6;j<=6;j++)b[i]=Math.min(b[i],a[(i+j+n)%n]);return Float64Array.from(smooth(b,5))};this.ol=lo(this.ol);this.or=lo(this.or);
  this.co=o.co.map(([l,i])=>({l,i:i*F%n}))}
 der(q){const n=this.n;for(let i=0;i<n;i++){const a=(i-1+n)%n,b=(i+1)%n;let tx=q.x[b]-q.x[a],ty=q.y[b]-q.y[a];const l=Math.hypot(tx,ty);q.tx[i]=tx/l;q.ty[i]=ty/l}for(let i=0;i<n;i++){const a=(i-2+n)%n,b=(i+2)%n,c=q.tx[a]*q.ty[b]-q.ty[a]*q.tx[b],l=Math.hypot(q.x[b]-q.x[a],q.y[b]-q.y[a]);q.k[i]=Math.asin(cl(c,-1,1))/l}q.k=Float64Array.from(smooth([...q.k],2))}
 /* 가까운 위치 찾기: hint 둘레만 본다 */
 at(px,py,hint,out={}){const n=this.n;let b=-1,bd=1e18;const r=hint===undefined?n/2:10;const h=hint===undefined?0:Math.round(hint);for(let q=-r;q<=r;q++){const i=((h+q)%n+n)%n,d=(this.x[i]-px)**2+(this.y[i]-py)**2;if(d<bd){bd=d;b=i}}
  let lon=(px-this.x[b])*this.tx[b]+(py-this.y[b])*this.ty[b];let i=b,f=lon/this.ds;if(f<0){i=(b-1+n)%n;f+=1}f=cl(f,0,1);const j=(i+1)%n,X=mix(this.x[i],this.x[j],f),Y=mix(this.y[i],this.y[j],f);let tx=mix(this.tx[i],this.tx[j],f),ty=mix(this.ty[i],this.ty[j],f);const l=Math.hypot(tx,ty);tx/=l;ty/=l;
  out.i=i;out.f=f;out.s=(i+f)*this.ds;out.d=-(px-X)*ty+(py-Y)*tx;out.tx=tx;out.ty=ty;for(const k of['z','sl','zz','k','wl','wr','ol','or'])out[k]=mix(this[k][i],this[k][j],f);return out}
 /* 거리 s, 옆 거리 d의 좌표 */
 pt(s,d,out={}){const n=this.n;let u=((s/this.ds)%n+n)%n;const i=Math.floor(u)%n,f=u-Math.floor(u),j=(i+1)%n;const tx=mix(this.tx[i],this.tx[j],f),ty=mix(this.ty[i],this.ty[j],f),l=Math.hypot(tx,ty);out.tx=tx/l;out.ty=ty/l;out.x=mix(this.x[i],this.x[j],f)-out.ty*d;out.y=mix(this.y[i],this.y[j],f)+out.tx*d;out.z=mix(this.z[i],this.z[j],f);out.i=i;out.f=f;return out}
 /* 차 성능으로 낼 수 있는 속도 곡선: 코너 한계 → 뒤에서부터 제동 → 앞에서부터 가속 */
 profile(S,g=1){const n=this.n,ds=this.ds,v=new Float64Array(n),K=this.R.k,rho=1.2*(this.air||1),m=S.m,mu=S.mu*g;const G=i=>9.81+0*i;
  for(let i=0;i<n;i++){const k=Math.abs(K[i])+1e-5;let u=60;for(let q=0;q<12;q++){const N=m*(G(i)+u*u*this.zz[i])+.5*rho*S.cl*u*u;u=mix(u,Math.sqrt(Math.max(9,mu*S.ls(N/(m*9.81))*Math.max(.3*m,N)/(m*k))),.5)}v[i]=Math.min(u,S.vmax)}
  const lat=(i,u)=>{const N=Math.max(1,m*(9.81+u*u*this.zz[i])+.5*rho*S.cl*u*u),F=mu*S.ls(N/(m*9.81))*N,y=m*u*u*Math.abs(K[i]);return[F,Math.sqrt(Math.max(.02,1-(y/F)**2))]};
  for(let r=0;r<2;r++)for(let q=n-1;q>=0;q--){const j=(q+1)%n,u=v[j],[F,e]=lat(q,u),a=(F*.93*e+.5*rho*S.cd*u*u)/m+9.81*this.sl[q];v[q]=Math.min(v[q],Math.sqrt(u*u+2*Math.max(1,a)*ds))}
  let E=S.E||0,T=0;for(let r=0;r<2;r++){T=0;for(let i=0;i<n;i++){const j=(i+1)%n,u=v[i],[F,e]=lat(i,u);let P=S.P;const a=(Math.min(P/Math.max(8,u),F*.56*e)-.5*rho*S.cd*u*u-m*.12)/m-9.81*this.sl[i];const w=Math.sqrt(Math.max(4,u*u+2*a*ds));if(w<v[j])v[j]=w;T+=ds/Math.max(2,(u+v[j])/2)}}
  return{v,T}}}
