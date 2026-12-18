# kr-public-holidays

대한민국 공휴일 계산 라이브러리 — 음력 공휴일(설날·부처님오신날·추석), **대체공휴일**, 임시공휴일·선거일, 영업일 계산까지. 의존성 없음.

Korean public holidays for JavaScript — lunar holidays, substitute holidays (대체공휴일), election days, and business-day helpers. Zero dependencies.

- ✅ 2014–2050년 지원
- ✅ 음력 공휴일 양력 날짜 내장 (한국천문연구원 기준 음력 데이터)
- ✅ 대체공휴일 규칙 자동 계산 (2014년 도입, 2021년·2023년 확대 반영)
- ✅ 영업일 판별 / N영업일 후 날짜 계산
- ✅ 새로 지정되는 임시공휴일 직접 추가 가능

## 설치 / Install

```bash
npm install github:di344590-hue/kr-public-holidays
```

## 사용법 / Usage

```js
import {
  getHolidays,
  isHoliday,
  getHolidaysOn,
  isBusinessDay,
  addBusinessDays,
  addCustomHoliday,
} from "kr-public-holidays";

getHolidays(2026);
// [
//   { date: "2026-01-01", name: "신정", nameEn: "New Year's Day", type: "public" },
//   { date: "2026-02-16", name: "설날 연휴", nameEn: "Seollal Holiday", type: "public" },
//   ...
//   { date: "2026-03-02", name: "대체공휴일 (삼일절)", nameEn: "Substitute Holiday (Independence Movement Day)", type: "substitute" },
//   ...
// ]

isHoliday("2026-09-25");          // true  (추석)
isHoliday(new Date(2026, 4, 25)); // true  (대체공휴일, 부처님오신날)

getHolidaysOn("2025-05-05").map((h) => h.name);
// ["어린이날", "부처님오신날"]

isBusinessDay("2026-12-25");      // false (기독탄신일)

// 2024-02-08(목) 다음 영업일 → 설날 연휴와 대체공휴일을 건너뜀
addBusinessDays("2024-02-08", 1); // "2024-02-13"
addBusinessDays("2024-02-13", -1); // "2024-02-08"

// 새로 발표된 임시공휴일 추가
addCustomHoliday({ date: "2027-06-01", name: "임시공휴일", nameEn: "Temporary Holiday" });
```

## API

| 함수 | 설명 |
|---|---|
| `getHolidays(year)` | 해당 연도의 공휴일 목록 (날짜순). 같은 날 두 공휴일이 겹치면 둘 다 들어 있음 |
| `getHolidaysOn(date)` | 해당 날짜의 공휴일 배열 (없으면 `[]`) |
| `isHoliday(date)` | 공휴일 여부 (주말 자체는 포함하지 않음) |
| `isBusinessDay(date)` | 토·일·공휴일이 아니면 `true` |
| `addBusinessDays(date, n)` | `n`영업일 후(음수면 전) 날짜. `n = 0`이면 그 날 또는 다음 영업일 |
| `addCustomHoliday({ date, name, nameEn? })` | 라이브러리에 없는 공휴일 추가 |
| `toISODate(date)` | `Date` 또는 `"YYYY-MM-DD"`를 `"YYYY-MM-DD"`로 변환 |

- `date` 인자는 `"YYYY-MM-DD"` 문자열 또는 `Date`(로컬 날짜 기준)를 받습니다.
- `type`은 `"public"`(법정 공휴일), `"substitute"`(대체공휴일), `"temporary"`(임시공휴일·선거일) 중 하나입니다.

## 포함된 공휴일

신정, 설날 연휴(3일), 삼일절, 어린이날, 부처님오신날, 현충일, 광복절, 추석 연휴(3일), 개천절, 한글날, 기독탄신일, 그리고 대체공휴일과 이미 지정된 임시공휴일·선거일.

### 대체공휴일 규칙

「관공서의 공휴일에 관한 규정」 제3조 기준:

| 공휴일 | 대체공휴일이 생기는 경우 | 적용 시작 |
|---|---|---|
| 설날·추석 연휴 | 일요일 또는 다른 공휴일과 겹칠 때 | 2014년 |
| 어린이날 | 토·일요일 또는 다른 공휴일과 겹칠 때 | 2014년 |
| 삼일절·광복절·개천절·한글날 | 토·일요일 또는 다른 공휴일과 겹칠 때 | 2021년 광복절부터 |
| 부처님오신날·기독탄신일 | 토·일요일 또는 다른 공휴일과 겹칠 때 | 2023년 부처님오신날부터 |

대체공휴일은 해당 공휴일(설날·추석은 연휴 마지막 날) 다음의 첫 번째 평일 비공휴일로 정해집니다.

## 주의할 점

- **임시공휴일과 선거일**은 정부가 그때그때 지정하므로, 이 라이브러리에는 이미 지정된 날만 들어 있습니다 (2026-06-03 지방선거까지). 새로 지정되면 `addCustomHoliday()`로 추가하거나 이 저장소에 이슈/PR을 남겨 주세요.
- 법이 바뀌어 새 공휴일이 생기면 업데이트가 필요합니다.
- 근로자의 날(5/1)은 관공서 공휴일이 아니어서 포함하지 않습니다.

## 개발

```bash
npm test
```

## 기여 / Contributing

틀린 날짜, 새로 지정된 임시공휴일, 법 개정 사항을 발견하면 이슈나 PR로 알려 주세요.

## License

MIT
