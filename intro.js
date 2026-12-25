/* 경기 시작 전 맵 소개: 맵마다 네 장면, 장면당 2.1초(모두 8.4초). 실제 맵을 그 자리에서 찍는다 */
import {V,cl,mix,ss,TAU} from './engine.js';
export const SD=2.1;
/* air 전체 조감 / mk 명소(순번) / pt 좌표 주위 [x,땅 위 높이,z,반경,시작각] / fly 선로를 따라 [시작,끝,옆,높이,바라볼 거리,바라볼 높이] / grid 출발선 */
const S={
 snow:[['air','불 켜진 산골 한 바퀴'],['fly',.015,.085,9,6.5,26,1,'선로 옆 크리스마스 시장'],['fly',.475,.55,0,4.2,30,3,'눈꽃 터널']],
 city:[['pt',38,14,66,20,2.6,'강변 대관람차'],['fly',.955,1.03,-10,7,30,1,'한강을 건너는 철교'],['air','빌딩 숲과 야경']],
 ice:[['air','오로라가 흐르는 협곡'],['pt',6,20,82,24,.9,'360도 회전 구간'],['fly',.255,.33,0,4.6,30,2,'얼음 동굴']],
 uos:[['mk',0,'하늘못과 벚나무'],['mk',2,'신호등으로 쌓은 트리',3.4],['air','배봉산 꼬리까지 한 바퀴']],
 snu:[['fly',-.03,.035,3,5,30,5,'삼각 철문 통과'],['pt',40,8,-238,22,.2,'관악산 관측 돔'],['air','끝까지 오르는 산길']],
 ku:[['mk',0,'석탑 본관'],['mk',2,'산타 모자 쓴 돌호랑이',5.3],['air','굽이치는 안암 언덕']],
 kw:[['mk',0,'로봇 스케이트장'],['mk',1,'네온 날개 말'],['air','물결 선로']],
 ws:[['mk',0,'대왕 케이크',1.5],['mk',1,'갓 구운 빵 더미',2.09],['air','고속열차 시험선']],
 tree:[['pt',0,40,0,62,.4,'높이 110m 대왕 트리'],['pt',0,98,0,30,1.3,'꼭대기의 별'],['fly',.60,.69,-7,6,30,-3,'별에서 시작하는 활강']],
 candy:[['fly',.02,.10,0,5.5,30,2,'도넛 관문'],['air','초콜릿 강 위의 8자'],['fly',.30,.37,10,6,26,1,'과자 집 골목']],
 sg:[['mk',0,'수업을 알리는 종탑'],['mk',3,'책으로 쌓은 도서관 탑'],['air','노고산을 감는 노선']],
 cau:[['mk',0,'지구본 연못'],['air','청룡이 도는 흑석 언덕'],['mk',1,'310관 앞 큰 트리']],
 smu:[['fly',.075,.135,2,5,28,4,'산자락의 성문'],['mk',2,'배낭 멘 펭귄 등산대',2.36],['air','27m를 오르는 산길']],
 han:[['fly',.12,.185,13,8,34,3,'무지개 분수 다리'],['pt',147,20,-68,24,3.4,'노을 진 금빛 빌딩'],['air','실제 한강 물길을 따라']],
 auto:[['pt',78,9,62,24,.8,'크리스마스 마켓과 피라미드'],['pt',232,18,60,28,-1.6,'언덕 위 하얀 성'],['fly',.30,.37,-3,5,34,4,'대왕 프레첼 관문']],
 sea:[['pt',-70,14,-206,17,.7,'해변의 등대'],['fly',.09,.174,0,4.6,13,.2,'바다로 뛰어드는 순간'],['fly',.525,.60,0,3.8,30,2.4,'유리 해저터널']],
 gb:[['fly',.012,.062,2,6,34,6,'서울 요금소와 수원 성문'],['pt',-108.9,9,-113.8,13,2.5,'경주, 별 보는 돌탑'],['pt',-135,16,-236,46,.35,'부산 앞바다 다리','abs']],
 sd1:[['pt',-12,14,132,34,2.4,'서울을 굽어보는 북한산'],['mk',14,'고양시의 고양이'],['air','한강을 두 번 건너는 한 바퀴']],
 gj2:[['pt',-196,16,24,40,1.35,'무등산 주상절리'],['fly',.20,.275,0,5,30,4,'빛고을 등불 거리'],['mk',5,'첨단의 프리즘 레이저']],
 dg4:[['mk',0,'대프리카 온도계'],['pt',62,30,-52,34,2.6,'두류산 전망탑과 관람차'],['pt',2,20,168,34,-1.1,'팔공산 케이블카와 풍등']],
 abyss:[['pt',6,-1,18,24,1,'심해 360도 회전','abs'],['fly',.36,.43,-7,7,30,2,'해파리 떼'],['pt',70,6,-40,17,1.9,'가라앉은 신전']]};
