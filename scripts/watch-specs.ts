import fs from 'fs';
import path from 'path';
import { spawn } from 'child_process';

const SPEC_DIR = path.resolve('design/specs');
const PR_MODE = process.argv.includes('--pr');
const INCLUDE_CTX = (() => {
  const v = (process.env.SPEC_PLANNER_WITH_CONTEXT || '').toLowerCase();
  return v === '1' || v === 'true' || v === 'yes' || v === 'on';
})();
const CTX_DIR = process.env.SPEC_PLANNER_CONTEXT_DIR || '.';

if (!fs.existsSync(SPEC_DIR)) {
  fs.mkdirSync(SPEC_DIR, { recursive: true });
}

type Debounced = { timer?: NodeJS.Timeout };
const debounceMap = new Map<string, Debounced>();

function log(...args: any[]) { console.log('[watch]', ...args); }

function isJsonSpec(file: string) {
  return file.toLowerCase().endsWith('.json');
}

function slugFrom(file: string) {
  const b = path.basename(file, '.json').toLowerCase();
  return b.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

function runPlan(specPath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const args = ['tsx', 'scripts/spec-to-plan.ts', specPath];
    if (INCLUDE_CTX) { args.push('--context', CTX_DIR); }
    const ps = spawn('npx', args, { shell: process.platform === 'win32' });
    let out = '';
    let err = '';
    ps.stdout.on('data', (d) => { const s = d.toString(); process.stdout.write(s); out += s; });
    ps.stderr.on('data', (d) => { const s = d.toString(); process.stderr.write(s); err += s; });
    ps.on('close', (code) => {
      if (code !== 0) return reject(new Error(`planner exited ${code}: ${err}`));
      const m = out.split(/\r?\n/).find((l) => l.startsWith('PLAN_READY:'));
      if (!m) return reject(new Error('PLAN_READY line not found'));
      resolve(m.replace(/^PLAN_READY:/, '').trim());
    });
  });
}

function openPr(specPath: string, planPath: string, slug: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const ps = spawn('npx', ['tsx', 'scripts/open-pr-with-plan.ts', specPath, planPath, slug], { stdio: 'inherit', shell: process.platform === 'win32' });
    ps.on('close', (code) => {
      if (code !== 0) return reject(new Error(`open-pr exited ${code}`));
      resolve();
    });
  });
}

async function handleSpec(filePath: string) {
  try {
    if (!fs.existsSync(filePath)) return;
    log('Spec changed:', path.relative(process.cwd(), filePath));
    const planPath = await runPlan(filePath);
    log('Plan ready:', path.relative(process.cwd(), planPath));
    if (PR_MODE) {
      const slug = slugFrom(filePath);
      await openPr(filePath, planPath, slug);
    }
  } catch (e: any) {
    console.error('[watch] error:', e?.message || e);
  }
}

function debounce(filePath: string, ms = 800) {
  let d = debounceMap.get(filePath);
  if (!d) { d = {}; debounceMap.set(filePath, d); }
  if (d.timer) clearTimeout(d.timer);
  d.timer = setTimeout(() => handleSpec(filePath), ms);
}

// Initial scan
for (const f of fs.readdirSync(SPEC_DIR)) {
  const p = path.join(SPEC_DIR, f);
  if (fs.statSync(p).isFile() && isJsonSpec(p)) {
    log('Found spec:', path.relative(process.cwd(), p));
  }
}

log(`Watching ${path.relative(process.cwd(), SPEC_DIR)} for *.json changes. PR mode: ${PR_MODE ? 'ON' : 'OFF'}`);

fs.watch(SPEC_DIR, { recursive: false }, (event, filename) => {
  if (!filename) return;
  const full = path.join(SPEC_DIR, filename.toString());
  if (!isJsonSpec(full)) return;
  debounce(full);
});

