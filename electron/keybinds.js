import fs from 'fs';
import path from 'path';

// Touches du jeu, dans options.txt : une ligne « key_<identifiant>:<touche>[:MODIFICATEUR] » chacune.
// Le fichier appartient à Minecraft : on ne modifie que la ligne demandée, le reste est conservé tel quel.

// Version des données de Minecraft 1.20.1. Sans elle, le jeu croit lire un très vieux fichier et perd les touches.
const DATA_VERSION = 3465;

const optionsFile = (gameDir) => path.join(gameDir, 'options.txt');

function readOptions(gameDir) {
  try {
    return fs.readFileSync(optionsFile(gameDir), 'utf-8');
  } catch (e) {
    if (e.code === 'ENOENT') return null; // jeu jamais lancé
    throw e;
  }
}

// { identifiant: touche }, ou {} si le jeu n'a jamais été lancé
export function readKeybinds(gameDir) {
  const binds = {};
  for (const line of (readOptions(gameDir) || '').split(/\r?\n/)) {
    const match = /^key_([^:]+):(.+)$/.exec(line);
    if (match) binds[match[1]] = match[2];
  }
  return binds;
}

export function writeKeybind(gameDir, id, key) {
  if (typeof id !== 'string' || /[:\r\n]/.test(id)) throw new Error('Action inconnue');
  if (typeof key !== 'string' || !/^key\.(keyboard|mouse)\.[a-z0-9.]+$/.test(key)) throw new Error('Touche inconnue');

  const current = readOptions(gameDir);
  const eol = current?.includes('\r\n') ? '\r\n' : '\n';
  const lines = current === null ? [`version:${DATA_VERSION}`] : current.split(/\r?\n/);
  while (lines.length && lines[lines.length - 1] === '') lines.pop();

  const prefix = `key_${id}:`;
  const index = lines.findIndex((l) => l.startsWith(prefix));
  if (index >= 0) lines[index] = prefix + key;
  else if (/^(key|keybind|iris)\.[\w.]+$/.test(id)) lines.push(prefix + key);
  else throw new Error('Action inconnue'); // un nom libre de mod doit déjà exister dans le fichier

  // Écriture à côté puis remplacement : une coupure ne laisse jamais un fichier à moitié écrit
  fs.mkdirSync(gameDir, { recursive: true });
  const temp = `${optionsFile(gameDir)}.launcher-tmp`;
  fs.writeFileSync(temp, lines.join(eol) + eol, 'utf-8');
  fs.renameSync(temp, optionsFile(gameDir));
  return readKeybinds(gameDir);
}
