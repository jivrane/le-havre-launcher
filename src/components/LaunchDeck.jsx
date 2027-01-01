import React from 'react';
import { Play, LogIn, Check, AlertTriangle } from 'lucide-react';

// Bandeau de progression ou d'erreur, affiché au-dessus de la barre de lancement
export function LaunchProgress({ isLaunching, syncProgress, onOpenCrashReport }) {
  const isError = syncProgress?.stage === 'ERROR';
  if (!syncProgress || (!isLaunching && !isError)) return null;

  return (
    <div className={`progress ${isError ? 'progress-error' : ''}`} role="status">
      <div className="progress-text">
        {isError && <AlertTriangle size={18} />}
        <span>{syncProgress.message || 'Préparation…'}</span>
        {isError
          ? syncProgress.crashReport && <button onClick={onOpenCrashReport}>Ouvrir le rapport de crash</button>
          : <b>{syncProgress.progress} %</b>}
      </div>
      {!isError && (
        <div className="progress-track">
          <div style={{ transform: `scaleX(${(syncProgress.progress || 0) / 100})` }} />
        </div>
      )}
    </div>
  );
}

export default function LaunchDeck({ user, onLogin, authLoading, onLaunch, isLaunching, gameRunning }) {
  if (!user) {
    return (
      <button onClick={onLogin} disabled={authLoading} className="play play-login">
        <LogIn size={24} />
        {authLoading ? 'Connexion…' : 'Se connecter'}
      </button>
    );
  }
  if (gameRunning) return <button disabled className="play play-running"><Check size={28} />En jeu</button>;
  if (isLaunching) return <button disabled className="play play-busy">Lancement…</button>;
  return <button onClick={onLaunch} className="play"><Play size={28} fill="currentColor" />Jouer</button>;
}
