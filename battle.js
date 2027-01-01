// 격투게임 테마의 대전 모드: 고른 두 사람이 자기 캐릭터 도트로 싸우고, 환산이 높은 쪽이 이긴다.
import { esc, num, sum, people, lineScore, addLines, byGear, byLuck, totalText, percentText, gearPart } from './score.js';

const STYLE = `
:host { display: block; color: #fff; font: 16px/1.4 Galmuri11, monospace; word-break: keep-all; -webkit-font-smoothing: none; }
* { box-sizing: border-box; margin: 0; } ul { list-style: none; padding: 0; } button { font: inherit; color: inherit; background: none; border: 0; cursor: pointer; } h3 { font: inherit; } :focus-visible { outline: 3px solid #4df; outline-offset: 2px; }
.n { font-family: "Press Start 2P", monospace; } .ol { text-shadow: 3px 0 #000, -3px 0 #000, 0 3px #000, 0 -3px #000, 3px 3px #000, -3px 3px #000, 3px -3px #000, -3px -3px #000, 0 6px #000; }
.av { position: relative; display: block; width: 66px; height: 66px; } .av img { position: absolute; width: 250%; left: -75%; top: -75%; image-rendering: pixelated; }
@keyframes slam { from { transform: scale(4); opacity: 0; } } @keyframes inl { from { transform: translateX(-110%); } } @keyframes up { to { transform: translate(-50%, -70px); opacity: 0; } }
.ring { position: relative; height: min(64vh, 560px); min-height: 420px; overflow: hidden; cursor: pointer; } .ring.shake { animation: shk .22s steps(4); } @keyframes shk { 25% { transform: translate(-9px, 5px); } 50% { transform: translate(8px, -4px); } 75% { transform: translate(-4px, 3px); } }
.arena { position: absolute; inset: 0; width: 100%; height: 100%; image-rendering: pixelated; }
.hud { position: absolute; inset: 16px 20px auto; z-index: 3; display: grid; grid-template-columns: 1fr 84px 1fr; gap: 10px; align-items: start; } .hp { height: 30px; padding: 4px; background: #000; border: 3px solid #fff; } .hp i { display: block; height: 100%; width: 100%; background: linear-gradient(#ffef7a 50%, #ffb52e 50%); transition: width .25s steps(6); } .hp.low i { background: linear-gradient(#ff7a5c 50%, #e0312a 50%); } .hud > :first-child .hp { direction: rtl; }
.who { display: flex; width: 100%; justify-content: space-between; margin-top: 8px; font-size: 20px; } .hud > :last-child .who { flex-direction: row-reverse; } .who b { font-size: 14px; line-height: 28px; } .who em { font: 11px "Press Start 2P"; color: #4df; } .hud > :last-child .who em { color: #ff6b8b; } .who[aria-pressed=true] span { text-decoration: underline 3px #ffd23e; text-underline-offset: 5px; }
.time { height: 68px; display: grid; place-items: center; background: #000; border: 3px solid #ffd23e; color: #ffd23e; font-size: 24px; }
.msg { position: absolute; inset: 0; z-index: 4; display: grid; place-items: center; pointer-events: none; font: clamp(34px, 9vw, 104px) "Press Start 2P"; color: #ffd23e; } .msg span { animation: slam .25s steps(4); } .msg small { display: block; width: 220px; height: 22px; padding: 4px; background: #000; border: 3px solid #fff; } .msg small i { display: block; height: 100%; background: #ffd23e; }
.pop { position: absolute; z-index: 3; transform: translateX(-50%); text-align: center; font-size: 15px; white-space: nowrap; pointer-events: none; animation: up .8s steps(9) forwards; } .pop b { display: block; font: clamp(20px, 3vw, 34px) "Press Start 2P"; color: #ffe600; }
.end { position: absolute; inset: 0; z-index: 5; pointer-events: none; } .end .ko { position: absolute; left: 4%; top: 20%; font-size: clamp(44px, 10vw, 140px); line-height: 1; color: #ffe600; animation: slam .35s steps(5); } .end .name { position: absolute; left: 0; bottom: 22px; padding: 12px 46px 12px 4%; background: #000; font-size: clamp(28px, 4.4vw, 56px); line-height: 1.1; animation: inl .3s .15s steps(6) backwards; clip-path: polygon(0 0, calc(100% - 24px) 0, calc(100% - 24px) 33%, calc(100% - 12px) 33%, calc(100% - 12px) 66%, 100% 66%, 100% 100%, 0 100%); } .end .name small { display: block; font-size: 15px; color: #ffd23e; }
.cmp { max-width: 1060px; margin: 16px auto; padding: 0 16px; display: grid; gap: 10px; } .row { display: grid; grid-template-columns: 1fr 130px 1fr; gap: 10px; background: #14141f; padding: 12px 14px; } .row h3 { align-self: center; text-align: center; color: #ffd23e; } .row h3 b { display: block; font: 11px "Press Start 2P"; color: #fff; margin-top: 6px; } .row ul:first-child { text-align: right; } .row li { color: #aab; font-size: 14px; } .row ul b { display: block; font: 15px/1.8 "Press Start 2P"; color: #667; } .row .win b { color: #7dff6a; } .mini { padding: 4px 16px 30px; } .mini .p1 { border-color: #4df; } .mini .p2 { border-color: #ff6b8b; }
.mini { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; } .mini button { position: relative; width: 74px; height: 78px; overflow: hidden; background: #1b1b2c; border: 4px solid #3a3a58; --s: 66px; } .mini small { position: absolute; inset: auto 0 0; background: #000c; font-size: 11px; line-height: 15px; white-space: nowrap; } .mini button:hover { border-color: #fff; }
.again { display: block; height: 42px; margin: 16px auto 0; padding: 0 18px; background: #ffd23e; color: #000; }
@media (max-width: 760px) {
  .ring { height: 400px; min-height: 0; } .hud { inset: 12px 8px auto; grid-template-columns: 1fr 54px 1fr; gap: 6px; } .time { height: 50px; font-size: 15px; } .hp { height: 24px; } .who { font-size: 15px; } .who b { font-size: 9px; line-height: 21px; } .who em { display: none; } .pop { font-size: 12px; } .row { grid-template-columns: 1fr 74px 1fr; gap: 6px; padding: 10px 8px; } .row h3 { font-size: 13px; } .row h3 b { font-size: 8px; } .row li { font-size: 12px; } .row ul b { font-size: 12px; }
}
@media (prefers-reduced-motion: reduce) { * { animation: none !important; } }
`;

