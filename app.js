'use strict';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const DAYS=[['1일','금'],['2일','토'],['3일','일']],DATE=['2027-01-01','2027-01-02','2027-01-03'];
let WX=[[61,2,8,96,38],[3,1,7,5,26],[3,2,7,6,25]],wxLive=false;
// 동네 묶음. 순서나 날짜를 정해 주지 않는다(12-29 본인: 일정 나누지 말 것)
const G=[['산노미야','역 앞 번화가. 스테이크집이 몰려 있어요',['산노미야','산노미야 북쪽','산노미야 남쪽','산노미야 동쪽']],['모토마치 · 난킨마치','지붕 있는 상점가와 차이나타운',['모토마치','난킨마치','모토마치 남쪽','모토마치 서쪽','구 거류지']],['항구 · 하버랜드 · 고베역','바다, 포트타워, 수족관, 쇼핑몰',['항구','하버랜드','고베역 북쪽','신카이치']],['기타노 · 신고베','언덕 위 서양 집들과 허브엔 로프웨이',['기타노','신고베']],['산 위','마야산 야경, 롯코산 눈썰매',['산']],['아리마 온천','온천 마을',['아리마']],['멀리 나가기','하나 고르면 반나절은 쓰는 곳들',['스마','포트아일랜드','신나가타','마이코','히메지','산다']]];
const KEY='kobe27';let S;try{S=JSON.parse(localStorage.getItem(KEY))}catch{}
S=Object.assign({fav:{},skip:{},went:{},ck:{}},S||{});
// 일행 링크와 숙소·비행기 입력칸은 뺐다(12-29 본인). 예전에 저장된 값도 지운다
for(const k of['friends','me','hotel','hll','hnote','fo','fb','flight'])delete S[k];
// 예전 판에서 직접 담은 곳만 찜으로 옮긴다. 추천으로 들어 있던 곳은 버린다
if(Array.isArray(S.plan)){const rec='mouriya ikuta atoa kannonyam mosaic herb sbux isuzu yuyuan maya hyotan bekobe tower roshoki motomachicake juchheim gallery'.split(' ');for(const x of S.plan)if(P[x.id]&&!rec.includes(x.id))S.fav[x.id]=1;delete S.plan}
// 후기 쓰는 칸은 뺐다(12-29 본인). 별점을 남겼던 곳은 다녀옴으로 바꾸고, 쓴 글은 old에 남겨 둔다
if(S.rev){for(const i in S.rev)if(P[i]&&S.rev[i].s)S.went[i]=1;S.old=S.rev;delete S.rev}
const rank=i=>S.went[i]?2:S.skip[i]?1:0;
const tbl=p=>`https://tabelog.com/kr/hyogo/A2801/${p.tb}/dtlrvwlst/`;
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));return true}catch{toast('저장이 안 됐어요. 저장 공간을 확인하세요');return false}};
// 엄마가 12-29 가족방에 보낸 사진으로 확인함
const STAY={n:'렘 플러스 고베 산노미야',j:'レムプラス神戸三宮',t:'산노미야역 연결 · 체크인 14시, 체크아웃 12시',ll:[34.694134,135.1935459]};
const FLY=[['1일 (금)','인천 2터미널','08:25','고베 2터미널','10:10'],null,['3일 (일)','고베 2터미널','18:40','인천 2터미널','20:40']];
const hm=m=>String(m/60|0).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
const hotelGo=()=>`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(STAY.j)}&travelmode=transit`;
const jst=()=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date()).map(x=>[x.type,x.value]));return{d:DATE.indexOf(`${p.year}-${p.month}-${p.day}`),m:+p.hour*60+ +p.minute}};
let day=Math.max(0,jst().d),fil={eat:'전체',do:'전체'},openOnly={eat:true,do:true},inOnly=false,sort='star',pos=null,sel=null;
const min=t=>{const[a,b]=t.split(':');return a*60+ +b};
const ranges=h=>h==='24'?[[0,1440]]:/\d/.test(h)?h.split(',').map(r=>r.split('-').map(min)):[];
// 'open' 열림, 'shut' 그 시간엔 닫힘, 'x' 휴무, '?' 모름
const at=(p,d,m)=>{const h=p.h[d];if(h==='x'){if(d>0&&ranges(p.h[d-1]).some(r=>m+1440<r[1]))return'open';return'x'}if(h==='?')return'?';if(ranges(h).some(r=>m>=r[0]&&m<r[1]))return'open';if(d>0&&ranges(p.h[d-1]).some(r=>m+1440<r[1]))return'open';return'shut'};
const hh=h=>h==='x'?'쉬어요':h==='?'?'시간 확인 필요':h==='24'?'언제나':h.replace(/(2[5-9]):00/g,(_,x)=>`새벽 ${x-24}:00`).replace(/24:00/,'자정').replace(/-/g,' ~ ').replace(/,/g,' / ');
const SRC={o:'공지로 확인했어요',h:'구글 지도에 새해 시간으로 올라온 거예요',u:'평소 시간이에요. 새해엔 다를 수 있으니 가기 전에 확인하세요'};
// 엄마 카드(mom)와 본인이 저장한 릴스(ig, 게시물 코드)에서 온 곳
const from=p=>[p.mom?'엄마 카드':'',p.ig?'저장한 릴스':''].filter(Boolean).join(', ');
const stat=p=>{const h=p.h[day],n=jst();if(h==='x')return`<span class="x">${DAYS[day][0]} 휴무</span>`;if(h==='?')return'<span class="q">시간 확인 필요</span>';let s=`<span class="${p.s==='u'&&h!=='24'?'q':'o'}">${hh(h)}</span>`;if(n.d===day&&h!=='24')s=(at(p,day,n.m)==='open'?'<span class="o">지금 영업 시간</span> · ':'<span class="x">지금은 닫힘</span> · ')+s;return s+(p.s==='u'&&h!=='24'?' · 확인 필요':'')};
const gm=p=>`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.j)}&query_place_id=${p.p}`;
const ll2=a=>a[0]+','+a[1];
const gd=p=>p.ln?`https://www.google.com/maps/dir/?api=1&destination=${ll2(p.ln[0][0])}&travelmode=transit`:`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(p.j)}&destination_place_id=${p.p}&travelmode=transit`;
const dist=p=>{if(!pos)return null;const r=Math.PI/180,x=(p.ll[1]-pos[1])*r*Math.cos(pos[0]*r),y=(p.ll[0]-pos[0])*r;return Math.hypot(x,y)*6371};
const far=(a,b)=>{const r=Math.PI/180;return Math.hypot((a[1]-b[1])*Math.cos(b[0]*r),a[0]-b[0])*r*6371};

const km=x=>x==null?'':x<1?`${Math.round(x*100)*10}m · `:`${x.toFixed(1)}km · `;
let tt;const TO=$('#toast'),toast=s=>{const t=TO;($('#sheet').open?$('#sheet'):document.body).append(t);t.textContent=s;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),2400)};
// 내 위치. 지도가 보이는 동안 계속 받아서 점이 따라온다. 화면을 끄거나 다른 탭이면 쉰다
// f = 지도도 따라 옮기기(손으로 지도를 밀면 꺼진다), w = 첫 위치를 기다리는 쪽들
const GEO={id:null,acc:0,at:0,no:false,f:false,w:[]},geoKey=v=>{try{if(v===undefined)return localStorage.getItem('kb-geo')==='1';v?localStorage.setItem('kb-geo','1'):localStorage.removeItem('kb-geo')}catch{return false}};
const geoOff=()=>{if(GEO.id!==null){navigator.geolocation.clearWatch(GEO.id);GEO.id=null}};
const geoGot=p=>{const c=p.coords,n=Date.now();
// 방금 받은 것보다 훨씬 부정확한 값은 버린다(점이 튀는 것 막기)
if(!pos||c.accuracy<=Math.max(30,GEO.acc*1.5)||n-GEO.at>15000){pos=[c.latitude,c.longitude];GEO.acc=c.accuracy;GEO.at=n;GEO.no=false;geoKey(true);mePaint()}
GEO.w.splice(0).forEach(r=>r(true));if(tab!=='map')geoOff()};
const geoOn=()=>{if(!navigator.geolocation){GEO.w.splice(0).forEach(r=>r(false));return}if(GEO.id!==null)return;GEO.id=navigator.geolocation.watchPosition(geoGot,e=>{GEO.no=e.code===1;if(GEO.no){geoKey(false);geoOff()}GEO.w.splice(0).forEach(r=>r(false))},{enableHighAccuracy:true,timeout:15000,maximumAge:0})};
const locate=()=>new Promise(r=>{GEO.w.push(r);geoOff();geoOn()});
const geoFail=()=>toast(GEO.no?'위치를 못 받았어요. 위치 권한을 켜 주세요':'위치를 아직 못 잡았어요. 하늘이 보이는 데서 다시 눌러 주세요');
const geoSync=()=>{if(document.hidden||tab!=='map')geoOff();else if(geoKey())geoOn()};
document.addEventListener('visibilitychange',geoSync);
const dayBar=()=>`<div class="days">${DAYS.map((d,i)=>`<button data-day="${i}" class="${i===day?'on':''}" aria-pressed="${i===day}">${d[0]}<small>${d[1]}요일</small></button>`).join('')}</div>`;
const card=id=>{const p=P[id]||Q[id],k=rank(id);return`<button class="pl ${k?'dim':''}" data-open="${id}"><span class="ph"><img src="img/${id}.jpg" alt="" loading="lazy"></span><span class="tx"><b>${k?`<em class="tag">${k===2?'다녀옴':'안 갈 듯'}</em>`:''}${esc(p.n)}${S.fav[id]?' <span class="mine">♥</span>':''}</b><p>${esc(p.o)}</p>${p.rm&&p.rl.some(x=>x.m&&!x.m.startsWith('콕'))?`<span class="rm">릴스 추천: ${esc(p.rm)}</span>`:''}<span class="meta">${p.e} ${km(dist(p))}${esc(p.a)}${from(p)?` · ${from(p)}`:''}${p.ln?`<br>거리 ${esc(p.lt.split(',')[0])}`:''}<br>${p.rn?esc(p.rn)+' ':''}구글 ${p.st.toFixed(1)}${p.tr?` · 타베로그 ${p.tl?p.tl+' ':''}<b class="tb">${p.tr.toFixed(2)}</b>`:''}<br>${stat(p)}</span></span></button>`};
const wxt=c=>c>=71&&c<=77?'눈':c>=51?'비':c>=45?'안개':c>=3?'흐림':c>=1?'구름 조금':'맑음';

// 가고 싶은 곳과 날씨는 「동네」 탭을 없애면서(1/2 본인) 더보기로 옮겼다
const favBox=()=>{const r=Object.keys(P).filter(i=>S.fav[i]&&!rank(i)).sort((x,y)=>(P[x].h[day]==='x')-(P[y].h[day]==='x')||P[y].st-P[x].st);return r.length?`<details><summary>♥ 가고 싶은 곳 ${r.length}</summary><div>${r.map(card).join('')}</div></details>`:''};
const wxCard=()=>{const w=WX[day];return`<div class="card wx"><b>${w[1]}~${w[2]}°</b><span>${DAYS[day][0]} ${wxt(w[0])} · 강수확률 ${w[3]}%</span></div>`};

const CH={eat:['전체','스테이크·고기','스시','양식','밥·일식','면·만두','카페·빵','술·안주'],do:['전체','야경·바다','감각적인 가게','옛 건물·거리','산책·명소','동물·눈썰매','쇼핑몰·선물','온천']};
function list(k){let ids=Object.keys(P).filter(i=>P[i].k===k&&(fil[k]==='전체'||P[i].c===fil[k])&&(k==='eat'||!inOnly||P[i].in));const W=ids.filter(i=>rank(i)===2),N=ids.filter(i=>rank(i)===1);ids=ids.filter(i=>!rank(i));const all=ids.length;if(openOnly[k])ids=ids.filter(i=>P[i].h[day]!=='x');const hid=all-ids.length;
const so=sort==='tabe'&&k==='do'?'star':sort;ids.sort((a,b)=>so==='near'&&pos?dist(P[a])-dist(P[b]):(so==='tabe'?(P[b].tr||0)-(P[a].tr||0):0)||(P[b].st-P[a].st)||(P[b].cn-P[a].cn));
const cx=$('#'+k+' .chips')?.scrollLeft||0;$('#'+k).innerHTML=`<div class="hrow"><h1>${k==='eat'?'뭐 먹지':'뭐 하지'}</h1><button class="sqb" data-sq aria-label="검색">🔍 검색</button></div>${dayBar()}<div class="chips">${CH[k].map(c=>`<button class="chip ${fil[k]===c?'on':''}" data-fil="${c}">${c}</button>`).join('')}</div>
<div class="chips"><button class="chip ${openOnly[k]?'on':''}" data-oo aria-pressed="${openOnly[k]}">${DAYS[day][0]} 여는 곳만</button>${k==='do'?`<button class="chip ${inOnly?'on':''}" data-oi aria-pressed="${inOnly}">실내만</button>`:''}<button class="chip ${so==='star'?'on':''}" data-sort="star">${k==='eat'?'구글 별점순':'별점순'}</button>${k==='eat'?`<button class="chip ${so==='tabe'?'on':''}" data-sort="tabe">타베로그순</button>`:''}<button class="chip ${sort==='near'?'on':''}" data-sort="near">가까운 순</button></div>
${ids.map(card).join('')||`<div class="card">${all?'이날 여는 곳이 없어요. 다른 날을 눌러 보세요.':'남은 곳이 없어요.'}</div>`}${hid?`<p class="sub">${DAYS[day][0]}에 쉬는 ${hid}곳은 숨겼어요.</p>`:''}${N.length?`<h2>안 갈 듯</h2>${N.map(card).join('')}`:''}${W.length?`<h2>다녀온 곳</h2>${W.map(card).join('')}`:''}`;$('#'+k+' .chips').scrollLeft=cx}

// 거리는 핀 하나가 아니라 구간으로. ln=[본선, 이어지는 길], ls=시작, le=끝, lt=길이, lx=설명, ld=이어지는 길을 점선으로
const road=p=>{if(!p.ln)return'';const l=p.ln[0];return`<div class="card"><h3>어디부터 어디까지</h3><dl class="kv road"><dt>시작</dt><dd>${esc(p.ls)}</dd><dt>끝</dt><dd>${esc(p.le)}</dd><dt>길이</dt><dd>${esc(p.lt)}</dd></dl><p style="margin-top:8px">${esc(p.lx)}</p><div class="two"><button class="go" data-om>지도에서 보기</button><a class="go" href="https://www.google.com/maps/dir/?api=1&origin=${ll2(l[0])}&destination=${ll2(l.at(-1))}&waypoints=${ll2(l[l.length>>1])}&travelmode=walking" target="_blank" rel="noopener">구글로 따라 걷기</a></div></div>`};
// 저장한 릴스가 뭐라고 추천했는지. s=추천한 말, m=추천 메뉴, t=팁
const reel=p=>p.rl?`<div class="card rl"><h3>저장한 릴스에서는</h3>${p.rl.map(x=>`<div><p>${esc(x.s)}</p>${x.m?`<p><b>추천 메뉴</b> ${esc(x.m)}</p>`:''}${x.t?`<p><b>팁</b> ${esc(x.t)}</p>`:''}<a class="ig" href="https://www.instagram.com/p/${x.c}/" target="_blank" rel="noopener">@${esc(x.u)} 릴스 보기</a></div>`).join('')}</div>`:'';
// 예약: t=타베로그 한국어 예약창, c=가게 한국어 예약창, p=전화, n=예약 안 받음
const rsv=p=>{const r=p.r;if(!r)return'';const x=(u,b)=>`<a class="go" style="margin-top:10px" href="${u}" target="_blank" rel="noopener">${b}</a>`;
return`<div class="card"><h3>예약하는 법</h3>${r.k==='t'?'<p>타베로그 한국어 예약창에서 날짜, 인원, 시간을 고르세요. 이메일과 카드가 필요해요. 한 사람에 440엔씩 예약비가 붙고, 취소해도 안 돌려줘요.</p>':''}<p${r.k==='t'?' style="margin-top:8px"':''}>${esc(r.s)}</p>${r.k==='p'?`<p style="margin-top:8px">구글 지도를 열면 전화 버튼이 있어요. 일본어가 부담되면 숙소 프런트에 대신 걸어 달라고 부탁해 보세요. 부탁하는 말은 「더보기」의 「가게에서 쓸 말」에 있어요.</p>${x(gm(p),'구글 지도에서 전화하기')}`:r.u?x(r.u,'한국어로 예약하기'):''}</div>`};
function shopSheet(id){const p=Q[id];$('#sheet').innerHTML=`<button class="close" data-close aria-label="닫기">✕</button><img class="hero" src="img/${id}.jpg" alt="${esc(p.n)}"><div class="sh"><h2>${esc(p.n)}</h2><p class="jp" lang="ja">${esc(p.j)}</p><p class="sub" style="margin-bottom:14px">${p.c} · 숙소에서 걸어서 ${walk(p)}분쯤</p>
<div class="card"><p>${esc(p.o)}.</p></div><div class="card"><h3>여는 시간</h3><dl class="kv">${p.h.map((h,i)=>`<dt>${DAYS[i][0]} ${DAYS[i][1]}</dt><dd class="${h==='x'?'x':''}">${hh(h)}</dd>`).join('')}</dl><p class="sub" style="margin-top:8px">매장이나 건물 공식 페이지에서 확인했어요</p></div>
<div class="card"><div class="rt" style="border:0;padding:0"><span><b>구글 ${p.st.toFixed(1)}</b><small>${p.cn.toLocaleString()}개</small></span><a class="go" href="${gm(p)}" target="_blank" rel="noopener">후기 보기</a></div></div></div>
<div class="act two2"><button class="btn" data-om>지도</button><a class="btn pri" href="${gd(p)}" target="_blank" rel="noopener">길찾기</a></div>`;const s=$('#sheet');if(!s.open)s.showModal();s.scrollTop=0}
// 상품 사진 크게. 직원에게 보여 주는 용도
function big(k){if($('#sheet').open){if($('#odl'))ODB=$('#sheet').scrollTop;if($('#snl'))SNB=$('#sheet').scrollTop;if($('#mpl'))MPB=$('#sheet').scrollTop}const b=[...BUY,...CVS,...OD,...SN,...MP].flatMap(g=>g[1]).find(x=>x[0]===k);$('#sheet').innerHTML=`<button class="close" data-close aria-label="닫기">✕</button><img class="bigp" src="img/${k}.jpg" alt="${b[1]}"><div class="sh"><h2 lang="ja">${b[2]}</h2><p style="margin-top:8px"><b>${b[1]}</b></p><p>${b[5]}</p>${b[6]&&b.length>7?`<p style="margin-top:8px"><b>후기</b> ${b[6]}</p>`:''}</div>`;const s=$('#sheet');if(!s.open)s.showModal();s.scrollTop=0}
// 검색. 이름, 메뉴, 동네, 후기 글까지 본다. 같은 뜻의 말은 SYN으로 묶는다
const SK={q:'',from:false},SYN=[['오뎅','어묵'],['스시','초밥'],['라멘','라면'],['카페','커피'],['고베규','와규','스테이크'],['술집','이자카야'],['드럭스토어','약국'],['온천','목욕탕'],['꼬치','야키토리'],['만두','교자'],['돈카츠','돈까스']];
const skHit=q=>{const nm=s=>String(s||'').toLowerCase().replace(/\s+/g,''),ws=q.toLowerCase().split(/\s+/).filter(Boolean).map(w=>SYN.find(g=>g.includes(w))||[w]);if(!ws.length)return[];
return Object.entries({...P,...Q}).map(([i,p])=>{const f=[[nm(p.n+p.j),4],[nm([p.c,p.m,p.rm,i==='montplus'?MPT:'',flT(i)].join('|')),2],[nm([p.a,p.o,p.g,p.tg,p.w,...(p.rl||[]).flatMap(x=>[x.s,x.m,x.t])].join('|')),1]];let s=0;for(const g of ws){const b=Math.max(0,...f.filter(([t])=>g.some(w=>t.includes(w))).map(x=>x[1]));if(!b)return null;s+=b}return[i,s,p.h[day]==='x',p.st]}).filter(Boolean).sort((a,b)=>b[1]-a[1]||a[2]-b[2]||b[3]-a[3]).map(x=>x[0])};
// 저장했지만 1/1~3에 쉬어서 12-31에 뺀 곳. 검색하면 까닭을 알려 준다. [이름, 찾는 말, 알림, 릴스]
const GONE=[['타카타야 (오뎅바)','타카타야 쿄점 高田屋 京店 오뎅바 어묵바 신카이치','12/27부터 1/3까지 쉬어서 뺐어요. 1/4에 열어요.','DgUrwA2zGYi'],['고에몬 (이자카야)','고에몬 ごえもん 이자카야 술집 고등어 산도 사바산도','새해에 쉬어서 뺐어요.','DdRdy_HvcS3']];
const skGone=q=>{const ws=q.toLowerCase().split(/\s+/).filter(Boolean).map(w=>SYN.find(g=>g.includes(w))||[w]);return ws.length?GONE.filter(x=>ws.every(g=>g.some(w=>(x[0]+x[1]).toLowerCase().includes(w)))).map(x=>`<div class="card"><b>${x[0]}</b><p style="margin-top:4px">저장한 곳인데 ${x[2]}</p><a class="go" style="margin-top:10px" href="https://www.instagram.com/p/${x[3]}/" target="_blank" rel="noopener">저장한 릴스 보기</a></div>`).join(''):''};
const skList=()=>{const q=SK.q.trim(),r=skHit(q),od=snHit(q)+odHit(q)+agHit(q)+avHit(q)+apHit(q),gone=skGone(q);return szHit(q)+od+(!q?`<p class="sub">이름, 메뉴, 동네로 찾아요.</p><div class="skx">${['간식','오뎅','스시','라멘','커피','고베규','야경'].map(x=>`<button class="chip" data-sw="${x}">${x}</button>`).join('')}</div>`:r.length?`<p class="sub" style="margin-bottom:10px">${r.length}곳 · 여는 시간은 ${DAYS[day][0]} 기준이에요</p>${r.map(card).join('')}${gone}`:gone||od||szHit(q)?gone:`<div class="card"><p>「${esc(q)}」 찾은 곳이 없어요.</p><a class="go" style="margin-top:10px" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q+' 神戸')}" target="_blank" rel="noopener">구글 지도에서 찾기</a></div>`)};
function seek(){sel=null;SK.from=false;const s=$('#sheet');s.innerHTML=`<button class="close" data-close aria-label="닫기">✕</button><div class="sh skw"><h2 style="margin:0 60px 14px 0">검색</h2><input type="text" id="skq" placeholder="오뎅, 스시, 산노미야" aria-label="검색할 말" autocomplete="off" enterkeyhint="search" value="${esc(SK.q)}"><div id="skr">${skList()}</div></div>`;if(!s.open)s.showModal();s.scrollTop=0;if(!SK.q)$('#skq').focus()}
document.addEventListener('input',e=>{if(e.target.id==='skq'){SK.q=e.target.value;$('#skr').innerHTML=skList()}});
document.addEventListener('keydown',e=>{if(e.target.id==='skq'&&e.key==='Enter')e.target.blur()});
function sheet(id){sel=id;if(Q[id])return shopSheet(id);const p=P[id];
$('#sheet').innerHTML=`<button class="close" data-close aria-label="닫기">✕</button><img class="hero" src="img/${id}.jpg" alt="${esc(p.n)}"><div class="sh"><h2>${esc(p.n)}</h2><p class="jp" lang="ja">${esc(p.j)}</p><p class="sub">${esc(p.a)} · ${esc(p.c)}${p.mom?' · 엄마 카드에 있던 곳':''}${p.pc?` · <a href="${p.pc[1]}" target="_blank" rel="noopener">사진: ${esc(p.pc[0])}</a>`:''}</p>
<div class="pick"><button class="chip ${S.fav[id]?'heart':''}" data-mk="fav" aria-pressed="${!!S.fav[id]}">${S.fav[id]?'♥ 가고 싶어요':'♡ 가고 싶어요'}</button><button class="chip ${S.skip[id]?'on':''}" data-mk="skip" aria-pressed="${!!S.skip[id]}">🙈 안 갈 듯</button></div>
${p.a==='아리마'?agBtn+'<button class="card odc" data-ar><b>🚌 아리마 가는 버스</b><span>시간표와 타는 곳 보기</span></button>':''}${SG[id]?'<button class="card odc" data-sgo="'+id+'"><b>🛍 '+(id==='mosaic'?'가게 ':'옷집 ')+SB.filter(b=>b[4].some(x=>x[0]===id)).length+'곳 쇼핑 탭에서 보기</b><span>사진, 값, 세일을 한 번에 봐요. ♡도 눌러 둘 수 있어요.</span></button>':''}${FL[id]?'<button class="card odc" data-fl><b>🏬 '+(FL[id].u||'층')+'별 매장 보기</b><span>'+(FL[id].u?'구역':'층')+'마다 무슨 가게가 있는지 사진으로 보여 줘요.</span></button>'+(szB1(id)>=0?'<button class="card odc" data-sfo="'+id+':'+szB1(id)+'"><b>🍡 '+(gfw(id)?'지하 1층 ':'')+'먹거리 보기</b><span>별점과 메뉴별 후기가 있어요.</span></button>':''):''}${id==='montplus'?'<button class="card odc" data-mpj><b>🍰 케이크 '+MP.flatMap(g=>g[1]).length+'가지 보기</b><span>사진, 재료, 먹어 본 사람들 평이 있어요.</span></button>':''}${road(p)}${reel(p)}<div class="card"><h3>별점과 후기</h3><div class="rt"><span><b>구글 ${p.st.toFixed(1)}</b><small>${p.rn?esc(p.rn)+' 후기 ':''}${p.cn.toLocaleString()}개</small></span><a class="go" href="${gm(p)}" target="_blank" rel="noopener">후기 보기</a></div>${p.tb?`<div class="rt"><span><b>타베로그 <i class="tb">${p.tr.toFixed(2)}</i></b><small>일본 사람들 후기 ${p.tn.toLocaleString()}개</small></span><a class="go" href="${tbl(p)}" target="_blank" rel="noopener">후기 보기</a></div><p class="sub" style="margin-top:8px">타베로그는 점수가 짜요. 3.5만 넘어도 잘하는 집이에요.${p.tl?` 이 지점 점수를 못 찾아서 가까운 ${p.tl} 점수를 적었어요.`:''}</p>`:''}${p.rn?`<p class="sub" style="margin-top:8px">구글엔 거리 별점이 없어서 거리에 있는 ${esc(p.rn)} 별점을 적었어요.</p>`:''}</div>
<div class="card"><h3>다녀온 사람들 말로는</h3>${p.tg?`<p><b>구글</b> ${esc(p.g)}</p><p style="margin-top:8px"><b>타베로그</b> ${esc(p.tg)}</p>`:`<p>${esc(p.g)}</p>`}<p style="margin-top:8px"><b>알고 가기</b> ${esc(p.w)}</p>${p.m?`<p style="margin-top:8px"><b>시킬 것</b> ${esc(p.m)}</p>`:''}</div>
${rsv(p)}<div class="card"><h3>여는 시간</h3><dl class="kv">${p.h.map((h,i)=>`<dt>${DAYS[i][0]} ${DAYS[i][1]}</dt><dd class="${h==='x'?'x':''}">${hh(h)}</dd>`).join('')}</dl>${p.h.every(h=>h==='24')?'':`<p class="sub" style="margin-top:8px">${p.h.every(h=>h==='?')?'구글 지도에서 확인하세요':SRC[p.s]}</p>`}</div>${id==='montplus'?mpList():''}</div>
<div class="act"><button class="btn" data-mk="went" aria-pressed="${!!S.went[id]}">${S.went[id]?'↩ 안 갔어요':'✓ 다녀옴'}</button><button class="btn" data-om>지도</button><a class="btn pri" href="${gd(p)}" target="_blank" rel="noopener">${p.ln?'시작점 길찾기':'길찾기'}</a></div>`;
const s=$('#sheet');if(!s.open)s.showModal();s.scrollTop=s._k?s.scrollTop:0}
// 셋 중 서로 안 맞는 표시는 같이 지운다
function mark(k){const on=!S[k][sel];if(on){S[k][sel]=1;if(k==='skip'){delete S.fav[sel];delete S.went[sel]}else delete S.skip[sel]}else delete S[k][sel];const ok=save();keep();$(`#sheet [data-mk="${k}"]`).focus({preventScroll:true});if(ok)toast(!on?'되돌렸어요':k==='skip'?'흐리게 하고 목록 아래로 내렸어요':k==='went'?'다녀온 곳으로 옮겼어요':'「더보기」에 모아 뒀어요')}

