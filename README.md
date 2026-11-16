# 레고 부품 찾기 — 2회차 프로젝트

갤러리에서 레고 부품 사진을 선택하고 Brickognize API로 전송해 가장 유사한 부품 후보를 표시하는 Expo 앱입니다.

## 이번 버전의 기능

- 휴대전화 갤러리에서 사진 한 장 선택
- 선택한 사진 미리보기
- 선택 취소 처리 및 다른 사진 재선택
- Brickognize 부품 인식 API 요청
- 분석 중 로딩 표시와 중복 요청 방지
- 최상위 후보의 부품명, 부품 번호, 유사도, 참고 이미지 표시
- 사진 없음, 인식 결과 없음, 통신 실패 안내

## 실행 방법

Node.js LTS와 Expo Go가 필요합니다.

```bash
npm install
npx expo start
```

터미널에 표시되는 QR 코드를 Expo Go로 스캔합니다. iOS Simulator를 사용한다면 Expo 서버 실행 후 터미널에서 `i`를 누릅니다.

## 수업에서 확인할 핵심 흐름

```text
사진 선택
→ ImagePicker 결과의 assets[0] 저장
→ 선택 이미지 URI로 미리보기
→ FormData의 query_image에 이미지 파일 추가
→ Brickognize POST 요청
→ 응답의 items[0]을 최상위 후보로 표시
```

## 주요 상태

- `selectedImage`: ImagePicker가 반환한 선택 이미지 정보
- `recognizedPart`: Brickognize가 반환한 최상위 부품 후보
- `isAnalyzing`: API 요청 진행 여부
- 모달 관련 상태: 안내 및 오류 메시지 표시

## 참고

Brickognize의 현재 공개 `/predict/parts/` 엔드포인트는 공식 문서에서 legacy/deprecated로 표시되어 있습니다. 이 프로젝트는 수업 시점에 공개된 해당 엔드포인트를 사용하며, 서비스 변경 시 `BRICKOGNIZE_PARTS_URL`을 확인해야 합니다.
