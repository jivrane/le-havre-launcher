import React, { useEffect, useState } from 'react';
// Copie embarquée du guide du Fanal (la tablette du jeu), affichée tant que le jeu n'est pas installé
import embedded from '../data/fanal_guide.json';

// Fiches sur l'appareil lui-même : présentées à part, sous le reste
const TABLET_SHEETS = ['Premiers pas', 'Messages'];

const Sheets = ({ items }) => (
  <div className="sheets">
    {items.map((sheet) => (
      <article key={sheet.titre}>
        <h3>{sheet.titre}</h3>
        <p>{sheet.texte}</p>
      </article>
    ))}
  </div>
);

export default function GuidePanel() {
  const [guide, setGuide] = useState(embedded);

  useEffect(() => {
    window.electronAPI?.getGuide().then((g) => g && setGuide(g)).catch(() => {});
  }, []);

  const tablet = guide.filter((s) => TABLET_SHEETS.includes(s.titre));

  return (
    <section className="guide">
      <h1>Guide de survie</h1>
      <Sheets items={guide.filter((s) => !tablet.includes(s))} />
      {tablet.length > 0 && (
        <>
          <h2>Ta tablette en jeu, le Fanal</h2>
          <Sheets items={tablet} />
        </>
      )}
    </section>
  );
}
