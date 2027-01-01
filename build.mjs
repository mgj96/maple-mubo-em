// 캐릭터별 스탯, 현재 장비, 장비·하이퍼스탯·어빌리티 프리셋을 조회해 dist/data.json을 만든다. 화면은 index.html이 그린다.
import { copyFile, readFile, mkdir, writeFile } from 'node:fs/promises';

const NAMES = ['넌대체왜', '든늑', '머하냐진짜아', '곱슬죠아', '저거나잖아', '기린흑전사', '차춤죽', '쉐꽹', '맹가닝'];

if (NAMES.length > 30) throw new Error(`NAMES는 30명까지입니다 (지금 ${NAMES.length}명).`);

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

// 코드만 고쳐 올릴 때는 하루 한도를 아끼려고 배포된 데이터를 다시 쓰고, 새로 추가한 사람만 조회한다.
// 저장하는 항목을 바꿨다면 Actions에서 직접 실행해 전부 새로 받는다.
const [owner, repo] = (process.env.GITHUB_REPOSITORY ?? '').split('/');
const published = process.env.GITHUB_EVENT_NAME === 'push' ? await fetch(`https://${owner}.github.io/${repo}/data.json`) : null;
const old = published?.ok ? await published.json() : { people: [] }; // 첫 배포라 아직 없으면 전부 조회한다

const people = [];
for (const name of NAMES) {
  const saved = old.people.find((p) => p.name === name);
  if (saved) { people.push(saved); continue; }
  let ocid;
  try {
    ({ ocid } = await api('id', { character_name: name }));
  } catch (e) {
    if (!old.people.length) throw e;
    console.log(`::warning::${e.message}`); // 새 사람을 못 받아도 화면 수정은 배포한다. 다음 자동 갱신 때 다시 받는다.
    continue;
  }
  const basic = await api('character/basic', { ocid });
  const { final_stat } = await api('character/stat', { ocid });
  const gear = await api('character/item-equipment', { ocid });
  const hyper = await api('character/hyper-stat', { ocid });
  const ability = await api('character/ability', { ocid });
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
    hyper: { no: +hyper.use_preset_no, presets: [1, 2, 3].map((n) => (hyper[`hyper_stat_preset_${n}`] ?? []).map((h) => h.stat_increase).filter(Boolean)) },
    ability: { no: ability.preset_no, presets: [1, 2, 3].map((n) => (ability[`ability_preset_${n}`]?.ability_info ?? []).map((a) => a.ability_value)) },
  });
}

await mkdir('dist', { recursive: true });
await writeFile('dist/data.json', JSON.stringify({ updated: old.updated ?? new Date().toISOString(), people }));
for (const file of ['score.js', 'icon.png', 'og.png']) await copyFile(file, `dist/${file}`);
// 브라우저가 예전 score.js를 캐시에서 꺼내 새 화면과 섞이지 않게 주소에 시각을 붙인다.
await writeFile('dist/index.html', (await readFile('index.html', 'utf8')).replace('./score.js', `./score.js?v=${Date.now()}`));
console.log(`dist/data.json 생성 완료: ${people.map((p) => `${p.name}(${p.world} ${p.guild})`).join(', ')}`);
