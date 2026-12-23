# 鏡餅タワー

揺れるお餅を落として三方の上に積み、最後に橙をのせて完成させる物理パズル。全10ステージ、20言語対応。

ビルドは不要です。GitHub Pages は `main` ブランチのルートを公開します。

| 場所 | 内容 |
| --- | --- |
| `src/world.js` | ステージ定義、物理、勝敗と「きれい度」の判定 |
| `src/game.js` | 画面、描画、操作、保存、シェア |
| `src/i18n.js` | 20言語の文言 |
| `src/sound.js` | 効果音（読み込み中に波形を合成） |
| `audio/bgm.mp3` | 宮城道雄「春の海」。[CMSL クラシック名曲サウンドライブラリー](https://classical-sound.seesaa.net/)の音源（[CC BY 2.1 JP](https://creativecommons.org/licenses/by/2.1/jp/)）の冒頭約90秒を切り出し、モノラル化と音量調整をしたもの |
| `img/` | `tools/render.py`（Blender / Cycles）で作った画像を WebP にしたもの |
| `vendor/` | matter.js 0.20.0（MIT） |

```bash
python3 -m http.server 8000
```

```bash
node --test
```
