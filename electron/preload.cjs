const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  // Gestion de la fenêtre
  minimizeWindow: () => ipcRenderer.send('window-minimize'),
  maximizeWindow: () => ipcRenderer.send('window-maximize'),
  closeWindow: () => ipcRenderer.send('window-close'),

  // Authentification Microsoft
  loginMicrosoft: () => ipcRenderer.invoke('auth-microsoft-login'),
  logout: () => ipcRenderer.invoke('auth-logout'),
  getUserProfile: () => ipcRenderer.invoke('auth-get-user'),
  getStaffStatus: () => ipcRenderer.invoke('staff-get'),
  getSkin: () => ipcRenderer.invoke('skin-get'),

  // Paramètres & Config
  getSettings: () => ipcRenderer.invoke('settings-get'),
  saveSettings: (settings) => ipcRenderer.invoke('settings-save', settings),
  openGameDir: () => ipcRenderer.send('open-game-dir'),
  openCrashReport: () => ipcRenderer.invoke('open-crash-report'),

  // Guide du Fanal
  getGuide: () => ipcRenderer.invoke('guide-get'),

  // Touches du jeu
  getKeybinds: () => ipcRenderer.invoke('keys-get'),
  setKeybind: (id, key) => ipcRenderer.invoke('keys-set', id, key),

  // Captures d'écran
  getScreenshots: () => ipcRenderer.invoke('screenshots-list'),
  readScreenshot: (name) => ipcRenderer.invoke('screenshot-read', name),
  copyScreenshot: (name) => ipcRenderer.invoke('screenshot-copy', name),
  openScreenshotsDir: () => ipcRenderer.send('open-screenshots-dir'),

  // Mise à jour automatique du launcher
  getUpdateStatus: () => ipcRenderer.invoke('update-get-status'),
  installUpdate: () => ipcRenderer.invoke('update-install'),
  onUpdateStatus: (callback) => {
    ipcRenderer.on('update-status', (_event, status) => callback(status));
  },

  // Transmissions (news.json publié avec le manifeste)
  getNews: () => ipcRenderer.invoke('news-get'),

  // Statut du serveur
  checkServerStatus: () => ipcRenderer.invoke('server-ping'),
  getServerInfo: () => ipcRenderer.invoke('server-info'),

  // Synchronisation et Lancement
  launchGame: (options) => ipcRenderer.invoke('game-launch', options),
  
  // Événements reçus du process principal
  onSyncProgress: (callback) => {
    ipcRenderer.on('sync-progress', (_event, data) => callback(data));
  },
  onGameStatus: (callback) => {
    ipcRenderer.on('game-status', (_event, status) => callback(status));
  }
});
