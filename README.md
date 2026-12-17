# design-tuner を自分用の写しで使うガイド（社内向け）

design-tuner を「自分用の写し（GitHub のフォーク）」で使う人向けの使い方ページです。`index.html` を開くと読めます。
本家のガイド：https://chiba-prh.github.io/design-tuner-guide/

## ヘルプ検索のデータを更新するとき

本家の `tuner.js` が変わったら、`node tools/extract-help.mjs`（既定は `~/design-tuner-src/design-tuner/tuner.js`。別の場所なら引数で指定）を実行すると、`help-data.js` が作り直されます。手で直さないでください。

## 動画

`video/` に9本（mp4・サムネイル webp）。練習用のサイトで撮影した、音声なしの動画です。
