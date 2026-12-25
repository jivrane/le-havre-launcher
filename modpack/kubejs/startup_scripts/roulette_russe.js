// Roulette russe avec le Taurus (TACZ).
//
// Taurus chargé en main, Accroupi + F (touche « échanger les mains ») :
//   1er appui  : fait tourner le barillet (sans danger) ;
//   ensuite    : le joueur presse la détente sur lui-même -> « clic », ou le coup part et il meurt.
// Le risque dépend des balles chargées (1 balle = 1 chance sur 5). Le barillet avance d'une chambre à chaque « clic »
// et son état est gardé dans l'arme : on peut donc se la passer de main en main.
// Il faut refaire tourner le barillet après un coup parti, un tir normal, un rechargement ou ROULETTE_EXPIRATION.
//
// Tout se passe côté serveur (le client n'envoie que l'appui sur F).
// Les modifications de ce fichier demandent un redémarrage du serveur (script de démarrage).

// Arme -> nombre de chambres du barillet
const ROULETTE_ARMES = {
  'tacz:taurus500': 5
}
const ROULETTE_PORTEE = 10          // blocs : qui voit les messages
const ROULETTE_DELAI = 1000         // ms sans appui avant d'accepter le suivant (F maintenu = appuis répétés)
const ROULETTE_EXPIRATION = 180000  // ms sans jouer avant de devoir refaire tourner le barillet
const ROULETTE_TAG = 'LeHavreRoulette'

// Classes chargées au premier usage : ce fichier est aussi livré aux joueurs par le launcher, où il ne sert pas.
let rouletteClasses = null
function rouletteJava() {
  if (!rouletteClasses) {
    rouletteClasses = {
      IGun: Java.loadClass('com.tacz.guns.api.item.IGun'),
      Sons: Java.loadClass('com.tacz.guns.sound.SoundManager'),
      Portage: Java.loadClass('fr.lehavre.system.Portage'),
      Immobilisation: Java.loadClass('fr.lehavre.system.Immobilisation')
    }
  }
  return rouletteClasses
}

const rouletteDernierAppui = {} // uuid -> date du dernier appui

function rouletteNom(player) {
  try {
    if (typeof global.getPlayerDisplayName === 'function') {
      const nom = global.getPlayerDisplayName(player)
      if (nom && nom !== 'Inconnu') return String(nom)
    }
  } catch (e) {}
  return String(player.username)
}

// Message aux joueurs proches, même présentation que /me
function rouletteAnnonce(player, action) {
  const message = '§7[§cRoulette§7] §f' + rouletteNom(player) + ' §8» §7§o' + action
  const joueurs = player.server.playerList.players
  for (let i = 0; i < joueurs.size(); i++) {
    let p = joueurs.get(i)
    if (String(p.level.dimension) === String(player.level.dimension) && p.distanceToSqr(player) <= ROULETTE_PORTEE * ROULETTE_PORTEE) {
      p.tell(Text.of(message))
    }
  }
  console.log('[Roulette] ' + player.username + ' : ' + action)
}

// Commande lancée par le serveur à la position du joueur (le joueur n'a pas besoin d'être OP)
function rouletteCommande(player, commande) {
  player.server.runCommandSilent('execute as ' + player.uuid + ' at @s run ' + commande)
}

function rouletteJouer(player, stack, gun, gunId, chambres) {
  const maintenant = Date.now()
  const uuid = String(player.uuid)
  const precedent = rouletteDernierAppui[uuid] || 0
  rouletteDernierAppui[uuid] = maintenant
  if (maintenant - precedent < ROULETTE_DELAI) return

  const balles = gun.getCurrentAmmoCount(stack)
  if (balles <= 0) {
    player.displayClientMessage(Text.of('§7Le barillet est vide.'), true)
    return
  }

  const tag = stack.getOrCreateTag()
  const etat = tag.getCompound(ROULETTE_TAG)
  const pret = tag.contains(ROULETTE_TAG)
    && etat.getInt('balles') === balles
    && maintenant - etat.getDouble('date') < ROULETTE_EXPIRATION

  // Barillet à faire tourner : « chambre » = position tirée au sort, les balles occupent les positions 0 à balles - 1
  if (!pret) {
    etat.putInt('chambre', Math.floor(Math.random() * chambres))
    etat.putInt('balles', balles)
    etat.putDouble('date', maintenant)
    tag.put(ROULETTE_TAG, etat)
    rouletteCommande(player, 'playsound minecraft:block.iron_trapdoor.open player @a ~ ~ ~ 0.6 1.9')
    rouletteAnnonce(player, 'fait tourner le barillet du Taurus.')
    player.displayClientMessage(Text.of('§cAccroupi + F à nouveau : presser la détente sur toi (mortel)'), true)
    return
  }

  const chambre = etat.getInt('chambre')
  if (chambre >= balles) {
    etat.putInt('chambre', chambre - 1)
    etat.putDouble('date', maintenant)
    tag.put(ROULETTE_TAG, etat)
    rouletteCommande(player, 'playsound minecraft:block.lever.click player @a ~ ~ ~ 1 1.7')
    rouletteAnnonce(player, 'presse la détente contre sa tempe... §f*clic*')
    return
  }

  // Le coup part : balle consommée et arme remise à zéro AVANT la mort (l'arme part avec le corps)
  tag.remove(ROULETTE_TAG)
  gun.setCurrentAmmoCount(stack, balles - 1)
  rouletteJava().Sons.sendSoundToNearby(player, 48, gunId, gun.getGunDisplayId(stack), 'shoot_3p', 1.0, 1.0)
  // TACZ n'envoie pas ce son au tireur lui-même
  rouletteCommande(player, 'playsound minecraft:entity.firework_rocket.large_blast player @s ~ ~ ~ 1 0.6')
  rouletteCommande(player, 'particle minecraft:smoke ~ ~1.5 ~ 0.1 0.1 0.1 0.02 12')
  rouletteAnnonce(player, 'presse la détente contre sa tempe... §4§lBANG.')
  player.kill()
}

ForgeEvents.onEvent('net.minecraftforge.event.entity.living.LivingSwapItemsEvent$Hands', event => {
  const player = event.getEntity()
  if (!player || !player.isPlayer() || player.level.isClientSide()) return
  if (!player.isShiftKeyDown() || player.isSpectator() || !player.isAlive()) return

  const J = rouletteJava()
  const stack = player.getMainHandItem()
  const gun = J.IGun.getIGunOrNull(stack)
  if (!gun) return
  const gunId = gun.getGunId(stack)
  const chambres = ROULETTE_ARMES[String(gunId)]
  if (chambres === undefined) return

  event.setCanceled(true) // l'arme reste en main
  if (J.Portage.occupe(player) || J.Portage.estPorte(player) || J.Immobilisation.actif(player)) return

  try {
    rouletteJouer(player, stack, gun, gunId, chambres)
  } catch (e) {
    console.error('[Roulette] ' + e)
  }
})
