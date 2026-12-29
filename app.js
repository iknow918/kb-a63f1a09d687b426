'use strict';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const DAYS=[['1일','금'],['2일','토'],['3일','일']],DATE=['2027-01-01','2027-01-02','2027-01-03'];
let WX=[[61,2,8,96,38],[3,1,7,5,26],[3,2,7,6,25]],wxLive=false;
// 동네 묶음. 순서나 날짜를 정해 주지 않는다(12-29 본인: 일정 나누지 말 것)
const G=[['산노미야','역 앞 번화가. 스테이크집이 몰려 있어요',['산노미야','산노미야 북쪽','산노미야 남쪽']],['모토마치 · 난킨마치','지붕 있는 상점가와 차이나타운',['모토마치','난킨마치','모토마치 남쪽','모토마치 서쪽']],['항구 · 하버랜드 · 고베역','바다, 포트타워, 수족관, 쇼핑몰',['항구','하버랜드','고베역 북쪽']],['기타노 · 신고베','언덕 위 서양 집들과 허브엔 로프웨이',['기타노','신고베']],['산 위','마야산 야경, 롯코산 눈썰매',['산']],['아리마 온천','온천 마을',['아리마']],['멀리 나가기','하나 고르면 반나절은 쓰는 곳들',['스마','포트아일랜드','신나가타','마이코','히메지','산다']]];
const HUB=[34.6943,135.1945],gOpen=new Set();
const KEY='kobe27';let S;try{S=JSON.parse(localStorage.getItem(KEY))}catch{}
S=Object.assign({friends:{},fav:{},skip:{},went:{},me:'',hotel:'',hll:null,hnote:'',fo:'',fb:'',flight:'',ck:{}},S||{});
// 예전 판에서 직접 담은 곳만 찜으로 옮긴다. 추천으로 들어 있던 곳은 버린다
if(Array.isArray(S.plan)){const rec='mouriya ikuta atoa kannonyam mosaic herb sbux isuzu yuyuan maya hyotan bekobe tower roshoki motomachicake juchheim gallery'.split(' ');for(const x of S.plan)if(P[x.id]&&!rec.includes(x.id))S.fav[x.id]=1;delete S.plan}
// 후기 쓰는 칸은 뺐다(12-29 본인). 별점을 남겼던 곳은 다녀옴으로 바꾸고, 쓴 글은 old에 남겨 둔다
if(S.rev){for(const i in S.rev)if(P[i]&&S.rev[i].s)S.went[i]=1;S.old=S.rev;delete S.rev}
const rank=i=>S.went[i]?2:S.skip[i]?1:0;
const tbl=p=>`https://tabelog.com/kr/hyogo/A2801/${p.tb}/dtlrvwlst/`;
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));return true}catch{toast('저장이 안 됐어요. 저장 공간을 확인하세요');return false}};
const FO={KE2171:['08:25','10:10'],KE2167:['11:55','14:00'],KE2173:['15:50','17:40']},FB={KE2172:['11:10','13:05'],KE2168:['15:00','17:00'],KE2174:['18:40','20:40']};
const hm=m=>String(m/60|0).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
const hotelGo=()=>`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(S.hotel+(S.hll?'':' 神戸'))}&travelmode=transit`;
const jst=()=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date()).map(x=>[x.type,x.value]));return{d:DATE.indexOf(`${p.year}-${p.month}-${p.day}`),m:+p.hour*60+ +p.minute}};
let day=Math.max(0,jst().d),fil={eat:'전체',do:'전체'},openOnly={eat:true,do:true},sort='star',mfil='all',pos=null,sel=null;
const min=t=>{const[a,b]=t.split(':');return a*60+ +b};
const ranges=h=>h==='24'?[[0,1440]]:/\d/.test(h)?h.split(',').map(r=>r.split('-').map(min)):[];
// 'open' 열림, 'shut' 그 시간엔 닫힘, 'x' 휴무, '?' 모름
const at=(p,d,m)=>{const h=p.h[d];if(h==='x'){if(d>0&&ranges(p.h[d-1]).some(r=>m+1440<r[1]))return'open';return'x'}if(h==='?')return'?';if(ranges(h).some(r=>m>=r[0]&&m<r[1]))return'open';if(d>0&&ranges(p.h[d-1]).some(r=>m+1440<r[1]))return'open';return'shut'};
const hh=h=>h==='x'?'쉬어요':h==='?'?'시간 확인 필요':h==='24'?'언제나':h.replace(/28:00/,'새벽 4:00').replace(/24:00/,'자정').replace(/-/g,' ~ ').replace(/,/g,' / ');
const SRC={o:'공지로 확인했어요',h:'구글 지도에 새해 시간으로 올라온 거예요',u:'평소 시간이에요. 새해엔 다를 수 있으니 가기 전에 확인하세요'};
const stat=p=>{const h=p.h[day],n=jst();if(h==='x')return`<span class="x">${DAYS[day][0]} 휴무</span>`;if(h==='?')return'<span class="q">시간 확인 필요</span>';let s=`<span class="${p.s==='u'&&h!=='24'?'q':'o'}">${hh(h)}</span>`;if(n.d===day&&h!=='24')s=(at(p,day,n.m)==='open'?'<span class="o">지금 영업 시간</span> · ':'<span class="x">지금은 닫힘</span> · ')+s;return s+(p.s==='u'&&h!=='24'?' · 확인 필요':'')};
const gm=p=>`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.j)}&query_place_id=${p.p}`;
const gd=p=>`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(p.j)}&destination_place_id=${p.p}&travelmode=transit`;
const dist=p=>{if(!pos)return null;const r=Math.PI/180,x=(p.ll[1]-pos[1])*r*Math.cos(pos[0]*r),y=(p.ll[0]-pos[0])*r;return Math.hypot(x,y)*6371};
const far=(a,b)=>{const r=Math.PI/180;return Math.hypot((a[1]-b[1])*Math.cos(b[0]*r),a[0]-b[0])*r*6371};
const who=(id,k='f')=>Object.entries(S.friends).filter(([,v])=>v[id]&&v[id][k]).map(([n])=>n);
const km=x=>x==null?'':x<1?`${Math.round(x*100)*10}m · `:`${x.toFixed(1)}km · `;
let tt;const TO=$('#toast'),toast=s=>{const t=TO;($('#sheet').open?$('#sheet'):document.body).append(t);t.textContent=s;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),2400)};
const copy=async s=>{try{await navigator.clipboard.writeText(s);return true}catch{const a=document.createElement('textarea');a.value=s;($('#sheet').open?$('#sheet'):document.body).append(a);a.select();let ok=false;try{ok=document.execCommand('copy')}catch{}a.remove();return ok}};
const locate=()=>new Promise(r=>{if(!navigator.geolocation)return r(false);navigator.geolocation.getCurrentPosition(p=>{pos=[p.coords.latitude,p.coords.longitude];r(true)},()=>r(false),{enableHighAccuracy:true,timeout:9000,maximumAge:60000})});
const dayBar=()=>`<div class="days">${DAYS.map((d,i)=>`<button data-day="${i}" class="${i===day?'on':''}" aria-pressed="${i===day}">${d[0]}<small>${d[1]}요일</small></button>`).join('')}</div>`;
const card=id=>{const p=P[id],k=rank(id);return`<button class="pl ${k?'dim':''}" data-open="${id}"><span class="ph"><img src="img/${id}.jpg" alt="" loading="lazy"></span><span class="tx"><b>${k?`<em class="tag">${k===2?'다녀옴':'안 갈 듯'}</em>`:''}${esc(p.n)}${S.fav[id]?' <span class="mine">♥</span>':''}${who(id).length?` <span class="mine" style="font-size:13px">♥ ${esc(who(id).join(', '))}</span>`:''}</b><p>${esc(p.o)}</p><span class="meta">${p.e} ${km(dist(p))}${esc(p.a)}<br>구글 ${p.st.toFixed(1)}${p.tr?` · 타베로그 <b class="tb">${p.tr.toFixed(2)}</b>`:''}<br>${stat(p)}</span></span></button>`};
const wxt=c=>c>=71&&c<=77?'눈':c>=51?'비':c>=45?'안개':c>=3?'흐림':c>=1?'구름 조금':'맑음';

