# cbnu-lms-helper

An unofficial Chrome extension for Chungbuk National University students that collects unsubmitted LMS assignments from every course into one list, sorted by due date.

충북대 LMS(E-CAMPUS)의 안 낸 과제를 마감 순서로 모아 보여주는 비공식 Chrome 확장 프로그램입니다. 충북대학교가 만들거나 승인한 프로그램이 아닙니다.

> [!NOTE]
> Early development. It is not on the Chrome Web Store yet.

## Quickstart

Requires Google Chrome and a [CBNU LMS](https://lms.chungbuk.ac.kr) account.

1. Download this repository: **Code** > **Download ZIP**, then unzip it.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose the unzipped folder.
4. Log in to the LMS, open the extension and click **불러오기**.

Assignments due within 7 days appear first. Later ones and overdue ones are folded below.

## How it works

The extension runs only when you click the button. It reads the course list, then each course's assignment page one at a time with a 500 ms gap, using the LMS login already in your browser.

- It never asks for your ID or password.
- It sends requests only to `lms.chungbuk.ac.kr`. There is no server and no analytics.
- Results are stored in the extension's local storage on your computer.

## Development

Requires Node.js 22 or later. The extension itself has no build step.

```bash
npm install
npm test
```
