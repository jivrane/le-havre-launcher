import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { KEY_GROUPS, UNBOUND, keyFromCode, keyFromMouse, keyLabel } from '../data/keys';

const ACTIONS = KEY_GROUPS.flatMap(([, actions]) => actions);

// `locked` : le jeu tourne ou se lance. Il réécrirait options.txt en se fermant.
export default function KeysPanel({ locked }) {
  const [binds, setBinds] = useState(null); // null = lecture en cours
  const [layout, setLayout] = useState(null);
  const [capturing, setCapturing] = useState(null); // identifiant de l'action en attente d'une touche
  const [message, setMessage] = useState('');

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
  const visible = (action) => Boolean(valueOf(action));

  const assign = async (id, key) => {
    setCapturing(null);
    const name = ACTIONS.find((a) => a[0] === id)[1];
    const others = key === UNBOUND ? [] : ACTIONS.filter((a) => a[0] !== id && visible(a) && valueOf(a) === key).map((a) => a[1]);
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

  const hasModKeys = binds && ACTIONS.some((a) => !a[2] && binds[a[0]]);

  return (
    <section className="guide">
      <h1>Touches</h1>
      <p className="guide-intro">
        {locked
          ? 'Ferme Minecraft pour changer tes touches ici.'
          : 'Clique sur une touche, puis appuie sur la nouvelle. Échap pour annuler.'}
      </p>
      <p className="keys-message" role="status">{message}</p>

      {binds && KEY_GROUPS.filter(([, actions]) => actions.some(visible)).map(([title, actions]) => (
        <div key={title}>
          <h2>{title}</h2>
          <div className="keys">
            {actions.filter(visible).map((action) => {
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

      {binds && !hasModKeys && (
        <p className="guide-intro">Lance le jeu une première fois pour régler aussi les armes, la tablette et le chat vocal.</p>
      )}
    </section>
  );
}
