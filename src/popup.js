import { loadAssignments, NotLoggedInError } from './lms.js';
import { LMS, formatDue, formatLeft, overdue, pending, splitByWeek } from './parse.js';

const $ = (selector) => document.querySelector(selector);
const DAY = 24 * 3600e3;

function el(tag, className, content) {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = content;
  return node;
}

function item(a, now) {
  const link = document.createElement('a');
  link.href = `${LMS}/mod/assign/view.php?id=${a.id}`;
  link.target = '_blank';
  const soon = a.due !== null && a.due > now && a.due - now < DAY;
  const left = a.due !== null && a.due > now ? ` · ${formatLeft(a.due, now)}` : '';
  const meta = el('div', 'meta', '');
  meta.append(
    el('span', '', a.courseName),
    el('span', soon ? 'when soon' : 'when', formatDue(a.due) + left),
  );
  link.append(el('div', 'title', a.title), meta);
  const li = document.createElement('li');
  li.append(link);
  return li;
}

function fold(selector, label, items, now) {
  $(selector).hidden = items.length === 0;
  $(`${selector} summary`).textContent = `${label} ${items.length}개`;
  $(`${selector} ul`).replaceChildren(...items.map((a) => item(a, now)));
}

function render(result) {
  const now = Date.now();
  const { near, later } = splitByWeek(pending(result.assignments, now), now);
  $('#pending').replaceChildren(...near.map((a) => item(a, now)));
  fold('#later', '나중에', later, now);
  fold('#late', '마감이 지난 미제출', overdue(result.assignments, now), now);

  const at = new Date(result.loadedAt).toLocaleString('ko-KR', { dateStyle: 'short', timeStyle: 'short' });
  const failed = result.failed.length ? ` · 못 읽은 과목: ${result.failed.join(', ')}` : '';
  const count = near.length ? `${near.length}개` : '7일 안에 낼 과제 없음';
  $('#status').textContent = `${count} · 과목 ${result.courseCount}개 · ${at} 기준${failed}`;
}

async function load() {
  $('#load').disabled = true;
  try {
    const result = await loadAssignments({
      includeEnded: $('#ended').checked,
      onProgress: (n, total) => ($('#status').textContent = `과목 확인 중 ${n}/${total}`),
    });
    await chrome.storage.local.set({ result });
    render(result);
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

const saved = await chrome.storage.local.get(['result', 'includeEnded']);
$('#ended').checked = Boolean(saved.includeEnded);
if (saved.result) render(saved.result);
else $('#status').textContent = '불러오기를 누르면 과목을 하나씩 확인합니다.';
