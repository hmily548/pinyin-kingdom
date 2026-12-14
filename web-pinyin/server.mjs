#!/usr/bin/env node
// 拼音王国 on the web: the same page for a phone or tablet away from home, behind a secret link.
//   /<token>/            the child's door   → records go to <data>/child/
//   /<token>/try/        the trial door     → a grown-up trying it out; records go to <data>/trial/, never to child/
//   /<token>/board.html   the handwriting board for the iPad; POST /<token>/api/board (a JPEG) keeps the newest picture of it
//                          in <board>/latest.jpg, where the study desk reads it. Not behind the trial door.
//   /<token>/[try/]api/sync   POST {device, events[], state?} → appends the events, merges the progress, answers with the merged progress
//   /g/<CODE>/api/check|sync|feedback   the door of the trial copy given to other families (guest.mjs): no family link,
//                          an invite code instead, each code bound to at most two devices. Records go to <data>/guest/<CODE>/,
//                          never near child/ or trial/; no task packs; its own small daily budget. Shut while there are no codes.
// The record here is the one true record, and a device can only add to it: an answer already kept (same device, group,
// moment and question: a retry after a lost reply) is kept once; a merge that would make any count smaller (questions,
// learned, right answers, groups) is refused and noted in refused.jsonl, and so is anything sent while the record on disk
// cannot be read: that file is left for a person to look at, never written over. The answers still go in either way.
// Append-only log, one JSON line per answer. Nothing can be read back except the merged progress, and only with the link.
// Runs on the family's own machine behind its tunnel; binds to 127.0.0.1.
import http from 'node:http';
import vm from 'node:vm';
import {timingSafeEqual} from 'node:crypto';
import {readFileSync,existsSync,mkdirSync,appendFileSync,writeFileSync,renameSync,statSync,readdirSync,createReadStream} from 'node:fs';
import {join,resolve,extname} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {CODE,admit} from './guest.mjs';

