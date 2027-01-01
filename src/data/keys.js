// Actions proposées dans la page Touches : [identifiant Minecraft, nom, touche par défaut].
// Sans touche par défaut, l'action vient d'un mod : elle n'apparaît que si le jeu l'a déjà enregistrée.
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
    ['key.lehavre.fanal', 'Tablette (Fanal)'],
    ['key.journeymap.map_toggle_alt', 'Carte']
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
    ['key.tacz.interact.desc', 'Interagir arme en main']
  ]],
  ['Combat rapproché', [
    ['key.lehavre.garde', 'Garde'],
    ['key.lehavre.esquive', 'Esquiver'],
    ['key.lehavre.lourd', 'Coup lourd'],
    ['key.lehavre.pousser', 'Pousser'],
    ['key.lehavre.injecteur', 'Injecteur de prothèse'],
    ['key.lehavre.cacher_prothese', 'Cacher ses prothèses']
  ]],
  ['Voix et discussion', [
    ['key.push_to_talk', 'Appuyer pour parler'],
    ['key.whisper', 'Chuchoter'],
    ['key.mute_microphone', 'Couper le micro'],
    ['key.voice_chat', 'Menu du chat vocal'],
    ['key.chat', 'Écrire dans le chat', 'key.keyboard.t'],
    ['key.command', 'Écrire une commande', 'key.keyboard.slash'],
    ['key.playerlist', 'Liste des joueurs', 'key.keyboard.tab']
  ]],
  ['Affichage', [
    ['key.togglePerspective', 'Changer de vue', 'key.keyboard.f5'],
    ['key.screenshot', "Capture d'écran", 'key.keyboard.f2'],
    ['key.fullscreen', 'Plein écran', 'key.keyboard.f11']
  ]],
  ['Barre rapide', Array.from({ length: 9 }, (_, i) => [`key.hotbar.${i + 1}`, `Case ${i + 1}`, `key.keyboard.${i + 1}`])]
];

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
export function keyLabel(value, layout) {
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
