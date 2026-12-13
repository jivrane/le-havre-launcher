import fs from 'fs';
import fsp from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { Readable, Transform } from 'stream';
import { pipeline } from 'stream/promises';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const CONCURRENCY = 16;
// Dernier manifeste reçu avec succès : permet de jouer hors ligne si tout est déjà à jour.
const MANIFEST_CACHE_FILE = '.lehavre-manifest.json';
const HASH_CACHE_FILE = '.lehavre-sync-cache.json';
// Les jars présents dans mods/ mais absents du manifeste sont déplacés ici (et non supprimés).
const REMOVED_MODS_DIR = 'mods_retires';

// SHA-1 calculé en flux : ne bloque pas le processus principal et ne charge pas le fichier en mémoire.
export async function sha1OfFile(filePath) {
  const hash = crypto.createHash('sha1');
  for await (const chunk of fs.createReadStream(filePath)) {
    hash.update(chunk);
  }
  return hash.digest('hex');
}

// Téléchargement en flux vers un fichier .part, vérifié puis renommé : jamais de fichier tronqué à sa place.
export async function downloadVerified(url, targetPath, expectedSha1) {
  const tmpPath = `${targetPath}.part`;
  try {
    const res = await fetch(url, { cache: 'no-store', redirect: 'follow' });
    if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);

    const hash = crypto.createHash('sha1');
    const hasher = new Transform({
      transform(chunk, _enc, cb) {
        hash.update(chunk);
        cb(null, chunk);
      }
    });
    await pipeline(Readable.fromWeb(res.body), hasher, fs.createWriteStream(tmpPath));

    const sha1 = hash.digest('hex');
    if (expectedSha1 && sha1 !== expectedSha1) {
      throw new Error(`SHA-1 invalide (attendu ${expectedSha1}, reçu ${sha1})`);
    }
    await fsp.rename(tmpPath, targetPath);
  } catch (err) {
    await fsp.rm(tmpPath, { force: true }).catch(() => {});
    throw err;
  }
}

async function downloadFileWithRetry(url, targetPath, expectedSha1, retries = 2) {
  const sep = url.includes('?') ? '&' : '?';
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      await downloadVerified(`${url}${sep}cb=${Date.now()}`, targetPath, expectedSha1);
      return;
    } catch (err) {
      if (attempt === retries) throw err;
      await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
    }
  }
}

function isValidManifest(m) {
  return m && Array.isArray(m.files) && m.files.every((f) => f && typeof f.path === 'string' && typeof f.sha1 === 'string');
}

function readJson(filePath) {
  try {
    if (fs.existsSync(filePath)) return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
  } catch (e) {
    console.error(`Lecture impossible de ${filePath}:`, e.message);
  }
  return null;
}

async function loadManifest(gameDir, manifestSource, onProgress) {
  const cachedManifestPath = path.join(gameDir, MANIFEST_CACHE_FILE);

  if (/^https?:\/\//.test(manifestSource || '')) {
    try {
      const sep = manifestSource.includes('?') ? '&' : '?';
      const response = await fetch(`${manifestSource}${sep}cb=${Date.now()}`, {
        cache: 'no-store',
        signal: AbortSignal.timeout(20000)
      });
      if (response.ok) {
        const manifest = await response.json();
        if (isValidManifest(manifest)) {
          try { fs.writeFileSync(cachedManifestPath, JSON.stringify(manifest), 'utf-8'); } catch {}
          return manifest;
        }
        console.warn('Manifeste distant invalide.');
      } else {
        console.warn(`Manifeste distant non joignable (${response.status}).`);
      }
    } catch (err) {
      console.warn('Impossible de joindre le manifeste distant:', err.message);
    }
  }

  // Repli 1 : dernier manifeste reçu (fichiers identiques à la dernière synchro réussie).
  const cached = readJson(cachedManifestPath);
  if (isValidManifest(cached)) {
    onProgress({
      stage: 'MANIFEST',
      progress: 6,
      message: 'Manifeste en ligne injoignable : utilisation de la dernière liste de mods connue.'
    });
    return cached;
  }

  // Repli 2 (développement uniquement : absent de l'exe) : manifeste du dépôt.
  const devManifest = readJson(path.resolve(__dirname, '../manifest.json'));
  if (isValidManifest(devManifest)) {
    onProgress({
      stage: 'MANIFEST',
      progress: 6,
      message: 'Manifeste en ligne injoignable : utilisation du manifeste local du dépôt.'
    });
    return devManifest;
  }

  throw new Error(
    "Impossible de récupérer la liste des mods. Vérifiez votre connexion Internet ou l'adresse du manifeste dans CONFIG."
  );
}

