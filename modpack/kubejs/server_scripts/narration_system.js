// ========================================================
// SYSTÈME DE NARRATION (Staff / Maître du jeu)
//   /narration global <texte>              -> tout le serveur
//   /narration zone <distance> <texte>     -> joueurs dans un rayon autour du narrateur
//   /narration joueur <joueur> <texte>     -> un seul joueur (narration personnelle)
// Alias : /nar
// Les codes couleur & sont acceptés dans le texte (ex : &cDanger).
// Serveur EternalZ (Forge 1.20.1 - KubeJS)
// ========================================================

const NARRATION_MAX_DISTANCE = 10000; // Rayon maximal autorisé pour /narration zone

const NARRATION_STYLE = {
    global: { label: '§6Narration',            sound: 'minecraft:block.bell.use',            volume: 0.6, pitch: 0.8 },
    zone:   { label: '§eNarration',            sound: 'minecraft:block.note_block.chime',    volume: 0.7, pitch: 0.9 },
    joueur: { label: '§dNarration personnelle', sound: 'minecraft:block.amethyst_block.chime', volume: 0.8, pitch: 1.0 }
};

/**
 * Récupère le texte libre placé après les `skip` premiers mots de la commande.
 * (Même méthode robuste que /me : lecture directe de l'entrée, puis argument Brigadier.)
 */
function narrationGetText(c, Arguments, skip) {
    let text = '';
    try {
        if (c.input) {
            let parts = String(c.input).trim().split(/\s+/);
            if (parts.length > skip) text = parts.slice(skip).join(' ');
        }
    } catch (e) {}
    if (!text) {
        try { text = String(Arguments.GREEDY_STRING.getResult(c, 'texte')); } catch (e) {}
    }
    text = (text || '').trim();
    // Codes couleur & -> §
    return text.replace(/&([0-9a-fk-or])/gi, '§$1');
}

function narrationFormat(type, text) {
    let style = NARRATION_STYLE[type];
    return `§8[${style.label}§8] §f§o${text}`;
}

function narrationNotify(p, type) {
    let style = NARRATION_STYLE[type];
    try { p.playSound(style.sound, style.volume, style.pitch); } catch (e) {}
}

function narrationIsStaffWatching(p) {
    try {
        return p.hasPermission(2) &&
            (p.persistentData.getBoolean('staff_mode') || p.persistentData.getBoolean('vanished'));
    } catch (e) {
        return false;
    }
}

function narrationLog(tag, message) {
    try { console.log(`[Narration ${tag}] ${message.replace(/§[0-9a-fk-or]/gi, '')}`); } catch (e) {}
}

function narrationSenderName(source) {
    try {
        if (source.player) return source.player.username;
    } catch (e) {}
    return source.textName || 'Console';
}

// ---------- GLOBAL ----------
function narrateGlobal(c, Arguments) {
    let text = narrationGetText(c, Arguments, 2);
    if (!text) {
        c.source.sendFailure(Text.of('§cUtilisation : /narration global <texte>'));
        return 0;
    }
    let msg = narrationFormat('global', text);
    let players = c.source.server.playerList.players;
    for (let i = 0; i < players.size(); i++) {
        let p = players.get(i);
        p.tell(Text.of(msg));
        narrationNotify(p, 'global');
    }
    narrationLog(`global par ${narrationSenderName(c.source)}`, msg);
    return 1;
}

