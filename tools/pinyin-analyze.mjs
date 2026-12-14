#!/usr/bin/env node
// Keep → analyse → practise what the analysis found.
// Reads the kept answers of 拼音王国 (one JSON line per answer), counts which sounds are being mixed up, writes a report
// for the parent and a task pack that puts new questions about the most confused sounds at the front of the next practice.
// Plain counting, no model call; the wording of advice is left to whoever reads the report.
//   node tools/pinyin-analyze.mjs --logs <dir|file>... [--state <state.json>] [--report <out.md>] [--pack <out.json>] [--key <pack key>] [--trial]
import vm from 'node:vm';
import {readFileSync,writeFileSync,readdirSync,existsSync,statSync,mkdirSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {pathToFileURL} from 'node:url';

// The app's own question bank and helpers, loaded the way the page loads them.
export function load(){
 const pub=new URL('../public/',import.meta.url),ctx=vm.createContext({});
 for(const f of['pinyin-core.js','pinyin-bank.js','pinyin-book.js','pinyin-pairs.js','pinyin-audio.js','pinyin-quiz.js','pinyin-drill.js','pinyin-plan.js'])vm.runInContext(readFileSync(new URL(f,pub),'utf8'),ctx,{filename:f});
 const Q=ctx.PinyinQuiz,C=ctx.PinyinCore,all=[...Q.build(ctx.PinyinBook),...Q.listen(ctx.PinyinPairs,ctx.PinyinAudio),...ctx.PinyinBank],byId={};
 for(const q of all)byId[q.id]=q;
 for(const q of ctx.PinyinPlan.engine(ctx.PinyinDrillWords).all)byId[q.id]=q;   // the ten-day plan's new words (not part of the kingdom)
 return{Q,C,all,byId,names:{...C.SKILLS,...Q.SKILLS}};
}

// What differs between the right answer and what was picked: the first syllable that differs, and in it the initial,
// the final or the tone (in that order).
function diff(K,ans,pick){
 if(typeof ans!=='string'||typeof pick!=='string')return null;
 const a=ans.trim().split(/\s+/),b=pick.trim().split(/\s+/);if(a.length!==b.length)return null;
 for(let i=0;i<a.length;i++){
  if(a[i]===b[i])continue;const x=K.Q.parse(a[i]),y=K.Q.parse(b[i]);
  for(const dim of['ini','fin','tone'])if(x[dim]!==y[dim])return{dim,right:x[dim],picked:y[dim],all:{ini:x.ini!==y.ini,fin:x.fin!==y.fin,tone:x.tone!==y.tone}};
 }
 return null;
}
const day=t=>{const d=new Date(t-4*3600000);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};

export function analyze(events,K,opts={}){
 const evs=(events||[]).filter(e=>e&&typeof e.id==='string'&&e.ty!=='pack'&&typeof e.t==='number'&&(opts.trial||!e.trial));
 const first=evs.filter(e=>(e.nth||1)===1);       // a retry inside a group is not a second answer
 const a={answers:first.length,right:first.filter(e=>e.ok).length,sessions:new Set(first.map(e=>e.sid)).size,from:null,to:null,
  days:{},skills:[],contrasts:[],tones:[],repeat:[],fast:{answers:0,wrong:0},parts:{ini:0,fin:0,tone:0},built:0};
 const skills={},pairs={},missed={};
 for(const e of first){
  a.from=a.from==null?e.t:Math.min(a.from,e.t);a.to=a.to==null?e.t:Math.max(a.to,e.t);
  const d=a.days[day(e.t)]=a.days[day(e.t)]||{answers:0,right:0};d.answers++;if(e.ok)d.right++;
  const s=skills[e.sk]=skills[e.sk]||{skill:e.sk,name:K.names[e.sk]||e.sk,answers:0,wrong:0};s.answers++;
  if(typeof e.ms==='number'&&e.ms<1200){a.fast.answers++;if(!e.ok)a.fast.wrong++;}
  if(e.fm==='build')a.built++;
  if(e.ok)continue;
  s.wrong++;
  (missed[e.id]=missed[e.id]||new Set()).add(e.sid);
  const x=diff(K,e.ans,e.pick),q=K.byId[e.id],ch=q?(q.type==='listen'?q.say:q.ch||''):'';
  if(!x)continue;
  if(e.fm==='build')for(const k of['ini','fin','tone'])if(x.all[k])a.parts[k]++;
  const key=x.dim+'|'+x.right+'|'+x.picked,p=pairs[key]=pairs[key]||{dim:x.dim,right:x.right,picked:x.picked,count:0,chars:[],ids:[]};
  p.count++;if(ch&&!p.chars.includes(ch))p.chars.push(ch);if(!p.ids.includes(e.id))p.ids.push(e.id);
 }
 a.skills=Object.values(skills).sort((x,y)=>y.wrong-x.wrong||y.answers-x.answers);
 const sorted=Object.values(pairs).sort((x,y)=>y.count-x.count);
 a.contrasts=sorted.filter(p=>p.dim!=='tone');a.tones=sorted.filter(p=>p.dim==='tone');
 a.repeat=Object.keys(missed).filter(id=>missed[id].size>=2).map(id=>({id,ch:K.byId[id]?(K.byId[id].ch||K.byId[id].say||''):'',times:missed[id].size})).sort((x,y)=>y.times-x.times);
 return a;
}

const label=c=>c.dim==='tone'?'第'+'零一二三四'[c.right]+'声和第'+'零一二三四'[c.picked]+'声':c.right+' 和 '+c.picked;

// New questions about the most confused sounds, on both sides of each contrast, for the front of the next practice.
// What was missed is not repeated here: the app schedules those itself.
export function reviewPack(a,K,state,opts={}){
 const per=opts.perContrast||6,max=opts.max||12,targets=a.contrasts.concat(a.tones).sort((x,y)=>y.count-x.count).slice(0,3);
 if(!targets.length)return null;
 const tried=state&&state.items?state.items:{},ids=[];
 for(const c of targets){
  const side=(v,w)=>K.all.filter(q=>{
   if(q.type==='listen'||tried[q.id]||ids.includes(q.id)||!q.options.every(o=>/^\S+$/.test(o)))return false;
   const x=K.Q.parse(q.options[q.answer]);if(x[c.dim]!==v)return false;
   return q.options.some(o=>{const p=K.Q.parse(o);return p[c.dim]===w&&(c.dim==='ini'||p.ini===x.ini)&&(c.dim==='fin'||p.fin===x.fin)&&(c.dim==='tone'||p.tone===x.tone);});
  }).sort((x,y)=>(y.ch?1:0)-(x.ch?1:0)||(x.lesson||99)-(y.lesson||99)||(x.id<y.id?-1:1));
  const A=side(c.right,c.picked),B=side(c.picked,c.right),seen=new Set();let n=0;
  for(let i=0;n<per&&(i<A.length||i<B.length);i++)for(const q of[A[i],B[i]])if(q&&n<per&&ids.length<max&&!seen.has(q.ch||q.id)){seen.add(q.ch||q.id);ids.push(q.id);n++;}
 }
 if(!ids.length)return null;
 return{format:'happy-pinyin-pack-1',key:opts.key||'review-'+day(opts.now||Date.now()),note:'针对练习：'+targets.map(label).join('、'),seeds:[{key:'focus',lead:true,first:true,ids}]};
}

export function toMarkdown(a,opts={}){
 const out=['# '+(opts.title||'拼音练习分析'),''];
 if(!a.answers){out.push('还没有作答记录。');return out.join('\n')+'\n';}
 const pct=n=>Math.round(100*n/a.answers)+'%',chars=c=>c.chars.length?'（'+c.chars.slice(0,6).join('、')+'）':'';
 out.push('记录范围：'+day(a.from)+' 到 '+day(a.to)+'，共 '+a.sessions+' 组。','');
 out.push('## 结论','');
 out.push('- 一共答了 '+a.answers+' 题（每题只算第一次），答对 '+a.right+' 题（'+pct(a.right)+'）。');
 a.contrasts.slice(0,3).forEach((c,i)=>out.push('- 最常混的第 '+(i+1)+' 组：'+(c.dim==='ini'?'声母':'韵母')+' '+c.right+' 选成了 '+c.picked+'，'+c.count+' 次'+chars(c)+'。'));
 if(a.tones.length)out.push('- 声调：第'+'零一二三四'[a.tones[0].right]+'声选成了第'+'零一二三四'[a.tones[0].picked]+'声，'+a.tones[0].count+' 次'+chars(a.tones[0])+'。');
 if(a.fast.answers)out.push('- 有 '+a.fast.answers+' 题不到 1.2 秒就点了，其中错 '+a.fast.wrong+' 题。这么快多半没听完读音。');
 out.push('');
 if(a.contrasts.length){out.push('## 混在一起的音','','| 该是 | 选成了 | 哪一部分 | 次数 | 例字 |','|---|---|---|---|---|');
  a.contrasts.slice(0,12).forEach(c=>out.push('| '+c.right+' | '+c.picked+' | '+(c.dim==='ini'?'声母':'韵母')+' | '+c.count+' | '+c.chars.slice(0,6).join('、')+' |'));out.push('');}
 if(a.tones.length){out.push('## 声调','');a.tones.slice(0,8).forEach(c=>out.push('- 第'+'零一二三四'[c.right]+'声选成了第'+'零一二三四'[c.picked]+'声：'+c.count+' 次'+chars(c)));out.push('');}
 out.push('## 各类题','','| 类别 | 答了 | 答错 |','|---|---|---|');a.skills.forEach(s=>out.push('| '+s.name+' | '+s.answers+' | '+s.wrong+' |'));out.push('');
 if(a.repeat.length){out.push('## 在不同的组里反复错的','');a.repeat.slice(0,12).forEach(r=>out.push('- '+(r.ch||'（听辨题）')+'：'+r.times+' 组里都错了'));out.push('');}
 if(a.built){out.push('## 自己拼的题','','- 自己拼了 '+a.built+' 题；拼错时错在声母 '+a.parts.ini+' 次、韵母 '+a.parts.fin+' 次、声调 '+a.parts.tone+' 次。','');}
 out.push('## 下次练什么','');
 if(opts.pack)out.push('- 已经排到练习最前面的针对题：'+opts.pack.seeds.reduce((n,s)=>n+s.ids.length,0)+' 道（'+opts.pack.note.replace(/^针对练习：/,'')+'）。做错过的题 App 自己会再出，不在这个数里。');
 else out.push('- 这次没有生成针对题（还没有可分析的错题，或者相关的题都练过了）。');
 return out.join('\n')+'\n';
}

// Kept answers from files: the server's log-YYYY-MM.jsonl ({at,dev,ev}), the Android app's log (one answer per line),
// or an exported file ({log:[...]}). A directory is read with everything in it that looks like one of these.
export function readEvents(paths){
 const out=[],take=f=>{
  const text=readFileSync(f,'utf8');
  if(f.endsWith('.json')){try{const j=JSON.parse(text);if(Array.isArray(j.log))out.push(...j.log);}catch{}return;}
  for(const line of text.split('\n')){if(!line.trim())continue;try{const j=JSON.parse(line);out.push(j&&j.ev?j.ev:j);}catch{}}
 };
 for(const p of paths){
  if(!existsSync(p))continue;
  if(statSync(p).isDirectory()){for(const f of readdirSync(p).sort())if(/^log-.*\.jsonl$|\.txt$|export.*\.json$/.test(f))take(join(p,f));}
  else take(p);
 }
 return out;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const args=process.argv.slice(2),logs=[],o={};
 for(let i=0;i<args.length;i++){const k=args[i];if(k==='--trial')o.trial=true;else if(k==='--logs'){while(args[i+1]&&!args[i+1].startsWith('--'))logs.push(args[++i]);}else if(k.startsWith('--'))o[k.slice(2)]=args[++i];}
 if(!logs.length){console.error('usage: pinyin-analyze.mjs --logs <dir|file>... [--state f] [--report out.md] [--pack out.json] [--key k] [--trial]');process.exit(2);}
 const K=load(),a=analyze(readEvents(logs),K,{trial:o.trial});
 let state=null;if(o.state&&existsSync(o.state))try{state=JSON.parse(readFileSync(o.state,'utf8'));if(state.state)state=state.state;}catch{}
 const pack=reviewPack(a,K,state,{key:o.key}),md=toMarkdown(a,{title:'Happy 拼音练习分析'+(o.trial?'（试用记录）':''),pack});
 if(o.report){mkdirSync(dirname(o.report),{recursive:true});writeFileSync(o.report,md);}else process.stdout.write(md);
 if(o.pack&&pack){mkdirSync(dirname(o.pack),{recursive:true});writeFileSync(o.pack,JSON.stringify(pack));}
 console.error('answers '+a.answers+', right '+a.right+', contrasts '+a.contrasts.length+', pack '+(pack?pack.seeds[0].ids.length+' questions':'none'));
}
