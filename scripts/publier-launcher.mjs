// Publie une nouvelle version du launcher : les joueurs la reçoivent automatiquement.
//   node scripts/publier-launcher.mjs            1.2.0 -> 1.2.1 (corrections)
//   node scripts/publier-launcher.mjs minor      1.2.0 -> 1.3.0 (nouveautés)
//   node scripts/publier-launcher.mjs 1.2.0      publier exactement cette version
// (Script Node et non PowerShell : la stratégie Windows "AllSigned" bloque les .ps1 non signés.)
import { execFileSync, spawnSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const projectDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
process.chdir(projectDir);

const GIT = fs.existsSync('C:\\Users\\elijo\\AppData\\Local\\Programs\\Git\\cmd\\git.exe')
  ? 'C:\\Users\\elijo\\AppData\\Local\\Programs\\Git\\cmd\\git.exe'
  : 'git';
const NPM = process.platform === 'win32' ? 'npm.cmd' : 'npm';

const run = (cmd, args, opts = {}) => {
  const r = spawnSync(cmd, args, { stdio: 'inherit', shell: cmd.endsWith('.cmd'), ...opts });
  if (r.status !== 0) throw new Error(`${cmd} ${args.join(' ')} a échoué (code ${r.status})`);
};
const readVersion = () => JSON.parse(fs.readFileSync('package.json', 'utf-8')).version;

console.log('==========================================');
console.log('   LE HAVRE // PUBLICATION DU LAUNCHER    ');
console.log('==========================================');

try {
  // 1. Numéro de version
  const arg = process.argv[2] || 'patch';
  if (/^\d+\.\d+\.\d+$/.test(arg)) {
    if (readVersion() !== arg) run(NPM, ['version', arg, '--no-git-tag-version']);
  } else if (['patch', 'minor', 'major'].includes(arg)) {
    run(NPM, ['version', arg, '--no-git-tag-version']);
  } else {
    throw new Error(`Argument inconnu : ${arg} (patch, minor, major ou x.y.z)`);
  }
  const version = readVersion();
  console.log(`[1/4] Version : ${version}`);

  // 2. Jeton GitHub : GH_TOKEN, sinon celui que Git utilise déjà pour pousser (jamais affiché)
  let token = process.env.GH_TOKEN;
  if (!token) {
    const out = execFileSync(GIT, ['credential', 'fill'], {
      input: 'protocol=https\nhost=github.com\n\n',
      encoding: 'utf-8',
      stdio: ['pipe', 'pipe', 'ignore']
    });
    token = out.split(/\r?\n/).find((l) => l.startsWith('password='))?.slice('password='.length);
  }
  if (!token) throw new Error("Aucun jeton GitHub trouvé. Faites un 'git push' une fois, ou définissez GH_TOKEN.");
  console.log('[2/4] Jeton GitHub trouvé.');

  // 3. Construction et envoi sur les Releases GitHub (installeur + latest.yml)
  console.log(`[3/4] Construction et publication de la version ${version}...`);
  // GitHub répond parfois 422 au premier envoi (Release créée, latest.yml manquant) :
  // un second passage complète la Release existante.
  try {
    run(NPM, ['run', 'release'], { env: { ...process.env, GH_TOKEN: token } });
  } catch (firstErr) {
    console.warn(`\nPremier envoi incomplet (${firstErr.message}), nouvelle tentative...\n`);
    run(NPM, ['run', 'release'], { env: { ...process.env, GH_TOKEN: token } });
  }

  // 4. Commit du numéro de version (s'il a changé) et envoi
  console.log('[4/4] Commit de la version...');
  run(GIT, ['add', 'package.json', 'package-lock.json']);
  const staged = spawnSync(GIT, ['diff', '--cached', '--quiet']).status !== 0;
  if (staged) run(GIT, ['commit', '-m', `Launcher ${version}`]);
  run(GIT, ['push', 'origin', 'main']);

  console.log(`\nLauncher ${version} publié : les joueurs le recevront au prochain démarrage (ou sous 30 min).`);
  console.log('Installeur : https://github.com/jivrane/le-havre-launcher/releases/latest');
} catch (err) {
  console.error(`\nÉCHEC : ${err.message}`);
  process.exit(1);
}
