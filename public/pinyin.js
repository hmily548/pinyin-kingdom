// The pinyin drill page: click an answer, see at once whether it was right, wrong ones come back. Progress stays in this
// browser (localStorage). No network, no model: the bank and the rules are in pinyin-bank.js and pinyin-core.js.
(function(){
 'use strict';
 var C=window.PinyinCore,BANK=window.PinyinBank,READ=window.PinyinReadBank,BOOK=window.PinyinBook,KEY='happy-pinyin-v1',SIZE=12,BOOK_SIZE=16;
 var byId={};BANK.concat(READ,BOOK.items).forEach(function(q){byId[q.id]=q;});
 var $=function(id){return document.getElementById(id);};
  var state;
 function read(){try{return C.load(localStorage.getItem(KEY));}catch(e){return C.newState();}}
 function save(){try{localStorage.setItem(KEY,JSON.stringify(state));}catch(e){}}
 state=read();if(C.applySeeds(state,window.PinyinSeeds,Date.now()))save();
 var run=null,current=null,locked=false,timer=null,mode='click',bank=BANK,lesson=0;
 function show(name){['home','book','quiz','done'].forEach(function(s){$(s).hidden=s!==name;});window.scrollTo(0,0);}
 // Recorded clips only (the family's own Qwen voice, made by tools/pinyin-audio.py). No browser speech: the parent found it robotic.
 var AUDIO=window.PinyinAudio||{},player=null;
 function speak(text){
  var file=AUDIO[text];if(!file)return;
  try{if(player)player.pause();player=new Audio('pinyin-audio/'+file);var p=player.play();if(p&&p.catch)p.catch(function(){});}catch(e){}
 }
 function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;}

 function table(id,bank){
  var body=$(id).tBodies[0];body.textContent='';
  C.mastery(bank,state).forEach(function(m){var tr=el('tr');[m.name,m.seen+' / '+m.items,String(m.wrong),String(m.steady)].forEach(function(t){tr.appendChild(el('td',null,t));});body.appendChild(tr);});
 }
 function dueLine(bank){
  var seen=bank.some(function(q){return state.items[q.id];}),due=C.pickSession(bank,state,Date.now(),{size:SIZE}).length;
  var hw=bank.filter(function(q){var it=state.items[q.id];return it&&it.hw;}).length;
  if(hw)return'作业里错过的 '+hw+' 题排在最前面';
  return!seen?'还没练过':due?'今天有 '+(due>=SIZE?SIZE+' 题以上':due+' 题')+'要练，上次错的排最前面':'今天要练的练完了，想多练也可以';
 }
 function home(){
  $('home-line').textContent='一组 '+SIZE+' 题。做错了马上告诉你，过一会儿再练一次。';
  var bl=C.byLesson(BOOK.items,state),seen=0,open=0;bl.forEach(function(l){seen+=l.seen;open+=l.open;});
  $('line-book').textContent='老师要求全面复习的那本，共 14 课 '+BOOK.items.length+' 条；读过 '+seen+' 条'+(open?'，读错待练 '+open+' 条':'');
  $('line-click').textContent=dueLine(BANK);$('line-read').textContent=dueLine(READ);
  table('mastery',BANK);table('mastery-read',READ);
  var last=state.sessions[state.sessions.length-1];
  $('history').textContent=last?'一共练了 '+state.sessions.length+' 组。最近一组（'+(last.mode==='read'?'读一读':last.mode==='book'?'拼音王国':'点一点')+'）：'+new Date(last.t).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})+'，'+last.total+' 题里一次对 '+last.firstTry+' 题。':'还没有练过。';
  show('home');
 }
 // The booklet: pick a lesson (read in the book's order, what was read wrong first), or review what is still wrong in all lessons.
 function bookHome(){
  var box=$('lessons');box.textContent='';var openAll=0;
  C.byLesson(BOOK.items,state).forEach(function(l,i){
   var meta=BOOK.lessons[i],b=el('button','lesson'+(l.open?' open':l.seen===l.items?' done':''));openAll+=l.open;
   b.appendChild(el('b',null,'第 '+meta.n+' 课'));b.appendChild(el('span','sub',meta.sub));
   b.appendChild(el('span','prog','读过 '+l.seen+' / '+l.items+(l.open?'，读错待练 '+l.open+' 条':l.seen===l.items?'，读完一遍了':'')));
   b.addEventListener('click',function(){begin('book',meta.n);});box.appendChild(b);});
  $('book-review').hidden=!openAll;$('book-review').textContent='先把读错的 '+openAll+' 条再读一遍';
  show('book');
 }
 function begin(m,n){
  mode=m;lesson=n||0;var opts={size:SIZE,fill:true};
  if(m==='book'){opts={size:BOOK_SIZE,ordered:true,fill:lesson>0};
   bank=lesson?BOOK.items.filter(function(q){return q.lesson===lesson;}):BOOK.items.filter(function(q){var it=state.items[q.id];return it&&it.box===0;});}
  else bank=m==='read'?READ:BANK;
  run=C.startRun(bank,state,Date.now(),opts);
  if(!run.queue.length)return m==='book'?bookHome():home();
  show('quiz');ask();
 }
 function ask(){
  clearTimeout(timer);
  if(!run.queue.length)return finish();
  current=byId[run.queue[0]];locked=false;
  var done=Object.keys(run.first).length,reading=current.kind==='read';
  $('bar-fill').style.width=Math.round(100*done/run.total)+'%';
  $('count').textContent='第 '+Math.min(done+1,run.total)+' 题，共 '+run.total+' 题'+(run.seen[current.id]?'（刚才错的，再来一次）':state.items[current.id]&&state.items[current.id].hw?'（作业里错过的）':'');
  var n=reading?Array.from(current.text).length:0;
  $('word').className='word'+(reading?' pinyin'+(current.han?' han':'')+(n>30?' tiny':n>12?' small':n>4?' mid':''):'');
  // Reading: only the syllable shows; the word, picture and sound come after the parent has judged.
  $('pic').textContent=reading?'':current.pic||'';$('word').textContent=reading?current.text:current.word||'';
  $('say').hidden=reading||!AUDIO[current.say];
  $('prompt').textContent=reading?(mode==='book'?'手点着，大声读出来':'大声读出来'):current.prompt;$('judge-note').hidden=!reading;
  var box=$('options');box.textContent='';
  if(reading){box.className='options';
   [['✓ 读对了',true,'yes'],['✗ 不对',false,'no']].forEach(function(j){var b=el('button','opt judge '+j[2],j[0]);b.addEventListener('click',function(){judge(j[1],b);});box.appendChild(b);});
  }else{
   var order=current.options.map(function(_,i){return i;});if(!current.fixed)order=C.shuffle(order,Math.random);
   box.className='options'+(order.length===3?' three':'');
   order.forEach(function(i){var b=el('button','opt'+(/[一-鿿]/.test(current.options[i])?' text':''),current.options[i]);b.dataset.i=i;b.addEventListener('click',function(){choose(i,b);});box.appendChild(b);});
  }
  $('feedback').hidden=true;
 }
 function settle(ok,q,verdict){
  C.answer(run,state,q.id,ok,Date.now());save();
  $('verdict').textContent=verdict;$('verdict').className='verdict '+(ok?'ok':'no');
  $('hint').textContent=q.hint;$('feedback').hidden=false;
  if(q.say)speak(q.say);
  if(ok)timer=setTimeout(ask,1800);else{$('next').focus();try{$('next').scrollIntoView({block:'nearest',behavior:'smooth'});}catch(e){}}   // phones: the button can be below the fold
 }
 function choose(i,button){
  if(locked)return;locked=true;
  var ok=i===current.answer,q=current;
  Array.prototype.forEach.call($('options').children,function(b){b.disabled=true;if(Number(b.dataset.i)===q.answer)b.classList.add('right');});
  if(!ok)button.classList.add('wrong');
  settle(ok,q,ok?'⭐ 对了！':'再看一看');
 }
 function judge(ok,button){
  if(locked)return;locked=true;
  Array.prototype.forEach.call($('options').children,function(b){b.disabled=true;});button.classList.add('picked');
  $('pic').textContent=current.pic||'';$('say').hidden=!AUDIO[current.say];$('judge-note').hidden=true;
  settle(ok,current,ok?'⭐ 读对了！':'听一听，跟着读一遍');
 }
 function finish(){
  var r=C.finish(run,state,bank,Date.now(),mode);save();
  $('done-title').textContent=(mode==='book'&&lesson?'第 '+lesson+' 课：':'')+'这一组 '+r.total+' 题，一次'+(mode==='click'?'做':'读')+'对 '+r.firstTry+' 题';
  $('stars').textContent=new Array(r.firstTry+1).join('⭐')||'💪';
  var list=$('by-skill');list.textContent='';
  Object.keys(r.bySkill).forEach(function(k){list.appendChild(el('li',null,(C.SKILLS[k]||'第 '+k.slice(1)+' 课')+'：'+r.bySkill[k].total+' 题对 '+r.bySkill[k].right+' 题'));});
  var wl=$('wrong-list');wl.textContent='';
  r.wrong.forEach(function(id){var q=byId[id];wl.appendChild(el('li',null,q.kind==='read'?q.text+(q.say?'　'+q.say:q.word?'　'+q.word:''):(q.word?q.word+'　':'')+q.options[q.answer]+'　'+C.SKILLS[q.skill]));});
  $('again').textContent=mode==='book'?(lesson?'接着读这一课':'再读一遍读错的'):'再练一组';$('back').textContent=mode==='book'?'回到选课':'回到开头';
  $('wrong-box').hidden=!r.wrong.length;run=null;show('done');
 }
 $('start').addEventListener('click',function(){begin('click');});
 $('start-read').addEventListener('click',function(){begin('read');});
 $('again').addEventListener('click',function(){begin(mode,lesson);});
 $('start-book').addEventListener('click',bookHome);
 $('book-back').addEventListener('click',home);
 $('book-review').addEventListener('click',function(){begin('book',0);});
 $('back').addEventListener('click',function(){if(mode==='book')bookHome();else home();});
 $('next').addEventListener('click',ask);
 $('say').addEventListener('click',function(){if(current)speak(current.say);});
 $('quit').addEventListener('click',function(){clearTimeout(timer);if(run&&Object.keys(run.first).length)finish();else if(mode==='book')bookHome();else home();});
 $('reset').addEventListener('click',function(){if(window.confirm('清空全部练习记录？清空后不能恢复。')){state=C.newState();C.applySeeds(state,window.PinyinSeeds,Date.now());save();home();}});
 document.addEventListener('keydown',function(e){
  if($('quiz').hidden)return;
  if(e.target&&e.target.tagName==='BUTTON'&&(e.key==='Enter'||e.key===' '))return;
  if(!locked&&/^[1-4]$/.test(e.key)){var b=$('options').children[Number(e.key)-1];if(b){e.preventDefault();b.click();}}
  else if(locked&&(e.key==='Enter'||e.key===' ')){e.preventDefault();ask();}
 });
 home();
})();
