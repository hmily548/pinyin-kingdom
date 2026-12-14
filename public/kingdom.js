// 拼音王国: the click app built from the school booklet. The child listens, looks at the characters and taps the pinyin;
// the recorded voice reads, nobody has to read the choices aloud. Every answer is logged (pinyin-log.js). No network,
// except on the web copy (window.HappySync set by its server), where the records are also sent home (pinyin-sync.js).
(function(){
 'use strict';
 var C=window.PinyinCore,Q=window.PinyinQuiz,L=window.PinyinLog,BOOK=window.PinyinBook,AUDIO=window.PinyinAudio||{},N=window.HappyNative||null;
 var KEY='happy-pinyin-v1',PACK_KEY='happy-pinyin-packs-v1',SIZE=10,GUARD=450;
 // Trial mode (the simulator, a demo copy): a grown-up is trying the app out. Every record and the progress are marked,
 // and marked data is refused wherever the child's records are put together (applyCarry, validPack).
 // HOME: only in the installed app, whose pages are files inside it: the full address of the family's door.
 var HOME=window.HappySync&&typeof window.HappySync.home==='string'?window.HappySync.home:'';
 var S0=window.PinyinSync,M=S0&&window.HappySync?S0.mode(localStorage,Date.now(),window.HappyTrial===true,HOME):{trial:window.HappyTrial===true,switched:false};
 var TRIAL=M.trial;
 // Trial and normal use never share storage, even in the same browser: the trial copy keeps everything under its own names.
 var store=TRIAL?{getItem:function(k){return localStorage.getItem('trial:'+k);},setItem:function(k,v){localStorage.setItem('trial:'+k,v);},removeItem:function(k){localStorage.removeItem('trial:'+k);}}:localStorage;
 var S=window.PinyinSync,SYNC=S&&window.HappySync&&typeof window.HappySync.url==='string'?{url:M.url||window.HappySync.url}:null,sentAt=0,sendErr='',held=null,SYNCED='happy-pinyin-synced-at',syncedAt=0;
 try{syncedAt=Number(localStorage.getItem(SYNCED))||0;}catch(e){}
 // Task packs: what came in after the app was built (new homework words, confirmed mistakes, leads, progress from the Mac).
 // Built-in ones ship in pinyin-pack.js; imported ones are kept in this browser. Each is applied once, by its key.
 function imported(){try{var a=JSON.parse(store.getItem(PACK_KEY));return Array.isArray(a)?a.filter(Q.validPack):[];}catch(e){return[];}}
 var PACKS=[],PACKQ=[],SOUND={},had={};
 (window.PinyinPacks||[]).filter(Q.validPack).concat(imported()).forEach(function(p){if(had[p.key])return;had[p.key]=1;PACKS.push(p);
  p.qs=Q.fromPack(p);PACKQ=PACKQ.concat(p.qs);if(p.audio&&typeof p.audio==='object')for(var w in p.audio)if(typeof p.audio[w]==='string')SOUND[w]=p.audio[w];});
 var BOOKQ=Q.build(BOOK),EAR=Q.listen(window.PinyinPairs,AUDIO),ALL=PACKQ.concat(BOOKQ,EAR,window.PinyinBank),byId={},NAMES={},k;
 ALL.forEach(function(q){byId[q.id]=q;});
 // The ten-day mistake plan (pinyin-plan.js): the road of "今天的路" while it runs, on the family's copies only (the trial
 // copy for other families has its own road). Its new words are not part of the kingdom (ALL), but every one is known by id.
 var PL=window.PinyinPlan,PE=PL&&Array.isArray(window.PinyinDrillWords)&&window.PinyinGuest!==true?PL.engine(window.PinyinDrillWords):null;
 var PRON=Array.isArray(window.PinyinPron)?window.PinyinPron:[];
 if(PE)PE.all.forEach(function(q){byId[q.id]=q;});
 function planNow(){if(!PE)return null;var p=PE.status(state,Date.now());return p.finished?null:p;}
 // The plan's day as a road for the map: a station per group, the tests and the day's end as legends, a chest at the fifth.
 function planRoad(p){
  var n=p.list.length,at=p.todayDone?n:p.at,st=p.todayDone?null:p.list[p.at];
  var kinds=p.list.map(function(s,i){return s.k==='t'||i===n-1?'boss':(i+1)%5===0?'chest':'gem';});
  return{plan:p,day:p.day-1,name:p.name,stations:n,at:at,done:!!p.todayDone,kinds:kinds,boss:Q.monster(p.boss),got:at,extra:0,quota:n,
   pct:n?Math.floor(1000*at/n)/10:100,hearts:st?st.n-(st.result?st.result.answered:0):0,inStation:0,station:st};
 }
 for(k in C.SKILLS)NAMES[k]=C.SKILLS[k];for(k in Q.SKILLS)NAMES[k]=Q.SKILLS[k];
 var EARS=[['nasal','前鼻音和后鼻音','金鱼 — 鲸鱼'],['zcs','平舌音和翘舌音','三角 — 山脚'],['tone','第二声和第四声','橘子 — 句子'],['ln','l 和 n','水牛 — 水流'],['fh','f 和 h','开发 — 开花']];
 var $=function(id){return document.getElementById(id);};
 function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;}
 var state;
 function read(){try{return C.load(store.getItem(KEY));}catch(e){return C.newState();}}
 function save(){try{store.setItem(KEY,JSON.stringify(state));}catch(e){}}
 state=read();if(TRIAL)state.trial=true;
 // Seeds (new homework words, leads, progress carried from the Mac) are stamped with today's date. A copy that has never
 // heard from home waits for its first answer before seeding: home's record says which seeds were already used, and a
 // seed stamped here first would send steady questions back to the start on every device.
 var seedLater=!!SYNC&&!syncedAt;
 function seedAll(){
  var now=Date.now(),ch=false;
  PACKS.forEach(function(p){if(p.carry&&C.applyCarry(state,{key:p.key+'#carry',state:p.carry}))ch=true;});
  if(C.applySeeds(state,window.PinyinSeeds,now))ch=true;
  PACKS.forEach(function(p){
   var seeds=(p.seeds||[]).filter(function(sd){return sd&&typeof sd.key==='string'&&Array.isArray(sd.ids);}).map(function(sd){return{key:p.key+'#'+sd.key,ids:sd.ids.filter(function(id){return byId[id];}),lead:!!sd.lead,first:!!sd.first};});
   if(p.qs.length)seeds.push({key:p.key+'#words',ids:p.qs.map(function(q){return q.id;}),lead:true,first:true});
   if(C.applySeeds(state,seeds,now))ch=true;});
  if(ch||TRIAL)save();
  return ch;
 }
 if(!seedLater)seedAll();
 function seedNow(){if(seedLater&&!run&&syncedAt>0){seedLater=false;if(seedAll()&&screen==='home')home();}}
 // Weekend two-day Pinyin Dictation Bootcamp (public/pinyin-weekend.js): runs automatically on 2026-11-28 / 2026-11-29.
 var WK=window.PinyinWeekend||null,wkEnabled=!!WK&&window.PinyinGuest!==true,wkDayOverride=0,wkBypass=false,wkTimerId=0,wkCtx=null,wkSpeakStop=0;
 function weekendDayNow(){return wkEnabled&&!wkBypass?(wkDayOverride||WK.activeDay(Date.now())):0;}
 var SCREENS=['home','ear','map','skill','parent','quiz','done','weekend'],screen='home';
 // Web copy: send what is waiting; with the progress attached the server answers with the merged progress of all devices.
 function post(text,cb){
  try{var x=new XMLHttpRequest();x.open('POST',SYNC.url);x.setRequestHeader('Content-Type','application/json');x.timeout=20000;
   x.onload=function(){var r=null;try{r=JSON.parse(x.responseText);}catch(e){}cb(x.status===200&&r&&r.ok?null:new Error('服务器回答 '+x.status),r);};
   x.onerror=x.ontimeout=function(){cb(new Error('没连上'));};x.send(text);}catch(e){cb(e);}
 }
 function sendHome(withState){
  if(!SYNC)return;
  S.flush(store,{post:post,device:S.device(store),state:withState?state:null,have:withState?PACKS.map(function(p){return p.key;}):null,
   done:function(r){sentAt=Date.now();sendErr='';clearWait();
    // The family's record, merged with every device's. In the middle of a group it waits until the group is over, so the
    // end of the group counts only what was done in it (a level passed elsewhere does not show up as passed here).
    if(r.state){syncedAt=sentAt;try{localStorage.setItem(SYNCED,String(syncedAt));}catch(e){}
     var hs=C.load(JSON.stringify(r.state));if(run)held=hs;else takeHome(hs);}
    if(!run&&!held)ensureDayKey();
    seedNow();
    // Task packs made at home (the desk's confirmed mistakes): kept here, and used from the next start of the page.
    // Not in the middle of a group; the page starts again by itself only while the child is on the first screen.
    if(S.keep(store,PACK_KEY,r.packs,Q.validPack,PACKS.map(function(p){return p.key;}))&&!run&&screen==='home')location.reload();
    if(screen==='parent')keepLine();},
   fail:function(e){sendErr=String(e&&e.message||e);unwait();if(screen==='parent'){keepLine();todayBox();}}});
 }
 function takeHome(hs){
  if(C.mergeState(state,hs)){save();if(screen==='home')home();}
  if(screen==='parent'){keepLine();todayBox();}
 }
 function release(){if(held){var h=held;held=null;if(C.mergeState(state,h))save();}if(!run)ensureDayKey();if(syncedAt>0)seedNow();}
 // On opening, the family's record comes first: a cover says so until it is here (or after a few seconds without a network,
 // when the copy on this device is used and the answers wait to be sent).
 var waitT=0,initSync=!!SYNC;
 function clearWait(){if(waitT){clearTimeout(waitT);waitT=0;}initSync=false;var w=$('syncing');if(w)w.hidden=true;}
 function unwait(){clearWait();if(!run&&!held)ensureDayKey();}
 function show(name){screen=name;SCREENS.forEach(function(s){$(s).hidden=s!==name;});window.scrollTo(0,0);}

 // sound: recorded clips for words, two tiny synthesised tones for right and wrong
 var player=null,actx=null,gen=0,woke=false;
 var urls={};
 function sound(text){
  if(AUDIO[text])return'pinyin-audio/'+AUDIO[text];
  if(!SOUND[text])return'';
  if(!urls[text])try{var bin=atob(SOUND[text]),buf=new Uint8Array(bin.length);for(var i=0;i<bin.length;i++)buf[i]=bin.charCodeAt(i);urls[text]=URL.createObjectURL(new Blob([buf],{type:'audio/mpeg'}));}catch(e){return'';}
  return urls[text];
 }
 function speak(text,onDone){
  var src=sound(text);if(!src){if(onDone)onDone();return;}
  try{
   player=player||new Audio();var g=++gen;player.pause();player.muted=false;
   player.onended=function(){if(gen===g&&onDone)setTimeout(onDone,350);};
   player.onerror=function(){if(gen===g&&onDone)setTimeout(onDone,600);};
   player.src=src;var p=player.play();
   if(p&&p.catch)p.catch(function(){if(gen===g&&onDone)setTimeout(onDone,600);});
  }catch(e){if(onDone)setTimeout(onDone,600);}
 }
 function wake(){
  if(woke)return;
  try{if(!actx&&(window.AudioContext||window.webkitAudioContext))actx=new(window.AudioContext||window.webkitAudioContext)();if(actx&&actx.state==='suspended'&&actx.resume)actx.resume();}catch(e){}
  try{var any='';for(var w in AUDIO){any='pinyin-audio/'+AUDIO[w];break;}if(!any)return;
   player=player||new Audio();var g=++gen;player.muted=true;player.src=any;var p=player.play();
   if(p&&p.then)p.then(function(){woke=true;if(gen===g){player.pause();player.muted=false;}},function(){});
   else woke=true;
   if(!cheerer&&window.Audio){cheerer=new Audio();cheerer.muted=true;cheerer.src=any;var cp=cheerer.play();
    if(cp&&cp.then)cp.then(function(){cheerer.pause();cheerer.muted=false;},function(){});else cheerer.muted=false;}
  }catch(e){}
 }
 function beep(freqs,type){
  try{
   actx=actx||new(window.AudioContext||window.webkitAudioContext)();var t=actx.currentTime;
   freqs.forEach(function(f,i){var o=actx.createOscillator(),g=actx.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(.0001,t+i*.11);
    g.gain.exponentialRampToValueAtTime(.18,t+i*.11+.02);g.gain.exponentialRampToValueAtTime(.0001,t+i*.11+.16);o.connect(g);g.connect(actx.destination);o.start(t+i*.11);o.stop(t+i*.11+.18);});
  }catch(e){}
 }

 function stat(bank){
  var s={items:bank.length,seen:0,right:0,wrong:0,steady:0,open:0};
  bank.forEach(function(q){var it=state.items[q.id];if(it){s.seen++;s.right+=it.right;s.wrong+=it.wrong;if(it.box>=2)s.steady++;if(it.box===0)s.open++;}});
  return s;
 }
 function dayKey(t){var d=new Date(t-4*3600000);return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();}
 function streak(){
  var days={};state.sessions.forEach(function(s){days[dayKey(s.t)]=1;});
  var n=0,t=Date.now();if(!days[dayKey(t)])t-=86400000;
  while(days[dayKey(t)]){n++;t-=86400000;}
  return n;
 }
 function todayCount(){var d=dayKey(Date.now());return state.sessions.filter(function(s){return dayKey(s.t)===d;}).length;}

 // What a group is made of, in words.
 function plan(ids){
  var fresh=0,w=0,old=0;ids.forEach(function(id){var it=state.items[id];if(!it||(it.right<1&&it.wrong<1))fresh++;else if(it.right<1)w++;else old++;});
  var a=[];if(fresh)a.push('新题 '+fresh+' 道');if(w)a.push('回锅 '+w+' 道');if(old)a.push('老错题 '+old+' 道');
  return a.join(' + ');
 }
 // The sprint's own counts: a rest is offered every REST groups of a day; a group with every first try right is a shiny one.
 var REST=3,CHEER=window.PinyinCheer||{},cheerer=null;
 function shinies(){return state.sessions.filter(function(x){return x.total>=SIZE&&x.firstTry===x.total;}).length;}
 function ymd(t){var d=new Date(t-4*3600000);return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2);}
 // about how many were caught today: in the sprint nearly every first-try right answer is a newly learned question
 function todayCaught(){var d=dayKey(Date.now()),n=0;state.sessions.forEach(function(x){if(dayKey(x.t)===d)n+=x.firstTry;});return Math.floor(n/Q.PER);}
 function cheer(key){var c=CHEER[key];if(!c)return;try{cheerer=cheerer||new Audio();cheerer.src='pinyin-audio/'+c.file;var p=cheerer.play();if(p&&p.catch)p.catch(function(){});}catch(e){}}
 function sil(m,cls){var f=face(m,cls);f.className+=' sil';return f;}
