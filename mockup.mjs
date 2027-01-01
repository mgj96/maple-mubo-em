// 해방무기 랭킹 화면 목업. build.mjs가 남긴 current.json으로 dist/mockup.html을 만든다.
import { readFile, writeFile } from 'node:fs/promises';

const people = JSON.parse(await readFile('current.json', 'utf8'));
const GRADES = { 레어: 'rare', 에픽: 'epic', 유니크: 'unique', 레전드리: 'legendary' };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

// 점수: 옵션 1%당 공격력(마법 직업은 마력) 3점, 보공·데미지·방무·주스탯·올스탯 1점
function points(line, stat) {
  const [, name, value] = line.match(/^(.+?)\s*:?\s*\+(\d+)%$/) ?? [];
  if (name === (stat === 'INT' ? '마력' : '공격력')) return value * 3;
  return ['보스 몬스터 데미지', '보스 몬스터 공격 시 데미지', '데미지', '몬스터 방어율 무시', stat, '올스탯'].includes(name) ? +value : 0;
}

const options = (item, prefix) => [1, 2, 3].map((n) => item[`${prefix}potential_option_${n}`]).filter(Boolean);
const score = (item, prefix, stat) => options(item, prefix).reduce((sum, line) => sum + points(line, stat), 0);

function potential(label, item, prefix, stat) {
  const grade = item[`${prefix}potential_option_grade`];
  return `<section class="${GRADES[grade] ?? 'none'}"><h4>${label} <b>${esc(grade ?? '없음')}</b></h4><ul>${options(item, prefix).map((line) => {
    const p = stat && points(line, stat);
    return `<li${stat && !p ? ' class="miss"' : ''}>${esc(line)}${p ? `<i>${p}</i>` : ''}</li>`;
  }).join('')}</ul></section>`;
}

// 무기의 보공 합계: 잠재 + 에디셔널 + 추옵
const bossDamage = (item) => [...options(item, ''), ...options(item, 'additional_')]
  .reduce((sum, line) => sum + +(line.match(/^보스 몬스터 (?:공격 시 )?데미지\s*:?\s*\+(\d+)%$/)?.[1] ?? 0), +(item.item_add_option?.boss_damage ?? 0));

function addOption(item, stat) {
  const a = item.item_add_option ?? {};
  return [[stat, a[stat.toLowerCase()]], stat === 'INT' ? ['마력', a.magic_power] : ['공격력', a.attack_power],
    ['보공', a.boss_damage, '%'], ['데미지', a.damage, '%'], ['올스탯', a.all_stat, '%']]
    .filter(([, v]) => +v).map(([n, v, unit = '']) => `${n} +${v}${unit}`).join(', ');
}

const ranked = people.map((p) => {
  const stats = ['STR', 'DEX', 'INT', 'LUK'].map((n) => [n, +p.final_stat.find((s) => s.stat_name === n).stat_value]);
  const stat = stats.sort((a, b) => b[1] - a[1])[0][0];
  const weapon = p.equipment.find((i) => i.item_equipment_slot === '무기');
  const liberated = /^(제네시스|데스티니) /.test(weapon?.item_name ?? '');
  return { ...p, stat, weapon, liberated, boss: weapon ? bossDamage(weapon) : 0, total: weapon ? score(weapon, '', stat) + score(weapon, 'additional_', stat) : 0 };
}).sort((a, b) => b.liberated - a.liberated || b.total - a.total);
const best = Math.max(...ranked.map((p) => p.total), 1);

const place = (p, by) => 1 + ranked.filter((o) => o.liberated && o[by] > p[by]).length;
const row = ({ name, character_class, stat, weapon, liberated, boss, total }) => `<li class="row${liberated ? '' : ' not-yet'}">
<div class="rank">${liberated ? place({ total }, 'total') : '미해방'}</div>
<div class="who"><h2>${esc(name)}<small>${esc(character_class)}</small></h2>${weapon ? `<p><img src="${esc(weapon.item_icon)}" alt="">${esc(weapon.item_name)}</p>
<small>추옵 ${addOption(weapon, stat) || '없음'}</small>` : '무기 미장착'}</div>
${weapon ? potential('잠재', weapon, '', stat) + potential('에디셔널', weapon, 'additional_', stat) : '<div></div><div></div>'}
<div class="score"><strong>${total}</strong>점<div class="bar"><div style="width:${total / best * 100}%"></div></div>
<p class="boss${liberated && place({ boss }, 'boss') === 1 ? ' top' : ''}">보공 ${liberated ? `${place({ boss }, 'boss')}등 ` : ''}+${boss}%급</p></div>
</li>`;

const gear = ({ name, equipment }) => `<article><h3>${esc(name)}</h3><div class="items">${equipment.filter((i) => i.item_equipment_slot !== '무기').map((i) =>
  `<div class="item" data-q="${esc(`${i.item_equipment_slot} ${i.item_name}`)}"><p><img src="${esc(i.item_icon)}" alt=""><span><small>${esc(i.item_equipment_slot)}</small><br>${esc(i.item_name)}</span></p>${potential('잠재', i, '')}${potential('에디셔널', i, 'additional_')}</div>`).join('')}</div></article>`;

