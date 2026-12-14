#!/usr/bin/env python3
"""The new words of the ten-day mistake plan (2026-11-23) → public/pinyin-drill.js.
Reads tools/pinyin-drill-words.txt (word + the character with the sound being practised), reads every word with pypinyin
(phrase-aware, so 长大 is zhǎng, 长城 cháng) and keeps a word only if:
  - its character really has the sound of its section: flat/curled tongue (z c s / zh ch sh), a front/back nasal
    (an ang en eng in ing ian iang uan uang), or a tone (any of the four);
  - for the first two, the other option (the same syllable with the other tongue or the other nasal) is a real syllable;
  - it is not a word of the question bank, the booklet or the listening pairs (a new question, never an old one again).
Run:  ~/.cache/pinyin-venv/bin/python tools/pinyin-drill.py      (pypinyin installed there; nothing leaves this Mac)
Prints what was dropped and why. The clips are recorded afterwards by tools/pinyin-audio.py and heard by
tools/pinyin-drill-check.py; run this again after those two, and a word whose recording was heard as another is dropped."""
import json, os, re, subprocess, sys, unicodedata
from pypinyin import pinyin, Style
from pypinyin.pinyin_dict import pinyin_dict
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def base(s):                       # zhǎng -> zhang, lǜ -> lü
    s = unicodedata.normalize('NFD', s)
    s = ''.join(c for c in s if unicodedata.category(c) != 'Mn' or c == '̈')
    return unicodedata.normalize('NFC', s)
VALID = {base(p) for v in pinyin_dict.values() for p in v.split(',')}
MARKS = {'a': 'āáǎà', 'o': 'ōóǒò', 'e': 'ēéěè', 'i': 'īíǐì', 'u': 'ūúǔù', 'ü': 'ǖǘǚǜ'}
def tone_of(s):
    for c in s:
        for v, m in MARKS.items():
            if c in m: return m.index(c) + 1
    return 0
def mark(b, t):                    # put tone t on syllable b (a/e first, then the o of ou, else the last vowel)
    if not t: return b
    i = b.find('a') if 'a' in b else b.find('e') if 'e' in b else b.find('o') if 'ou' in b else max(b.rfind(v) for v in 'iouü')
    return b[:i] + MARKS[b[i]][t - 1] + b[i + 1:]
def split(b):
    for ini in ('zh', 'ch', 'sh', 'b', 'p', 'm', 'f', 'd', 't', 'n', 'l', 'g', 'k', 'h', 'j', 'q', 'x', 'r', 'z', 'c', 's', 'y', 'w'):
        if b.startswith(ini): return ini, b[len(ini):]
    return '', b
FLIP_INI = {'z': 'zh', 'c': 'ch', 's': 'sh', 'zh': 'z', 'ch': 'c', 'sh': 's'}
NASAL = ('ang', 'an', 'eng', 'en', 'ing', 'in', 'iang', 'ian', 'uang', 'uan')
def flip_fin(f):
    if f not in NASAL: return None
    return f[:-1] if f.endswith('ng') else f + 'g'
PAIR = {'z': 'z-zh', 'zh': 'z-zh', 'c': 'c-ch', 'ch': 'c-ch', 's': 's-sh', 'sh': 's-sh',
        'an': 'an-ang', 'ang': 'an-ang', 'ian': 'an-ang', 'iang': 'an-ang', 'uan': 'an-ang', 'uang': 'an-ang',
        'en': 'en-eng', 'eng': 'en-eng', 'in': 'in-ing', 'ing': 'in-ing'}
OVERRIDE = {'脏东西': ['zāng', 'dōng', 'xī'], '擦干': ['cā', 'gān'], '晒干': ['shài', 'gān']}
def read_py(word):
    return list(OVERRIDE[word]) if word in OVERRIDE else [p[0] for p in pinyin(word, style=Style.TONE, heteronym=False)]

def audio_files():
    f = os.path.join(ROOT, 'public', 'pinyin-audio.js')
    if not os.path.isfile(f): return {}
    js = ("const vm=require('vm'),fs=require('fs'),c=vm.createContext({});"
          "vm.runInContext(fs.readFileSync('public/pinyin-audio.js','utf8'),c);"
          "console.log(JSON.stringify(c.PinyinAudio||{}))")
    return json.loads(subprocess.run(['node', '-e', js], cwd=ROOT, capture_output=True, text=True, check=True).stdout)