const SAY=[['(숙소에서) 이 가게에 예약 전화 좀 해 주실 수 있어요?','このお店に予約の電話をしていただけますか','코노 오미세니 요야쿠노 뎅와오 시테 이타다케마스카'],['예약했어요','予約しています','요야쿠 시테 이마스'],['네 명이에요','四人です','요닌데스'],['얼마나 기다려요?','どのくらい待ちますか','도노쿠라이 마치마스카'],['추천이 뭐예요?','おすすめは何ですか','오스스메와 난데스카'],['이거 주세요','これをください','코레오 쿠다사이'],['한국어 메뉴 있어요?','韓国語のメニューはありますか','캉코쿠고노 메뉴와 아리마스카'],['카드 돼요?','カードは使えますか','카도와 츠카에마스카'],['계산해 주세요','お会計お願いします','오카이케 오네가이시마스'],['포장해 주세요','持ち帰りでお願いします','모치카에리데 오네가이시마스'],['오늘 몇 시까지 해요?','今日は何時までですか','쿄와 난지마데데스카'],['짐 맡길 수 있어요?','荷物を預けられますか','니모츠오 아즈케라레마스카'],['새해 복 많이 받으세요','あけましておめでとうございます','아케마시테 오메데토 고자이마스']];
const CK=['여권','Visit Japan Web 등록','현금 엔화 (윤윤, 모토마치 케이크, 다이이치 아사히, 그릴 잇페이는 현금만)','교통카드 (ICOCA 또는 아이폰 지갑)','eSIM 또는 로밍','저녁 스테이크집 예약','우산과 바람막이 (첫날 비)','두꺼운 옷과 장갑 (마야산)','돼지코와 보조배터리'];
// 12-31에 확인: 포트라이너와 신키버스 새해(1/1~3) 시간표, 호텔 홈페이지의 길 안내
const airGo=`https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent('神戸空港 第2ターミナル')}&destination=${encodeURIComponent(STAY.j)}&travelmode=transit`;
// 1/2에 확인: 공항 공식 가게 목록(평소 시간), 구글 별점, 2026년 블로그 후기. 가게별 새해 시간은 공항 페이지에 없음
const APE=[["효탄 교자","ひょうたん","2.7 (28명)","된장 소스에 찍는 고베식 군만두예요. 타베로그에선 제일 높은데 구글에선 실망한 사람이 많아요. 12월 후기도 달콤한 된장 소스가 좋았다는 쪽과 그냥 보통이라는 쪽으로 갈려요.",[3.4,168,"28073010"]],["100시간 카레","100時間カレー","4.3 (7명)","진하고 달콤한 카레예요. 비행기를 보며 먹을 수 있어요. 구운 채소가 큼직하고, 반 그릇도 팔아요.",[3.19,87,"28072959"]],["로얄호스트","ロイヤルホスト","3.7 (464명)","창밖으로 활주로가 보여요. 맛은 안정적인데, 한가해도 음식이 늦게 나왔다는 후기가 있어요.",[3.15,88,"28070543"]],["나카우","なか卯","3.5 (29명)","덮밥집이에요. 값이 싼 편이에요.",[3.05,26,"28074834"]],["아와지야","淡路屋","3.8 (22명)","도시락, 문어밥, 주먹밥을 팔아요. 도시락을 사서 가기 좋아요.",[3.04,25,"28073384"]]];
const APS=[['고베 타비닛키','神戸旅日記','8:30~19:00','로이스, 도쿄바나나, 병아리 만주, 이치란 라멘이 있어요. 줄이 길대요.'],['Duty Free BdeB','','8:30~18:30','닷사이 같은 술, 담배, 고베 푸딩이 있어요.'],['코쿠민 드럭스토어','コクミン','9:00~19:00','화장품과 약이 있어요. 값은 시내와 비슷하다는 말과 비싸다는 말로 갈려요.'],['골든컵 카페','ゴールデンカップ','9:00~19:00','계란말이 샌드위치, 함박 카레, 커피, 맥주. 800엔쯤 하는 소프트아이스크림이 크고 맛있대요.']];
const apRow=x=>'<div style="padding:10px 0;border-top:1px solid var(--line)"><b>'+x[0]+'</b>'+(x[1]?' <span class="sub" lang="ja">'+x[1]+'</span>':'')+'<br><small class="sub">'+(x[2].includes('명')?'구글 ':'')+x[2]+(x[4]?' · 타베로그 <b class="tb">'+x[4][0].toFixed(2)+'</b> ('+x[4][1]+'명) <a href="https://tabelog.com/kr/hyogo/A2801/A280104/'+x[4][2]+'/dtlrvwlst/" target="_blank" rel="noopener">후기</a>':'')+'</small><br>'+x[3]+'</div>';
const apList=()=>`<p><b>밥은 1터미널에서 먹고, 선물과 술은 2터미널에서 사요</b><br>두 터미널은 걸어서 5~10분 거리예요. 심사를 받고 들어가면 먹을 곳은 골든컵 카페 하나뿐이에요.</p>
<ol><li><b>15:30쯤 2터미널에 도착해요</b>세금 환급 기계부터 들르고 짐을 부쳐요.</li>
<li><b>1터미널 3층에서 밥을 먹어요</b>2층에는 기념품 가게와 편의점도 있어요.</li>
<li><b>17:00까지 2터미널로 돌아와요</b>심사를 받고 쇼핑해요. 비행기까지 버스를 타고 가니 넉넉히 움직여요.</li></ol>
<h3 class="bh">밥집 (1터미널 3층)</h3><p class="sub">모두 21:00까지예요. 주문은 보통 20:30에 끝나요. 타베로그 점수가 높은 순서예요. 3.5면 아주 좋은 편이에요.</p>${APE.map(apRow).join('')}
<h3 class="bh" style="margin-top:22px">가게 (2터미널, 심사 받은 뒤)</h3>${APS.map(apRow).join('')}
<h3 class="bh" style="margin-top:22px">살 만한 것</h3><p><b>고베 푸딩</b><br>낱개 300엔쯤이에요. 액체로 쳐서 보안검사에 걸리니 꼭 심사 뒤에 사요.</p>
<p style="margin-top:10px"><b>닷사이 23</b><br>6,800엔쯤이에요. 위스키는 시내보다 비싸다는 후기가 있어요.</p>
<p style="margin-top:10px"><b>도쿄바나나</b><br>다 팔린 날도 있어요. 꼭 살 선물은 시내에서 미리 사요.</p>
<h3 class="bh" style="margin-top:22px">시간이 없으면</h3><p>1터미널에서 도시락을 사서 들어가요. 안에서 사 온 음식을 먹는 사람들이 있었대요. 국물과 음료는 보안검사에 걸려요. 안에도 삼각김밥, 샌드위치, 컵라면이 있고 전자레인지와 뜨거운 물도 있대요.</p>
<p class="sub" style="margin-top:14px">시간은 평소 시간이에요. 1/3에 가게마다 여는지는 확인하지 못했어요. 값은 2026년 후기 기준이에요.</p>`;
const apHit=q=>{const w=q.toLowerCase().split(/\s+/).filter(Boolean);return w.length>0&&w.every(x=>x.length>1&&['고베공항','공항','2터미널','1터미널','터미널','면세점','맛집','밥집','쇼핑','로얄호스트','골든컵','고베푸딩','닷사이','도쿄바나나','神戸空港'].some(k=>k.includes(x)))&&!['맛집','밥집','쇼핑'].includes(w.join(' '))?'<button class="card odc" data-ap><b>✈️ 공항에서 밥과 쇼핑</b><span>먹을 곳, 면세점, 움직이는 순서</span></button>':''};
function aport(){const s=$('#sheet');sel=null;ODB=SNB=AGB=null;s.innerHTML='<button class="close" data-close aria-label="닫기">✕</button><div class="sh way" id="apl"><h2 style="margin:0 60px 10px 0">공항에서 밥과 쇼핑</h2>'+apList()+'</div>';if(!s.open)s.showModal();s.scrollTop=0}
const airCard=()=>`<h2>공항에서 숙소까지</h2><div class="card way"><p><b>포트라이너(전철)가 제일 편해요</b><br>10분마다 있고 한 사람 340엔이에요. 숙소까지 30~40분 걸려요.</p>
<ol><li><b>1터미널 쪽으로 걸어요</b>5~10분 걸리는 바깥길이에요. 역은 1터미널 2층과 이어져 있어요.</li>
<li><b>「<span lang="ja">神戸空港</span>」역에서 타요</b>매시 00, 10, 20, 30, 40, 50분에 떠나요. 18분 뒤 종점 산노미야(<span lang="ja">三宮</span>)에서 내려요.</li>
<li><b>개찰구를 나와 오른쪽으로 가요</b>오른쪽 에스컬레이터로 내려가서 왼쪽으로 쭉 가요. 계단을 올라가 문 앞에서 오른쪽으로 쭉 가면 끝 왼쪽에 숙소 자동문이 있어요. 5분쯤 걸려요.</li>
<li><b>엘리베이터로 17층 프런트에 가요</b>체크인은 14시지만 짐은 그 전에도 무료로 맡아 줘요.</li></ol>
<a class="btn pri" href="${airGo}" target="_blank" rel="noopener">구글 지도로 길 보기</a></div>
<details><summary>짐이 무거우면 버스나 택시</summary><div><p><b>버스</b><br>2터미널 바로 앞에서 타요. 1일은 10:57, 11:27, 11:57, 12:27에 있어요. 한 사람 340엔, 33분쯤 걸려요. 「<span lang="ja">神戸三宮バスターミナル</span>」에서 내려 숙소까지 5분쯤 걸어요. 예약은 없고, 자리가 차면 다음 버스를 타요.</p><p style="margin-top:10px"><b>택시</b><br>2터미널 밖에도 승강장이 있어요. 산노미야까지 15~30분, 3,000~5,000엔쯤이에요. 넷이 타면 짐 자리가 좁을 수 있어요.</p><p style="margin-top:10px"><b>역까지만 무료 버스</b><br>2터미널 앞 순환버스는 10:21, 10:31, 10:51, 11:11, 11:21, 11:31, 11:51에 있어요. 배 터미널을 먼저 도는 차는 20분 가까이 걸려서 걷는 게 빨라요.</p></div></details>
<details><summary>공항에서 밥과 쇼핑</summary><div class="way">${apList()}</div></details>
<details><summary>돌아갈 때, 숙소에서 공항</summary><div><p><b>포트라이너</b><br>온 길을 거꾸로 가면 돼요. 산노미야역에서도 매시 00, 10, 20, 30, 40, 50분에 「<span lang="ja">神戸空港</span>」행이 떠나요. 05분, 15분처럼 5로 끝나는 차는 공항에 안 가요. 2터미널까지 40분은 잡으세요.</p><p style="margin-top:10px"><b>버스</b><br>「<span lang="ja">地下鉄三宮駅前</span>」에서 3일 15:05와 16:10에 떠나 23분 뒤 2터미널 앞에 서요. 그다음은 17:32라서 18:40 비행기엔 늦어요.</p></div></details>`;
// 12-31에 확인: 긴키운수국 고베 택시 요금표(2025-11-27부터), 우버 지역 목록, 카카오모빌리티 안내. 카카오T가 고베에서 되는지는 확인 못 함
const TX=[['(숙소나 가게에서) 택시 불러 주실 수 있어요?','タクシーを呼んでいただけますか','타쿠시오 욘데 이타다케마스카'],['(지도를 보여 주며) 여기까지 가 주세요','ここまでお願いします','코코마데 오네가이시마스'],['숙소까지 가 주세요','レムプラス神戸三宮までお願いします','레무푸라스 코베 산노미야마데 오네가이시마스'],['고베공항 2터미널까지 가 주세요','神戸空港の第2ターミナルまでお願いします','코베쿠코노 다이니 타미나루마데 오네가이시마스'],['카드 돼요?','カードは使えますか','카도와 츠카에마스카'],['여기서 내려 주세요','ここで降ろしてください','코코데 오로시테 쿠다사이']];
const sayRow=(s,i)=>`<div class="say"><div><span class="sub">${s[0]}</span><div class="jp" lang="ja">${s[1]}</div><span class="sub">${s[2]}</span></div><button class="go" data-say="${i}">듣기</button></div>`;
const taxi=()=>`<details><summary>택시 타는 법</summary><div class="way"><p><b>앱으로 부르기</b><br>카카오T에서 한국어로 목적지를 찾고, 등록해 둔 카드로 원화 결제돼요. 탈 때 앱에 뜬 확인번호를 기사님께 보여 주세요. 일본에서는 되는데 고베도 되는지는 확인하지 못했어요. 안 잡히면 우버를 쓰세요. 우버는 고베에서 돼요.</p>
<p style="margin-top:14px"><b>승강장이나 길에서 타기</b></p>
<ol><li><b>빨간 「<span lang="ja">空車</span>」가 빈 차예요</b>앞유리에 켜져 있어요. JR 산노미야역 중앙 개찰구 북쪽 승강장에 차가 많은 편이에요.</li>
<li><b>뒷문은 자동이에요</b>탈 때도 내릴 때도 손대지 말고 기다려요. 뒷자리도 안전벨트를 매요.</li>
<li><b>일본어 이름이나 주소를 보여 줘요</b>구글 지도에서 갈 곳을 띄워 보여 주면 돼요. 할 말은 아래에 있어요.</li>
<li><b>내릴 때 미터기 금액만 내요</b>팁은 없어요. 카드가 안 되는 차도 있으니 현금을 챙겨요.</li></ol>
<p><b>요금</b><br>일반 택시는 1.3km까지 700엔, 그다음 225m마다 100엔쯤이에요. 밤 10시부터 새벽 5시까지는 20% 더 비싸요. 사람 수가 아니라 차 한 대 값이에요.</p>
<p style="margin-top:14px"><b>넷이 탈 때</b><br>어른 4명까지 한 대에 타요. 캐리어가 많으면 못 탈 수도 있어요.</p>
<p style="margin:14px 0 8px"><b>택시에서 쓸 말</b></p>${TX.map((s,i)=>sayRow(s,SAY.length+i)).join('')}</div></details>`;
// 12-31에 확인: 드럭스토어 새해 시간은 각 체인 공식 매장 페이지. 추천 수는 2026년 하반기 돈키호테 릴스 144개 계정 중 몇 곳이 추천했나(베낀 목록은 하나로)
// [칸, 이름, 일본어, 추천 수, 값, 한 줄, 부치는 짐]
const BUY=[['드럭스토어에서',[
['b_uru','우루리스 헤어오일','ウルリス ヘアオイル',23,'1,400엔쯤','릴스에서 가장 많이 추천했어요. 향이 여러 가지예요.',1],
['b_can','캔메이크 파우더, 블러셔','キャンメイク',19,'파우더 1,034엔','사진은 마시멜로 파우더예요. 블러셔도 많이 골라요.'],
['b_cez','세잔느 톤필터 하이라이터','セザンヌ トーンフィルターハイライト',17,'693엔쯤','펄 없이 얼굴이 밝아 보여요. 브러시가 들어 있어요.'],
['b_dov','도브 바디스크럽','ダヴ クリーミースクラブ',16,'1,500~1,740엔','생크림 같은 질감이고 향이 좋대요.',1],
['b_clu','클럽 쌩얼 파우더','クラブ すっぴんパウダー',15,'1,780~2,180엔','바른 채로 자도 돼요. 지성은 초록, 건성은 핑크를 권해요.'],
['b_eye','로토 안약','ロート リセ コンタクト',14,'','사진은 렌즈 낀 채로 넣는 종류예요. 안약 종류가 많으니 상자를 확인하세요.'],
['b_fin','피노 헤어마스크','フィーノ ヘアマスク',12,'1,020엔쯤','돈키호테에서 2026년 상반기 일본 손님이 가장 많이 산 물건이에요.',1],
['b_meg','메구리즘 온열안대','めぐりズム 蒸気めぐるアイマスク',12,'12장 1,482엔','뜯으면 따뜻해져요. 비행기에서 쓰기 좋아요.'],
['b_ric','모공나데시코 쌀팩','毛穴撫子 お米のマスク、お米のパック',11,'시트 715엔, 씻어내는 팩 1,375엔','같은 기간 외국인이 면세로 가장 많이 산 물건이에요. 사진 오른쪽 씻어내는 팩은 부치는 짐에 넣어요.'],
['b_smt','시미토리 얼룩 제거제','シミとりレスキュー',11,'528엔쯤','옷에 음식을 흘렸을 때 바로 지워요.'],
['b_toi','변기 탈취제 한 방울','1滴消臭元',11,'300엔쯤','볼일 보기 전에 한 방울 떨어뜨려요.'],
['b_leg','휴족시간','休足時間',8,'','많이 걸은 날 다리에 붙여요.'],
['b_lox','로키소닌 EX 파스','ロキソニンEX',5,'','약사가 동전파스 대신 권한 파스예요. 먹는 약 말고 붙이는 것만 고르세요.']]],
['돈키호테에서',[
['b_bak','베이크 치즈','ベイク クリーミーチーズ',15,'200~360엔','한입에 먹는 진한 치즈케이크 맛 과자예요.'],
['b_alf','알포트','アルフォート',14,'170엔쯤','초콜릿 비스킷. 드럭스토어에도 있어요.'],
['b_ray','모모야 라유','桃屋 辛そうで辛くない少し辛いラー油',13,'','바삭한 마늘이 든 고추기름. 밥에 올려 먹어요.',1],
['b_kit','말차 킷캣','キットカット 濃い抹茶',12,'278엔쯤','나눠 주기 좋아요. 드럭스토어에도 있어요.'],
['b_swp','군고구마 스프레드','ぬって焼いたらまるで焼き芋スプレッド',9,'400~430엔','식빵에 발라 구워요. 돈키호테에서만 팔아요.',1],
['b_fur','마늘참깨 후리카케','ごまにんにく',8,'','밥에 뿌려 먹어요. 돈키호테 상품이에요.']]]];
// 12-31에 확인: 값은 로손·세븐일레븐·패밀리마트 공식 상품 페이지(고구마맛탕만 12월 구매 후기). 추천 수는 2026년 하반기 편의점 릴스 141개 계정 기준
const CVS=[['로손에서',[
['c_mpy','모찌뿌요','もちぷよ',24,'127엔','떡과 빵 사이처럼 쫀득하고 안에 우유 크림이 들었어요. 로손에서만 팔아요.'],
['c_mrl','모찌롤','もち食感ロール',22,'354엔, 3개짜리 211엔','쫀득한 빵에 크림을 만 롤케이크예요. 저녁이면 다 팔리는 곳도 있대요.'],
['c_krg','가라아게군','からあげクン',19,'288엔','한입 크기 닭튀김이에요. 계산대 옆에 있어요. 매운 레드도 많이 권해요.'],
['c_god','고디바 디저트','Uchi Café×ゴディバ',19,'387~599엔','사진은 초코 롤케이크(430엔)예요. 연말 한정이라 다 팔렸을 수 있어요.'],
['c_prl','프리미엄 롤케이크','プレミアムロールケーキ',13,'214엔','가운데가 전부 생크림이라 숟가락으로 떠먹어요.'],
['c_drm','도라모찌','どらもっち',10,'214엔','쫀득한 도라야키에 팥과 크림이 들었어요.']]],
['세븐일레븐에서',[
['c_egg','계란샌드','たまごサンド',19,'300엔','부드러운 달걀 샐러드가 꽉 차 있어요.'],
['c_dai','고구마맛탕','カリッと大学いも',16,'235엔쯤','냉동식품 칸에 있어요. 녹이지 말고 언 채로 먹어요. 겉이 바삭해요.'],
['c_smt','스무디','セブンカフェ スムージー',14,'321~431엔','냉동고에서 컵을 골라 계산하고 기계에 넣으면 70초 만에 갈아 줘요. 기계가 없는 매장도 있어요.'],
['c_nnc','나나치키','ななチキ',14,'251엔','뼈 없는 닭튀김이에요. 계산대 옆에 있어요.'],
['c_mnt','몽고탄멘 컵라면','蒙古タンメン中本 辛旨味噌',11,'259엔','매운 된장 라면이에요. 돼지고기가 들어 있어 한국에 못 가져와요.']]],
['패밀리마트에서',[
['c_fmc','파미치키','ファミチキ',24,'259엔','육즙 많은 순살 치킨이에요. 계산대 옆에 있어요.'],
['c_sfl','수플레 푸딩','スフレ・プリン',20,'360엔','위는 폭신한 수플레, 아래는 푸딩이에요.'],
['c_mel','멜론빵','ファミマ・ザ・メロンパン',16,'140엔','겉은 바삭한 쿠키, 속은 폭신한 빵이에요.']]],
['어느 편의점이나',[
['c_oden','오뎅','おでん',18,'하나에 120~210엔','무, 달걀, 소 힘줄을 많이 권해요. 값은 세븐일레븐 기준이고, 안 파는 매장도 있어요. 재료마다 맛 평은 아래 「세븐일레븐 오뎅」에 있어요.']]]];
// 세븐일레븐 오뎅. 값과 종류는 공식 긴키 목록(2027-01-01), 평은 일본 글과 리뷰. 사진도 공식
const OD=[['먼저 시킬 것',[
['c_oddai','무','大根','다이콘','130엔','입에서 녹을 만큼 부드럽고 국물이 쭉 나온대요. 미소 소스를 찍으면 잘 어울린대요.'],
['c_odtmg','계란','たまご','타마고','150엔','노른자까지 국물이 배고 퍽퍽하지 않대요. 노른자를 국물에 풀어 먹어 보래요.'],
['c_odgyu','소 힘줄 꼬치','牛すじ','규스지','210엔','살짝 달고 쫄깃한데 냄새가 안 난대요. 적게 들어오니 보이면 바로 시키래요.'],
['c_odito','실곤약','糸こん','이토콘','120엔','탱탱하고 국물 맛이 진하게 배어 있대요. 2022년 일본 리뷰 집계에서 세븐 오뎅 1위였어요.']]],
['하나 더 고른다면',[
['c_odtsu','닭완자 꼬치','つくね','츠쿠네','195엔','연골이 오독오독 씹히고 촉촉하대요. 조금 퍽퍽했다는 평도 있어요.'],
['c_odats','두부튀김','厚揚げ','아츠아게','140엔','두툼해서 씹으면 국물이 쭉 나온대요.'],
['c_odkon','곤약','こんにゃく','콘냐쿠','130엔','속까지 맛이 배었고 잘 끊어진대요. 미소 소스를 권해요. 한국 릴스에서는 호불호라고 했어요.'],
['c_odgob','우엉 어묵','ごぼ天','고보텐','145엔','이 지역 제품 평은 못 찾았어요. 비슷한 우엉말이는 우엉까지 부드럽고 국물이 잘 뱄대요.']]],
['평이 갈리는 것',[
['c_odwin','비엔나 어묵말이','ウインナー巻','윈나마키','165엔','톡 터지는 소시지라 아이들이 좋아한대요. 소시지 맛이 세서 국물 맛이 묻힌다는 평도 있어요. 돼지고기가 들어가요.'],
['c_odgan','두부 완자','がんも','간모','145엔','두부가 달고 고소하대요. 안에 든 채소가 딱딱했다는 평도 있어요.'],
['c_odsat','채소 어묵튀김','さつま揚げ','사츠마아게','165엔','두툼하고 살짝 달대요. 국물은 잘 안 배고 평범하다는 평도 있어요.'],
['c_odhan','한펜 (흰 어묵)','はんぺん','한펜','165엔','폭신해서 금방 사라진대요. 생각보다 달아서 놀랐다는 평도 있어요.'],
['c_odchi','구운 치쿠와','焼ちくわ','야키치쿠와','145엔','탱탱하고 생선 맛이 진하다는 평과, 맛이 밋밋하다는 평이 갈려요.']]]];
// 편의점 간식. 글자 하나만 있는 줄은 위 CVS에서 가져온다. 사진이 없으면 첫 칸이 빈 글
const SN=[['아이스크림',[
['c_snbru','오하요 브륄레','BRULEE MILK',9,'세븐일레븐 429엔','위에 얇은 설탕 막이 있어서 숟가락으로 깨 먹어요. 아래는 진한 우유 아이스크림이에요.'],
['c_snlaw','밀크 와플콘','ミルクワッフルコーン',6,'322엔','로손에서만 팔아요. 바삭한 콘에 진한 우유 아이스크림이 들었어요.'],
['','완숙 망고 아이스바','まるで完熟マンゴー',4,'170엔','세븐일레븐에서만 팔아요. 얼린 망고를 먹는 것처럼 쫀득하대요.'],
['c_snfam','다베루 목장 밀크','たべる牧場ミルク',3,'248엔','패밀리마트에서만 팔아요. 진한데 뒷맛이 깔끔한 우유 컵 아이스크림이에요.'],
['c_snyuk','유키미 다이후쿠','雪見だいふく',3,'','말랑한 떡 안에 바닐라 아이스크림이 들었어요. 두 개 들어 있어서 나눠 먹기 좋아요.'],
['c_snpin','피노','ピノ',3,'','한입 크기 초코 아이스크림이 여섯 개 들었어요. 티코와 비슷하대요.'],
['','금 와플콘','金のワッフルコーン',2,'386엔','세븐일레븐에서만 팔아요. 바닐라 향이 진하고 콘이 바삭하대요.']]],
['푸딩',['c_sfl',
['c_snjer','저지 우유 푸딩','ジャージー牛乳プリン',7,'221엔','진한 우유 푸딩 위에 크림이 한 겹 있어요. 일본에서 제일 맛있는 푸딩으로 꼽은 사람도 있어요.'],
['c_snnam','나메라카 푸딩','なめらかプリン',5,'','크림처럼 부드러운 푸딩이에요. 사진은 생크림을 더 넣은 겨울 한정이에요. 평소 것은 포장이 달라요.']]],
['떡과 빵',['c_mpy','c_prl']],
['음료',['c_smt',
['c_snilo','이로하스 복숭아','い・ろ・は・す もも',2,'','복숭아 향이 나는 달콤한 물이에요. 탄산은 없어요.']]]].map(g=>[g[0],g[1].map(b=>typeof b==='string'?CVS.flatMap(x=>x[1]).find(x=>x[0]===b):b)]);
let SNB=null;
const snRow=b=>`<div class="ck buy">${b[0]?`<button type="button" data-big="${b[0]}" aria-label="${b[1]} 사진 크게 보기"><img src="img/${b[0]}.jpg" alt="" loading="lazy"></button>`:''}<span><b>${b[1]}</b><i lang="ja">${b[2]}</i><small>${b[5]}</small><small class="bm">추천 ${b[3]}${b[4]?' · '+b[4]:''}</small></span></div>`;
const snList=()=>`<p class="sub">「추천」 뒤 숫자는 2026년 하반기 편의점 릴스에서 추천한 계정 수예요. 값은 세금 포함이고, 값이 없는 것은 확인하지 못했어요. 매장마다 없는 것도 있어요.</p>${SN.map(g=>`<h3 class="bh">${g[0]}</h3>${g[1].map(snRow).join('')}`).join('')}<p class="sub" style="margin-top:12px">못 찾으면 사진을 크게 띄우고 직원에게 「<span lang="ja">これはありますか</span>」(고레와 아리마스카)라고 물어보세요.</p>`;
const snHit=q=>{const w=q.toLowerCase().split(/\s+/).filter(Boolean),k=['편의점','간식','아이스크림','푸딩','음료','음료수','디저트','세븐일레븐','로손','패밀리마트','훼미리마트',...SN.flatMap(g=>g[1]).flatMap(b=>[b[1],b[2].toLowerCase()])];return w.length>0&&w.every(x=>x.length>1&&k.some(s=>s.includes(x)))?'<button class="card odc" data-sn><b>🍮 편의점 간식</b><span>아이스크림, 푸딩, 떡과 빵, 음료 추천이 있어요.</span></button>':''};
function snack(y){const s=$('#sheet');sel=null;ODB=null;SNB=null;s.innerHTML=`<button class="close" data-close aria-label="닫기">✕</button><div class="sh" id="snl"><h2 style="margin:0 60px 10px 0">편의점 간식</h2>${snList()}</div>`;if(!s.open)s.showModal();s.scrollTop=y||0}
// 몽플류 케이크. 사진과 설명은 공식 사이트, 평은 구글 후기와 블로그(2027-01-02). [사진, 이름, 일본어, 읽기, 값, 설명, 평, 술]
const MP=[['먼저 볼 것',[
['c_mppui','퓌 다무르','ピュイ・ダムール','퓨이 다무루','700엔쯤','얇은 파이와 슈 위에 폭신한 크림을 올리고 겉을 캐러멜로 구웠어요. 속에 핑크 자몽이 있어요.','이 집 대표 케이크예요. 폭신한 크림과 바삭한 캐러멜이 잘 맞는다는 말이 가장 많아요. 크림이 꽤 달다는 말과 바닥이 딱딱해 자르기 어렵다는 말도 있어요.',0],
['c_mppie','피에몬 (피스타치오)','ピエモン','피에몬','800엔','진한 피스타치오 무스 속에 라즈베리 젤리가 있어요. 바닥은 견과를 넣은 초콜릿 시트예요.','3주 전 후기는 먹어 본 케이크 중 가장 특별했대요. 새콤한 라즈베리가 잘 맞는다는 말이 여럿이에요. 너무 달았다는 사람도 있어요.',0],
['c_mpfro','타르트 프로마주','タルトフロマージュ','타루토 후로마주','','고르곤졸라 치즈를 넣은 진한 치즈케이크예요.','지금까지 먹은 치즈 타르트 중 최고라는 말이 있어요. 덜 달고 아주 진하대요. 고르곤졸라 향이 세서 안 맞았다는 사람도 있어요.',0],
['c_mpmer','무랑 샹티이','ムラング・シャンティ','무랑구 샨티','700엔','아몬드를 넣은 머랭에 생크림을 듬뿍 짰어요.','커 보여도 가볍게 녹아서 금방 먹는대요. 이 집은 머랭으로 유명해요. 머랭이 너무 달다는 사람도 있어요.',0]]],
['초콜릿과 커피',[
['c_mpbuc','뷔슈롱','ビュッシュロン','뷰슈론','700~800엔','사워크림을 넣은 초콜릿 크림과 초콜릿 시트를 겹쳤어요.','2주 전 후기는 티라미수 같고, 무겁지도 너무 달지도 않대요.',0],
['c_mpope','오페라','オペラ','오페라','740엔','커피 버터크림과 초콜릿 크림을 겹치고 시트에 시럽을 듬뿍 적셨어요.','커피 크림과 초콜릿이 절묘하고 시트가 촉촉하대요. 기대보다 평범했다는 사람도 있어요.',0],
['c_mpmar','생마르크','サンマルク','산마루쿠','','초콜릿 크림과 바닐라 크림을 캐러멜로 구운 시트 사이에 넣었어요.','2018년에 셰프가 추천한 세 가지 중 하나예요. 캐러멜 단맛이 세서 먹다 보면 물린다는 말이 있어요.',0],
['c_mpant','레장티유','レザンティーユ','레잔티유','','소금을 살짝 넣은 초콜릿 크림 위에 카카오 무스를 올렸어요.','5개월 전 후기는 초콜릿 크림은 아주 맛있고 바닥 시트는 아쉬웠대요.',0],
['c_mpfed','르 페도라','ル・フェドラ','루 훼도라','','캐러멜 무스와 초콜릿 생크림을 시트 사이에 넣었어요.','8년 전 후기예요. 단맛이 적당해서 끝까지 맛있게 먹었대요.',0]]],
['새콤한 과일',[
['c_mpsul','쉴리','スリー','스리','650엔(1년 전)','파인애플, 백도, 딸기를 넣은 화이트와인 무스예요. 위에 딸기 머랭이 있어요.','직원이 추천해 줬다는 사람이 여럿이에요. 무스와 머랭이 사르르 녹는대요.',1],
['c_mpfra','프랑부아지에','フランボワズィエ','후란보와지에','800엔','라즈베리 초콜릿 크림, 버터크림, 젤리를 겹쳤어요.','2주 전 후기는 새콤한 젤리와 쌉쌀한 초콜릿이 잘 맞고 너무 달지 않대요.',0],
['c_mpvic','빅토리아','ヴィクトリア','비쿠토리아','','귤 무스와 화이트초콜릿 바닐라 무스예요. 초콜릿 시트가 들었어요.','단맛과 신맛이 잘 맞고 산뜻하대요. 오렌지를 좋아하면 추천한대요.',0],
['c_mpcas','르 카시스','ル・カシス','루 카시스','','블랙커런트(카시스) 무스에 카시스 시럽을 적신 시트를 겹쳤어요.','4년 전 후기는 아주 고급스러운 맛이었대요.',0],
['c_mpcit','타르트 시트롱','タルト・シトロン','타루토 시토론','','새콤한 레몬 크림에 달콤한 머랭을 올린 타르트예요. 계절 상품이라 없을 수 있어요.','2년 전 「레몬 케이크」를 먹은 사람이 정말 맛있었대요.',0],
['c_mpcha','샤르망','シャルマン','샤루만','','폭신한 머랭 속에 샴페인 무스와 체리술에 절인 라즈베리가 있어요. 계절 상품이라 없을 수 있어요.','10개월 전 한국 사람이 달콤함에서 상큼함으로 이어지는 맛이 환상적이었대요. 샴페인 맛이 나요.',1],
['c_mpfre','프레지에 (딸기)','フレジェ','후레제','','체리술을 넣은 크림 사이에 딸기를 넣었어요. 계절 상품이라 없을 수 있어요.','8개월 전 한국 사람은 술맛이 강해서 독특했대요. 딸기가 커서 술맛이 별로 안 났다는 사람도 있어요.',1],
['','프로마주 크뤼','フロマージュ・クリュ','후로마주 쿠류','','레몬 크림을 바른 타르트에 치즈 크림을 올렸대요. 공식 사이트에는 사진이 없어요.','안 굽는 치즈케이크처럼 산뜻하고 덜 달대요.',0],
['c_mpchi','시부스트 페이잔','シブースト・ペイザンヌ','시부스토 페이잔누','704엔','구운 사과 위에 폭신한 크림을 올렸어요. 주말과 공휴일에만 나와요.','11개월 전 「시부스트」를 먹은 사람은 너무 달았대요.',0],
['c_mpall','알레그레트','アレグレット','아레구렛토','','무화과 무스, 볶은 바나나, 계피 시럽을 적신 초콜릿 시트예요.','1년 전 후기는 잘 익은 바나나와 무화과가 잘 어울린대요.',1]]],
['견과와 향',[
['c_mpmon','몽텔리마르','モンテリマール','몬테리마루','','꿀 무스에 잣, 피스타치오, 아몬드, 오렌지, 살구, 체리, 럼 건포도가 가득해요.','8개월 전 한국 사람이 고소함, 꿀의 단맛, 과일의 상큼함이 잘 어울렸대요. 겉의 아몬드가 바삭하대요.',1],
['c_mpber','베르가모트','ベルガモット','베루가못토','','홍차 얼그레이의 향(베르가모트)이 나는 크림과 밀크초콜릿 무스예요. 위에 짭짤한 캐러멜이 있어요.','먹어 본 케이크 중 최고라는 4년 전 후기가 있어요. 최근 1년에는 취향이 아니었다, 인상이 약했다는 말이 하나씩 있어요.',0],
['c_mppel','라 플루즈','ラプルーズ','라 푸루즈','','가벼운 피스타치오 무스와 밀크초콜릿 크림이에요. 나오는 때가 정해져 있지 않아요.','',0],
['c_mpfrou','프루프루','フルフル','후루후루','','헤이즐넛 시트에 아몬드 크림을 넣었어요. 바닐라 향이 살짝 나요.','',0]]],
['술이 듬뿍',[
['c_mpali','알리바바','アリ・ババ','아리 바바','','빵에 럼 시럽을 듬뿍 적시고 가운데에 커스터드를 넣었어요.','술 든 케이크를 좋아하면 꼭 먹으라는 말이 많아요. 조금 취한 것 같았다는 사람도 있어요. 술이 약하면 피하래요.',1],
['c_mpopt','옵티미스트','オプティミスト','오푸티미스토','','캐러멜 버터크림과 럼에 절인 건포도, 호두를 넣었어요.','럼 건포도를 좋아하면 최고래요. 캐러멜과 견과가 잘 어울린대요.',1],
['c_mpaug','발레 도주','ヴァレドージュ','바레도주','','사과 술 무스와 캐러멜 무스를 겹쳤어요.','',1]]],
['밤과 고구마',[
['c_mpmbl','몽블랑','モンブラン','몬부란','','밤 타르트에 오렌지 술을 넣은 커스터드, 생크림, 밤 크림을 올렸어요. 가을과 겨울에만 나와요.','한 달 전 한국 사람이 맛있었대요. 쓴맛과 단맛이 잘 맞는다는 말도 있어요. 일찍 사러 가라는 말이 있어요.',1],
['c_mptou','몽 투르','モントゥール','몬투루','','밤 크림과 카시스 크림을 아몬드 시트와 겹쳤어요. 럼 향이 살짝 나요. 가을과 겨울에만 나와요.','',1],
['c_mppan','마담 파노프','マダムパノフ','마다무 파노후','','계피에 조린 고구마를 넣은 버터크림이에요. 위에 헤이즐넛 초콜릿 무스가 있어요. 계절 상품이라 없을 수 있어요.','',0]]],
['파이, 슈크림, 푸딩',[
['c_mpmil','밀푀유','ミルフィーユ','미루휘유','722~780엔','바삭하게 구운 파이에 커스터드와 제철 과일을 넣었어요.','인생 최고의 밀푀유라는 1년 전 후기가 있어요. 2주 전에는 사과가 들었고, 사과는 아삭하고 파이는 고소했대요.',0],
['c_mpcho','슈크림','シュー・ア・ラ・クレーム','슈 아 라 쿠레무','491엔','껍질이 단단한 슈크림이에요.','아몬드가 붙은 껍질이 고소하고 크림이 맛있대요. 특징이 없다는 사람도 있어요.',0],
['c_mpecl','커피 에클레르','エクレール・オ・キャフェ','에쿠레루 오 캬훼','','짭짤한 슈에 커피 크림을 넣었어요. 주말과 공휴일에만 나와요.','4년 전 후기에 이 집에서 가장 좋아해서 갈 때마다 산다는 사람이 있어요.',0],
['c_mpcar','커스터드 푸딩','クレーム・カラメル','쿠레무 카라메루','','부드러운 캐러멜 푸딩이에요.','살짝 단단하고 소스가 쌉쌀한 옛날 푸딩 맛이래요. 좋았다는 말이 여럿이에요.',0],
['c_mpfla','플랑 나튀르','フランナチュール','후란 나츄루','','바닐라 커스터드를 파이 반죽에 구운 타르트예요.','2년 전 후기는 고급스러운 맛이었대요.',0],
['c_mpvos','보스토크','ヴォストック','보스톡쿠','','럼 시럽을 적신 빵에 아몬드 크림을 올려 구웠어요.','',1]]]];
let MPB=null;const MPT=MP.flatMap(g=>g[1]).flatMap(b=>[b[1],b[2],b[3],b[5]]).join('|')+'|케이크|케익|아이스크림|젤라토';
const mpRow=b=>`<div class="ck buy">${b[0]?`<button type="button" data-big="${b[0]}" aria-label="${b[1]} 사진 크게 보기"><img src="img/${b[0]}.jpg" alt="" loading="lazy"></button>`:''}<span><b>${b[1]}</b><i><span lang="ja">${b[2]}</span> · ${b[3]}</i><small>${b[5]}</small><small><strong>후기</strong> ${b[6]||'이 케이크 얘기는 못 찾았어요.'}</small>${b[4]||b[7]?`<small class="bm">${[b[4],b[7]?'🍷 술이 들어가요':''].filter(Boolean).join(' · ')}</small>`:''}</span></div>`;
const mpList=()=>`<div id="mpl" style="scroll-margin-top:56px"><h2 style="margin:26px 0 8px">케이크 ${MP.flatMap(g=>g[1]).length}가지</h2><p class="sub">날마다 25~30가지가 나와서 없는 것도 있어요. 요즘은 하나에 700~800엔쯤이고, 적은 값은 최근 후기에 나온 값이에요. 사진을 누르면 크게 나와서 직원에게 보여 주기 좋아요.</p>${MP.map(g=>`<h3 class="bh" style="margin-top:22px">${g[0]}</h3>${g[1].map(mpRow).join('')}`).join('')}<h3 class="bh" style="margin-top:22px">아이스크림</h3><p>안 기다리고 바로 살 수 있대요. 피스타치오가 진하고 맛있다는 말이 가장 많아요. 소금 맛은 진한 바닐라에 살짝 짭짤하대요. 한 가지 600엔, 두 가지 750엔이라는 후기가 있어요.</p><p class="sub" style="margin-top:14px">사진과 재료 설명은 <a href="https://montplus.com/lesgateaux/" target="_blank" rel="noopener">몽플류 공식 사이트</a>에서, 평은 구글 후기 390개 가운데 케이크 얘기가 나온 것과 블로그에서 모았어요.</p></div>`;
// 백화점 층별 매장(2027-01-02, 각 공식 층별 안내). [층, 무엇, [[사진, 이름, 원래 이름, 한 줄, 1=브랜드 사진 2=다른 지점]], 그 밖에]
const FL={"mint":{"n":"민트 고베","sub":"1/3 일요일 11~20시, 식당가는 23시까지예요. 여성복은 2층부터 5층까지예요. 세일은 1/11까지고, 빠지는 상품도 있어요.","src":["https://mint-kobe.jp/floor/","민트 고베 공식 사이트"],"f":[["2층","여성복 편집숍",[["f_mua2","유나이티드 애로우즈","UNITED ARROWS","단정한 일본 편집숍 옷. 세일 30~40%"],
["f_mdeuxiemeclasse2","두지엠 클라스","Deuxième Classe","깔끔하고 힘 뺀 어른 캐주얼"],
["f_mspickandspan2","스픽 앤 스팬, 프레임워크","Spick & Span / FRAMeWORK","니트, 데님 같은 편한 일상복"],
["f_mplage2","플라주","Plage","여유 있는 핏의 일상복"],
["f_mhpfrance2","아슈페 프랑스","H.P.FRANCE","개성 있는 액세서리, 가방, 모자"]],""],["3층","남녀 편집숍, 신발",[["f_madametrope1","아담 에 로페","ADAM ET ROPÉ","유행을 살짝 섞은 일상복. 세일 20~50%"],
["f_murbanresearch2","어반 리서치","URBAN RESEARCH","옷과 빈티지, 소품. 세일 30%부터"],
["f_mledome2","르돔 에디피스 에 이에나","EDIFICE et IÉNA","출근 때도 입기 좋은 프렌치풍 옷"],
["f_mjournalstandard2","저널 스탠다드","JOURNAL STANDARD","편한 캐주얼과 겉옷"],
["f_mbillysent1","빌리스","BILLY'S ENT","아디다스, 뉴발란스, 온, 호카 운동화"],
["f_mhunter1","헌터","HUNTER","장화와 방수 신발, 가방"]],""],["4층","캐주얼, 가방, 안경",[["f_mb2nd2","비세컨드","B'2nd","일본 디자이너 옷을 모은 편집숍. 세일 20~40%"],
["f_mmhl2","엠에이치엘","MHL.","마가렛 하우웰의 편한 작업복 느낌 옷"],
["f_mbshop2","비숍","Bshop","기본 니트, 셔츠, 생활 잡화"],
["f_mjohnbull2","존불","Johnbull","데님과 작업복 느낌 옷"],
["f_mlavenham2","라벤햄","LAVENHAM","영국 누빔 재킷"],
["f_mfredperry2","프레드 페리","FRED PERRY","피케 셔츠와 트레이닝 재킷"],
["f_mmanhattanportage1","맨해튼 포티지","Manhattan Portage","가벼운 메신저백과 백팩"],
["f_mbriefing2","브리핑","BRIEFING","튼튼한 가방과 골프 용품"],
["f_mkaneko1","가네코 안경점","金子眼鏡店","일본 장인이 만든 안경테"]],""],["5층","여성복, 구두, 생활 잡화",[["f_mlin1","린","LIN.","리넨과 면으로 만든 편한 옷. 옷 전부 30%, 일부 50%"],
["f_mookamitofukurou2","오오카미토 후쿠로","オオカミとフクロウ","잔잔하고 몽환적인 분위기의 여성복"],
["f_memmafrancis2","엠마 프란시스","Emma Francis","고베에서 만든 발레 구두. 쿠션이 좋대요"],
["f_mmarimekko1","마리메꼬","marimekko","꽃무늬 컵, 가방, 옷. 시즌 상품 30~40%"],
["f_mguernika2","게르니카","guernika","그림이 들어간 티셔츠와 가방"],
["f_mmarkeys2","마키즈","MARKEY'S","아이 옷과 모자"],
["f_mmarks1","마크스 앤 웹","MARKS&WEB","식물 성분 비누, 핸드크림, 수건"],
["f_mmlesnateathemint1","믈레즈나 티","MLESNA TEA","예쁜 상자에 든 홍차. 선물로 좋아요"],
["f_mneue2","노이에","Neue","문구와 가죽 소품"],
["f_martworkstudio2","아트워크 스튜디오","ARTWORK STUDIO","고베 조명 브랜드와 가구"],
["f_manker1","앤커","Anker","충전기와 보조 배터리"],
["f_mcallresponse1","콜 앤 리스폰스","CALL & RESPONSE","잘 늘어나는 남성복"]],""],["6층","운동복, 가방, 음반",[["f_madidas1","아디다스 오리지널스","adidas Originals","트레이닝복과 운동화"],
["f_msalomon1","살로몬","SALOMON","트레킹화와 바람막이"],
["f_mrunjourney1","런 저니","On","온(On) 러닝화와 운동복"],
["f_msora2","소라","SORA","파타고니아 같은 아웃도어 옷"],
["f_mtential2","텐셜","TENTIAL","쉴 때 입는 편한 옷"],
["f_mmonolith2","모노리스","MONOLITH","검은색 위주의 단정한 가방"],
["f_mgarminstore2","가민","GARMIN","스마트 워치"],
["f_mmetossaunasoppi1","메토스 사우나 소피","Sauna Soppi","사우나 모자와 용품"],
["f_mtowerrecords1","타워레코드","TOWER RECORDS","음반과 굿즈"],
["f_meikokuya2","카페 에이코쿠야","英國屋","커피와 와플"]],""],["7층","식당",[["f_mkonana3","고나나","こなな","일본식 파스타"],
["f_mkatsukura3","가쓰쿠라","かつくら","돈카츠"],
["f_makafuji1","고베 아카후지","神戸赤ふじ","햄버그와 소 혀 구이"],
["f_msaryo1","니조 사료","二条茶寮","일본 가정식 한 상"],
["f_mudonnouta1","우동노우타","うどんの詩","우동"],
["f_mtheseason3","더 시즌","THE SEASON","그릴 요리와 빵"],
["f_mpasta3","파스타 데 파스타","Pasta de Pasta","파스타"],
["f_mhanatare1","하나타레","はなたれ","철판 요리"],
["f_mshijan2","시잔","シジャン","한국 음식"],
["f_mstarbucks1","스타벅스","Starbucks",""]],""],["8층","식당",[["f_mtennichi3","긴자 텐이치","銀座 天一","튀김"],
["f_mjojoen1","조조엔","叙々苑","고기구이"],
["f_mmagoemon1","쓰키지 마고에몬","築地 孫右衛門","스시"],
["f_mjindinrou1","진딘로","京鼎樓","샤오룽바오"],
["f_mseirosyokudo3","세이로 쇼쿠도","セイロ食堂","찜 요리"],
["f_m8thsea1","에이스 시","8TH SEA","굴 요리"],
["f_malegria1","알레그리아","ALEGRIA","브라질 고기구이"],
["f_mcazuela1","라 카수엘라","La Cazuela","스페인 안주와 와인"]],""],["지하 1층 먹거리","1/3 식당은 11시부터 21시 30분까지고 가게마다 달라요",[["f_mbhishi","히시미쓰 간장","ヒシミツ醤油","간장 가게가 하는 밥집. 밥 8가지를 골라 더 먹을 수 있어요. 점심 1,490엔쯤. 보통 17시에 닫아요"],
["f_mbkatsu","규카쓰 교토 가쓰규","牛カツ京都勝牛","겉은 바삭, 속은 덜 익힌 소고기 커틀릿. 등심 정식 1,859엔",1],
["f_mbhyo","교자 효탄","ぎょうざの店 ひょうたん","고베식 된장 소스에 찍는 군만두. 7개 400엔"],
["f_mbkuso","구소오야지 조개 라멘","くそオヤジ最後のひとふり","바지락, 대합, 재첩 국물 라멘. 바지락 970엔. 현금만 된대요",1],
["f_mbsushi","굴과 와인 스시마루","牡蠣とワイン すしまる","굴 1개 330엔, 초밥 2개 275엔부터. 카운터 자리"],
["f_mbmaru","장어 마루타카","丸髙","1956년부터 한 장어집. 하마마쓰 장어를 숯불에 구워요"],
["f_mbambai","안바이","旬菜とお酒 あんばい","큰 채소가 든 돼지고기 된장국과 닭 요리"],
["f_mbfumi","후미","芙美","닭꼬치와 덮밥. 후기가 안 좋은 편이에요"],
["f_mbkohyo","고요 슈퍼","KOHYO","도시락, 과일, 과자를 사는 큰 슈퍼. 1/3은 9~23시"]],""],["9층","영화관",[],"OS 시네마즈"]]},"gallery":{"n":"고베 한큐 백화점","sub":"1/3 일요일 9~19시예요. 편하게 입을 여성복은 본관 3층과 5층, 디자이너 옷은 신관 2층과 3층이에요. 세금 환급은 9층이에요.","src":["https://www.hankyu-dept.co.jp/kobe/floor/","한큐 공식 층별 안내"],"f":[["3층","여성복, 구두, 가방. 신관은 디자이너 옷",[["f_g0","온워드 (23구, ICB)","オンワードクローゼットセレクト","단정한 출근복과 니트"],
["f_btheory1","띠어리","Theory","군더더기 없는 재킷과 바지",1],
["f_g3","체스티","Chesty","리본과 자수가 들어간 여성스러운 옷"],
["f_bbluelabel1","블루라벨 크레스트브리지","BLUE LABEL CRESTBRIDGE","일본에서만 파는 체크무늬 영국풍 옷",1],
["f_g5","폴로 랄프 로렌","Polo Ralph Lauren","니트, 셔츠, 모자"],
["f_g12","아미 파리","AMI Paris","하트 로고 니트와 셔츠"],
["f_bkitsune1","메종 키츠네","Maison Kitsuné","여우 로고 옷",1],
["f_bkitamura2","기타무라","Kitamura","요코하마 가죽 가방과 지갑",1],
["f_g32","믈레즈나 티 하우스","MLESNA TEA HOUSE","홍차 카페"]],"이네드, 로트레아몽, 우사기 온라인 편집 매장, 마리 퀀트. 가방은 코치, 토리버치, 훌라, 레스포색, 히로후. 신발은 어그, 캠퍼, 페리코, 헌터, 아식스 워킹, 베자. 신관은 아더에러, 비비안 웨스트우드, 오트리, 게이타 마루야마, 타트라스, 매킨토시"],["5층","편한 일상복, 아이 옷, 그릇. 신관은 무인양품",[["f_bshinzone2","더 신존","THE SHINZONE","데님과 치노 바지가 좋은 일본 브랜드",1],
["f_borcival0","오시발","ORCIVAL","줄무늬 티셔츠",1],
["f_g23","휴먼 우먼","HUMAN WOMAN","차분한 소재 좋은 일상복"],
["f_g26","파밀리아","familiar","고베에서 시작한 아이 옷과 가방"]],"아니에스베와 카페, 단톤, 프레드 페리, 어퍼 하이츠, 레드카드 도쿄, 스탬프 앤 다이어리. 그릇은 이딸라, 아라비아, 킨토, 노리타케, 쿠치폴. 잠옷은 젤라토 피케"],["4층","우아한 여성복, 속옷, 찻잔. 신관은 로프트",[["f_g16","그레이스 콘티넨탈","GRACE CONTINENTAL","자수와 무늬가 화려한 원피스. 사진은 우메다점",2]],"네미카, 로렌 랄프 로렌, 헤르노, 푸치, 마리하, 사포트 서페이스. 속옷은 와코루. 찻잔은 웨지우드, 로열 코펜하겐, 마이센. 신관 로프트에서는 문구와 화장품을 팔아요"],["2층","화장품. 신관은 비싼 디자이너 옷",[["f_g30","아크네 스튜디오","Acne Studios","머플러와 데님. 비싼 편"],
["f_g29","MM6 메종 마르지엘라","MM6","독특한 모양의 옷과 가방. 비싼 편"]],"메종 마르지엘라, 마르니, 질 샌더, 끌로에, 톰 브라운. 화장품은 디올, 샤넬, 나스, RMK, 쓰리, 수쿠, 사봉, 맥, 폴 앤 조"],["1층","명품, 액세서리",[],"구찌, 셀린느, 로에베, 생로랑, 발렌시아가, 티파니, 몽클레르, 꼼데가르송 포켓. 액세서리는 아가트, 4도씨, 스와로브스키. 신관에 블루보틀 커피가 있어요"],["지하 1층 바로 먹기","케이크, 만두, 도시락",[["f_hozumi","오즈미 파리 밤 몽블랑","モンブラン ジャポネ プラリネ","뜨개 무늬 밤 케이크. 고베 한큐 한정. 2026년 4월 961엔"],
["f_homelet","쇼콜라 리퍼블릭 생초코 오믈렛","オムレット 生ショコラ","폭신한 빵에 초코 크림과 생초콜릿. 고베 한큐 한정. 딸기 맛은 378엔"],
["f_hwaffle","에르 엘 와플 케이크","ワッフルケーキ","고베 커피 초코와 밀크티 맛. 고베 한큐 한정. 1개 216엔"],
["f_hshu","앙테노르 초코 슈크림","ショコラシュー","벨기에 초콜릿 크림이 가득. 고베 한큐 한정"],
["f_hpiro","피로시키","ロシアピロシキ","와규와 양파를 넣은 러시아식 빵. 고베 한큐 한정"],
["f_hinari","소바메시 유부초밥","豆狸 そばめしいなり","고베식 볶음국수밥을 넣은 유부초밥"],
["f_hrf1","RF1 미니 도시락","ミニよくばり多彩弁当","잡곡밥, 채소, 흑초 닭고기. 한큐 한정"]],"551 호라이 만두, 고베 고로케, 돈카츠는 마이센과 KYK, 닭꼬치는 도리요시, 소고기 도시락은 가키야스와 미타야, 로스트비프는 이토, 팥 풀빵은 고자소로. 빵은 돈쿠와 르 비앙. 그 자리에서 간 주스는 베지테리아"],["지하 1층 1/3 행사","기간 한정 음식",[["f_hichigo","딸기 찹쌀떡","京ひみこ 苺大福","큰 딸기와 팥소를 분홍 떡으로 감쌌어요. 1개 378엔"],
["f_hmont","밤 몽블랑","小布施堂 モンブラン","밤, 생크림, 스펀지만 넣은 케이크. 756엔"],
["f_hdora","밤 도라야키","小布施堂 栗かのこどら焼き","밤 조림을 섞은 밤소. 1개 378엔"],
["f_hgyutan","규탄 도시락","利久 牛たん贅沢弁当","센다이 리큐의 두툼한 우설구이. 1,980엔"],
["f_hgyoza","하카타 한입 교자","博多八助 ひとくち餃子","둥근 한입 만두. 15개 1,458엔"],
["f_hcaramel","캐러멜 샌드 쿠키","リュウールドレ キャラメルムーサンド","녹는 캐러멜을 끼운 쿠키. 5개 1,053엔"],
["f_hdanish","밤 마블 식빵","グランマーブル 和栗のモンブラン","교토 가게의 밤 데니시 식빵. 2,160엔"]],"기차역 도시락 행사는 1/4부터라 1/3에는 없어요"],["지하 1층 선물","고베 한큐 한정이 많아요",[["f_hamand","케니히스 크로네 밤 초코 케이크","アマンドアルテナショコラ","밤이 든 촉촉한 컵케이크. 고베 한큐 한정. 5개 1,188엔"],
["f_hport","고베 항구 구움과자","KOBE港町ギフト","피낭시에와 쿠키 모음. 고베 한큐 한정. 8개 1,512엔"],
["f_hpudding","모로조프 푸딩 케이크","神戸プリンクーヘン","커스터드 푸딩 맛 구움과자. 고베 한큐 한정"],
["f_hbaton","바통도르 고베 플레인","バトンドール 神戸プレーン","버터 향 진한 고급 빼빼로. 고베 한큐 한정. 6봉지"],
["f_hlatch","몽로와르 초코 샌드","ショコラッチ リュクス","얇은 쿠키 사이에 판 초콜릿. 말차, 딸기, 코코아. 12개 1,458엔"],
["f_hzabu","오즈미 파리 소금 쿠키 깡통","ザブトン ル・シエル","세계 소금으로 만든 쿠키 26개. 한큐 한정. 2026년 4월 3,851엔"],
["f_hfrank","유하임 버터크림 케이크","フランクフルタークーヘン","자르기 쉬운 막대 모양. 고베 한큐 한정"],
["f_hturn","해피턴즈 커피 맛","ハッピーターンズ コーヒー","커피 가루를 뿌린 쌀과자. 고베 한큐 한정. 10개"]],"프로인드리브 하트 파이는 여기서도 1,620엔이에요. 앙리 샤르팡티에, 후게쓰도, 곤차로프, 가토 페스타 하라다, 요쿠모쿠, 아카후쿠, 도라야. 고기 든 만두와 도시락은 한국에 가져올 때 검역에 걸려요. 여기서 먹고 가세요"],["6층","편한 옷과 생활용품. 신관은 무인양품",[],"마치노 슈레 고베(그릇과 생활 소품), 하이컬러 블루버드 고베, 라 카스타(헤어), 마루후쿠 커피점"],["7층","남성복과 침구",[],"폴로 랄프 로렌, 다케오 키쿠치, 여행 가방(샘소나이트, 투미), 수건과 잠옷"],["8층","책, 큰 사이즈와 작은 사이즈 여성복",[["f_g33","유린도","有隣堂","책과 잡화"]],"치후레 화장품, 안경"],["9층","행사장, 세금 환급",[],"면세 수속하는 곳이 여기예요. 여권 원본을 챙기세요"]]},"daimaru":{"n":"다이마루 고베점","sub":"1/3 일요일 9시 30분~19시예요. 젊은 여성복은 3층, 차분한 여성복은 4층이에요. 세금 환급은 지하 2층이에요.","src":["https://www.daimaru.co.jp/kobe/floor/","다이마루 공식 층별 안내"],"f":[["3층","젊은 여성복과 가방",[["f_g37","스나이델","SNIDEL","여성스러운 원피스와 치마"],
["f_g36","젤라토 피케","gelato pique","보들보들한 잠옷과 양말"],
["f_g35","쉽스","SHIPS","단정한 일본 편집숍 옷"],
["f_g45","유나이티드 애로우즈","UNITED ARROWS","깔끔한 출근복과 일상복"],
["f_g42","하우스 투모로우랜드","House TOMORROWLAND","색이 차분한 니트와 겉옷"],
["f_g41","노리즈","NOLLEY'S","단정하고 무난한 옷"],
["f_bdsc0","더블 스탠다드 클로싱","DOUBLE STANDARD","세련된 도시풍 옷",1],
["f_bmaxandco1","막스 앤 코","MAX&Co.","막스마라의 젊은 브랜드. 코트와 재킷",1],
["f_g44","마크 제이콥스","MARC JACOBS","가방과 티셔츠"],
["f_brusset1","러셋","russet","로고 무늬의 가벼운 가방",1],
["f_g67","안테프리마 와이어백","ANTEPRIMA","반짝이는 철사실로 짠 가방"],
["f_g52","사만사 타바사","Samantha Thavasa","귀여운 가방과 지갑"],
["f_blongchamp3","롱샴","LONGCHAMP","접는 가방으로 유명해요",1],
["f_g49","델리모 프루티 살롱","DEL'IMMO","과일차와 초콜릿 디저트 카페"]],"프레이 아이디, 셀포드, 띠어리, 아니에스베 가방, 폴 스미스, 에센스 오브 아나이, 르 씨엘 블루, 엘리오폴, 블루라벨 크레스트브리지. 가방은 코치, 토리버치, 훌라, 마이클 코어스, 레스포색, 보나벤투라"],["4층","차분한 여성복과 속옷",[["f_g34","아니에스베","agnès b.","카디건과 줄무늬 티셔츠"],
["f_bmh3","마가렛 하우웰","MARGARET HOWELL","소재 좋은 셔츠와 가방",1],
["f_g53","45R","45R","데님과 쪽빛 염색 옷. 비싼 편"],
["f_g57","아도어","ADORE","몸에 잘 맞는 어른 여성복"]],"23구, 지유쿠, ICB, 인디비, 언타이틀, 휴먼 우먼, 시빌라, 위크엔드 막스마라, 존 스메들리. 속옷은 와코루"],["1층","화장품, 액세서리, 모자, 구두",[["f_g60","시로","SHIRO","은은한 향수와 핸드크림"],
["f_btamburins1","탬버린즈","TAMBURINS","향수와 핸드크림. 한국 브랜드",1],
["f_g61","카시라","CA4LA","모자"],
["f_g62","아슈페 프랑스","H.P.FRANCE","개성 있는 액세서리와 가방"]],"액세서리는 아가트, 4도씨, 스타 주얼리. 향수는 딥티크, 조 말론. 화장품은 디올, 샤넬, 나스, RMK, 애딕션, 데코르테. 신발은 어그, 캠퍼. 카페라도 여기예요"],["7층","생활 잡화, 그릇",[["f_g66","나카가와 마사시치 상점","中川政七商店","일본 행주, 그릇, 양말. 선물로 좋아요"]],"칼 가게 기야, 타올 미술관 수건, 입욕제와 잠옷, 바카라, 스와로브스키"],["5층","아이 옷, 캐주얼, 아웃도어",[["f_g64","노스페이스","THE NORTH FACE","패딩과 바람막이"]],"산리오, 라코스테, 콜롬비아, 타미 힐피거, 미키하우스, 애프터눈티 티룸"],["2층","명품",[],"샤넬, 디올, 에르메스, 까르띠에, 티파니, 로에베, 펜디, 끌로에, 막스마라, 아미 파리"],["지하 1층 바로 먹기","빵, 케이크, 만두",[["f_dbuta","551 호라이 돼지고기 만두","551蓬莱 豚まん","손으로 빚는 오사카 명물 만두",1],
["f_dzakuro","모토마치 케이크 자쿠로","元町ケーキ ざくろ","가벼운 스펀지에 생크림과 딸기. 2025년 7월 370엔",1],
["f_dkrone","케니히스 크로네 크로네","クローネ","바삭한 파이 속에 커스터드나 팥",1],
["f_dtruf","르 팡 트러플 소금빵","トリュフ塩パン","트러플 향 나는 소금빵. 399엔"],
["f_dkatsu","르 팡 돈카츠 샌드 (하프)","三元豚ロースカツサンドウィッチ","부드러운 등심 돈카츠 샌드. 594엔"],
["f_dcanele","폴 보퀴즈 생 카눌레","生カヌレ","겉은 바삭, 안은 쫀득. 345엔"],
["f_dapple","폴 보퀴즈 애플파이 조각","贅沢アップルパイ","사과와 건포도가 가득. 388엔"],
["f_dnata","폴 에그타르트","パステル・デ・ナタ","커스터드 타르트. 388엔"],
["f_dberry","애프터눈티 딸기 빵","苺のティーブレッド","딸기와 화이트초콜릿. 한 조각 422엔"],
["f_dcorn","동크 옥수수빵","コーンパン","고베에서 시작한 빵집. 183엔"]],"로쇼키 돼지고기 만두는 오전 11시부터 팔아요. 10개 1,200엔이고 다 팔리면 끝나요. 반찬은 마쓰오카와 이토한, 꼬치튀김은 구시노야, 닭꼬치는 마사키야, 돈카츠는 마이센, 초밥은 야스상"],["지하 1층 1/3 행사","기간 한정 음식",[["f_dhitsuji","유하임 양 케이크","羊のケーキ","양 얼굴 생크림 케이크. 안은 캐러멜 무스. 2,160엔. 1/3까지 예정"],
["f_danmaki","단팥 와라비모치 말이","峯嵐堂 あんまき あんわらび","폭신한 빵에 와라비모치와 팥. 1개 486엔"],
["f_dwarabi","와라비모치","千寿庵 庄わらび餅","말랑한 떡에 콩가루. 648엔"],
["f_dimopai","군고구마 파이","焼いもパイ","바삭한 파이 속에 군고구마. 2개 1,080엔"],
["f_dsaba","구운 고등어 초밥","田村長源兵衛 焼き鯖寿司","양념해 구운 고등어와 생강. 7조각 1,728엔"],
["f_dhiro","히로시마 오코노미야키","ききょうや 広島焼","양배추 듬뿍, 돼지고기. 972엔"],
["f_dkarubi","조조엔 갈비 도시락","叙々苑 おてごろカルビ弁当","유명 고깃집의 와규 도시락. 2,950엔"],
["f_ddango","교토 경단 3종","藤菜美 京だんご","간장, 말차, 단팥 경단. 1,850엔"],
["f_dbara","교토 단고 지라시 초밥","丹後のばらずし","축제날 먹는 교토 시골 초밥. 1,100엔"]],"히루네 구운 돼지고기는 1/3 하루만 팔아요. 한 덩이 4,000엔"],["지하 1층 선물","고베 과자",[["f_dfreund","프로인드리브 하트 파이와 쿠키","ダブルスイートA","버터 향 진한 하트 파이. 1,620엔"],
["f_dkuma","케니히스 크로네 곰 쿠키","神戸に住んでる小ぐま","버터 맛과 코코아 맛. 5개 1,080엔",1],
["f_dgaufre","후게쓰도 미니 고프르","神戸凮月堂 ミニゴーフル","크림을 끼운 얇은 과자. 양띠 해 깡통 2개 1,296엔"],
["f_dnuts","너츠랩 고베 깡통 쿠키","NUTS LAB缶 KOBE","피스타치오, 카카오, 땅콩초코. 24개 2,850엔"],
["f_dgeppei","문어 항아리 월병","淡路屋 ひっぱりだこの月餅","문어 항아리 모양 월병. 검은깨 팥소. 6개 1,080엔"],
["f_debi","게이신도 새해 새우 과자","桂新堂 年賀えびせんべい","복 그림이 그려진 새우 전병. 9봉지 1,188엔"]],"곤차로프, 모로조프, 앙리 샤르팡티에, 프레스 버터 샌드, 유하임 바움쿠헨, 만게쓰 아자리모치. 차는 루피시아와 포트넘 앤 메이슨, 육수는 가야노야. 고기 든 만두, 햄, 소고기 조림은 한국에 가져올 때 검역에 걸려요. 여기서 먹고 가세요"],["지하 2층","화장품, 문구, 세금 환급",[],"치후레, 문구. 면세 수속하는 곳이 여기예요. 여권 원본을 챙기세요"],["6층","남성복",[],"다케오 키쿠치, 투모로우랜드, 폴 스미스, 뉴발란스, 투미"],["8층","시계, 보석, 안경",[],"그랜드 세이코, 튜더, 안경점"],["9층, 10층","식당",[],"알포르토 카페, 다즈무라, 요타로, 피자 하우스 이탈리코. 미술 전시장도 9층이에요"]]},"umie":{"n":"우미에 쇼핑몰","sub":"1/3 일요일 10~20시예요. 건물이 노스몰과 사우스몰 둘이에요. 여성복은 사우스몰 1층부터 3층, 큰 옷 가게는 노스몰에 있어요.","src":["https://www.umie.jp/shops","우미에 공식 매장 목록"],"f":[["사우스몰 1층","여성복, 편집숍, 카페",[["f_u18e","어반 리서치 도어스","URBAN RESEARCH DOORS","자연스러운 일상복과 생활 소품"],
["f_u188e","데상, 갤러스트","Dessin / GALLEST","차분한 출근복과 일상복"],
["f_u274e","온워드 크로셋 셀렉트","ONWARD CROSSET SELECT","온워드 여러 브랜드를 모은 매장"],
["f_u205e","우디 하우스","woody house","교토 마이즈루에서 시작한 편집숍"],
["f_u249e","로데오 크라운즈","RODEO CROWNS WIDE BOWL","스케이트, 서핑 느낌 캐주얼"],
["f_u255e","아줄 바이 마우지","AZUL BY MOUSSY","몸에 붙는 시크한 캐주얼"],
["f_u275e","그라니프","graniph","그림 티셔츠와 캐릭터 협업 옷"],
["f_u145e","레이지 블루","RAGEBLUE","깔끔한 남자 캐주얼"],
["f_u262e","하이드어웨이","HIDEAWAYS","니콜의 어른 남자 캐주얼"],
["f_u273e","모자 가게 플레이바","帽子屋Flava","모자만 모은 편집숍"],
["f_u268e","레이밴","Ray-Ban Store","선글라스와 안경"],
["f_u19e","후오멘타","Huomenta!","액세서리"],
["f_u193e","아 데페슈","a.depeche","가구와 생활 소품"],
["f_u11e","카페 모로조프","Cafe Morozoff","갓 구운 와플과 파르페"],
["f_u71b","니시무라 커피","にしむら珈琲","고베 오래된 커피집"],
["f_u194b","디 앨리","THE ALLEY","흑당 밀크티"]],"고디바, 온데이즈 안경, 밀루플로라 결혼반지"],["사우스몰 2층","여성복, 신발, 가방",[["f_u137e","사만사 모스모스","SM2","면, 린넨 느낌의 편한 옷"],
["f_u209e","로페 피크닉","ROPE' PICNIC","단정하고 귀여운 프렌치풍 옷"],
["f_u25e","로리즈 팜","LOWRYS FARM","니트, 셔츠 같은 기본 일상복"],
["f_u27e","잉","INGNI","귀여운 유행 옷"],
["f_u9e","스튜디오 클립","studio CLIP","편한 옷과 생활 소품"],
["f_u252e","차오패닉 티피","CIAOPANIC TYPY","편한 가족 캐주얼"],
["f_u206e","콤사 이즘","COMME CA ISM","흑백 위주 단정한 가족 옷"],
["f_u31e","갭","Gap / GapKids","어른과 아이 미국 캐주얼"],
["f_u251e","엘엘빈","L.L.Bean","토트백, 플리스, 부츠"],
["f_u197e","오리엔탈 트래픽","WA ORiental TRaffic","사이즈가 다양한 여자 구두와 부츠"],
["f_u28e","색스 바","SAC'S BAR","가방과 지갑"],
["f_u190e","티지시 갤러리","T.G.C. gallery","안경"],
["f_u257b","제이에스 버거스 카페","J.S. BURGERS CAFE","수제 버거"]],"타임 스테이션 네오 시계, 블레스 액세서리, 스타벅스"],["사우스몰 3층","저렴한 여성복, 재밌는 소품",[["f_u191e","악시즈 팜므","axes femme","레이스와 꽃무늬, 빈티지풍 옷"],
["f_u222e","아메리칸 홀릭","AMERICAN HOLIC","맞춰 입기 쉬운 어른 캐주얼"],
["f_u32e","슈 라 루","SHOO・LA・RUE","일상복부터 유행 옷까지"],
["f_u33e","고지","GORGE","부담 적은 가격의 유행 옷"],
["f_u37e","위고","WEGO","하라주쿠 길거리 스타일"],
["f_u63e","라이트온","Right-on","청바지 편집숍"],
["f_u36e","알오유","R.O.U","문구, 소품, 선물"],
["f_u3e","빌리지 뱅가드","VILLAGE VANGUARD","엉뚱하고 재밌는 소품과 책"],
["f_u226e","요기보","Yogibo Store","빈백 소파"]],"진즈 안경, 에이비스토어 휴대폰 케이스, 지분마쿠라 베개"],["사우스몰 4층","운동화, 캐릭터, 뽑기, 아이 옷",[["f_u47e","ABC마트 그랜드 스테이지","ABC-MART GRAND STAGE","운동화 상위 모델과 운동복"],
["f_u38e","무라사키 스포츠","ムラサキスポーツ","스케이트보드, 서핑 옷과 신발"],
["f_u39e","지랜드 익스트림","G-LAND EXTREME","서핑 브랜드 옷"],
["f_u40b","틴클","Tinkle","캐릭터 소품과 유행 소품"],
["f_u220b","드림 캡슐","Dream Capsule","캡슐 뽑기 약 300가지"]],"아담스 저글러, 러브 톡식, 프티 마인, 아프레 레 쿠르, 베베 아이 옷, 겐키 키즈 아이 신발, 포폰데타 철도 모형, 기고 오락실"],["사우스몰 지하 1층","드러그스토어, 100엔, 간식",[["f_u196e","코코카라 파인","ココカラファイン","약, 화장품 드러그스토어"],
["f_u2e","세리아","Seria","예쁜 소품이 많은 100엔 가게"],
["f_u4b","비어드 파파","ビアードパパ","갓 만든 슈크림"],
["f_u6b","카린","果汁工房 果琳","과일 주스 약 50가지"],
["f_u174b","마더 문 카페","Mother Moon Cafe","고베 카페. 밥과 케이크"]],"미스터 도넛, 긴다코 타코야키, 서브웨이, 코스코 크레페, 기고 인형 뽑기"],["노스몰 1층","자라, 니코앤드, 무인양품",[["f_u49e","자라","ZARA","유행 옷"],
["f_u213e","니코앤드","niko and ...","옷, 소품, 가구를 같이 파는 큰 매장"],
["f_u166e","무인양품","無印良品","옷, 생활용품, 과자"],
["f_u119e","카렌도","karendo","꽃과 비누꽃 선물"],
["f_u250b","크리스피 크림 도넛","Krispy Kreme","도넛"]],"디퍼 댄 크레페, 패밀리마트"],["노스몰 2층","H&M, 생활 소품, 수입 식품",[["f_u50e","에이치앤엠","H&M","부담 적은 유행 옷"],
["f_u167e","글로벌 워크","GLOBAL WORK","일본 가족 캐주얼. 겨울 세일 중"],
["f_u219e","이카","ikka","편한 일상복"],
["f_u10e","구쓰시타야","靴下屋","일본 양말 전문점"],
["f_u165e","프랑프랑","Francfranc","예쁜 그릇과 방 꾸미기 소품"],
["f_u133e","쓰리코인즈 플러스","3COINS+plus","300엔대 생활 소품"],
["f_u260e","플라자","PLAZA","화장품, 수입 과자, 캐릭터 소품"],
["f_u259e","케유카","KEYUCA","부엌, 생활용품"],
["f_u261e","리프","LEAF","소품과 옷"],
["f_u74e","칼디 커피 팜","KALDI COFFEE FARM","커피와 세계 과자, 식재료"],
["f_u185b","고나나","こなな","육수 맛이 나는 일본식 파스타"]],""],["노스몰 3층","유니클로, 운동용품",[["f_u52e","유니클로","UNIQLO","큰 매장에만 있는 상품도 있어요"],
["f_u53e","슈퍼 스포츠 제비오","SUPER SPORTS XEBIO","운동복, 등산, 골프용품"]],""],["노스몰 4층","장난감, 푸드코트",[["f_u54e","토이저러스, 베이비저러스","トイザらス","장난감과 아기용품"]],"푸드코트가 있어요. 맨 아래 「먹거리 푸드코트」에 모았어요"],["노스몰 5층, 6층","지유, 서점, 전자제품",[["f_u125e","오가키 서점","大垣書店","5층. 책, 문구, 카페"],
["f_u66b","소프맵, 고지마","ソフマップ / コジマ","6층. 전자제품과 게임"]],"지유(GU), 오리히카 정장은 5층이에요"],["노스몰 지하 1층","이온 마트. 9시 30분~21시 30분",[["f_u156e","이온 스타일","AEONSTYLE umie","큰 마트. 과자, 과일, 도시락"],
["f_u160b","도토사이","魚魚彩","해산물 덮밥. 11~15시"],
["f_u264e","덴카이마루","天海丸","튀김과 해산물 덮밥. 11~20시"]],"미나토마치 카레, 멘야 잇신 라멘, 고베 규에몬 스테이크"],["먹거리 카페, 식당","사우스몰과 노스몰 곳곳에 있어요. 10~20시예요",[["f_u257b","제이에스 버거스 카페","J.S. BURGERS CAFE","사우스몰 2층. 두꺼운 고기 패티를 그때 구워 주는 버거집"],
["f_u71b","니시무라 커피","にしむら珈琲","사우스몰 1층. 고베 오래된 커피집"],
["f_u185b","고나나","こなな","노스몰 2층. 육수 맛이 나는 일본식 파스타"],
["f_u11e","카페 모로조프","Cafe Morozoff","사우스몰 1층. 갓 구운 와플과 파르페"],
["f_u174b","마더 문 카페","Mother Moon Cafe","사우스몰 지하 1층. 고베 카페. 밥과 케이크"],
["f_u121b","디퍼 댄","ディッパーダン","노스몰 1층. 크레페. 500엔쯤"],
["f_u194b","디 앨리","THE ALLEY","사우스몰 1층. 흑당 밀크티"],
["f_u250b","크리스피 크림 도넛","Krispy Kreme","노스몰 1층. 도넛"],
["f_u6b","카린","果汁工房 果琳","사우스몰 지하 1층. 과일 주스 약 50가지"],
["f_u4b","비어드 파파","ビアードパパ","사우스몰 지하 1층. 갓 만든 슈크림"],
["f_u5b","긴다코","築地銀だこ","사우스몰 지하 1층. 바삭한 타코야키. 620엔쯤부터"],
["f_u7b","고디바","GODIVA","사우스몰 1층. 초코 음료와 초콜릿. 680엔쯤부터"],
["f_u187b","코스코 크레페","コスコクレープ","사우스몰 지하 1층. 크레페와 소프트크림. 500엔쯤부터"],
["f_u277b","미스터 도넛","ミスタードーナツ","사우스몰 지하 1층. 도넛과 커피"],
["f_u1b","서브웨이","サブウェイ","사우스몰 지하 1층. 샌드위치. 500엔쯤부터"]],"스타벅스는 사우스몰 2층, 오가키 서점 카페는 노스몰 5층이에요"],["먹거리 푸드코트","노스몰 4층은 10~20시, 주문은 19시 30분까지예요. 지하 1층은 이온 마트 옆이에요",[["f_u60b","나가타 혼조켄","長田本庄軒","노스몰 4층. 소 힘줄 조림을 넣은 고베식 야키소바. 500엔쯤부터"],
["f_u160b","도토사이","魚魚彩","노스몰 지하 1층. 해산물 덮밥. 11~15시"],
["f_u231b","고베 규에몬","神戸牛衛門","노스몰 지하 1층. 고기 덮밥과 스테이크. 528엔부터. 11~20시"],
["f_u61b","마루가메 제면","丸亀製麺","노스몰 4층. 우동"],
["f_u57b","가무쿠라","どうとんぼり神座","노스몰 4층. 배추가 든 맑은 국물 라멘. 690엔쯤부터"],
["f_u230b","멘야 잇신","麺や一神","노스몰 지하 1층. 등지방 띄운 고베 라멘. 748엔부터. 11~20시"],
["f_u55b","배스킨라빈스","サーティワンアイスクリーム","노스몰 4층. 아이스크림. 350엔쯤부터"],
["f_u58b","폼노키 주니어","ポムの樹Jr.","노스몰 4층. 오므라이스. 890엔쯤부터"],
["f_u59b","오사카 오쇼","大阪王将","노스몰 4층. 교자와 볶음밥. 650엔쯤부터"],
["f_u276b","규카쿠 고기 정식","牛角焼肉食堂","노스몰 4층. 철판 고기 정식"],
["f_u237e","100시간 카레","100時間カレー","노스몰 4층. 오래 끓인 카레와 과일 스무디"],
["f_u256b","라칸도","Re:ENT楽韓堂","노스몰 4층. 찌개와 돌솥비빔밥"],
["f_u279b","버거킹","バーガーキング","노스몰 4층. 햄버거"],
["f_u264e","덴카이마루","天海丸","노스몰 지하 1층. 튀김과 해산물 덮밥. 11~20시"],
["f_u229b","미나토마치 카레","KOBE ミナトマチカレー","노스몰 지하 1층. 카레. 11~20시"]],""]]},"mosaic":{"n":"우미에 모자이크","sub":"1/3 일요일 가게는 10~20시, 식당은 대부분 11~22시예요. 캐릭터 가게와 선물은 2층에 모여 있어요. 1월 말까지만 열고 공사로 오래 쉰대요.","src":["https://www.umie.jp/shops","우미에 공식 매장 목록"],"f":[["2층 가게","캐릭터, 신발, 가방, 소품",[["f_u117e","산리오","Sanrio","헬로키티, 마이멜로디 상품"],
["f_u132e","키디랜드","KIDDY LAND","리락쿠마, 미피, 카피바라상"],
["f_u234e","스누피 타운","SNOOPY TOWN Shop","스누피 공식 매장"],
["f_u97e","동구리 공화국","どんぐり共和国","토토로, 키키 같은 지브리 상품"],
["f_u179e","실바니안 패밀리","シルバニアファミリー森のお家","실바니안 인형과 과자"],
["f_u85e","울트라맨 월드","ウルトラマンワールドM78","울트라맨 공식 매장"],
["f_u94e","엘 바구스","EL BAGUS","색이 밝고 튀는 옷"],
["f_u83b","슈즈 인 고베","SHOES in KOBE","고베 신발 15개 브랜드"],
["f_u100b","마레 마레","maRe maRe DAILY MARKET","고베에서 만든 편한 신발"],
["f_u88e","쿠와 쿠와","KUWA KUWA KOBE","색이 화려한 신발"],
["f_u89e","아부스","EAVUS","고베 가방 브랜드"],
["f_u180b","오카야마 양말","岡山くつした","1/31까지만 여는 양말 가게"],
["f_u246b","와모노야 카야","倭物やカヤ","일본풍 옷과 소품"],
["f_u269e","오슈코로","欧州航路","유럽 소품"],
["f_u118b","서니 블레스","SUNNYBLESS","인디언 은 액세서리"],
["f_u170e","카히코","Kahiko","하와이 옷과 소품"]],"기고 인형 뽑기(22시까지), 캐리커처"],["2층 간식, 선물","고베 과자, 디저트",[["f_u96b","코코 플러스","COCOPLUS","과일 젤라토"],
["f_u92b","고베 모리 마마","神戸モリーママ","러스크와 구운 과자"],
["f_u173b","말차관","MACCHA HOUSE 抹茶館","말차 음료와 디저트. 10~22시"],
["f_u98b","고베 프란츠","神戸フランツ","항아리에 든 마법의 항아리 푸딩"],
["f_u136b","칼비 플러스","Calbee+","갓 튀긴 감자칩. 튀김 주문은 일요일 18시 30분까지"],
["f_u265b","긴노타마","金のたま","한입 크기 카스텔라. 11~21시"],
["f_u236b","샤트로와","CHATROIS","고양이 모양 초콜릿"],
["f_u155b","몽로와르","モンロワール","잎사귀 모양 초콜릿"],
["f_u239b","요아정","ヨアジョン","한국 요거트 아이스크림"],
["f_u91e","고베 브랜드","神戸ブランド","고베 선물을 모아 파는 곳"],
["f_u154b","시즈야","静屋","옛날 과자와 장난감"],
["f_u258b","스트로베리 페티시","Strawberry Fetish","딸기 탕후루. 현금만 돼요. 11~19시"]],""],["2층 식당","바다 쪽 식당, 카페",[["f_u131b","디 오이스터 바","The Oyster Bar Kobe","생굴. 11~23시"],
["f_u86b","하나미즈키","花水木","이즈시 소바"],
["f_u99e","리얼 다이닝 카페","REAL DINING CAFE","바다 쪽 테라스에서 치즈 요리"],
["f_u141b","아 라 캄파뉴","a la campagne","고베 과일 타르트 카페"],
["f_u138b","센다이 규탄 후쿠스케","仙台牛たん福助","우설 구이"],
["f_u105b","고베 브랜드 테이","神戸ブランド亭","캐주얼 양식"],
["f_u248b","하버 브레드 카페","Harbor Bread Cafe","빵과 식사. 포장 빵도 많아요"],
["f_u106b","피셔맨즈 마켓","FISHERMAN'S MARKET","해산물 뷔페. 21시까지 들어가요"],
["f_u127b","고베 스테이크 다이닝 사쿠라","神戸ステーキダイニング 櫻","고베규 스테이크"],
["f_u93b","톤톤 돈카츠","とんとんとんかつ","일본산 돼지고기 돈카츠"],
["f_u90b","고베 식당","神戸食堂","고베규 같은 효고 음식"],
["f_u103b","야키니쿠 류엔","焼肉龍苑","바다 보며 고베규 구이. 11시~22시 30분"],
["f_u95b","고치쿠라","GOCHIKURA","고베규와 비프 커틀릿"],
["f_u130b","에그스 앤 띵스","Eggs 'n Things","팬케이크. 9~22시"],
["f_u80b","샤포 루주","しゃぽーるーじゅ","오므라이스"],
["f_u104b","미오 시 카페","MioSeaCafe","관람차 앞 바다 카페. 11~20시"],
["f_u140b","고베 모토마치 도리아","神戸元町ドリア","치즈 도리아"],
["f_u177b","이소노 갓텐 스시","磯のがってん寿司","회전초밥"],
["f_u233b","시잔","シジャン","한국 가정식"],
["f_u81b","보테주","ぼてぢゅう","오코노미야키. 점심 900엔쯤부터"],
["f_u102b","빗쿠리 돈키","びっくりドンキー","함박스테이크. 9~23시"],
["f_u142e","스타벅스","Starbucks Coffee","10~22시"],
["f_u78b","제테리아","ZETTERIA","햄버거. 9시~22시 30분"]],""],["1층","카페, 맥주, 버거",[["f_u175b","홉 스탠드","HOP STAND","롯코 맥주와 닭꼬치"],
["f_u176b","에이스 비프","8 EIGHTH BEEF","스테이크와 햄버거"],
["f_u232b","교자노 잇큐","ぎょうざの一休","된장 소스 군만두"],
["f_u235b","아다스트라 베이커리","ADASTRA Bakery","도넛과 빵. 9~18시"],
["f_u76b","칸논야","観音屋","따뜻하게 녹여 먹는 덴마크 치즈케이크"],
["f_u75b","토미즈 바","Tomi's BAR","낮엔 커피와 케이크, 밤엔 술. 일요일은 12~24시"],
["f_u126b","롯코 목장 카페","六甲牧場カフェ","아이스크림과 커피. 11시~18시 30분"],
["f_u77b","카프리초사","カプリチョーザ","피자와 파스타"]],"아이스크림 유나이티드는 1/3까지 쉬어요"],["3층","전망 식당, 오락실",[["f_u116b","오스테리아 가우덴테","Osteria Gaudente","이탈리아 셰프의 식당"],
["f_u114b","산다야 스테이크","廣岡揮八郎の三田屋","피아노 연주가 있는 스테이크집"],
["f_u181b","하카타 덴진 호르몬","博多 天神ホルモン","철판 곱창"],
["f_u270b","델리란테","DELIRANTE","피자, 파스타, 샐러드 바"],
["f_u112b","뉴 뮌헨","ニューミュンヘン","닭튀김과 생맥주"],
["f_u111e","프란츠 카페","Frantz Cafe","바다 보이는 카페. 항아리 푸딩집이 해요"],
["f_u134b","사이노안","菜の庵","샤부샤부, 스키야키 무한 리필"],
["f_u110b","주나곤","中納言","이세 새우 요리"],
["f_u172b","류진마루","第十八 龍神丸","짚불에 구운 가다랑어"],
["f_u245b","포트 팔러 피노키오","ポートパーラー ピノキオ","몽블랑 토스트와 커피"],
["f_u108b","구시야 모노가타리","串家物語","직접 튀겨 먹는 꼬치 뷔페"],
["f_u129b","기고","GiGO MOSAIC","오락실. 10~22시"]],""]]},"motomachi":{"n":"모토마치 상점가","u":"구역","sub":"다이마루 쪽이 1번가, 서쪽 끝이 6초메예요. 2초메는 없어요. 시간은 평소 일요일 기준이에요. 새해에 쉬는지는 가게마다 달라서 확인 못 했어요.","src":["https://www.kobe-motomachi.or.jp/shop-search/","모토마치 상점가 공식 매장 찾기"],"f":[["1번가 옷, 가방","빈티지, 여성복, 신발, 가방",[["f_k370x1","스몰 체인지","Small Change","60~80년대 미국, 유럽 빈티지. 11~21시"],
["f_k390x1","그레이프프루트 문","GRAPEFRUIT MOON","50~90년대 빈티지와 수입 옷. 11~21시"],
["f_k387x1","스텝 어헤드","STEP AHEAD","하라주쿠에서 시작한 미국 구제. 11~20시"],
["f_k437x1","무모쿠테키","mumokuteki goods & wears","교토의 편한 옷과 생활 소품. 10~20시"],
["f_k428x1","립","LIB","12가지 색 가죽 가방과 지갑. 11시~19시 30분"],
["f_k353x1","더 숍 슬론","THE SHOP SLOANE","옷. 11~18시"],
["f_k60x1","말라이카","MALAIKA","아시아, 아프리카풍 옷과 소품. 11~19시"],
["f_k55x3","시에","xie","에스닉 옷과 가방. 10시 30분~18시"],
["f_k32x3","라카사","LACASA","여성복. 10~18시"],
["f_k65x2","圓 (일본 전통 천 옷)","圓 神戸元町店","기모노 천으로 만든 여성복. 10시~18시 30분"],
["f_k2x2","마루타야","神戸・元町 丸太や","기모노와 일본풍 소품. 10시 30분~18시 30분"],
["f_k67x2","쿨뢰르 바리에","COULEUR VARIE","색이 다양하고 물로 빨 수 있는 신발. 10시 30분~19시"],
["f_k423x1","고베 오아시스","神戸オアシス","발볼 넓은 편한 여자 신발. 10~18시"],
["f_k416x3","알라만다","Allamanda","여자 가방, 지갑, 캐리어. 11~20시"],
["f_k30x3","오우에 가방점","大上鞄店","1892년에 문 연 가죽 가방집. 11~18시"],
["f_k47x2","ABC마트","ABC-MART","운동화와 구두. 11~20시"],
["f_k13x4","스텝 스포츠","ステップスポーツ","러닝화와 운동화. 10시 30분~19시 30분"]],""],["1번가 소품, 먹거리","화장품, 100엔, 수입 과자, 선물",[["f_k422x1","아에나","アエナ","화장품, 과자를 싸게 파는 할인점. 11~21시"],
["f_k392x1","다이소","DAISO","100엔 가게. 9시 30분~21시"],
["f_k25x1","마쓰모토 키요시","マツモトキヨシ","드러그스토어. 9시 30분~22시"],
["f_k366x1","칼디 커피 팜","KALDI","세계 과자, 커피, 식재료. 10~21시"],
["f_k429x1","코스트고","COSTGO","코스트코 상품을 낱개로 파는 곳. 10~21시"],
["f_k172x2","마르셰 드 웨스트","マルシェ・ド・ウエスト","장미 무늬 소품, 레이스, 러그. 10~19시"],
["f_k81x2","마스콧","天然石ショップ ますこっと","천연석 팔찌. 11~19시"],
["f_k72x2","문구 사와타니","文具サワタニ","1876년에 문 연 문구점. 선물 코너도 있어요. 10~19시"],
["f_k438x1","가챠가챠노 오리","ガチャガチャの織","캡슐 뽑기. 9~21시"],
["f_k296x2","오일 앤 비네거","OIL & VINEGAR","맛보고 고르는 올리브유와 식초. 11~19시"],
["f_k311x2","스기 양봉원","杉養蜂園","꿀 전문점. 유자꿀이 대표예요. 10시~18시 30분"],
["f_k52x2","하나미야","花見屋","구운 쌀과자. 10~18시"],
["f_k71x2","과일 가게 산와","フルーツショップ サンワ","생과일 주스와 군밤. 11~20시"]],""],["1번가 카페, 식당","커피, 케이크, 우동, 고베규",[["f_k26x1","유하임 본점","ユーハイム本店","바움쿠헨과 케이크, 찻집. 11~19시"],
["f_k48x1","니시무라 커피","神戸にしむら珈琲店","고베 오래된 커피집. 9~22시"],
["f_k74x2","모토마치 산토스","萩原珈琲店 元町サントス","옛날식 핫케이크 찻집. 8~19시"],
["f_k11x4","찻집 아지사이","喫茶あじさい","2층. 홍차 15가지와 애프터눈 티. 10시~18시 30분"],
["f_k433x1","토호 커피","toho coffee shop","커피. 9~19시"],
["f_k419x1","미쉐","MIXUE","버블티와 과일차. 11~20시"],
["f_k431x1","윌차","WILLchá","차 음료. 11~21시"],
["f_k406x2","오니마루","おにまる","주먹밥. 10~20시"],
["f_k20x2","교야 우동","手打ちうどん 京屋","손으로 친 우동, 소바, 덮밥. 11~19시"],
["f_k313x3","히로히로","和食・うどん ひろひろ","우동과 일본식 정식. 11~15시, 17~21시"],
["f_k17x4","고에몬","洋麺屋五右衛門","젓가락으로 먹는 일본식 파스타. 11~21시"],
["f_k18x2","고베 비프 레드원","KOBE BEEF RED ONE","2층. 고베규 스테이크. 11~22시"],
["f_k41x1","이토 그릴","伊藤グリル","2층. 오래된 양식집. 11시 30분~15시, 17시 30분~21시"],
["f_k418x3","양궈푸 마라탕","楊國福マーラータン","재료를 골라 담는 마라탕. 11시~21시 30분"]],"하나마루 우동, 코메다 커피, 카페 드 크리에, 배스킨라빈스, 톈톈 마라탕"],["3초메 옷, 소품","빈티지, 할인 옷집, 우산, 칼",[["f_k386x1","빅 타임","BIG TIME","미국, 유럽 빈티지. 11~21시"],
["f_k328x1","럭 두","LUCK DO","브랜드 할인 옷. 10~20시"],
["f_k108x1","베이직","BASIC","많이 깎아 파는 옷과 소품. 10시 45분~19시 5분"],
["f_k100x2","앗토 빗쿠리","あっとびっくり","할인 옷집. 10~20시"],
["f_k90x1","부티크 로사","ブティック ロッサ","레이스와 자수가 있는 우아한 옷. 10~19시"],
["f_k105x1","부티크 샹","ブティック シャン","소재 좋은 단순한 여성복. 10시 30분~18시 30분"],
["f_k93x3","고베 자쿠자쿠","KOBE ZAC-ZAC","저렴한 여러 가지 옷. 새해에 쉴 수 있어요. 10시 30분~18시"],
["f_k119x4","나라야마","奈良山","1926년에 문 연 남녀 옷 편집숍. 10시 30분~19시"],
["f_k101x2","아담","Men's apparel ADAM","지하. 유럽 남자 옷. 11~19시"],
["f_k322x1","디 켈리","D.KELLY","부담 적은 가방. 10~19시"],
["f_k129x1","푸아송 드 파리","poisson de paris","프랑스 가방과 신발. 10시 30분~18시 30분"],
["f_k349x1","라쿠친","楽CHIN","편한 가죽 여자 신발. 11~18시"],
["f_k128x2","리갈 슈즈","REGAL SHOES","남녀 구두. 10~19시"],
["f_k348x1","코지 야마니시","KOJI YAMANISHI","작가가 만든 모자. 10~19시"],
["f_k92x3","오카다 우산","オカダ洋傘店","손잡이가 예쁜 우산과 양산. 10시 20분~18시 30분"],
["f_k398x3","알파 플러스","ALPHA Plus","천연석과 액세서리. 11~19시"],
["f_k295x2","누쿠모리안","ぬくもり庵","옻칠 그릇과 도자기. 10시 30분~18시"],
["f_k121x2","칼 전문점","切味乃家","부엌칼과 가위. 11시~18시 30분"],
["f_k436x1","캡슐 팝","CAPSULEPOP","캡슐 뽑기. 9~21시"],
["f_k125x1","코코카라 파인","ココカラファイン","드러그스토어. 9시 30분~22시"]],"캔두 100엔 가게"],["3초메 선물, 먹거리","고후레, 킨쓰바, 일본차",[["f_k120x2","고베 후게쓰도 본점","神戸風月堂","얇은 과자 고후레. 찻집도 있어요. 10~18시"],
["f_k118x3","혼타카사고야","本高砂屋","바로 굽는 팥 과자 킨쓰바. 10~19시"],
["f_k134x2","후타쓰자야","二つ茶屋","화과자와 찻집. 10~18시"],
["f_k106x2","호코도","放香堂","일본차와 말차 가게. 10~19시"],
["f_k133x3","오미노야카타","近江の館","잡곡과 쌀 가공품. 10~19시"],
["f_k318x2","효고 특산품 가게","今八商店","효고에서 만든 먹거리. 10~19시"],
["f_k104x1","과자 백화점 요시야","お菓子のデパートよしや","과자와 음료를 싸게 파는 곳. 9시 30분~20시 50분"],
["f_k340x1","서울마트","ソウルマート","한국 식품. 11~21시"],
["f_k412x1","시노모토 군고구마","神戸芋屋 志のもと","군고구마 대회에서 세 번 1등. 11~20시"],
["f_k435x1","아름 베이글","AREUM BAGEL","베이글. 다 팔리면 닫아요. 11~19시"]],""],["3초메 카페, 식당","치즈케이크, 회전초밥, 술집",[["f_k88x1","칸논야","観音屋","따뜻한 덴마크 치즈케이크. 11~22시"],
["f_k107x1","호코도 커피","放香堂加琲","메이지 시대 차 가게에서 이어진 커피집. 8시 30분~17시 30분"],
["f_k408x4","골든 컵","ゴールデンカップ神戸","옛날 느낌 찻집. 햄버거도 있어요. 8~19시"],
["f_k430x1","회전초밥 리키마루","回転寿司力丸","회전초밥. 11~21시"],
["f_k362x1","교텐","立ち酒場 魚天","서서 마시는 해산물 술집. 13~22시"],
["f_k303x1","야키토리 히나타","焼鳥のヒナタ","저렴한 닭꼬치 술집. 11시 30분~23시"],
["f_k336x1","토리소바 자긴","鶏soba座銀","진한 닭 국물 라멘. 11시 30분~14시 30분, 18~22시"],
["f_k410x1","하이난","香港海鮮料理 海南","홍콩 해산물 요리. 11~15시, 17~21시"],
["f_k421x1","다마고 다이닝","卵と玉子","달걀 요리. 11~21시"],
["f_k112x1","고기 에사카","肉のエサカ","고기 요리. 일요일 낮은 11~15시, 저녁은 17시부터"],
["f_k102x1","이브 카페","Eve Cafe","물만두와 카페"]],"코티 커피"],["4초메","컨버스, 가방, 인형, 빙수",[["f_k351x2","봉봉","bonbon","여성복과 소품 편집숍. 11~19시"],
["f_k169x3","루이즈","Luise","여자 구두. 11~19시"],
["f_k152x4","리베럴","LIBERAL","직접 만들어 싸게 파는 가방. 10~19시"],
["f_k388x1","가키모토 상점","柿本商店","컨버스 전문 신발 가게. 11~18시"],
["f_k149x2","마이 리빙","マイリビング","흰색, 분홍 장미풍 소품. 10시 30분~18시"],
["f_k415x2","타임 로망","タイムロマン","테디베어와 옛날 그림엽서. 10시~18시 30분"],
["f_k420x4","코토토","kototo","2층. 작가들이 만든 액세서리와 소품. 11~17시"],
["f_k159x2","방 메르","Vent Mer","아이 옷과 여성복. 10시 30분~18시 30분"],
["f_k371x2","후와리히메","ふわりひめ","천연 얼음 빙수와 팬케이크. 11시 30분~21시"],
["f_k401x2","버거 스탠드","バーガースタンド（仮）","와규 함박 버거. 11~18시"],
["f_k162x1","모토마치 영화관","元町映画館","작은 영화관"],
["f_k146x2","지포 랜드","zippo-LAND G.","지포 라이터 전문점. 11시~18시 30분"],
["f_k144x1","미츠","100円ショップ ミーツ","100엔 가게. 9~22시"]],""],["5초메","카스텔라, 커피, 양식, 버거",[["f_k434x2","이노우에 세이코엔","井上誠耕園","쇼도시마 올리브유, 화장품, 아이스크림. 10시~18시 30분"],
["f_k219x1","나가사키야","元町長崎屋本店","카스텔라. 10~18시"],
["f_k200x3","아즈마야","手焼きあられ 吾妻屋","숯불에 구운 쌀과자. 10시 45분~19시"],
["f_k217x1","원조 부타만 로쇼키","元祖 豚饅頭 老祥紀","고기만두. 난킨마치 老祥記와 한자가 다른 집이에요. 10~18시"],
["f_k212x2","고베 쿠로다이","神戸クロ鯛BIO","크루아상 붕어빵. 10시~18시 30분"],
["f_k405x2","버터 크레페 랩","BUTTER CREPE LAB.","바삭한 버터 크레페. 12~18시"],
["f_k375x2","빵노 오우치","ぱんのおうち","속을 채운 핫도그빵과 갓 구운 빵. 10~18시"],
["f_k308x2","커피 로스트 원즈","コーヒーロースト ワンズ","주문하면 바로 볶아 주는 원두. 11~19시"],
["f_k188x2","하타 커피","はた珈琲店","직접 볶는 커피. 잔이 약 200개예요. 9~19시"],
["f_k377x3","알눈","ALNUN","애프터눈 티와 생파스타. 11시 30분~17시, 18~21시"],
["f_k209x2","그릴 스타십","グリル スターシップ","비프 스튜와 오믈렛. 11시~14시 30분, 17~19시"],
["f_k339x2","고베 스테이크 메리칸","神戸ステーキ メリカン","고베규 스테이크. 11~15시, 17~20시"],
["f_k383x4","브리스크 스탠드","BRISK STAND","소고기 100% 버거. 10시 30분~16시"],
["f_k325x2","미쓰하","みつは","아카시야키, 꼬치튀김, 주먹밥. 11~19시"],
["f_k187x1","쓰루텐","そば処つるてん西店","흰 소바에 고명을 얹어 먹어요. 새해에 쉴 수 있어요. 일요일 11~16시"],
["f_k227x1","산야","さぬきうどん 讃也","사누키 우동. 11~14시"],
["f_k215x2","코우키야","スープカレー こうき屋","2층. 홋카이도식 수프 카레"],
["f_k180x2","칠드런 윌","CHILDREN WILL","인형, 캐릭터, 일본풍 소품. 12~19시"],
["f_k193x4","루미나리아 고베","ルミナリア神戸","유럽 조명과 장식 소품. 11~19시"],
["f_k289x1","나카요시 라이브러리","なかよしライブラリー","나무 장난감. 10~19시"],
["f_k214x1","카소엔","香草苑","손으로 그린 옷과 가방. 11시~17시 30분"],
["f_k223x2","호코도 분점","放香堂分店","일본차와 홍차. 9시 30분~18시 30분"],
["f_k347x2","메이쇼 통상","銘昇通商","중국, 대만 과자와 라면. 11~20시"]],""],["6초메","그릇, 가죽, 옛날 과자",[["f_k252x1","도자기 사노야","陶舗サノヤ本店","일본 그릇이 많은 가게. 10시 30분~19시"],
["f_k281x4","사노야 남쪽 가게","陶舗サノヤ本店南店","그릇과 유리잔. 10시 30분~19시"],
["f_k251x2","스튜디오 키이치","STUDIO KIICHI","고베에서 만든 가죽 지갑과 소품. 11~19시"],
["f_k259x3","고베 마리","靴のコウベ マリ","편한 독일 신발. 10~18시"],
["f_k273x1","가메이도 총본점","亀井堂総本店","1873년부터 구운 기와 모양 전병. 10~19시"],
["f_k334x4","리키겐도","力源堂","마른 관자, 차, 술 같은 선물. 10~19시"],
["f_k277x2","노라리 쿠라리","COFFEE Norari&Kurari","토기 냄비로 내린 커피와 케이크. 일요일 11~18시"],
["f_k282x1","찻집 알파","純喫茶アルファ","옛날 찻집. 7~18시"],
["f_k402x2","알 마르코","R.Marco","이탈리아 코스. 예약한 사람만 들어가요"],
["f_k285x1","코코카라 파인 니시모토마치점","ココカラファイン西元町店","드러그스토어. 9시 30분~21시"]],"모토마치 지카라모치 우동집은 1/3까지 쉬어요"]]}};
FL.bal={n:'고베 BAL',sub:'1/3 일요일은 11~20시예요. 옷집은 거의 별관에 있어요.',src:['https://www.bal-bldg.com/kobe/floor/','고베 BAL 공식 층 안내'],f:[['별관','옷, 가방',[],'포터(가방), 불리(향수와 카페), 론허먼 카페'],['본관 지하 1층','빈티지, 카페',[],'스타벅스'],['본관 1층','향수, 액세서리',[],'르 라보, 딥티크, 바이레도, 산타 마리아 노벨라, 메종 마르지엘라 향수, 바움, 닐스야드, 스와로브스키'],['본관 2층','홍차, 핸드크림',[],'마리아주 프레르 홍차, 이솝, 몰튼 브라운'],['본관 3층','그릇, 소품',[],'투데이즈 스페셜, 마두, 아스레티아 화장품'],['본관 4층','무인양품',[],'무인양품'],['본관 5층','무인양품',[],'무인양품'],['본관 6층','무인양품',[],'무인양품과 무인양품 카페'],['본관 지하 2층','요리 교실',[],'ABC 쿠킹 스튜디오']]};
let FLB=null,FLI=null;const flT=i=>FL[i]?FL[i].f.map(f=>[f[1],f[3],...f[2].map(x=>x.slice(1,4).join('|'))].join('|')).join('|'):'';
function floors(id,y){const d=FL[id],s=$('#sheet');sel=id;FLI=id;FLB=null;s.innerHTML=`<button class="close" data-close aria-label="닫기">✕</button><div class="sh" id="fll"><h2 style="margin:0 60px 8px 0">${d.n} ${d.u||'층'}별 매장</h2><p class="sub">${d.sub}</p><div class="skx" style="margin:12px 0 4px">${d.f.map((f,i)=>`<button class="chip" data-fj="${i}">${f[0]}</button>`).join('')}</div>${d.f.map((f,i)=>`<section id="fl${i}"><h3 class="flh">${f[0]}<small>${f[1]}</small></h3>${FT[id+':'+f[0]]?`<p class="frt"><b>후기로 고르면</b> ${FT[id+':'+f[0]]}</p>`:''}${f[2].length||szX(id,i).length?`<div class="flg">${szTl(id,f,i)}</div>`:''}${f[3]?`<p class="flo">${f[2].length||szX(id,i).length?'<b>그 밖에</b> ':''}${esc(f[3])}</p>`:''}</section>`).join('')}<p class="sub" style="margin-top:18px">매장 목록은 <a href="${d.src[0]}" target="_blank" rel="noopener">${d.src[1]}</a>에서 봤어요. ${/mint|umie|mosaic|moto|bal/.test(id)?'사진도 공식 사이트 것이에요.':'사진은 구글 지도와 브랜드 공식 사이트 것이에요. 매장이 많아서 아는 이름 위주로 골랐어요.'+(/daimaru|gallery/.test(id)?' 지하 1층 음식 사진은 백화점과 가게 공식 사이트에서, 값은 공식 사이트와 여행 잡지에서 봤어요.':'')} 지금 걸린 옷은 사진과 달라요.</p></div>`;if(!s.open)s.showModal();s.scrollTop=y||0}
// 건물 안 가게를 구글 지도에서 이름으로 찾기. 빈 값은 잠깐 여는 행사 매대라 건물만 연다
const GQ={"f_u258b":"Strawberry Fetish","f_u173b":"MACCHA HOUSE 抹茶館","f_u114b":"三田屋","f_u181b":"天神ホルモン","f_u126b":"六甲牧場カフェ","f_u256b":"楽韓堂","f_dbuta":"551蓬莱","f_dzakuro":"元町ケーキ","f_dkrone":"ケーニヒスクローネ","f_dkuma":"ケーニヒスクローネ","f_dtruf":"ル・パン神戸北野","f_dkatsu":"ル・パン神戸北野","f_dcanele":"ポール・ボキューズ ベーカリー","f_dapple":"ポール・ボキューズ ベーカリー","f_dnata":"PAUL","f_dberry":"アフタヌーンティー・ベイカリー","f_dcorn":"ドンク","f_dhitsuji":"ユーハイム","f_dfreund":"フロインドリーブ","f_dgaufre":"神戸風月堂","f_dnuts":"ナッツラボ","f_dgeppei":"淡路屋","f_debi":"桂新堂","f_danmaki":"","f_dwarabi":"","f_dimopai":"","f_dsaba":"","f_dhiro":"","f_dkarubi":"","f_ddango":"","f_dbara":"","f_hozumi":"マサヒコ オズミ パリ","f_homelet":"ショコラリパブリック","f_hwaffle":"ワッフル・ケーキの店 エール・エル","f_hshu":"アンテノール","f_hpiro":"ピロシキ屋","f_hinari":"豆狸","f_hrf1":"RF1","f_hichigo":"","f_hmont":"","f_hdora":"","f_hgyutan":"","f_hgyoza":"","f_hcaramel":"","f_hdanish":"","f_hamand":"ケーニヒスクローネ","f_hport":"ショコラリパブリック","f_hpudding":"モロゾフ","f_hbaton":"バトンドール","f_hlatch":"モンロワール","f_hzabu":"マサヒコ オズミ パリ","f_hfrank":"ユーハイム","f_hturn":"ハッピーターンズ"};
const gmIn=(g,n)=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent((n.split(' / ')[0]+' '+P[g].j).trim());
const FR={"u114":[0,0,"","",[["흑우 안심 코스","제일 비싼 고기가 아니어도 충분히 맛있대요","2026.12"],["점심 코스","등심이나 안심을 골라요. 저녁보다 이득이고 예약은 꼭 하래요","2026.9"],["햄 전채","스테이크 전에 나오는 햄도 맛있대요","2026.9"],["분위기","피아노를 직접 연주해 줘요. 조용하고 직원도 친절하대요","2026.11"]],"후기에 적힌 값은 1명에 5,000~15,000엔이에요"],"u181":[0,0,"","",[["돼지고기와 곱창 세트","달콤짭짤한 소스라 밥이 잘 넘어간대요. 밥은 공짜로 더 줘요","2026.12"],["곱창 모둠 작은 것","878엔이었어요. 생각보다 작아서 중간 크기가 낫대요","2026.11"]],"후기에 적힌 값은 1명에 1,000~3,000엔이에요"],"u173":[0,0,"","",[["말차 섞은 소프트크림","녹차 향이 진하고 부드럽대요","2026.9"],["말차 티라미수와 라테 세트","말차를 한 잔씩 저어서 만들어 줘요. 1,240엔에 세금이 붙어요","2026.11"],["말차 크레페","소프트크림, 라테와 같이 시킨 사람이 있어요","2026.12"]]],"u4":[3.88,120,"Rb4jPXcdPp2","",[["슈크림","크림이 가득해요. 가끔 적게 넣어 줄 때가 있대요","2026.8~10"]]],"u5":[3.99,101,"Ku3CReyLDYg","",[["타코야키","겉을 기름에 구워 바삭하고 속은 뜨거워요. 오사카식과는 달라요","2026.10"],["치즈 달걀 타코야키","이것도 맛있대요","2026.9"]]],"u6":[4.16,92,"ZX-Zcm1r1CM","",[["믹스주스","조금 진한 맛이래요","2026.7"],["오렌지, 배 주스","과일을 그대로 마시는 맛이래요","2026.10"]]],"u7":[4.14,84,"_T_VgaF5gRw","",[["초코 음료","초코 맛이 진하고 양도 많대요","2026.1~3"]]],"u11":[4.08,150,"QYP46qF5gRw","",[["와플 샌드","600엔이었어요. 먼저 시키고 자리를 잡아요","2026.12"],["밤 파르페","안에 든 게 많아서 끝까지 안 질린대요","2026.11"],["와플과 푸딩 세트","본점이 더 낫다는 사람도 있어요","2026.12"]]],"u55":[4.13,267,"mxUsJildtcA","",[["아이스크림","줄이 있어도 빨리 줄어요. 자리를 먼저 잡으래요","2026.9"]]],"u57":[4.04,210,"vkaNEqF5gRw","",[["라멘과 볶음밥","전골 국물처럼 채소 맛이 나는 국물이래요. 반 볶음밥까지 1,050엔쯤이었어요","2026.11~12"]]],"u58":[3.98,75,"tAfm-SldtcA","",[["게살 크림 고로케 오므라이스","안에 케첩밥이 아니라 버터밥이 들었대요","2026.12"]]],"u59":[3.76,110,"GtkTBqF5gRw","",[["달걀 덮은 볶음밥과 교자","달걀이 아주 폭신하대요. 1,160엔이었어요","2026.11"],["볶음밥","600엔이었어요","2026.12"]]],"u60":[4.07,158,"6v_rAaF5gRw","",[["봇카케 소바메시","소 힘줄 조림을 넣고 면과 밥을 같이 볶은 고베 음식이에요. 몇 번을 먹어도 맛있대요","2026.12"],["소 곱창 야키소바","빨리 나와서 좋았대요","2026.12"]]],"u61":[4.02,156,"twaRRaF5gRw","",[["가마솥 우동","빠르고 맛있대요","2026.11"],["줄","점심과 주말엔 줄이 길어요. 문 열자마자 가는 게 좋대요","2026.11"]]],"u71":[4.2,153,"AbjNJeh3M1-","",[["항아리 우유 푸딩","우유 맛이 진하대요. 음료 세트 1,250엔이었어요","2026.11"],["케이크 세트","밤과 서양배 타르트와 카페오레. 1,400엔이었어요","2026.11"],["아침 샌드위치","베이컨, 달걀, 오이가 잘 어울린대요","2026.12"]]],"u75":[4.04,11,"r7FCRNx_G7w","",[["호두 버터케이크","낮엔 찻집이에요. 호두가 많이 들었는데 조금 단단하대요","2026.1~5"],["분위기","해 지기 전 항구 분위기가 최고래요","2026.10"]]],"u76":[3.95,103,"X4VOntx_G7w","",[["덴마크 치즈케이크","달콤한 빵 위에 따뜻하게 녹은 치즈가 올라가요. 커피 세트 903엔이었어요","2026.12"],["커피","많이 안 시어서 마시기 편하대요","2026.12"]]],"u77":[3.98,128,"XT7dXc-zP9c","",[["마늘 토마토 스파게티","이 집 대표 메뉴. 늘 먹던 맛이래요","2026.11~12"],["줄","토요일에 45분쯤 기다렸대요","2026.12"]]],"u78":[3.65,8,"trtS05legtY","",[["햄버거","고기 맛이 나고 소스가 많대요. 낮 2시에 5분 기다렸대요","2026.12"]],"후기가 8건뿐이라 별점은 참고만 하세요"],"u80":[4.11,91,"H1MjLtx_G7w","",[["데미글라스 오므라이스","버터밥과 데미글라스 소스가 맛있대요. 값도 좋다는 평이 많아요. 중간 크기 1,140엔이었어요","2026.11~12"],["크기","중간 크기도 양이 아주 많아요. 작은 것도 있어요","2026.11~12"],["줄","11시 30분에 2팀이 기다렸대요","2026.12"]]],"u81":[3.91,58,"6eEJK7x_G7w","",[["돼지고기 오코노미야키","1,298엔이었어요. 소스가 진하다는 사람도 있어요","2026.8"],["모둠 철판","작은 오코노미야키, 야키소바, 돈페이야키가 같이 나와요. 1,680엔이었어요","2026.8"],["타코야키","다 떨어졌던 적이 있대요","2026.8"]]],"u86":[4.01,82,"IZVJkuHz4rg","",[["접시 소바","메밀만 써서 목 넘김이 좋대요. 양념이 여러 가지라 안 질린대요","2026.9~10"],["소바 3접시와 작은 덮밥 세트","1,780엔쯤이었대요","2026.10"],["가쓰동 세트","양이 아주 많대요","2026.12"],["줄","10분쯤 섰고, 문 열자마자 자리가 찼대요","2026.8~10"]]],"u90":[3.69,38,"AV_mjmOzdUA","",[["효고 지역 음식","고베 말고 효고 여러 지역 음식을 조금씩 먹을 수 있대요","2026.10"],["히메지 오뎅, 닭 정식","문 닫기 전에 가 보려고 들른 사람이 시켰어요","2026.11"],["함박 정식","너무 물러서 고기 씹는 맛이 없었대요","2026.10"]]],"u92":[4.08,56,"G0qzM6PaiPs","",[["기본 러스크","바삭하고 많이 안 달아서 계속 먹게 된대요","2026.1"],["여러 맛 골라 담기","낱개로도 팔아서 여러 맛을 사기 좋대요","2023.12"]]],"u93":[3.88,47,"Az6e_dx_G7w","",[["등심, 안심 돈카츠 정식","느끼하지 않고 양이 많대요","2026.7~9"],["더 먹기","밥, 된장국, 양배추, 절임을 공짜로 더 줘요","2026.7~10"],["줄","점심때는 붐빈대요","2026.8"]]],"u95":[3.58,9,"NmaKovRILPA","",[["함박 커틀릿","육즙이 넘친다고 해서 이걸 먹으러 가는 사람이 많아요","2026.4~12"],["스테이크, 호박 수프","둘 다 아주 맛있었대요","2025.11"],["품절","함박이 다 팔려서 못 먹은 사람이 있어요","2026.3"]],"후기가 9건뿐이라 별점은 참고만 하세요"],"u96":[4,75,"FizcumOzdUA","",[["피스타치오, 우유","둘 다 진하고 피스타치오 향이 좋대요","2026.6"],["딸기우유, 망고","과일 맛이 진하대요","2026.12"],["계산","카드가 안 됐던 것 같다는 후기가 있어요","2026.2"]]],"u98":[4.14,138,"Y5kTItx_G7w","",[["항아리 푸딩","제일 유명해요. 맛있다는 평이 많아요","2026.7"],["생초코 소프트크림","초코 맛이 진하고 부드러워요. 너무 달지 않대요. 693엔이었어요","2026.5~9"]]],"u99":[3.88,75,"j-y_L7x_G7w","",[["꿀 치즈 프렌치토스트","인기 메뉴래요. 가볍게 먹기 좋대요","2026.12"],["둘이 먹는 저녁 코스","야경을 보면서 먹어요","2026.12"],["줄","비 오는 날 밤에 20분 기다렸대요","2026.12"]]],"u102":[4.01,290,"PAdQ6tx_G7w","",[["카레 함박, 감자샐러드 함박","늘 먹던 그 맛이라 실패가 없대요","2026.11~12"],["자리","창가는 야경이 보이는데 값은 싸서 좋대요","2026.11~12"],["줄","30팀이 있었는데 15분쯤에 들어갔대요","2026.12"]]],"u103":[3.51,28,"p5lrf0OzdUA","",[["점심 세트와 맥주","점심 세트가 싸고 배를 보며 마시기 좋대요","2026.6"],["고베규 점심","5,000엔이 넘는데 양이 아쉬웠대요","2026.4"],["아쉬운 평","경치는 최고인데 고기는 값에 비해 아쉽다는 사람이 여럿이에요","2025~2026"]]],"u104":[3.45,6,"Cs-VwKMc7N6","",[["소프트크림 올린 소다","소프트크림 6가지와 소다 6가지 중에 골라요. 850엔이었어요","2026.3"],["자리","바다 바로 앞이에요. 주말엔 자리가 차고 평일은 한가하대요","2025.3"]],"후기가 6건뿐이라 별점은 참고만 하세요"],"u105":[3.79,50,"FgnXZ7x_G7w","",[["고베규 함박","달콤한 데미글라스 소스가 잘 어울린대요","2026.11"],["새우 커틀릿","튀김은 바삭하고 새우는 탱글하대요. 1,780엔이었어요","2026.12"],["아쉬운 평","일요일에 먹고 싶던 메뉴가 다 떨어졌대요","2026.11"],["자리","바다는 안 보여요","2026.11"]]],"u106":[3.8,107,"_h786mOzdUA","",[["초밥, 피자, 파스타 뷔페","종류는 많지만 맛은 값만큼이래요. 맛있는 것과 아닌 것이 섞였대요","2026.9~11"],["자리","바다 쪽 전망이 제일 좋은 자리래요","2026.11"],["줄","둘셋이면 문 열 때 예약 없이도 들어갔대요","2026.11"]]],"u108":[3.84,93,"9PmwJtx_G7w","",[["점심 무한 리필","2,000엔쯤. 음료는 따로 내요","2026.5"],["아쉬운 평","재료가 작고 얇대요. 맛보다 튀기는 재미로 가는 곳이래요","2026.5~9"]]],"u110":[4.19,94,"EVevg7x_G7w","",[["이세 새우 회와 코스","새우가 크고 만족스럽대요. 기념일에 많이 가요","2026.10~12"],["이세 새우 샐러드","점심 코스에 나오는데 양도 많고 아주 맛있대요","2026.10"],["아쉬운 평","예전보다 채소와 새우가 줄었다는 사람도 있어요","2026.11"]]],"u111":[3.97,32,"51vTGxBygc2","",[["항아리 푸딩과 치즈케이크 세트","먹으면 행복해지는 맛이래요","2026.9"],["소 볼살 레드와인 파스타","샐러드와 수프가 같이 나와요","2026.4"],["자리","바다 쪽 창가가 있어요. 평일 밤엔 전세 낸 것처럼 한가했대요","2026.7~11"]]],"u112":[4.02,94,"Z8lz0WOzdUA","",[["닭튀김","이 집은 닭튀김이래요. 거의 모든 후기가 칭찬해요","2026.11~12"],["나폴리탄","이게 제일 맛있었다는 사람도 있어요","2026.12"],["생맥주","낮에 마시기 좋대요. 창가는 경치도 좋아요","2026.12"]]],"u116":[4.33,160,"TlT60Nx_G7w","",[["리소토","이날 먹은 것 중 제일 맛있었대요","2026.12"],["라자냐","두 번째 간 사람이 제일 좋아한대요","2026.12"],["네 가지 치즈 피자, 볼로네제","아주 맛있고 직원도 친절하대요","2026.12"]]],"u121":[4.12,152,"mfCTroTQmuo","",[["딸기 밀푀유 크레페","바삭한 파이와 새콤한 딸기가 잘 맞는대요","2026.9"],["새우 아보카도 크레페","안 단 크레페도 있어요","2026.10"]]],"u127":[3.69,27,"RinGVWOzdUA","",[["고베규 섞은 함박","육즙이 많아서 소스 없이도 맛있대요. 1,100엔이었어요","2026.11~12"],["함박과 큰 새우튀김","새우튀김이 아주 크대요. 1,650엔이었어요","2026.11~12"],["고베규 섞은 멘치카츠 정식","점심 메뉴는 15시 30분까지래요. 1,430엔이었어요","2026.8"]]],"u130":[4.11,370,"ueXP3bZ_doM","",[["버터밀크 팬케이크","메뉴가 많아도 늘 팬케이크를 고른대요","2026.12"],["로코모코","함박이 씹는 맛이 있고 아주 맛있대요","2026.11"],["딸기 크림 팬케이크","1,683엔이었어요. 값이 아쉽다는 쪽이에요","2026.11"],["자리","테라스에서 포트타워와 배가 보여요","2026.12"]]],"u131":[4.05,76,"wthR2uyLDYg","",[["오이스터 플레이트","생굴 4개에 굴튀김, 굴 소테가 같이 나와요. 이걸 추천하는 사람이 많아요","2026.11"],["파에야","굴만큼 맛있었대요","2026.11"],["카레","꽤 맵대요","2026.11"],["자리","창가에서 항구와 야경이 보여요","2026.11~12"]],"1월 말에 문을 닫는대요"],"u134":[3.81,80,"FvWwRbZ_doM","",[["샤부샤부, 스키야키","국물 두 가지를 골라요. 고기가 부드럽고 채소가 싱싱하대요","2026.4~11"],["제일 싼 코스","추운 날 몸 녹이러 간 사람이 골랐어요","2026.11"]]],"u136":[4.27,240,"IfMJhNrgbV6","",[["갓 튀긴 감자스틱","따뜻하고 양이 넉넉하대요","2026.9"],["갓 튀긴 감자칩","바삭하대요. 철마다 맛이 바뀌어요","2026.10"],["소프트크림","싸고 맛있어서 바다 보며 먹기 좋대요","2026.11"],["참고","안에 자리가 없어서 밖 의자에서 먹어요. 인기 메뉴는 떨어지기도 해요","2026.9~12"]]],"u138":[3.89,91,"KfsZ0v020M2","",[["얇은 우설과 우설 스튜 세트","스튜까지 부드럽고 맛있대요. 1,859엔이었어요","2026.10"],["특선 우설 정식","6조각에 3,069엔. 수량이 정해져 있어요","2026.11"],["소금 우설 정식","파소금 소스와 같이 먹어요","2026.12"],["아쉬운 평","직원이 쌀쌀맞다는 후기가 하나 있어요","2026.11"]]],"u140":[4.1,202,"szLJO7x_G7w","",[["함박 도리아","아래에 불이 있어서 끝까지 뜨거워요. 덜어 먹는 접시도 줘요","2026.11"],["딸기우유 파르페","단것을 좋아하면 꼭 먹으래요","2026.11"],["줄","30분쯤 기다렸대요. 토요일 밤 9시에도 3팀이 있었대요","2026.11~12"],["아쉬운 평","곱빼기를 시켜도 조금 모자랐대요","2026.11"]]],"u141":[4.06,164,"FomwafNp7Go","",[["과일 타르트","새콤달콤하고 타르트가 너무 딱딱하지 않대요. 920엔이었어요","2026.11"],["초코 밀크레이프","가게 인기 1위래요","2026.12"],["점심과 케이크 세트","따로 시키는 것보다 아주 이득이래요","2026.11"],["참치 버섯 크림 파스타","참치가 산더미처럼 올라가요","2026.12"]]],"u155":[4.1,67,"3lTIHJE46wI","",[["리큐브 초콜릿","작고 귀엽고 먹기 편하대요","2026.11"],["매장에만 있는 아이스크림","쓴 초코부터 밀크초코까지 5가지였대요","2024.8"]]],"u160":[3.94,32,"VBIAwJwQiBs","",[["점심 해산물 덮밥","값이 싼데 여러 생선이 올라가요. 새우와 연어가 좋았대요","2026.8"],["줄","평일 점심엔 거의 꽉 찼대요. 자리가 14개뿐이에요","2026.6~12"]]],"u172":[4.08,71,"RzeD7SlE00s","",[["짚불 가다랑어 모둠 정식","소금과 폰즈 두 가지로 먹어요. 1,639엔이었어요","2026.9"],["짚불 고등어","이게 제일 맛있었다는 사람이 있어요","2026.11"],["줄","쉬는 날 점심엔 이름을 적고 기다려요","2026.12"],["아쉬운 평","음식이 늦게 나왔대요","2026.10"]]],"u174":[4.1,117,"VPIYGm1r1CM","",[["어른 어린이 세트","여러 가지가 나오고 아주 만족스럽대요","2026.12"],["레몬 케이크","촉촉하고 아주 맛있대요","2026.12"],["당근 케이크","오후엔 다 팔렸대요","2026.12"],["줄","11시쯤엔 한가하고 점심때부터 붐빈대요","2026.12"]]],"u175":[4.16,235,"iCbSlgeYXMI","",[["닭고기 완자 꼬치","겉은 바삭, 속은 폭신하고 달콤한 소스가 잘 맞는대요","2026.12"],["간","살살 녹는대요","2026.12"],["점심 정식","꼬치나 닭튀김을 고르고 반찬은 마음껏 먹어요","2026.12"],["수제 맥주","종류가 여럿이라 가볍게 마시기 좋대요","2026.12"]]],"u176":[3.78,59,"-0ALi7CVqqc","",[["햄버거","시키면 그때 구워요. 고기 맛이 진하고 감자튀김이 많대요","2026.12"],["소고기, 닭고기 점심","점심엔 팝오버 빵이나 밥을 공짜로 더 줬대요","2026.12"]]],"u177":[3.97,67,"6usPode9SFE","",[["생새우, 방어","겨울 메뉴로 나온 생새우와 방어가 맛있었대요","2026.12"],["게 계란찜","계란찜을 칭찬한 사람이 둘이에요","2026.10~11"],["분위기","보통 회전초밥집보다 조금 고급스럽대요","2026.11"],["줄","점심 조금 지나서는 잠깐 기다리고 들어갔대요","2026.10"]],"1월 말에 문을 닫는대요"],"u185":[4.07,118,"i7A5YT1aMn-","",[["볼로네제","면이 쫄깃하대요","2026.12"],["음료","음료를 여러 가지 마음껏 마실 수 있었대요","2026.11"],["두유 푸딩","아주 맛있는데 팥이 조금뿐이래요","2026.11"]]],"u187":[3.93,43,"wgXlQnhxYI-","",[["크레페, 소프트크림","평이 갈려요. 초코 소프트크림은 진하대요","2026.1~11"]]],"u194":[3.99,66,"2IveO389Rpw","",[["흑당 밀크티","타피오카가 따뜻해서 미지근했다는 사람이 있어요","2026.3"],["백도 우롱","맛있어서 또 마시고 싶대요","2026.5"],["루러우판","곱빼기가 1,100엔 아래라 싸대요","2025.12"]]],"u229":[3.26,7,"JZKquTnvXP-","",[["달걀 카레","묽은 카레고 맛은 보통이래요","2026.9"],["줄","30분 기다렸다는 사람이 있어요","2026.9"]],"후기가 7건뿐이라 별점은 참고만 하세요"],"u230":[3.55,43,"y0Zk2irmKwc","",[["고베 라멘","간장 맛에 곧은 면. 생각보다 맛있었대요","2026.8"],["아쉬운 평","국물이 적고 조금 식었대요","2026.11"]]],"u231":[3.68,53,"q_91_CrmKwc","",[["고기 덮밥, 스테이크 정식","지하라서 다른 푸드코트보다 한가한 편이래요","2026.8~10"],["아쉬운 평","아주 나쁘게 쓴 후기도 있어요","2026.5"]]],"u232":[4,57,"YPCiKcKvh3-","",[["된장 소스 군만두","처음 먹어 봤는데 맛있었대요","2026.11"],["시소 만두","이게 맛있었다는 사람이 있어요","2026.12"],["줄","이름을 적고 기다려요. 일요일 저녁엔 안이 꽉 차서 밖에 앉았대요","2026.11~12"]]],"u233":[4.08,66,"YCD32uVN_hI","",[["돌솥비빔밥","뜨겁고 맛있대요. 국도 같이 나와요","2026.12"],["불고기 돌솥, 찌개 세트","음식이 빨리 나온대요","2026.12"],["맵기","메뉴에 매운 정도가 쓰여 있어요","2026.10"]]],"u235":[3.94,38,"KYawt9GUHCk","",[["연어 피클 오픈샌드","1,540엔이었어요. 살짝 새콤한 호밀빵이래요","2026.12"],["분위기","세련돼서 쇼핑하다 쉬기 좋대요","2026.11"]]],"u236":[3.94,19,"kAnRWAdBm-s","",[["고양이 초코 쿠키, 피낭시에","포장이 귀여워서 선물로 좋대요. 값은 조금 있어요","2023~2024"]]],"u237":[3.91,96,"wnmxRm1r1CM","",[["소 힘줄 카레","몇 번째 가는 단골이 골랐어요","2026.11"],["달걀 커틀릿 카레","작은 크기도 있어서 딱 좋았대요","2026.9"]]],"u239":[3.37,10,"3XudvdAQ-OQ","",[["1인분","1인분도 아주 커서 둘이 먹기 충분하대요","2026.6"],["두바이 초코","올리면 금방 1,700엔쯤 된대요","2026.7"]],"후기가 10건뿐이라 별점은 참고만 하세요"],"u245":[3.9,70,"cdJVvEDoVJQ","",[["몽블랑 토스트","두꺼운 토스트에 밤 크림과 생크림이 듬뿍 올라가요","2026.11"],["옛날 푸딩","자연스럽게 달대요. 540엔이었어요","2026.8"],["어른 어린이 세트","양이 꽤 많고 푸딩이 단단해서 맛있대요","2026.8"]]],"u248":[4.03,67,"uCkI4bS-vho","",[["크루아상","점심에 같이 나오는 크루아상이 제일 맛있대요","2026.10"],["가지 양송이 볼로네제","1,880엔이었어요. 주말엔 예약하는 게 낫대요","2026.10"],["과일 타르트","과일이 달고 크림이 부드럽대요","2026.7"],["고베규 필래프","3,000엔이 넘는데 양이 아쉬웠대요","2026.9"]]],"u250":[4.06,106,"g9qfVAF7oIQ","",[["기본 글레이즈드","폭신하고 가벼운 이 맛이 제일이래요","2026.9"],["아침 서비스","11시까지 음료를 시키고 안에서 먹으면 기본 도넛 1개를 줬대요","2026.12"]]],"u257":[4.06,45,"UHpNCshJxpc","",[["버섯 치즈버거","버거도 맛있고 자리도 편하대요","2026.11"],["대표 버거 세트","고기 맛이 진하고 양이 많대요. 감자튀김도 맛있대요","2026.12"],["줄","평일 11시엔 손님이 없었대요","2026.12"]]],"u264":[2.92,15,"cKSIi1DGEjc","",[["튀김 덮밥","튀김 종류가 많고 맛있었대요","2026.5"],["아쉬운 평","사진보다 양이 적고 직원이 없어 기다렸대요","2026.1"]]],"u265":[3.22,13,"-hCksSeYQmI","",[["기본 맛","많이 안 달고 폭신하대요. 15개짜리를 시킨 사람이 있어요","2025~2026"],["아쉬운 평","사람이 몰리면 오래 걸린대요","2025.2"]]],"u270":[3.85,10,"pqu3g_gwdkA","",[["피자, 파스타","맛있고 창가 자리가 좋대요","2026.12"],["샐러드 바","채소 종류가 많고 수프도 두 가지예요","2026.12"],["줄","토요일 밤엔 아주 붐벼서 예약하길 잘했대요","2026.12"]]],"u276":[3.64,8,"BjEGkoRGDis","",[["소갈비 정식","점심이 이득이래요. 1,045엔이었어요","2026.12"],["소갈비와 우설 정식","양이 많고 아주 맛있었대요","2026.12"]],"후기가 8건뿐이라 별점은 참고만 하세요"],"u277":[3.86,7,"EFRvtoRGDis","",[["커피와 도넛","커피를 공짜로 더 줘요","2026.12"]],"후기가 7건뿐이라 별점은 참고만 하세요"],"u279":[2.84,12,"AV1PpXAQV2s","",[["와퍼 세트","버거가 아주 커요","2026.10"]]],"hish":[4.18,136,"13f-K8UwYmQ","",[["간장 노른자 밥","간장에 절인 노른자를 올린 밥. 첫입부터 감동이었다는 사람이 있어요","2026.11"],["닭튀김 정식 (모리 런치)","닭튀김과 밥이 다 맛있고, 밥을 여러 가지로 더 먹을 수 있어서 좋대요","2024~2026"],["돼지 소금누룩 생강구이 (무라 런치)","늘 이걸 고른다는 단골이 있어요. 1,490엔이었대요","2026.12"],["아침 정식","660엔. 밥 2가지와 채소 많은 된장국. 평일 10시쯤엔 바로 들어갔고, 쉬는 날은 8시 전에 8명쯤 섰대요","2026.11~12"],["줄","평일 12시에 30분 넘게 기다렸대요. 인기 메뉴는 먼저 떨어져요","2026.11"],["아쉬운 평","기대보다 평범하고 자리가 좁다는 사람도 있어요","2026.12"]],"1/3에 아침 메뉴를 하는지는 확인 못 했어요"],"kgy":[4.05,57,"ijXcemOxT0s","",[["소고기 커틀릿","겉은 바삭하고 고기가 부드럽대요. 와사비를 올리면 산뜻하대요","2026.12"],["안심과 등심 반반","안심이 정말 부드럽대요","2026.8"],["카레 소스","여러 소스 중 카레를 추천해요","2026.9"],["큰 새우튀김 추가","770엔. 이 지점에서 추가할 수 있었대요","2026.10"],["줄","토요일 점심에 1시간 가까이 섰대요. 밤 9시쯤엔 조용했대요","2026.8~12"]]],"hyo":[4.02,61,"nhIOCQNhI_w","",[["군만두","천천히 구워서 바닥이 고소하대요. 된장 소스가 잘 어울린대요","2026.12"],["물만두","피가 쫄깃해서 이게 더 좋다는 사람도 있어요. 식초와 겨자에 찍어요","2026.12"],["된장 소스","호불호가 있어요. 그냥 간장이 낫다는 사람도 있어요","2026.11"],["우설","얇아서 아쉬웠대요","2026.12"],["아쉬운 평","만두가 조금 식어서 나왔다는 후기가 있어요","2026.12"]]],"kus":[3.95,93,"WGC1pL6NKTg","",[["바지락 라멘","인기 1위. 바지락이 10개 넘게 들었대요. 간장 맛이 있어 조개 맛은 은은하대요","2026.11~12"],["대합 라멘","껍데기째 든 대합이 푸짐하대요. 국물이 조금 짜다는 사람도 있어요","2026.12"],["조개밥","세트로 붙이길 잘했대요","2026.12"],["조개 만두","소금에 찍어 먹어요. 조개 맛은 잘 안 난다는 사람도 있어요","2026.11~12"],["계산","현금만 된대요","2026.11"]]],"sus":[3.91,52,"1mLxbOkDlB6","",[["참치 3점, 구운 초밥 3점","굴과 술까지 2,000엔이 안 됐고 맛있었대요","2026.12"],["구운 중뱃살 초밥","조금 많이 구웠지만 맛있었대요","2026.10"],["생굴","평이 갈려요. 작고 싱겁다는 사람이 여럿이에요","2026.10~12"]]],"mar":[3.89,38,"X3Gz6ANhI_w","",[["장어덮밥","살이 폭신하고 달콤짭짤한 소스가 밥과 잘 맞는대요","2026.11~12"],["제일 싼 장어덮밥","장어가 얇은 두 점이라 아쉬웠대요. 한 단계 위를 추천해요","2026.9~10"],["아쉬운 평","바삭하게 구운 장어를 좋아하면 심심할 수 있대요","2026.8"]]],"amb":[3.75,4,"acxMZ2bEXVY","",[["돼지고기 된장국","무와 당근이 아주 크고 부드럽대요","2022~2023"],["닭튀김 정식","닭튀김과 된장국은 맛있는데 밥이 아쉬웠대요","2023.1"]],"후기가 4건뿐이라 별점은 참고만 하세요"],"fum":[3,17,"n408lQNhI_w","",[["달걀말이 덮밥","폭신하고 맛있다는 사람이 있지만 양이 적대요","2026.7"],["닭꼬치와 맥주 세트","1,100엔. 꼬치가 아주 작대요","2026.7~10"],["손님 대하는 태도","쌀쌀맞다는 후기가 여럿이에요","2025~2026"],["계산","현금만 된대요","2026.9~12"]]],"koh":[3.86,1146,"wmSxmeUwYmQ","",[["반찬과 도시락","종류가 많다는 점을 제일 많이 꼽았어요",""],["주먹밥, 전갱이튀김","가끔 냄새가 이상했다는 후기가 하나 있어요","2026.4"]]],"zak":[4.14,33,"J89qlLLD5Fg","",[["자쿠로","스펀지가 공기처럼 가볍고 크림도 산뜻해서 하나 더 먹을 수 있겠대요","2026.11"],["자쿠로 아쉬운 평","순하고 옛날 맛이라 편의점 케이크가 낫다는 사람도 있어요","2024.9"]]],"b5d":[4.33,73,"i0oqHZueXGc","",[["돼지고기 만두","피가 폭신하고 한입 베면 육즙이 나온대요. 뜨거울 때가 제일 맛있대요","2025.8"],["해산물 지마키","찹쌀에 밴 간이 아주 좋대요. 9월에는 냉동만 있었대요","2026.2"],["만두 아쉬운 평","피가 두껍고 소가 단단하다는 사람도 있어요","2026.7"],["줄","3팀쯤 있었는데 금방 샀대요","2026.9"]]],"krd":[4.07,55,"a6zeOhc9L36","",[["크로네","겉은 바삭하고 속은 커스터드라 슈크림 같대요","2026.10"],["크로네 커스터드","몇 년째 이 맛만 고른다는 단골이 있어요","2023.12"],["한입 버터파이","카시스와 카카오 맛. 자꾸 손이 가서 거의 혼자 다 먹었대요","2023.10"]]],"boc":[4.12,74,"29_Geg5ELAg","",[["애플파이","속이 꽉 차 묵직하고 계피 향이 진하대요. 하나면 꽤 배불러요","2024.11"],["퀸아망","겉은 단단하고 가운데는 부드러워서 아주 맛있대요","2026.3"],["카눌레","좋아해서 보이자마자 샀대요","2022.12"],["명란 바게트","생각보다 명란 맛이 약하대요","2026.3"]]],"paul":[3.93,54,"Rv6mrlf5jBA","",[["크루아상 샌드","재료를 끼운 크루아상 샌드를 아주 좋아한대요","2023.3"],["장봉 치즈빵","쫄깃한 빵에 크림치즈, 에멘탈치즈, 베이컨이 올라가요","2023.7"],["저녁 품절","저녁 7시 20분쯤엔 3할쯤 다 팔렸대요","2023.7"]]],"aft":[4.09,73,"3wGz6iqIRwE","",[["군고구마 스콘","위에 소금이 있어 단짠이고, 산 것 중 제일 맛있었대요","2026.9"],["초코 멜론빵, 우유크림 쿠키 샌드, 현미 단팥빵","다 맛있고 실패가 없었대요","2026.4"],["크림빵","무난하게 맛있대요","2025.9"],["저녁 할인","저녁 7시 넘어 빵을 30% 할인했대요","2025.7"]],"같은 이름의 찻집 후기도 섞인 별점이에요"],"lp":[3.94,249,"5810c7t0El2","이타미 공항점",[["달걀 샌드","재료가 푸짐하고 맛있대요","2026.10~11"],["돈카츠 샌드","달고 소스가 아쉽다는 평이 있어요","2026.10"]]],"dq":[3.9,10,"XqFO0Q6-hSs","산노미야점",[["빵 전체","종류가 많고 밀 맛이 진한 빵이 많대요","2024.8"]]],"frd":[4.18,72,"PsTIeLLD5Fg","",[["하트 파이","바삭하고 버터 향이 좋대요. 겉에 달콤한 코팅이 있어요","2026.10"],["큰 하트 파이","씹는 맛이 좋고 커서 만족스럽대요","2024.7"],["파이카리","제일 좋아하는데 1년 동안 한 번도 못 샀대요. 보이면 사세요","2026.5"]]],"nuts":[3.92,11,"46dycrLD5Fg","",[["너츠 쿠키","바삭하고 견과가 씹혀서 맛있대요","2024.9"],["허니버터 아몬드","직원이 추천해서 샀는데 버터 향과 바삭함에 빠지겠대요","2024.9"]]],"fug":[4.13,24,"VRGc-5LD5Fg","",[["미니 고프르","바삭하고 은은하게 달대요. 깡통 그림이 예뻐서 선물로 많이 사요","2024.9"]]],"yud":[0,0,"DrdUsFf5jBA","",[["잘라 파는 바움쿠헨","입에서 녹듯 부드럽대요","2026.12"],["바움쿠헨 기본 맛","여러 맛 중 기본이 제일 낫대요","2025.9"],["애플파이","홍옥 사과와 바움쿠헨이 들어 있고 맛있대요","2024.10"]]],"awa":[3.93,17,"tJA2MEUmOko","산노미야 센터가이점",[["문어 항아리밥","문어와 재료에 간이 잘 배었고 항아리가 귀엽대요","2026.12"]]],"oz":[3.55,10,"5YnzeeHGu5g","오사카 요도야바시점",[["밤 몽블랑","밤 크림이 진하고 속에 바삭한 부분이 있대요","2026.11"],["지점 한정 몽블랑","모양은 아주 예쁜데 맛은 보통이었대요","2026.11"]]],"cho":[3.89,8,"i3TUCkFNWc6","",[["생초코 몽블랑","초코 케이크 중 제일 맛있다는 단골이 있어요","2025.5"],["피스타치오 몽블랑","피스타치오 맛이 제대로 난대요","2026.2"],["카시스 초코","새콤한 카시스와 진한 초코가 잘 어울린대요","2024.9"],["피낭시에","맛있지만 예전만큼 진하지 않대요","2022.4"]]],"rl":[3.92,23,"AAojiAfUZ6s","",[["고베 밀크티 와플","폭신하고 떫지 않아 순한 맛이래요","2025.12"],["큐브 와플","구움과자 같은 작은 와플인데 이것도 추천한대요","2025.8"]]],"ant":[4.1,101,"YZgsRDf9l4M","",[["딸기 크림 샌드","가볍고 새콤달콤하대요","2025.2"],["조각 케이크","작지만 진해서 만족스럽대요","2024.4"],["쿠키","버터와 밀 향이 은은하대요","2026.7"]]],"pir":[4.29,95,"3exREM6H2IA","",[["러시아 피로시키 (기본)","다른 맛도 있지만 기본이 제일 맛있대요. 겉은 바삭하고 속이 꽉 찼어요","2026.9"],["카레 피로시키","향신료가 센 카레빵 느낌이래요","2026.7~9"],["치즈카레","제일 좋다는 사람이 있어요. 금요일만 판다는 후기가 있어서 일요일엔 없을 수 있어요","2026.7~8"],["줄","문 열 때 가면 안 기다렸고, 저녁 5시쯤엔 10명 넘게 섰대요","2026.7~8"],["아쉬운 평","맛은 보통이라는 사람도 있어요. 식으면 맛이 떨어져서 바로 먹는 게 좋대요","2026.6~7"]]],"mam":[4.05,33,"x2Asnk3AXks","",[["와사비 유부초밥","톡 쏘는 맛이 달콤한 유부와 잘 맞아요. 이게 1등이라는 후기가 여럿이에요","2023~2026"],["기본 유부초밥","유부가 촉촉하고 깨 향이 좋대요. 1개 130엔이었어요","2026.5~8"],["생강 유부초밥","산뜻해서 좋대요","2024.8"],["저녁 품절","기간 한정 맛은 저녁엔 잘 안 남는대요","2023.12"]]],"rf1":[4,126,"eUGiEQfUZ6s","",[["생춘권 2종","새우는 스위트칠리, 연어 크림치즈는 오렌지 소스. 소스가 넉넉하대요","2026.8"],["로스트비프 버섯 샐러드","고기가 부드럽고 버섯 소스가 크리미하대요","2026.3"],["아보카도 샐러드","아보카도 맛이 안 살아서 별로였다는 평이 있어요","2024.1"]]],"krh":[4.19,89,"ItnJbzf9l4M","",[["아즈키짱 (고구마, 무화과)","팥, 고구마, 흰 떡, 초코 무스가 다 들어 아주 만족했대요. 499엔","2026.11"],["딸기 파르페","딸기와 크림이 듬뿍이라 맛있대요","2026.1"],["말차 젤리","술이 든 투명 젤리가 같이 들어 있어요","2026.8"],["크로네","인기라 저녁엔 다 팔린대요","2026.5"]]],"mor":[4.07,76,"b-pXLWQdXJ-","",[["커스터드 푸딩","캐러멜이 적당히 쌉쌀하대요. 그릇에 뒤집어 먹으면 더 좋대요","2024.2"]]],"bat":[3.82,15,"M-r7VCMKnmo","",[["고베 플레인","달지 않고 소금이 버터 단맛을 살려 준대요. 고급스럽대요","2019.12"],["고베 플레인","단짠이라 맛있대요","2024.3"]]],"mon":[4.02,24,"J6CFFzorfow","",[["잎사귀 초콜릿","하나씩 싸여 있고 양이 많아 선물로 좋대요","2022~2023"],["한입 피낭시에","말차 맛이 진하대요. 12개 750엔이었어요","2025.2"]]],"yuh":[4.01,35,"1jUmVbxK2PA","",[["프랑크푸르터 케이크","포장이 예쁘고 맛도 믿을 만하대요. 저녁엔 거의 다 팔린대요","2024.3"]]],"obu":[4.24,202,"yNtGs8tPlEA","나가노 본점",[["몽블랑 컵","밤이 가득해서 아주 만족했대요","2023.11"],["밤 찹쌀떡","큰 밤이 포슬포슬하고 떡이 부드럽대요","2026.11"]]],"hak":[0,0,"8KRRlIyn6g2","후쿠오카 가게",[["한입 교자","육즙이 입안 가득하고 아이도 한입에 먹는대요","2023.5"]]]};
const FK={"f_u114b":["u114",1],"f_u181b":["u181",1],"f_u173b":["u173",1],"f_u11e":["u11",1],"f_u71b":["u71",1],"f_u194b":["u194",1],"f_u257b":["u257",1],"f_u4b":["u4",1],"f_u6b":["u6",1],"f_u174b":["u174",1],"f_u250b":["u250",1],"f_u185b":["u185",1],"f_u160b":["u160",1],"f_u264e":["u264",1],"f_u121b":["u121",1],"f_u5b":["u5",1],"f_u7b":["u7",1],"f_u187b":["u187",1],"f_u277b":["u277",1],"f_u60b":["u60",1],"f_u57b":["u57",1],"f_u61b":["u61",1],"f_u55b":["u55",1],"f_u58b":["u58",1],"f_u59b":["u59",1],"f_u276b":["u276",1],"f_u237e":["u237",1],"f_u279b":["u279",1],"f_u230b":["u230",1],"f_u231b":["u231",1],"f_u229b":["u229",1],"f_u98b":["u98",1],"f_u92b":["u92",1],"f_u155b":["u155",1],"f_u236b":["u236",1],"f_u136b":["u136",1],"f_u96b":["u96",1],"f_u239b":["u239",1],"f_u265b":["u265",1],"f_u177b":["u177",1],"f_u131b":["u131",1],"f_u106b":["u106",1],"f_u103b":["u103",1],"f_u127b":["u127",1],"f_u95b":["u95",1],"f_u90b":["u90",1],"f_u105b":["u105",1],"f_u138b":["u138",1],"f_u93b":["u93",1],"f_u86b":["u86",1],"f_u80b":["u80",1],"f_u140b":["u140",1],"f_u102b":["u102",1],"f_u233b":["u233",1],"f_u141b":["u141",1],"f_u130b":["u130",1],"f_u104b":["u104",1],"f_u99e":["u99",1],"f_u248b":["u248",1],"f_u81b":["u81",1],"f_u78b":["u78",1],"f_u76b":["u76",1],"f_u235b":["u235",1],"f_u176b":["u176",1],"f_u175b":["u175",1],"f_u232b":["u232",1],"f_u77b":["u77",1],"f_u75b":["u75",1],"f_u111e":["u111",1],"f_u112b":["u112",1],"f_u110b":["u110",1],"f_u172b":["u172",1],"f_u108b":["u108",1],"f_u134b":["u134",1],"f_u116b":["u116",1],"f_u270b":["u270",1],"f_u245b":["u245",1],"f_mbhishi":["hish",1],"f_mbkatsu":["kgy",1],"f_mbhyo":["hyo",1],"f_mbkuso":["kus",1],"f_mbsushi":["sus",1],"f_mbmaru":["mar",1],"f_mbambai":["amb",1],"f_mbfumi":["fum",1],"f_mbkohyo":["koh",1],"f_dbuta":["b5d",1],"f_dzakuro":["zak",1],"f_dkrone":["krd",1],"f_dkuma":["krd",0],"f_dtruf":["lp",0],"f_dkatsu":["lp",1],"f_dcanele":["boc",1],"f_dapple":["boc",1],"f_dnata":["paul",0],"f_dberry":["aft",0],"f_dcorn":["dq",0],"f_dhitsuji":["yud",0],"f_dfreund":["frd",1],"f_dgaufre":["fug",1],"f_dnuts":["nuts",1],"f_dgeppei":["awa",0],"f_hozumi":["oz",0],"f_hzabu":["oz",0],"f_homelet":["cho",0],"f_hport":["cho",0],"f_hwaffle":["rl",1],"f_hshu":["ant",0],"f_hpiro":["pir",1],"f_hinari":["mam",0],"f_hrf1":["rf1",0],"f_hamand":["krh",0],"f_hpudding":["mor",0],"f_hbaton":["bat",1],"f_hlatch":["mon",0],"f_hfrank":["yuh",1],"f_hmont":["obu",0],"f_hdora":["obu",0],"f_hgyoza":["hak",1]},FT={"umie:먹거리 카페, 식당":"타베로그 점수는 제이에스 버거스 카페(3.49)가 제일 높아요. 니시무라 커피는 타베로그 3.17, 야후 4.2예요","umie:먹거리 푸드코트":"나가타 혼조켄(3.47)의 봇카케 소바메시예요. 고베 음식이에요","mosaic:2층 간식, 선물":"코코 플러스 젤라토(3.28), 모리 마마 러스크(3.26), 말차관(3.24)이에요. 다 보통쯤이에요","mosaic:2층 식당":"오이스터 바(3.47), 하나미즈키 소바와 리얼 다이닝 카페(3.45), 아 라 캄파뉴 타르트(3.44) 순이에요","mosaic:1층":"홉 스탠드 닭꼬치와 맥주(3.46), 에이스 비프 햄버거와 교자노 잇큐 만두(3.42)예요","mosaic:3층":"오스테리아 가우덴테 이탈리아 음식(3.49), 산다야 스테이크(3.46)예요","mint:지하 1층 먹거리":"타베로그 점수는 히시미쓰 간장 밥집(3.49), 교자 효탄(3.47), 스시마루와 장어 마루타카(3.45) 순이에요. 밥집은 점심에 줄이 길대요","daimaru:지하 1층 바로 먹기":"타베로그 점수는 모토마치 케이크 자쿠로(3.46)가 제일 높아요. 551 만두는 타베로그 3.19, 야후 4.33이에요","daimaru:지하 1층 선물":"프로인드리브 하트 파이예요. 타베로그 3.53으로 아주 좋아요","gallery:지하 1층 바로 먹기":"피로시키 기본 맛이에요. 타베로그 3.58로 지금까지 본 먹거리 중 제일 높아요","gallery:지하 1층 선물":"프로인드리브 하트 파이(야후 4.14), 유하임 프랑크푸르터 케이크(야후 4.01)"};
const TB={"u116":[3.49,494,"hyogo/A2801/A280102/28025850"],"b5d":[3.19,82,"hyogo/A2801/A280102/28013314"],"pir":[3.58,355,"hyogo/A2801/A280101/28022279"],"u136":[3.13,158,"hyogo/A2801/A280102/28042465"],"u71":[3.17,283,"hyogo/A2801/A280102/28000177"],"u110":[3.23,123,"hyogo/A2801/A280102/28002005"],"krh":[3.17,140,"hyogo/A2801/A280101/28009180"],"hish":[3.49,434,"hyogo/A2801/A280101/28061822"],"frd":[3.53,148,"hyogo/A2801/A280102/28009970"],"u175":[3.46,137,"hyogo/A2801/A280102/28052507"],"u98":[3.13,176,"hyogo/A2801/A280102/28026922"],"zak":[3.46,130,"hyogo/A2801/A280102/28021569"],"fug":[3.01,18,"hyogo/A2801/A280102/28039533"],"u80":[3.22,114,"hyogo/A2801/A280102/28006149"],"u130":[3.24,521,"hyogo/A2801/A280102/28040324"],"u140":[3.09,154,"hyogo/A2801/A280102/28044562"],"u155":[3.05,55,"hyogo/A2801/A280102/28048897"],"u174":[3.09,138,"hyogo/A2801/A280102/28052170"],"ant":[3.09,106,"hyogo/A2801/A280101/28006946"],"aft":[3.37,73,"hyogo/A2801/A280102/28037239"],"u11":[3.11,151,"hyogo/A2801/A280102/28037472"],"u92":[3.26,52,"hyogo/A2801/A280102/28034280"],"u172":[3.21,116,"hyogo/A2801/A280102/28051656"],"u233":[3.06,46,"hyogo/A2801/A280102/28059944"],"u60":[3.47,246,"hyogo/A2801/A280102/28038210"],"u185":[3.13,91,"hyogo/A2801/A280102/28054898"],"krd":[3.08,80,"hyogo/A2801/A280102/28034674"],"mor":[3.08,71,"hyogo/A2801/A280101/28031349"],"u141":[3.44,181,"hyogo/A2801/A280102/28044143"],"u257":[3.49,222,"hyogo/A2801/A280102/28064892"],"u131":[3.47,272,"hyogo/A2801/A280102/28040340"],"kgy":[3.17,97,"hyogo/A2801/A280101/28062903"],"mam":[3.05,33,"hyogo/A2801/A280101/28055756"],"u75":[3.15,23,"hyogo/A2801/A280102/28001528"],"u248":[3.34,94,"hyogo/A2801/A280102/28063595"],"u112":[3.37,276,"hyogo/A2801/A280102/28002621"],"hyo":[3.47,369,"hyogo/A2801/A280101/28061552"],"mon":[3.05,42,"hyogo/A2801/A280101/28043700"],"u86":[3.45,140,"hyogo/A2801/A280102/28006934"],"yuh":[3.03,30,"hyogo/A2801/A280101/28035882"],"u96":[3.28,86,"hyogo/A2801/A280102/28007295"],"u232":[3.42,137,"hyogo/A2801/A280102/28059726"],"rf1":[3.05,40,"hyogo/A2801/A280101/28018961"],"u194":[3.05,48,"hyogo/A2801/A280102/28055387"],"u111":[3.33,105,"hyogo/A2801/A280102/28037468"],"u177":[3.08,78,"hyogo/A2801/A280102/28052315"],"u76":[3.32,345,"hyogo/A2801/A280102/28000698"],"kus":[3.4,489,"hyogo/A2801/A280101/28063170"],"u160":[3.37,53,"hyogo/A2801/A280102/28049389"],"u235":[3.38,105,"hyogo/A2801/A280102/28059902"],"u236":[3.06,11,"hyogo/A2801/A280102/28060373"],"paul":[3.08,79,"hyogo/A2801/A280102/28006278"],"nuts":[3.07,8,"hyogo/A2801/A280102/28070709"],"rl":[3.04,37,"hyogo/A2801/A280101/28021585"],"u81":[3.06,59,"hyogo/A2801/A280102/28009559"],"sus":[3.45,120,"hyogo/A2801/A280101/28061344"],"u245":[3.08,64,"hyogo/A2801/A280102/28062437"],"u90":[3.27,103,"hyogo/A2801/A280102/28003279"],"u93":[3.28,58,"hyogo/A2801/A280102/28001535"],"u95":[3.24,28,"hyogo/A2801/A280102/28071134"],"u99":[3.45,218,"hyogo/A2801/A280102/28007078"],"u103":[3.25,52,"hyogo/A2801/A280102/28001019"],"u104":[3.16,14,"hyogo/A2801/A280102/28072647"],"u105":[3.37,125,"hyogo/A2801/A280102/28003587"],"u106":[3.31,200,"hyogo/A2801/A280102/28001973"],"u108":[3.06,77,"hyogo/A2801/A280102/28002741"],"u127":[3.3,47,"hyogo/A2801/A280102/28040150"],"u134":[3.27,64,"hyogo/A2801/A280102/28040812"],"u138":[3.43,133,"hyogo/A2801/A280102/28043581"],"u176":[3.42,150,"hyogo/A2801/A280102/28052133"],"u230":[3.06,54,"hyogo/A2801/A280102/28059559"],"u231":[3.26,36,"hyogo/A2801/A280102/28059562"],"u239":[3.04,19,"hyogo/A2801/A280102/28074907"],"u265":[3.09,17,"hyogo/A2801/A280102/28066740"],"u270":[3.4,82,"hyogo/A2801/A280102/28070467"],"mar":[3.45,160,"hyogo/A2801/A280101/28007475"],"fum":[3.25,73,"hyogo/A2801/A280101/28009155"],"yud":[3.09,113,"hyogo/A2801/A280102/28022908"],"cho":[3.19,104,"hyogo/A2801/A280101/28006157"],"bat":[3.07,34,"hyogo/A2801/A280101/28053026"],"u57":[3.08,157,"hyogo/A2801/A280102/28038205"],"u61":[3.09,83,"hyogo/A2801/A280102/28038209"],"u121":[3.07,59,"hyogo/A2801/A280102/28048534"],"u114":[3.46,204,"hyogo/A2801/A280102/28000430"],"u181":[3.4,103,"hyogo/A2801/A280102/28054396"],"u173":[3.24,190,"hyogo/A2801/A280102/28051653"]};
// 타베로그(1/2 밤에 봄)는 점수가 짜고 야후는 후하다. 둘을 이름과 같이 적는다
const frT=k=>{const q=FK[k],r=q&&FR[q[0]],t=q&&TB[q[0]];return r&&!r[3]&&(t||r[0])?`<span class="fst">${t?`타베로그 ${t[0].toFixed(2)} <small>${t[1]}건</small>`:''}${r[0]?`<small class="fy">야후 ${r[0]} · ${r[1]}건</small>`:''}</span>`:''};
const frB=k=>{const q=FK[k];if(!q)return GQ[k]===undefined?'':'<p class="sub" style="margin-top:14px">이 가게는 믿을 만한 후기를 못 찾았어요.</p>';const r=FR[q[0]],t=TB[q[0]];return `<h3 class="frh">후기</h3>${t?`<p class="fts"><b>타베로그 ${t[0].toFixed(2)}</b> <small>${t[1]}건</small></p>`:''}${r[0]?`<p class="fts">야후 ${r[0]} <small>${r[3]?r[3]+' ':''}${r[1]}건</small></p>`:''}${q[1]?'':'<p class="sub">이 메뉴를 콕 집은 후기는 못 찾았어요. 같은 가게 다른 메뉴 후기예요.</p>'}${r[3]?`<p class="sub">이 매장이 아니라 ${r[3]} 후기예요.</p>`:''}<ul class="frl">${r[4].map(x=>`<li><b>${esc(x[0])}</b>${esc(x[1])} <small>${x[2]}</small></li>`).join('')}</ul><p class="sub">${r[5]?r[5]+'. ':''}${[r[2]?`<a href="https://map.yahoo.co.jp/v3/place/${r[2]}/review" target="_blank" rel="noopener">일본 야후 지도</a>`:'',t?`<a href="https://tabelog.com/${t[2]}/" target="_blank" rel="noopener">타베로그</a>`:''].filter(Boolean).join(', ')}에서 봤어요. 타베로그는 3.5면 아주 좋은 편이고 야후는 4점이 보통이에요.</p>`};
function flBig(v){const[i,j]=v.split(':'),x=FL[FLI].f[i][2][j];FLB=$('#sheet').scrollTop;$('#sheet').innerHTML=`<button class="close" data-close aria-label="닫기">✕</button><img class="bigp" src="img/${x[0]}.jpg" alt="${esc(x[1])}"><div class="sh"><h2>${esc(x[1])}</h2><p class="jp">${esc(x[2])}</p><p style="margin-top:8px"><b>${FL[FLI].n} ${FL[FLI].f[i][0]}</b></p><p>${esc(x[3])}</p><a class="btn" style="margin-top:12px" href="${gmIn(FLI,GQ[x[0]]??x[2])}" target="_blank" rel="noopener">📍 구글 지도에서 ${GQ[x[0]]===''?FL[FLI].n+' 보기':'찾기'}</a>${frB(x[0])}${SBF[x[0]]?`<button class="btn" style="margin-top:12px" data-sb="${SBF[x[0]]}">🛍 쇼핑 탭처럼 보기</button>`:''}${x[4]?`<p class="sub" style="margin-top:8px">${x[4]===1?'이 매장이 아니라 브랜드 공식 사진이에요.':'이 매장이 아니라 다른 지점 사진이에요.'}</p>`:''}</div>`;$('#sheet').scrollTop=0}
let ODB=null;
const odRow=b=>`<div class="ck buy"><button type="button" data-big="${b[0]}" aria-label="${b[1]} 사진 크게 보기"><img src="img/${b[0]}.jpg" alt="" loading="lazy"></button><span><b>${b[1]}</b><i><span lang="ja">${b[2]}</span> · ${b[3]}</i><small>${b[5]}</small><small class="bm">${b[4]}</small></span></div>`;
const odList=()=>`<p class="sub">고베 지역 세븐일레븐에서 파는 13가지예요. 값은 세금 포함이에요. 매장마다 없는 것이 있고, 오뎅을 아예 안 파는 매장도 있어요. 평은 일본 글과 리뷰에서 모았고 몇 년 된 것도 있어요.</p><h3 class="bh">오뎅을 판다는 후기가 있는 매장</h3>${card('sevoden')}${OD.map(g=>`<h3 class="bh">${g[0]}</h3>${g[1].map(odRow).join('')}`).join('')}<h3 class="bh">주문하는 법</h3><p>계산대 직원에게 말해요. 컵과 집게가 나와 있으면 직접 담아서 계산대로 가져가요. 사진을 눌러 크게 띄우고 보여 줘도 돼요.</p><div class="odq">${[['오뎅 있어요?','おでんはありますか','오뎅와 아리마스카'],['이거 하나 주세요','これをひとつください','코레오 히토츠 쿠다사이'],['국물 많이 주세요','つゆを多めにできますか','츠유오 오오메니 데키마스카'],['겨자 있어요?','からしはありますか','카라시와 아리마스카'],['미소 소스 있어요?','みそだれはありますか','미소다레와 아리마스카'],['이게 다예요','以上です','이조데스']].map(x=>`<p><b>${x[0]}</b><br><span lang="ja">${x[1]}</span><br><small>${x[2]}</small></p>`).join('')}</div>`;
const odHit=q=>{const w=q.toLowerCase().split(/\s+/).filter(Boolean);return w.length>0&&w.every(x=>['오뎅','어묵','편의점','세븐일레븐','세븐','おでん'].some(k=>k.includes(x)&&x.length>1))?'<button class="card odc" data-od><b>🍢 세븐일레븐 오뎅 13가지</b><span>재료마다 맛 평과 값, 주문하는 말이 있어요.</span></button>':''};
function oden(y){const s=$('#sheet');ODB=null;s.innerHTML=`<button class="close" data-close aria-label="닫기">✕</button><div class="sh" id="odl"><h2 style="margin:0 60px 10px 0">세븐일레븐 오뎅</h2>${odList()}</div>`;if(!s.open)s.showModal();s.scrollTop=y||0}
// 아리마 온천 버스. 2027-01-01에 두 회사 공식 시간표로 확인. 1/2, 1/3은 둘 다 휴일 시간표
const AVT={go:'8:30 9:30 10:00 10:30 11:00 11:30 12:00 12:30 13:00 13:30 14:00 14:30 15:00 15:30 16:00 16:30 17:00',bk:'9:00 9:30 10:00 10:30 11:00 11:30 12:00 13:00 13:30 14:00 14:30 15:00 15:35 16:00 16:30 17:00 17:30 18:00',jgo:'8:50 9:50 10:15 11:15 12:10 12:50 13:25 13:50 14:20 14:50',jbk:'10:20 10:50 11:25 11:50 12:55 13:50 14:55 15:30 15:50 16:55'};
const AV={v_go:{n:'아리마 가는 버스 타는 곳',sn:'아리마 가는 버스',j:'神姫バス 神戸三宮バスターミナル',x:'신키 버스. JR 산노미야역 동쪽 출구에서 2분, 철길 아래예요.',t:['go'],a:'산노미야',ll:[34.69566,135.19598]},
v_jr:{n:'JR 버스 타는 곳',sn:'JR 버스',j:'三宮バスターミナル',x:'민트 고베 건물 1층이에요.',t:['jgo'],a:'산노미야',ll:[34.6946,135.19586]},
v_bk:{n:'돌아올 때 내리는 곳',sn:'돌아올 때 내림',j:'地下鉄三宮駅前',x:'신키 버스가 여기에 내려 줘요.',a:'산노미야',ll:[34.6952,135.19371]},
v_in:{n:'아리마에서 내리는 곳',sn:'내리는 곳',j:'有馬温泉（太閤橋）',x:'금탕까지 걸어서 5분쯤이에요.',a:'아리마',ll:[34.79904,135.24717]},
v_rt:{n:'산노미야 가는 버스 타는 곳',sn:'돌아가는 버스',j:'有馬温泉（太閤橋）',x:'내린 곳의 길 건너편이에요. 신키 버스와 JR 버스 시간이에요.',t:['bk','jbk'],a:'아리마',ll:[34.79899,135.24737]}};
for(const i in AV)Object.assign(AV[i],{k:'avb',e:'🚌',h:['?','?','?'],st:0,cn:0});
const avNext=k=>{const n=jst(),l=AVT[k].split(' ');if(n.d<1)return`첫차 <b>${l[0]}</b> · 막차 ${l.at(-1)}`;const r=l.filter(t=>min(t)>=n.m).slice(0,4);return(r.length?`다음 버스 <b>${r[0]}</b>${r.slice(1).map(t=>', '+t).join('')}`:'오늘 버스는 끝났어요')+` · 막차 ${l.at(-1)}`};
const avCard=i=>{const p=AV[i];return`<div class="card busc"><div class="bh"><em>🚌</em><span class="nm">${p.n}<small lang="ja">${p.j}</small></span><a class="go" href="https://www.google.com/maps/dir/?api=1&destination=${ll2(p.ll)}&travelmode=walking" target="_blank" rel="noopener">길찾기</a></div><p>${p.x}</p>${(p.t||[]).map(k=>`<p class="bt">${p.t.length>1?k==='bk'?'신키 ':'JR ':''}${avNext(k)}</p>`).join('')}<div class="two"><button class="go" data-ar>시간표 보기</button></div></div>`};
const avt=k=>{const n=jst();return`<div class="avt">${AVT[k].split(' ').map(t=>`<span class="${n.d>0&&min(t)<n.m?'past':''}">${t}</span>`).join('')}</div>`};
const avList=()=>`<p class="sub">1/2(토)와 1/3(일) 시간표예요. 눈이 많이 오면 바뀔 수 있어요.</p>
<h3 class="bh">신키 버스 (추천)</h3><p>예약 없이 타요. 어른 600엔, 29분 걸려요. 자리가 다 차면 다음 버스를 타니 15분쯤 먼저 가세요.</p>
<p style="margin-top:14px"><b>산노미야 → 아리마</b></p><p class="sub">${avNext('go')}</p>${avt('go')}
<p style="margin-top:14px"><b>아리마 → 산노미야</b> (33~37분)</p><p class="sub">${avNext('bk')}</p>${avt('bk')}
<h3 class="bh">타는 곳</h3><p>「<span lang="ja">神姫バス 神戸三宮バスターミナル</span>」이에요. 민트 고베 건물의 버스터미널과 다른 곳이에요.</p><button class="btn pri" data-av="v_go" style="margin:12px 0">타는 곳 지도에서 보기</button>
${[['b_arba','JR 산노미야역 동쪽 출구로 나와 오른쪽으로 가요. 세븐일레븐에서 왼쪽으로 꺾어요.'],['b_arbb','지붕 있는 길을 따라 쭉 가서 큰 횡단보도를 건너요.'],['b_arbc','철길 아래에 파란 간판이 보이면 도착이에요. 역에서 2분쯤 걸려요.']].map(x=>`<figure class="avp"><img src="img/${x[0]}.jpg" alt="" loading="lazy"><figcaption>${x[1]}</figcaption></figure>`).join('')}<p class="sub">사진: 신키 버스</p>
<h3 class="bh">내리는 곳과 돌아오는 곳</h3><p>아리마에서는 「<span lang="ja">有馬温泉（太閤橋）</span>」에서 내려요. 돌아올 때는 길 건너편에서 타요. 산노미야에서는 탔던 터미널이 아니라 「<span lang="ja">地下鉄三宮駅前</span>」에 내려요.</p><button class="btn" data-av="v_rt" style="margin-top:12px">돌아오는 곳 지도에서 보기</button>
<h3 class="bh">돈 내는 법</h3><p>교통카드는 탈 때와 내릴 때 한 번씩 찍어요. 현금은 탈 때 번호표를 뽑고 내릴 때 내요. 거스름돈이 안 나와요.</p>
<h3 class="bh">JR 버스</h3><p>어른 780엔, 30분 걸려요. 미리 예약할 수 있어요. 민트 고베 1층 「<span lang="ja">三宮バスターミナル</span>」에서 타요.</p><button class="btn" data-av="v_jr" style="margin-top:12px">JR 버스 타는 곳 지도에서 보기</button>
<p style="margin-top:14px"><b>산노미야 → 아리마</b></p>${avt('jgo')}<p style="margin-top:14px"><b>아리마 → 산노미야</b> (30~35분)</p>${avt('jbk')}
<p style="margin-top:16px"><a class="go" href="https://www.shinkibus.co.jp/sys/lines/kindex" target="_blank" rel="noopener">신키 버스 오늘 운행 확인</a></p>`;
const avHit=q=>{const w=q.toLowerCase().split(/\s+/).filter(Boolean);return w.length>0&&w.every(x=>x.length>1&&['아리마','온천','버스','시간표','정류장','터미널','신키','有馬温泉'].some(k=>k.includes(x)))&&!['온천'].includes(w.join(' '))?'<button class="card odc" data-ar><b>🚌 아리마 온천 버스</b><span>시간표와 타는 곳이 있어요.</span></button>':''};
// 아리마 한눈에. 블로그 107편과 릴스 글, 아리마온천관광협회 새해 안내(12-27)로 만들었다
let AGB=null;
const agRow=i=>{const p=P[i];return`<button class="pl" data-open="${i}"><span class="ph"><img src="img/${i}.jpg" alt="" loading="lazy"></span><span class="tx"><b>${esc(p.n)}</b><p>${esc(p.o)}</p><p class="sub">${p.h[1]==='24'?'언제나 볼 수 있어요':[1,2].map(n=>DAYS[n][0]+' '+(p.h[n]==='x'?'휴무':hh(p.h[n]))).join('<br>')+(p.s==='u'?'<br>확인 필요':'')}</p></span></button>`};
const agSec=(t,s,l)=>`<h3 class="bh">${t}</h3>${s?`<p class="sub" style="margin-bottom:10px">${s}</p>`:''}${l.map(agRow).join('')}`;
const agList=()=>`<p class="sub">블로그 107편과 릴스, 아리마 관광협회 새해 안내를 모았어요.</p>
<h3 class="bh">1/2(토) 아침 새해 행사</h3><p>온천에 새해 인사를 하는 전통 행렬이에요. 금탕 앞에서 온천물을 젓는 춤을 춰요. 1년에 하루뿐이에요.</p>
<dl class="kv" style="margin:12px 0"><dt>9:00</dt><dd>온센지에서 행렬 출발</dd><dt>9:25쯤</dt><dd>금탕 앞 도착, 물 젓는 춤</dd><dt>9:30</dt><dd>금탕 앞 의식</dd><dt>10:00</dt><dd>온센지로 돌아감</dd></dl>
<p>보려면 산노미야에서 <b>8:30 신키 버스</b>를 타세요. 8:59쯤 도착해요. 비가 오면 취소돼요.</p>
<h3 class="bh">이렇게 돌면 편해요</h3><p>마을이 작아서 반나절이면 돼요. 1/2 기준이에요.</p>
<dl class="kv" style="margin:12px 0"><dt>9시쯤</dt><dd>네네바시에서 사진, 금탕 앞 행사. 안 볼 거면 10시 버스</dd><dt>10시쯤</dt><dd>텐진센겐 구경, 고로케와 팥 찐빵</dd><dt>11시</dt><dd>금탕이나 은탕. 둘 다 11시에 열어요</dd><dt>12시쯤</dt><dd>쿠츠로기야 솥밥. 줄이 길면 아카시야키나 소바</dd><dt>오후</dt><dd>당고, 젤라토, 선물 센베이. 금탕 옆 무료 족욕</dd><dt>18:00</dt><dd>산노미야 가는 신키 막차</dd></dl>
<button class="card odc" data-ar><b>🚌 버스 시간표</b><span>타는 곳과 돌아오는 곳도 있어요.</span></button>
<h3 class="bh">미리 알면 좋아요</h3><ul class="agu"><li>현금을 챙기세요. 현금만 받는 작은 가게가 있어요.</li><li>오후 5시면 대부분 닫아요. 먹을 것부터 들르세요.</li><li>아침은 0도쯤, 낮은 3도쯤이에요. 따뜻하게 입으세요.</li><li>수건을 가져가세요. 족욕할 때도 써요.</li><li>탄산 원천 공원은 구글에 임시 휴업으로 나와서 뺐어요.</li></ul>
${agSec('꼭 먹을 것','후기에 많이 나오고 평도 좋은 순서예요.',['takenaka','becasse','kutsurogi','stagione','wagashi'])}
${agSec('더 먹을 것','',['inano','mitarashi','yunohana','ar18','gonsoba','shiba','karakuri','mamekiyo','kurinosato','dosanjin','abrew','maenaka'])}
${agSec('온천','',['kinnoyu','ginnoyu','taiko'])}
${agSec('볼 곳과 선물','',['tenjin','nenebashi','mitsumori','onsenji','tosen','yudono','toymus'])}
<h3 class="bh">어디서 봤나</h3><p class="agl">${[['새해 행사 안내','https://www.arima-onsen.com/27/3629/'],['새해 영업시간','https://www.arima-onsen.com/49/3228/'],['블로그: 간식 총정리','https://blog.naver.com/julesmin/224434890850'],['블로그: 당일치기','https://blog.naver.com/daily_merry/224538477697'],['블로그: 간식 비교','https://blog.naver.com/run_bella/224448915314'],['블로그: 산책 코스','https://blog.naver.com/watchstyle/224526581712'],['릴스: dungsil.trip','https://www.instagram.com/p/DgxH9AoTzOr/'],['릴스: laun_kr','https://www.instagram.com/p/Dgus_RETb0k/'],['릴스: travella.trip','https://www.instagram.com/p/DfMEwpIBArq/']].map(x=>`<a class="go" href="${x[1]}" target="_blank" rel="noopener">${x[0]}</a>`).join('')}</p>`;
const agBtn='<button class="card odc" data-ag><b>♨️ 아리마 온천 한눈에</b><span>1/2 아침 행사, 도는 순서, 먹을 것과 볼 것</span></button>';
const agHit=q=>{const w=q.toLowerCase().split(/\s+/).filter(Boolean);return w.length>0&&w.every(x=>x.length>1&&['아리마','온천','맛집','먹을거리','볼거리','코스','행사','족욕','有馬温泉'].some(k=>k.includes(x)))&&w.some(x=>['아리마','온천','족욕','행사','有馬温泉'].some(k=>k.includes(x)))?agBtn:''};
function guide(y){const s=$('#sheet');sel=null;ODB=SNB=AGB=null;s.innerHTML=`<button class="close" data-close aria-label="닫기">✕</button><div class="sh" id="agl"><h2 style="margin:0 60px 10px 0">아리마 온천 한눈에</h2>${agList()}</div>`;if(!s.open)s.showModal();s.scrollTop=y||0}
function arima(){const s=$('#sheet');sel=null;ODB=null;s.innerHTML=`<button class="close" data-close aria-label="닫기">✕</button><div class="sh" id="avl"><h2 style="margin:0 60px 10px 0">아리마 온천 버스</h2>${avList()}</div>`;if(!s.open)s.showModal();s.scrollTop=0}
const buyRow=b=>`<label class="ck buy"><input type="checkbox" data-ck="${b[0]}" ${S.ck[b[0]]?'checked':''}><button type="button" data-big="${b[0]}" aria-label="${b[1]} 사진 크게 보기"><img src="img/${b[0]}.jpg" alt="" loading="lazy"></button><span><b>${b[1]}</b><i lang="ja">${b[2]}</i><small>${b[5]}</small><small class="bm">추천 ${b[3]}${b[4]?` · ${b[4]}`:''}${b[6]?' · <em>부치는 짐</em>':''}</small></span></label>`;
const hrs=h=>h==='x'?'<span class="x">휴무</span>':h.replace('-','~<br>');
const walk=p=>Math.max(1,Math.round(far(STAY.ll,p.ll)*1000*1.3/70));
const shRow=i=>{const p=Q[i];return`<div class="sr"><button class="sb" data-open="${i}"><img src="img/${i}.jpg" alt="" loading="lazy"><span><b>${p.n}</b><small>숙소에서 걸어서 ${walk(p)}분쯤</small></span></button><div>${p.h.map((h,d)=>`<span><small>${DAYS[d][0]}</small>${h==='24'?'24시간':hrs(h)}</span>`).join('')}</div></div>`};
const shop=()=>`<h2>쇼핑과 편의점</h2>
<details><summary>편의점에서 먹을 것</summary><div><p class="sub">「추천」 뒤 숫자는 2026년 하반기 편의점 릴스에서 추천한 계정 수예요. 141곳을 셌어요. 계란샌드, 멜론빵, 오뎅은 다른 편의점 것까지 센 숫자예요.</p>${CVS.map(g=>`<h3 class="bh">${g[0]}</h3>${g[1].map(buyRow).join('')}`).join('')}<p class="sub" style="margin-top:12px">다 일본에서 먹고 오세요. 치킨은 진열장을 가리키며 「<span lang="ja">これ、ひとつください</span>」(고레, 히토츠 쿠다사이)라고 하면 돼요.</p></div></details>
<details><summary>편의점 간식 (아이스크림, 푸딩, 음료)</summary><div>${snList()}</div></details>
<details><summary>세븐일레븐 오뎅</summary><div>${odList()}</div></details>
<details><summary>살 것</summary><div><p class="sub">「추천」 뒤 숫자는 2026년 하반기 돈키호테 릴스에서 추천한 계정 수예요. 144곳을 셌어요. 값은 릴스와 마츠모토키요시 온라인 기준이라 매장마다 달라요. 사진을 누르면 크게 보여요.</p>${BUY.map(g=>`<h3 class="bh">${g[0]}</h3>${g[1].map(buyRow).join('')}`).join('')}<p class="sub" style="margin-top:12px">화장품과 약은 돈키호테에도 있어요. 두 곳 값을 비교해 보고 싼 데서 사세요.</p></div></details>
<details><summary>못 들고 오는 것</summary><div class="no"><p><b>곤약젤리</b><br>컵에 든 것도, 짜 먹는 것도 안 돼요. 추천한 계정이 11곳이나 되지만 일본에서 먹고 오세요.</p>
<p><b>이브(<span lang="ja">イブ</span>) 진통제</b><br>한국에서 막는 성분이 들어 있어요. 로키소닌S 프리미엄, 버퍼린 프리미엄, 세데스도 같은 성분이라 안 돼요.</p>
<p><b>파브론(<span lang="ja">パブロン</span>), 루루(<span lang="ja">ルル</span>) 감기약</b><br>파브론은 두고 오세요. 루루는 일부만 막지만 가려내기 어려우니 안 사는 게 편해요.</p>
<p><b>고기와 햄</b><br>육포, 소시지, 햄 든 빵, 고기 건더기가 든 컵라면이에요.</p>
<p><b>생과일과 달걀</b><br>딸기, 귤, 계란샌드도 다 먹고 비행기를 타세요.</p>
<p><b>부치는 짐에만 넣는 것</b><br>100ml가 넘는 액체와 크림은 들고 타지 못해요. 헤어오일, 헤어마스크, 바디스크럽, 라유, 스프레드, 푸딩이 그래요. 살 것에 「부치는 짐」이라고 적어 뒀어요.</p>
<p><b>양도 정해져 있어요</b><br>약은 한 사람 6병까지, 산 물건은 한 사람 800달러까지예요. 가족끼리 합쳐서 계산하지 않아요.</p></div></details>
<details><summary>드럭스토어와 돈키호테 시간</summary><div><button class="btn" data-gs style="margin-bottom:16px">지도에서 보기</button>${Object.keys(Q).map(shRow).join('')}<p class="sub" style="margin-top:12px">1일에 마츠모토키요시와 코코카라파인은 산노미야에서 확인한 여섯 곳이 다 쉬어요. 시간은 12월 31일에 공식 페이지에서 봤어요.</p></div></details>
<details><summary>세금 돌려받기와 쿠폰</summary><div class="way"><p>지금은 가게에서 세금을 빼 주지 않아요. 다 내고 공항에서 돌려받아요. 한 가게에서 하루에 세금 빼고 5,000엔 이상 사야 해요.</p>
<ol><li><b>계산할 때 여권 원본을 보여 줘요</b>그 여권 주인이 공항에서 확인받아야 해요.</li>
<li><b>공항에서 짐을 부치기 전에 기계부터 찾아요</b>2터미널 1층에 있어요. 산 물건을 다 들고 가서 여권을 대요. 빨간 화면이 뜨면 옆 세관에 물건을 보여 줘요.</li>
<li><b>돈은 두 가지로 받아요</b>출국 심사를 지나 기계에서 현금으로 받거나, 미리 등록한 카드로 나중에 받아요.</li></ol>
<p><b>쓰지 말고 가져가요</b><br>일본에서 뜯어 쓴 화장품이나 먹은 과자는 돌려받지 못해요. 쓸 건 따로 계산하세요.</p>
<p style="margin:14px 0 12px"><b>마츠모토키요시와 코코카라파인 쿠폰</b><br>1만 엔부터 3%, 3만 엔부터 5%, 5만 엔부터 7% 깎아 줘요. 계산하기 전에 쿠폰 화면을 열어 보여 주세요. 캡처한 건 안 받아요.</p>
<a class="btn" href="https://en.matsumotokiyoshi.net/coupon" target="_blank" rel="noopener">쿠폰 열기</a>
<p style="margin:22px 0 12px"><b>다이코쿠드럭 쿠폰</b><br>세금 빼고 5,000엔부터 3%, 3만 엔부터 5%, 5만 엔부터 8% 깎아 줘요. 쿠폰 모음 사이트에 있는 거라 지금도 되는지는 확실하지 않아요. 물건을 담기 전에 직원에게 쿠폰 화면을 보여 주고 물어보세요.</p>
<a class="btn" href="https://taxfreecoupon.com/30" target="_blank" rel="noopener">다이코쿠 쿠폰 열기</a>
<p style="margin:14px 0 6px">직원에게 보여 줄 말<br><b lang="ja">このクーポンは使えますか？ 免税もできますか？</b><br>이 쿠폰 쓸 수 있나요? 면세도 되나요?</p>
<p style="margin:14px 0 0"><b>다이코쿠 앱 15% 쿠폰</b><br>1월 14일까지 한 번 쓸 수 있어요. 산 것 중 제일 비싼 물건 1개만 15% 깎아 주고, 다른 쿠폰과 같이 못 써요. 제일 비싼 물건이 전체 금액의 5분의 1을 넘으면 3% 쿠폰보다 이득이에요. 매장 포스터의 QR로 앱을 받아요.</p></div></details>`;
function more(){const shut=Object.keys(P).filter(i=>P[i].h.includes('x'));
$('#more').innerHTML=`<h1>더보기</h1>
${wxCard()}${favBox()}
<h2>비행기</h2><div class="card">${FLY.filter(Boolean).map(f=>`<div class="fr"><small>${f[0]}</small><span>${f[1]} <b>${f[2]}</b></span><i>→</i><span>${f[3]} <b>${f[4]}</b></span></div>`).join('')}</div>
${airCard()}
<h2>숙소</h2>${homeCard()}
${shop()}
<h2>챙겨 둘 것</h2>
<details><summary>아리마 온천 한눈에</summary><div class="way">${agList()}</div></details>
<details><summary>아리마 온천 버스</summary><div class="way">${avList()}</div></details>
<details><summary>시티루프 버스 타기</summary><div class="way"><button class="btn" data-gb="c" style="margin-bottom:16px">시티루프 노선 지도에서 보기</button>
<p>초록 선을 따라 한 방향으로만 돌아요. 정류장 번호가 도는 순서예요. 17번 다음은 다시 0번이에요.</p>
<dl class="kv" style="margin:12px 0"><dt>한 번</dt><dd>어른 300엔, 초등학생까지 150엔</dd><dt>하루권</dt><dd>800엔. 포트루프도 탈 수 있어요. 세 번 이상 타면 이득이에요. 24시간이 아니라 그날 하루만 써요. 버스 안에서도 팔아요.</dd><dt>내는 법</dt><dd>앞문으로 타면서 내요. 현금, 교통카드, 비자나 유니온페이 카드 터치. 마스터카드는 안내에 없어요. 거스름돈이 안 나와요.</dd><dt>안 서는 곳</dt><dd>1/3까지 1번 하버랜드(모자이크)는 그냥 지나가요. 17번 포트타워에서 내려 10~15분 걸으세요.</dd></dl>
<p><b>하루 도는 순서</b></p><p>8번 산노미야역 북쪽행에서 타기 → 10번 기타노 이진칸 → 11번 허브엔 로프웨이 → 15번 난킨마치 → 17번 포트타워에서 노을 → 걸어서 모자이크 야경</p>
<p class="sub" style="margin-top:8px">시각은 휴일 시각표예요. 새해에는 길이 막혀서 늦을 수 있어요. 지도의 선은 정류장을 도로로 이은 거라 실제 길과 조금 다를 수 있어요.</p></div></details>
<details><summary>포트루프 버스 타기</summary><div class="way"><button class="btn" data-gb="p" style="margin-bottom:16px">포트루프 노선 지도에서 보기</button>
<p>파란 긴 버스예요. 산노미야에서 바다 쪽을 돌고 와요. 지도의 번호는 산노미야역 앞을 1번으로 놓고 도는 순서예요. 정류장 표지판에는 PL31처럼 적혀 있어서 카드에 같이 적었어요.</p>
<dl class="kv" style="margin:12px 0"><dt>한 번</dt><dd>어른 230엔, 초등학생까지 120엔</dd><dt>하루권</dt><dd>시티루프와 같은 800엔 표로 타요.</dd><dt>내는 법</dt><dd>내릴 때 내요. 교통카드나 카드 터치도 돼요.</dd><dt>안 서는 곳</dt><dd>1/3까지 하버랜드(모자이크)와 신고베역은 그냥 지나가요.</dd><dt>밤</dt><dd>포트타워에서 산노미야로 가는 늦은 버스는 21:10, 21:35, 22:15예요.</dd></dl>
<p>이진칸과 로프웨이는 시티루프, 바다 쪽은 포트루프가 편해요.</p>
<p class="sub" style="margin-top:8px">시각은 휴일 시각표예요. 새해에는 길이 막혀서 늦을 수 있어요. 지도의 선은 정류장을 도로로 이은 거라 실제 길과 조금 다를 수 있어요.</p></div></details>
<details><summary>트래블로그로 현금 뽑기</summary><div class="way"><button class="btn" data-ga style="margin-bottom:16px">세븐일레븐 ATM 지도에서 보기</button>
<p><b>카드 앞면 로고부터 보세요</b><br>마스터카드는 세븐일레븐 ATM에서 수수료가 없다고 알려져 있어요. 유니온페이는 0원이었다는 후기도 있고, 붙을 수 있다는 글도 있어요. 화면에 수수료가 뜨면 취소하세요.</p>
<ol><li><b>카드를 넣고 한국어를 골라요</b></li><li><b>출금을 누르고 비밀번호 4자리를 넣어요</b></li><li><b>금액을 고르고, 엔화로 출금을 골라요</b>원화로 고르면 환율이 나빠질 수 있어요.</li></ol>
<p class="sub">하나머니에 엔화를 미리 채워 두세요. 수수료 이야기는 2024~2025년 기사와 블로그에서 본 거예요.</p></div></details>
<details><summary>시내에서 이동</summary><div><p>산노미야, 모토마치, 난킨마치, 항구는 걸어서 이어져요. 시티루프 버스는 1월 3일까지 하버랜드에 안 서요. 하버랜드는 JR 고베역에서 걸어가세요.</p></div></details>
${taxi()}
<details><summary>가게에서 쓸 말</summary><div>${SAY.map(sayRow).join('')}</div></details>
<details><summary>준비물</summary><div>${CK.map((c,i)=>`<label class="ck"><input type="checkbox" data-ck="${i}" ${S.ck[i]?'checked':''}>${c}</label>`).join('')}</div></details>
<details><summary>새해에 쉬는 곳</summary><div>${shut.map(i=>`<div class="ck"><span style="flex:1">${esc(P[i].n)}</span><span class="x">${P[i].h.map((h,d)=>h==='x'?DAYS[d][0]:'').filter(Boolean).join(', ')}</span></div>`).join('')}<p style="margin-top:12px"><b>3일 내내 쉬어요</b><br>엄마 카드: 프로인드리브, 그릴 잇페이 산노미야점, 고베시립박물관, 고베해양박물관</p><p style="margin-top:8px">저장한 릴스: hibi, 카페 앤섬, 그릴 주지야, 고항야, 바 딜런, 서서 마시는 반, 카와안, 더 북 엔드(사진집 책방), 에디션 시(티셔츠와 가방 프린팅), 타카타야 쿄점(오뎅), 고에몬(술집), 키토(KIITO, 디자인 전시관), 고베시립박물관, 고베해양박물관</p><p style="margin-top:8px">그 밖에: 그릴 스에마츠, 요쇼쿠노 아사히, 모토마치 산토스, 토어로드 델리카테센, 히로시게 규동, 아카만 교자, 효고현립미술관</p></div></details>
<details><summary>폰에 앱으로 깔기</summary><div><p>아이폰은 사파리에서 공유 버튼, 「홈 화면에 추가」. 안드로이드는 크롬 메뉴에서 「홈 화면에 추가」.</p><p class="sub" style="margin-top:8px">사파리와 홈 화면 앱은 저장이 따로라서, 깔고 나서 쓰기 시작하세요. 글과 사진은 인터넷이 끊겨도 보여요.</p></div></details>
<p class="sub">구글과 타베로그 별점, 시간, 후기 요약은 2026년 12월 31일 기준이에요. 아리마와 나중에 넣은 가게의 타베로그 점수는 1월 2일에 봤어요. 후기 요약은 가게마다 구글 9개쯤, 타베로그 8개쯤을 읽고 줄인 거라 전부를 대표하진 않아요. 가게 사진은 구글 지도 이용자 사진, 상품 사진은 제조사와 판매처 사진이에요.</p>`}

