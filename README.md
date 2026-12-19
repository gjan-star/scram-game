# SCRAM — 야외 GPS 술래잡기 (GitHub Pages 배포 & 보안 가이드)

별도의 `git` 명령어나 개발 도구 없이 **웹 브라우저에서 드래그 앤 드롭만으로** 공개 링크를 만들고 카카오톡으로 공유할 수 있는 패키지입니다.

## 포함된 파일
- `index.html` — SCRAM 모바일 웹 앱 본체 (방장 제어판·입장 제한 포함, 외부 라이브러리 의존성 없음)
- `.nojekyll` — GitHub Pages가 파일을 그대로 서빙하도록 돕는 빈 파일
- `README.md` — 배포 및 보안 설정 가이드 문서

---

## 1. 방장(관리자) 모드 & 입장 제한 기능
앱을 실행하면 **입장 화면(Room Gate)** 이 먼저 나타납니다.

- **방장으로 방 만들기 (Host):** 4자리 **방 코드**가 자동 생성되며, 원하는 4자리 **관리자 PIN**(기본값 `1234`)을 설정합니다.
- **참가자로 입장하기 (Player):** 일치하는 **4자리 방 코드**와 닉네임을 입력해야 입장할 수 있습니다. 코드가 틀리거나 방장이 **입장 마감(잠금)**을 켠 상태면 입장이 차단됩니다.
- **혼자 체험 (데모):** 테스트할 때는 버튼 한 번으로 방장 데모 모드에 바로 진입할 수 있습니다.
- **방장 전용 제어판:**
  - 입장 열기 / 마감(잠금) 토글
  - 참가자 탭에서 **대기 요청 승인 / 거절** 및 기존 참가자 **강퇴**
  - 역할 배정 & 매치 시작/일시정지/강제 종료, 안전 구역 축소, **강제 Ping! 발송**
  - 참가자 모드에서는 상단의 `🙋 참가자` 배지 또는 `🔑 PIN 해제` 버튼으로 관리자 PIN을 입력해 권한을 해제할 수 있습니다.

---

## 2. GitHub Pages 배포 방법 (3분 완성)

### ① 새 저장소(Repository) 만들기
1. [GitHub](https://github.com/) 로그인 → 오른쪽 상단 **`+`** → **`New repository`** 클릭
2. **Repository name** 입력 (예: `scram-game`) 후 **`Public`** 선택
3. **`Create repository`** 클릭

### ② 브라우저에서 파일 업로드하기
1. **`Add file`** → **`Upload files`** 클릭
2. 압축을 푼 **`index.html`** 과 **`.nojekyll`** 파일을 브라우저로 끌어다 놓기
   - 숨김 파일(`.nojekyll`)이 안 보이면 macOS는 `Cmd + Shift + .`, Windows 탐색기는 `보기 → 표시 → 숨긴 항목`을 켜세요.
3. **`Commit changes`** 클릭

### ③ GitHub Pages 켜기
1. 저장소 상단 **`Settings`** → 왼쪽 메뉴 **`Pages`**
2. **Source**: `Deploy from a branch`
3. **Branch**: `main` / `/ (root)` 선택 → **`Save`** 클릭
4. 1~2분 후 나타나는 **`https://<본인아이디>.github.io/<저장소이름>/`** 주소를 카카오톡에 공유하세요.

---

## 3. 실전 보안 & 다중 휴대폰 연동 안내
- **HTTPS 필수:** 스마트폰 브라우저는 **`https://`** 주소에서만 GPS 위치 권한(`navigator.geolocation`)을 허용합니다.
- **프론트엔드 한계 안내:** 현재 버전의 방 코드·입장 잠금·관리자 PIN은 각 브라우저의 로컬 메모리(`localStorage`)에서 동작하는 데모입니다. GitHub Pages 같은 정적 호스팅에서는 클라이언트 코드만으로는 실제 다른 사람의 휴대폰 접근을 완전히 막을 수 없습니다.
- **실제 야외 멀티플레이어 보안 권장:** 여러 대의 휴대폰을 안전하게 연결하려면 **Firebase Anonymous Auth(익명 로그인) + Realtime Database 보안 규칙**을 함께 연동해 서버에서 방장 권한(`hostUid`)을 검증하는 것을 권장합니다.

### Firebase Realtime Database 보안 규칙 예시
```json
{
  "rules": {
    "rooms": {
      "$roomCode": {
        ".read": "auth != null",
        "settings": {
          ".write": "auth != null && (!data.exists() || data.parent().child('hostUid').val() === auth.uid)"
        },
        "locked": {
          ".write": "auth != null && data.parent().child('hostUid').val() === auth.uid"
        },
        "ping": {
          ".write": "auth != null && data.parent().child('hostUid').val() === auth.uid"
        },
        "players": {
          "$uid": {
            ".write": "auth != null && ($uid === auth.uid || data.parent().parent().child('hostUid').val() === auth.uid)"
          }
        }
      }
    }
  }
}
```
위 규칙을 적용하면 방장(`hostUid`)만 입장 잠금, 매치 설정, 강제 `Ping!`, 타인 강퇴를 수행할 수 있으며 각 참가자는 본인 위치(`players/$uid`)만 갱신할 수 있습니다.
