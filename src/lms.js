import { parseFiles } from './files.js';
import { LMS, isLoggedIn, parseAssignments, parseCourses } from './parse.js';

const GAP_MS = 500;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export class NotLoggedInError extends Error {}

async function getPage(path) {
  const res = await fetch(LMS + path, { credentials: 'include' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const doc = new DOMParser().parseFromString(await res.text(), 'text/html');
  if (!isLoggedIn(doc)) throw new NotLoggedInError();
  return doc;
}

// Runs only when the user asks. Two pages per course, one at a time.
export async function loadAll({ includeEnded, onProgress }) {
  const courses = parseCourses(await getPage('/')).filter((c) => c.active || includeEnded);
  const assignments = [];
  const files = [];
  const failed = [];
  for (const [i, course] of courses.entries()) {
    onProgress(i + 1, courses.length);
    await wait(GAP_MS);
    try {
      const doc = await getPage(`/mod/assign/index.php?id=${course.id}`);
      assignments.push(...parseAssignments(doc, course));
      await wait(GAP_MS);
      files.push(...parseFiles(await getPage(`/course/view.php?id=${course.id}`), course));
    } catch (error) {
      if (error instanceof NotLoggedInError) throw error;
      failed.push(course.name);
    }
  }
  return { assignments, files, courses, failed, loadedAt: Date.now() };
}