function today(){const w=WX[day],ids=Object.keys(P),off=ids.filter(i=>P[i].h[day]==='x').length,picks=ids.filter(i=>!rank(i)&&(S.fav[i]||who(i).length));
const byOpen=a=>a.sort((x,y)=>rank(x)-rank(y)||(P[x].h[day]==='x')-(P[y].h[day]==='x')||P[y].st-P[x].st);
const fly=(S.fo&&FO[S.fo])||(S.fb&&FB[S.fb]);
$('#today').innerHTML=`<h1>어느 동네 갈까</h1><p class="sub" style="margin-top:6px">끌리는 동네를 눌러 보세요. 날짜는 그날 여는 곳을 보는 버튼이에요.</p>${dayBar()}
<div class="card wx"><b>${w[1]}~${w[2]}°</b><span>${wxt(w[0])} · 강수확률 ${w[3]}%<br><span class="sub">${DAYS[day][0]}에 쉬는 곳 ${off}곳${w[3]>=60?' · 비 오면 놀기의 「실내만」':''}</span></span></div>
${picks.length?`<h2>가고 싶은 곳</h2>${byOpen(picks).map(card).join('')}<h2>동네</h2>`:''}
${G.map((g,n)=>{const a=ids.filter(i=>g[2].includes(P[i].a)),e=byOpen(a.filter(i=>P[i].k==='eat')),d=byOpen(a.filter(i=>P[i].k==='do')),ds=a.map(i=>far(P[i].ll,HUB)).sort((x,y)=>x-y),m=ds[ds.length>>1];return`<details class="gr" data-g="${n}" ${gOpen.has(n)?'open':''}><summary><span>${g[0]}<small>${g[1]}<br>${[e.length?`먹을 곳 ${e.length}`:'',d.length?`놀 곳 ${d.length}`:''].filter(Boolean).join(', ')}${n===0||n===6?'':` · 산노미야역에서 직선 ${n===4?ds[0].toFixed(1)+'~'+ds.at(-1).toFixed(1):m<10?m.toFixed(1):Math.round(m)}km`}</small></span></summary><div><button class="btn" data-gm="${n}" style="margin-bottom:14px">이 동네 지도로 보기</button>${d.length?`<h3>놀 곳</h3>${d.map(card).join('')}`:''}${e.length?`<h3>먹을 곳</h3>${e.map(card).join('')}`:''}</div></details>`}).join('')}
${S.hotel?`<div class="card it" style="grid-template-columns:1fr auto;border:0;padding:16px"><span class="nm">${esc(S.hotel)}<small>${esc(S.hnote||'우리 숙소')}</small></span><a class="go" href="${hotelGo()}" target="_blank" rel="noopener">숙소로</a></div>`:''}
${fly?`<div class="card"><h3 style="margin:0 0 6px">비행기</h3><dl class="kv">${FO[S.fo]?`<dt>1일 갈 때</dt><dd>인천 ${FO[S.fo][0]} → 고베 ${FO[S.fo][1]}</dd>`:''}${FB[S.fb]?`<dt>3일 올 때</dt><dd>고베 ${FB[S.fb][0]} → 인천 ${FB[S.fb][1]}</dd>`:''}</dl></div>`:''}`}

