import { newFiles } from './files.js';
import { loadAll, NotLoggedInError } from './lms.js';
import { LMS, formatDue, formatLeft, overdue, pending, splitByWeek, submittedSoon } from './parse.js';

const $ = (selector) => document.querySelector(selector);
const DAY = 24 * 3600e3;
const send = (message) => chrome.runtime.sendMessage(message);

function el(tag, className, content = '') {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = content;
  return node;
}

function button(label, onClick) {
  const node = el('button', '', label);
  node.type = 'button';
  node.addEventListener('click', () => {
    node.disabled = true;
    onClick();
  });
  return node;
}

function row(path, title, meta) {
  const link = el('a', '');
  link.href = LMS + path;
  link.target = '_blank';
  const info = el('div', 'meta');
  info.append(...meta);
  link.append(el('div', 'title', title), info);
  const li = document.createElement('li');
  li.append(link);
  return li;
}

function assignmentRow(a, now) {
  const open = !a.submitted && a.due !== null && a.due > now;
  const when = formatDue(a.due) + (open ? ` · ${formatLeft(a.due, now)}` : '');
  return row(`/mod/assign/view.php?id=${a.id}`, a.title, [
    el('span', '', a.courseName),
    el('span', open && a.due - now < DAY ? 'when soon' : 'when', when),
  ]);
}

function fileRow(file, { waiting, failed }) {
  const notes = [file.type, file.viewOnly && '열람만 가능', failed && '받지 못함'].filter(Boolean).join(' · ');
  const li = row(`/mod/ubfile/view.php?id=${file.id}`, file.title, [el('span', '', file.courseName), el('span', 'when', notes)]);
  li.querySelector('a').addEventListener('click', () => send({ type: 'opened', id: file.id }));
  if (waiting) li.append(el('span', 'meta', '받는 중'));
  else {
    if (!file.viewOnly) li.append(button(failed ? '다시' : '받기', () => send({ type: 'download', files: [file] })));
    li.append(button('필요 없음', () => send({ type: 'skipped', id: file.id })));
  }
  return li;
}

function courseRow(course, files) {
  const li = document.createElement('li');
  li.append(el('span', '', course.name), button(`전체 ${files.length}개 받기`, () => send({ type: 'download', files })));
  return li;
}

function fold(selector, label, rows) {
  $(selector).hidden = rows.length === 0;
  $(`${selector} summary`).textContent = `${label} ${rows.length}개`;
  $(`${selector} ul`).replaceChildren(...rows);
}

function render({ result, handled = {}, queue = [], active, failed = {} }) {
  if (!result?.files) return;
  const now = Date.now();
  const { near, later } = splitByWeek(pending(result.assignments, now), now);
  const rows = (list) => list.map((a) => assignmentRow(a, now));
  $('#near-count').textContent = near.length || '없음';
  $('#near').replaceChildren(...rows(near));
  fold('#later', '나중에', rows(later));
  fold('#submitted', '7일 안 마감 중 제출 완료', rows(submittedSoon(result.assignments, now)));
  fold('#late', '마감이 지난 미제출', rows(overdue(result.assignments, now)));

  const waiting = new Set([...queue, active?.file].filter(Boolean).map((f) => f.id));
  const files = newFiles(result.files, handled);
  const ready = files.filter((f) => !f.viewOnly && !waiting.has(f.id));
  $('#file-count').textContent = files.length || '없음';
  $('#files').replaceChildren(...files.map((f) => fileRow(f, { waiting: waiting.has(f.id), failed: failed[f.id] })));
  $('#get-all').hidden = ready.length < 2;
  $('#get-all').disabled = false;
  $('#get-all').onclick = () => {
    $('#get-all').disabled = true;
    send({ type: 'download', files: ready });
  };
  const failedCount = Object.keys(failed).length;
  $('#download-status').textContent = waiting.size
    ? `받는 중 · ${waiting.size}개 남음 (창을 닫아도 계속 받습니다)`
    : failedCount
      ? `${failedCount}개를 받지 못했습니다. LMS 로그인을 확인한 뒤 다시 받아 주세요.`
      : '';
  fold(
    '#courses',
    '과목별 전체 받기',
    result.courses
      .map((course) => [course, result.files.filter((f) => f.courseId === course.id && !f.viewOnly)])
      .filter(([, list]) => list.length)
      .map(([course, list]) => courseRow(course, list)),
  );

  const at = new Date(result.loadedAt).toLocaleString('ko-KR', { dateStyle: 'short', timeStyle: 'short' });
  $('#loaded-at').textContent = `${at} 기준 · 과목 ${result.courses.length}개`;
  $('main').hidden = false;
}

const refresh = async () => render(await chrome.storage.local.get(null));

async function load() {
  $('#load').disabled = true;
  try {
    const { seenCourses } = await chrome.storage.local.get('seenCourses');
    const result = await loadAll({
      includeEnded: $('#ended').checked,
      onProgress: (n, total) => ($('#status').textContent = `과목 확인 중 ${n}/${total}`),
    });
    await send({ type: 'loaded', courses: result.courses, files: result.files });
    await chrome.storage.local.set({ result });
    const messages = [];
    if (!seenCourses && result.files.length) {
      messages.push(`이미 올라와 있던 파일 ${result.files.length}개는 목록에서 뺐습니다. 필요하면 '과목별 전체 받기'를 쓰세요.`);
    }
    if (result.failed.length) messages.push(`못 읽은 과목: ${result.failed.join(', ')}`);
    $('#status').textContent = messages.join(' ');
  } catch (error) {
    if (error instanceof NotLoggedInError) {
      const link = el('a', '', 'LMS에 로그인');
      link.href = LMS;
      link.target = '_blank';
      $('#status').replaceChildren(link, '한 다음 다시 눌러 주세요.');
    } else {
      $('#status').textContent = `불러오지 못했습니다 (${error.message})`;
    }
  } finally {
    $('#load').disabled = false;
  }
}

$('#load').addEventListener('click', load);
$('#ended').addEventListener('change', (e) => chrome.storage.local.set({ includeEnded: e.target.checked }));
chrome.storage.onChanged.addListener(refresh);

function showApp(agreed) {
  $('#consent').hidden = agreed;
  $('#app').hidden = !agreed;
}

$('#agree').addEventListener('click', async () => {
  await chrome.storage.local.set({ consent: true });
  showApp(true);
});

const saved = await chrome.storage.local.get(['result', 'includeEnded', 'consent']);
showApp(Boolean(saved.consent));
$('#ended').checked = Boolean(saved.includeEnded);
if (!saved.result?.files) $('#status').textContent = '불러오기를 누르면 과목을 하나씩 확인합니다.';
await refresh();
