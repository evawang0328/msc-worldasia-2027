const visit=(c,i)=>c.dates.includes(i);
function linksFor(i){return join(cities,(c,k)=>visit(c,i)?btn('B-'+(k+1)+' '+c.name,'city('+k+',0,'+i+')'):'')+(i>=3&&i<=10?btn('郵輪資訊','show(7)'):'')}
function plans(i){const a=cities.flatMap(c=>c.plan[i]||[]).map(id=>places.get(id)?.name).filter(Boolean);return a.length?'<div class="box">遊覽順序　'+a.join(' → ')+'</div>':''}
function cityIndex(){
 $('page').innerHTML='<h2>城市探索</h2><p>依造訪順序排列。點選城市查看景點、交通與地圖，備選地點不會自動排入行程。</p><div class="grid">'+join(cities,(c,i)=>`<button class="city" onclick="city(${i})"><img loading="lazy" src="assets/city-photos/${Object.values(cityReader)[i].cover.file}.webp" alt="" style="width:100%;height:125px;object-fit:cover;border-radius:7px"><time>B-${i+1}　${c.kind}</time><b>${c.name}</b><em>${c.en}</em><span>${c.dates.map(date).join(' · ')}</span></button>`)+'</div><details><summary>原有景點筆記</summary>'+d.memo+'</details>'
}
function city(k,tab=0,n=-1,filter='全部'){
 if(view!==8)show(8);disposeMap();cityActive=k;
 const c=cities[k],days=c.dates;day=visit(c,n)?n:visit(c,day)?day:days[0];
 const guide=cityAtlas[c.en.toLowerCase()] || Object.values(cityAtlas)[k];
 addCitySuggestions(c,guide);
 const labels=['城市介紹','景點探索','美食小吃','超市購物','市內交通','城市地圖'];
 const cats=[[],['景點'],['美食','甜點','素食'],['超市','購物'],['交通','港口','住宿'],[]];
 const list=c.places.filter(p=>(tab===5 || !p.cityReview) && (!tab||(tab===5?(filter==='全部'||filter===p.cat):cats[tab].includes(p.cat))));
 $('page').innerHTML=`<div class="top"><h2>B-${k+1}　${c.name} · ${c.en}</h2><button onclick="show(8)">所有城市</button></div><div class="tools">${join(days,i=>btn(date(i)+'（'+week(i)+'）'+lunar(i),'city('+k+','+tab+','+i+')',day===i))}</div><div class="tools">${join(labels,(l,j)=>btn(l,'city('+k+','+j+','+day+')',tab===j))}</div><div id="detail"></div><div class="links">${btn('返回 '+date(day)+' 每日行程','pick('+day+')')}${btn('當地天氣','show(2)')}</div>`;
 const detail=$('detail');
 if(!tab)detail.innerHTML='<h3>'+d.days[day][0]+'</h3><p>'+c.intro+'</p>'+plans(day)+'<div class="box">'+d.days[day].slice(2).map(x=>x.split('~').slice(0,2).join('　')).join('<br>')+'</div>'+btn('查看城市地圖','city('+k+',5)');
 else if(tab===5){
 const filters=['全部',...new Set(c.places.map(p=>p.cat))];
 detail.innerHTML='<div class="tools">'+join(filters,(v,j)=>btn(v,'city('+k+',5,'+day+',this.textContent)',v===filter))+'</div><div id="mapzone"></div>';renderMap(list,false);
 if(tripMap) tripMap.eachLayer(marker=>{
  const p=list.find(item=>item.atlasPhoto && item.name===marker.options?.title);
  if(p && marker.getPopup?.()) marker.setPopupContent(cityPhoto(p.atlasPhoto)+'<b>'+cityEscape(p.name)+'</b><p>'+cityEscape(p.note)+'</p>'+navLink(p));
 });
 detail.insertAdjacentHTML('beforeend','<details open><summary>Google 地圖・分類搜尋</summary><div id="googleCity"></div></details>');
 mapPanel('googleCity',[['全市',c.en],['景點','tourist attractions in '+c.en],['美食','restaurants in '+c.en],['超市','supermarkets in '+c.en]],0,true)
 }else{
 const term=encodeURIComponent(c.en+' '+['','attractions','vegetarian restaurants','supermarket','public transport'][tab]);
 detail.innerHTML=(list.length?'<div class="grid">'+join(list,p=>citySpotCard(p,day))+'</div>':(tab===2||tab===3?'':'<p>此分類尚未收錄店家或地點，可先查詢附近選擇。</p>'))+'<div class="links"><a rel="noreferrer" target="_blank" href="https://www.google.com/maps/search/?api=1&query='+term+'">搜尋 '+c.name+' 的'+labels[tab]+' ↗</a></div>'
 }
 if(guide) detail.insertAdjacentHTML('afterbegin',cityNotes(guide,tab));
}


