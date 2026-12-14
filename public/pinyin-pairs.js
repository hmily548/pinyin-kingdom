// Listening pairs: two real words that differ in one sound only. The child hears one and picks which it was.
// Chosen for what Happy cannot hear yet (2026-11-11 recording and click record): front/back nasals, flat/curled tongue,
// second tone against fourth tone; plus the usual Hunan confusions l/n and f/hu. Each line: kind|word A|pinyin A|word B|pinyin B.
// A pair is only used when both words have a recorded clip (tools/pinyin-audio.py drops clips speech recognition cannot tell apart).
(function(root){
 'use strict';
 var LINES=[
 'nasal|人民|rén mín|人名|rén míng','nasal|金鱼|jīn yú|鲸鱼|jīng yú','nasal|红心|hóng xīn|红星|hóng xīng','nasal|引子|yǐn zi|影子|yǐng zi',
 'nasal|信服|xìn fú|幸福|xìng fú','nasal|不信|bú xìn|不幸|bú xìng','nasal|分数|fēn shù|枫树|fēng shù','nasal|瓜分|guā fēn|刮风|guā fēng',
 'nasal|木盆|mù pén|木棚|mù péng','nasal|人参|rén shēn|人生|rén shēng','nasal|门牙|mén yá|萌芽|méng yá','nasal|陈旧|chén jiù|成就|chéng jiù',
 'nasal|开饭|kāi fàn|开放|kāi fàng','nasal|担心|dān xīn|当心|dāng xīn','nasal|天坛|tiān tán|天堂|tiān táng','nasal|小船|xiǎo chuán|小床|xiǎo chuáng',
 'nasal|水干|shuǐ gān|水缸|shuǐ gāng','nasal|烂漫|làn màn|浪漫|làng màn','nasal|简历|jiǎn lì|奖励|jiǎng lì','nasal|反问|fǎn wèn|访问|fǎng wèn',
 'zcs|三角|sān jiǎo|山脚|shān jiǎo','zcs|四十|sì shí|事实|shì shí','zcs|五岁|wǔ suì|午睡|wǔ shuì','zcs|鱼刺|yú cì|鱼翅|yú chì',
 'zcs|擦手|cā shǒu|插手|chā shǒu','zcs|木材|mù cái|木柴|mù chái','zcs|栽花|zāi huā|摘花|zhāi huā','zcs|早稻|zǎo dào|找到|zhǎo dào',
 'zcs|私人|sī rén|诗人|shī rén','zcs|桑叶|sāng yè|商业|shāng yè','zcs|阻力|zǔ lì|主力|zhǔ lì','zcs|自立|zì lì|智力|zhì lì',
 'zcs|推辞|tuī cí|推迟|tuī chí','zcs|搜集|sōu jí|收集|shōu jí','zcs|散光|sǎn guāng|闪光|shǎn guāng','zcs|近似|jìn sì|近视|jìn shì',
 'tone24|橘子|jú zi|句子|jù zi','tone24|竹子|zhú zi|柱子|zhù zi','tone24|桃子|táo zi|套子|tào zi','tone24|梨子|lí zi|栗子|lì zi',
 'tone24|炉子|lú zi|路子|lù zi','tone24|食物|shí wù|事物|shì wù','tone24|实力|shí lì|势力|shì lì','tone24|肥料|féi liào|废料|fèi liào',
 'tone24|急事|jí shì|记事|jì shì','tone24|排队|pái duì|派对|pài duì','tone24|回忆|huí yì|会议|huì yì',
 'ln|男裤|nán kù|蓝裤|lán kù','ln|女客|nǚ kè|旅客|lǚ kè','ln|无奈|wú nài|无赖|wú lài','ln|水牛|shuǐ niú|水流|shuǐ liú','ln|大娘|dà niáng|大梁|dà liáng','ln|难住|nán zhù|拦住|lán zhù',
 'fh|开发|kāi fā|开花|kāi huā','fh|发生|fā shēng|花生|huā shēng','fh|公费|gōng fèi|工会|gōng huì','fh|幅度|fú dù|弧度|hú dù','fh|废话|fèi huà|会话|huì huà','fh|舅父|jiù fù|救护|jiù hù'];
 root.PinyinPairs=LINES.map(function(l,i){var p=l.split('|');return{n:i+1,kind:p[0],a:{han:p[1],py:p[2]},b:{han:p[3],py:p[4]}};});
})(typeof globalThis!=='undefined'?globalThis:this);
