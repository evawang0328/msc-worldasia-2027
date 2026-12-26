// Compact A-2 daily routes. All content stays in unlocked route/city records.
// No wishlist, favorites or browser-local planning state.
function initDailyPlaces(){
 cities.forEach((c,k)=>{if(!c.pilot)addCitySuggestions(c,cityAtlas[c.en.toLowerCase()]||Object.values(cityAtlas)[k])})
}
function cabinLabel(){return d.cabinNumber?'MSC 艙房 '+esc(d.cabinNumber):''}
const localPlan=i=>d.localWalks?.days?.[i];
function localPoint(id){
 const raw=d.localWalks?.points?.[id];if(!raw)return null;
 const canonical=raw.ref&&places.get(raw.ref);
 return {...canonical,...raw,id,atlasPhoto:canonical?.atlasPhoto,note:canonical?.note||'',name:raw.name,xy:raw.xy,cat:canonical?.cat||'交通'}
}
function sharedDetailLink(p,i){
 const ref=p.ref||p.id, k=cities.findIndex(c=>c.places.some(x=>x.id===ref));
 if(k<0)return '';
 const point=places.get(ref),tab=point?.cat==='景點'?1:['美食','甜點','素食'].includes(point?.cat)?2:['超市','購物'].includes(point?.cat)?3:4;
 return '<button class="local-detail" onclick="openDailyDetail('+k+','+tab+','+i+',\''+esc(ref)+'\')">B 詳介 ↗</button>'
}
function openDailyDetail(k,tab,i,id){city(k,tab,i);requestAnimationFrame(()=>document.getElementById('entry-'+id)?.scrollIntoView({block:'start'}))}
function sharedCard(p,i){
 return '<article id="entry-'+esc(p.id)+'" class="card shared-card">'+(p.atlasPhoto?cityPhoto(p.atlasPhoto):'')+'<time>'+esc(p.cat)+'</time><b>'+esc(p.name)+'</b><p>'+esc(p.note)+'</p>'+(p.address?'<p>'+esc(p.address)+'</p>':'')+(p.source?'<p><a target="_blank" rel="noreferrer" href="'+esc(p.source)+'">店家資料／評價（'+esc(p.score)+'／5，'+esc(p.count)+' 則；2026/12/10） ↗</a></p>':'')+(p.kind?(p.storeIds||[]).map(id=>{const q=places.get(id);return q?'<p>'+esc(q.name)+' '+sharedDetailLink(q,i)+'</p>':''}).join(''):navLink(p))+'</article>';
}
const walkDistance=m=>m>=1000?(m/1000).toFixed(1)+' km':Math.round(m/10)*10+' m';
const walkMinutes=s=>Math.max(1,Math.ceil(s/60));
const walkSummary=r=>r?'步行約 '+walkMinutes(r.seconds)+' 分鐘 · '+walkDistance(r.meters):'步行時間待確認';
function estimateForLeg(leg){
 if(leg.nav?.[2]!=='walking')return '';
 const key=d.localWalks?.navs?.[leg.nav[0]+'|'+leg.nav[1]];
 if(key==='fco|fco3')return '航廈內步行估留 10–15 分鐘（依報到櫃檯與指標）';
 if(key==='roma|h1'||key==='h1|roma')return '步行約 5–10 分鐘（另留站內找月台時間）';
 const r=d.localWalks?.legs?.[key];
 return r?walkSummary(r)+(key==='civ|h2'||key==='h2|largo'||key==='smn|h4'||key==='h4|smn'?'；拖行李多留時間':''):'步行時間待確認，點導航查看';
}
const localWalkLink=(a,b,mode='walking')=>'<a target="_blank" rel="noreferrer" href="https://www.google.com/maps/dir/?'+esc(new URLSearchParams({api:'1',origin:a.query,destination:b.query,travelmode:mode}))+'">導航 ↗</a>';
function dailyKeyStops(i){
 const plan=localPlan(i);if(!plan)return '';
 const stops=[...new Set(plan.stops.map(x=>x.id))].map(localPoint).filter(p=>p?.highlight);
 const names=stops.length?'<div class="local-highlights">'+join(stops,(p,n)=>'<div class="local-highlight">'+(p.atlasPhoto?'<img loading="lazy" src="assets/city-photos/'+esc(p.atlasPhoto.file)+'.webp" alt="'+esc(p.atlasPhoto.caption)+'">':'')+'<div><b>'+esc(p.name)+'</b>'+sharedDetailLink(p,i)+'</div></div>')+'</div>':'';
 return '<section class="local-overview"><h3>'+(stops.length?'今日遊覽重點（建議）':'今日安排')+'</h3>'+names+'<p>'+esc(plan.note)+'</p></section>';
}
function localDailyMap(i){
 const plan=localPlan(i);if(!plan){dayMap(i);return}
 const q=plan.stops.map(x=>({...x,p:localPoint(x.id)})).filter(x=>x.p), pts=[...new Map(q.map(x=>[x.id,x.p])).values()];
 const box=$('mapzone');
 if(!q.length){
  box.innerHTML='<section class="local-overview"><h3>當日地圖</h3><p>'+esc(plan.start||'無陸上行程')+' · '+esc(plan.note)+'</p></section>';return;
 }
 const legs=q.slice(1).map((x,n)=>({a:q[n].p,b:x.p,mode:x.mode,r:x.mode==='walk'?d.localWalks.legs[q[n].id+'|'+x.id]:null}));
 const walking=legs.filter(x=>x.mode==='walk'),known=walking.filter(x=>x.r),meters=known.reduce((n,x)=>n+x.r.meters,0),seconds=known.reduce((n,x)=>n+x.r.seconds,0);
 renderMap(pts,false);
 const start=plan.start||q[0].p.name;
 box.insertAdjacentHTML('afterbegin','<h3>當日地圖｜'+esc(start)+'</h3><p class="local-route-caption">'+(walking.length?(known.length===walking.length?'步行合計約 '+walkMinutes(seconds)+' 分鐘 · '+walkDistance(meters):'已知步行約 '+walkMinutes(seconds)+' 分鐘，部分路段待確認'):'今日未排步行遊覽')+'。'+(legs.some(x=>x.mode!=='walk')?'接駁／電梯另外計算。':'不含停留及候車。')+'</p>');
 if(tripMap){
  const bounds=pts.filter(p=>p.xy).map(p=>p.xy);
  for(const x of known){L.polyline(x.r.path,{color:'#ac4431',weight:4,opacity:.9}).addTo(tripMap);bounds.push(...x.r.path)}
  if(bounds.length>1)tripMap.fitBounds(bounds,{padding:[25,25],maxZoom:18,animate:false});
  tripMap.eachLayer(marker=>{const p=pts.find(x=>x.name===marker.options?.title);if(p&&marker.getPopup?.())marker.setPopupContent((p.atlasPhoto?cityPhoto(p.atlasPhoto):'')+'<b>'+esc(p.name)+'</b><p>'+esc(p.port?'碼頭位置為參考，以當天船席為準。':p.note)+'</p>'+navLink(p)+sharedDetailLink(p,i))});
 }
 const rows=join(legs,(x,n)=>'<div class="local-leg"><div><b>'+esc(x.a.name)+' → '+esc(x.b.name)+'</b><span>'+esc(x.mode==='walk'?walkSummary(x.r):x.mode==='lift'?'電梯｜另留排隊時間':'接駁／交通｜依當日班次、上下車站')+'</span></div>'+(x.mode==='walk'?localWalkLink(x.a,x.b):navLink(x.b))+'</div>');
 if(legs.length&&box.querySelector('.points')){const list=box.querySelector('.points'),details=document.createElement('details');details.innerHTML='<summary>個別地點及導航</summary>';list.replaceWith(details);details.append(list)}
 box.insertAdjacentHTML('beforeend',rows?'<div class="local-legs">'+rows+'</div><p class="sub">'+esc(d.localWalks.source)+'</p>':'');
 if(pts.some(p=>p.port))box.insertAdjacentHTML('beforeend','<p class="sub">郵輪停泊位置並非即時船位，岸上步行估算以參考碼頭起算；最晚回船時間以船上公告為準。</p>');
 const transport=dayPoints(i);
 if(transport.length)box.insertAdjacentHTML('beforeend','<details><summary>查看當日其他交通地點</summary><div id="googleDay"></div></details>');
 if(transport.length)mapPanel('googleDay',transport.map(p=>[p.name,p.query||(p.name+' '+(p.cat==='住宿'?p.note:'')),null]));
}