const CH={eat:['전체','스테이크','양식','면·만두','카페·빵','술·안주'],do:['전체','구경','쇼핑','온천','실내만']};
function list(k){let ids=Object.keys(P).filter(i=>P[i].k===k&&(fil[k]==='전체'||(fil[k]==='실내만'?P[i].in:P[i].c===fil[k])));const W=ids.filter(i=>rank(i)===2),N=ids.filter(i=>rank(i)===1);ids=ids.filter(i=>!rank(i));const all=ids.length;if(openOnly[k])ids=ids.filter(i=>P[i].h[day]!=='x');const hid=all-ids.length;
const so=sort==='tabe'&&k==='do'?'star':sort;ids.sort((a,b)=>so==='near'&&pos?dist(P[a])-dist(P[b]):(so==='tabe'?(P[b].tr||0)-(P[a].tr||0):0)||(P[b].st-P[a].st)||(P[b].cn-P[a].cn));
$('#'+k).innerHTML=`<h1>${k==='eat'?'뭐 먹지':'뭐 하지'}</h1>${dayBar()}<div class="chips">${CH[k].map(c=>`<button class="chip ${fil[k]===c?'on':''}" data-fil="${c}">${c}</button>`).join('')}</div>
<div class="chips"><button class="chip ${openOnly[k]?'on':''}" data-oo aria-pressed="${openOnly[k]}">${DAYS[day][0]} 여는 곳만</button><button class="chip ${so==='star'?'on':''}" data-sort="star">${k==='eat'?'구글 별점순':'별점순'}</button>${k==='eat'?`<button class="chip ${so==='tabe'?'on':''}" data-sort="tabe">타베로그순</button>`:''}<button class="chip ${sort==='near'?'on':''}" data-sort="near">가까운 순</button></div>
${ids.map(card).join('')||`<div class="card">${all?'이날 여는 곳이 없어요. 다른 날을 눌러 보세요.':'남은 곳이 없어요.'}</div>`}${hid?`<p class="sub">${DAYS[day][0]}에 쉬는 ${hid}곳은 숨겼어요.</p>`:''}${N.length?`<h2>안 갈 듯</h2>${N.map(card).join('')}`:''}${W.length?`<h2>다녀온 곳</h2>${W.map(card).join('')}`:''}`}

