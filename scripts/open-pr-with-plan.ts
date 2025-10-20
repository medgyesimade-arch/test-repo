import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

function run(cmd: string, opts: { stdio?: any } = {}) {
  return execSync(cmd, { stdio: opts.stdio ?? 'pipe' }).toString().trim();
}

function loadLocalEnv(files: string[] = ['.env.local', '.env']) {
  for (const f of files) {
    try {
      if (!fs.existsSync(f)) continue;
      const text = fs.readFileSync(f, 'utf8');
      for (const rawLine of text.split(/\r?\n/)) {
        const line = rawLine.trim();
        if (!line || line.startsWith('#')) continue;
        const eq = line.indexOf('=');
        if (eq === -1) continue;
        const key = line.slice(0, eq).trim();
        const val = line.slice(eq + 1).trim();
        if (!process.env[key]) process.env[key] = val;
      }
    } catch {}
  }
}

function parseRepoSlugFromOrigin(url: string): string | null {
  // git@github.com:owner/repo.git or https://github.com/owner/repo.git
  url = url.trim();
  let m = url.match(/github\.com[/:]([\w.-]+)\/([\w.-]+)(?:\.git)?$/i);
  if (m) return `${m[1]}/${m[2].replace(/\.git$/i, '')}`;
  return null;
}

async function main() {
  loadLocalEnv();

  const [specArg, planArg, slugArg] = process.argv.slice(2);
  if (!specArg || !planArg || !slugArg) {
    console.error('Usage: tsx scripts/open-pr-with-plan.ts <SPEC_PATH> <PLAN_PATH> <BRANCH_SLUG>');
    process.exit(1);
  }

  const specPath = path.resolve(specArg);
  const planPath = path.resolve(planArg);
  if (!fs.existsSync(specPath)) {
    console.error(`Spec not found: ${specPath}`);
    process.exit(1);
  }
  if (!fs.existsSync(planPath)) {
    console.error(`Plan not found: ${planPath}`);
    process.exit(1);
  }

  const isRepo = (() => {
    try { run('git rev-parse --is-inside-work-tree'); return true; } catch { return false; }
  })();
  if (!isRepo) {
    console.error('Not a git repository. Initialize and set remote origin before opening PR.');
    process.exit(1);
  }

  const DEFAULT_BRANCH = process.env.DEFAULT_BRANCH || 'main';
  const branch = `canva/spec-${slugArg.toLowerCase().replace(/[^a-z0-9-]+/g, '-')}`;

  // Ensure files exist in repo
  const specRel = path.relative(process.cwd(), specPath).replace(/\\/g, '/');
  const planRel = path.relative(process.cwd(), planPath).replace(/\\/g, '/');

  // Create/update branch
  try {
    // Fetch origin if present
    try { run('git fetch origin'); } catch {}
    // Ensure base exists locally
    try { run(`git checkout ${DEFAULT_BRANCH}`); } catch {}
    run(`git checkout -B ${branch}`);
  } catch (e) {
    console.error('Failed to create branch:', e);
    process.exit(1);
  }

  // Stage and commit
  run(`git add -- "${specRel}" "${planRel}"`);
  try {
    run(`git commit -m "chore: add Canva spec + plan (${slugArg})"`);
  } catch {
    // no changes; continue
  }

  // Push branch
  try {
    run(`git push -u origin ${branch}`, { stdio: 'inherit' });
  } catch (e) {
    console.error('Failed to push branch to origin. Set remote and auth, then retry.');
    process.exit(1);
  }

  // Read spec for title
  let specJson: any = {};
  try { specJson = JSON.parse(fs.readFileSync(specPath, 'utf8')); } catch {}
  const titleName = specJson?.name || specJson?.id || slugArg;
  const prTitle = `UI from Canva spec: ${titleName}`;

  const GITHUB_TOKEN = process.env.GITHUB_TOKEN;
  if (!GITHUB_TOKEN) {
    console.error('Missing GITHUB_TOKEN in env.');
    process.exit(1);
  }

  let REPO_SLUG = process.env.REPO_SLUG;
  if (!REPO_SLUG) {
    try {
      const originUrl = run('git remote get-url origin');
      const parsed = parseRepoSlugFromOrigin(originUrl);
      if (parsed) REPO_SLUG = parsed;
    } catch {}
  }
  if (!REPO_SLUG) {
    console.error('REPO_SLUG not set and could not parse from origin.');
    process.exit(1);
  }

  const planBody = fs.readFileSync(planPath, 'utf8');
  const checklist = [
    '- [ ] axe critical = 0',
    '- [ ] CLS < 0.1',
    '- [ ] Mobile LCP ≤ 2500 ms',
    '- [ ] Responsive 320/768/1024',
  ].join('\n');

  const prBody = `${planBody}\n\n---\n\n${checklist}`;

  const apiUrl = `https://api.github.com/repos/${REPO_SLUG}/pulls`;
  const res = await fetch(apiUrl, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${GITHUB_TOKEN}`,
      'Accept': 'application/vnd.github+json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      title: prTitle,
      head: branch,
      base: DEFAULT_BRANCH,
      body: prBody,
      maintainer_can_modify: true,
      draft: false,
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    console.error(`GitHub PR error ${res.status}: ${errText}`);
    process.exit(1);
  }
  const pr = await res.json();
  console.log(`PR_URL:${pr.html_url}`);
}

main().catch((e) => {
  console.error('Unhandled error:', e);
  process.exit(1);
});

