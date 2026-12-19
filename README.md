# 파티 게임 허브 (총 9종 실시간 멀티플레이)

링크 **단 하나**로 친구들과 9종의 실시간 멀티플레이 파티 게임을 즐길 수 있는 통합 GitHub Pages 패키지입니다. 모든 게임은 **Supabase Realtime**으로 연동되며, 별도 서버나 DB 구축 없이 정적 파일 업로드만으로 바로 실행할 수 있습니다.

## 포함 파일 구성

- `index.html` — **파티 게임 허브** (텔레그램 출입 승인 게이트, **📱 QR 코드 초대 모달**, 아바타 설정, 게임 9종 런처)
- `avatar.js` — **공통 프로필 사진 모듈** (`📸 카메라로 바로 찍기` + `🖼️ 앨범에서 선택` + 터치 드래그/확대 크롭 + `96×96px` 경량 압축 저장 `partyHubAvatar` + `🗑️ 사진 삭제`)
- `mescla.html` — **MESCLA!** (`mescla-room-<code>`, 초고속 컬러·아이콘 반응 속도 게임, 러시/홀드/페어 모드, 설명서 인포그래픽 내장)
- `scram.html` — **SCRAM** (`scram-room-<code>`, 야외 GPS 술래잡기 & 4단계 배그식 축소 자기장, 교차검증 검거, 가이드 인포그래픽 내장)
- `memory.html` — **ECHO MEMORY** (`memory-room-<code>`, 1인 1타일 · 매 턴 새 랜덤 시퀀스 협동 에코 메모리, 최대 12명 비중복)
- `commute.html` — **출근길 레이스** (`commute-room-<code>`, 타이밍 맞춰 허들·버스·택시·경비원 돌파 레이스)
- `tug.html` — **줄다리기** (`tug-room-<code>`, 고공 철교 위 핑크 vs 민트 비대칭 팀전 & MVP)
- `sled.html` — **펭귄 썰매 대회** (`sled-room-<code>`, 모바일 자이로 기울기 전용 2.5D 설원 레이스, iOS 권한/영점 잡기 지원)
- `draw.html` — **송년회 추첨기 4종** (`draw-room-<code>`, 룰렛·도미노·구슬 레이스·미니 추첨 레이스, 직접 입력 및 실시간 방 자동 추가)
- `blow.html` — **마이크 대결** (`blow-room-<code>`, 풍선 키우기(터트리기) & 8초 함성 대결, Web Audio 마이크 실시간 연동)
- `.nojekyll` — GitHub Pages 정적 파일 정상 서빙용 빈 파일
- `README.md` — 배포 및 사용 안내서

## GitHub Pages로 무료 배포하기

1. [GitHub](https://github.com/) 로그인 → 오른쪽 위 `+` → **New repository** 클릭.
2. 저장소 이름 입력, **Public** 선택 후 **Create repository** 클릭.
3. **Add file** → **Upload files**에서 압축을 푼 **모든 파일**(HTML 9개, `avatar.js`, `.nojekyll`, `README.md`)을 드래그 앤 드롭한 뒤 **Commit changes**.
4. **Settings** → **Pages** → Source를 **Deploy from a branch**, Branch를 `main` / `/ (root)`로 선택 후 **Save**.
5. 생성된 `https://<본인아이디>.github.io/<저장소이름>/` 주소를 공유하거나 허브 메인 화면의 **`📱 QR 코드 초대`**로 스캔해 입장하세요.

## 공통 보안 & 권한 안내

- **출입 승인 게이트 (`hub-room-GATE` + `smart-api`)**: 미승인 상태에서 개별 게임 HTML 주소로 직접 접속하면 자동으로 `index.html`로 이동하며, 관리자의 강제 로그아웃(`force_logout`) 및 시작 시 상태 확인(`check_status`)이 전 게임에 적용되어 있습니다.
- **방 내부 전권**: 허브 승인 이후 각 게임 방의 생성, 코드 공유, 입장 승인(자동 승인 기본 ON), 강퇴, 게임 시작/종료는 모두 **방장 개인 권한**으로 동작합니다.
- **브라우저 권한 참고**: `scram.html`(GPS), `sled.html`(iOS 자이로 센서), `blow.html`(마이크)은 반드시 **`https://`** 환경(GitHub Pages 기본 제공)에서 접속해 권한을 허용해야 정상 작동합니다.

- **TV 사격장 (`shooter.html`)**: 큰 화면(TV·태블릿) 3D 실내 사격장 + 스마트폰 자이로 권총 컨트롤러(`shooter-room-<4자리코드>`, `55ms` 스로틀링, 영점 잡기, 8발 탄창, 60초 라운드)
