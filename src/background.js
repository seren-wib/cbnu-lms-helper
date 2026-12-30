import { applyLoaded, isRealFile, savePath } from './files.js';
import { LMS, idFrom } from './parse.js';

const GAP_MS = 500;
const local = chrome.storage.local;

// Storage updates run one after another so that none is lost.
let chain = Promise.resolve();
function locked(task) {
  const run = chain.then(task);
  chain = run.catch((error) => console.error(error));
  return run;
}

async function mark(id, state) {
  const { handled = {}, failed = {} } = await local.get(['handled', 'failed']);
  delete failed[id];
  await local.set({ handled: { ...handled, [id]: state }, failed });
}

async function fail(id) {
  const { failed = {} } = await local.get('failed');
  await local.set({ failed: { ...failed, [id]: true } });
}

// The queue lives in storage because the service worker can stop between downloads.
async function startNext() {
  const { queue = [], active } = await local.get(['queue', 'active']);
  if (active) {
    const [item] = active.downloadId ? await chrome.downloads.search({ id: active.downloadId }) : [];
    if (item?.state === 'in_progress') return;
  }
  const [file, ...rest] = queue;
  if (!file) {
    await local.set({ queue: [], active: null });
    return;
  }
  await local.set({ queue: rest, active: { file } });
  try {
    const downloadId = await chrome.downloads.download({ url: `${LMS}/mod/ubfile/view.php?id=${file.id}` });
    await local.set({ active: { file, downloadId } });
  } catch {
    await fail(file.id);
    await local.set({ active: null });
    await startNext();
  }
}

async function finish(downloadId, ok) {
  const { active } = await local.get('active');
  if (active?.downloadId !== downloadId) return;
  const [item] = await chrome.downloads.search({ id: downloadId });
  if (ok && item && !isRealFile(item.finalUrl || item.url, item.mime)) {
    await chrome.downloads.removeFile(downloadId).catch(() => {});
    ok = false;
  }
  if (ok) await mark(active.file.id, 'saved');
  else await fail(active.file.id);
  await local.set({ active: null });
  await new Promise((resolve) => setTimeout(resolve, GAP_MS));
  await startNext();
}

const handlers = {
  async loaded({ courses, files }) {
    const state = await local.get(['handled', 'seenCourses']);
    await local.set(applyLoaded(state, courses, files));
  },
  async download({ files }) {
    const { queue = [], active, failed = {} } = await local.get(['queue', 'active', 'failed']);
    const waiting = new Set([...queue, active?.file].filter(Boolean).map((f) => f.id));
    const added = [];
    for (const file of files) {
      if (file.viewOnly || waiting.has(file.id)) continue;
      waiting.add(file.id);
      added.push(file);
    }
    for (const file of added) delete failed[file.id];
    await local.set({ queue: [...queue, ...added], failed });
    await startNext();
  },
  opened: ({ id }) => mark(id, 'opened'),
  skipped: ({ id }) => mark(id, 'skipped'),
};

chrome.runtime.onMessage.addListener((message, _sender, reply) => {
  const handler = handlers[message.type];
  if (!handler) return false;
  locked(async () => {
    // Nothing is stored before the user agrees in the popup.
    const { consent } = await local.get('consent');
    if (consent) await handler(message);
  }).then(() => reply(true), () => reply(false));
  return true;
});

chrome.downloads.onDeterminingFilename.addListener((item, suggest) => {
  if (item.byExtensionId !== chrome.runtime.id) {
    suggest();
    return false;
  }
  local.get('active').then(({ active }) => {
    if (!isRealFile(item.finalUrl || item.url, item.mime)) {
      suggest();
      chrome.downloads.cancel(item.id);
    } else if (active?.file.id === idFrom(item.url)) {
      suggest({ filename: savePath(active.file.courseName, item.filename), conflictAction: 'uniquify' });
    } else {
      suggest();
    }
  });
  return true;
});

chrome.downloads.onChanged.addListener(({ id, state }) => {
  if (state?.current === 'complete' || state?.current === 'interrupted') {
    locked(() => finish(id, state.current === 'complete'));
  }
});

chrome.runtime.onStartup.addListener(() => locked(() => local.set({ queue: [], active: null })));
