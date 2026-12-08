const visit=(c,i)=>c.dates.includes(i);
function linksFor(i){return join(cities,(c,k)=>visit(c,i)?btn('B-'+(k+1)+' '+c.name,'city('+k+',0,'+i+')'):'')+(i>=3&&i<=10?btn('郵輪資訊','show(7)'):'')}
function plans(i){const a=cities.flatMap(c=>c.plan[i]||[]).map(id=>places.get(id)?.name).filter(Boolean);return a.length?'<div class="box">遊覽順序　'+a.join(' → ')+'</div>':''}
function cityIndex(){
 $('page').innerHTML='<h2>城市探索</h2><p>依造訪順序排列。點選城市查看景點、交通與地圖，備選地點不會自動排入行程。</p><div class="grid">'+join(cities,(c,i)=>`<button class="city" onclick="city(${i})"><time>B-${i+1}　${c.kind}</time><b>${c.name}</b><em>${c.en}</em><span>${c.dates.map(date).join(' · ')}</span></button>`)+'</div><details><summary>原有景點筆記</summary>'+d.memo+'</details>'
}
function city(k,tab=0,n=-1,filter='全部'){
 if(view!==8)show(8);disposeMap();cityActive=k;
 const c=cities[k],days=c.dates;day=visit(c,n)?n:visit(c,day)?day:days[0];
 const labels=['城市介紹','景點探索','美食小吃','超市購物','市內交通','城市地圖'];
 const cats=[[],['景點'],['美食','甜點','素食'],['超市','購物'],['交通','港口','住宿'],[]];
 const list=c.places.filter(p=>!tab||(tab===5?(filter==='全部'||filter===p.cat):cats[tab].includes(p.cat)));
 $('page').innerHTML=`<div class="top"><h2>B-${k+1}　${c.name} · ${c.en}</h2><button onclick="show(8)">所有城市</button></div><div class="tools">${join(days,i=>btn(date(i)+'（'+week(i)+'）'+lunar(i),'city('+k+','+tab+','+i+')',day===i))}</div><div class="tools">${join(labels,(l,j)=>btn(l,'city('+k+','+j+','+day+')',tab===j))}</div><div id="detail"></div><div class="links">${btn('返回 '+date(day)+' 每日行程','pick('+day+')')}${btn('當地天氣','show(2)')}</div>`;
 const detail=$('detail');
 if(!tab)detail.innerHTML='<h3>'+d.days[day][0]+'</h3><p>'+c.intro+'</p>'+plans(day)+'<div class="box">'+d.days[day].slice(2).map(x=>x.split('~').slice(0,2).join('　')).join('<br>')+'</div>'+btn('查看城市地圖','city('+k+',5)');
 else if(tab===5){
 const filters=['全部',...new Set(c.places.map(p=>p.cat))];
 detail.innerHTML='<div class="tools">'+join(filters,(v,j)=>btn(v,'city('+k+',5,'+day+',this.textContent)',v===filter))+'</div><div id="mapzone"></div>';renderMap(list,false);
 detail.insertAdjacentHTML('beforeend','<details open><summary>Google 地圖・分類搜尋</summary><div id="googleCity"></div></details>');
 mapPanel('googleCity',[['全市',c.en],['景點','tourist attractions in '+c.en],['美食','restaurants in '+c.en],['超市','supermarkets in '+c.en]],0,true)
 }else{
 const term=encodeURIComponent(c.en+' '+['','attractions','vegetarian restaurants','supermarket','public transport'][tab]);
 detail.innerHTML=(list.length?'<div class="grid">'+join(list,p=>`<div class="card">${p.photo?'<img loading="lazy" alt="'+p.name+'" src="'+p.photo+'">':''}<time>${p.cat} · ${dayPoints(day).includes(p)?'當日地點':'備選'}</time><b>${p.name}</b><p>${p.note}</p>${navLink(p)}</div>`)+'</div>':'<p>此分類尚未收錄店家或地點，可先查詢附近選擇。</p>')+'<div class="links"><a rel="noreferrer" target="_blank" href="https://www.google.com/maps/search/?api=1&query='+term+'">搜尋 '+c.name+' 的'+labels[tab]+' ↗</a></div>'
 }
}
