# 2026 충남교육청 사서직 두뇌왕

휴대폰에서 진행자 주소를 열고 **휴대폰 조종석**을 누르면 바로 대회를 조종할 수 있습니다. 노트북에서는 같은 주소에서 **노트북 큰 화면**을 선택합니다. 참가자는 노트북에 뜬 QR을 찍고 이름을 입력해 입장합니다.

- [진행자 화면](https://playthebook.kr/librarianbrain/host/)
- [참가자 화면](https://playthebook.kr/librarianbrain/gest/)
- [달라진 그림 40장 목록](https://playthebook.kr/librarianbrain/pictures/)

## 화면 수정과 배포

Node.js 22 이상에서 아래 명령을 이 폴더 안에서 실행하세요.

```sh
npm ci
npm run build
```

수정한 원본과 빌드된 `assets/`, `host/index.html`, `gest/index.html`을 함께 커밋하면 GitHub Pages에서 새 화면을 제공합니다. `src/components/`에 진행자·참가자·큰 화면이 있고, `src/app/`에 화면 스타일이 있습니다.

대회의 실시간 진행, 정답 판정, 순위 기록은 `src/game/network.ts`에 연결된 대회 서버에서 처리합니다. 휴대폰 조종석을 선택하면 대회 진행 화면이 바로 열립니다. 진행자 주소를 아는 사람은 대회를 조종할 수 있습니다.
