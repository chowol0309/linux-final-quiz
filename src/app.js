// ───── 5장 숫자 · 기호 변환 문제 (풀 때마다 새로 만듦) ─────
const P = n => ['---','--x','-w-','-wx','r--','r-x','rw-','rwx'][n];
const permStr = v => P((v >> 6) & 7) + P((v >> 3) & 7) + P(v & 7);
const oct3 = v => v.toString(8).padStart(3, '0');
const pick = a => a[Math.floor(Math.random() * a.length)];
const DIG = [7,7,6,6,5,5,4,4,0,0,1,2,3];
function randPerm() { return (pick([7,7,6,6,5,4]) << 6) | (pick(DIG) << 3) | pick(DIG); }
function nearPerms(v, n, fmt) {
  const out = new Set(); const want = fmt(v); let guard = 0;
  while (out.size < n && guard++ < 200) {
    let w = v ^ (1 << Math.floor(Math.random() * 9));
    if (Math.random() < .4) w = v ^ (1 << Math.floor(Math.random() * 9)) ^ (1 << Math.floor(Math.random() * 9));
    if (Math.random() < .2) w = randPerm();
    const f = fmt(w); if (f !== want) out.add(f);
  }
  return [...out];
}
function applySym(v, op) {
  const m = op.match(/^([ugoa]+)([+\-=])([rwx]+)$/); let who = m[1].includes('a') ? 'ugo' : m[1];
  let bits = 0; for (const ch of m[3]) bits |= { r: 4, w: 2, x: 1 }[ch];
  for (const w of who) {
    const sh = { u: 6, g: 3, o: 0 }[w];
    if (m[2] === '+') v |= bits << sh; else if (m[2] === '-') v &= ~(bits << sh); else v = (v & ~(7 << sh)) | (bits << sh);
  }
  return v;
}
const GENS = [
  () => { const v = randPerm(); return { k: 'cmd', g: '변환', q: `${permStr(v)} 를 숫자로 쓰면?`, a: oct3(v), wrongs: nearPerms(v, 3, oct3) }; },
  () => { const v = randPerm(); return { k: 'cmd', g: '변환', q: `${oct3(v)} 을 rwx 기호로 쓰면?`, a: permStr(v), perm: true, wrongs: nearPerms(v, 3, permStr) }; },
  () => {
    const m = pick([0o022,0o002,0o027,0o077,0o007,0o026,0o037,0o033,0o023,0o072,0o066]); const dir = Math.random() < .5;
    const v = dir ? (0o777 & ~m) : (0o666 & ~m); const f = oct3;
    return { k: 'cmd', g: 'umask', q: `umask 가 ${oct3(m)} 일 때 새로 만든 ${dir ? '디렉터리' : '파일'}의 권한은? (숫자)`, a: f(v), ex: `${dir ? '디렉터리 777' : '파일 666'} 에서 ${oct3(m)} 에 켜진 권한을 끔 → ${permStr(v)}`, wrongs: [...new Set([f(dir ? 0o666 & ~m : 0o777 & ~m), f(v ^ 0o011), f(v ^ 0o022), f(v ^ 0o100)])].filter(x => x !== f(v)).slice(0, 3) };
  },
  () => {
    const v = randPerm(); const who = pick(['u','g','o','go','ug','a','uo']); const sign = pick(['+','+','-','-','=']);
    const what = pick(['r','w','x','wx','rw','rx','rwx']); const op = who + sign + what; const r = applySym(v, op);
    return { k: 'cmd', g: '변환', q: `test.txt 의 현재 권한이 ${permStr(v)} 이다. chmod ${op} test.txt 를 실행하면?`, a: permStr(r), perm: true, wrongs: nearPerms(r, 3, permStr) };
  },
  () => {
    const v = randPerm();
    return { k: 'cmd', g: '변환', q: `a.txt 의 권한을 ${permStr(v)} 로 바꾸는 명령 (숫자 모드)`, a: `chmod ${oct3(v)} a.txt`, wrongs: nearPerms(v, 3, x => `chmod ${oct3(x)} a.txt`) };
  },
];
let genSeq = 0;
function makeGen() { const it = pick(GENS)(); it.c = 5; it.id = 'g' + Date.now().toString(36) + (genSeq++); it.alt = []; it.ex = it.ex || ''; it.ctx = ''; it.gen = true; return it; }

