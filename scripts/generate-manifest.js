import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

// Chemins source et destination
const serverDir = path.resolve('..', 'minecraft-server');
const modpackDir = path.resolve('modpack');
// Mods réservés au staff : dossier à part, jamais listé dans "files" (les launchers < 1.3.0
// ne connaissent que "files" et ne doivent jamais les recevoir).
const staffPackDir = path.resolve('modpack-staff');
const outputManifest = path.resolve('manifest.json');
const outputStaffList = path.resolve('staff.json');

// URL de base GitHub Raw pour le téléchargement automatique par le launcher
const GITHUB_RAW_BASE = 'https://raw.githubusercontent.com/jivrane/le-havre-launcher/main/modpack';
const GITHUB_RAW_STAFF_BASE = 'https://raw.githubusercontent.com/jivrane/le-havre-launcher/main/modpack-staff';

const isJar = (name) => name.toLowerCase().endsWith('.jar');

// Copie exacte des .jar de plusieurs dossiers sources vers destDir : les jars qui ne sont plus
// dans aucune source sont supprimés (sinon un mod retiré du serveur resterait dans le modpack).
function mirrorJars(srcDirs, destDir) {
  fs.mkdirSync(destDir, { recursive: true });
  const expected = new Map();
  for (const src of srcDirs) {
    if (!fs.existsSync(src)) continue;
    for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
      if (entry.isFile() && isJar(entry.name)) expected.set(entry.name, path.join(src, entry.name));
    }
  }
  for (const [name, srcPath] of expected) {
    const destPath = path.join(destDir, name);
    if (!fs.existsSync(destPath) || fs.statSync(srcPath).size !== fs.statSync(destPath).size || getSha1(srcPath) !== getSha1(destPath)) {
      fs.copyFileSync(srcPath, destPath);
    }
  }
  const removed = [];
  for (const entry of fs.readdirSync(destDir, { withFileTypes: true })) {
    if (entry.isFile() && isJar(entry.name) && !expected.has(entry.name)) {
      fs.rmSync(path.join(destDir, entry.name));
      removed.push(entry.name);
    }
  }
  if (removed.length) console.log(`  Retirés de ${path.relative(process.cwd(), destDir)} : ${removed.join(', ')}`);
}

// UUID Minecraft sans tirets, en minuscules (format renvoyé par la connexion Microsoft)
const normalizeUuid = (u) => String(u || '').replace(/-/g, '').toLowerCase();

function loadStaff() {
  const staffFile = path.join(serverDir, 'staff.json');
  if (!fs.existsSync(staffFile)) return [];
  const data = JSON.parse(fs.readFileSync(staffFile, 'utf-8'));
  return (data.staff || [])
    .filter((s) => /^[0-9a-f]{32}$/.test(normalizeUuid(s.uuid)))
    .map((s) => ({ name: s.name || '', uuid: normalizeUuid(s.uuid) }));
}

function getSha1(filePath) {
  const fileBuffer = fs.readFileSync(filePath);
  return crypto.createHash('sha1').update(fileBuffer).digest('hex');
}

// Donnees Quick Skin du serveur (skins, capes, pseudos des joueurs) : jamais publiees, le depot est public.
const isPrivateData = (name) => /^quickskin-/i.test(name);

function copyFilteredDir(srcDir, destDir) {
  if (!fs.existsSync(srcDir)) return;
  if (!fs.existsSync(destDir)) fs.mkdirSync(destDir, { recursive: true });

  const entries = fs.readdirSync(srcDir, { withFileTypes: true });
  for (const entry of entries) {
    // Ignorer les backups (.bak, .backup), fichiers désactivés (.disabled), logs, fichiers temporaires
    if (isPrivateData(entry.name) || /\.bak(_\w+)?$/.test(entry.name) || entry.name.endsWith('.backup') || entry.name.endsWith('.disabled') || entry.name.endsWith('.tmp') || entry.name.endsWith('.log') || entry.name.startsWith('.')) {
      continue;
    }

    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);

    if (entry.isDirectory()) {
      copyFilteredDir(srcPath, destPath);
    } else {
      // Copier uniquement si absent ou taille différente pour gagner du temps
      if (!fs.existsSync(destPath) || fs.statSync(srcPath).size !== fs.statSync(destPath).size) {
        fs.copyFileSync(srcPath, destPath);
      }
    }
  }
}

