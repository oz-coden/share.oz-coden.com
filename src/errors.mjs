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
</head><body>${navigation}
<main ${mainTarget} class="ui-main ui-directory">
<div class="ui-heading"><p class="ui-eyebrow">${label}</p>
<h1>${title}<span>.</span></h1><p class="ui-description">${description}</p></div>
<div class="ui-actions"><a class="ui-button" href="https://oz-coden.com/">トップへ戻る</a>${maze?'<a class="ui-button ui-button-quiet" href="https://play.oz-coden.com/errors/404/">迷路で遊ぶ</a>':''}</div>
</main>${foot}</body></html>`;
}
