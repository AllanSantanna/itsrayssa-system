import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Documentos que todo agente e toda pessoa devem encontrar no repositório. */
export const requiredDocuments = [
  'AGENTS.md',
  'README.md',
  'docs/README.md',
  'docs/product/overview.md',
  'docs/product/release-notes.md',
  'docs/architecture/README.md',
  'docs/architecture/conventions.md',
  'docs/architecture/persistence.md',
  'docs/design-system/README.md',
  'docs/design-system/colors.md',
  'docs/design-system/typography.md',
  'docs/design-system/spacing.md',
  'docs/design-system/components.md',
  'docs/design-system/responsive.md',
  'docs/design-system/accessibility.md',
  'docs/ai/development-rules.md',
  'docs/ai/git-workflow.md',
  'docs/ai/feature-checklist.md',
  'docs/ai/review-checklist.md',
];

/** Guias que AGENTS.md precisa citar diretamente. */
export const agentsLinks = [
  'docs/README.md',
  'docs/design-system/README.md',
  'docs/design-system/components.md',
  'docs/architecture/README.md',
  'docs/architecture/persistence.md',
  'docs/ai/development-rules.md',
  'docs/ai/git-workflow.md',
  'docs/ai/feature-checklist.md',
  'docs/ai/review-checklist.md',
];

export const TOKENS_FILE = 'src/shared/styles/tokens.css';

/** Links locais de um Markdown, ignorando blocos de código e URLs externas. */
export function localLinks(markdown) {
  const prose = markdown.replace(/^```[^\n]*\n[\s\S]*?^```\s*$/gm, '');
  return [...prose.matchAll(/\[[^\]]*\]\((?:<([^>]+)>|([^\s)]+))\)/g)]
    .map((match) => match[1] ?? match[2])
    .filter((target) => !/^(?:[a-z][\w+.-]*:|#|\/\/)/i.test(target));
}

function cssFiles(directory) {
  if (!existsSync(directory)) return [];
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return cssFiles(path);
    return entry.isFile() && entry.name.endsWith('.css') ? [path] : [];
  });
}

export function checkStandards(root) {
  const errors = [];
  for (const file of requiredDocuments) {
    const path = join(root, file);
    if (!existsSync(path) || !statSync(path).isFile()) {
      errors.push(`Documento obrigatório ausente: ${file}`);
      continue;
    }
    const markdown = readFileSync(path, 'utf8');
    if (!markdown.trim()) errors.push(`Documento vazio: ${file}`);
    const links = localLinks(markdown);
    for (const target of links) {
      let decoded;
      try {
        decoded = decodeURIComponent(target.split(/[?#]/)[0]);
      } catch {
        errors.push(`Link inválido em ${file}: ${target}`);
        continue;
      }
      const destination = resolve(dirname(path), decoded);
      const inside = relative(root, destination);
      if (inside === '..' || inside.startsWith(`..${sep}`))
        errors.push(`Link para fora do repositório em ${file}: ${target}`);
      else if (!existsSync(destination))
        errors.push(`Link local inválido em ${file}: ${target}`);
    }
    if (file === 'AGENTS.md')
      for (const target of agentsLinks)
        if (!links.includes(target))
          errors.push(`AGENTS.md deve apontar para ${target}`);
  }

  const tokensPath = join(root, TOKENS_FILE);
  if (!existsSync(tokensPath)) {
    errors.push(`Arquivo de tokens ausente: ${TOKENS_FILE}`);
    return errors;
  }
  const declared = new Set(
    [...readFileSync(tokensPath, 'utf8').matchAll(/(--color-[\w-]+)\s*:/g)].map(
      (match) => match[1],
    ),
  );
  if (!declared.size)
    errors.push(`${TOKENS_FILE} deve declarar tokens --color-*.`);
  for (const path of cssFiles(join(root, 'src'))) {
    const css = readFileSync(path, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const match of css.matchAll(/var\(\s*(--color-[\w-]+)/g))
      if (!declared.has(match[1]))
        errors.push(
          `Token de cor não declarado: ${match[1]} (${relative(root, path)})`,
        );
    if (relative(root, path) !== TOKENS_FILE.split('/').join(sep))
      for (const match of css.matchAll(/#[\da-f]{3,8}\b/gi))
        errors.push(
          `Cor literal fora dos tokens: ${match[0]} (${relative(root, path)})`,
        );
  }
  return errors;
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const errors = checkStandards(root);
  if (errors.length) {
    for (const error of errors) console.error(error);
    process.exitCode = 1;
  } else {
    console.log('Padrões: documentação, links locais e tokens de cor válidos.');
  }
}
