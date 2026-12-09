import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { checkPagesBuild } from './check-pages-build.mjs';

const base = '/itsrayssa-system/';
const index = `<link href="${base}icons/icon.svg"><script src="${base}assets/a.js"></script>`;

async function build(files) {
  const dir = await fs.mkdtemp(join(tmpdir(), 'pages-'));
  for (const [name, text] of Object.entries(files)) {
    await fs.mkdir(join(dir, name, '..'), { recursive: true });
    await fs.writeFile(join(dir, name), text);
  }
  return dir;
}

const valid = {
  'index.html': index,
  '404.html': index,
  'sw.js': '',
  'assets/a.js': 'console.log(1)',
  'manifest.webmanifest': JSON.stringify({
    id: base,
    start_url: base,
    scope: base,
    icons: [{ src: 'icons/icon.svg' }],
  }),
};

test('aceita um build correto', async () => {
  assert.deepEqual(await checkPagesBuild(await build(valid), base), []);
});

test('exige a página 404 para links diretos', async () => {
  const rest = { ...valid };
  delete rest['404.html'];
  const problems = await checkPagesBuild(await build(rest), base);
  assert.ok(problems.some((problem) => problem.includes('404.html ausente')));
});

test('recusa endereço fora do subcaminho e manifesto na raiz', async () => {
  const wrong = '<script src="/assets/a.js"></script>';
  const problems = await checkPagesBuild(
    await build({
      ...valid,
      'index.html': wrong,
      '404.html': wrong,
      'manifest.webmanifest': JSON.stringify({
        id: '/',
        start_url: '/',
        scope: '/',
      }),
    }),
    base,
  );
  assert.ok(problems.some((problem) => problem.includes('/assets/a.js')));
  assert.ok(problems.some((problem) => problem.includes('start_url')));
});

test('recusa mapas de código, arquivos de ambiente e credenciais', async () => {
  const problems = await checkPagesBuild(
    await build({
      ...valid,
      '.env': 'X=1',
      'assets/a.js.map': '{}',
      'assets/b.js': `const t = "ghp_${'a'.repeat(30)}"`,
    }),
    base,
  );
  assert.equal(problems.length, 3);
});
