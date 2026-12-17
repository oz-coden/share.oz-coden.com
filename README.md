# share.oz-coden.com

Cloudflare Workers と R2 で、発表資料を一時的に公開する。ファイルの追加・削除は R2 のダッシュボードから行う。

## 配布方法

専用バケット直下に単一ファイルを置く。ファイル名は英数字・ハイフン・アンダースコアの ID と英数字の拡張子をドットでつなぐ。大文字と小文字を区別する。

| バケット内の例 | URL | 結果 |
| --- | --- | --- |
| talk.html | /talk.html | HTML を表示 |
| talk.pdf | /talk.pdf | PDF を表示 |
| 任意 | /talk、/、存在しないファイル | 404。ファイルの一覧は表示しない |

GET は指定キーを取得し、HEAD はメタデータのみを取得する。拡張子を省略した旧 URL は使えない。更新時には配布先に拡張子付きの URL を案内する。R2 の一覧取得は行わない。その他のメソッドは 405、ストレージ障害時は 503 を返す。HTML、PDF、PNG、JPEG、WebP、TXT はインライン表示し、その他はダウンロードする。

すべての対象ファイルは公開される。非公開情報や原稿、バックアップは置かない。HTML はこのホストでスクリプトが実行されるため、信頼できる自己完結型の資料だけを扱う。配布終了後は R2 から削除する。応答は no-store を指定するが、既に取得されたコピーは回収できない。

## 既存 Worker への接続

1. Cloudflare の Worker 名と、設定の Bindings で share_files の参照先バケットを確認する。wrangler.json の name と bucket_name を実際の名前に合わせる。既存のカスタムドメイン share.oz-coden.com はダッシュボードで維持する。
2. Workers & Pages で対象 Worker の Settings → Builds から GitHub リポジトリに接続する。ルートはリポジトリ直下、本番ブランチは main。ビルドコマンドは node --test、デプロイコマンドは npx wrangler deploy。追加のプレビュー配布は無効にする。
3. デプロイ後にカスタムドメインとバインディングを再確認する。公開可能な資料で拡張子付き URL の表示、拡張子なし URL の 404 と削除後の 404 を確認する。以前の配信でキャッシュが残る場合は新しい ID を使う。

## 配布ファイルを置く前の確認

```sh
curl -i https://share.oz-coden.com/
curl -I https://share.oz-coden.com/handout-check-missing.pdf
```

ルートは 404 と案内ページを返す。2 件目は該当するファイルがなければ 404 を返す。両方の応答に `Cache-Control: no-store` が付くことを確認する。ルートの応答だけでは R2 への接続は確認できない。

## テスト

Node.js 24 以降で node --test を実行する。R2 の代替実装を使い、実バケットには接続しない。
