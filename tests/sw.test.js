// The service worker's clean-up. All games on the same origin share one set of
// caches, so deleting "everything but mine" breaks the others offline.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

test('activating deletes our old caches and leaves other games alone', async () => {
  const source = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8');
  const current = source.match(/CACHE_NAME = '([^']+)'/)[1];
  const others = ['math-fasters-v2', 'nature-trainer-media-v1', 'workbox-precache-v2-timescaler'];
  const names = new Set(['table-timer-v2', 'game-timer-v3', current, ...others]);
  const handlers = {};
  vm.runInNewContext(source, {
    self: { addEventListener: (type, fn) => { handlers[type] = fn; }, skipWaiting() {}, clients: { claim() {} } },
    caches: { keys: async () => [...names], delete: async (n) => names.delete(n) }
  });
  let done;
  handlers.activate({ waitUntil: (p) => { done = p; } });
  await done;
  assert.deepEqual([...names], [current, ...others]);
});
