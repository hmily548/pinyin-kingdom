#!/usr/bin/env node
// Builds pinyin-pack.js from task packs kept outside this repository (new words, confirmed mistakes, leads,
// progress from another device). Pass the directory. Prints pack keys and counts only, never the records.
//   node tools/pinyin-pack.mjs <out.js> <packs dir>
import vm from 'node:vm';
import {readFileSync,writeFileSync,readdirSync,existsSync} from 'node:fs';
import {join} from 'node:path';
const pub=new URL('../public/',import.meta.url),ctx=vm.createContext({});
for(const f of['pinyin-core.js','pinyin-quiz.js'])vm.runInContext(readFileSync(new URL(f,pub),'utf8'),ctx,{filename:f});
const out=process.argv[2],dir=process.argv[3]||process.env.PINYIN_PACKS_DIR;
if(!out||!dir){console.error('usage: pinyin-pack.mjs <out.js> <packs dir>');process.exit(2);}
const packs=[];
for(const f of existsSync(dir)?readdirSync(dir).filter(f=>f.endsWith('.json')).sort():[]){
 let p;try{p=JSON.parse(readFileSync(join(dir,f),'utf8'));}catch{console.error('skipped (not JSON): '+f);continue;}
 if(!ctx.PinyinQuiz.validPack(p)){console.error('skipped (not a pack): '+f);continue;}
 packs.push(p);
 console.log(p.key+': words '+(p.words||[]).length+', questions '+ctx.PinyinQuiz.fromPack(p).length+', seeds '+(p.seeds||[]).length+', carry '+(p.carry?'yes':'no'));
}
writeFileSync(out,'// Made by tools/pinyin-pack.mjs. Not for the repository.\n(function(root){root.PinyinPacks='+JSON.stringify(packs)+';})(typeof globalThis!==\'undefined\'?globalThis:this);\n');
console.log('packs: '+packs.length+' → '+out);
