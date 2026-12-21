import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const pages = ['index.html', 'account.html', 'email-verified.html', 'nexora.html', 'nexora-apps.html'];
const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rohanos-inline-'));
let failed = false;

try {
  for (const page of pages) {
    if (!fs.existsSync(page)) continue;
    const html = fs.readFileSync(page, 'utf8');
    const scripts = [...html.matchAll(/<script\\b([^>]*)>([\\s\\S]*?)<\\/script\\s*>/gi)];
    let inlineIndex = 0;
    for (const match of scripts) {
      const attrs = match[1] || '';
      const source = match[2] || '';
      if (/\\bsrc\\s*=/i.test(attrs) || /type\\s*=\\s*["']application\\/(?:json|ld\\+json)["']/i.test(attrs) || !source.trim()) continue;
      const file = path.join(tempDir, page.replace(/[^a-z0-9]/gi, '_') + '-' + (++inlineIndex) + '.mjs');
      fs.writeFileSync(file, source);
      const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
      if (result.status !== 0) {
        failed = true;
        console.error('JavaScript syntax error in ' + page + ' inline script #' + inlineIndex);
        process.stderr.write(result.stderr || result.stdout || '');
      }
    }
  }
} finally {
  fs.rmSync(tempDir, { recursive: true, force: true });
}
if (failed) process.exit(1);
console.log('All inline HTML JavaScript passed syntax checks.');
