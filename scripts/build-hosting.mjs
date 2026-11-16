// Genera hosting-www/: la copia del sito da pubblicare su Firebase Hosting
// (sito `easykick`, target `www`). Legge SEMPRE i file del repo (nessun
// contenuto vive altrove, byte dall'indice di git: LF come su Pages anche su
// Windows, e un file non tracciato non va mai online): basta rilanciare dopo
// ogni aggiornamento di `main`. Se la build fallisce, hosting-www/ resta vuota.
// Il sito su GitHub Pages non usa questa cartella e non cambia.
//
//   node scripts/build-hosting.mjs            copia di lavoro (prove locali)
//   node scripts/build-hosting.mjs --release  per il deploy: pretende `main`
//                                             pulito e uguale a origin/main
//
// Differenze rispetto alla radice del repo:
//  - join-page.html = copia byte per byte della 404.html della radice (la
//    pagina di invito, la cui logica legge location.pathname): Firebase la
//    serve con stato 200 sui percorsi d'invito (rewrite in firebase.json).
//  - 404.html = hosting/404.html (pagina non trovata vera, stato 404).
//  - esclusi i file che servono solo a GitHub Pages o al repo.
//  - .well-known copiata intera (nessun altro file nascosto).
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'hosting-www');
const RELEASE = process.argv.includes('--release');

// Solo GitHub Pages / repo: non vanno serviti da Firebase.
const ESCLUSI = new Set([
  'CNAME', '.nojekyll', '_config.yml', 'README.md', 'WEBPAGE_AGENT_GUIDELINE.md',
  'firebase.json', '.firebaserc', '.gitignore', 'node_modules',
  'scripts', 'hosting', 'hosting-www',
]);
// Unico file nascosto da pubblicare.
const NASCOSTI_AMMESSI = new Set(['.well-known']);

function daCopiare(nome) {
  if (ESCLUSI.has(nome)) return false;
  if (nome.startsWith('.') && !NASCOSTI_AMMESSI.has(nome)) return false;
  return true;
}

// Prima di ogni controllo si butta la cartella della build precedente, e se la
// build fallisce (guardia di release, errore, controllo) la cartella resta
// vuota: un deploy lanciato dopo un rifiuto non puo pubblicare una vecchia copia.
rmSync(OUT, { recursive: true, force: true });
process.on('exit', (codice) => {
  if (codice !== 0) rmSync(OUT, { recursive: true, force: true });
});

const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' }).trim();

function elenco(dir, base = dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? elenco(p, base) : [relative(base, p).replaceAll(sep, '/')];
  });
}

// Stato del repo: in release deve essere main, pulito, uguale a origin/main,
// cosi Firebase e GitHub non possono divergere.
const ramo = git('rev-parse', '--abbrev-ref', 'HEAD');
const sha = git('rev-parse', '--short', 'HEAD');
if (RELEASE) {
  git('fetch', 'origin', 'main');
  const errori = [];
  if (ramo !== 'main') errori.push(`il ramo e "${ramo}", serve "main"`);
  if (git('status', '--porcelain')) errori.push('ci sono modifiche non committate');
  if (git('rev-parse', 'HEAD') !== git('rev-parse', 'origin/main')) {
    errori.push('main locale e diverso da origin/main (fai git pull o git push)');
  }
  if (errori.length) throw new Error(`Release rifiutata: ${errori.join('; ')}.`);
}

const pagina = execFileSync('git', ['show', ':404.html'], { cwd: ROOT, encoding: 'utf8' });
if (!pagina.includes("getElementById('join-section')")) {
  throw new Error('404.html della radice non e piu la pagina di invito: build interrotta.');
}

mkdirSync(OUT, { recursive: true });
const blob = (rif) => execFileSync('git', ['show', rif], { cwd: ROOT, maxBuffer: 256 * 1024 * 1024 });
function scrivi(rel, contenuto) {
  const dest = join(OUT, rel);
  mkdirSync(dirname(dest), { recursive: true });
  writeFileSync(dest, contenuto);
}
const tracciati = git('ls-files', '-z').split('\0').filter(Boolean);
const serviti = tracciati.filter((f) => daCopiare(f.split('/')[0]));
for (const f of serviti) scrivi(f, blob(`:${f}`));
scrivi('join-page.html', blob(':404.html'));
scrivi('404.html', blob(':hosting/404.html'));

for (const obbligatorio of ['join-page.html', '404.html', '.well-known/apple-app-site-association',
  '.well-known/assetlinks.json', 'privacy.html', 'robots.txt', 'app-ads.txt']) {
  if (!existsSync(join(OUT, obbligatorio))) throw new Error(`manca ${obbligatorio}`);
}

// Controllo di non divergenza: in release ogni file servito e identico byte
// per byte a quello del commit HEAD (che e anche origin/main); i due derivati
// si confrontano con la loro origine (join-page.html <- 404.html, 404.html <-
// hosting/404.html), non con la 404.html della radice che la build sostituisce.
if (RELEASE) {
  const attesi = new Map(serviti.filter((f) => f !== '404.html').map((f) => [f, f]));
  attesi.set('join-page.html', '404.html');
  attesi.set('404.html', 'hosting/404.html');
  for (const [servito, origine] of attesi) {
    if (!readFileSync(join(OUT, servito)).equals(blob(`HEAD:${origine}`))) {
      throw new Error(`copia diversa dal commit: ${servito} (origine ${origine})`);
    }
  }
}
console.log(`hosting-www/ generata da ${ramo}@${sha}${RELEASE ? ' (release)' : ''}: ${elenco(OUT).length} file`);
