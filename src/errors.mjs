import {head, navigation, foot, mainTarget} from './shared-header.mjs';
const messages = {
  404: ["資料が見つかりません", "ファイル名と拡張子を含めて、配布されたURLを確認してください。配布が終了した資料は開けません。"],
  405: ["この操作には対応していません", "資料の閲覧には GET または HEAD を使ってください。"],
  503: ["資料を読み込めません", "時間をおいて、もう一度お試しください。"]
};

export function errorPage(status) {
  const [title, description] = messages[status];
  return page('Share / ' + status, title, description, status === 404);
}

export function homePage() {
  return page('Share', '資料の共有', '資料を開くには、受け取ったリンクにアクセスしてください。このページには資料の一覧を掲載していません。', false);
}

function page(label, title, description, maze) {
  return `<!doctype html><html lang="ja"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<title>${title} | oz-coden</title>
${head}
<style>
main{width:min(100%,54rem);margin:auto;padding:clamp(3rem,10vw,7rem) 1.25rem}
h1{font-size:var(--ui-title);margin:.35em 0;line-height:1.4}
main p{max-width:36em;color:var(--sub)}main span{color:var(--blue)}main a{display:inline-block;min-height:var(--ui-control-height);padding:.65rem 0;margin-right:1.5rem}
</style></head><body>${navigation}
<main ${mainTarget}><span>${label}</span><h1>${title}<span>.</span></h1><p>${description}</p>
<a href="https://oz-coden.com/">トップへ戻る</a>${maze?'<a href="https://play.oz-coden.com/errors/404/">迷路で遊ぶ</a>':''}</main>${foot}</body></html>`;
}
