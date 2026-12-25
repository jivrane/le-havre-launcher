// ========================================================
// MÉTIERS & GRADES : bonus sur les /roll en rapport avec le métier
//   /metier                                  -> mes métiers, grades et bonus
//   /metier grades                           -> liste des métiers, grades et bonus
//   /metier info <joueur>                    (OP)
//   /metier list                             (OP) joueurs connectés ayant un métier
//   /metier set <joueur> <metier> <grade>    (OP) grade 0 à 5, 0 = retire le métier
//
// - Médecin : c'est le palier médical du mod (/soin tier). /metier set medecin le modifie, crafts compris.
// - Artisan : grade propre, ou palier d'armurier (/armurier tier) s'il est plus élevé.
// - Les autres grades sont stockés avec les données du mod « lehavre » : ils survivent à la mort.
// Utilisé par rp_system.js via global.getMetierRollBonus.
// Les réglages ci-dessous se rechargent avec /reload.
// ========================================================

// Bonus ajouté au dé (1-100) selon le grade 0 à 5
const METIER_BONUS = [0, 4, 8, 12, 16, 20];

// Grades 1 à 5 communs à tous les métiers sauf la garde, affichés devant le nom du métier (« Apprenti(e) Médecin »)
const METIER_GRADES = ['Apprenti(e)', 'Novice', 'Confirmé(e)', 'Expert(e)', 'Maître'];

// rolls : catégorie de /roll -> part du bonus (1 = bonus entier, 0.5 = moitié)
const METIERS = {
    'medecin': {
        name: 'Médecin', color: '§b',
        grades: METIER_GRADES,
        rolls: { 'medecin': 1 }
    },
    'artisan': {
        name: 'Artisan', color: '§e',
        grades: METIER_GRADES,
        rolls: { 'artisana': 1, 'creations': 1 }
    },
    'agroalimentaire': {
        name: 'Agroalimentaire', color: '§2',
        grades: METIER_GRADES,
        rolls: { 'recolte': 1 }
    },
    'garde': {
        name: 'Garde', color: '§c',
        grades: ['Recrue', 'Garde confirmé', 'Sergent', 'Lieutenant', 'Commandant'],
        rolls: { 'force': 1 }
    },
    'scientifique': {
        name: 'Scientifique', color: '§5',
        grades: METIER_GRADES,
        rolls: { 'comprehension': 1, 'creations': 1 }
    }
};
const METIER_IDS = Object.keys(METIERS);

let metierClasses = null;
function metierJava() {
    if (!metierClasses) {
        metierClasses = {
            Med: Java.loadClass('fr.lehavre.player.MedProfile'),
            Arm: Java.loadClass('fr.lehavre.player.ArmProfile')
        };
    }
    return metierClasses;
}

function metierBorne(grade) {
    return Math.max(0, Math.min(5, Number(grade) || 0));
}

function metierGetGrade(player, id) {
    let J = metierJava();
    if (id === 'medecin') return metierBorne(J.Med.tier(player));
    let grade = metierBorne(J.Med.data(player).getInt('metier_' + id));
    if (id === 'artisan') return Math.max(grade, metierBorne(J.Arm.tier(player)));
    return grade;
}

function metierSetGrade(player, id, grade) {
    let J = metierJava();
    if (id === 'medecin') {
        if (grade > 0) J.Med.setTier(player, grade);
        else J.Med.setMedicRole(player, false, 0);
    } else {
        J.Med.data(player).putInt('metier_' + id, grade);
    }
}

function metierBonus(id, grade, roll) {
    let part = METIERS[id].rolls[roll];
    return part ? Math.floor(METIER_BONUS[grade] * part) : 0;
}

// Meilleur bonus du joueur pour cette catégorie de roll (plusieurs métiers ne se cumulent pas)
global.getMetierRollBonus = function (player, roll) {
    let best = 0;
    if (!player) return best;
    METIER_IDS.forEach(id => {
        best = Math.max(best, metierBonus(id, metierGetGrade(player, id), roll));
    });
    return best;
};

function metierDetailBonus(id, grade) {
    return Object.keys(METIERS[id].rolls).map(r => `§f${r} §a+${metierBonus(id, grade, r)}`).join('§7, ');
}

function metierDescription(id, grade) {
    let m = METIERS[id];
    let titre = m.grades === METIER_GRADES
        ? `${m.color}${m.grades[grade - 1]} ${m.name}`
        : `${m.color}${m.name} §8- §f${m.grades[grade - 1]}`;
    return `${titre} §7(grade ${grade}/5)`;
}

