export const LMS = 'https://lms.chungbuk.ac.kr';

export const text = (el) => (el?.textContent ?? '').replace(/\s+/g, ' ').trim();
export const idFrom = (href) => (href?.match(/[?&]id=(\d+)/) ?? [])[1];

export function isLoggedIn(doc) {
  return Boolean(doc.querySelector('a[href*="/login/logout.php"]'));
}

export function parseCourses(doc) {
  const courses = new Map();
  for (const link of doc.querySelectorAll('a.course-link')) {
    const id = idFrom(link.getAttribute('href'));
    const heading = link.querySelector('.coursename');
    if (!id || !heading) continue;
    const badge = text(heading.querySelector('.badge-period'));
    let name = text(heading);
    if (badge && name.startsWith(badge)) name = name.slice(badge.length).trim();
    name = name.replace(/\s*\([\d-]+\)$/, '');
    courses.set(id, { id, name, active: badge !== '종료' });
  }
  return [...courses.values()];
}

// The LMS prints days without zero padding ("2026-10-1 23:00"), in Korean time.
export function parseDue(value) {
  const m = value.match(/(\d{4})-(\d{1,2})-(\d{1,2})\s+(\d{1,2}):(\d{2})/);
  if (!m) return null;
  const [, y, mo, d, h, mi] = m.map(Number);
  return Date.UTC(y, mo - 1, d, h - 9, mi);
}

export function parseAssignments(doc, course) {
  const rows = [];
  for (const row of doc.querySelectorAll('table.generaltable tr')) {
    const link = row.querySelector('a[href*="/mod/assign/view.php"], a[href*="view.php?id="]');
    const id = idFrom(link?.getAttribute('href'));
    if (!id) continue;
    rows.push({
      id,
      courseName: course.name,
      title: text(link),
      due: parseDue(text(row.querySelector('.c2'))),
      submitted: text(row.querySelector('.c3')).startsWith('제출 완료'),
    });
  }
  return rows;
}

// Assignments without a due date go last.
export function pending(assignments, now) {
  return assignments
    .filter((a) => !a.submitted && (a.due === null || a.due > now))
    .sort((a, b) => (a.due ?? Infinity) - (b.due ?? Infinity) || a.id - b.id);
}

const WEEK = 7 * 24 * 3600e3;

export function splitByWeek(todo, now) {
  const isNear = (a) => a.due !== null && a.due - now <= WEEK;
  return { near: todo.filter(isNear), later: todo.filter((a) => !isNear(a)) };
}

export function overdue(assignments, now) {
  return assignments
    .filter((a) => !a.submitted && a.due !== null && a.due <= now)
    .sort((a, b) => b.due - a.due);
}

export function submittedSoon(assignments, now) {
  return assignments
    .filter((a) => a.submitted && a.due !== null && a.due > now && a.due - now <= WEEK)
    .sort((a, b) => a.due - b.due);
}

// 00:00 is shown as 24:00 of the previous day, which is how people read a midnight deadline.
export function formatDue(due) {
  if (due === null) return '마감 없음';
  const kst = new Date(due + 9 * 3600e3);
  const midnight = kst.getUTCHours() === 0 && kst.getUTCMinutes() === 0;
  const day = midnight ? new Date(kst.getTime() - 60e3) : kst;
  const time = midnight ? '24:00' : kst.toISOString().slice(11, 16);
  return `${day.getUTCMonth() + 1}/${day.getUTCDate()}(${'일월화수목금토'[day.getUTCDay()]}) ${time}`;
}

export function formatLeft(due, now) {
  if (due === null) return '';
  const hours = Math.floor((due - now) / 3600e3);
  if (hours < 1) return '1시간 안';
  return hours < 24 ? `${hours}시간 남음` : `${Math.floor(hours / 24)}일 남음`;
}
