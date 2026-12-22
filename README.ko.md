# Fridge of Disappointment

[English](README.md) | [简体中文](README.zh-CN.md) | [日本語](README.ja.md) | [Español](README.es.md) | [Português](README.pt.md) | [Français](README.fr.md) | [Deutsch](README.de.md) | [Русский](README.ru.md) | [العربية](README.ar.md) | 한국어 | [हिन्दी](README.hi.md)

Fridge of Disappointment는 보유 식재료와의 불일치도를 기준으로 레시피를 추천하는 크로스플랫폼 애플리케이션입니다. 사용자가 등록한 식재료와 레시피에 필요한 식재료를 비교하여, 부족한 식재료의 비율이 가장 높은 레시피를 우선적으로 표시합니다.

카탈로그에는 레시피 3,332개, 출처가 명시된 조리 단계 21,239개, 정규화된 식재료 ID 6,086개가 포함됩니다. 확인된 원산지는 130개 국가 및 지역이며, 불명확한 경우 별도로 표시합니다. 120가지 언어 및 표시 모드를 제공합니다. 레시피 조회, 정렬, 데이터 저장은 기기 내에서 수행하며 외부 링크 및 동영상 검색에만 인터넷 연결이 필요합니다.

## 지원 플랫폼

- **Windows x64**: Electron 데스크톱 애플리케이션.
- **Android 6.0 이상**: 서명된 APK로 배포되는 Android 앱.
- iOS 17 이상: SwiftUI 네이티브 앱. iOS 26 이상에서 네이티브 Liquid Glass 지원. [빌드 안내](ios/README.md).

세 플랫폼은 동일한 카탈로그, 추천 규칙 및 인터페이스 어휘를 공유합니다.

## 다운로드

이 소스 트리는 v1.3.0 개발 버전입니다. 현재 공개된 v1.2.0 설치 파일에는 확장된 카탈로그가 포함되어 있지 않습니다.

[최신 공개 릴리스](https://github.com/nocoe-ohayo/fridge-of-disappointment/releases/latest)

| 플랫폼 | 배포 형식 |
| --- | --- |
| Windows x64 | 포터블 ZIP. 압축을 풀고 Fridge of Disappointment.exe 실행. |
| Android 6.0+ | 서명된 APK. |
| iOS 17+ | Xcode 프로젝트. 시뮬레이터 빌드와 미서명 기기용 빌드를 생성하며 App Store 및 TestFlight 배포는 아직 제공되지 않습니다. |
| 검증 | release.json의 SHA-256 체크섬. |

Windows는 Authenticode 서명이 없습니다. Android는 동일한 서명 인증서와 증가하는 버전 코드를 사용합니다. Windows 및 Android 업데이트는 GitHub Releases에서 직접 다운로드하며, iOS 실기기 설치에는 승인된 Apple 개발팀의 서명이 필요합니다.

## 추천 모델

```text
compatibility(P, R)   = |P ∩ R| / |R|
incompatibility(P, R) = 1 - compatibility(P, R)
```

P는 보유 식재료 ID의 집합, R은 레시피에 필요한 식재료 ID의 집합입니다. 기본 모드는 불일치도를 최대화하고 일반 모드는 일치도를 최대화합니다. 동률은 누락 식재료 수의 내림차순, 레시피 ID의 오름차순으로 정렬합니다. 정수 교차곱으로 비율을 비교하고 화면에 표시할 때만 반올림합니다. 수량, 대체 재료, 영양 및 알레르기는 평가하지 않습니다.

## 구현

- 식재료 검색, 별칭, 로컬 재고 저장 및 레시피 필터.
- 출처가 표시된 식재료 분량과 조리 단계. 기계 번역 여부 명시.
- YouTube, TikTok, Douyin, Bilibili, Google에서 사용자 동작에 의한 조리 영상 검색. 일부 영상 링크는 별도 선정.
- 미국 정부의 식품 취급, 조리 온도, 잠재적 알레르기 유발 물질 안내. 이름 기반 확인은 알레르기 안전을 보장하지 않습니다.
- Windows Electron, Android Java WebView, iOS SwiftUI. Swift로 동일한 정렬 규칙 구현.
- 반투명 컨트롤, 밝은/어두운 테마 및 접근성 대체 표시. 계정, 백엔드, 원격 측정 없음.

## 언어

처음 실행하면 영어가 선택됩니다. 검색 가능한 목록에서 영어는 맨 위, 중국어 간체와 번체는 맨 아래에 두고 나머지는 시작 시 섞습니다. 레시피 이름과 단계는 대체로 원문 언어를 유지하며 실험적 모드에는 근사 표현이 사용될 수 있습니다. [현지화 설명](docs/GLASS-I18N.md)을 참고하세요.

## 개발

Node.js 20 이상과 개발 미리보기를 위한 Python 3가 필요합니다. iOS는 Xcode 26 이상이 설치된 Mac이 필요합니다. [빌드 및 서명](docs/RELEASING.md)과 [QA 보고서](docs/QA.md)를 참고하세요. 벤치마크는 합성 식재료 목록을 사용합니다.

```sh
npm run prepare-data
npm test
npm run benchmark
npm start
```

## 라이선스

코드: MIT. 데이터: CC BY-SA 4.0. UniTools World Recipes, 영어 Wikibooks Cookbook, 폴란드어 Wikibooks 기반 Open recipe corpus 일부를 사용합니다. [출처 및 재현 방법](DATA-LICENSE.md)을 참고하세요.
