// The address the Android web shell opens. It holds the family's key, so it lives in a file on the build machine
// (never in the repository) and is checked here before it is baked into the APK.
//   node tools/pinyin-shell-url.mjs <file>   → prints the checked address
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';

export function homeUrl(text){
  const s=String(text||'').trim();
  let u;try{u=new URL(s);}catch(e){throw new Error('not an address');}
  if(u.protocol!=='https:')throw new Error('the address must be https');
  if(u.username||u.password||u.search||u.hash||u.port)throw new Error('the address must be just https://host/key/');
  const parts=u.pathname.split('/').filter(Boolean);
  if(parts.length===2&&parts[1]==='try')throw new Error('this is the trial door; the installed app must open the child door');
  if(parts.length!==1||!/^[A-Za-z0-9_-]{16,64}$/.test(parts[0]))throw new Error('the address must be just https://host/key/');
  return 'https://'+u.host+'/'+parts[0]+'/';
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  try{process.stdout.write(homeUrl(fs.readFileSync(process.argv[2],'utf8'))+'\n');}
  catch(e){console.error('pinyin-shell-url: '+e.message);process.exit(1);}
}
