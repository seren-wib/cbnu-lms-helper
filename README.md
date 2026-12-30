# cbnu-lms-helper

An unofficial Chrome extension for Chungbuk National University students that puts unsubmitted LMS assignments and new lecture files from every course on one screen.

충북대 LMS(E-CAMPUS)의 미제출 과제와 아직 안 받은 강의 파일을 모아 보여주는 비공식 Chrome 확장 프로그램입니다. 충북대학교가 만들거나 승인한 프로그램이 아닙니다.

> [!NOTE]
> Early development. It is not on the Chrome Web Store yet.

## Quickstart

Requires Google Chrome and a [CBNU LMS](https://lms.chungbuk.ac.kr) account.

1. Download this repository: **Code** > **Download ZIP**, then unzip it.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose the unzipped folder.
4. Log in to the LMS, open the extension, click **동의하고 시작** once, then click **불러오기**.

Assignments due within 7 days appear first. Later, submitted and overdue ones are folded below.

Files that already exist on the first run are not listed. After that, a new file stays on the list until you download it, open it on the LMS or click **필요 없음**. Downloads go to `충북대 LMS/<course>/` in your Downloads folder.

## How it works

The extension runs only when you click the button. It reads the course list, then each course's assignment page and main page one at a time with a 500 ms gap, using the LMS login already in your browser.

- It never asks for your ID or password.
- It sends requests only to `lms.chungbuk.ac.kr`. There is no server and no analytics.
- Files marked view-only on the LMS cannot be downloaded.
- Results are stored in the extension's local storage on your computer.

## Development

Requires Node.js 22 or later. The extension itself has no build step.

```bash
npm install
npm test
```
