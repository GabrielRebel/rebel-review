import {latest,getFeed,addVersion,changePacket} from './model.mjs';
const q=s=>document.querySelector(s), feed=q('#feed'), dialog=q('#dialog'), dbod=q('#dialogbody');
const ver=(n,i,more={})=>({id:'sample-'+i+'-'+n,n,note:'Practice footage · not your real content',added:30-i,src:'media/'+i+'.mp4',poster:'media/'+i+'.jpg',status:'Review',notes:[],liked:false,demo:true,...more});
const samples=[
 {id:'sample1',title:'Night Drive',versions:[ver(1,4,{status:'Superseded',notes:[{text:'Shorten the opening and get to the reveal faster.',t:1.1}]}),ver(2,1)]},
 {id:'sample2',title:'Signal Lost',versions:[ver(1,2)]},
 {id:'sample3',title:'Golden Hour',versions:[ver(1,3)]}];
const key='rebel-review-v1';
let projects;try{projects=JSON.parse(localStorage.getItem(key))||samples}catch{projects=samples}
let filter='All',active=null,ids=[],observer,toastTimer;
const clean=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=s=>Number.isFinite(s)?Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0'):'0:00';
const save=()=>localStorage.setItem(key,JSON.stringify(projects));
const tell=s=>{q('#toast').textContent=s;q('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>q('#toast').classList.remove('show'),2500)};
function db(){return new Promise((resolve,reject)=>{const req=indexedDB.open(key,1);req.onupgradeneeded=()=>req.result.createObjectStore('media');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
async function blob(key,value){const d=await db();try{return await new Promise((resolve,reject)=>{const tx=d.transaction('media',value?'readwrite':'readonly'), st=tx.objectStore('media'), req=value?st.put(value,key):st.get(key);tx.oncomplete=()=>resolve(req.result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error)})}finally{d.close()}}
const urls=new Map();
async function media(v){if(v.src)return v.src;if(!urls.has(v.id)){const f=await blob(v.id);if(f)urls.set(v.id,URL.createObjectURL(f))}return urls.get(v.id)||''}
function connectVideo(el,v,play=false){if(v.poster)el.poster=v.poster;media(v).then(src=>{if(!src)return;el.src=src;if(play&&el.isConnected&&active===el.closest('.cut')?.dataset.id)el.play().catch(()=>{})}).catch(()=>tell('This video could not open.'))}
const project=id=>projects.find(p=>p.id===id);
const card=id=>[...feed.querySelectorAll('.cut')].find(el=>el.dataset.id===id);
const pause=()=>feed.querySelectorAll('video').forEach(v=>v.pause());
function focus(id,move=false,animate=true){const el=card(id);if(!el)return;const changed=active!==id;active=id;if(move)feed.scrollTo({top:el.offsetTop,behavior:animate?'smooth':'instant'});if(changed||move){pause();if(!dialog.open)el.querySelector('video').play().catch(()=>{});drawSide()}drawQueue()}
function drawQueue(){q('#count').textContent=ids.length+' '+(ids.length===1?'VIDEO':'VIDEOS');q('#queue').innerHTML=ids.map(id=>{const p=project(id);return '<button class="queue-card '+(id===active?'active':'')+'" data-id="'+clean(id)+'"><span>'+clean(p.title)+'</span><small>V'+latest(p).n+'</small></button>'}).join('');q('#queue').querySelectorAll('button').forEach(b=>b.onclick=()=>focus(b.dataset.id,true))}
function drawFilters(){for(const slot of ['#filters','#mobilefilters']){const root=q(slot);root.replaceChildren();for(const name of ['All','Review','Changes','Approved']){const b=document.createElement('button');b.textContent=({Review:'To review',Changes:'In revision'})[name]||name;b.classList.toggle('chosen',name===filter);b.setAttribute('aria-pressed',String(name===filter));b.onclick=()=>{filter=name;render()};root.append(b)}}}
function render(preferred=active){observer?.disconnect();pause();ids=getFeed(projects,filter).map(p=>p.id);active=ids.includes(preferred)?preferred:ids[0]||null;feed.replaceChildren();drawFilters();
 if(!ids.length){feed.innerHTML='<div class="empty"><div><p class="eyebrow">ALL CAUGHT UP</p><h2>No cuts in this view</h2><p class="muted">Add a cut or switch your filter.</p></div></div>'}
 for(const id of ids){const p=project(id),v=latest(p),el=document.createElement('article');el.className='cut';el.dataset.id=id;
 el.innerHTML='<video playsinline muted loop preload="metadata" aria-label="Video player"></video><div class="shade"></div><div class="tagrow"><span class="tag">VERSION '+v.n+'</span>'+(v.demo?'<span class="tag demo">SAMPLE</span>':'')+'</div><div class="actions"><button data-act="like" aria-label="Like cut" title="Like cut">♡</button><button data-act="note" aria-label="Review and comment" title="Review and comment">☏</button><button data-act="history" aria-label="Version history" title="Version history">◴</button><button data-act="sound" aria-label="Unmute" title="Unmute">♩</button><button data-act="play" aria-label="Play or pause" title="Play or pause">Ⅱ</button></div><div class="caption"><p class="eyebrow">CREATOR REVIEW</p><h2>'+clean(p.title)+'</h2><p><span class="state"></span> <span class="muted">·</span> <span class="time">0:00 / 0:00</span></p><input class="seek" aria-label="Seek video" type="range" min="0" max="1000" value="0"></div>';
 feed.append(el);const video=el.querySelector('video'); const btn=a=>el.querySelector('[data-act="'+a+'"]');const seek=el.querySelector('.seek');connectVideo(video,v,id===active);
 const play=()=>video.paused?video.play().catch(()=>{}):video.pause();
 video.onplay=()=>btn('play').textContent='Ⅱ';video.onpause=()=>btn('play').textContent='▶';
 const time=()=>{if(document.activeElement!==seek)seek.value=video.duration?1000*video.currentTime/video.duration:0;el.querySelector('.time').textContent=fmt(video.currentTime)+' / '+fmt(video.duration)};
 video.ontimeupdate=time;video.onloadedmetadata=time;seek.oninput=()=>{if(video.duration)video.currentTime=Number(seek.value)*video.duration/1000};
 let lastTap=0,tapTimer,origin;
 video.onpointerdown=e=>{origin={x:e.clientX,y:e.clientY}};
 video.onpointercancel=()=>{origin=null};
 video.onpointerup=e=>{if(!origin||Math.hypot(origin.x-e.clientX,origin.y-e.clientY)>15)return;const now=Date.now();if(now-lastTap<300){clearTimeout(tapTimer);lastTap=0;like(p,v,true);const h=document.createElement('div');h.className='heart';h.textContent='♥';el.append(h);setTimeout(()=>h.remove(),500)}else{lastTap=now;tapTimer=setTimeout(play,305)}};
 btn('like').onclick=()=>like(p,v,!v.liked);btn('note').textContent='✎';btn('note').onclick=()=>showNotes(id);
 btn('history').onclick=()=>history(p);btn('play').onclick=play;btn('sound').onclick=()=>{video.muted=!video.muted;btn('sound').textContent=video.muted?'♩':'♪';btn('sound').setAttribute('aria-label',video.muted?'Unmute':'Mute');tell(video.muted?'Muted':'Sound on')};
 syncCard(p);
 }
 if(active)focus(active,true,false);else drawSide();
 observer=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting&&e.intersectionRatio>=.72)focus(e.target.dataset.id)},{root:feed,threshold:.72});feed.querySelectorAll('.cut').forEach(el=>observer.observe(el));drawQueue();
}
function syncCard(p){const el=card(p.id);if(!el)return;const v=latest(p),b=el.querySelector('[data-act=like]');b.classList.toggle('liked',v.liked);b.textContent=v.liked?'♥':'♡';b.setAttribute('aria-pressed',String(v.liked));el.querySelector('.state').textContent=({Review:'Ready for review',Changes:'In revision',Approved:'Approved'})[v.status]||v.status}
function like(p,v,want){v.liked=want;save();syncCard(p);if(want)tell('Liked. Not approved.')}
function close(){dialog.close()}
dialog.addEventListener('close',()=>{dbod.replaceChildren()});
function modal(title){pause();dbod.innerHTML='<div class="row"><h2>'+clean(title)+'</h2><button type="button" class="close" aria-label="Close">✕</button></div><div class="modalcontent"></div>';dbod.querySelector('.close').onclick=close;if(!dialog.open)dialog.showModal();return dbod.querySelector('.modalcontent')}
function showNotes(id){const p=project(id);if(!p)return;notePanel(modal('Review notes'),p,true)}
function drawSide(){const p=project(active);if(p)notePanel(q('#notes'),p,false);else q('#notes').replaceChildren()}
function notePanel(root,p,inModal){
 const v=latest(p);
 root.innerHTML='<section class="panel"><div class="row spread"><span class="eyebrow">CURRENT CUT / V'+v.n+'</span><span class="status">'+clean(v.status)+'</span></div><h2>'+clean(p.title)+'</h2><p class="tiny">'+clean(v.note||'Your private review copy')+'</p><div class="comments">'+(v.notes.length?v.notes.map(n=>'<div class="comment"><small>YOU · '+fmt(n.t)+'</small><p>'+clean(n.text)+'</p></div>').join(''):'<p class="muted">No notes on this version yet.</p>')+(v.reply?'<div class="comment"><small>REVIEW DESK · DRAFT</small><p>'+clean(v.reply)+'</p></div>':'')+'</div><form><label for="'+(inModal?'mobile':'desktop')+'note">Leave a note</label><textarea id="'+(inModal?'mobile':'desktop')+'note" maxlength="1500" required placeholder="What should change at this moment?"></textarea><div class="row"><button class="solid" type="submit">Save note</button><span class="tiny">Timecode included</span></div></form></section><section class="panel"><h3>Decision</h3><p class="tiny">Likes are a signal. Approval applies to this cut only and never publishes it.</p><div class="row"><button data-do="approve" '+(v.status==='Approved'?'disabled':'')+'>Approve cut</button><button data-do="revise" '+(v.status==='Changes'?'disabled':'')+'>Request changes</button></div>'+(v.status==='Changes'?'<p class="tiny">Revision queued here, not sent. Add a replacement to return it to review.</p><div class="row"><button data-do="export">Export notes</button>'+(v.demo?'<button data-do="demo">Try demo revision</button>':'<button data-do="new">Add revised cut</button>')+'</div>':'')+'</section><button data-do="history">Version history · '+p.versions.length+'</button>';
 const act=(name,fn)=>{const b=root.querySelector('[data-do='+name+']');if(b)b.onclick=fn};
 const refresh=()=>{save();syncCard(p);drawSide();if(inModal)notePanel(root,p,true)};
 root.querySelector('form').onsubmit=e=>{e.preventDefault();const t=root.querySelector('textarea'),msg=t.value.trim();if(!msg)return;v.notes.push({text:msg,t:card(p.id)?.querySelector('video').currentTime||0});if(v.status==='Changes')v.reply=reply(v);refresh();tell('Note saved to V'+v.n)};
 function status(s){v.status=s;save();if(inModal)close();render(p.id);tell(s==='Approved'?'Cut approved. Nothing published.':'Revision added to your queue')}
 act('approve',()=>{if(v.status==='Changes')v.reply='';status('Approved')});
 act('revise',()=>{if(!v.notes.length){tell('Add a note before requesting changes.');root.querySelector('textarea').focus();return}v.reply=reply(v);status('Changes')});
 act('history',()=>history(p));act('new',()=>add(p.id));act('export',()=>{const u=URL.createObjectURL(new Blob([JSON.stringify(changePacket(p,v),null,2)],{type:'application/json'}));const d=document.createElement('a');d.href=u;d.download='rebel-review-v'+v.n+'-notes.json';d.click();setTimeout(()=>URL.revokeObjectURL(u),2500);tell('Revision notes exported')});
 act('demo',()=>{addVersion(p,{id:crypto.randomUUID(),demo:true,src:'media/4.mp4',poster:'media/4.jpg',note:'Sample revision · simulated editor return'});save();filter='All';if(dialog.open)close();render(p.id);tell('New sample version is in the feed')});
}
function reply(v){return 'Revision brief ready: '+v.notes.length+' timestamped '+(v.notes.length===1?'note':'notes')+'. Address each note, export the next cut, then add it as a new version. No editor has been notified.'}
function history(p){const root=modal('Version history');root.innerHTML='<p class="muted">'+clean(p.title)+' · Only the latest cut appears in your feed.</p><div class="versions"></div><div id="history-preview"></div>';const versions=root.querySelector('.versions');
 for(const v of [...p.versions].reverse()){const row=document.createElement('div');row.className='version';row.innerHTML='<div class="row spread"><span><strong>V'+v.n+'</strong> · '+clean(v.status)+(v===latest(p)?' · Current':'')+'</span><button>View V'+v.n+'</button></div><p class="tiny">'+v.notes.length+' '+(v.notes.length===1?'note':'notes')+(v.liked?' · Liked':'')+'</p>';row.querySelector('button').onclick=()=>{const out=root.querySelector('#history-preview');out.innerHTML='<video class="preview" controls playsinline></video><h3>Notes on V'+v.n+'</h3>'+v.notes.map(n=>'<div class="comment"><small>'+fmt(n.t)+'</small><p>'+clean(n.text)+'</p></div>').join('')+(v.reply?'<p class="tiny">'+clean(v.reply)+'</p>':'');connectVideo(out.querySelector('video'),v);out.scrollIntoView({block:'nearest'})};versions.append(row)}
}
function add(selected=''){const root=modal('Add a cut');root.innerHTML='<p class="muted">Start a new video or replace the current cut on an existing one.</p><form><label for="add-project">Video</label><select id="add-project"><option value="">New video</option>'+projects.map(p=>'<option value="'+clean(p.id)+'" '+(p.id===selected?'selected':'')+'>'+clean(p.title)+'</option>').join('')+'</select><div id="new-title"><label for="cut-name">Video title</label><input id="cut-name" maxlength="100" placeholder="e.g. Bacon Truffle Reel"></div><label for="movie">Video file</label><input type="file" accept="video/*,.mp4,.mov,.webm" id="movie" required><label for="edit-note">What changed? (optional)</label><textarea id="edit-note" maxlength="400"></textarea><p class="tiny">Files and notes stay in this browser. For iPhone playback, use an MP4 if available.</p><button class="solid" type="submit">Put in review</button><p id="form-error" role="alert"></p></form>';const sel=root.querySelector('select'),input=root.querySelector('#cut-name');function sync(){root.querySelector('#new-title').hidden=!!sel.value;input.required=!sel.value}sel.onchange=sync;sync();
 root.querySelector('form').onsubmit=async e=>{e.preventDefault();const f=root.querySelector('#movie').files[0],title=input.value.trim(),err=root.querySelector('#form-error');if(!f||(!sel.value&&!title)){err.textContent='Choose a video and give it a title.';return}const button=root.querySelector('[type=submit]');button.disabled=true;try{const cutId=crypto.randomUUID();await blob(cutId,f);let p=project(sel.value);if(!p){p={id:crypto.randomUUID(),title,versions:[]};projects.push(p)}addVersion(p,{id:cutId,note:root.querySelector('#edit-note').value.trim(),demo:false});save();filter='All';close();render(p.id);tell('Cut added to review')}catch{err.textContent='Could not save this clip. Try a smaller file or free browser storage.';button.disabled=false}};
}
dialog.addEventListener('click',e=>{if(e.target!==dialog)return;const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()});
function step(n){const id=ids[ids.indexOf(active)+n];if(id)focus(id,true)}
q('#add').onclick=()=>add();q('#up').onclick=()=>step(-1);q('#down').onclick=()=>step(1);
document.addEventListener('keydown',e=>{if(dialog.open||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();step(e.key==='ArrowDown'?1:-1)}});
render();
