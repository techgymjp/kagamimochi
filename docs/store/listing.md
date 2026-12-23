# Google Play ストア掲載情報（20 言語）

| 内容 | 場所 |
| --- | --- |
| 掲載文の原稿（1 行目=アプリ名、2 行目=簡単な説明、4 行目から=詳しい説明） | `listings/<言語>.txt` |
| 登録用の掲載文（原稿から作る） | `listings/listings.json` |
| スクリーンショット 1080×1920 とフィーチャーグラフィック 1024×500 | `play/<言語>/` |
| アイコン 512×512 | `play/icon-512.png` |
| リリースノート | `release-notes.json` |

- 原稿を直したら `node scripts/store/listings.js`（文字数とゲーム内の表記を検査して JSON を作る）
- 画像の撮り直しは `node scripts/store/shots.js [言語…]`
- 登録と申請は techgymjp/play-publisher の Actions で行う

## Play Console「アプリのコンテンツ」の回答の目安

- プライバシー ポリシー: https://techgym.jp/privacy-policy/
- 広告: 含む ／ アプリのアクセス権: 制限なし ／ ターゲット ユーザー: 13 歳以上
- 広告 ID: 使用する（「広告またはマーケティング」と「アナリティクス」）
- データ セーフティ: アプリ自体は個人情報を集めない。AdMob が広告 ID とアプリの操作を広告・アナリティクス目的で収集・共有。通信は暗号化
