# 너의 운빨은

메이플스토리 캐릭터 여러 명의 해방무기와 전체 장비를 주스탯 환산 점수로 비교하고, 해방무기의 운빨지수를 확률로, 경험치를 날짜별로 보여 주는 페이지입니다. 페이지는 GitHub가, 새 닉네임 조회는 Cloudflare Worker가 맡습니다. 따로 관리할 서버나 DB는 없습니다.

**보러 가기: https://mgj96.github.io/maple-mubo-em/**

## 한눈에 보기

```mermaid
flowchart TD
    subgraph G["GitHub"]
      A["build.mjs의 NAMES<br/>기본 명단"] --> C["GitHub Actions<br/>비밀값 NEXON_API_KEY"]
      C -->|data.json과 페이지 배포| E["GitHub Pages"]
    end
    subgraph F["Cloudflare"]
      W["Worker maple-mubo-lookup<br/>비밀값 NEXON_API_KEY"]
    end
    N["넥슨 Open API"]
    U["보는 사람의 브라우저<br/>점수 계산, 순위, 대전"]
    C <-->|기본 명단 조회| N
    E -->|페이지와 기본 명단| U
    U <-->|새 닉네임 조회| W
    W <-->|키를 붙여 조회| N
```

데이터가 오는 길은 두 가지입니다. 점수 계산은 두 경우 모두 브라우저에서 같은 공식(`score.js`)으로 합니다.

| | 기본 명단 | 새 닉네임 |
| --- | --- | --- |
| 누가 보나 | 모든 방문자 | 추가한 사람의 브라우저에서만 |
| 언제 조회하나 | GitHub Actions가 돌 때 미리. 사이트를 열었을 때 1시간 넘게 지난 데이터면 브라우저가 Worker로 다시 조회 | **추가**를 누를 때, 그리고 다시 들어올 때 |
| 넥슨 키 위치 | GitHub 비밀값 (다시 조회할 때는 Cloudflare 비밀값) | Cloudflare 비밀값 |
| 저장되는 곳 | 배포된 `data.json` | 닉네임만 그 브라우저에 저장 |
| 얼마나 최신인가 | 마지막 갱신 시각 (페이지 맨 아래) | 최대 10분 전 |

### 새 닉네임을 조회하는 순서

```mermaid
sequenceDiagram
    participant B as 브라우저 (index.html)
    participant W as Cloudflare Worker
    participant N as 넥슨 Open API
    B->>W: 닉네임
    Note over W: 내 페이지에서 온 요청인지,<br/>1분에 60명을 넘지 않았는지 확인
    W->>N: 닉네임으로 캐릭터 id 조회 (키를 붙임)
    N-->>W: id
    W->>N: 기본 정보, 스탯, 장비, 하이퍼스탯, 어빌리티 조회
    N-->>W: 결과 5개
    W-->>B: 결과만 전달 (키는 보내지 않음)
    Note over B: person.js로 정리하고<br/>score.js로 점수 계산
```

## 무엇을 바꾸려면 어디를 보나

