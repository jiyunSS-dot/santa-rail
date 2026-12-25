/* 참가코드 방: 브라우저끼리 직접 연결(WebRTC), 막히면 공개 중계 서버(MQTT)로 전달. 서버에 저장되는 것은 없다. */
const Qs=new URLSearchParams(location.search),BR=Qs.get('broker')?[Qs.get('broker')]:['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt'];
const ICE={iceServers:[{urls:['stun:stun.l.google.com:19302','stun:stun.cloudflare.com:3478']}]},MAX=10,now=()=>performance.now();
const AB='23456789ABCDEFGHJKMNPQRSTUVWXYZ';export const mkCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(5)),v=>AB[v%AB.length]).join('');
export const cleanCode=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,5);
const id=()=>Array.from(crypto.getRandomValues(new Uint8Array(6)),v=>(v%36).toString(36)).join('');
const hv=p=>Number.isFinite(p.st.h)?p.st.h:0;
const lib=()=>window.mqtt?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement('script');s.src='lib/mqtt.min.js';s.onload=ok;s.onerror=()=>no(Error('lib'));document.head.append(s)});
export const N={MAX,on:false,code:'',id:'',st:{},peers:new Map(),cl:[],n:0,sid:0,seen:new Set(),onChange(){},onData(){},
 /* 접속: create=1 새 방, 0 있는 방에만, 2 고정한 방(사람이 있으면 들어가고 비어 있으면 연다) */
 async open(code,create,st){N.close();await lib();N.id=id();N.code=code;N.st={...st,j:Date.now(),h:create===1?1:0,gv:null};N.lastCfg=null;N.rid=null;N.peers.clear();N.seen.clear();N.n=0;N.on=true;const base=`santarail3/${code}/`,me=base+N.id;let up=0;
  const tries=BR.map(u=>new Promise(res=>{let c;try{c=mqtt.connect(u,{clientId:'sr_'+N.id+id(),clean:true,keepalive:20,connectTimeout:15000,reconnectPeriod:2500,will:{topic:me,payload:JSON.stringify({t:'b'}),qos:0,retain:false}})}catch(e){return res(false)}N.cl.push(c);c.on('connect',()=>c.subscribe(base+'+',{qos:0},e=>{if(!e){up++;N.raw({t:'q'});N.push(true)}res(!e)}));c.on('message',(tp,b)=>{const f=tp.slice(base.length);if(f!==N.id)try{N.recv(f,JSON.parse(b.toString()),false)}catch(e){}});c.on('error',()=>{});setTimeout(()=>res(false),16000)}));
  if(!await Promise.any(tries.map(p=>p.then(v=>v||Promise.reject()))).then(()=>true,()=>false)){N.close();throw Error('net')}
  if(create!==1){const t0=now(),lim=create?5000:9000;while(now()-t0<lim&&!N.peers.size)await new Promise(r=>setTimeout(r,120));await new Promise(r=>setTimeout(r,500));if(!N.on)throw Error('net');if(!N.peers.size&&!create){N.close();throw Error('none')}if([...N.peers.values()].filter(p=>p.st.j<N.st.j).length>=MAX){N.close();throw Error('full')}}
  N.tk=now();N.tm=setInterval(()=>{const t=now();if(t-N.tk>4000)N.wake(t-N.tk);N.tk=t;for(const[k,p]of N.peers)if(t-p.at>14000)N.drop(k);if(t-(N.lp||0)>1500)N.push(true)},700);N.onChange()},
 close(){if(N.on)N.raw({t:'b'});N.on=false;clearInterval(N.tm);for(const p of N.peers.values())p.pc?.close();N.peers.clear();const c=N.cl;N.cl=[];setTimeout(()=>c.forEach(q=>q.end(true)),150)},
 /* 화면이 꺼졌다 켜졌을 때: 그동안 못 들은 것으로 남을 내보내지 않고, 오래됐으면 연결을 새로 맺는다 */
 wake(gap){const t=now();N.tk=t;for(const p of N.peers.values()){p.at=t;if(gap>9000&&p.pc){p.pc.onconnectionstatechange=null;p.pc.close();p.pc=p.dc=null}}for(const c of N.cl)if(!c.connected)try{c.reconnect()}catch(e){}N.raw({t:'q'});N.push(true);if(gap>9000)setTimeout(()=>{if(N.on)for(const p of N.peers.values())N.rtc(p)},1500);N.onWake?.(gap)},
 raw(o){o.i=++N.sid;const s=JSON.stringify(o),t=`santarail3/${N.code}/${N.id}`;for(const c of N.cl)if(c.connected)c.publish(t,s,{qos:0})},
 set(p){Object.assign(N.st,p);N.push(true)},
 /* 내 상태 보내기: 직접 연결된 사람에게는 매번, 나머지는 중계로 초당 9번까지 */
 push(all){if(!N.on)return;const o={t:'p',n:++N.n,s:N.st},t=now();let far=0;const s=JSON.stringify(o);for(const p of N.peers.values()){if(p.dc?.readyState==='open'){if(p.dc.bufferedAmount<60000)p.dc.send(s)}else far=1}N.lp=t;if((all&&t-(N.lm||0)>(far?0:1400))||(far&&t-(N.lm||0)>110)){N.lm=t;N.raw(o)}},
 drop(k){const p=N.peers.get(k);if(!p)return;p.pc?.close();N.peers.delete(k);N.onChange()},
 recv(f,o,dc){if(!N.on||!o)return;let p=N.peers.get(f);if(o.i){const q=f+o.i;if(N.seen.has(q))return;N.seen.add(q);if(N.seen.size>4000)N.seen=new Set([...N.seen].slice(-1500))}
  if(o.t==='b'){if(!dc)N.drop(f);return}if(o.t==='q'){N.push(true);return}
  if(o.t==='p'&&o.s&&typeof o.s==='object'){const nw=!p;if(nw){if(N.peers.size>=MAX+6)return;p={id:f,st:{},n:0,at:0,ev:0};N.peers.set(f,p)}p.at=now();if(o.n<=p.n&&p.n-o.n<1e4)return;p.n=o.n;const a=JSON.stringify([p.st.n,p.st.c,p.st.pt,p.st.h,p.st.cfg,p.st.go,p.st.gv,p.st.mv]);p.st=o.s;if(nw){N.push(true);N.rtc(p)}N.onData(p);if(nw||a!==JSON.stringify([p.st.n,p.st.c,p.st.pt,p.st.h,p.st.cfg,p.st.go,p.st.gv,p.st.mv]))N.onChange()}
  if(o.t==='x'&&o.to===N.id){if(!p){p={id:f,st:{},n:0,at:now(),ev:0};N.peers.set(f,p)}N.sig(p,o.d)}},
 rtc(p,force){if(p.pc||!window.RTCPeerConnection||Qs.has('relay'))return;if(!force&&N.id>p.id)return;const pc=p.pc=new RTCPeerConnection(ICE);p.ic??=[];const go=dc=>{p.dc=dc;dc.onmessage=e=>{try{N.recv(p.id,JSON.parse(e.data),true)}catch(x){}};dc.onopen=()=>N.push(true)};pc.onicecandidate=e=>{if(e.candidate)N.raw({t:'x',to:p.id,d:{c:e.candidate.toJSON()}})};pc.onconnectionstatechange=()=>{if(['failed','closed'].includes(pc.connectionState)&&p.pc===pc){p.pc=p.dc=null;pc.close();if(N.id<p.id)setTimeout(()=>N.on&&N.peers.get(p.id)===p&&N.rtc(p),6000)}};
  if(!force){go(pc.createDataChannel('g',{ordered:false,maxRetransmits:0}));pc.createOffer().then(o=>pc.setLocalDescription(o)).then(()=>N.raw({t:'x',to:p.id,d:{s:pc.localDescription}})).catch(()=>{})}else pc.ondatachannel=e=>go(e.channel)},
 async sig(p,d){try{if(d.s){if(d.s.type==='offer'){if(p.pc){p.pc.onconnectionstatechange=null;p.pc.close();p.pc=p.dc=null}N.rtc(p,true);if(!p.pc)return;await p.pc.setRemoteDescription(d.s);const a=await p.pc.createAnswer();await p.pc.setLocalDescription(a);N.raw({t:'x',to:p.id,d:{s:p.pc.localDescription}})}else await p.pc?.setRemoteDescription(d.s);for(const c of p.ic||[])await p.pc.addIceCandidate(c).catch(()=>{});p.ic=[]}else if(d.c){if(p.pc?.remoteDescription)await p.pc.addIceCandidate(d.c).catch(()=>{});else(p.ic??=[]).push(d.c)}}catch(e){}},
 /* 참가 순서대로 (나 포함) */
 list(){return[{id:N.id,st:N.st,me:1},...[...N.peers.values()].filter(p=>p.st.j).map(p=>({id:p.id,st:p.st,dc:p.dc?.readyState==='open'}))].sort((a,b)=>a.st.j-b.st.j||(a.id<b.id?-1:1)).slice(0,MAX)},
 /* 방장: h가 가장 큰 사람(넘길 때마다 1씩 커진다). 같으면 먼저 온 사람 */
 host(){const l=N.list();let b=l[0];for(const p of l)if(hv(p)>hv(b))b=p;return b},
 /* 방장 넘기기: 받는 쪽이 h를 올려 가져간다. 그 전까지는 내가 계속 방장이다 */
 give(k){if(N.isHost&&N.peers.has(k))N.set({gv:{to:k,k:hv({st:N.st})+1}})},
 take(){const h=N.host(),g=h?.st.gv;if(!h||h.me){return false}if(N.st.gv){N.st.gv=null}if(!g||g.to!==N.id||!(g.k===hv(h)+1))return false;N.set({h:g.k,cfg:h.st.cfg,gv:null});return true},get isHost(){return N.host()?.me===1}};
