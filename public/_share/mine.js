// A fixed amount of local work per board. No background hashing or network input.
const sizes = [2, 3, 5];
const byId = id => document.getElementById(id);
const submit = byId('submit'), choices = byId('choices'), hint = byId('hint'), clear = byId('clear');
const intro = document.querySelector('main > p'), invitation = intro.textContent;
const digits = n => String(n).padStart(2, '0');
const binary = n => n.toString(2).padStart(8, '0');
const random = n => crypto.getRandomValues(new Uint32Array(1))[0] % n;
const selected = new Set();
let level = 0, misses = 0, hints = 0, revealed, values, answer, target, phase = 'start';

function message(text, success = false) {
  byId('message').dataset.success = String(success);
  byId('message').textContent = text;
}
function bits(value) {
  const row = document.createElement('span');
  row.className = 'bits';
  for (const bit of binary(value)) {
    const span = document.createElement('span');
    span.textContent = bit;
    if (bit === '1') span.className = 'on';
    row.append(span);
  }
  return row;
}
function residual() {
  let value = target;
  for (const index of selected) value ^= values[index];
  return value;
}
function update() {
  byId('remaining').replaceChildren(bits(residual()));
  byId('count').textContent = '選択 ' + selected.size + ' / ' + sizes[level];
  byId('stats').textContent = 'ミス ' + misses + ' · ヒント ' + hints;
  for (const [i, button] of Array.from(choices.children).entries()) {
    button.setAttribute('aria-pressed', String(selected.has(i)));
  }
  submit.disabled = selected.size !== sizes[level];
  clear.disabled = !selected.size;
  hint.disabled = revealed === sizes[level] - 1;
}
function toggle(i) {
  if (phase !== 'playing') return;
  if (selected.has(i)) selected.delete(i);
  else if (selected.size < sizes[level]) selected.add(i);
  else return message('選んだ候補をもう一度押すと外せます。');
  message('');
  update();
}

async function begin() {
  phase = 'loading';
  submit.disabled = true;
  const block = crypto.getRandomValues(new Uint32Array(1))[0].toString(16).padStart(8, '0');
  const encoder = new TextEncoder();
  values = await Promise.all(Array.from({length:12}, async (_, i) => {
    const data = encoder.encode(block + ':' + i);
    return new Uint8Array(await crypto.subtle.digest('SHA-256', data))[0];
  }));
  // Construct a solvable challenge. Swap one card if the starting bits are all zero.
  const pool = values.map((_, i) => i);
  answer = Array.from({length:sizes[level]}, () => pool.splice(random(pool.length), 1)[0]);
  target = answer.reduce((value, i) => value ^ values[i], 0);
  if (!target) {
    const alternate = pool.find(i => values[i] !== values[answer[0]]);
    if (alternate === undefined) throw new Error('Degenerate board');
    target = values[answer[0]] ^ values[alternate];
    answer[0] = alternate;
  }
  selected.clear();
  revealed = 0;
  if (level === 0) intro.textContent = invitation;
  byId('level').textContent = 'BLOCK ' + digits(level + 1) + ' / 03';
  byId('block').textContent = block;
  byId('task').textContent = sizes[level] + '枚で 00000000 を作れ。';
  byId('rule').textContent = '下の候補を押すと、1 の位置だけ反転します。指定枚数で全部 0 にして「検証」を押そう。';
  choices.replaceChildren(...values.map((value, i) => {
    const button = document.createElement('button');
    button.className = 'chip';
    button.setAttribute('aria-label', '候補 ' + i + '、' + binary(value).split('').join(' '));
    const label = document.createElement('small');
    label.textContent = '#' + digits(i);
    button.append(label, bits(value));
    button.onclick = () => toggle(i);
    return button;
  }));
  byId('board').hidden = hint.hidden = clear.hidden = false;
  submit.textContent = '検証';
  phase = 'playing';
  message('');
  update();
  choices.firstElementChild.focus({preventScroll:true});
}

clear.onclick = () => {
  selected.clear();
  message('');
  update();
};
hint.onclick = () => {
  const ids = answer.slice(0, ++revealed).map(i => '#' + digits(i));
  hints++;
  message('正解の一例に含まれる候補は ' + ids.join('、') + '。');
  update();
};
submit.onclick = async () => {
  if (phase === 'loading') return;
  if (phase === 'playing') {
    if (selected.size !== sizes[level]) return;
    if (residual() !== 0) {
      misses++;
      message('却下。まだ 1 が残っています。報酬はもちろんゼロ。');
      update();
      return;
    }
    for (const button of choices.children) button.disabled = true;
    hint.hidden = clear.hidden = true;
    const last = level === sizes.length - 1;
    phase = last ? 'cleared' : 'next';
    byId('task').textContent = last ? '残念、見れませーん！' : 'ブロック承認！';
    if (last) intro.textContent = '「見れる」とは言ってません。';
    byId('rule').textContent = last ? '全3ブロック、クリア！　せっかくなので、環境変数をひとつだけどうぞ。' : 'さすがです。では、もう少し働いてください。';
    message(last ? 'SECRET_KEY=""' : 'クリア！ 次は ' + sizes[level+1] + ' 枚です。', true);
    submit.textContent = last ? 'もう一度遊ぶ' : '次のブロックへ';
    return;
  }
  if (phase === 'next') level++;
  else if (phase !== 'retry') level = misses = hints = 0;
  try {
    await begin();
  } catch {
    phase = 'retry';
    submit.disabled = false;
    submit.textContent = '再試行';
    message('盤面を作れませんでした。HTTPS 対応のブラウザで再試行してください。');
  }
};
// A held Enter key must not skip the result screen.
submit.onkeydown = event => {
  if (event.repeat && event.key === 'Enter') event.preventDefault();
};
submit.disabled = false;
