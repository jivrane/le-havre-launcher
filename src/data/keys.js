// Actions proposées dans la page Touches : [identifiant Minecraft, nom, touche par défaut].
// Sans touche par défaut, l'action vient d'un mod : voir IN_PLAYER_PACK plus bas.
export const KEY_GROUPS = [
  ['Déplacements', [
    ['key.forward', 'Avancer', 'key.keyboard.w'],
    ['key.back', 'Reculer', 'key.keyboard.s'],
    ['key.left', 'Aller à gauche', 'key.keyboard.a'],
    ['key.right', 'Aller à droite', 'key.keyboard.d'],
    ['key.jump', 'Sauter', 'key.keyboard.space'],
    ['key.sneak', "S'accroupir", 'key.keyboard.left.shift'],
    ['key.sprint', 'Courir', 'key.keyboard.left.control'],
    ['key.tacz.crawl.desc', 'Ramper']
  ]],
  ['Actions', [
    ['key.attack', 'Attaquer, casser', 'key.mouse.left'],
    ['key.use', 'Utiliser, récolter', 'key.mouse.right'],
    ['key.inventory', 'Inventaire', 'key.keyboard.e'],
    ['key.sophisticatedbackpacks.open_backpack', 'Ouvrir le sac à dos'],
    ['key.drop', "Jeter l'objet", 'key.keyboard.q'],
    ['key.swapOffhand', 'Changer de main', 'key.keyboard.f'],
    ['key.pickItem', 'Choisir le bloc visé', 'key.mouse.middle'],
    ['key.apocalysoin.using_mouse', 'Utiliser un soin'],
    ['key.apocaly_soin.using', 'Utiliser un soin (secondaire)'],
    ['key.lehavre.fanal', 'Tablette (Fanal)', 'key.keyboard.i'],
    ['key.journeymap.map_toggle_alt', 'Carte'],
    ['key.zrikons_military_armor.menu', "Menu de l'armure militaire"],
    ['key.survival_instinct.exo_suit_dash', "Élan de l'exosquelette"]
  ]],
  ['Armes', [
    ['key.tacz.shoot.desc', 'Tirer'],
    ['key.tacz.aim.desc', 'Viser'],
    ['key.tacz.reload.desc', 'Recharger'],
    ['key.tacz.fire_select.desc', 'Mode de tir'],
    ['key.tacz.melee.desc', 'Coup de crosse'],
    ['key.tacz.zoom.desc', 'Zoom de la lunette'],
    ['key.tacz.refit.desc', 'Accessoires'],
    ['key.tacz.inspect.desc', "Inspecter l'arme"],
    ['key.tacz.interact.desc', 'Interagir arme en main'],
    ['key.tacz.open_config.desc', 'Réglages des armes']
  ]],
  ['Combat rapproché', [
    ['key.lrtactical.normal_attack.desc', 'Attaque normale'],
    ['key.lrtactical.sp_attack.desc', 'Attaque spéciale'],
    ['key.lehavre.garde', 'Garde', 'key.keyboard.r'],
    ['key.lehavre.esquive', 'Esquiver', 'key.keyboard.left.alt'],
    ['key.lehavre.lourd', 'Coup lourd', 'key.mouse.right'],
    ['key.lehavre.pousser', 'Pousser', 'key.keyboard.y'],
    ['key.lehavre.injecteur', 'Injecteur de prothèse', 'key.keyboard.k'],
    ['key.lehavre.cacher_prothese', 'Cacher ses prothèses']
  ]],
  ['Voix et discussion', [
    ['key.push_to_talk', 'Appuyer pour parler'],
    ['key.whisper', 'Chuchoter'],
    ['key.mute_microphone', 'Couper le micro'],
    ['key.voice_chat', 'Menu du chat vocal'],
    ['key.disable_voice_chat', 'Désactiver le chat vocal'],
    ['key.voice_chat_group', 'Groupes vocaux'],
    ['key.voice_chat_adjust_volumes', 'Volume des joueurs'],
    ['key.voice_chat_settings', 'Réglages du chat vocal'],
    ['key.voice_chat_toggle_recording', "Enregistrer l'audio"],
    ['key.hide_icons', 'Masquer les icônes vocales'],
    ['key.chat', 'Écrire dans le chat', 'key.keyboard.t'],
    ['key.command', 'Écrire une commande', 'key.keyboard.slash'],
    ['key.playerlist', 'Liste des joueurs', 'key.keyboard.tab'],
    ['key.socialInteractions', 'Interactions sociales', 'key.keyboard.p']
  ]],
  ['Affichage', [
    ['key.togglePerspective', 'Changer de vue', 'key.keyboard.f5'],
    ['key.screenshot', "Capture d'écran", 'key.keyboard.f2'],
    ['key.fullscreen', 'Plein écran', 'key.keyboard.f11'],
    ['key.smoothCamera', 'Caméra fluide', 'key.keyboard.unknown'],
    ['key.advancements', 'Progrès', 'key.keyboard.l'],
    ['key.spectatorOutlines', 'Contours des joueurs (spectateur)', 'key.keyboard.unknown'],
    ['iris.keybind.toggleShaders', 'Activer les shaders'],
    ['iris.keybind.shaderPackSelection', 'Choisir les shaders'],
    ['iris.keybind.reload', 'Recharger les shaders']
  ]],
  ['Barre rapide', Array.from({ length: 9 }, (_, i) => [`key.hotbar.${i + 1}`, `Case ${i + 1}`, `key.keyboard.${i + 1}`])],
  ['Carte', [
    ['key.journeymap.minimap_toggle_alt', 'Afficher la mini-carte'],
    ['key.journeymap.zoom_in', 'Zoomer'],
    ['key.journeymap.zoom_out', 'Dézoomer'],
    ['key.journeymap.minimap_type', 'Changer le type de carte'],
    ['key.journeymap.minimap_preset', 'Mini-carte suivante'],
    ['key.journeymap.create_waypoint', 'Ajouter une balise'],
    ['key.journeymap.toggle_waypoints', 'Afficher les balises'],
    ['key.journeymap.fullscreen_waypoints', 'Gérer les balises'],
    ['key.journeymap.fullscreen_create_waypoint', 'Ajouter une balise au curseur'],
    ['key.journeymap.fullscreen_chat_position', 'Envoyer la position au chat'],
    ['key.journeymap.fullscreen_options', 'Réglages de la carte'],
    ['key.journeymap.fullscreen.north', 'Déplacer vers le nord'],
    ['key.journeymap.fullscreen.south', 'Déplacer vers le sud'],
    ['key.journeymap.fullscreen.east', "Déplacer vers l'est"],
    ['key.journeymap.fullscreen.west', "Déplacer vers l'ouest"],
    ['key.journeymap.fullscreen.disable_buttons', 'Masquer les boutons de la carte']
  ]],
  ['Sac à dos et rangement', [
    ['key.sophisticatedcore.sort', 'Trier'],
    ['key.sophisticatedcore.transfer_to_storage', 'Tout transférer au stockage'],
    ['key.sophisticatedcore.transfer_to_inventory', "Tout transférer à l'inventaire"],
    ['key.sophisticatedbackpacks.inventory_interaction', 'Remplir ou déposer'],
    ['key.sophisticatedbackpacks.tool_swap', "Changer d'outil selon la cible"],
    ...Array.from({ length: 5 }, (_, i) => [`key.sophisticatedbackpacks.toggle_upgrade_${i + 1}`, `Activer le module ${i + 1}`]),
    ['key.curios.open.desc', 'Accessoires portés']
  ]],
  ['Véhicules et armes lourdes', [
    ['key.superbwarfare.move_forward', 'Avancer, accélérer'],
    ['key.superbwarfare.move_backward', 'Reculer, ralentir'],
    ['key.superbwarfare.move_left', 'Tourner à gauche'],
    ['key.superbwarfare.move_right', 'Tourner à droite'],
    ['key.superbwarfare.move_space', "Frein, vol stationnaire, train d'atterrissage"],
    ['key.superbwarfare.move_shift', 'Décélérer'],
    ['key.superbwarfare.move_ctrl', 'Accélérer'],
    ['key.superbwarfare.interact', 'Interagir'],
    ['key.superbwarfare.dismount', 'Descendre'],
    ['key.superbwarfare.change_seat', 'Changer de siège (avec un chiffre)'],
    ['key.superbwarfare.free_camera', 'Caméra libre'],
    ['key.superbwarfare.fire', 'Tirer'],
    ['key.superbwarfare.hold_zoom', 'Zoom (maintenir)'],
    ['key.superbwarfare.switch_zoom', 'Zoom (basculer)'],
    ['key.superbwarfare.reload', 'Recharger'],
    ['key.superbwarfare.unload', "Décharger l'arme"],
    ['key.superbwarfare.fire_mode', 'Mode de tir'],
    ['key.superbwarfare.change_fire_mode_forward', 'Mode de tir suivant'],
    ['key.superbwarfare.change_fire_mode_backward', 'Mode de tir précédent'],
    ['key.superbwarfare.change_ammo_forward', 'Munition suivante'],
    ['key.superbwarfare.change_ammo_backward', 'Munition précédente'],
    ['key.superbwarfare.melee', 'Coup au corps à corps'],
    ['key.superbwarfare.breath', 'Retenir sa respiration'],
    ['key.superbwarfare.edit_mode', "Modifier l'arme"],
    ['key.superbwarfare.vehicle_seek', 'Verrouiller la cible'],
    ['key.superbwarfare.mark', 'Marquer'],
    ['key.superbwarfare.release_decoy', 'Larguer les leurres'],
    ['key.superbwarfare.active_thermal_imaging', 'Vision thermique'],
    ['key.superbwarfare.toggle_tactical_map', 'Carte tactique'],
    ['key.superbwarfare.loiter_config', 'Réglage du vol en orbite'],
    ['key.superbwarfare.unload_passengers', 'Débarquer les passagers'],
    ['key.superbwarfare.disconnect_towing', 'Détacher le remorquage'],
    ['key.superbwarfare.sensitivity_increase', 'Augmenter la sensibilité'],
    ['key.superbwarfare.sensitivity_reduce', 'Réduire la sensibilité'],
    ['key.superbwarfare.config', 'Réglages des véhicules'],
    ['key.superbaddon.mts_bridge_toggle', 'Commandes MTS'],
    ['key.superbaddon.mts_camera_tilt_toggle', 'Caméra MTS']
  ]],
  ['Caméras de sécurité', [
    ['key.securitycraft.cameraZoomIn', 'Zoomer'],
    ['key.securitycraft.cameraZoomOut', 'Dézoomer'],
    ['key.securitycraft.cameraActivateNightVision', 'Vision nocturne'],
    ['key.securitycraft.cameraEmitRedstone', 'Signal de redstone'],
    ['key.securitycraft.setDefaultViewingDirection', 'Angle de vue par défaut']
  ]],
  ['Personnage', [
    ['key.quickskin.open_menu', 'Menu des skins'],
    ['key.quickskin.favourites_fan', 'Skins favoris'],
    ['key.cpm.gestureMenu', 'Menu des gestes'],
    ['key.cpm.renderToggle', 'Afficher le modèle personnalisé'],
    ...Array.from({ length: 16 }, (_, i) => [`key.cpm.qa_${i + 1}`, `Geste rapide ${i + 1}`])
  ]],
  ['Autres', [
    ['key.corpse.death_history', 'Historique des morts'],
    ['Quest Log', 'Journal de quêtes'],
    ['key.ponder.ponder', "Explication d'un objet (Ponder)"],
    ['key.chaoscrafts_device_mod.window_screenshot', "Capture d'un écran d'ordinateur"],
    ['keybind.invmove.toggleMove', "Bouger avec l'inventaire ouvert"],
    ['key.freecam.toggle', 'Caméra libre (Freecam)'],
    ['key.freecam.playerControl', 'Freecam : contrôler le joueur'],
    ['key.freecam.tripodReset', 'Freecam : réinitialiser le trépied'],
    ['key.freecam.configGui', 'Freecam : réglages'],
    ['key.saveToolbarActivator', "Enregistrer la barre d'outils (créatif)", 'key.keyboard.c'],
    ['key.loadToolbarActivator', "Charger la barre d'outils (créatif)", 'key.keyboard.x'],
    ['key.entityculling.toggle', "Débogage de l'affichage des entités"],
    ['Scene1 start/pause', 'Scène 1 : lecture, pause'],
    ['Scene2 start/pause', 'Scène 2 : lecture, pause'],
    ['Scene3 start/pause', 'Scène 3 : lecture, pause'],
    ['Scene reset', 'Réinitialiser les scènes'],
    ['Open configuration screen', "Ouvrir l'écran de configuration"],
    ['Import Packs (Developers Only)', 'Importer des packs (développeurs)']
  ]]
];

