# 너의 운빨은

메이플스토리 캐릭터 여러 명의 해방무기와 전체 장비를 주스탯 환산 점수로 비교하는 페이지입니다. 서버 없이 GitHub만으로 돌아갑니다.

**보러 가기: https://mgj96.github.io/maple-mubo-em/**

## 한눈에 보기

```mermaid
flowchart TD
    A["캐릭터 닉네임<br/>build.mjs의 NAMES"] --> C
    B["넥슨 API 키<br/>GitHub 비밀값 NEXON_API_KEY"] --> C
    C["GitHub Actions<br/>1시간마다 또는 파일을 고칠 때"] <-->|캐릭터·장비 조회| D["넥슨 Open API"]
    C -->|배포| E["GitHub Pages<br/>누구나 보는 페이지"]
```

직접 고칠 곳은 맨 위 두 군데입니다. 나머지는 자동으로 돌아갑니다.

## 무엇을 어디에 쓰나

| 바꿀 것 | 위치 | 공개 여부 |
| --- | --- | --- |
| 캐릭터 닉네임 | [`build.mjs`](build.mjs)의 `NAMES` | 공개 |
| 넥슨 API 키 | Settings > Secrets and variables > Actions의 `NEXON_API_KEY` | 비공개 |
| 넥슨 분석 `app_id` | [`index.html`](index.html) 위쪽의 `analytics.js?app_id=` 뒤 숫자 | 공개 |
| 아이콘과 공유 미리보기 | [`icon.png`](icon.png), [`og.png`](og.png) | 공개 |
| 갱신 간격 | [`.github/workflows/pages.yml`](.github/workflows/pages.yml)의 `cron` | 공개 |

> [!WARNING]
> API 키는 파일에 직접 쓰지 마세요. 공개 저장소라 누구나 볼 수 있습니다. 넥슨 계정 아이디와 비밀번호는 어디에도 필요하지 않습니다.

## 캐릭터 추가하고 빼기

1. [`build.mjs`](build.mjs)를 열고 연필 모양(Edit)을 누릅니다.
2. `NAMES` 목록에 닉네임을 작은따옴표로 감싸 넣거나 지웁니다. 최대 30명입니다.

   ```js
   const NAMES = ['든늑', '곱슬죠아', '새닉네임'];
   ```

3. **Commit changes**를 누르면 1~2분 뒤 페이지에 반영됩니다.

여기에 적은 사람이 페이지의 **명단** 버튼에 나옵니다. 보는 사람은 그중에서 골라 **조회하기**를 누르면 고른 사람끼리만 순위를 봅니다.

## 명단에 없는 닉네임도 바로 조회하기 (선택)

페이지의 명단에서 아무 닉네임이나 넣어 조회하려면 [Cloudflare Worker](worker/src/index.js)가 필요합니다. 키는 Worker에만 있고 페이지에는 나오지 않습니다. 없어도 나머지 기능은 그대로입니다.

```mermaid
flowchart LR
    A["페이지<br/>닉네임 입력"] -->|닉네임만| B["Cloudflare Worker<br/>비밀값 NEXON_API_KEY"]
    B -->|키를 붙여 조회| C["넥슨 Open API"]
    B -->|장비와 스탯만| A
```

