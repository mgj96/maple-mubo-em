// 여러 캐릭터의 무기·보조무기·엠블렘 잠재를 현재와 최근 7일치 조회해 dist/index.html 한 장을 만든다.
import { mkdir, writeFile } from 'node:fs/promises';

const NAMES = ['넌대체왜', '든늑', '머하냐진짜아', '곱슬죠아', '저거나잖아', '기린흑전사'];
const SLOTS = ['무기', '보조무기', '엠블렘'];
const DAYS = 7;
const GRADES = { 레어: 'rare', 에픽: 'epic', 유니크: 'unique', 레전드리: 'legendary' };

async function api(path, params) {
  await new Promise((done) => setTimeout(done, 250)); // 개발 단계 키 한도: 초당 5회
  const res = await fetch(`https://open.api.nexon.com/maplestory/v1/${path}?${new URLSearchParams(params)}`, {
    headers: { 'x-nxopen-api-key': process.env.NEXON_API_KEY },
  });
  if (!res.ok) throw new Error(`${path} ${JSON.stringify(params)}: HTTP ${res.status} ${await res.text()}`);
  return res.json();
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

const options = (item, prefix) => [1, 2, 3].map((n) => item[`${prefix}potential_option_${n}`]).filter(Boolean);
const key = (item) => item && JSON.stringify([item.item_name, ...['', 'additional_'].flatMap((p) => [item[`${p}potential_option_grade`], options(item, p)])]);

// other를 주면 거기에 없는 옵션을 강조한다.
function potential(label, prefix, item, other) {
  const grade = item[`${prefix}potential_option_grade`];
  const lines = options(item, prefix);
  const same = other && options(other, prefix);
  return `<section class="pot ${GRADES[grade] ?? 'none'}">
<h4>${label}<b>${esc(grade ?? '없음')}</b></h4>
${lines.length ? `<ul>${lines.map((o) => `<li${same && !same.includes(o) ? ' class="diff"' : ''}>${esc(o)}</li>`).join('')}</ul>` : ''}</section>`;
}

function itemBody(slot, item, other) {
  if (!item) return `<h3><span><small>${slot}</small>미장착</span></h3>`;
  return `<h3><img src="${esc(item.item_icon)}" alt=""><span><small>${slot}</small>${esc(item.item_name)}</span></h3>
${potential('잠재', '', item, other)}
${potential('에디셔널', 'additional_', item, other)}`;
}

const find = (equipment, slot) => equipment.find((i) => i.item_equipment_slot === slot);

// 전일 데이터는 다음날 오전 2시(KST)부터 조회되므로 2시간을 뺀 날짜의 전날부터 센다.
const dates = Array.from({ length: DAYS }, (_, i) =>
  new Date(Date.now() + (9 - 2 - 24 * (i + 1)) * 3600e3).toISOString().slice(0, 10));
const label = (date) => `${+date.slice(5, 7)}월 ${+date.slice(8)}일`;
const changes = Object.fromEntries(dates.map((d) => [d, 0]));

const rows = [];
const current = []; // mockup.mjs가 쓰는 현재 장비
for (const name of NAMES) {
  const { ocid } = await api('id', { character_name: name });
  const { character_class, item_equipment: now } = await api('character/item-equipment', { ocid });
  const { final_stat } = await api('character/stat', { ocid });
  current.push({ name, character_class, final_stat, equipment: now });
  const past = [];
  for (const date of dates) past.push([date, (await api('character/item-equipment', { ocid, date })).item_equipment ?? []]);

  const cells = SLOTS.map((slot) => {
    const item = find(now, slot);
    const history = past.map(([date, equipment]) => {
      const old = find(equipment, slot);
      if (!equipment.length) return `<div class="past" data-date="${date}" hidden>${label(date)} 기록 없음</div>`;
      if (key(old) === key(item)) return `<div class="past" data-date="${date}" hidden>${label(date)}과 같음</div>`;
      changes[date]++;
      return `<div class="past changed" data-date="${date}" hidden><strong>${label(date)} 장비</strong>${itemBody(slot, old, item)}</div>`;
    });
    return `<div class="item" data-slot="${slot}">${itemBody(slot, item)}${history.join('')}</div>`;
  });
  rows.push(`<article><h2>${esc(name)}<small>${esc(character_class ?? '')}</small></h2><div class="items">${cells.join('')}</div></article>`);
}

const updated = new Date().toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', dateStyle: 'medium', timeStyle: 'short' });

await mkdir('dist', { recursive: true });
await writeFile('current.json', JSON.stringify(current));
await writeFile('dist/index.html', `<!doctype html>
<html lang="ko">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>무보엠 대시보드</title>
<style>
:root { color-scheme: dark; --rare: #6cc4ff; --epic: #c39bff; --unique: #ffcc4d; --legendary: #a5e34a; --none: #8a93a3; }
* { box-sizing: border-box; margin: 0; }
body { background: #14171d; color: #e8ebf0; font: 15px/1.5 system-ui, "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", sans-serif; max-width: 1200px; margin: auto; padding: 24px 16px; word-break: keep-all; }
header, footer { color: #a3abb8; font-size: 13px; }
h1 { color: #e8ebf0; font-size: 22px; }
article { margin: 20px 0; }
h2 { font-size: 18px; margin-bottom: 8px; }
small { color: #a3abb8; font-size: 13px; font-weight: 400; }
h2 small { margin-left: 8px; }
.items { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
.item { background: #1d222b; border-radius: 8px; padding: 14px; }
h3 { display: flex; align-items: center; gap: 10px; font-size: 15px; min-height: 46px; margin-bottom: 10px; }
h3 small { display: block; }
h3 img { width: 36px; height: 36px; object-fit: contain; }
.pot { padding: 8px 0; border-top: 1px solid #2e3541; }
h4 { display: flex; justify-content: space-between; font-size: 13px; font-weight: 400; color: #a3abb8; }
h4 b { color: var(--g); }
ul { list-style: none; padding: 0; }
.rare { --g: var(--rare); } .epic { --g: var(--epic); } .unique { --g: var(--unique); } .legendary { --g: var(--legendary); } .none { --g: var(--none); }
nav { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 14px; }
button, select { font: inherit; color: #e8ebf0; background: #1d222b; border: 1px solid #3a4250; border-radius: 6px; padding: 6px 12px; cursor: pointer; }
button[aria-pressed=true] { background: #e8ebf0; color: #14171d; }
.past { margin-top: 8px; padding-top: 10px; border-top: 2px solid #3a4250; color: #a3abb8; font-size: 13px; }
.changed { border-color: var(--unique); color: inherit; font-size: inherit; }
.changed strong { color: var(--unique); font-size: 13px; }
.diff { color: var(--unique); }
main.by-slot { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 0 12px; }
.by-slot .items { grid-template-columns: 1fr; }
[hidden] { display: none; }
@media (max-width: 760px) { .items { grid-template-columns: 1fr; } h3 { min-height: 0; } }
</style>
<header><h1>무보엠 대시보드</h1>${esc(updated)} 기준, 현재 착용 장비
<nav>
${['사람별', ...SLOTS].map((v, i) => `<button data-view="${i ? v : ''}" aria-pressed="${!i}">${v}</button>`).join('')}
<select aria-label="비교할 날짜"><option value="">날짜 비교 안 함</option>${dates.map((d) => `<option value="${d}">${label(d)}과 비교 (${changes[d] ? `${changes[d]}곳 다름` : '변화 없음'})</option>`).join('')}</select>
</nav></header>
<main>${rows.join('\n')}</main>
<footer>Data based on NEXON Open API</footer>
<script>
const $ = (q) => document.querySelectorAll(q);
$('button').forEach((b) => b.onclick = () => {
  $('button').forEach((x) => x.setAttribute('aria-pressed', x === b));
  document.querySelector('main').classList.toggle('by-slot', b.dataset.view);
  $('.item').forEach((i) => i.hidden = b.dataset.view && i.dataset.slot !== b.dataset.view);
});
const select = document.querySelector('select');
select.onchange = () => $('.past').forEach((p) => p.hidden = p.dataset.date !== select.value);
select.value = '';
</script>
</html>
`);
console.log(`dist/index.html 생성 완료 (${NAMES.length}명)`);
