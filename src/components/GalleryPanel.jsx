import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Copy, FolderOpen, X } from 'lucide-react';

const formatDate = (time) =>
  new Date(time).toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });

function Viewer({ shots, index, onIndex, onClose }) {
  const shot = shots[index];
  const [full, setFull] = useState(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    let cancelled = false;
    setFull(null);
    setMessage('');
    window.electronAPI.readScreenshot(shot.name)
      .then((data) => !cancelled && setFull(data))
      .catch(() => !cancelled && setMessage('Image introuvable'));
    return () => { cancelled = true; };
  }, [shot.name]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft' && index > 0) onIndex(index - 1);
      if (e.key === 'ArrowRight' && index < shots.length - 1) onIndex(index + 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, shots.length, onIndex, onClose]);

  const copy = async () => {
    const ok = await window.electronAPI.copyScreenshot(shot.name).catch(() => false);
    setMessage(ok ? 'Image copiée' : 'Copie impossible');
  };

  return (
    <div className="viewer" role="dialog" aria-modal="true" aria-label={`Capture du ${formatDate(shot.time)}`}>
      <div className="viewer-bar">
        <strong>{formatDate(shot.time)}</strong>
        <span className="muted" role="status">{message}</span>
        <button onClick={copy} className="btn-secondary"><Copy size={16} />Copier l'image</button>
        <button onClick={onClose} className="icon-btn" title="Fermer" aria-label="Fermer"><X size={20} /></button>
      </div>
      <div className="viewer-image">
        <button onClick={() => onIndex(index - 1)} disabled={index === 0} aria-label="Capture précédente"><ChevronLeft size={32} /></button>
        <img src={full || shot.thumb} alt="" />
        <button onClick={() => onIndex(index + 1)} disabled={index === shots.length - 1} aria-label="Capture suivante"><ChevronRight size={32} /></button>
      </div>
    </div>
  );
}

export default function GalleryPanel() {
  const [shots, setShots] = useState(null); // null = lecture en cours
  const [selected, setSelected] = useState(null); // nom du fichier ouvert

  // Relues au retour sur le launcher : de nouvelles captures ont pu être prises en jeu
  useEffect(() => {
    const load = () => (window.electronAPI?.getScreenshots() ?? Promise.resolve([]))
      .then(setShots)
      .catch(() => setShots([]));
    load();
    window.addEventListener('focus', load);
    return () => window.removeEventListener('focus', load);
  }, []);

  const index = shots ? shots.findIndex((s) => s.name === selected) : -1;

  return (
    <section className="guide">
      <div className="gallery-head">
        <h1>Captures</h1>
        <button onClick={() => window.electronAPI?.openScreenshotsDir()} className="btn-secondary">
          <FolderOpen size={16} />
          Ouvrir le dossier
        </button>
      </div>

      {shots === null && <p className="guide-intro">Lecture des captures…</p>}
      {shots?.length === 0 && (
        <p className="guide-intro">Aucune capture pour l'instant. En jeu, appuie sur F2 : tes images arriveront ici.</p>
      )}
      {shots?.length > 0 && (
        <div className="gallery">
          {shots.map((shot) => (
            <button key={shot.name} onClick={() => setSelected(shot.name)}>
              <img src={shot.thumb} alt="" />
              <span>{formatDate(shot.time)}</span>
            </button>
          ))}
        </div>
      )}

      {index >= 0 && (
        <Viewer
          shots={shots}
          index={index}
          onIndex={(i) => setSelected(shots[i].name)}
          onClose={() => setSelected(null)}
        />
      )}
    </section>
  );
}
