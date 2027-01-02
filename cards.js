// 운빨 카드 뽑기: 카드를 뒤집으면 운빨지수와 칭호가 나온다. 칭호는 운빨지수 순위의 이름 옆에도 붙는다.
import { esc, people, luckOf, percentText, oddsText } from './score.js';

// [희귀도, 전체 확률이 이 값 이하, 설명, 뒤집기 전에 떨리는 시간(ms), 폭죽 수, 폭죽 색]
const TIERS = [['전설', 1e-4, '만 번에 한 번보다 드묾', 220, 150, ['#ffd23e', '#fff6c8', '#ff5f8a', '#6ff6ff']], ['영웅', 1e-3, '천 번에 한 번보다 드묾', 120, 90, ['#ff5f8a', '#ffd0dd', '#ffd23e']],
  ['희귀', 1e-2, '백 번에 한 번보다 드묾', 60, 45, ['#5cc8ff', '#fff']], ['일반', 1, '그 밖', 0, 14, ['#a9b3c6']]];
// [칭호, 기준, 조건(전체, 잠재, 에디셔널, 추옵)]. 위에서부터 처음 맞는 것 하나만 붙는다.
const TITLES = [
  ['만 번에 한 번', '전체 0.01% 이하', (all) => all <= 1e-4],
  ['불꽃이 고른 자', '추옵 0.01% 이하', (all, pot, add, flame) => flame <= 1e-4],
  ['에디 버린 자', '에디셔널 99% 이상', (all, pot, add) => add >= .99],
  ['에디는 다음 생에', '에디셔널 80% 이상', (all, pot, add) => add >= .8],
  ['쌍끌이 큐브왕', '잠재 1%, 에디셔널 10% 이하', (all, pot, add) => pot <= .01 && add <= .1],
  ['큐브 한 방', '잠재 1% 이하', (all, pot) => pot <= .01],
  ['에디 장인', '에디셔널 10% 이하', (all, pot, add) => add <= .1],
  ['불꽃 장인', '추옵 0.5% 이하', (all, pot, add, flame) => flame <= .005],
  ['불꽃만 믿은 자', '추옵 1% 이하', (all, pot, add, flame) => flame <= .01],
  ['운은 아껴 두는 중', '그 밖', () => true],
];
const tierOf = (p) => TIERS.findIndex(([, max]) => p.luck.chance <= max);
const titleOf = (p) => TITLES.find(([, , test]) => test(p.luck.chance, ...p.luck.parts))[0];
export const titleTag = (p) => (p.luck ? `<em class="tt t${tierOf(p) + 1}">${titleOf(p)}</em>` : '');

