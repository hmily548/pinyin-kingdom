// Turns the school booklet (pinyin-book.js) into click questions, one character at a time, always shown with its characters.
// The wrong choices are the mistakes a Hunan child really makes: flat/curled tongue, front/back nasal, l/n, f/hu, zhu/ju,
// feng/fong, the dots of ü, a dropped middle sound, a tone mark on the wrong letter. A plain script, like the rest of the drill.
(function(root){
 'use strict';
 var C=root.PinyinCore,mark=C.toneMark;
 var MARKS={a:'āáǎà',e:'ēéěè',i:'īíǐì',o:'ōóǒò',u:'ūúǔù','ü':'ǖǘǚǜ'},BASE={};
 Object.keys(MARKS).forEach(function(b){for(var i=0;i<4;i++)BASE[MARKS[b].charAt(i)]=[b,i+1];});
 var INI=['zh','ch','sh','b','p','m','f','d','t','n','l','g','k','h','j','q','x','r','z','c','s','y','w'];
 var WHOLE=['zhi','chi','shi','ri','zi','ci','si','yi','wu','yu','ye','yue','yuan','yin','yun','ying'];
 var VALID_SYL={};
 ('a ai an ang ao ba bai ban bang bao bei ben beng bi bian biao bie bin bing bo bu ca cai can cang cao ce cei cen ceng cha chai chan chang chao che chen cheng chi chong chou chu chua chuai chuan chuang chui chun chuo ci cong cou cu cuan cui cun cuo '+
  'da dai dan dang dao de dei den deng di dia dian diao die ding diu dong dou du duan dui dun duo e ei en eng er fa fan fang fei fen feng fo fou fu ga gai gan gang gao ge gei gen geng gong gou gu gua guai guan guang gui gun guo '+
  'ha hai han hang hao he hei hen heng hong hou hu hua huai huan huang hui hun huo ji jia jian jiang jiao jie jin jing jiong jiu ju juan jue jun ka kai kan kang kao ke kei ken keng kong kou ku kua kuai kuan kuang kui kun kuo '+
  'la lai lan lang lao le lei len leng li lia lian liang liao lie lin ling liu lo long lou lu luan lun luo lü lüe ma mai man mang mao me mei men meng mi mian miao mie min ming miu mo mou mu '+
  'na nai nan nang nao ne nei nen neng ni nia nian niang niao nie nin ning niu nong nou nu nuan nun nuo nü nüe o ou pa pai pan pang pao pei pen peng pi pian piao pie pin ping po pou pu '+
  'qi qia qian qiang qiao qie qin qing qiong qiu qu quan que qun ran rang rao re ren reng ri rong rou ru rua ruan rui run ruo sa sai san sang sao se sen seng sha shai shan shang shao she shei shen sheng shi shou shu shua shuai shuan shuang shui shun shuo si song sou su suan sui sun suo '+
  'ta tai tan tang tao te tei teng ti tian tiao tie ting tong tou tu tuan tui tun tuo wa wai wan wang wei wen weng wo wu xi xia xian xiang xiao xie xin xing xiong xiu xu xuan xue xun '+
  'ya yan yang yao ye yi yin ying yo yong you yu yuan yue yun za zai zan zang zao ze zei zen zeng zha zhai zhan zhang zhao zhe zhei zhen zheng zhi zhong zhou zhu zhua zhuai zhuan zhuang zhui zhun zhuo zi zong zou zu zuan zui zun zuo').split(' ').forEach(function(x){VALID_SYL[x]=1;});
 var SKILLS={nasal:'前鼻音和后鼻音',zcs:'平舌音和翘舌音',tone:'声调',vowel:'复韵母',medial:'三拼音节',ln:'l 和 n',fh:'f 和 h',zhj:'zh ch sh 和 j q x',eo:'eng 和 ong',
  uyu:'ü 的两点',rl:'r 和 l',shape:'声母认形',alt:'韵母认形',tonepos:'声调标在哪',whole:'整体认读音节',blend:'拼一拼',mark:'认声调',letter:'认字母'};
 // What the 2026-11-11 record shows Happy cannot do yet, worst first.
 var WEAK=['nasal','tone','zcs','vowel'];
 var TONE=['','第一声，又高又平','第二声，往上扬','第三声，先降再升，拐个弯','第四声，从高往下降'];
 var PUNCT=/[，。！？、,.!?：:；;]/;

 function parse(s){
  var plain='',tone=0;
  for(var i=0;i<s.length;i++){var b=BASE[s.charAt(i)];if(b){plain+=b[0];tone=b[1];}else plain+=s.charAt(i);}
  var ini='';for(var k=0;k<INI.length;k++)if(plain.indexOf(INI[k])===0){ini=INI[k];break;}
  return{ini:ini,fin:plain.slice(ini.length),tone:tone,plain:plain};
 }
 function isSyllable(s){var p=parse(s);return/^[a-zü]+$/.test(p.plain)&&/[aeiouü]/.test(p.plain);}

 var ZCS={z:'zh',c:'ch',s:'sh',zh:'z',ch:'c',sh:'s'};
 var NASAL={ang:'an',eng:'en',ing:'in',iang:'ian',uang:'uan',an:'ang',en:'eng','in':'ing',ian:'iang',uan:'uang'};
 var FH={fa:'hua',fei:'hui',fan:'huan',fang:'huang',fu:'hu',fen:'hun',feng:'hong',fo:'huo'};
 var ZHJ={zhu:'ju',chu:'qu',shu:'xu',zhuan:'juan',chuan:'quan',shuan:'xuan',zhun:'jun',chun:'qun',shun:'xun'};
 function both(m){Object.keys(m).forEach(function(k){if(!m[m[k]])m[m[k]]=k;});}
 both(FH);both(ZHJ);
 var VOWEL={ai:['ei'],ei:['ai','ie'],ui:['iu'],iu:['ui'],ie:['ei'],ao:['ou'],ou:['uo','ao'],uo:['ou'],'üe':['ie'],er:['e']};
 var MEDIAL={ia:'a',iao:'ao',ian:'an',iang:'ang',iong:'ong',ua:'a',uo:'o',uai:'ai',uan:'an',uang:'ang'};
 var DROP_U=['d','t','n','l','z','c','s','zh','ch','sh'];
 var SHAPE={b:['d','p'],d:['b','t'],p:['q','b'],q:['p','g'],f:['t'],t:['f','d'],m:['n'],n:['m'],g:['k','q'],k:['g','h'],h:['k'],j:['q','x'],x:['j','q']};
 // Syllables with no initial to swap: the look-alike finals and y/w spellings.
 var ALT={a:['o','e'],o:['a','e'],e:['a','o'],i:['ü','u'],u:['ü','i'],'ü':['u','i'],yi:['yu','ya'],wu:['yu','wo'],yu:['yi','wu'],ya:['wa','ye'],wa:['ya','wo'],wo:['wu','wa'],
  ye:['yue','ya'],yue:['ye','yu'],yao:['you','ya'],you:['yao','yu'],wei:['wai','wu'],wai:['wei','wa'],yun:['yin','yu'],yuan:['yan','yun'],wen:['wan','wu'],wan:['wen','wa'],
  ai:['ei','a'],ei:['ai','ie'],ao:['ou','a'],ou:['ao','uo'],er:['e','en'],an:['en','a'],en:['an','e']};
 var LOOK={b:'右下半圆 b',d:'左下半圆 d',p:'右上半圆 p',q:'左上半圆 q',m:'两个门洞 m',n:'一个门洞 n',f:'像根拐杖 f',t:'伞柄朝下 t',g:'9 字加弯 g',k:'一挺机枪 k',h:'一把椅子 h',j:'i 下加弯 j',x:'一个叉 x'};
 var FINAL_TIP={a:'a：张大嘴巴 a a a。',o:'o：圆圆嘴巴 o o o，不要读成 uo。',e:'e：扁扁嘴巴 e e e，不要张圆成 o。',
  ai:'ai：先 a 后 i，口型从大到小。',ei:'ei：先 e 后 i。',ui:'ui：先 u 后 i。',iu:'iu：先 i 后 u。',ie:'ie：先 i 后 e。',ao:'ao：先 a 后 o。',ou:'ou：先 o 后 u。',
  uo:'uo：先 u 后 o。','üe':'üe：先 ü 后 e。',ue:'üe：先 ü 后 e。',er:'er：舌头卷起来。'};

 // Every wrong spelling worth offering for one syllable, most telling first. Same tone as the syllable, except `tonepos`.
 // Intentional dialectal/orthographic confusions (`eo`, `uyu`, and Changsha `e/o` / `bpmf+o->uo`) skip VALID_SYL; all others are filtered.
 function confusions(s){
  var p=parse(s),out=[],seen={};seen[s]=1;
  function addRaw(kind,ini,fin){var t=mark(ini+fin,p.tone);if(!seen[t]){seen[t]=1;out.push({kind:kind,text:t});}}
  function add(kind,ini,fin){if(!VALID_SYL[ini+fin])return;addRaw(kind,ini,fin);}
  var front='jqxy'.indexOf(p.ini)>=0&&p.ini!=='';
  if(ZCS[p.ini]){
   if((p.ini.length===2&&/^(ua|uai|uang)$/.test(p.fin))||(p.ini==='s'&&p.fin==='ong'))addRaw('zcs',ZCS[p.ini],p.fin);
   else add('zcs',ZCS[p.ini],p.fin);
  }
  if(NASAL[p.fin]&&!(front&&p.fin==='uan')){
   if((('dt'.indexOf(p.ini)>=0&&p.fin==='eng')||('dtn'.indexOf(p.ini)>=0&&p.fin==='ing'))&&p.ini)addRaw('nasal',p.ini,NASAL[p.fin]);
   else add('nasal',p.ini,NASAL[p.fin]);
  }
  if(p.ini==='n')add('ln','l',p.fin);else if(p.ini==='l')add('ln','n',p.fin);
  if(FH[p.plain]){var f=parse(FH[p.plain]);add('fh',f.ini,f.fin);}
  if(ZHJ[p.plain]){var z=parse(ZHJ[p.plain]);add('zhj',z.ini,z.fin);}
  if('bpmfw'.indexOf(p.ini)>=0&&p.ini&&p.fin==='eng')addRaw('eo',p.ini,'ong');
  if(p.ini&&p.fin==='ong')addRaw('eo',p.ini,'eng');                       // Changsha: 东 = 灯, 龙 read leng
  if(front&&p.fin.charAt(0)==='u')addRaw('uyu',p.ini,'ü'+p.fin.slice(1));
  if((p.ini==='n'||p.ini==='l')&&p.fin.charAt(0)==='ü')addRaw('uyu',p.ini,'u'+p.fin.slice(1));
  if((p.ini==='n'||p.ini==='l')&&p.fin==='u')addRaw('uyu',p.ini,'ü');
  if(p.ini==='r'){add('rl','z',p.fin);add('rl','l',p.fin);}            // Changsha reads r as z
  var fin=front&&p.fin==='ue'?'üe':p.fin;
  if(p.ini)(VOWEL[fin]||[]).forEach(function(v){add('vowel',p.ini,v);});
  if('bpmf'.indexOf(p.ini)>=0&&p.ini&&p.fin==='o')addRaw('vowel',p.ini,'uo');
  if('gkh'.indexOf(p.ini)>=0&&p.ini&&p.fin==='e')addRaw('vowel',p.ini,'o');  // 哥 read go
  if(DROP_U.indexOf(p.ini)>=0&&p.fin==='ui')add('medial',p.ini,'ei');     // 对 read dei
  if(DROP_U.indexOf(p.ini)>=0&&p.fin==='un')add('medial',p.ini,'en');     // 村 read cen
  if(p.ini&&p.ini!=='y'&&p.ini!=='w'&&MEDIAL[p.fin])add('medial',p.ini,MEDIAL[p.fin]);
  (SHAPE[p.ini]||[]).forEach(function(i){add('shape',i,p.fin);});
  (ALT[p.plain]||[]).forEach(function(a){add('alt','',a);});
  var w=wrongMark(p);if(w&&!seen[w])out.push({kind:'tonepos',text:w});
  return out;
 }
 // The same syllable with its tone mark on another vowel (huā → hūa), or '' when there is only one vowel to carry it.
 function wrongMark(p){
  if(!p.tone)return'';
  var s=p.plain,right=mark(s,p.tone),at=[];
  for(var i=p.ini.length;i<s.length;i++)if(MARKS[s.charAt(i)])at.push(i);
  for(var k=0;k<at.length;k++){var t=s.slice(0,at[k])+MARKS[s.charAt(at[k])].charAt(p.tone-1)+s.slice(at[k]+1);if(t!==right)return t;}
  return'';
 }
 function why(kind,p,syl){
  var e=p.fin.slice(-2)==='ng';
  switch(kind){
   case'zcs':return(p.ini.length===2?'翘舌音 '+p.ini+'：舌尖抬起来，碰上牙后面的小坡。':'平舌音 '+p.ini+'：舌头平平躺着，舌尖碰牙齿背。')+
    (p.ini.length===2&&/^(ua|uai|uang)$/.test(p.fin)?'记住：ua uai uang 只和翘舌音拼。':p.ini==='s'&&p.fin==='ong'?'记住：没有 shong，ong 前面一定是平舌 s。':'');
   case'nasal':return(e?'后鼻音 '+p.fin+'：舌尖躺在下牙后面不动，嘴巴张大，鼻子后面嗡嗡响。':'前鼻音 '+p.fin+'：最后舌尖顶住上牙床，嘴巴不张大。')+
    ((p.ini==='d'||p.ini==='t')&&p.fin==='eng'?'记住：d t 后面没有 en，灯、等、疼都是 eng。':'dtn'.indexOf(p.ini)>=0&&p.ini&&p.fin==='ing'?'记住：d t n 后面没有 in，丁、听、宁都是 ing。':'');
   case'ln':return p.ini==='l'?'声母是 l：气从舌头两边出来，捏住鼻子也能读。':'声母是 n：气从鼻子出来，捏住鼻子就读不出。';
   case'fh':return p.ini==='f'?'声母是 f：上牙轻轻咬住下嘴唇。':'声母是 h：张开嘴哈气，牙齿不碰嘴唇。';
   case'zhj':return p.ini.length===2?p.ini+' 是翘舌音，后面是 u，嘴巴圆圆的，不是 j q x。':'声母是 '+p.ini+'，后面的 u 其实是 ü。';
   case'uyu':return'jqxy'.indexOf(p.ini)>=0?'j q x y 后面的 ü 要去掉两点写成 u，读的时候还是 ü。':p.fin.charAt(0)==='ü'?'n 和 l 后面的 ü，两点不能丢。':'这里是 u，没有两点。';
   case'rl':return'声母是 r：先拖长 sh，再让嗓子嗡嗡响。';
   case'vowel':return FINAL_TIP[p.fin]||'看清楚韵母 '+p.fin+'。';
   case'medial':return MEDIAL[p.fin]?'中间的 '+p.fin.charAt(0)+' 不能丢：'+parts(p).join(' — ')+'，连起来读。':'韵母是 '+p.fin+'，开头的 u 不能丢，嘴巴先圆一下。';
   case'eo':return p.fin==='ong'?'韵母是 ong，嘴巴圆圆的，不是 eng。':'韵母是 eng，嘴巴不要变圆，不是 ong。';
   case'shape':return LOOK[p.ini]?'声母是 '+p.ini+'：'+LOOK[p.ini]+'。':'声母是 '+p.ini+'。';
   case'tone':return TONE[p.tone]?TONE[p.tone]+'。口诀：一声平，二声扬，三声拐弯，四声降。':'看清楚第几声。';
   default:return'看清楚每一个字母。';
  }
 }
 // h-u-ā, j-ü-ān, b-ǎ: how the booklet spells a syllable out.
 function parts(p){
  var m=MEDIAL[p.fin]&&p.ini&&p.ini!=='y'&&p.ini!=='w',front='jqx'.indexOf(p.ini)>=0&&p.ini;
  if(m)return[p.ini,front&&p.fin.charAt(0)==='u'?'ü':p.fin.charAt(0),mark(MEDIAL[p.fin],p.tone)];
  return[p.ini,mark(p.fin,p.tone)];
 }
 // A booklet line "pinyin|characters" as cells: one per character, punctuation kept, pinyin '' where the book printed none.
 function cellsOf(text,han){
  var toks=text.split(/\s+/).map(function(t){return t.replace(/[,.!?]/g,'');}).filter(Boolean),chars=Array.from(han),cells=[],k=0;
  for(var i=0;i<chars.length;i++){
   if(PUNCT.test(chars[i])){cells.push({h:chars[i],p:''});continue;}
   var t=toks[k++];if(t==null)return null;
   cells.push({h:chars[i],p:isSyllable(t)?t:''});
  }
  return k===toks.length?cells:null;
 }
 function Maker(){this.seen={};this.out=[];}
 Maker.prototype.once=function(key){if(this.seen[key])return false;this.seen[key]=1;return true;};
 Maker.prototype.push=function(q){this.out.push(q);};
 Maker.prototype.word=function(it){
  var cells=cellsOf(it.text,it.say),self=this;if(!cells)return;
  var label=cells.length>4?'':'（'+it.say+'）';
  cells.forEach(function(c,i){
   if(!c.p)return;
   var p=parse(c.p),conf=confusions(c.p),base={lesson:it.lesson,cells:cells,at:i,ch:c.h,say:it.say};
   function q(type,skill,prompt,options,hint,fixed,answer){var o={id:'k-'+it.id.slice(3)+'-'+i+'-'+type,pack:it.pack||'',type:type,skill:skill,prompt:prompt,options:options,answer:answer||0,fixed:!!fixed,hint:hint};
    for(var k in base)o[k]=base[k];self.push(o);}
   var spell=conf.filter(function(x){return x.kind!=='tonepos';});
   if(spell.length&&self.once('spell'+c.h+p.plain)){
    var kinds=[],first={};spell.forEach(function(x){if(!first[x.kind]){first[x.kind]=x.text;kinds.push(x.kind);}});
    var opts=[c.p],skill=kinds[0];
    if(first.zcs&&first.nasal){var z=parse(first.zcs);opts.push(first.nasal,first.zcs,mark(z.ini+NASAL[z.fin],p.tone));skill='nasal';}
    else{opts.push(first[kinds[0]]);if(kinds[1])opts.push(first[kinds[1]]);}
    q('spell',skill,'「'+c.h+'」怎么拼？',opts,'「'+c.h+'」读 '+c.p+label+'。'+why(skill==='nasal'&&first.zcs?'nasal':kinds[0],p,c.p)+(first.zcs&&first.nasal?why('zcs',p,c.p):''));
   }
   if(p.tone&&c.h!=='一'&&c.h!=='不'&&self.once('tone'+c.h+c.p))
    q('tone','tone','「'+c.h+'」读第几声？',[1,2,3,4].map(function(t){return mark(p.plain,t);}),'「'+c.h+'」读 '+c.p+label+'，'+TONE[p.tone]+'。',true,p.tone-1);
   var w=wrongMark(p);
   if(w&&self.once('pos'+p.plain))q('tonepos','tonepos','「'+c.h+'」的声调标得对的是哪个？',[c.p,w],'声调标在 '+c.p+' 这里。口诀：有 a 不放过，没 a 找 o e，i u 并列标在后。');
  });
 };
 Maker.prototype.syllables=function(it){
  var self=this,toks=it.text.split(/\s+/).filter(Boolean),n=0;
  function q(type,skill,prompt,options,hint,fixed,answer){self.push({id:'k-'+it.id.slice(3)+'-'+(n++)+'-'+type,type:type,skill:skill,lesson:it.lesson,prompt:prompt,options:options,answer:answer||0,fixed:!!fixed,hint:hint,say:''});}
  var plainOthers=toks.filter(function(t){return isSyllable(t)&&WHOLE.indexOf(parse(t).plain)<0&&VALID_SYL[parse(t).plain];});
  toks.forEach(function(tok){
   var given=null;
   if(/[—-]/.test(tok)){var seg=tok.split(/[—-]/);if(seg.length<3||!isSyllable(seg[seg.length-1]))return;given=seg.slice(0,-1);tok=seg[seg.length-1];}
   if(!isSyllable(tok))return;
   var p=parse(tok);
   if(WHOLE.indexOf(p.plain)>=0&&!given){
    if(!self.once('whole'+tok))return;
    var d=plainOthers.filter(function(t){return t!==tok;}).slice(0,2);
    (ALT[p.plain]||[]).concat(p.ini==='y'?['ya','yao','you']:p.ini==='w'?['wa','wo','wei']:[p.ini+'a',p.ini+'u',p.ini+'e']).forEach(function(a){
     var t=mark(a,p.tone);if(d.length<2&&t!==tok&&d.indexOf(t)<0&&WHOLE.indexOf(a)<0&&VALID_SYL[a])d.push(t);});
    return q('whole','whole','哪一个是整体认读音节？',[tok].concat(d),tok+' 是整体认读音节，整个直接读，不拆开拼。16 个：zhi chi shi ri、zi ci si、yi wu yu、ye yue yuan、yin yun ying。');
   }
   if(!p.tone)return;
   if(!p.ini){
    if(!self.once('mark'+tok))return;
    return q('mark','mark',p.plain+' 的'+TONE[p.tone].slice(0,3)+'是哪个？',[1,2,3,4].map(function(t){return mark(p.plain,t);}),tok+' 是 '+p.plain+' 的'+TONE[p.tone]+'。',true,p.tone-1);
   }
   if(!self.once('blend'+tok))return;
   var ps=given||parts(p),wrong=confusions(tok).filter(function(x){return x.kind!=='tonepos';}).map(function(x){return x.text;}).slice(0,2);
   if(!wrong.length)return;
   q('blend','blend','拼一拼：'+ps.join(' — '),[tok].concat(wrong),ps.join(' — ')+' 连起来读，就是 '+tok+'。'+(ps.length===3?'声轻介快韵母响，三个音连成一个。':'前音轻短后音重，两音相连猛一碰。'));
  });
 };
 // "张大嘴巴 a a a，圆圆嘴巴 o o o" → which letter is 张大嘴巴?
 Maker.prototype.rhyme=function(it){
  var self=this,pairs=[];
  it.text.split(/[，。]/).forEach(function(part){var m=/^(.+?)\s+([a-zü])(?:\s+\2)+$/.exec(part.trim());if(m)pairs.push([m[1],m[2]]);});
  if(pairs.length<2)return;
  pairs.forEach(function(pr,i){
   var others=pairs.filter(function(x){return x[1]!==pr[1];}).map(function(x){return x[1];}).slice(0,3);
   self.push({id:'k-'+it.id.slice(3)+'-'+i+'-letter',type:'letter',skill:'letter',lesson:it.lesson,prompt:'「'+pr[0]+'」是哪个字母？',options:[pr[1]].concat(others),answer:0,fixed:false,
    hint:pr[0]+' '+pr[1]+' '+pr[1]+' '+pr[1]+'。',say:''});});
 };
 // Booklet items → questions. Words and sentences first-come: the same character with the same reading is asked once.
 function fromItems(items,maker){
  maker=maker||new Maker();
  items.forEach(function(it){
   if(it.han)maker.rhyme(it);
   else if(it.say)maker.word(it);
   else maker.syllables(it);
  });
  return maker.out;
 }
 function build(book){return fromItems(book.items);}
 // A task pack: what arrived after the app was built — new homework words (same "pinyin|characters" lines as the booklet),
 // confirmed mistakes and leads (seeds), progress from another device (carry). Its words become questions of their own.
 function validPack(p){return!!p&&typeof p==='object'&&p.format==='happy-pinyin-pack-1'&&typeof p.key==='string'&&/^[A-Za-z0-9_-]{1,60}$/.test(p.key)&&(p.words==null||Array.isArray(p.words))&&(p.seeds==null||Array.isArray(p.seeds))&&p.trial!==true&&!(p.carry&&p.carry.trial===true);}
 function fromPack(p){
  if(!validPack(p))return[];
  var items=[];(p.words||[]).forEach(function(line,n){
   if(typeof line!=='string')return;var x=line.split('|');if(x.length!==2||!x[0].trim()||!x[1].trim()||!cellsOf(x[0].trim(),x[1].trim()))return;
   items.push({id:'pw-'+p.key+'-'+n,lesson:0,pack:p.key,text:x[0].trim(),say:x[1].trim()});});
  return fromItems(items);
 }
 // Listening questions from the word pairs: hear one word, pick which of the two it was. Only pairs with both clips.
 function listen(pairs,audio){
  var out=[];
  (pairs||[]).forEach(function(pr){
   if(!audio||!audio[pr.a.han]||!audio[pr.b.han])return;
   [['a','b'],['b','a']].forEach(function(o){
    var t=pr[o[0]],x=pr[o[1]],skill=pr.kind==='tone24'?'tone':pr.kind;
    out.push({id:'ear-'+pr.n+'-'+o[0],type:'listen',skill:skill,lesson:0,prompt:'听一听，说的是哪一个？',options:[t.py,x.py],optHan:[t.han,x.han],answer:0,fixed:false,say:t.han,other:x.han,
     hint:'刚才说的是「'+t.han+'」'+t.py+'，不是「'+x.han+'」'+x.py+'。'});});
  });
  return out;
 }
 function earPair(id){var m=/^ear-(\d+)-[ab]$/.exec(id||'');return m?m[1]:'';}
 // Today's practice, the one door of the app: nobody chooses. About three in ten are listening questions, the rest come
 // from everything else (mistakes, new homework, the booklet); a listening question follows every two others.
 // Cooldowns (3m/30m), maxPerSkill=3 across text+ear, maxRedo=4, and ear-N-a/b mutual exclusion prevent single-skill traps.
 function daily(bank,state,now,opts){
  opts=opts||{};var size=opts.size||10,rng=opts.rng||Math.random;
  var missGap=opts.missGap==null?180000:opts.missGap,stubbornGap=opts.stubbornGap==null?1800000:opts.stubbornGap;
  var maxPerSkill=opts.maxPerSkill==null?3:opts.maxPerSkill,maxRedo=opts.maxRedo==null?4:opts.maxRedo;
  var ears=bank.filter(function(q){return q.type==='listen';}),rest=bank.filter(function(q){return q.type!=='listen';});
  var by={};bank.forEach(function(q){by[q.id]=q;});
  var eTarget=Math.min(ears.length,Math.round(size*0.3)),rTarget=size-eTarget;
  var used={},skillCnt={},pairUsed={},redoCnt=0,r=[],e=[];
  function canSkill(id){var q=by[id];return!q||!maxPerSkill||(skillCnt[q.skill]||0)<maxPerSkill;}
  function canPair(id){var p=earPair(id);return!p||!pairUsed[p];}
  function push(arr,id,isRedo){
   if(used[id])return false;
   used[id]=1;arr.push(id);
   var q=by[id];if(q){skillCnt[q.skill]=(skillCnt[q.skill]||0)+1;var p=earPair(id);if(p)pairUsed[p]=1;}
   if(isRedo)redoCnt++;
   return true;
  }
  function freshBuckets(pool){
   var weak={},other={};
   pool.forEach(function(q){if(state.items[q.id])return;var m=WEAK.indexOf(q.skill)>=0?weak:other;(m[q.skill]=m[q.skill]||[]).push(q.id);});
   var lists=function(m,order){return order.filter(function(k){return m[k];}).map(function(k){return C.shuffle(m[k],rng);});};
   return{w:lists(weak,WEAK),o:lists(other,C.shuffle(Object.keys(other),rng))};
  }
  function takeFresh(ls,arr,n,cappedOut,checkPair){
   for(var round=0;n>0&&ls.some(function(l){return l.length>round;});round++)
    for(var i=0;i<ls.length&&n>0;i++)if(ls[i].length>round){
     var id=ls[i][round];if(used[id])continue;
     if(canSkill(id)&&(!checkPair||canPair(id))){if(push(arr,id,false))n--;}
     else cappedOut.push(id);
    }
   return n;
  }
  // 1. Wrong / due listening items first (at most 2, respecting pair exclusion & cooldown)
  var eKnown=ears.filter(function(q){return state.items[q.id];}),rKnown=rest.filter(function(q){return state.items[q.id];});
  if(eTarget>0)C.pickSession(eKnown,state,now,{size:eKnown.length,rng:rng,missGap:missGap,stubbornGap:stubbornGap,maxPerSkill:maxPerSkill,maxRedo:Math.min(2,maxRedo),fill:false})
   .forEach(function(id){if(e.length<Math.min(eTarget,2)&&canSkill(id)&&canPair(id))push(e,id,true);});
  // 2. Wrong / due text items (sharing skillCounts and remaining redo budget)
  if(rTarget>0&&maxRedo-redoCnt>0)C.pickSession(rKnown,state,now,{size:rKnown.length,rng:rng,missGap:missGap,stubbornGap:stubbornGap,maxPerSkill:maxPerSkill,maxRedo:maxRedo-redoCnt,skillCounts:skillCnt,fill:false})
   .forEach(function(id){if(r.length<rTarget&&canSkill(id))push(r,id,true);});
  // 3. Fresh text items (75% WEAK, 25% other, respecting maxPerSkill)
  var rf=freshBuckets(rest),rCap=[],needR=rTarget-r.length;
  if(needR>0){
   var rem=takeFresh(rf.w,r,Math.ceil(needR*0.75),rCap,false);
   rem=takeFresh(rf.o,r,rTarget-r.length,rCap,false);
   if(r.length<rTarget)takeFresh(rf.w,r,rTarget-r.length,rCap,false);
  }
  // 4. Fresh listening items (expand target if rest pool didn't fill rTarget, e.g. tiny bank)
  var ef=freshBuckets(ears),eCap=[],wantE=Math.max(eTarget,size-r.length),needE=wantE-e.length;
  if(needE>0){
   takeFresh(ef.w,e,Math.ceil(needE*0.75),eCap,true);
   takeFresh(ef.o,e,wantE-e.length,eCap,true);
   if(e.length<wantE)takeFresh(ef.w,e,wantE-e.length,eCap,true);
  }
  // 5. Tier 2 fallback: rest (box>=1), freshCapped, uncooled redoCapped (text then ear, distinct ear pairs first)
  if(r.length+e.length<size){
   var rFill=C.pickSession(rKnown,state,now,{size:rKnown.length,rng:rng,missGap:missGap,stubbornGap:stubbornGap,fill:true});
   rFill.forEach(function(id){if(r.length+e.length<size&&state.items[id].box>=1&&canSkill(id))push(r,id,false);});
   rCap.forEach(function(id){if(r.length+e.length<size)push(r,id,false);});
   rFill.forEach(function(id){if(r.length+e.length<size){var x=state.items[id],g=x.wrong>=2?Math.max(missGap,stubbornGap):(x.wrong>0?missGap:0);if(x.box>=1||(now-x.last>=g))push(r,id,false);}});
   var eFill=C.pickSession(eKnown,state,now,{size:eKnown.length,rng:rng,missGap:missGap,stubbornGap:stubbornGap,fill:true});
   eFill.forEach(function(id){if(r.length+e.length<size&&state.items[id].box>=1&&canSkill(id)&&canPair(id))push(e,id,false);});
   eCap.forEach(function(id){if(r.length+e.length<size&&canPair(id))push(e,id,false);});
   eCap.forEach(function(id){if(r.length+e.length<size)push(e,id,false);});
   eFill.forEach(function(id){if(r.length+e.length<size){var x=state.items[id],g=x.wrong>=2?Math.max(missGap,stubbornGap):(x.wrong>0?missGap:0);if((x.box>=1||(now-x.last>=g))&&canPair(id))push(e,id,false);}});
   // 6. Tier 3 fallback: release cooled items oldest-first
   if(r.length+e.length<size){
    rFill.forEach(function(id){if(r.length+e.length<size)push(r,id,false);});
    eFill.forEach(function(id){if(r.length+e.length<size)push(e,id,false);});
   }
  }
  var out=[];while(r.length||e.length){if(r.length)out.push(r.shift());if(r.length)out.push(r.shift());if(e.length)out.push(e.shift());}
  return out;
 }
 // The sprint (2026-11-19): a group that moves the kingdom. Up to two misses and two old mistakes come back with
 // cooldowns (3m normal, 30m stubborn wrong>=2) and FIFO order; hw:true seeds/pack items enter up to 2 per group;
 // fresh items are drawn via a sliding window rotating skills (max 3 per skill) with ear-N-a/b pair exclusion;
 // when fresh runs out, a gentle sandwich of box>=1 steady items and cooled skill-capped misses fills the group.
 function sprint(bank,state,now,opts){
  opts=opts||{};
  var size=opts.size||10,redo=opts.redo==null?2:opts.redo,gap=opts.gap==null?180000:opts.gap;
  var stubbornGap=opts.stubbornGap==null?1800000:opts.stubbornGap;
  var old=opts.old==null?2:opts.old,maxPerSkill=opts.maxPerSkill==null?3:opts.maxPerSkill;
  var maxHw=opts.maxHw==null?2:opts.maxHw,freshWin=opts.freshWin||24;
  var maxRedo=opts.maxRedo==null?Math.max(4,redo+old):opts.maxRedo;
  var valid=(bank||[]).filter(Boolean),qs=valid.filter(function(q){return!q.pack;}),it=function(q){return state.items[q.id];};
  var out=[],used={},skillCnt={},pairUsed={};
  function canSkill(q){return!maxPerSkill||(skillCnt[q.skill]||0)<maxPerSkill;}
  function canPair(q){var p=earPair(q.id);return!p||!pairUsed[p];}
  function add(q){if(out.length<size&&!used[q.id]){used[q.id]=1;out.push(q.id);skillCnt[q.skill]=(skillCnt[q.skill]||0)+1;var p=earPair(q.id);if(p)pairUsed[p]=1;return true;}return false;}
  function missNeed(x){return x.wrong>=2?Math.max(gap,stubbornGap):(x.wrong>0?gap:0);}
  // 1. hw seeds/pack items + missed (right<1, wrong>0) + old (right>=1, wrong>0)
  var hwList=valid.filter(function(q){var x=it(q);return x&&x.hw===true&&x.box===0;})
   .sort(function(a,b){var ia=it(a),ib=it(b);return((ib.wrong>0?1:0)-(ia.wrong>0?1:0))||ia.last-ib.last;});
  var missed=qs.filter(function(q){var x=it(q);return x&&x.right<1&&x.wrong>0&&x.hw!==true;})
   .sort(function(a,b){return it(a).last-it(b).last;});
  var again=qs.filter(function(q){var x=it(q);return x&&x.right>=1&&x.wrong>0&&x.hw!==true;})
   .sort(function(a,b){return(it(a).box===0?0:1)-(it(b).box===0?0:1)||it(a).last-it(b).last;});
  var redoCnt=0,hwCnt=0,missedCnt=0,oldCnt=0;
  hwList.forEach(function(q){var x=it(q);if(hwCnt<maxHw&&redoCnt<maxRedo&&now-x.last>=missNeed(x)&&canSkill(q)&&canPair(q)&&add(q)){hwCnt++;redoCnt++;}});
  missed.forEach(function(q){var x=it(q);if(missedCnt<redo&&redoCnt<maxRedo&&now-x.last>=missNeed(x)&&canSkill(q)&&canPair(q)&&add(q)){missedCnt++;redoCnt++;}});
  again.forEach(function(q){var x=it(q),g=x.box===0?missNeed(x):43200000;if(oldCnt<old&&redoCnt<maxRedo&&now-x.last>=g&&canSkill(q)&&canPair(q)&&add(q)){oldCnt++;redoCnt++;}});
  // 2. Fresh items in sliding window rotating by skill, keeping 3:1 non-listen:listen rhythm
  var fresh=qs.filter(function(q){var x=it(q);return!x||(x.right<1&&x.wrong<1&&x.hw!==true);});
  var ear=fresh.filter(function(q){return q.type==='listen';}),rest=fresh.filter(function(q){return q.type!=='listen';}),n=0,lastSk='';
  function takeRestFresh(){
   if(!rest.length)return null;
   var lim=Math.min(rest.length,freshWin),skills={},skOrder=[];
   for(var i=0;i<lim;i++){var q=rest[i];if(!used[q.id]&&canSkill(q)){if(skills[q.skill]==null){skills[q.skill]=i;skOrder.push(q.skill);}}}
   if(skOrder.length>1){
    var pickSk=skOrder[0];for(var k=0;k<skOrder.length;k++)if(skOrder[k]!==lastSk){pickSk=skOrder[k];break;}
    return rest.splice(skills[pickSk],1)[0];
   }
   if(skOrder.length===1)return rest.splice(skills[skOrder[0]],1)[0];
   for(var j=lim;j<rest.length;j++)if(!used[rest[j].id]&&canSkill(rest[j]))return rest.splice(j,1)[0];
   // Single-skill test bank fallback: relax skill cap while keeping book order
   return rest.shift();
  }
  function takeEarFresh(){
   for(var i=0;i<ear.length;i++)if(!used[ear[i].id]&&canSkill(ear[i])&&canPair(ear[i]))return ear.splice(i,1)[0];
   return null;
  }
  while(out.length<size&&(rest.length||ear.length)){
   var picked=null;
   if(rest.length&&(n%4!==3||!ear.length))picked=takeRestFresh();
   else if(ear.length){picked=takeEarFresh();if(!picked&&rest.length)picked=takeRestFresh();}
   if(!picked)break;
   if(add(picked)&&picked.type!=='listen')lastSk=picked.skill;
   n++;
  }
  // 3. Fresh exhausted: gentle sandwich (uncooled skill-capped misses interleaved with box>=1 steady items)
  if(out.length<size){
   var steady=qs.filter(function(q){var x=it(q);return x&&x.box>=1&&!used[q.id];})
    .sort(function(a,b){return it(a).box-it(b).box||it(a).last-it(b).last;});
   var steadyBy={},steadySk=[],steadyIdx={};
   steady.forEach(function(q){if(!steadyBy[q.skill]){steadyBy[q.skill]=[];steadySk.push(q.skill);}steadyBy[q.skill].push(q);steadyIdx[q.skill]=0;});
   var steadyTurn=0;
   function nextSteady(strict){
    for(var tries=0;tries<steadySk.length;tries++){
     var sk=steadySk[(steadyTurn+tries)%steadySk.length],arr=steadyBy[sk];
     while(steadyIdx[sk]<arr.length&&used[arr[steadyIdx[sk]].id])steadyIdx[sk]++;
     if(steadyIdx[sk]<arr.length){
      var q=arr[steadyIdx[sk]];
      if(!strict||(canSkill(q)&&canPair(q))){steadyIdx[sk]++;steadyTurn=(steadyTurn+tries+1)%Math.max(steadySk.length,1);return q;}
     }
    }
    return null;
   }
   var uncooled=missed.concat(again,hwList).filter(function(q){var x=it(q),g=x.box===0?missNeed(x):43200000;return!used[q.id]&&now-x.last>=g;});
   var uIdx=0;
   function nextUncooled(strict){
    while(uIdx<uncooled.length){
     var q=uncooled[uIdx];
     if(used[q.id]){uIdx++;continue;}
     if(!strict||(canSkill(q)&&canPair(q))){uIdx++;return q;}
     // scan forward if strict skill/pair blocked
     for(var k=uIdx+1;k<uncooled.length;k++)if(!used[uncooled[k].id]&&canSkill(uncooled[k])&&canPair(uncooled[k]))return uncooled.splice(k,1)[0];
     return null;
    }
    return null;
   }
   while(out.length<size){
    var s1=nextSteady(true);
    if(s1)add(s1);
    var u1=out.length<size?nextUncooled(true):null;
    if(u1)add(u1);
    if(!s1&&!u1)break;
   }
   // Tier 2b: relax maxPerSkill/pair on steady, fresh, then uncooled (still honoring cooldowns)
   if(out.length<size){
    var rem;while(out.length<size&&(rem=nextSteady(false)))add(rem);
    rest.forEach(function(q){if(out.length<size)add(q);});
    ear.forEach(function(q){if(out.length<size)add(q);});
    uncooled.forEach(function(q){if(out.length<size)add(q);});
   }
   // Tier 3: tiny bank fallback — release cooled items oldest-first
   if(out.length<size){
    var cooled=qs.concat(hwList).filter(function(q){return!used[q.id];})
     .sort(function(a,b){return(it(a)?it(a).last:0)-(it(b)?it(b).last:0);});
    cooled.forEach(function(q){if(out.length<size)add(q);});
   }
  }
  return out;
 }
 // Which questions of a group are old mistakes coming back (missed once, learned since).
 function reviews(ids,state){return(ids||[]).filter(function(id){var x=state.items[id];return !!x&&x.right>=1&&x.wrong>0;});}
 // After a wrong answer: not the same question again (the child would just take the other option), but another character
 // that poses the same contrast, with the right answer on either side of it by chance. Returns an id or null.
 function syls(q){return q.type!=='listen'&&q.options.every(isSyllable);}
 function followUp(q,pick,bank,used,rng){
  rng=rng||Math.random;used=used||{};
  var free=bank.filter(function(c){return c.id!==q.id&&!used[c.id]&&(!c.ch||c.ch!==q.ch);}),list=[];
  // a question about a character is followed by one about a character, not by a bare letter or final
  function any(l){if(q.ch){var w=l.filter(function(c){return c.ch;});if(w.length)l=w;}return l.length?l[Math.floor(rng()*l.length)%l.length].id:null;}
  if(q.type==='listen')return any(free.filter(function(c){return c.type==='listen'&&c.skill===q.skill;}));
  if(syls(q)&&q.options[pick]){
   var a=parse(q.options[q.answer]),b=parse(q.options[pick]),dim=a.ini!==b.ini?'ini':a.fin!==b.fin?'fin':a.tone!==b.tone?'tone':'';
   if(dim){
    var side=function(v,w){return free.filter(function(c){
     if(!syls(c))return false;var x=parse(c.options[c.answer]);if(x[dim]!==v)return false;
     return c.options.some(function(o){var p=parse(o);return p[dim]===w&&(dim==='ini'||p.ini===x.ini)&&(dim==='fin'||p.fin===x.fin)&&(dim==='tone'||p.tone===x.tone);});});};
    var flip=rng()<0.5;list=flip?side(a[dim],b[dim]):side(b[dim],a[dim]);
    if(!list.length)list=flip?side(b[dim],a[dim]):side(a[dim],b[dim]);
    if(list.length)return any(list);
   }
  }
  return any(free.filter(function(c){return c.skill===q.skill&&(c.type||'')===(q.type||'')&&c.type!=='listen';}));
 }
 // Spelling it yourself: the initial, the final and the tone are chosen one by one, so there is no ready answer to remember.
 // Only for questions about how one syllable is spelled; null for everything else.
 var NEAR_INI={zh:['z','ch','j'],ch:['c','zh','q'],sh:['s','x','ch'],z:['zh','c','j'],c:['ch','z','q'],s:['sh','x','c'],n:['l','m'],l:['n','r'],f:['h','t'],h:['f','k'],r:['l','z'],
  b:['d','p'],d:['b','t'],p:['q','b'],q:['p','j','x'],j:['q','zh','x'],x:['sh','s','j'],g:['k','h'],k:['g','h'],t:['d','f'],m:['n','w'],y:['w','i'],w:['y','u']};
 var NEAR_FIN={ui:['iu','ei'],iu:['ui','ou'],ei:['ie','ai'],ie:['ei','ia'],ou:['uo','ao'],uo:['ou','o'],ai:['ei','ia'],ao:['ou','uo'],un:['en','ui'],ong:['eng','ang'],uan:['uang','an'],ian:['iang','an'],e:['o','uo'],o:['uo','e']};
 var ALL_INI=['b','p','m','f','d','t','n','l','g','k','h','j','q','x','zh','ch','sh','r','z','c','s','y','w'];
 var ALL_FIN=['an','ang','en','eng','in','ing','ong','ai','ei','ao','ou','ia','ie','ua','uo','ui','iu','un','a','o','e','i','u'];
 var NOT_SPELL={listen:1,tone:1,tonepos:1,whole:1,letter:1,mark:1,blend:1};
 function compose(ini,fin,tone){return C.toneMark(ini+fin,tone);}
 function spellParts(q,rng){
  rng=rng||Math.random;
  if(!q||NOT_SPELL[q.type]||!Array.isArray(q.options)||!q.options.every(isSyllable))return null;
  var a=parse(q.options[q.answer]);
  if(!a.fin||!a.tone||compose(a.ini,a.fin,a.tone)!==q.options[q.answer])return null;
  var others=q.options.map(parse);
  if(!others.some(function(p){return p.ini!==a.ini||p.fin!==a.fin;}))return null;
  function four(right,first,pool){
   var out=[right];first.concat(pool).forEach(function(v){if(v&&out.length<4&&out.indexOf(v)<0)out.push(v);});
   out=C.shuffle(out,rng);return{options:out,answer:out.indexOf(right)};
  }
  var at=Math.floor(rng()*ALL_FIN.length)%ALL_FIN.length,pool=ALL_FIN.slice(at).concat(ALL_FIN.slice(0,at));
  pool.sort(function(x,y){return(y.charAt(0)===a.fin.charAt(0)?1:0)-(x.charAt(0)===a.fin.charAt(0)?1:0);});
  return{ini:a.ini?four(a.ini,others.map(function(p){return p.ini;}).concat(NEAR_INI[a.ini]||[]),C.shuffle(ALL_INI.slice(),rng)):null,
   fin:four(a.fin,others.map(function(p){return p.fin;}).concat(NASAL[a.fin]?[NASAL[a.fin]]:[],NEAR_FIN[a.fin]||[]),pool),tone:a.tone};
 }

 // The kingdom (2026-11-15: the parent said the practice felt endless). Worked out from the progress alone, nothing new is
 // stored: old records count from the start, and the rewards go wherever the progress goes (sync, export, another device).
 // A question is learned once it was answered right on a first try (the drill moves it out of box 0 only then; retries
 // and taps after a mistake never count). Ten learned questions pass a level. Task-pack words are left out of the size, so
 // the kingdom is equally big on every device.
 var PER=10,EVERY=1,BIG=5;
 // Every five levels a pokemon hatches (2026-11-15: Happy asked for pokemon instead of the first made-up monsters). The
 // order is fixed, so the same level hatches the same one on every device; the ones he knows come first, the legends last.
 // img / anim are the shizi app's own picture and clip numbers (its catalog numbers, not the national pokedex: 25 is 波波
 // there and 皮卡丘 is 39). tools/pokemon-assets.mjs makes the family-only copies from this list; without them the emoji shows.
 var MONSTERS=[
  {icon:"🌿",name:"妙蛙草",img:2,anim:2},{icon:"🌿",name:"妙蛙花",img:3,anim:3},{icon:"🔥",name:"火恐龙",img:7,anim:7},{icon:"🔥",name:"喷火龙",img:8,anim:8},{icon:"⚡",name:"皮卡丘",img:39,anim:45,says:"皮卡皮卡！我们一起闯拼音王国！",big:1},
  {icon:"💧",name:"卡咪龟",img:13,anim:13},{icon:"💧",name:"水箭龟",img:14,anim:14},{icon:"🐛",name:"铁甲蛹",img:18,anim:18},{icon:"🐛",name:"独角虫",img:21,anim:21},{icon:"🔥",name:"小火龙",img:6,anim:6,says:"尾巴上的火越烧越旺，就像你越练越棒！",big:1},
  {icon:"🐛",name:"铁壳蛹",img:22,anim:22},{icon:"🐛",name:"大针蜂",img:23,anim:23},{icon:"⭐",name:"比比鸟",img:26,anim:26},{icon:"⭐",name:"大比鸟",img:27,anim:27},{icon:"💧",name:"杰尼龟",img:12,anim:12,says:"杰尼杰尼！又学会了五十道题！",big:1},
  {icon:"⭐",name:"小拉达",img:29,anim:29},{icon:"⭐",name:"拉达",img:31,anim:31},{icon:"⭐",name:"烈雀",img:33,anim:33},{icon:"⭐",name:"大嘴雀",img:34,anim:34},{icon:"🌱",name:"妙蛙种子",img:1,anim:1,says:"背上的种子发芽啦，你也在长大！",big:1},
  {icon:"☠️",name:"阿柏蛇",img:35,anim:35},{icon:"☠️",name:"阿柏怪",img:36,anim:36},{icon:"⛰️",name:"穿山鼠",img:49,anim:49},{icon:"⛰️",name:"穿山王",img:51,anim:51},{icon:"🦊",name:"伊布",img:217,anim:217,says:"伊布伊布！下一关见！",big:1},
  {icon:"☠️",name:"尼多兰",img:53,anim:53},{icon:"☠️",name:"尼多娜",img:54,anim:54},{icon:"☠️",name:"尼多后",img:55,anim:55},{icon:"☠️",name:"尼多朗",img:56,anim:56},{icon:"🎤",name:"胖丁",img:67,anim:67,says:"胖丁给你唱四个声调的歌！",big:1},
  {icon:"☠️",name:"尼多力诺",img:57,anim:57},{icon:"🧚",name:"皮皮",img:60,anim:60},{icon:"🧚",name:"皮可西",img:61,anim:61},{icon:"🔥",name:"六尾",img:62,anim:62},{icon:"🦆",name:"可达鸭",img:90,anim:90,says:"头好痛……可是拼音难不倒你！",big:1},
  {icon:"🔥",name:"九尾",img:64,anim:64},{icon:"⭐",name:"胖可丁",img:68,anim:68},{icon:"☠️",name:"大嘴蝠",img:70,anim:70},{icon:"🌿",name:"走路草",img:72,anim:72},{icon:"🐱",name:"喵喵",img:84,anim:84,says:"喵～你闯过的关越来越多啦！",big:1},
  {icon:"🌿",name:"臭臭花",img:73,anim:73},{icon:"🌿",name:"霸王花",img:74,anim:74},{icon:"🐛",name:"派拉斯",img:76,anim:76},{icon:"🐛",name:"派拉斯特",img:77,anim:77},{icon:"⚡",name:"皮丘",img:38,anim:38,says:"皮丘也想快快长大，像你一样！",big:1},
  {icon:"🐛",name:"毛球",img:78,anim:78},{icon:"🐛",name:"摩鲁蛾",img:79,anim:79},{icon:"⛰️",name:"地鼠",img:80,anim:80},{icon:"⛰️",name:"三地鼠",img:82,anim:82},{icon:"😴",name:"卡比兽",img:237,anim:237,says:"睡醒啦！你练了这么多关！",big:1},
  {icon:"⭐",name:"猫老大",img:88,anim:88},{icon:"💧",name:"哥达鸭",img:91,anim:91},{icon:"🥊",name:"猴怪",img:92,anim:92},{icon:"🥊",name:"火暴猴",img:93,anim:93},{icon:"⚡",name:"雷丘",img:47,anim:47,says:"十万伏特！为你放个大招！",big:1},
  {icon:"🔥",name:"卡蒂狗",img:94,anim:94},{icon:"🔥",name:"风速狗",img:95,anim:95},{icon:"💧",name:"蚊香蝌蚪",img:96,anim:96},{icon:"💧",name:"蚊香君",img:97,anim:97},{icon:"🐟",name:"鲤鱼王",img:211,anim:211,says:"不放弃的鲤鱼王，总有一天会变成暴鲤龙！",big:1},
  {icon:"💧",name:"蚊香泳士",img:98,anim:98},{icon:"🔮",name:"凯西",img:100,anim:100},{icon:"🔮",name:"勇基拉",img:101,anim:101},{icon:"🔮",name:"胡地",img:102,anim:102},{icon:"👻",name:"耿鬼",img:148,anim:148,says:"嘿嘿嘿，你已经闯过六十五关！",big:1},
  {icon:"🥊",name:"腕力",img:104,anim:104},{icon:"🥊",name:"豪力",img:105,anim:105},{icon:"🥊",name:"怪力",img:106,anim:106},{icon:"🌿",name:"喇叭芽",img:108,anim:108},{icon:"🐦",name:"波波",img:25,anim:25,says:"波波飞得高，你也学得好！",big:1},
  {icon:"🌿",name:"口呆花",img:109,anim:109},{icon:"🌿",name:"大食花",img:110,anim:110},{icon:"💧",name:"玛瑙水母",img:111,anim:111},{icon:"💧",name:"毒刺水母",img:112,anim:112},{icon:"🐛",name:"绿毛虫",img:17,anim:17,says:"一点一点吃，一点一点长大！",big:1},
  {icon:"🪨",name:"小拳石",img:113,anim:113},{icon:"🪨",name:"隆隆石",img:115,anim:115},{icon:"🪨",name:"隆隆岩",img:117,anim:117},{icon:"🔥",name:"小火马",img:119,anim:119},{icon:"🦋",name:"巴大蝶",img:19,anim:19,says:"绿毛虫变成巴大蝶，飞起来啦！",big:1},
  {icon:"🔥",name:"烈焰马",img:121,anim:121},{icon:"💧",name:"呆呆兽",img:123,anim:123},{icon:"💧",name:"呆壳兽",img:125,anim:125},{icon:"⚡",name:"小磁怪",img:130,anim:130},{icon:"🦇",name:"超音蝠",img:69,anim:69,says:"我的耳朵最灵，听音题我最拿手！",big:1},
  {icon:"⚡",name:"三合一磁怪",img:131,anim:131},{icon:"⭐",name:"大葱鸭",img:133,anim:133},{icon:"⭐",name:"嘟嘟",img:136,anim:136},{icon:"⭐",name:"嘟嘟利",img:137,anim:137},{icon:"🦏",name:"尼多王",img:58,anim:58,says:"力气越来越大，拼音越来越熟！",big:1},
  {icon:"💧",name:"小海狮",img:138,anim:138},{icon:"💧",name:"白海狮",img:139,anim:139},{icon:"☠️",name:"臭泥",img:140,anim:140},{icon:"☠️",name:"臭臭泥",img:142,anim:142},{icon:"❄️",name:"急冻鸟",img:239,anim:239,says:"传说中的急冻鸟来啦！",big:1},
  {icon:"💧",name:"大舌贝",img:144,anim:144},{icon:"💧",name:"刺甲贝",img:145,anim:145},{icon:"👻",name:"鬼斯",img:146,anim:146},{icon:"👻",name:"鬼斯通",img:147,anim:147},{icon:"⚡",name:"闪电鸟",img:241,anim:241,says:"传说中的闪电鸟来啦！",big:1},
  {icon:"🪨",name:"大岩蛇",img:151,anim:151},{icon:"🔮",name:"催眠貘",img:154,anim:154},{icon:"🔮",name:"引梦貘人",img:155,anim:155},{icon:"💧",name:"大钳蟹",img:156,anim:156},{icon:"🔥",name:"火焰鸟",img:243,anim:243,says:"传说中的火焰鸟来啦！",big:1},
  {icon:"💧",name:"巨钳蟹",img:157,anim:157},{icon:"⚡",name:"霹雳电球",img:159,anim:159},{icon:"⚡",name:"顽皮雷弹",img:160,anim:160},{icon:"🌿",name:"蛋蛋",img:161,anim:161},{icon:"🩷",name:"梦幻",img:251,anim:251,says:"梦幻很少出现，今天为你出来啦！",big:1},
  {icon:"🌿",name:"椰蛋树",img:162,anim:162},{icon:"⛰️",name:"卡拉卡拉",img:164,anim:164},{icon:"⛰️",name:"嘎啦嘎啦",img:165,anim:165},{icon:"🥊",name:"飞腿郎",img:168,anim:168},{icon:"🌊",name:"洛奇亚",img:375,anim:375,says:"大海的守护神洛奇亚来啦！",big:1},
  {icon:"🥊",name:"快拳郎",img:169,anim:169},{icon:"⭐",name:"大舌头",img:171,anim:171},{icon:"☠️",name:"瓦斯弹",img:173,anim:173},{icon:"☠️",name:"双弹瓦斯",img:174,anim:174},{icon:"🧠",name:"超梦",img:248,anim:248,says:"最强的超梦也佩服你！",big:1},
  {icon:"⛰️",name:"独角犀牛",img:176,anim:176},{icon:"⛰️",name:"钻角犀兽",img:177,anim:177},{icon:"⭐",name:"吉利蛋",img:180,anim:180},{icon:"🌿",name:"蔓藤怪",img:182,anim:182},{icon:"⚡",name:"超极巨化皮卡丘",img:46,anim:46,says:"整个拼音王国都闯完啦！皮卡丘变成了超极巨化！",big:1}
 ];
 // 2026-11-19 (the parent: six groups in a day and nothing moved, a pokemon far too seldom; four days to finish the book):
 // every level now has its own pokemon, 125 in all. The 25 of before stay at every fifth level (big:1, the well-known ones
 // and the legends), a hundred more of the first generation fill the levels between, in their own order.
 MONSTERS.forEach(function(m,i){if(!m.says)m.says=['收服成功！','太棒了，又过一关！','拼音越来越熟啦！','图鉴又多了一只！'][i%4];});
 // The four-day sprint: the levels in albums, one album a day. The first holds what was passed before the sprint began.
 var ALBUMS=[{name:'启程图鉴',from:1,to:22},{name:'森林图鉴',from:23,to:48,day:'2026-11-19'},{name:'火山图鉴',from:49,to:74,day:'2026-11-20'},
  {name:'海洋图鉴',from:75,to:100,day:'2026-11-21'},{name:'传说图鉴',from:101,to:125,day:'2026-11-22'}];
 // The album the next level belongs to, how full it is, and the album planned for this day (ymd, 'YYYY-MM-DD'; the last
 // one after the plan's end, none before its start).
 function album(passed,ymd){
  var cur=ALBUMS[ALBUMS.length-1],plan=null;
  for(var i=0;i<ALBUMS.length;i++){if(passed<ALBUMS[i].to){cur=ALBUMS[i];break;}}
  ALBUMS.forEach(function(a){if(a.day&&ymd&&a.day<=ymd)plan=a;});
  var got=Math.max(0,Math.min(passed,cur.to)-cur.from+1);
  return{name:cur.name,from:cur.from,to:cur.to,size:cur.to-cur.from+1,got:got,left:cur.to-cur.from+1-got,index:ALBUMS.indexOf(cur),
   plan:plan,planLeft:plan?Math.max(0,plan.to-passed):0};
 }
 // Today's road (2026-11-19, the parent after trying the albums: one aim a day, a hundred percent every evening). What is
 // left of the kingdom is shared out over the days until ROAD.end; today's share is a road of stations, ten learned
 // questions each: a treasure chest at every fifth, the day's legend at the last. start: how many questions were learned
 // when the day began (kept by the page, per day). Nothing else is stored.
 var ROAD={end:'2026-11-22',days:4,names:['森林之路','火山之路','海洋之路','传说之路'],boss:['急冻鸟','闪电鸟','火焰鸟','超梦'],
  chest:['皮卡丘','小火龙','伊布','雷丘','巴大蝶','尼多王','卡蒂狗','皮皮','地鼠','梦幻','蚊香蝌蚪','勇基拉','大食花','嘟嘟','洛奇亚','大岩蛇','巨钳蟹','独角犀牛','绿毛虫','超极巨化皮卡丘']};
 function monster(name){for(var i=0;i<MONSTERS.length;i++)if(MONSTERS[i].name===name)return MONSTERS[i];return null;}
 function daysLeft(ymd){var a=Date.parse(ymd+'T00:00:00Z'),b=Date.parse(ROAD.end+'T00:00:00Z'),n=Math.round((b-a)/86400000)+1;return isNaN(n)?1:Math.max(1,Math.min(ROAD.days,n));}
 function road(total,learned,start,ymd){
  var left=daysLeft(ymd),day=ROAD.days-left,rest=Math.max(0,total-start),quota=Math.min(rest,Math.ceil(rest/left/PER)*PER);
  var got=Math.max(0,Math.min(learned-start,quota)),stations=Math.ceil(quota/PER),done=got>=quota,at=done?stations:Math.floor(got/PER),inSt=done?0:got%PER;
  return{day:day,left:left,name:ROAD.names[day%ROAD.names.length],quota:quota,got:got,stations:stations,at:at,inStation:inSt,hearts:done?0:Math.min(PER,quota-at*PER)-inSt,
   pct:quota?Math.floor(1000*got/quota)/10:100,done:done,boss:monster(ROAD.boss[day%ROAD.boss.length]),extra:Math.max(0,learned-start-quota)};
 }
 // what stands at station i of a road (0-based), and the pokemon whose clip is its prize
 function stop(r,i){if(r.kinds)return r.kinds[i]||'gem';return i===r.stations-1?'boss':(i+1)%5===0?'chest':'gem';}   // kinds: the ten-day plan's own road
 function prize(r,i){var k=stop(r,i);return k==='boss'?r.boss:k==='chest'?monster(ROAD.chest[(r.day*5+Math.floor(i/5))%ROAD.chest.length]):null;}
 // The clips' version: part of the file name, because a phone keeps a clip forever under its path (kingdom-sw.js).
 // v2 (2026-11-15): the 5-second clips from the shizi server, with their sound. Bump it whenever the clips are made anew.
 var CLIPS='v2';
 function pokemon(m){return m?{video:'pokemon/'+m.anim+'.'+CLIPS+'.mp4',image:'pokemon/'+m.img+'.png'}:null;}
 // Plays a clip with its sound if the browser allows it, else muted (a tap then plays the sound). 'sound', 'muted' or 'blocked'.
 function playClip(v){
  function go(){try{var r=v.play();return r&&typeof r.then==='function'?r:Promise.resolve();}catch(e){return Promise.reject(e);}}
  v.muted=false;
  return go().then(function(){return 'sound';},function(){v.muted=true;return go().then(function(){return 'muted';},function(){return 'blocked';});});
 }
 function kingdom(bank,state){
  var total=0,learned=0,items=state&&state.items||{};
  (bank||[]).forEach(function(q){if(!q||q.pack)return;total++;var it=items[q.id];if(it&&it.right>=1)learned++;});
  var levels=Math.ceil(total/PER),passed=learned>=total?levels:Math.floor(learned/PER),inLevel=passed>=levels?0:learned-passed*PER;
  var n=Math.min(Math.floor(passed/EVERY),MONSTERS.length);
  // pct1: by learned questions, one decimal, so every group moves it (pct, by whole levels, stood still for a whole level)
  return{total:total,learned:learned,levels:levels,passed:passed,pct:levels?Math.floor(100*passed/levels):0,pct1:total?Math.floor(1000*learned/total)/10:0,inLevel:inLevel,
   left:passed>=levels?0:Math.min(PER,total-passed*PER)-inLevel,monsters:MONSTERS.slice(0,n),nextEgg:n<MONSTERS.length&&(n+1)*EVERY<=levels?(n+1)*EVERY-passed:0};
 }
 // Stars for one finished group, from its first-try score (a retry after a mistake is never counted, a follow-up question
 // is a question of its own). A group left early earns none. Guessing between two options gives about half: one star.
 function stars(session){
  if(!session||!(session.total>=PER)||typeof session.firstTry!=='number')return 0;
  var r=session.firstTry/session.total;return r>=0.9?3:r>=0.7?2:1;
 }
 // The monsters a group hatched: the difference between the kingdom before it and after it.
 function hatched(before,after){return(after&&after.monsters||[]).slice((before&&before.monsters||[]).length);}
 root.PinyinQuiz={VALID_SYL:VALID_SYL,kingdom:kingdom,pokemon:pokemon,playClip:playClip,CLIPS:CLIPS,stars:stars,hatched:hatched,MONSTERS:MONSTERS,PER:PER,EVERY:EVERY,BIG:BIG,ALBUMS:ALBUMS,album:album,sprint:sprint,reviews:reviews,ROAD:ROAD,monster:monster,road:road,stop:stop,prize:prize,daysLeft:daysLeft,followUp:followUp,spellParts:spellParts,compose:compose,SKILLS:SKILLS,WEAK:WEAK,parse:parse,confusions:confusions,why:why,fromItems:fromItems,build:build,fromPack:fromPack,validPack:validPack,listen:listen,daily:daily,parts:parts};
})(typeof globalThis!=='undefined'?globalThis:this);
