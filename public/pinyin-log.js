// Keep everything: one record per answer (what was asked, what was picked, how long it took, how often the sound was
// replayed). The browser keeps the newest CAP records; inside the Android app every record also goes to the shell, which
// appends it to a file that is never trimmed. Sending home is pinyin-sync.js's job, not this file's.
(function(root){
 'use strict';
 var KEY='happy-pinyin-log-v1',CAP=20000;
 function event(q,pick,x){
  var e={t:x.now,sid:x.sid,mode:x.mode,id:q.id,ty:q.type||q.kind||'click',sk:q.skill,le:q.lesson||0,pick:x.pickText!=null?x.pickText:q.options[pick],ans:q.options[q.answer],ok:(x.ok!=null?x.ok:pick===q.answer)?1:0,ms:x.ms,plays:x.plays,nth:x.nth};
  if(x.form)e.fm=x.form;   // 'build': put together from initial, final and tone instead of picked from a list
  if(x.trial)e.trial=1;   // a grown-up trying the app out: never the child's record
  return e;
 }
 function read(storage){
  try{var a=JSON.parse(storage.getItem(KEY));return Array.isArray(a)?a:[];}catch(e){return[];}
 }
 function append(storage,ev,native){
  try{if(native&&native.log)native.log(JSON.stringify(ev));}catch(e){}
  try{var a=read(storage);a.push(ev);if(a.length>CAP)a=a.slice(a.length-CAP);storage.setItem(KEY,JSON.stringify(a));}catch(e){}
 }
 function exportText(storage,state,now){var o={format:'happy-pinyin-export-1',exportedAt:now,state:state,log:read(storage)};if(state&&state.trial===true)o.trial=true;return JSON.stringify(o);}
 root.PinyinLog={KEY:KEY,CAP:CAP,event:event,read:read,append:append,exportText:exportText};
})(typeof globalThis!=='undefined'?globalThis:this);