// Mods du pack joueur : leurs touches s'affichent même si le jeu ne les a pas encore enregistrées.
// Les autres (JourneyMap et Freecam, réservés au staff) n'apparaissent que chez ceux qui les ont.
const IN_PLAYER_PACK = /^(iris\.|keybind\.invmove\.|key\.(tacz|lrtactical|superbwarfare|superbaddon|sophisticatedcore|sophisticatedbackpacks|corpse|quickskin|cpm|zrikons_military_armor|apocaly_?soin|survival_instinct|chaoscrafts_device_mod|securitycraft|entityculling)\.|key\.(push_to_talk|whisper|mute_microphone|hide_icons|disable_voice_chat|voice_chat\w*)$)/;

const KNOWN = new Set(KEY_GROUPS.flatMap(([, actions]) => actions.map((a) => a[0])));

// Groupes à afficher pour ces réglages. Une touche d'un mod inconnu du launcher rejoint « Autres ».
export function groupsFor(binds) {
  const unknown = Object.keys(binds)
    .filter((id) => !KNOWN.has(id))
    .map((id) => [id, id.replace(/^key(bind)?\./, '').replace(/\.desc$/, '').replace(/[._]/g, ' ')]);
  return KEY_GROUPS
    .map(([title, actions]) => [title, (title === 'Autres' ? [...actions, ...unknown] : actions).filter(([id, , fallback]) => binds[id] || fallback || IN_PLAYER_PACK.test(id))])
    .filter(([, actions]) => actions.length > 0);
}

