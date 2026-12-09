// Prints zizmor's findings per audit for the agent's workflows: as written, locked, and fixed.
import { countByAudit, readScan, type Stage } from './findings.ts';

const scan = readScan();
const stages: Stage[] = ['written', 'locked', 'fixed'];
const rows = countByAudit(scan, stages);
const pad = (s: string | number, n: number) => String(s).padStart(n);

console.log(`zizmor ${scan.zizmor}, 5 workflows, ${scan.scannedOn}`);
console.log(`${'audit'.padEnd(24)}${stages.map((s) => pad(s, 9)).join('')}`);
for (const [audit, counts] of rows) {
  console.log(`${audit.padEnd(24)}${counts.map((c) => pad(c, 9)).join('')}`);
}
const totals = stages.map((s) => scan.stages[s].length);
console.log(`${'total'.padEnd(24)}${totals.map((c) => pad(c, 9)).join('')}`);
