// Gera out/sw.js depois do `next build`: lista os arquivos do app para
// funcionarem sem internet (precache) e define a versão do cache.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';

const out = join(process.cwd(), 'out');
if (!existsSync(join(out, 'index.html'))) {
  console.error('Pasta out/ não encontrada. Rode "next build" antes.');
  process.exit(1);
}
const base = process.env.NEXT_PUBLIC_BASE_PATH || '';

const files = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const rel = relative(out, full).split('\\').join('/');
    if (statSync(full).isDirectory()) {
      if (rel === 'data' || rel === 'api') continue;
      walk(full);
    } else if (!/^\.htaccess$|^sw\.js$|\.php$/.test(rel)) {
      files.push(rel);
    }
  }
})(out);

const hash = createHash('sha256');
for (const f of files.sort()) hash.update(f).update(readFileSync(join(out, f)));
const version = hash.digest('hex').slice(0, 12);

const urls = files.map((f) => `${base}/${f.replace(/(^|\/)index\.html$/, '$1')}`);
const template = readFileSync(join(process.cwd(), 'scripts', 'sw.template.js'), 'utf8');
writeFileSync(
  join(out, 'sw.js'),
  template
    .replace('__VERSION__', version)
    .replace('__BASE__', base)
    .replace('__PRECACHE__', JSON.stringify(urls))
);
console.log(`sw.js gerado: ${urls.length} arquivos no precache, versão ${version}`);
