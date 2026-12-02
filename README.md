# 🎧 Dual Listen — 영어(L) + 한국어(R) 유튜브 동시 듣기

같은 유튜브 영상을 **영어 원본**과 **한국어 더빙**으로 동시에 재생하고, **왼쪽 귀로는 영어, 오른쪽 귀로는 한국어**를 들으며 영어 공부를 하는 크롬 확장 프로그램입니다.

> ⚠️ YouTube 및 Google과 무관한 개인 프로젝트입니다.

[English below](#english)

## 만든 이유

모국어는 의식하지 않아도 그냥 나옵니다. 머리를 거치지 않는 것처럼요.

미국에 살 때, 영어로 이야기하다가 문득 그게 모국어처럼 생각을 거치지 않고 나오고 있다는 걸 깨달은 순간이 있었습니다. 그런데 한국에 돌아와 한국어만 듣고 말하다 보니 그 감각을 잃어버렸습니다.

그래서 생각했습니다. **영어와 한국어를 동시에 들으면, 한국어를 쓸 때의 뇌와 영어를 쓸 때의 뇌가 서로 연결되지 않을까?** 모국어가 아닌 말도 모국어처럼 자연스럽게 이해하고 말할 수 있게 되지 않을까? 그 실험을 위해 만든 도구입니다.

## 기능

- 유튜브 시청 페이지 오른쪽 사이드바에 **듀얼 리스닝 패널** 추가
- 메인 영상은 **영어 원본**, 패널 안의 작은 영상은 **한국어 더빙**으로 자동 선택
- 두 영상 **자동 싱크**: 재생, 정지, 구간 이동, 재생 속도를 메인 영상에 맞춰 따라감
- **듣기 모드**: 좌우 분리 / 둘 다 양쪽 귀 / 영어만 / 한국어만
- 영어와 한국어 **볼륨을 따로 조절** (최대 150%)
- **싱크 보정**: 한국어를 최대 3초까지 늦추거나 당기기
- **⏪ 5초 되감기**: 방금 문장 다시 듣기
- 채널이 한국어판을 별도 영상으로 올린 경우, 그 영상 주소를 넣어 오른쪽에서 재생

## 설치

크롬 웹 스토어에는 등록돼 있지 않습니다. 직접 불러와서 설치합니다.

1. 이 저장소를 내려받습니다. **Code → Download ZIP**으로 받아 압축을 풀거나, 아래 명령을 사용하세요.
   ```
   git clone https://github.com/chiprgmj/dual-listen.git
   ```
2. 크롬 주소창에 `chrome://extensions`를 입력합니다.
3. 오른쪽 위 **개발자 모드**를 켭니다.
4. **압축해제된 확장 프로그램을 로드합니다**를 누르고 `extension` 폴더를 선택합니다.
5. 이미 열려 있던 유튜브 탭은 새로고침합니다.

엣지, 브레이브, 웨일, 아크 등 크롬 기반 브라우저에서도 같은 방법으로 설치할 수 있습니다.

## 사용법

1. **한국어 더빙이 있는 영상**을 엽니다. 영상의 ⚙ → 오디오 트랙에 '한국어'가 보이는 영상이어야 합니다.
2. 오른쪽 사이드바 맨 위의 **🎧 듀얼 리스닝 → ▶ 듀얼 시작**을 누릅니다.
3. **이어폰을 끼고** 듣습니다.
4. 재생, 정지, 구간 이동은 **왼쪽 메인 영상에서** 하세요. 오른쪽은 자동으로 따라옵니다.

## 📱 모바일에서 쓰고 싶다면

크롬 확장은 PC 전용입니다. 안드로이드폰에서는 **파이어폭스**용 버전을 쓸 수 있어요. [Releases](https://github.com/chiprgmj/Dual-Listen/releases/latest)에서 `.xpi` 파일을 받아, 릴리스 페이지의 설치 방법대로 설치하세요. (실험 버전이며, 자동 업데이트는 되지 않습니다.)

## 추천 채널

한국어 더빙이 있는 영어 채널입니다. 2026년 12월에 각 채널의 최근 영상으로 한국어 오디오 트랙을 직접 확인했습니다.

**⭐ 제작자의 추천: [The Diary Of A CEO](https://www.youtube.com/@TheDiaryOfACEO)**
스티븐 바틀렛이 기업가, 과학자, 전문가와 나누는 긴 인터뷰 팟캐스트입니다. 실제 대화체 영어를 길게 들을 수 있고, 채널에서 직접 만든 한국어 더빙이 제공됩니다.

| 채널 | 분야 | 한국어 더빙 | 영어 스타일 |
|---|---|---|---|
| [The Diary Of A CEO](https://www.youtube.com/@TheDiaryOfACEO) | 인터뷰 팟캐스트 | 제작자 더빙 | 자연스러운 대화체 (영국·미국 혼합) |
| [Huberman Lab](https://www.youtube.com/@hubermanlab) | 뇌과학·건강 팟캐스트 | 자동 더빙 (일부 영상) | 차분한 설명형, 전문 용어 많음 |
| [Ali Abdaal](https://www.youtube.com/@aliabdaal) | 생산성·자기계발 | 자동 더빙 | 또박또박한 영국 영어 |
| [Johnny Harris](https://www.youtube.com/@johnnyharris) | 국제 정세 다큐 | 자동 더빙 | 내레이션, 속도 빠른 편 |
| [CNBC](https://www.youtube.com/@CNBC) | 경제·비즈니스 다큐 | 자동 더빙 | 뉴스식 표준 미국 영어 |
| [Vox](https://www.youtube.com/@Vox) | 시사 해설 | 자동 더빙 (일부 영상) | 설명형 내레이션 |
| [Mark Rober](https://www.youtube.com/@MarkRober) | 과학·공학 실험 | 제작자 더빙 | 쉽고 밝은 미국 영어 |
| [MrBeast](https://www.youtube.com/@MrBeast) | 예능 | 제작자 더빙 | 쉽고 빠른 미국 영어 |

- **제작자 더빙:** 채널이 직접 더빙 트랙을 올린 경우입니다. 대체로 성우 더빙이나 고품질 AI 더빙입니다.
- **자동 더빙:** 유튜브가 AI로 만든 더빙입니다. 목소리가 다소 기계적일 수 있지만, 문장이 원문에 가깝게 대응돼서 비교하며 듣기에는 오히려 좋습니다.
- **영상마다 다를 수 있습니다.** 같은 채널이라도 더빙이 없는 영상이 있으니, 영상의 ⚙ → 오디오 트랙에 '한국어'가 있는지 확인하세요.
- 확인 당시 Kurzgesagt, Veritasium, MKBHD, Lex Fridman, TED 채널의 최근 영상에는 한국어 트랙이 없었습니다.
- **채널을 찾는 팁:** 영어 영상의 설명란에 "auto-dubbed" 표시가 있으면 자동 더빙 트랙이 있는 영상입니다.

## 작동 방식

- 오른쪽 플레이어는 같은 영상의 유튜브 시청 페이지를 iframe으로 띄우고 플레이어만 보이게 한 것입니다. 유튜브는 자기 사이트 안에 넣은 퍼가기(embed) 플레이어를 오류 152-4로 막기 때문에 이 방식을 씁니다.
- 좌우 분리는 Web Audio API의 `StereoPannerNode`를 사용합니다.
- 오디오 트랙 자동 선택에는 유튜브 플레이어의 **비공개 함수**(`getAvailableAudioTracks`, `setAudioTrack`)를 씁니다.

## 알려진 한계

- **유튜브가 업데이트되면 깨질 수 있습니다.** 비공개 기능에 의존하기 때문입니다. 트랙 자동 선택이 실패하면 각 플레이어의 ⚙ → 오디오 트랙에서 직접 고르면 됩니다.
- 같은 영상을 두 번 여는 방식이라 **시청 기록과 조회수가 중복될 수 있습니다**.
- 영상을 두 개 스트리밍하므로 데이터와 CPU를 더 씁니다.
- PC 브라우저 전용입니다. 모바일 크롬은 확장 프로그램을 지원하지 않습니다.
- 영상을 내려받거나 광고를 막지 않습니다. 메인 영상에 광고가 나오는 동안에는 오른쪽 영상도 멈춥니다.

## 파일 구조

```
extension/
├── manifest.json   # 확장 프로그램 설정 (Manifest V3)
├── content.js      # 패널 UI, 오른쪽 플레이어, 싱크, 좌우 분리
├── bridge.js       # 유튜브 플레이어의 오디오 트랙 선택 (페이지 환경에서 실행)
└── panel.css       # 패널 및 오른쪽 플레이어 스타일
```

## 라이선스

[MIT](LICENSE)

---

## English

A Chrome extension for language learners: it plays the same YouTube video twice at once, the **English original in your left ear** and the **Korean dub in your right ear**, kept in sync.

> ⚠️ Personal project, not affiliated with YouTube or Google.

**Why:** Your native language comes out without thinking. When I lived in the US, there were moments I caught myself speaking English the same way, straight out, without translating. Back in Korea, hearing and speaking only Korean, I lost that. This is an experiment: if you hear English and Korean at the same time, maybe the "Korean brain" and the "English brain" start to link up, and a second language can start to feel like a first.

**Features:** a side panel on YouTube watch pages, automatic audio track selection (English original / Korean dub), automatic sync of play, pause, seek and speed, listening modes (split L/R, both ears, English only, Korean only), separate volume controls, a sync offset of up to ±3 s, and a 5-second rewind button.

**Install:** download this repo, open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked**, and select the `extension` folder.

**Requirements:** the video must have a Korean dubbed audio track (⚙ → Audio track). Use headphones.

**Android:** a Firefox version is available in [Releases](https://github.com/chiprgmj/Dual-Listen/releases/latest) (experimental, no auto-update).

**Recommended channels (Korean dub checked Dec 2026):** [The Diary Of A CEO](https://www.youtube.com/@TheDiaryOfACEO) ⭐, [Huberman Lab](https://www.youtube.com/@hubermanlab), [Ali Abdaal](https://www.youtube.com/@aliabdaal), [Johnny Harris](https://www.youtube.com/@johnnyharris), [CNBC](https://www.youtube.com/@CNBC), [Vox](https://www.youtube.com/@Vox), [Mark Rober](https://www.youtube.com/@MarkRober), [MrBeast](https://www.youtube.com/@MrBeast). Availability varies by video.

**Limitations:** it relies on undocumented YouTube player functions and may break when YouTube updates. Opening the same video twice may duplicate watch history and views. Desktop only.

**License:** MIT