// Jars de mods/ que le manifeste ne connaît plus (ancienne version d'un mod, mod retiré) :
// laissés en place, Forge chargerait deux versions et planterait.
async function moveObsoleteMods(gameDir, manifestPaths) {
  const modsDir = path.join(gameDir, 'mods');
  if (!fs.existsSync(modsDir)) return [];
  // Sécurité : un manifeste sans aucun mod ne doit jamais vider le dossier.
  if (![...manifestPaths].some((p) => p.startsWith('mods/'))) return [];

  const moved = [];
  const entries = await fsp.readdir(modsDir, { withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.toLowerCase().endsWith('.jar')) continue;
    if (manifestPaths.has(`mods/${entry.name}`)) continue;

    const removedDir = path.join(gameDir, REMOVED_MODS_DIR);
    await fsp.mkdir(removedDir, { recursive: true });
    const dest = path.join(removedDir, entry.name);
    await fsp.rm(dest, { force: true });
    await fsp.rename(path.join(modsDir, entry.name), dest);
    moved.push(entry.name);
  }
  return moved;
}

// UUID Minecraft sans tirets, en minuscules
export const normalizeUuid = (u) => String(u || '').replace(/-/g, '').toLowerCase();

export function isStaffMember(staffList, uuid) {
  const id = normalizeUuid(uuid);
  return !!id && Array.isArray(staffList) && staffList.some((s) => normalizeUuid(s) === id);
}

// Un mod staff mis de côté (passage au pack joueur) est remis en place sans le retélécharger.
async function restoreFromRemoved(gameRoot, item) {
  if (!item.path.startsWith('mods/')) return false;
  const candidate = path.join(gameRoot, REMOVED_MODS_DIR, item.path.slice('mods/'.length));
  try {
    const stat = await fsp.stat(candidate);
    if (stat.size !== item.size || (await sha1OfFile(candidate)) !== item.sha1) return false;
    await fsp.rename(candidate, path.resolve(gameRoot, item.path));
    return true;
  } catch {
    return false;
  }
}

