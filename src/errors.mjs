const messages = {
  404: ["資料が見つかりません", "配布されたURLの末尾に .pdf や .html などの拡張子があるか確認してください。配布が終了した資料は開けません。"],
  405: ["この操作には対応していません", "資料の閲覧には GET または HEAD を使ってください。"],
  503: ["資料を読み込めません", "時間をおいて、もう一度お試しください。"]
};

export function errorPage(status) {
  const [title, description] = messages[status];
  return `<!doctype html><html lang="ja"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} | oz-coden</title>
<style>
:root{color-scheme:light dark;--bg:#fcfcfc;--fg:#191c21;--sub:#515963;--blue:#235fbd;--rule:#dedfe2}
@media(prefers-color-scheme:dark){:root{--bg:#141618;--fg:#eff1f3;--sub:#b2bac4;--blue:#8fbaff;--rule:#34383d}}
body{margin:auto;padding:0 1.5rem;max-width:54rem;background:var(--bg);color:var(--fg);font:1rem/1.8 system-ui,sans-serif}
header{padding:1rem 0;border-bottom:1px solid var(--rule)}
header a{display:inline-flex;gap:.55rem;align-items:center;font-size:1.25rem;font-weight:700;text-decoration:none;color:var(--fg)}
main{padding:clamp(3rem,10vw,7rem) 0}h1{font-size:clamp(1.65rem,5vw,2.6rem);margin:.35em 0;line-height:1.4}
p{max-width:36em;color:var(--sub)}a,span{color:var(--blue)}main a{display:inline-block;padding:.65rem 0;margin-right:1.5rem}
</style></head><body><header><a href="https://oz-coden.com/"><svg aria-hidden="true" width="28" height="28" viewBox="0 0 28 28" fill="none" stroke-width="3"><circle cx="10" cy="14" r="8" stroke="currentColor"/><path d="M15 6h11L14 22h12" stroke="var(--blue)"/></svg>oz-coden</a></header>
<main><span>Share / ${status}</span><h1>${title}<span>.</span></h1><p>${description}</p>
<a href="https://oz-coden.com/">トップへ戻る</a>${status===404?'<a href="https://tools.oz-coden.com/errors/404/">迷路で遊ぶ</a>':''}</main></body></html>`;
}
