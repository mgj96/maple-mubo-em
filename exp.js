// 경험치 순위와 추적: 하루가 끝났을 때의 기록(days)과 지금 값을 비교해 날짜별 획득량을 구한다.
import { esc, everyone } from './score.js';
import { daysAgo } from './person.js';

// 레벨별 필요 경험치는 공개된 표 대신 기록에서 구한다: 경험치 ÷ 경험치 %. %가 클수록 오차가 작아 가장 큰 기록을 쓴다.
function needs() {
  const best = {};
  for (const p of everyone) for (const [, level, exp, rate] of [...(p.days ?? []), ['', p.level, p.exp, p.rate]]) if (rate > (best[level]?.rate ?? 0)) best[level] = { rate, need: exp / rate * 100 };
  return (level) => best[level]?.need;
}
// 두 기록 사이에 얻은 경험치. 필요 경험치를 모르는 레벨을 지났으면 null.
// 버닝 캐릭터는 260~283레벨에서 레벨업마다 한 레벨을 덤으로 받고, 284레벨이 되면 비약으로 285레벨이 된다. 덤으로 받은 레벨은 세지 않는다.
function gained([, from, exp], [, to, now], need) {
  const burning = from >= 260 && from < 285 && ((to - from) % 2 === 0 || to === 285);
  let sum = -exp;
  for (let level = from; level < to;) {
    if (burning && level === 284) { level++; continue; }
    sum += need(level) ?? NaN;
    level += burning && level < 284 ? 2 : 1;
  }
  return Number.isNaN(sum) ? null : Math.max(0, sum + now);
}
// 최근 14일: [날짜, 전날 기록, 그날 기록, 획득량]. 기록이 없는 날은 null이다. 마지막은 오늘이다.
const SPAN = 14;
function history(p, need) {
  const at = (n) => (n ? p.days?.find(([date]) => date === daysAgo(n)) : [daysAgo(0), p.level, p.exp, p.rate]);
  return Array.from({ length: SPAN }, (_, i) => SPAN - 1 - i).map((n) => { const a = at(n + 1), b = at(n); return [daysAgo(n), a, b, a && b ? gained(a, b, need) : null]; });
}
const big = (n) => (n < 1e8 ? Math.round(n).toLocaleString('ko-KR') : n.toLocaleString('ko-KR', { notation: 'compact', maximumSignificantDigits: 3 }));
// 꾸준히 오르는지 판단: 오늘은 아직 안 끝났으니 빼고 어제까지 7일을 본다. 자기 하루 평균의 절반 이상 얻은 날이 며칠인지 센다.
// 상태마다 별명 4개. 페이지를 열 때마다 한 칸씩 넘어가고, 같은 상태인 사람끼리도 순서대로 다른 별명을 받는다.
const NAMES = {
  steady: ['사냥터 지박령', '인간 자동사냥', '몬스터 공공의 적', '퇴근 후 재출근'],
  uneven: ['기분파 용사', '접속은 했음', '사냥보다 마을 구경', '내일부터 진짜 함'],
  burst: ['벼락치기 장인', '주말만 용사', '하루 불태우고 방전', '몰아치기 달인'],
  stop: ['메이플 휴학생', '로그아웃이 특기', '몬스터의 은인', '실종 신고 접수됨'],
};
const turn = Number(localStorage.expTurn ?? -1) + 1;
localStorage.expTurn = turn;
function judge(all, i) {
  const name = (key) => NAMES[key][(turn + i) % 4];
  const days = all.slice(-8, -1).map((d) => d[3]);
  if (days.includes(null)) return ['none', '-', '판단 보류', '7일 치 기록이 모이면 판단합니다.'];
  const mean = (list) => list.reduce((t, n) => t + n, 0) / list.length;
  const before = mean(days.slice(0, 4)), now = mean(days.slice(4));
  if (!now) return ['stop', '■', name('stop'), '최근 3일 동안 경험치가 오르지 않았습니다.'];
  const good = days.filter((n) => n >= mean(days) / 2).length, rest = days.filter((n) => !n).length, pace = now / before;
  const [key, icon, kind] = good >= 5 ? ['up', '●', 'steady'] : good >= 3 ? ['down', '◆', 'uneven'] : ['down', '▲', 'burst'];
  const trend = !before ? '최근 3일부터 다시 올리고 있습니다.' : pace > 1.3 ? `최근 3일은 그 전 4일보다 ${pace.toFixed(1)}배 빠릅니다.` : pace < .7 ? `최근 3일은 그 전 4일의 ${Math.round(pace * 100)}%로 느려졌습니다.` : '속도는 비슷하게 유지되고 있습니다.';
  return [key, icon, name(kind), `7일 중 ${good}일을 평소만큼 올렸고${rest ? ` ${rest}일은 쉬었습니다` : ' 쉰 날은 없습니다'}. ${trend}`];
}
const md = (date) => date.slice(5).split('-').map(Number).join('/');