const A={...P,...Q,...T,...AV};for(const i in T)T[i].e='🏧',T[i].h=['?','?','?'],T[i].sn=T[i].o==='24'?'24시간':T[i].o==='?'?'ATM':T[i].o+'부터';
// ── 지도. 핀은 이모지, 겹치면 하나로 묶고 +숫자, 이름은 자리가 있을 때만 붙인다
let M,LG,MEP,MEC,foc=null,msel=null,mids=[],deckIds=[];
const STN=[['산노미야역',34.6949,135.1951],['모토마치역',34.6896,135.1872],['고베역',34.6793,135.1783],['신고베역',34.7061,135.1959],['고베공항',34.6373,135.2291]];
const js=u=>new Promise((ok,no)=>{const e=document.createElement('script');e.src=u;e.onload=ok;e.onerror=no;document.head.append(e)});
async function base(){let old=false;const osm=()=>{if(old)return;old=true;L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,className:'soft',attribution:'© OpenStreetMap'}).addTo(M)};
try{await js('lib/maplibre-gl.js');await js('lib/leaflet-maplibre-gl.js');const st=await(await fetch('lib/style.json')).json(),g=L.maplibreGL({style:st,interactive:false,attribution:'© OpenFreeMap © OpenMapTiles © OpenStreetMap'}).addTo(M),m=g.getMaplibreMap();let up=false;m.on('load',()=>up=true);m.on('error',()=>{if(!up&&!old){osm();M.removeLayer(g)}})}catch{osm()}}
const wide=(()=>{const c=document.createElement('canvas').getContext('2d');return t=>{c.font='700 13px -apple-system,"Apple SD Gothic Neo","Noto Sans KR",sans-serif';return Math.ceil(c.measureText(t).width)+4}})();
const short=n=>n.split(' · ')[0].replace(/ (본점|산노미야|이쿠타로드|모자이크점|산플라자점)$/,'').replace(/^아리마 온천 /,'');
const pri=i=>i===msel?1e6:i==='_h'?1e5:A[i].k==='avb'?9e3-(i==='v_go'?0:1):A[i].k==='atm'?50-far(STAY.ll,A[i].ll):(S.fav[i]?1e4:0)-(rank(i)?3e4:0)-(A[i].h[day]==='x'?1e3:0)+A[i].st*Math.log10(A[i].cn+10);
const homeCard=()=>`<div class="card home"><span class="nm">🏨 ${esc(STAY.n)}<small lang="ja">${STAY.j}</small><small>${STAY.t}</small></span><a class="go" href="${hotelGo()}" target="_blank" rel="noopener">숙소로</a></div>`;
// 세븐일레븐 ATM 카드. 사진 없이 여는 시간과 거리, 길찾기만
const atmCard=i=>{const p=T[i];return`<div class="card home"><span class="nm">🏧 ${p.n}<small>${p.o==='24'?'24시간':p.o==='?'?'시간 확인 필요':`아침 ${p.o}에 열어요`}${near(i)?` · 숙소에서 걸어서 ${walk(p)}분쯤`:''}</small>${p.q?'<small>안에 ATM이 있는지는 확인 못 했어요</small>':''}</span><a class="go" href="https://www.google.com/maps/dir/?api=1&destination=${ll2(p.ll)}&destination_place_id=${p.p}&travelmode=walking" target="_blank" rel="noopener">길찾기</a></div>`};
// 순환버스 둘. no = 1/3까지 안 서는 정류장(배열 자리), k = 화면 번호에 더하는 수
const LINE={c:{...BUS,nm:'시티루프',fee:300,k:0,co:'#1f8a4c',cl:'',no:[1]},p:{...PORT,nm:'포트루프',fee:230,k:1,co:'#2447a8',cl:'pt',no:[7,14]}},BL=()=>LINE[MF.bus]||LINE.c;
// 정류장 카드
const bhm=v=>(v/60|0)+':'+String(v%60).padStart(2,'0'),bno=i=>i?.startsWith?.('_b')?+i.slice(2):-1;
const busCard=n=>{const B=BL(),p=B.s[n],N=B.s.length,off=B.no.includes(n),now=new Date(Date.now()+324e5),trip=now.toISOString().slice(0,9)==='2027-01-0'&&now.getUTCDate()<4,m=now.getUTCHours()*60+now.getUTCMinutes(),nx=p.t.filter(v=>v>=m).slice(0,4),step=k=>{let i=(n+k+N)%N;while(B.no.includes(i))i=(i+k+N)%N;return i},a=step(-1),z=step(1);
return`<div class="card busc"><div class="bh"><em class="${off?'no':B.cl}">${n+B.k}</em><span class="nm">${p.b}<small lang="ja">${p.j}${p.c?' · '+p.c:''}</small></span><a class="go" href="https://www.google.com/maps/dir/?api=1&destination=${ll2(p.ll)}&travelmode=walking" target="_blank" rel="noopener">길찾기</a></div>${p.x?`<p>${p.x}</p>`:''}${off?`<p class="bt"><b>1/3까지 안 서요.</b> ${p.b==='하버랜드'?'포트타워에서 내려 걸어가세요.':'지하철이나 시티루프를 타세요.'}</p>`:`<p class="bt">${trip?nx.length?`다음 버스 <b>${bhm(nx[0])}</b>${nx.slice(1).map(v=>', '+bhm(v)).join('')}`:'오늘 버스는 끝났어요':`첫차 <b>${bhm(p.t[0])}</b>`} · 막차 ${bhm(p.t.at(-1))}</p>`}<div class="two"><button class="go" data-bs="${a}">◀ ${a+B.k} ${B.s[a].b}</button><button class="go" data-bs="${z}">${z+B.k} ${B.s[z].b} ▶</button></div></div>`};
const busPick=(n,pan)=>{msel='_b'+n;deck([msel]);mfold(false);paint();const y=M.latLngToContainerPoint(BL().s[n].ll),sz=M.getSize();if(pan||y.y>sz.y-270)M.panTo(M.unproject(M.project(BL().s[n].ll).add([0,70])))};
function busPaint(z,box,hit){const B=BL();const ln=(c,w)=>L.polyline(B.g,{interactive:false,color:c,weight:w,opacity:.95}).addTo(LG);ln('#fff',9);ln(B.co,5);
for(const l of B.g){const q=l.map(c=>M.project(c,z)),d=q.map((a,i)=>i?Math.hypot(a.x-q[i-1].x,a.y-q[i-1].y):0),sum=d.reduce((a,b)=>a+b,0);if(sum<56)continue;let r=sum/2,i=1;while(i<q.length-1&&r>d[i])r-=d[i++];const a=q[i-1],b=q[i],k=d[i]?r/d[i]:0,deg=Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI;
L.marker(M.unproject([a.x+(b.x-a.x)*k,a.y+(b.y-a.y)*k],z),{interactive:false,keyboard:false,zIndexOffset:2500,icon:L.divIcon({className:'',iconSize:[16,16],iconAnchor:[8,8],html:`<div class="barr ${B.cl}" style="transform:rotate(${deg}deg)">➤</div>`})}).addTo(LG)}
const ps=B.s.map(p=>M.project(p.ll,z)),sn=bno(msel),vb=M.getPixelBounds();ps.forEach(q=>box.push([q.x-12,q.y-12,q.x+12,q.y+12,null]));
const ord=[sn,...(MF.bus==='p'?[0,5,9,8,4,13,14]:[8,13,10,11,17,16,15,0,1]),...ps.keys()].filter((n,i,a)=>n>=0&&a.indexOf(n)===i);
for(const n of ord){const p=B.s[n],q=ps[n],w=wide(p.b)+4,on=n===sn;let lab='';const cs=[['r',[q.x+14,q.y-9,q.x+14+w,q.y+9]],['l',[q.x-14-w,q.y-9,q.x-14,q.y+9]],['b',[q.x-w/2,q.y+13,q.x+w/2,q.y+30]],['t',[q.x-w/2,q.y-30,q.x+w/2,q.y-13]]],off=a=>a[1][0]<vb.min.x+4||a[1][2]>vb.max.x-4;for(const[c,b]of[...cs.filter(a=>!off(a)),...cs.filter(off)])if(!hit(b)){box.push([...b,null]);lab=c;break}if(on&&!lab)lab='b';
L.marker(p.ll,{title:`${n+B.k}번 ${p.b}`,zIndexOffset:on?5500:3000,icon:L.divIcon({className:'',iconSize:[30,30],iconAnchor:[15,15],html:`<div class="bst ${B.no.includes(n)?'no':B.cl} ${on?'on':''}"><i>${n+B.k}</i>${lab?`<b class="${lab}">${p.b}</b>`:''}</div>`})}).on('click',()=>busPick(n)).addTo(LG)}}
function deck(ids){deckIds=ids;$('#mc').innerHTML=ids.length?`${ids.length>1?`<p class="cnt">이 자리에 ${ids.length}곳 · 옆으로 넘기세요</p>`:''}<div class="deck">${ids.map(i=>i==='_h'?homeCard():bno(i)>=0?busCard(bno(i)):T[i]?atmCard(i):AV[i]?avCard(i):card(i)).join('')}</div>`:''}
function paint(){if(!M)return;LG.clearLayers();const z=M.getZoom(),ll=i=>i==='_h'?STAY.ll:A[i].ll,all=[...mids,'_h'].sort((a,b)=>pri(b)-pri(a)),lead=[];
for(const id of all){const q=M.project(ll(id),z);let n=null,nd=id==='_h'||id===msel||pri(id)>5e3?15:38;const sh=A[id]?.k==='shop';for(const g of lead){const d=Math.hypot(g.q.x-q.x,g.q.y-q.y);if(d<(sh===(A[g.id]?.k==='shop')?nd:Math.min(nd,20))){nd=d;n=g}}n?n.m.push(id):lead.push({id,q,m:[id]})}
const box=lead.map(g=>[g.q.x-18,g.q.y-18,g.q.x+18,g.q.y+18,g]),hit=(b,own)=>box.some(o=>o[4]!==own&&b[0]<o[2]&&b[2]>o[0]&&b[1]<o[3]&&b[3]>o[1]);
if(MF.bus)busPaint(z,box,hit);
if(z>=13.5)for(const id of mids){const p=A[id];if(!p.ln)continue;const on=id===msel,pick=()=>tap({id,m:[id]});
p.ln.forEach((l,n)=>{if(n&&p.ld&&!on)return;const dash=n&&p.ld?{dashArray:'2 9'}:{};L.polyline(l,{interactive:false,color:'#fff',weight:on?11:7,opacity:on?.95:.6}).addTo(LG);L.polyline(l,{interactive:false,color:on?'#d2452f':'#1f6fb0',weight:on?6:4,opacity:on?1:.55,...dash}).addTo(LG);L.polyline(l,{weight:24,opacity:0,bubblingMouseEvents:false}).on('click',pick).addTo(LG)});
if(on){const ends=[['시작',p.ls,p.ln[0][0]],['끝',p.le,p.ln[0].at(-1)]].map(([t,s,c])=>{const e=short(s).replace(/ \(.*\)$/,'');return{t,e,c,q:M.project(c,z),w:wide(t+' '+e)+24}}),tight=Math.abs(ends[0].q.x-ends[1].q.x)<(ends[0].w+ends[1].w)-60;
// 이름표는 선 안쪽으로 붙여 화면 밖으로 안 나가게, 선이 짧으면 하나는 아래로
ends.forEach((n,k)=>{const west=n.q.x<=ends[1-k].q.x,low=tight&&k,x=west?-30:30-n.w,y=low?12:-38;box.push([n.q.x+x,n.q.y+y,n.q.x+x+n.w,n.q.y+y+28,null],[n.q.x-9,n.q.y-9,n.q.x+9,n.q.y+9,null]);L.marker(n.c,{interactive:false,keyboard:false,zIndexOffset:7000,icon:L.divIcon({className:'',iconSize:[0,0],html:`<div class="end" style="${west?'left':'right'}:-30px;top:${low?12:-36}px"><b>${n.t}</b> ${esc(n.e)}</div><div class="dot"></div>`})}).addTo(LG)})}}
const v=M.getPixelBounds(),cut=b=>b[2]>v.min.x&&b[0]<v.max.x&&(b[0]<v.min.x+4||b[2]>v.max.x-4);const stn=()=>{for(const[n,a,o]of STN){const q=M.project([a,o],z),w=wide(n)/2+7;for(const dy of[0,-30,30,-52,52]){const b=[q.x-w,q.y+dy-11,q.x+w,q.y+dy+11,null];if(!hit(b)){box.push(b);L.marker([a,o],{interactive:false,keyboard:false,zIndexOffset:-2000,icon:L.divIcon({className:'',iconSize:[0,0],html:`<div class="stn" style="top:${dy}px">${n}</div>`})}).addTo(LG);break}}}};
lead.forEach((g,k)=>{if(k===1||lead.length===1&&!k)stn();const p=A[g.id],nm=p?(p.sn||short(p.n))+(p.h[day]==='x'?' 휴무':''):'숙소',w=wide(nm),{x,y}=g.q;
const cs=[['b',[x-w/2,y+19,x+w/2,y+36]],['r',[x+20,y-9,x+20+w,y+9]],['l',[x-20-w,y-9,x-20,y+9]],['t',[x-w/2,y-36,x+w/2,y-19]]];for(const[c,b]of[...cs.filter(a=>!cut(a[1])),...cs.filter(a=>cut(a[1]))]){if(!hit(b,g)&&!(c==='t'&&g.m.length>1)){box.push([...b.slice(0,4),null]);g.lab=c;break}}
if(!g.lab&&g.id===msel)g.lab='b';
const cls=p?`${p.k} ${p.h[day]==='x'?'shut':''} ${rank(g.id)?'dim':''} ${S.fav[g.id]?'fav':''}`:'home',n=g.m.length;
L.marker(ll(g.id),{title:nm+(n>1?` 외 ${n-1}곳`:''),zIndexOffset:g.id===msel?5000:2000-k*20,icon:L.divIcon({className:'',iconSize:[40,40],iconAnchor:[20,20],html:`<div class="pin ${cls} ${g.id===msel?'sel':''}"><i>${p?p.e:'🏨'}</i>${n>1?`<u>+${n-1}</u>`:''}${g.lab?`<b class="${g.lab}">${esc(nm)}</b>`:''}</div>`})}).on('click',()=>tap(g)).addTo(LG)})}
// 많이 겹친 곳은 확대해서 풀고, 몇 곳 안 되거나 더 못 푸는 곳은 카드로 넘겨 본다
function tap(g){const b=L.latLngBounds(g.m.map(i=>i==='_h'?STAY.ll:A[i].ll)),z=M.getZoom();if(g.m.length>4&&z<17){msel=null;deck([]);M.flyTo(b.getCenter(),Math.min(18,Math.max(z+1.5|0,M.getBoundsZoom(b,false,[60,160]))),{duration:.5});return}msel=g.id;deck(g.m);mfold(false);paint();if(A[g.id]?.ln&&g.m.length===1){fitLn(A[g.id]);return}const y=M.latLngToContainerPoint(g.id==='_h'?STAY.ll:A[g.id].ll).y,lim=M.getSize().y-240;if(y>lim)M.panBy([0,y-lim])}
// 거리는 처음부터 끝까지 한 화면에 들어오게
const fitLn=(p,a=true)=>M.fitBounds(p.ln[0],{paddingTopLeft:[52,$('#mf').getBoundingClientRect().height+85],paddingBottomRight:[52,215],maxZoom:17,animate:a});
function map(stay){if(!window.L){$('#lm').textContent='지도를 불러오지 못했어요';return}
if(!M){M=L.map('lm',{zoomControl:false,zoomSnap:.25,maxZoom:19,minZoom:8}).setView([34.6895,135.19],14);base();LG=L.layerGroup().addTo(M);M.on('click',()=>{msel=null;deck([]);mfold(false);paint()});M.on('zoomend',paint);M.on('moveend',cnt)}
mids=picked();mbar();
if(stay===true){deck(deckIds);paint();return}
const fc=foc;foc=null;msel=fc;deck(fc?[fc]:[]);if(fc)mfold(false);setTimeout(()=>{M.invalidateSize();if(fc&&A[fc].ln)fitLn(A[fc],false);else if(fc)M.setView(A[fc].ll,17,{animate:false});else fit();paint();cnt()},60)}
// 고르기: 불 켜진 것만 지도에 보인다. null = 전부, 빈 Set = 그 줄 끔
const EC=[['스테이크·고기','🥩'],['스시','🍣'],['양식','🍛'],['밥·일식','🍚'],['면·만두','🍜'],['카페·빵','☕'],['술·안주','🍶']],GN=['산노미야','모토마치','항구','기타노','산 위','아리마','멀리'];
// 쇼핑은 건물과 가게(1/2 본인). 드럭스토어와 돈키호테는 더보기 버튼으로만 켠다(dr)
const SC=[['백화점·쇼핑몰','🏬'],['상점가·가게','🛍️']],SK2=Object.fromEntries(['mint','gallery','daimaru','umie','mosaic','bal','outlet'].map(i=>[i,SC[0][0]]).concat(['centergai','motomachi','sakae','humanmade','antik','visvim','loft','mitsumori'].map(i=>[i,SC[1][0]])));
const MF={dr:false,eat:null,do:null,shop:null,g:null,fav:false,op:false,in:false,atm:false,bus:false,av:false};let mopen=true;
const ALL={eat:EC.map(x=>x[0]),do:[],shop:SC.map(x=>x[0]),g:GN.map((_,j)=>String(j))};
const lit=(k,v)=>!!MF[k]&&MF[k].has(v);
const picked=()=>{const gs=MF.g&&[...MF.g].flatMap(n=>G[+n][2]);return Object.keys(A).filter(i=>{const p=A[i];if(p.k==='avb')return MF.av;if(p.k==='atm')return MF.atm&&(!gs||gs.includes(p.a));if(Q[i]&&!MF.dr)return false;const k=SK2[i]?'shop':p.k;return(Q[i]||!MF[k]||MF[k].has(SK2[i]||p.c))&&(!gs||gs.includes(p.a))&&(!MF.fav||S.fav[i]&&!rank(i))&&(!MF.op||p.h[day]!=='x')&&(!MF.in||p.in)})};
const mclear=()=>{MF.eat=MF.do=MF.shop=MF.g=null;MF.fav=MF.op=MF.in=MF.atm=MF.bus=MF.av=MF.dr=false};
// ATM만 보기. 다른 핀을 다 끄고 숙소(위치를 받았으면 내 위치) 둘레부터
const atmOnly=()=>{mclear();MF.eat=new Set();MF.do=new Set();MF.shop=new Set();MF.atm=true},atmView=()=>{const h=pos&&far(pos,STAY.ll)<4?pos:STAY.ll;M.setView(h,16,{animate:false})};
// 버스 노선만 보기. 가게 핀은 끄고 노선과 정류장만. 노선은 한 번에 하나
const busOnly=v=>{atmOnly();MF.atm=false;MF.bus=v},avOnly=()=>{atmOnly();MF.atm=false;MF.av=true};
// 전부가 켜져 있을 때 하나를 누르면 그것만 남고, 그다음부터는 더하고 뺀다. 다 켜지면 전부로 모인다. 동네는 다 끄면 전부로 돌아간다
function flip(k,v){if(v==='*'){MF[k]=MF[k]||k==='g'?null:new Set();return}
if(!MF[k]){MF[k]=new Set([v]);return}MF[k].has(v)?MF[k].delete(v):MF[k].add(v);if(MF[k].size===ALL[k].length||k==='g'&&!MF[k].size)MF[k]=null}
const mfold=v=>{if(mopen!==v){mopen=v;mbar()}};
function mbar(){const ch=(k,v,t,on)=>`<button class="mch ${on?'on':''}" data-m${k}="${v}" aria-pressed="${on}">${on?'✓ ':''}${t}</button>`,any=MF.dr||MF.bus||MF.atm||MF.av||MF.eat||MF.do||MF.shop||MF.g||MF.fav||MF.op||MF.in;
const row=(k,a)=>ch('p',k+':*','전부',!MF[k])+a.map(x=>ch('p',k+':'+x[0],x[1],lit(k,x[0]))).join('');
const nm={eat:'먹기',shop:'쇼핑'},sm=k=>k==='do'?MF.do?[]:['🎡 놀 곳']:MF[k]?[...({eat:EC,shop:SC})[k]].filter(x=>MF[k].has(x[0])).map(x=>x[1]+' '+x[0]):[nm[k]+' 전부'];
const sum=[...(MF.eat||MF.do||MF.shop?[...sm('eat'),...sm('do'),...sm('shop')]:['전부']),MF.dr?'💊 드럭스토어, 돈키호테':'',MF.bus?'🚌 '+BL().nm:'',MF.av?'🚌 아리마 버스':'',MF.atm?'🏧 세븐일레븐 ATM':'',...(MF.g?[...MF.g].sort().map(n=>GN[+n]):[]),MF.op?'여는 곳만':'',MF.in?'실내만':'',MF.fav?'♥만':''].filter(Boolean).join(', ');
const sx=$$('#mf .sl').map(e=>e.scrollLeft);$('#mf').innerHTML=mopen?`<div class="mr"><small>먹기</small><div>${row('eat',EC.map(x=>[x[0],x[1]+' '+x[0]]))}</div></div>
<div class="mr"><small>쇼핑</small><div>${row('shop',SC.map(x=>[x[0],x[1]+' '+x[0]]))}</div></div>
<div class="mr"><small>그 외</small><div>${ch('p','do:*','🎡 놀 곳',!MF.do)}${ch('a','1','🏧 세븐일레븐 ATM',MF.atm)}</div></div>
<div class="mr"><small>날짜</small><div class="sl">${DAYS.map((d,j)=>ch('d',j,d[0],j===day)).join('')}${ch('o','1','여는 곳',MF.op)}${ch('i','1','실내',MF.in)}${ch('f','1','♥',MF.fav)}</div></div>
<div class="mf2"><button data-mx ${any?'':'disabled'}>↺ 처음으로</button><button data-mo>접기 ▲</button></div>`:`<button class="msum" data-mo><span>${esc(sum)} · ${DAYS[day][0]}</span><b>고르기 ▼</b></button>`;$$('#mf .sl').forEach((e,n)=>e.scrollLeft=sx[n]||0)}
const pad=()=>{const h=$('#mf').getBoundingClientRect().height+34;return{paddingTopLeft:[30,h+10],paddingBottomRight:[30,38],maxZoom:17}};
const near=i=>Math.abs(A[i].ll[0]-34.69)<.03&&Math.abs(A[i].ll[1]-135.19)<.03;
// 시내에 있는 곳부터 맞춰 보여 주고, 먼 곳은 「다 보기」로
function fit(every){if(MF.bus&&!mids.length){M.fitBounds(BL().g.flat(),{...pad(),animate:false});return}const c=mids.filter(near),a=every||MF.g||MF.fav||!c.length?mids:c;if(a.length)M.fitBounds(a.map(i=>A[i].ll),{...pad(),animate:false})}
function mePaint(){if(!M||!pos)return;if(!MEP){MEC=L.circle(pos,{radius:GEO.acc,stroke:false,fillColor:'#1a73e8',fillOpacity:.13,interactive:false}).addTo(M);MEP=L.marker(pos,{icon:L.divIcon({className:'',html:'<div class="mep"><b>나</b></div>',iconSize:[24,24],iconAnchor:[12,12]}),interactive:false,keyboard:false,zIndexOffset:30000}).addTo(M);M.on('dragstart',()=>{GEO.f=false})}
MEP.setLatLng(pos);MEC.setLatLng(pos).setRadius(GEO.acc);if(GEO.f)M.panTo(pos)}
function cnt(){if(!M)return;if(MF.bus&&!mids.length){$('#mn').innerHTML=`🚌 번호 순서로 돌아요 · 한 번 ${BL().fee}엔`;$('#mn').disabled=true;return}const b=M.getBounds(),out=mids.filter(i=>!b.contains(A[i].ll)).length;$('#mn').innerHTML=mids.length?`${mids.length}곳${out?` · 화면 밖 ${out}곳 <u>다 보기</u>`:''}`:(MF.eat&&!MF.eat.size&&MF.do&&!MF.do.size&&MF.shop&&!MF.shop.size?'다 꺼져 있어요':'맞는 곳이 없어요')+' <u>처음으로</u>';$('#mn').disabled=!!mids.length&&!out}
function refil(){mids=picked();msel=null;deck([]);mbar();const b=M.getBounds();if(MF.g||MF.fav||mids.length<=10||!mids.some(i=>b.contains(A[i].ll)))fit();paint();cnt()}