const short = (l) => l.replace(/^캐릭터 기준 | \(최대 \d+레벨\)$|^공격 시 (?=\d)/g, '').replace('몬스터 방어율 무시', '방무').replace('보스 몬스터 데미지', '보공');
// 무기 기준일 때의 묶음: [이름, [문구, 점수]들]
const weaponGroups = (p) => { const w = p.weapon, f = (l) => [short(l), lineScore(p, l)]; return [['잠재', w.pot.map(f)], ['에디셔널', w.addPot.map(f)], ['추옵', addLines(p, w)]]; };
// 전체 장비 기준일 때의 묶음: 부위별로 환산을 얼마나 올려 주는지
const SLOTS = { 무기류: [['무기', /^무기$/], ['보조무기', /^보조무기$/], ['엠블렘', /^엠블렘$/]], 방어구: [['모자·상의·하의', /^(모자|상의|하의)$/], ['장갑·신발', /^(장갑|신발)$/], ['망토·어깨', /^(망토|어깨장식)$/]], 장신구: [['반지', /^반지/], ['펜던트', /^펜던트/]] };
const gearGroups = (p) => Object.entries(SLOTS).map(([name, parts]) => [name, parts.map(([n, re]) => [n, Math.max(0, gearPart(p, p.bestPreset, (i) => re.test(i.slot)))])]);