const STYLE = `
* { box-sizing: border-box; margin: 0; } button { font: inherit; color: inherit; cursor: pointer; } ol { list-style: none; padding: 0; } :focus-visible { outline: 3px solid #fff; outline-offset: 2px; }
.exp { max-width: 1172px; margin: 20px auto 0; padding: 0 16px; color: #fff; font: 15px/1.4 "Noto Sans KR", sans-serif; word-break: keep-all; }
.sort { display: flex; gap: 6px; margin-bottom: 12px; } .sort button { height: 40px; padding: 0 16px; border: 1px solid #4a5270; background: #1a2036; white-space: nowrap; font: 17px "Do Hyeon", sans-serif; } .sort button[aria-pressed=true] { border-color: #ffb52e; background: #ffb52e; color: #14171d; }
details { margin-bottom: 8px; background: #171c2eF2; border: 1px solid #333c5c; } details[open] { border-color: #ffb52e; }
summary { display: grid; grid-template-columns: 34px 64px minmax(0, 1fr) 180px 404px 78px; align-items: center; gap: 12px; min-height: 84px; padding: 8px 16px; cursor: pointer; list-style: none; } summary::-webkit-details-marker { display: none; } summary:hover { background: #232b45; }
.spark { align-self: stretch; display: grid; grid-template-rows: 1fr auto; gap: 3px; } .spark > div { position: relative; margin: 6px 6px 0 0; border-bottom: 1px solid #55608a; } .spark svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; } .spark polyline { fill: none; vector-effect: non-scaling-stroke; stroke-linejoin: round; } .spark .dot { position: absolute; width: 7px; height: 7px; margin: -3.5px 0 0 -3.5px; }
.spark::after { content: "크게 보기 ▾"; font-size: 11px; line-height: 1.2; text-align: center; color: #b6bfd6; } details[open] .spark::after { content: "접기 ▴"; }
.rk { font: 32px/1 "Black Han Sans", sans-serif; text-align: center; } li:first-child .rk { color: #ffd23e; }
.av { position: relative; width: 64px; height: 64px; overflow: hidden; } .av img { position: absolute; width: 250%; height: 250%; left: -75%; top: -75%; max-width: none; image-rendering: pixelated; }
.nm { font: 22px/1.2 "Do Hyeon", sans-serif; } .lv { display: flex; gap: 8px; font-variant-numeric: tabular-nums; font-size: 14px; } .lv b { font-size: 15px; } .nm span { display: block; margin: 2px 0 3px; font: 700 12px/1 "Noto Sans KR", sans-serif; white-space: nowrap; } .up { color: #8fe04a; } .down { color: #ffb52e; } .stop { color: #ff8d8d; } .none { color: #8a93ad; }
.board { padding: 14px 16px 18px; border-top: 1px solid #333c5c; } .tiles { display: grid; grid-template-columns: 1fr 1.2fr 2fr; gap: 10px; } .tiles > div { min-height: 104px; padding: 10px 14px; background: #232b45; color: #c3cbdc; font-size: 13px; } .tiles small { display: block; font-size: 13px; } .tiles strong { display: block; margin: 2px 0; font: 30px/1.2 "Do Hyeon", sans-serif; color: #fff; } .tiles .mood strong { color: inherit; } .tiles .up strong { color: #8fe04a; } .tiles .down strong { color: #ffb52e; } .tiles .stop strong { color: #ff8d8d; }
.key { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 16px; margin: 16px 0 0; font-size: 13px; } .key small { margin-left: auto; color: #b6bfd6; } .key span::before { content: ""; display: inline-block; width: 20px; margin-right: 6px; border-top: 3px solid #ffb52e; vertical-align: middle; } .key .k2::before { border-top: 2px dashed #b6bfd6; }
.chart { position: relative; height: 230px; margin: 26px 20px 30px 56px; } .chart svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; } .chart polyline { fill: none; vector-effect: non-scaling-stroke; stroke-linejoin: round; stroke-linecap: round; } .own { stroke: #ffb52e; stroke-width: 2.5; } .avg { stroke: #b6bfd6; stroke-width: 1.5; stroke-dasharray: 6 4; } polygon { fill: #ffb52e1f; }
.chart i { position: absolute; font-style: normal; } .grid { left: 0; right: 0; border-top: 1px solid #333c5c; } .grid small { position: absolute; right: calc(100% + 8px); top: -9px; font-size: 12px; white-space: nowrap; color: #b6bfd6; } .tick { top: 100%; } .tick small { position: absolute; top: 8px; transform: translateX(-50%); font-size: 12px; white-space: nowrap; color: #b6bfd6; }
.dot { width: 9px; height: 9px; margin: -4.5px 0 0 -4.5px; border-radius: 50%; background: #ffb52e; box-shadow: 0 0 0 2px #171c2e; } .dot b { position: absolute; right: 2px; bottom: 12px; padding: 0 3px; background: #171c2ecc; font-size: 12px; white-space: nowrap; }
.hit { position: absolute; top: 0; bottom: 0; } .hit:hover { background: linear-gradient(#fff8, #fff8) center / 1px 100% no-repeat; } .hit em { display: none; position: absolute; z-index: 2; left: calc(50% + 10px); top: 0; padding: 8px 12px; background: #0b0e19; border: 1px solid #55608a; font: 13px/1.6 "Noto Sans KR", sans-serif; white-space: nowrap; pointer-events: none; } .hit em b { display: block; } .hit em.left { left: auto; right: calc(50% + 10px); } .hit:hover em { display: block; }
.bar { height: 6px; margin-top: 5px; background: #0008; } .bar i { display: block; height: 100%; background: #8fe04a; }
.days { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; } .days span { display: grid; align-content: center; height: 54px; text-align: center; font-variant-numeric: tabular-nums; font-weight: 700; font-size: 14px; white-space: nowrap; background: color-mix(in srgb, #ffb52e var(--v), #232b45); } .days small { font-weight: 400; font-size: 12px; opacity: .85; } .days .hot { color: #14171d; } .days .hot small { opacity: 1; } .days .off { background: #0e1220; color: #ff8d8d; } .days .none { color: #8a93ad; }
.sum { text-align: right; font: 24px/1.1 "Do Hyeon", sans-serif; white-space: nowrap; } .sum small { display: block; font: 12px/1.4 "Noto Sans KR", sans-serif; color: #b6bfd6; }
table { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; } td, th { padding: 7px 16px; border-top: 1px solid #333c5c; text-align: left; } th { font-weight: 400; font-size: 13px; color: #b6bfd6; } td span { white-space: nowrap; } td:last-child, th:last-child { text-align: right; }
.note { margin-top: 12px; padding: 12px 16px; background: #171c2ef2; color: #c3cbdc; font-size: 13px; }
@media (max-width: 980px) { .sort button { flex: 1; padding: 0 4px; } summary { grid-template-columns: 22px 46px minmax(0, 1fr) minmax(64px, 20%) auto; gap: 8px 6px; padding: 10px; } .av { width: 46px; height: 46px; } .rk { font-size: 26px; } .days { grid-column: 1 / -1; grid-row: 2; gap: 3px; } .days span { height: 46px; font-size: 12px; } .days small { font-size: 11px; } .sum { font-size: 17px; } .sum small { font-size: 11px; } .nm { font-size: 17px; white-space: nowrap; } .nm span { font-size: 11px; } .lv { flex-wrap: wrap; gap: 0 6px; font-size: 12px; } .lv b { font-size: 13px; } .board { padding: 10px; } .tiles { grid-template-columns: 1fr 1fr; gap: 6px; } .tiles > div { min-height: 96px; padding: 8px 10px; } .tiles .mood { grid-column: 1 / -1; } .tiles strong { font-size: 25px; } .chart { height: 190px; margin: 26px 14px 30px 44px; } td, th { padding: 7px 8px; font-size: 13px; } }
`;
// 쌓인 경험치 선 그래프. 선은 늘여 그리고(SVG), 글자와 점은 비율로 놓아 어느 너비에서도 찌그러지지 않는다.
function chart(r, average) {
  const top = Math.max(...r.line.map((d) => d.sum), ...average) * 1.12 || 1;
  const unit = 10 ** Math.floor(Math.log10(top / 3)), step = [1, 2, 5, 10].map((n) => n * unit).find((n) => top / n <= 5);
  const x = (i) => i / (r.line.length - 1) * 100, y = (v) => 100 - v / top * 100, path = (list) => list.map((v, i) => `${x(i)},${y(v)}`).join(' ');
  const sums = r.line.map((d) => d.sum), last = sums.length - 1;
  return `<div class="chart" role="img" aria-label="${esc(r.p.name)} 최근 ${last}일 동안 쌓인 경험치 ${big(sums[last])}"><svg viewBox="0 0 100 100" preserveAspectRatio="none">
<polygon points="0,100 ${path(sums)} 100,100"/><polyline class="avg" points="${path(average)}"/><polyline class="own" points="${path(sums)}"/></svg>
${Array.from({ length: Math.floor(top / step) + 1 }, (_, i) => `<i class="grid" style="top: ${y(i * step)}%"><small>${i ? big(i * step) : 0}</small></i>`).join('')}
${r.line.map((d, i) => `<i class="tick" style="left: ${x(i)}%">${(last - i) % 2 ? '' : `<small>${i === last ? '지금' : md(d.date)}</small>`}</i>${i && d.level > r.line[i - 1].level ? `<i class="dot" style="left: ${x(i)}%; top: ${y(d.sum)}%"><b>Lv.${d.level}</b></i>` : ''}`).join('')}
<i class="dot end" style="left: 100%; top: ${y(sums[last])}%"></i>
${r.line.map((d, i) => `<span class="hit" style="left: ${x(i - .5)}%; width: ${100 / last}%"><em class="${i > last / 2 ? 'left' : ''}"><b>${i === last ? '지금' : md(d.date)}</b>Lv.${d.level} ${d.rate.toFixed(2)}%<br>그날 ${i ? big(d.gain) : '-'}<br>쌓인 양 ${big(d.sum)}<br>명단 평균 ${big(average[i])}</em></span>`).join('')}</div>`;
}
// 표에 넣는 작은 그래프. 모두 같은 눈금과 같은 날짜로 그려서, 선이 높을수록 많이 올린 사람이다.
function spark(r, top) {
  const at = (i, v) => `${(SPAN - r.line.length + 1 + i) / SPAN * 100},${100 - v / top * 100}`, last = r.line.length - 1;
  if (last < 1) return '<div class="spark"></div>';
  const points = r.line.map((d, i) => at(i, d.sum)).join(' ');
  return `<div class="spark"><div><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polygon points="${at(0, 0)} ${points} 100,100"/><polyline class="own" points="${points}"/></svg><i class="dot" style="left: 100%; top: ${100 - r.line[last].sum / top * 100}%"></i></div></div>`;
}
const SORTS = { level: '레벨순', today: '오늘', yesterday: '어제', week: '최근 7일' };
let sort = 'level';
export function openExp(host, people) {
  const root = host.shadowRoot ?? host.attachShadow({ mode: 'open' });
  const need = needs();
  const rows = people.map((p, i) => {
    const all = history(p, need), days = all.slice(-7), sum = days.reduce((t, d) => t + (d[3] ?? 0), 0);
    // 그래프는 기록이 끊기지 않은 구간만 그린다: 첫 점은 0, 그 뒤로 하루씩 더한다
    const from = all.findLastIndex((d) => d[3] === null) + 1;
    const line = all.slice(from).reduce((list, [date, , [, level, , rate], gain]) => [...list, { date, level, rate, gain, sum: list.at(-1).sum + gain }], from < SPAN ? [{ date: daysAgo(SPAN - from), level: all[from][1][1], rate: all[from][1][3], sum: 0 }] : []);
    const left = (need(p.level) ?? NaN) - p.exp, pace = all.slice(-8, -1).reduce((t, d) => t + (d[3] ?? 0), 0) / 7;
    return { p, days, line, left, eta: left / pace, mood: judge(all, i), level: p.level + p.rate / 100, today: days[6][3] ?? -1, yesterday: days[5][3] ?? -1, week: sum };
  });
  const top = Math.max(1, ...rows.flatMap((r) => r.days.map((d) => d[3] ?? 0)));
  const peak = Math.max(1, ...rows.map((r) => r.line.at(-1)?.sum ?? 0));
  const cell = ([date, , , n], i) => { const v = Math.round((n ?? 0) / top * 100); return `<span class="${n === null ? 'none' : n ? (v > 55 ? 'hot' : '') : i < 6 ? 'off' : 'none'}" style="--v: ${v}%"><small>${i === 6 ? '오늘' : md(date)}</small>${n === null ? '-' : n ? big(n) : i < 6 ? '쉼' : '아직'}</span>`; };
  // 명단 평균: 같은 날짜부터 쌓은 양의 평균. 기록 길이가 다른 사람은 그 구간의 첫날을 0으로 맞춘다.
  const averageOf = (r) => r.line.map((_, i) => { const same = rows.filter((o) => o.line.length >= r.line.length).map((o) => { const part = o.line.slice(-r.line.length); return part[i].sum - part[0].sum; }); return same.reduce((t, n) => t + n, 0) / same.length; });
  const board = (r) => `<div class="board"><div class="tiles"><div><small>지금</small><strong>${r.p.rate.toFixed(2)}%</strong>Lv.${r.p.level}</div>
<div><small>다음 레벨까지</small><strong>${Number.isFinite(r.eta) ? r.eta < 1 ? '하루 안' : `약 ${Math.ceil(r.eta)}일` : '-'}</strong>${Number.isNaN(r.left) ? '' : `${big(r.left)} 남음, 7일 평균 속도 기준`}</div>
<div class="mood ${r.mood[0]}"><small>꾸준히 오르고 있나</small><strong>${r.mood[1]} ${r.mood[2]}</strong>${r.mood[3]}</div></div>
${r.line.length > 1 ? `<p class="key"><span class="k1">${esc(r.p.name)}</span><span class="k2">명단 평균</span><small>최근 ${r.line.length - 1}일 동안 쌓인 경험치</small></p>${chart(r, averageOf(r))}` : ''}</div>`;
  const state = ([, level, , rate]) => `Lv.${level} ${rate.toFixed(2)}%`;
  const row = (r) => `<li><details><summary><span class="rk">${1 + rows.filter((o) => o[sort] > r[sort]).length}</span><span class="av"><img src="${esc(r.p.image)}" alt=""></span>
<div><div class="nm">${esc(r.p.name)}<span class="${r.mood[0]}">${r.mood[1]} ${r.mood[2]}</span></div><div class="lv"><b>Lv.${r.p.level}</b>${r.p.rate.toFixed(2)}%</div><div class="bar"><i style="width: ${r.p.rate}%"></i></div></div>
${spark(r, peak)}<div class="days">${r.days.map(cell).join('')}</div><div class="sum">${big(r.week)}<small>최근 7일</small></div></summary>
${board(r)}<table><tr><th>날짜</th><th>하루 동안의 변화</th><th>얻은 경험치</th></tr>${[...r.days].reverse().map(([date, a, b, n]) => `<tr><td>${md(date)}</td><td>${a && b ? `<span>${state(a)} →</span> <span>${state(b)}</span>` : '기록 없음'}</td><td>${n === null ? '-' : Math.round(n).toLocaleString('ko-KR')}</td></tr>`).join('')}</table></details></li>`;
  root.innerHTML = `<style>${STYLE}</style><section class="exp" aria-label="경험치 순위"><div class="sort" role="group" aria-label="순위 기준">${Object.entries(SORTS).map(([key, name]) => `<button data-sort="${key}" aria-pressed="${key === sort}">${name}</button>`).join('')}</div>
<ol>${[...rows].sort((a, b) => b[sort] - a[sort] || b.level - a.level).map(row).join('')}</ol>
<p class="note">칸이 밝을수록 그날 경험치를 많이 얻은 것입니다. 작은 그래프는 최근 14일 동안 쌓인 경험치이고, 모두 같은 눈금이라 선이 높을수록 많이 올린 사람입니다. 누르면 큰 그래프와 날짜별 레벨 변화가 나옵니다. 별명은 어제까지 7일을 봅니다. 자기 하루 평균의 절반 이상 얻은 날이 5일 이상이면 ● 초록, 3~4일이면 ◆, 그보다 적으면 ▲이고, 3일 내리 안 올리면 ■입니다. 별명은 새로고침할 때마다 바뀝니다. 레벨업한 날은 레벨별 필요 경험치를 더해 계산하고, 버닝으로 덤으로 받은 레벨은 뺍니다. 전날 기록은 새벽에 공개되어 자정 직후에는 잠시 비어 있습니다.</p></section>`;
  root.querySelector('.sort').onclick = (e) => { if (e.target.dataset.sort) { sort = e.target.dataset.sort; openExp(host, people); root.querySelector(`[data-sort=${sort}]`).focus(); } };
}