// 쇼핑 모아보기(1/2 밤 본인 요청). 값은 브랜드 온라인몰에서 1/2에 본 것, 세일은 건물 공식 공지
// id, 이름, 원래 이름, 분위기, [건물, 층, 매장 세일], 매장 사진, 온라인몰, [옷 사진, 이름, 값, 할인%, 1=온라인 품절]
const SB=[
["polo","폴로 랄프로렌","POLO RALPH LAUREN","꽈배기 니트, 셔츠, 곰 그림 옷",[["bal","별관",""],["gallery","3층",""],["daimaru","4층","1/3 세일 시작"]],["s_polo2","s_polo1","f_g5"],"https://mitsui-shopping-park.com/ec/search?brandId=51100",[["s_polo_3","케이블 니트 가디건",26180,30,1],["s_polo_1","폴로 베어 맨투맨",42900,0,1],["s_polo_2","옥스퍼드 셔츠(남성)",18480,30],["s_polo_0","폴로 베어 집업 후디(남성)",50600,0],["s_polo_7","가죽 작은 토트",56980,30],["s_polo_8","폴로 베어 모자",15400,0,1]]],
["iena","이에나","IENA","색이 예쁜 프렌치풍 니트와 코트",[["mint","3층 르돔",""]],["f_mledome2"],"https://baycrews.jp/brand/detail/iena",[["s_iena_10","색 고운 브이넥 니트",13860,30],["s_iena_13","분홍 보송 니트",7315,30],["s_iena_6","연분홍 맨투맨",13090,30],["s_iena_5","보아 재킷",25410,30],["s_iena_8","짧은 더블 코트",44660,30],["s_iena_11","파란 터틀 니트",15400,30]]],
["snidel","스나이델","SNIDEL","리본, 트위드, 치마가 많은 여성스러운 옷",[["daimaru","3층","1/3 세일 시작"]],["f_g37"],"https://usagi-online.com/brand/snidel/search?sst1=3",[["s_snidel_11","리본 타이 가디건",11165,30],["s_snidel_13","짧은 니트 재킷",14322,30],["s_snidel_12","트위드 원피스",13860,30],["s_snidel_2","체크 미니스커트",8624,30],["s_snidel_5","리본 벨로아 톱",9779,30],["s_snidel_1","누빔 코트",24486,30]]],
["frayid","프레이 아이디","FRAY I.D","꽃무늬 원피스와 코트. 조금 더 어른스러워요",[["daimaru","3층","1/3 세일 시작"]],[],"https://usagi-online.com/brand/frayid/search?sst1=3",[["s_frayid_10","분홍 보송 가디건",11880,40],["s_frayid_9","페플럼 블라우스",17710,30],["s_frayid_11","꽃무늬 원피스",13750,50],["s_frayid_7","꽃무늬 겹원피스",12650,50],["s_frayid_13","벨로아 블라우스",17710,30],["s_frayid_5","하늘색 코트",37730,30]]],
["ropi","로페 피크닉","ROPÉ PICNIC","값이 착하고 단정한 프렌치풍 옷",[["umie","사우스몰 2층","세일 상품 최대 50%"]],["f_u209e"],"https://www.junonline.jp/rope-picnic/",[["s_ropi_0","빨간 보트넥 니트",3842,30],["s_ropi_1","꽈배기 가디건",3993,33],["s_ropi_4","타이 블라우스",3842,30],["s_ropi_3","하이넥 니트",3842,30],["s_ropi_8","울 코트",21890,0],["s_ropi_10","체크 피코트",12100,0]]],
["ss","스픽 앤 스팬","Spick & Span","편하게 매일 입는 니트와 바지",[["mint","2층",""]],["f_mspickandspan2"],"https://baycrews.jp/brand/detail/spickandspan",[["s_ss_8","줄무늬 니트",13200,20],["s_ss_3","단추 달린 니트",16170,30],["s_ss_9","빨간 터틀 니트",12320,30],["s_ss_1","회색 바지",11550,30],["s_ss_12","카멜 짧은 재킷",32340,30],["s_ss_2","베이지 짧은 코트",39600,0]]],
["celford","셀포드","CELFORD","하객룩 느낌의 원피스와 가디건",[["daimaru","3층","1/3 세일 시작"]],[],"https://usagi-online.com/brand/celford/search?sst1=3",[["s_celford_4","레이스 깃 가디건",13860,30],["s_celford_9","분홍 니트 원피스",18172,30],["s_celford_5","니트 원피스 세트",19250,30],["s_celford_6","털 밑단 재킷",19250,30],["s_celford_10","줄무늬 레이스 톱",10560,40],["s_celford_7","흰 긴 코트",27720,30]]],
["js","저널 스탠다드","JOURNAL STANDARD","편한 캐주얼과 겉옷",[["mint","3층",""]],["f_mjournalstandard2"],"https://baycrews.jp/brand/detail/journalstandard",[["s_js_2","아가일 가디건",15400,0],["s_js_3","레이스 소매 니트",8470,30],["s_js_12","보송한 회색 니트",9240,30],["s_js_7","숄 달린 니트",11550,30],["s_js_11","가죽 느낌 재킷",20790,30],["s_js_1","더블 피코트",47740,30]]],
["nol","노리즈","NOLLEY'S","파스텔 니트, 단정한 출근복",[["daimaru","3층","1/3 세일 시작"]],["f_g41"],"https://nolleys-mall.jp/",[["s_nol_2","분홍 하이넥 니트",9900,40],["s_nol_9","분홍 니트",11550,30],["s_nol_0","민트 브이넥 니트",19360,20],["s_nol_6","흰 가디건",17820,40],["s_nol_3","따뜻한 바지",13090,30],["s_nol_5","벨트 긴 코트",51590,30]]],
["ua","유나이티드 애로우즈","UNITED ARROWS","깔끔한 편집숍 옷",[["mint","2층","30~40% 세일"],["daimaru","3층","1/3 세일 시작"]],["f_mua2","f_g45"],"",[["s_uar_2","케이블 니트 원피스",0,30],["s_uar_4","브이넥 니트 원피스",0,30],["s_uar_3","폴로 니트 원피스",0,30],["s_uar_0","프릴 블루종",0,40]]],
["ur","어반 리서치","URBAN RESEARCH","값이 부담 적은 일상복과 소품",[["mint","3층","30%부터 세일"]],["f_murbanresearch2"],"",[["s_mall_12","민트 니트",3960,60],["s_mall_5","긴 원피스",10285,45],["s_mall_11","플레어 치마",3168,60],["s_mall_2","보송한 재킷",6534,34],["s_mall_0","후드 패딩",11880,40],["s_mall_7","숄 달린 코트",35640,40]]],
["plage","플라주","Plage","여유 있는 핏의 차분한 옷",[["mint","2층",""]],["f_mplage2"],"https://baycrews.jp/brand/detail/plage",[["s_plage_2","브이넥 니트",22330,30],["s_plage_12","체크 재킷",46200,30],["s_plage_4","집업 니트",23100,30],["s_plage_9","플레어 치마",17710,30],["s_plage_0","맨투맨",9240,30],["s_plage_6","보아 후드 재킷",26400,20]]],
["ships","쉽스","SHIPS","기본 니트와 바지가 좋은 편집숍",[["daimaru","3층","1/3 세일 시작"]],["f_g35"],"https://www.shipsltd.co.jp/search.aspx?price_type=1&label=shipsforwomen",[["s_ships_0","하늘색 니트",13860,30],["s_ships_6","골지 가디건",9625,30],["s_ships_1","줄무늬 하이넥 니트",9240,40],["s_ships_4","코듀로이 바지",12705,30],["s_ships_5","울 코트",35420,30]]],
["tl","투모로우랜드","TOMORROWLAND","색이 차분한 니트와 치마. 발시 옷이에요",[["daimaru","3층","1/3 세일 시작"]],["f_g42"],"https://store.tomorrowland.co.jp/products/?sale_flg=1&gender=10",[["s_tl_1","깃 달린 니트",14630,30],["s_tl_6","초록 플레어 치마",14630,30],["s_tl_9","주름 치마",16170,30],["s_tl_7","긴 원피스",23100,30],["s_tl_11","짧은 퍼 코트",29260,30],["s_tl_13","후드 재킷",26180,30]]],
["ed","에디션","Edition","군더더기 없는 어른 옷. 투모로우랜드 계열",[["bal","별관",""]],["s_edition1","s_edition2"],"https://store.tomorrowland.co.jp/products/?gender=10&brand=Edition",[["s_edi_4","보트넥 니트",21560,30],["s_edi_8","깃 달린 니트",15400,30],["s_edi_7","긴 치마",23100,30],["s_edi_19","파란 셔츠",39600,0],["s_edi_1","갈색 니트",28600,0],["s_edi_9","검정 재킷",47740,30]]],
["shz","더 신존","THE SHINZONE","데님과 바지가 유명한 일본 브랜드",[["gallery","5층",""]],["f_bshinzone2"],"https://shinzone.com/collections/26aw-specialprice",[["s_shz_5","빨간 반집업 니트",29700,40],["s_shz_9","와플 니트",17160,40],["s_shz_7","캐시미어 니트",39600,40],["s_shz_3","코듀로이 바지",16500,40],["s_shz_8","데님",20460,40],["s_shz_1","스웨이드 깃 다운 재킷",42900,40]]],
["pique","젤라토 피케","gelato pique","보들보들한 잠옷과 집에서 입는 옷",[["daimaru","3층","1/3 세일 시작"],["gallery","5층",""]],["f_g36"],"https://usagi-online.com/brand/gelatopique/search?sst1=3",[["s_pique_8","줄무늬 잠옷 세트",8547,30],["s_pique_9","줄무늬 후드 세트",9240,30],["s_pique_1","줄무늬 후드",5544,30],["s_pique_7","고양이 무늬 잠옷",5313,30],["s_pique_4","리본 무늬 세트",9009,30],["s_pique_11","리본 니트 세트",10626,30]]],
["doors","어반 리서치 도어스","URBAN RESEARCH DOORS","자연스러운 일상복과 생활 소품",[["umie","사우스몰 1층","울 롱코트 30% 세일"]],["f_u18e"],"https://www.urban-research.jp/",[["s_doors_0","자수 가디건",9900,0],["s_doors_2","프릴 깃 블라우스",9350,0],["s_doors_4","레이스 깃 니트",10450,0],["s_doors_3","셔츠",9350,0],["s_doors_5","누빔 코트",25300,0],["s_doors_6","허리 조인 코트",16500,0]]],
["typy","차오패닉 티피","CIAOPANIC TYPY","값이 싼 편한 캐주얼",[["umie","사우스몰 2층",""]],["f_u252e"],"https://www.palcloset.jp/display/display/?b=typy&sale_type=002&g=1",[["s_typy_0","도톰한 가디건",3465,30],["s_typy_3","레오파드 누빔 재킷",10010,30],["s_typy_5","프릴 후드 집업",4851,30],["s_typy_7","카고 긴 치마",3465,50],["s_typy_9","조끼",4620,30],["s_typy_10","브이넥 니트",3300,50]]],
["deux","두지엠 클라스","Deuxieme Classe","힘 뺀 어른 캐주얼. 비싼 편",[["mint","2층",""]],["f_mdeuxiemeclasse2"],"https://baycrews.jp/brand/detail/deuxiemeclasse",[["s_deux_10","골드 단추 가디건",38500,30],["s_deux_1","와이드 바지",31900,0],["s_deux_3","민트 셔츠",30800,0],["s_deux_13","무늬 긴 치마",42240,20],["s_deux_2","터틀넥 니트",45100,0],["s_deux_6","짧은 패딩",61600,20]]],
["the","띠어리","Theory","군더더기 없는 재킷, 바지, 니트",[["daimaru","3층","1/3 세일 시작"],["gallery","3층",""]],["f_btheory1"],"https://www.theory.co.jp/styling/sale_edit/",[["s_the_10","브이넥 니트",18480,30],["s_the_8","연분홍 하이넥 니트",20790,30],["s_the_1","꽈배기 터틀넥",36960,30],["s_the_9","집업 가디건",30030,30],["s_the_13","흰 퍼 재킷",43120,30],["s_the_0","짧은 울 재킷",53130,30]]],
["lauren","로렌 랄프 로렌","LAUREN RALPH LAUREN","폴로보다 어른스러운 여성 라인",[["gallery","4층",""]],[],"https://mitsui-shopping-park.com/ec/feature/2026091701",[["s_polo_10","레이스 블라우스",23870,30],["s_polo_13","와이드 청바지",19250,30],["s_polo_12","니트 폴로 원피스",28600,0],["s_polo_11","비치는 재킷",40040,30]]],
["max","막스 앤 코","MAX&Co.","막스마라의 젊은 브랜드. 치마가 예뻐요",[["daimaru","3층","1/3 세일 시작"]],["f_bmaxandco1"],"https://jp.maxandco.com/sale/clothing",[["s_max_10","분홍 티어드 치마",36960,30],["s_max_7","하늘색 치마",41580,30],["s_max_11","꽃무늬 치마",38500,30],["s_max_13","오버핏 셔츠",33110,30],["s_max_5","새틴 봄버",47740,30],["s_max_6","레이스 치마",59290,30]]],
["kit","메종 키츠네","MAISON KITSUNÉ","여우 로고 니트와 모자",[["gallery","3층",""]],["f_bkitsune1"],"https://maisonkitsune.com/jp/sale-jp-2/women.html",[["s_kit_4","여우 그림 니트",53900,30],["s_kit_0","여우 로고 가디건",45430,30],["s_kit_2","반팔 니트",34650,30],["s_kit_3","벨트 패딩",75075,35],["s_kit_6","큰 토트백",29260,30],["s_kit_9","여우 모자",14080,20]]],
["ami","아미 파리","AMI PARIS","하트 로고 니트와 셔츠",[["gallery","3층",""],["daimaru","2층",""]],["f_g12"],"https://www.amiparis.com/ja-jp/collections/the-ami-sale-women-ww",[["s_ami_0","하트 가디건",80850,30],["s_ami_4","빨간 하트 니트",60060,30],["s_ami_8","줄무늬 셔츠",44660,30],["s_ami_13","줄무늬 긴팔",33880,30],["s_ami_5","하트 비니",24640,30],["s_ami_7","초록 하트 가디건",80850,30]]],
["mh","마가렛 하우웰, MHL","MARGARET HOWELL","소재 좋은 셔츠와 바지. 담백해요",[["daimaru","4층","1/3 세일 시작"],["mint","4층 MHL",""]],["f_bmh3","f_mmhl2"],"https://mix.tokyo/pages/smartec-mh/mh_women_sale",[["s_mhl_7","MHL 셔츠 원피스",30030,30],["s_mhl_8","MHL 코듀로이 바지",17985,50],["s_mhl_9","MHL 가벼운 바지",16940,30],["s_mhl_12","MHL 셔츠",16170,30],["s_mhl_6","마가렛 하우웰 재킷",60060,30]]],
["bsh","비숍","Bshop","오시발, 단톤 같은 기본 옷을 모은 가게",[["mint","4층",""]],["f_mbshop2"],"https://bshop-inc.com/shop/",[["s_bsh_4","르 글라지크 코트",47300,0],["s_bsh_2","핸커치프 클럽 코트",129250,50],["s_bsh_12","로잔나 블라우스",36960,40],["s_bsh_10","초록 짧은 하의",36960,40],["s_bsh_13","로잔나 재킷",46860,40]]],
["fr","포티파이브알","45R","쪽빛 염색과 뜨개. 예쁘지만 비싸요",[["daimaru","4층",""]],["f_g53"],"https://45ronlinestore.myshopify.com/collections/womens",[["s_fr_7","꽃 뜨개 가디건",79200,0],["s_fr_11","레이스 깃 블라우스",63800,0],["s_fr_13","분홍 블라우스",55000,0],["s_fr_10","에이프런 원피스",49500,0],["s_fr_5","꽃 뜨개 민소매",74800,0],["s_fr_9","와이드 치노",51700,0]]],
["agnes","아니에스베","agnès b.","단추 가디건과 줄무늬 티셔츠",[["daimaru","4층","세일 중"],["gallery","5층",""]],["f_g34"],"",[]],
["adam","아담 에 로페","ADAM ET ROPÉ","유행을 살짝 섞은 일상복",[["mint","3층","20~50% 세일"]],["f_madametrope1"],"",[]],
["b2nd","비세컨드","B2ND","일본 디자이너 옷 편집숍",[["mint","4층","20~40% 세일"]],["f_mb2nd2"],"",[]],
["lin","린","LIN","리넨과 면으로 만든 편한 옷",[["mint","5층","옷 전부 30%, 일부 50% 세일"]],["f_mlin1"],"",[]],
["ookami","오오카미토 후쿠로","狼とフクロウ","잔잔하고 몽환적인 여성복",[["mint","5층",""]],["f_mookamitofukurou2"],"",[]],
["ron","론허먼","Ron Herman","캘리포니아풍 편집숍. 비싼 편. 카페도 있어요",[["bal","별관",""]],["s_ron1"],"",[]],
["dsc","더블 스탠다드 클로싱","DOUBLE STANDARD CLOTHING","세련된 도시풍 옷",[["daimaru","3층","1/3 세일 시작"]],["f_bdsc0"],"",[]],
["grace","그레이스 콘티넨탈","GRACE CONTINENTAL","자수와 무늬가 화려한 원피스",[["daimaru","3층","세일 중"],["gallery","4층",""]],["f_g16"],"",[]],
["blue","블루라벨 크레스트브리지","BLUE LABEL CRESTBRIDGE","일본에서만 파는 체크무늬 영국풍 옷",[["daimaru","3층","1/3 세일 시작"],["gallery","3층",""]],["f_bbluelabel1"],"",[]],
["chesty","체스티","Chesty","리본과 자수가 들어간 여성스러운 옷",[["gallery","3층",""]],["f_g3"],"",[]],
["onward","23구, ICB","23区 / ICB","단정한 출근복과 니트",[["daimaru","4층","1/3 세일 시작"],["gallery","3층",""]],["f_g0"],"",[]],
["human","휴먼 우먼","HUMAN WOMAN","차분하고 소재 좋은 일상복",[["daimaru","4층","1/3 세일 시작"],["gallery","5층",""]],["f_g23"],"",[]],
["adore","아도어","ADORE","몸에 잘 맞는 어른 여성복",[["daimaru","4층","1/3 세일 시작(1/11까지)"]],["f_g57"],"",[]],
["orcival","오시발","ORCIVAL","줄무늬 티셔츠로 유명한 브랜드",[["gallery","5층",""]],["f_borcival0"],"",[]],
["fred","프레드 페리","FRED PERRY","피케 셔츠와 트레이닝 재킷",[["mint","4층",""],["gallery","5층",""]],["f_mfredperry2"],"",[]],
["lav","라벤햄","LAVENHAM","영국 누빔 재킷",[["mint","4층",""]],["f_mlavenham2"],"",[]],
["mari","마리메꼬","marimekko","꽃무늬 옷, 가방, 컵",[["mint","5층","시즌 상품 30~40% 세일"]],["f_mmarimekko1"],"",[]],
["acne","아크네 스튜디오","Acne Studios","머플러와 데님. 많이 비싸요",[["gallery","2층",""]],["f_g30"],"",[]],
["mm6","MM6 메종 마르지엘라","MM6 Maison Margiela","독특한 모양의 옷과 가방. 많이 비싸요",[["gallery","2층",""]],["f_g29"],"",[]],
["lowrys","로리즈 팜","LOWRYS FARM","니트, 셔츠 같은 기본 일상복",[["umie","사우스몰 2층","최대 60% 세일"]],["f_u25e"],"https://www.dot-st.com/lowrysfarm/",[["s_lowrys_2","프릴 가디건",3300,40],["s_lowrys_17","프릴 브이넥 가디건",6050,0],["s_lowrys_5","줄무늬 니트",3593,40],["s_lowrys_8","새틴 긴 치마",5280,20],["s_lowrys_3","보아 재킷",7920,40],["s_lowrys_15","프릴 재킷",11000,0]]],
["clip","스튜디오 클립","studio CLIP","편한 옷과 생활 소품",[["umie","사우스몰 2층","20~50% 세일"]],["f_u9e"],"https://www.dot-st.com/studioclip/",[["s_clip_19","빨간 니트",2744,50],["s_clip_18","주름 긴 치마",7590,0],["s_clip_5","양면 점퍼",4314,52],["s_clip_4","더블 코트",4635,45],["s_clip_7","긴 코트",7399,35],["s_clip_10","넓은 바지",3857,35]]],
["aholic","아메리칸 홀릭","AMERICAN HOLIC","맞춰 입기 쉬운 어른 캐주얼",[["umie","사우스몰 3층","최대 60% 세일"]],["f_u222e"],"https://stripe-club.com/brand/american-holic/",[["s_aholic_4","연두 니트",2393,40],["s_aholic_7","빨간 니트",2443,30],["s_aholic_11","레이스 밑단 맨투맨",2245,50],["s_aholic_8","가디건",2443,30],["s_aholic_5","소매 배색 니트",2245,50],["s_aholic_2","양면 보아 점퍼",6293,30]]],
["niko","니코앤드","niko and ...","옷, 소품, 가구를 같이 파는 큰 매장",[["umie","노스몰 1층","리버시블 재킷 50% 세일"]],["f_u213e"],"https://www.dot-st.com/nikoand/",[["s_niko_18","줄무늬 헨리넥",5500,0],["s_niko_0","보송한 코트",6930,37],["s_niko_4","보아 재킷",6839,28],["s_niko_2","코듀로이 멜빵바지",5119,36],["s_niko_8","무늬 니트",3675,51],["s_niko_19","민트 맨투맨",6600,0]]],
["gap","갭","GAP","미국 기본 캐주얼",[["umie","사우스몰 2층","최대 50% 세일"]],["f_u31e"],"",[]],
["axes","악시즈 팜므","axes femme","레이스와 꽃무늬, 빈티지풍 옷",[["umie","사우스몰 3층",""]],["f_u191e"],"",[]],
["samansa","사만사 모스모스","Samansa Mos2","면과 린넨 느낌의 편한 옷",[["umie","사우스몰 2층",""]],["f_u137e"],"",[]],
["waft","와프트 빈티지","Waft VINTAGE","고른 빈티지 옷과 가방",[["bal","본관 지하 1층",""]],["s_waft1","s_waft2"],"",[]],
["gw","글로벌 워크","GLOBAL WORK","값이 착한 일본 가족 캐주얼",[["umie","노스몰 2층","겨울 세일 중"]],["f_u167e"],"https://www.dot-st.com/globalwork/",[["s_gw_12","보송한 니트",2019,55],["s_gw_17","골지 가디건",2245,55],["s_gw_9","누빔 점퍼",4944,55],["s_gw_16","보아 점퍼",4044,55],["s_gw_13","짧은 코트",4494,55],["s_gw_18","도톰한 니트",4193,30]]],
["ing","잉","INGNI","리본, 프릴이 많은 귀여운 옷. 값이 싸요",[["umie","사우스몰 2층",""]],["f_u27e"],"https://www.ingni-store.com/",[["s_ing_2","프릴 가디건",4389,0],["s_ing_1","리본 가디건",4389,0],["s_ing_4","금단추 니트",3861,10],["s_ing_3","레이스 원피스",6831,10],["s_ing_15","머메이드 치마",2750,31],["s_ing_18","원피스 세트",6083,30]]],
["azul","아줄 바이 마우지","AZUL BY MOUSSY","몸에 붙는 시크한 캐주얼",[["umie","사우스몰 1층",""]],["f_u255e"],"https://azul-m.com/",[["s_azul_18","크림 니트",4400,20],["s_azul_12","레이스 니트",3492,30],["s_azul_16","집업 가디건",2475,55],["s_azul_4","퍼 코트",7991,20],["s_azul_10","보아 재킷",5393,40],["s_azul_14","트렌치코트",7194,40]]],
["shoo","슈 라 루","SHOO・LA・RUE","일상복부터 유행 옷까지",[["umie","사우스몰 3층","최대 50% 세일"]],["f_u32e"],"",[]],
["dessin","데상, 갤러스트","Dessin / GALLEST","차분한 출근복과 일상복",[["umie","사우스몰 1층",""]],["f_u188e"],"",[]],
["crosset","온워드 크로셋 셀렉트","ONWARD CROSSET SELECT","온워드 여러 브랜드를 모은 매장",[["umie","사우스몰 1층","2점 이상 사면 10% 할인"]],["f_u274e"],"",[]],
["ikka","이카","ikka","편한 일상복",[["umie","노스몰 2층","30% 세일"]],["f_u219e"],"",[]],
["gorge","고지","GORGE","부담 적은 가격의 유행 옷",[["umie","사우스몰 3층","2점 이상 사면 10% 할인(1/5까지)"]],["f_u33e"],"",[]],
["woody","우디 하우스","woody house","교토 마이즈루에서 시작한 편집숍",[["umie","사우스몰 1층",""]],["f_u205e"],"",[]],
["rodeo","로데오 크라운즈","RODEO CROWNS","스케이트, 서핑 느낌 캐주얼",[["umie","사우스몰 1층",""]],["f_u249e"],"",[]],
["wego","위고","WEGO","하라주쿠 길거리 스타일",[["umie","사우스몰 3층",""]],["f_u37e"],"",[]],
["graniph","그라니프","graniph","그림 티셔츠와 캐릭터 협업 옷",[["umie","사우스몰 1층",""]],["f_u275e"],"",[]],
["comme","콤사 이즘","COMME CA ISM","흑백 위주 단정한 가족 옷",[["umie","사우스몰 2층",""]],["f_u206e"],"",[]],
["bean","엘엘빈","L.L.Bean","토트백, 플리스, 부츠",[["umie","사우스몰 2층",""]],["f_u251e"],"",[]],
["otr","오리엔탈 트래픽","ORiental TRaffic","사이즈가 다양한 여자 구두와 부츠",[["umie","사우스몰 2층",""]],["f_u197e"],"",[]],
["zara","자라","ZARA","유행 옷",[["umie","노스몰 1층",""]],["f_u49e"],"",[]],
["hm","에이치앤엠","H&M","부담 적은 유행 옷",[["umie","노스몰 2층",""]],["f_u50e"],"",[]],
["uq","유니클로","UNIQLO","큰 매장에만 있는 상품도 있어요",[["umie","노스몰 3층",""]],["f_u52e"],"",[]],
["gu","지유","GU","유니클로보다 싼 유행 옷",[["umie","노스몰 5층","겨울 아우터와 니트 할인"]],[],"",[]],
["muji","무인양품","無印良品","옷, 생활용품, 과자",[["umie","노스몰 1층",""]],["f_u166e"],"",[]],
["sanrio","산리오","Sanrio","헬로키티, 마이멜로디 상품",[["mosaic","2층",""]],["f_u117e"],"https://shop.sanrio.co.jp/",[["s_sanrio_3","헬로키티 인형 고리",2497,0],["s_sanrio_4","마이멜로디 인형 고리",2497,0],["s_sanrio_8","시나모롤 카드 지갑 고리",1298,0],["s_sanrio_9","쿠로미 카드 지갑 고리",1298,0],["s_sanrio_10","포차코 카드 지갑 고리",1298,0],["s_sanrio_7","폼폼푸린 카드 지갑 고리",1298,0]]],
["kiddy","키디랜드","KIDDY LAND","리락쿠마, 미피, 카피바라상",[["mosaic","2층",""]],["f_u132e"],"",[]],
["snoopy","스누피 타운","SNOOPY TOWN Shop","스누피 공식 매장",[["mosaic","2층",""]],["f_u234e"],"",[]],
["ghibli","동구리 공화국","どんぐり共和国","토토로, 키키 같은 지브리 상품",[["mosaic","2층",""]],["f_u97e"],"",[]],
["sylvan","실바니안 패밀리","シルバニアファミリー森のお家","실바니안 인형과 과자",[["mosaic","2층",""]],["f_u179e"],"",[]],
["ultra","울트라맨 월드","ウルトラマンワールドM78","울트라맨 공식 매장",[["mosaic","2층",""]],["f_u85e"],"",[]],
["elbagus","엘 바구스","EL BAGUS","색이 밝고 튀는 옷",[["mosaic","2층",""]],["f_u94e"],"",[]],
["shoesin","슈즈 인 고베","SHOES in KOBE","고베 신발 15개 브랜드",[["mosaic","2층",""]],["f_u83b"],"",[]],
["mare","마레 마레","maRe maRe","고베에서 만든 편한 신발",[["mosaic","2층",""]],["f_u100b"],"",[]],
["kuwa","쿠와 쿠와","KUWA KUWA KOBE","색이 화려한 신발",[["mosaic","2층",""]],["f_u88e"],"",[]],
["eavus","아부스","EAVUS","고베 가방 브랜드",[["mosaic","2층",""]],["f_u89e"],"",[]],
["sock","오카야마 양말","岡山くつした","1/31까지만 여는 양말 가게",[["mosaic","2층",""]],["f_u180b"],"",[]],
["kaya","와모노야 카야","倭物やカヤ","일본풍 옷과 소품",[["mosaic","2층",""]],["f_u246b"],"",[]],
["ohshu","오슈코로","欧州航路","유럽 소품",[["mosaic","2층",""]],["f_u269e"],"",[]],
["sunny","서니 블레스","SUNNYBLESS","인디언 은 액세서리",[["mosaic","2층",""]],["f_u118b"],"",[]],
["kahiko","카히코","Kahiko","하와이 옷과 소품",[["mosaic","2층",""]],["f_u170e"],"",[]],
["franz","고베 프란츠","神戸フランツ","선물 과자. 마법의 항아리 푸딩",[["mosaic","2층",""]],["f_u98b"],"",[]],
["morry","고베 모리 마마","神戸モリーママ","선물 과자. 러스크와 구운 과자",[["mosaic","2층","러스크 상자 100엔 할인"]],["f_u92b"],"",[]],
["monloire","몽로와르","モンロワール","선물 과자. 잎사귀 모양 초콜릿",[["mosaic","2층",""]],["f_u155b"],"",[]],
["chatrois","샤트로와","CHATROIS","선물 과자. 고양이 모양 초콜릿",[["mosaic","2층","딸기 우유 초콜릿 316엔 할인"]],["f_u236b"],"",[]],
["kbrand","고베 브랜드","神戸ブランド","고베 선물을 모아 파는 곳",[["mosaic","2층","프린트 쿠키 30% 할인"]],["f_u91e"],"",[]],
["shizu","시즈야","静屋","옛날 과자와 장난감",[["mosaic","2층",""]],["f_u154b"],"",[]]
];
const SBI=Object.fromEntries(SB.map(b=>[b[0],b])),SBF={};for(const b of SB)for(const f of b[5])SBF[f]=b[0];
const SG={bal:'고베 BAL',mint:'민트 고베',gallery:'고베 한큐',daimaru:'다이마루',umie:'우미에',mosaic:'모자이크'};
// 모자이크는 건물이 22시까지고 가게는 20시에 닫는다
const szHr=g=>hh(g==='mosaic'?'10:00-20:00':P[g].h[2]);
// 건물 전체 세일만 확인한 곳. 브랜드마다 하는지는 모른다
const SGS={bal:'건물 겨울 세일 중. 브랜드마다 달라요',mint:'건물 세일 1/11까지. 브랜드마다 달라요',gallery:'세일하는지 확인 못 했어요',daimaru:'세일하는지 확인 못 했어요',umie:'건물 세일 중. 브랜드마다 달라요',mosaic:'세일하는지 확인 못 했어요'};
const SSRC=[['다이마루','https://www.daimaru.co.jp/kobe/clearance/'],['우미에','https://www.umie.jp/features/blue_sale/?tbnum=1']];
const STI=['1만 엔 아래','1만~3만 엔','3만 엔 넘음'];
let SHB=null,FLC=false,SHF={g:'',t:-1,sale:false,fav:false,f:-1};
// 건물 층 번호. 층별 화면의 순서를 그대로 쓴다
const szFi=(b,g)=>{const p=b[4].find(x=>x[0]===g),k=(p?.[1]||'').replace(/ (르돔|MHL)$/,''),F=FL[g].f;let i=F.findIndex(f=>f[2].some(x=>b[5].includes(x[0])));if(i<0)i=F.findIndex(f=>k&&(f[0]===k||f[0].startsWith(k)));return i};
// 층별 사진에는 없지만 쇼핑 탭에 있는 가게
const szX=(g,i)=>SG[g]?SB.filter(b=>b[4].some(x=>x[0]===g)&&!FL[g].f.some(f=>f[2].some(x=>SBF[x[0]]===b[0]))&&szFi(b,g)===i):[];
const szF=(b,g,im)=>{const p=b[4].find(x=>x[0]===g),pr=szPr(b);return`<div class="flx${S.sn?.[b[0]]?' meh':''}"><button data-sb="${b[0]}">${im?`<img src="img/${im}.jpg" alt="" loading="lazy">`:''}<b>${esc(b[1])}</b><span>${esc(b[3])}</span>${pr?`<em>${szPt(b)}</em>`:''}${p?.[2]?`<i>매장 ${p[2]}</i>`:''}</button>${szFb(b[0],b[1])}${szH(b)}</div>`};
const szFb=(k,n)=>{const on=!!S.sn?.[k];return`<button class="fbn${on?' on':''}" data-sn2="${k}" aria-pressed="${on}" aria-label="${esc(n)} 관심 없음">👎${on?' 관심 없음':''}</button>`};
const szTl=(g,f,i)=>[...f[2].map((x,j)=>SBF[x[0]]?[SBF[x[0]],szF(SBI[SBF[x[0]]],g,x[0])]:[x[0],`<div class="flx${S.sn?.[x[0]]?' meh':''}"><button data-fp="${i}:${j}"><img src="img/${x[0]}.jpg" alt="" loading="lazy"><b>${esc(x[1])}</b>${frT(x[0])}<span>${esc(x[3])}</span></button>${szFb(x[0],x[1])}</div>`]),...szX(g,i).map(b=>[b[0],szF(b,g,(b[7][0]||[])[0]||b[5][0])])].sort((x,y)=>!!S.sn?.[x[0]]-!!S.sn?.[y[0]]).map(x=>x[1]).join('');
const szNo=s=>{const m=s.match(/(지하 )?(\d+)/);return m?(m[1]?-1:1)*m[2]:0};
const szFo=g=>{const k=FL[g].f.map((f,i)=>i);return/mint|gallery|daimaru/.test(g)?k.sort((x,y)=>szNo(FL[g].f[x][0])-szNo(FL[g].f[y][0])):k};
const yen=n=>n.toLocaleString()+'엔';
const szPr=b=>{const v=b[7].map(x=>x[2]).filter(Boolean).sort((a,c)=>a-c);return v.length?[v[0],v[v.length-1],v[v.length>>1]]:null};
const szT=b=>{const p=szPr(b);return p?p[2]<10000?0:p[2]<30000?1:2:-1};
const szOff=b=>{const o=b[7].map(x=>x[3]).filter(Boolean);return o.length?Math.min(...o)===Math.max(...o)?o[0]+'%':Math.min(...o)+'~'+Math.max(...o)+'%':''};
const szN=()=>SB.filter(b=>S.sf?.[b[0]]).length;
const szRow=()=>SB.filter(b=>(!SHF.g||b[4].some(x=>x[0]===SHF.g))&&(SHF.t<0||szT(b)===SHF.t)&&(!SHF.sale||b[4].some(x=>x[2]&&(!SHF.g||x[0]===SHF.g)))&&(!SHF.fav||S.sf?.[b[0]])).sort((x,y)=>!!S.sn?.[x[0]]-!!S.sn?.[y[0]]||!y[7].length*-1+!x[7].length);
const szH=(b,w)=>{const on=!!S.sf?.[b[0]];return`<button class="shh${on?' on':''}" data-sf="${b[0]}" aria-pressed="${on}" aria-label="${esc(b[1])} 가고 싶어요">${on?'♥':'♡'}${w?(on?' 가고 싶어요':' 가고 싶어요'):''}</button>`};
const szB=(b,w)=>{const on=!!S.sn?.[b[0]];return`<button class="shn${on?' on':''}" data-sn2="${b[0]}" aria-pressed="${on}" aria-label="${esc(b[1])} 관심 없음">👎 관심 없음</button>`};
const szI=x=>`<span class="shi"><img src="img/${x[0]}.jpg" alt="${esc(x[1])}" loading="lazy">${x[2]?`<b>${yen(x[2])}</b>`:''}${x[3]?`<i class="onl">온라인 ${x[3]}%↓</i>`:''}</span>`;
const szPt=b=>{const p=szPr(b);return p?`${yen(p[0])}${p[1]>p[0]?' ~ '+yen(p[1]):''}`:'값은 확인 못 했어요'};
const szC=b=>`<article class="card shc${S.sn?.[b[0]]?' meh':''}"><div class="shx"><button class="sht" data-sb="${b[0]}"><b>${esc(b[1])}</b><span>${esc(b[3])}</span></button>${szB(b)}${szH(b)}</div>${b[5].length+b[7].length?`<button class="shs" data-sb="${b[0]}" aria-label="${esc(b[1])} 옷 보기">${b[7].map(szI).join('')}${b[5].map(f=>`<span class="shi w"><img src="img/${f}.jpg" alt="" loading="lazy"><em>매장</em></span>`).join('')}</button>`:''}<p class="shp">${szPr(b)?`<b>${szPt(b)}</b>${szOff(b)?` · 온라인몰 일부 ${szOff(b)} 할인`:''}`:`<span class="sub">${szPt(b)}</span>`}</p><p class="shg">${b[4].map(x=>`<span>${SG[x[0]]}${x[1]?' '+x[1]:''}${x[2]?` <i>매장 ${x[2]}</i>`:''}</span>`).join('')}</p></article>`;
const gfw=g=>/umie|mosaic/.test(g)?'':'지하 ';const szB1=g=>(FL[g]?.f||[]).findIndex(f=>/지하 1층 (바로|먹거리)|^먹거리|^2층 간식/.test(f[0]));
const szHd=g=>{const i=szB1(g);return g?`<div class="card szb"><button class="szbi" data-open="${g}"><img src="img/${g}.jpg" alt=""><span><b>${P[g].n}</b><small>1/3 ${szHr(g)}</small><small>${SGS[g]}</small></span></button><div class="szbb"><button class="go" data-open="${g}">건물 안내</button><button class="go" data-sfo="${g}:0">층별 매장</button>${i>=0?`<button class="go" data-sfo="${g}:${i}">${gfw(g)}먹거리</button>`:''}</div></div>`:`<div class="szg">${Object.keys(SG).map(k=>`<button data-open="${k}"><img src="img/${k}.jpg" alt=""><b>${SG[k]}</b><small>${szHr(k).replace(/:00/g,'').replace(' ~ ','~')}시</small></button>`).join('')}</div>`};
function shopTab(){let r=szRow();const g=SHF.g,by={};if(g)for(const b of r)(by[szFi(b,g)]??=[]).push(b);const fo=g?szFo(g).filter(i=>by[i]):[];if(SHF.f>=0&&!by[SHF.f])SHF.f=-1;if(g&&SHF.f>=0)r=by[SHF.f];const M=r.filter(b=>S.sn?.[b[0]]),ok=b=>!S.sn?.[b[0]];const c=(on,a,t)=>`<button class="chip${on?' on':''}" ${a} aria-pressed="${on}">${t}</button>`;
$('#shop').innerHTML=`<div class="hrow"><h1>쇼핑</h1><button class="sqb" data-sq>🔍 검색</button></div><p class="sub" style="margin:6px 0 12px">${SHF.g?'이 건물 안내와 가게예요.':'건물을 누르면 안내, 층별 매장, 먹거리가 나와요. 시간은 1/3 거예요.'}</p>${szHd(SHF.g)}<h2 style="margin:20px 0 10px">옷집과 가게</h2>
<div class="chips">${c(!SHF.g,'data-sg=""','전체')}${Object.keys(SG).map(k=>c(SHF.g===k,`data-sg="${k}"`,SG[k])).join('')}</div>
<div class="chips">${c(SHF.fav,'data-sv','♥ 관심 <span id="shn">'+szN()+'</span>')}${c(SHF.sale,'data-ss','매장 세일')}${STI.map((t,i)=>c(SHF.t===i,`data-st="${i}"`,t)).join('')}</div>
${fo.length>1?`<div class="chips">${c(SHF.f<0,'data-sfl="-1"','모든 '+(FL[g].u||'층'))}${fo.map(i=>c(SHF.f===i,`data-sfl="${i}"`,FL[g].f[i][0]+' <small>'+by[i].length+'</small>')).join('')}</div>`:''}
<p class="sub" style="margin-bottom:10px">${r.length}곳${SHF.g?` · ${SG[SHF.g]} 1/3 ${SHF.g==='motomachi'?'가게마다 달라요':szHr(SHF.g)}`:''}</p>
${(g?fo.filter(i=>(SHF.f<0||SHF.f===i)&&by[i].some(ok)).map(i=>`<div class="szh"><h2>${FL[g].f[i][0]}</h2><button data-sfo="${g}:${i}">이 ${FL[g].u||'층'} 가게 다 보기 ›</button></div>${by[i].filter(ok).map(szC).join('')}`).join(''):r.filter(ok).map(szC).join(''))+(M.length?`<div class="szh" id="szm"><h2>👎 관심 없음 ${M.length}</h2></div>${M.map(szC).join('')}`:'')||`<div class="card"><p>${SHF.fav&&!szN()?'아직 ♡를 누른 곳이 없어요.':'맞는 곳이 없어요.'}</p><button class="go" style="margin-top:10px" data-sx>처음으로</button></div>`}
<p class="sub">사진 밑의 값과 「온라인」 할인은 1/2에 본 온라인몰 것이라 매장과 다를 수 있어요. 빨간 글씨 「매장」이 그 건물에서 하는 세일이에요. 매장 세일은 건물 공식 공지에서 봤고, 빠지는 상품도 있어요. ${SSRC.map(x=>`<a href="${x[1]}" target="_blank" rel="noopener">${x[0]} 세일 공지</a>`).join(', ')}</p>`;$$('#shop .chips').forEach((e,i)=>{const on=i!==1&&e.querySelector('.on');if(on)e.scrollLeft=on.offsetLeft-40})}
function brand(id){const b=SBI[id],s=$('#sheet');SHB=null;sel=null;
s.innerHTML=`<button class="close" data-close aria-label="닫기">✕</button><div class="sh" id="shb"><h2 style="margin-right:60px">${esc(b[1])}</h2><p class="jp">${esc(b[2])}</p><p style="margin:8px 0 12px">${esc(b[3])}</p><div class="shw">${szH(b,1)}${szB(b,1)}</div>
<h3 class="flh">있는 곳</h3>${b[4].map(x=>`<button class="card shl" data-sl="${x[0]}:${id}"><b>${SG[x[0]]}${x[1]?' '+x[1]:''}</b><span>${x[0]==='motomachi'?'':'1/3 '+szHr(x[0])+'<br>'}${x[2]?`<i>매장 ${x[2]}</i>`:SGS[x[0]]}</span></button><a class="btn" style="margin:0 0 14px" href="${gmIn(x[0],b[2])}" target="_blank" rel="noopener">📍 구글 지도에서 찾기</a>`).join('')}
${b[7].length?`<h3 class="flh">이런 상품<small>${szPr(b)?szPt(b):''}</small></h3><div class="shgr">${b[7].map(x=>`<div><img src="img/${x[0]}.jpg" alt="" loading="lazy"><b>${x[2]?yen(x[2]):'값 확인 못 함'}</b>${x[3]?`<i class="onl">온라인 ${x[3]}%↓</i>`:''}<span>${esc(x[1])}${x[4]?' · 온라인 품절':''}</span></div>`).join('')}</div>`:''}
${b[5].length?`<h3 class="flh">매장 사진</h3><div class="flg">${b[5].map(f=>`<img src="img/${f}.jpg" alt="" loading="lazy">`).join('')}</div><p class="sub" style="margin-top:8px">다른 지점이나 브랜드 공식 사진도 섞여 있어요.</p>`:''}
<p class="sub" style="margin-top:16px">${b[7].length?'값은 1/2에 본 온라인몰 값이에요. 같은 상품이 매장에 없을 수 있어요.':'이 집 값은 온라인에서 확인 못 했어요.'}</p>${b[6]?`<a class="btn" style="margin-top:12px" href="${b[6]}" target="_blank" rel="noopener">온라인몰에서 더 보기</a>`:''}</div>`;if(!s.open)s.showModal();s.scrollTop=0}
function szRe(i){const y=scrollY,s=$('#sheet');if(s.open&&$('#shb')){const b=SBI[i],w=$('.shw');w.innerHTML=szH(b,1)+szB(b,1);return}if(s.open&&$('#fll')){floors(FLI,s.scrollTop);return}if(tab==='shop'&&!s.open){const x=$$('#shop .chips').map(e=>e.scrollLeft);shopTab();$$('#shop .chips').forEach((e,k)=>e.scrollLeft=x[k]);scrollTo(0,y)}}
function szTap(d){
if('sf'in d){S.sf??={};if(S.sf[d.sf])delete S.sf[d.sf];else{S.sf[d.sf]=1;if(S.sn)delete S.sn[d.sf]}const on=!!S.sf[d.sf];if(save())toast(on?'관심에 모아 뒀어요':'관심에서 뺐어요');$$(`[data-sf="${d.sf}"]`).forEach(e=>{e.classList.toggle('on',on);e.setAttribute('aria-pressed',on);e.textContent=e.textContent.replace(/[♥♡]/,on?'♥':'♡')});if($('#shn'))$('#shn').textContent=szN();szRe(d.sf);return true}
if('sn2'in d){const i=d.sn2;S.sn??={};const on=!S.sn[i];if(on){S.sn[i]=1;if(S.sf)delete S.sf[i]}else delete S.sn[i];if(save())toast(on?'흐리게 하고 맨 아래로 내렸어요':'되돌렸어요');szRe(i);return true}
if('sb'in d){if($('#skq'))SK.from=true;if($('#fll'))FLB=$('#sheet').scrollTop;brand(d.sb);return true}
if('sfo'in d){const[g,i]=d.sfo.split(':'),o=$('#sheet').open;floors(g);FLC=!o;if(+i||!o&&tab!=='shop')$('#fl'+i).scrollIntoView({block:'start'});return true}
if('sfl'in d){SHF.f=+d.sfl;const y=scrollY,x=$$('#shop .chips').map(e=>e.scrollLeft);shopTab();$$('#shop .chips').forEach((e,i)=>e.scrollLeft=x[i]);scrollTo(0,Math.min(y,($('#shop .szh')?.offsetTop||20)-20));return true}
if('sl'in d){const[g,i]=d.sl.split(':');sheet(g);SHB=i;FLB=null;$('#sheet').scrollTop=0;return true}
if('sgo'in d){SHF={g:d.sgo,t:-1,sale:false,fav:false,f:-1};$('#sheet').close();history.replaceState(null,'','#shop');go('shop');return true}
if('sg'in d){SHF.g=d.sg;SHF.f=-1}else if('sv'in d)SHF.fav=!SHF.fav;else if('ss'in d)SHF.sale=!SHF.sale;else if('st'in d)SHF.t=SHF.t===+d.st?-1:+d.st;else if('sx'in d)SHF={g:'',t:-1,sale:false,fav:false,f:-1};else return false;
const x=$$('#shop .chips').map(e=>e.scrollLeft);shopTab();$$('#shop .chips').forEach((e,i)=>e.scrollLeft=x[i]);return true}
const szHit=q=>{if(!q)return'';const k=q.toLowerCase().replace(/\s/g,''),r=SB.filter(b=>[b[1],b[2],b[3],...b[7].map(x=>x[1])].join('|').toLowerCase().replace(/\s/g,'').includes(k)).slice(0,8);return r.map(b=>`<button class="card shl" data-sb="${b[0]}"><b>🛍 ${esc(b[1])}</b><span>${b[4].map(x=>SG[x[0]]+(x[1]?' '+x[1]:'')).join(', ')}</span></button>`).join('')};

