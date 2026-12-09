import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import { readScan } from '../src/findings.ts';
import { scanStage } from '../src/scan.ts';

const zizmor = (() => {
  try {
    return execFileSync('zizmor', ['--version'], { encoding: 'utf8' }).trim().split(' ').pop();
  } catch {
    return null;
  }
})();
const recorded = readScan();

test('a fresh zizmor run finds the same findings as the committed results', {
  skip: zizmor !== recorded.zizmor && `needs zizmor ${recorded.zizmor} on PATH`,
}, () => {
  const key = (f: { audit: string; file: string; line: number }) =>
    `${f.file}:${f.line} ${f.audit}`;
  for (const stage of ['written', 'locked', 'fixed'] as const) {
    const fresh = scanStage(`agent-workflows/${stage}`).map(key).sort();
    assert.deepEqual(fresh, recorded.stages[stage].map(key).sort(), stage);
  }
});
