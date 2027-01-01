import { app, BrowserWindow, ipcMain, shell, safeStorage } from 'electron';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';
import net from 'net';
import dns from 'dns/promises';
import { Auth } from 'msmc';
import { synchronizeGameFiles, isStaffMember } from './syncManager.js';
import { launchMinecraft } from './gameLauncher.js';
import { getQuickSkin } from './quickSkin.js';
import { pingServer } from './serverPing.js';
import { readKeybinds, writeKeybind } from './keybinds.js';
import { copyScreenshot, listScreenshots, readScreenshot, screenshotsDir } from './screenshots.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Interception TLS (NextDNS, antivirus, proxy d'entreprise) : on ajoute les certificats
// racine du magasin Windows au lieu de désactiver la vérification HTTPS.
const require = createRequire(import.meta.url);
try {
  require('win-ca').inject('+');
} catch (e) {
  console.warn('win-ca indisponible, certificats Node par défaut utilisés:', e.message);
}
const { autoUpdater } = require('electron-updater');

let mainWindow = null;
let launchInProgress = false;
let gameRunning = false;
let lastCrashReport = null;
// Dernier état de mise à jour du launcher, renvoyé à l'interface quand elle le demande
let updateStatus = { state: 'idle' };

// --- Mise à jour automatique du launcher (Releases GitHub, voir "publish" dans package.json) ---
const UPDATE_CHECK_INTERVAL = 30 * 60 * 1000;

function setUpdateStatus(status) {
  updateStatus = status;
  mainWindow?.webContents.send('update-status', status);
}

function setupAutoUpdate() {
  // En développement (npm start), pas de mise à jour : il n'y a pas d'installation à remplacer.
  if (!app.isPackaged) return;

  autoUpdater.autoDownload = true;
  // Si le joueur ferme le launcher sans cliquer, la mise à jour s'installe à la fermeture.
  autoUpdater.autoInstallOnAppQuit = true;

  autoUpdater.on('update-available', (info) => setUpdateStatus({ state: 'downloading', version: info.version, percent: 0 }));
  autoUpdater.on('download-progress', (p) =>
    setUpdateStatus({ state: 'downloading', version: updateStatus.version, percent: Math.round(p.percent || 0) })
  );
  autoUpdater.on('update-downloaded', (info) => setUpdateStatus({ state: 'ready', version: info.version }));
  autoUpdater.on('error', (err) => {
    console.warn('Mise à jour du launcher impossible:', err?.message || err);
    // Une erreur ne bloque jamais le jeu ; on garde une mise à jour déjà prête si c'est le cas.
    if (updateStatus.state !== 'ready') setUpdateStatus({ state: 'idle' });
  });

  const check = () => {
    if (updateStatus.state === 'ready' || updateStatus.state === 'downloading') return;
    autoUpdater.checkForUpdates().catch((e) => console.warn('Vérification de mise à jour échouée:', e?.message || e));
  };
  check();
  setInterval(check, UPDATE_CHECK_INTERVAL);
}

ipcMain.handle('update-get-status', () => updateStatus);
ipcMain.handle('update-install', () => {
  if (updateStatus.state !== 'ready') return { success: false, error: 'Aucune mise à jour prête.' };
  if (gameRunning || launchInProgress) {
    return { success: false, error: 'Fermez Minecraft avant de redémarrer le launcher.' };
  }
  // Installation silencieuse puis relance automatique du launcher
  setImmediate(() => autoUpdater.quitAndInstall(true, true));
  return { success: true };
});

// Chemins des données de l'application
const userDataDir = app.getPath('userData');
const settingsFile = path.join(userDataDir, 'settings.json');
const userFile = path.join(userDataDir, 'profile.json');

// Dossier du jeu par défaut : %APPDATA%/.le-havre
const defaultGameDir = path.join(app.getPath('appData'), '.le-havre');