const TYPES={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.mp3':'audio/mpeg','.mp4':'video/mp4','.png':'image/png','.webmanifest':'application/manifest+json','.webp':'image/webp','.json':'application/json; charset=utf-8'};
const CSP="default-src 'self'; script-src 'self'; style-src 'self'; media-src 'self' blob:; connect-src 'self'; img-src 'self' data:; base-uri 'none'; form-action 'none'";
const FILE=/^(pinyin-audio\/[A-Za-z0-9_-]+\.mp3|pokemon\/\d+(\.v\d+\.mp4|\.png)|pron\/[a-z-]+\.mp4|(kingdom|pinyin|board|reading)[A-Za-z0-9._-]*)$/;   // only the app's own files, its clips and the pokemon rewards, never anything else in the folder
const DEVICE=/^[a-z0-9]{8,32}$/;
// The family's own picture books (made by tools/books-prepare.mjs), from a folder outside the app, only when one is given
// (HAPPY_BOOKS_DIR, set on the home server alone): never copied into www, never in an app package, never on a cloud copy.
const BOOK=/^books\/(phonemes\/[a-z0-9_]{1,10}\.mp3|say\/(index\.json|[a-z0-9]{1,20}\.mp3)|[a-z0-9]{2,12}\/(index\.json|dict\.json|words\.json|clipqc\.json|[a-z0-9-]{1,20}\/(book\.json|cover\.webp|s\d{2}\.webp|audio\.mp3)))$/,VIDEO=/^videos\/[a-z0-9-]{1,40}\.mp4$/;

// packs: a folder of task packs made at home (the desk's confirmed mistakes, pinyin-bridge.mjs). A copy that says which
// packs it has (have: [keys]) is given the ones it lacks with the answer to its send; trial packs and oversized ones never.
export function createApp({www,data,token,now=()=>Date.now(),maxBody=2*1024*1024,maxEvents=500,maxDay=50*1024*1024,packs=join(data,'..','packs'),maxPack=600*1024,maxPacks=100,maxMissIps=4096,board=join(data,'..','..','board'),maxBoard=1500*1024,maxGuestDay=5*1024*1024,maxFeedback=2000,only=null,merge=null,books=null,readingData=join(data,'..','..','reading','web'),readingPacks=join(readingData,'..','packs')}){
 if(!/^[A-Za-z0-9_-]{16,80}$/.test(token||''))throw new Error('token: 16 to 80 letters, digits, - or _');
 const root=resolve(www),box=vm.createContext({});
 vm.runInContext(readFileSync(join(root,'pinyin-core.js'),'utf8'),box,{filename:'pinyin-core.js'});
 const C=box.PinyinCore,want=Buffer.from(token),mergeInto=merge||((a,b)=>C.mergeState(a,b));
 // 牛津树小书房's records (reading.html): the same kind of log and merged progress, in their own folder, with their own merge.
 let RC=null;if(existsSync(join(root,'reading-core.js'))){const rb=vm.createContext({});vm.runInContext(readFileSync(join(root,'reading-core.js'),'utf8'),rb,{filename:'reading-core.js'});RC=rb.ReadingCore;}
 const KINDS={sync:{dir:data,core:C,merge:mergeInto,packs,fmt:'happy-pinyin-pack-1'},
  reading:RC&&{dir:readingData,core:RC,merge:(a,b)=>RC.mergeState(a,b),packs:readingPacks,fmt:'happy-reading-pack-1'}};
 // answers already kept, per door: read once from this month's and last month's logs, then kept up to date
 const kept={};
 // 拼音王国's answers carry sid and id; 牛津树's events carry neither, and two of them can share a millisecond (the last
 // quiz answer and 读完), so theirs are told apart by the whole event (whole: true).
 const keyOf=(dev,ev,whole)=>whole?dev+'|'+JSON.stringify(ev):dev+'|'+(typeof ev.sid==='string'?ev.sid:'')+'|'+ev.t+'|'+(typeof ev.id==='string'?ev.id:'');
 function keptIn(dir,d,whole){
  if(kept[dir])return kept[dir];
  const set=new Set(),months=[new Date(d.getFullYear(),d.getMonth()-1,1),d].map(x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0'));
  for(const m of months){let text='';try{text=readFileSync(join(dir,'log-'+m+'.jsonl'),'utf8');}catch{continue;}
   for(const line of text.split('\n')){if(!line)continue;try{const x=JSON.parse(line);if(x&&x.ev&&typeof x.ev.t==='number')set.add(keyOf(x.dev,x.ev,whole));}catch{}}}
  return kept[dir]=set;
 }
 function note(dir,obj){try{mkdirSync(dir,{recursive:true,mode:0o700});appendFileSync(join(dir,'refused.jsonl'),JSON.stringify(obj)+'\n',{mode:0o600});}catch{}}
 const budget={home:{day:'',bytes:0,max:maxDay},guest:{day:'',bytes:0,max:maxGuestDay}};   // a guest can never use up the family's day
 const head=(extra)=>({'X-Robots-Tag':'noindex, nofollow','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff',...extra});
 const send=(res,code,body,extra={})=>{res.writeHead(code,head(extra));res.end(body);};
 const json=(res,code,obj)=>send(res,code,JSON.stringify(obj),{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
 const pad=n=>String(n).padStart(2,'0');

 const packDate=f=>{const m=/(\d{4}-\d{2}-\d{2}(?:-\d{6})?)/.exec(f);return m?m[1]:'';};
 function readDismissed(dir){
  try{const d=JSON.parse(readFileSync(join(dir,'dismissed-packs.json'),'utf8'));return Array.isArray(d)?d.filter(x=>typeof x==='string'):[];}catch{return[];}
 }
 function dismissCurrentPacks(dir,K){
  const cur=new Set(readDismissed(dir));
  try{
   for(const f of readdirSync(K.packs)){
    if(!f.endsWith('.json'))continue;
    try{
     const st=statSync(join(K.packs,f));if(!st.isFile()||st.size>maxPack)continue;
     const p=JSON.parse(readFileSync(join(K.packs,f),'utf8'));
     if(p&&typeof p==='object'&&p.format===K.fmt&&typeof p.key==='string'&&/^[A-Za-z0-9_-]{1,60}$/.test(p.key)&&p.trial!==true&&!(p.carry&&p.carry.trial===true))cur.add(p.key);
    }catch{}
   }
  }catch{}
  const tmp=join(dir,'dismissed-packs.json.tmp');
  writeFileSync(tmp,JSON.stringify([...cur]),{mode:0o600});renameSync(tmp,join(dir,'dismissed-packs.json'));
 }
 function lacking(have,K,dismissed=[]){
  const out=[],packs=K.packs;let entries=[];
  try{
   for(const f of readdirSync(packs)){
    if(!f.endsWith('.json'))continue;
    try{const st=statSync(join(packs,f));if(st.isFile()&&st.size<=maxPack)entries.push({f,mtime:st.mtimeMs,date:packDate(f)});}catch{}
   }
  }catch{return out;}
  entries.sort((a,b)=>{
   if(a.date&&b.date&&a.date!==b.date)return b.date>a.date?1:-1;
   if(b.mtime!==a.mtime)return b.mtime-a.mtime;
   return b.f.localeCompare(a.f,undefined,{numeric:true});
  });
  for(const e of entries){if(out.length>=maxPacks)break;
   try{const p=JSON.parse(readFileSync(join(packs,e.f),'utf8'));
    if(p&&typeof p==='object'&&p.format===K.fmt&&typeof p.key==='string'&&/^[A-Za-z0-9_-]{1,60}$/.test(p.key)&&p.trial!==true&&!(p.carry&&p.carry.trial===true)&&!have.includes(p.key)&&!dismissed.includes(p.key))out.push(p);}catch{}}
  return out;
 }
 // K: which records (KINDS.sync, the pinyin; KINDS.reading, 牛津树). guest: {dir} for the trial copy of another family
 // (already admitted, pinyin only): its own record, no packs, its own budget.
 function sync(res,trial,text,K,guest=null){
  let b;try{b=JSON.parse(text);}catch{return json(res,400,{ok:false,error:'json'});}
  if(!b||typeof b!=='object'||!DEVICE.test(b.device||'')||!Array.isArray(b.events))return json(res,400,{ok:false,error:'shape'});
  if(b.events.length>maxEvents)return json(res,413,{ok:false,error:'too many'});
  const t=now(),d=new Date(t),dir=guest?guest.dir:join(K.dir,trial?'trial':'child'),bud=guest?budget.guest:budget.home,core=K.core;
  const today=d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
  if(today!==bud.day){bud.day=today;bud.bytes=0;}
  const file=join(dir,'state.json'),there=existsSync(file);
  let cur=core.load('null'),readable=true;
  if(there){const raw=readFileSync(file,'utf8');let j=null;try{j=JSON.parse(raw);}catch{}
   if(j&&typeof j==='object'&&!Array.isArray(j))cur=core.load(raw);else readable=false;}
  if(trial)cur.trial=true;
  const curEpoch=(readable&&typeof cur.epoch==='number'&&cur.epoch>0)?cur.epoch:0;
  const fromEpoch=(b.state&&typeof b.state==='object'&&!Array.isArray(b.state)&&typeof b.state.epoch==='number'&&b.state.epoch>0)?b.state.epoch:0;
  const staleReading=K===KINDS.reading&&curEpoch>0&&fromEpoch<curEpoch;
  let out='',stored=0,refused=0,dup=0;const whole=K!==KINDS.sync,seen=keptIn(dir,d,whole),fresh=[];
  for(const ev of b.events){
   const ok=ev&&typeof ev==='object'&&!Array.isArray(ev)&&typeof ev.t==='number'&&JSON.stringify(ev).length<=2000;
   if(!ok||(!trial&&!guest&&ev.trial)||(staleReading&&ev.t<curEpoch)){refused++;continue;}      // trial or pre-reset stale answers never enter the log
   if(trial)ev.trial=1;
   const k=keyOf(b.device,ev,whole);if(seen.has(k)){dup++;continue;}
   fresh.push(k);seen.add(k);
   out+=JSON.stringify({at:t,dev:b.device,ev})+'\n';stored++;
  }
  if(bud.bytes+out.length>bud.max){fresh.forEach(k=>seen.delete(k));return json(res,429,{ok:false,error:'full for today'});}
  const given=b.state&&typeof b.state==='object'&&!Array.isArray(b.state)&&(trial||guest||b.state.trial!==true);
  let stateRefused=!!b.state&&!given;                      // trial progress never enters the child's progress
  if(out||(given&&!staleReading)){
   mkdirSync(join(dir,'devices'),{recursive:true,mode:0o700});
   if(out){try{appendFileSync(join(dir,'log-'+today.slice(0,7)+'.jsonl'),out,{mode:0o600});}catch(e){fresh.forEach(k=>seen.delete(k));throw e;}bud.bytes+=out.length;}
   if(given&&!staleReading){
    const from=core.load(JSON.stringify(b.state));if(trial)from.trial=true;
    writeFileSync(join(dir,'devices',b.device+'.json'),JSON.stringify({at:t,state:from}),{mode:0o600});
    if(!readable){stateRefused=true;note(dir,{at:t,dev:b.device,why:'state.json cannot be read; left as it is'});}
    else{
     const next=core.load(JSON.stringify(cur));if(trial)next.trial=true;
     const changed=K.merge(next,from),smaller=core.shrinks?core.shrinks(cur,next):[];
     if(smaller.length){stateRefused=true;note(dir,{at:t,dev:b.device,why:'would make smaller: '+smaller.join(', '),before:core.progress(cur),after:core.progress(next)});}
     else if(changed||!there){
      cur=next;const tmp=join(dir,'state.json.tmp');writeFileSync(tmp,JSON.stringify(cur),{mode:0o600});renameSync(tmp,file);
     }
    }
   }
  }
  const reply={ok:true,stored,dup,refused,stateRefused,state:readable?cur:null};
  if(!guest&&Array.isArray(b.have))reply.packs=lacking(b.have.filter(k=>typeof k==='string'),K,readDismissed(dir));
  json(res,200,reply);
 }

 function body(req,res,max,then){
  let size=0;const parts=[];let over=false;
  req.on('data',c=>{size+=c.length;if(size>max){over=true;parts.length=0;}else if(!over)parts.push(c);});
  req.on('end',()=>over?json(res,413,{ok:false,error:'too big'}):then(Buffer.concat(parts).toString('utf8')));
  req.on('error',()=>{});
 }
 // The trial copy's door. The code is checked before anything is read; every call is checked again (a code switched off,
 // or a third device, is refused at once). Refusals are JSON with ok:false and error: closed, unknown, off, full.
 const missByIp=new Map(),ipLimit=Math.max(1,maxMissIps);
 const isLoopback=ip=>ip==='127.0.0.1'||ip==='::1'||ip==='::ffff:127.0.0.1';
 function clientIp(req){
  const ra=String(req.socket&&req.socket.remoteAddress||'');
  if(isLoopback(ra)){
   const xr=typeof req.headers['x-real-ip']==='string'?req.headers['x-real-ip'].split(',')[0].trim():'';
   const xff=typeof req.headers['x-forwarded-for']==='string'?req.headers['x-forwarded-for'].split(',')[0].trim():'';
   if(xr)return xr.slice(0,128);
   if(xff)return xff.slice(0,128);
  }
  return(ra.startsWith('::ffff:')?ra.slice(7):ra||'unknown').slice(0,128);
 }
 function sweepMisses(hour){
  for(const[k,v]of missByIp)if(v.hour!==hour||v.count<=0)missByIp.delete(k);
  while(missByIp.size>=ipLimit){const oldest=missByIp.keys().next().value;if(oldest===undefined)break;missByIp.delete(oldest);}
 }
 function guestDoor(req,res,g){
  res.setHeader('Access-Control-Allow-Origin','*');
  if(only||!g||!CODE.test(g[1]))return send(res,404,'');
  if(req.method==='OPTIONS')return send(res,204,'',{'Access-Control-Allow-Methods':'POST','Access-Control-Allow-Headers':'Content-Type','Access-Control-Max-Age':'86400'});
  if(req.method!=='POST')return send(res,405,'',{Allow:'POST'});
  const hour=Math.floor(now()/3600000),ip=clientIp(req),rec=missByIp.get(ip);
  if(rec&&rec.hour!==hour)missByIp.delete(ip);
  else if(rec&&rec.count>=60)return json(res,429,{ok:false,error:'later'});          // someone guessing codes
  const code=g[1],what=g[2];
  body(req,res,what==='feedback'?16*1024:maxBody,text=>{
   let b;try{b=JSON.parse(text);}catch{return json(res,400,{ok:false,error:'json'});}
   if(!b||typeof b!=='object'||!DEVICE.test(b.device||''))return json(res,400,{ok:false,error:'shape'});
   const a=admit(data,code,b.device,now());
   if(!a.ok){
    if(a.error==='unknown'){
     const h=Math.floor(now()/3600000);let e=missByIp.get(ip);
     if(!e||e.hour!==h){if(missByIp.size>=ipLimit)sweepMisses(h);e={hour:h,count:0};}
     e.count++;missByIp.delete(ip);missByIp.set(ip,e);
    }
    return json(res,a.error==='closed'?404:403,{ok:false,error:a.error});
   }
   const dir=join(data,'guest',code);
   if(what==='check')return json(res,200,{ok:true,used:a.entry.devices.length,max:a.entry.max||2});
   if(what==='sync')return sync(res,false,text,KINDS.sync,{dir});
   const t=typeof b.text==='string'?b.text.trim().slice(0,maxFeedback):'';
   if(!t)return json(res,400,{ok:false,error:'empty'});
   const bud=budget.guest,d=new Date(now()),today=d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
   if(today!==bud.day){bud.day=today;bud.bytes=0;}
   const line=JSON.stringify({at:now(),dev:b.device,text:t})+'\n';
   if(bud.bytes+line.length>bud.max)return json(res,429,{ok:false,error:'full for today'});
   try{mkdirSync(dir,{recursive:true,mode:0o700});appendFileSync(join(dir,'feedback.jsonl'),line,{mode:0o600});}catch{return json(res,500,{ok:false});}
   bud.bytes+=line.length;json(res,200,{ok:true});
  });
 }

 return http.createServer((req,res)=>{
  let path;try{path=decodeURIComponent(new URL(req.url,'http://x').pathname);}catch{return send(res,404,'');}
  if(path==='/healthz')return send(res,200,'ok',{'Content-Type':'text/plain'});
  if(path==='/robots.txt')return send(res,200,'User-agent: *\nDisallow: /\n',{'Content-Type':'text/plain'});
  const g=/^\/g\/([^/]+)\/api\/(check|sync|feedback)$/.exec(path);
  if(g||path.startsWith('/g/'))return guestDoor(req,res,g);
  const m=/^\/([^/]+)(\/.*)?$/.exec(path),got=Buffer.from(m?m[1]:'');
  if(!m||got.length!==want.length||!timingSafeEqual(got,want))return send(res,404,'');
  let rest=m[2];
  if(rest===undefined)return only?send(res,404,''):send(res,301,'',{Location:'/'+token+'/'});
  if(rest==='/try')return only?send(res,404,''):send(res,301,'',{Location:'/'+token+'/try/'});
  const trial=rest.startsWith('/try/');rest=rest.slice(trial?5:1);
  // The home-network door (only:'board'): the handwriting board and its picture, nothing of 拼音王国 and no records.
  if(only==='board'&&(trial||!(rest==='api/board'||/^board[A-Za-z0-9._-]*$/.test(rest))))return send(res,404,'');
  if(rest==='api/sync'||rest==='api/reading'){
   const K=KINDS[rest.slice(4)];if(!K)return send(res,404,'');
   // The installed app's pages are files inside the app: to its browser this server is another site, so say it may call.
   // Only this one address, and still only behind the secret link.
   res.setHeader('Access-Control-Allow-Origin','*');
   if(req.method==='OPTIONS')return send(res,204,'',{'Access-Control-Allow-Methods':'POST','Access-Control-Allow-Headers':'Content-Type','Access-Control-Max-Age':'86400'});
   if(req.method!=='POST')return send(res,405,'',{Allow:'POST'});
   let size=0;const parts=[];let over=false;
   req.on('data',c=>{size+=c.length;if(size>maxBody){over=true;parts.length=0;}else if(!over)parts.push(c);});
   req.on('end',()=>over?json(res,413,{ok:false,error:'too big'}):sync(res,trial,Buffer.concat(parts).toString('utf8'),K));
   req.on('error',()=>{});
   return;
  }
  if(rest==='api/reading/reset'){
   const K=KINDS.reading;if(!K)return send(res,404,'');
   res.setHeader('Access-Control-Allow-Origin','*');
   if(req.method==='OPTIONS')return send(res,204,'',{'Access-Control-Allow-Methods':'POST','Access-Control-Allow-Headers':'Content-Type','Access-Control-Max-Age':'86400'});
   if(req.method!=='POST')return send(res,405,'',{Allow:'POST'});
   return body(req,res,64*1024,text=>{
    let b;try{b=JSON.parse(text);}catch{return json(res,400,{ok:false,error:'json'});}
    const act=b&&typeof b==='object'?b.action:null;
    const okBook=typeof b.bookId==='string'&&/^[a-z0-9-]{1,20}$/.test(b.bookId);
    if(act!=='reset-all'&&act!=='clear-boss'&&!(act==='unmark-book'&&okBook))return json(res,400,{ok:false,error:'shape'});
    const t=now(),dir=join(K.dir,trial?'trial':'child'),file=join(dir,'state.json');
    mkdirSync(dir,{recursive:true,mode:0o700});
    let cur=RC.load('null');
    if(existsSync(file)){
     const raw=readFileSync(file,'utf8');
     let bak=join(dir,'state.json.bak-'+t);
     if(existsSync(bak))bak=join(dir,'state.json.bak-'+t+'-'+Math.random().toString(36).slice(2,6));
     try{writeFileSync(bak,raw,{mode:0o600});}catch{}
     let j=null;try{j=JSON.parse(raw);}catch{}
     if(j&&typeof j==='object'&&!Array.isArray(j))cur=RC.load(raw);
    }
    if(act==='reset-all'){cur=RC.resetState(cur,t);dismissCurrentPacks(dir,K);}
    else if(act==='clear-boss'){cur=RC.clearBoss(cur,t);dismissCurrentPacks(dir,K);}
    else if(act==='unmark-book'){cur=RC.unmarkRead(cur,b.bookId,t);}
    if(trial)cur.trial=true;
    const tmp=join(dir,'state.json.tmp');writeFileSync(tmp,JSON.stringify(cur),{mode:0o600});renameSync(tmp,file);
    json(res,200,{ok:true,state:cur});
   });
  }
  if(rest==='api/board'){
   if(trial)return send(res,404,'');
   if(req.method!=='POST')return send(res,405,'',{Allow:'POST'});
   let size=0;const parts=[];let over=false;
   req.on('data',c=>{size+=c.length;if(size>maxBoard){over=true;parts.length=0;}else if(!over)parts.push(c);});
   req.on('end',()=>{if(over)return send(res,413,'');const b=Buffer.concat(parts);
    if(b.length<4||b[0]!==0xff||b[1]!==0xd8||b[2]!==0xff)return send(res,400,'');
    try{mkdirSync(board,{recursive:true,mode:0o700});const tmp=join(board,'latest.jpg.tmp');writeFileSync(tmp,b,{mode:0o600});renameSync(tmp,join(board,'latest.jpg'));}catch{return send(res,500,'');}
    send(res,204,'');});
   req.on('error',()=>{});
   return;
  }
  if(req.method!=='GET'&&req.method!=='HEAD')return send(res,405,'',{Allow:'GET'});
  if(BOOK.test(rest)||VIDEO.test(rest)){
   if(!books)return send(res,404,'');
   const file=join(books,rest.replace(/^books\//,''));let size;          // books/ort/… → <library>/ort/…, videos/… → <library>/videos/…
   try{const s=statSync(file);if(!s.isFile())return send(res,404,'');size=s.size;}catch{return send(res,404,'');}
   const h={'Content-Type':TYPES[extname(rest)],'Cache-Control':rest.endsWith('.json')?'no-cache':'private, max-age=604800','Accept-Ranges':'bytes'};
   const r=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range||'');
   let a=0,b=size-1,code=200;
   if(r&&(r[1]||r[2])){
    a=r[1]?Number(r[1]):Math.max(0,size-Number(r[2]));b=r[1]&&r[2]?Math.min(Number(r[2]),size-1):size-1;
    if(a>=size||a>b)return send(res,416,'',{'Content-Range':'bytes */'+size});
    h['Content-Range']='bytes '+a+'-'+b+'/'+size;code=206;
   }
   h['Content-Length']=String(b-a+1);
   res.writeHead(code,head(h));
   if(req.method==='HEAD')return res.end();
   return createReadStream(file,{start:a,end:b}).on('error',()=>res.destroy()).pipe(res);
  }
  // HappyReading: this server has 牛津树 (its page and the books), so 拼音王国's home shows the door to it. Not on the Shenzhen copy.
  if(rest==='pinyin-mode.js')return send(res,200,(trial?'window.HappyTrial=true;':'')+(books&&RC?'window.HappyReading=true;':'')+"window.HappySync={url:'api/sync'};\n",{'Content-Type':TYPES['.js'],'Cache-Control':'no-cache'});
  if(rest==='')rest='kingdom.html';
  const type=TYPES[extname(rest)],file=join(root,rest);
  if(!type||!FILE.test(rest)||rest.includes('..')||!existsSync(file)||!statSync(file).isFile())return send(res,404,'');
  const media=type===TYPES['.mp3']||type===TYPES['.mp4'];
  const h={'Content-Type':type,'Cache-Control':media||rest.startsWith('pokemon/')||rest.startsWith('pron/')?'public, max-age=604800':'no-cache'};
  if(type===TYPES['.html'])h['Content-Security-Policy']=CSP;
  const buf=readFileSync(file);
  if(media){                                                 // phone browsers fetch sound and video in pieces and refuse a server that cannot
   h['Accept-Ranges']='bytes';
   const r=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range||'');
   if(r&&(r[1]||r[2])){
    let a=r[1]?Number(r[1]):Math.max(0,buf.length-Number(r[2])),b=r[1]&&r[2]?Math.min(Number(r[2]),buf.length-1):buf.length-1;
    if(a>=buf.length||a>b)return send(res,416,'',{'Content-Range':'bytes */'+buf.length});
    h['Content-Range']='bytes '+a+'-'+b+'/'+buf.length;
    return send(res,206,req.method==='HEAD'?'':buf.subarray(a,b+1),h);
   }
  }
  send(res,200,req.method==='HEAD'?'':buf,h);
 });
}

// Published defaults stay off the home copy: port 8780, pages in ../public, records in ../data.
// The link token is PINYIN_WEB_TOKEN, or the file named by PINYIN_WEB_TOKEN_FILE. It is never printed.
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const env=process.env,here=fileURLToPath(new URL('.',import.meta.url));
 let token='';
 if(env.PINYIN_WEB_TOKEN)token=env.PINYIN_WEB_TOKEN.trim();
 else if(env.PINYIN_WEB_TOKEN_FILE)token=readFileSync(env.PINYIN_WEB_TOKEN_FILE,'utf8').trim();
 else{console.error('Set PINYIN_WEB_TOKEN or PINYIN_WEB_TOKEN_FILE. The token is not stored in this repository.');process.exit(1);}
 const port=Number(env.PINYIN_WEB_PORT||8780),host=env.PINYIN_WEB_HOST||'127.0.0.1';
 const www=env.PINYIN_WEB_WWW||join(here,'..','public'),data=env.PINYIN_WEB_DATA||join(here,'..','data');
 const app=createApp({www,data,token,books:env.HAPPY_BOOKS_DIR||null});
 app.listen(port,host,()=>console.log('pinyin web: listening on '+host+':'+port));
 if(env.PINYIN_WEB_LAN_PORT){const lan=Number(env.PINYIN_WEB_LAN_PORT);
  createApp({www,data,token,only:'board'}).listen(lan,'0.0.0.0',()=>console.log('board (home network): listening on 0.0.0.0:'+lan));}
}
