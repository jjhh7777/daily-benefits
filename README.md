# 생활 혜택 아카이브 (daily-benefits)

공공기관·지자체의 설문·퀴즈 이벤트와 생활 혜택을 모아 보여 주는 정적 사이트입니다.
`data/events.json`만 고치면 목록이 바뀝니다. 빌드 도구나 서버는 필요 없습니다.

- 사이트: https://jjhh7777.github.io/daily-benefits/
- 호스팅: GitHub Pages (`main` 브랜치 루트, legacy 빌드)

## 구조

```
index.html          목록 화면 (검색·분류·마감 배지) + 참여 전 체크리스트 가이드
about.html          소개·편집 원칙·면책
contact.html        문의 (오류 제보·추가 제안)
privacy.html        개인정보처리방침 (수집 없음)
assets/style.css    스타일 (라이트/다크)
assets/app.js       events.json 을 읽어 카드 렌더링
data/events.json    이벤트 데이터 (이 파일만 갱신하면 됨)
scripts/validate_events.py  데이터 검사 (선택)
sitemap.xml, robots.txt, ads.txt  (ads.txt 사본 — AdSense가 읽는 파일은 도메인 루트 https://jjhh7777.github.io/ads.txt)
.nojekyll           GitHub Pages 가 Jekyll 처리를 건너뛰게 함
```

## data/events.json 형식

```json
{
  "updatedAt": "2026-12-14T22:30:00+09:00",
  "timezone": "Asia/Seoul",
  "notice": "기간·경품·대상은 주최 기관 공고 기준입니다.",
  "events": [
    {
      "id": "고유-식별자",
      "title": "이벤트 제목",
      "org": "주최 기관",
      "category": "survey",            // survey(설문·퀴즈) | benefit(공공·지원금)
      "region": "전국",                 // 선택: "경기 시흥", "광주" 등
      "prize": "경품·혜택 요약",
      "target": "참여 대상",
      "startDate": "2026-12-01",        // YYYY-MM-DD
      "deadline": "2026-12-20T23:59:00+09:00",  // 상시 혜택은 null
      "announce": "2026-12-23 개별 통지",
      "url": "https://공식-공고-주소",
      "applyUrl": "https://응모-폼-주소",        // 없으면 url 과 같게
      "conditions": ["로그인 없이 참여", "약 5분"],
      "note": "응모 전에 알아 둘 점"
    }
  ]
}
```

규칙:

- `id`는 중복되지 않게. 새 항목을 넣을 때 기존 `id`를 재사용하면 그 항목이 갱신됩니다.
- `deadline`은 한국 시간대 오프셋(`+09:00`)을 붙인 ISO 문자열. 시간이 없으면 `23:59`로.
- `category`는 `survey` 또는 `benefit`. '마감임박'은 화면에서 자동 계산합니다(3일 이내).
- 마감이 지난 항목은 지우거나 두어도 화면에서 자동으로 빠집니다. 매일 갱신 시 정리하는 편이 좋습니다.
- `url`·`applyUrl`은 반드시 `https`이고, 주최 기관(또는 기관이 안내한 폼) 주소만 넣습니다.
- **개인정보 금지**: 이름·전화번호·이메일·주소·계정 ID 등 개인 정보를 제목·메모·경품 칸에 넣지 않습니다.
  이 저장소는 공개되어 있고, 사이트를 통해 누구나 볼 수 있습니다.
- 경품 금액·인원·발표일은 공고에 적힌 값만. 모르면 "공고 미기재"라고 씁니다.

## 갱신 절차 (매일 실행용)

```bash
cd projects/daily-benefits
git pull --ff-only
# data/events.json 수정 (새 이벤트 추가, 지난 이벤트 정리, updatedAt 갱신)
python3 scripts/validate_events.py data/events.json
git add data/events.json
git commit -m "data: 2026-12-15 이벤트 갱신"
git push origin main
```

푸시 후 GitHub Pages가 1~2분 안에 자동 반영합니다.
로컬에서 보려면 `python3 -m http.server 8000` 후 http://localhost:8000 접속
(`fetch`를 쓰므로 `file://`로 열면 목록이 보이지 않습니다).

## 개인정보

사이트는 이름·연락처 같은 방문자 개인정보를 받지 않습니다.
방문 통계는 Google Analytics 4로 집계하고, 광고는 Google AdSense로 게재합니다.
자세한 내용은 `privacy.html`.