function home(from){
  var wDay=weekendDayNow();if(wDay)return weekendHome(wDay,from);
  renderWkHomeBar(0);
  var PN=planNow();if(PN)return planHome(PN,from);
  var K=Q.kingdom(ALL,state),R=roadNow(K),n=todayCount();
  $('rd-kicker').textContent='DAY '+(R.day+1)+' OF '+Q.ROAD.days;$('rd-name').textContent='第 '+(R.day+1)+' 天 · '+R.name;
  $('rd-pct').textContent=(R.pct>=100?'100':R.pct.toFixed(1))+'%';$('rd-gems').textContent=R.got+' 颗宝石';$('rd-fill').style.width=Math.max(R.pct,R.got?1.5:0)+'%';
  drawMap(R,typeof from==='number'?from:R.at);
  var nx=R.done?'':Q.stop(R,R.at),toChest=0;for(var i=R.at;i<R.stations&&Q.stop(R,i)!=='chest';i++)toChest++;
  $('hero-title').textContent=R.done?(K.learned>=K.total?'拼音王国全部通关！':'今天通关啦 · 再多走一站'):nx==='boss'?'挑战神兽！':nx==='chest'?'走下一步 · 开宝箱':'走下一步';
  $('daily-line').textContent=R.done?(K.learned>=K.total?'':'多走的都算明天的。'):'这一站还剩 '+R.hearts+' 颗心'+(nx==='gem'&&i<R.stations-1?' · 再走 '+(toChest+1)+' 站开宝箱':'')+(nx!=='boss'?' · 离神兽还有 '+(R.stations-R.at)+' 站':'');
  $('trial-line').hidden=!TRIAL;$('trial-back').hidden=!M.switched;
  $('rest-line').hidden=!(n&&n%REST===0);$('rest-line').textContent='营地到了：今天已经走了 '+n+' 组，喝口水、看看远处，休息十分钟再上路。';
  $('ear-line').textContent=EAR.length?'听一听，是哪个词':'读音还在准备';
  $('map-line').textContent='14 课 · '+BOOKQ.length+' 题';
  var weak=skillOrder()[0];$('skill-line').textContent=weak?'最该练：'+NAMES[weak.k]:'一次只练一种';
  show('home');
 }
 function planHome(PN,from){
  var R=planRoad(PN),st=R.station,n=todayCount(),draftDone=0;
  if(st&&st.k==='t'&&PL&&PE){
   var dr=PL.readDraft(store),left0=st.n-(st.result?st.result.answered:0);
   if(dr&&!PE.matchDraft(dr,PN,st,left0))PL.clearDraft(store);
   else if(dr&&dr.idx>0)draftDone=dr.idx;
  }
  var doneCnt=(st&&st.result&&st.result.answered?st.result.answered:0)+draftDone,leftCnt=st?Math.max(0,st.n-doneCnt):0;
  $('rd-kicker').textContent='DAY '+PN.day+' OF '+PL.DAYS.length;$('rd-name').textContent='第 '+PN.day+' 天 · '+PN.name;
  $('rd-pct').textContent=(R.pct>=100?'100':R.pct.toFixed(1))+'%';$('rd-gems').textContent=R.at+' / '+R.stations+' 站';$('rd-fill').style.width=Math.max(R.pct,R.at?1.5:0)+'%';
  drawMap(R,typeof from==='number'?from:R.at);
  $('hero-title').textContent=R.done?'今天的路走完啦 · 想多练再走一站':st.k==='t'?'挑战：'+st.name:st.k==='o'?'走下一站 · 老错题':'走下一步';
  $('daily-line').textContent=R.done?'明天是第 '+(PN.day+1)+' 天。多走的不算计划，算王国的。'
   :st.k==='t'?(doneCnt?'还剩 '+leftCnt+' 道，':st.n+' 道新题，')+'第一次就答对 '+st.result.need+' 道就过关'+(st.a?'（再挑战）':'')
   :'这一站 10 道题 · 今天还有 '+(R.stations-R.at)+' 站';
  $('trial-line').hidden=!TRIAL;$('trial-back').hidden=!M.switched;
  $('rest-line').hidden=!(n&&n%REST===0);$('rest-line').textContent='营地到了：今天已经走了 '+n+' 组，喝口水、看看远处，休息十分钟再上路。';
  $('ear-line').textContent=EAR.length?'听一听，是哪个词':'读音还在准备';
  $('map-line').textContent='14 课 · '+BOOKQ.length+' 题';
  var weak=skillOrder()[0];$('skill-line').textContent=weak?'最该练：'+NAMES[weak.k]:'一次只练一种';
  show('home');
 }
 // Today's road (PinyinQuiz.road). The day's start, how many questions were learned when this copy first opened today, is
 // kept here per day; it is not fixed while the first answer from home is still awaited (the record may grow by it).
 var DAYKEY='happy-pinyin-day-v1';
 function ensureDayKey(){
  var K=Q.kingdom(ALL,state),d=ymd(Date.now()),o=null;
  try{o=JSON.parse(store.getItem(DAYKEY));}catch(e){}
  if(!(o&&o.day===d&&typeof o.start==='number'&&isFinite(o.start)&&o.start>=0&&o.start<=K.learned)){
   try{store.setItem(DAYKEY,JSON.stringify({day:d,start:K.learned}));}catch(e){}
  }
 }
 function roadNow(K){
  var d=ymd(Date.now()),o=null,start=K.learned;try{o=JSON.parse(store.getItem(DAYKEY));}catch(e){}
  if(o&&o.day===d&&typeof o.start==='number'&&isFinite(o.start)&&o.start>=0&&o.start<=K.learned)start=o.start;
  else if(!waitT&&!initSync)try{store.setItem(DAYKEY,JSON.stringify({day:d,start:start}));}catch(e){}
  return Q.road(K.total,K.learned,start,d);
 }
 // The map: the road winds from near (below) to far (above), a stone at every station with a crystal, a chest or, at
 // the end, the day's legend as a shadow. Pikachu stands on the station being played and hops there from `from`.
 function drawMap(R,from){
  var N=Math.max(R.stations,1),W=1280,H=640,pts=[],i,o='';
  function P(t){var y=560-400*t,A=470-250*t;return{x:640+A*Math.sin(t*3*Math.PI+0.35)-40*(1-t),y:y,s:1.28-0.72*t};}
  for(i=0;i<N;i++)pts.push(P(N>1?i/(N-1):0.5));
  function f(n){return n.toFixed(1);}
  function stone(p,on){var rx=44*p.s,ry=15*p.s,d=13*p.s;
   return'<ellipse cx="'+f(p.x)+'" cy="'+f(p.y+d+6*p.s)+'" rx="'+f(rx*1.05)+'" ry="'+f(ry*.9)+'" fill="rgba(0,0,0,.45)"/>'
    +'<path d="M'+f(p.x-rx)+' '+f(p.y)+' v'+f(d)+' a'+f(rx)+' '+f(ry)+' 0 0 0 '+f(2*rx)+' 0 v'+f(-d)+' z" fill="url(#'+(on?'stSideOn':'stSide')+')"/>'
    +'<ellipse cx="'+f(p.x)+'" cy="'+f(p.y)+'" rx="'+f(rx)+'" ry="'+f(ry)+'" fill="url(#'+(on?'stTopOn':'stTop')+')" stroke="'+(on?'#FFF1C4':'rgba(243,214,140,.35)')+'" stroke-width="'+f(1.5*p.s)+'"/>';}
  function gem(p,on){var w=17*p.s,h=30*p.s,cy=p.y-26*p.s,x=p.x,a=on?'gA':'gC',b=on?'gB':'gD';
   function pt(){var r=[];for(var k=0;k<arguments.length;k++)r.push(f(arguments[k][0])+','+f(arguments[k][1]));return r.join(' ');}
   var top=[x,cy-h/2],l=[x-w,cy-h*.12],r=[x+w,cy-h*.12],bot=[x,cy+h/2],m=[x,cy-h*.05];
   return(on?'<circle cx="'+f(x)+'" cy="'+f(cy)+'" r="'+f(34*p.s)+'" fill="url(#glow)"/>':'')
    +'<polygon points="'+pt(top,l,m)+'" fill="url(#'+a+')"/><polygon points="'+pt(top,r,m)+'" fill="url(#'+b+')"/><polygon points="'+pt(l,bot,m)+'" fill="url(#'+b+')"/><polygon points="'+pt(r,bot,m)+'" fill="url(#'+a+')" opacity=".78"/>'
    +'<polygon points="'+pt(top,r,bot,l)+'" fill="none" stroke="'+(on?'#FFF7D6':'rgba(243,214,140,.5)')+'" stroke-width="'+f(1.2*p.s)+'" stroke-linejoin="round"/>'
    +(on?'<path d="M'+f(x-w*.45)+' '+f(cy-h*.2)+' l'+f(w*.3)+' '+f(-h*.2)+'" stroke="#fff" stroke-width="'+f(2*p.s)+'" stroke-linecap="round" opacity=".9"/>':'');}
  function chest(p,on){var s=p.s,w=30*s,h=22*s,by=p.y-4*s,x=p.x;
   return(on?'<circle cx="'+f(x)+'" cy="'+f(by-h)+'" r="'+f(46*s)+'" fill="url(#glow)"/>':'')
    +'<rect x="'+f(x-w)+'" y="'+f(by-h)+'" width="'+f(2*w)+'" height="'+f(h)+'" rx="'+f(3*s)+'" fill="url(#chF)" stroke="#3A2206" stroke-width="'+f(1.5*s)+'"/>'
    +'<path d="M'+f(x-w)+' '+f(by-h)+' q0 '+f(-h*.95)+' '+f(w)+' '+f(-h*.95)+' q'+f(w)+' 0 '+f(w)+' '+f(h*.95)+' z" fill="url(#chL)" stroke="#3A2206" stroke-width="'+f(1.5*s)+'"/>'
    +'<rect x="'+f(x-w)+'" y="'+f(by-h-2*s)+'" width="'+f(2*w)+'" height="'+f(5*s)+'" fill="#F3D68C" stroke="#3A2206" stroke-width="'+f(s)+'"/>'
    +'<rect x="'+f(x-6*s)+'" y="'+f(by-h-6*s)+'" width="'+f(12*s)+'" height="'+f(14*s)+'" rx="'+f(2*s)+'" fill="#FFF1C4" stroke="#3A2206" stroke-width="'+f(1.2*s)+'"/><circle cx="'+f(x)+'" cy="'+f(by-h+s)+'" r="'+f(2.2*s)+'" fill="#3A2206"/>';}
  o+='<defs><linearGradient id="gA" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF7D6"/><stop offset=".5" stop-color="#F3D68C"/><stop offset="1" stop-color="#B8862E"/></linearGradient>'
   +'<linearGradient id="gB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F3D68C"/><stop offset="1" stop-color="#8A5F17"/></linearGradient>'
   +'<linearGradient id="gC" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5C6B94"/><stop offset="1" stop-color="#1B2238"/></linearGradient>'
   +'<linearGradient id="gD" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3A4566"/><stop offset="1" stop-color="#10152A"/></linearGradient>'
   +'<linearGradient id="stTop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6E7896"/><stop offset="1" stop-color="#3C4562"/></linearGradient>'
   +'<linearGradient id="stSide" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2A3150"/><stop offset="1" stop-color="#0E1224"/></linearGradient>'
   +'<linearGradient id="stTopOn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF1C4"/><stop offset="1" stop-color="#C99A3F"/></linearGradient>'
   +'<linearGradient id="stSideOn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9C6F22"/><stop offset="1" stop-color="#4A3208"/></linearGradient>'
   +'<linearGradient id="chF" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C4883A"/><stop offset="1" stop-color="#6B3F12"/></linearGradient>'
   +'<linearGradient id="chL" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E7B25C"/><stop offset="1" stop-color="#9A5F1E"/></linearGradient>'
   +'<radialGradient id="glow"><stop offset="0" stop-color="rgba(255,225,150,.75)"/><stop offset="1" stop-color="rgba(255,225,150,0)"/></radialGradient></defs>';
  for(i=0;i<N-1;i++)for(var k=1;k<=3;k++){var u=k/4,a=pts[i],b=pts[i+1],s=a.s+(b.s-a.s)*u;
   o+='<ellipse cx="'+f(a.x+(b.x-a.x)*u)+'" cy="'+f(a.y+(b.y-a.y)*u+4*s)+'" rx="'+f(7*s)+'" ry="'+f(3*s)+'" fill="'+(i<R.at?'#F3D68C':'rgba(243,214,140,.3)')+'"/>';}
  for(i=N-1;i>=0;i--){var p=pts[i],on=i<R.at,kind=Q.stop(R,i);   // far ones first, so near ones lie over them
   o+=stone(p,on||i===R.at);
   if(kind==='boss'){var bm=R.boss&&Q.pokemon(R.boss);if(bm)o+='<image href="'+bm.image+'" x="'+f(p.x-90)+'" y="'+f(Math.max(0,p.y-172))+'" width="180" height="180" class="'+(R.done?'rd-boss won':'rd-boss')+'"/>';}
   else if(i!==R.at)o+=kind==='chest'?chest(p,on):gem(p,on);}
  var at=pts[Math.min(R.at,N-1)],fr=pts[Math.max(0,Math.min(from,N-1))],pk=Q.pokemon(Q.MONSTERS[4]),sz=124*at.s;
  if(!(R.done&&N>0))o+='<circle cx="'+f(at.x)+'" cy="'+f(at.y)+'" r="'+f(52*at.s)+'" fill="url(#glow)"/>';
  o+='<g id="rd-pika"><image href="'+pk.image+'" x="'+f(at.x-sz/2+(R.done?70:0))+'" y="'+f(at.y-sz*.95)+'" width="'+f(sz)+'" height="'+f(sz)+'"/>'
   +'<path class="rd-arrow" d="M'+f(at.x-10+(R.done?70:0))+' '+f(at.y-sz*1.12)+' h20 l-10 15 z" fill="#FFF1C4"/></g>';
  var box=$('rd-map');box.innerHTML='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="今天的路：'+R.stations+' 站，已经走了 '+R.at+' 站">'+o+'</svg>';
  // the hop: placed where it came from (through the style object: the web copy forbids style attributes), then let go
  var g=document.getElementById('rd-pika');
  if(g&&fr!==at){g.style.transition='none';g.style.transform='translate('+f(fr.x-at.x)+'px,'+f(fr.y-at.y)+'px)';
   setTimeout(function(){g.style.transition='';g.style.transform='translate(0px,0px)';beep([660,990],'sine');},80);}
 }
 // The kingdom: N levels, ten learned questions pass one (PinyinQuiz.kingdom); a pokemon hatches every five levels.
 // Its picture, or its emoji when this copy has no pictures (they are family-only files, see tools/pokemon-assets.mjs).
 function face(m,cls){
  var p=Q.pokemon(m),s=el('span',cls,m.icon);if(!p)return s;
  var img=el('img',cls);img.alt=m.name;img.onerror=function(){if(img.parentNode)img.parentNode.replaceChild(s,img);};img.src=p.image;return img;
 }
 function todayStars(){var d=dayKey(Date.now()),n=0;state.sessions.forEach(function(s){if(dayKey(s.t)===d)n+=Q.stars(s);});return n;}
 function zoo(box,K,all){
  box.textContent='';
  Q.MONSTERS.slice(0,Math.ceil(K.levels/Q.EVERY)).forEach(function(m,i){
   var got=i<K.monsters.length;if(!all&&!got&&i>K.monsters.length)return;   // home: the ones hatched and the next egg
   var e=el('span','m'+(got?'':all?' locked':' next'));
   if(all){e.appendChild(got?face(m,'pk'):el('i',null,'❔'));e.appendChild(el('span',null,got?m.name:'第 '+(i+1)*Q.EVERY+' 关'));if(got){e.className+=' play';e.onclick=function(){zooPlay(m);};}}
   else if(got)e.appendChild(face(m,'pk'));else e.textContent='🥚';
   e.title=got?m.name+'：'+m.says:'过了第 '+(i+1)*Q.EVERY+' 关收服';box.appendChild(e);});
 }
 // The egg cracks, then the pokemon's clip plays where it stood, with its sound (Happy's name) when the browser allows it,
 // else muted with a hint: a tap plays it again with the sound. Until the clip is ready (or when this copy has none) the
 // picture shows, or the emoji, and the chime plays instead of the clip's sound.
 function hatch(m){
  var mon=$('egg-mon'),v=$('egg-video'),p=Q.pokemon(m),again=$('egg-again');
  mon.textContent='';mon.appendChild(face(m,'pk'));v.hidden=true;again.hidden=true;v.poster=p.image;
  function hint(t){again.textContent=t;again.hidden=false;}
  function start(){again.hidden=true;Q.playClip(v).then(function(r){if(r==='muted')hint('点一下听声音');else if(r==='blocked')hint('点一下再看一遍');});}
  v.onplaying=function(){v.hidden=false;mon.style.visibility='hidden';};
  v.onended=function(){hint(v.muted?'点一下听声音':'点一下再看一遍');};
  v.onerror=function(){v.hidden=true;mon.style.visibility='';};
  $('egg-stage').onclick=function(){if(v.error||!v.src)return;v.currentTime=0;start();};   // a tap: the browser allows the sound now
  v.src=p.video;
  setTimeout(function(){if(v.error)beep([660,880,1100,1320],'sine');else start();},1900);   // after the shell has cracked
 }
 // The parent's collection: a tap on a hatched pokemon plays its clip with the sound, in one shared player (nothing is fetched before).
 function zooPlay(m){
  var box=$('zoo-view'),v=$('zoo-video'),p=Q.pokemon(m);
  $('zoo-name').textContent=m.name+'：「'+m.says+'」';box.hidden=false;v.poster=p.image;
  v.onclick=function(){v.currentTime=0;Q.playClip(v);};
  if(v.getAttribute('src')!==p.video)v.src=p.video;else v.currentTime=0;
  Q.playClip(v);
 }
 function card(cls,title,big,sub,s){
  var b=el('button','card'+(cls?' '+cls:''));b.appendChild(el('b',null,title));if(big)b.appendChild(el('span','big',big));
  b.appendChild(el('span','sub',sub));var m=el('span','meter'),i=el('i');i.style.width=(s.items?Math.round(100*s.steady/s.items):0)+'%';m.appendChild(i);b.appendChild(m);
  return b;
 }
 function line(s){return'做过 '+s.seen+' / '+s.items+(s.open?'，待练 '+s.open:'')+(s.seen?'，对 '+s.right+' 错 '+s.wrong:'');}
 function earHome(){
  var box=$('ear-list');box.textContent='';
  EARS.forEach(function(e){
   var bank=EAR.filter(function(q){return q.skill===e[0];});if(!bank.length)return;
   var s=stat(bank),b=card(Q.WEAK.indexOf(e[0])>=0&&s.steady<s.items?'weak':'',e[1],e[2],line(s),s);
   b.addEventListener('click',function(){begin({mode:'ear',skill:e[0],bank:bank});});box.appendChild(b);});
  if(!box.children.length)box.appendChild(el('p','lead','读音还没准备好。'));
  show('ear');
 }
 function mapHome(){
  var box=$('lessons');box.textContent='';
  BOOK.lessons.forEach(function(m){
   var bank=BOOKQ.filter(function(q){return q.lesson===m.n;}),s=stat(bank),b=card('', '第 '+m.n+' 课',m.sub,line(s),s);
   var got=s.items?s.steady/s.items:0;if(s.seen)b.appendChild(el('span','st',got>=.9?'⭐⭐⭐':got>=.5?'⭐⭐':'⭐'));
   b.addEventListener('click',function(){begin({mode:'map',lesson:m.n,bank:bank});});box.appendChild(b);});
  show('map');
 }
 function skillOrder(){
  var m={};ALL.forEach(function(q){(m[q.skill]=m[q.skill]||[]).push(q);});
  return Object.keys(m).map(function(key){return{k:key,bank:m[key],s:stat(m[key]),w:Q.WEAK.indexOf(key)};})
   .sort(function(a,b){return(a.w<0?9:a.w)-(b.w<0?9:b.w)||b.s.wrong-a.s.wrong||b.bank.length-a.bank.length;});
 }
 function skillHome(){
  var box=$('skills');box.textContent='';
  skillOrder().forEach(function(x){
   var b=card(x.w>=0&&x.s.steady<x.s.items?'weak':'',NAMES[x.k]||x.k,'',line(x.s),x.s);
   b.addEventListener('click',function(){begin({mode:'skill',skill:x.k,bank:x.bank});});box.appendChild(b);});
  show('skill');
 }
 function keepLine(){
  var n=L.read(store).length,isIOS=/iPhone|iPad|iPod/.test(navigator.userAgent),parts=[];
  if(N){
   parts.push(isIOS?'每一次作答都存在这台设备里，不会自动删除。位置：「文件」App → 拼音王国。这个页面里现有 '+n+' 条。'
    :'每一次作答都存在这台平板上，不会自动删除。位置：文件管理 → 文档（Documents）→ HappyPinyin。这个页面里现有 '+n+' 条。升级时直接覆盖安装，不要先卸载。');
   if(N.info)try{var inf=JSON.parse(N.info());parts.push((isIOS?'设备留底文件里共 ':'平板上的留底文件里共 ')+inf.lines+' 条'+(isIOS?'。':'；文档文件夹里的副本：'+(inf.publicOk?'正常':'还没写成'+(inf.error?'（'+inf.error+'）':'')+'。')));}catch(e){}
  }
  if(SYNC){
   var w=S.pending(store);
   parts.push('每一次作答（题目、选了什么、用了多久、听了几遍）都会自动传回家里的电脑，这台设备上也留一份（现有 '+n+' 条）。'
    +(w?'还有 '+w+' 条没传上去'+(sendErr?'（'+sendErr+'）':'')+'，连上网后会自动补传。':'已经全部传回去了。'));
  }else if(!N){
   parts.push('每一次作答（题目、选了什么、用了多久、听了几遍）都存在这台设备里，现有 '+n+' 条。点下面的按钮存成一个文件。');
  }
  var msg=parts.join(' ');
  if(TRIAL)msg='【试用模式】这里的作答每条都带「试用」标记，不算 Happy 的记录，也并不进他的档案。'+msg;
  $('keep-line').textContent=msg;
 }
 function when(t){var d=new Date(t),hm=('0'+d.getHours()).slice(-2)+':'+('0'+d.getMinutes()).slice(-2);
  return dayKey(t)===dayKey(Date.now())?'今天 '+hm:(d.getMonth()+1)+'月'+d.getDate()+'日 '+hm;}
 function wrongLine(q){
  var w=q.word||(q.say&&q.say!==q.ch&&q.say.length<=6?q.say:'');
  var head=q.type==='listen'?q.say:q.ch?(w?q.ch+'（'+w+'）':q.ch):'';
  return head+'　'+q.options[q.answer]+'　'+(NAMES[q.skill]||'');
 }
 // What Happy did today, on every device whose answers have reached home (the parent may be looking from far away).
 function todayBox(){
  var d=dayKey(Date.now()),today=state.sessions.filter(function(s){return dayKey(s.t)===d;});
  $('sync-line').textContent=!SYNC?'这一份没有连家里的电脑，下面只有这台设备上的记录。'
   :(syncedAt?'上次和家里的记录对上：'+when(syncedAt)+'。Happy 在别的设备上做的题，对上以后才会出现在这里。':'还没和家里的记录对上过。')
    +(sendErr?'刚才那次没连上（'+sendErr+'），联网后会自动再试。':'');
  var total=0,first=0,stars=0,wrong={};
  today.forEach(function(s){total+=s.total;first+=s.firstTry;stars+=Q.stars(s);s.wrong.forEach(function(id){wrong[id]=1;});});
  var K=Q.kingdom(ALL,state),PN=planNow();
  $('today-line').textContent=(today.length?'今天练了 '+today.length+' 组、'+total+' 题，一次做对 '+first+' 题。':'今天还没有练。')
   +(PN?'十天错题计划第 '+PN.day+' 天（'+PN.name+'）：今天走了 '+PN.at+' / '+PN.list.length+' 站。'
    :'整本书已经学会 '+K.learned+' / '+K.total+' 题（'+K.pct1.toFixed(1)+'%）。');
  var ul=$('today-list');ul.textContent='';
  today.slice().reverse().forEach(function(s){ul.appendChild(el('li',null,when(s.t).replace('今天 ','')+'　'+s.total+' 题，一次做对 '+s.firstTry+' 题'+(Q.stars(s)?'　'+new Array(Q.stars(s)+1).join('⭐'):'　（没做完）')));});
  var wl=$('today-wrong');wl.textContent='';
  Object.keys(wrong).forEach(function(id){var q=byId[id];if(q)wl.appendChild(el('li',null,wrongLine(q)));});
  $('today-wrong-title').hidden=!wl.children.length;
 }
 function parentHome(){
  keepLine();todayBox();planBox();wkParentSummary();
  var sw=$('mode-switch');sw.hidden=!SYNC||window.PinyinGuest===true||(TRIAL&&!M.switched);   // the trial copy for other families has no such switch
  $('mode-line').textContent=TRIAL?'现在是【试用模式】：这里答的题不算 Happy 的记录。两小时后会自动回到学习模式。':'现在是【Happy 学习模式】：每一次作答都记进他的记录。大人想自己点着试，先切到试用模式。';
  $('mode-btn').textContent=TRIAL?'切回 Happy 学习模式':'切到试用模式（大人试，不算记录）';
  $('export').textContent=N?'把练习记录发出去（微信、网盘都可以）':'把练习记录存成文件';
  var pl=$('packs');pl.textContent='';
  PACKS.forEach(function(p){pl.appendChild(el('li',null,p.key+(p.note?'：'+p.note:'')+(p.qs.length?'（新题 '+p.qs.length+' 道）':'')));});
  if(!PACKS.length)pl.appendChild(el('li',null,'还没有任务包。'));
  var K=Q.kingdom(ALL,state);
  $('reward-rule').textContent='王国一共 '+K.total+' 道题（不算任务包和十天计划里的新词），每 '+Q.PER+' 道算一关，共 '+K.levels+' 关。一道题第一遍就答对过一次，算学会；答错后再选对、换题再试，都不算。已经学会 '+K.learned+' 道，过了 '+K.passed+' 关（'+K.pct+'%）。'
   +'每做完一整组（'+SIZE+' 题）给星：第一遍答对九成以上 3 颗，七成以上 2 颗，其余 1 颗；没做完的组不给星。每过一关收服一只宝可梦（共 '+Q.MONSTERS.length+' 只，每 '+Q.BIG+' 关是一只有名的），收服时播放它的动画，现在有 '+K.monsters.length+' 只；点一下收服的宝可梦，可以再看它的动画（有声音）。日常排题每组 '+SIZE+' 题：同一种拼音最多 3 题，错题隔几分钟或半小时再回来，新题与稳固题交叉搭配。';
  $('zoo-view').hidden=true;$('zoo-video').pause();
  zoo($('zoo-all'),K,true);
  var body=$('mastery').tBodies[0];body.textContent='';
  skillOrder().forEach(function(x){if(!x.s.seen)return;var tr=el('tr');[NAMES[x.k]||x.k,x.s.seen+' / '+x.s.items,String(x.s.right),String(x.s.wrong),String(x.s.steady)].forEach(function(t){tr.appendChild(el('td',null,t));});body.appendChild(tr);});
  var h=$('history');h.textContent='';
  state.sessions.slice(-12).reverse().forEach(function(s){var d=new Date(s.t);h.appendChild(el('li',null,(d.getMonth()+1)+'月'+d.getDate()+'日 '+('0'+d.getHours()).slice(-2)+':'+('0'+d.getMinutes()).slice(-2)+'　'+s.total+' 题，一次做对 '+s.firstTry+' 题'+(Q.stars(s)?'　'+new Array(Q.stars(s)+1).join('⭐'):'')));});
  if(!state.sessions.length)h.appendChild(el('li',null,'还没有练过。'));
  show('parent');
 }
 function doExport(){
  var text=L.exportText(store,state,Date.now());
  if(N&&N.share){try{N.share(text);$('export-note').textContent='已经存到 文档/HappyPinyin，并打开了发送窗口。';}catch(e){$('export-note').textContent='没发出去：'+e;}return;}
  try{var a=el('a'),d=new Date();a.href=URL.createObjectURL(new Blob([text],{type:'application/json'}));
   a.download='happy-pinyin-'+d.getFullYear()+('0'+(d.getMonth()+1)).slice(-2)+('0'+d.getDate()).slice(-2)+'.json';document.body.appendChild(a);a.click();document.body.removeChild(a);
   $('export-note').textContent='已经存成文件，在「下载」里。';}catch(e){$('export-note').textContent='没存成：'+e;}
 }

 var combo=0,road0=null,oldOnes={};
 // The battle strip of a sprint group: the next pokemon as a shadow, its strength the questions still to learn for the
 // level. A first-try right answer on a question not yet learned takes a notch off; at none it is caught on the spot.