function sheet(id){sel=id;const p=P[id],wf=who(id),wx=who(id,'x');
$('#sheet').innerHTML=`<button class="close" data-close aria-label="닫기">✕</button><img class="hero" src="img/${id}.jpg" alt="${esc(p.n)}"><div class="sh"><h2>${esc(p.n)}</h2><p class="jp" lang="ja">${esc(p.j)}</p><p class="sub">${esc(p.a)} · ${esc(p.c)}</p>
<div class="pick"><button class="chip ${S.fav[id]?'heart':''}" data-mk="fav" aria-pressed="${!!S.fav[id]}">${S.fav[id]?'♥ 가고 싶어요':'♡ 가고 싶어요'}</button><button class="chip ${S.skip[id]?'on':''}" data-mk="skip" aria-pressed="${!!S.skip[id]}">🙈 안 갈 듯</button></div>
${wf.length||wx.length?`<p class="sub" style="margin:0 0 12px">${wf.length?`<span class="mine">♥ ${esc(wf.join(', '))}</span> 가고 싶대요`:''}${wf.length&&wx.length?' · ':''}${wx.length?`🙈 ${esc(wx.join(', '))} 안 갈 듯하대요`:''}</p>`:''}
<div class="card"><h3>별점과 후기</h3><div class="rt"><span><b>구글 ${p.st.toFixed(1)}</b><small>${p.cn.toLocaleString()}개</small></span><a class="go" href="${gm(p)}" target="_blank" rel="noopener">후기 보기</a></div>${p.tb?`<div class="rt"><span><b>타베로그 <i class="tb">${p.tr.toFixed(2)}</i></b><small>일본 사람들 후기 ${p.tn.toLocaleString()}개</small></span><a class="go" href="${tbl(p)}" target="_blank" rel="noopener">후기 보기</a></div><p class="sub" style="margin-top:8px">타베로그는 점수가 짜요. 3.5만 넘어도 잘하는 집이에요.</p>`:''}</div>
<div class="card"><h3>다녀온 사람들 말로는</h3><p>${esc(p.g)}</p><p style="margin-top:8px"><b>알고 가기</b> ${esc(p.w)}</p>${p.m?`<p style="margin-top:8px"><b>시킬 것</b> ${esc(p.m)}</p>`:''}</div>
<div class="card"><h3>여는 시간</h3><dl class="kv">${p.h.map((h,i)=>`<dt>${DAYS[i][0]} ${DAYS[i][1]}</dt><dd class="${h==='x'?'x':''}">${hh(h)}</dd>`).join('')}</dl>${p.h.every(h=>h==='24')?'':`<p class="sub" style="margin-top:8px">${p.h[0]==='?'?'구글 지도에서 확인하세요':SRC[p.s]}</p>`}</div></div>
<div class="act"><button class="btn" data-mk="went" aria-pressed="${!!S.went[id]}">${S.went[id]?'↩ 안 갔어요':'✓ 다녀옴'}</button><button class="btn" data-om>지도</button><a class="btn pri" href="${gd(p)}" target="_blank" rel="noopener">길찾기</a></div>`;
const s=$('#sheet');if(!s.open)s.showModal();s.scrollTop=s._k?s.scrollTop:0}
// 셋 중 서로 안 맞는 표시는 같이 지운다
function mark(k){const on=!S[k][sel];if(on){S[k][sel]=1;if(k==='skip'){delete S.fav[sel];delete S.went[sel]}else delete S.skip[sel]}else delete S[k][sel];const ok=save();keep();$(`#sheet [data-mk="${k}"]`).focus({preventScroll:true});if(ok)toast(!on?'되돌렸어요':k==='skip'?'흐리게 하고 목록 아래로 내렸어요':k==='went'?'다녀온 곳으로 옮겼어요':'맨 앞 「가고 싶은 곳」에 넣었어요')}

