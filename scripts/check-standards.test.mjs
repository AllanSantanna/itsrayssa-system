import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, describe, it } from 'node:test';
import {
  TOKENS_FILE,
  agentsLinks,
  checkStandards,
  localLinks,
  requiredDocuments,
} from './check-standards.mjs';

const roots = [];
after(() => roots.forEach((root) => rmSync(root, { recursive: true })));

function write(root, file, content) {
  mkdirSync(dirname(join(root, file)), { recursive: true });
  writeFileSync(join(root, file), content);
}

/** Repositório mínimo válido; `change` altera arquivos antes da verificação. */
function project(change = () => {}) {
  const root = mkdtempSync(join(tmpdir(), 'standards-'));
  roots.push(root);
  for (const file of requiredDocuments) write(root, file, `# ${file}\n`);
  write(
    root,
    'AGENTS.md',
    agentsLinks.map((link) => `- [guia](${link})`).join('\n'),
  );
  write(root, TOKENS_FILE, ':root { --color-primary: #2f5d8a; }');
  write(root, 'src/app.css', '.a { color: var(--color-primary); }');
  change(root);
  return checkStandards(root);
}

describe('checkStandards', () => {
  it('aprova um repositório completo', () => {
    assert.deepEqual(project(), []);
  });

  it('acusa documento obrigatório ausente', () => {
    const errors = project((root) => rmSync(join(root, 'docs/README.md')));
    assert.ok(errors.includes('Documento obrigatório ausente: docs/README.md'));
  });

  it('acusa link local quebrado e ignora links externos e blocos de código', () => {
    const errors = project((root) =>
      write(
        root,
        'docs/README.md',
        '[x](nao-existe.md) [y](https://exemplo.com)\n```\n[z](ignorado.md)\n```\n',
      ),
    );
    assert.deepEqual(errors, [
      'Link local inválido em docs/README.md: nao-existe.md',
    ]);
  });

  it('exige que AGENTS.md cite os guias obrigatórios', () => {
    const errors = project((root) => write(root, 'AGENTS.md', '# Regras'));
    assert.equal(errors.length, agentsLinks.length);
  });

  it('acusa token de cor não declarado e cor literal fora dos tokens', () => {
    const errors = project((root) =>
      write(
        root,
        'src/app.css',
        '.a { color: var(--color-nada); fill: #fff; }',
      ),
    );
    assert.deepEqual(errors, [
      'Token de cor não declarado: --color-nada (src/app.css)',
      'Cor literal fora dos tokens: #fff (src/app.css)',
    ]);
  });
});

describe('localLinks', () => {
  it('extrai só destinos locais', () => {
    assert.deepEqual(localLinks('[a](a.md) [b](#ancora) [c](mailto:x@y)'), [
      'a.md',
    ]);
  });
});