function battle(hit){
  var on=!!ctx&&ctx.mode==='daily'&&!ctx.plan,K=Q.kingdom(ALL,state),b=$('battle');b.hidden=!on;$('q-gems').hidden=!on;$('q-today').hidden=!on;
  if(!on)return null;
  var R=roadNow(K),size=R.done?0:R.hearts+R.inStation,hs=$('hearts'),i;hs.textContent='';
  var g=$('q-gems');g.textContent='◆ '+R.got;if(hit==='hit'&&R.got+R.extra>lastGot){g.className='q-gems';void g.offsetWidth;g.className='q-gems gain';}lastGot=R.got+R.extra;
  var boss=!R.done&&Q.stop(R,R.at)==='boss',w=$('wild');w.textContent='';w.hidden=!boss;if(boss&&R.boss)w.appendChild(sil(R.boss,'pk'));
  for(i=0;i<size;i++){var broken=i<R.inStation,sp=el('span','heart'+(broken?' off':'')+(hit==='hit'&&i===R.inStation-1?' crack':''));hs.appendChild(sp);}
  $('hp-line').textContent=R.done?'今天已经通关，多走的算明天的':(boss?'神兽':'这一站')+'还剩 '+R.hearts+' 颗心';
  b.className='hearts'+(hit==='miss'?' miss':'');
  return R;
 }
 var lastGot=0;
