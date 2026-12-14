# Pinyin Kingdom

An offline-first pinyin adventure for a first grader. Fourteen lessons, 371 entries, multiple-choice drills, and recorded audio.

I made it for my own child. We still use it on school nights.

## What it is

The school booklet is 14 lessons of daily pinyin practice. I typed it in as `public/pinyin-book.js`: 371 entries, in the booklet's order. 218 of them are words or short sentences with the characters next to the spelling. The page turns those lines into questions and walks the lessons one by one.

Open `public/kingdom.html` in a browser. That is the whole app. Progress stays in that browser, on that device. No account.

## Why the drills look like this

Two facts decided the shape.

The child could not yet read a line out loud reliably. I cannot trust my own ear either. Changsha speech drops several contrasts the textbook tests: zh/z, in/ing, n/l, hu/f, and a few others. A page where the child reads and a parent marks right or wrong would have scored my accent. So a question shows the characters, plays a recorded voice, and asks for a tap: which spelling, which tone, or where the tone mark sits. The wrong answers are the mix-ups that actually happen.

A wrong tap is not the same card again three items later. The next card is a different character in the same contrast, so "press the other button" does not pass it. Items that were missed come back later as a build-it question: initial, final, and tone, each chosen on its own.

One sitting is 10 questions. After three sittings the home screen says to stop. Review uses five boxes. A correct answer moves up. A miss goes back to the first box. The waits are 0, 1, 2, 4, and 7 days, and the day rolls at 4:00 in the morning.

Mistakes were meant to come from three places: answers in the app, a hearing of a recording, and a photo of a worksheet. `tools/pinyin-analyze.mjs` only counts. It can write a short report and a task pack that puts the confused contrasts at the front of the next sitting. The study desk that keeps the worksheet photos is a different program and is not in this repository. The next question is chosen by those counts, not by asking a model.

There is also a listen-and-choose drill: one recording, two words.

The voice is recorded ahead of time and played from `public/pinyin-audio/` (2,266 clips). For the booklet I checked 200 new recordings with two speech recognizers. The Qwen pass matched the intended wording on 197 of the 200. Two misses were homophones (水瓶/水平, 骤雨/咒语). 馄饨 was heard as 混沌 both times, so that word has no clip. Recognition still cannot score tone, retroflexes, or back nasals. That is why the app does not grade the child's own voice.

The tone marks were read off a scan of the booklet. Nobody else has checked them. If a line disagrees with the paper, the paper wins. Lesson 1's stroke-counting questions are not here. They are not pinyin.

`tools/pinyin-drill-asr.json` is a later hearing log for the extra drill words: 722 entries (683 Whisper, 32 Qwen3, 7 heard by neither). It is not the 200-clip booklet check.

## Layout

```
public/                  the page, the quiz, the booklet, the clips
web-pinyin/server.mjs    optional sync server (Node, no packages)
web-pinyin/guest.mjs     invite codes for a trial copy
android-pinyin-web/      Android WebView shell
tools/                   task packs, counting analysis, drill word list, ASR log
```

The server is for more than one device. The path is a shared token. Trial answers are stored apart from the child's answers, and the child door refuses anything marked as a trial. A device can add to the record. A merge that would shrink a count is refused.

The Android shell is an icon that opens that address full screen. The address is supplied at build time and is not in git. The first online open stores the page and the clips in the WebView. After that it works offline, and unsent answers wait until the network comes back.

## Quick start

Offline, which is the normal way:

Open `public/kingdom.html`.

Sync server, on a machine you control:

```bash
export PINYIN_WEB_TOKEN="$(openssl rand -hex 16)"
export PINYIN_WEB_PORT=8780
node web-pinyin/server.mjs
```

Records go to `./data`, which git ignores. Open `http://127.0.0.1:8780/$PINYIN_WEB_TOKEN/`. The process does not print the token. Pick another port if 8780 is taken. This tree does not bind 8795.

Android shell: JDK 17, Android SDK platform 34, build-tools 34, and a debug keystore. Put one line, `https://host/<token>/`, in a file outside the repo, set `HAPPY_PINYIN_URL_FILE` to that file, then run `android-pinyin-web/build.sh`. The debug keystore password in the script is Android's public debug password (`android`). The APK lands in `android-pinyin-web/build/`, which is gitignored.

To fold a folder of task packs into a `pinyin-pack.js` without printing the records:

```bash
node tools/pinyin-pack.mjs /tmp/pinyin-pack.js /path/to/packs
```

## What is not in this repository

Answer logs, worksheet photos, launchd jobs, tunnels, and deploy scripts. The Oxford Reading Tree pages. Pronunciation clips cut from purchased lessons. Pokemon reward videos. The handwriting board and its stroke tables. The two scripts that call a paid TTS API, because they named a key file on disk and a cloud project. The paper booklet itself.

A few cheer lines say the name Happy. That is the name the recordings use at home. There is no legal name, phone number, or school in this tree.

## License

MIT. Copyright (c) 2026 zhangyong. See [LICENSE](LICENSE).

## 中文

这是给家里一年级孩子做的拼音闯关，现在还在用。课本 14 课，录入 371 条，其中 218 条是带汉字的词语或句子。孩子当时读不稳，我自己是湖南口音，平翘舌和前后鼻音听不准，所以没有做成「孩子读、家长判」，而是逐条选择题，配上汉字，按课往下走。答错不会把同一张卡片马上再拿出来，会换一个字考同一组对比。错题打算从三处来：App 里的作答、录音核对、卷子照片。仓库里的分析脚本只做计数。书桌、牛津树、买来的发音课切片、孩子的作答记录，都不在这里。双击 `public/kingdom.html` 就能离线练，进度留在这台设备上。Node 服务只负责多台设备对进度，口令自己生成，不进仓库。
