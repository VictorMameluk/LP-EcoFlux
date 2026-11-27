const fs = require('fs');
const path = require('path');

const HTML_PAGES = [
  'index.html',
  '404.html',
  'obrigado.html',
  'privacidade.html',
  'termos.html'
];

const ROOT_FILES = [
  'robots.txt',
  'sitemap.xml'
];

function copyDir(src, dest) {
  if (!fs.existsSync(dest)) {
    fs.mkdirSync(dest, { recursive: true });
  }
  const entries = fs.readdirSync(src, { withFileTypes: true });
  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDir(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function collectReferencedAssets(htmlFiles) {
  const referenced = new Set(['favicon.ico']);
  const assetRegex = /assets\/([A-Za-z0-9._-]+)/g;

  for (const file of htmlFiles) {
    if (!fs.existsSync(file)) continue;
    const content = fs.readFileSync(file, 'utf8');
    let match;
    while ((match = assetRegex.exec(content)) !== null) {
      referenced.add(match[1]);
    }
  }
  return referenced;
}

console.log('Criando bundle estático em ./public ...');

// 1. Limpar e recriar ./public para evitar arquivos obsoletos no deploy
if (fs.existsSync('public')) {
  fs.rmSync('public', { recursive: true, force: true });
}
fs.mkdirSync('public', { recursive: true });

// 2. Copiar todas as páginas HTML
for (const page of HTML_PAGES) {
  if (!fs.existsSync(page)) {
    throw new Error(`Arquivo obrigatório ausente: ${page}`);
  }
  fs.copyFileSync(page, path.join('public', page));
}
console.log(`✓ Páginas HTML copiadas: ${HTML_PAGES.join(', ')}`);

// 3. Copiar robots.txt e sitemap.xml
for (const file of ROOT_FILES) {
  if (!fs.existsSync(file)) {
    throw new Error(`Arquivo de SEO ausente: ${file}`);
  }
  fs.copyFileSync(file, path.join('public', file));
}
console.log(`✓ Arquivos de SEO copiados: ${ROOT_FILES.join(', ')}`);

// 4. Copiar scripts compartilhados (js/)
if (fs.existsSync('js')) {
  copyDir('js', path.join('public', 'js'));
  console.log('✓ Scripts em js/ copiados para public/js/');
}

// 5. Copiar somente assets efetivamente referenciados + favicon.ico na raiz
if (fs.existsSync('assets')) {
  const referencedAssets = collectReferencedAssets(HTML_PAGES);
  const destAssetsDir = path.join('public', 'assets');
  fs.mkdirSync(destAssetsDir, { recursive: true });

  const entries = fs.readdirSync('assets', { withFileTypes: true });
  let copiedCount = 0;
  let skippedBytes = 0;
  const skippedFiles = [];

  for (const entry of entries) {
    const srcPath = path.join('assets', entry.name);
    const destPath = path.join(destAssetsDir, entry.name);

    if (entry.isDirectory()) {
      copyDir(srcPath, destPath);
      continue;
    }

    if (referencedAssets.has(entry.name)) {
      fs.copyFileSync(srcPath, destPath);
      copiedCount++;
    } else {
      const stat = fs.statSync(srcPath);
      skippedBytes += stat.size;
      skippedFiles.push(`${entry.name} (${(stat.size / 1024).toFixed(1)} KB)`);
    }
  }

  if (fs.existsSync(path.join('assets', 'favicon.ico'))) {
    fs.copyFileSync(path.join('assets', 'favicon.ico'), path.join('public', 'favicon.ico'));
  }

  console.log(`✓ ${copiedCount} assets em uso copiados para public/assets/ (+ favicon.ico na raiz)`);
  if (skippedFiles.length > 0) {
    console.log(
      `ℹ ${skippedFiles.length} arquivos não utilizados em assets/ ignorados no bundle (${(skippedBytes / 1024 / 1024).toFixed(2)} MB economizados):`
    );
    for (const item of skippedFiles) {
      console.log(`  - ${item}`);
    }
  }
}

// 6. Copiar dist/
if (fs.existsSync('dist')) {
  copyDir('dist', path.join('public', 'dist'));
  console.log('✓ CSS compilado em dist/ copiado para public/dist/');
}

console.log('✓ Pasta public/ montada com sucesso!');
