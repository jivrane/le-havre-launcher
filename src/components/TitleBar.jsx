import React from 'react';
import { ArrowLeft, Menu, Minus, Square, X } from 'lucide-react';

export default function TitleBar({ isHome, onBack, onOpenMenu }) {
  return (
    <header className="topbar">
      {isHome ? (
        <button onClick={onOpenMenu} className="btn-quiet"><Menu size={20} />Menu</button>
      ) : (
        <button onClick={onBack} className="btn-quiet"><ArrowLeft size={20} />Retour</button>
      )}

      <div className="window-controls">
        <button onClick={() => window.electronAPI?.minimizeWindow()} title="Réduire" aria-label="Réduire">
          <Minus size={16} />
        </button>
        <button onClick={() => window.electronAPI?.maximizeWindow()} title="Agrandir" aria-label="Agrandir">
          <Square size={13} />
        </button>
        <button onClick={() => window.electronAPI?.closeWindow()} className="close" title="Quitter" aria-label="Quitter">
          <X size={17} />
        </button>
      </div>
    </header>
  );
}
