import assert from 'node:assert/strict';
import { test } from 'node:test';
import { countByAudit, readScan } from '../src/findings.ts';

const scan = readScan();
const audits = (stage: keyof typeof scan.stages) =>
  Object.fromEntries([...countByAudit(scan, [stage])].map(([a, [n]]) => [a, n]));

test('the agent pinned none of its 18 action references', () => {
  assert.equal(audits('written')['unpinned-uses'], 18);
  assert.equal(scan.stages.written.length, 26);
});

test('the lockfile clears every unpinned-uses finding and nothing else', () => {
  const written = audits('written');
  const locked = audits('locked');
  assert.equal(locked['unpinned-uses'], undefined);
  delete written['unpinned-uses'];
  assert.deepEqual(locked, written);
  assert.equal(scan.stages.locked.length, 8);
});

test('the drop comes from actions.lock, not from narrowing @v4 to @v4.4.0', () => {
  assert.deepEqual(audits('narrowed-no-lockfile'), audits('written'));
});

test('seven edits and one reasoned ignore clear the eight findings left', () => {
  assert.equal(scan.stages.fixed.length, 0);
});
