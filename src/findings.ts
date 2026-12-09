// Reads zizmor's JSON output and counts findings per audit, per stage of the agent's workflows.
import { readFileSync } from 'node:fs';

export type Finding = {
  audit: string;
  severity: string;
  file: string;
  line: number;
  annotation: string;
};

export type Stage = 'written' | 'locked' | 'fixed' | 'narrowed-no-lockfile';

export type Scan = {
  zizmor: string;
  ghActionsLock: string;
  scannedOn: string;
  stages: Record<Stage, Finding[]>;
};

type Location = {
  symbolic: { key: { Local?: { verbatim_path?: string } }; annotation: string; kind: string };
  concrete: { location: { start_point: { row: number } } };
};
type RawFinding = {
  ident: string;
  determinations: { severity: string };
  locations: Location[];
};

/** One finding per zizmor result, keyed to its primary location. */
export function normalize(raw: RawFinding[], root: string): Finding[] {
  return raw.map((f) => {
    const loc = f.locations.find((l) => l.symbolic.kind === 'Primary') ?? f.locations[0];
    const path = loc.symbolic.key.Local?.verbatim_path ?? '';
    return {
      audit: f.ident,
      severity: f.determinations.severity,
      file: path.slice(path.indexOf(root) + root.length).replace(/^\/+/, ''),
      line: loc.concrete.location.start_point.row + 1,
      annotation: loc.symbolic.annotation,
    };
  });
}

export function readScan(path = 'results/scan.json'): Scan {
  return JSON.parse(readFileSync(path, 'utf8')) as Scan;
}

// #region count
/** Findings per audit, for each stage: the table the article quotes. */
export function countByAudit(scan: Scan, stages: Stage[]): Map<string, number[]> {
  const rows = new Map<string, number[]>();
  stages.forEach((stage, i) => {
    for (const f of scan.stages[stage]) {
      const row = rows.get(f.audit) ?? stages.map(() => 0);
      row[i] += 1;
      rows.set(f.audit, row);
    }
  });
  return new Map([...rows].sort((a, b) => b[1][0] - a[1][0] || a[0].localeCompare(b[0])));
}
// #endregion count
