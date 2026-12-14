// The web copy can live on the phone (home-screen icon, no network needed after the first download).
// Shared by the page (which files to fetch and keep) and the service worker (kingdom-sw.js, which serves them).
(function(root){
 'use strict';
 // Everything kingdom.html loads, plus the page itself. test/pinyin-offline.test.mjs fails when a new file is missing here.
 var SHELL=['./','kingdom.css','kingdom.js','pinyin-core.js','pinyin-bank.js','pinyin-seed.js','pinyin-book.js','pinyin-pairs.js','pinyin-audio.js','pinyin-quiz.js','pinyin-drill.js','pinyin-plan.js','pinyin-pron.js','pinyin-cheer.js',
  'pinyin-pack.js','pinyin-log.js','pinyin-mode.js','pinyin-sync.js','pinyin-offline.js','pinyin-weekend.js','kingdom.webmanifest','kingdom-icon-180.png'];
 function clips(audio,cheer){var seen={},out=[],k;for(k in audio){var f='pinyin-audio/'+audio[k];if(!seen[f]){seen[f]=1;out.push(f);}}
  for(k in cheer||{}){f='pinyin-audio/'+cheer[k].file;if(!seen[f]){seen[f]=1;out.push(f);}}return out;}
 // "bytes=a-b" for a file of the given size → {start,end}, or null when it cannot be satisfied. Phones fetch sound in pieces.
 function range(header,size){
  var m=/^bytes=(\d*)-(\d*)$/.exec(header||'');if(!m||(!m[1]&&!m[2]))return null;
  var a=m[1]?Number(m[1]):Math.max(0,size-Number(m[2])),b=m[1]&&m[2]?Math.min(Number(m[2]),size-1):size-1;
  return a>=size||a>b?null:{start:a,end:b};
 }
 // Which addresses the service worker answers from the kept copy. Records (api/), the handwriting board and 牛津树 (its pages
 // and the picture books: an app of its own, read in pieces from the home server) always go to
 // the network: the board is useless without it, and a kept copy of it would show last time's page.
 function kept(pathname){return pathname.indexOf('/api/')<0&&!/\/(board|reading)[^\/]*$/.test(pathname)&&!/\/(books|videos)\//.test(pathname);}
 // Sound clips and the pokemon rewards (clips and pictures; a clip made anew gets a new name, see PinyinQuiz.CLIPS): kept forever once fetched (never in the first download), served in pieces,
 // because phone browsers ask for pieces and an iPad will not play a video otherwise.
 function media(pathname){return /\/pinyin-audio\/[^\/]+\.mp3$/.test(pathname)||/\/pokemon\/\d+(\.v\d+\.mp4|\.png)$/.test(pathname)||/\/pron\/[a-z-]+\.mp4$/.test(pathname);}   // pron: the pronunciation clips
 function type(pathname){return /\.mp4$/.test(pathname)?'video/mp4':/\.png$/.test(pathname)?'image/png':'audio/mpeg';}
 root.PinyinOffline={CACHE:'happy-pinyin-v3',SHELL:SHELL,clips:clips,range:range,kept:kept,media:media,type:type};
})(typeof globalThis!=='undefined'?globalThis:this);
