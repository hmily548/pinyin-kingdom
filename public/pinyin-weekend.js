// Weekend two-day Pinyin Dictation Bootcamp (2026-11-28 Sat & 2026-11-29 Sun):
// Built around Teacher Wu's Nov 27 parent notice for Happy (No. 21):
//   1. Read the 3 canonical tables (声母 23 / 韵母 24 / 整体认读 16 = 63) in order and shuffled before writing.
//   2. Timed pen-and-paper dictation (hidden prompt -> countdown -> pop-up answer sheet for self-check & circled mistakes).
//   3. Targeted confusable pairs (b/d, p/q, ei/ui, ie/üe, an/en/in) using real words from PinyinAudio.
//   4. Lesson 2 《江南》 read-aloud + hidden-pinyin pen-write check, plus error-book clearing and parent "已过关" sign-off.
// Plain ES5 IIFE (no modules) like the rest of public/pinyin-*.js.
(function(root){
 'use strict';
 var KEY='happy-pinyin-weekend-v1';
 var DATES=['2026-11-28','2026-11-29'];
 var DAY=86400000;

 var TABLES={
  shengmu:{
   id:'shengmu',
   title:'声母表（23 个）',
   hint:'声母共 23 个（分 7 组：4 + 4 + 3 + 3 + 4 + 3 + 2）：唇音 → 舌尖 → 舌根 → 舌面 → 翘舌 → 平舌 → 隔音。',
   groups:[
    {name:'唇音（4 个）',items:['b','p','m','f']},
    {name:'舌尖（4 个）',items:['d','t','n','l']},
    {name:'舌根（3 个）',items:['g','k','h']},
    {name:'舌面（3 个）',items:['j','q','x']},
    {name:'翘舌（4 个）',items:['zh','ch','sh','r']},
    {name:'平舌（3 个）',items:['z','c','s']},
    {name:'隔音（2 个）',items:['y','w']}
   ]
  },
  yunmu:{
   id:'yunmu',
   title:'韵母表（24 个）',
   hint:'韵母共 24 个（分 4 组：6 + 9 + 5 + 4）：单韵母 → 复韵母 → 前鼻韵母 → 后鼻韵母。别漏掉 ü 和 üe/ün 上的两点！',
   groups:[
    {name:'单韵母（6 个）',items:['a','o','e','i','u','ü']},
    {name:'复韵母（9 个）',items:['ai','ei','ui','ao','ou','iu','ie','üe','er']},
    {name:'前鼻韵母（5 个）',items:['an','en','in','un','ün']},
    {name:'后鼻韵母（4 个）',items:['ang','eng','ing','ong']}
   ]
  },
  zhengti:{
   id:'zhengti',
   title:'整体认读音节（16 个）',
   hint:'整体认读共 16 个（分 5 组：4 + 3 + 3 + 3 + 3）：翘舌整体 → 平舌整体 → 大 y/w → ye/yue/yuan → 鼻音整体。直接读不拼拆！',
   groups:[
    {name:'翘舌整体（4 个）',items:['zhi','chi','shi','ri']},
    {name:'平舌整体（3 个）',items:['zi','ci','si']},
    {name:'大 y/w 组（3 个）',items:['yi','wu','yu']},
    {name:'ye / yue / yuan（3 个）',items:['ye','yue','yuan']},
    {name:'鼻音整体（3 个）',items:['yin','yun','ying']}
   ]
  }
 };

 var TIPS={
  b:'右下半圆 b（肚子朝右，像 6），不要写成 d。',
  p:'右上半圆 p（头朝右，像倒 9），不要写成 q。',
  m:'两个门洞 m（读双唇闭拢鼻音）。',
  f:'伞柄朝上像拐杖 f（上牙轻咬下唇）。',
  d:'左下半圆 d（肚子朝左，和 b 对着站），马蹄哒哒 d。',
  t:'伞柄朝下 t（像雨伞倒挂，和 f 相反）。',
  n:'一个门洞 n（捏住鼻子就发不出，区分 l）。',
  l:'一根小棍 l（气从舌头两边出来，捏鼻子也能读）。',
  g:'9 字加弯 g（鸽子花环 g）。',
  k:'一挺机枪 k（蝌蚪靠着水草 k）。',
  h:'一把椅子 h（喝水靠椅背 h）。',
  j:'竖左弯带点 j（头上两点只有一粒米）。',
  q:'左上半圆 q（头朝左，像数字 9，和 p 相反）。',
  x:'一个大叉 x（西瓜切两刀 x）。',
  zh:'翘舌声母 zh：z 加上翘舌小椅子 h。',
  ch:'翘舌声母 ch：c 加上翘舌小椅子 h。',
  sh:'翘舌声母 sh：s 加上翘舌小椅子 h。',
  r:'翘舌声母 r：小苗出土，不加 h，嗓子震动。',
  z:'平舌声母 z（写字 2 字形，舌尖平平抵牙背）。',
  c:'平舌声母 c（刺猬半圆开口右）。',
  s:'平舌声母 s（蚕儿吐丝 8 字半弯）。',
  y:'大 y 声母（树杈 y，两笔写成）。',
  w:'大 w 声母（屋顶 w，两笔写成）。',
  a:'张大嘴巴 a a a（圆脸小辫，标调老大最先找）。',
  o:'圆圆嘴巴 o o o（一笔写成圆圈）。',
  e:'扁扁嘴巴 e e e（横折左弯一笔写）。',
  i:'像根蜡烛 i i i（先写竖再点点，标调时点要去掉）。',
  u:'像只茶杯 u u u（不要漏写右边竖）。',
  'ü':'小鱼吐泡 ü ü ü（两点千万不能漏！）。',
  ai:'先 a 后 i 是 ai：挨着坐 ai ai ai。',
  ei:'先 e 后 i 是 ei：e 在前 i 在后（飞机 fēi、妹妹 mèi）。',
  ui:'先 u 后 i 是 ui：u 在前 i 在后，调号标在后面的 i 上（水池 shuǐ、嘴巴 zuǐ）。',
  ao:'先 a 后 o 是 ao：棉袄 ao ao ao。',
  ou:'先 o 后 u 是 ou：海鸥 ou ou ou。',
  iu:'i 在前 u 在后（和 ui 相反）：调号标在后面的 u 上（牛奶 niú、皮球 qiú）。',
  ie:'i 在前 e 在后是 ie（蝴蝶 dié、姐姐 jiě，区分 üe）。',
  'üe':'ü 在前 e 在后是 üe（两点别漏！遇 j q x y 去两点写 ue：雪花 xuě、月儿 yuè）。',
  er:'特殊卷舌韵母 er（e 牵着小 r，不做声母小尾巴）。',
  an:'张大嘴前鼻音 an（天安门 an，舌尖最后抵上牙床）。',
  en:'扁扁嘴前鼻音 en（摁门铃 en，舌尖抵住上牙床）。',
  'in':'微笑嘴前鼻音 in（爱心 xīn，i 带一条尾巴 n）。',
  un:'前鼻音 un（大车轮 un，u + n）。',
  'ün':'小鱼吹泡前鼻音 ün（白云 ün，ü 上两点不能忘）。',
  ang:'后鼻音 ang（an 后加 g：大山羊 ang，嘴巴张大）。',
  eng:'后鼻音 eng（en 后加 g：台灯 eng，长沙宝宝注意 d t 后只有 eng 没有 en）。',
  ing:'后鼻音 ing（in 后加 g：老鹰 yīng，d t n 后只有 ing 没有 in）。',
  ong:'后鼻音 ong（嘴巴圆圆：恐龙 lóng，声母 s 后只有 song 没有 shong）。',
  zhi:'整体认读 zhi：zh 带上不发音的小 i，整块读。',
  chi:'整体认读 chi：ch 带上不发音的小 i，整块读。',
  shi:'整体认读 shi：sh 带上不发音的小 i，整块读。',
  ri:'整体认读 ri：r 带上小 i，整块读，不拆拼。',
  zi:'整体认读 zi：平舌 z 带上小 i，整块读。',
  ci:'整体认读 ci：平舌 c 带上小 i，整块读。',
  si:'整体认读 si：平舌 s 带上小 i，整块读。',
  yi:'整体认读 yi：大 y 牵小 i，两点去掉是 yi。',
  wu:'整体认读 wu：大 w 牵小 u（注意不是 v），整块读。',
  yu:'整体认读 yu：小 ü 见大 y 擦眼泪去掉两点，写成 yu 还是读 ü！',
  ye:'整体认读 ye：韵母 ie 变成音节，小 i 变大 y，写成 ye。',
  yue:'整体认读 yue：小 üe 见大 y 去掉两点，写成 yue。',
  yuan:'整体认读 yuan：大 y + üan 去两点，三音整体直接认。',
  yin:'整体认读 yin：大 y 牵着前鼻音 in，整块读。',
  yun:'整体认读 yun：小 ün 见大 y 擦眼泪去掉两点，写成 yun。',
  ying:'整体认读 ying：大 y 牵着后鼻音 ing（老鹰 yīng）。'
 };

 // All words verified in public/pinyin-audio.js across MacBook & Mac mini builds.
 var CONFUSABLE_DAY1=[
  {word:'爸爸',ch:'爸',py:'bà',pair:'b / d',tip:'右下半圆 b：爸爸的爸是 bà（不是 dà）。'},
  {word:'大米',ch:'大',py:'dà',pair:'b / d',tip:'左下半圆 d：大米的大是 dà（不是 bà）。'},
  {word:'爬坡',ch:'爬',py:'pá',pair:'p / q',tip:'右上半圆 p：爬坡的爬是 pá（不是 qá）。'},
  {word:'骑马',ch:'骑',py:'qí',pair:'p / q',tip:'左上半圆 q：骑马的骑是 qí（不是 pí）。'},
  {word:'飞机',ch:'飞',py:'fēi',pair:'ei / ui',tip:'先 e 后 i 是 ei：飞机的飞是 fēi。'},
  {word:'水池',ch:'水',py:'shuǐ',pair:'ei / ui',tip:'先 u 后 i 是 ui，声调标在 i 上：水池的水是 shuǐ。'},
  {word:'蝴蝶',ch:'蝶',py:'dié',pair:'ie / üe',tip:'i 在前是 ie：蝴蝶的蝶是 dié。'},
  {word:'雪花',ch:'雪',py:'xuě',pair:'ie / üe',tip:'ü 在前是 üe，遇 x 去掉两点：雪花的雪是 xuě。'},
  {word:'班级',ch:'班',py:'bān',pair:'an / en / in',tip:'张大嘴前鼻音 an：班级的班是 bān。'},
  {word:'粉笔',ch:'粉',py:'fěn',pair:'an / en / in',tip:'扁扁嘴前鼻音 en：粉笔的粉是 fěn。'},
  {word:'爱心',ch:'心',py:'xīn',pair:'an / en / in',tip:'微笑嘴前鼻音 in：爱心的心是 xīn。'}
 ];

 var CONFUSABLE_DAY2=[
  {word:'白菜',ch:'白',py:'bái',pair:'b / d',tip:'右下半圆 b：白菜的白是 bái。'},
  {word:'大地',ch:'地',py:'dì',pair:'b / d',tip:'左下半圆 d：大地的地是 dì。'},
  {word:'皮肤',ch:'皮',py:'pí',pair:'p / q',tip:'右上半圆 p：皮肤的皮是 pí。'},
  {word:'机器',ch:'器',py:'qì',pair:'p / q',tip:'左上半圆 q：机器的器是 qì。'},
  {word:'妹妹',ch:'妹',py:'mèi',pair:'ei / ui',tip:'先 e 后 i 是 ei：妹妹的妹是 mèi。'},
  {word:'嘴巴',ch:'嘴',py:'zuǐ',pair:'ei / ui',tip:'先 u 后 i 是 ui，声调标在 i 上：嘴巴的嘴是 zuǐ。'},
  {word:'姐姐',ch:'姐',py:'jiě',pair:'ie / üe',tip:'i 在前是 ie：姐姐的姐是 jiě。'},
  {word:'月儿',ch:'月',py:'yuè',pair:'ie / üe',tip:'整体认读音节 yue（大 y 配 üe 去两点）：月儿的月是 yuè。'},
  {word:'大山',ch:'山',py:'shān',pair:'an / en / in',tip:'翘舌 sh + 前鼻音 an：大山的山是 shān。'},
  {word:'大门',ch:'门',py:'mén',pair:'an / en / in',tip:'前鼻音 en：大门的门是 mén。'},
  {word:'金鱼',ch:'金',py:'jīn',pair:'an / en / in',tip:'前鼻音 in（注意不是 jīng）：金鱼的金是 jīn。'}
 ];

 var JIANGNAN={
  title:'课文 2 《江南》',
  lines:[
   [{h:'江',p:'jiāng'},{h:'南',p:'nán'},{h:'可',p:'kě'},{h:'采',p:'cǎi'},{h:'莲',p:'lián'},{h:'，',p:''}],
   [{h:'莲',p:'lián'},{h:'叶',p:'yè'},{h:'何',p:'hé'},{h:'田',p:'tián'},{h:'田',p:'tián'},{h:'。',p:''}],
   [{h:'鱼',p:'yú'},{h:'戏',p:'xì'},{h:'莲',p:'lián'},{h:'叶',p:'yè'},{h:'间',p:'jiān'},{h:'。',p:''}],
   [{h:'鱼',p:'yú'},{h:'戏',p:'xì'},{h:'莲',p:'lián'},{h:'叶',p:'yè'},{h:'东',p:'dōng'},{h:'，',p:''}],
   [{h:'鱼',p:'yú'},{h:'戏',p:'xì'},{h:'莲',p:'lián'},{h:'叶',p:'yè'},{h:'西',p:'xī'},{h:'，',p:''}],
   [{h:'鱼',p:'yú'},{h:'戏',p:'xì'},{h:'莲',p:'lián'},{h:'叶',p:'yè'},{h:'南',p:'nán'},{h:'，',p:''}],
   [{h:'鱼',p:'yú'},{h:'戏',p:'xì'},{h:'莲',p:'lián'},{h:'叶',p:'yè'},{h:'北',p:'běi'},{h:'。',p:''}]
  ],
  write1:[
   {word:'江南',ch:'江',py:'jiāng',pair:'课文《江南》',tip:'j-i-āng 三拼音节，后鼻音 ang，第一声：jiāng。'},
   {word:'江南',ch:'南',py:'nán',pair:'课文《江南》',tip:'声母 n（鼻音不写 l）+ 前鼻音 an，第二声：nán。'},
   {word:'采莲',ch:'采',py:'cǎi',pair:'课文《江南》',tip:'平舌声母 c + 复韵母 ai，第三声标在 a 上：cǎi。'},
   {word:'莲叶',ch:'叶',py:'yè',pair:'课文《江南》',tip:'整体认读音节 ye，第四声：yè。'},
   {word:'莲叶东',ch:'东',py:'dōng',pair:'课文《江南》',tip:'声母 d + 后鼻音 ong（不是 deng）：dōng。'},
   {word:'莲叶北',ch:'北',py:'běi',pair:'课文《江南》',tip:'声母 b（右下半圆）+ ei，第三声：běi。'}
  ],
  write2:[
   {word:'鱼戏',ch:'鱼',py:'yú',pair:'课文《江南》',tip:'整体认读音节 yu（见大 y 去掉两点），第二声：yú。'},
   {word:'采莲',ch:'莲',py:'lián',pair:'课文《江南》',tip:'声母 l（不是 n）+ 介母 i + 前鼻音 an，第二声：lián。'},
   {word:'莲叶西',ch:'西',py:'xī',pair:'课文《江南》',tip:'声母 x + i，第一声：xī。'},
   {word:'莲叶间',ch:'间',py:'jiān',pair:'课文《江南》',tip:'j-i-ān 三拼音节，前鼻音 an，第一声：jiān。'},
   {word:'可采莲',ch:'可',py:'kě',pair:'课文《江南》',tip:'声母 k + 单韵母 e，第三声：kě。'},
   {word:'何田田',ch:'田',py:'tián',pair:'课文《江南》',tip:'t-i-án 三拼音节，前鼻音 an，第二声：tián。'}
  ]
 };

 var FOCUS_TOKENS=['b','d','p','q','ei','ui','ie','üe','an','en','in','iu','ü','un','ün','zhi','chi','shi','ri','zi','ci','si','yi','wu','yu','ye','yue','yuan','yin','yun','ying'];

 var DAYS=[
  {
   day:1,
   date:'2026-11-28',
   name:'周六特训 · 先读熟、分块默写、易混突破',
   subtitle:'学号 21 周末特训第 1 天：用铅笔在练习本上写，写完弹出答案自己核对圈错！',
   boss:'火焰鸟',
   stations:[
    {id:'d1-s1',kind:'read-drill',tables:['shengmu'],flashCount:10,title:'读熟声母表（23 个）',sub:'先按顺序指读，再打乱闪电快认'},
    {id:'d1-s2',kind:'pen-write',tables:['shengmu'],timerSec:120,title:'用笔默写：声母表（23 个）',sub:'屏幕上遮住字母！限时 2 分钟在纸上按 7 组顺序默写'},
    {id:'d1-s3',kind:'read-drill',tables:['yunmu','zhengti'],flashCount:12,title:'读熟韵母与整体认读（40 个）',sub:'单韵母、复韵母、前后鼻音 + 16 个整体认读音节'},
    {id:'d1-s4',kind:'pen-write',tables:['yunmu','zhengti'],timerSec:180,title:'用笔默写：韵母 + 整体认读（40 个）',sub:'重点检查 ü / üe / ün 两点和 ei/ui/iu 顺序'},
    {id:'d1-s5',kind:'pen-write',words:CONFUSABLE_DAY1,timerSec:180,title:'易混拼音听写（第一轮 · 11 词）',sub:'专攻 b/d、p/q、ei/ui、ie/üe、an/en/in：听词写拼音'},
    {id:'d1-s6',kind:'error-drill',timerSec:120,title:'周六错题单独订正',sub:'把刚才写错漏写的圈出来，遮住答案再写一遍'},
    {id:'d1-s7',kind:'jiangnan',part:1,timerSec:120,title:'读熟《江南》+ 重点拼音用笔写',sub:'先看拼音把课文读熟，再遮住拼音写 6 个生字音节'}
   ]
  },
  {
   day:2,
   date:'2026-11-29',
   name:'周日冲关 · 5 分钟模拟考、错题清零、签“已过关”',
   subtitle:'学号 21 周末特训第 2 天：严格按学校 5 分钟节奏完成全表默写！',
   boss:'超极巨化皮卡丘',
   stations:[
    {id:'d2-s1',kind:'read-drill',tables:['shengmu','yunmu','zhengti'],flashOnly:true,flashCount:18,title:'三表打乱闪电快认（18 个）',sub:'考前热身：错题和易混音节随机跳出，一眼叫出名字'},
    {id:'d2-s2',kind:'pen-write',words:CONFUSABLE_DAY2,timerSec:180,title:'易混拼音听写（第二轮新词 · 11 词）',sub:'换新词再练 b/d、p/q、ei/ui、ie/üe、an/en/in'},
    {id:'d2-s3',kind:'pen-write',tables:['shengmu','yunmu','zhengti'],timerSec:300,exam:true,title:'5 分钟课堂模拟全表默写（63 个）',sub:'限时 5 分钟一口气用笔默完声母 + 韵母 + 整体认读'},
    {id:'d2-s4',kind:'error-drill',timerSec:120,title:'模拟考错题清零特训',sub:'专门反复订正刚才模拟考漏写、写错的拼音'},
    {id:'d2-s5',kind:'jiangnan',part:2,timerSec:120,title:'熟练朗读《江南》+ 拼音运用笔写',sub:'检查课文 2 朗读流利度，并默写第 2 组生字拼音'},
    {id:'d2-s6',kind:'pen-write',tables:['shengmu','yunmu','zhengti'],timerSec:300,exam:true,finalExam:true,title:'5 分钟终极默写过关考',sub:'全对即达标过关！请家长在练习本上签上「已过关」'}
   ]
  }
 ];

 function ymd(t){
  var d=new Date(t-4*3600000);
  return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2);
 }

 function activeDay(now){
  var d=ymd(typeof now==='number'?now:Date.now());
  if(d===DATES[0])return 1;
  if(d===DATES[1])return 2;
  return 0;
 }

 function isActive(now,isGuest){
  return !isGuest&&activeDay(now)>0;
 }

 function allTableTokens(tableIds){
  var out=[];
  (tableIds||['shengmu','yunmu','zhengti']).forEach(function(tid){
   var tb=TABLES[tid];if(!tb)return;
   tb.groups.forEach(function(g){g.items.forEach(function(x){out.push(x);});});
  });
  return out;
 }

 function findWordByKey(key){
  var lists=[CONFUSABLE_DAY1,CONFUSABLE_DAY2,JIANGNAN.write1,JIANGNAN.write2];
  for(var i=0;i<lists.length;i++){
   for(var j=0;j<lists[i].length;j++){
    var w=lists[i][j],k=wordKey(w);
    if(k===key||w.word===key||w.py===key)return w;
   }
  }
  return null;
 }

 function wordKey(w){return w.ch+'('+w.py+')';}

 // Cues used during hidden-answer error rewriting so the target spelling is NOT shown on screen.
 var TABLE_CLUES={
  b:{clue:'唇音第 1 个（爸爸的「爸」声母，右下半圆）',word:'爸爸'},
  p:{clue:'唇音第 2 个（爬坡的「爬」声母，右上半圆）',word:'爬坡'},
  m:{clue:'唇音第 3 个（两个门洞那个声母）',word:'妈妈'},
  f:{clue:'唇音第 4 个（飞机的「飞」声母，伞柄朝上）',word:'飞机'},
  d:{clue:'舌尖第 1 个（大米的「大」声母，左下半圆）',word:'大米'},
  t:{clue:'舌尖第 2 个（土豆的「土」声母，伞柄朝下）',word:'土地'},
  n:{clue:'舌尖第 3 个（牛奶的「牛」鼻音声母，一个门洞）',word:'牛奶'},
  l:{clue:'舌尖第 4 个（小棍那个边音声母，区分鼻音）',word:'喇叭'},
  g:{clue:'舌根第 1 个（哥哥的「哥」声母，9 字加弯）',word:'哥哥'},
  k:{clue:'舌根第 2 个（蝌蚪、刻苦的声母，一挺机枪）',word:'刻苦'},
  h:{clue:'舌根第 3 个（喝水、荷花的声母，一把椅子）',word:'荷花'},
  j:{clue:'舌面第 1 个（机器的「机」声母，竖左弯加点）',word:'机器'},
  q:{clue:'舌面第 2 个（骑马的「骑」声母，左上半圆）',word:'骑马'},
  x:{clue:'舌面第 3 个（西瓜的「西」声母，一个大叉）',word:'西瓜'},
  zh:{clue:'翘舌第 1 个（知识的「知」声母）',word:'知识'},
  ch:{clue:'翘舌第 2 个（尺子的「尺」声母）',word:'尺子'},
  sh:{clue:'翘舌第 3 个（石头的「石」、叔叔声母）',word:'叔叔'},
  r:{clue:'翘舌第 4 个（小苗出土声母，日子的「日」声母）',word:'日子'},
  z:{clue:'平舌第 1 个（自己的「自」声母）',word:'自己'},
  c:{clue:'平舌第 2 个（厕所的「厕」、白菜「菜」声母）',word:'白菜'},
  s:{clue:'平舌第 3 个（司机的「司」、四个「四」声母）',word:'司机'},
  y:{clue:'隔音第 1 个（衣服的大写树杈声母）',word:'衣服'},
  w:{clue:'隔音第 2 个（乌鸦的大写屋顶声母）',word:'乌鸦'},
  a:{clue:'单韵母第 1 个（张大嘴巴那个单韵母）'},
  o:{clue:'单韵母第 2 个（圆圆嘴巴那个单韵母）'},
  e:{clue:'单韵母第 3 个（扁扁嘴巴那个单韵母）'},
  i:{clue:'单韵母第 4 个（像根蜡烛那个单韵母）'},
  u:{clue:'单韵母第 5 个（像只茶杯那个单韵母）'},
  'ü':{clue:'单韵母第 6 个（小鱼吐泡两点韵母）'},
  ai:{clue:'复韵母：白菜的「白」韵母（先张大嘴再合上）',word:'白菜'},
  ei:{clue:'复韵母：飞机的「飞」、妹妹的「妹」韵母',word:'飞机'},
  ui:{clue:'复韵母：水池的「水」、嘴巴的「嘴」韵母',word:'水池'},
  ao:{clue:'复韵母：小猫、棉袄的韵母',word:'小猫'},
  ou:{clue:'复韵母：海鸥、小狗的韵母',word:'小狗'},
  iu:{clue:'复韵母：牛奶的「牛」、皮球的「球」韵母（与 ui 相反）',word:'牛奶'},
  ie:{clue:'复韵母：蝴蝶的「蝶」、姐姐的「姐」韵母',word:'蝴蝶'},
  'üe':{clue:'复韵母：雪花的「雪」、月亮的「月」后面两点韵母',word:'雪花'},
  er:{clue:'特殊卷舌韵母（耳朵的「耳」无声母那个）',word:'耳朵'},
  an:{clue:'前鼻韵母第 1 个：班级的「班」、大山的「山」韵母',word:'大山'},
  en:{clue:'前鼻韵母第 2 个：粉笔的「粉」、大门的「门」韵母',word:'粉笔'},
  'in':{clue:'前鼻韵母第 3 个：爱心的「心」、金鱼的「金」韵母',word:'爱心'},
  un:{clue:'前鼻韵母第 4 个：大车轮的「轮」韵母'},
  'ün':{clue:'前鼻韵母第 5 个：白云的「云」、裙子的「裙」两点韵母',word:'云朵'},
  ang:{clue:'后鼻韵母第 1 个：长江、太阳的后鼻韵母',word:'太阳'},
  eng:{clue:'后鼻韵母第 2 个：电灯、台灯的后鼻韵母',word:'台灯'},
  ing:{clue:'后鼻韵母第 3 个：星星、老鹰的后鼻韵母',word:'老鹰'},
  ong:{clue:'后鼻韵母第 4 个：恐龙、花丛的后鼻韵母',word:'恐龙'},
  zhi:{clue:'翘舌整体认读第 1 个（知识的「知」整音节）',word:'知识'},
  chi:{clue:'翘舌整体认读第 2 个（尺子的「尺」整音节）',word:'尺子'},
  shi:{clue:'翘舌整体认读第 3 个（狮子的「狮」整音节）',word:'狮子'},
  ri:{clue:'翘舌整体认读第 4 个（日子的「日」整音节）',word:'日子'},
  zi:{clue:'平舌整体认读第 1 个（写字的「字」、紫色的「紫」整音节）',word:'自己'},
  ci:{clue:'平舌整体认读第 2 个（鱼刺的「刺」、一次的「次」整音节）',word:'一次'},
  si:{clue:'平舌整体认读第 3 个（司机的「司」、四个的「四」整音节）',word:'司机'},
  yi:{clue:'整体认读：衣服的「衣」、阿姨的「姨」整音节',word:'衣服'},
  wu:{clue:'整体认读：乌鸦的「乌」、房屋的「屋」整音节',word:'乌鸦'},
  yu:{clue:'整体认读：金鱼的「鱼」、下雨的「雨」整音节',word:'金鱼'},
  ye:{clue:'整体认读：爷爷的「爷」、树叶的「叶」整音节',word:'爷爷'},
  yue:{clue:'整体认读：月儿的「月」、音乐的「乐」整音节',word:'月儿'},
  yuan:{clue:'整体认读：圆圈的「圆」、草原的「原」整音节',word:'圆圈'},
  yin:{clue:'整体认读：声音的「音」前鼻音整音节',word:'声音'},
  yun:{clue:'整体认读：云朵的「云」两点去点整音节',word:'云朵'},
  ying:{clue:'整体认读：老鹰的「鹰」后鼻音整音节',word:'老鹰'}
 };

 function tokenInfo(key){
  if(TIPS[key]){
   var cl=TABLE_CLUES[key]||{};
   return{key:key,display:key,answer:key,word:cl.word||'',ch:'',py:key,pair:'',clue:cl.clue||'按拼音表回忆刚才写错的字母',tip:TIPS[key],kind:'letter'};
  }
  var w=findWordByKey(key);
  if(w){
   return{key:wordKey(w),display:w.word+' · '+w.ch,answer:w.py,word:w.word,ch:w.ch,py:w.py,pair:w.pair||'',clue:w.word+' 中的「'+w.ch+'」字拼音',tip:w.tip||'',kind:'word'};
  }
  return{key:String(key),display:String(key),answer:String(key),word:'',ch:'',py:'',pair:'',clue:'把刚才圈出的错题多写一遍',tip:'把错过的这个多写几遍，记牢再过。',kind:'letter'};
 }

 function formatTime(sec){
  var s=Math.max(0,Math.floor(sec||0)),m=Math.floor(s/60),r=s%60;
  return('0'+m).slice(-2)+':'+('0'+r).slice(-2);
 }

 function tipOf(key){
  if(TIPS[key])return TIPS[key];
  var w=findWordByKey(key);
  if(w&&w.tip)return w.tip;
  return '仔细看清字母形状、声调位置和两点（ü）。';
 }

 function newState(){
  return{v:1,days:{1:{done:{}},2:{done:{}}},mistakes:[],passedAt:0};
 }

 function sanitizeState(raw){
  var st=newState();
  if(!raw||typeof raw!=='object'||Array.isArray(raw))return st;
  [1,2].forEach(function(dn){
   var src=(raw.days&&raw.days[dn]&&raw.days[dn].done)||{};
   if(src&&typeof src==='object'&&!Array.isArray(src)){
    Object.keys(src).forEach(function(sid){
     var r=src[sid];
     if(r&&typeof r==='object'&&typeof r.total==='number'&&typeof r.right==='number'){
      st.days[dn].done[sid]={
       right:Math.max(0,r.right),
       total:Math.max(0,r.total),
       ms:typeof r.ms==='number'?Math.max(0,r.ms):0,
       wrong:Array.isArray(r.wrong)?r.wrong.filter(function(x){return typeof x==='string';}):[],
       at:typeof r.at==='number'?r.at:0
      };
     }
    });
   }
  });
  if(Array.isArray(raw.mistakes)){
   var seen={};
   raw.mistakes.forEach(function(x){
    if(typeof x==='string'&&x&&!seen[x]){seen[x]=1;st.mistakes.push(x);}
   });
  }
  if(typeof raw.passedAt==='number'&&raw.passedAt>0)st.passedAt=raw.passedAt;
  return st;
 }

 function loadState(storage){
  if(!storage||typeof storage.getItem!=='function')return newState();
  try{
   var txt=storage.getItem(KEY);
   return txt?sanitizeState(JSON.parse(txt)):newState();
  }catch(e){return newState();}
 }

 function saveState(storage,st){
  if(!storage||typeof storage.setItem!=='function')return false;
  try{storage.setItem(KEY,JSON.stringify(sanitizeState(st)));return true;}catch(e){return false;}
 }

 function recordStation(st,dayNum,stationId,res,now){
  var s=sanitizeState(st),dn=dayNum===2?2:1,ts=typeof now==='number'?now:Date.now();
  var wrong=Array.isArray(res&&res.wrong)?res.wrong.filter(function(x){return typeof x==='string'&&x;}):[];
  var uniqWrong=[],wSet={};
  wrong.forEach(function(x){if(!wSet[x]){wSet[x]=1;uniqWrong.push(x);}});
  var total=Math.max(0,Number(res&&res.total)||0);
  var right=res&&typeof res.right==='number'?Math.max(0,Math.min(total||res.right,res.right)):Math.max(0,total-uniqWrong.length);
  s.days[dn].done[stationId]={
   right:right,total:total,
   ms:typeof (res&&res.ms)==='number'?Math.max(0,res.ms):0,
   wrong:uniqWrong,
   at:ts
  };
  var nextMistakes=[],mSet={};
  var checkedSet={};
  if(Array.isArray(res&&res.checked)){
   res.checked.forEach(function(x){if(typeof x==='string')checkedSet[x]=1;});
  }
  s.mistakes.forEach(function(x){
   if(checkedSet[x]&&!wSet[x])return;   // re-tested and mastered: remove from error book
   if(!mSet[x]){mSet[x]=1;nextMistakes.push(x);}
  });
  uniqWrong.forEach(function(x){if(!mSet[x]){mSet[x]=1;nextMistakes.push(x);}});
  s.mistakes=nextMistakes;
  if(stationId==='d2-s6'&&uniqWrong.length===0&&total>0)s.passedAt=ts;
  return s;
 }

 function dayStatus(st,dayNum){
  var s=sanitizeState(st),dn=dayNum===2?2:1,def=DAYS[dn-1];
  var doneMap=(s.days[dn]&&s.days[dn].done)||{};
  var at=-1,doneCount=0;
  var list=def.stations.map(function(stDef,i){
   var rec=doneMap[stDef.id]||null,done=!!rec;
   if(done)doneCount++;
   else if(at<0)at=i;
   var copy={};
   Object.keys(stDef).forEach(function(k){copy[k]=stDef[k];});
   copy.i=i;copy.done=done;copy.result=rec;
   return copy;
  });
  var totalCount=list.length,allDone=doneCount>=totalCount;
  if(at<0)at=totalCount;
  var pct=totalCount?Math.floor(1000*doneCount/totalCount)/10:100;
  return{
   day:dn,date:def.date,name:def.name,subtitle:def.subtitle,boss:def.boss,
   list:list,at:at,doneCount:doneCount,totalCount:totalCount,allDone:allDone,pct:pct,
   mistakesCount:s.mistakes.length,passedAt:s.passedAt
  };
 }

 function shuffle(arr,rng){
  var a=arr.slice(),r=typeof rng==='function'?rng:Math.random;
  for(var i=a.length-1;i>0;i--){
   var j=Math.floor(r()*(i+1)),t=a[i];a[i]=a[j];a[j]=t;
  }
  return a;
 }

 function pickFlashcards(station,mistakes,rng){
  var pool=allTableTokens(station&&station.tables),cnt=(station&&station.flashCount)||pool.length;
  var wantSet={},focusSet={},mSet={},out=[],used={};
  pool.forEach(function(t){wantSet[t]=1;});
  FOCUS_TOKENS.forEach(function(t){focusSet[t]=1;});
  (mistakes||[]).forEach(function(m){if(wantSet[m])mSet[m]=1;});
  var p1=shuffle(pool.filter(function(t){return mSet[t];}),rng);
  var p2=shuffle(pool.filter(function(t){return !mSet[t]&&focusSet[t];}),rng);
  var p3=shuffle(pool.filter(function(t){return !mSet[t]&&!focusSet[t];}),rng);
  p1.concat(p2,p3).forEach(function(t){
   if(out.length<cnt&&!used[t]){used[t]=1;out.push(t);}
  });
  return out;
 }

 function buildErrorItems(st){
  var s=sanitizeState(st);
  if(s.mistakes.length){
   return{isBonus:false,items:s.mistakes.map(tokenInfo)};
  }
  var bonus=['b','d','p','q','ei','üe'];
  return{isBonus:true,items:bonus.map(tokenInfo)};
 }

 function stationByDay(dayNum,idx){
  var d=DAYS[dayNum===2?1:0];
  return d&&d.stations[idx]?d.stations[idx]:null;
 }

 root.PinyinWeekend={
  KEY:KEY,DATES:DATES,TABLES:TABLES,TIPS:TIPS,
  CONFUSABLE_DAY1:CONFUSABLE_DAY1,CONFUSABLE_DAY2:CONFUSABLE_DAY2,
  JIANGNAN:JIANGNAN,DAYS:DAYS,FOCUS_TOKENS:FOCUS_TOKENS,
  ymd:ymd,activeDay:activeDay,isActive:isActive,
  allTableTokens:allTableTokens,tipOf:tipOf,tokenInfo:tokenInfo,wordKey:wordKey,
  formatTime:formatTime,newState:newState,loadState:loadState,saveState:saveState,
  recordStation:recordStation,dayStatus:dayStatus,pickFlashcards:pickFlashcards,
  buildErrorItems:buildErrorItems,stationByDay:stationByDay
 };
})(typeof globalThis!=='undefined'?globalThis:this);
