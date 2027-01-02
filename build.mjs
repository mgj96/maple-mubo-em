// 캐릭터별 스탯, 현재 장비, 장비·하이퍼스탯·어빌리티 프리셋을 조회해 dist/data.json을 만든다. 화면은 index.html이 그린다.
import { copyFile, readFile, mkdir, writeFile } from 'node:fs/promises';
import { toPerson, toDay, daysAgo } from './person.js';

const NAMES = ['넌대체왜', '든늑', '머하냐진짜아', '곱슬죠아', '저거나잖아', '기린흑전사', '차춤죽', '쉐꽹', '맹가닝', '최후의우니'];

if (NAMES.length > 30) throw new Error(`NAMES는 30명까지입니다 (지금 ${NAMES.length}명).`);

async function api(path, params) {
  await new Promise((done) => setTimeout(done, 250)); // 개발 단계 키 한도: 초당 5회
  const res = await fetch(`https://open.api.nexon.com/maplestory/v1/${path}?${new URLSearchParams(params)}`, {
    headers: { 'x-nxopen-api-key': process.env.NEXON_API_KEY },
  });
  if (!res.ok) throw new Error(`${path} ${JSON.stringify(params)}: HTTP ${res.status} ${await res.text()}`);
  return res.json();
}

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
  const person = toPerson(name, {
    basic: await api('character/basic', { ocid }),
    stat: await api('character/stat', { ocid }),
    gear: await api('character/item-equipment', { ocid }),
    hyper: await api('character/hyper-stat', { ocid }),
    ability: await api('character/ability', { ocid }),
  });
  person.days = [];
  for (let n = 14; n; n--) {
    const date = daysAgo(n);
    const basic = await api('character/basic', { ocid, date }).catch((e) => console.log(`::warning::${e.message}`)); // 전날 기록은 새벽에야 나온다
    if (basic?.character_level) person.days.push(toDay(date, basic));
  }
  people.push(person);
}

await mkdir('dist', { recursive: true });
await writeFile('dist/data.json', JSON.stringify({ updated: old.updated ?? new Date().toISOString(), people }));
for (const file of ['score.js', 'person.js', 'icon.png', 'og.png']) await copyFile(file, `dist/${file}`);
// 브라우저가 예전 파일을 캐시에서 꺼내 새 화면과 섞이지 않게 주소에 시각을 붙인다.
const stamp = `$&?v=${Date.now()}`;
for (const file of ['index.html', 'battle.js', 'cards.js', 'exp.js', 'motion.js', 'item.js']) await writeFile(`dist/${file}`, (await readFile(file, 'utf8')).replace(/\.\/(score|person|battle|cards|exp|motion|item)\.js/g, stamp));
// 목업: 지금 사이트에서 장비 상세만 게임 아이템 창 모양으로 바꾼 화면
await writeFile('dist/mock-item.html', (await readFile('dist/index.html', 'utf8')).replace('<meta charset="utf-8">', '$&\n<meta name="robots" content="noindex">')
  .replace("import { openExp }", `import { itemView, ITEM_STYLE } from './item.js?v=${Date.now()}';\n$&`).replace('? detail(picked, p)', '? itemView(picked, p)').replace('</style><dialog', '${ITEM_STYLE}$&'));
console.log(`dist/data.json 생성 완료: ${people.map((p) => `${p.name}(${p.world} ${p.guild})`).join(', ')}`);
