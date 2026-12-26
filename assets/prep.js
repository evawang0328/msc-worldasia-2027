function prep(){
 const groups=[['採買與防竊','AirTag 或定位器配對、檢查電量','貼身腰包、手機掛繩與拉鍊扣','行李勾勾／固定扣，車上仍要看管行李'],['文件備份','兩人各留護照影本，與正本分開','列印船票、保險及緊急電話','保存機票、車票及住宿離線副本'],['手機與行李','開啟「尋找」及「遭竊裝置防護」','下載離線地圖及翻譯','確認漫遊、充電器及轉接頭','準備防雨與保暖衣物']];
 $('page').innerHTML=d.legacy+join(groups,([title,...items],j)=>'<h2>'+title+'</h2>'+join(items,(v,i)=>'<label><input type=checkbox data-id="prep-'+j+'-'+i+'">'+v+'</label>'))+luggageTool()+'<h2>每日出門檢查</h2><select id="choose">'+join(d.days,(_,i)=>'<option value="'+i+'" '+(i===day?'selected':'')+'>'+date(i)+'（'+week(i)+'）</option>')+'</select><div id="daily"></div>';
 $('choose').onchange=()=>dailyChecks(+$('choose').value);dailyChecks(day);initLuggage()
}
function dailyChecks(n){
 $('daily').innerHTML=join(['手機、錢包、證件及房卡','隨身包、行李和充電設備',n>=3&&n<10?'確認船上時間、最晚回船時間及港口代理':'核對交通、集合點及票券'],(v,i)=>'<label><input type=checkbox data-id="daily-'+n+'-'+i+'">'+v+'</label>');
 const all=[...document.querySelectorAll('#page label input[type=checkbox]')],base=all.filter(x=>!x.closest('#daily'));
 function count(){const total=base.filter(x=>x.checked).length;$('progress').textContent='行前準備　'+total+' / '+base.length+' · '+Math.round(100*total/base.length)+'%';document.querySelector('progress').value=total/base.length;
 document.querySelectorAll('#page h2:not(#progress)').forEach(h=>{let a=[];for(let el=h.nextElementSibling;el&&el.tagName!=='H2';el=el.nextElementSibling)a.push(...el.querySelectorAll('input[type=checkbox]'));if(!a.length)return;h.textContent=h.textContent.split('　·　')[0]+'　·　'+Math.round(100*a.filter(x=>x.checked).length/a.length)+'%'})}
 all.forEach((v,i)=>{const key='voy27-'+(v.dataset.id||i);function warn(){$('note').textContent='目前無法儲存進度'}try{v.checked=(localStorage.getItem(key)??(v.defaultChecked||i===1?'1':'0'))==='1'}catch{warn()}v.onchange=()=>{try{localStorage.setItem(key,+v.checked)}catch{warn()}count()}});count()
}
