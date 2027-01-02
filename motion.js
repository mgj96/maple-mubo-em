// 가만히 서 있는 캐릭터 그림을 움직인다. 넥슨 이미지 주소에 action(동작.프레임)을 붙이면 그 자세로 그려 준다.
// 자리를 옮기지 않고 제자리에서만 움직인다. 쉬다가 걷기, 점프, 시그니처 포즈를 한 번씩 한다. 사람마다 시작 시점과 포즈가 다르다.
const WALK = ['A02.0', 'A02.1', 'A02.2', 'A02.3'], STAND = ['A00.0', 'A00.1', 'A00.2', 'A00.1'], JUMP = 'A06.0&emotion=E02';
const SIGNATURE = [['A30.0', 'A30.1'], ['A26.2', 'A26.3'], ['A24.0', 'A24.1'], ['A31.0', 'A31.1']]; // 겨누기, 찌르기, 내지르기, 높이 겨누기
const TICK = 200;
// 한 바퀴(약 15초): [자세, 높이(0~1)]
const steps = (sign) => {
  const rest = (n) => Array.from({ length: n * 3 }, (_, i) => [STAND[Math.floor(i / 3) % 4], 0]); // 숨 쉬듯 천천히
  return [...rest(4), ...Array.from({ length: 16 }, (_, i) => [WALK[i % 4], 0]), ...rest(4), [JUMP, .6], [JUMP, 1], [JUMP, .6],
    ...rest(4), [sign[0], 0], [sign[0], 0], ...Array(8).fill([sign[1], 0]), ...rest(4)];
};
const actors = new Map(); // 원래 그림 주소 → 움직임
function actor(src) {
  if (!actors.has(src)) {
    const no = actors.size, sign = SIGNATURE[no % 4], list = steps(sign), a = { list, at: no * 29, frames: {} };
    actors.set(src, a);
    // 한 장이라도 없으면 깜빡이므로 다 받은 뒤에 움직인다. 못 받으면 가만히 서 있는다.
    const keys = [...new Set(list.map(([key]) => key))];
    Promise.all(keys.map((key) => { const img = new Image(); img.src = `${src}&action=${key}`; a.frames[key] = img; return img.decode(); })).then(() => { a.ready = true; }, () => {});
  }
  return actors.get(src);
}
// 오른쪽 아래 스위치. 고른 값은 이 브라우저에 기억한다. 처음에는 켜져 있고, 기기에서 움직임 줄이기를 켠 사람에게는 꺼져 있다.
let on = localStorage.motion ? localStorage.motion === 'on' : !matchMedia('(prefers-reduced-motion: reduce)').matches;
const button = document.createElement('button');
button.className = 'move'; button.innerHTML = '움직임 <i></i>'; button.setAttribute('role', 'switch'); button.setAttribute('aria-checked', on);
button.onclick = () => { on = !on; localStorage.motion = on ? 'on' : 'off'; button.setAttribute('aria-checked', on); tick(); };
document.querySelector('.tools').append(button);
document.head.insertAdjacentHTML('beforeend', `<style>
.tools .move { position: fixed; right: 130px; bottom: 16px; width: 124px; } .exp .tools .move { right: 16px; }
.move i { display: inline-block; position: relative; width: 38px; height: 20px; margin-left: 4px; border-radius: 10px; background: #8889; vertical-align: -4px; } .move i::before { content: ""; position: absolute; left: 3px; top: 3px; width: 14px; height: 14px; border-radius: 50%; background: #fff; transition: left .15s; }
.move[aria-checked=true] i { background: #2fae5b; } .move[aria-checked=true] i::before { left: 21px; }
</style>`);
function tick() {
  if (document.hidden || !document.querySelector('.load.done')) return;
  const count = Math.floor(performance.now() / TICK);
  for (const root of [document, document.querySelector('#stage > div')?.shadowRoot, document.querySelector('#more').shadowRoot]) {
    for (const img of root?.querySelectorAll('.av img, .avatar img') ?? []) {
      if (!on) { if (img.dataset.src && img.src !== img.dataset.src) img.src = img.dataset.src; img.style.transform = ''; continue; }
      const a = actor(img.dataset.src ??= img.src);
      if (!a.ready) continue;
      const [key, y] = a.list[(count + a.at) % a.list.length];
      if (img.src !== a.frames[key].src) img.src = a.frames[key].src;
      img.style.transform = y ? `translateY(${y * -4}%)` : '';
    }
  }
}
setInterval(tick, TICK);
