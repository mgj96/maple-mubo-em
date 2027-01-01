// 배포된 data.json을 읽어 무기 환산 점수, 추옵 등급, 순위를 계산한다.
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
export const sum = (list, f) => list.reduce((total, x) => total + f(x), 0);
export const num = (n) => Math.round(n).toLocaleString('ko-KR');
export const GRADES = { 레어: 'rare', 에픽: 'epic', 유니크: 'unique', 레전드리: 'legendary' };
export const { updated, people } = await (await fetch('data.json', { cache: 'no-cache' })).json();
export const weaponOf = (gear) => gear.find((i) => i.slot === '무기');
export const percent = (line) => { const m = line.match(/^(.+?)\s*:?\s*\+(\d+)%$/); return m ? [m[1].replace('공격 시 ', ''), +m[2]] : []; };
for (const p of people) {
  p.main = ['STR', 'DEX', 'INT', 'LUK'].reduce((a, b) => (p.stat[b] > p.stat[a] ? b : a));
  p.power = p.main === 'INT' ? '마력' : '공격력';
}

// 환산 가중치: 옵션 1%(또는 1)당 주스탯. 사람이 늘거나 스펙이 바뀌어도 변하지 않는 고정값이다.
// 2027-01-01 기준 길드원 8명의 평균 스펙(주스탯 43,439, 데미지+보공 446.8%, 방무 96.6%, 크리티컬 데미지 112%)에서 구해 반올림했다.
export const WEIGHT = { damage: 80, power: 300, ignore: 50, stat: 100, flatStat: 4, flatAttack: 15, flatMagic: 16, critical: 180 };

export function convert(p, name, v) {
  if (name === p.main || name === '올스탯') return v * WEIGHT.stat;
  if (name === p.power) return v * WEIGHT.power;
  if (name === '보스 몬스터 데미지' || name === '데미지') return v * WEIGHT.damage;
  if (name === '몬스터 방어율 무시') return v * WEIGHT.ignore;
  if (name === '크리티컬 데미지') return v * WEIGHT.critical;
  return 0;
}
const flatPower = (p) => (p.power === '마력' ? WEIGHT.flatMagic : WEIGHT.flatAttack);
export function lineScore(p, line) {
  const perLevel = line.match(/9레벨 당 (\w+) \+(\d+)/);
  if (perLevel) return perLevel[1] === p.main ? Math.floor(p.level / 9) * perLevel[2] * WEIGHT.flatStat : 0;
  const flat = line.match(/^(.+?)\s*:?\s*\+(\d+)$/);
  if (flat) return flat[1] === p.power ? flat[2] * flatPower(p) : [p.main, '올스탯'].includes(flat[1]) ? flat[2] * WEIGHT.flatStat : 0;
  return convert(p, ...percent(line));
}
export const addLines = (p, i) => [[p.main, i.add?.[p.main.toLowerCase()], '', (v) => v * WEIGHT.flatStat],
  [p.power, i.add?.[p.power === '마력' ? 'magic_power' : 'attack_power'], '', (v) => v * flatPower(p)],
  ['보공', i.add?.boss_damage, '%', (v) => convert(p, '데미지', v)], ['데미지', i.add?.damage, '%', (v) => convert(p, '데미지', v)],
  ['올스탯', i.add?.all_stat, '%', (v) => convert(p, '올스탯', v)]]
  .filter(([, v]) => +v).map(([n, v, unit, f]) => [`${n} +${v}${unit}`, f(+v)]);
export const addScore = (p, i) => sum(addLines(p, i), (l) => l[1]);
export const scoreOf = (p, i) => (i ? sum([...i.pot, ...i.addPot], (l) => lineScore(p, l)) + addScore(p, i) : 0);
// 장비 전체 점수: 모든 부위의 최종 옵션, 잠재, 에디셔널, 소울을 더한다. 세트 효과는 API의 장비 정보에 없어 뺀다.
export const itemScore = (p, i) => addScore(p, { add: i.total }) + (+i.total?.ignore_monster_armor || 0) * WEIGHT.ignore
  + sum([...i.pot, ...i.addPot, i.soul ?? ''], (l) => lineScore(p, l));

