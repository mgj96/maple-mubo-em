// 가만히 서 있는 캐릭터 그림을 움직인다. 넥슨 이미지 주소에 action(동작.프레임)을 붙이면 그 자세로 그려 준다.
// 걷기를 기본으로 하고, 사이사이 점프와 시그니처 포즈를 한다. 사람마다 시작 시점과 포즈가 다르다.
const WALK = ['A02.0', 'A02.1', 'A02.2', 'A02.3'], STAND = 'A00.0', JUMP = 'A06.0&emotion=E02';
const SIGNATURE = [['A30.0', 'A30.1'], ['A26.2', 'A26.3'], ['A24.0', 'A24.1'], ['A31.0', 'A31.1']]; // 겨누기, 찌르기, 내지르기, 높이 겨누기
const TICK = 150;
// 한 바퀴(약 11초): [자세, 좌우 위치(-1~1), 높이(0~1), 오른쪽을 보는지]
const steps = (sign) => {
  const list = [], walk = (from, to) => { const n = Math.abs(to - from) * 12; for (let i = 1; i <= n; i++) list.push([WALK[i % 4], from + (to - from) * i / n, 0, to > from]); };
  const jump = () => { for (const y of [.5, .9, 1, .9, .5]) list.push([JUMP, 0, y]); list.push([STAND, 0, 0]); };
  walk(0, -1); walk(-1, 1); walk(1, 0); jump(); jump();
  list.push([sign[0], 0, 0], [sign[0], 0, 0], ...Array(9).fill([sign[1], 0, 0]), [STAND, 0, 0], [STAND, 0, 0]);
  return list;
};
const actors = new Map(); // 원래 그림 주소 → 움직임
function actor(src) {
  if (!actors.has(src)) {
    const no = actors.size, sign = SIGNATURE[no % 4], list = steps(sign), a = { list, at: no * 17, frames: {} };
    actors.set(src, a);
    // 한 장이라도 없으면 깜빡이므로 다 받은 뒤에 움직인다. 못 받으면 가만히 서 있는다.
    const keys = [...new Set(list.map(([key]) => key))];
    Promise.all(keys.map((key) => { const img = new Image(); img.src = `${src}&action=${key}`; a.frames[key] = img; return img.decode(); })).then(() => { a.ready = true; }, () => {});
  }
  return actors.get(src);
}
function tick() {
  if (document.hidden || !document.querySelector('.load.done')) return;
  const count = Math.floor(performance.now() / TICK);
  for (const root of [document, document.querySelector('#stage > div')?.shadowRoot, document.querySelector('#more').shadowRoot]) {
    for (const img of root?.querySelectorAll('.av img, .avatar img') ?? []) {
      const a = actor(img.dataset.src ??= img.src);
      if (!a.ready) continue;
      const [key, x, y, right] = a.list[(count + a.at) % a.list.length];
      if (img.src !== a.frames[key].src) img.src = a.frames[key].src;
      img.style.transform = `translate(${x * 3}%, ${y * -6}%)${right ? ' scaleX(-1)' : ''}`;
    }
  }
}
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) setInterval(tick, TICK);
