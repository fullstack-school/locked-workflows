// Scans each stage of the agent's workflows with zizmor and writes results/scan.json.
// Needs zizmor 1.32+ on PATH; set GH_TOKEN for its online audits. Each stage is copied into a
// fresh git repository first: zizmor only reads .github/workflows/actions.lock in a git checkout.
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { type Finding, normalize, type Scan } from './findings.ts';

const run = (cmd: string, args: string[], cwd?: string) =>
  execFileSync(cmd, args, { cwd, encoding: 'utf8', maxBuffer: 64 << 20 });

// #region scan
export function scanStage(dir: string, keepLockfile = true): Finding[] {
  const repo = mkdtempSync(join(tmpdir(), 'zizmor-'));
  try {
    cpSync(join(dir, '.github'), join(repo, '.github'), { recursive: true });
    if (!keepLockfile) rmSync(join(repo, '.github/workflows/actions.lock'), { force: true });
    run('git', ['init', '-q'], repo);
    let out: string;
    try {
      out = execFileSync('zizmor', ['--format', 'json', '.'], {
        cwd: repo,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
        maxBuffer: 64 << 20,
      });
    } catch (e) {
      out = (e as { stdout: string }).stdout; // zizmor exits non-zero when it finds something
    }
    return normalize(JSON.parse(out), repo);
  } finally {
    rmSync(repo, { recursive: true, force: true });
  }
}
// #endregion scan

if (import.meta.main) {
  const version = (cmd: string, args: string[]) => run(cmd, args).trim().split(/\s+/).pop() ?? '';
  const scan: Scan = {
    zizmor: version('zizmor', ['--version']),
    ghActionsLock: version('gh', ['actions-lock', '--version']),
    scannedOn: new Date().toISOString().slice(0, 10),
    stages: {
      written: scanStage('agent-workflows/written'),
      locked: scanStage('agent-workflows/locked'),
      fixed: scanStage('agent-workflows/fixed'),
      'narrowed-no-lockfile': scanStage('agent-workflows/locked', false),
    },
  };
  writeFileSync('results/scan.json', `${JSON.stringify(scan, null, 2)}\n`);
  for (const [stage, findings] of Object.entries(scan.stages)) {
    console.log(`${stage}: ${findings.length} findings`);
  }
}