function scanModpack(baseDir, currentRelDir = '', urlBase = GITHUB_RAW_BASE) {
  const fullDir = path.join(baseDir, currentRelDir);
  if (!fs.existsSync(fullDir)) return [];

  let results = [];
  const entries = fs.readdirSync(fullDir, { withFileTypes: true });

  for (const entry of entries) {
    if (isPrivateData(entry.name) || /\.bak(_\w+)?$/.test(entry.name) || entry.name.endsWith('.backup') || entry.name.endsWith('.disabled') || entry.name.endsWith('.tmp') || entry.name.endsWith('.log') || entry.name.startsWith('.')) {
      continue;
    }
    const relPath = path.join(currentRelDir, entry.name).replace(/\\/g, '/');
    const fullPath = path.join(baseDir, relPath);

    if (entry.isDirectory()) {
      results = results.concat(scanModpack(baseDir, relPath, urlBase));
    } else {
      const size = fs.statSync(fullPath).size;
      const sha1 = getSha1(fullPath);

      // Encoder les segments d'URL (espaces, caractères spéciaux)
      const encodedRelPath = relPath.split('/').map(encodeURIComponent).join('/');

      results.push({
        path: relPath,
        size,
        sha1,
        url: `${urlBase}/${encodedRelPath}`
      });
    }
  }

  return results;
}

console.log('--- PRÉPARATION DU MODPACK & MANIFESTE // LE HAVRE ---');

// 1. Copier les dossiers du serveur vers modpack/
console.log('Copie de mods/ + mods_client_only/ vers modpack/mods/ ...');
mirrorJars([path.join(serverDir, 'mods'), path.join(serverDir, 'mods_client_only')], path.join(modpackDir, 'mods'));

console.log('Copie de mods_staff/ vers modpack-staff/mods/ ...');
mirrorJars([path.join(serverDir, 'mods_staff')], path.join(staffPackDir, 'mods'));

console.log('Copie de config/ ...');
copyFilteredDir(path.join(serverDir, 'config'), path.join(modpackDir, 'config'));

console.log('Copie de tacz/ ...');
copyFilteredDir(path.join(serverDir, 'tacz'), path.join(modpackDir, 'tacz'));

console.log('Copie de kubejs/ ...');
copyFilteredDir(path.join(serverDir, 'kubejs'), path.join(modpackDir, 'kubejs'));

console.log('Copie de customnpcs/ ...');
copyFilteredDir(path.join(serverDir, 'customnpcs'), path.join(modpackDir, 'customnpcs'));

// 2. Générer le manifest.json avec les URLs GitHub Raw
console.log('Calcul des empreintes SHA-1 et génération de manifest.json...');
const files = scanModpack(modpackDir);
const playerPaths = new Set(files.map((f) => f.path));
const staffFiles = scanModpack(staffPackDir, '', GITHUB_RAW_STAFF_BASE).filter((f) => {
  if (playerPaths.has(f.path)) {
    console.warn(`  Ignoré dans le pack staff (déjà dans le pack joueur) : ${f.path}`);
    return false;
  }
  return true;
});
const staff = loadStaff();

const manifest = {
  serverName: 'Le Havre',
  version: '1.0.0',
  forgeVersion: '47.4.28',
  minecraftVersion: '1.20.1',
  generatedAt: new Date().toISOString(),
  staff: staff.map((s) => s.uuid),
  files,
  staffFiles
};

fs.writeFileSync(outputManifest, JSON.stringify(manifest, null, 2), 'utf-8');
// Petite liste lue au démarrage du launcher pour afficher le badge STAFF sans télécharger tout le manifeste
fs.writeFileSync(outputStaffList, JSON.stringify({ staff: staff.map((s) => s.uuid) }, null, 2), 'utf-8');
console.log(`\nSuccès ! ${files.length} fichiers joueur + ${staffFiles.length} fichier(s) staff indexés dans manifest.json (${staff.length} membre(s) du staff).`);
