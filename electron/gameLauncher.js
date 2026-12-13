import fs from 'fs';
import fsp from 'fs/promises';
import path from 'path';
import { execFile } from 'child_process';
import { promisify } from 'util';
import { createRequire } from 'module';
import { downloadVerified } from './syncManager.js';

const require = createRequire(import.meta.url);
const { Client } = require('minecraft-launcher-core');
const execFileAsync = promisify(execFile);

const FORGE_VERSION = '1.20.1-47.4.28';
const FORGE_INSTALLER_URL = `https://maven.minecraftforge.net/net/minecraftforge/forge/${FORGE_VERSION}/forge-${FORGE_VERSION}-installer.jar`;
const JAVA17_ZIP_URL = 'https://api.adoptium.net/v3/binary/latest/17/ga/windows/x64/jre/hotspot/normal/eclipse';

// Asynchrone : un execSync ici gelait toute la fenêtre pendant la recherche de Java.
async function isJava17Compatible(javaExePath) {
  try {
    if (!javaExePath || !fs.existsSync(javaExePath)) return false;
    const { stdout, stderr } = await execFileAsync(javaExePath, ['-version'], { timeout: 5000, windowsHide: true });
    const match = `${stderr}\n${stdout}`.match(/version "(\d+)/);
    if (match) {
      const major = parseInt(match[1], 10);
      return major >= 17 && major <= 21;
    }
  } catch {
    return false;
  }
  return false;
}

export async function ensureJava17(gameDir, customJavaPath, onProgress) {
  // 1. Chemin personnalisé configuré
  if (customJavaPath && (await isJava17Compatible(customJavaPath))) {
    return customJavaPath;
  }

  // 2. Runtime embarqué dans le dossier du jeu (.le-havre/runtime/java17)
  const localJavaExe = path.join(gameDir, 'runtime', 'java17', 'bin', 'java.exe');
  if (await isJava17Compatible(localJavaExe)) {
    return localJavaExe;
  }

  // 3. Recherche sur le système (JAVA_HOME, Adoptium, Java, etc.)
  const candidates = [];
  if (process.env.JAVA_HOME) {
    candidates.push(path.join(process.env.JAVA_HOME, 'bin', 'java.exe'));
  }
  for (const base of ['C:\\Program Files\\Eclipse Adoptium', 'C:\\Program Files\\Java', 'C:\\Program Files\\Microsoft']) {
    try {
      for (const dir of await fsp.readdir(base)) {
        candidates.push(path.join(base, dir, 'bin', 'java.exe'));
      }
    } catch {}
  }

  for (const candidate of candidates) {
    if (await isJava17Compatible(candidate)) {
      return candidate;
    }
  }

  // 4. Téléchargement automatique de Java 17 (Adoptium Temurin JRE)
  onProgress({
    stage: 'JAVA',
    progress: 10,
    message: 'Téléchargement automatique de Java 17 (requis pour Forge 1.20.1)...'
  });

  const runtimeDir = path.join(gameDir, 'runtime');
  const extractTempDir = path.join(runtimeDir, '_temp_java');
  const zipPath = path.join(runtimeDir, 'java17.zip');
  const targetJavaDir = path.join(runtimeDir, 'java17');

  await fsp.mkdir(runtimeDir, { recursive: true });
  await downloadVerified(JAVA17_ZIP_URL, zipPath, null);

  onProgress({ stage: 'JAVA', progress: 20, message: 'Extraction de Java 17...' });

  await fsp.rm(extractTempDir, { recursive: true, force: true });
  await fsp.mkdir(extractTempDir, { recursive: true });

  // Les chemins passent par l'environnement : une apostrophe dans le nom d'utilisateur ne casse plus la commande.
  await execFileAsync(
    'powershell.exe',
    ['-NoProfile', '-NonInteractive', '-Command', 'Expand-Archive -LiteralPath $env:LH_ZIP -DestinationPath $env:LH_DEST -Force'],
    { timeout: 180000, windowsHide: true, env: { ...process.env, LH_ZIP: zipPath, LH_DEST: extractTempDir } }
  );

  const innerFolders = await fsp.readdir(extractTempDir);
  if (innerFolders.length > 0) {
    await fsp.rm(targetJavaDir, { recursive: true, force: true });
    await fsp.rename(path.join(extractTempDir, innerFolders[0]), targetJavaDir);
  }

  await fsp.rm(extractTempDir, { recursive: true, force: true });
  await fsp.rm(zipPath, { force: true });

  if (!fs.existsSync(localJavaExe)) {
    throw new Error('Java 17 introuvable après extraction.');
  }

  return localJavaExe;
}

export async function ensureForgeInstaller(gameDir, onProgress) {
  const forgeJarPath = path.join(gameDir, `forge-${FORGE_VERSION}-installer.jar`);
  // Le téléchargement passe par un .part vérifié : un jar présent est forcément complet.
  if (fs.existsSync(forgeJarPath) && fs.statSync(forgeJarPath).size > 1000000) {
    return forgeJarPath;
  }

  onProgress({ stage: 'FORGE', progress: 25, message: `Téléchargement de Forge ${FORGE_VERSION}...` });

  // Empreinte officielle publiée par le dépôt Maven de Forge à côté du jar
  const shaRes = await fetch(`${FORGE_INSTALLER_URL}.sha1`, { redirect: 'follow' });
  if (!shaRes.ok) {
    throw new Error(`Impossible de récupérer l'empreinte de Forge (${shaRes.status})`);
  }
  const expectedSha1 = (await shaRes.text()).trim().slice(0, 40).toLowerCase();
  if (!/^[0-9a-f]{40}$/.test(expectedSha1)) {
    throw new Error("Empreinte de Forge invalide.");
  }

  await downloadVerified(FORGE_INSTALLER_URL, forgeJarPath, expectedSha1);
  return forgeJarPath;
}

// Rapport de crash écrit par Minecraft pendant cette session, sinon null.
async function findCrashReport(gameDir, since) {
  const dir = path.join(gameDir, 'crash-reports');
  try {
    let newest = null;
    for (const name of await fsp.readdir(dir)) {
      const full = path.join(dir, name);
      const stat = await fsp.stat(full);
      if (stat.isFile() && stat.mtimeMs >= since && (!newest || stat.mtimeMs > newest.mtimeMs)) {
        newest = { path: full, mtimeMs: stat.mtimeMs };
      }
    }
    return newest?.path || null;
  } catch {
    return null;
  }
}

export async function launchMinecraft(options, onProgress, onClose) {
  const { gameDir, ram, jvmArgs, mclcAuth, serverIp, serverPort, autoConnect, javaPath } = options;

  const resolvedJava = await ensureJava17(gameDir, javaPath, onProgress);
  const forgeInstaller = await ensureForgeInstaller(gameDir, onProgress);

  const launcher = new Client();

  const customArgs = jvmArgs
    ? jvmArgs.split(/\s+/).filter(Boolean)
    : ['-XX:+UseG1GC', '-XX:+ParallelRefProcEnabled', '-XX:MaxGCPauseMillis=200'];

  const launchOpts = {
    authorization: mclcAuth,
    root: gameDir,
    version: { number: '1.20.1', type: 'release' },
    forge: forgeInstaller,
    javaPath: resolvedJava,
    memory: { max: `${ram || 6}G`, min: '2G' },
    customArgs,
    overrides: { detached: false }
  };

  // Connexion directe au serveur si activée et IP configurée
  if (autoConnect && serverIp) {
    launchOpts.quickPlay = { type: 'multiplayer', identifier: `${serverIp}:${serverPort || 25565}` };
  }

  let launchFailedReason = null;
  let started = false;
  const launchStartedAt = Date.now();

  launcher.on('debug', (e) => {
    console.log('[MCLC DEBUG]', e);
    if (typeof e === 'string' && e.includes('Failed to start due to')) {
      launchFailedReason = e.replace('[MCLC]: ', '');
    }
  });

  launcher.on('data', (e) => console.log('[MC]', e));

  launcher.on('progress', (e) => {
    if (e.total > 0) {
      const pct = Math.min(99, Math.round((e.task / e.total) * 100));
      onProgress({ stage: 'MINECRAFT', progress: pct, message: `Installation ${e.type || 'ressources'} (${e.task}/${e.total})...` });
    }
  });

  launcher.on('download-status', (e) => {
    if (e.total > 0) {
      const pct = Math.min(99, Math.round((e.current / e.total) * 100));
      onProgress({ stage: 'MINECRAFT', progress: pct, message: `Téléchargement : ${e.name} (${pct}%)` });
    }
  });

  let rejectLaunch;
  const failed = new Promise((_, reject) => { rejectLaunch = reject; });
  failed.catch(() => {}); // évite un rejet non géré si launch() a déjà échoué de son côté

  launcher.on('close', async (code) => {
    console.log('[MC] Jeu fermé avec code:', code);
    if (!started) {
      rejectLaunch(new Error(launchFailedReason || `Échec du lancement (code ${code}). Vérifiez votre connexion aux serveurs Mojang.`));
      return;
    }
    const crashReport = await findCrashReport(gameDir, launchStartedAt);
    if (onClose) onClose({ code, crashReport, crashed: code !== 0 || !!crashReport });
  });

  onProgress({ stage: 'LAUNCHING', progress: 95, message: 'Démarrage de Minecraft Forge 1.20.1...' });

  const proc = await Promise.race([launcher.launch(launchOpts), failed]);
  if (!proc) {
    throw new Error(launchFailedReason || 'Minecraft n\'a pas pu être démarré.');
  }
  started = true;
  return proc;
}
