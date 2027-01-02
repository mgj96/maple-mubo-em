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
// 최근 7일: [날짜, 전날 기록, 그날 기록, 획득량]. 기록이 없는 날은 null이다.
function week(p, need) {
  const at = (n) => (n ? p.days?.find(([date]) => date === daysAgo(n)) : [daysAgo(0), p.level, p.exp, p.rate]);
  return [6, 5, 4, 3, 2, 1, 0].map((n) => { const a = at(n + 1), b = at(n); return [daysAgo(n), a, b, a && b ? gained(a, b, need) : null]; });
}
const big = (n) => (n < 1e8 ? Math.round(n).toLocaleString('ko-KR') : n.toLocaleString('ko-KR', { notation: 'compact', maximumSignificantDigits: 3 }));
const md = (date) => date.slice(5).split('-').map(Number).join('/');

const STYLE = `
* { box-sizing: border-box; margin: 0; } button { font: inherit; color: inherit; cursor: pointer; } ol { list-style: none; padding: 0; } :focus-visible { outline: 3px solid #fff; outline-offset: 2px; }
.exp { max-width: 1172px; margin: 20px auto 0; padding: 0 16px; color: #fff; font: 15px/1.4 "Noto Sans KR", sans-serif; word-break: keep-all; }
.sort { display: flex; gap: 6px; margin-bottom: 12px; } .sort button { height: 40px; padding: 0 16px; border: 1px solid #4a5270; background: #1a2036; white-space: nowrap; font: 17px "Do Hyeon", sans-serif; } .sort button[aria-pressed=true] { border-color: #ffb52e; background: #ffb52e; color: #14171d; }
details { margin-bottom: 8px; background: #171c2eF2; border: 1px solid #333c5c; } details[open] { border-color: #ffb52e; }
summary { display: grid; grid-template-columns: 40px 64px minmax(0, 1fr) 560px 92px; align-items: center; gap: 12px; min-height: 84px; padding: 8px 16px; cursor: pointer; list-style: none; } summary::-webkit-details-marker { display: none; }
.rk { font: 32px/1 "Black Han Sans", sans-serif; text-align: center; } li:first-child .rk { color: #ffd23e; }
.av { position: relative; width: 64px; height: 64px; overflow: hidden; } .av img { position: absolute; width: 250%; height: 250%; left: -75%; top: -75%; max-width: none; image-rendering: pixelated; }
.nm { font: 22px/1.2 "Do Hyeon", sans-serif; } .lv { display: flex; gap: 8px; font-variant-numeric: tabular-nums; font-size: 14px; } .lv b { font-size: 15px; } .bar { height: 6px; margin-top: 5px; background: #0008; } .bar i { display: block; height: 100%; background: #8fe04a; }
.days { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; } .days span { display: grid; align-content: center; height: 54px; text-align: center; font-variant-numeric: tabular-nums; font-weight: 700; font-size: 15px; white-space: nowrap; background: color-mix(in srgb, #ffb52e var(--v), #232b45); } .days small { font-weight: 400; font-size: 12px; opacity: .85; } .days .hot { color: #14171d; } .days .hot small { opacity: 1; } .days .off { background: #0e1220; color: #ff8d8d; } .days .none { color: #8a93ad; }
.sum { text-align: right; font: 24px/1.1 "Do Hyeon", sans-serif; white-space: nowrap; } .sum small { display: block; font: 12px/1.4 "Noto Sans KR", sans-serif; color: #b6bfd6; }
table { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; } td, th { padding: 7px 16px; border-top: 1px solid #333c5c; text-align: left; } th { font-weight: 400; font-size: 13px; color: #b6bfd6; } td span { white-space: nowrap; } td:last-child, th:last-child { text-align: right; }
.note { margin-top: 12px; padding: 12px 16px; background: #171c2ef2; color: #c3cbdc; font-size: 13px; }
@media (max-width: 860px) { .sort button { flex: 1; padding: 0 4px; } summary { grid-template-columns: 30px 56px minmax(0, 1fr) auto; gap: 8px 10px; padding: 10px; } .av { width: 56px; height: 56px; } .rk { font-size: 26px; } .days { grid-column: 1 / -1; grid-row: 2; gap: 3px; } .days span { height: 46px; font-size: 12px; } .days small { font-size: 11px; } .sum { font-size: 21px; } .nm { font-size: 20px; } td, th { padding: 7px 8px; font-size: 13px; } }
`;
const SORTS = { level: '레벨순', today: '오늘', yesterday: '어제', week: '최근 7일' };
let sort = 'level';
export function openExp(host, people) {
  const root = host.shadowRoot ?? host.attachShadow({ mode: 'open' });
  const need = needs();
  const rows = people.map((p) => {
    const days = week(p, need), sum = days.reduce((t, d) => t + (d[3] ?? 0), 0);
    return { p, days, level: p.level + p.rate / 100, today: days[6][3] ?? -1, yesterday: days[5][3] ?? -1, week: sum };
  });
  const top = Math.max(1, ...rows.flatMap((r) => r.days.map((d) => d[3] ?? 0)));
  const cell = ([date, , , n], i) => { const v = Math.round((n ?? 0) / top * 100); return `<span class="${n === null ? 'none' : n ? (v > 55 ? 'hot' : '') : i < 6 ? 'off' : 'none'}" style="--v: ${v}%"><small>${i === 6 ? '오늘' : md(date)}</small>${n === null ? '-' : n ? big(n) : i < 6 ? '쉼' : '아직'}</span>`; };
  const state = ([, level, , rate]) => `Lv.${level} ${rate.toFixed(2)}%`;
  const row = (r) => `<li><details><summary><span class="rk">${1 + rows.filter((o) => o[sort] > r[sort]).length}</span><span class="av"><img src="${esc(r.p.image)}" alt=""></span>
<div><div class="nm">${esc(r.p.name)}</div><div class="lv"><b>Lv.${r.p.level}</b>${r.p.rate.toFixed(2)}%</div><div class="bar"><i style="width: ${r.p.rate}%"></i></div></div>
<div class="days">${r.days.map(cell).join('')}</div><div class="sum">${big(r.week)}<small>최근 7일</small></div></summary>
<table><tr><th>날짜</th><th>하루 동안의 변화</th><th>얻은 경험치</th></tr>${[...r.days].reverse().map(([date, a, b, n]) => `<tr><td>${md(date)}</td><td>${a && b ? `<span>${state(a)} →</span> <span>${state(b)}</span>` : '기록 없음'}</td><td>${n === null ? '-' : Math.round(n).toLocaleString('ko-KR')}</td></tr>`).join('')}</table></details></li>`;
  root.innerHTML = `<style>${STYLE}</style><section class="exp" aria-label="경험치 순위"><div class="sort" role="group" aria-label="순위 기준">${Object.entries(SORTS).map(([key, name]) => `<button data-sort="${key}" aria-pressed="${key === sort}">${name}</button>`).join('')}</div>
<ol>${[...rows].sort((a, b) => b[sort] - a[sort] || b.level - a.level).map(row).join('')}</ol>
<p class="note">칸이 밝을수록 그날 경험치를 많이 얻은 것입니다. 이름을 누르면 날짜별 레벨 변화가 나옵니다. 레벨업한 날은 레벨별 필요 경험치를 더해 계산하고, 버닝으로 덤으로 받은 레벨은 뺍니다. 전날 기록은 새벽에 공개되어 자정 직후에는 잠시 비어 있습니다.</p></section>`;
  root.querySelector('.sort').onclick = (e) => { if (e.target.dataset.sort) { sort = e.target.dataset.sort; openExp(host, people); root.querySelector(`[data-sort=${sort}]`).focus(); } };
}
