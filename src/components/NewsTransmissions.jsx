import React from 'react';
// Copie embarquée au build, affichée si le news.json en ligne est injoignable
import embedded from '../../news.json';

// Couleur du badge selon son libellé (news.json ne transporte que le texte)
const BADGE_COLORS = {
  'NOUVEAUTÉ': 'green',
  'SYSTÈME': 'green',
  'ÉQUILIBRAGE': 'amber',
  DIRECTIVE: 'amber',
  URGENT: 'red'
};

const sentenceCase = (text) => text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();

export default function NewsTransmissions({ news: remoteNews }) {
  const news = remoteNews && remoteNews.length > 0 ? remoteNews : embedded.news;

  return (
    <section className="guide">
      <h1>Nouveautés</h1>
      <div className="news">
        {news.map((item, i) => (
          <article key={i}>
            <div className="news-meta">
              <span className={`badge badge-${BADGE_COLORS[(item.badge || '').toUpperCase()] || 'blue'}`}>
                {sentenceCase(item.badge || 'Info')}
              </span>
              <span className="muted">{(item.date || '').toLowerCase()}</span>
            </div>
            <h3>{item.title}</h3>
            <p>{item.content}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
