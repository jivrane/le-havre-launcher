// Fait confiance aux certificats racines installés dans Windows, en plus de ceux embarqués par Node.
//
// Certains joueurs passent par un logiciel qui intercepte le HTTPS (NextDNS, antivirus, proxy
// d'entreprise...). Ce logiciel installe sa propre autorité racine dans le magasin Windows, que
// Chrome reconnaît mais pas Node.js : MCLC, msmc et fetch échouaient alors avec
// « unable to get local issuer certificate ». On ajoute donc les racines Windows à chaque
// connexion TLS (mode '+' de win-ca, qui patche tls.createSecureContext) au lieu de couper
// la vérification des certificats.
import { createRequire } from 'module';

const require = createRequire(import.meta.url);

if (process.platform === 'win32') {
  try {
    const winCa = require('win-ca/api');
    let count = 0;
    winCa({
      store: ['root', 'ca'],
      inject: '+',
      ondata: () => { count++; },
    });
    console.log(`[TLS] ${count} certificats racines Windows ajoutés`);
  } catch (err) {
    console.warn('[TLS] Impossible de lire le magasin de certificats Windows :', err);
  }
}