function metierSend(c, text) {
    c.source.sendSuccess(Text.of(text), false);
}

function metierInfo(c, player) {
    let lines = [];
    METIER_IDS.forEach(id => {
        let grade = metierGetGrade(player, id);
        if (grade > 0) lines.push(`§8» ${metierDescription(id, grade)} §8| §7Rolls : ${metierDetailBonus(id, grade)}`);
    });
    metierSend(c, `§6Métiers de §f${player.username}`);
    if (lines.length === 0) metierSend(c, '§7Aucun métier : pas de bonus sur les rolls.');
    lines.forEach(l => metierSend(c, l));
    return 1;
}

function metierGrades(c) {
    metierSend(c, `§6Métiers et grades §7(bonus entier par grade : ${METIER_BONUS.slice(1).map(b => '+' + b).join(', ')})`);
    METIER_IDS.forEach(id => {
        let m = METIERS[id];
        metierSend(c, `§8» ${m.color}${m.name} §8: §7${m.grades.map((g, i) => `${i + 1}. ${g}`).join(', ')}`);
        metierSend(c, `   §7Au grade 5 : ${metierDetailBonus(id, 5)}`);
    });
    return 1;
}

function metierList(c) {
    let players = c.source.server.playerList.players;
    let count = 0;
    metierSend(c, '§6Métiers des joueurs connectés');
    for (let i = 0; i < players.size(); i++) {
        let p = players.get(i);
        let own = METIER_IDS.filter(id => metierGetGrade(p, id) > 0).map(id => metierDescription(id, metierGetGrade(p, id)));
        if (own.length > 0) {
            count++;
            metierSend(c, `§8» §f${p.username} §8: ${own.join('§8, ')}`);
        }
    }
    if (count === 0) metierSend(c, '§7Aucun joueur connecté n\'a de métier.');
    return 1;
}

function metierSet(c, player, id, grade) {
    metierSetGrade(player, id, grade);
    let m = METIERS[id];
    let effectif = metierGetGrade(player, id);

    if (grade === 0) {
        metierSend(c, `§8» §7Métier ${m.color}${m.name} §7retiré à §f${player.username}§7.`);
        player.tell(Text.of(`§6[Métier] §7Tu n'exerces plus le métier ${m.color}${m.name}§7.`));
    } else {
        metierSend(c, `§8» §f${player.username} §7est maintenant : ${metierDescription(id, grade)}`);
        player.tell(Text.of(`§6[Métier] §7Tu es maintenant : ${metierDescription(id, grade)}`));
        player.tell(Text.of(`§7Bonus sur tes rolls : ${metierDetailBonus(id, effectif)}`));
    }
    if (id === 'medecin') metierSend(c, '§7Son palier médical (/soin) a changé aussi.');
    if (effectif > grade) {
        metierSend(c, `§eAttention : son palier d'armurier (${effectif}) est plus élevé et compte pour le bonus. Pour le baisser : /armurier tier`);
    }
    return 1;
}

ServerEvents.commandRegistry(event => {
    let { commands: Commands, arguments: Arguments } = event;

    let setPlayer = Commands.argument('joueur', Arguments.PLAYER.create(event));
    METIER_IDS.forEach(id => {
        let metierNode = Commands.literal(id);
        [0, 1, 2, 3, 4, 5].forEach(grade => {
            metierNode.then(Commands.literal(String(grade))
                .executes(c => metierSet(c, Arguments.PLAYER.getResult(c, 'joueur'), id, grade)));
        });
        setPlayer.then(metierNode);
    });

    event.register(Commands.literal('metier')
        .executes(c => {
            if (c.source.player) return metierInfo(c, c.source.player);
            return metierGrades(c);
        })
        .then(Commands.literal('grades').executes(c => metierGrades(c)))
        .then(Commands.literal('list')
            .requires(s => s.hasPermission(2))
            .executes(c => metierList(c)))
        .then(Commands.literal('info')
            .requires(s => s.hasPermission(2))
            .then(Commands.argument('joueur', Arguments.PLAYER.create(event))
                .executes(c => metierInfo(c, Arguments.PLAYER.getResult(c, 'joueur')))))
        .then(Commands.literal('set')
            .requires(s => s.hasPermission(2))
            .then(setPlayer)));

    console.log('[KubeJS] Système de métiers (grades + bonus de rolls) initialisé !');
});