export const UNBOUND = 'key.keyboard.unknown';

// KeyboardEvent.code → nom Minecraft. Les deux désignent la position physique de la touche, pas la
// lettre imprimée : « KeyW » et « key.keyboard.w » sont la touche Z d'un clavier AZERTY.
const CODES = {
  Space: 'space', Tab: 'tab', Enter: 'enter', Backspace: 'backspace', CapsLock: 'caps.lock',
  ShiftLeft: 'left.shift', ShiftRight: 'right.shift', ControlLeft: 'left.control', ControlRight: 'right.control',
  AltLeft: 'left.alt', AltRight: 'right.alt',
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
  Insert: 'insert', Delete: 'delete', Home: 'home', End: 'end', PageUp: 'page.up', PageDown: 'page.down',
  Minus: 'minus', Equal: 'equal', BracketLeft: 'left.bracket', BracketRight: 'right.bracket',
  Backslash: 'backslash', Semicolon: 'semicolon', Quote: 'apostrophe', Backquote: 'grave.accent',
  Comma: 'comma', Period: 'period', Slash: 'slash', IntlBackslash: 'world.2',
  NumpadAdd: 'keypad.add', NumpadSubtract: 'keypad.subtract', NumpadMultiply: 'keypad.multiply',
  NumpadDivide: 'keypad.divide', NumpadDecimal: 'keypad.decimal', NumpadEnter: 'keypad.enter'
};
for (const letter of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') CODES[`Key${letter}`] = letter.toLowerCase();
for (let i = 0; i <= 9; i++) {
  CODES[`Digit${i}`] = String(i);
  CODES[`Numpad${i}`] = `keypad.${i}`;
}
for (let i = 1; i <= 12; i++) CODES[`F${i}`] = `f${i}`;

const NAME_TO_CODE = Object.fromEntries(Object.entries(CODES).map(([code, name]) => [name, code]));

export const keyFromCode = (code) => (CODES[code] ? `key.keyboard.${CODES[code]}` : null);
export const keyFromMouse = (button) => `key.mouse.${['left', 'middle', 'right'][button] || button + 1}`;

const LABELS = {
  'mouse.left': 'Clic gauche', 'mouse.right': 'Clic droit', 'mouse.middle': 'Clic molette',
  space: 'Espace', tab: 'Tab', enter: 'Entrée', backspace: 'Retour arrière', 'caps.lock': 'Verr. maj',
  'left.shift': 'Maj gauche', 'right.shift': 'Maj droite', 'left.control': 'Ctrl gauche', 'right.control': 'Ctrl droite',
  'left.alt': 'Alt', 'right.alt': 'Alt Gr',
  up: 'Flèche haut', down: 'Flèche bas', left: 'Flèche gauche', right: 'Flèche droite',
  insert: 'Inser', delete: 'Suppr', home: 'Début', end: 'Fin', 'page.up': 'Page préc.', 'page.down': 'Page suiv.'
};
const MODIFIERS = { ALT: 'Alt + ', CONTROL: 'Ctrl + ', SHIFT: 'Maj + ' };
const KEYPAD = { add: '+', subtract: '-', multiply: '*', divide: '/', decimal: '.', enter: 'Entrée' };

// `layout` : lettres réellement imprimées sur le clavier (navigator.keyboard), si elles sont connues
// Sans valeur : touche prévue par le mod, que le jeu n'a pas encore enregistrée
export function keyLabel(value, layout) {
  if (!value) return 'Par défaut';
  const [key, modifier] = value.split(':');
  if (key === UNBOUND) return 'Aucune';
  const name = key.replace(/^key\.(keyboard\.)?/, '');
  let label = LABELS[name];
  if (!label && name.startsWith('mouse.')) label = `Souris ${name.slice(6)}`;
  if (!label && name.startsWith('keypad.')) label = `Pavé ${KEYPAD[name.slice(7)] || name.slice(7)}`;
  if (!label && /^\d$/.test(name)) label = name; // rangée du haut : « 1 » plutôt que « & » en AZERTY
  if (!label) label = (layout?.get(NAME_TO_CODE[name]) || name).toUpperCase();
  return (MODIFIERS[modifier] || '') + label;
}
