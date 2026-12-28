import assert from 'node:assert/strict';
import test from 'node:test';
import { JSDOM } from 'jsdom';
import { applyLoaded, isRealFile, newFiles, parseFiles, savePath } from '../src/files.js';

const item = (id, title, icon, onclick = '') =>
  `<li class="activity ubfile modtype_ubfile" id="module-${id}"><a class="aalink" onclick="${onclick}" href="https://lms.chungbuk.ac.kr/mod/ubfile/view.php?id=${id}"><img class="activityicon" src="https://lms.chungbuk.ac.kr/theme/image.php/x/core/1/f/${icon}-24"><span class="instancename">${title}<span class="accesshide "> 파일</span></span></a><a href="https://example.com/">memo</a></li>`;
const course = (id, active = true) => ({ id, name: `과목${id}`, active });
const file = (id, courseId) => ({ id, courseId });

test('reads downloadable and view-only files', () => {
  const html = item(1, 'w01', 'pdf') + item(2, '2장', 'powerpoint', "window.open('https://lms.chungbuk.ac.kr/mod/ubfile/viewer.php?id=2')") + '<li class="modtype_ubfile">제한된 파일</li>';
  const got = parseFiles(new JSDOM(html).window.document, course('9'));
  assert.deepEqual(got.map((f) => [f.id, f.title, f.type, f.viewOnly, f.courseName]), [['1', 'w01', 'pdf', false, '과목9'], ['2', '2장', 'ppt', true, '과목9']]);
});

test('a file shown twice on the course page is listed once', () => {
  const html = item(1, 'w05', 'pdf') + item(2, 'side_slides', 'archive') + item(1, 'w05', 'pdf');
  const got = parseFiles(new JSDOM(html).window.document, course('9'));
  assert.deepEqual(got.map((f) => f.id), ['1', '2']);
});

test('files already there on the first run are not new', () => {
  const state = applyLoaded({}, [course('1')], [file('10', '1')]);
  assert.deepEqual(newFiles([file('10', '1'), file('11', '1')], state.handled).map((f) => f.id), ['11']);
});

test('a file stays new until it is handled, however often the list is loaded', () => {
  const first = applyLoaded({}, [course('1')], []);
  const files = [file('11', '1')];
  const second = applyLoaded(first, [course('1')], files);
  const third = applyLoaded(second, [course('1')], files);
  assert.equal(newFiles(files, third.handled).length, 1);
  assert.equal(newFiles(files, { ...third.handled, 11: 'saved' }).length, 0);
});

test('files of a course that starts later are new', () => {
  const first = applyLoaded({}, [course('1')], []);
  const files = [file('20', '2')];
  assert.equal(newFiles(files, applyLoaded(first, [course('2')], files).handled).length, 1);
});

test('an ended course is baseline only when seen for the first time', () => {
  const first = applyLoaded({}, [course('1')], []);
  const files = [file('11', '1'), file('30', '3')];
  const state = applyLoaded(first, [course('1', false), course('3', false)], files);
  assert.deepEqual(newFiles(files, state.handled).map((f) => f.id), ['11']);
});

test('builds a safe path per course', () => {
  assert.equal(savePath('데이터베이스시스템', '12주차 실습자료.zip'), '충북대 LMS/데이터베이스시스템/12주차 실습자료.zip');
  assert.equal(savePath('AI: 기초/심화..', '../../a?.pdf'), '충북대 LMS/AI_ 기초_심화/a_.pdf');
});

test('rejects a page saved in place of a file', () => {
  assert.equal(isRealFile('https://lms.chungbuk.ac.kr/pluginfile.php/1/a.pdf', 'application/pdf'), true);
  assert.equal(isRealFile('https://lms.chungbuk.ac.kr/login/index.php', 'text/html'), false);
  assert.equal(isRealFile('https://files.example.com/a.pdf', 'application/pdf'), true);
});
