// 배포된 data.json을 읽어 무기 환산 점수, 추옵 등급, 순위를 계산한다.
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
export const sum = (list, f) => list.reduce((total, x) => total + f(x), 0);
export const num = (n) => Math.round(n).toLocaleString('ko-KR');
export const GRADES = { 레어: 'rare', 에픽: 'epic', 유니크: 'unique', 레전드리: 'legendary' };
export const { updated, people: everyone } = await (await fetch('data.json', { cache: 'no-cache' })).json();
export let people = [...everyone]; // 명단에서 고른 사람들, 순위순
export const choose = (test) => { people = everyone.filter(test); };
export const weaponOf = (gear) => gear.find((i) => i.slot === '무기');
export const percent = (line) => { const m = line.match(/^(.+?)\s*:?\s*\+(\d+)%$/); return m ? [m[1].replace('공격 시 ', ''), +m[2]] : []; };

// 환산 가중치: 옵션 1%(또는 1)당 주스탯. 사람이 늘거나 스펙이 바뀌어도 변하지 않는 고정값이다.
// 2027-01-01 기준 캐릭터 8명의 평균 스펙(주스탯 43,439, 데미지+보공 446.8%, 방무 96.6%)에서 구해 반올림했다.
export const WEIGHT = { damage: 80, power: 300, ignore: 50, stat: 100, flatStat: 4, flatAttack: 15, flatMagic: 16 };

