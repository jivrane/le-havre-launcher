// Adresse du serveur Le Havre utilisée par défaut par le launcher.
// C'est le seul endroit à modifier quand le serveur change d'adresse (VPS, nom de domaine...).
// Un joueur peut toujours la remplacer dans les Paramètres du launcher ; s'il laisse le
// champ vide, c'est cette adresse qui est utilisée.
export const DEFAULT_SERVER = {
  host: '127.0.0.1',
  port: 25565
};

// Renvoie l'adresse effective : celle des paramètres si elle est renseignée, sinon la valeur par défaut.
export function resolveServerAddress(settings = {}) {
  const host = (settings.serverIp || '').trim() || DEFAULT_SERVER.host;
  const port = parseInt(settings.serverPort, 10) || DEFAULT_SERVER.port;
  return { host, port };
}
