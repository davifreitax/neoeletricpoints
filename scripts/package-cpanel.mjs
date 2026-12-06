// Gera dist/iem-cpanel.zip a partir da pasta out/ (rode `npm run build` antes).
// O conteúdo do zip vai direto para public_html (ou para a pasta do subdomínio).
import AdmZip from 'adm-zip';
import { existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = process.cwd();
const out = join(root, 'out');
if (!existsSync(join(out, 'index.html'))) {
  console.error('Pasta out/ não encontrada. Rode "npm run build" primeiro.');
  process.exit(1);
}

const zip = new AdmZip();
let files = 0;
function walk(dir) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const rel = relative(out, full).split('\\').join('/');
    if (rel === 'api/config.php') continue; // a chave nunca vai no pacote
    if (statSync(full).isDirectory()) walk(full);
    else {
      const folder = rel.includes('/') ? rel.slice(0, rel.lastIndexOf('/')) : '';
      zip.addLocalFile(full, folder);
      files++;
    }
  }
}
walk(out);
mkdirSync(join(root, 'dist'), { recursive: true });
const target = join(root, 'dist', 'iem-cpanel.zip');
zip.writeZip(target);
console.log(`Pacote criado: ${relative(root, target)} (${files} arquivos, ${(statSync(target).size / 1e6).toFixed(1)} MB)`);
