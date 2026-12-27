# Atlas 地歴公民

世界史・日本史・地理・公民を、解説から論述まで1つで学べる参考書アプリです。形式は [Lemma 数学](https://kuresukunnnto.github.io/Moreira/) にそろえ、もとの「動く世界史地図」はそのまま教材の地図として使えます。

公開ページ: https://kuresukunnnto.github.io/jiji-note/

## できること

- 路線図(世界史と日本史は時代をそろえて表示)から単元を開き、解説・用語・例題・演習へ進む。太字は赤シートで隠せる
- 問題集(基礎・標準・発展)、模試、60秒ダッシュ、論述、用語カード、奥の手
- まちがえた理由と定着度からの弱点分析、試験日から逆算する学習計画
- 地図室: 動く世界史地図(`map.html`)、世界マップ(`world.html`)、日本マップ(`japan.html`)、世界と日本の年表、用語集

学習記録は端末のブラウザ(localStorage の `lemma-chireki-v1`)に残ります。Lemma 数学の記録とは別です。

## 教材を直す・足す

本文は `js/data/` にあります。1行に1項目の書き方で、くわしくは `js/data/parse.js` の先頭を見てください。

- `world1〜3.js` `japan1〜2.js` `geo.js` `geo2.js` `civ.js` … 単元、年表、用語、例題
- `waza.js` … 奥の手 / `essay.js` … 日本史・地理・公民の論述。世界史の論述は地図のクイズ用データ `quiz-*.js` にあり、300字・60〜120字・資料つきの問題は `quiz-ron.js` に足す
- `kt.js` `kt-*.js` … 共通テスト形式の大問(`h` 歴史総合、`w` 世界史、`j` 日本史、`g` 地理、`c` 公民)。書き方は `kt.js` の先頭。配点と設問数は本試験の構成にそろえ、テストで確かめている。記録は「t.大問.番号」で残るので、設問の順は変えない / `land.js` … 略地図の下地
- `niji-j.js` `niji-g.js` … 日本史・地理の二次の大問(資料文や図表を読み、設問A〜に答える)。図表の描き方は `js/ui/fig.js` / `niji-j.js` `niji-w.js` … 200字・400字の論述と、世界史の表を読む論述。id は記録に使うので変えない。過去問は入れない
- `chu.js` … 中学社会の復習(地理・歴史・公民)。書き方は `parse.js` と同じ。高校の単元数や問題集には数えない
- 記録は「単元.種類.番号」で残るので、用語や例題は単元の最後に足す

直したら `node tests/content.test.mjs` と `node tests/study.test.mjs` で、答えの漏れや選択肢の重複、オフライン用の一覧の抜けを確かめます。`js/` にファイルを足したときは `sw.js` の一覧にも足してください。

地図は `map.html#h:1815,-12,34,50,64`(年,西,南,東,北)、`world.html#w:clim/all`、`japan.html#j:ind/zone` の形で、見たい所を直接開けます。

## 地図のデータ

国境データ: Cliopatria（Seshat Global History Databank、CC BY 4.0、加工あり）・historical-basemaps（A. Ourednik）・地形: Natural Earth

`tools/` は地図のデータをつくるための道具です。中の `index.html` は、いまの `map.html` を指します。

公開するときは、`js/ui/update.js` の `VER` と `version.json` を同じ値に上げます。開いているアプリはこれを見て、新しい版に切りかわります。

[Astrolabe](https://github.com/kuresukunnnto/astrolabe) の一括設定(志望校・試験日・共通テストの日・科目)は、共通のキー `astrolabe-share-v1` を `js/core/share.js` が読んで、計画に写します。このアプリからそのキーには書きません。形は Astrolabe の README にあります。
