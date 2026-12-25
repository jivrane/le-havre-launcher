// Skin porté avec le mod Quick Skin, lu dans ses fichiers sur le PC du joueur.
//   <jeu>/config/quickskin-client.json      : empreinte du skin actif, par compte ("uuid:pseudo")
//   <jeu>/config/quickskin_preferences.json : dernier skin par UUID (secours)
//   %APPDATA%/QuickSkin/skins et <jeu>/quickskin/uploads/skins : les images
// L'empreinte est "sha256-<hex>" (ou un SHA-1 seul pour les anciennes versions du mod).
import fsp from 'fs/promises';
import path from 'path';
import { createHash } from 'crypto';

const MAX_SKIN_BYTES = 8 * 1024 * 1024;
const MAX_FILES = 4096;
const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

const hashCache = new Map(); // chemin -> { stamp, sha1, sha256 } : évite de relire tous les skins à chaque fois

const normalizeUuid = (uuid) => String(uuid || '').replace(/-/g, '').toLowerCase();

async function readJson(file) {
  try {
    return JSON.parse(await fsp.readFile(file, 'utf-8'));
  } catch {
    return null;
  }
}

function parseContentId(value) {
  const m = /^(?:local_skin:)?(?:sha256-([0-9a-f]{64})|([0-9a-f]{40}))$/.exec(typeof value === 'string' ? value : '');
  if (!m) return null;
  return m[1] ? { algorithm: 'sha256', digest: m[1] } : { algorithm: 'sha1', digest: m[2] };
}

async function findActiveSkinId(gameDir, uuid) {
  const wanted = normalizeUuid(uuid);
  const config = await readJson(path.join(gameDir, 'config', 'quickskin-client.json'));
  const byAccount = Object.entries(config?.accountSkins?.skins || {});
  const own = byAccount.find(([key]) => normalizeUuid(key.split(':')[0]) === wanted);
  if (own) return parseContentId(own[1]);

  const prefs = await readJson(path.join(gameDir, 'config', 'quickskin_preferences.json'));
  const saved = Object.entries(prefs?.players || {}).find(([key]) => normalizeUuid(key) === wanted);
  if (saved) return parseContentId(saved[1]?.lastSkinId);

  // Skin actif sans compte associé : seulement si aucun autre compte n'est enregistré,
  // pour ne pas montrer à un joueur le skin d'un autre.
  return byAccount.length === 0 ? parseContentId(config?.activeSkinHash) : null;
}

async function listPngFiles(dir, depth = 4, found = []) {
  let entries;
  try {
    entries = await fsp.readdir(dir, { withFileTypes: true });
  } catch {
    return found;
  }
  for (const entry of entries) {
    if (found.length >= MAX_FILES) break;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory() && depth > 0) await listPngFiles(full, depth - 1, found);
    else if (entry.isFile() && entry.name.toLowerCase().endsWith('.png')) found.push(full);
  }
  return found;
}

async function hashesOf(file) {
  const stat = await fsp.stat(file);
  if (stat.size === 0 || stat.size > MAX_SKIN_BYTES) return null;
  const stamp = `${stat.size}:${stat.mtimeMs}`;
  const cached = hashCache.get(file);
  if (cached?.stamp === stamp) return cached;
  const data = await fsp.readFile(file);
  const result = {
    stamp,
    sha1: createHash('sha1').update(data).digest('hex'),
    sha256: createHash('sha256').update(data).digest('hex')
  };
  hashCache.set(file, result);
  return result;
}

// Renvoie l'image complète du skin en data URL, ou null (le launcher affiche alors le skin Mojang).
export async function getQuickSkin({ gameDir, appData, uuid }) {
  if (!gameDir || !normalizeUuid(uuid)) return null;
  const id = await findActiveSkinId(gameDir, uuid);
  if (!id) return null;

  for (const dir of [path.join(appData, 'QuickSkin', 'skins'), path.join(gameDir, 'quickskin', 'uploads', 'skins')]) {
    for (const file of await listPngFiles(dir)) {
      try {
        if ((await hashesOf(file))?.[id.algorithm] !== id.digest) continue;
        const data = await fsp.readFile(file);
        if (!data.subarray(0, 8).equals(PNG_MAGIC)) return null;
        return `data:image/png;base64,${data.toString('base64')}`;
      } catch {
        // fichier supprimé ou verrouillé entre-temps : on passe au suivant
      }
    }
  }
  return null;
}
