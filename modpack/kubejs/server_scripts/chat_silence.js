// ========================================================
// SILENCE DU CHAT : pas d'annonces de succès, pas de messages de mort
// Réappliqué à chaque démarrage du serveur, au cas où quelqu'un
// les aurait réactivés à la main.
// Serveur EternalZ (Forge 1.20.1 - KubeJS)
// ========================================================

const CHAT_SILENCE_GAMERULES = {
    announceAdvancements: false, // "X a obtenu le succès [...]"
    showDeathMessages: false     // "X a été tué par un zombie"
};

function applyChatSilence(server) {
    if (!server) return;
    for (let rule in CHAT_SILENCE_GAMERULES) {
        try {
            server.runCommandSilent(`gamerule ${rule} ${CHAT_SILENCE_GAMERULES[rule]}`);
        } catch (e) {
            console.log(`[ChatSilence] Erreur gamerule ${rule} : ${e}`);
        }
    }
    console.log('[KubeJS] Annonces de succès et messages de mort désactivés.');
}

// Démarrage du serveur (les gamerules sont sauvegardées dans le monde)
ServerEvents.loaded(event => applyChatSilence(event.server));