function stationToast(text){
  var t=$('caught');t.textContent='';t.appendChild(el('b',null,text));t.hidden=false;t.className='caught';void t.offsetWidth;t.className='caught show';
  beep([660,880,1100,1320],'sine');setTimeout(function(){t.hidden=true;},1500);
 }
 var before=null,run=null,current=null,currentOther='',locked=false,timer=null,ctx=null,shownAt=0,plays=0,sid='',building=null,chosen={},examDraft=null;
 function clearExamDraft(){examDraft=null;if(PL&&PL.clearDraft)PL.clearDraft(store);}
 function begin(c){
  ctx=c;var now=Date.now();before=Q.kingdom(ALL,state);combo=0;oldOnes={};
  var PN=c.mode==='daily'?planNow():null;
  if(PN&&!PN.todayDone){
   var st=PN.list[PN.at],left=st.k==='t'?st.n-(st.result?st.result.answered:0):null;
   if(st.k==='t'&&!c.restart&&PL&&PE){
    var dr=PL.readDraft(store);
    if(dr&&PE.matchDraft(dr,PN,st,left)){
     var res=PE.resumeDraft(dr);
     for(var id in res.qs)byId[id]=res.qs[id];
     c.plan={st:PN,station:st};road0=planRoad(PN);examDraft=dr;
     run={queue:res.queue,seen:res.seen,first:res.first,total:res.total,startedAt:res.startedAt||now};
    }else{
     var pq=PE.queue(st,state,now,ALL,left,Math.random);
     c.plan={st:PN,station:st};road0=planRoad(PN);
     pq.ids.forEach(function(id){if(pq.qs[id])byId[id]=pq.qs[id];});
     examDraft=PE.makeDraft(PN,st,pq.ids,now);PL.writeDraft(store,examDraft);
     run={queue:pq.ids.slice(),seen:{},first:{},total:pq.ids.length,startedAt:now};
    }
   }else{
    clearExamDraft();
    var pq=PE.queue(st,state,now,ALL,left,Math.random);
    c.plan={st:PN,station:st};road0=planRoad(PN);
    pq.ids.forEach(function(id){if(pq.qs[id])byId[id]=pq.qs[id];if(pq.old){var x=state.items[id];if(x&&x.right>=1&&x.wrong>0)oldOnes[id]=1;}});
    if(st.k==='t'&&PL){examDraft=PE.makeDraft(PN,st,pq.ids,now);PL.writeDraft(store,examDraft);}
    run={queue:pq.ids.slice(),seen:{},first:{},total:pq.ids.length,startedAt:now};
   }
  }
  else if(c.mode==='daily'){var ids=Q.sprint(ALL,state,now,{size:SIZE});Q.reviews(ids,state).forEach(function(id){oldOnes[id]=1;});road0=roadNow(before);lastGot=road0.got+road0.extra;run={queue:ids,seen:{},first:{},total:ids.length,startedAt:now};}
  else run=C.startRun(c.bank,state,now,{size:SIZE,fill:true,missGap:180000,stubbornGap:1800000});
  run.baseTotal=run.total;run.followLeft=2;run.skillWrong={};run.missStreak=0;run.buildCount=0;run.noBuild=false;
  if(!run.queue.length&&!(examDraft&&Object.keys(run.first).length))return home();
  sid=(run.startedAt||now).toString(36);show('quiz');ask();
 }
 function shouldBuild(q){
  if(run.noBuild)return null;
  var it0=state.items[q.id];
  if(it0&&it0.box===0&&it0.wrong>=2&&it0.right<1)return null;
  var isS=!!(ctx&&ctx.plan&&ctx.plan.station&&ctx.plan.station.f==='s');
  var want=!!(q.spell||(oldOnes[q.id]&&it0&&it0.right>=1&&it0.wrong>0));
  if(!want||(!isS&&(run.buildCount||0)>=4))return null;
  var parts=Q.spellParts(q,Math.random);
  if(parts)run.buildCount=(run.buildCount||0)+1;
  return parts;
 }
 function cellsFor(q){
  var box=$('cells');box.textContent='';box.className='cells';$('pic').textContent='';
  if(q.cells){
   if(q.cells.length>8)box.className='cells long';
   q.cells.forEach(function(c,i){var d=el('div','cell'+(i===q.at?' at':/[，。！？、：；]/.test(c.h)?' pt':''));d.appendChild(el('span','py',i===q.at?'？':c.p));d.appendChild(el('span','hz',c.h));box.appendChild(d);});
  }else if(q.word){
   $('pic').textContent=q.pic||'';var hit=false;
   Array.from(q.word).forEach(function(h){var at=!hit&&h===q.ch;if(at)hit=true;var d=el('div','cell'+(at?' at':''));d.appendChild(el('span','py',at?'？':''));d.appendChild(el('span','hz',h));box.appendChild(d);});
  }
 }
 function ask(){
  clearTimeout(timer);pronClose();
  if(!run.queue.length)return finish();
  var q=current=byId[run.queue[0]];currentOther='';locked=false;plays=0;shownAt=Date.now();
  var base=run.baseTotal||run.total,done=Math.min(Object.keys(run.first).length,base);
  $('bar-fill').style.width=Math.round(100*done/Math.max(base,1))+'%';$('count').textContent=Math.min(done+1,base)+' / '+base;
  building=shouldBuild(q);chosen={};
  var ps=ctx.plan&&ctx.plan.station;
  $('tag').textContent=(ps?(ps.k==='t'?ps.name+' · ':ps.k==='o'?'':'第 '+ctx.plan.st.day+' 天 · '):'')+(run.follow&&run.follow[q.id]?'再来一道练习 · ':'')+(building?'自己拼 · ':'')+(NAMES[q.skill]||'')+(q.lesson?' · 第 '+q.lesson+' 课':q.pack?' · 新布置的':'');
  cellsFor(q);
  var heard=!!sound(q.say)&&!q.mute;
  $('say').hidden=!heard;   // manualAudio: look first, speaker button available for help; mute: hidden until answered
  $('say').className='say'+(q.type==='listen'?' big':'');
  $('say').textContent=q.type==='listen'?'🔊 再听一遍':'🔊 听一听';
  $('prompt').textContent=building?((heard&&!q.manualAudio?'听一听，':'')+'自己把「'+(q.ch||'')+'」拼出来'):q.prompt;
  var box=$('options');box.textContent='';
  if(building)buildRows(building);
  else{
   var order=q.options.map(function(_,i){return i;});if(!q.fixed)order=C.shuffle(order,Math.random);
   box.className='options n'+order.length;
   order.forEach(function(i){
    var b=el('button','opt'+(/[一-鿿]/.test(q.options[i])?' text':''),q.options[i]);
    if(q.optHan)b.appendChild(el('small',null,q.optHan[i]));
    b.addEventListener('click',function(){choose(i,b);});b.setAttribute('data-i',i);box.appendChild(b);});
  }
  $('feedback').hidden=true;$('burst').hidden=true;$('pron').hidden=true;battle();
  if(heard&&!q.manualAudio){plays=1;setTimeout(function(){if(current===q&&!locked)speak(q.say);},250);}
 }
 // Spell it yourself: rows for initial (unless zero-initial), final, tone; the pinyin above the character fills in as picked.
 function buildRows(p){
  var box=$('options');box.className='options build';
  var rows=[];
  if(p.ini)rows.push(['ini','声母',p.ini.options]);
  rows.push(['fin','韵母',p.fin.options],['tone','声调',['一声 ˉ','二声 ˊ','三声 ˇ','四声 ˋ']]);
  rows.forEach(function(r){
   var row=el('div','row');row.appendChild(el('span','lab',r[1]));
   r[2].forEach(function(t,i){var b=el('button','part',t);b.setAttribute('data-k',r[0]);b.setAttribute('data-i',i);
    b.addEventListener('click',function(){
     if(locked||Date.now()-shownAt<GUARD)return;chosen[r[0]]=i;
     Array.prototype.forEach.call(row.querySelectorAll('.part'),function(x){x.classList.remove('sel');});b.classList.add('sel');
     var full=(!p.ini||chosen.ini!=null)&&chosen.fin!=null&&chosen.tone!=null,at=$('cells').querySelector('.at .py');
     if(at)at.textContent=full?built(p):(p.ini?(chosen.ini!=null?p.ini.options[chosen.ini]:'＿'):'')+(chosen.fin!=null?p.fin.options[chosen.fin]:'＿');
     $('built').disabled=!full;});
    row.appendChild(b);});
   box.appendChild(row);});
  var go=el('button','btn go','拼好了');go.id='built';go.disabled=true;
  go.addEventListener('click',function(){
   if(locked||Date.now()-shownAt<GUARD||(p.ini&&chosen.ini==null)||chosen.fin==null||chosen.tone==null)return;locked=true;
   settle((!p.ini||chosen.ini===p.ini.answer)&&chosen.fin===p.fin.answer&&chosen.tone+1===p.tone,{form:'build',text:built(p),parts:p});});
  box.appendChild(go);
 }
 function built(p){return Q.compose(p.ini?p.ini.options[chosen.ini]:'',p.fin.options[chosen.fin],chosen.tone+1);}
 function partsHint(p){
  var a=[];
  if(p.ini&&chosen.ini!==p.ini.answer)a.push('声母是 '+p.ini.options[p.ini.answer]+'，不是 '+p.ini.options[chosen.ini]);
  if(chosen.fin!==p.fin.answer)a.push('韵母是 '+p.fin.options[p.fin.answer]+'，不是 '+p.fin.options[chosen.fin]);
  if(chosen.tone+1!==p.tone)a.push('声调是第 '+p.tone+' 声，不是第 '+(chosen.tone+1)+' 声');
  return a.join('；')+'。';
 }
 // Which of the question's own wrong options is closest to what the child built (for choosing the follow-up).
 // Returns -1 when only the tone differs, so a tone slip never triggers a nasal/zcs follow-up.
 function wrongIndex(q,text){
  var i=q.options.indexOf(text);if(i>=0&&i!==q.answer)return i;
  var a=Q.parse(q.options[q.answer]),b=Q.parse(text);
  if(b.tone!==a.tone&&b.ini===a.ini&&b.fin===a.fin){
   for(i=0;i<q.options.length;i++){if(i===q.answer)continue;var pt=Q.parse(q.options[i]);if(pt.tone!==a.tone&&pt.ini===a.ini&&pt.fin===a.fin)return i;}
   return-1;
  }
  for(i=0;i<q.options.length;i++){if(i===q.answer)continue;var p=Q.parse(q.options[i]);if((b.fin!==a.fin&&p.fin!==a.fin)||(b.ini!==a.ini&&p.ini!==a.ini))return i;}
  return q.answer===0?1:0;
 }
 var MAX_FOLLOW_DEPTH=1;
 // Wrong: not the same question again. At most 1 follow-up deep, max 2 follow-ups per group, and stop for any skill missed >=2 times.
 // Never fall back to ALL from ten-day plan or from special modes (map/skill/ear); if no alt exists, drop the retry cleanly.
 function afterWrong(q,pick,builtText){
  if(run.queue.indexOf(q.id)<0)return;
  run.follow=run.follow||{};run.skillWrong=run.skillWrong||{};
  if(run.followLeft==null)run.followLeft=2;
  var depth=run.follow[q.id]||0;
  run.skillWrong[q.skill]=(run.skillWrong[q.skill]||0)+1;
  if(depth>=MAX_FOLLOW_DEPTH||run.followLeft<=0||run.skillWrong[q.skill]>=2){C.dropRetry(run,q.id);return;}
  var used={},k;run.queue.forEach(function(id){used[id]=1;});for(k in run.seen)used[k]=1;
  var alt=null;
  if(pick<0&&builtText){
   if(!q.drill&&!(ctx&&ctx.plan&&ctx.plan.station.k!=='o')){
    var pool=(ctx&&ctx.bank)?ctx.bank:ALL;
    alt=Q.followUp({id:q.id,type:'tone',skill:'tone',ch:q.ch,options:[q.options[q.answer],builtText],answer:0},1,pool,used,Math.random);
   }
  }else if(q.drill&&PE){
   var pf=ctx&&ctx.plan&&ctx.plan.station&&ctx.plan.station.f&&ctx.plan.station.f!=='m'?ctx.plan.station.f:null;
   var nq=PE.followUp(q,state,used,Date.now(),pf);if(nq){byId[nq.id]=nq;alt=nq.id;}
  }else{
   alt=Q.followUp(q,pick,(ctx&&ctx.bank)?ctx.bank:ALL,used,Math.random);
  }
  if(alt&&C.retryWith(run,q.id,alt)){run.follow[alt]=depth+1;run.followLeft--;}
  else C.dropRetry(run,q.id);
 }
 function findContrastAudio(q,pick){
  var target=q.alt||(pick>=0&&q.options[pick]!==q.options[q.answer]?q.options[pick]:'');
  if(!target)return'';
  var tPlain=Q.parse(target).plain,prs=window.PinyinPairs||[];
  for(var i=0;i<prs.length;i++){
   var pr=prs[i];
   if(sound(pr.a.han)&&pr.a.py.split(/\s+/).some(function(s){return Q.parse(s).plain===tPlain;}))return pr.a.han;
   if(sound(pr.b.han)&&pr.b.py.split(/\s+/).some(function(s){return Q.parse(s).plain===tPlain;}))return pr.b.han;
  }
  return'';
 }
 function choose(i,button){
  if(locked||Date.now()-shownAt<GUARD)return;locked=true;   // a second tap that lands on the next question is not an answer
  settle(i===current.answer,{index:i,button:button});
 }
 function settle(ok,x){
  var q=current,now=Date.now();
  var ev=L.event(q,x.index,{now:now,sid:sid,mode:ctx.mode,ms:now-shownAt,plays:plays,nth:(run.seen[q.id]||0)+1,trial:TRIAL,form:x.form,pickText:x.text,ok:ok});
  L.append(store,ev,N);if(SYNC){S.queue(store,ev);sendHome(false);}
  var firstAsk=!run.seen[q.id],R0=ctx.mode==='daily'&&!ctx.plan?roadNow(Q.kingdom(ALL,state)):null,pick=x.parts?wrongIndex(q,x.text):x.index;
  if(firstAsk){combo=ok?combo+1:0;run.missStreak=ok?0:(run.missStreak||0)+1;}
  if(!ok&&run.missStreak>=3&&!(ctx.plan&&ctx.plan.station.k==='t')){run.followLeft=0;run.noBuild=true;}
  C.answer(run,state,q.id,ok,now);
  if(!ok){
   if(ctx.plan&&ctx.plan.station.k==='t')C.dropRetry(run,q.id);
   else afterWrong(q,pick,x.text);
   if(run.missStreak>=2&&run.queue.length>1&&byId[run.queue[0]]&&byId[run.queue[0]].skill===q.skill){
    for(var j=1;j<run.queue.length;j++)if(byId[run.queue[j]]&&byId[run.queue[j]].skill!==q.skill){
     var sw=run.queue[0];run.queue[0]=run.queue[j];run.queue[j]=sw;break;}
   }
  }
  if(firstAsk&&ctx&&ctx.plan&&ctx.plan.station&&ctx.plan.station.k==='t'&&PE&&examDraft){examDraft=PE.stepDraft(examDraft,q.id,ok,now);PL.writeDraft(store,examDraft);}
  save();
  var R1=battle(ok?'hit':'miss');if(R0&&R1&&R1.at>R0.at&&!R1.done)stationToast('第 '+R1.at+' 站走完了！');
  if(x.parts){
   Array.prototype.forEach.call($('options').querySelectorAll('.part'),function(b){
    var k=b.getAttribute('data-k'),i=Number(b.getAttribute('data-i')),right=k==='tone'?x.parts.tone-1:x.parts[k].answer;
    b.disabled=true;if(i===right)b.classList.add('right');else if(i===chosen[k])b.classList.add('wrong');});
   $('built').hidden=true;
  }else{
   Array.prototype.forEach.call($('options').children,function(b){b.disabled=true;if(Number(b.getAttribute('data-i'))===q.answer)b.classList.add('right');});
   if(!ok)x.button.classList.add('wrong');
  }
  if(q.cells||q.word){var at=$('cells').querySelector('.at .py');if(at)at.textContent=q.options[q.answer];}
  $('verdict').textContent=ok?(oldOnes[q.id]&&firstAsk?'⭐ 老错题拿下了！':combo>=2&&firstAsk?'🔥 连对 '+combo+' 题！':x.parts?'⭐ 自己拼对了！':'⭐ 对了！'):'差一点点，看看小窍门';
  var extraTip=(!ok&&q.drill&&q.alt&&sound(q.say))?' 再听听「'+q.say+'」的读音，记住区分：':'';
  $('hint').textContent=(x.parts&&!ok?partsHint(x.parts):'')+q.hint+extraTip;$('feedback').className='feedback '+(ok?'ok':'no');$('feedback').hidden=false;
  var cmpListen=q.type==='listen'&&!ok,cmpSay=!ok&&q.type!=='listen'&&!!sound(q.say);
  $('compare').hidden=!(cmpListen||cmpSay);
  if(cmpListen){
   $('hear-right').hidden=false;$('hear-other').hidden=false;
   $('hear-right').textContent='🔊 '+q.say+'（刚才说的）';$('hear-other').textContent='🔊 '+q.other+'（另一个）';
  }else if(cmpSay){
   currentOther=findContrastAudio(q,pick);
   $('hear-right').hidden=false;$('hear-right').textContent='🔊 再听「'+q.say+'」（'+q.options[q.answer]+'）';
   $('hear-other').hidden=!currentOther;
   if(currentOther)$('hear-other').textContent='🔊 对比「'+currentOther+'」（'+(q.alt||q.options[pick])+'）';
  }
  $('next').hidden=ok;pronButtons(ok?null:q,pick);
  if(ok){
   beep([880,1320],'sine');$('burst').hidden=false;
   if(sound(q.say)){
    var moved=false,goNext=function(){if(moved||current!==q)return;moved=true;clearTimeout(timer);ask();};
    setTimeout(function(){if(current===q&&!moved)speak(q.say,goNext);},380);
    timer=setTimeout(goNext,6500);
   }else timer=setTimeout(ask,1000);
  }else{beep([196],'triangle');setTimeout(function(){if(current===q)speak(q.say);},450);try{$('next').scrollIntoView(false);}catch(e){}}
 }