const SAY=[['예약했어요. 이름은 ○○예요','予約した○○です','요야쿠시타 ○○데스'],['네 명이에요','四人です','요닌데스'],['얼마나 기다려요?','どのくらい待ちますか','도노쿠라이 마치마스카'],['추천이 뭐예요?','おすすめは何ですか','오스스메와 난데스카'],['이거 주세요','これをください','코레오 쿠다사이'],['한국어 메뉴 있어요?','韓国語のメニューはありますか','캉코쿠고노 메뉴와 아리마스카'],['카드 돼요?','カードは使えますか','카도와 츠카에마스카'],['계산해 주세요','お会計お願いします','오카이케 오네가이시마스'],['포장해 주세요','持ち帰りでお願いします','모치카에리데 오네가이시마스'],['오늘 몇 시까지 해요?','今日は何時までですか','쿄와 난지마데데스카'],['짐 맡길 수 있어요?','荷物を預けられますか','니모츠오 아즈케라레마스카'],['새해 복 많이 받으세요','あけましておめでとうございます','아케마시테 오메데토 고자이마스']];
const CK=['여권','Visit Japan Web 등록','현금 엔화 (윤윤, 모토마치 케이크는 현금만)','교통카드 (ICOCA 또는 아이폰 지갑)','eSIM 또는 로밍','저녁 스테이크집 예약','우산과 바람막이 (첫날 비)','두꺼운 옷과 장갑 (마야산)','돼지코와 보조배터리'];
function more(){const shut=Object.keys(P).filter(i=>P[i].h.includes('x'));
$('#more').innerHTML=`<h1>더보기</h1>
<h2>일행이랑 맞추기</h2><div class="card"><label class="f" style="margin-top:0" for="mn">내 이름</label><input type="text" id="mn" maxlength="12" value="${esc(S.me)}" placeholder="일행에게 보일 이름"><div class="row"><button class="btn pri" data-share>링크 보내기</button></div><p class="sub">「가고 싶어요」와 「안 갈 듯」이 링크에 담겨요. 서로 받으면 누가 어디 가고 싶은지 이름이 떠요. 숙소와 비행기는 안 담겨요.</p></div>
<h2>챙겨 둘 것</h2>
<details><summary>숙소와 비행기</summary><div><label class="f" for="fo">가는 비행기 (대한항공, 인천 출발)</label><select id="fo"><option value="">고르세요</option>${Object.entries(FO).map(([k,v])=>`<option value="${k}" ${S.fo===k?'selected':''}>${k} · ${v[0]} 출발, ${v[1]} 도착</option>`).join('')}</select><label class="f" for="fb">오는 비행기 (고베 출발)</label><select id="fb"><option value="">고르세요</option>${Object.entries(FB).map(([k,v])=>`<option value="${k}" ${S.fb===k?'selected':''}>${k} · ${v[0]} 출발, ${v[1]} 도착</option>`).join('')}</select><label class="f" for="ho">숙소 이름</label><input type="text" id="ho" value="${esc(S.hotel)}" placeholder="일본어나 영어로">${S.hotel?`<div class="row"><a class="btn pri" target="_blank" rel="noopener" href="${hotelGo()}">숙소로 길찾기</a></div>`:''}<label class="f" for="fl">메모</label><input type="text" id="fl" value="${esc(S.flight)}" placeholder="예: 라운지, 모이는 시간"><p class="sub" style="margin-top:8px">이 폰에만 저장돼요. 예약번호는 적지 마세요.</p></div></details>
<details><summary>공항에서 시내, 시내에서 이동</summary><div><p><b>고베공항 → 산노미야</b><br>국제선은 2터미널이에요. 공항역까지 걷거나 무료 순환버스를 타고, 포트라이너로 약 18분, 340엔. 2터미널에서 산노미야로 바로 가는 버스도 있어요.</p><p style="margin-top:10px"><b>시내</b><br>산노미야, 모토마치, 난킨마치, 항구는 걸어서 이어져요. 시티루프 버스는 1월 3일까지 하버랜드에 안 서요. 하버랜드는 JR 고베역에서 걸어가세요.</p></div></details>
<details><summary>가게에서 쓸 말</summary><div>${SAY.map((s,i)=>`<div class="say"><div><span class="sub">${s[0]}</span><div class="jp" lang="ja">${s[1]}</div><span class="sub">${s[2]}</span></div><button class="go" data-say="${i}">듣기</button></div>`).join('')}</div></details>
<details><summary>준비물</summary><div>${CK.map((c,i)=>`<label class="ck"><input type="checkbox" data-ck="${i}" ${S.ck[i]?'checked':''}>${c}</label>`).join('')}</div></details>
<details><summary>새해에 쉬는 곳</summary><div>${shut.map(i=>`<div class="ck"><span style="flex:1">${esc(P[i].n)}</span><span class="x">${P[i].h.map((h,d)=>h==='x'?DAYS[d][0]:'').filter(Boolean).join(', ')}</span></div>`).join('')}<p style="margin-top:12px"><b>3일 내내 쉬어요</b><br>프로인드리브, 히로시게 규동, 아카만 교자, 효고현립미술관</p></div></details>
<details><summary>폰에 앱으로 깔기</summary><div><p>아이폰은 사파리에서 공유 버튼, 「홈 화면에 추가」. 안드로이드는 크롬 메뉴에서 「홈 화면에 추가」.</p><p class="sub" style="margin-top:8px">사파리와 홈 화면 앱은 저장이 따로라서, 깔고 나서 쓰기 시작하세요. 글과 사진은 인터넷이 끊겨도 보여요.</p></div></details>
<p class="sub">구글과 타베로그 별점, 시간, 후기 요약은 2026년 12월 29일 기준이에요. 사진은 구글 지도 이용자 사진이에요.</p>`}

