(()=>{
const $=id=>document.getElementById(id);
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem('cb_'+k))??d}catch{return d}};
let bookmarks=read('bookmarks',[]),history=read('history',[]),tabs=[{id:1,url:'',title:'Home'}],active=1,nextId=1,trail=[],pos=-1;
const persist=()=>{localStorage.setItem('cb_bookmarks',JSON.stringify(bookmarks));localStorage.setItem('cb_history',JSON.stringify(history))};
function notice(s){$('notice').textContent=s;$('notice').hidden=false}
function normalize(v){v=v.trim();if(!v)return '';if(/^https?:\/\//i.test(v))return v;if(/^[\w-]+(\.[\w-]+)+([/:?#].*)?$/i.test(v))return 'https://'+v;return 'https://www.google.com/search?q='+encodeURIComponent(v)}
function tab(){return tabs.find(t=>t.id===active)}
function renderTabs(){let el=$('tabs');el.replaceChildren();tabs.forEach(t=>{let b=document.createElement('button');b.className='tab '+(t.id===active?'active':'');b.textContent=t.title;b.onclick=()=>{active=t.id;$('address').value=t.url;renderTabs()};el.append(b)});let n=document.createElement('button');n.className='tab';n.textContent='＋ แท็บใหม่';n.onclick=newTab;el.append(n)}
function page(name){document.querySelectorAll('.section').forEach(x=>x.classList.remove('show'));$(name).classList.add('show');document.querySelectorAll('[data-page]').forEach(x=>x.classList.toggle('active',x.dataset.page===name));if(name==='bookmarks')renderBookmarks();if(name==='history')renderHistory()}
function newTab(){tabs.push({id:++nextId,url:'',title:'Home'});active=nextId;$('address').value='';renderTabs();page('home')}
function go(v,record=true){let url=normalize(v);if(!url)return;let t=tab();t.url=url;try{t.title=new URL(url).hostname}catch{t.title='Website'}$('address').value=url;if(record){trail=trail.slice(0,pos+1);trail.push(url);pos++;history.unshift({url,time:new Date().toLocaleString('th-TH')});history=history.slice(0,150);persist()}renderTabs();window.open(url,'_blank','noopener,noreferrer');notice('เปิด '+url+' ในแท็บใหม่ของเบราว์เซอร์แล้ว')}
$('go').onclick=()=>go($('address').value);$('address').addEventListener('keydown',e=>{if(e.key==='Enter')go(e.target.value)});
$('search').onsubmit=e=>{e.preventDefault();go($('query').value)};
document.querySelectorAll('[data-url]').forEach(b=>b.onclick=()=>go(b.dataset.url));
document.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>page(b.dataset.page));
$('back').onclick=()=>{if(pos>0){pos--;go(trail[pos],false)}else notice('ไม่มีหน้าก่อนหน้าในประวัติการค้นหานี้')};
$('forward').onclick=()=>{if(pos<trail.length-1){pos++;go(trail[pos],false)}else notice('ไม่มีหน้าถัดไป')};
$('refresh').onclick=()=>tab().url?go(tab().url,false):notice('หน้าแรกพร้อมใช้งาน');
function renderBookmarks(){let el=$('bookmarkList');el.replaceChildren();if(!bookmarks.length){el.innerHTML='<div class="empty">ยังไม่มีเว็บไซต์โปรด</div>';return}bookmarks.forEach(url=>{let row=document.createElement('div');row.className='row';let open=document.createElement('button');open.className='btn';open.textContent=url;open.onclick=()=>go(url);let del=document.createElement('button');del.className='btn';del.textContent='ลบ';del.onclick=()=>{bookmarks=bookmarks.filter(x=>x!==url);persist();renderBookmarks()};row.append(open,del);el.append(row)})}
function renderHistory(){let el=$('historyList');el.replaceChildren();if(!history.length){el.innerHTML='<div class="empty">ยังไม่มีประวัติการเข้าชม</div>';return}history.forEach(h=>{let row=document.createElement('div');row.className='row';let a=document.createElement('button');a.className='btn';a.textContent=h.url;a.onclick=()=>go(h.url);let time=document.createElement('span');time.className='muted';time.style.fontSize='11px';time.textContent=h.time;row.append(a,time);el.append(row)})}
$('clearHistory').onclick=()=>{history=[];persist();renderHistory();notice('ล้างประวัติแล้ว')};
let save=document.createElement('button');save.className='btn';save.textContent='☆ บันทึกเว็บนี้';save.style.marginTop='12px';save.onclick=()=>{if(!tab().url)return notice('เปิดเว็บไซต์ก่อนบันทึก');if(!bookmarks.includes(tab().url)){bookmarks.unshift(tab().url);persist();notice('บันทึกเว็บโปรดแล้ว')}else notice('เว็บไซต์นี้อยู่ในรายการโปรดแล้ว')};$('home').append(save);
renderTabs();
if('serviceWorker' in navigator && location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
})();