const TABS=[['map','지도','<path d="M12 21s-7-6.500-7-12a7 7 0 0 1 14 0c0 5.500-7 12-7 12z"/><circle cx="12" cy="9" r="2.500"/>'],['eat','먹기','<path d="M7 3v8M4 3v5a3 3 0 0 0 6 0V3M7 11v10M17 3c-2 1-3 4-3 7h3zM17 3v18"/>'],['do','놀기','<path d="M7 4h10M8 20h8M8 4c0 6 2 5 2 8s-2 4-2 8M16 4c0 6-2 5-2 8s2 4 2 8M9 12h6"/>'],['shop','쇼핑','<path d="M5 8h14l1 13H4zM8.500 8V7a3.500 3.500 0 0 1 7 0v1"/>'],['more','더보기','<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.500"/>']];
let tab='map';const draw=()=>{({shop:shopTab,eat:()=>list('eat'),do:()=>list('do'),map,more})[tab]()};
function go(t,top=true){tab=TABS.some(x=>x[0]===t)?t:'map';$$('.v').forEach(v=>v.classList.toggle('on',v.id===tab));$('#bar').innerHTML=TABS.map(x=>`<button data-tab="${x[0]}" class="${x[0]===tab?'on':''}" ${x[0]===tab?'aria-current="page"':''}><svg viewBox="0 0 24 24" aria-hidden="true">${x[2]}</svg>${x[1]}</button>`).join('');draw();geoSync();mePaint();if(top)scrollTo(0,0)}
document.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b){if(e.target===$('#sheet'))$('#sheet').close();return}const d=b.dataset;if($('#agl')&&$('#sheet').open&&('open'in d||'ar'in d))AGB=$('#sheet').scrollTop;
if(szTap(d))return;
if('sq'in d)seek();else if(d.sw){SK.q=d.sw;seek()}else if(d.tab){history.replaceState(null,'','#'+d.tab);go(d.tab)}else if(d.day){day=+d.day;draw()}else if(d.open){if($('#skq'))SK.from=true;sheet(d.open)}else if('ag'in d){if($('#skq'))SK.from=true;guide()}else if('ap'in d){if($('#skq'))SK.from=true;aport()}else if('ar'in d){if($('#skq'))SK.from=true;arima()}else if(d.av){avOnly();mopen=false;foc=d.av;SK.from=false;if($('#sheet').open)$('#sheet').close();history.replaceState(null,'','#map');go('map')}else if('sn'in d){if($('#skq'))SK.from=true;snack()}else if('od'in d){if($('#skq'))SK.from=true;oden()}else if(d.big)big(d.big);else if('gs'in d){mclear();MF.eat=new Set();MF.do=new Set();MF.shop=new Set();MF.dr=true;mopen=false;history.replaceState(null,'','#map');go('map')}else if('gb'in d){busOnly(d.gb);mopen=false;history.replaceState(null,'','#map');go('map')}else if('ga'in d){atmOnly();mopen=false;history.replaceState(null,'','#map');go('map');setTimeout(atmView,90)}else if('mpj'in d)$('#mpl').scrollIntoView({block:'start'});else if('fl'in d){FLC=false;floors(sel)}else if(d.fj)$('#fl'+d.fj).scrollIntoView({block:'start'});else if(d.fp)flBig(d.fp);else if('close'in d){if(FLB!==null)floors(FLI,FLB);else if($('#fll')&&FLC)$('#sheet').close();else if($('#fll'))sheet(FLI);else if(SHB&&!$('#shb'))brand(SHB);else if(MPB!==null){const y=MPB;MPB=null;sheet('montplus');$('#sheet').scrollTop=y}else if(AGB!==null)guide(AGB);else if(SNB!==null)snack(SNB);else if(ODB!==null)oden(ODB);else if(SK.from)seek();else $('#sheet').close()}
else if(d.fil){fil[tab]=d.fil;draw()}else if('oi'in d){inOnly=!inOnly;draw()}else if('oo'in d){openOnly[tab]=!openOnly[tab];draw()}else if(d.sort){if(d.sort==='near'&&(!pos||Date.now()-GEO.at>60000)&&!await locate()&&!pos){geoFail();return}sort=d.sort;draw()}
else if(d.mp){const[k,v]=d.mp.split(':');flip(k,v);refil()}else if(d.md){day=+d.md;refil()}else if(d.mo==='1'){MF.op=!MF.op;refil()}else if(d.bs)busPick(+d.bs,true);else if(d.mb){if(MF.bus&&MF.bus!==d.mb){MF.bus=d.mb;if(!picked().length)mopen=false;refil()}else if(MF.bus){MF.bus=false;if(!MF.atm&&!MF.av&&[MF.eat,MF.do,MF.shop].every(x=>x&&!x.size))MF.eat=MF.do=MF.shop=null;refil()}else if(!MF.eat&&!MF.do&&!MF.shop&&!MF.g&&!MF.fav){busOnly(d.mb);mopen=false;refil()}else{MF.bus=d.mb;refil()}}else if(d.mv){if(MF.av){MF.av=false;if(!MF.bus&&!MF.atm&&[MF.eat,MF.do,MF.shop].every(x=>x&&!x.size))MF.eat=MF.do=MF.shop=null;refil()}else if(!MF.eat&&!MF.do&&!MF.shop&&!MF.g&&!MF.fav){avOnly();mopen=false;refil()}else{MF.av=true;refil()}}else if(d.ma){if(MF.atm){MF.atm=false;if(!MF.bus&&!MF.av&&[MF.eat,MF.do,MF.shop].every(x=>x&&!x.size))MF.eat=MF.do=MF.shop=null;refil()}else if(!MF.eat&&!MF.do&&!MF.shop&&!MF.g&&!MF.fav){atmOnly();mopen=false;refil();atmView()}else{MF.atm=true;refil()}}else if(d.mi){MF.in=!MF.in;refil()}else if(d.mf){MF.fav=!MF.fav;refil();if(MF.fav&&!mids.length)toast('「가고 싶어요」를 누른 곳이 아직 없어요')}else if('mx'in d){mclear();refil();fit()}else if('mo'in d)mfold(!mopen);else if(b.id==='mn'){if(!mids.length){mclear();refil();fit()}else fit(true)}
else if(b.id==='me'){toast('내 위치 찾는 중…');if(await locate()){if(tab!=='map')return;mePaint();mfold(false);M.setView(pos,16,{animate:false});GEO.f=true;const a=Math.round(GEO.acc);toast(a>1000?'위치가 많이 대략이에요. 폰 위치 설정에서 「정확한 위치」를 켜 주세요':a>60?`지금은 ${a}m쯤 틀릴 수 있어요. 잡히는 대로 점이 맞춰져요`:'파란 점이 내 위치예요. 걸으면 따라와요')}else geoFail()}
else if(d.mk)mark(d.mk);else if('om'in d){foc=sel;mclear();if(Q[sel])MF.dr=true;history.replaceState(null,'','#map');go('map');$('#sheet').close()}
else if(d.say){if(!window.speechSynthesis)return toast('이 폰에선 소리가 안 나요');const u=new SpeechSynthesisUtterance([...SAY,...TX][+d.say][1]);u.lang='ja-JP';u.rate=.85;speechSynthesis.cancel();speechSynthesis.speak(u)}
});
function keep(){const s=$('#sheet'),t=s.scrollTop;s._k=1;sheet(sel);s.scrollTop=t;s._k=0}
document.addEventListener('input',e=>{const d=e.target.dataset;if(d.ck){S.ck[d.ck]=e.target.checked;save()}});
$('#sheet').addEventListener('close',()=>{SK.from=false;ODB=null;SNB=null;AGB=null;MPB=null;FLB=null;SHB=null;FLC=false;if($('#skq'))$('#sheet').innerHTML='';const y=scrollY;if(tab==='more')return;if(tab!=='map')draw();else map(true);scrollTo(0,y)});
addEventListener('hashchange',()=>go(location.hash.slice(1)));
fetch('https://api.open-meteo.com/v1/forecast?latitude=34.69&longitude=135.19&daily=weather_code,temperature_2m_min,temperature_2m_max,precipitation_probability_max,wind_speed_10m_max&timezone=Asia%2FTokyo&start_date=2027-01-01&end_date=2027-01-03').then(r=>r.json()).then(j=>{const q=j.daily;if(q?.time?.length===3){WX=q.time.map((_,i)=>[q.weather_code[i],Math.round(q.temperature_2m_min[i]),Math.round(q.temperature_2m_max[i]),q.precipitation_probability_max[i],Math.round(q.wind_speed_10m_max[i])]);wxLive=true;if(tab==='more'&&!$('#sheet').open&&!$('#more details[open]'))more()}}).catch(()=>{});
if(/^#[ms]=/.test(location.hash))history.replaceState(null,'',location.pathname+'#map');go(location.hash.slice(1)||'map');
if('serviceWorker'in navigator&&/^https?:/.test(location.protocol))navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).catch(()=>{});
