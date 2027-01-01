import React from 'react';

const KEYS = [
  ['R', 'Recharger', "Recharge l'arme active avec un chargeur plein compatible dans l'inventaire."],
  ['Z', 'Viser', 'Active la visée de précision ou la lunette tactique (peut être modifié dans les options).'],
  ['B', 'Mode de tir', 'Bascule entre coup par coup, rafale et automatique.'],
  ['V', 'Accessoires', "Ouvre l'interface de personnalisation (silencieux, poignées, lasers)."]
];

export default function GuidePanel() {
  return (
    <section className="guide">
      <h1>Guide des armes</h1>
      <p className="guide-intro">Les touches à connaître avant de sortir du refuge.</p>
      <dl>
        {KEYS.map(([key, title, text]) => (
          <div key={key}>
            <kbd>{key}</kbd>
            <dt>{title}</dt>
            <dd>{text}</dd>
          </div>
        ))}
      </dl>
      <p className="guide-note">
        <strong>Les munitions sont rares et précieuses.</strong> Range toujours tes armes dans tes coffres sécurisés avant de te déconnecter.
      </p>
    </section>
  );
}
