import React, { useEffect, useState } from 'react';
import { Search, X } from 'lucide-react';
import { groupsFor, UNBOUND, keyFromCode, keyFromMouse, keyLabel } from '../data/keys';

// Recherche sans tenir compte des accents ni des majuscules
const plain = (text) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// `locked` : le jeu tourne ou se lance. Il réécrirait options.txt en se fermant.
export default function KeysPanel({ locked }) {
  const [binds, setBinds] = useState(null); // null = lecture en cours
  const [layout, setLayout] = useState(null);
  const [capturing, setCapturing] = useState(null); // identifiant de l'action en attente d'une touche
  const [message, setMessage] = useState('');
  const [query, setQuery] = useState('');

  // Relues au retour sur le launcher : elles ont pu être changées en jeu
  useEffect(() => {
    const load = () => (window.electronAPI?.getKeybinds() ?? Promise.resolve({}))
      .then(setBinds)
      .catch(() => { setBinds({}); setMessage('Impossible de lire les touches du jeu.'); });
    load();
    navigator.keyboard?.getLayoutMap().then(setLayout).catch(() => {});
    window.addEventListener('focus', load);
    return () => window.removeEventListener('focus', load);
  }, []);

  useEffect(() => {
    if (locked) setCapturing(null);
  }, [locked]);

  const valueOf = ([id, , fallback]) => binds[id] || fallback;
  const groups = binds ? groupsFor(binds) : [];
  const actions = groups.flatMap(([, list]) => list);

  // On cherche une action (« viser »), un groupe (« carte ») ou une touche (« V »)
  const search = plain(query.trim());
  const matches = (title, action) => !search
    || (search.length > 1 && (plain(title).includes(search) || plain(action[1]).includes(search)))
    || plain(keyLabel(valueOf(action), layout)) === search;
  const shown = groups.map(([title, list]) => [title, list.filter((a) => matches(title, a))]).filter(([, list]) => list.length > 0);

  const assign = async (id, key) => {
    setCapturing(null);
    const name = actions.find((a) => a[0] === id)[1];
    const others = key === UNBOUND ? [] : actions.filter((a) => a[0] !== id && valueOf(a) === key).map((a) => a[1]);
    try {
      const updated = window.electronAPI ? await window.electronAPI.setKeybind(id, key) : { ...binds, [id]: key };
      setBinds(updated);
      setMessage(`${name} : ${keyLabel(key, layout)}.${others.length ? ` Cette touche sert aussi à : ${others.join(', ')}.` : ''}`);
    } catch {
      setMessage('La touche n\'a pas pu être enregistrée. Vérifie que le jeu est fermé.');
    }
  };

  // Attente de la prochaine touche ou du prochain clic
  useEffect(() => {
    if (!capturing) return undefined;
    let altGrTimer;
    const stop = (e) => { e.preventDefault(); e.stopPropagation(); };
    const onKey = (e) => {
      stop(e);
      if (e.repeat) return;
      clearTimeout(altGrTimer);
      if (e.code === 'Escape') return setCapturing(null);
      const key = keyFromCode(e.code);
      if (!key) return setMessage('Cette touche n\'est pas utilisable, choisis-en une autre.');
      // Alt Gr envoie d'abord un faux Ctrl gauche : on attend de voir si Alt Gr suit
      if (e.code === 'ControlLeft') altGrTimer = setTimeout(() => assign(capturing, key), 60);
      else assign(capturing, key);
    };
    const onMouse = (e) => {
      stop(e);
      // Le clic qui suit ne doit rien déclencher d'autre dans la page
      const swallow = (ev) => stop(ev);
      const types = ['mouseup', 'click', 'auxclick', 'contextmenu'];
      types.forEach((t) => window.addEventListener(t, swallow, true));
      setTimeout(() => types.forEach((t) => window.removeEventListener(t, swallow, true)), 400);
      assign(capturing, keyFromMouse(e.button));
    };
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('mousedown', onMouse, true);
    return () => {
      clearTimeout(altGrTimer);
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('mousedown', onMouse, true);
    };
  }, [capturing, binds, layout]);

  const hasUnknownDefaults = actions.some((a) => !valueOf(a));

  return (
    <section className="guide">
      <h1>Touches</h1>
      <p className="guide-intro">
        {locked
          ? 'Ferme Minecraft pour changer tes touches ici.'
          : 'Clique sur une touche, puis appuie sur la nouvelle. Échap pour annuler.'}
      </p>
      <div className="keys-bar">
        <label className="keys-search">
          <Search size={17} />
          <input id="keys-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Chercher une action ou une touche" aria-label="Chercher une action ou une touche" />
        </label>
        <p role="status">{message}</p>
      </div>

      {binds && shown.length === 0 && <p className="guide-intro">Aucune touche ne correspond.</p>}

      {shown.map(([title, list]) => (
        <div key={title}>
          <h2>{title}</h2>
          <div className="keys">
            {list.map((action) => {
              const [id, name] = action;
              const value = valueOf(action);
              return (
                <div key={id} className="key-row">
                  <span>{name}</span>
                  <button
                    className="key"
                    data-id={id}
                    disabled={locked}
                    aria-label={`${name} : ${keyLabel(value, layout)}. Changer`}
                    aria-pressed={capturing === id}
                    onClick={() => { setMessage(''); setCapturing(id); }}
                  >
                    {capturing === id ? 'Appuie…' : keyLabel(value, layout)}
                  </button>
                  <button
                    className="icon-btn"
                    disabled={locked || value === UNBOUND}
                    title="Retirer la touche"
                    aria-label={`Retirer la touche : ${name}`}
                    onClick={() => assign(id, UNBOUND)}
                  >
                    <X size={15} />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      ))}

      {hasUnknownDefaults && (
        <p className="guide-intro">« Par défaut » : la touche prévue par le mod. Elle s'affichera ici après un premier lancement du jeu.</p>
      )}
    </section>
  );
}
