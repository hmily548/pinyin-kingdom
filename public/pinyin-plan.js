// The ten-day mistake plan (2026-11-23, the parent and 总管): flat/curled tongue (z c s / zh ch sh) and front/back nasals
// were still wrong a third of the time after the sprint. Ten days, about seventy questions a day in stations of ten, with
// new words for the same sounds (public/pinyin-drill.js, made by tools/pinyin-drill.py), never the old questions again:
//   days 1-2 flat/curled tongue, day 3 its quiz; days 4-5 nasals, day 6 their quiz; day 7 tones; day 8 the flat/curled
//   legend, day 9 the nasal legend (30 new words each); day 10 graduation (50 new words). Every day also has stations of old
//   mistakes, asked as "spell it yourself".
// A quiz, a legend or graduation is passed with nine in ten right on the first try. Not passed: no penalty, the next day
// adds two practice stations of that sound and the test once more. A day not played moves the plan on by a day (nothing
// is skipped, nothing doubled): one plan day per calendar day at most.
// Nothing new is stored but a tag on the finished group ({d: plan day, s: station, c: walked to the end, t/a: test and
// attempt}); where the plan stands is worked out from the groups, so it follows the records to every device.
// A plain script (no modules) like the rest; node tests load it with vm after pinyin-core.js and pinyin-quiz.js.
(function(root){
 'use strict';
 var C=root.PinyinCore,Q=root.PinyinQuiz,DAY=86400000,SIZE=10,MAX_DAY=30,MAX_O_SKILL=3,MISS_GAP=180000,STUBBORN_GAP=1800000,DRAFT_KEY='happy-pinyin-exam-draft-v1';
 var POINT={zcs:['z-zh','c-ch','s-sh'],nasal:['an-ang','en-eng','in-ing'],tone:['tone']};
 var NAME={'z-zh':'z 和 zh','c-ch':'c 和 ch','s-sh':'s 和 sh','an-ang':'an 和 ang','en-eng':'en 和 eng','in-ing':'in 和 ing',tone:'声调',
  zcs:'平舌音和翘舌音',nasal:'前鼻音和后鼻音'};
 // Tests: how many new words, from which sounds; nine in ten passes. A quiz is tried once more at most;
 // a legend and graduation allow at most two retakes (80%+ on a retake or exhausting retakes settles and unlocks).
 var TESTS={
  'zcs-quiz':{name:'平翘舌小考',point:'zcs',mix:{'z-zh':10,'c-ch':10,'s-sh':10},again:1},
  'nasal-quiz':{name:'前后鼻音小考',point:'nasal',mix:{'an-ang':10,'en-eng':10,'in-ing':10},again:1},
  'zcs-boss':{name:'平翘舌神兽',point:'zcs',mix:{'z-zh':10,'c-ch':10,'s-sh':10},again:2},
  'nasal-boss':{name:'前后鼻音神兽',point:'nasal',mix:{'an-ang':10,'en-eng':10,'in-ing':10},again:2},
  'final':{name:'毕业考',point:'all',mix:{'z-zh':6,'c-ch':6,'s-sh':6,'an-ang':6,'en-eng':6,'in-ing':6,tone:14},again:2}};
 Object.keys(TESTS).forEach(function(k){var t=TESTS[k],n=0;for(var x in t.mix)n+=t.mix[x];t.n=n;t.need=Math.ceil(n*0.9);});
 // The days. p: practice of these sounds (f: h listen and choose, k look and choose, s spell it yourself, m all three);
 // o: old mistakes; t: a test. A failed test's extra stations are put in front of the next day (see stations()).
 function P(xs,f){return{k:'p',x:xs,f:f};}
 var O={k:'o'},Z=POINT.zcs,N=POINT.nasal;
 var DAYS=[
  {name:'z 和 zh · c 和 ch',st:[P(['z-zh'],'h'),P(['c-ch'],'h'),P(['z-zh'],'k'),P(['c-ch'],'k'),O,O]},
  {name:'s 和 sh · 平翘舌一起',st:[P(['s-sh'],'h'),P(['s-sh'],'s'),P(Z.concat(['tone']),'h'),P(Z,'s'),O,O]},
  {name:'平翘舌小考',st:[P(Z,'m'),O,O,O,{k:'t',t:'zcs-quiz'}]},
  {name:'in 和 ing · en 和 eng',st:[P(['in-ing'],'h'),P(['en-eng'],'h'),P(['in-ing'],'k'),P(['en-eng'],'k'),O,O]},
  {name:'an 和 ang · 鼻音一起',st:[P(['an-ang'],'h'),P(['an-ang'],'s'),P(N.concat(['tone']),'h'),P(N,'s'),O,O]},
  {name:'前后鼻音小考',st:[P(N,'m'),O,O,O,{k:'t',t:'nasal-quiz'}]},
  {name:'声调',st:[P(['tone'],'h'),P(['tone'],'k'),P(['tone'],'h'),P(['tone'],'k'),{k:'o',skill:'tone'},O,O]},
  {name:'平翘舌神兽',st:[P(Z,'m'),O,O,O,{k:'t',t:'zcs-boss'}]},
  {name:'前后鼻音神兽',st:[P(N,'m'),O,O,O,{k:'t',t:'nasal-boss'}]},
  {name:'毕业考',st:[O,O,{k:'t',t:'final'}]}];
 var BOSS=['急冻鸟','闪电鸟','火焰鸟','洛奇亚','梦幻','超梦','急冻鸟','闪电鸟','火焰鸟','超极巨化皮卡丘'];
 // A study day runs from 4 a.m. to 4 a.m. local time, like the rest of the desk.
 function dayOf(t){return Math.floor((t-new Date(t).getTimezoneOffset()*60000-4*3600000)/DAY);}
 function hash(s){var h=0x811c9dc5;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,0x01000193)>>>0;}return('0000000'+h.toString(16)).slice(-8);}
 function shuffle(a,rng){return C.shuffle(a,rng||Math.random);}

 // One word of the list as a question. form h/k: the word is heard automatically and the pinyin chosen;
 // s: spelled (initial, final, tone). Ids are fixed (from the word and its sound), so every device asks the same ones.
 var TONE=['','第一声','第二声','第三声','第四声'];
 function make(e,form){
  var right=e.py[e.at],p=Q.parse(right),opts,answer=0,fixed=false,hint;
  if(e.x==='tone'){
   opts=[1,2,3,4].map(function(t){return C.toneMark(p.plain,t);});answer=p.tone-1;fixed=true;
   var tw=Q.why?Q.why('tone',p,right):'';
   hint='「'+e.c+'」读'+TONE[p.tone]+'：'+right+'。'+(tw||'');
  }else{
   opts=[right,e.alt];var a=Q.parse(e.alt),why=Q.why?Q.why(e.k,p,right):'';
   hint='「'+e.c+'」读 '+right+'，不是 '+e.alt+'（'+(e.k==='zcs'?p.ini+' / '+a.ini:p.fin+' / '+a.fin)+'）。'+why;
  }
  var q={id:e.id,skill:e.k,x:e.x,drill:true,word:e.w,ch:e.c,say:e.w,prompt:'听一听，「'+e.c+'」的拼音是哪一个？',options:opts,answer:answer,fixed:fixed,hint:hint};
  if(form==='s')q.spell=true;
  return q;
 }
 function formOf(id,f){if(f!=='m')return f;var n=parseInt(id.slice(3,5),16)%3;return n===0?'h':n===1?'k':'s';}

 function engine(list){
  var words=[],byId={},byX={},seen={};
  (list||[]).forEach(function(e){
   if(!e||!POINT[e.k]||typeof e.w!=='string'||!Array.isArray(e.py)||typeof e.py[e.at]!=='string'||(e.x!=='tone'&&!e.alt))return;
   var id='dr-'+hash(e.x+':'+e.w);if(seen[id])return;seen[id]=1;
   var w={id:id,k:e.k,x:e.x,w:e.w,c:e.c,at:e.at,py:e.py,alt:e.alt};words.push(w);byId[id]=w;(byX[e.x]=byX[e.x]||[]).push(w);});
  for(var x in byX)byX[x].sort(function(a,b){return a.id<b.id?-1:1;});
  // Each test's first attempt has its own words, set aside from the start: the first ones (in id order) of each sound.
  var reserve={},kept={};
  Object.keys(TESTS).forEach(function(t){var m=TESTS[t].mix;reserve[t]=[];for(var x in m){var l=(byX[x]||[]),got=0;
   for(var i=0;i<l.length&&got<m[x];i++)if(!kept[l[i].id]){kept[l[i].id]=t;reserve[t].push(l[i].id);got++;}}});
  function question(id,f){var w=byId[id];return w?make(w,formOf(id,f||'h')):null;}
  function it(state,id){return state.items[id];}

  // Which test (attempt) a group belongs to, and what the attempt came to: answered (capped at n across devices), right on
  // the first try, whether it passed (90%), soft-passed/settled (80%+ on retake or retake limit reached), and wrongBy.
  function testResult(sessions,t,a){
   var T=TESTS[t],r={t:t,a:a,name:T.name,n:T.n,need:T.need,answered:0,right:0,wrongBy:{},on:0};
   var list=sessions.filter(function(s){return s.plan.t===t&&(s.plan.a||0)===a;}).slice().sort(function(x,y){return x.t-y.t;});
   for(var i=0;i<list.length&&r.answered<r.n;i++){
    var s=list[i],avail=r.n-r.answered,take=Math.min(s.total,avail);
    if(take<=0)continue;
    var wCnt=s.total>0&&take<s.total?Math.min(s.wrong.length,Math.round(s.wrong.length*take/s.total)):Math.min(s.wrong.length,take);
    r.answered+=take;r.right+=Math.max(0,take-wCnt);r.on=Math.max(r.on,s.t);
    for(var j=0;j<wCnt&&j<s.wrong.length;j++){var w=byId[s.wrong[j]];if(w)r.wrongBy[w.x]=(r.wrongBy[w.x]||0)+1;}
   }
   r.done=r.answered>=r.n;
   r.pass=r.done&&r.right*10>=r.answered*9;
   r.softPass=r.done&&!r.pass&&(a>=T.again||(a>0&&r.right*10>=r.answered*8));
   r.settled=r.pass||r.softPass;
   return r;
  }
  // The stations of plan day d, given unsettled tests of the day before and any earlier deferred tests:
  // at most 1 extra station for the single weakest sound, total stations <= 7, and at most 1 test per day (extras defer).
  function planDay(d,failed,deferred){
   var base=(DAYS[d-1]||{st:[]}).st,extra=[],again=[];
   if(failed&&failed.length){
    var bestX='',bestW=-1;
    failed.forEach(function(f){
     var T=TESTS[f.t];
     Object.keys(T.mix).forEach(function(x){
      var w=f.wrongBy[x]||0;
      if(w>bestW){bestW=w;bestX=x;}
     });
     if(f.a<T.again)again.push({k:'t',t:f.t,a:f.a+1});
    });
    if(bestX)extra.push(P([bestX],'h'));
   }
   var practice=base.filter(function(s){return s.k==='p';}),old=base.filter(function(s){return s.k==='o';}),baseTests=base.filter(function(s){return s.k==='t';});
   var allTests=again.concat(deferred||[],baseTests),dayTests=allTests.slice(0,1),nextDeferred=allTests.slice(1);
   var maxOld=Math.max(0,7-extra.length-practice.length-dayTests.length);
   if(old.length>maxOld)old=old.slice(0,maxOld);
   var fill=[];extra.concat(practice).forEach(function(s){s.x.forEach(function(x){if(fill.indexOf(x)<0)fill.push(x);});});
   dayTests.forEach(function(s){Object.keys(TESTS[s.t].mix).forEach(function(x){if(fill.indexOf(x)<0&&x!=='tone')fill.push(x);});});
   POINT.zcs.concat(POINT.nasal,POINT.tone).forEach(function(x){if(fill.length<4&&fill.indexOf(x)<0)fill.push(x);});
   var list=extra.concat(practice,old,dayTests).map(function(s,i){var o={};for(var k in s)o[k]=s[k];o.i=i;if(o.k==='t'){o.a=o.a||0;o.n=TESTS[o.t].n;o.name=TESTS[o.t].name;}else o.n=SIZE;
    if(o.k==='o'&&fill.length)o.fill=fill;return o;});
   return{list:list,deferred:nextDeferred};
  }
  function stations(d,failed,deferred){return planDay(d,failed,deferred).list;}
  // Where the plan stands. day: the plan day being walked (or walked today); list: its stations, each with done; at: the
  // first not yet done; todayDone: that day was finished today (the next one waits for tomorrow); finished: all ten days
  // walked and every legend and graduation passed or settled. tests: every attempt so far, in order.
  function status(state,now){
   var tags=state.sessions.filter(function(s){return s.plan;}),byDay={},today=dayOf(now),tests=[],failed=[],deferred=[],history=[];
   tags.forEach(function(s){(byDay[s.plan.d]=byDay[s.plan.d]||[]).push(s);});
   for(var d=1;d<=MAX_DAY;d++){
    var pd=planDay(d,failed,deferred),list=pd.list,ss=byDay[d]||[],last=0;
    if(d>DAYS.length&&!list.length)return{finished:true,day:d-1,list:[],at:0,todayDone:false,tests:tests,history:history,started:tags.length>0};
    list.forEach(function(st){
     if(st.k==='t'){var r=testResult(ss,st.t,st.a);st.result=r;st.done=r.done;if(r.done)last=Math.max(last,r.on);}
     else{var ok=ss.filter(function(s){return s.plan.s===st.i&&s.plan.c===1;});st.done=ok.length>0;ok.forEach(function(s){last=Math.max(last,s.t);});}});
    var at=0;while(at<list.length&&list[at].done)at++;
    var info={day:d,name:d<=DAYS.length?DAYS[d-1].name:'再挑战',list:list,at:at,boss:BOSS[(d-1)%BOSS.length],tests:tests,history:history,started:tags.length>0};
    if(at<list.length){info.todayDone=false;return info;}
    var on=dayOf(last);
    list.forEach(function(st){if(st.k==='t')tests.push(st.result);});
    history.push({day:d,on:last,tests:list.filter(function(st){return st.k==='t';}).map(function(st){return st.result;})});
    if(on>=today){info.todayDone=true;return info;}
    failed=list.filter(function(st){return st.k==='t'&&!st.result.settled;}).map(function(st){return st.result;});
    deferred=pd.deferred;
   }
   return{finished:true,day:MAX_DAY,list:[],at:0,todayDone:false,tests:tests,history:history,started:true};
  }
  function seenToday(state,id,today){var x=it(state,id);return!!x&&dayOf(x.last)===today;}
  // Words not yet asked, in a fixed order; once a sound has none left, the ones asked longest ago (not today), missed first.
  function fresh(xs,state,used,fromEnd){
   var out=[];xs.forEach(function(x){var l=(byX[x]||[]).filter(function(w){return!kept[w.id]&&!it(state,w.id)&&!used[w.id];});if(fromEnd)l=l.slice().reverse();out.push(l);});
   return out;
  }
  function stale(xs,state,used,today){
   var out=[];xs.forEach(function(x){out.push((byX[x]||[]).filter(function(w){return it(state,w.id)&&!used[w.id]&&!seenToday(state,w.id,today);})
    .sort(function(a,b){var p=it(state,a.id),q=it(state,b.id);return(q.wrong>0?1:0)-(p.wrong>0?1:0)||p.last-q.last;}));});
   return out;
  }
  function deal(lists,n,used,out){
   for(var r=0;out.length<n&&lists.some(function(l){return l.length>r;});r++)
    for(var i=0;i<lists.length&&out.length<n;i++){var w=lists[i][r];if(w&&!used[w.id]){used[w.id]=1;out.push(w.id);}}
   return out;
  }
  // The questions of a station: ids, plus the questions themselves (forms differ by station) to put in the page's index.
  // bank: the app's own questions (for old mistakes); left: how many a test still needs (it may have been started before).
  function queue(st,state,now,bank,left,rng){
   var today=dayOf(now),used={},ids=[],qs={};
   if(st.k==='o'){
    var items=state.items,mine=bank.concat(words.map(function(w){return question(w.id);})),pool=mine.filter(function(q){var x=items[q.id];return x&&!seenToday(state,q.id,today);});
    var cooled=[],eligible=[];
    pool.forEach(function(q){var x=items[q.id],g=x.wrong>=2?STUBBORN_GAP:MISS_GAP;if(x.wrong>0&&now-x.last<g)cooled.push(q);else eligible.push(q);});
    var shaky=eligible.filter(function(q){var x=items[q.id];return x.wrong>0&&x.box<=1;}).sort(function(a,b){
     return(st.skill?(b.skill===st.skill?1:0)-(a.skill===st.skill?1:0):0)||items[a.id].box-items[b.id].box||items[a.id].last-items[b.id].last;});
    var other=eligible.filter(function(q){var x=items[q.id];return x.wrong>0&&x.box>1;}).sort(function(a,b){return items[a.id].box-items[b.id].box||items[a.id].last-items[b.id].last;});
    var rest=eligible.filter(function(q){return!(items[q.id].wrong>0);}).sort(function(a,b){return items[a.id].last-items[b.id].last;});
    var skillCnt={},shakyCap=[],otherCap=[],restCap=[];
    function addOld(q){if(ids.length<SIZE&&!used[q.id]){used[q.id]=1;ids.push(q.id);if(q.drill)qs[q.id]=q;skillCnt[q.skill]=(skillCnt[q.skill]||0)+1;return true;}return false;}
    function dealOld(arr,capOut){
     var by={},order=[],idx={};
     arr.forEach(function(q){if(!by[q.skill]){by[q.skill]=[];order.push(q.skill);}by[q.skill].push(q);idx[q.skill]=0;});
     var keep=true;
     while(keep&&ids.length<SIZE){
      keep=false;
      for(var i=0;i<order.length&&ids.length<SIZE;i++){
       var sk=order[i];
       while(idx[sk]<by[sk].length&&used[by[sk][idx[sk]].id])idx[sk]++;
       if(idx[sk]<by[sk].length&&(skillCnt[sk]||0)<MAX_O_SKILL){addOld(by[sk][idx[sk]++]);keep=true;}
      }
     }
     order.forEach(function(sk){while(idx[sk]<by[sk].length)capOut.push(by[sk][idx[sk]++]);});
    }
    dealOld(shaky,shakyCap);dealOld(other,otherCap);dealOld(rest,restCap);
    // Not enough old mistakes under skill cap (a new copy, the trial mode, or single-skill wrong pool): mix phonemes to fill.
    var fill=st.fill||POINT.zcs.concat(POINT.nasal,POINT.tone),more=[];
    if(ids.length<SIZE){
     var fLists=fresh(fill,state,used,false).concat(stale(fill,state,used,today));
     for(var r=0;ids.length+more.length<SIZE&&fLists.some(function(l){return l.length>r;});r++)
      for(var i=0;i<fLists.length&&ids.length+more.length<SIZE;i++){
       var w=fLists[i][r];
       if(w&&!used[w.id]&&(skillCnt[w.k]||0)<MAX_O_SKILL){used[w.id]=1;more.push(w.id);skillCnt[w.k]=(skillCnt[w.k]||0)+1;}
      }
    }
    more.forEach(function(id){ids.push(id);qs[id]=question(id,'h');});
    if(ids.length<SIZE)shakyCap.concat(otherCap,restCap).forEach(function(q){addOld(q);});
    if(ids.length<SIZE){var more2=[];deal(fresh(fill,state,used,false),SIZE-ids.length,used,more2);deal(stale(fill,state,used,today),SIZE-ids.length,used,more2);more2.forEach(function(id){ids.push(id);qs[id]=question(id,'h');});}
    if(ids.length<SIZE){cooled.sort(function(a,b){return items[a.id].last-items[b.id].last;});cooled.forEach(function(q){addOld(q);});}
    return{ids:ids,qs:qs,old:true};
   }
   if(st.k==='t'){
    var T=TESTS[st.t],n=left==null?T.n:left,mix=Object.keys(T.mix);
    if(!st.a)deal(mix.map(function(x){return reserve[st.t].filter(function(id){return byId[id].x===x&&!it(state,id);}).map(function(id){return byId[id];});}),n,used,ids);
    deal(fresh(mix,state,used,true),n,used,ids);deal(stale(mix,state,used,today),n,used,ids);
    deal(mix.map(function(x){return(byX[x]||[]).filter(function(w){return!used[w.id];});}),n,used,ids);   // last of all: even words seen today
    ids=shuffle(ids,rng);ids.forEach(function(id){qs[id]=question(id,'m');});
    return{ids:ids,qs:qs,test:true};
   }
   deal(fresh(st.x,state,used,false),SIZE,used,ids);deal(stale(st.x,state,used,today),SIZE,used,ids);
   deal(st.x.map(function(x){return(byX[x]||[]).filter(function(w){return!used[w.id];});}),SIZE,used,ids);
   if(st.x.length>1)ids=shuffle(ids,rng);
   ids.forEach(function(id){qs[id]=question(id,st.f);});
   return{ids:ids,qs:qs};
  }
  // After a wrong answer at a practice station: another new word with the same sound, asked the same way.
  function followUp(q,state,used,now,f){
   var w=byId[q.id];if(!w)return null;
   var l=fresh([w.x],state,used,false)[0];if(!l.length)l=stale([w.x],state,used,dayOf(now))[0];
   return l.length?question(l[0].id,f||(q.spell?'s':(q.mute||q.manualAudio)?'k':'h')):null;
  }
  // For the parent: how each sound went, first answers only (a word is asked once, unless it comes back as an old mistake).
  function points(state){
   return Object.keys(NAME).filter(function(x){return byX[x];}).map(function(x){var seen=0,right=0;
    byX[x].forEach(function(w){var i=it(state,w.id);if(i){seen++;if(i.wrong===0)right++;}});
    return{x:x,name:NAME[x],words:byX[x].length,seen:seen,right:right};});
  }
  // The tag the page puts on a finished group of the plan (before it is saved): which day, which station, walked to the
  // end or left early; a test's name and attempt.
  function tag(st,station,complete){var o={d:st.day,s:station.i};if(complete)o.c=1;if(station.k==='t'){o.t=station.t;o.a=station.a||0;}return o;}
  function makeDraft(st,station,ids,now){
   return{v:1,d:st.day,s:station.i,t:station.t,a:station.a||0,ids:ids.slice(),idx:0,wrong:[],startedAt:now,updatedAt:now};
  }
  function stepDraft(draft,id,ok,now){
   if(!draft)return null;
   var idx=Math.min(draft.ids.length,(draft.idx||0)+1),wrong=(draft.wrong||[]).slice();
   if(!ok&&wrong.indexOf(id)<0)wrong.push(id);
   return{v:1,d:draft.d,s:draft.s,t:draft.t,a:draft.a||0,ids:draft.ids.slice(),idx:idx,wrong:wrong,startedAt:draft.startedAt||now,updatedAt:now};
  }
  function matchDraft(draft,st,station,left){
   if(!draft||draft.v!==1||!st||!station||station.k!=='t')return false;
   var want=left==null?station.n:left;
   if(draft.d!==st.day||draft.s!==station.i||draft.t!==station.t||(draft.a||0)!==(station.a||0))return false;
   if(!Array.isArray(draft.ids)||draft.ids.length!==want||draft.idx<0||draft.idx>draft.ids.length)return false;
   return draft.ids.every(function(id){return!!byId[id];});
  }
  function resumeDraft(draft){
   var ids=draft.ids.slice(),idx=draft.idx||0,seen={},first={},wrongMap={},qs={};
   (draft.wrong||[]).forEach(function(id){wrongMap[id]=1;});
   for(var i=0;i<idx;i++){var id=ids[i];seen[id]=1;first[id]=!wrongMap[id];}
   ids.forEach(function(id){qs[id]=question(id,'m');});
   return{ids:ids,queue:ids.slice(idx),seen:seen,first:first,wrong:(draft.wrong||[]).slice(),total:ids.length,startedAt:draft.startedAt||0,qs:qs};
  }
  return{tag:tag,words:words,byId:byId,reserve:reserve,question:question,status:status,queue:queue,followUp:followUp,points:points,stations:stations,
   makeDraft:makeDraft,stepDraft:stepDraft,matchDraft:matchDraft,resumeDraft:resumeDraft,
   all:words.map(function(w){return question(w.id);})};
 }
 // Which sound a missed question was about, for the pronunciation clips: a drill word knows it; a bank question tells by
 // the option chosen (only flat/curled tongue and front/back nasals have clips).
 var FLIP={z:'z-zh',zh:'z-zh',c:'c-ch',ch:'c-ch',s:'s-sh',sh:'s-sh',an:'an-ang',ang:'an-ang',ian:'an-ang',iang:'an-ang',uan:'an-ang',uang:'an-ang',en:'en-eng',eng:'en-eng','in':'in-ing',ing:'in-ing'};
 function contrast(q,pick){
  if(!q)return null;if(q.x)return q.x==='tone'?null:q.x;
  var right=q.options&&q.options[q.answer],other=pick!=null&&pick!==q.answer?q.options[pick]:null;
  if(typeof right!=='string'||typeof other!=='string')return null;
  var ra=right.split(/\s+/),rb=other.split(/\s+/);   // a listening question's options are whole words: the syllable that differs
  if(ra.length===rb.length&&ra.length>1)for(var i=0;i<ra.length;i++)if(ra[i]!==rb[i]){right=ra[i];other=rb[i];break;}
  var a=Q.parse(right),b=Q.parse(other);
  if(a.ini!==b.ini&&FLIP[a.ini]&&FLIP[a.ini]===FLIP[b.ini])return FLIP[a.ini];
  if(a.fin!==b.fin&&FLIP[a.fin]&&FLIP[a.fin]===FLIP[b.fin])return FLIP[a.fin];
  return null;
 }
 // The clips for each sound (family copies only: tools/pinyin-pron-cut.sh makes them, the build lists the ones it has in
 // pinyin-pron.js). The pair first (the two heard one after the other), then a teacher's explanation.
 var PRON={'z-zh':['zcs-z-zh','ex-zcs','ex-flat','ex-curl'],'c-ch':['zcs-c-ch','ex-zcs'],'s-sh':['zcs-s-sh','zcs-s','ex-zcs'],
  'an-ang':['nas-an-ang','ex-nasal','ex-back'],'en-eng':['nas-en-eng','ex-nasal'],'in-ing':['nas-in-ing','ex-in-ing','ex-nasal']};
 var PRON_NAME={'zcs-z-zh':'z 和 zh 对比','zcs-c-ch':'c 和 ch 对比','zcs-s-sh':'s 和 sh 对比','zcs-s':'s 怎么发','ex-zcs':'平舌翘舌讲解','ex-flat':'平舌怎么发','ex-curl':'翘舌怎么发',
  'nas-an-ang':'an 和 ang 对比','nas-en-eng':'en 和 eng 对比','nas-in-ing':'in 和 ing 对比','ex-nasal':'前后鼻音讲解','ex-back':'后鼻音怎么发','ex-in-ing':'in 和 ing 讲解'};
 function clips(x,have){if(!x||!PRON[x]||!Array.isArray(have))return[];return PRON[x].filter(function(n){return have.indexOf(n)>=0;}).map(function(n){return{name:n,label:PRON_NAME[n],src:'pron/'+n+'.mp4'};});}
 function readDraft(storage){
  try{
   var s=storage&&storage.getItem?storage.getItem(DRAFT_KEY):'';
   if(!s)return null;
   var d=JSON.parse(s);
   if(!d||typeof d!=='object'||d.v!==1||!Number.isInteger(d.d)||!Number.isInteger(d.s)||typeof d.t!=='string'||!TESTS[d.t]||!Array.isArray(d.ids)||!d.ids.length)return null;
   var ids=d.ids.filter(function(id){return typeof id==='string';});
   if(ids.length!==d.ids.length)return null;
   var a=Number.isInteger(d.a)&&d.a>=0?d.a:0,idx=Number.isInteger(d.idx)?d.idx:0;
   if(idx<0||idx>ids.length)return null;
   var wrong=Array.isArray(d.wrong)?d.wrong.filter(function(id){return typeof id==='string';}):[];
   return{v:1,d:d.d,s:d.s,t:d.t,a:a,ids:ids,idx:idx,wrong:wrong,startedAt:typeof d.startedAt==='number'?d.startedAt:0,updatedAt:typeof d.updatedAt==='number'?d.updatedAt:0};
  }catch(e){return null;}
 }
 function writeDraft(storage,draft){
  if(!storage||!storage.setItem||!draft)return false;
  try{storage.setItem(DRAFT_KEY,JSON.stringify(draft));return true;}catch(e){return false;}
 }
 function clearDraft(storage){
  if(!storage)return false;
  try{
   if(typeof storage.removeItem==='function')storage.removeItem(DRAFT_KEY);
   else if(typeof storage.setItem==='function')storage.setItem(DRAFT_KEY,'');
   return true;
  }catch(e){return false;}
 }
 root.PinyinPlan={engine:engine,make:make,TESTS:TESTS,DAYS:DAYS,POINT:POINT,NAME:NAME,SIZE:SIZE,dayOf:dayOf,hash:hash,contrast:contrast,clips:clips,PRON:PRON,DRAFT_KEY:DRAFT_KEY,readDraft:readDraft,writeDraft:writeDraft,clearDraft:clearDraft};
})(typeof globalThis!=='undefined'?globalThis:this);
