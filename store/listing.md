# Chrome Web Store 입력값 (0.2.0)

업로드 파일: `cbnu-lms-helper-0.2.0.zip` (`git archive --format=zip -o cbnu-lms-helper-0.2.0.zip HEAD manifest.json src`)

## Account

| 항목 | 값 |
|---|---|
| Publisher name | NYsoft |
| Contact email | smeteor0213@gmail.com |

## Store listing

- Category: Education
- Language: 한국어
- Store icon: `src/icons/icon-128.png`
- Screenshots: `store/screenshots/` 3장
- Small promo tile: `store/promo-440x280.png`
- Homepage URL: https://github.com/seren-wib/cbnu-lms-helper
- Support URL: https://github.com/seren-wib/cbnu-lms-helper/issues
- Mature content: 아니요

### Description

```text
충북대학교 학생이 만든 비공식 확장 프로그램입니다. 충북대학교가 만들거나 승인한 프로그램이 아닙니다.

충북대 LMS(E-CAMPUS)의 미제출 과제와 아직 안 받은 강의 파일을 한 화면에 모아 보여줍니다.

기능
- 7일 안에 마감되는 미제출 과제를 먼저 표시
- 제출한 과제와 마감이 지난 과제를 따로 표시
- 설치한 뒤 새로 올라온 강의 파일 표시
- 강의 파일을 과목별 폴더에 저장

사용 방법
1. LMS에 로그인합니다.
2. 확장 프로그램을 열고 처음 한 번 "동의하고 시작"을 누릅니다.
3. "불러오기"를 누릅니다.

개인정보와 접속 방식
- 아이디와 비밀번호를 묻지 않습니다.
- LMS에서 읽은 정보는 사용자의 브라우저에만 저장합니다. 개발자 서버가 없습니다.
- "불러오기"를 누를 때만 과목을 하나씩 확인합니다.
- LMS에서 열람만 허용한 파일은 받지 않습니다.

받은 강의 자료의 저작권은 담당 교수자 등 저작권자에게 있습니다. 본인 학습에만 사용하고 다른 사람에게 공유하지 마세요.
```

## Privacy practices

### Single purpose

```text
Shows a Chungbuk National University student their own unsubmitted assignments and new lecture files from the university LMS (lms.chungbuk.ac.kr) in one popup, and downloads those files when the student clicks a button.
```

### Permission justification

`storage`

```text
Saves the loaded assignment and file list, which files were already downloaded, opened or dismissed, the download queue, and one view setting on the user's own device.
```

`downloads`

```text
Downloads the lecture files the user chooses, saves them in a folder named after the course, and checks whether each download finished.
```

Host permission `https://lms.chungbuk.ac.kr/*`

```text
Reads the user's course list, assignment pages and course pages when the user clicks the load button, using the login already in the browser. A content script on course and file list pages detects clicks on lecture file links so that opened files are no longer listed as new. No other site is accessed.
```

### Remote code

No, I am not using remote code.

### Data usage

- 체크: Website content (과목, 과제, 파일 목록)
- 체크: User activity (LMS에서 강의 파일 link를 클릭했는지)
- 나머지는 체크하지 않음
- 준수 확인 3개는 모두 체크

### Privacy policy URL

https://seren-wib.github.io/nysoft/cbnu-lms-helper/privacy/

## Distribution

- 가격: 무료
- Visibility: 친구 테스트 동안 Unlisted, 2월 공개 때 Public
- Regions: South Korea