// ───── 채점 ─────
function norm(s) {
  return String(s).replace(/[–—−]/g, '-').replace(/["'“”‘’`]/g, '').replace(/^\s*[$#]\s+/, '')
    .replace(/\s*([|>])\s*/g, '$1').replace(/\s+/g, ' ').trim().replace(/;$/, '').trim();
}
function canon(cmd, it) {
  let n = norm(cmd);
  if (it.key) return n.toLowerCase().replace(/^\^/, 'ctrl+').replace(/^:/, '').replace(/[\s\-+]+/g, '+');
  if (it.perm) return n.replace(/^-(?=.{9}$)/, '');
  if (/[|>$&()]/.test(n)) return n;
  const t = n.split(' '); if (t.length <= 2) return n;
  const head = t[0], tail = t[t.length - 1], mid = t.slice(1, -1), parts = [];
  for (let i = 0; i < mid.length; i++) {
    if (mid[i].startsWith('-') && i + 1 < mid.length && !mid[i + 1].startsWith('-')) { parts.push(mid[i] + ' ' + mid[i + 1]); i++; }
    else parts.push(mid[i]);
  }
  return head + '|' + parts.sort().join(',') + '|' + tail;
}
function splitCmds(s) { return String(s).split(/\n|;|&&/).map(x => x.trim()).filter(Boolean); }
function sameSet(a, b) { if (a.length !== b.length) return false; const x = [...a].sort(), y = [...b].sort(); return x.every((v, i) => v === y[i]); }
function gradeTyped(input, it) {
  const mine = splitCmds(input).map(c => canon(c, it));
  if (!mine.length) return false;
  const answers = [it.a, ...it.alt].map(a => (Array.isArray(a) ? a : [a]).map(c => canon(c, it)));
  return answers.some(a => sameSet(a, mine));
}
const shown = a => Array.isArray(a) ? a.join('\n') : a;

// ───── 저장 ─────
const KEY = 'linux-final-56-10-v1';
let ST = load();
function load() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.s) return Object.assign({ wrong: [], star: [], gen: {}, pref: {} }, s); } catch (e) {} return { s: {}, wrong: [], star: [], gen: {}, pref: {} }; }
function save() { try { localStorage.setItem(KEY, JSON.stringify(ST)); } catch (e) {} }
function record(it, ok) {
  const r = ST.s[it.id] || (ST.s[it.id] = { n: 0, ok: 0, st: 0 });
  r.n++; if (ok) { r.ok++; r.st++; } else r.st = 0;
  const w = ST.wrong.indexOf(it.id);
  if (!ok && w < 0) { ST.wrong.push(it.id); if (it.gen) ST.gen[it.id] = strip(it); }
  if (ok && w >= 0 && r.st >= 2) { ST.wrong.splice(w, 1); if (it.gen) delete ST.gen[it.id]; }
  save();
}
function strip(it) { const { id, c, g, k, q, a, ex, ctx, alt, key, perm, wrongs, gen } = it; return { id, c, g, k, q, a, ex, ctx, alt, key, perm, wrongs, gen }; }

// ───── 문제 목록 ─────
Q.forEach((it, i) => { it.id = it.c + '-' + i; });
const BY = Object.fromEntries(Q.map(it => [it.id, it]));
const find = id => BY[id] || ST.gen[id];

const pref = Object.assign({ ch: 'all', kind: 'all', mode: 'type', set: 'all', shuffle: true }, ST.pref);
function pool() {
  let p;
  if (pref.set === 'wrong') p = ST.wrong.map(find).filter(Boolean);
  else if (pref.set === 'star') p = ST.star.map(find).filter(Boolean);
  else p = Q.slice();
  if (pref.ch !== 'all') p = p.filter(it => String(it.c) === pref.ch);
  if (pref.kind !== 'all') p = p.filter(it => it.k === pref.kind);
  return p;
}
function genCount() {
  if (pref.set !== 'all' || pref.kind === 'say') return 0;
  if (pref.ch === '5') return 12; if (pref.ch === 'all') return 8; return 0;
}
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