// Paramètres par défaut
const defaultSettings = {
  ram: 6, // 6 Go par défaut
  gameDir: defaultGameDir,
  javaPath: '',
  jvmArgs: '-XX:+UseG1GC -XX:+ParallelRefProcEnabled -XX:MaxGCPauseMillis=200',
  autoConnect: false,
  serverIp: '',
  serverPort: 25565,
  // Pour les comptes staff : true = modpack staff, false = modpack joueur
  useStaffPack: true,
  gitManifestUrl: 'https://raw.githubusercontent.com/jivrane/le-havre-launcher/main/manifest.json'
};

function loadSettings() {
  try {
    if (fs.existsSync(settingsFile)) {
      const s = { ...defaultSettings, ...JSON.parse(fs.readFileSync(settingsFile, 'utf-8')) };
      // La 1.0.0 enregistrait l'ancien dépôt (LeHavreMC/launcher-manifest, supprimé : 404) : sans cette
      // migration, le launcher ne trouve plus de manifeste et ne met plus jamais les mods à jour.
      if (!s.gitManifestUrl || s.gitManifestUrl.includes('LeHavreMC/launcher-manifest')) {
        s.gitManifestUrl = defaultSettings.gitManifestUrl;
        try { fs.writeFileSync(settingsFile, JSON.stringify(s, null, 2), 'utf-8'); } catch {}
      }
      return s;
    }
  } catch (e) {
    console.error('Erreur chargement settings:', e);
  }
  return { ...defaultSettings };
}

// Le renderer ne peut enregistrer que des champs connus, avec le bon type.
function sanitizeSettings(input) {
  const s = { ...loadSettings() };
  if (!input || typeof input !== 'object') return s;
  const str = (v) => (typeof v === 'string' ? v.trim() : undefined);

  const ram = Number(input.ram);
  if (Number.isFinite(ram) && ram >= 2 && ram <= 64) s.ram = Math.round(ram);
  if (str(input.gameDir)) s.gameDir = str(input.gameDir);
  if (typeof input.javaPath === 'string') s.javaPath = input.javaPath.trim();
  if (typeof input.jvmArgs === 'string') s.jvmArgs = input.jvmArgs.trim();
  if (typeof input.autoConnect === 'boolean') s.autoConnect = input.autoConnect;
  if (typeof input.useStaffPack === 'boolean') s.useStaffPack = input.useStaffPack;
  if (typeof input.serverIp === 'string') s.serverIp = input.serverIp.trim();
  const port = Number(input.serverPort);
  if (Number.isInteger(port) && port > 0 && port < 65536) s.serverPort = port;
  if (typeof input.gitManifestUrl === 'string' && /^https?:\/\//.test(input.gitManifestUrl.trim())) {
    s.gitManifestUrl = input.gitManifestUrl.trim();
  }
  return s;
}

function saveSettings(settings) {
  try {
    fs.writeFileSync(settingsFile, JSON.stringify(sanitizeSettings(settings), null, 2), 'utf-8');
    return true;
  } catch (e) {
    console.error('Erreur sauvegarde settings:', e);
    return false;
  }
}

// --- Profil Microsoft : les jetons sont chiffrés par Windows (DPAPI via safeStorage) ---

function writeProfile(profile) {
  const { mclcAuth, refreshToken, ...pub } = profile;
  const secrets = JSON.stringify({ mclcAuth, refreshToken });
  const stored = safeStorage.isEncryptionAvailable()
    ? { ...pub, enc: true, secrets: safeStorage.encryptString(secrets).toString('base64') }
    : { ...pub, enc: false, secrets };
  fs.writeFileSync(userFile, JSON.stringify(stored, null, 2), 'utf-8');
}

