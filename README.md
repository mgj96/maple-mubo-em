# 무보엠 대시보드

여러 캐릭터의 무기·보조무기·엠블렘 잠재와 에디셔널을 한 화면에 보여주고, 최근 7일의 날짜별 장비와 비교한다. GitHub Actions가 2시간마다 넥슨 Open API를 조회해 GitHub Pages에 올린다.

- 설정: Settings > Secrets and variables > Actions에 `NEXON_API_KEY` 등록, Settings > Pages의 Source를 GitHub Actions로 선택
- 로컬 실행: `NEXON_API_KEY=키 node build.mjs` 후 `dist/index.html` 열기
- 캐릭터 변경: `build.mjs`의 `NAMES` 수정
