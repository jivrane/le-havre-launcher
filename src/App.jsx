import React, { useState, useEffect } from 'react';
import TitleBar from './components/TitleBar';
import HarborScene from './components/HarborScene';
import ServerStatusCard from './components/ServerStatusCard';
import SurvivorProfileCard from './components/SurvivorProfileCard';
import RamSlider from './components/RamSlider';
import LaunchDeck, { LaunchProgress } from './components/LaunchDeck';
import NewsTransmissions from './components/NewsTransmissions';
import GuidePanel from './components/GuidePanel';
import GalleryPanel from './components/GalleryPanel';
import KeysPanel from './components/KeysPanel';
import MenuDrawer from './components/MenuDrawer';
import SettingsModal from './components/SettingsModal';

export default function App() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [settings, setSettings] = useState(null);
  const [showSettings, setShowSettings] = useState(false);
  const [serverStatus, setServerStatus] = useState(null); // null = premier ping en attente
  const [isLaunching, setIsLaunching] = useState(false);
  const [syncProgress, setSyncProgress] = useState(null);
  const [gameRunning, setGameRunning] = useState(false);
  const [page, setPage] = useState('home'); // 'home' | 'keys' | 'news' | 'gallery' | 'guide'
  const [showMenu, setShowMenu] = useState(false);
  const [news, setNews] = useState(null); // null = transmissions intégrées
  const [updateStatus, setUpdateStatus] = useState({ state: 'idle' });
  const [updateError, setUpdateError] = useState(null);
  const [isStaff, setIsStaff] = useState(false);
  const [serverInfo, setServerInfo] = useState(null);
  const [skin, setSkin] = useState(null); // skin Quick Skin (data URL), null = skin officiel

  const refreshStaff = () => {
    window.electronAPI?.getStaffStatus()
      .then((s) => {
        setIsStaff(!!s?.isStaff);
        refreshServer(); // un staff peut avoir sa propre adresse
      })
      .catch(() => setIsStaff(false));
  };

  const refreshSkin = () => {
    window.electronAPI?.getSkin().then(setSkin).catch(() => setSkin(null));
  };

  // Le skin a pu changer en jeu : on le relit quand le joueur revient sur le launcher
  useEffect(() => {
    if (!user) {
      setSkin(null);
      return undefined;
    }
    refreshSkin();
    window.addEventListener('focus', refreshSkin);
    return () => window.removeEventListener('focus', refreshSkin);
  }, [user, gameRunning]);

  // Notes publiées en ligne (repli : liste intégrée)
  const refreshNews = () => {
    window.electronAPI?.getNews().then((items) => {
      if (Array.isArray(items) && items.length > 0) setNews(items);
    }).catch(() => {});
  };

  // Relues au retour sur le launcher et toutes les 5 min : GitHub peut servir l'ancien fichier
  // pendant quelques minutes après une publication
  useEffect(() => {
    refreshNews();
    window.addEventListener('focus', refreshNews);
    const timer = setInterval(refreshNews, 5 * 60 * 1000);
    return () => {
      window.removeEventListener('focus', refreshNews);
      clearInterval(timer);
    };
  }, []);

  // Nombre de joueurs tenu à jour : au retour sur le launcher et toutes les 2 min
  useEffect(() => {
    window.addEventListener('focus', refreshServer);
    const timer = setInterval(refreshServer, 2 * 60 * 1000);
    return () => {
      window.removeEventListener('focus', refreshServer);
      clearInterval(timer);
    };
  }, []);

  // Charger profil et paramètres au démarrage
  useEffect(() => {
    async function init() {
      if (window.electronAPI) {
        const storedUser = await window.electronAPI.getUserProfile();
        if (storedUser) {
          setUser(storedUser);
          refreshStaff();
        }

        const loadedSettings = await window.electronAPI.getSettings();
        if (loadedSettings) setSettings(loadedSettings);

        // Ping initial du serveur
        refreshServer(loadedSettings);

        // Mise à jour automatique du launcher
        window.electronAPI.onUpdateStatus(setUpdateStatus);
        window.electronAPI.getUpdateStatus().then((s) => s && setUpdateStatus(s)).catch(() => {});

        // Écoute de la progression de synchronisation
        window.electronAPI.onSyncProgress((data) => {
          setSyncProgress(data);
          if (data.stage === 'ERROR') {
            setIsLaunching(false);
          }
        });

        // Écoute de l'état du jeu
        window.electronAPI.onGameStatus((status) => {
          if (status === 'RUNNING') {
            setIsLaunching(false);
            setGameRunning(true);
          } else if (status === 'STOPPED') {
            setIsLaunching(false);
            setGameRunning(false);
            setSyncProgress(null);
          }
        });
      } else {
        // Mode développement navigateur (mock)
        setSettings({ ram: 6, serverIp: '127.0.0.1', serverPort: 25565 });
        setServerStatus({ online: true, ping: 24, players: { online: 8, max: 50 } });
      }
    }

    init();
  }, []);

  // L'adresse est choisie par le processus principal (server.json, ou réglage staff)
  const refreshServer = async () => {
    if (!window.electronAPI) return;
    const [res, info] = await Promise.all([
      window.electronAPI.checkServerStatus(),
      window.electronAPI.getServerInfo().catch(() => null)
    ]);
    if (res) setServerStatus(res);
    setServerInfo(info);
  };

  const handleLogin = async () => {
    setAuthLoading(true);
    if (window.electronAPI) {
      const res = await window.electronAPI.loginMicrosoft();
      if (res.success && res.profile) {
        setUser(res.profile);
        refreshStaff();
      } else if (res.error) {
        console.warn('Erreur ou annulation auth:', res.error);
      }
    } else {
      // Mock pour test web
      setUser({
        username: 'Survivant_LeHavre',
        uuid: '00000000-0000-0000-0000-000000000000',
        isOfficial: true
      });
    }
    setAuthLoading(false);
  };

  const handleLogout = async () => {
    if (window.electronAPI) {
      await window.electronAPI.logout();
    }
    setUser(null);
    setIsStaff(false);
    setServerInfo(null);
    refreshServer();
  };

  const handleStaffPackChange = (useStaffPack) => {
    const updated = { ...settings, useStaffPack };
    setSettings(updated);
    window.electronAPI?.saveSettings(updated);
  };

  const handleRamChange = (newRam) => {
    const updated = { ...settings, ram: newRam };
    setSettings(updated);
    if (window.electronAPI) {
      window.electronAPI.saveSettings(updated);
    }
  };

  const handleSaveSettings = async (newSettings) => {
    if (window.electronAPI) {
      await window.electronAPI.saveSettings(newSettings);
      // Relire ce qui a vraiment été enregistré (champs staff ignorés pour un joueur)
      setSettings(await window.electronAPI.getSettings());
    } else {
      setSettings(newSettings);
    }
    refreshServer();
  };

  const handleInstallUpdate = async () => {
    setUpdateError(null);
    const res = await window.electronAPI?.installUpdate();
    if (res && !res.success) setUpdateError(res.error);
  };

  const handleOpenFolder = () => {
    if (window.electronAPI) {
      window.electronAPI.openGameDir();
    }
  };

  const handleLaunch = async () => {
    if (!user || isLaunching || gameRunning) return;
    setIsLaunching(true);
    setSyncProgress({ stage: 'INIT', progress: 5, message: 'Préparation du lancement...' });

    if (window.electronAPI) {
      await window.electronAPI.launchGame({ ram: settings?.ram || 6 });
    } else {
      // Simulation browser
      setTimeout(() => setSyncProgress({ stage: 'SYNC', progress: 50, message: 'Synchronisation TACZ...' }), 1000);
      setTimeout(() => {
        setIsLaunching(false);
        setGameRunning(true);
      }, 2500);
    }
  };

  return (
    <div className="app">
      {page === 'home' && <HarborScene paused={gameRunning} />}

      <TitleBar
        isHome={page === 'home'}
        onBack={() => setPage('home')}
        onOpenMenu={() => setShowMenu(true)}
      />

      {/* Bandeau de mise à jour du launcher */}
      {(updateStatus.state === 'downloading' || updateStatus.state === 'ready') && (
        <div className="update">
          {updateStatus.state === 'downloading' ? (
            <span>Téléchargement de la mise à jour {updateStatus.version} du launcher… {updateStatus.percent ?? 0} %</span>
          ) : (
            <span>
              {updateError || `La mise à jour ${updateStatus.version} est prête. Elle s'installera à la fermeture du launcher.`}
            </span>
          )}
          {updateStatus.state === 'ready' && (
            <button
              onClick={handleInstallUpdate}
              disabled={gameRunning || isLaunching}
              title={gameRunning ? 'Fermez Minecraft avant de redémarrer' : ''}
            >
              Redémarrer maintenant
            </button>
          )}
        </div>
      )}

      <main className="stage">
        {page === 'home' && (
          <div className="hero">
            <h1>Le Havre</h1>
            <ServerStatusCard serverStatus={serverStatus} serverInfo={isStaff ? serverInfo : null} />
            <LaunchDeck
              user={user}
              onLogin={handleLogin}
              authLoading={authLoading}
              onLaunch={handleLaunch}
              isLaunching={isLaunching}
              gameRunning={gameRunning}
            />
          </div>
        )}
        {page === 'keys' && <KeysPanel locked={isLaunching || gameRunning} />}
        {page === 'news' && <NewsTransmissions news={news} />}
        {page === 'gallery' && <GalleryPanel />}
        {page === 'guide' && <GuidePanel />}
      </main>

      <LaunchProgress
        isLaunching={isLaunching}
        syncProgress={syncProgress}
        onOpenCrashReport={() => window.electronAPI?.openCrashReport()}
      />

      {showMenu && (
        <MenuDrawer
          onOpenPage={(id) => { setPage(id); setShowMenu(false); }}
          onOpenSettings={() => { setShowSettings(true); setShowMenu(false); }}
          onClose={() => setShowMenu(false)}
        >
          <SurvivorProfileCard
            user={user}
            skin={skin}
            onLogout={handleLogout}
            isStaff={isStaff}
            useStaffPack={settings?.useStaffPack !== false}
            onStaffPackChange={handleStaffPackChange}
            disabled={isLaunching || gameRunning}
          />
          <RamSlider ram={settings?.ram || 6} onChange={handleRamChange} />
        </MenuDrawer>
      )}

      {showSettings && (
        <SettingsModal
          settings={settings}
          isStaff={isStaff}
          onSave={handleSaveSettings}
          onClose={() => setShowSettings(false)}
          onOpenFolder={handleOpenFolder}
        />
      )}
    </div>
  );
}
