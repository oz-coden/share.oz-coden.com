import {head, navigation} from './shared-header.mjs';

export function gamePage() {
  return `<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>Nice try. | oz-coden</title>
${head}
<style>
main{width:min(100%,44rem);margin:auto;padding:clamp(1.8rem,6vw,4rem) 1rem}
h1{font-size:clamp(2rem,6vw,3rem);letter-spacing:-.05em;line-height:1.2;margin:0}
h1 span,#level,summary{color:var(--blue)}
p{margin:.65rem 0;color:var(--sub)}
section{margin:1.6rem 0 1rem;border-block:1px solid var(--rule);padding:1.2rem 0}
h2{font-size:1.2rem;margin:.4rem 0}
#level,#block,.chip,output{font-family:ui-monospace,monospace;font-variant-numeric:tabular-nums}
#level,#block{font-size:.85rem}
#block{color:var(--sub);overflow-wrap:anywhere}
.line,.actions{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:.5rem}
button{min-height:44px;border:1px solid var(--ui-control-border);border-radius:8px;background:var(--bg);color:var(--fg);padding:.5rem .9rem}
button:enabled:hover{background:var(--quiet)}
#submit{color:var(--bg);background:var(--blue);border-color:var(--blue);font-weight:bold}
#submit:enabled:hover{filter:brightness(.93)}
#choices{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.45rem;margin:1rem 0}
.chip{display:flex;flex-direction:column;align-items:center;gap:.15rem;padding:.55rem .1rem;font-size:.8rem}
.chip small{color:var(--sub);font-size:.8rem}
.chip[aria-pressed=true]{border-color:var(--blue);box-shadow:inset 0 0 0 1px var(--blue);background:var(--quiet)}
.chip[aria-pressed=true] small{color:var(--blue);font-weight:bold}
.chip[aria-pressed=true] small:before{content:'✓ '}
.bits{display:inline-flex;gap:.1em;font-weight:bold}
.bits span{color:var(--sub)}
.bits .on{color:var(--blue)}
output{display:block;margin:.9rem 0;text-align:center;background:var(--quiet);border-radius:9px;padding:.7rem;font-size:clamp(1.2rem,5vw,1.75rem)}
output .on{color:var(--orange)!important}
#message{font-weight:600;min-height:1.6em;color:var(--fg)}
#message[data-success=true]{color:var(--green)}
summary{cursor:pointer;padding:.7rem 0}
footer{font-size:.875rem;color:var(--sub);margin-top:1.5rem}
@media(max-width:410px){#choices{grid-template-columns:repeat(2,minmax(0,1fr))}.actions button{padding-inline:.65rem}}
</style>
</head>
<body>${navigation}
<main>
<h1>Nice try<span>.</span></h1>
<p>秘密のファイルをお探しですか？　残念。代わりに、ハッシュを掘っていきませんか。</p>
<section aria-labelledby="task">
<div class="line"><strong id="level">BLOCK 01 / 03</strong><span id="block">SHA-256 · XOR</span></div>
<h2 id="task">1 を全部消せ。</h2>
<p id="rule">数字の列を重ねて、すべての桁を 0 にしよう。1 と 1 は打ち消し合い、0 は何も変えない。</p>
<div id="board" hidden>
<output id="remaining" aria-label="残りのビット"></output>
<div class="line"><span id="count"></span><span id="stats"></span></div>
<div id="choices" role="group" aria-label="候補のハッシュ"></div>
</div>
<div class="actions">
<button id="hint" hidden>ヒント</button><button id="clear" hidden>選択解除</button>
<button id="submit" disabled>採掘を始める</button>
</div>
<p id="message" role="status"></p>
<noscript>このゲームには JavaScript が必要です。</noscript>
</section>
<details><summary>計算のしくみ</summary>
<p>ブロック番号と候補番号を「ブロック番号:候補番号」の形でつなぎ、SHA-256 の先頭8ビットを取り出します。候補番号は 0 から 11 までの整数です。</p>
<p>最初の列に選んだ候補を XOR（排他的論理和）します。たとえば 1010 と 1100 を重ねると 0110。残った列と同じ候補があれば、あと1枚で全部消せます。</p>
</details>
<footer>ゲーム専用の計算です。暗号資産の採掘や計算結果の送信は行いません。<p><a href="/">資料の共有に戻る</a></p></footer>
</main>
<script type="module" src="/_share/mine.js"></script>
</body></html>\n`;
}
