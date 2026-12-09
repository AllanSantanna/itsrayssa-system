/**
 * Verifica o build do GitHub Pages ANTES do upload. Falha se faltar a página
 * 404 (links diretos), se houver arquivo de ambiente, oculto ou mapa de
 * código-fonte, se algum endereço do index.html ou do manifesto sair do
 * subcaminho publicado, ou se aparecer algo com formato de credencial.
 *
 * Uso: node scripts/check-pages-build.mjs [diretório] (padrão dist-pages)
 */
import fs from 'node:fs/promises';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const PAGES_BASE = '/itsrayssa-system/';

const secretPatterns = [
  [/\bghp_[A-Za-z0-9]{20,}|\bgithub_pat_[A-Za-z0-9_]{20,}/, 'token do GitHub'],
  [/\bsk-[A-Za-z0-9]{20,}/, 'chave de API'],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'chave privada'],
];

async function listFiles(dir) {
  const out = [];
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await listFiles(path)));
    else out.push(path);
  }
  return out;
}

/** Lista de problemas encontrados no build (vazia quando está tudo certo). */
export async function checkPagesBuild(dir, base = PAGES_BASE) {
  const root = resolve(dir);
  const problems = [];
  const files = await listFiles(root);
  const names = files.map((path) => relative(root, path).split('\\').join('/'));

  for (const name of names) {
    if (/(^|\/)\./.test(name))
      problems.push(`arquivo oculto ou de ambiente: ${name}`);
    if (name.endsWith('.map')) problems.push(`mapa de código-fonte: ${name}`);
    if (/\.(tsx?|jsx)$/.test(name))
      problems.push(`código-fonte bruto: ${name}`);
  }

  const read = (name) => fs.readFile(join(root, name), 'utf8');
  if (!names.includes('index.html')) problems.push('index.html ausente');
  else {
    const index = await read('index.html');
    if (!names.includes('404.html'))
      problems.push('404.html ausente: links diretos cairiam no 404 do GitHub');
    else if ((await read('404.html')) !== index)
      problems.push('404.html diferente do index.html');
    for (const [, url] of index.matchAll(/(?:src|href)="([^"]+)"/g))
      if (url.startsWith('/') && !url.startsWith(base))
        problems.push(`endereço fora de ${base} no index.html: ${url}`);
  }

  if (!names.includes('manifest.webmanifest'))
    problems.push('manifest.webmanifest ausente');
  else {
    const manifest = JSON.parse(await read('manifest.webmanifest'));
    for (const key of ['id', 'start_url', 'scope'])
      if (manifest[key] !== base)
        problems.push(`manifesto: ${key} deveria ser ${base}`);
    for (const icon of manifest.icons ?? [])
      if (icon.src.startsWith('/') && !icon.src.startsWith(base))
        problems.push(`manifesto: ícone fora de ${base}: ${icon.src}`);
  }
  if (!names.includes('sw.js')) problems.push('service worker (sw.js) ausente');

  for (const [index, path] of files.entries()) {
    if (!/\.(m?js|css|html|json|webmanifest|svg|txt)$/.test(path)) continue;
    const text = await fs.readFile(path, 'utf8');
    for (const [pattern, label] of secretPatterns)
      if (pattern.test(text)) problems.push(`${label} em ${names[index]}`);
  }
  return problems;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = process.argv[2] ?? 'dist-pages';
  const problems = await checkPagesBuild(dir);
  if (problems.length > 0) {
    console.error(`Build do Pages com problemas (${dir}):`);
    for (const problem of problems) console.error(`- ${problem}`);
    process.exit(1);
  }
  console.log(`Build do Pages verificado: ${dir}`);
}
