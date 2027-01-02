// 장비 상세: 게임의 아이템 창처럼 별, 이름, 스탯, 추가옵션, 잠재, 에디셔널을 구역으로 나눠 보여 준다.
import { esc, num, GRADES, gearPart, flameText } from './score.js';

const OPTIONS = { str: 'STR', dex: 'DEX', int: 'INT', luk: 'LUK', max_hp: '최대 HP', max_mp: '최대 MP', max_hp_rate: '최대 HP', max_mp_rate: '최대 MP', attack_power: '공격력', magic_power: '마력', armor: '방어력', speed: '이동속도', jump: '점프력',
  boss_damage: '보스 몬스터 데미지', ignore_monster_armor: '몬스터 방어율 무시', damage: '데미지', all_stat: '올스탯' };
const unit = (key) => (/rate|all|boss|ignore|damage/.test(key) ? '%' : '');
// 스탯 괄호 안의 몫: [이름, 색, 값]
const PARTS = [['기본', 'base', (i) => i.parts?.base], ['추옵', 'add', (i) => i.add], ['주문서', 'etc', (i) => i.parts?.etc], ['스타포스', 'star', (i) => i.parts?.star], ['익셉셔널', 'ex', (i) => i.parts?.ex]];
// 착용 레벨에 따른 스타포스 최대치
const maxStar = (level) => (level < 95 ? 5 : level < 108 ? 8 : level < 118 ? 10 : level < 128 ? 15 : level < 138 ? 20 : 30);
const stars = (i) => (i.star ? `<p class="stars" role="img" aria-label="스타포스 ${i.star}성">${Array.from({ length: Math.ceil(Math.max(i.star, maxStar(i.base.level)) / 5) }, (_, g) => `<span>${Array.from({ length: 5 }, (_, n) => (g * 5 + n < i.star ? '★' : g * 5 + n < maxStar(i.base.level) ? '<s>★</s>' : '')).join('')}</span>`).join('')}</p>` : '');
const block = (kind, mark, title, lines) => `<section class="opt ${kind}"><h4><i>${mark}</i>${title}</h4><ul>${lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul></section>`;
const potential = (title, grade, lines) => (grade ? block(GRADES[grade] ?? 'none', { 레어: 'R', 에픽: 'E', 유니크: 'U', 레전드리: 'L' }[grade] ?? '?', `${title} : ${esc(grade)}`, lines) : '');

export function itemView(i, p) {
  const keys = Object.keys(OPTIONS).filter((k) => +i.total?.[k]), used = PARTS.filter(([, , of]) => keys.some((k) => +of(i)?.[k]));
  const stat = (k) => {
    const mine = PARTS.map(([, css, of]) => [css, +of(i)?.[k] || 0]).filter(([, v]) => v);
    const split = mine.length > 1 || (mine[0] && mine[0][0] !== 'base') ? ` <span>(${mine.map(([css, v], n) => `<b class="${css}">${n || css !== 'base' ? '+' : ''}${v.toLocaleString('ko-KR')}</b>`).join(' ')})</span>` : '';
    return `<li${OPTIONS[k].length > 6 ? ' class="wide"' : ''}><span>${OPTIONS[k]}</span><span>+${(+i.total[k]).toLocaleString('ko-KR')}${unit(k)}${split}</span></li>`;
  };
  const flame = Object.keys(OPTIONS).filter((k) => +i.add?.[k]).map((k) => `${OPTIONS[k]} +${i.add[k]}${unit(k)}`);
  return `<article class="item ${GRADES[i.grade] ?? 'none'}">${stars(i)}<h3>${esc(i.name)}</h3>
<div class="top"><img src="${esc(i.icon)}" alt=""><div>${p.preset ? `<small>환산 기여</small><strong>${num(gearPart(p, p.preset, (o) => o === i))}</strong>` : ''}<p class="need">${i.base.level ? `요구 레벨 <b>Lv. ${i.base.level}</b> ` : ''}<em>${esc(i.part ?? i.slot)}</em></p></div></div>
<section>${used.length > 1 ? `<p class="key">${used.map(([name, css]) => `<b class="${css}">${name}</b>`).join('')}</p>` : ''}<ul class="stats">${keys.map(stat).join('')}</ul>
${i.scroll || i.left ? `<p class="need">주문서 강화 ${i.scroll}회${i.left === undefined ? '' : ` (잔여 ${i.left}회, 복구 가능 ${i.lost}회)`}</p>` : ''}</section>
${flame.length ? block('flame', '추', `추가옵션${/^무기/.test(i.slot) ? ` : ${esc(flameText(p, i))}` : ''}`, flame) : ''}${potential('잠재능력', i.grade, i.pot)}${potential('에디셔널 잠재능력', i.addGrade, i.addPot)}${i.soul ? block('soul', '소', '소울', [i.soul]) : ''}</article>`;
}
export const ITEM_STYLE = `
.specs, .detail { height: 760px; } @media (max-width: 960px) { .specs { height: auto; } .detail { height: auto; min-height: 760px; } }
.item { padding: 12px 14px; border: 1px solid #55606f; border-radius: 6px; background: #262d37; font-size: 13px; line-height: 1.42; color: #fff; word-break: keep-all; } .item > * + * { margin-top: 7px; } .item small { color: #b4bdca; }
.stars { display: flex; flex-wrap: wrap; justify-content: center; gap: 0 9px; max-width: 245px; margin: auto; font-size: 13px; line-height: 1.25; color: #ffd21f; } .stars s { text-decoration: none; color: #5b6573; }
.item h3 { font-size: 17px; line-height: 1.3; text-align: center; } .top { display: flex; gap: 12px; } .top img { width: 64px; height: 64px; padding: 8px; border: 3px solid var(--g); border-radius: 6px; background: #c9d0d8; object-fit: contain; image-rendering: pixelated; }
.top div { flex: 1; display: grid; justify-items: end; align-content: space-between; grid-template-columns: 1fr; } .top small { line-height: 1; } .top strong { font-size: 24px; line-height: 1; } .top em { display: inline-block; margin-left: 6px; padding: 1px 10px; border-radius: 10px; background: #46505e; font-style: normal; font-size: 12px; }
.need { color: #b4bdca; } .top .need { font-size: 12px; } .need b { color: #fff; font-weight: 400; } .item section { padding-top: 7px; border-top: 1px dashed #55606f; } .key { display: flex; gap: 12px; margin-bottom: 4px; font-size: 12px; }
.key b::before { content: ""; display: inline-block; width: 8px; height: 8px; margin-right: 4px; background: currentColor; } .item .base { color: #fff; } .item .add { color: #7df07a; } .item .etc { color: #a9b6ff; } .item .star { color: #ffd21f; } .item .ex { color: #ff9a8a; }
.stats li { display: grid; grid-template-columns: 74px 1fr; } .stats b { font-weight: 400; } .stats .wide { grid-template-columns: auto 1fr; column-gap: 8px; }
.opt { --c: var(--g); } .opt.flame { --c: #7df07a; } .opt.soul { --c: #7fd6ff; } .item .opt h4 { display: flex; align-items: center; gap: 6px; font-size: 13px; font-weight: 700; color: var(--c); } .opt i { float: none; display: grid; place-items: center; width: 17px; height: 17px; border-radius: 4px; background: var(--c); color: #14171d; font-size: 11px; font-weight: 900; font-style: normal; }
.opt li { position: relative; padding-left: 23px; } .opt li::before { content: ""; position: absolute; left: 6px; top: .6em; width: 5px; height: 5px; background: var(--c); }
`;