function finish(){
  var whole=!run.queue.length,r=C.finish(run,state,PE?ALL.concat(PE.all):ALL,Date.now(),'click');
  if(ctx&&ctx.plan){state.sessions[state.sessions.length-1].plan=PE.tag(ctx.plan.st,ctx.plan.station,whole);if(ctx.plan.station&&ctx.plan.station.k==='t')clearExamDraft();}   // before it is saved and sent
  save();
  try{if(N&&N.backup)N.backup(JSON.stringify(state));}catch(e){}
  var n=todayCount(),daily=!!ctx&&ctx.mode==='daily',K=Q.kingdom(ALL,state),R=roadNow(K),R0=road0||R,i,m=null;
  before=null;run=null;release();sendHome(true);
  var wl=$('wrong-list');wl.textContent='';
  r.wrong.forEach(function(id){var q=byId[id];if(q)wl.appendChild(el('li',null,wrongLine(q)));});
  $('wrong-box').hidden=daily||!r.wrong.length;$('done-line').textContent=daily?'':r.total+' 题，一次做对 '+r.firstTry+' 题。';
  if(daily&&ctx.plan)return planDone(ctx.plan,whole,n);
  if(daily&&planNow()){home();return;}   // one more group after the plan's day: the kingdom's, back to the plan's map
  if(!daily){$('done-kicker').textContent='';$('done-title').textContent='这一组练完了！';$('done-pct').hidden=true;$('egg').hidden=true;$('done-sum').textContent='';$('again').firstElementChild.textContent='再来一组';show('done');return;}
  var cleared=R.done&&!R0.done,all=K.learned>=K.total;
  if(!cleared)for(i=R0.at;i<R.at;i++)if(Q.stop(R,i)==='chest')m=Q.prize(R,i);
  if(!cleared&&!m){home(R0.at);if(R.at>R0.at)cheer(n%REST===0?'rest':R.stations-R.at<=3?'keep':R.at*2>=R.stations&&R0.at*2<R.stations?'half':'step');else if(R.hearts<=3)cheer('near');return;}
  // a prize: the chest's pokemon, or the day's legend, each with its clip
  if(cleared)m=all?Q.monster('超极巨化皮卡丘')||R.boss:R.boss;
  $('done-kicker').textContent=cleared?(all?'ALL CLEAR':'DAY '+(R.day+1)+' CLEAR'):'TREASURE';
  $('done-title').textContent=cleared?(all?'拼音王国 全部通关':'第 '+(R.day+1)+' 天 通关'):'宝箱打开了';
  $('done-pct').hidden=!cleared;$('done-pct').textContent='100%';
  var eg=$('egg');eg.parentNode.replaceChild(eg.cloneNode(true),eg);eg=$('egg');eg.hidden=!m;
  if(m){$('egg-name').textContent=cleared?'打败了 '+m.name+'！':m.name+' 来了！';hatch(m);}
  $('done-sum').textContent=cleared?'今天 '+R.got+' 颗宝石 · '+Math.floor((R.stations-1)/5)+' 个宝箱'+(all?'':' · 明天是「'+(Q.ROAD.names[(R.day+1)%Q.ROAD.names.length]||'最后一段路')+'」')
   :'今天 '+(R.pct>=100?'100':R.pct.toFixed(1))+'% · 离神兽还有 '+(R.stations-R.at)+' 站';
  $('again').firstElementChild.textContent=cleared?(all?'回到地图':'回到地图'):'继续上路';
  show('done');setTimeout(function(){cheer(cleared?(all?'all':'today'):'chest');},150);
 }
 // The end of a group of the plan: a test's result (passed: the legend; not passed: tomorrow once more, no penalty), the
 // day walked (its legend), a chest, or back to the map with a hop.
 function planDone(cp,whole,n){
  clearExamDraft();
  var P1=PE.status(state,Date.now()),R0=road0||planRoad(cp.st),st=cp.station,m=null,res=null;
  var same=P1.day===cp.st.day&&P1.list[st.i]&&P1.list[st.i].t===st.t?P1.list[st.i]:null;if(st.k==='t'&&same)res=same.result;
  var cleared=whole&&(P1.finished||(P1.day===cp.st.day&&P1.todayDone)||P1.day>cp.st.day),chest=whole&&R0.kinds[st.i]==='chest';
  if(!(res&&res.done)&&!cleared&&!chest){home(R0.at);if(whole)cheer(n&&n%REST===0?'rest':R0.stations-R0.at<=3?'keep':'step');return;}
  $('egg').hidden=true;$('done-pct').hidden=true;$('wrong-box').hidden=true;$('done-line').textContent='';
  if(res&&res.done){
   var boss=st.t!=='zcs-quiz'&&st.t!=='nasal-quiz',ok=!!res.settled;
   $('done-kicker').textContent=res.pass?(st.t==='final'?'GRADUATION':'CLEAR'):res.settled?'CLEAR':'';
   $('done-title').textContent=res.pass?(st.t==='final'?'毕业啦！':boss?st.name+' 打败了！':st.name+' 过关 ⭐'):res.settled?(st.name+' 先过关 ⭐'):'明天再挑战';
   $('done-sum').textContent='第一次就答对 '+res.right+' / '+res.answered+' 道'+(res.pass?'。':res.settled?'（先过这一关，弱项之后再巩固）。':'（过关要 '+res.need+' 道）。明天针对最弱的音加练 1 站，再来一次。')
    +(cleared?(P1.finished?' 十天计划全部走完！':' 今天的路走完了，明天是第 '+(cp.st.day+1)+' 天。'):'');
   if(ok)m=st.t==='final'?Q.monster('超极巨化皮卡丘'):boss?Q.monster(P1.boss)||R0.boss:Q.monster('皮卡丘');
  }else if(cleared){
   $('done-kicker').textContent='DAY '+cp.st.day+' CLEAR';$('done-title').textContent='第 '+cp.st.day+' 天 通关';
   $('done-sum').textContent=P1.finished?'十天计划全部走完！':'明天是第 '+(cp.st.day+1)+' 天。';m=R0.boss;
  }else{$('done-kicker').textContent='TREASURE';$('done-title').textContent='宝箱打开了';$('done-sum').textContent='今天还有 '+(R0.stations-st.i-1)+' 站';m=Q.prize(R0,st.i);}
  var eg=$('egg');eg.parentNode.replaceChild(eg.cloneNode(true),eg);eg=$('egg');eg.hidden=!m;
  var beat=res&&res.done?!!res.settled&&st.t!=='zcs-quiz'&&st.t!=='nasal-quiz':cleared;   // a quiz's prize comes along; a legend is beaten
  if(m){$('egg-name').textContent=beat?'打败了 '+m.name+'！':m.name+' 来了！';hatch(m);}
  $('again').firstElementChild.textContent='回到地图';
  show('done');setTimeout(function(){if(res&&!res.settled){if(n&&n%REST===0)cheer('rest');}else cheer(n&&n%REST===0?'rest':cleared?'today':'chest');},150);
 }
 // After a miss on a flat/curled tongue or front/back nasal question: the clips of that sound, for a grown-up to tap
 // (family copies only; the trial copy has none). Nothing plays by itself.
 function pronButtons(q,pick){
  var box=$('pron'),cl=q&&PL?PL.clips(PL.contrast(q,pick),PRON):[];box.textContent='';box.hidden=!cl.length;
  if(!cl.length)return;box.appendChild(el('span','lab','家长点：看发音小视频'));
  cl.forEach(function(c){var b=el('button','btn small ghost','🎬 '+c.label);b.addEventListener('click',function(){pronPlay(c);});box.appendChild(b);});
 }
 function pronPlay(c){var v=$('pron-video');$('pron-name').textContent=c.label;$('pron-view').hidden=false;if(v.getAttribute('src')!==c.src)v.src=c.src;else v.currentTime=0;Q.playClip(v);}
 function pronClose(){var v=$('pron-video');try{v.pause();}catch(e){}$('pron-view').hidden=true;}
 // The parent's view of the plan: which day, each day's tests, and each sound's first answers.
 function planBox(){
  var box=$('plan-box');box.hidden=!PE;if(!PE)return;
  var p=PE.status(state,Date.now());
  $('plan-line').textContent=p.finished?'十天计划已经走完（共 '+p.history.length+' 天）。':!p.started?'还没开始：在「今天的路」走完第一站就算第 1 天。'
   :'现在是第 '+p.day+' 天（'+p.name+'）'+(p.todayDone?'，今天这一天已经走完。':'，今天走了 '+p.at+' / '+p.list.length+' 站。')+'哪天没做，计划往后顺延，不跳天，也不补双份。';
  var ul=$('plan-days');ul.textContent='';
  p.history.forEach(function(h){var d=new Date(h.on);
   ul.appendChild(el('li',null,'第 '+h.day+' 天　'+(d.getMonth()+1)+'月'+d.getDate()+'日走完'+h.tests.map(function(r){return'　'+r.name+(r.a?'（再挑战）':'')+' '+r.right+'/'+r.answered+(r.pass?' 过关':r.softPass?' 先过关':' 明天再挑战');}).join('')));});
  var body=$('plan-points').tBodies[0];body.textContent='';
  PE.points(state).forEach(function(x){var tr=el('tr');[x.name,x.seen+' / '+x.words,String(x.right),x.seen?Math.round(100*x.right/x.seen)+'%':'—'].forEach(function(s){tr.appendChild(el('td',null,s));});body.appendChild(tr);});
 }
 function back(){
  if(screen==='weekend'){
   wkSpeakStop++;
   if($('wk-modal')&&!$('wk-modal').hidden){$('wk-modal').hidden=true;return true;}
   wkStopTimer();try{if(player)player.pause();}catch(e){}
   wkCtx=null;home();return true;
  }
  if(screen==='quiz'){clearTimeout(timer);current=null;try{if(player)player.pause();}catch(e){}if(run&&Object.keys(run.first).length)finish();else{if(ctx&&ctx.plan&&ctx.plan.station&&ctx.plan.station.k==='t')clearExamDraft();run=null;release();home();}return true;}
  if(screen==='ear'||screen==='map'||screen==='skill'){parentHome();return true;}
  if(screen!=='home'){home();return true;}
  return false;
 }
 window.happyBack=back;   // the Android back key

 $('go-daily').addEventListener('click',function(){
  var wDay=weekendDayNow();
  if(wDay){var ws=WK.dayStatus(WK.loadState(store),wDay);openWeekendStation(wDay,ws.allDone?ws.list.length-1:ws.at);return;}
  begin({mode:'daily'});
 });
 $('go-ear').addEventListener('click',earHome);$('go-map').addEventListener('click',mapHome);$('go-skill').addEventListener('click',skillHome);$('go-weekend').addEventListener('click',function(){wkBypass=false;wkDayOverride=WK?(WK.activeDay(Date.now())||1):1;home();});$('go-parent').addEventListener('click',parentHome);
 Array.prototype.forEach.call(document.querySelectorAll('[data-go]'),function(b){b.addEventListener('click',b.getAttribute('data-go')==='parent'?parentHome:home);});
 $('export').addEventListener('click',doExport);
 $('mode-btn').addEventListener('click',function(){S.setMode(localStorage,!TRIAL,Date.now());location.reload();});
 $('trial-back').addEventListener('click',function(){S.setMode(localStorage,false,Date.now());location.reload();});
 $('import').addEventListener('click',function(){$('pack-file').value='';$('pack-file').click();});
 $('pack-file').addEventListener('change',function(){
  var f=this.files&&this.files[0];if(!f)return;var r=new FileReader();
  r.onload=function(){
   try{var p=JSON.parse(r.result);if(!Q.validPack(p))throw new Error('format');
    var a=imported().filter(function(x){return x.key!==p.key;});a.push(p);store.setItem(PACK_KEY,JSON.stringify(a));
    var pe={t:Date.now(),ty:'pack',id:p.key};if(TRIAL)pe.trial=1;L.append(store,pe,N);location.reload();
   }catch(e){$('pack-note').textContent=/quota/i.test(String(e))?'这个任务包太大，放不下。':'这个文件不是任务包，没有导入。';}
  };r.readAsText(f);
 });
 $('say').addEventListener('click',function(){if(current){plays++;speak(current.say);}});
 $('hear-right').addEventListener('click',function(){if(current)speak(current.say);});
 $('hear-other').addEventListener('click',function(){if(current)speak(current.other||currentOther);});
 $('pron-close').addEventListener('click',pronClose);
 $('next').addEventListener('click',ask);$('quit').addEventListener('click',back);
 $('again').addEventListener('click',function(){if(ctx&&ctx.mode==='daily')home();else begin(ctx);});$('back-home').addEventListener('click',home);
 document.addEventListener('keydown',function(e){
  if(screen!=='quiz')return;
  if(!locked&&!building&&/^[1-4]$/.test(e.key)){var b=$('options').children[Number(e.key)-1];if(b){e.preventDefault();b.click();}}
  else if(!locked&&building&&e.key==='Enter'){var go=$('built');if(go&&!go.disabled){e.preventDefault();go.click();}}
  else if(locked&&(e.key==='Enter'||e.key===' ')&&!$('next').hidden){e.preventDefault();ask();}
 });

 // Weekend two-day Pinyin Dictation Bootcamp UI (controller for public/pinyin-weekend.js)
 function wkStopTimer(){if(wkTimerId){clearInterval(wkTimerId);wkTimerId=0;}}
 function wkUpdateTimer(){
  var elT=$('wk-timer');if(!elT||!wkCtx)return;
  var left=wkCtx.secLeft;
  elT.textContent=left<0?'超时 +'+WK.formatTime(-left):WK.formatTime(left);
  elT.className='wk-timer'+(left<0?' over':left<=60?' warn':'');
 }
 function wkStartTimer(resetSec){
  wkStopTimer();if(!wkCtx)return;
  if(resetSec!=null)wkCtx.secLeft=resetSec;
  wkCtx.timerRunning=true;wkUpdateTimer();
  wkTimerId=setInterval(function(){
   if(!wkCtx||!wkCtx.timerRunning)return;
   wkCtx.secLeft--;wkCtx.elapsedSec++;wkUpdateTimer();
   if(wkCtx.secLeft===0)beep([880,660],'triangle');
  },1000);
 }
 function wkParentSummary(){
  var btn=$('go-weekend');if(!btn)return;
  btn.hidden=!wkEnabled;if(!wkEnabled||!WK)return;
  var st=WK.loadState(store),s1=WK.dayStatus(st,1),s2=WK.dayStatus(st,2);
  $('wk-line').textContent='第1天 '+s1.doneCount+'/'+s1.totalCount+' · 第2天 '+s2.doneCount+'/'+s2.totalCount+(st.passedAt?' · 已过关 🏆':st.mistakes.length?' · 错题 '+st.mistakes.length:'');
 }
 function renderWkHomeBar(activeWDay){
  var bar=$('wk-bar');if(!bar)return;
  if(!wkEnabled||!WK){bar.hidden=true;return;}
  if(!activeWDay){
   if(WK.activeDay(Date.now())>0){
    bar.hidden=false;bar.textContent='';
    var r0=el('div','wk-bar-top');
    r0.appendChild(el('span','small','已切到日常十天计划　'));
    var backBtn=el('button','wk-pill on','✏️ 回到周末默写特训');
    backBtn.addEventListener('click',function(){wkBypass=false;home();});
    r0.appendChild(backBtn);bar.appendChild(r0);
   }else{bar.hidden=true;}
   return;
  }
  bar.hidden=false;bar.textContent='';
  var st=WK.loadState(store),s1=WK.dayStatus(st,1),s2=WK.dayStatus(st,2),ws=activeWDay===2?s2:s1;
  var top=el('div','wk-bar-top');
  var b1=el('button','wk-pill'+(activeWDay===1?' on':''),'周六·第1天 ('+s1.doneCount+'/'+s1.totalCount+')');
  b1.addEventListener('click',function(){wkDayOverride=1;home();});
  var b2=el('button','wk-pill'+(activeWDay===2?' on':''),'周日·第2天 ('+s2.doneCount+'/'+s2.totalCount+')');
  b2.addEventListener('click',function(){wkDayOverride=2;home();});
  top.appendChild(b1);top.appendChild(b2);
  if(st.mistakes.length){
   var mb=el('button','wk-mistake-tag','错题本：'+st.mistakes.length+' 个（点我单独练）');
   mb.addEventListener('click',function(){openWeekendStation(activeWDay,activeWDay===2?3:5);});
   top.appendChild(mb);
  }
  var sw=el('button','wk-switch','切回日常十天计划');
  sw.addEventListener('click',function(){wkBypass=true;wkDayOverride=0;home();});
  top.appendChild(sw);bar.appendChild(top);
  var row=el('div','wk-st-list');
  ws.list.forEach(function(s,i){
   var p=el('button','wk-st-pill'+(s.done?' done':'')+(i===ws.at?' on':''),(s.done?'✓ ':'')+(i+1)+'. '+s.title);
   p.addEventListener('click',function(){openWeekendStation(activeWDay,i);});
   row.appendChild(p);
  });
  bar.appendChild(row);
 }
 function weekendHome(dayNum,from){
  var st=WK.loadState(store),ws=WK.dayStatus(st,dayNum),n=ws.totalCount,curIdx=ws.allDone?n:ws.at;
  var kinds=ws.list.map(function(s,i){return s.finalExam||s.exam||i===n-1?'boss':(s.kind==='jiangnan'||i===Math.floor(n/2)?'chest':'gem');});
  var R={stations:n,at:curIdx,done:ws.allDone,kinds:kinds,boss:Q.monster(ws.boss),pct:ws.pct};
  $('rd-kicker').textContent='WEEKEND DAY '+ws.day+' OF 2 · 学号 21 默写特训';
  $('rd-name').textContent=ws.name;
  $('rd-pct').textContent=(ws.pct>=100?'100':ws.pct.toFixed(1))+'%';
  $('rd-gems').textContent=ws.doneCount+' / '+ws.totalCount+' 站';
  $('rd-fill').style.width=Math.max(ws.pct,ws.doneCount?2:0)+'%';
  drawMap(R,typeof from==='number'?from:R.at);
  var curSt=ws.allDone?ws.list[n-1]:ws.list[ws.at];
  $('hero-title').textContent=ws.allDone?(ws.day===1?'周六特训完成 · 点击进入最后一站或切换周日':ws.passedAt?'🏆 周末默写全部过关！':'周日站已完成 · 再写终极过关考')
   :'第 '+(curSt.i+1)+' 站：'+curSt.title;
  $('daily-line').textContent=curSt?curSt.sub:ws.subtitle;
  renderWkHomeBar(dayNum);
  $('trial-line').hidden=!TRIAL;$('trial-back').hidden=!M.switched;
  $('rest-line').hidden=true;
  $('ear-line').textContent=EAR.length?'听一听，是哪个词':'读音还在准备';
  $('map-line').textContent='14 课 · '+BOOKQ.length+' 题';
  var weak=skillOrder()[0];$('skill-line').textContent=weak?'最该练：'+NAMES[weak.k]:'一次只练一种';
  show('home');
 }
 function openWeekendStation(dayNum,idx){
  wkStopTimer();wkSpeakStop++;
  var st=WK.loadState(store),ws=WK.dayStatus(st,dayNum),station=ws.list[idx];
  if(!station){home();return;}
  wkCtx={day:dayNum,idx:idx,ws:ws,station:station,step:station.flashOnly?'flash':'main',startAt:Date.now(),
   secLeft:station.timerSec||0,elapsedSec:0,timerRunning:false,timerStarted:false,
   wrongMap:{},lastWrongTip:'',flashList:[],flashIdx:0,flashWrong:[],errorBundle:null,checkItems:[]};
  $('wk-modal').hidden=true;$('wk-result').hidden=true;$('wk-body').hidden=false;
  $('wk-stage-label').textContent='第 '+dayNum+' 天 · 第 '+(idx+1)+' / '+ws.list.length+' 站';
  $('wk-bar-fill').style.width=Math.round(100*(idx+1)/ws.list.length)+'%';
  $('wk-kicker').textContent=station.exam?'限时 5 分钟 · 模拟课堂检测':station.kind==='read-drill'?'先按顺序读熟 · 再打乱快认':station.kind==='error-drill'?'错题单独订正清零':station.kind==='jiangnan'?'课文 2 《江南》读写结合':'拿好铅笔和练习本 · 写完弹出答案核对';
  $('wk-title').textContent=station.title;
  $('wk-sub').textContent=station.sub;
  show('weekend');
  renderWkStation();
 }
 function wkDictationItems(station){
  if(station.kind==='error-drill')return(wkCtx.errorBundle&&wkCtx.errorBundle.items)||[];
  if(station.kind==='jiangnan'){
   var raw=station.part===2?WK.JIANGNAN.write2:WK.JIANGNAN.write1;
   return raw.map(function(w){return{key:WK.wordKey(w),display:w.word+' · '+w.ch,answer:w.py,word:w.word,ch:w.ch,py:w.py,pair:w.pair,tip:w.tip,kind:'word'};});
  }
  if(station.words){
   return station.words.map(function(w){return{key:WK.wordKey(w),display:w.word+' · '+w.ch,answer:w.py,word:w.word,ch:w.ch,py:w.py,pair:w.pair,tip:w.tip,kind:'word'};});
  }
  return WK.allTableTokens(station.tables).map(function(t){return WK.tokenInfo(t);});
 }
 function wkRenderWordPrompt(list){
  var box=el('div','wk-word-list');
  list.forEach(function(w,i){
   var row=el('div','wk-word-item'),left=el('div'),txt=el('div','wk-word-text');
   txt.appendChild(el('span',null,(i+1)+'. '));
   if(w.ch&&w.word&&w.word.indexOf(w.ch)>=0){
    var p0=w.word.indexOf(w.ch);
    txt.appendChild(el('span',null,w.word.slice(0,p0)));
    txt.appendChild(el('b',null,w.ch));
    txt.appendChild(el('span',null,w.word.slice(p0+w.ch.length)+'（写「'+w.ch+'」的拼音）'));
   }else{
    txt.appendChild(el('span',null,w.clue||w.display));
   }
   left.appendChild(txt);
   if(w.pair)left.appendChild(el('span','wk-word-pair','重点辨析：'+w.pair));
   row.appendChild(left);
   if(w.word&&sound(w.word)){
    var sp=el('button','btn small ghost','🔊 听词');
    sp.addEventListener('click',function(){speak(w.word);});
    row.appendChild(sp);
   }
   box.appendChild(row);
  });
  return box;
 }
 function wkSpeakSeq(list){
  var g=++wkSpeakStop,i=0;
  function step(){
   if(wkSpeakStop!==g||screen!=='weekend'||i>=list.length)return;
   var w=list[i++];
   if(w&&w.word&&sound(w.word))speak(w.word,function(){setTimeout(step,900);});
   else step();
  }
  step();
 }
 function renderWkStation(){
  if(!wkCtx)return;
  var station=wkCtx.station,box=$('wk-prompt-box'),act=$('wk-actions');
  box.textContent='';act.textContent='';
  if(station.kind==='read-drill'){
   $('wk-timer').hidden=true;
   var st=WK.loadState(store);
   if(wkCtx.step==='main'){
    box.appendChild(el('div','wk-pen-banner','👀 第一步：按顺序大声指读，每一组读熟后点右下角打勾！'));
    (station.tables||[]).forEach(function(tid){
     var tb=WK.TABLES[tid];if(!tb)return;
     var wrap=el('div','wk-group');wrap.appendChild(el('h3','wk-group-title',tb.title));
     tb.groups.forEach(function(grp){
      var row=el('div','wk-grid'),chips=[];
      grp.items.forEach(function(tok){
       var c=el('button','wk-read-chip',tok);
       c.addEventListener('click',function(){c.classList.toggle('done');beep([740],'sine');});
       chips.push(c);row.appendChild(c);
      });
      var gb=el('button','btn small ghost',grp.name+' · 读熟 ✓');
      gb.addEventListener('click',function(){chips.forEach(function(c){c.classList.add('done');});beep([880],'sine');});
      wrap.appendChild(el('p','small',grp.name));wrap.appendChild(row);wrap.appendChild(gb);
     });
     box.appendChild(wrap);
    });
    var goFlash=el('button','btn go','⚡ 我读熟了！开始打乱闪电快认（'+(station.flashCount||10)+' 个）');
    goFlash.addEventListener('click',function(){
     wkCtx.step='flash';
     wkCtx.flashList=WK.pickFlashcards(station,WK.loadState(store).mistakes,Math.random);
     wkCtx.flashIdx=0;wkCtx.flashWrong=[];wkCtx.startAt=Date.now();
     renderWkStation();
    });
    act.appendChild(goFlash);
    return;
   }
   // Flashcard step (or flashOnly station)
   if(!wkCtx.flashList.length){
    wkCtx.flashList=WK.pickFlashcards(station,st.mistakes,Math.random);
    wkCtx.flashIdx=0;wkCtx.flashWrong=[];
   }
   var fl=wkCtx.flashList,fi=wkCtx.flashIdx,tok=fl[fi];
   var card=el('div','wk-flash');
   card.appendChild(el('p','small','第 '+(fi+1)+' / '+fl.length+' 张（一眼叫出读音！）'));
   card.appendChild(el('div','wk-flash-char',tok));
   var tipEl=el('p','wk-flash-tip',WK.tipOf(tok));tipEl.hidden=true;
   var tipBtn=el('button','btn small ghost','👀 忘了？看记忆口诀');
   tipBtn.addEventListener('click',function(){tipEl.hidden=!tipEl.hidden;});
   card.appendChild(tipBtn);card.appendChild(tipEl);box.appendChild(card);
   var okBtn=el('button','btn go','✅ 一下认出了！');
   okBtn.addEventListener('click',function(){
    beep([880,1175],'sine');
    wkCtx.flashIdx++;
    if(wkCtx.flashIdx>=fl.length)wkFinishDirect(fl.length-wkCtx.flashWrong.length,fl.length,wkCtx.flashWrong,fl);
    else renderWkStation();
   });
   var noBtn=el('button','btn ghost','❌ 刚才卡壳了（记进错题本）');
   noBtn.addEventListener('click',function(){
    beep([220],'triangle');
    if(wkCtx.flashWrong.indexOf(tok)<0)wkCtx.flashWrong.push(tok);
    wkCtx.flashIdx++;
    if(wkCtx.flashIdx>=fl.length)wkFinishDirect(fl.length-wkCtx.flashWrong.length,fl.length,wkCtx.flashWrong,fl);
    else renderWkStation();
   });
   act.appendChild(okBtn);act.appendChild(noBtn);
   return;
  }
  if(station.kind==='error-drill'){
   if(!wkCtx.errorBundle)wkCtx.errorBundle=WK.buildErrorItems(WK.loadState(store));
   var err=wkCtx.errorBundle;
   if(wkCtx.step==='main'){
    $('wk-timer').hidden=true;
    box.appendChild(el('div','wk-pen-banner',err.isBonus?'🎉 错题本目前清零啦！下面 6 个重点易混拼音再巩固一遍：':'🎯 先看清这次圈出的 '+err.items.length+' 个错题口诀，记住后遮住答案用笔写！'));
    err.items.forEach(function(item,i){
     var hc=el('div','wk-hint-card');
     hc.appendChild(el('b',null,(i+1)+'. '+item.display+(item.kind==='word'?' → '+item.answer:'')));
     hc.appendChild(el('p','small',item.tip));
     if(item.word&&sound(item.word)){
      var sp=el('button','btn small ghost','🔊 听词');sp.addEventListener('click',function(){speak(item.word);});hc.appendChild(sp);
     }
     box.appendChild(hc);
    });
    var goWrite=el('button','btn go','✏️ 我看明白了！遮住答案用笔重写');
    goWrite.addEventListener('click',function(){wkCtx.step='write';wkCtx.startAt=Date.now();wkCtx.elapsedSec=0;wkCtx.timerStarted=true;wkStartTimer(station.timerSec);renderWkStation();});
    act.appendChild(goWrite);
    return;
   }
   $('wk-timer').hidden=false;wkUpdateTimer();
   box.appendChild(el('div','wk-pen-banner','✏️ 答案已遮住！请把这 '+err.items.length+' 个错题在练习本上用笔重写一遍：'));
   box.appendChild(wkRenderWordPrompt(err.items));
   var chkErr=el('button','btn go','✅ 我重写好了，弹出答案核对！');
   chkErr.addEventListener('click',wkOpenAnswerModal);
   act.appendChild(chkErr);
   return;
  }
  if(station.kind==='jiangnan'){
   if(wkCtx.step==='main'){
    $('wk-timer').hidden=true;
    box.appendChild(el('div','wk-pen-banner','📖 第一步：指着拼音大声把课文 2《江南》读 3 遍，读熟后再遮住拼音写生字！'));
    var pm=el('div','wk-poem');
    WK.JIANGNAN.lines.forEach(function(ln){
     var row=el('div','wk-poem-line');
     ln.forEach(function(c){
      var cell=el('div','cell'+(c.p?'':' pt'));
      cell.appendChild(el('span','py',c.p||''));cell.appendChild(el('span','hz',c.h));
      row.appendChild(cell);
     });
     pm.appendChild(row);
    });
    box.appendChild(pm);
    var toW=el('button','btn go','✅ 《江南》读熟了！遮住拼音用笔写 6 个字');
    toW.addEventListener('click',function(){wkCtx.step='write';wkCtx.startAt=Date.now();wkCtx.elapsedSec=0;wkCtx.timerStarted=true;wkStartTimer(station.timerSec);renderWkStation();});
    act.appendChild(toW);
    return;
   }
   $('wk-timer').hidden=false;wkUpdateTimer();
   box.appendChild(el('div','wk-pen-banner','✏️ 第二步：不看课文拼音！在练习本上写出这 6 个字的拼音（注意声调），写完弹出答案核对：'));
   box.appendChild(wkRenderWordPrompt(wkDictationItems(station)));
   var chkJ=el('button','btn go','✅ 我写好了，弹出答案核对！');
   chkJ.addEventListener('click',wkOpenAnswerModal);
   act.appendChild(chkJ);
   return;
  }
  // Default: pen-write (tables OR confusable words, answers strictly hidden!)
  $('wk-timer').hidden=false;
  if(!wkCtx.timerStarted){wkCtx.timerStarted=true;wkStartTimer(station.timerSec);}else wkUpdateTimer();
  box.appendChild(el('div','wk-pen-banner','✏️ 请拿出练习本和铅笔！不要偷看，按老师要求在纸上写，写完再点下面弹出答案核对！'));
  if(station.tables){
   station.tables.forEach(function(tid){
    var tb=WK.TABLES[tid];if(!tb)return;
    var hc=el('div','wk-hint-card');
    hc.appendChild(el('b',null,tb.title));
    hc.appendChild(el('p','small',tb.hint));
    tb.groups.forEach(function(g){
     var slots=[];for(var i=0;i<g.items.length;i++)slots.push('__');
     hc.appendChild(el('p','small',g.name+'：'+slots.join('  ')));
    });
    box.appendChild(hc);
   });
  }else if(station.words){
   var items=wkDictationItems(station);
   var sayAll=el('button','btn small','🔊 按顺序全部读一遍（先听后写）');
   sayAll.addEventListener('click',function(){wkSpeakSeq(items);});
   box.appendChild(sayAll);
   box.appendChild(wkRenderWordPrompt(items));
  }
  var popBtn=el('button','btn go','✅ 我写好了，弹出答案核对！');
  popBtn.addEventListener('click',wkOpenAnswerModal);
  var pauseBtn=el('button','btn small ghost',wkCtx.timerRunning?'⏸️ 暂停计时':'▶️ 继续计时');
  pauseBtn.addEventListener('click',function(){wkCtx.timerRunning=!wkCtx.timerRunning;pauseBtn.textContent=wkCtx.timerRunning?'⏸️ 暂停计时':'▶️ 继续计时';});
  var resetBtn=el('button','btn small ghost','↻ 重新计时');
  resetBtn.addEventListener('click',function(){wkCtx.elapsedSec=0;wkStartTimer(station.timerSec);pauseBtn.textContent='⏸️ 暂停计时';});
  act.appendChild(popBtn);act.appendChild(pauseBtn);act.appendChild(resetBtn);
 }
 function wkUpdateModalSummary(){
  var total=wkCtx.checkItems.length,wrongCnt=Object.keys(wkCtx.wrongMap).filter(function(k){return wkCtx.wrongMap[k];}).length;
  var msg='共 '+total+' 题 · 已圈出错题 '+wrongCnt+' 题 · 核对得分 '+(total-wrongCnt)+' / '+total;
  if(wkCtx.lastWrongTip)msg+=' ｜ 小窍门：'+wkCtx.lastWrongTip;
  $('wk-modal-summary').textContent=msg;
 }
 function wkOpenAnswerModal(){
  if(!wkCtx)return;
  wkCtx.timerRunning=false;wkStopTimer();wkSpeakStop++;
  var station=wkCtx.station,body=$('wk-modal-body');
  body.textContent='';wkCtx.wrongMap={};wkCtx.lastWrongTip='';
  wkCtx.checkItems=wkDictationItems(station);
  $('wk-modal-title').textContent=station.title+' · 标准答案核对';
  $('wk-modal-desc').textContent='对照你在练习本上写的拼音：写对了不用点；写错、漏写或声调错的点一下圈红！';
  function makeChip(item,wordLayout){
   var b=el('div','wk-chip'+(wordLayout?' wk-word-chip':''));
   b.setAttribute('role','button');b.setAttribute('tabindex','0');
   b.appendChild(el('span','wk-c-main',wordLayout?item.answer:item.display));
   if(wordLayout)b.appendChild(el('span','wk-c-sub',item.word+'（「'+item.ch+'」）· '+item.tip));
   else b.appendChild(el('span','wk-c-sub',item.clue||''));
   b.appendChild(el('span','wk-c-badge','错/漏'));
   if(wordLayout&&item.word&&sound(item.word)){
    var sp=el('button','btn small ghost','🔊');
    sp.addEventListener('click',function(e){if(e&&e.stopPropagation)e.stopPropagation();speak(item.word);});
    b.appendChild(sp);
   }
   b.addEventListener('click',function(){
    var on=!wkCtx.wrongMap[item.key];
    wkCtx.wrongMap[item.key]=on;
    b.classList.toggle('is-wrong',on);
    wkCtx.lastWrongTip=on?item.tip:'';
    wkUpdateModalSummary();
   });
   return b;
  }
  if(station.tables){
   station.tables.forEach(function(tid){
    var tb=WK.TABLES[tid];if(!tb)return;
    var wrap=el('div','wk-group');wrap.appendChild(el('h3','wk-group-title',tb.title));
    tb.groups.forEach(function(g){
     wrap.appendChild(el('p','small',g.name));
     var grid=el('div','wk-grid');
     g.items.forEach(function(tok){grid.appendChild(makeChip(WK.tokenInfo(tok),false));});
     wrap.appendChild(grid);
    });
    body.appendChild(wrap);
   });
  }else{
   var grid=el('div','wk-grid');
   wkCtx.checkItems.forEach(function(item){grid.appendChild(makeChip(item,true));});
   body.appendChild(grid);
  }
  wkUpdateModalSummary();
  $('wk-modal').hidden=false;
 }
 function wkConfirmModal(){
  if(!wkCtx)return;
  var items=wkCtx.checkItems,checked=items.map(function(x){return x.key;});
  var wrong=checked.filter(function(k){return wkCtx.wrongMap[k];});
  $('wk-modal').hidden=true;
  wkFinishDirect(checked.length-wrong.length,checked.length,wrong,checked);
 }
 function wkFinishDirect(right,total,wrong,checked){
  if(!wkCtx)return;
  wkStopTimer();wkSpeakStop++;
  var now=Date.now(),ms=Math.max(1000,(wkCtx.elapsedSec?wkCtx.elapsedSec*1000:now-wkCtx.startAt));
  var st=WK.loadState(store),next=WK.recordStation(st,wkCtx.day,wkCtx.station.id,{right:right,total:total,ms:ms,wrong:wrong,checked:checked},now);
  WK.saveState(store,next);
  var ev={t:now,sid:'wk-'+now.toString(36),mode:'weekend',id:'wk-'+wkCtx.station.id,ty:'weekend',sk:wkCtx.station.kind,le:wkCtx.day,ok:wrong.length===0?1:0,ms:ms,plays:0,nth:1};
  if(wrong.length)ev.wrong=wrong.slice(0,20);
  if(TRIAL)ev.trial=1;
  L.append(store,ev,N);if(SYNC){S.queue(store,ev);sendHome(false);}
  $('wk-body').hidden=true;$('wk-result').hidden=false;$('wk-timer').hidden=true;
  var limitSec=wkCtx.station.timerSec||0,secUsed=Math.round(ms/1000);
  var speedNote=limitSec&&secUsed>limitSec?'（超出建议时间，下次加快一点速度！）':limitSec?'（在规定时间内完成，速度很棒！）':'';
  $('wk-res-title').textContent=wrong.length===0?'⭐ 全对过关！太棒了！':'✅ 核对完成：圈出 '+wrong.length+' 个错题';
  $('wk-res-sum').textContent='答对 '+right+' / '+total+(secUsed?' · 用时 '+WK.formatTime(secUsed):'')+speedNote;
  $('wk-pass-cert').hidden=!(wkCtx.station.finalExam&&wrong.length===0);
  var wl=$('wk-res-wrong-list');wl.textContent='';
  wrong.forEach(function(k){var info=WK.tokenInfo(k);wl.appendChild(el('li',null,info.display+(info.kind==='word'?' ['+info.answer+']':'')+'：'+info.tip));});
  $('wk-res-wrong').hidden=!wrong.length;
  var hasNext=wkCtx.idx+1<wkCtx.ws.list.length;
  $('wk-next-station').hidden=false;
  $('wk-next-station').textContent=hasNext?'继续下一站（第 '+(wkCtx.idx+2)+' 站）':wkCtx.day===1?'周六全通关！进入周日第 2 天':'回到特训首页';
  beep(wrong.length===0?[660,880,1100,1320]:[523,659],'sine');
 }
 $('wk-quit').addEventListener('click',back);
 $('wk-modal-back').addEventListener('click',function(){$('wk-modal').hidden=true;});
 $('wk-modal-confirm').addEventListener('click',wkConfirmModal);
 $('wk-retry-station').addEventListener('click',function(){if(wkCtx)openWeekendStation(wkCtx.day,wkCtx.idx);});
 $('wk-back-home').addEventListener('click',function(){wkStopTimer();wkCtx=null;home();});
 $('wk-next-station').addEventListener('click',function(){
  if(!wkCtx)return;
  if(wkCtx.idx+1<wkCtx.ws.list.length)openWeekendStation(wkCtx.day,wkCtx.idx+1);
  else if(wkCtx.day===1){wkDayOverride=2;home();}
  else home();
 });
 // Web copy: keep everything on the device (service worker + cache storage), so practice works without a network.
 // Files are fetched four at a time, already kept ones are skipped, and failures back off exponentially with a cap.
 var off={total:0,done:0,state:'',running:false,tries:0,timer:0,lastAt:0,pending:null,swReg:false,wantResume:false};
 var OFF_THROTTLE=5000,OFF_BASE_DELAY=30000,OFF_MAX_DELAY=300000,OFF_MAX_TRIES=5;
 function offlineLine(){
  var e=$('offline-line');if(!off.state){e.hidden=true;return;}
  var standalone=navigator.standalone||(window.matchMedia&&window.matchMedia('(display-mode: standalone)').matches);
  var ios=/iPhone|iPad|iPod/.test(navigator.userAgent)&&!standalone&&!HOME&&!N;
  e.hidden=false;e.textContent=(off.state==='ready'?'✅ 已经存到这台设备里，没有网络也能练；记录会在联网后自动传回家。'
   :off.state==='paused'?'离线缓存暂未完成（'+off.done+' / '+off.total+'），联网或点这里会继续。'
   :'正在把练习存到这台设备里：'+off.done+' / '+off.total+'（存完以后没有网络也能练）')
   +(ios?' 想放到手机桌面：点 Safari 底部的分享按钮，选「添加到主屏幕」，以后从桌面图标打开。':'');
 }
 function keepOffline(resume){
  var O=window.PinyinOffline;
  if(HOME||!SYNC||!O||!('serviceWorker' in navigator)||!window.caches)return;   // the installed app already holds every file
  if(off.state==='ready')return;
  if(off.running){if(resume)off.wantResume=true;return;}
  var now=Date.now();
  if(resume){if(off.timer){clearTimeout(off.timer);off.timer=0;}off.tries=0;off.wantResume=false;}
  else{if(off.timer||(off.lastAt&&now-off.lastAt<OFF_THROTTLE))return;}
  if(!off.swReg){off.swReg=true;try{navigator.serviceWorker.register('kingdom-sw.js');}catch(e){}}
  if(!off.pending){
   var list=O.SHELL.concat(O.clips(AUDIO,window.PinyinCheer),PRON.map(function(n){return'pron/'+n+'.mp4';}));
   off.pending=list.slice();off.total=list.length;off.done=0;
  }
  if(navigator.onLine===false){off.state='paused';offlineLine();return;}
  function scheduleNext(){
   off.running=false;
   if(!off.pending.length){off.state='ready';off.tries=0;off.wantResume=false;offlineLine();return;}
   if(off.wantResume){off.wantResume=false;off.tries=0;off.timer=setTimeout(function(){off.timer=0;pass();},0);return;}
   off.tries++;
   if(off.tries>OFF_MAX_TRIES){off.state='paused';offlineLine();return;}
   off.state='loading';offlineLine();
   var delay=Math.min(OFF_BASE_DELAY*Math.pow(2,off.tries-1),OFF_MAX_DELAY);
   off.timer=setTimeout(function(){off.timer=0;pass();},delay);
  }
  function pass(){
   if(off.running||off.state==='ready')return;
   if(navigator.onLine===false){off.state='paused';offlineLine();return;}
   off.running=true;off.lastAt=Date.now();off.state='loading';offlineLine();
   var todo=off.pending.slice();
   caches.open(O.CACHE).then(function(c){
    var i=0,active=0,nextPending=[];
    function next(){
     if(i>=todo.length){if(!active){off.pending=nextPending;scheduleNext();}return;}
     var item=todo[i++],key='';
     try{var u=new URL(item,location.href);key=u.origin+u.pathname;}catch(e){nextPending.push(item);next();return;}
     active++;
     c.match(key).then(function(hit){
      if(hit)return true;
      if(navigator.onLine===false)return false;
      return fetch(key,{cache:'no-cache'}).then(function(r){return r&&r.status===200?c.put(key,r).then(function(){return true;}):false;});
     }).then(function(ok){if(ok)off.done++;else nextPending.push(item);},function(){nextPending.push(item);})
     .then(function(){active--;if(off.done%10===0)offlineLine();next();});
    }
    if(!todo.length){off.pending=[];scheduleNext();return;}
    for(var k=0;k<Math.min(4,todo.length);k++)next();
   },function(){scheduleNext();});
  }
  pass();
 }
 $('offline-line').addEventListener('click',function(){if(off.state==='paused'||off.state==='loading')keepOffline(true);});
 document.addEventListener('click',wake,true);
 if(SYNC){
  if(window.HappySync.backfill===true&&!TRIAL)S.backfill(store,L.read(store));   // what was answered before this copy could send
  window.addEventListener('online',function(){sendHome(false);keepOffline(true);});
  document.addEventListener('visibilitychange',function(){if(!document.hidden&&!run){sendHome(true);if(off.state==='paused'&&navigator.onLine!==false)keepOffline(true);}});
  var cover=$('syncing');if(cover){cover.hidden=false;waitT=setTimeout(unwait,4000);}
  sendHome(true);
  // while the app is open on the first screen or the parent's, keep it in step with the other devices
  setInterval(function(){if(!document.hidden&&!run&&(screen==='home'||screen==='parent'))sendHome(true);},120000);
 }
 home();keepOffline();
})();
