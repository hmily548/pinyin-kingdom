#!/usr/bin/env python3
"""Listens to every recorded word of the ten-day plan (public/pinyin-drill.js) with a local speech recogniser
(whisper-large-v3-turbo through mlx-whisper, cross-checked via Qwen3-ASR on Whisper mismatches/prior bias)
and writes what it heard to tools/pinyin-drill-asr.json.
tools/pinyin-drill.py then drops every word whose recording was heard as something else (its pinyin with tones compared,
so a homophone passes: the sound is what counts). Nothing leaves this Mac.
Run with the mlx-whisper tool's Python:  ~/.local/share/uv/tools/mlx-whisper/bin/python tools/pinyin-drill-check.py"""
import argparse
import json
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PINYIN_PY = os.path.expanduser('~/.cache/pinyin-venv/bin/python')
QWEN_PY = os.path.expanduser('~/.local/share/uv/tools/mlx-audio/bin/python')


def _read_drill_targets(texts_to_read=()):
    """Load expected pinyin per drill word and optionally read_py(text) using pinyin-drill.py."""
    py_exe = PINYIN_PY if os.path.isfile(PINYIN_PY) else sys.executable
    drill_py = os.path.join(ROOT, 'tools', 'pinyin-drill.py')
    words_txt = os.path.join(ROOT, 'tools', 'pinyin-drill-words.txt')
    script = (
        "import importlib.util, json, sys;"
        f"spec = importlib.util.spec_from_file_location('pd', {drill_py!r});"
        "pd = importlib.util.module_from_spec(spec); spec.loader.exec_module(pd);"
        f"words = [l.split()[0] for l in open({words_txt!r}, encoding='utf-8') if l.strip() and not l.lstrip().startswith('#')];"
        "texts = json.loads(sys.stdin.read() or '[]');"
        "print(json.dumps({'want': {w: pd.read_py(w) for w in words}, 'texts': {t: (pd.read_py(t) if t else []) for t in texts}}, ensure_ascii=False))"
    )
    proc = subprocess.run(
        [py_exe, '-c', script],
        input=json.dumps(list(texts_to_read), ensure_ascii=False),
        capture_output=True, text=True, check=True,
    )
    return json.loads(proc.stdout)


def _qwen_transcribe(word_files):
    """Cross-check Whisper-flagged clips with Qwen3-ASR-1.7B-8bit when available."""
    if not word_files or not os.path.isfile(QWEN_PY):
        return {}
    script = '\n'.join([
        'import json, re, sys',
        'from mlx_audio.stt.utils import load_model',
        'from mlx_audio.stt.generate import generate_transcription',
        'items = json.loads(sys.stdin.read())',
        "model = load_model('mlx-community/Qwen3-ASR-1.7B-8bit')",
        'out = {}',
        'for w, p in items.items():',
        '    r = generate_transcription(model=model, audio=p, verbose=False)',
        "    raw = r.text if hasattr(r, 'text') else str(r)",
        r"    out[w] = re.sub(r'[\s，。！？、,.!?]', '', raw)",
        'print(json.dumps(out, ensure_ascii=False))',
    ])
    proc = subprocess.run(
        [QWEN_PY, '-c', script],
        input=json.dumps(word_files, ensure_ascii=False),
        capture_output=True, text=True, check=True,
    )
    return json.loads(proc.stdout)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('words', nargs='*', help='re-check specific words even if filename unchanged')
    parser.add_argument('--all', action='store_true', help='re-check all drill clips')
    args = parser.parse_args()

    import mlx_whisper

    js = ("const vm=require('vm'),fs=require('fs'),c=vm.createContext({});for(const f of ['pinyin-drill.js','pinyin-audio.js'])"
          "vm.runInContext(fs.readFileSync('public/'+f,'utf8'),c);const o={};for(const e of c.PinyinDrillWords)if(c.PinyinAudio[e.w])o[e.w]=c.PinyinAudio[e.w];"
          "console.log(JSON.stringify(o))")
    clips = json.loads(subprocess.run(['node', '-e', js], cwd=ROOT, capture_output=True, text=True, check=True).stdout)
    out_f = os.path.join(ROOT, 'tools', 'pinyin-drill-asr.json')
    txt_words = {l.split()[0] for l in open(os.path.join(ROOT, 'tools', 'pinyin-drill-words.txt'), encoding='utf-8')
                 if l.strip() and not l.lstrip().startswith('#')}
    heard = json.load(open(out_f, encoding='utf-8')) if os.path.isfile(out_f) else {}
    heard = {w: v for w, v in heard.items() if w in txt_words}

    if args.all:
        todo = list(clips.keys())
    elif args.words:
        todo = [w for w in args.words if w in clips]
    else:
        todo = [w for w in clips if heard.get(w, {}).get('file') != clips[w]]

    for i, w in enumerate(todo):
        r = mlx_whisper.transcribe(os.path.join(ROOT, 'public', 'pinyin-audio', clips[w]),
                                   path_or_hf_repo='mlx-community/whisper-large-v3-turbo', language='zh', verbose=None)
        heard[w] = {'file': clips[w], 'text': re.sub(r'[\s，。！？、,.!?]', '', r.get('text', '')), 'asr': 'whisper'}
        if i % 25 == 0:
            print('heard', i + 1, 'of', len(todo), flush=True)
            json.dump(heard, open(out_f, 'w', encoding='utf-8'), ensure_ascii=False, indent=0, sort_keys=True)

    # Cross-check Whisper mismatches with Qwen3-ASR when available
    drill_meta = _read_drill_targets([v.get('whisper') or v.get('text', '') for v in heard.values()])
    want_map = drill_meta['want']
    text_py = drill_meta['texts']
    whisper_mismatches = {}
    for w, v in heard.items():
        if w not in clips or v.get('file') != clips[w] or w not in want_map:
            continue
        wh_txt = v.get('whisper') if v.get('asr') == 'qwen3' else v.get('text', '')
        if text_py.get(wh_txt) == want_map[w]:
            heard[w] = {'file': clips[w], 'text': wh_txt, 'asr': 'whisper'}
        elif args.all or w in todo or v.get('asr') not in ('qwen3', 'both_fail'):
            whisper_mismatches[w] = os.path.join(ROOT, 'public', 'pinyin-audio', clips[w])

    if whisper_mismatches:
        print(f'cross-checking {len(whisper_mismatches)} Whisper mismatches with Qwen3-ASR...', flush=True)
        qwen_res = _qwen_transcribe(whisper_mismatches)
        qwen_pys = _read_drill_targets(qwen_res.values())['texts']
        for w, qtxt in qwen_res.items():
            wh_txt = heard[w].get('whisper') or heard[w].get('text', '')
            if qtxt == w or qwen_pys.get(qtxt) == want_map.get(w):
                heard[w] = {'file': clips[w], 'text': qtxt, 'whisper': wh_txt, 'asr': 'qwen3'}
            else:
                heard[w] = {'file': clips[w], 'text': wh_txt, 'qwen': qtxt, 'asr': 'both_fail'}

    with open(out_f, 'w', encoding='utf-8') as f:
        json.dump(heard, f, ensure_ascii=False, indent=0, sort_keys=True)
    print('heard', len(heard), 'clips →', out_f)


if __name__ == '__main__':
    main()
