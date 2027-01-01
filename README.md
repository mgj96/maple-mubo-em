# 스카니아 noAnswer 길드 해방무기

여러 캐릭터의 무기 잠재·에디셔널·추옵을 주스탯으로 환산해 순위를 매기고, 전체 장비를 보여준다. GitHub Actions가 매시간 넥슨 Open API를 조회해(`build.mjs`) GitHub Pages에 올린다. 화면은 `index.html`, 환산식은 `score.js`에 있다.

- 설정: Settings > Secrets and variables > Actions에 `NEXON_API_KEY` 등록, Settings > Pages의 Source를 GitHub Actions로 선택
- 로컬 실행: `NEXON_API_KEY=키 node build.mjs` 후 `npx serve dist`
- 캐릭터 변경: `build.mjs`의 `NAMES` 수정