S.abyss[0]=['pt',6,-15,18,24,1,'심해 360도 회전',1];
export const shots=id=>[...(S[id]||[['air','한 바퀴 둘러보기']]),['grid','출발선']];
const q=V(),w=V(),fr=()=>({p:V(),t:V(),u:V(),r:V()}),F=fr(),G2=fr();
/* 카메라를 놓고 {cap, fog, air, look}을 돌려준다 */
export function cine(tr,c,asp,sh,f,me){const id=tr.def.id,por=asp<1?cl(1/asp,1,1.75):1,e=mix(f,ss(0,1,f),.55),k=sh[0],R={cap:sh.find((v,i)=>i&&typeof v==='string'),fog:1,air:0,look:V()};c.up.set(0,1,0);c.fov=52;
 if(k==='air'){const b=tr.box,s=Math.max(b.max.x-b.min.x,b.max.z-b.min.z)*.5*por,a=.5+e*.75;c.position.set(tr.cen.x+Math.sin(a)*s*1.05,b.max.y+s*mix(1.0,.72,e),tr.cen.z-Math.cos(a)*s*1.05);R.look.set(tr.cen.x,b.min.y,tr.cen.z);R.fog=.32;R.air=1}
 else if(k==='mk'||k==='pt'||k==='dragon'){let X,Y,Z,r,a;if(k==='mk'){const m=tr.marks?.[sh[1]]||tr.marks?.[0];if(!m)return cine(tr,c,asp,['air',R.cap],f,me);[X,Y,Z,r,a]=m;Y+=r*.55;a=typeof sh[3]==='number'?sh[3]:a-.45}else if(k==='pt'){[,X,Y,Z,r,a]=sh;Y+=sh[7]?0:tr.hh(X,Z)}else{X=tr.cen.x;Z=tr.cen.z;Y=46;r=36;a=2.4}
  const D=(r*1.75+7)*por*mix(1.12,.92,e);a+=e*.8;c.position.set(X+Math.sin(a)*D,Y+r*mix(.18,.5,e)+(k==='dragon'?-22:1.5),Z+Math.cos(a)*D);const g=tr.hh(c.position.x,c.position.z)+2.2;if(c.position.y<g)c.position.y=g;R.look.set(X,Y,Z);R.fog=.75}
 else if(k==='fly'){const s=mix(sh[1],sh[2],e)*tr.L;tr.fr(s,F);tr.fr(s+sh[5],G2);c.position.copy(F.p).addScaledVector(F.r,sh[3]).addScaledVector(F.u,sh[4]);R.look.copy(G2.p).addScaledVector(G2.u,sh[6]);c.up.copy(F.u);c.fov=62}
 else{const f2=ss(0,.86,f),a=Math.PI*(1-f2),k0=me.m.kart.position,D=mix(8.5*Math.min(1.25,por),6.5,f2);tr.fr(me.s,F);tr.fr(me.s+7,G2);c.position.copy(k0).addScaledVector(F.t,-Math.cos(a)*D).addScaledVector(F.r,-Math.sin(a)*5.6).addScaledVector(F.u,mix(1.9,3.25,f2));q.copy(k0).addScaledVector(F.u,1.4);w.copy(G2.p).addScaledVector(G2.r,me.x*.8).addScaledVector(G2.u,1.15);R.look.copy(q).lerp(w,f2);c.up.copy(F.u);c.fov=mix(46,asp<1.15?74:62,f2)}
 c.lookAt(R.look);c.aspect=asp;c.updateProjectionMatrix();c.updateMatrixWorld();return R}
