// 《拼音王国》: the school's reading booklet (拼音天天练 1–14), transcribed on 2026-11-11 from the family's 15-page scan.
// It is read aloud: one item is one printed chunk of syllables, one word, one sentence, or one row of characters, in the
// booklet's order. The parent judges. Lesson 1's stroke-count questions are left out (not pinyin).
// Ids are positional (pw-<lesson>-<n>): correct a text in place, but never insert or reorder, or saved progress shifts.
(function(root){
 'use strict';
 var items=[],lessons=[],cur=0,k=0;
 function L(n,sub){cur=n;k=0;lessons.push({n:n,title:'拼音天天练（'+n+'）',sub:sub});}
 function add(text,o){k++;items.push({id:'pw-'+cur+'-'+k,kind:'read',lesson:cur,skill:'L'+cur,text:text,han:!!o.han,word:'',ch:'',pic:'',say:o.say||'',hint:o.hint});}
 function S(sec,list){list.forEach(function(t){add(t,{hint:'第 '+cur+' 课 · '+sec});});}                       // syllables
 function W(list){list.forEach(function(e){var p=e.split('|');add(p[0],{say:p[1],hint:p[0]+'：'+p[1]});});}   // pinyin words and sentences
 function H(sec,list){list.forEach(function(t){add(t,{han:true,hint:'第 '+cur+' 课 · '+sec});});}              // rows of characters

 L(1,'a o e');
 S('读拼音',['ā á ǎ à','ō ó ǒ ò','ē é ě è','ā e ǒ à','è o á ě','ó ǎ ò ē','ō a é']);
 S('比一比',['ā—ō á—ò é—è','ǎ—ǒ ā—ě','ó—é e—a ǎ—é','ò—é à—ó','a—ǒ ǒ—ě ō—é','è—à à—é']);
 H('读记儿歌',['张大嘴巴 a a a，圆圆嘴巴 o o o，扁扁嘴巴 e e e。']);

 L(2,'i u ü');
 S('读拼音',['ī í ǐ ì','ū ú ǔ ù','ǖ ǘ ǚ ǜ','ī ù ǖ í','ū ǔ ǘ ǚ','ǜ i u']);
 S('比一比',['ī—ō ǖ—ū í—ú','ǚ—ǔ ú—ù','ǖ—ǔ í—ù ì—ú','ù—ǜ ù—ǔ','ǜ—í ī—ì','ū—ú ī—ū']);
 H('读记儿歌',['像根蜡烛 i i i，像只茶杯 u u u，小鱼吐泡 ü ü ü。']);
 H('读一读、认一认',['天 地 人 你 我 他','一 二 三 四 五 上 下','口 耳 目 手 足 站 坐','日 月 水 火 山 石 田 禾','对 云 雨 风 花 鸟 虫 山','六 七 八 九 十']);

 L(3,'y w yi wu yu');
 S('认一认、读一读',['a o e i u ü','y w','yi wu yu']);
 S('读拼音',['yī yí yǐ yì','wū wú wǔ wù','yū yú yǔ yù','yí yù wú yū yú','wū yǔ yǐ wǔ yī']);
 S('拼一拼',['w—ǒ—wǒ','y—ā—yā','w—à—wà']);
 W(['wū yā|乌鸦','yǔ yī|雨衣','è yú|鳄鱼','ā yí|阿姨','wá wa|娃娃','wú yǔ|无语']);
 S('先圈出整体认读音节，再来拼读',['yà wǒ yí yū','yǐ wū wà','yú yǔ wǔ yǎ','wā wá wù']);

 L(4,'b p m f');
 S('认一认、读一读',['b p m f']);
 S('读拼音',['b—ǔ—bǔ','b—á—bá','m—ù—mù','f—ù—fù','w—ǒ—wǒ','p—à—pà','pà bǎ pú','fà mù fǎ','bǐ pó fó','fá fú pù']);
 W(['bà ba|爸爸','mā ma|妈妈','bó bo|伯伯','bǔ yú|捕鱼','fù mǔ|父母','pó po|婆婆','yī fu|衣服','wū yā|乌鸦','yǔ yī|雨衣','wá wa|娃娃','mì mi|秘密','pá pō|爬坡','pù bù|瀑布','mǎ yǐ|蚂蚁','mù mǎ|木马','pí fū|皮肤','bá yá|拔牙','bǐ yì bǐ|比一比']);
 H('读读记记',['右下半圆 b b b，右上半圆 p p p，两个门洞 m m m，像根拐杖 f f f。']);
 H('我会认',['妈妈 大妈 姑妈 姨妈 爸爸']);

 L(5,'d t n l');
 S('认一认、读一读',['d t n l']);
 S('拼读音节',['dā tǎ lí tè tī','né dǔ dǎ tí','tì dà tú tǔ tù','dí tà nú tā','nǔ dì tǐ ná dú','nǎ lǜ tū lǔ','dù nà lǐ nī dǐ','ní là nǐ nì','nā lū dé lú dá','lù lǘ nǚ lā','dī lǎ lē lè lī','lì dù nà dū','lǐ ná dú']);
 W(['lǎ ba|喇叭','ní tǔ|泥土','lǜ dì|绿地','nǎ lǐ|哪里','lǚ tú|旅途','tǐ yù|体育','dà mǐ|大米','tǔ dì|土地','mù mǎ|木马','dà dì|大地','tí mù|题目','fā nù|发怒','nà lǐ|那里','mǎ lù|马路','dà fó|大佛','fǎ lǜ|法律','mǎ tí|马蹄','dǎ qì|打气','dú lì|独立','dì tú|地图']);
 H('我会认',['马：马上 马戏 马路 骑马','土：土豆 土地 泥土 国土 尘土','不：不安 不知 不行 不约而同']);

 L(6,'g k h');
 S('认一认、读一读',['g k h']);
 S('两拼音节',['hē gē hú gé kǔ','kè gě hù hǔ gè']);
 W(['hé gé|合格','yí gè|一个','hú tu|糊涂','gē ge|哥哥','gū gu|姑姑','mó gu|蘑菇','hǔ pò|琥珀','kè kǔ|刻苦']);
 S('三拼音节',['tuō huǒ huá duǒ kuā','guā guà duō huà huó']);
 W(['hé huā|荷花','huǒ guō|火锅','guā guǒ|瓜果','huā duǒ|花朵','lí huā|梨花','huà huà|画画','huǒ bǎ|火把','kuā dà|夸大','bō luó|菠萝','tuō dì|拖地','guō lú|锅炉','wǒ guó|我国','huā bù|花布','kuà bù|跨步','luó bo|萝卜']);
 H('我会认',['画：画家 画图 漫画 油画','打：打扫 打算 打猎 打球 攻打']);

 L(7,'j q x');
 S('认一认、读一读',['a o e i u ü','b p m f d t n l g k h','j q x y w','yi wu yu']);
 S('比一比、读一读',['b-d p-q f-t m-n q-g','n-l d-q p-b m-w j-k']);
 W(['qí mǎ|骑马','jī qì|机器','jí hé|集合','jí tǐ|集体','hū xī|呼吸','xī guā|西瓜','xī qì|吸气','jú huā|菊花','bō luó|菠萝','jù dà|巨大','gē qǔ|歌曲','xià qí|下棋','guò qù|过去','xǔ duō|许多','guó jiā|国家','xià yǔ|下雨','xiá gǔ|峡谷','jià qī|假期','jiā fǎ|加法','xià jì|夏季']);
 W(['xià wǔ, wǒ qù gē ge jiā huà tú huà.|下午，我去哥哥家画图画。','mā ma xǐ yī fu, dì di dā jī mù, bà ba hé bó bo xià qí.|妈妈洗衣服，弟弟搭积木，爸爸和伯伯下棋。']);
 H('我会认',['鸡：鸡蛋 公鸡 鸡冠花 金鸡报晓','棋：棋盘 棋友 下棋 象棋']);

 L(8,'z c s');
 S('我会读',['a o e i u ü','b p m f d t n l','g k h j q x','z c s y w','yi wu yu zi ci si']);
 S('读一读',['zī zí zǐ zì','cī cí cǐ cì','sī sí sǐ sì','zá zǔ zuó','cā cè cū cuō','sǎ sè sū suǒ']);
 W(['zì jǐ|自己','yú cì|鱼刺','tǔ sī|吐司','zǐ sè|紫色','sī jī|司机','zuò xià|坐下','zuò cuò|做错','tuō dì|拖地','cè suǒ|厕所','zǔ fù|祖父','cí yǔ|词语','zǔ guó|祖国','fǎ zé|法则','zuò hè kǎ|做贺卡','cā bō li|擦玻璃']);
 W(['xià kè le, wǒ qù cè suǒ xǐ mā bù.|下课了，我去厕所洗抹布。','dì di bǎ gē zi suǒ wū zi lǐ le.|弟弟把鸽子锁屋子里了。']);
 H('我会认',['字：字母 字典 汉字 生字','词：词语 词组 组词 台词','语：语文 语气 语调 汉语 成语','句：句号 句子 语句 名句 造句','子：子女 子孙 母子 父子']);

 L(9,'zh ch sh r');
 S('我会读',['a o e i u ü','b p m f d t n l','g k h j q x','zh ch sh r z c s y w','zhi chi shi ri','zi ci si yi wu yu']);
 S('读一读',['zhú zhǎ chà chě','shé shǔ shì chuō','rú ruò zhǐ chī','rì shí chǐ zhī']);
 W(['zhī shi|知识','chǐ zi|尺子','shī zi|狮子','zhǔ chí|主持','rì zi|日子','rì chū|日出','zhuǎ zi|爪子','zhuō zhù|捉住','shuā yá|刷牙','shuō huà|说话','rè xīn|热心','rú guǒ|如果','ruò xiǎo|弱小','shū shu|叔叔','qì chē|汽车','chá hú|茶壶']);
 W(['wǒ zhuā zhù le yì zhī mǎ yǐ.|我抓住了一只蚂蚁。','tā shì gè chū zū chē sī jī.|他是个出租车司机。']);
 H('我会认',['桌：桌布 桌面 桌椅 方桌','纸：纸张 纸币 剪纸 报纸']);

 L(10,'ai ei ui');
 S('读一读',['āi ái ǎi ài','ēi éi ěi èi','uī uí uǐ uì']);
 W(['bái cài|白菜','tài duō|太多','nǎi nai|奶奶','lái qù|来去','pèi hé|配合','mèi mei|妹妹','fēi jī|飞机','wěi dà|伟大','zuǐ ba|嘴巴','chuí bèi|捶背','shuǐ chí|水池','huā ruǐ|花蕊','chuī là zhú|吹蜡烛','kāi qì chē|开汽车','zì lái shuǐ|自来水']);
 W(['wǒ gěi nǎi nai méi guī huā.|我给奶奶玫瑰花。','wǒ ài měi lì de zǔ guó.|我爱美丽的祖国。']);
 H('读词语',['妹妹 奶奶 牛奶 奶油 树皮 书皮','皮衣 白色 白云 雪白 白马']);

 L(11,'ao ou iu');
 S('读一读',['āo áo ǎo ào','ōu óu ǒu òu','iū iú iǔ iù']);
 W(['sǎo dì|扫地','duō shǎo|多少','zǒu lù|走路','zhòu yǔ|骤雨','yú ròu|鱼肉','niú nǎi|牛奶','liú xià|留下','yāo guài|妖怪','kuài lè|快乐','hǎo huài|好坏','shuì jiào|睡觉','guò qiáo|过桥','wēi xiào|微笑']);
 W(['gǒu wěi ba cǎo máo máo de, kě ài jí le.|狗尾巴草毛毛的，可爱极了。','mā ma zài wài tou xǐ yī fu, mā ma hǎo lèi a.|妈妈在外头洗衣服，妈妈好累啊。']);
 H('读词语',['流水 桃花 小桥 垂柳','大小 木桥 台湾 上台']);

 L(12,'ie üe er');
 S('读一读',['iē ié iě iè','üē üé üě üè','ēr ér ěr èr','ye yue']);
 W(['gào bié|告别','hú dié|蝴蝶','cí tiě|磁铁','liè kāi|裂开','jiě jie|姐姐','jiě jué|解决','qiē cài|切菜','xiè xie|谢谢','xié zi|鞋子','quē shǎo|缺少','xuě huā|雪花','ér qiě|而且','ěr duo|耳朵','yē shù|椰树','yé ye|爷爷','yě hǎo|也好','yè sè|夜色','yuē huì|约会','yuè er|月儿']);
 H('读词语',['雪花 白雪 雪人 儿子 月儿 花儿']);

 L(13,'an en in un ün');
 S('读一读',['ān án ǎn àn','ēn én ěn èn','īn ín ǐn ìn','ūn ún ǔn ùn','ǖn ǘn ǚn ǜn','yīn yín yǐn yìn','yūn yún yǔn yùn','yuān yuán yuǎn yuàn']);
 W(['bān jí|班级','pán zi|盘子','mán tou|馒头','fěn bǐ|粉笔','jiǎo gēn|脚跟','kùn nan|困难','hún tun|馄饨','zhǔn bèi|准备','jìn lái|进来','qín láo|勤劳','ài xīn|爱心','jūn duì|军队','qún zi|裙子','xún zhǎo|寻找','chuān yī|穿衣','róu ruǎn|柔软','suān nǎi|酸奶','diàn huà|电话','tián yě|田野','nián jí|年级','shǒu juàn|手绢','yuán quān|圆圈','tiāo xuǎn|挑选','yīn yuè|音乐','yún duǒ|云朵','yān huā|烟花','yǔ wén|语文','nèn cǎo|嫩草']);
 H('读词语',['蓝天 白云 草原 森林 草地 小草 草原','我家 你家 家人 不是']);

 L(14,'ang eng ing ong');
 S('读一读',['àng ēng ǐng','óng áng èng','ǒng āng ěng','īng òng ìng','yīng yǐng yìng yíng']);
 W(['fáng wū|房屋','huā shēng|花生','shuǐ píng|水瓶','hóng qí|红旗','huā cóng|花丛','cháng jiāng|长江','mì fēng|蜜蜂','nóng cūn|农村','xióng māo|熊猫','tái dēng|台灯','jīn huáng|金黄','kǒng lóng|恐龙','tài yáng|太阳','yǎn jīng|眼睛','lǎo yīng|老鹰']);
 H('读词语',['车灯 打车 路灯 大灯 走路 走开 车站 灯火','台灯 车子 下车 坐车 花灯 红灯 自行车']);

 root.PinyinBook={lessons:lessons,items:items};
})(typeof globalThis!=='undefined'?globalThis:this);
