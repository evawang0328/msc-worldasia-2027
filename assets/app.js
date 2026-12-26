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
 return [pt.id,pt]}));
 initDailyPlaces()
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
function checkoutText(h){const x=h&&d.checkout?.[h[0]];return x?'最晚退房：'+date(+h[1])+' '+x[0]+'（'+x[1]+'）':''}
function checkoutInfo(h){const x=h&&d.checkout?.[h[0]];return x?'<div class="checkout-info"><b>'+esc(date(+h[1])+' '+x[0]+' 最晚退房')+'</b><small>'+esc(x[1])+(x[2]?' · <a href="'+esc(x[2])+'" target="_blank" rel="noreferrer">住宿規定 ↗</a>':'')+'</small></div>':''}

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
if(i===4)page.innerHTML='<h2>住宿安排</h2><div class="grid">'+join(d.hotels,([a,b,city,name,addr])=>`<div class="card"><time>${date(+a)} – ${date(+b)}　·　${b-a} 晚</time><b>${name}</b>${city}<p>${addr}</p>${name===d.ship&&d.cabinNumber?'<div class="cabin-info"><b>'+cabinLabel()+'</b></div>':''}${checkoutInfo([a,b,city,name,addr])}${(['1','2','10'].includes(a)||places.has('shahai')&&['0','15'].includes(String(a)))?'<a target="_blank" rel="noreferrer" href="https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(['0','15'].includes(String(a))?places.get('shahai').query:name+', '+addr+', Italy')+'">開啟地圖 ↗</a>　':''}<button onclick="pick(${a})">當日行程</button></div>`)+'</div>';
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
function railTicketCard(leg,links){
 const t=leg.ticket;
 return '<div class="event ticket-event"><section class="travel-ticket '+(['highspeed','flight'].includes(t.style)?t.style:'regional')+'"><div class="ticket-head"><div><span>'+esc(t.status||'已購票')+' · '+esc(t.date||'2/8')+'</span><strong>'+esc(t.train)+'</strong></div><span>'+esc(t.class)+'</span></div><div class="ticket-journey"><div><small>出發 Departure</small><strong class="ticket-clock">'+esc(t.dep)+'</strong><b>'+esc(t.from)+'</b><small>'+esc(t.fromZh)+'</small></div><div class="ticket-arrow" aria-hidden="true">→</div><div><small>抵達 Arrival'+(t.arrDate?' · '+esc(t.arrDate):'')+'</small><strong class="ticket-clock">'+esc(t.arr)+'</strong><b>'+esc(t.to)+'</b><small>'+esc(t.toZh)+'</small></div></div><div class="ticket-meta"><div><small>'+esc(t.durationLabel||'車程')+'</small><strong>'+esc(t.duration)+'</strong></div>'+(t.coach?'<div><small>Coach 車廂</small><strong>'+esc(t.coach)+'</strong></div>':'')+(t.seats?'<div><small>Seats 座位</small><strong>'+esc(t.seats)+'</strong></div>':'')+'</div><p class="ticket-note">'+esc(leg.detail)+'</p>'+(leg.steps?.length?'<div class="regional-advice"><b>區間車搭乘注意事項</b><ol class="quick-transfer">'+join(leg.steps,x=>'<li><span>'+esc(x)+'</span></li>')+'</ol></div>':'')+(links.length?'<div class="ticket-links">'+links.join(' ')+'</div>':'')+'</section></div>';
}
function stationTransferCard(leg,links,steps){
 return '<div class="event ticket-event"><section class="station-transfer-card"><div class="transfer-heading"><span>14:18 – 14:45 · Roma Termini</span><strong>轉乘 27 分鐘</strong></div><ol class="quick-transfer">'+join(leg.quickSteps,([title,detail])=>'<li><b>'+esc(title)+'</b><span>'+esc(detail)+'</span></li>')+'</ol><p class="transfer-alert">'+esc(leg.detail)+'</p><details><summary>完整轉乘步驟、誤點處理</summary>'+steps+(links.length?'<div class="ticket-links">'+links.join(' ')+'</div>':'')+'</details></section></div>';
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
 if(leg.kind==='rome-airport-arrival'&&d.romeArrival)return romeAirportArrival(leg,links);
 if(leg.ticket)return railTicketCard(leg,links);
 if(leg.kind==='station-transfer')return stationTransferCard(leg,links,steps);
 return '<div class="event transfer"><time>'+esc(leg.mode)+'</time><b>'+esc(leg.title)+'</b>'+(estimateForLeg(leg)?'<span class="walk-estimate">'+esc(estimateForLeg(leg))+'</span>':'')+'<div class="sub">'+esc(leg.detail)+'</div>'+steps+ (links.length?'<div class="links">'+links.join(' ')+'</div>':'')+'</div>';
}
const euro = amount => '€' + Number(amount).toFixed(2);
const minuteOf = time => time.split(':').reduce((h,m)=>h*60+Number(m));
const clockAt = minutes => String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0');
function airportReminder(leg){
 const p=d.returnPlan;
 return '<div class="event ticket-event"><section class="airport-reminder"><div class="transfer-heading"><span>13:00 左右 · Italo 車上</span><strong>記得買 2 張機場快線車票</strong></div><p>先確認 Italo 有無誤點，再用 Trenitalia App 購票，至少留 25～30 分鐘轉乘。</p><div class="purchase-short"><div><small>From</small><b>Roma Termini</b></div><span aria-hidden="true">→</span><div><small>To</small><b>Fiumicino Aeroporto</b></div></div><p><b>2 Adults · One Way · Leonardo Express</b><br>Eva 可用自己的帳號一次購買兩人車票。</p><div class="links"><a href="'+esc(p.app)+'" target="_blank" rel="noreferrer">iPhone App ↗</a><a href="'+esc(p.official)+'" target="_blank" rel="noreferrer">Trenitalia 官網 ↗</a></div><details class="return-disclosure"><summary>備援班次與誤點試算</summary>'+airportOptions()+delayCalculator()+'</details></section></div>';
}
function airportOptions(){
 const p=d.returnPlan,rows=arr=>join(arr,([train,dep,arrival,,choice])=>'<div class="airport-option"><div><b>'+esc(dep)+' → '+esc(arrival)+'</b><small>'+esc(train)+'</small></div><span>'+esc(choice)+'</span></div>');
 return '<section class="return-card airport-options"><h3>直達機場班次</h3>'+rows(p.trains)+'<details class="return-disclosure"><summary>其他須轉車班次</summary>'+rows(p.regional)+'</details><p class="sub">優先搭直達車；以上時刻需出發前及當天再次確認。</p></section>';
}
function returnBooking(){
 const legs=d.connections[14]['0'];
 return transferEvent(legs[4])+transferEvent(legs[7])+'<p class="sub">Italo 座位已依正式電子票更新；不可自願退票或換班次。機場快線尚未購票。</p>';
}
function delayCalculator(){
 return '<section class="return-card" id="delay-tool"><h3>Italo 誤點試算</h3><label for="rail-delay">設定延誤時間：<output id="delay-value">0</output> 分鐘</label><input id="rail-delay" type="range" min="0" max="180" step="1" value="0"><div class="range-labels"><span>0 分鐘</span><span>90</span><span>180 分鐘</span></div><dl id="delay-result" class="rail-facts" aria-live="polite"></dl><p class="sub">以至少 25 分鐘轉乘、17:40 前到 FCO 為規劃目標。僅試算已列出的直達車；實際誤點及班次以 App / 車站公告為準。</p></section>';
}
function updateDelay(){
 const p=d.returnPlan,delay=Number($('rail-delay').value);
 const arrival=minuteOf(p.arrival)+delay;
 const train=p.trains.find(row=>minuteOf(row[1])-arrival>=p.minimumTransfer);
 const result=[['預計抵達 Roma Termini',clockAt(arrival)]];
 if(train){
  const airport=minuteOf(train[2]),remaining=minuteOf(p.flight)-airport;
  result.push(['建議班次',train[0]+'　'+train[1]],['轉乘預留',minuteOf(train[1])-arrival+' 分鐘'],['預計抵達 FCO',train[2]],['距 20:40 起飛',Math.floor(remaining/60)+' 小時 '+remaining%60+' 分'],['17:40 前到機場',airport<=minuteOf(p.target)?'符合規劃目標':'超過規劃目標']);
 }else{
  result.push(['建議班次','請使用 Trenitalia App 查詢後續直達班次'],['轉乘預留','待確認'],['預計抵達 FCO','待確認'],['距 20:40 起飛','待確認']);
  const earliest=arrival+p.minimumTransfer+32;
  result.push(['17:40 前到機場',earliest>minuteOf(p.target)?'即使立即銜接也已超過目標，請立即確認替代交通及航班安排。':'請確認實際後續班次是否能在 17:40 前抵達。']);
 }
 $('delay-value').textContent=delay;
 $('delay-result').innerHTML=join(result,([label,value])=>'<dt>'+esc(label)+'</dt><dd>'+esc(value)+'</dd>');
}
function luggageTool(){
 const p=d.returnPlan;
 if(!p)return '';
 const {limits,cases,replacement}=p.luggage;
 return '<section class="return-card luggage-tool"><h3>Italo Smart 行李尺寸檢查</h3><p>高 × 寬 × 厚上限 '+limits.join(' × ')+' cm（包含輪子與把手）。</p><ul>'+join(cases,(dims,i)=>'<li>行李箱'+(i===0?'①':'②')+'：'+dims.join(' × ')+' cm，'+(i===0?'符合規定':'不符合規定，本次不攜帶')+'。</li>')+'</ul><p>待選其他符合規定的 26～28 吋行李箱，建議外部尺寸不超過 '+replacement.join(' × ')+' cm。</p><div class="luggage-inputs">'+join(['高','寬','厚'],(label,i)=>'<div><label for="bag-'+i+'">'+label+'（cm）</label><input id="bag-'+i+'" type="number" min="0.1" step="0.1" inputmode="decimal" value="'+replacement[i]+'"></div>')+'</div><p class="luggage-result" id="luggage-result" aria-live="polite"></p><p>東航托運行李尺寸規定尚待確認，不能直接將 158 cm 視為本次機票的已確認條款。</p><a href="https://www.italotreno.com/en/the-train/luggage" target="_blank" rel="noreferrer">Italo 官方行李規定 ↗</a></section>';
}
function updateLuggage(){
 const inputs=[0,1,2].map(i=>$('bag-'+i)),values=inputs.map(input=>Number(input.value));
 const result=$('luggage-result');
 if(inputs.some(input=>!input.value)||values.some(v=>!Number.isFinite(v)||v<=0)){
  result.textContent='請輸入三個大於零的外部尺寸。';result.className='luggage-result';return;
 }
 const limits=d.returnPlan.luggage.limits;
 const fit=values.every((v,i)=>v<=limits[i]);
 const total=Math.round(values.reduce((a,b)=>a+b,0)*100)/100;
 result.className='luggage-result '+(fit?'fits':'oversize');
 result.textContent=(fit?'✓ 符合 Italo Smart 規定':'✕ 不符合 Italo Smart 規定')+'｜三邊總和 '+total+' cm';
}
function initLuggage(){
 if(!$('luggage-result'))return;
 [0,1,2].forEach(i=>$('bag-'+i).addEventListener('input',updateLuggage));
 updateLuggage();
}
function railPhotos(){
 return '<section class="return-card"><h3>Roma Termini｜轉乘參考照片</h3><div class="rail-photos">'+join(d.returnPlan.photos,([file,caption,author,source])=>'<figure><img loading="lazy" src="assets/rail-photos/'+esc(file)+'.webp" alt="'+esc(caption)+'"><figcaption>'+esc(caption)+'<br><a href="https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(source)+'" target="_blank" rel="noreferrer">'+esc(author)+'・Wikimedia Commons（CC0）</a></figcaption></figure>')+'</div></section>';
}
function returnTimeline(){
 const legs=d.connections[14]['0'];
 const morning='<div class="event ticket-event"><section class="return-morning"><h3>早上｜飯店 → 火車站</h3>'+join(legs.slice(0,4),(leg,i)=>'<div class="morning-step"><time>'+esc(leg.mode.split('｜')[0])+'</time><div><b>'+esc(i===0?'Hotel Boccaccio 早餐':i===3?'步行前往 Firenze SMN':leg.title)+'</b>'+(i===3?'<span class="walk-estimate">'+esc(estimateForLeg(leg))+'</span><small>到站看 Partenze（出發）看板，確認 Italo 9923 的 Binario（月台）。</small><a href="https://www.google.com/maps/dir/?'+esc(new URLSearchParams({api:'1',origin:leg.nav[0],destination:leg.nav[1],travelmode:'walking'}))+'" target="_blank" rel="noreferrer">步行導航 ↗</a>':'')+'</div></div>')+'</section></div>';
 const transfer='<div class="event ticket-event"><section class="station-transfer-card"><div class="transfer-heading"><span>13:24 – 14:05 · Roma Termini</span><strong>轉乘 41 分鐘（首選）</strong></div><ol class="quick-transfer"><li><b>找 Partenze 出發看板</b><span>核對已買的 Leonardo Express 車次與時間。</span></li><li><b>看 Binario（月台）</b><span>直接在站內前往月台，出示電子票依指示上車。</span></li></ol><p class="transfer-alert">若 Italo 誤點，先用 App 確認後續直達班次。</p></section></div>';
 return morning+transferEvent(legs[4])+airportReminder(legs[5])+transfer+'<div class="event ticket-event">'+railPhotos()+'</div>'+transferEvent(legs[7])+transferEvent(legs[8])+transferEvent(legs[9])+transferEvent(legs[10]);
}
function initReturnTools(){
 if($('rail-delay')){$('rail-delay').addEventListener('input',updateDelay);updateDelay()}
}

function romeAirportArrival(leg,links){
 const p=d.romeArrival,plan=d.returnPlan;
 return '<div class="event ticket-event"><section class="return-card arrival-guide"><h3>18:40 抵達羅馬｜機場 → 市區</h3><div class="airport-signs"><span>Arrivi / Arrivals</span><span>Treni / Trains →</span><span>Partenze · Binario</span></div><p class="sub">指標文字示意，現場位置以機場公告為準。</p><ol class="quick-transfer">'+join(p.steps.slice(0,2),([title,desc])=>'<li><b>'+esc(title)+'</b><span>'+esc(desc)+'</span></li>')+'</ol><div class="links"><a href="https://www.adr.it/documents/17615/15960032/MappaFiumicinoarrivals_eng20190201.pdf/1ca723b6-60f0-4507-b5fd-a10973528090" target="_blank" rel="noreferrer">機場官方照片路線圖（看 T3 後半段）↗</a><a href="https://www.wantedinrome.com/news/rome-upgrades-tourist-info-point-at-fiumicino-airport.html" target="_blank" rel="noreferrer">T3 抵達大廳照片 ↗</a></div><section class="airport-reminder"><strong>用 Trenitalia App 買兩人火車票</strong><p>建議取完行李、確定能到月台後再買，選下一班來得及搭的直達車。</p><div class="purchase-short"><div><small>From</small><b>Fiumicino Aeroporto</b></div><span>→</span><div><small>To</small><b>Roma Termini</b></div></div><ol class="transfer-steps"><li>選 1/30、One Way、2 Adults。</li><li>選 Leonardo Express（直達 32 分鐘），核對時間；Eva 可一次買兩人的票。</li><li>付款後在 My Travels 開啟兩張電子票，依票面及閘門指示使用；若需改班，務必在原班次出發前依 App 規則辦理。</li></ol><div class="links"><a target="_blank" rel="noreferrer" href="'+esc(plan.app)+'">iPhone App ↗</a><a target="_blank" rel="noreferrer" href="'+esc(plan.official)+'">義鐵官網 ↗</a><a target="_blank" rel="noreferrer" href="https://www.trenitalia.com/en/information/faq-for-mobile-ticketingandapptrenitalia.html">App 官方說明 ↗</a></div></section><ol class="quick-transfer arrival-next">'+join(p.steps.slice(2),([title,desc])=>'<li><b>'+esc(title)+'</b><span>'+esc(desc)+'</span></li>')+'</ol><div class="rail-photos">'+join(p.photos,([file,caption,author,source,license,url])=>'<figure><img loading="lazy" src="assets/rail-photos/'+esc(file)+'.webp" alt="'+esc(caption)+'"><figcaption>'+esc(caption)+'<br><a href="https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(source)+'" target="_blank" rel="noreferrer">'+esc(author)+'</a> · <a href="'+esc(url)+'" target="_blank" rel="noreferrer">'+esc(license)+'</a></figcaption></figure>')+'</div><p class="sub">備援：可用站內自助售票機。官方目前末班 23:27，當日再次確認；若趕不上，搭航廈正式排班計程車到 Hotel Assisi。</p><div class="links">'+links.join(' ')+'</div></section></div>';
}
function romeEvening(){
 const p=d.romeArrival;
 return '<section class="return-card rome-evening"><h3>入住後｜晚餐・補給</h3><p>1/30 十齋日：建議蛋奶素簡餐。若抵達太晚，優先在 Termini 買飲水及簡食，再直奔飯店；餐廳廚房可能提早打烊。</p><div class="evening-stores">'+join(p.shops,([type,name,address,hours,note,query,source])=>'<article><small>'+esc(type)+'</small><b>'+esc(name)+'</b><p>'+esc(address)+' · '+esc(hours)+'</p><p>'+esc(note)+'</p><div class="links"><a href="https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(query)+'" target="_blank" rel="noreferrer">地圖／營業時間 ↗</a><a href="https://www.google.com/maps/dir/?'+esc(new URLSearchParams({api:'1',origin:'Hotel Assisi, Via dei Mille 29, Roma',destination:query,travelmode:'walking'}))+'" target="_blank" rel="noreferrer">飯店步行導航 ↗</a>'+(source?'<a href="'+esc(source)+'" target="_blank" rel="noreferrer">官網 ↗</a>':'')+'</div></article>')+'</div><p class="sub">以上為目前公開營業資料，2027/1/30 當晚請再確認。<br>義大利文：Senza carne, pesce e brodo di carne, per favore.（請不要肉、魚及肉湯。）</p></section>';
}
function dailyTimeline(i,events){
 if(i===14&&d.returnPlan)return returnTimeline();
 const slots={...d.connections?.[i]};
 if(i>=11&&i<=13&&localPlan(i))delete slots[1];else if(i>=11&&i<=13)slots[1]=scheduledFlorenceWalks(i)||slots[1];
 const legsAt=n=>join(slots[n]||[],transferEvent);
 return legsAt(0)+join(events,(e,n)=>{
  const [time,title,note]=e.split('~');
  if([2,10].includes(i)&&n===1&&slots[n+1]?.some(leg=>leg.ticket))return legsAt(n+1);
  return '<div class="event"><time>'+esc(time)+'</time><b>'+esc(title)+'</b><div class="sub">'+esc(note)+'</div></div>'+legsAt(n+1);
 });
}
function selectDay(i){disposeMap();day=i;document.querySelectorAll('.days button').forEach((b,n)=>{b.classList.toggle('on',n===i);b.setAttribute('aria-pressed',n===i)});
let [title,cities,...events]=d.days[i],h=hotel(i);if(h)events.push('當晚住宿~'+h[3]+'~'+h[4]+(h[3]===d.ship&&d.cabinNumber?'・'+cabinLabel():'')+(checkoutText(h)?'・'+checkoutText(h):''));$('timeline').innerHTML=`<div class="top"><h2>${date(i)}（${week(i)}） ${title}</h2><span class="tag">DAY ${i+1} / 17</span></div>${lunar(i,true)}<div class="tools"><button onclick="document.getElementById('mapzone').scrollIntoView()">當日地圖 ↓</button><button onclick="const t=document.querySelector('#timeline > details');t.open=true;t.scrollIntoView()">交通與車票 ↓</button></div>${i>=3&&i<=10?source():''}${checkoutInfo(d.hotels.find(h=>+h[1]===i&&d.checkout?.[h[0]]))}${dailyKeyStops(i)}<div class="line">${dailyTimeline(i,events)}</div>${i===1&&d.romeArrival?romeEvening():''}<div class="links"><button onclick="show(2)">當日天氣</button><button onclick="show(4)">住宿安排</button>${linksFor(i)}</div><div id="mapzone"></div><details><summary>全程交通與車票</summary>${transport()}</details>`;localDailyMap(i);if(i===14&&d.returnPlan)initReturnTools()}
function transport(){let page={};page.innerHTML='<h2>航班與鐵路交通</h2><p>所有時間皆為當地時間，跨日航班另標抵達日期。</p>'+join([0,1,2,10,14,14,16],(n,k)=>{let [t,r,note]=d.days[n][[3,2,3,3,2,3,2][k]].split('~');return `<div class="route"><time>${date(n)}　${[3,4].includes(k)?'鐵路':note.split('・')[0]}</time><b>${r}${n===2?' <span class="tag">已購票</span>':''}</b><span>${k===5?t.replace(' 起飛','')+' → '+date(n+1)+' '+d.days[n+1][2].split('~')[0].replace(' 抵達',''):t}</span>${[0,1,5,6].includes(k)?'<span class="sub">'+esc(note.split('・').slice(1).join('・'))+'</span>':''}</div>`})+'<h2>其他交通</h2>'+join([[0,2],[1,3],[3,2],[16,3]],([n,j])=>{let [t,r,c]=d.days[n][j].split('~');return `<div class="route"><time>${date(n)}　${t}</time><b>${r}</b><span>${c}</span></div>`}) ;return page.innerHTML+d.rail.replace('<!-- RETURN_BOOKING -->',d.returnPlan?'<h2>03｜2/12 羅馬機場交通</h2>'+returnBooking()+airportOptions():'')}
async function weather(){
const seq=++run,cache=new Map();
$('page').innerHTML='<div class="top"><h2>沿途天氣預報</h2><button onclick="weather()">重新取得預報</button></div><p>依城市當地日期顯示未來 16 天內的高低溫及降雨機率。資料來自 <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo ↗</a>。</p><div class="grid" id="wx"></div>';
let entries=[];for(let i of [day,...d.days.map((_,k)=>k).filter(k=>k!==day)])for(let city of d.days[i][1].split(' '))entries.push([i,city]);
$('wx').innerHTML=join(entries,([i,c],k)=>`<div class="card"><time>${date(i)}（${week(i)}）${i===day?'・已選日期':''}</time><b>${c||'海上日'}</b><p id="w${k}">${c?'查詢中…':'請參考船上天氣資訊'}</p><button onclick="pick(${i})">查看行程</button></div>`);
await Promise.all(entries.map(async([i,c],k)=>{if(!c)return;let [lat,lon]=d.coords[c],el=$('w'+k),today=new Date().toLocaleDateString('sv-SE',{timeZone:lon>100?'Asia/Shanghai':'Europe/Rome'}),days=(Date.parse(iso(i))-Date.parse(today))/86400000;
if(days<0||days>15){el.textContent=days<0?'日期已過':date(i-15)+' 起可查詢';return}
if(!cache.has(c))cache.set(c,fetch('https://api.open-meteo.com/v1/forecast?latitude='+lat+'&longitude='+lon+'&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16',{signal:AbortSignal.timeout(12000),referrerPolicy:'no-referrer'}).then(r=>r.json()).then(j=>j.daily));
try{let w=await cache.get(c);if(seq!==run)return;let j=w.time.indexOf(iso(i)),hi=w.temperature_2m_max[j],lo=w.temperature_2m_min[j],rain=w.precipitation_probability_max[j];el.textContent=Number.isFinite(hi)&&Number.isFinite(lo)?lo+' – '+hi+' °C ・ '+(Number.isFinite(rain)?'降雨 '+rain+'%'+(rain>=50?'，建議帶傘':''):'降雨資料未提供'):'尚無當日預報'}catch{el.textContent='暫時無法取得，請稍後重試'}}))}