// Renvoie le profil complet (avec jetons) ou null. Migre les anciens profils en clair.
function readProfile() {
  try {
    if (!fs.existsSync(userFile)) return null;
    const stored = JSON.parse(fs.readFileSync(userFile, 'utf-8'));

    // Profil 1.0.0 : jetons en clair → on le réécrit chiffré
    if (stored && stored.mclcAuth) {
      writeProfile(stored);
      return stored;
    }

    if (stored && stored.secrets) {
      const raw = stored.enc
        ? safeStorage.decryptString(Buffer.from(stored.secrets, 'base64'))
        : stored.secrets;
      const { mclcAuth, refreshToken } = JSON.parse(raw);
      if (mclcAuth) {
        const { secrets, enc, ...pub } = stored;
        return { ...pub, mclcAuth, refreshToken };
      }
    }

    // Profil inutilisable (ancien format sans token, autre session Windows) : reconnexion Microsoft
    fs.unlinkSync(userFile);
  } catch (e) {
    console.error('Erreur lecture profile:', e);
    try { fs.unlinkSync(userFile); } catch {}
  }
  return null;
}

// Ce que l'interface a le droit de voir : jamais les jetons.
function publicProfile(profile) {
  if (!profile) return null;
  const { username, uuid, isOfficial, connectedAt } = profile;
  return { username, uuid, isOfficial, connectedAt };
}

function isWebUrl(url) {
  try {
    const { protocol } = new URL(url);
    return protocol === 'https:' || protocol === 'http:';
  } catch {
    return false;
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1100,
    height: 680,
    minWidth: 980,
    minHeight: 620,
    frame: false, // Fenêtre personnalisée borderless
    backgroundColor: '#0a1c1f',
    title: 'LE HAVRE — Launcher Officiel',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  const distIndex = path.join(__dirname, '../dist/index.html');
  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else if (fs.existsSync(distIndex)) {
    mainWindow.loadFile(distIndex);
  } else {
    mainWindow.loadURL('http://localhost:5173');
  }

  // Liens externes : navigateur par défaut, et uniquement des adresses web (pas de file:, ms-*, etc.)
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (isWebUrl(url)) shell.openExternal(url);
    return { action: 'deny' };
  });

  // La fenêtre du launcher ne quitte jamais sa propre page
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (url !== mainWindow.webContents.getURL()) {
      event.preventDefault();
      if (isWebUrl(url)) shell.openExternal(url);
    }
  });
}