| 바꿀 것 | 위치 | 이렇게 시키면 됩니다 |
| --- | --- | --- |
| 기본 명단 | [`build.mjs`](build.mjs)의 `NAMES` | "기본 명단에 ○○ 추가해줘" |
| 점수 공식, 1추 판정 | [`score.js`](score.js)의 `WEIGHT`, `SCOUTER`, `flameTier` | "보공 가중치를 ○○으로 바꿔줘" |
| 운빨지수 확률표 | [`score.js`](score.js)의 `LEGENDARY`부터 `FLAME`까지 | "운빨지수 확률표를 넥슨 표대로 갱신해줘" |
| 테마 모양 | [`index.html`](index.html)의 `.d1`~`.d10`과 `DESIGNS` | "7번 테마에서 ○○ 바꿔줘" |
| 처음 나오는 테마 | [`index.html`](index.html)의 `MAIN` | "첫 화면을 3번 테마로 해줘" |
| 대전 모드의 공격 동작, 배경 | [`battle.js`](battle.js)의 `ATTACKS`, `dojo` | "대전 공격 동작을 ○○으로 바꿔줘" |
| 경험치 별명과 판단 기준 | [`exp.js`](exp.js)의 `NAMES`, `judge` | "별명 '접속은 했음'을 ○○으로 바꿔줘" |
| 캐릭터 동작과 속도 | [`motion.js`](motion.js)의 `SIGNATURE`, `TICK`, `steps` | "캐릭터가 점프를 더 자주 하게 해줘" |
| 숨겨 둔 카드 뽑기 버튼 | [`index.html`](index.html)의 `class="cards" hidden` | "카드 뽑기 버튼 다시 보여줘" |
| 카드 희귀도, 칭호와 기준 | [`cards.js`](cards.js)의 `TIERS`, `TITLES` | "칭호 '에디 버린 자'를 ○○으로 바꿔줘" |
| 축하 효과 | [`index.html`](index.html)의 `PARTY` | "축하 효과를 더 크게 해줘" |
| 제목, 공유 문구 | [`index.html`](index.html) 위쪽의 `<title>`, `og:` 줄 | "공유 문구를 ○○으로 바꿔줘" |
| 아이콘과 공유 미리보기 | [`icon.png`](icon.png), [`og.png`](og.png) | "아이콘을 이 그림으로 바꿔줘" |
| 갱신 간격 | [`.github/workflows/pages.yml`](.github/workflows/pages.yml)의 `cron` | "2시간마다 갱신해줘" |
| 넥슨 분석 `app_id` | [`index.html`](index.html) 위쪽의 `analytics.js?app_id=` | "app_id를 ○○으로 바꿔줘" |
| 새 닉네임 조회 주소 | [`index.html`](index.html)의 `LOOKUP` | "Worker 주소를 ○○으로 연결해줘" |
| Worker 코드 | Cloudflare가 만든 `maple-mubo-lookup` 저장소 | "Worker에서 1분 제한을 ○○명으로 바꿔줘" |
| 넥슨 API 키 | 아래 [키 바꾸기](#키-바꾸기) | 직접 해야 합니다 |

## 키 바꾸기

같은 넥슨 키가 두 곳에 따로 들어 있습니다. 키를 재발급하면 **두 곳을 모두** 바꿔야 합니다.

| 쓰는 곳 | 위치 |
| --- | --- |
| 기본 명단 갱신 | GitHub 저장소의 **Settings > Secrets and variables > Actions**에서 `NEXON_API_KEY` |
| 새 닉네임 조회 | Cloudflare의 **Workers & Pages > maple-mubo-lookup > Settings**에서 `NEXON_API_KEY`의 연필 아이콘. 키를 넣고 **Deploy**를 누릅니다. **Save version**은 저장만 되고 적용되지 않습니다. |

> [!WARNING]
> API 키는 파일에 직접 쓰지 마세요. 공개 저장소라 누구나 볼 수 있습니다. 넥슨 계정 아이디와 비밀번호는 어디에도 필요하지 않습니다.

## 캐릭터 추가하고 빼기

1. [`build.mjs`](build.mjs)를 열고 연필 모양(Edit)을 누릅니다.
2. `NAMES` 목록에 닉네임을 작은따옴표로 감싸 넣거나 지웁니다. 최대 30명입니다.

   ```js
   const NAMES = ['든늑', '곱슬죠아', '새닉네임'];
   ```

3. **Commit changes**를 누르면 1~2분 뒤 페이지에 반영됩니다.

여기에 적은 사람이 모든 방문자의 **명단**에 나옵니다. 보는 사람은 그중에서 골라 **조회하기**를 누르거나, 명단에 없는 닉네임을 직접 **추가**할 수 있습니다.

## 새 닉네임 조회 설치하기

[Cloudflare Worker](worker/src/index.js)를 배포하고 주소를 연결하면 됩니다. **이 페이지에는 이미 연결되어 있습니다.** 저장소를 복사해 따로 운영할 때만 새로 하세요. 쓰지 않으려면 `LOOKUP`을 비우면 되고, 나머지 기능은 그대로입니다.

1. [![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/mgj96/maple-mubo-em/tree/main/worker)를 누르고 Cloudflare와 GitHub에 로그인합니다.
2. `NEXON_API_KEY` 칸에 넥슨 키를 넣고, `ALLOWED_ORIGIN`에는 내 페이지 주소를 `https://깃허브아이디.github.io`까지만 넣은 뒤 배포합니다.
3. 나온 `https://...workers.dev` 주소를 [`index.html`](index.html)의 `LOOKUP`에 넣습니다.

배포하면 Cloudflare가 내 GitHub에 `maple-mubo-lookup` 저장소를 만듭니다. 그 뒤로 실제로 쓰이는 Worker 코드는 그 저장소에 있습니다. 이 저장소의 `worker/` 폴더는 처음 배포할 때 쓰는 원본이라, 고쳐도 이미 배포된 Worker는 바뀌지 않습니다.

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
    S4 --> S5["5. NAMES, LOOKUP, app_id, 이미지 수정"]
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
5. **내 정보로 수정:** `NAMES`를 내 캐릭터로 바꿉니다. `index.html`의 `LOOKUP`은 비우거나 [내 Worker 주소](#새-닉네임-조회-설치하기)로 바꿉니다. 넥슨 분석 스크립트는 내 `app_id`로 바꾸거나 그 줄을 지웁니다. 그림도 [내 이미지로 바꿉니다](#내-이미지로-바꾸기).
6. **실행:** **Actions** 탭에서 워크플로 사용을 허용하고 **대시보드 갱신 > Run workflow**를 누릅니다.

## 결과 보기

- **페이지:** `https://깃허브아이디.github.io/저장소이름/`
- **갱신이 잘 됐는지:** **Actions** 탭의 **대시보드 갱신**에서 초록색 체크면 성공, 빨간색 X면 실패입니다.
- **바로 새로 받기:** 같은 화면에서 **Run workflow**를 누릅니다. 파일을 고쳐 올릴 때는 이미 받은 사람의 데이터를 다시 쓰고, 새로 추가한 사람만 조회합니다.

## 안 될 때

### 기본 명단이 갱신되지 않을 때

**Actions** 탭에서 마지막 실행을 봅니다. GitHub의 예약 실행은 몇 시간씩 늦거나 건너뛸 수 있습니다. 그동안에는 사이트를 여는 브라우저가 새로 조회하니 그대로 두어도 됩니다. 저장된 데이터까지 바로 바꾸려면 **Run workflow**로 직접 실행합니다. 실패한 실행을 눌러 `HTTP` 뒤의 숫자를 확인합니다.

| 증상 | 원인과 해결 |
| --- | --- |
| `HTTP 400` | 닉네임이나 키가 잘못됐습니다. `NAMES`의 철자와 `NEXON_API_KEY` 값을 확인합니다. 게임 점검 중에도 나오니, 그때는 점검 뒤에 다시 실행합니다. |
| `HTTP 403` | 키에 권한이 없습니다. 메이플스토리용으로 발급한 키인지 확인합니다. |
| `HTTP 429` | 호출 한도를 넘었습니다. 나중에 다시 실행하거나 갱신 간격을 늘립니다. |
| 새 캐릭터만 안 보임 | 실행 기록의 노란 경고를 확인합니다. 그 사람만 못 받은 것이라 다음 갱신 때 다시 시도합니다. |
| 예전 화면이 보임 | 캐시 때문입니다. 10분쯤 뒤에 새로고침합니다. |

한 번 갱신할 때 한 사람당 20회(지금 정보 6회, 지난 14일 경험치 14회)를 호출합니다. 아홉 명을 1시간마다 갱신하면 하루 4,320회라, 하루 1,000회인 개발 단계 키로는 부족합니다. 그때는 `cron`을 `'43 */6 * * *'`(6시간마다)로 바꾸세요.

### 새 닉네임이 조회되지 않을 때

명단 창에 나온 문구부터 확인합니다.

| 문구 | 뜻 |
| --- | --- |
| 그런 캐릭터가 없습니다. | 조회는 정상입니다. 닉네임 철자를 확인합니다. |
| 조회가 많습니다. | 1분에 60명을 넘었거나 넥슨 호출 한도를 넘었습니다. 잠시 뒤 다시 합니다. |
| 장비 정보가 없는 캐릭터입니다. | 넥슨이 그 캐릭터의 장비나 스탯을 주지 않습니다. |
| 지금은 조회할 수 없습니다. | 연결이나 키 문제입니다. 아래 순서로 확인합니다. |
| 닉네임 입력 칸이 없음 | `index.html`의 `LOOKUP`이 비어 있습니다. |

```mermaid
flowchart TD
    A["Cloudflare > maple-mubo-lookup > Observability"] --> B{"조회한 시각의 기록이 있나?"}
    B -->|없음| C["Overview에서 배포 상태와 주소를 보고<br/>index.html의 LOOKUP과 같은지 확인"]
    B -->|있음| D{"기록에 id 400 또는 403?"}
    D -->|예| E["키가 잘못됨<br/>'키 바꾸기' 순서로 다시 넣고 Deploy"]
    D -->|아니요| F["넥슨 점검이나 일시 오류<br/>잠시 뒤 다시 조회"]
    E --> G["Deployments 맨 위의 Active deployment가<br/>방금 시각인지 확인"]
```

## 파일 구성

| 파일 | 하는 일 |
| --- | --- |
| `build.mjs` | 넥슨 API에서 데이터를 받아 `dist` 폴더에 페이지를 만듭니다. |
| `score.js` | 환산 점수와 운빨지수를 계산하고 가장 센 프리셋을 고릅니다. |
| `index.html` | 화면과 10개 테마입니다. |
| `battle.js` | 격투게임 테마의 대전 모드입니다. |
| `cards.js` | 운빨 카드 뽑기(지금은 버튼을 숨김)와 칭호입니다. |
| `exp.js` | 경험치 순위, 그래프, 별명입니다. |
| `motion.js` | 캐릭터의 제자리 움직임과 켜고 끄는 스위치입니다. |
| `person.js` | 넥슨 응답을 화면에서 쓰는 모양으로 줄입니다. |
| `worker/` | 닉네임을 바로 조회해 주는 Cloudflare Worker입니다. |
| `icon.png`, `og.png` | 탭 아이콘과 공유 미리보기 그림입니다. |
| `.github/workflows/pages.yml` | 자동 갱신과 배포 설정입니다. |

내 컴퓨터에서 보려면 Node.js를 설치하고 `NEXON_API_KEY=키 node build.mjs`를 실행한 뒤 `npx serve dist`로 엽니다.