// ── 지도. 핀은 이모지, 겹치면 하나로 묶고 +숫자, 이름은 자리가 있을 때만 붙인다
let M,LG,MEP,foc=null,msel=null,mids=[],deckIds=[];
const STN=[['산노미야역',34.6949,135.1951],['모토마치역',34.6896,135.1872],['고베역',34.6793,135.1783],['신고베역',34.7061,135.1959],['고베공항',34.6373,135.2291]];
const js=u=>new Promise((ok,no)=>{const e=document.createElement('script');e.src=u;e.onload=ok;e.onerror=no;document.head.append(e)});
async function base(){let old=false;const osm=()=>{if(old)return;old=true;L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,className:'soft',attribution:'© OpenStreetMap'}).addTo(M)};
try{await js('lib/maplibre-gl.js');await js('lib/leaflet-maplibre-gl.js');const st=await(await fetch('lib/style.json')).json(),g=L.maplibreGL({style:st,interactive:false,attribution:'© OpenFreeMap © OpenMapTiles © OpenStreetMap'}).addTo(M),m=g.getMaplibreMap();let up=false;m.on('load',()=>up=true);m.on('error',()=>{if(!up&&!old){osm();M.removeLayer(g)}})}catch{osm()}}
const wide=(()=>{const c=document.createElement('canvas').getContext('2d');return t=>{c.font='700 13px -apple-system,"Apple SD Gothic Neo","Noto Sans KR",sans-serif';return Math.ceil(c.measureText(t).width)+4}})();
const short=n=>n.split(' · ')[0].replace(/ (본점|산노미야|이쿠타로드|모자이크점|산플라자점)$/,'').replace(/^아리마 온천 /,'');
const pri=i=>i===msel?1e6:i==='_h'?1e5:(S.fav[i]||who(i).length?1e4:0)-(rank(i)?3e4:0)-(P[i].h[day]==='x'?1e3:0)+P[i].st*Math.log10(P[i].cn+10);
const homeCard=()=>`<div class="card it home" style="grid-template-columns:1fr auto;border:0;padding:16px;margin:0"><span class="nm">🏨 ${esc(S.hotel)}<small>${esc(S.hnote)}</small></span><a class="go" href="${hotelGo()}" target="_blank" rel="noopener">숙소로</a></div>`;
function deck(ids){deckIds=ids;$('#mc').innerHTML=ids.length?`${ids.length>1?`<p class="cnt">이 자리에 ${ids.length}곳 · 옆으로 넘기세요</p>`:''}<div class="deck">${ids.map(i=>i==='_h'?homeCard():card(i)).join('')}</div>`:''}
function paint(){if(!M)return;LG.clearLayers();const z=M.getZoom(),ll=i=>i==='_h'?S.hll:P[i].ll,all=[...mids,...(Array.isArray(S.hll)?['_h']:[])].sort((a,b)=>pri(b)-pri(a)),lead=[];
for(const id of all){const q=M.project(ll(id),z);let n=null,nd=id==='_h'||id===msel||pri(id)>5e3?15:38;for(const g of lead){const d=Math.hypot(g.q.x-q.x,g.q.y-q.y);if(d<nd){nd=d;n=g}}n?n.m.push(id):lead.push({id,q,m:[id]})}
const box=lead.map(g=>[g.q.x-18,g.q.y-18,g.q.x+18,g.q.y+18,g]),hit=(b,own)=>box.some(o=>o[4]!==own&&b[0]<o[2]&&b[2]>o[0]&&b[1]<o[3]&&b[3]>o[1]);
const v=M.getPixelBounds(),cut=b=>b[2]>v.min.x&&b[0]<v.max.x&&(b[0]<v.min.x+4||b[2]>v.max.x-4);const stn=()=>{for(const[n,a,o]of STN){const q=M.project([a,o],z),w=wide(n)/2+7;for(const dy of[0,-30,30,-52,52]){const b=[q.x-w,q.y+dy-11,q.x+w,q.y+dy+11,null];if(!hit(b)){box.push(b);L.marker([a,o],{interactive:false,keyboard:false,zIndexOffset:-2000,icon:L.divIcon({className:'',iconSize:[0,0],html:`<div class="stn" style="top:${dy}px">${n}</div>`})}).addTo(LG);break}}}};
lead.forEach((g,k)=>{if(k===1||lead.length===1&&!k)stn();const p=P[g.id],nm=p?short(p.n)+(p.h[day]==='x'?' 휴무':''):'숙소',w=wide(nm),{x,y}=g.q;
const cs=[['b',[x-w/2,y+19,x+w/2,y+36]],['r',[x+20,y-9,x+20+w,y+9]],['l',[x-20-w,y-9,x-20,y+9]],['t',[x-w/2,y-36,x+w/2,y-19]]];for(const[c,b]of[...cs.filter(a=>!cut(a[1])),...cs.filter(a=>cut(a[1]))]){if(!hit(b,g)&&!(c==='t'&&g.m.length>1)){box.push([...b.slice(0,4),null]);g.lab=c;break}}
if(!g.lab&&g.id===msel)g.lab='b';
const cls=p?`${p.k} ${p.h[day]==='x'?'shut':''} ${rank(g.id)?'dim':''} ${S.fav[g.id]||who(g.id).length?'fav':''}`:'home',n=g.m.length;
L.marker(ll(g.id),{title:nm+(n>1?` 외 ${n-1}곳`:''),zIndexOffset:g.id===msel?5000:2000-k*20,icon:L.divIcon({className:'',iconSize:[40,40],iconAnchor:[20,20],html:`<div class="pin ${cls} ${g.id===msel?'sel':''}"><i>${p?p.e:'🏨'}</i>${n>1?`<u>+${n-1}</u>`:''}${g.lab?`<b class="${g.lab}">${esc(nm)}</b>`:''}</div>`})}).on('click',()=>tap(g)).addTo(LG)})}
// 많이 겹친 곳은 확대해서 풀고, 몇 곳 안 되거나 더 못 푸는 곳은 카드로 넘겨 본다
function tap(g){const b=L.latLngBounds(g.m.map(i=>i==='_h'?S.hll:P[i].ll)),z=M.getZoom();if(g.m.length>4&&z<17){msel=null;deck([]);M.flyTo(b.getCenter(),Math.min(18,Math.max(z+1.5|0,M.getBoundsZoom(b,false,[60,160]))),{duration:.5});return}msel=g.id;deck(g.m);paint()}
function map(stay){if(!window.L){$('#lm').textContent='지도를 불러오지 못했어요';return}
if(!M){M=L.map('lm',{zoomControl:false,maxZoom:19,minZoom:8}).setView([34.6895,135.19],14);base();LG=L.layerGroup().addTo(M);M.on('click',()=>{msel=null;deck([]);paint()});M.on('zoomend',paint)}
const F=[['all','전체'],['eat','🍽️ 먹기'],['do','🎡 놀기'],['fav','♥ 가고 싶은 곳'],...G.map((g,n)=>['g'+n,g[0]])];$('#mf').innerHTML=F.map(f=>`<button class="chip ${mfil===f[0]?'on':''}" data-mf="${f[0]}">${f[1]}</button>`).join('')+DAYS.map((d,i)=>i===day?'':`<button class="chip" data-day="${i}">${d[0]}로</button>`).join('');
const gi=/^g\d$/.test(mfil)?G[+mfil[1]]:null;mids=Object.keys(P).filter(i=>gi?gi[2].includes(P[i].a):mfil==='all'||(mfil==='fav'?!rank(i)&&(S.fav[i]||who(i).length):P[i].k===mfil));
if(stay===true){deck(deckIds);paint();return}
const fc=foc;foc=null;msel=fc;deck(fc?[fc]:[]);setTimeout(()=>{M.invalidateSize();if(fc)M.setView(P[fc].ll,17,{animate:false});else{const near=mids.map(i=>P[i].ll).filter(l=>gi||mfil==='fav'||(Math.abs(l[0]-34.69)<.03&&Math.abs(l[1]-135.19)<.03));if(near.length)M.fitBounds(near,{paddingTopLeft:[34,90],paddingBottomRight:[34,50],maxZoom:17,animate:false})}paint()},60);if(!mids.length)toast('고른 곳이 아직 없어요')}