// 배경은 320x180으로 직접 찍어 확대한다. 색 사이는 4x4 바둑 무늬로 섞는다.
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const W = 320, H = 180;
const mix = (x, y, t, colors) => { const v = Math.max(0, Math.min(colors.length - 1.001, t * (colors.length - 1))), i = Math.floor(v); return colors[i + (v - i > (BAYER[(y % 4) * 4 + x % 4] + .5) / 16)]; };
const rnd = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function pixels(draw) {
  const canvas = document.createElement('canvas'), g = canvas.getContext('2d');
  canvas.width = W; canvas.height = H;
  draw((c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x | 0, y | 0, w | 0 || 1, h | 0 || 1); });
  return canvas;
}
const dojo = pixels((box) => {
  for (let y = 0; y < 120; y++) for (let x = 0; x < W; x++) box(mix(x, y, y / 120, ['#2a1a5e', '#7a2a7a', '#e0506a', '#ff9a5a', '#ffe08a']), x, y, 1, 1);
  for (let y = -22; y <= 22; y++) { const w = Math.sqrt(484 - y * y); if (y < 6 || y % 4) box('#fff3b0', 160 - w, 78 + y, w * 2, 1); }
  for (let x = 0; x < W; x++) { box('#8a3a6e', x, 96 - 14 * Math.sin(x / 23) - 9 * Math.sin(x / 9 + 2), 1, 60); box('#4a2258', x, 110 - 8 * Math.sin(x / 15 + 1) - 5 * Math.sin(x / 5), 1, 50); }
  for (const [x, s] of [[34, 1], [274, 1.2]]) for (let f = 0; f < 4; f++) { const y = 62 + f * 15, w = (20 + f * 7) * s; for (let k = 0; k < 5; k++) box('#1e1030', x - w + k * 2, y - k, (w - k * 2) * 2, 1); box('#1e1030', x - w * .6, y, w * 1.2, 13); box('#ffcf5a', x - w * .3, y + 4, 4, 5); box('#ffcf5a', x + w * .3 - 4, y + 4, 4, 5); }
  for (let y = 124; y < H; y++) for (let x = 0; x < W; x++) { const u = (x - 160) / (y - 96); box(Math.abs(u * 3 % 1) < .07 || (y - 124) % 14 === 0 ? '#5a2c22' : mix(x, y, (y - 124) / 56, ['#a85c38', '#7d4029']), x, y, 1, 1); }
  box('#3a1a1c', 0, 121, W, 4);
});
const burst = pixels((box) => {
  const set = ['#ff2447', '#ff8a00', '#ffe600'], r = rnd(7);
  const rays = Array.from({ length: 64 }, () => r());
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const dx = x - 110, dy = y - 88, d = Math.hypot(dx, dy) / 210, a = (Math.atan2(dy, dx) / Math.PI + 1) * 32 | 0; box(rays[a] > .55 && d > rays[a] * .35 ? set[0] : mix(x, y, 1 - d * 1.15, [set[0], set[1], set[2]]), x, y, 1, 1); }
});

// 넥슨이 주는 캐릭터 이미지 주소에 action(동작.프레임)과 emotion(표정)을 붙이면 그 자세로 그려 준다.
// 주의: fetch()로 부르면 빈 그림(256px)이 오고 한동안 그대로 남는다. 반드시 <img>로 부른다.
const ATTACKS = [['A15', 3], ['A22', 3], ['A24', 2], ['A18', 3], ['A29', 4]]; // 휘두르기 둘, 찌르기, 내려치기, 뛰어 찌르기(마무리)
const frames = (a, n) => Array.from({ length: n }, (_, i) => `${a}.${i}`);
const POSE = { idle: [...frames('A00', 3), 'A00.1'], walk: frames('A03', 4), hit: ['A11.0&emotion=E19'], down: ['A04.0&emotion=E12'], win: ['A06.0&emotion=E02'] };
const ALL = [...new Set([...Object.values(POSE).flat(), ...ATTACKS.flatMap((a) => frames(...a))])];
const sprites = new Map(); // 사람마다 한 번만 받는다
function load(p, step) {
  if (!sprites.has(p)) sprites.set(p, ALL.map((key) => { const img = new Image(); img.src = `${p.image}&action=${key}`; return { key, img, done: img.decode().catch(() => {}) }; }));
  return Promise.all(sprites.get(p).map((s) => s.done.then(step)));
}
// 못 받은 자세는 기본 그림으로 대신한다
const sprite = (p, key) => { const list = sprites.get(p), ok = (s) => s?.img.naturalWidth === 300; return [list.find((s) => s.key === key), ...list].find(ok)?.img; };

