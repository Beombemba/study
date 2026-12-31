---
name: BEOMBEMBA study
description: White paper, black ink, one highlighter. Six study pages that share one stylesheet.
colors:
  ground: "#FFFFFF"
  ink: "#111111"
  ink-2: "#50504C"
  ink-3: "#6A6A65"
  raised: "#F2F2EF"
  hover: "#F7F7F4"
  rule: "#E4E4DF"
  rule-strong: "#C9C9C2"
  highlighter: "#FFD60A"
  highlighter-hover: "#FFDF3D"
  highlighter-wash: "#FFF4B8"
  highlighter-line: "#FFE45C"
  ok: "#0F7A47"
  ok-bar: "#1FA866"
  warn: "#8F5600"
  warn-bar: "#E59A12"
  bad: "#C92A1E"
  bad-bar: "#E2483B"
  night-ground: "#121211"
  night-ink: "#EDEDE8"
  night-ink-2: "#B4B4AD"
  night-ink-3: "#92928B"
  night-raised: "#232321"
  night-rule: "#2B2B28"
  night-rule-strong: "#45453F"
  night-wash: "#322D10"
  night-ok: "#4CCB8B"
  night-warn: "#F0B44A"
  night-bad: "#FF7A6E"
typography:
  display: { fontFamily: "Archivo, Pretendard Variable", fontSize: "28px", fontWeight: 800, letterSpacing: "-0.035em" }
  title: { fontFamily: "Archivo, Pretendard Variable", fontSize: "21px", fontWeight: 800, letterSpacing: "-0.025em" }
  row: { fontFamily: "Archivo, Pretendard Variable", fontSize: "16.5px", fontWeight: 700 }
  body: { fontFamily: "Archivo, Pretendard Variable", fontSize: "16px", fontWeight: 400, lineHeight: 1.65 }
  label: { fontFamily: "Archivo, Pretendard Variable", fontSize: "14px", fontWeight: 500 }
rounded:
  tag: "2px"
  control: "3px"
---

# 디자인 기준

모양은 전부 `study.css` 한 파일에 있다. 각 화면의 `<style>` 뒤에서 덮어쓰고, `<html data-pg="home|normal|b737|carry|lunch|cpt">`로 화면을 구분한다. 색·모서리·글꼴은 `study.css` 맨 위 변수만 고치면 여섯 화면이 같이 바뀐다.

## 규칙

1. **형광 노랑은 "지금 여기"와 "지금 할 것"에만.** 현재 화면·과목·장 표시, 이어서 풀기, 오늘 수업, 검색에서 찾은 글자. 장식으로 쓰지 않는다.
2. **초록·주황·빨강은 결과에만.** 정답률, 정답·오답. 버튼 색으로 쓰지 않는다.
3. **주 버튼은 검정 바탕 흰 글자**(밤에는 노랑 바탕 검정 글자). 한 묶음에 하나. 나머지는 테두리 버튼.
4. **묶음은 줄로 나눈다.** 제목 아래 굵은 줄 2px, 행 사이 가는 줄 1px. 둥근 흰 카드·그림자·유리 효과·옆 막대를 쓰지 않는다. 모서리는 3px, 이름표는 2px.
5. **채운 면 위 글자색은 `var(--on)`.** 밤에는 채운 면이 노랑이라 `#fff`로 쓰면 안 보인다.
6. **밤에는 넓은 밝은 면을 두지 않는다.** 이어서 풀기도 어두운 면에 노란 막대와 버튼만.
7. **아이콘은 `I()`의 선 아이콘.** 화면 글자에 그림문자를 쓰지 않는다. 문제 해설 데이터 안의 기호는 내용이라 그대로 둔다.
8. **글자는 13px 이상**, 본문 대비 4.5:1 이상, 누르는 곳 높이 40px 이상.
9. **떠 있는 버튼으로 내용을 가리지 않는다.** 문제 신고는 화면 맨 아래 제자리.

## 화면별

- **맨 위 이동 줄 `.sn`**: 문제은행 · 노말 연습 · 기종교육 · 필기 이전 · 점심. 모든 화면에 같은 자리.
- **문제은행 홈**: 과목 → 이어서 풀기 → 오답·자주 틀림·별표·검색·Limitations → 약한 챕터 → 모의고사 → 챕터(순서대로/약한 순). PC에서는 약한 챕터와 모의고사가 오른쪽에 붙는다.
- **노말 연습**: 기장 빨강 `--ca`, 부기장 노랑 `--fo`, 단계 청록 `--sec`, 표 보기는 사용자가 정한 것이라 바꾸지 않는다.
- **기종교육**: 상자는 이름표(핵심·주의·금지·왜·함정·암기)로 구분. 글 안의 색(파랑 숫자, 빨강 금지, 노랑 핵심어)은 뜻이 있으니 유지.

## 고칠 때

`study.css`를 바꾸면 `sw.js`의 `CACHE` 번호를 올린다(필기 이전은 `carry/sw.js`가 따로 있다).
