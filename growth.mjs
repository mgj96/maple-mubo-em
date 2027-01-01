// 과거 날짜의 캐릭터 정보를 몇 시점만 받아 growth.json.gz로 남긴다 (목업용, 한 번만 실행).
import { readFile, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { toPerson } from './person.js';
const NAMES = eval((await readFile('build.mjs', 'utf8')).match(/const NAMES = (\[.*?\]);/s)[1]);
const DATES = Array.from({ length: 31 }, (_, i) => `2026-12-${String(i + 1).padStart(2, '0')}`);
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
  log.push(`${name} 생성일 ${(await api('character/basic', { ocid })).character_date_create}`);
  for (const date of DATES) {
    try {
      if (!(await api('character/basic', { ocid, date })).character_level) continue; // 기록이 없는 날
      const [basic, stat, gear, hyper, ability] = await Promise.all(['basic', 'stat', 'item-equipment', 'hyper-stat', 'ability'].map((p) => api(`character/${p}`, { ocid, date })));
      const person = toPerson(name, { basic, stat, gear, hyper, ability });
      for (const i of [person.now, ...person.presets].flat()) delete i.icon;
      out.push({ date, ...person });
    } catch (e) { log.push(`${name} ${date} ${e.message}`); }
  }
}
await writeFile('growth.json.gz', gzipSync(JSON.stringify(out)));
await writeFile('growth.log', `${log.join('\n')}\n받은 기록 ${out.length}개\n`);
