// Pinyin drill logic. A plain script (no modules) so the page also opens by double-click; node tests load it with vm.
// Items live in five boxes: a wrong answer sends an item back to box 0 (asked again this session and first next time),
// a right-first-try answer moves it up one box, and each box waits longer before it is due again.
(function(root){
 'use strict';
 var DAY=86400000,WAIT=[0,1,2,4,7],MAX_BOX=4,MAX_SESSIONS=5000,GAP=3,MAX_ASKS=3;
 var SKILLS={tone:'声调',zcs:'平舌音和翘舌音',nasal:'前鼻音和后鼻音',ln:'l 和 n',vowel:'复韵母',blend:'三拼音节',whole:'整体认读音节'};
 var MARKS={a:'āáǎà',e:'ēéěè',i:'īíǐì',o:'ōóǒò',u:'ūúǔù','ü':'ǖǘǚǜ'};
 function toneMark(s,n){
  if(!n)return s;
  var at=s.indexOf('a');if(at<0)at=s.indexOf('e');if(at<0&&s.indexOf('ou')>=0)at=s.indexOf('o');
  if(at<0)for(var i=s.length-1;i>=0;i--)if(MARKS[s[i]]){at=i;break;}
  return at<0?s:s.slice(0,at)+MARKS[s[at]][n-1]+s.slice(at+1);
 }
 function newState(){return{v:1,items:{},sessions:[],seeded:[]};}
 function int(n,lo,hi){return Number.isInteger(n)&&n>=lo&&n<=hi;}
 // The ten-day plan's tag on a finished group (pinyin-plan.js): plan day, station, walked to the end, test and attempt.
 function planTag(p){
  if(!p||typeof p!=='object'||!int(p.d,1,99)||!int(p.s,0,50))return null;
  var o={d:p.d,s:p.s};if(p.c===1)o.c=1;
  if(typeof p.t==='string'&&/^[a-z-]{1,20}$/.test(p.t)){o.t=p.t;o.a=int(p.a,0,99)?p.a:0;}
  return o;
 }
 function load(text){
  var s=newState(),j;try{j=JSON.parse(text);}catch(e){return s;}
  if(!j||typeof j!=='object'||Array.isArray(j))return s;
  if(j.items&&typeof j.items==='object'&&!Array.isArray(j.items))for(var id in j.items){var it=j.items[id];
   if(it&&int(it.box,0,MAX_BOX)&&typeof it.last==='number'&&int(it.right,0,1e6)&&int(it.wrong,0,1e6)){s.items[id]={box:it.box,last:it.last,right:it.right,wrong:it.wrong};if(it.hw===true)s.items[id].hw=true;}}
  if(Array.isArray(j.seeded))s.seeded=j.seeded.filter(function(k){return typeof k==='string'&&k.length<=80;}).slice(-200);
  if(Array.isArray(j.sessions))s.sessions=j.sessions.filter(function(x){return x&&typeof x.t==='number'&&int(x.total,0,1e4)&&int(x.firstTry,0,1e4)&&Array.isArray(x.wrong);}).slice(-MAX_SESSIONS)
   .map(function(x){var o={t:x.t,total:x.total,firstTry:x.firstTry,wrong:x.wrong,mode:x.mode==='read'||x.mode==='book'?x.mode:'click'},p=planTag(x.plan);if(p)o.plan=p;return o;});
  if(j.trial===true)s.trial=true;   // progress made while trying the app out (simulator, demo): stays marked for good
  return s;
 }
 // A study day runs from 4 a.m. to 4 a.m. local time, like the rest of the desk.
 function dayOf(t){return Math.floor((t-new Date(t).getTimezoneOffset()*60000-4*3600000)/DAY);}
 function isDue(it,now){return dayOf(now)-dayOf(it.last)>=WAIT[it.box];}
 function shuffle(a,rng){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(rng()*(i+1)),t=a[i];a[i]=a[j];a[j]=t;}return a;}
 // Order: confirmed hw -> real wrong (FIFO) -> lead (FIFO) -> due reviews (FIFO) -> fresh (mixed by skill), with optional
 // cooldowns (`missGap`, `stubbornGap`) and caps (`maxPerSkill`, `maxRedo`) and Tier 1->2->3 fallback when `fill` is on.
 function pickSession(bank,state,now,opts){
  opts=opts||{};
  var size=opts.size||12,rng=opts.rng||Math.random;
  var missGap=opts.missGap||0,stubbornGap=opts.stubbornGap||0;
  var maxPerSkill=opts.maxPerSkill||0,maxRedo=opts.maxRedo||0;
  var wrong=[],review=[],fresh={},rest=[],skillOf={};
  bank.forEach(function(q){
   var it=state.items[q.id];
   skillOf[q.id]=q.skill||'';
   if(!it){(fresh[q.skill]=fresh[q.skill]||[]).push(q.id);}
   else if(it.box===0)wrong.push(q.id);
   else if(isDue(it,now))review.push(q.id);
   else rest.push(q.id);
  });
  var last=function(id){return state.items[id].last;};
  // Homework mistakes confirmed by parent first, then real wrong answers ahead of leads, then longest-unseen first (FIFO).
  wrong.sort(function(a,b){
   var ia=state.items[a],ib=state.items[b];
   return(ib.hw?1:0)-(ia.hw?1:0)||((ib.wrong>0?1:0)-(ia.wrong>0?1:0))||ia.last-ib.last;
  });
  review.sort(function(a,b){return last(a)-last(b);});
  var skillCnt={},sk0=opts.skillCounts;
  if(sk0)for(var k in sk0)skillCnt[k]=sk0[k];
  var used={},out=[],cooled=[],capped=[],freshCapped=[];
  function canSkill(id,cap){var sk=skillOf[id];return!cap||((skillCnt[sk]||0)<cap);}
  function push(id){
   if(out.length>=size||used[id])return false;
   used[id]=1;out.push(id);
   var sk=skillOf[id];skillCnt[sk]=(skillCnt[sk]||0)+1;
   return true;
  }
  function dealBySkill(ids,respectSkill,redoLeft){
   if(!ids.length)return 0;
   var by={},order=[],added=0;
   ids.forEach(function(id){var sk=skillOf[id];if(!by[sk]){by[sk]=[];order.push(sk);}by[sk].push(id);});
   var idx={};order.forEach(function(sk){idx[sk]=0;});
   var keep=true;
   while(keep&&out.length<size&&(redoLeft==null||added<redoLeft)){
    keep=false;
    for(var i=0;i<order.length&&out.length<size&&(redoLeft==null||added<redoLeft);i++){
     var sk=order[i];
     if(idx[sk]<by[sk].length){
      var id=by[sk][idx[sk]];
      if(!respectSkill||canSkill(id,maxPerSkill)){idx[sk]++;if(push(id)){added++;keep=true;}}
     }
    }
   }
   order.forEach(function(sk){while(idx[sk]<by[sk].length)capped.push(by[sk][idx[sk]++]);});
   return added;
  }
  var uncooledWrong=[],uncooledReview=[];
  wrong.forEach(function(id){
   var it=state.items[id],g=it.wrong>=2?Math.max(missGap,stubbornGap):(it.wrong>0?missGap:0);
   if(g>0&&now-it.last<g)cooled.push(id);else uncooledWrong.push(id);
  });
  review.forEach(function(id){
   var it=state.items[id],g=it.wrong>=2&&missGap>0?stubbornGap:0;
   if(g>0&&now-it.last<g)cooled.push(id);else uncooledReview.push(id);
  });
  var b1=[],b2=[],b3=[],b4=[];
  uncooledWrong.forEach(function(id){var it=state.items[id];if(it.hw)(it.wrong>0?b1:b2).push(id);else(it.wrong>0?b3:b4).push(id);});
  var redoTaken=0;
  [b1,b2,b3,b4,uncooledReview].forEach(function(bucket){
   if(!bucket.length)return;
   if(maxRedo>0&&redoTaken>=maxRedo){bucket.forEach(function(id){capped.push(id);});return;}
   redoTaken+=dealBySkill(bucket,maxPerSkill>0,maxRedo>0?maxRedo-redoTaken:null);
  });
  // ordered: new items in the bank's own order (a booklet is read top to bottom), instead of mixed by skill.
  if(opts.ordered)bank.forEach(function(q){if(!state.items[q.id]&&out.length<size&&(!maxPerSkill||canSkill(q.id,maxPerSkill)))push(q.id);});
  var lists=opts.ordered?[]:shuffle(Object.keys(fresh),rng).map(function(k){return shuffle(fresh[k],rng);});
  for(var round=0;out.length<size&&lists.some(function(l){return l.length>round;});round++)
   for(var i=0;i<lists.length&&out.length<size;i++)
    if(lists[i].length>round){
     var fid=lists[i][round];
     if(!maxPerSkill||canSkill(fid,maxPerSkill))push(fid);else freshCapped.push(fid);
    }
  var useFill=opts.fill!=null?!!opts.fill:!!(missGap||stubbornGap||maxPerSkill||maxRedo);
  if(useFill&&out.length<size){
   rest.sort(function(a,b){return state.items[a].box-state.items[b].box||last(a)-last(b);});
   if(maxPerSkill)rest.forEach(function(id){if(out.length<size&&canSkill(id,maxPerSkill))push(id);});
   rest.forEach(function(id){if(out.length<size)push(id);});
   freshCapped.forEach(function(id){if(out.length<size)push(id);});
   capped.forEach(function(id){if(out.length<size)push(id);});
   if(out.length<size){cooled.sort(function(a,b){return last(a)-last(b);});cooled.forEach(function(id){if(out.length<size)push(id);});}
  }
  return out;
 }
 function startRun(bank,state,now,opts){var q=pickSession(bank,state,now,opts);return{queue:q,seen:{},first:{},total:q.length,startedAt:now};}
 function answer(run,state,id,correct,now){
  if(run.queue[0]!==id)return run;
  var asked=run.seen[id]||0;run.queue.shift();run.seen[id]=asked+1;
  if(!asked){var it=state.items[id]||{box:0,last:now,right:0,wrong:0};
   if(correct){it.box=Math.min(it.box+1,MAX_BOX);it.right++;delete it.hw;}else{it.box=0;it.wrong++;}
   it.last=now;state.items[id]=it;run.first[id]=!!correct;}
  if(!correct&&asked+1<MAX_ASKS)run.queue.splice(Math.min(GAP,run.queue.length),0,id);
  return run;
 }
 // Understanding instead of remembering the answer: the caller may put another question in the place of the queued retry
 // (the missed one stays in box 0 and comes back another day), or take a retry out again.
 function retryWith(run,id,alt){var i=run.queue.indexOf(id);if(i<0||!alt||alt===id||run.queue.indexOf(alt)>=0||run.seen[alt])return false;run.queue[i]=alt;run.total++;return true;}
 function dropRetry(run,id){var i=run.queue.indexOf(id);if(i<0)return false;run.queue.splice(i,1);if(!run.seen[id])run.total--;return true;}
 function report(run,bank){
  var skill={};bank.forEach(function(q){skill[q.id]=q.skill;});
  var r={total:0,firstTry:0,wrong:[],bySkill:{}};
  Object.keys(run.first).forEach(function(id){var b=r.bySkill[skill[id]]=r.bySkill[skill[id]]||{right:0,total:0};
   r.total++;b.total++;if(run.first[id]){r.firstTry++;b.right++;}else r.wrong.push(id);});
  return r;
 }
 function finish(run,state,bank,now,mode){var r=report(run,bank);state.sessions.push({t:now,total:r.total,firstTry:r.firstTry,wrong:r.wrong,mode:mode==='read'||mode==='book'?mode:'click'});state.sessions=state.sessions.slice(-MAX_SESSIONS);return r;}
 // Seeds: mistakes found outside the drill (a homework page the parent confirmed). Each seed is applied once: its items
 // go back to box 0, count one more wrong answer, and stay at the very front until answered right on a first try.
 function applySeeds(state,seeds,now){
  var changed=false;(seeds||[]).forEach(function(sd){
   if(!sd||typeof sd.key!=='string'||state.seeded.indexOf(sd.key)>=0||!Array.isArray(sd.ids))return;
   // lead: heard on a recording but not confirmed — asked again soon, not counted as wrong. first: put at the very front anyway (new homework words).
   // A plain lead keeps its old date (or none), so real wrong answers stay ahead of it.
   sd.ids.forEach(function(id){var it=state.items[id]||{box:0,last:sd.lead&&!sd.first?0:now,right:0,wrong:0};it.box=0;
    if(!sd.lead){it.wrong++;it.hw=true;it.last=now;}else if(sd.first){it.hw=true;it.last=now;}state.items[id]=it;});
   state.seeded.push(sd.key);changed=true;});
  return changed;
 }
 // Carry: progress made on another device (the Mac's browser) brought into this one, once.
 // Two copies of the same progress (phone and tablet, this browser and the family's server) become one, and nothing is
 // ever lost by it: per question when it is due again follows the newer answer, but the counts of right and wrong answers
 // only grow (a new tablet's one wrong answer never unlearns a question); practice sessions are joined and never cut.
 // Trial progress never flows into progress that is not trial.
 function mergeState(state,from){
  if(!from||typeof from!=='object'||!from.items||!Array.isArray(from.sessions)||!Array.isArray(from.seeded))return false;
  if(from.trial===true&&state.trial!==true)return false;
  var ch=false;
  Object.keys(from.items).forEach(function(id){var it=state.items[id],f=from.items[id];
   if(!it){state.items[id]=f;ch=true;return;}
   if(it.last<f.last){it.box=f.box;it.last=f.last;if(f.hw)it.hw=true;else delete it.hw;ch=true;}
   if(f.right>it.right){it.right=f.right;ch=true;}if(f.wrong>it.wrong){it.wrong=f.wrong;ch=true;}});
  // the same group kept by a copy too old to know the ten-day plan's tag (2.2) gets the tag back from a copy that has it
  var seen={};state.sessions.forEach(function(x){seen[x.t]=x;});
  from.sessions.forEach(function(x){var h=seen[x.t];if(!h){state.sessions.push(x);ch=true;}else if(x.plan&&!h.plan){h.plan=x.plan;ch=true;}});
  state.sessions.sort(function(a,b){return a.t-b.t;});state.sessions=state.sessions.slice(-MAX_SESSIONS);
  from.seeded.forEach(function(k){if(state.seeded.indexOf(k)<0){state.seeded.push(k);ch=true;}});
  return ch;
 }
 // How much progress a copy holds, and which of these counts are smaller in b than in a (the server refuses a change that
 // would make any of them smaller).
 function progress(s){var p={items:0,learned:0,right:0,sessions:s.sessions.length};
  for(var id in s.items){var it=s.items[id];p.items++;if(it.right>=1)p.learned++;p.right+=it.right;}return p;}
 function shrinks(a,b){var pa=progress(a),pb=progress(b);return['items','learned','right','sessions'].filter(function(k){return pb[k]<pa[k];});}
 function applyCarry(state,carry){
  if(!carry||typeof carry.key!=='string'||state.seeded.indexOf(carry.key)>=0)return false;
  if(carry.state&&carry.state.trial===true)return false;   // trial progress never becomes the child's
  mergeState(state,load(JSON.stringify(carry.state||null)));
  state.seeded.push(carry.key);return true;
 }
 function byLesson(bank,state){
  var m={},order=[];bank.forEach(function(q){var l=m[q.lesson];if(!l){l=m[q.lesson]={lesson:q.lesson,items:0,seen:0,wrong:0,open:0,steady:0};order.push(l);}
   l.items++;var it=state.items[q.id];if(it){l.seen++;l.wrong+=it.wrong;if(it.box===0)l.open++;if(it.box>=2)l.steady++;}});
  return order;
 }
 function mastery(bank,state){
  var m={};Object.keys(SKILLS).forEach(function(k){m[k]={skill:k,name:SKILLS[k],items:0,seen:0,right:0,wrong:0,steady:0};});
  bank.forEach(function(q){var s=m[q.skill];if(!s)return;s.items++;var it=state.items[q.id];if(it){s.seen++;s.right+=it.right;s.wrong+=it.wrong;if(it.box>=2)s.steady++;}});
  return Object.keys(m).map(function(k){return m[k];}).sort(function(a,b){return b.wrong-a.wrong||a.steady/Math.max(a.items,1)-b.steady/Math.max(b.items,1);});
 }
 root.PinyinCore={SKILLS:SKILLS,toneMark:toneMark,newState:newState,load:load,pickSession:pickSession,startRun:startRun,answer:answer,report:report,finish:finish,mastery:mastery,shuffle:shuffle,applySeeds:applySeeds,applyCarry:applyCarry,mergeState:mergeState,progress:progress,shrinks:shrinks,retryWith:retryWith,dropRetry:dropRetry,byLesson:byLesson};
})(typeof globalThis!=='undefined'?globalThis:this);
