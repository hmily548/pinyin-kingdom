// Sending the records home (web copy only): every answer waits in an outbox in this browser until the family's server
// has confirmed it, so a dropped connection loses nothing. One request at a time, oldest first, in batches.
// The page works without this: with no window.HappySync (the apps, a double-clicked file) nothing is ever sent.
(function(root){
 'use strict';
 var KEY='happy-pinyin-outbox-v1',DEV='happy-pinyin-device-v1',CAP=5000,BATCH=200,busy=false,wait=null;
 function box(storage){try{var a=JSON.parse(storage.getItem(KEY));return Array.isArray(a)?a:[];}catch(e){return[];}}
 function put(storage,a){try{storage.setItem(KEY,JSON.stringify(a));}catch(e){}}
 function queue(storage,ev){var a=box(storage);a.push(ev);if(a.length>CAP)a=a.slice(a.length-CAP);put(storage,a);}
 function pending(storage){return box(storage).length;}
 // A random name for this browser, so the server can tell the phone from the tablet. Not a person's name.
 function device(storage,rnd){
  var d='';try{d=storage.getItem(DEV)||'';}catch(e){}
  if(/^[a-z0-9]{8,32}$/.test(d))return d;
  var abc='abcdefghijklmnopqrstuvwxyz0123456789';d='';rnd=rnd||Math.random;
  for(var i=0;i<12;i++)d+=abc.charAt(Math.floor(rnd()*abc.length));
  try{storage.setItem(DEV,d);}catch(e){}
  return d;
 }
 // o: {post(text,cb(err,reply)), device, state (or null), done(reply), fail(err)}
 // One request at a time. A send that carries the progress, asked for while another is on its way (the end of a group right
 // after its last answer), is not dropped: it goes as soon as that one is answered.
 function flush(storage,o){
  if(busy){if(o.state)wait=o;return;}
  var a=box(storage).slice(0,BATCH);
  if(!a.length&&!o.state)return;
  var body={device:o.device,events:a};if(o.state)body.state=o.state;if(o.have)body.have=o.have;
  busy=true;
  o.post(JSON.stringify(body),function(err,r){
   busy=false;var w=wait;wait=null;
   if(err||!r||!r.ok){var e=err||new Error('refused');if(o.fail)o.fail(e);if(w&&w.fail&&w.fail!==o.fail)w.fail(e);return;}
   put(storage,box(storage).slice(a.length));
   if(o.done)o.done(r);
   if(w)flush(storage,w);
   else if(box(storage).length)flush(storage,{post:o.post,device:o.device,state:null,done:o.done,fail:o.fail});
  });
 }
 // Parent's switch inside one installed copy: trying it out (records marked, kept apart, never the child's) or the
 // child's practice. Trying out ends by itself after two hours, so a forgotten switch cannot swallow real practice.
 // door: true on the trial door of the server, which is always trial.
 var MODE='happy-pinyin-mode',TRIAL_FOR=2*3600000;
 // home: the full address of the family's door, given only to an installed copy (its pages are files inside the app).
 function mode(storage,now,door,home){
  home=typeof home==='string'?home:'';
  if(door)return{trial:true,url:home+'api/sync',switched:false};
  var t=0;try{t=Number(storage.getItem(MODE))||0;}catch(e){}
  var on=t>0&&now-t<=TRIAL_FOR;
  if(t&&!on)try{storage.setItem(MODE,'0');}catch(e){}
  return{trial:on,url:home+(on?'try/api/sync':'api/sync'),switched:on};
 }
 function setMode(storage,trial,now){try{storage.setItem(MODE,trial?String(now):'0');}catch(e){}}
 // An installed copy that could not send before: put its kept answers in front of the outbox, once. Trial answers never.
 var FILLED='happy-pinyin-backfill-v1';
 function backfill(storage,events){
  try{if(storage.getItem(FILLED))return 0;}catch(e){return 0;}
  var old=(Array.isArray(events)?events:[]).filter(function(e){return e&&typeof e==='object'&&typeof e.t==='number'&&!e.trial;});
  var a=old.concat(box(storage));if(a.length>CAP)a=a.slice(a.length-CAP);put(storage,a);
  try{storage.setItem(FILLED,'1');}catch(e){}
  return old.length;
 }
 // Task packs made at home come back with the answer to a send: keep the valid ones this copy does not have yet.
 // key: where this copy keeps imported packs; builtIn: keys of the packs it was built with. Returns how many were kept.
 function keep(storage,key,packs,valid,builtIn){
  if(!Array.isArray(packs))return 0;var a;try{a=JSON.parse(storage.getItem(key));}catch(e){a=null;}if(!Array.isArray(a))a=[];
  var had={},n=0;(builtIn||[]).forEach(function(k){had[k]=1;});a.forEach(function(p){if(p&&p.key)had[p.key]=1;});
  packs.forEach(function(p){if(!valid(p)||had[p.key])return;had[p.key]=1;a.push(p);n++;});
  if(n)try{storage.setItem(key,JSON.stringify(a));}catch(e){return 0;}
  return n;
 }
 root.PinyinSync={keep:keep,backfill:backfill,mode:mode,setMode:setMode,KEY:KEY,CAP:CAP,BATCH:BATCH,queue:queue,pending:pending,device:device,flush:flush};
})(typeof globalThis!=='undefined'?globalThis:this);
