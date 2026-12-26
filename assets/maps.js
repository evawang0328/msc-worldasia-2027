function disposeMap(){if(tripMap){tripMap.remove();tripMap=null}}
const navLink=p=>'<a target="_blank" rel="noreferrer" href="https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(p.query||(p.name+(p.cat==='住宿'?' '+p.note:'')))+'">導航 ↗</a>';
function renderMap(list,route=true){
 disposeMap();const box=$('mapzone'),pts=list.filter(Boolean),located=pts.filter(p=>p.xy);
 box.innerHTML=(located.length?'<div id="map" class="mapbox" aria-label="目的地地圖"></div>':'')+'<p id="mapnote">'+(located.length?(route?'編號依行程順序，虛線僅示意方向。':'點選地標查看位置。')+' 實際路線請用導航。':'目前沒有可標示的座標。')+'</p><div class="points">'+join(pts,(p,i)=>'<div>'+(p.xy?btn((i+1)+' · '+p.name,'focusPoint('+i+')'):'<span>'+ (i+1)+' · '+p.name+'（地址）</span>')+navLink(p)+'</div>')+'</div>';
 if(!located.length)return;
 if(!window.L){$('mapnote').textContent='地圖暫時無法開啟，可直接使用下方導航。';return}
 const m=tripMap=L.map('map',{zoomAnimation:false,fadeAnimation:false,markerZoomAnimation:false,scrollWheelZoom:false,attributionControl:true,zoomControl:true});const points=located.map(p=>p.xy);
 if(points.length===1)m.setView(points[0],14);else m.fitBounds(points,{padding:[32,32],maxZoom:15});
 const markers=[];
 L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).on('tileerror',()=>{if(tripMap===m)$('mapnote').textContent='部分底圖未載入，請連網或使用下方地點導航。'}).addTo(m);
 if(route&&points.length>1)L.polyline(points,{weight:3,color:'#a1372a',dashArray:'6 8'}).addTo(m);
 pts.forEach((p,i)=>{if(!p.xy)return;markers[i]=L.marker(p.xy,{title:p.name,icon:L.divIcon({html:String(i+1),className:'pin '+(route&&i===pts.length-1?'end':''),iconSize:[31,31]})}).addTo(m).bindPopup('<b>'+p.name+'</b><br>'+p.note+'<br>'+navLink(p))});
 window.focusPoint=i=>{m.setView(pts[i].xy,16,{animate:false});markers[i].openPopup();$('map').scrollIntoView({block:'center'})}
}
function dayPoints(i){return [...new Set([...d.stops[i],...cities.flatMap(c=>c.plan[i]||[])])].map(k=>places.get(k)).filter(Boolean)}
function dayMap(i){
 let points=dayPoints(i);
 if(!points.length){$('mapzone').innerHTML='<div class="box">海上日・以下為前後兩港，非即時船位。</div><div id="sea"></div>';const sea=$('mapzone');sea.id='seaWrap';$('sea').id='mapzone';renderMap([...dayPoints(i-1),...dayPoints(i+1)]);return}
 if(!points.some(p=>p.xy)){
 const c=cities.find(c=>visit(c,i));if(c&&d.coords[c.name]){renderMap([{name:c.name+' 市中心',xy:d.coords[c.name],note:'城市範圍參考'},...points],false);$('mapzone').insertAdjacentHTML('afterbegin','<p>詳細景點尚未排定，地圖先顯示市中心。住宿請使用地址導航。</p>');return}}
 renderMap(points);
 $('mapzone').insertAdjacentHTML('beforeend','<details><summary>Google 地圖・依地點查詢</summary><div id="googleDay"></div></details>');
 mapPanel('googleDay',points.map(p=>[p.name,p.query||(p.name+(p.cat==='住宿'?', '+p.note:'')),null]));
 if(i===2||i===10||i===14)$('mapzone').insertAdjacentHTML('beforeend','<p>點選地名可放大車站周邊。未核實座標的住宿請用地址導航。</p>');
 if(points.some(p=>p.cat==='港口'))$('mapzone').insertAdjacentHTML('beforeend','<p>港區僅供定位，請依船票或當日公告確認實際碼頭。</p>')
}
function overviewMap(){
 $('page').querySelector('.top').insertAdjacentHTML('afterend','<div id="mapzone"></div>');
 renderMap(['tpe','pvg','fco','port','mes','val','bcn','mrs','goa','smn'].map(k=>places.get(k)),false);
 $('mapzone').insertAdjacentHTML('afterbegin','<div class="tools"><button onclick="overviewMapView(false)">全程主要地點</button><button onclick="overviewMapView(true)">放大地中海</button></div>');
 overviewMapView(true)
}
function overviewMapView(med){if(tripMap)tripMap.fitBounds(med?[[35.5,1.6],[44.9,16]]:[[30,1],[46,122]],{animate:false,padding:[15,15]})}

const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function mapPanel(root,points,start=0,cityView=false){
 let box=$(root);
 if(!points.length){box.innerHTML='<p class="mapbox">海上日 · 今日無靠港行程，<button onclick="show(7)">查看郵輪資訊</button></p>';return}
 box.className='google';
 box.innerHTML='<div class="links">'+join(points,([name],k)=>`<button data-point="${k}">${esc(name)}</button>`)+'</div><div class="mapcontent"></div>';
 const buttons=[...box.querySelectorAll('[data-point]')],content=box.lastElementChild;
 function choose(k,open){
  let [label,q,city]=points[k];
  buttons.forEach((b,j)=>{b.classList.toggle('on',k===j);b.setAttribute('aria-pressed',k===j)});
  let query=encodeURIComponent(q);
  content.innerHTML=(open?`<iframe title="${esc(label)}地圖" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" src="https://www.google.com/maps?q=${query}&amp;z=${cityView?15:13}&amp;output=embed"></iframe>`:'<button class="primary">顯示地圖</button>')+`　<a target="_blank" rel="noreferrer" href="https://www.google.com/maps/search/?api=1&amp;query=${query}">在 Google 地圖開啟 ↗</a>`;
  if(!open)content.querySelector('button').onclick=()=>choose(k,true);
  if(city&&!cityView){let b=document.createElement('button');b.textContent='探索'+city+' →';b.onclick=()=>{const id=cities.findIndex(c=>c.name===city);if(id>=0)window.city(id,0,day)};content.append(document.createElement('br'),b)}
 }
 buttons.forEach((b,j)=>b.onclick=()=>choose(j,true));choose(start,false)
}
