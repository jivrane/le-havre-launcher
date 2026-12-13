// Publie le modpack (joueur + staff), la liste staff et les transmissions sur GitHub.
//   node scripts/sync-and-push.mjs "message de commit"
// (Script Node et non PowerShell : la stratégie Windows "AllSigned" bloque les .ps1 non signés.)
import { spawnSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
process.chdir(path.resolve(scriptDir, '..'));

const GIT = fs.existsSync('C:\\Users\\elijo\\AppData\\Local\\Programs\\Git\\cmd\\git.exe')
  ? 'C:\\Users\\elijo\\AppData\\Local\\Programs\\Git\\cmd\\git.exe'
  : 'git';
const run = (cmd, args) => {
  const r = spawnSync(cmd, args, { stdio: 'inherit' });
  if (r.status !== 0) throw new Error(`${path.basename(cmd)} ${args[0]} a échoué (code ${r.status})`);
};

const message = process.argv.slice(2).join(' ').trim() || 'Mise à jour des mods et configurations du serveur';

console.log('==========================================');
console.log('   LE HAVRE // SYNCHRONISATION GITHUB     ');
console.log('==========================================');

try {
  console.log('[1/3] Génération du manifeste des mods...');
  run(process.execPath, [path.join(scriptDir, 'generate-manifest.js')]);

  console.log('\n[2/3] Préparation des fichiers Git...');
  const paths = ['manifest.json', 'staff.json', 'news.json', 'server.json', 'modpack', 'modpack-staff', 'scripts', 'package.json', 'package-lock.json']
    .filter((p) => fs.existsSync(p));
  run(GIT, ['add', '-A', '--', ...paths]);
  const staged = spawnSync(GIT, ['diff', '--cached', '--quiet']).status !== 0;
  if (staged) {
    run(GIT, ['commit', '-m', message]);
    console.log('Modifications enregistrées localement dans Git.');
  } else {
    console.log('Aucun changement détecté dans les fichiers des mods.');
  }

  console.log('\n[3/3] Envoi vers GitHub...');
  run(GIT, ['push', 'origin', 'main']);
  console.log('\nTerminé ! Les joueurs recevront les changements au prochain lancement.');
} catch (err) {
  console.error(`\nÉCHEC : ${err.message}`);
  process.exit(1);
}