let S = null; // 세션
function newRound() {
  const base = pool().map(it => it.id); const n = genCount();
  const list = base.concat(Array(n).fill('GEN'));
  return pref.shuffle ? shuffle(list) : list;
}
function start() {
  ST.pref = pref; save();
  const list = newRound();
  S = { list, i: 0, round: 1, done: 0, right: 0, cur: null, phase: 'ask', typed: '', choice: null, ok: null };
  if (!list.length) { S.cur = null; render(); return; }
  loadCur(); render();
}
function loadCur() {
  const id = S.list[S.i];
  S.cur = id === 'GEN' ? makeGen() : find(id);
  S.phase = 'ask'; S.typed = ''; S.ok = null; S.choice = null;
  S.opts = pref.mode === 'choice' ? choicesFor(S.cur) : null;
}
function next() {
  S.i++;
  if (S.i >= S.list.length) {
    if (pref.set === 'wrong') { const l = newRound(); if (!l.length) { S.cur = null; render(); return; } S.list = l; }
    else S.list = newRound();
    S.i = 0; S.round++;
  }
  loadCur(); render();
}
function choicesFor(it) {
  let wrong = [];
  if (it.wrongs) wrong = it.wrongs.slice(0, 3);
  else {
    const right = shown(it.a);
    const same = Q.filter(x => x !== it && x.k === it.k && x.g === it.g && shown(x.a) !== right);
    const near = Q.filter(x => x !== it && x.k === it.k && x.c === it.c && x.g !== it.g && shown(x.a) !== right);
    const seen = new Set([right]);
    for (const x of shuffle(same).concat(shuffle(near))) { const s = shown(x.a); if (!seen.has(s)) { seen.add(s); wrong.push(s); } if (wrong.length >= 3) break; }
  }
  const opts = shuffle([{ t: shown(it.a), ok: true }, ...wrong.map(t => ({ t, ok: false }))]);
  return opts;
}

// ───── 화면 ─────
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const CH_NAME = { 5: '5장 권한', 6: '6장 프로세스', 10: '10장 사용자' };

function seg(id, key, items) {
  return `<div class="seg" id="${id}">` + items.map(([v, label, sub]) => `<button type="button" data-k="${key}" data-v="${v}" class="${pref[key] === v ? 'on' : ''}">${label}${sub !== undefined ? `<small>${sub}</small>` : ''}</button>`).join('') + '</div>';
}
function renderSide() {
  const cnt = ch => Q.filter(x => ch === 'all' || String(x.c) === ch).length;
  $('#side').innerHTML =
    `<div class="label">범위</div>` + seg('chSeg', 'ch', [['all', '전체', cnt('all')], ['5', '5장', cnt('5')], ['6', '6장', cnt('6')], ['10', '10장', cnt('10')]]) +
    `<div class="label">문제</div>` + seg('setSeg', 'set', [['all', '전부'], ['wrong', '오답', ST.wrong.length], ['star', '찜', ST.star.length]]) +
    `<div class="label">종류</div>` + seg('kindSeg', 'kind', [['all', '전부'], ['cmd', '명령어 · 숫자'], ['say', '설명']]) +
    `<div class="label">푸는 방식</div>` + seg('modeSeg', 'mode', [['type', '직접 쓰기'], ['card', '카드'], ['choice', '4지선다']]) +
    `<label class="chk"><input type="checkbox" id="shuf" ${pref.shuffle ? 'checked' : ''}> 순서 섞기</label>` +
    `<div class="stats"><div><b>${Object.values(ST.s).reduce((a, r) => a + r.n, 0)}</b><span>누적 풀이</span></div><div><b>${acc()}</b><span>정답률</span></div><div><b>${ST.wrong.length}</b><span>복습할 오답</span></div></div>` +
    `<button type="button" class="link" id="reset">기록 초기화</button>`;
  $('#side').querySelectorAll('.seg button').forEach(b => b.onclick = () => { pref[b.dataset.k] = b.dataset.v; renderSide(); start(); });
  $('#shuf').onchange = e => { pref.shuffle = e.target.checked; start(); };
  $('#reset').onclick = () => { if (confirm('누적 기록 · 오답 · 찜을 모두 지울까?')) { ST = { s: {}, wrong: [], star: [], gen: {}, pref }; save(); renderSide(); start(); } };
}
function acc() { let n = 0, ok = 0; for (const r of Object.values(ST.s)) { n += r.n; ok += r.ok; } return n ? Math.round(ok / n * 100) + '%' : '—'; }

