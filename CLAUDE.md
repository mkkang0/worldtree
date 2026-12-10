# 세계수 — Claude 작업 규칙

운동·식사·공부 기록으로 나무가 자라는 PWA다. 빌드 도구 없이 HTML/JS/CSS(ES 모듈)만 쓴다. 코드 지도와 "무엇을 바꾸려면 어디를" 표는 README.md에 있으니 먼저 그 표를 본다.

## 배포 = push
- GitHub Pages가 `main` 루트에서 바로 배포한다. push하는 순간 폰 앱이 바뀐다.
- 커밋은 해도 되지만 **push는 사용자가 하라고 할 때만** 한다.
- 저장소가 공개라서 개인 정보·비밀값은 커밋하지 않는다.

## 고친 뒤 꼭 할 것 (`sw.js`)
- 배포할 변경이면 `sw.js`의 `CACHE` 숫자를 1 올린다 (`worldtree-vN`). 안 올리면 설치된 폰은 옛 파일을 계속 쓴다.
- 새 파일을 만들면 `sw.js`의 `FILES`에 넣는다. 경로가 하나라도 틀리면 설치 전체가 실패해서 폰이 업데이트를 못 받는다.
- 새 화면을 만들 때:
  1. `js/features/`에 파일을 만든다.
  2. `js/app/render.js`의 `TABS` 또는 `SUB_PAGES`에 등록한다.
  3. `sw.js`의 `FILES`에 넣는다.

## 데이터 (폰 localStorage에만 있고, 서버는 없다)
- 저장 키 `sprout-diary-v1`은 바꾸지 않는다. 바꾸면 기존 기록이 사라진 것처럼 보인다.
- 저장 형식을 바꾸면 `js/data/store.js`의 `defaultState()`와 `sanitize()`를 함께 고친다. 예전 데이터와 백업 불러오기는 모두 `sanitize`를 거친다.
- 사용자 기록을 지우거나 바꾸는 변경은 먼저 묻는다.

## 코드 관례
- 동작은 `data-act` / `data-form` / `data-input` 속성으로 연결한다.
- 상태는 `gain`·`lose`·`pay` → `settle()`/`commit()` → `rerender()` 순서로 바꾼다 (README "동작이 연결되는 방식").
- 점수·한도 숫자는 `js/core/config.js` 한 곳에 모여 있다.
- 그림은 이미지 파일 없이 SVG로 그린다.
  - 손그림 질감은 `withPaint`/`PAINT` 필터로 낸다.
  - 움직이는 요소에는 이 필터를 씌우지 않는다. 느려진다.
  - 모양은 시드 난수로 고정한다.
- 화면에 그리는 작은 표시는 이모지 대신 `icon()` 선 아이콘(`js/ui/icons.js`)을 쓴다. 운동 종류는 `lists.js`의 `ic`. 이모지는 알림 문구처럼 글자만 들어가는 곳과 축제·건물·기분 표시에 남아 있다.
- 파일마다 줄바꿈(CRLF/LF)이 다르다. 원래 방식을 지킨다. Python `write_text`는 Windows에서 전부 CRLF로 바꿔 파일 전체가 바뀐 것처럼 기록되니 바이트로 읽고 쓴다.

## 확인
- 테스트 파일은 없다.
- `python -m http.server 5173 --bind 127.0.0.1`(또는 `.claude/launch.json`의 `worldtree`)로 띄운다.
- 브라우저에서 폰 폭으로 열고, 바꾼 화면과 콘솔 오류를 본다.

## 기록
- 커밋 메시지는 한국어 한 줄 요약 + 글머리표로 쓴다. 캐시를 올렸으면 "오프라인 캐시 worldtree-vN"을 적는다.
- 기능이 바뀌면 README의 해당 절을 고친다. 변경 기록은 git이 맡고, README에 쌓지 않는다.
