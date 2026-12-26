const $=id=>document.getElementById(id), iso=i=>new Date(Date.UTC(2027,0,29+i)).toISOString().slice(0,10), date=i=>iso(i).slice(5).replace('-','/'), week=i=>'五六日一二三四'[i%7], join=(a,f)=>a.map(f).join('');
let d,day=0,view=1,run=0;
const art=`<svg viewBox="0 0 500 180" preserveAspectRatio="xMaxYMax meet" aria-hidden="true">
<defs><pattern id="arches" width="20" height="26" patternUnits="userSpaceOnUse" y="117"><path d="M4 24V10a6 6 0 0112 0V24" fill="#185b49"/></pattern><g id="tree"><path d="M0 0Q-15 -10 0 -75Q15 -10 0 0" fill="#092f27"/></g></defs>
<circle cx="354" cy="78" r="57" fill="#efb565"/><path fill="#357865" d="M0 155Q69 118 140 126T312 99T500 59V180H0Z"/>
<path fill="#76a18a" d="M30 166Q160 101 270 132T500 95V180H30Z"/>
<g stroke="#fee4aa" fill="none" stroke-width="2"><path d="M101 53q8 -3 15 5q3 -9 13 -10M132 35q6 -3 12 4q4 -8 11 -8M401 38q7 -4 15 4q4 -10 12 -10"/></g>
<path fill="#e6b476" d="M142 161v-42l36 -14 38 13v42M315 160V97l20 -10 24 13v60M360 157v-40l42 -14 36 10v45"/>
<path fill="#f9dba3" d="M198 155V94h80v61M286 155V58h22v97"/><path fill="#ca5138" d="M191 98Q193 59 238 37Q284 59 285 98ZM282 58l15 -37 15 37M128 121l51 -21 36 14 -2 6 -35 -12Z"/>
<path d="M238 20v19M231 37h14M207 97Q209 59 238 39Q265 60 269 97M238 39v58M192 98h92M283 61h28" fill="none" stroke="#ffe3ae" stroke-width="3"/>
<path fill="#104437" d="M292 69h10v11h-10zM292 87h10v11h-10zM154 130h9v14h-9zM172 130h9v14h-9z"/>
<path fill="#eebd83" d="M186 111H414V158H186Z"/><path d="M186 115H414" stroke="#b34f37" stroke-width="6"/><path fill="url(#arches)" d="M188 119H411V143H188Z"/>
<use href="#tree" x="115" y="164"/><use href="#tree" x="96" y="178"/><use href="#tree" x="431" y="148"/><use href="#tree" x="450" y="132"/><use href="#tree" x="470" y="146"/>
<path fill="#0b392e" d="M0 180Q158 136 280 150T500 114V180Z"/><path d="M130 180Q185 162 272 161T490 142M292 180Q403 175 500 153" stroke="#72977a" stroke-width="2" fill="none"/></svg>`;
let cities,places,tripMap,guideIndex=0,cityActive=-1;
const groups=[['A','旅程管理',1],['B','城市探索',8],['C','郵輪攻略',7],['D','行前準備',5],['F','實用手冊',9]];
const btn=(t,action,active=false)=>`<button class="${active?'on':''}" aria-pressed="${active}" onclick="${action}">${t}</button>`;
async function getTrip(pass){
 const cache=new Map(),read=async path=>{
 const r=await fetch('data/'+path+'.enc',{cache:'no-cache'});if(!r.ok)throw Error('missing');
 const x=Uint8Array.from(atob(await r.text()),v=>v.charCodeAt(0)),salt=x.slice(0,16),id=salt.join(',');
 if(!cache.has(id))cache.set(id,crypto.subtle.importKey('raw',new TextEncoder().encode(pass),'PBKDF2',false,['deriveKey']).then(k=>crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},k,{name:'AES-GCM',length:256},false,['decrypt'])));
 const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:x.slice(16,28)},await cache.get(id),x.slice(28));
 return JSON.parse(new TextDecoder().decode(plain))};
 const core=await read('trip');
 const [tr,ship,prep,route,...b]=await Promise.all(['transport','ship','checklist','routes',...Array.from({length:9},(_,i)=>'cities/b'+(i+1))].map(read));
 d={...core,...tr,...ship,...prep,...route};cities=b;
 places=new Map([...d.shared,...b.flatMap(c=>c.places)].map(pt=>{
 if(pt.cat==='住宿'){const h=d.hotels[+pt.name];pt.name=h[3];pt.note=h[4]}
 return [pt.id,pt]}))
}
$('gate').onsubmit=async e=>{e.preventDefault();const f=e.target;f.querySelector('button').disabled=true;$('err').textContent='正在開啟旅程…';
try{await getTrip(f.elements[0].value)}catch(err){$('err').textContent=err.name==='OperationError'?'旅程密碼不符或資料版本不一致':'資料未載入，請連線重新整理後再試';f.querySelector('button').disabled=false;return}
$('app').innerHTML=`<header>${art}<div><small>${d.name}　 /　 2027</small><h1>${d.title}</h1>01.29 — 02.14　·　${d.ship}</div></header><nav><div id="primary"></div><div id="subnav"></div></nav><div class="stats"><div><b>17</b>旅程天數</div><div><b>7</b>郵輪夜數</div><div><b>5</b>停靠港口</div></div><section class="panel" id="page"></section><div class="foot">Buon viaggio　·　2027　<button onclick="location.reload()">鎖定旅程</button></div>`;
const today=new Date().toLocaleDateString('sv-SE');day=Math.max(0,d.days.findIndex((_,i)=>iso(i)===today));show(1)}
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{$('offline').textContent='離線手冊已備妥'}).catch(()=>{});
// 2027-02-06 is lunar New Year. The preceding month ends on day 29.
const lunarDays='廿二 廿三 廿四 廿五 廿六 廿七 廿八 廿九 初一 初二 初三 初四 初五 初六 初七 初八 初九'.split(' ');
function lunar(i,detail=false){
 const fasting=[1,2,5,6,7,8,15].includes(i);
 return `<span class="lunar${fasting?' fast':''}">${detail?'農曆':''}${i<8?'臘月':'正月'}${lunarDays[i]}${fasting?(detail?'　* 十齋日':'*'):''}</span>`
}
const keyLabel='<span class="fastkey">* 十齋日</span>';
function hotel(i){return d.hotels.find(([a,b])=>i>=+a&&i<+b)}
const source=()=>`<p>靠離港時間參考 <a href="${d.source}" target="_blank" rel="noreferrer">公開航程 ↗</a>，以 MSC 船票及船上公告為準。離港時間與最晚回船時間不同。</p>`;
function show(i){disposeMap();view=i;run++;cityActive=-1;
const a=i<=4;
$('primary').innerHTML=join(groups,([letter,title,id])=>btn('<i>'+letter+'</i>'+title,'show('+id+')',letter==='A'?a:id===i));
$('subnav').hidden=!a;
$('subnav').innerHTML=a?join(['行程總覽','每日行程與交通','住宿安排','天氣預報'],(name,k)=>btn('A-'+(k+1)+' '+name,'show('+[0,1,4,2][k]+')',[0,1,4,2][k]===i)):'';
document.querySelector('.stats').hidden=!(i===0||i===1);const page=$('page');page.innerHTML='';
if(i===0)page.innerHTML= '<div class="top"><h2>17 天行程總覽</h2>'+keyLabel+'</div>'+source()+join(d.days,([title],n)=>`<div class="route"><button onclick="pick(${n})">${date(n)}（${week(n)}）${lunar(n)}</button><b>${title}</b><span>${hotel(n)?.[3]||'返家'}</span></div>`);
if(i===1){page.innerHTML='<div class="top"><h2>選擇日期</h2>'+keyLabel+'</div><div class="days">'+join(d.days,(_,n)=>`<button aria-label="${date(n)} 星期${week(n)} ${lunar(n,true).replace(/<[^>]+>/g,'')}" onclick="selectDay(${n})">${date(n)}<span class="${[1,2].includes(n%7)?'week':''}">${week(n)}</span>${lunar(n)}</button>`)+'</div><div id="timeline" aria-live="polite"></div>';selectDay(day)}
if(i===2)weather();
if(i===4)page.innerHTML='<h2>住宿安排</h2><div class="grid">'+join(d.hotels,([a,b,city,name,addr])=>`<div class="card"><time>${date(+a)} – ${date(+b)}　·　${b-a} 晚</time><b>${name}</b>${city}<p>${addr}${a==='1'?'<br>01/31 10:30 退房':''}</p>${(['1','2','10'].includes(a)||places.has('shahai')&&['0','15'].includes(String(a)))?'<a target="_blank" rel="noreferrer" href="https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(['0','15'].includes(String(a))?places.get('shahai').query:name+', '+addr+', Italy')+'">開啟地圖 ↗</a>　':''}<button onclick="pick(${a})">當日行程</button></div>`)+'</div>';
if(i===5)prep();if(i===7)ship();if(i===8)cityIndex();if(i===9)guide();
if(i===0)overviewMap();
if(document.querySelector('nav').getBoundingClientRect().top<0)document.querySelector('nav').scrollIntoView()}
function pick(i){day=i;show(1)}
function scheduledFlorenceWalks(i){
 const ids=cities.flatMap(c=>c.plan[i]||[]);
 const stops=ids.map(id=>places.get(id)).filter(Boolean);
 if(!stops.length)return null;
 const h=hotel(i),base={name:h[3],query:h[3]+', '+h[4]+', Firenze'};
 const route=[base,...stops.map(p=>({name:p.name,query:p.xy?p.xy.join(','):p.name+', Firenze'})),base];
 return route.slice(1).map((to,n)=>({
  mode:'步行建議',title:route[n].name+' → '+to.name,
  detail:'依今日已排地點順序導航，請先查看步行距離。',nav:[route[n].query,to.query,'walking']
 }));
}
function transferEvent(leg){
 const links=[];
 if(leg.nav){
  const [origin,destination,travelmode]=leg.nav;
  const query=new URLSearchParams({api:'1',origin,destination,travelmode});
  links.push('<a target="_blank" rel="noreferrer" href="https://www.google.com/maps/dir/?'+esc(query)+'">'+(travelmode==='walking'?'步行導航':'交通路線')+' ↗</a>');
 }
 if(leg.source){
  const [label,url]=leg.source;
  links.push('<a target="_blank" rel="noreferrer" href="'+esc(url)+'">'+esc(label)+' ↗</a>');
 }
 const steps=Array.isArray(leg.steps)&&leg.steps.length?'<ol class="transfer-steps">'+join(leg.steps,step=>'<li>'+esc(step)+'</li>')+'</ol>':'';
 return '<div class="event transfer"><time>'+esc(leg.mode)+'</time><b>'+esc(leg.title)+'</b><div class="sub">'+esc(leg.detail)+'</div>'+steps+ (links.length?'<div class="links">'+links.join(' ')+'</div>':'')+'</div>';
}
function dailyTimeline(i,events){
 const slots={...d.connections?.[i]};
 if(i>=11&&i<=13)slots[1]=scheduledFlorenceWalks(i)||slots[1];
 const legsAt=n=>join(slots[n]||[],transferEvent);
 return legsAt(0)+join(events,(e,n)=>{
  const [time,title,note]=e.split('~');
  return '<div class="event"><time>'+esc(time)+'</time><b>'+esc(title)+'</b><div class="sub">'+esc(note)+'</div></div>'+legsAt(n+1);
 });
}
function selectDay(i){disposeMap();day=i;document.querySelectorAll('.days button').forEach((b,n)=>{b.classList.toggle('on',n===i);b.setAttribute('aria-pressed',n===i)});
let [title,cities,...events]=d.days[i],h=hotel(i);if(h)events.push('當晚住宿~'+h[3]+'~'+h[4]+(i===1?'・隔日 10:30 退房':''));$('timeline').innerHTML=`<div class="top"><h2>${date(i)}（${week(i)}） ${title}</h2><span class="tag">DAY ${i+1} / 17</span></div>${lunar(i,true)}<div class="tools"><button onclick="document.getElementById('mapzone').scrollIntoView()">當日地圖 ↓</button><button onclick="const t=document.querySelector('#timeline > details');t.open=true;t.scrollIntoView()">交通與車票 ↓</button></div>${i>=3&&i<=10?source():''}${plans(i)}<div class="line">${dailyTimeline(i,events)}</div><div class="links"><button onclick="show(2)">當日天氣</button><button onclick="show(4)">住宿安排</button>${linksFor(i)}</div><div id="mapzone"></div><details><summary>全程交通與車票</summary>${transport()}</details>`;dayMap(i)}
function transport(){let page={};page.innerHTML='<h2>航班與鐵路交通</h2><p>所有時間皆為當地時間，跨日航班另標抵達日期。</p>'+join([0,1,2,10,14,14,16],(n,k)=>{let [t,r,note]=d.days[n][[3,2,3,3,2,3,2][k]].split('~');return `<div class="route"><time>${date(n)}　${[3,4].includes(k)?'鐵路':note.split('・')[0]}</time><b>${r}${n===2?' <span class="tag">已購票</span>':''}</b><span>${k===5?t.replace(' 起飛','')+' → '+date(n+1)+' '+d.days[n+1][2].split('~')[0].replace(' 抵達',''):t}</span>${[0,1,5,6].includes(k)?'<span class="sub">'+esc(note.split('・').slice(1).join('・'))+'</span>':''}</div>`})+'<h2>其他交通</h2>'+join([[0,2],[1,3],[3,2],[16,3]],([n,j])=>{let [t,r,c]=d.days[n][j].split('~');return `<div class="route"><time>${date(n)}　${t}</time><b>${r}</b><span>${c}</span></div>`}) ;return page.innerHTML+d.rail}
async function weather(){
const seq=++run,cache=new Map();
$('page').innerHTML='<div class="top"><h2>沿途天氣預報</h2><button onclick="weather()">重新取得預報</button></div><p>依城市當地日期顯示未來 16 天內的高低溫及降雨機率。資料來自 <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo ↗</a>。</p><div class="grid" id="wx"></div>';
let entries=[];for(let i of [day,...d.days.map((_,k)=>k).filter(k=>k!==day)])for(let city of d.days[i][1].split(' '))entries.push([i,city]);
$('wx').innerHTML=join(entries,([i,c],k)=>`<div class="card"><time>${date(i)}（${week(i)}）${i===day?'・已選日期':''}</time><b>${c||'海上日'}</b><p id="w${k}">${c?'查詢中…':'請參考船上天氣資訊'}</p><button onclick="pick(${i})">查看行程</button></div>`);
await Promise.all(entries.map(async([i,c],k)=>{if(!c)return;let [lat,lon]=d.coords[c],el=$('w'+k),today=new Date().toLocaleDateString('sv-SE',{timeZone:lon>100?'Asia/Shanghai':'Europe/Rome'}),days=(Date.parse(iso(i))-Date.parse(today))/86400000;
if(days<0||days>15){el.textContent=days<0?'日期已過':date(i-15)+' 起可查詢';return}
if(!cache.has(c))cache.set(c,fetch('https://api.open-meteo.com/v1/forecast?latitude='+lat+'&longitude='+lon+'&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16',{signal:AbortSignal.timeout(12000),referrerPolicy:'no-referrer'}).then(r=>r.json()).then(j=>j.daily));
try{let w=await cache.get(c);if(seq!==run)return;let j=w.time.indexOf(iso(i)),hi=w.temperature_2m_max[j],lo=w.temperature_2m_min[j],rain=w.precipitation_probability_max[j];el.textContent=Number.isFinite(hi)&&Number.isFinite(lo)?lo+' – '+hi+' °C ・ '+(Number.isFinite(rain)?'降雨 '+rain+'%'+(rain>=50?'，建議帶傘':''):'降雨資料未提供'):'尚無當日預報'}catch{el.textContent='暫時無法取得，請稍後重試'}}))}