// ---------- ZONE ----------
function narrateZone(c, Arguments) {
    let distance = 0;
    try { distance = Arguments.INTEGER.getResult(c, 'distance'); } catch (e) {}
    if (!distance || distance < 1 || distance > NARRATION_MAX_DISTANCE) {
        c.source.sendFailure(Text.of(`§cLa distance doit être comprise entre 1 et ${NARRATION_MAX_DISTANCE} blocs.`));
        return 0;
    }
    let text = narrationGetText(c, Arguments, 3);
    if (!text) {
        c.source.sendFailure(Text.of('§cUtilisation : /narration zone <distance> <texte>'));
        return 0;
    }

    let msg = narrationFormat('zone', text);
    let source = c.source;
    let sender = source.player;

    // Centre de la zone : le narrateur (ou la position de la commande si console / bloc de commande)
    let cx, cy, cz;
    try {
        let pos = source.position;
        cx = pos.x(); cy = pos.y(); cz = pos.z();
    } catch (e) {
        if (!sender) {
            source.sendFailure(Text.of('§cImpossible de déterminer le centre de la zone.'));
            return 0;
        }
        cx = sender.x; cy = sender.y; cz = sender.z;
    }
    let dim = null;
    try { dim = String(source.level.dimension); } catch (e) {}

    let distSq = distance * distance;
    let count = 0;
    let senderReached = false;
    let players = source.server.playerList.players;

    for (let i = 0; i < players.size(); i++) {
        let p = players.get(i);
        let isSender = sender && p.uuid.equals(sender.uuid);
        let sameDim = !dim || String(p.level.dimension) === dim;
        let inRange = false;
        if (sameDim) {
            let dx = p.x - cx, dy = p.y - cy, dz = p.z - cz;
            inRange = (dx * dx + dy * dy + dz * dz) <= distSq;
        }

        if (inRange) {
            p.tell(Text.of(msg));
            narrationNotify(p, 'zone');
            if (isSender) senderReached = true; else count++;
        } else if (!isSender && narrationIsStaffWatching(p)) {
            p.tell(Text.of(`§8[§bStaff§8] §7(${distance}m) ${msg}`));
        }
    }

    if (sender && !senderReached) sender.tell(Text.of(msg));
    source.sendSuccess(Text.of(`§8» §7Narration envoyée à §e${count} §7joueur(s) dans un rayon de §e${distance} §7blocs.`), false);
    narrationLog(`zone ${distance}m par ${narrationSenderName(source)}`, msg);
    return 1;
}

// ---------- JOUEUR ----------
function narrateJoueur(c, Arguments) {
    let target = null;
    try { target = Arguments.PLAYER.getResult(c, 'joueur'); } catch (e) {}
    if (!target) {
        c.source.sendFailure(Text.of('§cJoueur introuvable.'));
        return 0;
    }
    let text = narrationGetText(c, Arguments, 3);
    if (!text) {
        c.source.sendFailure(Text.of('§cUtilisation : /narration joueur <joueur> <texte>'));
        return 0;
    }

    let msg = narrationFormat('joueur', text);
    target.tell(Text.of(msg));
    narrationNotify(target, 'joueur');

    let sender = c.source.player;
    let targetName = target.username;
    // Copie au narrateur (sauf s'il s'est ciblé lui-même)
    if (!sender || !sender.uuid.equals(target.uuid)) {
        c.source.sendSuccess(Text.of(`§8[§7→ §d${targetName}§8] §f§o${text}`), false);
    }
    // Copie aux autres staffs en mode staff / vanish
    let players = c.source.server.playerList.players;
    for (let i = 0; i < players.size(); i++) {
        let p = players.get(i);
        if (p.uuid.equals(target.uuid)) continue;
        if (sender && p.uuid.equals(sender.uuid)) continue;
        if (narrationIsStaffWatching(p)) {
            p.tell(Text.of(`§8[§bStaff§8] §7(→ ${targetName}) ${msg}`));
        }
    }
    narrationLog(`-> ${targetName} par ${narrationSenderName(c.source)}`, msg);
    return 1;
}

ServerEvents.commandRegistry(event => {
    const { commands: Commands, arguments: Arguments } = event;

    function usage(c) {
        c.source.sendFailure(Text.of(
            '§6Narration :\n' +
            '§e/narration global <texte> §7- tout le serveur\n' +
            '§e/narration zone <distance> <texte> §7- rayon autour de toi\n' +
            '§e/narration joueur <joueur> <texte> §7- un seul joueur\n' +
            '§8(Codes couleur & acceptés)'
        ));
        return 0;
    }

    function build(name) {
        return Commands.literal(name)
            .requires(s => s.hasPermission(2))
            .executes(c => usage(c))
            .then(Commands.literal('global')
                .executes(c => usage(c))
                .then(Commands.argument('texte', Arguments.GREEDY_STRING.create(event))
                    .executes(c => narrateGlobal(c, Arguments))))
            .then(Commands.literal('zone')
                .executes(c => usage(c))
                .then(Commands.argument('distance', Arguments.INTEGER.create(event))
                    .executes(c => usage(c))
                    .then(Commands.argument('texte', Arguments.GREEDY_STRING.create(event))
                        .executes(c => narrateZone(c, Arguments)))))
            .then(Commands.literal('joueur')
                .executes(c => usage(c))
                .then(Commands.argument('joueur', Arguments.PLAYER.create(event))
                    .executes(c => usage(c))
                    .then(Commands.argument('texte', Arguments.GREEDY_STRING.create(event))
                        .executes(c => narrateJoueur(c, Arguments)))));
    }

    event.register(build('narration'));
    event.register(build('nar'));

    console.log('[KubeJS] Système de narration (global / zone / joueur) initialisé !');
});
