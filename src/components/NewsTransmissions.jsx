import React from 'react';
import { Newspaper, BellRing } from 'lucide-react';
// Copie embarquée au build, affichée si le news.json en ligne est injoignable
import embedded from '../../news.json';

// Couleur du badge selon son libellé (news.json ne transporte que le texte)
const BADGE_COLORS = {
  'NOUVEAUTÉ': 'bg-emerald-950 text-emerald-400 border-emerald-800',
  'ÉQUILIBRAGE': 'bg-amber-950 text-amber-400 border-amber-800',
  URGENT: 'bg-red-950 text-red-400 border-red-800',
  DIRECTIVE: 'bg-amber-950 text-amber-400 border-amber-800',
  'SYSTÈME': 'bg-emerald-950 text-emerald-400 border-emerald-800'
};
const DEFAULT_BADGE_COLOR = 'bg-sky-950 text-sky-400 border-sky-800';

export default function NewsTransmissions({ news: remoteNews }) {
  const news = (remoteNews && remoteNews.length > 0 ? remoteNews : embedded.news).map((item, i) => ({
    id: i + 1,
    ...item,
    badgeColor: item.badgeColor || BADGE_COLORS[(item.badge || '').toUpperCase()] || DEFAULT_BADGE_COLOR
  }));

  return (
    <div className="panel-metal rounded-lg p-4 flex flex-col h-full">
      <div className="flex items-center justify-between mb-3 pb-2 border-b border-gray-800/80">
        <span className="font-stencil text-xs text-gray-300 tracking-wider flex items-center space-x-1.5">
          <Newspaper className="w-3.5 h-3.5 text-amber-500" />
          <span>JOURNAL DU REFUGE // MISES À JOUR</span>
        </span>
        <span className="text-[10px] font-mono-tech text-gray-500 flex items-center">
          <BellRing className="w-3 h-3 text-amber-400 mr-1" />
          {news.length} NOTES
        </span>
      </div>

      <div className="space-y-3 overflow-y-auto pr-1 flex-1 min-h-0">
        {news.map((item) => (
          <div 
            key={item.id} 
            className="p-3 bg-black/40 hover:bg-black/60 border border-gray-800/70 hover:border-amber-500/30 rounded transition-all"
          >
            <div className="flex items-center justify-between mb-1">
              <span className={`text-[9px] font-mono-tech px-1.5 py-0.2 rounded border ${item.badgeColor}`}>
                {item.badge}
              </span>
              <span className="text-[10px] font-mono-tech text-gray-500">{item.date}</span>
            </div>
            <h4 className="font-stencil font-bold text-xs text-gray-200 mt-1 mb-1">
              {item.title}
            </h4>
            <p className="text-[11px] text-gray-400 font-sans leading-relaxed">
              {item.content}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