const updated = new Date().toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', dateStyle: 'medium', timeStyle: 'short' });

await writeFile('dist/mockup.html', `<!doctype html>
<html lang="ko">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>해방무기 랭킹 (목업)</title>
<style>
:root { color-scheme: dark; --rare: #6cc4ff; --epic: #c39bff; --unique: #ffcc4d; --legendary: #a5e34a; --none: #8a93a3; }
* { box-sizing: border-box; margin: 0; }
body { background: #14171d; color: #e8ebf0; font: 15px/1.45 system-ui, "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", sans-serif; max-width: 1200px; margin: auto; padding: 24px 16px; word-break: keep-all; }
header, footer, small { color: #a3abb8; font-size: 13px; font-weight: 400; }
h1 { color: #e8ebf0; font-size: 22px; }
ol, ul { list-style: none; padding: 0; }
ol { margin: 16px 0 32px; }
.row { display: grid; grid-template-columns: 56px 1.3fr 1.2fr 1.2fr 130px; gap: 16px; align-items: center; background: #1d222b; border-radius: 8px; padding: 12px 16px; margin-bottom: 8px; }
.rank { font-size: 28px; font-weight: 700; text-align: center; }
.row:first-child .rank, .row:first-child .score strong { color: var(--unique); }
.not-yet .rank { font-size: 13px; font-weight: 400; color: #a3abb8; }
h2 { font-size: 17px; } h2 small { margin-left: 8px; }
p { display: flex; align-items: center; gap: 8px; }
img { width: 32px; height: 32px; object-fit: contain; }
h4 { font-size: 13px; font-weight: 400; color: #a3abb8; } h4 b { color: var(--g); }
.rare { --g: var(--rare); } .epic { --g: var(--epic); } .unique { --g: var(--unique); } .legendary { --g: var(--legendary); } .none { --g: var(--none); }
li i { float: right; font-style: normal; font-variant-numeric: tabular-nums; color: #a3abb8; }
.miss { color: #78818f; }
.score { text-align: right; } .score strong { font-size: 24px; margin-right: 2px; }
.bar { height: 4px; background: #2e3541; border-radius: 2px; margin-top: 4px; } .bar div { height: 100%; background: #e8ebf0; border-radius: 2px; margin-left: auto; }
.boss { justify-content: flex-end; margin-top: 6px; font-size: 13px; color: #a3abb8; } .boss.top { color: var(--unique); font-weight: 700; }
.find { display: flex; flex-wrap: wrap; gap: 8px; margin: 10px 0 16px; }
button, input { font: inherit; color: #e8ebf0; background: #1d222b; border: 1px solid #3a4250; border-radius: 6px; padding: 6px 12px; }
button { cursor: pointer; } input { flex: 1; min-width: 200px; }
article { margin: 16px 0; } h3 { font-size: 16px; margin-bottom: 6px; }
#gear { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 0 12px; } .items { display: grid; gap: 8px; }
.item { background: #1d222b; border-radius: 8px; padding: 12px; } .item section { margin-top: 8px; }
[hidden] { display: none; }
@media (max-width: 860px) { .row { grid-template-columns: 48px 1fr 112px; gap: 10px; } .row section { grid-column: 1 / -1; } .score { grid-area: 1 / 3; } }
</style>
<header><h1>해방무기 랭킹</h1>${esc(updated)} 기준, 현재 착용 무기. 점수는 옵션 1%당 공격력(마법 직업은 마력) 3점, 보공·데미지·방무·주스탯·올스탯 1점이며 추옵은 넣지 않았습니다. 보공 등수는 잠재·에디셔널·추옵의 보공을 더한 값으로 매깁니다.</header>
<main><ol>${ranked.map(row).join('\n')}</ol>
<h2>다른 부위 찾기</h2>
<div class="find"><input type="search" placeholder="부위나 아이템 이름 (예: 모자, 반지)" aria-label="다른 부위 검색">${['보조무기', '엠블렘'].map((s) => `<button>${s}</button>`).join('')}</div>
<div id="gear">${ranked.map(gear).join('\n')}</div></main>
<footer>Data based on NEXON Open API</footer>
<script>
const input = document.querySelector('input');
input.oninput = () => {
  const q = input.value.trim();
  document.querySelectorAll('.item').forEach((i) => i.hidden = !q || !i.dataset.q.includes(q));
  document.querySelectorAll('article').forEach((a) => a.hidden = !a.querySelector('.item:not([hidden])'));
};
document.querySelectorAll('button').forEach((b) => b.onclick = () => { input.value = input.value === b.textContent ? '' : b.textContent; input.oninput(); });
input.value = '';
input.oninput();
</script>
</html>
`);
