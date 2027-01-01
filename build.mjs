// 네 캐릭터의 무기·보조무기·엠블렘 잠재를 조회해 dist/index.html 한 장을 만든다.
import { mkdir, writeFile } from 'node:fs/promises';

const NAMES = ['넌대체왜', '든늑', '머하냐진짜아', '곱슬죠아'];
const SLOTS = ['무기', '보조무기', '엠블렘'];
const GRADES = { 레어: 'rare', 에픽: 'epic', 유니크: 'unique', 레전드리: 'legendary' };

async function api(path, params) {
  const res = await fetch(`https://open.api.nexon.com/maplestory/v1/${path}?${new URLSearchParams(params)}`, {
    headers: { 'x-nxopen-api-key': process.env.NEXON_API_KEY },
  });
  if (!res.ok) throw new Error(`${path} ${JSON.stringify(params)}: HTTP ${res.status} ${await res.text()}`);
  return res.json();
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

function potential(label, grade, options) {
  const lines = options.filter(Boolean);
  return `<section class="pot ${GRADES[grade] ?? 'none'}">
<h4>${label}<b>${esc(grade ?? '없음')}</b></h4>
${lines.length ? `<ul>${lines.map((o) => `<li>${esc(o)}</li>`).join('')}</ul>` : ''}</section>`;
}

function itemCell(slot, item) {
  if (!item) return `<div class="item"><h3><small>${slot}</small>미장착</h3></div>`;
  return `<div class="item">
<h3><img src="${esc(item.item_icon)}" alt=""><span><small>${slot}</small>${esc(item.item_name)}</span></h3>
${potential('잠재', item.potential_option_grade, [item.potential_option_1, item.potential_option_2, item.potential_option_3])}
${potential('에디셔널', item.additional_potential_option_grade, [item.additional_potential_option_1, item.additional_potential_option_2, item.additional_potential_option_3])}
</div>`;
}

const rows = [];
for (const name of NAMES) {
  const { ocid } = await api('id', { character_name: name });
  const { character_class, item_equipment } = await api('character/item-equipment', { ocid });
  const cells = SLOTS.map((slot) => itemCell(slot, item_equipment.find((i) => i.item_equipment_slot === slot)));
  rows.push(`<article><h2>${esc(name)}<small>${esc(character_class ?? '')}</small></h2><div class="items">${cells.join('')}</div></article>`);
}

const updated = new Date().toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', dateStyle: 'medium', timeStyle: 'short' });

await mkdir('dist', { recursive: true });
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
@media (max-width: 760px) { .items { grid-template-columns: 1fr; } h3 { min-height: 0; } }
</style>
<header><h1>무보엠 대시보드</h1>${esc(updated)} 기준, 현재 착용 장비</header>
<main>${rows.join('\n')}</main>
<footer>Data based on NEXON Open API</footer>
</html>
`);
console.log(`dist/index.html 생성 완료 (${NAMES.length}명)`);
