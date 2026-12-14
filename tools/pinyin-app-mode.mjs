// pinyin-mode.js for the installed Android app (android-pinyin): the pages are files inside the app, so the page is told
// the full address of the family's door, and to send once what was answered before the app could send.
// The address holds the family's key: it comes from a file on the build machine and goes into the APK only.
//   node tools/pinyin-app-mode.mjs <address file> <out.js>
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import {homeUrl} from './pinyin-shell-url.mjs';
export function modeJs(text){
  return '// Made by tools/pinyin-app-mode.mjs. Not for the repository.\nwindow.HappySync='+JSON.stringify({url:'api/sync',home:homeUrl(text),backfill:true})+';\n';
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  try{fs.writeFileSync(process.argv[3],modeJs(fs.readFileSync(process.argv[2],'utf8')));console.log('mode: sends home');}
  catch(e){console.error('pinyin-app-mode: '+e.message);process.exit(1);}
}
