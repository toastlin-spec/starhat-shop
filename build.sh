#!/bin/sh
# 把 src/ 的檔案依序接成一個 index.html
cd "$(dirname "$0")"
cat src/1-head.html src/2-art.js src/3-audio.js src/3b-words.js src/3c-songs.js src/4-data.js src/4b-math.js src/4c-story.js src/5-day.js src/5b-counter.js src/5c-save.js src/6a-sprites.js src/6b-food.js src/6c-places.js src/7-menus.js src/7b-calc.js src/7c-screens.js src/7d-shop.js src/8-cloud.js src/9-main.js > index.html
wc -c index.html