const STYLE = `
* { box-sizing: border-box; margin: 0; } button { font: inherit; color: inherit; cursor: pointer; } :focus-visible { outline: 3px solid #fff; outline-offset: 3px; }
dialog { width: 100vw; height: 100dvh; max-width: none; max-height: none; padding: 20px 20px 48px; border: 0; background: repeating-linear-gradient(115deg, #10131f 0 60px, #141828 60px 120px); color: #fff; font: 15px/1.5 "Noto Sans KR", sans-serif; word-break: keep-all; overflow: hidden auto; overscroll-behavior: contain; }
main { max-width: 1080px; margin: auto; } h2 { font: 36px/1.2 "Black Han Sans"; text-align: center; } .lead { text-align: center; color: #c3cbdc; }
.bar { display: flex; justify-content: center; gap: 8px; margin: 14px 0 24px; } .bar button { width: 132px; height: 44px; border: 1px solid #4a5270; background: #232a40; font: 17px "Do Hyeon"; } .bar .go { background: linear-gradient(#ffe600, #ff8a00); color: #14171d; border: 0; } .bar button:disabled { opacity: .45; cursor: default; }
.t1 { --c: #ffd23e; --d: #6b3a00; } .t2 { --c: #ff5f8a; --d: #5a0f35; } .t3 { --c: #5cc8ff; --d: #0d3a5c; } .t4 { --c: #a9b3c6; --d: #2b3345; }
.deck { display: flex; flex-wrap: wrap; justify-content: center; gap: 20px; }
.card { position: relative; width: 198px; height: 348px; padding: 0; border: 0; background: none; perspective: 1000px; text-align: center; }
.in { position: absolute; inset: 0; transform-style: preserve-3d; transition: transform .28s cubic-bezier(.3, 1.2, .5, 1); } .open .in { transform: rotateY(180deg); }
.face { position: absolute; inset: 0; border-radius: 14px; backface-visibility: hidden; -webkit-backface-visibility: hidden; overflow: hidden; display: flex; flex-direction: column; align-items: center; }
/* 뒷면: 남색 바탕에 금박 격자. 빛(--x, --y)은 마우스를 따라간다 */
.back { justify-content: center; border: 3px solid #d9b25a; background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='f' x='0' y='0' width='100%25' height='100%25'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9 .5' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url%28%23f%29'/%3E%3C/svg%3E") 0 0 / 220px, repeating-linear-gradient(45deg, #e8c46e5c 0 1px, transparent 1px 15px), repeating-linear-gradient(-45deg, #e8c46e5c 0 1px, transparent 1px 15px), linear-gradient(160deg, #27407f, #101a3d 60%, #0b1129); background-blend-mode: soft-light, normal, normal, normal; box-shadow: inset 0 0 0 2px #0008, inset 0 2px 1px 3px #fff5, inset 0 0 44px #0009, 0 8px 18px #0008; }
.back::before { content: ""; position: absolute; inset: 9px; border: 1px solid #d9b25a; border-radius: 8px; box-shadow: 0 0 0 1px #0007, inset 0 0 0 1px #0007; }
.back::after { content: ""; position: absolute; inset: 0; background: radial-gradient(circle at var(--x, 30%) var(--y, 8%), #ffffff80, #ffffff1f 28%, transparent 56%); mix-blend-mode: soft-light; }
.back span { position: relative; max-width: 90%; padding: 5px 16px; border: 1px solid #d9b25a; border-radius: 4px; background: #0b1129e6; font: 23px/1.3 "Do Hyeon"; color: #ffe9b0; }
.card:not(.open):hover .back { filter: brightness(1.15); }
/* 뒤집기 직전: 희귀도 색이 새어 나오며 떨린다. 뒤집는 .in에 걸면 뒤집는 움직임이 사라져서 카드에 건다 */
.card.wait { animation: shake .05s infinite alternate; } .wait .back { box-shadow: 0 0 46px var(--c); }
@keyframes shake { from { transform: translate(-3px, 1px) rotate(-1.2deg); } to { transform: translate(3px, -1px) rotate(1.2deg); } }
.front { transform: rotateY(180deg); padding: 10px 10px 12px; border: 3px solid var(--c); background: linear-gradient(170deg, var(--d), #14171f 62%); }
.open .front { box-shadow: 0 0 26px color-mix(in srgb, var(--c) 45%, transparent); }
.t4.open .front { box-shadow: none; }
.tier { align-self: flex-start; padding: 0 10px; border-radius: 4px; background: var(--c); color: #111; font: 16px/24px "Do Hyeon"; }
.av { position: relative; width: 104px; height: 104px; overflow: hidden; } .av img { position: absolute; width: 250%; height: 250%; left: -75%; top: -75%; max-width: none; image-rendering: pixelated; }
.nick { font: 22px/1.2 "Do Hyeon"; } .title { margin: 4px 0 6px; color: var(--c); font: 24px/1.15 "Black Han Sans"; }
.pct { font: 27px/1.1 "Black Han Sans"; } .odds { color: #c3cbdc; font-size: 13px; }
.parts { display: grid; grid-template-columns: repeat(3, 1fr); width: 100%; margin-top: auto; padding-top: 8px; border-top: 1px solid #fff3; font-size: 12px; color: #c3cbdc; } .parts b { display: block; color: #fff; font-size: 14px; } .parts .hit b { color: var(--c); }
.t1 .front::after { content: ""; position: absolute; inset: 0; background: linear-gradient(115deg, transparent 35%, #ffffff66 46%, #ff8fc755 52%, #6ff6ff55 57%, transparent 68%) 220% 0 / 250% 100%; animation: sheen 2.6s linear infinite; pointer-events: none; }
@keyframes sheen { to { background-position: -120% 0; } }
canvas { position: fixed; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 9; }
details { margin-top: 32px; } summary { cursor: pointer; text-align: center; color: #c3cbdc; } table { width: 100%; margin-top: 12px; border-collapse: collapse; } td, th { width: 50%; padding: 7px 10px 7px 0; border-bottom: 1px solid #3a4260; text-align: left; } th { color: #c3cbdc; font-weight: 400; font-size: 13px; }
@media (max-width: 560px) { dialog { padding: 16px 12px 40px; } .deck { gap: 12px; } .card { width: calc(50% - 6px); height: 336px; } .title { font-size: 20px; } .pct { font-size: 22px; } .back span { padding: 5px 10px; font-size: 20px; } .bar button { width: auto; flex: 1; } }
@media (prefers-reduced-motion: reduce) { *, ::after { animation: none !important; transition: none !important; } }
`;
const root = document.body.appendChild(document.createElement('div')).attachShadow({ mode: 'open' });
root.innerHTML = `<style>${STYLE}</style><dialog aria-label="운빨 카드 뽑기"><main><h2>운빨 카드 뽑기</h2><p class="lead"></p>
<div class="bar"><button class="go">모두 뒤집기</button><button class="reset">다시 덮기</button><button class="close">닫기</button></div><div class="deck"></div>
<details><summary>희귀도와 칭호 기준 보기</summary><table><tr><th>희귀도</th><th>전체 운빨지수</th></tr>${TIERS.map(([name, , text], i) => `<tr class="t${i + 1}"><td style="color: var(--c)">${name}</td><td>${text}</td></tr>`).join('')}</table>
<table><tr><th>칭호 (위에서부터 처음 맞는 것)</th><th>기준</th></tr>${TITLES.map(([name, text]) => `<tr><td>${name}</td><td>${text}</td></tr>`).join('')}</table></details></main><canvas></canvas></dialog>`;
const $ = (q) => root.querySelector(q);
const dialog = $('dialog'), deck = $('.deck'), goButton = $('.go'), canvas = $('canvas'), g = canvas.getContext('2d');
let table = [], round = 0; // round: 다시 덮거나 닫으면 진행 중이던 뒤집기를 멈춘다

