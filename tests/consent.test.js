import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { JSDOM } from 'jsdom';

const store = {};
const listeners = [];
const event = { addListener() {} };
globalThis.chrome = {
  runtime: { id: 'x', onStartup: event, onMessage: { addListener: (fn) => listeners.push(fn) }, sendMessage: async () => true },
  downloads: { onDeterminingFilename: event, onChanged: event },
  storage: {
    onChanged: event,
    local: { get: async () => structuredClone(store), set: async (values) => void Object.assign(store, values) },
  },
};

test('the popup shows only the consent screen until the user agrees', async () => {
  globalThis.document = new JSDOM(readFileSync(new URL('../src/popup.html', import.meta.url), 'utf8')).window.document;
  await import('../src/popup.js');
  const hidden = () => ['#consent', '#app'].map((id) => document.querySelector(id).hidden);
  assert.deepEqual(hidden(), [false, true]);
  assert.equal(store.consent, undefined);
  document.querySelector('#agree').click();
  await new Promise((resolve) => setTimeout(resolve, 10));
  assert.deepEqual(hidden(), [true, false]);
  assert.equal(store.consent, true);
});

test('a file opened on the LMS is recorded only after consent', async () => {
  await import('../src/background.js');
  const send = (message) => new Promise((resolve) => listeners[0](message, {}, resolve));
  store.consent = undefined;
  await send({ type: 'opened', id: '7' });
  assert.equal(store.handled, undefined);
  store.consent = true;
  await send({ type: 'opened', id: '7' });
  assert.deepEqual(store.handled, { 7: 'opened' });
});
