// A/B shared pilot: only B3 records with pilot.version=1 use these controls.
let sharedState={favorites:{},days:{}}, sharedKey=null, sharedWrite=Promise.resolve(), sharedError='';
const sharedStorage='voy27-shared-plan-v1';
const sharedCats={sight:'想看的景點',food:'想吃的美食',goods:'想買的商品',backup:'備選景點'};
const pilotCity=()=>cities.find(c=>c.pilot?.version===1);
const pilotItem=id=>pilotCity()?.places.find(p=>p.id===id);
const pilotPhysical=p=>p&&!p.kind&&!['住宿','交通','港口'].includes(p.cat);
const pilotCategory=p=>p.kind==='product'||['購物','超市'].includes(p.cat)?'goods':['美食','甜點','素食'].includes(p.cat)?'food':'sight';
const sharedBytes=s=>Uint8Array.from(atob(s),v=>v.charCodeAt(0));
const sharedBase64=a=>btoa(Array.from(a,v=>String.fromCharCode(v)).join(''));
async function initSharedPlan(pass){
 sharedState={favorites:{},days:{}};sharedError='';
 const salt=new TextEncoder().encode('voy27-plan-local encryption v1');
 const base=await crypto.subtle.importKey('raw',new TextEncoder().encode(pass),'PBKDF2',false,['deriveKey']);
 sharedKey=await crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
 try{
  const saved=localStorage.getItem(sharedStorage);
  if(saved){const raw=sharedBytes(saved);sharedState=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:raw.slice(0,12)},sharedKey,raw.slice(12))))}
 }catch{sharedError='無法讀取本機收藏，為避免覆蓋原資料，本次不會儲存。'}
}
function saveShared(){
 if(sharedError)return;
 const snapshot=JSON.stringify(sharedState);
 sharedWrite=sharedWrite.then(async()=>{
  let iv=crypto.getRandomValues(new Uint8Array(12));
  let bytes=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},sharedKey,new TextEncoder().encode(snapshot)));
  localStorage.setItem(sharedStorage,sharedBase64(new Uint8Array([...iv,...bytes])));
 }).catch(()=>{sharedError='本機儲存失敗；本次改動尚未保存。';document.querySelectorAll('.shared-storage-note').forEach(x=>x.textContent=sharedError)})
}
function sharedDay(i){
 if(!sharedState.days[i]){
  const defaults=pilotCity()?.pilot.defaults[i]||{};
  sharedState.days[i]={planned:[...(defaults.planned||[])],wishes:{...(defaults.wishes||{})},times:{...(defaults.times||{})},done:{}};
 }
 return sharedState.days[i]
}
function sharedVisible(i){return !!pilotCity()?.dates.includes(i)&&(i===2||!!Object.keys(sharedDay(i).wishes).length||!!sharedDay(i).planned.length)}
function sharedNote(){return '<p class="sub shared-storage-note">'+esc(sharedError||'收藏和勾選加密儲存在此瀏覽器；不同手機／電腦不會自動同步。')+'</p>'}
function sharedAction(action,id,i,k,tab){
 const p=pilotItem(id);if(!p||!pilotCity().dates.includes(i))return;
 const s=sharedDay(i);
 if(action==='favorite')sharedState.favorites[id]=!sharedState.favorites[id];
 if(action==='wish')s.wishes[id]=s.wishes[id]||pilotCategory(p);
 if(action==='remove'){delete s.wishes[id];delete s.done[id];delete s.times[id];s.planned=s.planned.filter(x=>x!==id)}
 if(action==='plan'&&pilotPhysical(p)){s.wishes[id]=pilotCategory(p);if(!s.planned.includes(id))s.planned.push(id)}
 if(action==='unplan'){s.planned=s.planned.filter(x=>x!==id);delete s.times[id]}
 if(action==='up'||action==='down'){let n=s.planned.indexOf(id),q=n+(action==='up'?-1:1);if(n>=0&&q>=0&&q<s.planned.length){[s.planned[n],s.planned[q]]=[s.planned[q],s.planned[n]];delete s.times[id];delete s.times[s.planned[n]]}}
 saveShared();
 if(view===8){city(k,tab,i);document.getElementById('entry-'+id)?.scrollIntoView({block:'nearest'})}
 else{selectDay(i);document.getElementById('wish-'+id)?.scrollIntoView({block:'nearest'})}
}
function sharedSet(id,i,field,value){
 const s=sharedDay(i);
 if(field==='done')s.done[id]=value;
 if(field==='category'&&sharedCats[value])s.wishes[id]=value;
 if(field==='time')s.times[id]=value;
 saveShared();
 if(field!=='done'){selectDay(i);document.getElementById('wish-'+id)?.scrollIntoView({block:'nearest'})}
 else{const count=$('shared-count');if(count)count.textContent=Object.keys(s.wishes).filter(id=>s.done[id]).length+' / '+Object.keys(s.wishes).length+' 完成'}
}
function sharedButton(label,action,id,i,k=2,tab=1,active=false){return btn(label,"sharedAction('"+action+"','"+id+"',"+i+','+k+','+tab+')',active)}
function sharedTab(p){return pilotCategory(p)==='food'?2:pilotCategory(p)==='goods'?3:1}
function openShared(id,i){const p=pilotItem(id);if(!p)return;city(cities.indexOf(pilotCity()),sharedTab(p),i);requestAnimationFrame(()=>document.getElementById('entry-'+id)?.scrollIntoView({block:'start'}))}
function sharedDetailLink(p,i){return '<button onclick="openShared(\''+p.id+'\','+i+')">B 完整介紹 ↗</button>'}
function sharedThumb(p){return p.atlasPhoto?'<img class="shared-thumb" loading="lazy" src="assets/city-photos/'+esc(p.atlasPhoto.file)+'.webp" alt="'+esc(p.atlasPhoto.caption)+'">':''}
function sharedStoreLinks(p,i){return (p.storeIds||[]).map(id=>pilotItem(id)).filter(Boolean).map(q=>'<button onclick="openShared(\''+q.id+'\','+i+')">可參考：'+esc(q.name)+'</button>').join('')}
function sharedCard(p,i,k,tab){
 const s=sharedDay(i),fav=!!sharedState.favorites[p.id],planned=s.planned.includes(p.id),wish=!!s.wishes[p.id];
 return '<article id="entry-'+p.id+'" class="card shared-card">'+(p.atlasPhoto?cityPhoto(p.atlasPhoto):'')+'<time>'+esc(p.cat)+' · '+(planned?'已排入行程':wish?'願望清單':'備選')+'</time><b>'+esc(p.name)+'</b><p>'+esc(p.note)+'</p>'+(p.address?'<p>'+esc(p.address)+'</p>':'')+(p.source?'<p><a target="_blank" rel="noreferrer" href="'+esc(p.source)+'">店家資料／評價（'+esc(p.score)+'／5，'+esc(p.count)+' 則；2026/12/10） ↗</a></p>':'')+
 (p.kind?sharedStoreLinks(p,i):navLink(p))+'<div class="shared-actions">'+sharedButton(fav?'♥ 已收藏':'♡ 收藏','favorite',p.id,i,k,tab,fav)+sharedButton(wish?'已加入 '+date(i):'＋加入 '+date(i),'wish',p.id,i,k,tab,wish)+(wish?'<button onclick="pick('+i+')">查看當日清單</button>':'')+'</div></article>';
}
function sharedBExtra(c,i,k,tab){
 const s=sharedDay(i);
 return '<div class="shared-summary"><b>'+date(i)+' 願望清單：'+Object.keys(s.wishes).length+' 項 · 路線 '+s.planned.length+' 站</b><span>收藏 '+Object.keys(sharedState.favorites).filter(id=>sharedState.favorites[id]&&pilotItem(id)).length+' 項</span><button onclick="pick('+i+')">查看 A-2</button></div>'+sharedNote()
}
function sharedTimeline(i){
 if(!sharedVisible(i))return '';
 const s=sharedDay(i),stops=s.planned.map(pilotItem).filter(Boolean);
 return '<section class="shared-section" id="shared-timeline"><div class="top"><h3>當日自由行安排</h3><span class="tag">可調整 · 非已預約</span></div>'+(i===2?'<p>下午先辦理入住或確認行李寄放，再輕裝出門。以下為建議時間；週日開放情形、天色及入住時間以當日為準。</p>':'<p>自行安排活動時，請優先遵守登船／交通等固定時段。</p>')+
 (stops.length?join(stops,(p,n)=>'<div class="shared-stop"><span class="shared-number">'+(n+1)+'</span>'+sharedThumb(p)+'<div class="shared-stop-body"><label>建議時間 <input type="time" aria-label="'+esc(p.name)+' 時間" value="'+esc(s.times[p.id]||'')+'" onchange="sharedSet(\''+p.id+'\','+i+',\'time\',this.value)"></label><b>'+esc(p.name)+'</b><p>'+esc(p.note)+'</p><div class="shared-actions">'+sharedDetailLink(p,i)+navLink(p)+sharedButton('↑ 提前','up',p.id,i)+sharedButton('↓ 延後','down',p.id,i)+sharedButton('移出路線','unplan',p.id,i)+'</div></div></div>'):'<p>尚未排入遊覽地點，從願望清單選擇「排入路線」。</p>')+
 '<div class="box"><b>用餐安排 · 待選</b><p>'+(i===2?'十齋日，建議蛋奶素。可從下方美食清單選擇，先確認店家營業時間、配料、肉湯及豬油。':'從美食清單選擇當日用餐。')+'</p>'+join(Object.entries(s.wishes).filter(([id,cat])=>cat==='food'),([id])=>{const p=pilotItem(id);return p?'<div class="shared-actions">'+esc(p.name)+sharedDetailLink(p,i)+'</div>':''})+'</div></section>';
}
function sharedWishlist(i){
 if(!sharedVisible(i))return '';
 const s=sharedDay(i), entries=Object.entries(s.wishes).filter(([id])=>pilotItem(id));
 return '<section class="shared-section" id="shared-wishes"><div class="top"><h3>每日願望清單</h3><span id="shared-count" class="tag">'+entries.filter(([id])=>s.done[id]).length+' / '+entries.length+' 完成</span></div><p>勾選代表已完成；想去的地點需另按「排入路線」。</p>'+join(Object.entries(sharedCats),([cat,label])=>'<div class="shared-group"><h4>'+label+'</h4>'+ (entries.some(([,v])=>v===cat)?join(entries.filter(([,v])=>v===cat),([id])=>{const p=pilotItem(id);return '<div class="shared-wish" id="wish-'+id+'"><label class="shared-check"><input type="checkbox" '+(s.done[id]?'checked':'')+' onchange="sharedSet(\''+id+'\','+i+',\'done\',this.checked)"><b>'+esc(p.name)+'</b></label><div class="shared-actions">'+sharedDetailLink(p,i)+(pilotPhysical(p)?sharedButton(s.planned.includes(id)?'已排入（移出）':'排入路線',s.planned.includes(id)?'unplan':'plan',id,i):sharedStoreLinks(p,i))+'<select aria-label="清單分類" onchange="sharedSet(\''+id+'\','+i+',\'category\',this.value)">'+join(Object.entries(sharedCats),([k,v])=>'<option value="'+k+'" '+(k===cat?'selected':'')+'>'+v+'</option>')+'</select>'+sharedButton('移除','remove',id,i)+'</div></div>'}):'<p class="sub">未加入項目</p>')+'</div>')+'<button onclick="city(2,1,'+i+')">前往 B-3 探索更多</button>'+sharedNote()+'</section>';
}
const sharedWalkLink=(a,b)=>'<a target="_blank" rel="noreferrer" href="https://www.google.com/maps/dir/?'+esc(new URLSearchParams({api:'1',origin:a.query||a.name,destination:b.query||b.name,travelmode:'walking'}))+'">步行導航 ↗</a>';
function sharedDayMap(i){
 const p=pilotCity(),s=sharedDay(i),pts=s.planned.map(pilotItem).filter(Boolean),legs=pts.slice(1).map((b,j)=>[pts[j],b,p.pilot.routes[pts[j].id+'|'+b.id]]);
 const ready=legs.every(x=>x[2]),meters=legs.reduce((v,x)=>v+(x[2]?.meters||0),0),seconds=legs.reduce((v,x)=>v+(x[2]?.seconds||0),0);
 renderMap(pts,false);
 $('mapzone').insertAdjacentHTML('afterbegin','<h3>當日步行地圖</h3><div class="shared-summary"><b>'+(pts.length<2?'尚未形成路線':ready?(meters/1000).toFixed(2)+' km · 約 '+Math.ceil(seconds/60)+' 分鐘':'已知路段 '+(meters/1000).toFixed(2)+' km；總距離待確認')+'</b><span>僅遊覽點之間，不含飯店往返及停留。</span></div>');
 if(tripMap){
  const routeCoords=pts.filter(x=>x.xy).map(x=>x.xy);
  for(const [a,b,r] of legs)if(r){L.polyline(r.path,{color:'#b3442c',weight:5,opacity:.85}).addTo(tripMap);routeCoords.push(...r.path)}
  if(routeCoords.length>1)tripMap.fitBounds(routeCoords,{padding:[28,28],maxZoom:18,animate:false});
  tripMap.eachLayer(marker=>{const pt=pts.find(x=>x.name===marker.options?.title);if(pt&&marker.getPopup?.())marker.setPopupContent((pt.atlasPhoto?cityPhoto(pt.atlasPhoto):'')+'<b>'+esc(pt.name)+'</b><p>'+esc(pt.note)+'</p>'+navLink(pt)+sharedDetailLink(pt,i))});
 }
 $('mapzone').insertAdjacentHTML('beforeend','<div class="shared-legs">'+join(legs,([a,b,r],n)=>'<div><b>'+(n+1)+' → '+(n+2)+'　'+esc(a.name)+' → '+esc(b.name)+'</b><span>'+(r?Math.round(r.meters)+' m · 約 '+Math.ceil(r.seconds/60)+' 分鐘':'路線尚未核實，以導航為準')+'</span>'+sharedWalkLink(a,b)+'</div>')+'</div><p class="sub">'+esc(p.pilot.routeSource)+'。未取得路網的路段不畫假路線，請開 Google Maps 確認。</p><details><summary>當日車站／飯店等交通地點</summary><div id="googleDay"></div></details>');
 mapPanel('googleDay',dayPoints(i).map(x=>[x.name,x.query||(x.name+' '+(x.cat==='住宿'?x.note:'')),null]));
}
