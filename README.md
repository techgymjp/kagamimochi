# 鏡餅タワー

揺れるお餅を落として三方の上に積み、最後に橙をのせて完成させる物理パズル。全10ステージ、20言語対応。

Web 版にビルドは不要です。GitHub Pages は `main` ブランチのルートを公開します。

| 場所 | 内容 |
| --- | --- |
| `src/world.js` | ステージ定義、物理、勝敗と「きれい度」の判定 |
| `src/game.js` | 画面、描画、操作、保存、シェア |
| `src/i18n.js` | 20言語の文言 |
| `src/ads.js` | AdMob 広告（アプリのときだけ動く） |
| `src/sound.js` | 効果音（読み込み中に波形を合成） |
| `audio/bgm.mp3` | 宮城道雄「春の海」。[CMSL クラシック名曲サウンドライブラリー](https://classical-sound.seesaa.net/)の音源（[CC BY 2.1 JP](https://creativecommons.org/licenses/by/2.1/jp/)）の冒頭約90秒を切り出し、モノラル化と音量調整をしたもの |
| `img/` | `tools/render.py`（Blender / Cycles）で作った画像を WebP にしたもの |
| `scripts/build-web.js` | アプリに同梱する `www/` を作る |
| `android/` | Android プロジェクト（Capacitor 8） |
| `tools/icons.py` | アプリとストアのアイコンを作る |
| `vendor/` | matter.js 0.20.0（MIT） |

```bash
python3 -m http.server 8000
```

```bash
node --test
```

## Android アプリ

パッケージ名は `jp.techgym.kagamimochi` です（Google Play に一度公開すると変更できません）。縦画面・全画面で、オフラインでも遊べます。

動作確認用 APK（テスト広告）:

- リリース画面: https://github.com/techgymjp/kagamimochi/releases/tag/android-latest
- APK 直接: https://github.com/techgymjp/kagamimochi/releases/latest/download/kagamimochi.apk

![リリース画面の QR コード](docs/apk-qr.png)

`main` に push すると GitHub Actions（`.github/workflows/android.yml`）が APK を作り、上のリリースを差し替えます。アップロード鍵の Secrets 4 つを登録すると、Google Play 用の署名付き AAB も Artifacts に出ます。

### 広告（アプリだけ。Web 版には出ません）

| 種類 | 出す場面 |
| --- | --- |
| バナー | タイトル・遊び方・ステージ選択・ポーズ・結果の画面。プレイ中は出さない |
| 全画面広告 | プレイの開始、もう一度・次のステージ、ポーズからの再開、遊び方・ポーズ・結果からの移動のたび |
| リワード | 崩壊したときに見ると、最後に落とした 1 つをやり直せる（1 回の挑戦で 5 回まで） |

- 広告ユニット ID は `src/ads.js` の `production`、AdMob のアプリ ID は `android/app/src/main/res/values/strings.xml` の `admob_app_id` です。本番の ID を使うのは Google Play 用のビルドだけで、リリースの APK は Google のテスト広告です。
- 本番の広告を自分でタップしないでください。

### ホーム画面のアプリ名

`android/app/src/main/res/values-<言語>/strings.xml` にあります。

## ライセンス

著作権はテックジム株式会社に帰属します（`LICENSE`）。許可なく複製・改変・再配布・公開・販売することはできません。テックジムの受講生が学習目的で使うことは許可しますが、アプリストアでの公開や商用利用は禁止します。同梱の matter.js と BGM は、それぞれのライセンスに従います。
