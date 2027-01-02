// 페이지 대신 넥슨 Open API를 불러 준다. API 키는 Cloudflare 비밀값 NEXON_API_KEY에만 있고 응답에는 나가지 않는다.
const API = 'https://open.api.nexon.com/maplestory/v1/';
const PARTS = { basic: 'character/basic', stat: 'character/stat', gear: 'character/item-equipment', hyper: 'character/hyper-stat', ability: 'character/ability' };

export default {
  async fetch(request, env) {
    const reply = (status, body, cache = 'no-store') => new Response(body, {
      status,
      headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': cache, 'access-control-allow-origin': env.ALLOWED_ORIGIN },
    });
    if (request.method !== 'GET' || request.headers.get('origin') !== env.ALLOWED_ORIGIN) return reply(403, '{}');
    const query = [...new URL(request.url).searchParams]; // 다른 값을 붙여 캐시를 피하지 못하게 name(캐릭터)이나 exp(경험치 기록) 하나만 받는다
    const name = query[0]?.[1];
    if (query.length !== 1 || !['name', 'exp'].includes(query[0][0]) || !/^[가-힣A-Za-z0-9]{2,12}$/.test(name)) return reply(400, '{}');
    const { success } = await env.LIMIT.limit({ key: request.headers.get('cf-connecting-ip') ?? 'unknown' });
    if (!success) return reply(429, '{}');

    const nexon = (path, params) => fetch(`${API}${path}?${new URLSearchParams(params)}`, { headers: { 'x-nxopen-api-key': env.NEXON_API_KEY } });
    const id = await nexon('id', { character_name: name });
    if (!id.ok) {
      const code = (await id.json().catch(() => null))?.error?.name;
      console.log(`id ${id.status} ${code}`);
      return code === 'OPENAPI00004' ? reply(404, '{}', 'public, max-age=300') : reply(id.status === 429 ? 429 : 502, '{}');
    }
    const { ocid } = await id.json();
    if (query[0][0] === 'exp') { // 최근 14일의 하루 끝 기본 정보를 날짜별로 준다. 400은 아직 기록이 없는 날이라 뺀다
      const dates = Array.from({ length: 14 }, (_, i) => new Date(Date.now() + 9 * 36e5 - (14 - i) * 864e5).toISOString().slice(0, 10));
      const days = await Promise.all(dates.map((date) => nexon(PARTS.basic, { ocid, date })));
      const fail = days.find((r) => !r.ok && r.status !== 400);
      if (fail) return reply(fail.status === 429 ? 429 : 502, '{}');
      const found = await Promise.all(days.map(async (r, i) => (r.ok ? `"${dates[i]}":${await r.text()}` : '')));
      return reply(200, `{${found.filter(Boolean).join(',')}}`, 'public, max-age=600');
    }
    const parts = await Promise.all(Object.values(PARTS).map((path) => nexon(path, { ocid })));
    const bad = parts.find((r) => !r.ok);
    if (bad) return reply(bad.status === 429 ? 429 : 502, '{}');
    const texts = await Promise.all(parts.map((r) => r.text())); // 해석하지 않고 그대로 이어 붙여 CPU를 아낀다
    return reply(200, `{${Object.keys(PARTS).map((key, i) => `"${key}":${texts[i]}`).join(',')}}`, 'public, max-age=600');
  },
};
