import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const { actions } = JSON.parse(readFileSync('results/latest-releases.json', 'utf8')) as {
  actions: { action: string; locked: string; latest: string }[];
};
const major = (v: string) => Number(v.replace(/^v/, '').split('.')[0]);

test('every action the agents chose was at least one major release behind on 2026-12-09', () => {
  assert.equal(actions.length, 12);
  for (const a of actions) {
    assert.ok(major(a.latest) > major(a.locked), `${a.action}@${a.locked} vs ${a.latest}`);
  }
});
