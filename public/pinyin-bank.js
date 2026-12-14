// The question bank. Built around what Happy got wrong on 2026-11-09/10 (homework photos, the evening recordings and the
// teacher's worksheets): tones, flat/curled tongue, front/back nasals, l/n, compound finals, three-part syllables, whole syllables.
// Every answer is written as [syllable, tone] and marked by PinyinCore.toneMark, so no tone mark is typed by hand.
(function(root){
 'use strict';
 var mark=root.PinyinCore.toneMark,B=[];
 var TONE=['','第一声，声音又高又平','第二声，声音往上扬','第三声，声音先降再升，拐个弯','第四声，声音从高往下降'];
 function py(p){return mark(p[0],p[1]);}
 function push(q){B.push(q);}
 // tone(id, word, char, syllable, tone, picture): which of the four tones.
 function tone(id,word,ch,syl,n,pic){push({id:'tone-'+id,skill:'tone',word:word,ch:ch,pic:pic||'',say:word,prompt:'「'+ch+'」读第几声？',
  options:[1,2,3,4].map(function(t){return mark(syl,t);}),answer:n-1,fixed:true,hint:'「'+ch+'」读 '+mark(syl,n)+'，'+TONE[n]+'。'});}
 // two(skill, id, word, char, right, wrong, why, picture): pick the right spelling out of two.
 function two(skill,id,word,ch,right,wrong,why,pic){push({id:skill+'-'+id,skill:skill,word:word,ch:ch,pic:pic||'',say:word,prompt:'「'+ch+'」怎么拼？',
  options:[py(right),py(wrong)],answer:0,hint:'「'+ch+'」读 '+py(right)+'。'+why});}
 var FLAT='平舌音，舌尖平平地顶住牙齿背。',CURL='翘舌音，舌尖要翘起来。';
 var FRONT='前鼻音，舌尖顶住上牙床收尾。',BACK='后鼻音，嘴巴张开、舌根往后收尾。';
 var L='声母是 l，气从舌头两边出来，捏住鼻子也能读。',N='声母是 n，气从鼻子出来，捏住鼻子就读不出。';

 tone('shan','扇子','扇','shan',4,'🪭');tone('lei','很累','累','lei',4,'😮‍💨');tone('pan','盼望','盼','pan',4);tone('kao','靠近','靠','kao',4);
 tone('jin','尽力','尽','jin',4,'💪');tone('quan','全家','全','quan',2,'👨‍👩‍👧');tone('chang','很长','长','chang',2,'📏');tone('zai','再见','再','zai',4,'👋');
 tone('wei','因为','为','wei',4);tone('di','海底','底','di',3,'🌊');tone('bei','被子','被','bei',4,'🛏️');tone('chui','吹风','吹','chui',1,'🌬️');
 tone('qiu','皮球','球','qiu',2,'⚽');tone('ma','小马','马','ma',3,'🐴');tone('hua','红花','花','hua',1,'🌸');tone('niao','小鸟','鸟','niao',3,'🐦');
 tone('yu','小鱼','鱼','yu',2,'🐟');tone('cao','小草','草','cao',3,'🌱');tone('yue','月亮','月','yue',4,'🌙');

 two('zcs','ci','一次','次',['ci',4],['chi',4],FLAT);two('zcs','si','四个','四',['si',4],['shi',4],FLAT,'4️⃣');two('zcs','shi','十个','十',['shi',2],['si',2],CURL,'🔟');
 two('zcs','san','三个','三',['san',1],['shan',1],FLAT,'3️⃣');two('zcs','shan','大山','山',['shan',1],['san',1],CURL,'⛰️');two('zcs','zi','写字','字',['zi',4],['zhi',4],FLAT,'✏️');
 two('zcs','zhi','白纸','纸',['zhi',3],['zi',3],CURL,'📄');two('zcs','zao','早上','早',['zao',3],['zhao',3],FLAT,'🌅');two('zcs','zhao','找一找','找',['zhao',3],['zao',3],CURL,'🔍');
 two('zcs','ca','擦桌子','擦',['ca',1],['cha',1],FLAT,'🧽');two('zcs','cha','喝茶','茶',['cha',2],['ca',2],CURL,'🍵');two('zcs','zhuo','桌子','桌',['zhuo',1],['zuo',1],CURL);
 two('zcs','chi','尺子','尺',['chi',3],['ci',3],CURL,'📏');two('zcs','shu','梳子','梳',['shu',1],['su',1],CURL,'🪮');two('zcs','che','汽车','车',['che',1],['ce',1],CURL,'🚗');
 two('zcs','she','小蛇','蛇',['she',2],['se',2],CURL,'🐍');two('zcs','cai','白菜','菜',['cai',4],['chai',4],FLAT,'🥬');

 two('nasal','chuang','窗户','窗',['chuang',1],['chuan',1],'ang 是'+BACK,'🪟');two('nasal','ying','樱桃','樱',['ying',1],['yin',1],'ing 是'+BACK,'🍒');
 two('nasal','ying4','很硬','硬',['ying',4],['yin',4],'ing 是'+BACK,'🪨');two('nasal','pan','盼望','盼',['pan',4],['pang',4],'an 是'+FRONT);
 two('nasal','shan','大山','山',['shan',1],['shang',1],'an 是'+FRONT,'⛰️');two('nasal','shang','上面','上',['shang',4],['shan',4],'ang 是'+BACK,'⬆️');
 two('nasal','xing','星星','星',['xing',1],['xin',1],'ing 是'+BACK,'⭐');two('nasal','xin','爱心','心',['xin',1],['xing',1],'in 是'+FRONT,'❤️');
 two('nasal','deng','电灯','灯',['deng',1],['den',1],'eng 是'+BACK,'💡');two('nasal','men','大门','门',['men',2],['meng',2],'en 是'+FRONT,'🚪');
 two('nasal','feng','大风','风',['feng',1],['fen',1],'eng 是'+BACK,'🌬️');two('nasal','han','出汗','汗',['han',4],['hang',4],'an 是'+FRONT,'💦');
 two('nasal','yang','秧苗','秧',['yang',1],['yan',1],'ang 是'+BACK,'🌾');two('nasal','shang1','受伤','伤',['shang',1],['shan',1],'ang 是'+BACK,'🩹');
 two('nasal','lan','蓝色','蓝',['lan',2],['lang',2],'an 是'+FRONT,'🔵');two('nasal','chuan','小船','船',['chuan',2],['chuang',2],'an 是'+FRONT,'⛵');
 two('nasal','chuang2','小床','床',['chuang',2],['chuan',2],'ang 是'+BACK,'🛏️');two('nasal','deng2','登山','登',['deng',1],['den',1],'eng 是'+BACK,'🧗');two('nasal','jing','敬老','敬',['jing',4],['jin',4],'ing 是'+BACK,'👵');two('nasal','jin','金鱼','金',['jin',1],['jing',1],'in 是'+FRONT,'🐠');

 two('ln','lv','绿色','绿',['lü',4],['nü',4],L,'🟢');two('ln','niu','小牛','牛',['niu',2],['liu',2],N,'🐮');two('ln','niao','小鸟','鸟',['niao',3],['liao',3],N,'🐦');
 two('ln','li','梨子','梨',['li',2],['ni',2],L,'🍐');two('ln','nai','牛奶','奶',['nai',3],['lai',3],N,'🥛');two('ln','lu','马路','路',['lu',4],['nu',4],L,'🛣️');
 two('ln','nv','女孩','女',['nü',3],['lü',3],N,'👧');two('ln','lan','蓝色','蓝',['lan',2],['nan',2],L,'🔵');two('ln','nan','男孩','男',['nan',2],['lan',2],N,'👦');
 two('ln','long','大龙','龙',['long',2],['nong',2],L,'🐉');two('ln','nao','闹钟','闹',['nao',4],['lao',4],N,'⏰');two('ln','lao','老师','老',['lao',3],['nao',3],L,'👩‍🏫');
 two('ln','liu','六个','六',['liu',4],['niu',4],L,'6️⃣');two('ln','ni','你好','你',['ni',3],['li',3],N,'👋');two('ln','la','拉手','拉',['la',1],['na',1],L,'🤝');

 var AI='ai 的口型从大到小：先 a 后 i。',EI='ei：先 e 后 i。',UI='ui：先 u 后 i，声调标在后面的 i 上。',IU='iu：先 i 后 u，声调标在后面的 u 上。';
 two('vowel','pai','排队','排',['pai',2],['pei',2],AI,'🧍');two('vowel','pai1','拍手','拍',['pai',1],['pei',1],AI,'👏');two('vowel','zai','再见','再',['zai',4],['zei',4],AI,'👋');
 two('vowel','chui','垂下来','垂',['chui',2],['chiu',2],UI);two('vowel','qiu','皮球','球',['qiu',2],['qui',2],IU,'⚽');two('vowel','liu','六个','六',['liu',4],['lui',4],IU,'6️⃣');
 two('vowel','shui','喝水','水',['shui',3],['shiu',3],UI,'💧');two('vowel','hui','回家','回',['hui',2],['hiu',2],UI,'🏠');two('vowel','niu','小牛','牛',['niu',2],['nui',2],IU,'🐮');
 two('vowel','bai','白色','白',['bai',2],['bei',2],AI,'⚪');two('vowel','fei','飞机','飞',['fei',1],['fai',1],EI,'✈️');two('vowel','mei','妹妹','妹',['mei',4],['mai',4],EI,'👧');
 two('vowel','hei','黑色','黑',['hei',1],['hai',1],EI,'⚫');two('vowel','gui','乌龟','龟',['gui',1],['giu',1],UI,'🐢');two('vowel','jiu','九个','九',['jiu',3],['jui',3],IU,'9️⃣');
 two('vowel','dui','对了','对',['dui',4],['diu',4],UI,'✅');two('vowel','lai','过来','来',['lai',2],['lei',2],AI);two('vowel','mao','小猫','猫',['mao',1],['mou',1],'ao：先 a 后 o。','🐱');
 two('vowel','gou','小狗','狗',['gou',3],['gao',3],'ou：先 o 后 u。','🐶');

 // blend(id, word, char, [initial, medial, final], tone, right, wrongs, picture): put three parts together.
 function blend(id,word,ch,parts,n,right,wrongs,pic,extra){push({id:'blend-'+id,skill:'blend',word:word,ch:ch,pic:pic||'',say:word,
  prompt:'拼一拼：'+parts[0]+' — '+parts[1]+' — '+mark(parts[2],n),options:[mark(right,n)].concat(wrongs.map(function(w){return mark(w,n);})),answer:0,
  hint:parts[0]+' — '+parts[1]+' — '+mark(parts[2],n)+' 连起来读得又快又连贯，就是 '+mark(right,n)+'（'+word+'的'+ch+'）。'+(extra||'')});}
 var NODOT='ü 碰到 j q x，去掉两点写成 u，读的时候还是 ü。';
 blend('huan','换衣服','换',['h','u','an'],4,'huan',['han','hun'],'🔄');blend('shuang','一双鞋','双',['sh','u','ang'],1,'shuang',['shang','shuan'],'👟');
 blend('quan','全家','全',['q','ü','an'],2,'quan',['qian','qun'],'👨‍👩‍👧',NODOT);blend('hua','红花','花',['h','u','a'],1,'hua',['ha','hu'],'🌸');
 blend('gua','西瓜','瓜',['g','u','a'],1,'gua',['ga','gu'],'🍉');blend('jia','我的家','家',['j','i','a'],1,'jia',['ja','ji'],'🏠');
 blend('chuang','窗户','窗',['ch','u','ang'],1,'chuang',['chang','chuan'],'🪟');blend('xiao','很小','小',['x','i','ao'],3,'xiao',['xao','xiu'],'🤏');
 blend('guo','水果','果',['g','u','o'],3,'guo',['go','gu'],'🍎');blend('liang','两个','两',['l','i','ang'],3,'liang',['lang','lian'],'✌️');
 blend('xue','下雪','雪',['x','ü','e'],3,'xue',['xie','xu'],'❄️',NODOT);blend('kuai','很快','快',['k','u','ai'],4,'kuai',['kai','kui'],'⚡');

 // whole(id, right, wrongs): which one is read as a whole.
 function whole(right,wrongs){push({id:'whole-'+right,skill:'whole',word:'',pic:'',say:'',prompt:'哪一个是整体认读音节？',options:[right].concat(wrongs),answer:0,
  hint:right+' 是整体认读音节，要整个直接读，不拆开拼。16 个：zhi chi shi ri、zi ci si、yi wu yu、ye yue yuan、yin yun ying。'});}
 whole('zhi',['zha','zhu']);whole('chi',['cha','chu']);whole('shi',['sha','she']);whole('ri',['re','ru']);whole('zi',['za','zu']);whole('ci',['ca','cu']);
 whole('si',['sa','su']);whole('yi',['ya','yao']);whole('wu',['wa','wo']);whole('yu',['you','yao']);whole('ye',['ya','yan']);whole('yue',['you','yao']);
 whole('yuan',['yan','yang']);whole('yin',['yan','yang']);whole('yun',['yong','you']);whole('ying',['yang','yong']);
 // kind(id, letters, which): the teacher's sorting exercise (flat initials, curled initials, whole syllables).
 var KINDS=['平舌声母','翘舌声母','整体认读音节'],WHY=['z c s 是平舌声母。','zh ch sh r 是翘舌声母。','后面带了 i，就是整体认读音节，要整个读。'];
 function kind(s,k){push({id:'kind-'+s,skill:'whole',word:'',pic:'',say:'',prompt:'「'+s+'」是哪一类？',options:KINDS.slice(),answer:k,fixed:true,hint:'「'+s+'」是'+KINDS[k]+'。'+WHY[k]});}
 kind('z',0);kind('c',0);kind('s',0);kind('zh',1);kind('ch',1);kind('sh',1);kind('r',1);kind('zhi',2);kind('chi',2);kind('shi',2);kind('ri',2);kind('ci',2);

 root.PinyinBank=B;

 // 读一读: the child reads one syllable aloud, the parent presses right or wrong. One item per syllable, taken from the
 // answers above, plus the whole syllables the click drill only asks about by name.
 var R=[],seen={};
 function read(skill,text,word,ch,pic){if(seen[text])return;seen[text]=1;
  R.push({id:'read-'+text,kind:'read',skill:skill,text:text,word:word,ch:ch,pic:pic||'',say:word,hint:text+'：'+word+'的「'+ch+'」。'});}
 B.forEach(function(q){if(q.ch)read(q.skill,q.options[q.answer],q.word,q.ch,q.pic);});
 [['zhi',1,'知道','知','💡'],['chi',1,'吃饭','吃','🍚'],['shi',1,'老师','师','👩‍🏫'],['ri',4,'日子','日','📅'],['yi',1,'衣服','衣','👕'],['wu',3,'五个','五','5️⃣'],
  ['ye',4,'叶子','叶','🍃'],['yuan',2,'圆圈','圆','⭕'],['yin',1,'声音','音','🔔'],['yun',2,'白云','云','☁️']]
  .forEach(function(w){read('whole',mark(w[0],w[1]),w[2],w[3],w[4]);});
 root.PinyinReadBank=R;
})(typeof globalThis!=='undefined'?globalThis:this);