function render() {
  renderSide();
  const box = $('#quiz');
  if (!S || !S.cur) {
    box.innerHTML = `<div class="empty"><h2>${pref.set === 'wrong' ? '복습할 오답이 없어' : pref.set === 'star' ? '찜한 문제가 없어' : '문제가 없어'}</h2><p>범위나 문제 설정을 바꿔 봐.</p></div>`;
    return;
  }
  const it = S.cur; const typeable = it.k === 'cmd';
  const mode = pref.mode === 'type' && !typeable ? 'card' : pref.mode;
  const starred = ST.star.includes(it.id);
  const total = S.list.length;
  let h = `<div class="meta"><span class="pill">${CH_NAME[it.c]}</span><span class="pill soft">${esc(it.g)}</span>${it.k === 'say' ? '<span class="pill say">설명</span>' : ''}${it.gen ? '<span class="pill gen">새 숫자</span>' : ''}<span class="grow"></span><span class="count">${S.round > 1 ? S.round + '바퀴 · ' : ''}${S.i + 1} / ${total}</span></div>`;
  h += `<div class="bar"><i style="width:${(S.i / total * 100).toFixed(1)}%"></i></div>`;
  h += `<h2 class="q">${esc(it.q).replace(/\n/g, '<br>')}</h2>`;
  if (it.ctx) h += `<pre class="ctx">${esc(it.ctx)}</pre>`;

  if (mode === 'type') {
    const multi = Array.isArray(it.a) || it.alt.some(Array.isArray);
    if (S.phase === 'ask') {
      h += multi ? `<textarea id="inp" rows="3" placeholder="한 줄에 명령 하나씩" autocapitalize="off" autocorrect="off" spellcheck="false"></textarea>`
                 : `<input id="inp" type="text" placeholder="여기에 쓰고 Enter" autocapitalize="off" autocorrect="off" spellcheck="false" autocomplete="off">`;
      h += `<div class="row"><button class="ghost" id="giveup" type="button">모르겠어</button><button class="primary" id="submit" type="button">채점</button></div>`;
    } else {
      h += `<pre class="mine ${S.ok ? 'ok' : 'no'}">${esc(S.typed || '(안 씀)')}</pre>`;
      h += fb(it, S.ok);
      if (!S.ok && S.typed) h += `<button class="tiny" id="override" type="button">맞게 쓴 거야 (정답으로 바꾸기)</button>`;
    }
  } else if (mode === 'card') {
    if (S.phase === 'ask') h += `<div class="row"><span class="grow hint">머릿속으로 답하고 넘겨 봐</span><button class="primary" id="reveal" type="button">답 보기</button></div>`;
    else if (S.ok === null) h += `<div class="answer ${it.k}">${esc(shown(it.a))}</div>${it.ex ? `<p class="ex">${esc(it.ex)}</p>` : ''}<div class="row"><button class="bad" id="markNo" type="button">✗ 몰랐어</button><button class="good" id="markOk" type="button">✓ 알았어</button></div>`;
    else h += fb(it, S.ok);
  } else {
    h += `<div class="opts ${it.k}">` + S.opts.map((o, i) => {
      let cls = '';
      if (S.phase === 'done') { if (o.ok) cls = 'right'; else if (S.choice === i) cls = 'wrongpick'; }
      return `<button type="button" class="opt ${cls}" data-i="${i}" ${S.phase === 'done' ? 'disabled' : ''}><span class="n">${i + 1}</span><span class="t">${esc(o.t)}</span></button>`;
    }).join('') + `</div>`;
    if (S.phase === 'done') h += fb(it, S.ok, true);
  }

  h += `<div class="foot"><button class="star ${starred ? 'on' : ''}" id="star" type="button">${starred ? '★ 찜함' : '☆ 찜'}</button><span class="grow"></span>${S.phase === 'done' ? '<button class="primary" id="next" type="button">다음 →</button>' : '<button class="ghost" id="skip" type="button">건너뛰기</button>'}</div>`;
  box.innerHTML = h;

  const inp = $('#inp');
  if (inp) {
    inp.focus();
    inp.onkeydown = e => { if (e.key === 'Enter' && !(inp.tagName === 'TEXTAREA' && (e.shiftKey || !e.ctrlKey))) { e.preventDefault(); submit(); } };
    if (inp.tagName === 'TEXTAREA') inp.onkeydown = e => { if (e.key === 'Enter' && e.ctrlKey) { e.preventDefault(); submit(); } };
  }
  const on = (id, f) => { const el = $('#' + id); if (el) el.onclick = f; };
  on('submit', submit);
  on('giveup', () => { S.typed = ''; finish(false); });
  on('override', () => { const r = ST.s[it.id]; if (r) { r.ok++; r.st = Math.max(1, r.st + 1); } const w = ST.wrong.indexOf(it.id); if (w >= 0 && (!r || r.st >= 2)) ST.wrong.splice(w, 1); save(); S.ok = true; render(); });
  on('reveal', () => { S.phase = 'show'; render(); });
  on('markOk', () => finish(true));
  on('markNo', () => finish(false));
  on('next', next);
  on('skip', next);
  on('star', () => { const k = ST.star.indexOf(it.id); if (k >= 0) ST.star.splice(k, 1); else { ST.star.push(it.id); if (it.gen) ST.gen[it.id] = strip(it); } save(); render(); });
  box.querySelectorAll('.opt').forEach(b => b.onclick = () => { S.choice = +b.dataset.i; finish(S.opts[S.choice].ok); });
  const nb = $('#next'); if (nb && !inp) nb.focus();
}
function fb(it, ok, isChoice) {
  return `<div class="fb ${ok ? 'ok' : 'no'}"><strong>${ok ? '정답' : '틀림'}</strong>${!isChoice || !ok ? `<pre class="ans ${it.k}">${esc(shown(it.a))}</pre>` : ''}${it.alt.length ? `<p class="alt">이것도 정답: ${esc(it.alt.map(shown).join('  /  '))}</p>` : ''}${it.ex ? `<p>${esc(it.ex)}</p>` : ''}</div>`;
}
function submit() { const v = $('#inp').value; S.typed = v; finish(gradeTyped(v, S.cur)); }
function finish(ok) { S.ok = ok; S.phase = 'done'; record(S.cur, ok); render(); }

document.addEventListener('keydown', e => {
  if (!S || !S.cur) return;
  const tag = (e.target.tagName || '').toLowerCase(); if (tag === 'input' || tag === 'textarea') return;
  if (S.phase === 'done' && (e.key === 'Enter' || e.key === 'ArrowRight')) { e.preventDefault(); next(); return; }
  if (S.phase === 'ask' && $('#reveal') && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); S.phase = 'show'; render(); return; }
  if (S.phase === 'show' && S.ok === null) { if (e.key === 'o' || e.key === '1') finish(true); if (e.key === 'x' || e.key === '2') finish(false); return; }
  if (S.phase === 'ask' && S.opts && /^[1-4]$/.test(e.key)) { const i = +e.key - 1; if (S.opts[i]) { S.choice = i; finish(S.opts[i].ok); } }
});

$('#total').textContent = Q.length;
start();
