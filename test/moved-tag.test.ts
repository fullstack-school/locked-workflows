import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

type Run = { id: number; conclusion: string; ran: string | null; output: string };
type Move = { name: string; tagCommit: string; runs: { noLockfile: Run; lockfile: Run } };
const record = JSON.parse(readFileSync('results/moved-tag.json', 'utf8')) as {
  lockedCommit: string;
  moves: Move[];
};

test('without the lockfile, every run took whatever commit the tag pointed at', () => {
  for (const move of record.moves) {
    assert.equal(move.runs.noLockfile.ran, move.tagCommit, move.name);
    assert.equal(move.runs.noLockfile.conclusion, 'success', move.name);
  }
});

test('with the lockfile, the job ran the locked commit or did not start', () => {
  const [, forward, rewritten] = record.moves;
  assert.equal(forward.runs.lockfile.ran, record.lockedCommit);
  assert.equal(rewritten.runs.lockfile.ran, null);
  assert.equal(rewritten.runs.lockfile.conclusion, 'failure');
  assert.match(rewritten.runs.lockfile.output, /does not match ref `v1.0.0`/);
});
