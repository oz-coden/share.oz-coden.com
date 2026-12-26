# share.oz-coden.com

Cloudflare Workers と R2 で、発表資料を一時的に公開する。ファイルの追加・削除は R2 のダッシュボードから行う。

## 配信経路

Workers Static Assets が先に public/ を照合する。ルートは _redirects の 200 書き換えで /_share/home.html を表示する。HTML の自動補完は無効にし、/index.html や /index も通常の資料として扱う。一致しないリクエストだけが Worker に届く。配布資料は public/ に置かない。

favicon.ico、apple-touch-icon.png、robots.txt は静的配信用に予約する。同名の R2 キーは拡張子を省略しても配信されない。静的ファイルを追加する際は配布名との競合を確認する。

## 静的な転送

`src/decoys.mjs` は配布用ファイル名と重ならない設定ファイルや管理用ディレクトリのパスを定義する。合致するリクエストを Static Assets の 302 で専用ゲームへ送る。`/.well-known/` は対象外。これはアクセス制御ではない。秘密情報は public/ にも配布バケットにも置かない。

ゲーム本体は Play で管理する。更新時は `node sync-ui.mjs ../oz-coden.com` で HTML と転送規則を生成してコミットし、`node --test` で検証する。

## 配布方法

専用バケット直下に単一ファイルを置く。ファイル名は英数字・ハイフン・アンダースコアの ID と英数字の拡張子をドットでつなぐ。大文字と小文字を区別する。

| バケット内の例 | URL | 結果 |
| --- | --- | --- |
| talk.html | /talk.html | HTML を表示 |
| talk.pdf | /talk.pdf | PDF を表示 |
| talk.pdf のみ | /talk | PDF をそのまま表示 |
| talk.pdf と talk.html | /talk | 404。拡張子を指定する |
| 任意 | / | 200。静的な案内ページ |
| 任意 | 存在しないファイル | 404。ファイルの一覧は表示しない |

GET は指定キーを取得し、HEAD はメタデータのみを取得する。拡張子を省略すると、R2 で対象 ID の候補を検索する。公開形式が1件ならそのまま返し、複数なら候補なしと同じ 404 を返す。拡張子付き URL は一覧取得を行わず、同名の別形式を追加しても参照先が変わらない。その他のメソッドは 405、ストレージ障害時は 503 を返す。HTML、PDF、PNG、JPEG、WebP、TXT はインライン表示し、その他はダウンロードする。

すべての対象ファイルは公開される。短い URL の 404 はアクセス制御ではない。残りが1件になるとそのファイルが短い URL で配信されるため、別の資料に ID を使い回さない。非公開情報や原稿、バックアップは置かない。HTML はこのホストでスクリプトが実行されるため、信頼できる自己完結型の資料だけを扱う。配布終了後は R2 から削除する。Worker の応答は no-store を指定するが、既に取得されたコピーは回収できない。

## 既存 Worker への接続

1. Cloudflare の Worker 名と、設定の Bindings で share_files の参照先バケットを確認する。wrangler.json の name と bucket_name を実際の名前に合わせる。既存のカスタムドメイン share.oz-coden.com はダッシュボードで維持する。
2. Workers & Pages で対象 Worker の Settings → Builds から GitHub リポジトリに接続する。ルートはリポジトリ直下、本番ブランチは main。ビルドコマンドは node --test、デプロイコマンドは npx wrangler deploy。追加のプレビュー配布は無効にする。
3. デプロイ後にカスタムドメインとバインディングを再確認する。公開可能な資料で拡張子付き URL の表示、拡張子なし URL の単一候補と複数候補の応答 と削除後の 404 を確認する。以前の配信でキャッシュが残る場合は新しい ID を使う。

## 配布ファイルを置く前の確認

```sh
curl -i https://share.oz-coden.com/
curl -I https://share.oz-coden.com/handout-check-missing.pdf
```

ルートは 200 と案内ページを返す。2 件目は該当するファイルがなければ 404 を返す。2 件目の応答に `Cache-Control: no-store` が付くことを確認する。ルートの応答だけでは R2 への接続は確認できない。

## テスト

Node.js 24 以降で node --test を実行する。R2 の代替実装を使い、実バケットには接続しない。

## 共通ヘッダーとフッター

案内ページとエラーページのヘッダーとフッターは `node sync-ui.mjs ../oz-coden.com` で再生成する。生成した src/shared-header.mjs と public/_share/home.html を一緒にコミットする。共通のスタイルとテーマ選択はエラー応答に含め、R2 の配布ファイルは書き換えない。

## 利用条件

共通 UI を含め、このリポジトリの自作部分には再利用ライセンスを付与していません。第三者の著作物には各権利者の利用条件が適用されます。