// 보스 장비 무기의 공격력(마력) 추옵: 1추가 7단계, 5추가 3단계
export function flameTier(p, i) {
  const [base, value] = p.power === '마력' ? [i.base.magic, +i.add?.magic_power] : [i.base.attack, +i.add?.attack_power];
  const grade = [1, 2, 3, 4, 5].find((g) => {
    const step = 8 - g;
    return value === Math.ceil(base * (Math.floor(i.base.level / 40) + 1) * step * 1.1 ** (step - 3) / 100);
  });
  return grade ? `${grade}추` : value ? '추옵 단계 모름' : '공격력 추옵 없음';
}
// 공격력을 뺀 나머지 추옵을 보공 %로 바꾼 값. 보공과 데미지는 1:1이다.
export const flamePercent = (p, i) => +(i.add?.boss_damage ?? 0) + +(i.add?.damage ?? 0)
  + (+(i.add?.[p.main.toLowerCase()] ?? 0) * WEIGHT.flatStat + +(i.add?.all_stat ?? 0) * WEIGHT.stat) / WEIGHT.damage;
export const flameText = (p, i) => `${flameTier(p, i)} +${Math.round(flamePercent(p, i))}%급`;

for (const p of people) {
  p.presetScores = p.presets.map((gear) => sum(gear, (i) => itemScore(p, i)));
  p.bestPreset = p.presetScores.indexOf(Math.max(...p.presetScores)) + 1;
  p.preset = p.bestPreset; // 장비창에서 보고 있는 프리셋 (0은 현재 착용)
  p.gear = p.presets[p.bestPreset - 1];
  p.weapon = weaponOf(p.gear) ?? { name: '무기 미장착', icon: '', star: 0, base: {}, pot: [], addPot: [] };
  p.liberated = /^(제네시스|데스티니) /.test(p.weapon.name);
}

// 비교 방식: 무기 기준이면 해방무기만 순위에 넣고, 전체 장비 기준이면 모두 넣는다.
export let byGear, best;
export function compare(gear) {
  byGear = gear;
  for (const p of people) {
    p.total = gear ? p.presetScores[p.bestPreset - 1] : scoreOf(p, p.weapon);
    p.ranked = gear || p.liberated;
  }
  people.sort((a, b) => b.ranked - a.ranked || b.total - a.total);
  best = Math.max(1, ...people.map((p) => p.total));
}
export const place = (p) => 1 + people.filter((o) => o.ranked && Math.round(o.total) > Math.round(p.total)).length;

export const FORMULA = `<details class="formula"><summary>환산 측정 공식 보기</summary>
<p>순위는 가장 센 프리셋으로 매깁니다. 무기 기준은 그 프리셋 무기의 잠재·에디셔널·추옵에, 전체 장비 기준은 모든 부위의 최종 옵션·잠재·에디셔널·소울에 아래 점수를 곱해 모두 더한 값입니다. 점수는 누구에게나 똑같은 고정값이라, 다른 사람의 스펙이나 인원이 바뀌어도 변하지 않습니다.</p>
<table><tr><th>옵션</th><th>점수</th></tr>${[
  ['보공·데미지 1%', WEIGHT.damage], ['공격력 1% (마법 직업은 마력)', WEIGHT.power], ['방무 1%', WEIGHT.ignore], ['주스탯·올스탯 1%', WEIGHT.stat],
  ['추옵 주스탯 1', WEIGHT.flatStat], ['추옵 공격력 1', WEIGHT.flatAttack], ['추옵 마력 1', WEIGHT.flatMagic], ['크리티컬 데미지 1%', WEIGHT.critical],
].map(([name, w]) => `<tr><td>${name}</td><td>${w}</td></tr>`).join('')}</table>
<p>1점은 주스탯 1과 같은 화력입니다. 부스탯·크리티컬 확률·HP 옵션은 0점입니다.</p>
<p>가장 센 프리셋은 전체 장비 점수가 가장 높은 프리셋입니다. 세트 효과와 재사용 대기시간 감소는 계산에 넣지 않습니다.</p>
<p>"1추 +9%급"에서 1추는 공격력(마력) 추옵의 단계이고, +9%급은 나머지 추옵을 보공 %로 바꾼 값입니다. 보공·데미지는 1:1로 더하고, 올스탯 1%는 보공 ${WEIGHT.stat / WEIGHT.damage}%, 주스탯 ${WEIGHT.damage / WEIGHT.flatStat}은 보공 1%로 셉니다.</p>
<p>공격력 추옵 = 무기 기본 공격력 × (착용 레벨 ÷ 40의 몫 + 1) × 단계 × 1.1^(단계 − 3) ÷ 100 (올림). 1추는 7단계, 2추는 6단계, 3추는 5단계, 4추는 4단계, 5추는 3단계입니다.</p></details>`;
