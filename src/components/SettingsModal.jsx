import React, { useEffect, useState } from 'react';
import { X, Folder } from 'lucide-react';

export default function SettingsModal({ settings, isStaff = false, onSave, onClose, onOpenFolder }) {
  const [formData, setFormData] = useState(settings || {});
  const set = (key, value) => setFormData({ ...formData, [key]: value });

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(formData);
    onClose();
  };

  return (
    <div className="modal-backdrop">
      <form onSubmit={handleSubmit} className="modal" role="dialog" aria-modal="true" aria-labelledby="settings-title">
        <div className="modal-head">
          <h2 id="settings-title">Réglages</h2>
          <button type="button" onClick={onClose} className="icon-btn" title="Fermer" aria-label="Fermer">
            <X size={20} />
          </button>
        </div>

        <div className="modal-body">
          <div className="field">
            <label htmlFor="game-dir">Dossier d'installation du jeu</label>
            <div className="field-row">
              <input id="game-dir" type="text" value={formData.gameDir || ''} onChange={(e) => set('gameDir', e.target.value)} />
              <button type="button" onClick={onOpenFolder} className="btn-secondary">
                <Folder size={16} />
                Ouvrir
              </button>
            </div>
          </div>

          <div className="field">
            <label htmlFor="jvm-args">Arguments Java (avancé)</label>
            <input id="jvm-args" type="text" value={formData.jvmArgs || ''} onChange={(e) => set('jvmArgs', e.target.value)} />
          </div>

          {/* Réglages réservés au staff : source du manifeste et adresse du serveur */}
          {isStaff && (
            <fieldset>
              <legend>Staff uniquement</legend>
              <div className="field">
                <label htmlFor="manifest-url">Adresse du manifeste</label>
                <input
                  id="manifest-url"
                  type="text"
                  value={formData.gitManifestUrl || ''}
                  onChange={(e) => set('gitManifestUrl', e.target.value)}
                  placeholder="https://raw.githubusercontent.com/.../manifest.json"
                />
              </div>
              <div className="field-row">
                <div className="field field-grow">
                  <label htmlFor="server-ip">Adresse du serveur</label>
                  <input
                    id="server-ip"
                    type="text"
                    value={formData.serverIp || ''}
                    placeholder="Vide = adresse officielle"
                    onChange={(e) => set('serverIp', e.target.value)}
                  />
                </div>
                <div className="field field-port">
                  <label htmlFor="server-port">Port</label>
                  <input
                    id="server-port"
                    type="number"
                    value={formData.serverPort || 25565}
                    onChange={(e) => set('serverPort', parseInt(e.target.value) || 25565)}
                  />
                </div>
              </div>
              <p className="muted">
                Ne change que sur ton PC. L'adresse officielle des joueurs se règle dans server.json sur GitHub.
              </p>
            </fieldset>
          )}
        </div>

        <div className="modal-foot">
          <button type="button" onClick={onClose} className="btn-secondary">Annuler</button>
          <button type="submit" className="btn-primary">Enregistrer</button>
        </div>
      </form>
    </div>
  );
}