const enc=o=>{const b=new TextEncoder().encode(JSON.stringify(o));let s='';b.forEach(c=>s+=String.fromCharCode(c));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
const dec=s=>JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))));
async function share(){if(!S.me){toast('이름부터 적어 주세요');$('#mn').focus();return}const u=location.href.split('#')[0]+'#s='+enc({n:S.me,f:Object.keys(S.fav).filter(i=>P[i]),x:Object.keys(S.skip).filter(i=>P[i])});if(navigator.share){try{await navigator.share({title:'고베 여행',url:u});return}catch(e){if(e.name==='AbortError')return}}toast(await copy(u)?'링크를 복사했어요':'복사가 안 됐어요')}
// 숙소는 공개 코드에 넣지 않고 링크 뒤(#m=)로만 받는다
function mine(){const m=location.hash.match(/^#m=(.+)/);if(!m)return;history.replaceState(null,'',location.pathname+location.search+'#today');try{const o=dec(m[1]);S.hotel=String(o.h||'').slice(0,60);S.hnote=String(o.t||'').slice(0,120);S.hll=Array.isArray(o.l)&&o.l.length===2&&o.l.every(Number.isFinite)?o.l:null;if(FO[o.fo])S.fo=o.fo;if(FB[o.fb])S.fb=o.fb;if(save())toast('숙소를 넣었어요')}catch{toast('링크가 잘려서 못 읽었어요')}}
function take(){const m=location.hash.match(/^#s=(.+)/);if(!m)return;history.replaceState(null,'',location.pathname+location.search+'#today');let o;try{o=dec(m[1]);const n=String(o.n||'일행').slice(0,12),rv={},ct={f:0,x:0};for(const k of ['f','x'])for(const i of Array.isArray(o[k])?o[k]:[])if(typeof i==='string'&&Object.hasOwn(P,i)&&!rv[i]){rv[i]={[k]:1};ct[k]++}
const s=$('#sheet');s.innerHTML=`<div class="sh"><h2>${esc(n)}님이 보냈어요</h2><p style="margin:10px 0">가고 싶은 곳 ${ct.f}개, 안 갈 듯한 곳 ${ct.x}개. 내 표시는 그대로 있어요.</p><button class="btn pri" id="t1">받기</button><div style="height:8px"></div><button class="btn" data-close>안 받기</button></div>`;s.showModal();
$('#t1').onclick=()=>{Object.defineProperty(S.friends,n,{value:rv,enumerable:true,configurable:true,writable:true});save();s.close();draw();toast('받았어요')}}catch{toast('링크가 잘려서 못 읽었어요')}}

const TABS=[['today','동네','<path d="M3 21h18M5 21V10l5-4v15M10 9h9v12M13 13h3M13 17h3"/>'],['eat','먹기','<path d="M7 3v8M4 3v5a3 3 0 0 0 6 0V3M7 11v10M17 3c-2 1-3 4-3 7h3zM17 3v18"/>'],['do','놀기','<path d="M7 4h10M8 20h8M8 4c0 6 2 5 2 8s-2 4-2 8M16 4c0 6-2 5-2 8s2 4 2 8M9 12h6"/>'],['map','지도','<path d="M12 21s-7-6.500-7-12a7 7 0 0 1 14 0c0 5.500-7 12-7 12z"/><circle cx="12" cy="9" r="2.500"/>'],['more','더보기','<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.500"/>']];
let tab='today';const draw=()=>{({today,eat:()=>list('eat'),do:()=>list('do'),map,more})[tab]()};
function go(t,top=true){tab=TABS.some(x=>x[0]===t)?t:'today';$$('.v').forEach(v=>v.classList.toggle('on',v.id===tab));$('#bar').innerHTML=TABS.map(x=>`<button data-tab="${x[0]}" class="${x[0]===tab?'on':''}" ${x[0]===tab?'aria-current="page"':''}><svg viewBox="0 0 24 24" aria-hidden="true">${x[2]}</svg>${x[1]}</button>`).join('');draw();if(top)scrollTo(0,0)}
document.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b){if(e.target===$('#sheet'))$('#sheet').close();return}const d=b.dataset;
if(d.tab){history.replaceState(null,'','#'+d.tab);go(d.tab)}else if(d.day){day=+d.day;draw()}else if(d.open)sheet(d.open);else if('close'in d)$('#sheet').close();
else if(d.fil){fil[tab]=d.fil;draw()}else if('oo'in d){openOnly[tab]=!openOnly[tab];draw()}else if(d.sort){if(d.sort==='near'&&!pos&&!await locate()){toast('위치를 못 받았어요. 위치 권한을 켜 주세요');return}sort=d.sort;draw()}
else if(d.mf){mfil=d.mf;map()}else if(b.id==='me'){if(await locate()){if(MEP)MEP.remove();MEP=L.circleMarker(pos,{radius:8,color:'#fff',weight:3,fillColor:'#1a73e8',fillOpacity:1}).addTo(M);M.setView(pos,16)}else toast('위치를 못 받았어요. 위치 권한을 켜 주세요')}
else if(d.mk)mark(d.mk);else if('om'in d){foc=sel;mfil='all';history.replaceState(null,'','#map');go('map');$('#sheet').close()}
else if(d.gm){mfil='g'+d.gm;history.replaceState(null,'','#map');go('map')}
else if('share'in d)share();
else if(d.say){if(!window.speechSynthesis)return toast('이 폰에선 소리가 안 나요');const u=new SpeechSynthesisUtterance(SAY[+d.say][1].replace('○○',S.me||''));u.lang='ja-JP';u.rate=.85;speechSynthesis.cancel();speechSynthesis.speak(u)}
});
function keep(){const s=$('#sheet'),t=s.scrollTop;s._k=1;sheet(sel);s.scrollTop=t;s._k=0}
document.addEventListener('input',e=>{const t=e.target,d=t.dataset;if(t.id==='mn'){S.me=t.value.trim();save()}else if(t.id==='ho'){S.hotel=t.value.trim();S.hll=null;S.hnote='';save()}else if(t.id==='fl'){S.flight=t.value;save()}else if(d.ck){S.ck[d.ck]=t.checked;save()}});
document.addEventListener('change',e=>{const t=e.target,d=t.dataset;if(t.id==='ho'){more();$$('#more details')[0].open=true}else if(t.id==='fo'||t.id==='fb'){S[t.id]=t.value;save();toast('저장했어요')}});
document.addEventListener('toggle',e=>{const g=e.target.dataset?.g;if(g!=null)e.target.open?gOpen.add(+g):gOpen.delete(+g)},true);
$('#sheet').addEventListener('close',()=>{const y=scrollY;if(tab!=='map')draw();else map(true);scrollTo(0,y)});
addEventListener('hashchange',()=>{if(/^#s=/.test(location.hash))take();else if(/^#m=/.test(location.hash)){mine();go('today')}else go(location.hash.slice(1))});
fetch('https://api.open-meteo.com/v1/forecast?latitude=34.69&longitude=135.19&daily=weather_code,temperature_2m_min,temperature_2m_max,precipitation_probability_max,wind_speed_10m_max&timezone=Asia%2FTokyo&start_date=2027-01-01&end_date=2027-01-03').then(r=>r.json()).then(j=>{const q=j.daily;if(q?.time?.length===3){WX=q.time.map((_,i)=>[q.weather_code[i],Math.round(q.temperature_2m_min[i]),Math.round(q.temperature_2m_max[i]),q.precipitation_probability_max[i],Math.round(q.wind_speed_10m_max[i])]);wxLive=true;if(tab==='today'&&!$('#sheet').open)today()}}).catch(()=>{});
mine();const h0=location.hash;go(/^#s=/.test(h0)?'today':h0.slice(1)||'today');take();
if('serviceWorker'in navigator&&/^https?:/.test(location.protocol))navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).catch(()=>{});
