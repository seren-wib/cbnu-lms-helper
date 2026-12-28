import { idFrom, text } from './parse.js';

const FOLDER = '충북대 LMS';
const TYPES = { pdf: 'pdf', powerpoint: 'ppt', document: 'doc', spreadsheet: 'xls', archive: 'zip', image: '이미지' };

// The course page can show the same file more than once.
export function parseFiles(doc, course) {
  const files = [];
  const seen = new Set();
  for (const item of doc.querySelectorAll('li.modtype_ubfile')) {
    const link = item.querySelector('a[href*="/mod/ubfile/view.php"]');
    const id = idFrom(link?.getAttribute('href'));
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const name = item.querySelector('.instancename');
    const hidden = text(name?.querySelector('.accesshide'));
    let title = text(name);
    if (hidden && title.endsWith(hidden)) title = title.slice(0, -hidden.length).trim();
    const icon = item.querySelector('img.activityicon')?.getAttribute('src')?.match(/\/([a-z]+)-\d+(?:$|[?.])/)?.[1];
    files.push({
      id,
      courseId: course.id,
      courseName: course.name,
      title: title || '이름 없음',
      type: TYPES[icon] ?? '',
      viewOnly: (link.getAttribute('onclick') ?? '').includes('viewer.php'),
    });
  }
  return files;
}

// handled: file id -> 'baseline' | 'saved' | 'opened' | 'skipped'. A file stays new until it is here.
// Files that already existed on the first run, or in an ended course seen for the first time, start as baseline.
export function applyLoaded({ handled = {}, seenCourses = null }, courses, files) {
  const next = { ...handled };
  const seen = new Set(seenCourses ?? []);
  const ended = new Set(courses.filter((c) => !c.active).map((c) => c.id));
  for (const file of files) {
    const baseline = seenCourses === null || (ended.has(file.courseId) && !seen.has(file.courseId));
    if (baseline && !next[file.id]) next[file.id] = 'baseline';
  }
  for (const course of courses) seen.add(course.id);
  return { handled: next, seenCourses: [...seen] };
}

export const newFiles = (files, handled = {}) => files.filter((file) => !handled[file.id]);

const safeName = (name) =>
  name
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_')
    .replace(/^[.\s]+|[.\s]+$/g, '')
    .slice(0, 80) || '이름 없음';

export function savePath(courseName, filename) {
  const base = filename.split(/[\\/]/).pop();
  const dot = base.lastIndexOf('.');
  const ext = dot > 0 ? base.slice(dot).replace(/[^.\p{L}\p{N}]/gu, '') : '';
  return `${FOLDER}/${safeName(courseName)}/${safeName(dot > 0 ? base.slice(0, dot) : base)}${ext}`;
}

// A logged out or view-only request ends on an HTML page instead of the file.
export function isRealFile(finalUrl, mime = '') {
  const url = new URL(finalUrl);
  if (url.hostname === 'lms.chungbuk.ac.kr') return url.pathname.startsWith('/pluginfile.php/');
  return !mime.startsWith('text/html');
}