def bank_words():
    js = ("const vm=require('vm'),fs=require('fs'),c=vm.createContext({});for(const f of ['pinyin-core.js','pinyin-bank.js','pinyin-book.js','pinyin-pairs.js'])"
          "vm.runInContext(fs.readFileSync('public/'+f,'utf8'),c);const w=new Set();"
          "for(const q of [...c.PinyinBank,...c.PinyinReadBank,...c.PinyinBook.items])for(const k of ['say','word','text'])if(typeof q[k]==='string'&&q[k])w.add(q[k]);"
          "for(const p of c.PinyinPairs){w.add(p.a.han);w.add(p.b.han);}console.log(JSON.stringify([...w]));")
    return json.loads(subprocess.run(['node', '-e', js], cwd=ROOT, capture_output=True, text=True, check=True).stdout)

def main():
    known = bank_words()
    short = {w for w in known if re.fullmatch(r'[一-鿿]{1,4}', w)}
    out, dropped, sec, seen = [], [], None, set()
    for line in open(os.path.join(ROOT, 'tools', 'pinyin-drill-words.txt'), encoding='utf-8'):
        line = line.strip()
        if line.startswith('## '): sec = line[3:]; continue
        if not line or line.startswith('#'): continue
        word, ch = line.split()
        why = None
        if (sec, word) in seen: why = 'twice in the list'
        elif word in short or any(word in w for w in known): why = 'in the bank'
        at = word.find(ch)
        if not why and at < 0: why = 'character not in the word'
        if not why:
            py = read_py(word)
            if len(py) != len(word): why = 'reading does not line up'
        if not why:
            syl = py[at]; b = base(syl); t = tone_of(syl); ini, fin = split(b); alt = None; pair = None
            if t == 0: why = 'neutral tone'
            elif sec == 'zcs':
                if ini not in FLIP_INI: why = 'not z c s / zh ch sh (' + syl + ')'
                else:
                    other = FLIP_INI[ini] + fin
                    if other not in VALID: why = 'no syllable ' + other
                    else: alt, pair = mark(other, t), PAIR[ini]
            elif sec == 'nasal':
                f2 = flip_fin(fin)
                if not f2: why = 'not a front/back nasal (' + syl + ')'
                elif (ini + f2) not in VALID: why = 'no syllable ' + ini + f2
                else: alt, pair = mark(ini + f2, t), PAIR[fin]
            elif sec == 'tone': pair = 'tone'
            else: why = 'no section'
        if why: dropped.append((sec, word, why)); continue
        seen.add((sec, word))
        e = {'k': sec, 'x': pair, 'w': word, 'c': ch, 'at': at, 'py': py}
        if alt: e['alt'] = alt
        out.append(e)
    # What the speech recogniser heard of each recording (tools/pinyin-drill-check.py): a word heard as something that reads
    # differently is dropped (a homophone passes: the sound is what counts). Words not heard yet (or whose audio file changed)
    # are kept and counted.
    use_asr = '--no-asr' not in sys.argv[1:]
    asr_f = os.path.join(ROOT, 'tools', 'pinyin-drill-asr.json')
    heard = json.load(open(asr_f, encoding='utf-8')) if use_asr and os.path.isfile(asr_f) else {}
    clips = audio_files() if use_asr else {}
    unheard, kept = 0, []
    for e in out:
        h = heard.get(e['w'])
        if not h or (clips.get(e['w']) and h.get('file') != clips.get(e['w'])):
            unheard += 1; kept.append(e); continue
        got = read_py(h['text'])
        if got != e['py']: dropped.append((e['k'], e['w'], 'heard as ' + h['text'] + ' ' + ' '.join(got))); continue
        kept.append(e)
    out = kept
    for d in dropped: print('dropped', *d)
    if unheard: print('not yet heard by tools/pinyin-drill-check.py:', unheard)
    counts = {}
    for e in out: counts[e['x']] = counts.get(e['x'], 0) + 1
    print('kept', len(out), json.dumps(counts, ensure_ascii=False))
    with open(os.path.join(ROOT, 'public', 'pinyin-drill.js'), 'w', encoding='utf-8') as f:
        f.write('// Made by tools/pinyin-drill.py from tools/pinyin-drill-words.txt: the new words of the ten-day mistake plan.\n'
                '// k: zcs / nasal / tone; x: the contrast; w: word; c: the character asked about, at its index; py: the word read by\n'
                '// pypinyin; alt: the same syllable with the other tongue / the other nasal.\n'
                "(function(root){root.PinyinDrillWords=" + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ";})(typeof globalThis!=='undefined'?globalThis:this);\n")
if __name__ == '__main__': main()