function battle(ring, pair, G) {
  const canvas = ring.querySelector('.arena'), g = canvas.getContext('2d'), msg = ring.querySelector('.msg'), bars = ring.querySelectorAll('.hp');
  const totals = pair.map((p) => Math.round(p.total)), draw = totals[0] === totals[1], w = totals[0] >= totals[1] ? 0 : 1;
  const TALL = 200, FLOOR = 180, GAP = 58; // 그림은 세로 200칸짜리 도트 화면이고, 발 높이는 그림의 200번째 줄이다
  const f = pair.map((p, i) => ({ p, x: 0, dir: i ? -1 : 1, pose: 'idle', key: '', hp: 1, white: 0 }));
  const S = { alive: true, fast: false, end: false, sparks: [], top: 0 }, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wide = () => Math.round(TALL * ring.clientWidth / ring.clientHeight);
  const wait = (ms) => new Promise((ok, no) => { if (S.fast) return S.alive ? ok() : no(); S.wake = () => { clearTimeout(t); S.alive ? ok() : no(); }; const t = setTimeout(S.wake, ms); });

  function frame(now) {
    if (!S.alive) return;
    const W2 = wide(); if (canvas.width !== W2) { canvas.width = W2; canvas.height = TALL; } g.imageSmoothingEnabled = false;
    const bg = S.end ? burst : dojo, k = Math.max(W2 / W, TALL / H); g.drawImage(bg, (W2 - W * k) / 2, (TALL - H * k) * (S.end ? .5 : .68), W * k, H * k);
    for (const i of [1 - S.top, S.top]) {
      const c = f[i], list = POSE[c.pose], img = sprite(c.p, c.key || list[Math.floor(now / (c.pose === 'walk' ? 110 : 260)) % list.length]);
      if (!img || (S.end && i !== w && !draw)) continue;
      const big = S.end && !draw ? 1.75 : 1, x = W2 / 2 + (S.end && !draw ? W2 * .2 : c.x), y = FLOOR - (S.end && i === w ? Math.abs(Math.sin(now / 240)) * 12 : 0) + (big > 1 ? 8 : 0);
      g.fillStyle = '#0006'; g.fillRect(Math.round(x - 20 * big), FLOOR + (big > 1 ? 7 : -1), 40 * big, 4);
      g.save(); g.translate(Math.round(x), Math.round(y)); g.scale(-c.dir * big, big); if (c.white > now) g.filter = 'brightness(4)'; g.drawImage(img, -150, -200); g.restore();
    }
    S.sparks = S.sparks.filter((s) => s.until > now);
    for (const s of S.sparks) { const t = 1 - (s.until - now) / 300; for (let a = 0; a < 8; a++) { const r = 5 + t * 30, z = Math.ceil(5 * (1 - t)); g.fillStyle = a % 2 ? '#fff' : '#ffd23e'; g.fillRect(Math.round(W2 / 2 + s.x + Math.cos(a * Math.PI / 4) * r), Math.round(s.y + Math.sin(a * Math.PI / 4) * r), z, z); } }
    requestAnimationFrame(frame);
  }
  const hp = (i, v) => { f[i].hp = v; bars[i].firstChild.style.width = `${v * 100}%`; bars[i].classList.toggle('low', v < .35); };
  const move = async (c, to, ms, pose) => { c.pose = pose; const from = c.x; for (let t = 1; t <= 8; t++) { c.x = from + (to - from) * t / 8; await wait(ms / 8); } c.pose = 'idle'; };
  const say = (html) => { msg.innerHTML = html && `<span>${html}</span>`; };
  // 공격 한 번: 프레임을 차례로 넘기다가 끝에서 두 번째 프레임에 맞는다
  async function strike(i, n, [name, score], after, both) {
    const [a, count] = ATTACKS[n], c = f[i], t = f[1 - i], last = after <= 0;
    S.top = i; await move(c, t.x - c.dir * GAP, 150, 'walk');
    for (let k = 0; k < count; k++) {
      c.key = `${a}.${k}`; if (both) t.key = c.key;
      if (k === Math.max(1, count - 2)) {
        for (const [who, x] of both ? [[1 - i, t], [i, c]] : [[1 - i, t]]) { hp(who, Math.max(0, after)); x.white = performance.now() + 110; S.sparks.push({ x: x.x, y: 140, until: performance.now() + 300 }); if (!both) { x.pose = 'hit'; x.x += c.dir * (last ? 44 : 10); } }
        if (!S.fast) { const pop = document.createElement('div'); pop.className = 'pop ol'; pop.style.cssText = `left:${50 + t.x / wide() * 100}%;top:34%`; pop.innerHTML = `${esc(name)}<b>${num(score)}</b>`; ring.append(pop); setTimeout(() => pop.remove(), 800); if (!calm) { ring.classList.remove('shake'); ring.offsetWidth; ring.classList.add('shake'); } }
        await wait(last ? 480 : 150);
      } else await wait(95);
    }
    c.key = t.key = ''; if (last) { t.pose = 'down'; if (both) c.pose = 'down'; } else { await wait(140); t.pose = 'idle'; }
  }
  (async () => {
    let got = 0; say(`<small><i></i></small>`);
    const step = () => { got++; const bar = msg.querySelector('small i'); if (bar) bar.style.width = `${got / ALL.length / 2 * 100}%`; };
    await Promise.race([Promise.all(pair.map((p) => load(p, step))), new Promise((ok) => setTimeout(ok, 8000))]);
    if (!S.alive) return;
    const far = Math.min(150, wide() * .36); f[0].x = -far; f[1].x = far; requestAnimationFrame(frame);
    S.ready = true; if (calm) S.fast = true;
    say('FIGHT!'); await wait(800); say('');
    await Promise.all(f.map((c) => move(c, -c.dir * GAP / 2, 500, 'walk')));
    // 점수가 큰 옵션 5개로 한 대씩 번갈아 때린다. 가장 큰 옵션이 마무리다.
    const hits = G.map((gr) => gr.flatMap(([, lines]) => lines).filter(([, v]) => v > 0).sort((a, b) => a[1] - b[1]).slice(-5));
    const keep = draw ? 0 : Math.min(.85, .12 + 3 * (1 - totals[1 - w] / totals[w])); // 이긴 쪽에 남는 체력: 차이가 클수록 많다
    const after = (i, k) => 1 - (1 - (i === w ? 0 : keep)) * sum(hits[i].slice(0, k + 1), (h) => h[1]) / sum(hits[i], (h) => h[1]);
    const rounds = Math.max(...hits.map((h) => h.length));
    for (let r = 0; r < rounds; r++) for (const i of [1 - w, w]) {
      const k = r - rounds + hits[i].length; if (k < 0) continue;
      if (draw && r === rounds - 1) { if (i === w) await strike(i, 4, hits[i][k], 0, true); continue; }
      await strike(i, 4 - (rounds - 1 - r), hits[i][k], i === w && k === hits[i].length - 1 ? 0 : Math.max(.02, after(i, k)));
    }
    if (!draw) hp(1 - w, 0);
    await wait(700);
    const p = pair[w], lose = pair[1 - w]; S.end = !draw; f[w].pose = draw ? 'down' : 'win'; if (draw) f[1 - w].pose = 'down';
    const versus = draw ? `${byLuck ? '운빨이' : '환산이'} 똑같습니다` : !byLuck ? `${esc(lose.name)}보다 ${num(totals[w] - totals[1 - w])} 높음` : lose.luck ? `${esc(lose.name)}보다 ${(lose.luck.chance / p.luck.chance).toLocaleString('ko-KR', { maximumFractionDigits: 1 })}배 드문 운` : `상대는 계산 제외`;
    ring.insertAdjacentHTML('beforeend', `<div class="end"><div class="ko n ol">${draw ? 'DRAW' : 'K.O.!'}</div><div class="name"><small>${versus}</small>${draw ? '무승부' : `${esc(p.name)} 승리`}</div></div>`);
  })().catch((e) => { if (e) throw e; });
  return { stop() { S.alive = false; S.wake?.(); }, skip() { if (S.ready) { S.fast = true; say(''); S.wake?.(); } } };
}