export function openCards() {
  for (const p of people) if (p.luck === undefined) p.luck = luckOf(p);
  // 놓는 순서로 순위를 알 수 없게 이름순으로 놓는다
  table = people.filter((p) => p.luck).sort((a, b) => a.name.localeCompare(b.name, 'ko'));
  $('.lead').textContent = table.length ? '카드를 누르면 운빨지수와 칭호가 공개됩니다.' : '명단에 운빨지수를 계산할 수 있는 해방무기가 없습니다.';
  deck.innerHTML = table.map((p, i) => {
    const min = Math.min(...p.luck.parts);
    return `<button class="card t${tierOf(p) + 1}" data-i="${i}"><span class="in"><span class="face back"><span>${esc(p.name)}</span></span>
<span class="face front" aria-hidden="true"><span class="tier">${TIERS[tierOf(p)][0]}</span><span class="av"><img src="${esc(p.image)}" alt=""></span><span class="nick">${esc(p.name)}</span><span class="title">${titleOf(p)}</span><span class="pct">상위\u00a0${percentText(p.luck.chance)}</span><span class="odds">${oddsText(p.luck.chance)}</span>
<span class="parts">${['잠재', '에디', '추옵'].map((name, k) => `<span${p.luck.parts[k] === min ? ' class="hit"' : ''}>${name}<b>${percentText(p.luck.parts[k])}</b></span>`).join('')}</span></span></span></button>`;
  }).join('');
  cover();
  dialog.showModal();
  dialog.scrollTop = 0;
}
function cover() {
  round++; bits = [];
  goButton.disabled = !table.length;
  for (const card of deck.children) { card.classList.remove('open', 'wait'); card.setAttribute('aria-label', `${table[card.dataset.i].name} 카드 뽑기`); }
}

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sleep = (ms) => new Promise((done) => setTimeout(done, calm ? 0 : ms));
let bits = [], drawing = false, last = 0;
function burst(card, [, , , , count, colors], tier) {
  if (calm) return;
  const box = card.getBoundingClientRect();
  if (!drawing) { drawing = true; canvas.width = innerWidth; canvas.height = innerHeight; last = performance.now(); requestAnimationFrame(draw); }
  for (let n = 0; n < count; n++) {
    const a = Math.random() * 7, v = (520 - tier * 90) * Math.sqrt(Math.random());
    bits.push({ x: box.x + box.width / 2, y: box.y + box.height / 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 160, a, s: 5 + Math.random() * 6, c: colors[n % colors.length], life: .7 + Math.random() * .8 });
  }
}
function draw(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  g.clearRect(0, 0, canvas.width, canvas.height);
  bits = bits.filter((b) => (b.life -= dt) > 0);
  for (const b of bits) {
    b.vx *= 1 - 1.6 * dt; b.vy += 420 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += 6 * dt;
    g.save(); g.globalAlpha = Math.min(1, b.life * 2); g.fillStyle = b.c; g.translate(b.x, b.y); g.rotate(b.a); g.fillRect(-b.s / 2, -b.s / 4, b.s, b.s / 2); g.restore();
  }
  drawing = bits.length > 0;
  if (drawing) requestAnimationFrame(draw);
}
async function flip(card) {
  if (card.matches('.open, .wait')) return;
  const mine = round, p = table[card.dataset.i], tier = tierOf(p);
  card.classList.add('wait');
  await sleep(TIERS[tier][3]); // 드문 카드만 아주 잠깐 떨린다
  if (mine !== round) return;
  card.classList.replace('wait', 'open');
  card.setAttribute('aria-label', `${p.name}, ${titleOf(p)}, 운빨지수 상위 ${percentText(p.luck.chance)}`);
  burst(card, TIERS[tier], tier);
}
deck.onclick = (e) => { const card = e.target.closest('.card'); if (card) flip(card); };
deck.onpointermove = (e) => { const card = e.target.closest('.card'); if (!card) return; const r = card.getBoundingClientRect(); card.style.setProperty('--x', `${e.clientX - r.x}px`); card.style.setProperty('--y', `${e.clientY - r.y}px`); };
goButton.onclick = async () => {
  goButton.disabled = true;
  const mine = round;
  for (const p of [...table].sort((a, b) => b.luck.chance - a.luck.chance)) { // 흔한 것부터 가장 드문 것까지 잇달아
    if (mine !== round) return;
    flip(deck.children[table.indexOf(p)]);
    await sleep(90);
  }
  if (mine === round) goButton.disabled = false;
};
$('.reset').onclick = cover;
$('.close').onclick = () => dialog.close();
dialog.onclose = cover;
