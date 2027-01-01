import React, { useEffect } from 'react';
import { Camera, Keyboard, MessageSquare, Newspaper, Pickaxe, Settings, X } from 'lucide-react';
// Version changée par scripts/publier-launcher.mjs avant chaque build : toujours celle installée
import { version } from '../../package.json';

const PAGES = [
  ['keys', 'Touches', Keyboard],
  ['news', 'Nouveautés', Newspaper],
  ['gallery', 'Captures', Camera],
  ['guide', 'Guide de survie', Pickaxe]
];

// Tout ce qui n'est pas indispensable pour jouer. `children` : profil et mémoire.
export default function MenuDrawer({ onOpenPage, onOpenSettings, onClose, children }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="drawer-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <aside className="drawer" role="dialog" aria-modal="true" aria-label="Menu">
        <button onClick={onClose} className="btn-quiet drawer-close" autoFocus><X size={20} />Fermer</button>
        {children}
        <nav className="drawer-links">
          {PAGES.map(([id, label, Icon]) => (
            <button key={id} onClick={() => onOpenPage(id)}><Icon size={19} />{label}</button>
          ))}
          <button onClick={onOpenSettings}><Settings size={19} />Réglages</button>
          <a href="https://discord.gg" target="_blank" rel="noreferrer"><MessageSquare size={19} />Discord</a>
        </nav>
        <span className="muted">Version {version}</span>
      </aside>
    </div>
  );
}
