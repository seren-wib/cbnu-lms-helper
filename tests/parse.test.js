import assert from 'node:assert/strict';
import test from 'node:test';
import { JSDOM } from 'jsdom';
import { formatDue, formatLeft, isLoggedIn, overdue, parseAssignments, parseCourses, parseDue, pending, splitByWeek, submittedSoon } from '../src/parse.js';

const doc = (body) => new JSDOM(`<html><body>${body}</body></html>`).window.document;
const course = (id, badge, name) =>
  `<a class="course-link" href="https://lms.chungbuk.ac.kr/course/view.php?id=${id}"><h4 class="coursename"><span class="badge badge-period">${badge}</span>${name}</h4></a>`;
const row = (id, title, due, status) =>
  `<tr><td class="cell c0">1주차</td><td class="cell c1"><a href="view.php?id=${id}">${title}</a></td><td class="cell c2">${due}</td><td class="cell c3">${status}</td></tr>`;

test('reads course id, name and whether it ended', () => {
  const got = parseCourses(doc(course(1, '진행중', '산업 프로젝트 (0281136-01)') + course(2, '종료', '정보검색 (5119006-01)')));
  assert.deepEqual(got, [
    { id: '1', name: '산업 프로젝트', active: true },
    { id: '2', name: '정보검색', active: false },
  ]);
});

test('reads due dates without zero padding as Korean time', () => {
  assert.equal(parseDue('2026-10-1 23:00'), Date.parse('2026-10-01T23:00+09:00'));
  assert.equal(parseDue('-'), null);
});

test('reads the assignment table and skips the header', () => {
  const html = `<table class="generaltable"><tr><th class="c1">과제</th></tr>${row(7, 'HW1', '2026-12-30 00:00', '제출 완료')}${row(8, 'HW2', '-', '미제출')}</table>`;
  const got = parseAssignments(doc(html), { name: '과목' });
  assert.deepEqual(got.map((a) => [a.id, a.title, a.submitted, a.due === null]), [['7', 'HW1', true, false], ['8', 'HW2', false, true]]);
});

test('a course without assignments gives an empty list', () => {
  assert.deepEqual(parseAssignments(doc('<p>이 강좌에는 과제가 없습니다.</p>'), { name: '과목' }), []);
});

test('sorts pending by due date, undated last, and splits overdue', () => {
  const a = (id, due, submitted = false) => ({ id, due, submitted });
  const all = [a('1', null), a('2', 300), a('3', 200), a('4', 50), a('5', 250, true)];
  assert.deepEqual(pending(all, 100).map((x) => x.id), ['3', '2', '1']);
  assert.deepEqual(overdue(all, 100).map((x) => x.id), ['4']);
});

test('keeps only the next 7 days up front', () => {
  const now = parseDue('2026-12-28 10:00');
  const a = (id, due) => ({ id, due: parseDue(due), submitted: false });
  const { near, later } = splitByWeek([a('1', '2027-01-4 09:00'), a('2', '2027-01-11 09:00'), a('3', '-')], now);
  assert.deepEqual([near.map((x) => x.id), later.map((x) => x.id)], [['1'], ['2', '3']]);
});

test('lists submitted assignments due within 7 days', () => {
  const now = parseDue('2026-12-28 10:00');
  const a = (id, due, submitted) => ({ id, due: parseDue(due), submitted });
  const all = [a('1', '2026-12-31 00:00', true), a('2', '2026-12-30 00:00', true), a('3', '2026-12-30 00:00', false), a('4', '2026-12-20 00:00', true)];
  assert.deepEqual(submittedSoon(all, now).map((x) => x.id), ['2', '1']);
});

test('shows midnight as 24:00 of the previous day', () => {
  assert.equal(formatDue(parseDue('2026-12-30 00:00')), '12/29(화) 24:00');
  assert.equal(formatDue(parseDue('2027-01-01 00:00')), '12/31(목) 24:00');
  assert.equal(formatDue(parseDue('2026-10-1 23:00')), '10/1(목) 23:00');
  assert.equal(formatDue(null), '마감 없음');
});

test('shows the time left', () => {
  assert.equal(formatLeft(49 * 3600e3, 0), '2일 남음');
  assert.equal(formatLeft(5 * 3600e3, 0), '5시간 남음');
  assert.equal(formatLeft(60e3, 0), '1시간 안');
});

test('detects a logged out page', () => {
  assert.equal(isLoggedIn(doc('<a href="/login/index.php">로그인</a>')), false);
  assert.equal(isLoggedIn(doc('<a href="https://lms.chungbuk.ac.kr/login/logout.php?sesskey=x">로그아웃</a>')), true);
});
