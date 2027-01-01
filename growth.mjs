// 과거 날짜의 캐릭터 정보를 몇 시점만 받아 growth.json.gz로 남긴다 (목업용, 한 번만 실행).
import { readFile, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { toPerson } from './person.js';
const NAMES = eval((await readFile('build.mjs', 'utf8')).match(/const NAMES = (\[.*?\]);/s)[1]);
const DATES = ['2026-01-01', '2026-02-01', '2026-03-01', '2026-04-01', '2026-05-01', '2026-06-01', '2026-07-01', '2026-08-01', '2026-09-01', '2026-10-01', '2026-11-01', '2026-12-01', '2026-12-31'];
const log = [];
async function api(path, params) {
  await new Promise((done) => setTimeout(done, 100));
  const res = await fetch(`https://open.api.nexon.com/maplestory/v1/${path}?${new URLSearchParams(params)}`, { headers: { 'x-nxopen-api-key': process.env.NEXON_API_KEY } });
  if (!res.ok) throw new Error(`HTTP ${res.status} ${(await res.json().catch(() => null))?.error?.name}`);
  return res.json();
}
const out = [];
for (const name of NAMES) {
  const { ocid } = await api('id', { character_name: name });
  if (name === NAMES[1]) for (const date of ['2023-12-20', '2023-12-21', '2023-12-22', '2024-06-01', '2025-01-01', '2027-01-01']) {
    for (const path of ['character/basic', 'character/stat', 'character/item-equipment', 'character/ability']) {
      await api(path, { ocid, date }).then((r) => log.push(`${date} ${path} ok date=${r.date} keys=${Object.keys(r).filter((k) => /preset/.test(k) && r[k] != null && r[k]?.length !== 0)} ${r.character_level ?? ''}`), (e) => log.push(`${date} ${path} ${e.message}`));
    }
  }
  for (const date of DATES) {
    try {
      const [basic, stat, gear, hyper, ability] = await Promise.all(['basic', 'stat', 'item-equipment', 'hyper-stat', 'ability'].map((p) => api(`character/${p}`, { ocid, date })));
      const person = toPerson(name, { basic, stat, gear, hyper, ability });
      for (const i of [person.now, ...person.presets].flat()) delete i.icon;
      out.push({ date, ...person });
    } catch (e) { log.push(`${name} ${date} ${e.message}`); }
  }
}
await writeFile('growth.json.gz', gzipSync(JSON.stringify(out)));
await writeFile('growth.log', `${log.join('\n')}\n받은 기록 ${out.length}개\n`);