let pair = [], side = 1, run;
export const closeBattle = () => { run?.stop(); run = null; };
// first를 주면 그 사람이 1P가 된다. 명단에서 빠진 사람은 순위가 높은 다른 사람으로 채운다.
export function openBattle(host, first) {
  const root = host.attachShadow({ mode: 'open' });
  if (first) pair = [first, pair.find((p) => p !== first)];
  for (const i of [0, 1]) if (!people.includes(pair[i])) pair[i] = people.find((p) => p !== pair[1 - i]);
  const draw = () => {
    closeBattle();
    const G = pair.map(byGear ? gearGroups : weaponGroups), tot = ([, lines]) => sum(lines, ([, v]) => v);
    const hud = (p, i) => `<div><div class="hp"><i></i></div><button class="who ol" data-side="${i}" aria-pressed="${side === i}"><span><em>${i + 1}P</em> ${esc(p.name)}</span><b class="n">${totalText(p)}</b></button></div>`;
    // 운빨 기준이면 묶음의 점수 대신 확률을 견준다 (확률이 낮은 쪽이 이긴다)
    const odds = (side, i) => pair[side].luck?.parts[i];
    const col = (side, i) => { const a = G[side][i], b = G[1 - side][i], win = byLuck ? odds(side, i) < (odds(1 - side, i) ?? 2) : tot(a) > tot(b); return `<ul class="${win ? 'win' : ''}"><b>${!byLuck ? num(tot(a)) : odds(side, i) ? percentText(odds(side, i)) : '-'}</b>${a[1].map(([t]) => `<li>${esc(t)}</li>`).join('')}</ul>`; };
    root.innerHTML = `<style>${STYLE}</style><div class="ring"><canvas class="arena"></canvas><div class="hud">${hud(pair[0], 0)}<div class="time n">VS</div>${hud(pair[1], 1)}</div><div class="msg ol"></div></div><button class="again">다시 싸우기</button>
<div class="cmp">${G[0].map((a, i) => `<div class="row px">${col(0, i)}<h3>${a[0]}${byLuck ? '' : `<b>${num(Math.abs(tot(a) - tot(G[1][i])))}</b>`}</h3>${col(1, i)}</div>`).join('')}</div>
<div class="mini">${people.map((p, i) => `<button data-i="${i}" class="${['p1', 'p2'][pair.indexOf(p)] ?? ''}"><span class="av"><img src="${esc(p.image)}" alt=""></span><small>${esc(p.name)}</small></button>`).join('')}</div>`;
    run = battle(root.querySelector('.ring'), pair, G);
  };
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) { if (e.target.closest('.ring')) run.skip(); return; }
    if (b.dataset.side) { side = +b.dataset.side; root.querySelectorAll('.who').forEach((w, i) => w.setAttribute('aria-pressed', i === side)); return; }
    if (b.dataset.i) { const p = people[b.dataset.i]; if (pair[1 - side] === p) pair.reverse(); else pair[side] = p; }
    draw();
    root.querySelector('.ring').scrollIntoView({ block: 'nearest' });
  });
  draw();
}
