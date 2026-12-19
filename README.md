# SCRAM — 야외 GPS 술래잡기 (실전 멀티플레이)

실제 스마트폰 GPS 위치와 **Supabase Realtime**을 연동해 여러 명이 동시에 플레이할 수 있는 다크모드 야외 술래잡기 웹 앱입니다. 데모 모드, 가상 봇, 가짜 이동 시뮬레이션이 모두 제거된 **실전 배포 전용** 버전입니다.

## 주요 기능

- **실제 지도 (Leaflet + OpenStreetMap, API 키 불필요)**
  - 표준 OpenStreetMap 타일(`tile.openstreetmap.org`)을 사용하며, CSS 필터로 다크모드 지도를 구현해 API 키가 전혀 필요하지 않습니다.
  - 상단 **🌙 다크맵 / ☀️ 라이트맵** 버튼으로 야외 주간 가독성을 높일 수 있습니다.
  - 방장은 지도를 직접 탭해 **플레이 존 중심 좌표**를 이동하거나 반경(`100m`~`2000m`)을 조정·축소할 수 있습니다.
- **실시간 멀티플레이 (Supabase Realtime Broadcast + Presence)**
  - 별도 SQL 테이블이나 DB 마이그레이션 없이 `scram-room-<방코드>` 채널로 방 상태, 참가 요청/승인/거절, 강퇴, 역할 배정, 타이머, 실시간 GPS 좌표, 생존/잡힘 상태, 강제/자동 `Ping!` 알림이 동기화됩니다.
  - 헤더에 실제 연결 상태(`실시간 연결됨` / `연결 중...` / `연결 실패 — 재연결`)만 표시됩니다.
- **방장(관리자) 모드 & 입장 제어**
  - **방장으로 방 만들기**: 4자리 방 코드 + 4자리 관리자 PIN 생성.
  - **참가자로 입장하기**: 방 코드 + 닉네임 입력 후 방장의 **승인/거절**을 거쳐 입장하며, 방이 잠겨 있으면(**입장 마감**) 차단됩니다.
  - **방장 제어판**: 입장 잠금/열기, 대기 승인/거절, 참가자 강퇴, 역할 랜덤 배정 & 경기 시작, 일시정지/재개/종료, 구역 반경 설정/축소, 강제 `Ping!` 발송.
- **실제 GPS 위치 추적 & 이탈 경고**
  - `navigator.geolocation.watchPosition`을 사용해 실제 좌표가 플레이 존 반경 밖으로 벗어나면 붉은 이탈 경고 오버레이가 표시됩니다.
  - **HTTPS 필수**: 모바일 브라우저에서 GPS 권한을 받으려면 반드시 `https://` 주소(GitHub Pages 등)로 접속해야 합니다.

## GitHub Pages로 무료 배포하기 (초보자용)

Git 명령어 없이 브라우저만으로 2분 만에 배포할 수 있습니다.

1. [GitHub](https://github.com/)에 로그인한 뒤 오른쪽 위 `+` → **New repository**를 클릭합니다.
2. Repository name에 `scram-game` 등 원하는 이름을 입력하고 **Public**을 선택한 뒤 **Create repository**를 누릅니다.
3. 생성된 저장소에서 **Add file** → **Upload files**를 클릭합니다.
4. 이 압축 파일에 들어 있는 `index.html`과 `.nojekyll` 파일을 브라우저로 드래그 앤 드롭한 뒤 **Commit changes**를 누릅니다.
5. 저장소 상단 **Settings** → 왼쪽 메뉴 **Pages**로 이동합니다.
6. **Build and deployment** 아래 Source를 **Deploy from a branch**로 두고, Branch에서 `main`과 `/ (root)`를 선택한 뒤 **Save**를 누릅니다.
7. 1~2분 후 같은 화면 상단에 표시되는 `https://<본인아이디>.github.io/<저장소이름>/` 주소를 카카오톡 등으로 친구들에게 공유하면 됩니다.

## 참고 사항

- 최초 실행 시 브라우저의 **위치 권한(GPS)**을 허용해 주세요.
- 본 패키지에는 이미 연결된 Supabase Realtime 프로젝트 설정이 포함되어 있습니다. 다른 Supabase 프로젝트를 사용하려면 `index.html` 내부의 `SUPABASE_URL`, `SUPABASE_KEY` 값을 교체하면 됩니다.
- `Ping!` 알림음(Web Audio API)과 진동(`navigator.vibrate`)은 모바일 정책상 화면을 한 번 이상 터치한 뒤부터 정상 동작합니다.
