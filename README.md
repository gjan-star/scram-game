# SCRAM — 야외 GPS 술래잡기 (Supabase Realtime 연결 완료!)

**Supabase Realtime(Broadcast + Presence)** 실시간 멀티플레이어 동기화가 `index.html` 안에 **이미 연결되어 있습니다.**
별도의 SQL 테이블 생성이나 DB 마이그레이션, 복잡한 서버 설정 없이 **GitHub Pages에 올리기만 하면 바로 여러 대의 휴대폰으로 플레이할 수 있습니다.**

## 포함된 파일
- `index.html` — SCRAM 실시간 웹 앱 본체 (Supabase Realtime 연동 완료)
- `.nojekyll` — GitHub Pages가 파일을 그대로 서빙하도록 돕는 빈 파일
- `README.md` — 배포 및 플레이 가이드

---

## 1. GitHub Pages로 3분 만에 공개 링크 만들기
1. [GitHub](https://github.com/) 로그인 → 오른쪽 상단 **`+`** → **`New repository`** 클릭
2. **Repository name** 입력 (예: `scram-game`) → **`Public`** 선택 → **`Create repository`**
3. **`Add file`** → **`Upload files`** 클릭 후 **`index.html`** 과 **`.nojekyll`** 을 끌어다 놓고 **`Commit changes`**
   - 숨김 파일(`.nojekyll`)이 안 보이면 macOS는 `Cmd + Shift + .`, Windows 탐색기는 `보기 → 표시 → 숨긴 항목`을 켜세요.
4. 저장소 **`Settings`** → 왼쪽 **`Pages`** → **Source** `Deploy from a branch` → **Branch** `main` / `/ (root)` → **`Save`**
5. 1~2분 뒤 표시되는 **`https://<본인아이디>.github.io/<저장소이름>/`** 주소를 복사해 카카오톡에 공유하세요!

---

## 2. 여러 대의 휴대폰으로 실시간 플레이하기
1. **방장 휴대폰:** **`👑 방장으로 만들기`** 선택 → 생성된 **4자리 방 코드**와 **관리자 PIN**(기본값 `1234`) 확인 → **`방 만들고 실시간 연결`**
2. **친구들 휴대폰:** 같은 링크를 열고 **`🙋 참가자로 입장`** 선택 → 방장에게 받은 **4자리 방 코드** + 닉네임 입력 → **`방 코드로 입장 요청`**
3. **방장 승인:** 방장 휴대폰의 **`참가자`** 탭에서 대기 요청을 **승인/거절**하거나 필요 시 **강퇴**할 수 있습니다.
4. **게임 시작 & 실시간 동기화:**
   - 방장이 **`역할 랜덤 배정 & 실시간 시작`** 을 누르면 모든 휴대폰에서 동시에 **`?` → `RUN` / `SEEK`** 카드가 뒤집히고 동일한 카운트다운이 시작됩니다.
   - **`GPS 연동`** 을 켜면 실제 위치(`navigator.geolocation`)가 약 2.5초마다 공유됩니다. (실내에서는 지도 탭/드래그로 이동 테스트 가능)
   - **`Ping! 보내기`**, 생존/잡힘 상태 변경, 구역 축소, 일시정지/종료가 실시간으로 전파됩니다.
5. **혼자 테스트:** 네트워크가 없거나 혼자 미리 볼 때는 **`⚡ 혼자 체험 (방장 데모 모드)`** 를 누르세요.

---

## 참고 안내
- **보안 키 안내:** `index.html`에 들어있는 `sb_publishable_...` 키는 브라우저 클라이언트용 공개 키입니다.
- **HTTPS 필수:** 스마트폰 브라우저는 **`https://`** 주소(GitHub Pages 기본 제공)에서만 실제 GPS 권한을 허용합니다.
