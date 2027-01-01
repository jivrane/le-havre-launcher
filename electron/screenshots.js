import { clipboard, nativeImage } from 'electron';
import path from 'path';
import fs from 'fs/promises';

const MAX_SHOTS = 60;
const thumbnails = new Map(); // "chemin|date" → data URL

export const screenshotsDir = (gameDir) => path.join(gameDir, 'screenshots');

// Le nom vient de l'interface : uniquement un .png posé directement dans le dossier des captures
function resolveShot(gameDir, name) {
  if (typeof name !== 'string' || path.basename(name) !== name || !/^[^:]+\.png$/i.test(name)) {
    throw new Error('Nom de capture invalide');
  }
  return path.join(screenshotsDir(gameDir), name);
}

async function thumbnail(file, mtime) {
  const key = `${file}|${mtime}`;
  if (!thumbnails.has(key)) {
    const image = nativeImage.createFromBuffer(await fs.readFile(file));
    if (image.isEmpty()) return null;
    thumbnails.set(key, `data:image/jpeg;base64,${image.resize({ width: 480 }).toJPEG(80).toString('base64')}`);
  }
  return thumbnails.get(key);
}

// Les captures les plus récentes d'abord : [{ name, time, thumb }]
export async function listScreenshots(gameDir) {
  const dir = screenshotsDir(gameDir);
  let names;
  try {
    names = (await fs.readdir(dir)).filter((n) => /\.png$/i.test(n));
  } catch {
    return []; // dossier pas encore créé : aucune capture
  }
  const files = await Promise.all(names.map(async (name) => {
    const stat = await fs.stat(path.join(dir, name)).catch(() => null);
    return stat?.isFile() ? { name, time: stat.mtimeMs } : null;
  }));
  const recent = files.filter(Boolean).sort((a, b) => b.time - a.time).slice(0, MAX_SHOTS);

  const shots = [];
  for (const shot of recent) {
    // Une image illisible (capture en cours d'écriture) est simplement ignorée
    const thumb = await thumbnail(path.join(dir, shot.name), shot.time).catch(() => null);
    if (thumb) shots.push({ ...shot, thumb });
  }
  return shots;
}

export async function readScreenshot(gameDir, name) {
  const data = await fs.readFile(resolveShot(gameDir, name));
  return `data:image/png;base64,${data.toString('base64')}`;
}

export async function copyScreenshot(gameDir, name) {
  const image = nativeImage.createFromBuffer(await fs.readFile(resolveShot(gameDir, name)));
  if (image.isEmpty()) return false;
  clipboard.writeImage(image);
  return true;
}
