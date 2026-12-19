# 파티 게임 허브 (MESCLA! + SCRAM)

링크 **단 하나**로 친구들과 **MESCLA!**(초고속 컬러·아이콘 반응 속도 게임)와 **SCRAM**(야외 GPS 술래잡기 & 자동 축소 자기장)을 모두 즐길 수 있는 통합 GitHub Pages 패키지입니다. 두 게임 모두 이미 **Supabase Realtime**이 연결되어 있어 별도 서버나 DB 설정 없이 바로 멀티플레이가 가능합니다.

## 포함 파일 구성

- `index.html` — **파티 게임 허브** (게임 선택 런처, 외부 의존성 없음)
- `mescla.html` — **MESCLA!** (한 화면 1~4인 로컬 + Supabase `mescla-room-<코드>` 인터넷 멀티, 러시/홀드/페어 모드, 설명서 인포그래픽 내장)
- `scram.html` — **SCRAM** (실제 GPS + OpenStreetMap 다크/라이트 지도, 방장 PIN/입장 제어, 경기 중 구역 고정 & 4단계 배그식 자기장, GPS 근접 교차검증 검거, 가이드 인포그래픽 내장)
- `.nojekyll` — GitHub Pages 정적 파일 정상 서빙용 빈 파일
- `README.md` — 배포 안내서

## GitHub Pages로 무료 배포하기 (초보자용, 2분 완성)

1. [GitHub](https://github.com/) 로그인 → 오른쪽 위 `+` → **New repository** 클릭.
2. 저장소 이름(예: `party-games`) 입력, **Public** 선택 후 **Create repository** 클릭.
3. 저장소에서 **Add file** → **Upload files** 클릭.
4. 압축을 푼 **`index.html`, `mescla.html`, `scram.html`, `.nojekyll`** 파일을 한꺼번에 드래그 앤 드롭한 뒤 **Commit changes** 클릭.
5. **Settings** → 왼쪽 메뉴 **Pages** → Source를 **Deploy from a branch**, Branch를 `main` / `/ (root)`로 선택 후 **Save**.
6. 1~2분 뒤 표시되는 `https://<본인아이디>.github.io/<저장소이름>/` 주소를 카카오톡에 공유하면 친구들이 링크 하나로 두 게임을 모두 플레이할 수 있습니다!

## 참고 사항

- 두 게임 내부 상단 **`← 게임 선택`** 버튼으로 언제든 런처 화면으로 돌아올 수 있습니다.
- **SCRAM**은 야외 GPS 권한을 받기 위해 반드시 **https://** 주소(GitHub Pages 기본 제공)로 접속해야 합니다.
- **MESCLA!**와 **SCRAM**은 서로 다른 Supabase Realtime 채널(`mescla-room-*`, `scram-room-*`)을 사용하므로 동시에 다른 방을 열어도 충돌하지 않습니다.

## 출입 승인 구조 (텔레그램 게이트 → 방장 개인 권한)

1. **`index.html` (허브 출입 게이트)**: 처음 접속한 사용자는 닉네임을 입력하고 **`텔레그램으로 입장 승인 요청`**을 보냅니다. (`hub-room-GATE` 채널 + `smart-api` Edge Function)
2. 텔레그램에서 **승인**하면 브라우저(`localStorage`)에 저장되어 **MESCLA!** / **SCRAM** 선택 화면이 열립니다. (직접 `mescla.html`, `scram.html` 주소로 접속해도 미승인 상태라면 허브 게이트로 자동 리다이렉트됩니다.)
3. **게임 내부는 100% 방장 개인 권한**: 승인 이후 방 만들기, 코드 공유, 입장 승인/거절, 강퇴, 게임 시작/종료, 구역 설정은 모두 방장이 직접 제어합니다.