// pack : { uuid, wantStaff } → le pack staff n'est donné qu'aux UUID listés dans le manifeste.
export async function synchronizeGameFiles(gameDir, manifestSource, onProgress, pack = {}) {
  await fsp.mkdir(gameDir, { recursive: true });
  const gameRoot = path.resolve(gameDir);

  onProgress({ stage: 'MANIFEST', progress: 5, message: 'Récupération du manifeste des mods...' });
  const manifest = await loadManifest(gameDir, manifestSource, onProgress);

  const useStaffPack = !!pack.wantStaff && isStaffMember(manifest.staff, pack.uuid);
  const staffFiles = useStaffPack && Array.isArray(manifest.staffFiles)
    ? manifest.staffFiles.filter((f) => f && typeof f.path === 'string' && typeof f.sha1 === 'string')
    : [];
  const files = [...manifest.files, ...staffFiles];
  const totalFiles = files.length;
  const manifestPaths = new Set(files.map((f) => f.path));

  // Cache local des empreintes pour éviter de relire ~800 Mo à chaque lancement
  const cachePath = path.join(gameDir, HASH_CACHE_FILE);
  const cache = readJson(cachePath) || {};
  const newCache = {};
  const filesToDownload = [];

  onProgress({ stage: 'VERIFYING', progress: 10, message: `Analyse rapide de ${totalFiles} fichiers...` });

  for (let i = 0; i < totalFiles; i++) {
    const item = files[i];
    const targetPath = path.resolve(gameRoot, item.path);
    // Un chemin du manifeste ne doit jamais sortir du dossier du jeu (../)
    if (!targetPath.startsWith(gameRoot + path.sep)) {
      throw new Error(`Chemin refusé dans le manifeste : ${item.path}`);
    }

    let isValid = false;
    try {
      const stat = await fsp.stat(targetPath);
      if (stat.size === item.size) {
        const cached = cache[item.path];
        if (cached && cached.size === stat.size && cached.mtimeMs === stat.mtimeMs && cached.sha1 === item.sha1) {
          isValid = true;
          newCache[item.path] = cached;
        } else if ((await sha1OfFile(targetPath)) === item.sha1) {
          isValid = true;
          newCache[item.path] = { size: stat.size, mtimeMs: stat.mtimeMs, sha1: item.sha1 };
        }
      }
    } catch {
      // Fichier absent
    }

    if (!isValid) filesToDownload.push(item);

    if (i % 250 === 0) {
      onProgress({
        stage: 'VERIFYING',
        progress: 10 + Math.round((i / totalFiles) * 5),
        message: `Vérification des fichiers (${i}/${totalFiles})...`
      });
    }
  }

  const totalToDownload = filesToDownload.length;
  let completed = 0;
  let updatedCount = 0;
  let queueIndex = 0;
  const failed = [];

  if (totalToDownload > 0) {
    onProgress({
      stage: 'DOWNLOADING',
      progress: 15,
      message: `Téléchargement de ${totalToDownload} fichiers (mode rapide x${CONCURRENCY})...`
    });
  }

  async function worker() {
    while (queueIndex < totalToDownload) {
      const item = filesToDownload[queueIndex++];
      const targetPath = path.resolve(gameRoot, item.path);

      try {
        await fsp.mkdir(path.dirname(targetPath), { recursive: true });
        if (await restoreFromRemoved(gameRoot, item)) {
          // remis en place depuis mods_retires/
        } else if (item.url) {
          await downloadFileWithRetry(item.url, targetPath, item.sha1);
        } else {
          // Manifeste de développement sans URL : copie depuis le serveur local
          const localServerSource = path.resolve(__dirname, '../../minecraft-server', item.path);
          await fsp.copyFile(localServerSource, targetPath);
        }
        updatedCount++;
        const stat = await fsp.stat(targetPath);
        newCache[item.path] = { size: stat.size, mtimeMs: stat.mtimeMs, sha1: item.sha1 };
      } catch (e) {
        console.error(`Erreur téléchargement ${item.path}:`, e.message);
        failed.push(item.path);
      }

      completed++;
      if (completed % 10 === 0 || completed === totalToDownload) {
        onProgress({
          stage: 'DOWNLOADING',
          progress: Math.min(94, Math.round(15 + (completed / totalToDownload) * 79)),
          message: `Téléchargement (${completed}/${totalToDownload}) : ${item.path.split('/').pop()}`
        });
      }
    }
  }

  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, totalToDownload) }, () => worker()));

  try { fs.writeFileSync(cachePath, JSON.stringify(newCache), 'utf-8'); } catch {}

  if (failed.length > 0) {
    const preview = failed.slice(0, 3).map((p) => p.split('/').pop()).join(', ');
    throw new Error(
      `${failed.length} fichier(s) n'ont pas pu être téléchargés ou vérifiés (${preview}${failed.length > 3 ? ', ...' : ''}). Réessayez.`
    );
  }

  const moved = await moveObsoleteMods(gameDir, manifestPaths);
  if (moved.length > 0) {
    console.log(`Mods obsolètes déplacés dans ${REMOVED_MODS_DIR}/ :`, moved);
  }

  const parts = [useStaffPack ? 'modpack STAFF' : 'modpack joueur'];
  parts.push(updatedCount > 0 ? `${updatedCount} fichier(s) mis à jour` : 'tous les fichiers sont à jour');
  if (moved.length > 0) parts.push(`${moved.length} ancien(s) mod(s) retiré(s)`);
  onProgress({ stage: 'FINALIZING', progress: 95, message: `Synchronisation terminée : ${parts.join(', ')}.` });

  return { success: true, updated: updatedCount, removed: moved, staffPack: useStaffPack };
}
