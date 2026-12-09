import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

const dir = (stage: string) => join('agent-workflows', stage, '.github/workflows');
const workflows = (stage: string) =>
  readdirSync(dir(stage))
    .filter((f) => f.endsWith('.yml'))
    .sort();
const read = (stage: string, file: string) => readFileSync(join(dir(stage), file), 'utf8');
const usesOf = (text: string) =>
  [...text.matchAll(/^\s*(?:- )?uses: ([^\s#]+)/gm)].map((m) => m[1]);

test('the lockfile lists every action each locked workflow uses', () => {
  const lock = read('locked', 'actions.lock');
  for (const file of workflows('locked')) {
    const block = lock.split(`'.github/workflows/${file}':`)[1]?.split(/\n {4}'/)[0] ?? '';
    for (const uses of usesOf(read('locked', file))) {
      assert.ok(block.includes(`'${uses}'`), `${file}: ${uses} is not in actions.lock`);
    }
  }
});

test('locking changed only uses: lines, each narrowed to a full version of the same tag', () => {
  let changed = 0;
  for (const file of workflows('written')) {
    const before = read('written', file).split('\n');
    const after = read('locked', file).split('\n');
    assert.equal(after.length, before.length, file);
    before.forEach((line, i) => {
      if (line === after[i]) return;
      changed += 1;
      const [, action, tag] = line.match(/uses: ([^@]+)@(v\d+)$/) ?? [];
      assert.match(
        after[i],
        new RegExp(`uses: ${action}@${tag}\\.\\d+\\.\\d+$`),
        `${file}:${i + 1}`,
      );
    });
  }
  assert.equal(changed, 18);
});

test('the fixes keep every uses: line, so the lockfile still matches', () => {
  for (const file of workflows('fixed')) {
    assert.deepEqual(usesOf(read('fixed', file)), usesOf(read('locked', file)), file);
  }
  assert.equal(read('fixed', 'actions.lock'), read('locked', 'actions.lock'));
});