// Initialisation de l'application
app.whenReady().then(() => {
  createWindow();
  setupAutoUpdate();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// IPC : Gestion des boutons de fenêtre (minimiser, agrandir, fermer)
ipcMain.on('window-minimize', () => mainWindow?.minimize());
ipcMain.on('window-maximize', () => {
  if (mainWindow?.isMaximized()) {
    mainWindow.unmaximize();
  } else {
    mainWindow?.maximize();
  }
});
ipcMain.on('window-close', () => mainWindow?.close());

// --- Fichiers publiés à côté du manifeste (server.json, staff.json, news.json) ---

async function fetchSiblingJson(fileName) {
  const { gitManifestUrl } = loadSettings();
  if (!/manifest\.json(\?.*)?$/.test(gitManifestUrl || '')) return null;
  const url = gitManifestUrl.replace(/manifest\.json(\?.*)?$/, fileName);
  try {
    const res = await fetch(`${url}?cb=${Date.now()}`, { cache: 'no-store', signal: AbortSignal.timeout(6000) });
    return res.ok ? await res.json() : null;
  } catch (e) {
    console.warn(`${fileName} indisponible:`, e.message);
    return null;
  }
}

// Le compte connecté fait-il partie du staff ? (staff.json en ligne, sinon dernier manifeste reçu)
async function isCurrentUserStaff() {
  const profile = readProfile();
  if (!profile) return false;
  let staffList = (await fetchSiblingJson('staff.json'))?.staff;
  if (!Array.isArray(staffList)) {
    try {
      staffList = JSON.parse(fs.readFileSync(path.join(loadSettings().gameDir, '.lehavre-manifest.json'), 'utf-8')).staff;
    } catch {}
  }
  return isStaffMember(staffList, profile.uuid);
}

// Adresse officielle du serveur (server.json, gardée en cache pour le hors-ligne)
const serverCacheFile = path.join(userDataDir, 'server.json');
async function getOfficialServer() {
  const remote = await fetchSiblingJson('server.json');
  if (remote && typeof remote.ip === 'string') {
    const server = {
      ip: remote.ip.trim(),
      port: Number.isInteger(remote.port) ? remote.port : 25565,
      autoConnect: remote.autoConnect === true
    };
    try { fs.writeFileSync(serverCacheFile, JSON.stringify(server, null, 2), 'utf-8'); } catch {}
    return server;
  }
  try {
    return JSON.parse(fs.readFileSync(serverCacheFile, 'utf-8'));
  } catch {
    return { ip: '', port: 25565, autoConnect: false };
  }
}

// Adresse réellement utilisée : celle de server.json pour les joueurs ; un membre du staff
// peut la remplacer dans CONFIG (ex. 127.0.0.1 sur la machine qui héberge le serveur).
async function getEffectiveServer() {
  const official = await getOfficialServer();
  const settings = loadSettings();
  if (settings.serverIp && (await isCurrentUserStaff())) {
    return { ip: settings.serverIp, port: settings.serverPort || 25565, autoConnect: settings.autoConnect || official.autoConnect, custom: true };
  }
  return { ...official, custom: false };
}

// IPC : Paramètres
ipcMain.handle('settings-get', () => loadSettings());
ipcMain.handle('settings-save', async (_event, settings) => {
  // Adresse du serveur et source du manifeste : réservées au staff
  if (!(await isCurrentUserStaff())) {
    const current = loadSettings();
    settings = {
      ...settings,
      serverIp: current.serverIp,
      serverPort: current.serverPort,
      gitManifestUrl: current.gitManifestUrl
    };
  }
  return saveSettings(settings);
});
// L'adresse n'est transmise à l'interface que pour le staff : un joueur ne doit pas la voir.
ipcMain.handle('server-info', async () => {
  if (!(await isCurrentUserStaff())) return null;
  const { ip, port, custom } = await getEffectiveServer();
  return { ip, port, custom };
});
ipcMain.on('open-game-dir', () => {
  const settings = loadSettings();
  if (!fs.existsSync(settings.gameDir)) {
    fs.mkdirSync(settings.gameDir, { recursive: true });
  }
  shell.openPath(settings.gameDir);
});

// IPC : guide du Fanal tel qu'installé avec le modpack (null = copie embarquée du launcher)
ipcMain.handle('guide-get', () => {
  try {
    const file = path.join(loadSettings().gameDir, 'config', 'lehavre', 'fanal_guide.json');
    const sheets = JSON.parse(fs.readFileSync(file, 'utf-8'))
      .filter((s) => typeof s?.titre === 'string' && typeof s?.texte === 'string')
      .map(({ titre, texte }) => ({ titre, texte }));
    return sheets.length > 0 ? sheets : null;
  } catch {
    return null;
  }
});

// IPC : touches du jeu (options.txt). Jeu ouvert : refusé, il réécrirait le fichier en se fermant.
ipcMain.handle('keys-get', () => readKeybinds(loadSettings().gameDir));
ipcMain.handle('keys-set', (_event, id, key) => {
  if (gameRunning || launchInProgress) throw new Error('Jeu en cours');
  return writeKeybind(loadSettings().gameDir, id, key);
});

// IPC : captures d'écran du jeu (F2)
ipcMain.handle('screenshots-list', () => listScreenshots(loadSettings().gameDir));
ipcMain.handle('screenshot-read', (_event, name) => readScreenshot(loadSettings().gameDir, name));
ipcMain.handle('screenshot-copy', (_event, name) => copyScreenshot(loadSettings().gameDir, name));
ipcMain.on('open-screenshots-dir', () => {
  const dir = screenshotsDir(loadSettings().gameDir);
  fs.mkdirSync(dir, { recursive: true });
  shell.openPath(dir);
});

// IPC : rapport du dernier crash (chemin connu du seul processus principal)
ipcMain.handle('open-crash-report', async () => {
  const target = lastCrashReport && fs.existsSync(lastCrashReport)
    ? lastCrashReport
    : path.join(loadSettings().gameDir, 'logs', 'latest.log');
  if (!fs.existsSync(target)) return false;
  return (await shell.openPath(target)) === '';
});

// IPC : Transmissions (news.json publié à côté du manifeste)
ipcMain.handle('news-get', async () => {
  try {
    const data = await fetchSiblingJson('news.json');
    const items = Array.isArray(data) ? data : data?.news;
    if (!Array.isArray(items)) return null;
    return items
      .filter((n) => n && typeof n.title === 'string' && typeof n.content === 'string')
      .slice(0, 20)
      .map((n, i) => ({
        id: i + 1,
        badge: typeof n.badge === 'string' ? n.badge : 'INFO',
        title: n.title,
        date: typeof n.date === 'string' ? n.date : '',
        content: n.content
      }));
  } catch (e) {
    console.warn('Transmissions indisponibles:', e.message);
    return null;
  }
});

// IPC : le compte connecté fait-il partie du staff ? Sert à l'affichage ; la synchro et
// l'enregistrement des paramètres revérifient de leur côté.
ipcMain.handle('staff-get', async () => ({ isStaff: await isCurrentUserStaff() }));

// IPC : Profil utilisateur
ipcMain.handle('auth-get-user', () => publicProfile(readProfile()));

// IPC : skin choisi en jeu avec Quick Skin (null = skin officiel du compte)
ipcMain.handle('skin-get', async () => {
  const profile = readProfile();
  if (!profile) return null;
  try {
    return await getQuickSkin({ gameDir: loadSettings().gameDir, appData: app.getPath('appData'), uuid: profile.uuid });
  } catch (e) {
    console.warn('Skin Quick Skin illisible:', e.message);
    return null;
  }
});

ipcMain.handle('auth-logout', () => {
  try {
    if (fs.existsSync(userFile)) {
      fs.unlinkSync(userFile);
    }
    return true;
  } catch (e) {
    return false;
  }
});

// IPC : Authentification Microsoft Officielle (OAuth2 + Xbox Live + Mojang via MSMC)
ipcMain.handle('auth-microsoft-login', async () => {
  try {
    const authManager = new Auth('select_account');
    const xboxManager = await authManager.launch('electron', {
      width: 500,
      height: 650,
      parent: mainWindow,
      modal: true,
      title: 'Connexion Microsoft - Le Havre',
      autoHideMenuBar: true
    });

    const mcToken = await xboxManager.getMinecraft();
    if (!mcToken || !mcToken.profile) {
      return { success: false, error: 'Ce compte Microsoft ne possède pas Minecraft Java Edition.' };
    }

    const profile = {
      username: mcToken.profile.name,
      uuid: mcToken.profile.id,
      isOfficial: true,
      mclcAuth: mcToken.mclc(true),
      refreshToken: xboxManager.msToken?.refresh_token || mcToken.refreshTkn || null,
      connectedAt: new Date().toISOString()
    };

    writeProfile(profile);
    return { success: true, profile: publicProfile(profile) };
  } catch (err) {
    console.error('Erreur auth Microsoft:', err);
    return { success: false, error: typeof err === 'string' ? err : (err.message || 'Connexion annulée') };
  }
});

// Comme Minecraft : un nom de domaine sur le port par défaut peut renvoyer vers un autre hôte
// et un autre port (enregistrement SRV, utilisé par les adresses playit sans port).
async function resolveServer(host, port) {
  if ((port || 25565) === 25565 && !net.isIP(host)) {
    try {
      const [srv] = await dns.resolveSrv(`_minecraft._tcp.${host}`);
      if (srv) return { host: srv.name, port: srv.port };
    } catch {
      // pas d'enregistrement SRV : l'adresse s'utilise telle quelle
    }
  }
  return { host, port: port || 25565 };
}

// IPC : Ping du serveur Minecraft
// L'adresse vient toujours du processus principal (server.json ou réglage staff), jamais de l'interface.
ipcMain.handle('server-ping', async () => {
  const server = await getEffectiveServer();
  if (!server.ip) return { online: false, ping: -1, error: 'Adresse du serveur non configurée' };
  const { host, port } = await resolveServer(server.ip, server.port);
  return pingServer(host, port);
});

// IPC : Lancement du jeu et Synchronisation des fichiers
ipcMain.handle('game-launch', async (_event, options = {}) => {
  if (launchInProgress) return { success: false, error: 'Lancement déjà en cours.' };
  launchInProgress = true;

  const settings = loadSettings();
  const gameDir = settings.gameDir;
  const send = (channel, data) => mainWindow?.webContents.send(channel, data);

  try {
    fs.mkdirSync(gameDir, { recursive: true });

    // 0. Profil et jetons lus uniquement côté processus principal
    const storedUser = readProfile();
    if (!storedUser || !storedUser.mclcAuth) {
      throw new Error('Session expirée. Veuillez vous reconnecter avec votre compte Microsoft.');
    }

    if (storedUser.refreshToken) {
      try {
        send('sync-progress', { stage: 'AUTH', progress: 3, message: 'Vérification de la session Microsoft...' });
        const authManager = new Auth('select_account');
        const xboxManager = await authManager.refresh(storedUser.refreshToken);
        const mcToken = await xboxManager.getMinecraft();
        storedUser.mclcAuth = mcToken.mclc(true);
        storedUser.refreshToken = xboxManager.msToken?.refresh_token || storedUser.refreshToken;
        writeProfile(storedUser);
      } catch (refreshErr) {
        console.warn('Impossible de rafraîchir le token, tentative avec le token actuel:', refreshErr);
      }
    }

    // 1. Synchronisation des mods, configs et TACZ
    await synchronizeGameFiles(gameDir, settings.gitManifestUrl, (p) => send('sync-progress', p), {
      uuid: storedUser.uuid,
      wantStaff: settings.useStaffPack !== false
    });

    // 2. Lancement de Minecraft 1.20.1 + Forge 47.4.28 (avec Java 17 auto)
    lastCrashReport = null;
    const server = await getEffectiveServer();
    await launchMinecraft(
      {
        gameDir,
        ram: Number(options.ram) || settings.ram || 6,
        jvmArgs: settings.jvmArgs,
        mclcAuth: storedUser.mclcAuth,
        serverIp: server.ip,
        serverPort: server.port,
        autoConnect: server.autoConnect,
        javaPath: settings.javaPath
      },
      (p) => send('sync-progress', p),
      ({ code, crashReport, crashed }) => {
        // STOPPED d'abord : l'interface remet son état à zéro, puis affiche l'erreur éventuelle
        gameRunning = false;
        send('game-status', 'STOPPED');
        if (crashed) {
          lastCrashReport = crashReport;
          send('sync-progress', {
            stage: 'ERROR',
            progress: 0,
            crashReport: true,
            message: crashReport
              ? `Minecraft a planté (code ${code}). Rapport : ${path.basename(crashReport)}`
              : `Minecraft s'est fermé anormalement (code ${code}). Consultez logs/latest.log.`
          });
        }
      }
    );

    gameRunning = true;
    send('game-status', 'RUNNING');
    return { success: true };
  } catch (err) {
    console.error('Erreur lors du lancement / sync:', err);
    send('sync-progress', { stage: 'ERROR', progress: 0, message: 'Erreur : ' + err.message });
    return { success: false, error: err.message };
  } finally {
    launchInProgress = false;
  }
});
