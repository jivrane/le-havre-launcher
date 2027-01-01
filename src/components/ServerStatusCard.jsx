import React from 'react';

// serverStatus null = premier ping pas encore revenu
export default function ServerStatusCard({ serverStatus, serverInfo }) {
  const isOnline = serverStatus?.online;
  const state = !serverStatus ? 'pending' : isOnline ? 'online' : 'offline';
  const count = serverStatus?.players?.online ?? 0;
  const label = {
    pending: 'Recherche du serveur…',
    online: `En ligne, ${count} joueur${count > 1 ? 's' : ''}`,
    offline: 'Serveur hors ligne'
  }[state];

  return (
    <div className="server">
      <span className={`dot dot-${state}`} />
      {label}
      {/* serverInfo n'est fourni que pour le staff : l'adresse ne s'affiche jamais chez un joueur */}
      {serverInfo?.custom && (
        <span className="server-address">
          Adresse staff : {serverInfo.ip}{serverInfo.port !== 25565 ? `:${serverInfo.port}` : ''}
        </span>
      )}
    </div>
  );
}
