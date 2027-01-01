// 캐릭터별 스탯, 현재 장비, 프리셋, 최근 7일 장비를 조회해 dist/data.json을 만든다. 화면은 index.html이 그린다.
import { copyFile, mkdir, writeFile } from 'node:fs/promises';

const NAMES = ['넌대체왜', '든늑', '머하냐진짜아', '곱슬죠아', '저거나잖아', '기린흑전사', '차춤죽', '쉐꽹'];
const DAYS = 7;
const SITE = 'https://mgj96.github.io/maple-mubo-em';

async function api(path, params) {
  await new Promise((done) => setTimeout(done, 250)); // 개발 단계 키 한도: 초당 5회
  const res = await fetch(`https://open.api.nexon.com/maplestory/v1/${path}?${new URLSearchParams(params)}`, {
    headers: { 'x-nxopen-api-key': process.env.NEXON_API_KEY },
  });
  if (!res.ok) throw new Error(`${path} ${JSON.stringify(params)}: HTTP ${res.status} ${await res.text()}`);
  return res.json();
}

const trim = (equipment) => (equipment ?? []).map((i) => ({
  slot: i.item_equipment_slot,
  name: i.item_name,
  icon: i.item_icon,
  star: +i.starforce || 0,
  scroll: +i.scroll_upgrade || 0,
  total: i.item_total_option,
  add: i.item_add_option,
  base: { level: i.item_base_option.base_equipment_level, attack: +i.item_base_option.attack_power, magic: +i.item_base_option.magic_power },
  soul: i.soul_option,
  grade: i.potential_option_grade,
  pot: [i.potential_option_1, i.potential_option_2, i.potential_option_3].filter(Boolean),
  addGrade: i.additional_potential_option_grade,
  addPot: [i.additional_potential_option_1, i.additional_potential_option_2, i.additional_potential_option_3].filter(Boolean),
}));

// 전일 데이터는 다음날 오전 2시(KST)부터 조회되므로 2시간을 뺀 날짜의 전날부터 센다.
const dates = Array.from({ length: DAYS }, (_, i) =>
  new Date(Date.now() + (9 - 2 - 24 * (i + 1)) * 3600e3).toISOString().slice(0, 10));

// 지난 날짜의 장비는 바뀌지 않으므로 이미 배포된 것을 다시 쓴다.
const res = await fetch(`${SITE}/data.json`);
const deployed = res.ok ? (await res.json()).people : [];

const people = [];
for (const name of NAMES) {
  const { ocid } = await api('id', { character_name: name });
  const basic = await api('character/basic', { ocid });
  const { final_stat } = await api('character/stat', { ocid });
  const gear = await api('character/item-equipment', { ocid });
  const past = {};
  for (const date of dates) {
    const saved = deployed.find((p) => p.name === name)?.past[date];
    past[date] = saved?.every((i) => i.base) ? saved
      : trim((await api('character/item-equipment', { ocid, date })).item_equipment);
  }
  people.push({
    name,
    job: basic.character_class,
    level: basic.character_level,
    world: basic.world_name,
    guild: basic.character_guild_name,
    image: basic.character_image,
    stat: Object.fromEntries(final_stat.map((s) => [s.stat_name, +s.stat_value])),
    now: trim(gear.item_equipment),
    presetNo: gear.preset_no,
    presets: [1, 2, 3].map((n) => trim(gear[`item_equipment_preset_${n}`])),
    past,
  });
}

await mkdir('dist', { recursive: true });
await writeFile('dist/data.json', JSON.stringify({ updated: new Date().toISOString(), dates, people }));
await copyFile('index.html', 'dist/index.html');
console.log(`dist/data.json 생성 완료: ${people.map((p) => `${p.name}(${p.world} ${p.guild})`).join(', ')}`);