1. [![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/mgj96/maple-mubo-em/tree/main/worker)를 누르고 Cloudflare와 GitHub에 로그인합니다.
2. `NEXON_API_KEY` 칸에 넥슨 키를 넣고, `ALLOWED_ORIGIN`에는 내 페이지 주소를 `https://깃허브아이디.github.io`까지만 넣은 뒤 배포합니다.
3. 나온 `https://...workers.dev` 주소를 [`index.html`](index.html)의 `LOOKUP`에 넣습니다.

허용한 페이지의 요청만 받고, 같은 닉네임은 10분 동안 저장해 둔 결과를 주며, 한 사람이 1분에 60명까지만 조회할 수 있습니다.

## 내 이미지로 바꾸기

지금 들어 있는 그림은 이 페이지 주인의 것입니다. 저장소를 가져다 쓴다면 **본인 이미지로 바꿔 주세요.**

| 파일 | 쓰이는 곳 | 권장 크기 |
| --- | --- | --- |
| [`icon.png`](icon.png) | 브라우저 탭 아이콘, 휴대폰 홈 화면 아이콘 | 정사각형, 180x180 이상 |
| [`og.png`](og.png) | 카카오톡, 디스코드 등에 링크를 붙였을 때 나오는 그림 | 1200x630 |

1. 저장소 첫 화면에서 **Add file > Upload files**를 누르고, 같은 이름(`icon.png`, `og.png`)으로 만든 내 그림을 올립니다.
2. [`index.html`](index.html) 위쪽에서 `og:url`과 `og:image`의 주소를 내 페이지 주소로 바꿉니다. 제목과 설명은 `<title>`, `description`, `og:title`, `og:description`에서 고칩니다.

## 처음부터 만들기

내 저장소로 복사해 따로 운영할 때의 순서입니다.

```mermaid
flowchart TD
    S1["1. 저장소 복사 (Fork)"] --> S2["2. 넥슨 API 키 발급"]
    S2 --> S3["3. 비밀값 NEXON_API_KEY 등록"]
    S3 --> S4["4. Pages를 GitHub Actions로 설정"]
    S4 --> S5["5. NAMES, app_id, 이미지 수정"]
    S5 --> S6["6. Actions에서 실행"]
    S6 --> S7{"초록색 체크?"}
    S7 -->|예| S8["페이지 열기"]
    S7 -->|아니요| S9["아래 '안 될 때' 확인"]
    S9 --> S6
```

1. **저장소 복사:** 오른쪽 위 **Fork**를 누릅니다.
2. **키 발급:** [넥슨 Open API](https://openapi.nexon.com/)에 로그인해 메이플스토리 애플리케이션을 등록하고 키를 복사합니다. 처음에는 개발 단계 키로도 됩니다.
3. **키 등록:** 저장소의 **Settings > Secrets and variables > Actions > New repository secret**에서 Name에 `NEXON_API_KEY`, Secret에 키를 넣고 **Add secret**을 누릅니다. 키를 바꿀 때도 같은 곳에서 고칩니다.
4. **Pages 설정:** **Settings > Pages > Build and deployment**의 Source를 **GitHub Actions**로 바꿉니다.
5. **내 정보로 수정:** `NAMES`를 내 캐릭터로 바꿉니다. `index.html`의 넥슨 분석 스크립트는 내 `app_id`로 바꾸거나 그 줄을 지웁니다. 그림도 [내 이미지로 바꿉니다](#내-이미지로-바꾸기).
6. **실행:** **Actions** 탭에서 워크플로 사용을 허용하고 **대시보드 갱신 > Run workflow**를 누릅니다.

## 결과 보기

- **페이지:** `https://깃허브아이디.github.io/저장소이름/`
- **갱신이 잘 됐는지:** **Actions** 탭의 **대시보드 갱신**에서 초록색 체크면 성공, 빨간색 X면 실패입니다.
- **바로 새로 받기:** 같은 화면에서 **Run workflow**를 누릅니다. 파일을 고쳐 올릴 때는 이미 받은 사람의 데이터를 다시 쓰고, 새로 추가한 사람만 조회합니다.

## 안 될 때

실패한 실행을 눌러 `HTTP` 뒤의 숫자를 확인합니다.

| 증상 | 원인과 해결 |
| --- | --- |
| `HTTP 400` | 닉네임이나 키가 잘못됐습니다. `NAMES`의 철자와 `NEXON_API_KEY` 값을 확인합니다. 게임 점검 중에도 나오니, 그때는 점검 뒤에 다시 실행합니다. |
| `HTTP 403` | 키에 권한이 없습니다. 메이플스토리용으로 발급한 키인지 확인합니다. |
| `HTTP 429` | 호출 한도를 넘었습니다. 나중에 다시 실행하거나 갱신 간격을 늘립니다. |
| 새 캐릭터만 안 보임 | 실행 기록의 노란 경고를 확인합니다. 그 사람만 못 받은 것이라 다음 갱신 때 다시 시도합니다. |
| 예전 화면이 보임 | 캐시 때문입니다. 10분쯤 뒤에 새로고침합니다. |

한 번 갱신할 때 한 사람당 6회를 호출합니다. 아홉 명을 1시간마다 갱신하면 하루 1,296회라, 하루 1,000회인 개발 단계 키로는 부족합니다. 그때는 `cron`을 `'17 */2 * * *'`(2시간마다)로 바꾸세요.

## 파일 구성

| 파일 | 하는 일 |
| --- | --- |
| `build.mjs` | 넥슨 API에서 데이터를 받아 `dist` 폴더에 페이지를 만듭니다. |
| `score.js` | 환산 점수를 계산하고 가장 센 프리셋을 고릅니다. |
| `index.html` | 화면과 10개 테마입니다. |
| `battle.js` | 격투게임 테마의 대전 모드입니다. |
| `person.js` | 넥슨 응답을 화면에서 쓰는 모양으로 줄입니다. |
| `worker/` | 닉네임을 바로 조회해 주는 Cloudflare Worker입니다. |
| `icon.png`, `og.png` | 탭 아이콘과 공유 미리보기 그림입니다. |
| `.github/workflows/pages.yml` | 자동 갱신과 배포 설정입니다. |

내 컴퓨터에서 보려면 Node.js를 설치하고 `NEXON_API_KEY=키 node build.mjs`를 실행한 뒤 `npx serve dist`로 엽니다.