function cityEscape(value) {
 return String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

function cityPhoto(photo) {
 if (!photo) return '';
 const title = cityEscape(photo.caption), link = cityEscape(photo.source);
 return '<figure style="margin:0 0 .8rem"><a href="'+link+'" target="_blank" rel="noreferrer"><img loading="lazy" decoding="async" src="assets/city-photos/'+photo.file+'.webp" alt="'+title+'" style="width:100%;max-height:350px;object-fit:contain;border-radius:9px"></a><figcaption style="font-size:.82em;line-height:1.45;overflow-wrap:anywhere">'+title+' · <a href="'+link+'" target="_blank" rel="noreferrer">'+cityEscape(photo.author)+'</a> · <a href="'+cityEscape(photo.license)+'" target="_blank" rel="noreferrer">'+cityEscape(photo.rights)+'</a>（縮圖）</figcaption></figure>';
}

function cityNotes(guide, tab) {
 const read = cityReader[guide.key];
 const link = (url, label) => '<a href="'+cityEscape(url)+'" target="_blank" rel="noreferrer">'+cityEscape(label)+' ↗</a>';
 const cards = rows => '<div class="grid">'+rows.map(([title,body])=>'<article class="card"><b>'+cityEscape(title)+'</b><p>'+cityEscape(body)+'</p></article>').join('')+'</div>';
 if(tab===0) return '<section class="city-story">'+cityPhoto(read.cover)+'<h3>'+cityEscape(read.title)+'</h3><p>'+cityEscape(read.history)+'</p>'+link(read.histUrl,'延伸閱讀')+'</section><section class="box"><b>時間與預約</b><p>'+cityEscape(guide.timing)+'</p>'+link(guide.source,'官方旅遊資訊')+'</section>';
 if(tab===2) {
  const photo=read.snack||guide.foodPhoto;
  const shops=read.shops.map(shop=>'<article class="card"><b>'+cityEscape(shop.name)+'</b><p>'+cityEscape(shop.order)+'</p><div>'+cityEscape(shop.address)+'</div><p>'+link(shop.url,shop.source+' '+shop.score+'／5 · '+shop.count+' 則評價')+'</p>'+link(shop.map,'分店導航')+'</article>').join('');
  return '<section><h3>在地小吃怎麼點</h3>'+(photo?'<div style="max-width:28rem">'+cityPhoto(photo)+'</div>':'')+cards(read.dishes)+'<p style="color:#533f28">十齋日請向店家確認湯底、豬油與乳酪凝乳酶，蛋料理請點全熟。</p></section><section><h3>口碑店家與兩人點法</h3><p>依分店評價、在地特色及可分食的品項挑選。評價查於 2026/12/10，點分數可看最近留言。</p><div class="grid">'+shops+'</div></section>';
 }
 if(tab===3) return '<section><h3>逛超市與老字號時找這些</h3>'+cards(read.goods)+'<p>食品能否帶回台灣，請依實際成分及出發時的檢疫規定確認。</p></section>';
 return '';
}

function citySpotCard(p, day) {
 const status = dayPoints(day).includes(p) ? '當日地點' : '備選';
 const picture = p.atlasPhoto ? cityPhoto(p.atlasPhoto) : p.photo ? '<img loading="lazy" src="'+cityEscape(p.photo)+'" alt="'+cityEscape(p.name)+'">' : '';
 return '<div class="card">'+picture+'<time>'+cityEscape(p.cat)+' · '+status+'</time><b>'+cityEscape(p.name)+'</b><p>'+cityEscape(p.note)+'</p>'+navLink(p)+'</div>';
}

// Only public destination descriptions live here. Private plans come from the unlocked city records.
function addCitySuggestions(c, guide) {
 if (!guide || c.atlasReady) return;
 for (const [i,s] of guide.spots.entries()) {
  const nearby=c.places.find(p=>!p.id.startsWith('atlas-') && p.cat==='景點' && s.xy && p.xy && Math.abs(s.xy[0]-p.xy[0])<0.00035 && Math.abs(s.xy[1]-p.xy[1])<0.00035);
  const existing=c.places.find(p=>p.cat==='景點' && p.name.includes(s.name)) || nearby;
  if (existing) { if(s.photo) existing.atlasPhoto=s.photo; continue; }
  const name=s.name+' · '+c.en;
  const p={id:'atlas-'+guide.key+'-'+(i+1),cat:'景點',name,xy:s.xy,note:s.note,atlasPhoto:s.photo};
  c.places.push(p);
  places.set(p.id,p);
 }
 for (const [i,shop] of cityReader[guide.key].shops.entries()) {
  const point={id:'atlas-'+guide.key+'-eat-'+(i+1),cat:'美食',name:shop.name+' · '+shop.address,xy:null,note:shop.order,cityReview:true};
  c.places.push(point);
  places.set(point.id,point);
 }
 c.atlasReady=true;
}

const cityAtlas = {
 "shanghai": {
  "key": "shanghai",
  "spots": [
   {
    "name": "外灘",
    "note": "沿江看歷史銀行建築與對岸浦東天際線，適合傍晚散步。",
    "xy": [
     31.23802778,
     121.48613889
    ],
    "photo": {
     "file": "1-1",
     "source": "https://commons.wikimedia.org/wiki/File:The_Bund_2.jpg",
     "author": "钉钉",
     "license": "https://creativecommons.org/licenses/by-sa/4.0/deed.en",
     "rights": "CC BY-SA 4.0",
     "caption": "外灘"
    }
   },
   {
    "name": "豫園",
    "note": "從亭閣、漏窗與假山看江南園林。園林與外圍商城分開安排。",
    "xy": [
     31.22916667,
     121.4875
    ],
    "photo": {
     "file": "1-2",
     "source": "https://commons.wikimedia.org/wiki/File:Yuyuan_Gardens_-_concrete_bird_design.JPG",
     "author": "Me (w:User:pfctdayelise)",
     "license": "https://creativecommons.org/licenses/by-sa/2.5",
     "rights": "CC BY-SA 2.5",
     "caption": "豫園的鳥紋花窗"
    }
   },
   {
    "name": "武康大樓",
    "note": "從路口看船首形街角，再沿武康路走一小段。",
    "xy": [
     31.2045,
     121.4383
    ],
    "photo": {
     "file": "1-3",
     "source": "https://commons.wikimedia.org/wiki/File:Wukang_Mansion_(20191114161507).jpg",
     "author": "N509FZ",
     "license": "https://creativecommons.org/licenses/by-sa/4.0",
     "rights": "CC BY-SA 4.0",
     "caption": "武康大樓"
    }
   },
   {
    "name": "南京東路",
    "note": "老字號與百貨集中的步行街，可以接外灘。",
    "xy": [
     31.23472222,
     121.47444444
    ],
    "photo": null
   }
  ],
  "food": "蝴蝶酥、條頭糕、桂花糕、素菜包。到糕團店先問是否用豬油或肉餡共做。",
  "shopping": "海派蝴蝶酥與盒裝糕點。先看配料、保存期限，再決定去程吃或回程買。",
  "timing": "轉機先扣掉浦東機場往返及報到時間。春節燈會與老字號營業時間須查當年公告。",
  "source": "https://whlyj.sh.gov.cn/",
  "foodPhoto": null
 },
 "rome": {
  "key": "rome",
  "spots": [
   {
    "name": "許願池",
    "note": "適合從街角走近，欣賞泉水與巴洛克雕塑。近池區按現場入場規則。",
    "xy": [
     41.90083333,
     12.48305556
    ],
    "photo": {
     "file": "2-1",
     "source": "https://commons.wikimedia.org/wiki/File:Fontaine_Trevi_-_Rome.jpg",
     "author": "Wilfredo Rodríguez (Wilfredor)",
     "license": "https://creativecommons.org/publicdomain/zero/1.0/deed.en",
     "rights": "CC0 1.0",
     "caption": "許願池"
    }
   },
   {
    "name": "羅馬競技場",
    "note": "從外側看拱廊與結構，買票入內才需預留完整時段。",
    "xy": [
     41.8903,
     12.4922
    ],
    "photo": {
     "file": "2-2",
     "source": "https://commons.wikimedia.org/wiki/File:Colosseo_2020.jpg",
     "author": "FeaturedPics",
     "license": "https://creativecommons.org/licenses/by-sa/4.0/deed.en",
     "rights": "CC BY-SA 4.0",
     "caption": "羅馬競技場"
    }
   },
   {
    "name": "萬神殿",
    "note": "柱廊適合順路停留，入內重點是圓頂天窗。",
    "xy": [
     41.8986,
     12.4768
    ],
    "photo": {
     "file": "2-3",
     "source": "https://commons.wikimedia.org/wiki/File:Pantheon_in_Rome_(1).jpg",
     "author": "Krzysztof Golik",
     "license": "https://creativecommons.org/licenses/by-sa/4.0",
     "rights": "CC BY-SA 4.0",
     "caption": "萬神殿"
    }
   },
   {
    "name": "蒙蒂街區",
    "note": "石板巷、咖啡館和麵包店適合短程散步。",
    "xy": [
     41.894962,
     12.4892253
    ],
    "photo": null
   },
   {
    "name": "聖母大殿",
    "note": "鄰近中央車站，宗教活動時部分區域可能限制參觀。",
    "xy": [
     41.8975,
     12.49861111
    ],
    "photo": null
   }
  ],
  "food": "Maritozzo 鮮奶油麵包、Pizza bianca 白披薩、Pizza rossa 番茄披薩。先確認麵糰油脂；蛋奶素可選無肉配料。",
  "shopping": "烘焙咖啡豆、義大利巧克力與盒裝餅乾。先看重量與咖啡研磨粗細。",
  "timing": "短暫停留優先選同一區。競技場內部採分時入場，先核對火車時間。",
  "source": "https://colosseo.it/en/opening-times-and-tickets/",
  "foodPhoto": {
   "file": "2-food",
   "source": "https://commons.wikimedia.org/wiki/File:Maritozzo_con_la_panna.jpg",
   "author": "Serenapaliria",
   "license": "https://creativecommons.org/licenses/by-sa/4.0",
   "rights": "CC BY-SA 4.0",
   "caption": "Maritozzo 鮮奶油麵包"
  }
 },
 "civitavecchia": {
  "key": "civitavecchia",
  "spots": [
   {
    "name": "米開朗基羅堡",
    "note": "從歷史港區欣賞堡壘外觀。",
    "xy": [
     42.09035,
     11.79093
    ],
    "photo": {
     "file": "3-1",
     "source": "https://commons.wikimedia.org/wiki/File:Il_Forte_Michelangelo_di_Civitavecchia.jpg",
     "author": "Mariapia Statile",
     "license": "https://creativecommons.org/licenses/by-sa/4.0",
     "rights": "CC BY-SA 4.0",
     "caption": "米開朗基羅堡"
    }
   },
   {
    "name": "聖方濟各主教座堂",
    "note": "散步經主廣場，開放時可入內安靜參觀。",
    "xy": [
     42.092556,
     11.792194
    ],
    "photo": {
     "file": "3-2",
     "source": "https://commons.wikimedia.org/wiki/File:Civitavecchia_-_Cattedrale_S.Francesco_d%27Assisi_-_consolle_organo_Pinchi.jpg",
     "author": "Momimariani1962",
     "license": "https://creativecommons.org/licenses/by-sa/4.0",
     "rights": "CC BY-SA 4.0",
     "caption": "主教座堂內的管風琴琴台"
    }
   },
   {
    "name": "歷史港口",
    "note": "沿海港看防禦工事與海岸線。",
    "xy": [
     42.090366,
     11.790498
    ],
    "photo": {
     "file": "3-3",
     "source": "https://commons.wikimedia.org/wiki/File:CivitavecchiaPorto.JPG",
     "author": "Notafly",
     "license": "https://creativecommons.org/licenses/by-sa/3.0",
     "rights": "CC BY-SA 3.0",
     "caption": "奇維塔韋基亞港區"
    }
   },
   {
    "name": "San Lorenzo 市場",
    "note": "上午適合看居民採買食材，攤商出勤依當日為準。",
    "xy": null,
    "photo": null
   },
   {
    "name": "Vanvitelli 噴泉",
    "note": "位於舊港防禦牆一帶，可與城堡外觀一起看。",
    "xy": null,
    "photo": null
   }
  ],
  "food": "Cornetto 早餐麵包、切片披薩、當地杏仁巧克力聖誕餅。季節性餅乾以店內供應為準。",
  "shopping": "拉齊奧烘焙點心、咖啡與旅途補給。手提行李可先選小包裝。",
  "timing": "把港區散步排在白天。傳統市場宜早，登船日先核對報到時段與接駁地點。",
  "source": "https://civitavecchia.portmobility.it/en/itinerari/top-routes/historic-port-civitavecchia",
  "foodPhoto": null
 },
 "messina": {
  "key": "messina",
  "spots": [
   {
    "name": "墨西拿主教座堂",
    "note": "在廣場看立面，再入內欣賞教堂空間。",
    "xy": [
     38.192181,
     15.555389
    ],
    "photo": {
     "file": "4-1",
     "source": "https://commons.wikimedia.org/wiki/File:Duomo_di_Messina.jpg",
     "author": "Al Ianni",
     "license": "https://creativecommons.org/licenses/by/2.0/deed.en",
     "rights": "CC BY 2.0",
     "caption": "墨西拿主教座堂"
    }
   },
   {
    "name": "天文鐘樓",
    "note": "看鐘面與機械人偶。每天正午表演，午間靠港者宜安排看外觀。",
    "xy": [
     38.19226111,
     15.55467778
    ],
    "photo": {
     "file": "4-2",
     "source": "https://commons.wikimedia.org/wiki/File:View_of_Port_of_Messina_from_an_Astronomical_clock_2.jpg",
     "author": "AkakiBalanchivadze",
     "license": "https://creativecommons.org/licenses/by-sa/4.0",
     "rights": "CC BY-SA 4.0",
     "caption": "從天文鐘樓俯瞰墨西拿港"
    }
   },
   {
    "name": "獵戶座噴泉",
    "note": "在主教座堂廣場看文藝復興時期的雕塑。",
    "xy": [
     38.192305,
     15.552105
    ],
    "photo": {
     "file": "4-3",
     "source": "https://commons.wikimedia.org/wiki/File:Sicily_Messina_Orion_fountain_tritons.jpg",
     "author": "Isiwal",
     "license": "https://creativecommons.org/licenses/by-sa/3.0",
     "rights": "CC BY-SA 3.0",
     "caption": "獵戶座噴泉的雕刻細部"
    }
   },
   {
    "name": "Montalto 聖堂",
    "note": "適合想登高看海峽的人，預留上坡腳程。",
    "xy": [
     38.193556,
     15.551056
    ],
    "photo": null
   },
   {
    "name": "海神噴泉",
    "note": "海濱散步的折返點。",
    "xy": [
     38.199217,
     15.557382
    ],
    "photo": null
   }
  ],
  "food": "Granita 西西里冰沙配 brioche、Pignolata 雙色甜點、開心果冰淇淋。Cannoli 外皮可能用豬油。",
  "shopping": "開心果醬、杏仁餅與西西里柑橘果醬。開心果醬可比較成分表中的堅果比例。",
  "timing": "把登高觀景留在日落前，冬季鐘樓開放時間另查。正午才靠港通常趕不上鐘樓表演。",
  "source": "https://www.messinarte.it/opening-hours/",
  "foodPhoto": null
 },
 "valletta": {
  "key": "valletta",
  "spots": [
   {
    "name": "上巴拉卡花園",
    "note": "從拱廊眺望大港及對岸城鎮。",
    "xy": [
     35.89472222,
     14.51222222
    ],
    "photo": {
     "file": "5-1",
     "source": "https://commons.wikimedia.org/wiki/File:Upper_barrakka_gardens-IMG_1670.jpg",
     "author": "C T Johansson",
     "license": "https://creativecommons.org/licenses/by-sa/4.0/deed.en",
     "rights": "CC BY-SA 4.0",
     "caption": "上巴拉卡花園"
    }
   },
   {
    "name": "聖約翰共同主教座堂",
    "note": "值得入內看卡拉瓦喬與騎士團藝術。",
    "xy": [
     35.89777778,
     14.51277778
    ],
    "photo": {
     "file": "5-2",
     "source": "https://commons.wikimedia.org/wiki/File:St_John%27s_Co-Cathedral,_Valletta_001.jpg",
     "author": "Matthew Axiak",
     "license": "https://creativecommons.org/licenses/by-sa/4.0/deed.en",
     "rights": "CC BY-SA 4.0",
     "caption": "聖約翰共同主教座堂"
    }
   },
   {
    "name": "下巴拉卡花園",
    "note": "沿城牆望海，適合在古城散步途中休息。",
    "xy": [
     35.8975,
     14.51777778
    ],
    "photo": {
     "file": "5-3",
     "source": "https://commons.wikimedia.org/wiki/File:Valletta_Lower_Barrakka_gardens_Malta_2014_2.jpg",
     "author": "Karelj",
     "license": "https://creativecommons.org/licenses/by-sa/3.0",
     "rights": "CC BY-SA 3.0",
     "caption": "下巴拉卡花園"
    }
   },
   {
    "name": "共和國街與商人街",
    "note": "抬頭看封閉式彩色木陽台。",
    "xy": null,
    "photo": null
   },
   {
    "name": "Ħal Saflieni 地下神殿",
    "note": "位於 Paola，適合史前文化愛好者，須先訂票及安排往返。",
    "xy": [
     35.86958333,
     14.50680556
    ],
    "photo": null
   }
  ],
  "food": "Pastizzi 豌豆或乳酪酥餅、Imqaret 椰棗甜點、Kinnie 苦橙汽水。豌豆餡也須確認酥皮油脂。",
  "shopping": "海鹽、仙人掌果醬、銀絲飾品。想買玻璃工藝品可先問產地與防撞包裝。",
  "timing": "上城有坡道與階梯。地下神殿名額少，想去再訂；市區教堂須另查最後入場時間。",
  "source": "https://heritagemalta.mt/explore/hal-saflieni-hypogeum/",
  "foodPhoto": {
   "file": "5-food",
   "source": "https://commons.wikimedia.org/wiki/File:Traditional_Maltese_pastry_-_pastizzi.jpg",
   "author": "Renata Apan",
   "license": "https://creativecommons.org/licenses/by-sa/4.0",
   "rights": "CC BY-SA 4.0",
   "caption": "馬爾他 Pastizzi 酥餅"
  }
 },
 "barcelona": {
  "key": "barcelona",
  "spots": [
   {
    "name": "聖家堂",
    "note": "內部彩窗與樹形柱最值得看，建議優先選入場時段。",
    "xy": [
     41.40369,
     2.17433
    ],
    "photo": {
     "file": "6-1",
     "source": "https://commons.wikimedia.org/wiki/File:SF_maig_2_cropped.jpg",
     "author": "Canaan",
     "license": "https://creativecommons.org/licenses/by-sa/4.0/deed.en",
     "rights": "CC BY-SA 4.0",
     "caption": "聖家堂"
    }
   },
   {
    "name": "奎爾公園",
    "note": "馬賽克與山坡造景適合晴天，注意與港區間的車程。",
    "xy": [
     41.41361111,
     2.15277778
    ],
    "photo": {
     "file": "6-2",
     "source": "https://commons.wikimedia.org/wiki/File:Parc_guell_-_panoramio.jpg",
     "author": "essetefano",
     "license": "https://creativecommons.org/licenses/by/3.0/deed.en",
     "rights": "CC BY 3.0",
     "caption": "奎爾公園"
    }
   },
   {
    "name": "巴特婁之家",
    "note": "從格拉西亞大道看立面，再決定是否買票進屋。",
    "xy": [
     41.39158,
     2.16492
    ],
    "photo": {
     "file": "6-3",
     "source": "https://commons.wikimedia.org/wiki/File:Exterior_of_Casa_Batl%C3%B3_-_Barcelona_2014.jpg",
     "author": "José Luiz",
     "license": "https://creativecommons.org/licenses/by-sa/3.0",
     "rights": "CC BY-SA 3.0",
     "caption": "巴特婁之家立面細部"
    }
   },
   {
    "name": "哥德區",
    "note": "穿過小廣場與石巷，適合步行。",
    "xy": [
     41.38277778,
     2.17694444
    ],
    "photo": null
   },
   {
    "name": "波蓋利亞市場",
    "note": "逛熟食攤和食材店，留意個人物品。",
    "xy": [
     41.38194444,
     2.17194444
    ],
    "photo": null
   }
  ],
  "food": "Escalivada 烤蔬菜、吉拿棒配熱巧克力、Crema catalana 焦糖蛋奶甜點。烤蔬菜先問鯷魚；蛋餅請點全熟。",
  "shopping": "Torró 杏仁糖、加泰隆尼亞巧克力與煙燻紅椒粉。小包裝適合分送。",
  "timing": "聖家堂、奎爾公園都有指定時段。從碼頭進城先預留接駁時間，再選第一張門票。",
  "source": "https://sagradafamilia.org/en/tickets",
  "foodPhoto": {
   "file": "6-food",
   "source": "https://commons.wikimedia.org/wiki/File:Crema_Catalana_Cake.jpg",
   "author": "Ceeseven",
   "license": "https://creativecommons.org/licenses/by-sa/4.0",
   "rights": "CC BY-SA 4.0",
   "caption": "加泰隆尼亞焦糖蛋奶風味蛋糕"
  }
 },
 "marseille": {
  "key": "marseille",
  "spots": [
   {
    "name": "舊港",
    "note": "沿碼頭散步看港口日常，與老城區相連。",
    "xy": [
     43.294,
     5.37
    ],
    "photo": {
     "file": "7-1",
     "source": "https://commons.wikimedia.org/wiki/File:Marseille_Vieux_Port_Night.jpg",
     "author": "Benh LIEU SONG",
     "license": "https://creativecommons.org/licenses/by-sa/3.0",
     "rights": "CC BY-SA 3.0",
     "caption": "舊港"
    }
   },
   {
    "name": "守護聖母聖殿",
    "note": "位在山上，可俯瞰市區及海港，強風天留意體感。",
    "xy": [
     43.28394975,
     5.37123241
    ],
    "photo": {
     "file": "7-2",
     "source": "https://commons.wikimedia.org/wiki/File:Hafen_von_Marseille-Notre_Dame_de_la_Garde.jpg",
     "author": "Tobi 87",
     "license": "https://creativecommons.org/licenses/by-sa/3.0",
     "rights": "CC BY-SA 3.0",
     "caption": "從守護聖母聖殿眺望馬賽港"
    }
   },
   {
    "name": "馬賽主教座堂",
    "note": "從海邊欣賞條紋石造外牆。",
    "xy": [
     43.30028,
     5.36472
    ],
    "photo": {
     "file": "7-3",
     "source": "https://commons.wikimedia.org/wiki/File:Arch,_Cath%C3%A9drale_Sainte-Marie-Majeure.jpg",
     "author": "John Samuel",
     "license": "https://creativecommons.org/licenses/by-sa/4.0",
     "rights": "CC BY-SA 4.0",
     "caption": "馬賽主教座堂拱門細部"
    }
   },
   {
    "name": "Le Panier 老城",
    "note": "工坊、壁畫與坡巷集中，適合慢慢走。",
    "xy": [
     43.299946,
     5.3689408
    ],
    "photo": null
   },
   {
    "name": "聖讓堡",
    "note": "自港口外側觀察海上防禦建築。",
    "xy": [
     43.29472,
     5.3625
    ],
    "photo": null
   }
  ],
  "food": "Panisse 鷹嘴豆炸條、Navettes 橙花餅乾、可麗餅。素食者先問炸油及配料。",
  "shopping": "馬賽皂、普羅旺斯香草、橙花餅乾。手工皂建議比較產地、油脂及重量。",
  "timing": "先確認接駁往返市中心的時間。伊夫堡航班受風浪影響，雨天可改看 Cosquer 洞穴複製館。",
  "source": "https://www.marseille-tourisme.com/",
  "foodPhoto": null
 },
 "genoa": {
  "key": "genoa",
  "spots": [
   {
    "name": "法拉利廣場",
    "note": "辨認中央噴泉與周圍建築，是老城散步好起點。",
    "xy": [
     44.40726,
     8.93405
    ],
    "photo": {
     "file": "8-1",
     "source": "https://commons.wikimedia.org/wiki/File:Piazza_De_Ferrari_vista_da_Palazzo_Ducale,_coi_suoi_vari_palazzi,_Genova,_Italia..jpg",
     "author": "ValeDeNe / Teatroge",
     "license": "https://creativecommons.org/licenses/by-sa/4.0/deed.en",
     "rights": "CC BY-SA 4.0",
     "caption": "法拉利廣場"
    }
   },
   {
    "name": "加里波第街",
    "note": "沿街看羅利貴族宮殿立面，挑一館入內即可。",
    "xy": [
     44.411111,
     8.932778
    ],
    "photo": {
     "file": "8-2",
     "source": "https://commons.wikimedia.org/wiki/File:Genova-DSCF7468.JPG",
     "author": "Twice25 & Rinina25",
     "license": "https://creativecommons.org/licenses/by-sa/3.0/deed.en",
     "rights": "CC BY-SA 3.0",
     "caption": "加里波第街"
    }
   },
   {
    "name": "聖羅倫佐主教座堂",
    "note": "看黑白相間的立面與門廊。",
    "xy": [
     44.407478,
     8.931619
    ],
    "photo": {
     "file": "8-3",
     "source": "https://commons.wikimedia.org/wiki/File:Genoa_Cathedral,_Fa%C3%A7ade,_Genoa,_Italy.jpg",
     "author": "Julian Lupyan",
     "license": "https://creativecommons.org/publicdomain/zero/1.0/deed.en",
     "rights": "CC0 1.0",
     "caption": "聖羅倫佐主教座堂"
    }
   },
   {
    "name": "舊港",
    "note": "在港邊休息，雨天可考慮水族館。",
    "xy": [
     44.4104,
     8.9242
    ],
    "photo": null
   },
   {
    "name": "Castelletto 觀景台",
    "note": "搭公共升降梯上山可俯望屋頂與海港。",
    "xy": null,
    "photo": null
   }
  ],
  "food": "Focaccia 佛卡夏、Farinata 鷹嘴豆薄餅、Trofie 青醬麵。傳統乳酪可能含動物性凝乳酶，素食可找純素青醬。",
  "shopping": "Trofie 乾麵、青醬、Canestrelli 餅乾。青醬先看保存方式與乳酪成分。",
  "timing": "星期日先查想逛的歷史老店與市場。參觀教堂須配合彌撒時間。",
  "source": "https://www.visitgenoa.it/en",
  "foodPhoto": null
 },
 "florence": {
  "key": "florence",
  "spots": [
   {
    "name": "百花大教堂",
    "note": "先從廣場看穹頂。想登頂須選時段並評估樓梯。",
    "xy": [
     43.77305556,
     11.25694444
    ],
    "photo": {
     "file": "9-1",
     "source": "https://commons.wikimedia.org/wiki/File:Cattedrale_di_Santa_Maria_del_Fiore_%E2%80%93_Il_Duomo_di_Firenze.jpg",
     "author": "Gary Campbell-Hall",
     "license": "https://creativecommons.org/licenses/by/2.0/deed.en",
     "rights": "CC BY 2.0",
     "caption": "百花大教堂"
    }
   },
   {
    "name": "老橋",
    "note": "沿阿諾河畔看橋身，再步行過橋。",
    "xy": [
     43.76799,
     11.25316
    ],
    "photo": {
     "file": "9-2",
     "source": "https://commons.wikimedia.org/wiki/File:Ponte_Vecchio_from_Ponte_alle_Grazie.jpg",
     "author": "Ingo Mehling",
     "license": "https://creativecommons.org/licenses/by-sa/4.0/deed.en",
     "rights": "CC BY-SA 4.0",
     "caption": "老橋"
    }
   },
   {
    "name": "領主廣場",
    "note": "從雕塑與舊宮看文藝復興時期的城市生活。",
    "xy": [
     43.76972222,
     11.25555556
    ],
    "photo": {
     "file": "9-3",
     "source": "https://commons.wikimedia.org/wiki/File:Piazza_Signoria_-_Firenze.jpg",
     "author": "Zolli",
     "license": "https://creativecommons.org/licenses/by-sa/3.0/deed.en",
     "rights": "CC BY-SA 3.0",
     "caption": "領主廣場"
    }
   },
   {
    "name": "烏菲茲美術館",
    "note": "喜歡文藝復興繪畫可優先預約。",
    "xy": [
     43.7683,
     11.2553
    ],
    "photo": null
   },
   {
    "name": "學院美術館",
    "note": "重點是米開朗基羅的大衛像。",
    "xy": [
     43.7769,
     11.2589
    ],
    "photo": null
   },
   {
    "name": "Oltrarno 工匠街區",
    "note": "過河後逛紙品、皮件及手工藝店。",
    "xy": null,
    "photo": null
   }
  ],
  "food": "Schiacciata 扁麵包、番茄麵包湯、Ribollita 蔬菜湯、Cantucci 杏仁餅。湯底先問是否含肉湯，嘉年華蛋糕確認豬油。",
  "shopping": "佛羅倫斯手工紙、皮件、Santa Maria Novella 香氛與杏仁餅。小件紙品方便攜帶。",
  "timing": "烏菲茲與學院美術館通常週一休館。抵達日適合廣場和河畔散步，博物館分天看。",
  "source": "https://www.uffizi.it/en/the-uffizi",
  "foodPhoto": {
   "file": "9-food",
   "source": "https://commons.wikimedia.org/wiki/File:Biscotti_from_Cossetta%27s.jpg",
   "author": "Gobonobo",
   "license": "https://creativecommons.org/licenses/by-sa/4.0",
   "rights": "CC BY-SA 4.0",
   "caption": "義式杏仁脆餅（品項示意）"
  }
 }
};

const cityReader = {
 "shanghai": {
  "key": "shanghai",
  "histUrl": "https://www.shanghaitourism.org/shikumen-longtang-architecture/",
  "shops": [
   {
    "name": "功德林・南京西路店",
    "address": "南京西路441、445號",
    "score": "4.3",
    "count": "95",
    "source": "攜程",
    "url": "https://gs.ctrip.com/html5/you/foods/fooddetail/2/5030113.html",
    "map": "https://www.google.com/maps/search/?api=1&query=%E5%8A%9F%E5%BE%B7%E6%9E%97%20%E5%8D%97%E4%BA%AC%E8%A5%BF%E8%B7%AF%20%E5%8D%97%E4%BA%AC%E8%A5%BF%E8%B7%AF441%E3%80%81445%E8%99%9F%20Shanghai",
    "order": "點一碗上素麵，兩人分一份素菜包。適合想好好吃一餐熱素食的時候。"
   },
   {
    "name": "國際飯店西餅屋・黃河路店",
    "address": "黃河路28號",
    "score": "4.3",
    "count": "29",
    "source": "Tripadvisor",
    "url": "https://www.tripadvisor.com.tw/Restaurant_Review-g308272-d3692437-Reviews-GuoJi_Restaurant_XiBing_Wu_HuangHe_Road-Shanghai.html",
    "map": "https://www.google.com/maps/search/?api=1&query=%E5%9B%BD%E9%99%85%E9%A5%AD%E5%BA%97%E8%A5%BF%E9%A5%BC%E5%B1%8B%20%E9%BB%84%E6%B2%B3%E8%B7%AF%20%E9%BB%83%E6%B2%B3%E8%B7%AF28%E8%99%9F%20Shanghai",
    "order": "先買原味蝴蝶酥試口感，長隊時可回程再買。"
   }
  ],
  "title": "從黃浦江到石庫門",
  "history": "在外灘看完浦東天際線，走進弄堂，上海的尺度就從天際線縮到一扇門。石庫門把江南住宅的天井與成排的里弄住宅結合起來。逛的時候留意門框、磚牆和晾衣桿，住宅區的日常往往比招牌更有意思。",
  "dishes": [
   [
    "素菜包",
    "挑剛出籠的小份，確認餡料與用油。"
   ],
   [
    "羅漢上素麵",
    "什錦蔬菜配熱湯，十齋日可在素食館點。"
   ],
   [
    "條頭糕",
    "糯米包豆沙，先買一條試甜度。"
   ],
   [
    "桂花糖年糕",
    "留意桂花香與糯米口感，糕點油脂要問。"
   ],
   [
    "蝴蝶酥",
    "奶油酥皮層層折疊，兩人分吃一片。"
   ]
  ],
  "goods": [
   [
    "海派蝴蝶酥",
    "在老字號烘焙櫃找小盒，硬盒比紙袋適合放行李。"
   ],
   [
    "桂花糖",
    "超市的糖漿或沖調區可找「糖桂花」，適合回家拌湯圓。"
   ],
   [
    "上海茶點",
    "比較糕團店的單入包裝與效期；鮮糕適合當地吃。"
   ]
  ],
  "cover": {
   "file": "1-cover",
   "source": "https://commons.wikimedia.org/wiki/File:The_skyline_of_Pudong_from_the_Huangpu_river.jpg",
   "author": "Lloyd Tudor",
   "license": "https://creativecommons.org/licenses/by-sa/4.0",
   "caption": "從黃浦江看浦東天際線",
   "rights": "CC BY-SA 4.0"
  },
  "snack": {
   "file": "1-snack",
   "source": "https://commons.wikimedia.org/wiki/File:Palmeras_de_hojaldre_1.jpg",
   "author": "jytyl",
   "license": "https://creativecommons.org/licenses/by/2.0",
   "caption": "蝴蝶酥的層層酥皮（品項示意）",
   "rights": "CC BY 2.0"
  }
 },
 "rome": {
  "key": "rome",
  "histUrl": "https://www.turismoroma.it/en/places/aqua-virgo-park",
  "shops": [
   {
    "name": "Regoli Pasticceria",
    "address": "Via dello Statuto, 60, 00185 Roma RM, Italy",
    "score": "4.4",
    "count": "1543",
    "source": "Tripadvisor",
    "url": "https://www.tripadvisor.it/Restaurant_Review-g187791-d1840734-Reviews-Pasticceria_Regoli-Rome_Lazio.html",
    "map": "https://www.google.com/maps/search/?api=1&query=Regoli%20Pasticceria%20Via%20dello%20Statuto%2C%2060%2C%2000185%20Roma%20RM%2C%20Italy%20Rome",
    "order": "鄰近聖母大殿，可順路分一份 maritozzo，各點一杯咖啡。"
   },
   {
    "name": "Forno Campo de’ Fiori",
    "address": "Campo de' Fiori, 22, 00186 Roma RM, Italy",
    "score": "4.5",
    "count": "2107",
    "source": "Tripadvisor",
    "url": "https://www.tripadvisor.com/Restaurant_Review-g187791-d2093186-Reviews-Forno_Campo_de_Fiori-Rome_Lazio.html",
    "map": "https://www.google.com/maps/search/?api=1&query=Forno%20Campo%20de'%20Fiori%20Campo%20de'%20Fiori%2C%2022%2C%2000186%20Roma%20RM%2C%20Italy%20Rome",
    "order": "廣場邊按份量買披薩，直接指定想要的大小；星期日出發前查公休。"
   }
  ],
  "title": "羅馬人的水，今天還在流",
  "history": "許願池的水與古羅馬引水道 Aqua Virgo 有關。站在池邊，看水從雕塑間一路跌入大池，可以想像引水工程怎麼變成巴洛克時代的公共舞台。走到台伯河畔，城市又換了一個觀看角度。",
  "dishes": [
   [
    "Maritozzo",
    "鮮奶油夾進柔軟麵包，適合兩人分食。"
   ],
   [
    "Pizza bianca",
    "沒有番茄醬的白披薩，買一小塊就能試。"
   ],
   [
    "Pizza rossa",
    "番茄薄披薩，要求原味、確認油脂。"
   ],
   [
    "Ciambellina al vino",
    "葡萄酒小環餅，選全熟烘焙款。"
   ],
   [
    "Grattachecca",
    "刨冰是夏季特色，冬季可改選熱咖啡。"
   ]
  ],
  "goods": [
   [
    "咖啡粉 caffè macinato",
    "看 moka 或 espresso 研磨標示，配合家中器具。"
   ],
   [
    "羅馬粗管麵 rigatoni",
    "找有溝紋的乾麵，小包裝方便帶走。"
   ],
   [
    "葡萄酒環餅 ciambelline al vino",
    "在拉齊奧點心區比較重量與油脂成分。"
   ]
  ],
  "cover": {
   "file": "2-cover",
   "source": "https://commons.wikimedia.org/wiki/File:Rome_(IT),_Ponte_Sant%E2%80%99_Angelo_--_2013_--_4362.jpg",
   "author": "Dietmar Rabich",
   "license": "https://creativecommons.org/licenses/by-sa/4.0",
   "caption": "台伯河上的聖天使橋",
   "rights": "CC BY-SA 4.0"
  }
 },
 "civitavecchia": {
  "key": "civitavecchia",
  "histUrl": "https://civitavecchia.portmobility.it/en/darsena-romana-port-civitavecchia",
  "shops": [
   {
    "name": "Pizzeria del Ghetto",
    "address": "Via Luigi Cadorna, 17, 00053 Civitavecchia RM, Italy",
    "score": "4.0",
    "count": "909",
    "source": "Tripadvisor",
    "url": "https://www.tripadvisor.com/Restaurant_Review-g194743-d2294307-Reviews-Pizzeria_Del_Ghetto-Civitavecchia_Province_of_Rome_Lazio.html",
    "map": "https://www.google.com/maps/search/?api=1&query=Pizzeria%20Del%20Ghetto%20Via%20Luigi%20Cadorna%2C%2017%2C%2000053%20Civitavecchia%20RM%2C%20Italy%20Civitavecchia",
    "order": "適合兩人分一張經典口味披薩；先查開餐時間，再決定是否留作晚餐。"
   },
   {
    "name": "Chalet del Pincio",
    "address": "Via Buonarroti, 20, 00053 Civitavecchia RM, Italy",
    "score": "4.2",
    "count": "304",
    "source": "Tripadvisor",
    "url": "https://www.tripadvisor.it/Restaurant_Review-g194743-d4830059-Reviews-Chalet_del_Pincio_Da_Gabriele-Civitavecchia_Province_of_Rome_Lazio.html",
    "map": "https://www.google.com/maps/search/?api=1&query=Gelateria%20Chalet%20del%20Pincio%20Via%20Buonarroti%2C%2020%2C%2000053%20Civitavecchia%20RM%2C%20Italy%20Civitavecchia",
    "order": "逛完市區可各點小杯冰淇淋，先問當天口味及冬季營業。"
   }
  ],
  "title": "郵輪母港的兩千年",
  "history": "今天的大船靠泊區之外，城裡還保留一座尺度小得多的羅馬港池 Darsena Romana。圖拉真皇帝下令興建的港口，讓羅馬有更穩定的海上補給。站在舊港邊看小船，再回望現代碼頭，就能讀出港城的兩段歷史。",
  "dishes": [
   [
    "Pizza al taglio",
    "按切片大小買，番茄或馬鈴薯口味先確認配料。"
   ],
   [
    "Cornetto",
    "義式早餐麵包，問店家奶油或豬油配方。"
   ],
   [
    "Gelato",
    "小杯比甜筒方便沿海散步，避免生蛋口味。"
   ],
   [
    "Biscottino di Natale",
    "本地杏仁巧克力節慶餅，冬季可問烘焙店有無供應。"
   ]
  ],
  "goods": [
   [
    "拉齊奧乾麵",
    "超市找產區或製造地標示，短麵較不易碎。"
   ],
   [
    "榛果餅",
    "比較榛果比例，想嚐在地風味可留意拉齊奧產地。"
   ],
   [
    "義式早餐餅乾",
    "選小袋 frollini，登船前補給方便。"
   ]
  ],
  "cover": {
   "file": "3-alt",
   "source": "https://commons.wikimedia.org/wiki/File:Civitavecchia_%E2%80%93_Sonnenuntergang_-_Tramonto_-_sunset_-_panoramio.jpg",
   "author": "Edgar El",
   "license": "https://creativecommons.org/licenses/by/3.0",
   "caption": "奇維塔韋基亞的海上落日",
   "rights": "CC BY 3.0"
  }
 },
 "messina": {
  "key": "messina",
  "histUrl": "https://servizio-nazionale.protezionecivile.gov.it/en/pagina-base/earthquake-and-tsunami-messina-and-reggio-calabria/",
  "shops": [
   {
    "name": "Pasticceria Irrera 1910",
    "address": "Piazza Cairoli, 12, 98123 Messina ME, Italy",
    "score": "4.3",
    "count": "868",
    "source": "Google Maps",
    "url": "https://www.google.com/maps/search/?api=1&query=Irrera%201910%20Piazza%20Cairoli%2C%2012%2C%2098123%20Messina%20ME%2C%20Italy%20Messina&query_place_id=ChIJOeu6VohPFBMRT00EvGSu3T0",
    "map": "https://www.google.com/maps/search/?api=1&query=Irrera%201910%20Piazza%20Cairoli%2C%2012%2C%2098123%20Messina%20ME%2C%20Italy%20Messina&query_place_id=ChIJOeu6VohPFBMRT00EvGSu3T0",
    "order": "在 Cairoli 廣場點一份 granita 和 brioche，兩人一起試，不必另訂正餐。"
   },
   {
    "name": "Doddis",
    "address": "Via G. Garibaldi, 414, 98121 Messina ME, Italy",
    "score": "4.0",
    "count": "1944",
    "source": "Google Maps",
    "url": "https://www.google.com/maps/search/?api=1&query=Pasticceria%20Doddis%20Via%20G.%20Garibaldi%2C%20414%2C%2098121%20Messina%20ME%2C%20Italy%20Messina&query_place_id=ChIJvyRz59BNFBMRN6SmAXrou4s",
    "map": "https://www.google.com/maps/search/?api=1&query=Pasticceria%20Doddis%20Via%20G.%20Garibaldi%2C%20414%2C%2098121%20Messina%20ME%2C%20Italy%20Messina&query_place_id=ChIJvyRz59BNFBMRN6SmAXrou4s",
    "order": "適合本來就往 Via Garibaldi 北段走的人；專程來先比較往返時間。"
   }
  ],
  "title": "海峽兩岸與重建的城市",
  "history": "從岸上望向對岸的卡拉布里亞，會發現西西里島和義大利本土近得能看清輪廓。1908 年地震與海嘯重創海峽兩岸。主教座堂廣場今天看起來完整，背後其實有一段城市重建史。",
  "dishes": [
   [
    "Granita con brioche",
    "一口咖啡冰沙、一口麵包，是西西里式吃法。"
   ],
   [
    "Pignolata",
    "裹檸檬糖衣與巧克力的兩色甜點，適合分享。"
   ],
   [
    "Pasta di mandorla",
    "杏仁小餅，先問是否有酒香或糖漬果。"
   ],
   [
    "Cannolo",
    "現填乳酪酥管，外殼可能用豬油。"
   ],
   [
    "Arancino",
    "飯糰常有肉醬，請逐項確認米飯湯底與內餡。"
   ]
  ],
  "goods": [
   [
    "開心果抹醬 crema di pistacchio",
    "成分表看堅果百分比，再比每百克價。"
   ],
   [
    "杏仁餅 paste di mandorla",
    "獨立包裝適合分送。"
   ],
   [
    "西西里柑橘果醬",
    "找 arancia 或 limone，看果肉比例與瓶重。"
   ]
  ],
  "cover": {
   "file": "4-cover",
   "source": "https://commons.wikimedia.org/wiki/File:Ferry_boat_%22Riace%22_in_the_Strait_of_Messina.jpg",
   "author": "Livioandronico2013",
   "license": "https://creativecommons.org/licenses/by-sa/4.0",
   "caption": "行駛在墨西拿海峽的渡輪",
   "rights": "CC BY-SA 4.0"
  },
  "snack": {
   "file": "4-snack",
   "source": "https://commons.wikimedia.org/wiki/File:Sagra_del_pesce_spada_Aci_Trezza_2025_-_Granita_and_brioche.jpg",
   "author": "Auregann",
   "license": "https://creativecommons.org/licenses/by-sa/4.0",
   "caption": "西西里 granita 配 brioche（品項示意）",
   "rights": "CC BY-SA 4.0"
  }
 },
 "valletta": {
  "key": "valletta",
  "histUrl": "https://whc.unesco.org/en/list/131/",
  "shops": [
   {
    "name": "Museum Café",
    "address": "Melita St, Valletta, Malta",
    "score": "4.6",
    "count": "268",
    "source": "Tripadvisor",
    "url": "https://www.tripadvisor.com/Restaurant_Review-g190328-d3651577-Reviews-Museum_cafe-Valletta_Island_of_Malta.html",
    "map": "https://www.google.com/maps/search/?api=1&query=Museum%20Cafe%20Melita%20Street%20Melita%20St%2C%20Valletta%2C%20Malta%20Valletta",
    "order": "在 Melita Street 點 ftira 時先確認可用熟蔬菜、無魚及無肉配料。"
   },
   {
    "name": "Dolci Peccati",
    "address": "55 Triq San Gwann, Il-Belt Valletta, Malta",
    "score": "4.5",
    "count": "142",
    "source": "Tripadvisor",
    "url": "https://www.tripadvisor.com/Restaurant_Review-g190328-d7372264-Reviews-Dolci_Peccati_Valletta-Valletta_Island_of_Malta.html",
    "map": "https://www.google.com/maps/search/?api=1&query=Dolci%20Peccati%20Valletta%2055%20Triq%20San%20Gwann%2C%20Il-Belt%20Valletta%2C%20Malta%20Valletta",
    "order": "在聖約翰街一帶停下喝咖啡，挑櫃內一件烘焙甜點分享。"
   }
  ],
  "title": "一座從防禦需求畫出來的城市",
  "history": "1565 年大圍城後，聖約翰騎士團在半島上建立瓦萊塔。規整街道順著起伏地勢伸向海港，形成一道道像畫框的街尾海景。走商人街時抬頭找木陽台，走到路口再回頭看一次。",
  "dishes": [
   [
    "Pastizzi",
    "豌豆或 ricotta 餡的酥餅，兩款各半最容易比較；須問酥皮油脂。"
   ],
   [
    "Ftira",
    "外脆內韌的本地麵包，常見鮪魚餡，改點無魚蔬菜款。"
   ],
   [
    "Imqaret",
    "油炸椰棗甜點，確認炸油。"
   ],
   [
    "Qagħaq tal-għasel",
    "深色香料糖漿圈餅。"
   ],
   [
    "Kinnie",
    "帶苦味的橙香汽水，兩人先試一瓶。"
   ]
  ],
  "goods": [
   [
    "Kinnie 苦橙汽水",
    "飲料冷櫃買單罐即可試味道。"
   ],
   [
    "馬爾他海鹽",
    "找 Malta 或 Gozo 產地與密封小盒。"
   ],
   [
    "仙人掌果醬",
    "認 prickly pear 字樣，選小瓶方便攜帶。"
   ]
  ],
  "cover": {
   "file": "5-cover",
   "source": "https://commons.wikimedia.org/wiki/File:Balconies_-_night_view_-_Valletta_-_Malta.jpg",
   "author": "Angie Balzan",
   "license": "https://creativecommons.org/licenses/by-sa/4.0",
   "caption": "瓦萊塔夜間的木陽台",
   "rights": "CC BY-SA 4.0"
  }
 },
 "barcelona": {
  "key": "barcelona",
  "histUrl": "https://www.barcelonabusturistic.cat/en/eixample",
  "shops": [
   {
    "name": "Granja M. Viader",
    "address": "Carrer d'en Xuclà, 4, Ciutat Vella, 08001 Barcelona, Spain",
    "score": "4.2",
    "count": "999",
    "source": "Tripadvisor",
    "url": "https://www.tripadvisor.es/Restaurant_Review-g187497-d1224854-Reviews-Granja_M_Viader-Barcelona_Catalonia.html",
    "map": "https://www.google.com/maps/search/?api=1&query=Granja%20M%20Viader%20Carrer%20d'en%20Xucl%C3%A0%2C%204%2C%20Ciutat%20Vella%2C%2008001%20Barcelona%2C%20Spain%20Barcelona",
    "order": "在老乳品咖啡館分食 crema catalana，逛市場時可順路休息。"
   },
   {
    "name": "La Pallaresa",
    "address": "Carrer de Petritxol, 11, Ciutat Vella, 08002 Barcelona, Spain",
    "score": "4.2",
    "count": "6352",
    "source": "Google Maps",
    "url": "https://www.google.com/maps/search/?api=1&query=La%20Pallaresa%20Carrer%20de%20Petritxol%2C%2011%2C%20Ciutat%20Vella%2C%2008002%20Barcelona%2C%20Spain%20Barcelona&query_place_id=ChIJxRk1pPeipBIR8GzB_4D6JmM",
    "map": "https://www.google.com/maps/search/?api=1&query=La%20Pallaresa%20Carrer%20de%20Petritxol%2C%2011%2C%20Ciutat%20Vella%2C%2008002%20Barcelona%2C%20Spain%20Barcelona&query_place_id=ChIJxRk1pPeipBIR8GzB_4D6JmM",
    "order": "適合比較濃巧克力與加鮮奶油的 suís。先看排隊，再決定是否入座。"
   }
  ],
  "title": "為什麼街角都削掉了一塊？",
  "history": "塞爾達規劃的擴展區 Eixample，把方形街廓的四角削成斜面。走到格拉西亞大道的交叉口，抬頭看對面建築如何沿著轉角展開，再想像自己剛才在城市鳥瞰照片裡的位置。",
  "dishes": [
   [
    "Escalivada",
    "烤茄子與甜椒，點餐時說不加鯷魚。"
   ],
   [
    "Truita de patates",
    "馬鈴薯蛋餅，要求全熟 ben cuita。"
   ],
   [
    "Xurros amb xocolata",
    "吉拿棒蘸濃巧克力，兩人共一份剛好。"
   ],
   [
    "Crema catalana",
    "焦糖脆殼搭蛋奶餡。"
   ],
   [
    "Mel i mató",
    "蜂蜜配鮮乳酪，十齋日先問凝乳酶來源。"
   ]
  ],
  "goods": [
   [
    "Torró 杏仁糖",
    "硬脆款找 duro，偏軟找 blando，先看是否含蛋白。"
   ],
   [
    "加泰隆尼亞巧克力",
    "在超市看可可比例，小片裝方便帶。"
   ],
   [
    "Arbequina 橄欖油",
    "找品種與產區，選小罐金屬包裝。"
   ]
  ],
  "cover": {
   "file": "6-cover",
   "source": "https://commons.wikimedia.org/wiki/File:Eixample_aire_cropped.jpg",
   "author": "Alhzeiia",
   "license": "https://creativecommons.org/licenses/by-sa/2.0",
   "caption": "從空中看擴展區的街廓",
   "rights": "CC BY-SA 2.0"
  }
 },
 "marseille": {
  "key": "marseille",
  "histUrl": "https://www.marseille-tourisme.com/decouvrez-marseille/culture-et-patrimoine/sites-et-monuments/le-vieux-port/",
  "shops": [
   {
    "name": "Glacier Vanille Noire",
    "address": "Rue Caisserie, Le Panier",
    "score": "4.3",
    "count": "397",
    "source": "Tripadvisor",
    "url": "https://www.tripadvisor.fr/Restaurant_Review-g187253-d6596803-Reviews-Glacier_Vanille_Noire-Marseille_Bouches_du_Rhone_Provence_Alpes_Cote_d_Azur.html",
    "map": "https://www.google.com/maps/search/?api=1&query=Glacier%20Vanille%20Noire%20Rue%20Caisserie%2C%20Le%20Panier%20Marseille",
    "order": "逛 Le Panier 可順路看小杯冰品。二月先查是否營業，冰品另確認蛋的處理。"
   },
   {
    "name": "Les Navettes des Accoules",
    "address": "68 Rue Caisserie, 13002 Marseille, France",
    "score": "4.3",
    "count": "196",
    "source": "Tripadvisor",
    "url": "https://www.tripadvisor.com/Restaurant_Review-g187253-d6782275-Reviews-Les_Navettes_des_Accoules-Marseille_Bouches_du_Rhone_Provence_Alpes_Cote_d_Azur.html",
    "map": "https://www.google.com/maps/search/?api=1&query=Les%20Navettes%20des%20Accoules%2068%20Rue%20Caisserie%2C%2013002%20Marseille%2C%20France%20Marseille",
    "order": "在老城先買少量橙花餅乾嚐香氣，再決定要不要帶盒裝。"
   }
  ],
  "title": "從希臘人的海灣走進港口老街",
  "history": "約西元前 600 年，希臘人在天然海灣旁建立 Massalia。今天的舊港仍讓人一眼看出那座海灣的形狀。沿北岸轉入 Le Panier，平坦碼頭很快變成窄巷和階梯，兩段步行的節奏截然不同。",
  "dishes": [
   [
    "Panisses",
    "鷹嘴豆炸條，先問有無共用魚肉炸鍋。"
   ],
   [
    "Navettes",
    "船形橙花餅乾，口感偏硬，配咖啡好吃。"
   ],
   [
    "Chichi frégi",
    "普羅旺斯油炸麵點，多人在海邊區域尋找，順路再吃。"
   ],
   [
    "Tapenade",
    "橄欖抹醬常含鯷魚，買素食標示款。"
   ],
   [
    "Sorbet",
    "水果雪酪仍須依店家配方確認。"
   ]
  ],
  "goods": [
   [
    "馬賽皂 savon de Marseille",
    "看製造地與油脂，想要單純款可選無香皂塊。"
   ],
   [
    "普羅旺斯香草",
    "買乾燥小罐，料理時適合搭烤蔬菜。"
   ],
   [
    "Navettes 橙花餅",
    "比較每百克價格與完整包裝，硬餅適合搭熱飲。"
   ]
  ],
  "cover": {
   "file": "7-cover",
   "source": "https://commons.wikimedia.org/wiki/File:Narrow_street_Le_Panier_Marseille_2026.JPG",
   "author": "Mike is Michi",
   "license": "https://creativecommons.org/licenses/by-sa/4.0",
   "caption": "Le Panier 的窄巷",
   "rights": "CC BY-SA 4.0"
  }
 },
 "genoa": {
  "key": "genoa",
  "histUrl": "https://sit.comune.genova.it/areeprod/rolli/rue/eng/rolli.html",
  "shops": [
   {
    "name": "Antico Forno della Casana",
    "address": "Vico della Casana, 17R, 16123 Genova GE, Italy",
    "score": "4.3",
    "count": "110",
    "source": "Tripadvisor",
    "url": "https://www.tripadvisor.it/Restaurant_Review-g187823-d5267613-Reviews-Antico_Forno_della_Casana-Genoa_Italian_Riviera_Liguria.html",
    "map": "https://www.google.com/maps/search/?api=1&query=Antico%20Forno%20della%20Casana%20Vico%20della%20Casana%2C%2017R%2C%2016123%20Genova%20GE%2C%20Italy%20Genoa",
    "order": "買原味再加一小塊洋蔥佛卡夏，一次比較兩種口感。"
   },
   {
    "name": "Antica Sciamadda",
    "address": "Via S. Giorgio, 14/R, 16128 Genova GE, Italy",
    "score": "4.3",
    "count": "204",
    "source": "Tripadvisor",
    "url": "https://www.tripadvisor.com/Restaurant_Review-g187823-d2056249-Reviews-Antica_Sciamadda-Genoa_Italian_Riviera_Liguria.html",
    "map": "https://www.google.com/maps/search/?api=1&query=Antica%20Sciamadda%20Via%20S.%20Giorgio%2C%2014%2FR%2C%2016128%20Genova%20GE%2C%20Italy%20Genoa",
    "order": "先看剛出爐的 farinata 或蔬菜派，按份量點，星期日先核對營業。"
   }
  ],
  "title": "貴族宮殿曾經要抽籤接待客人",
  "history": "熱那亞共和國把部分私家宮殿登錄在稱為 Rolli 的名冊，國賓來訪時依等級抽選宅邸接待。沿加里波第街看那些氣派入口，可以想像主人接到通知後，必須把自家客廳變成城市的門面。",
  "dishes": [
   [
    "Focaccia genovese",
    "表面鹽粒、橄欖油和凹洞是特色，先買一小塊原味。"
   ],
   [
    "Farinata",
    "薄薄的鷹嘴豆粉餅趁熱吃。"
   ],
   [
    "Torta di verdure",
    "熟蔬菜鹹派，問乳酪和油脂。"
   ],
   [
    "Trofie al pesto",
    "短捲麵配青醬，蛋奶素可找純素青醬。"
   ],
   [
    "Pandolce",
    "果乾甜麵包，適合分食。"
   ]
  ],
  "goods": [
   [
    "Trofie 乾麵",
    "青醬常配這種扭轉短麵，較玻璃瓶好帶。"
   ],
   [
    "利古里亞青醬",
    "十齋日可找標有 vegano 的版本。"
   ],
   [
    "Canestrelli",
    "花形奶油餅乾，挑小盒與完整內袋。"
   ]
  ],
  "cover": {
   "file": "8-cover",
   "source": "https://commons.wikimedia.org/wiki/File:Boccadasse_Genova_Liguria.jpg",
   "author": "EJBJane",
   "license": "https://creativecommons.org/licenses/by-sa/4.0",
   "caption": "熱那亞 Boccadasse 海邊聚落",
   "rights": "CC BY-SA 4.0"
  },
  "snack": {
   "file": "8-snack",
   "source": "https://commons.wikimedia.org/wiki/File:La_Farinata_di_ceci.jpg",
   "author": "Samuele Silva",
   "license": "https://creativecommons.org/licenses/by-sa/2.0",
   "caption": "剛出爐的鷹嘴豆薄餅 farinata",
   "rights": "CC BY-SA 2.0"
  }
 },
 "florence": {
  "key": "florence",
  "histUrl": "https://cds.library.brown.edu/projects/florentine_gazetteer/map_page.php?a1=1&m=1&p=66",
  "shops": [
   {
    "name": "Forno Pugi・San Marco",
    "address": "P.za di San Marco, 9 B, 50121 Firenze FI, Italy",
    "score": "4.3",
    "count": "454",
    "source": "Tripadvisor",
    "url": "https://www.tripadvisor.com/Restaurant_Review-g187895-d2374641-Reviews-Pugi-Florence_Tuscany.html",
    "map": "https://www.google.com/maps/search/?api=1&query=Forno%20Pugi%20Piazza%20San%20Marco%20P.za%20di%20San%20Marco%2C%209%20B%2C%2050121%20Firenze%20FI%2C%20Italy%20Florence",
    "order": "參觀學院美術館時可順路買一塊 schiacciata，按需要份量點。"
   },
   {
    "name": "Gelateria La Carraia",
    "address": "Piazza Nazario Sauro, 25/r, 50124 Firenze FI, Italy",
    "score": "4.7",
    "count": "3517",
    "source": "Tripadvisor",
    "url": "https://www.tripadvisor.com.tw/Restaurant_Review-g187895-d1749932-Reviews-Gelateria_La_Carraia-Florence_Tuscany.html",
    "map": "https://www.google.com/maps/search/?api=1&query=Gelateria%20La%20Carraia%20Piazza%20Nazario%20Sauro%2C%2025%2Fr%2C%2050124%20Firenze%20FI%2C%20Italy%20Florence",
    "order": "在河對岸看橋景時買小杯，想吃清爽口味可問當日水果雪酪。"
   }
  ],
  "title": "老橋上的肉鋪怎麼變成了金飾店？",
  "history": "今天老橋櫥窗裡滿是金飾，過去橋上卻有肉鋪。十六世紀末，統治者下令讓金匠取代原有商販。從河岸側面看，店屋像小盒子掛在橋邊，再走上橋面，會更容易看懂這條立體商店街。",
  "dishes": [
   [
    "Schiacciata",
    "薄脆扁麵包可買原味，夾餡先確認肉類。"
   ],
   [
    "Pappa al pomodoro",
    "熟番茄麵包湯，先問湯底。"
   ],
   [
    "Ribollita",
    "豆類與黑葉甘藍湯，確認無肉湯或豬肉。"
   ],
   [
    "Cantucci",
    "杏仁脆餅，配咖啡可軟化口感。"
   ],
   [
    "Schiacciata alla fiorentina",
    "嘉年華甜蛋糕，與鹹扁麵包同名，須問豬油。"
   ]
  ],
  "goods": [
   [
    "Cantucci Toscani",
    "找 IGP 標示、小袋裝與杏仁比例。"
   ],
   [
    "托斯卡尼橄欖油",
    "看原產地與瓶身容量，小罐適合分送。"
   ],
   [
    "托斯卡尼豆類湯料",
    "在超市找包裝乾燥混合豆，適合當地住處煮食；攜回前先查檢疫。"
   ]
  ],
  "cover": {
   "file": "9-cover",
   "source": "https://commons.wikimedia.org/wiki/File:Florence_panorama,_and_the_Arno_River.jpg",
   "author": "BobTanGo",
   "license": "https://creativecommons.org/licenses/by/4.0",
   "caption": "阿諾河與佛羅倫斯全景",
   "rights": "CC BY 4.0"
  }
 }
};
