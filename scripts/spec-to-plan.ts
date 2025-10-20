import fs from 'fs';
import path from 'path';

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

function parseArgs(argv: string[]) {
  const args = { spec: '', contextDir: '' } as { spec: string; contextDir: string };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--context' || a === '--context-dir') {
      args.contextDir = argv[i + 1] || '';
      i++;
      continue;
    }
    if (!args.spec && !a.startsWith('--')) {
      args.spec = a;
      continue;
    }
  }
  return args;
}

function buildFileTree(dir: string, maxEntries = 1000, maxDepth = 6) {
  const out: string[] = [];
  const root = path.resolve(dir);
  const ignore = new Set(['node_modules', '.git', '.next', 'dist', 'build', 'coverage', '.turbo', '.vercel', '.idea']);
  let count = 0;
  function walk(d: string, depth: number) {
    if (depth > maxDepth || count >= maxEntries) return;
    const items = fs.readdirSync(d, { withFileTypes: true });
    for (const it of items) {
      if (count >= maxEntries) break;
      if (ignore.has(it.name)) continue;
      const full = path.join(d, it.name);
      const rel = path.relative(root, full).replace(/\\/g, '/');
      const indent = '  '.repeat(depth);
      if (it.isDirectory()) {
        out.push(`${indent}${it.name}/`);
        count++;
        walk(full, depth + 1);
      } else {
        let size = 0;
        try { size = fs.statSync(full).size; } catch {}
        out.push(`${indent}${it.name} (${size}B)`);
        count++;
      }
    }
  }
  walk(root, 0);
  return out.join('\n');
}

function pickKeyFiles(dir: string, maxChars = 10000) {
  const files: string[] = [];
  const candidates = [
    'package.json',
    'next.config.js', 'next.config.mjs',
    'tsconfig.json', 'jsconfig.json',
    'src/pages/_app.tsx', 'src/pages/_app.jsx', 'pages/_app.tsx', 'pages/_app.jsx',
    'src/pages/_document.tsx', 'pages/_document.tsx',
    'src/app/layout.tsx', 'app/layout.tsx', 'src/app/page.tsx', 'app/page.tsx',
    'src/routes.ts', 'src/routes.tsx',
  ];
  for (const c of candidates) {
    const p = path.join(dir, c);
    if (fs.existsSync(p) && fs.statSync(p).isFile()) files.push(p);
  }
  let buf = '';
  for (const f of files) {
    try {
      const rel = path.relative(dir, f).replace(/\\/g, '/');
      let content = fs.readFileSync(f, 'utf8');
      if (content.length > 2000) content = content.slice(0, 2000) + '\n/* …truncated… */';
      const block = `\n\n---\nFile: ${rel}\n\n\`\`\`\n${content}\n\`\`\``;
      if ((buf + block).length > maxChars) break;
      buf += block;
    } catch {}
  }
  return buf;
}

function buildRepoContext(contextDir: string, maxChars = 15000) {
  const dir = path.resolve(contextDir || '.');
  const tree = buildFileTree(dir, 1200, 6);
  const keys = pickKeyFiles(dir, Math.floor(maxChars * 0.6));
  let ctx = `Repo context (summarized) for ${dir}:\n\nTree (truncated):\n\n\`\`\`\n${tree}\n\`\`\`\n${keys}`;
  if (ctx.length > maxChars) ctx = ctx.slice(0, maxChars) + '\n\n…(context truncated)…';
  return ctx;
}

async function main() {
  loadLocalEnv();

  const { spec: specArgRaw, contextDir: ctxFlag } = parseArgs(process.argv);
  const specArg = specArgRaw;
  if (!specArg) {
    console.error('Usage: tsx scripts/spec-to-plan.ts <path-to-spec.json> [--context <dir>]');
    process.exit(1);
  }

  const specPath = path.resolve(specArg);
  if (!fs.existsSync(specPath)) {
    console.error(`Spec not found: ${specPath}`);
    process.exit(1);
  }

  const promptPath = path.resolve('.prompt/canva-planner.md');
  if (!fs.existsSync(promptPath)) {
    console.error('Planner prompt missing at .prompt/canva-planner.md');
    process.exit(1);
  }

  const openaiApiKey = process.env.OPENAI_API_KEY;
  const openaiBaseUrl = process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1';
  const openaiModel = process.env.OPENAI_MODEL || 'gpt-5-thinking';

  const specRaw = fs.readFileSync(specPath, 'utf8');
  let specJson: any;
  try {
    specJson = JSON.parse(specRaw);
  } catch (e) {
    console.error('Invalid JSON spec:', e);
    process.exit(1);
  }

  const prompt = fs.readFileSync(promptPath, 'utf8');

  const withContext = (() => {
    const v = (process.env.SPEC_PLANNER_WITH_CONTEXT || '').toLowerCase();
    if (ctxFlag) return true;
    return v === '1' || v === 'true' || v === 'yes' || v === 'on';
  })();
  const contextDir = ctxFlag || process.env.SPEC_PLANNER_CONTEXT_DIR || '.';
  const maxCtx = parseInt(process.env.SPEC_PLANNER_MAX_CTX_CHARS || '15000', 10);
  const repoContext = withContext ? buildRepoContext(contextDir, isFinite(maxCtx) ? maxCtx : 15000) : '';

  const userContent = [
    prompt,
    withContext ? `\n\n${repoContext}` : '',
    '\n\nSpec JSON:\n\n```json\n' + JSON.stringify(specJson, null, 2) + '\n```',
  ].join('');

  if (!openaiApiKey) {
    console.error('Missing OPENAI_API_KEY. Provide it via env or .env.local');
    process.exit(1);
  }

  const body = {
    model: openaiModel,
    temperature: 0.2,
    messages: [
      { role: 'system', content: 'You are ChatGPT-5 planning assistant.' },
      { role: 'user', content: userContent },
    ],
  } as any;

  const url = `${openaiBaseUrl.replace(/\/$/, '')}/chat/completions`;

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${openaiApiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errText = await res.text();
    console.error(`OpenAI API error ${res.status}: ${errText}`);
    process.exit(1);
  }

  const json: any = await res.json();
  const planContent: string = json?.choices?.[0]?.message?.content || '';
  if (!planContent) {
    console.error('Empty plan from model');
    process.exit(1);
  }

  const words = planContent.trim().split(/\s+/);
  let finalPlan = planContent;
  if (words.length > 2000) {
    const head = words.slice(0, 1500).join(' ');
    const summary = `# Terv – rövid kivonat\n\nA teljes terv hossza meghaladja a 2000 szót. Az alábbiakban egy tömörített részlet és a lényegi pontok találhatók. Kérjük, nyisd meg a teljes tervet szükség esetén.`;
    finalPlan = `${summary}\n\n---\n\n${head}\n\n\n_(a terv többi része a modell kimenetéből rövidítve kihagyva)_`;
  }

  const id = specJson?.id || specJson?.name || path.basename(specPath).replace(/\.json$/i, '');
  const outDir = path.join(path.dirname(specPath));
  const outPath = path.join(outDir, `${id}.plan.md`);
  fs.writeFileSync(outPath, finalPlan, 'utf8');

  console.log(`PLAN_READY:${outPath}`);
}

main().catch((e) => {
  console.error('Unhandled error:', e);
  process.exit(1);
});