export function convert(p, name, v) {
  if (name === p.main || name === '올스탯') return v * WEIGHT.stat;
  if (name === p.power) return v * WEIGHT.power;
  if (name === '보스 몬스터 데미지' || name === '데미지') return v * WEIGHT.damage;
  if (name === '몬스터 방어율 무시') return v * WEIGHT.ignore;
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

// 세트 효과 [세트 이름, 해당 장비, { 개수: 효과 }]. 수치는 넥슨 API의 세트 효과 정보 그대로다.
// 제네시스 무기는 방어구 세트를 3개 이상 갖췄을 때 1개로 센다.
const armorSet = (name, tiers) => [name, new RegExp(`^${name}`), tiers, true];
const SETS = [
  ['보스 장신구', /^(응축된 힘의 결정석|블랙빈 마크|파풀라투스 마크|아쿠아틱 레터 눈장식|데아 시두스 이어링|실버블라썸 링|고귀한 이피아의 반지|가디언 엔젤 링|도미네이터 펜던트|매커네이터 펜던트|(카오스 )?혼테일의 목걸이|골든 클로버 벨트|분노한 자쿰의 벨트|로얄 블랙메탈 숄더|핑크빛 성배|영생의 돌|크리스탈 웬투스 뱃지)$/,
    { 3: { 올스탯: 10, 공마: 5 }, 5: { 올스탯: 10, 공마: 5 }, 7: { 올스탯: 10, 공마: 10, 방무: 10 }, 9: { 올스탯: 15, 공마: 10, 보공: 10 } }],
  ['여명의 보스', /^(트와일라이트 마크|에스텔라 이어링|데이브레이크 펜던트|여명의 가디언 엔젤 링)$/,
    { 2: { 올스탯: 10, 공마: 10, 보공: 10 }, 3: { 올스탯: 10, 공마: 10 }, 4: { 올스탯: 10, 공마: 10, 방무: 10 } }],
  ['칠흑의 보스', /^(루즈 컨트롤 머신 마크|마력이 깃든 안대|몽환의 벨트|고통의 근원|커맨더 포스 이어링|거대한 공포|저주받은 .+ 마도서|미트라의 분노.*|블랙 하트|컴플리트 언더컨트롤|창세의 뱃지)$/,
    { 2: { 올스탯: 10, 공마: 10, 보공: 10 }, 3: { 올스탯: 10, 공마: 10, 방무: 10 }, 4: { 올스탯: 15, 공마: 15, 크뎀: 5 }, 5: { 올스탯: 15, 공마: 15, 보공: 10 }, 6: { 올스탯: 15, 공마: 15, 방무: 10 },
      7: { 올스탯: 15, 공마: 15, 크뎀: 5 }, 8: { 올스탯: 15, 공마: 15, 보공: 10 }, 9: { 올스탯: 15, 공마: 15, 크뎀: 5 }, 10: { 올스탯: 20, 공마: 20, 보공: 10 } }],
  armorSet('도전자의', { 2: { 올스탯: 20, 공마: 20 }, 3: { 공마: 20, 방무: 10 }, 4: { 올스탯: 30, 공마: 20, 보공: 10 }, 5: { 공마: 25, 보공: 10 }, 6: { 공마: 30, 방무: 10 }, 7: { 공마: 30, 보공: 10 }, 8: { 공마: 30, 방무: 10 } }),
  armorSet('아케인셰이드', { 2: { 공마: 30, 보공: 10 }, 3: { 공마: 30, 방무: 10 }, 4: { 올스탯: 50, 공마: 35, 보공: 10 }, 5: { 공마: 40, 보공: 10 }, 6: { 공마: 30 }, 7: { 공마: 30, 방무: 10 } }),
  armorSet('에테르넬', { 2: { 공마: 40, 보공: 10 }, 3: { 올스탯: 50, 공마: 40, 보공: 10 }, 4: { 공마: 40, 보공: 10 }, 5: { 공마: 40, 방무: 20 }, 6: { 공마: 40, 보공: 15 }, 7: { 올스탯: 50, 공마: 40, 보공: 15 }, 8: { 공마: 40, 보공: 15 } }),
];
const worn = (gear) => gear.filter((i) => i.slot !== '예비 특수 반지');
export const setCounts = (gear) => SETS.map(([name, match, tiers, armor]) => {
  const n = worn(gear).filter((i) => match.test(i.name)).length;
  return [name, n + (armor && n >= 3 && /^제네시스 /.test(weaponOf(gear)?.name) ? 1 : 0), tiers];
}).filter(([, n]) => n > 1);

// 옵션 합계. 방무는 곱으로 쌓이므로 남는 방어율(뚫지 못한 비율)을 곱해 둔다.
const STATS = ['STR', 'DEX', 'INT', 'LUK'];
const ALIAS = { 힘: 'STR', 민첩성: 'DEX', 지력: 'INT', 운: 'LUK', '모든 능력치': '올스탯', '공격력과 마력': '공마', '보스 몬스터 데미지': '보공', '보스 몬스터 공격 시 데미지': '보공', '크리티컬 데미지': '크뎀', '크리티컬 확률': '크확', '몬스터 방어율 무시': '방무', '방어율 무시': '방무' };
const TOTAL = { str: 'STR', dex: 'DEX', int: 'INT', luk: 'LUK', all_stat: '올스탯%', attack_power: '공격력', magic_power: '마력', boss_damage: '보공', damage: '데미지', ignore_monster_armor: '방무' };
function adder() {
  const e = { 방어: 1 };
  const add = (name, v) => {
    if (name.startsWith('올스탯')) STATS.forEach((s) => add(s + name.slice(3), v));
    else if (name === '공마') { add('공격력', v); add('마력', v); } else if (name === '방무') e.방어 *= 1 - v / 100;
    else e[name] = (e[name] ?? 0) + v;
  };
  return [e, add];
}
function gearEffect(p, gear) {
  const [e, add] = adder();
  for (const i of worn(gear)) {
    for (const [k, name] of Object.entries(TOTAL)) if (+i.total?.[k]) add(name, +i.total[k]);
    for (const line of [...i.pot, ...i.addPot, i.soul ?? '']) {
      const perLevel = line.match(/9레벨 당 (\w+) \+(\d+)/), m = line.match(/^(.+?)\s*:?\s*\+(\d+)(%?)$/);
      if (perLevel) add(perLevel[1], Math.floor(p.level / 9) * perLevel[2]);
      else if (m) { const name = ALIAS[m[1]] ?? m[1]; add(name + (/^(STR|DEX|INT|LUK|올스탯|공격력|마력)$/.test(name) ? m[3] : ''), +m[2]); }
    }
  }
  for (const [, n, tiers] of setCounts(gear)) for (const k in tiers) if (k <= n) for (const name in tiers[k]) add(name, tiers[k][name]);
  return e;
}
// 하이퍼스탯과 어빌리티 문구의 합계. 여기서 오르는 STR·DEX·INT·LUK에는 %가 붙지 않는다.
function textEffect(lines) {
  const [e, add] = adder();
  for (const line of lines.flatMap((l) => l.split(', '))) { const m = line.match(/^(.+?) ([\d.]+)%? 증가$/); if (m) add(ALIAS[m[1]] ?? m[1], +m[2]); }
  return e;
}

// 현재 스탯에서 지금 장비·하이퍼스탯·어빌리티의 몫을 빼고, 고른 프리셋의 몫을 더한다.
function statWith(p, gear, extra) {
  const a = gearEffect(p, p.now), b = gearEffect(p, gear), x = p.nowExtra, v = (e, k) => e[k] ?? 0;
  const gap = (k) => v(b, k) - v(a, k) + sum(extra, (e) => v(e, k)) - sum(x, (e) => v(e, k));
  const s = { ...p.stat };
  for (const k of STATS) {
    // %가 붙지 않는 스탯: 심볼(아케인 만렙, 어센틱은 포스로 계산)과 유니온 등 약 1,000
    const fixed = k === p.main ? 14200 + 20 * p.stat.어센틱포스 + 300 * Math.min(6, Math.floor((p.level - 255) / 5)) : 300;
    s[k] = ((p.stat[k] - fixed) / (1 + v(a, `${k}%`) / 100) + v(b, k) - v(a, k)) * (1 + v(b, `${k}%`) / 100) + fixed + sum(extra, (e) => v(e, k)) - sum(x, (e) => v(e, k));
  }
  for (const k of ['공격력', '마력']) s[k] = (p.stat[k] / (1 + v(a, `${k}%`) / 100) + gap(k)) * (1 + v(b, `${k}%`) / 100);
  for (const [k, name] of [['데미지', '데미지'], ['보공', '보스 몬스터 데미지'], ['크뎀', '크리티컬 데미지'], ['크확', '크리티컬 확률']]) s[name] = p.stat[name] + gap(k);
  const left = (e, list) => list.reduce((t, o) => t * o.방어, e.방어);
  s['방어율 무시'] = 100 - (100 - p.stat['방어율 무시']) * left(b, extra) / left(a, x);
  const sub = { STR: 'DEX', DEX: 'STR', INT: 'LUK', LUK: 'DEX' }[p.main];
  const fire = (t) => (4 * t[p.main] + t[sub]) * t[p.power] * (100 + t.데미지 + t['보스 몬스터 데미지']) * (135 + t['크리티컬 데미지']);
  s.전투력 = p.stat.전투력 * fire(s) / fire(p.stat);
  return s;
}
// 환산 = 기본값 + 배율 × 전투력(100만) × 방어율 300% 보스에게 들어가는 비율.
// 2027-01-01 환산주스탯 사이트(보스300, 일반 환산)의 캐릭터 8명 표시값에 맞춰 고정했다. 사이트의 실제 계산식은 공개되어 있지 않다.
export const SCOUTER = { base: 32200, rate: 167 };
const scouter = (s) => SCOUTER.base + SCOUTER.rate * s.전투력 / 1e6 * Math.max(0, 1 - 3 * (1 - s['방어율 무시'] / 100));

// 장비 하나하나의 환산: 그 부위를 뺐을 때 내려가는 환산 (세트 효과가 깨지는 것도 포함)
export const gearPart = (p, n, test) => p.results[n - 1].score - scouter(statWith(p, p.presets[n - 1].filter((i) => !test(i)), p.results[n - 1].extra));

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

export function measure(p) {
  p.main = ['STR', 'DEX', 'INT', 'LUK'].reduce((a, b) => (p.stat[b] > p.stat[a] ? b : a));
  p.power = p.main === 'INT' ? '마력' : '공격력';
  const hypers = p.hyper.presets.map(textEffect), abilities = p.ability.presets.map(textEffect);
  p.nowExtra = [hypers[p.hyper.no - 1], abilities[p.ability.no - 1]];
  // 장비 프리셋마다 하이퍼스탯·어빌리티 프리셋을 모두 대입해 가장 높은 조합을 쓴다.
  p.results = p.presets.map((gear) => hypers.flatMap((h, x) => abilities.map((a, y) => {
    const stat = statWith(p, gear, [h, a]);
    return { stat, score: scouter(stat), extra: [h, a], hyper: x + 1, ability: y + 1 };
  })).reduce((a, b) => (b.score > a.score ? b : a)));
  p.bestPreset = p.results.reduce((a, b, i, all) => (b.score > all[a].score ? i : a), 0) + 1;
  p.preset = p.bestPreset; // 장비창에서 보고 있는 프리셋 (0은 현재 착용)
  p.gear = p.presets[p.bestPreset - 1];
  p.weapon = weaponOf(p.gear) ?? { name: '무기 미장착', icon: '', star: 0, base: {}, pot: [], addPot: [] };
  p.liberated = /^(제네시스|데스티니) /.test(p.weapon.name);
  return p;
}
everyone.forEach(measure);

// 운빨지수: 해방무기의 잠재, 에디셔널, 추옵을 한 번씩 새로 돌렸을 때 지금 점수 이상이 나올 확률.
// 넥슨 공식 확률표의 무기 값이다 (2027-01-01 확인). "12/13"은 200레벨 이하 무기에서 12, 250레벨에서 13이라는 뜻이다. 점수가 0인 옵션은 적지 않아도 된다.
// 잠재: https://maplestory.nexon.com/Guide/OtherProbability/cube/black , 에디셔널: 같은 주소의 cube/addi
const four = (line, chance) => STATS.map((s) => [line.replace('*', s), chance]);
const both = (line, chance) => ['공격력', '마력'].map((s) => [line.replace('*', s), chance]);
const LEGENDARY = [...four('* +12/13%', 9.7561), ...both('* +12/13%', 4.878), ['데미지 +12/13%', 4.878], ['올스탯 +9/10%', 7.3171], ...both('* +32/32', 4.878),
  ['몬스터 방어율 무시 +35/40%', 4.878], ['몬스터 방어율 무시 +40/45%', 4.878], ['보스 몬스터 데미지 +35/40%', 9.7561], ['보스 몬스터 데미지 +40/45%', 4.878]];
const UNIQUE = [...four('* +9/10%', 11.6279), ...both('* +9/10%', 6.9768), ['데미지 +9/10%', 6.9768], ['올스탯 +6/7%', 9.3023], ['몬스터 방어율 무시 +30/35%', 6.9768], ['보스 몬스터 데미지 +30/35%', 6.9768]];
const PER = '캐릭터 기준 9레벨 당 * +';
const ADD_LEGENDARY = [...four('* +12/13%', 7.6923), ...both('* +12/13%', 5.1282), ['데미지 +12/13%', 2.5641], ['올스탯 +9/10%', 5.1282], ...four(`${PER}2/2`, 5.1282), ...both('* +32/32', 2.5641), ['몬스터 방어율 무시 +5/7%', 2.5641], ['보스 몬스터 데미지 +18/20%', 2.5641]];
const ADD_UNIQUE = [...four('* +9/10%', 6.9767), ...both('* +9/10%', 4.6512), ['데미지 +9/10%', 2.3256], ['올스탯 +6/7%', 4.6512], ...four(`${PER}1/1`, 4.6512), ['몬스터 방어율 무시 +4/6%', 2.3256], ['보스 몬스터 데미지 +12/14%', 2.3256]];
const ADD_EPIC = [...four('* +6/7%', 8.8235), ...both('* +6/7%', 5.8824), ['데미지 +6/7%', 2.9412], ['올스탯 +3/4%', 5.8824], ['몬스터 방어율 무시 +3/5%', 5.8824]];
const ADD_RARE = [...four('* +12/13', 5.6022), ...both('* +12/13', 3.7348), ...four('* +3/4%', 3.7348), ...both('* +3/4%', 1.8674), ['데미지 +3/4%', 1.8674], ['올스탯 +5/6', 5.6022]];
// 첫 줄은 항상 그 등급이고, 둘째와 셋째 줄은 적힌 확률(%)로만 그 등급이 나온다: [그 등급, 아래 등급, 둘째 줄, 셋째 줄]
const POTENTIAL = { 레전드리: [LEGENDARY, UNIQUE, 20, 5] };
const ADDITIONAL = { 레전드리: [ADD_LEGENDARY, ADD_UNIQUE, .4975, .4975], 유니크: [ADD_UNIQUE, ADD_EPIC, 1.9608, 1.9608], 에픽: [ADD_EPIC, ADD_RARE, 4.7619, 4.7619] };
// 추옵: 19종 중 서로 다른 4종이 붙고, 단계는 영원한 환생의 불꽃 확률을 따른다 (4추 29%, 3추 45%, 2추 25%, 1추 1%).
const FLAME = [[4, .29], [5, .45], [6, .25], [7, .01]];

// 확률 분포는 Map(점수 → 확률)이다.
const put = (map, score, chance) => map.set(score, (map.get(score) ?? 0) + chance);
const join = (a, b) => { const out = new Map(); for (const [x, p] of a) for (const [y, q] of b) put(out, x + y, p * q); return out; };
function linesDist(p, [high, low, second, third]) {
  const side = p.weapon.base.level >= 250 ? '$2' : '$1';
  const line = (rate) => {
    const out = new Map(); let rest = 1;
    for (const [list, share] of [[high, rate], [low, 100 - rate]]) for (const [text, chance] of list) { const q = chance * share / 1e4; rest -= q; put(out, Math.round(lineScore(p, text.replace(/(\d+)\/(\d+)/, side))), q); }
    return put(out, 0, rest);
  };
  return [100, second, third].map(line).reduce(join);
}
function flameDist(p) {
  const { level, attack, magic } = p.weapon.base, two = Math.floor(level / 40) + 1, one = level >= 250 ? 12 : Math.floor(level / 20) + 1;
  const score = (add) => Math.round(addScore(p, { add })), main = p.main.toLowerCase(), power = p.power === '마력' ? 'magic_power' : 'attack_power';
  const kinds = [(t) => score({ [main]: t * one }), ...Array(3).fill((t) => score({ [main]: t * two })), (t) => score({ [power]: Math.ceil((p.power === '마력' ? magic : attack) * two * t * 1.1 ** (t - 3) / 100) }),
    (t) => score({ boss_damage: 2 * t }), (t) => score({ damage: t }), (t) => score({ all_stat: t }), ...Array(11).fill(() => 0)];
  const picked = [new Map([[0, 1 / 3876]]), ...Array.from({ length: 4 }, () => new Map())]; // 3876 = 19종 중 4종을 고르는 가짓수
  for (const f of kinds) for (let k = 4; k; k--) for (const [s, q] of picked[k - 1]) for (const [t, chance] of FLAME) put(picked[k], s + f(t), q * chance);
  return picked[4];
}
const atLeast = (dist, s) => Math.min(1, sum([...dist].filter(([v]) => v >= s), (x) => x[1]));
export function luckOf(p) {
  const w = p.weapon, tables = [POTENTIAL[w.grade], w.addGrade ? ADDITIONAL[w.addGrade] : [[], [], 0, 0]];
  if (!p.liberated || tables.includes(undefined)) return null;
  const dist = [...tables.map((t) => linesDist(p, t)), flameDist(p)];
  const own = [...[w.pot, w.addPot].map((lines) => sum(lines, (l) => Math.round(lineScore(p, l)))), Math.round(addScore(p, w))], total = sum(own, (x) => x);
  const flame = [...dist[2]].sort((a, b) => b[0] - a[0]);
  const chance = sum([...join(dist[0], dist[1])], ([s, q]) => { let t = 0; for (const [v, c] of flame) { if (v + s < total) break; t += c; } return q * t; });
  return { chance, total, own, parts: dist.map((d, i) => atLeast(d, own[i])) };
}
export const percentText = (q) => `${q >= .1 ? Math.round(q * 100) : (q * 100).toPrecision(2)}%`;

export const oddsText = (q) => { const n = Math.round(1 / q); return n < 2 ? '거의 매번' : `약\u00a0${n < 1e4 ? num(n) : n.toLocaleString('ko-KR', { notation: 'compact', maximumFractionDigits: 0 })}번에\u00a0한\u00a0번`; };

// 비교 방식: 무기 기준('')은 해방무기만, 운빨지수('luck')은 확률을 구할 수 있는 해방무기만 순위에 넣고, 전체 장비 기준('gear')은 모두 넣는다.
export let byGear, byLuck, best;
export function compare(mode) {
  byGear = mode === 'gear'; byLuck = mode === 'luck';
  for (const p of people) {
    if (byLuck && p.luck === undefined) p.luck = luckOf(p);
    // 운빨지수는 확률이 10분의 1이 될 때마다 1000점이다. 화면에는 점수 대신 확률을 보여 준다.
    p.total = byGear ? p.results[p.bestPreset - 1].score : byLuck ? (p.luck ? -1000 * Math.log10(p.luck.chance) : 0) : scoreOf(p, p.weapon);
    p.ranked = byGear || (byLuck ? !!p.luck : p.liberated);
  }
  people.sort((a, b) => b.ranked - a.ranked || b.total - a.total);
  best = Math.max(1, ...people.map((p) => p.total));
}
export const totalText = (p) => (byLuck ? (p.luck ? `상위\u00a0${percentText(p.luck.chance)}` : '-') : num(p.total));
export const place = (p) => 1 + people.filter((o) => o.ranked && Math.round(o.total) > Math.round(p.total)).length;

export const FORMULA = `<details class="formula"><summary>환산 측정 공식 보기</summary>
<p>순위는 가장 센 프리셋으로 매깁니다. 무기 기준은 그 프리셋 무기의 잠재·에디셔널·추옵에 아래 점수를 곱해 모두 더한 값입니다. 점수는 누구에게나 똑같은 고정값이라, 다른 사람의 스펙이나 인원이 바뀌어도 변하지 않습니다.</p>
<table><tr><th>옵션</th><th>점수</th></tr>${[
  ['보공·데미지 1%', WEIGHT.damage], ['공격력 1% (마법 직업은 마력)', WEIGHT.power], ['방무 1%', WEIGHT.ignore], ['주스탯·올스탯 1%', WEIGHT.stat],
  ['추옵 주스탯 1', WEIGHT.flatStat], ['추옵 공격력 1', WEIGHT.flatAttack], ['추옵 마력 1', WEIGHT.flatMagic],
].map(([name, w]) => `<tr><td>${name}</td><td>${w}</td></tr>`).join('')}</table>
<p>1점은 주스탯 1과 같은 화력입니다. 부스탯·크리티컬 확률·HP 옵션은 0점입니다.</p>
<h4>전체 장비 기준</h4>
<p>환산 = ${num(SCOUTER.base)} + ${SCOUTER.rate} × 전투력(100만) × (1 − 300% × (1 − 방무))</p>
<p>현재 스탯에서 지금 낀 장비의 몫을 빼고 프리셋 장비의 옵션·잠재·에디셔널·소울·세트 효과를 더해 프리셋별 스탯과 전투력을 구합니다. 전투력은 (4 × 주스탯 + 부스탯) × 공격력 × (100 + 데미지 + 보공) × (135 + 크리티컬 데미지)에 비례합니다. 하이퍼스탯과 어빌리티도 프리셋을 모두 대입해 가장 높은 조합을 씁니다. 이 환산이 가장 높은 프리셋이 가장 센 프리셋입니다.</p>
<p>환산 기여는 그 부위를 뺐을 때 내려가는 환산입니다. 깨지는 세트 효과도 들어가서, 부위별 값을 더해도 전체 환산과 같지는 않습니다.</p>
<p>기본값과 배율은 2027년 1월 1일 환산주스탯 사이트(보스 300, 일반)에 표시된 캐릭터 8명의 값에 맞춰 고정한 추정값입니다. 사이트의 실제 계산식은 공개되어 있지 않아 값이 조금 다릅니다.</p>
<h4>운빨지수</h4>
<p>다른 유저와 비교한 순위가 아닙니다. "상위 1%"는 지금 해방무기의 잠재, 에디셔널, 추옵을 한 번씩 새로 돌렸을 때 지금과 같거나 더 좋은 무기 점수가 나올 확률이 1%라는 뜻입니다. 잠재, 에디셔널, 추옵 옆의 확률은 그 부분만 한 번 돌렸을 때의 확률입니다. 실제로 몇 번 돌렸는지는 알 수 없어서 넣지 않았습니다.</p>
<p>확률은 넥슨이 공개한 <a href="https://maplestory.nexon.com/Guide/OtherProbability/cube/black" target="_blank" rel="noopener">잠재능력</a>, <a href="https://maplestory.nexon.com/Guide/OtherProbability/cube/addi" target="_blank" rel="noopener">에디셔널</a>, <a href="https://maplestory.nexon.com/Guide/OtherProbability/game/gameAddOption" target="_blank" rel="noopener">추가옵션</a> 표를 씁니다. 추옵은 모두 영원한 환생의 불꽃을 썼다고 가정했습니다. 옵션이 정해져 나오는 도전자 무기처럼 해방하지 않은 무기는 뺍니다.</p>
<h4>추옵 등급</h4>
<p>"1추 +9%급"에서 1추는 공격력(마력) 추옵의 단계이고, +9%급은 나머지 추옵을 보공 %로 바꾼 값입니다. 보공·데미지는 1:1로 더하고, 올스탯 1%는 보공 ${WEIGHT.stat / WEIGHT.damage}%, 주스탯 ${WEIGHT.damage / WEIGHT.flatStat}은 보공 1%로 셉니다.</p>
<p>공격력 추옵 = 무기 기본 공격력 × (착용 레벨 ÷ 40의 몫 + 1) × 단계 × 1.1^(단계 − 3) ÷ 100 (올림). 1추는 7단계, 2추는 6단계, 3추는 5단계, 4추는 4단계, 5추는 3단계입니다.</p></details>`;
