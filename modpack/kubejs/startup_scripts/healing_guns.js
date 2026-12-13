// Armes TACZ dont les balles soignent au lieu de blesser.
// TACZ déclenche EntityHurtByGunEvent$Pre côté serveur juste avant d'appliquer les dégâts :
// on l'annule (la balle ne fait aucun dégât) et on soigne la cible à la place.
// Les modifications de ce fichier demandent un redémarrage du serveur (script de démarrage).

// Arme -> PV rendus par balle qui touche (2 PV = 1 cœur)
const HEALING_GUNS = {
  'lrl:p320_doctor': 4
}

ForgeEvents.onEvent('com.tacz.guns.api.event.common.EntityHurtByGunEvent$Pre', event => {
  const heal = HEALING_GUNS[String(event.getGunId())]
  if (heal === undefined) return

  event.setCanceled(true)

  const target = event.getHurtEntity()
  if (!target || !target.isLiving() || !target.isAlive()) return

  target.heal(heal)

  // Petits cœurs au-dessus de la cible (commande exécutée par la cible : bonne position et bonne dimension)
  target.runCommandSilent('particle minecraft:heart ~ ~' + (target.getBbHeight() * 0.8).toFixed(2) + ' ~ 0.3 0.3 0.3 0 3')
})
