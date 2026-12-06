// ========================================================
// SYSTÈME D'OVERDOSE MÉDICALE (0 à 100)
// Serveur EternalZ (Forge 1.20.1 - KubeJS)
// ========================================================
// - Chaque soin augmente la jauge d'overdose (0 à 100) selon sa puissance.
// - En dessous de 100, la jauge redescend automatiquement au fil du temps.
// - À 100, le joueur entre en OVERDOSE : la jauge NE redescend plus seule,
//   des effets graves s'appliquent, et il faut un médicament spécial
//   (Auto-Injecteur de Naloxone) pour guérir l'overdose.
// ========================================================

const OD_MAX = 100;
const OD_DECAY_INTERVAL_TICKS = 120;   // Descente toutes les 6 secondes (120 ticks)
const OD_DECAY_AMOUNT = 1;             // -1 point par palier (-10 points/minute)
const OD_EFFECT_INTERVAL_TICKS = 40;   // Vérification des effets toutes les 2 secondes
const OD_DAMAGE_INTERVAL_TICKS = 100;  // Dégâts d'overdose toutes les 5 secondes
const OD_DAMAGE_AMOUNT = 1.0;          // 0.5 cœur toutes les 5 secondes en overdose
const OD_ACTIONBAR_INTERVAL_TICKS = 20;// Rafraîchissement de la barre d'état (1s)

// ========================================================
// 1. TABLE DES TAUX D'OVERDOSE PAR TYPE DE SOIN
// ========================================================

// Soins du mod apocaly_soin (détectés à la fin de l'utilisation)
const OD_APOCALY_SOIN = {
    // Soins externes légers (Tier 1)
    'apocaly_soin:pansement': { amount: 2, label: 'Pansement Adhésif' },
    'apocaly_soin:bandage': { amount: 3, label: 'Bandage' },
    'apocaly_soin:baume_golden_star': { amount: 4, label: 'Baume Golden Star' },
    'apocaly_soin:baume_apaisant': { amount: 4, label: 'Baume Apaisant' },
    'apocaly_soin:pansement_hemostatique': { amount: 5, label: 'Pansement Hémostatique' },

    // Chirurgie & Antidouleurs (Tier 2 - 3)
    'apocaly_soin:cms': { amount: 15, label: 'Kit Chirurgical CMS' },
    'apocaly_soin:antidouleurs': { amount: 18, label: 'Antidouleurs Puissants' },

    // Stimulants, Morphine & Sérums lourds (Tier 4 - 5)
    'apocaly_soin:adrenaline': { amount: 30, label: 'Adrénaline' },
    'apocaly_soin:stimulant_regenerant': { amount: 30, label: 'Stimulant Régénérant' },
    'apocaly_soin:morphine': { amount: 35, label: 'Morphine' },
    'apocaly_soin:stimulant_de_combat': { amount: 35, label: 'Stimulant de Combat' },
    'apocaly_soin:serum_retablissant': { amount: 35, label: 'Sérum Rétablissant' },
    'apocaly_soin:stimulant_regenerant_experimental': { amount: 40, label: 'Stimulant Régénérant Expérimental' },
    'apocaly_soin:serum_retablissant_experimental': { amount: 45, label: 'Sérum Rétablissant Expérimental' }
};

// Soins du mod lrtactical (lrtactical:consumable via tag NBT ConsumableId)
const OD_LRTACTICAL = {
    'lrtactical:vaseline': { amount: 3, label: 'Vaseline Médicale' },
    'lrtactical:blood_pack': { amount: 12, label: 'Poche de Sang' },
    'lrtactical:ai2': { amount: 15, label: 'Trousse AI-2' },
    'lrtactical:carfak': { amount: 15, label: 'Trousse Carfak' },
    'lrtactical:cms': { amount: 15, label: 'Kit CMS Tactique' },
    'lrtactical:surv12': { amount: 20, label: 'Kit Tactique Surv12' }
};

// Soins standards (zmodfood, marbledsfirstaid, etc.)
const OD_STANDARD_ITEMS = {
    // zmodfood
    'zmodfood:bint': { amount: 3, label: 'Bandage Bint' },
    'zmodfood:aspirin': { amount: 10, label: 'Aspirine' },
    'zmodfood:tabletki': { amount: 10, label: 'Pilules Tabletki' },
    'zmodfood:antiradin': { amount: 12, label: 'Antiradin' },
    'zmodfood:firstaidkit_ai_2': { amount: 15, label: 'Trousse AI-2' },

    // marbledsfirstaid
    'marbledsfirstaid:bandaid': { amount: 2, label: 'Pansement Band-Aid' },
    'marbledsfirstaid:bandaid_box': { amount: 2, label: 'Boîte Band-Aid' },
    'marbledsfirstaid:cloth': { amount: 2, label: 'Tissu Médical' },
    'marbledsfirstaid:splint': { amount: 2, label: 'Attelle' },
    'marbledsfirstaid:bandages': { amount: 4, label: 'Bandages' },
    'marbledsfirstaid:eye_drops': { amount: 4, label: 'Gouttes Oculaires' },
    'marbledsfirstaid:vitamin_pills': { amount: 8, label: 'Vitamines' },
    'marbledsfirstaid:pain_pills': { amount: 10, label: 'Antidouleurs (Pilules)' },
    'marbledsfirstaid:curative_pills': { amount: 10, label: 'Pilules Curatives' },
    'marbledsfirstaid:antibiotic_pills': { amount: 10, label: 'Antibiotiques' },
    'marbledsfirstaid:medicine_bottle': { amount: 14, label: 'Flacon Médical' },
    'marbledsfirstaid:pill_bottle': { amount: 14, label: 'Pilulier' },
    'marbledsfirstaid:tonic': { amount: 15, label: 'Tonique' },
    'marbledsfirstaid:elixir': { amount: 15, label: 'Élixir Médical' },
    'marbledsfirstaid:panacea_pills': { amount: 15, label: 'Pilules Panacée' },
    'marbledsfirstaid:first_aid_kit': { amount: 18, label: 'Trousse de Premiers Secours' },
    'marbledsfirstaid:medkit': { amount: 18, label: 'Medkit' },
    'marbledsfirstaid:medical_bag': { amount: 20, label: 'Sac Médical' },
    'marbledsfirstaid:syringe': { amount: 25, label: 'Seringue Médicale' },
    'marbledsfirstaid:stimpack': { amount: 25, label: 'Stimpack' },
    'marbledsfirstaid:adrenaline': { amount: 30, label: 'Adrénaline' },
    'marbledsfirstaid:adrenaline_syringe': { amount: 30, label: 'Seringue d\'Adrénaline' },
    'marbledsfirstaid:morphine': { amount: 35, label: 'Morphine' },
    'marbledsfirstaid:morphine_syringe': { amount: 35, label: 'Seringue de Morphine' }
};

// Suivi de l'utilisation des items apocaly_soin (tick par joueur)
const apocalyUseTracker = {};

// ========================================================
// 2. GESTION DES DONNÉES & UTILITAIRES
// ========================================================

function getOdLevel(player) {
    if (!player || !player.persistentData) return 0;
    if (!player.persistentData.contains('od_level')) return 0;
    let val = player.persistentData.getInt('od_level');
    if (val < 0) return 0;
    if (val > OD_MAX) return OD_MAX;
    return val;
}

function isOdActive(player) {
    if (!player || !player.persistentData) return false;
    return player.persistentData.getBoolean('od_active');
}

function isOdImmune(player) {
    if (!player || !player.persistentData) return false;
    return player.persistentData.getBoolean('od_immune');
}

function setOdData(player, level, active) {
    if (!player || !player.persistentData) return;
    let clamped = Math.max(0, Math.min(OD_MAX, Math.round(level)));
    player.persistentData.putInt('od_level', clamped);
    player.persistentData.putBoolean('od_active', Boolean(active));
}

function clearOdEffects(player) {
    if (!player) return;
    try {
        player.removeEffect('minecraft:nausea');
        player.removeEffect('minecraft:weakness');
        player.removeEffect('minecraft:slowness');
        player.removeEffect('minecraft:mining_fatigue');
        player.removeEffect('minecraft:blindness');
    } catch (e) {}
}

function setOdImmune(player, immune) {
    if (!player || !player.persistentData) return;
    let state = Boolean(immune);
    player.persistentData.putBoolean('od_immune', state);
    if (state) {
        setOdData(player, 0, false);
        clearOdEffects(player);
        player.setStatusMessage(Text.of(''));
    }
}

function createNaloxoneItem(count) {
    let qty = count && count > 0 ? count : 1;
    return Item.of('medicalmod:syringe', qty, {
        AntiOverdose: 1,
        Enchantments: [{ id: 'minecraft:unbreaking', lvl: 1 }],
        HideFlags: 1,
        display: {
            Name: '{"text":"Auto-Injecteur de Naloxone (Anti-Overdose)","color":"aqua","bold":true,"italic":false}',
            Lore: [
                '{"text":"Médicament spécial d\'urgence.","color":"gray","italic":false}',
                '{"text":"Stoppe immédiatement une overdose et purge la toxicité.","color":"green","italic":false}',
                '{"text":"Clic droit (ou Shift+Clic sur un joueur) pour injecter.","color":"yellow","italic":false}'
            ]
        }
    });
}

function isNaloxoneItem(item) {
    if (!item || item.isEmpty()) return false;
    if (item.id === 'marbledsfirstaid:antidote') return true;
    if (item.id === 'medicalmod:syringe' && item.nbt && item.nbt.getInt('AntiOverdose') === 1) {
        return true;
    }
    return false;
}

function buildProgressBar(level, active) {
    let bars = 10;
    let filled = Math.round((level / OD_MAX) * bars);
    let empty = bars - filled;

    let color = '§a';
    if (active || level >= 100) color = '§4';
    else if (level >= 75) color = '§c';
    else if (level >= 50) color = '§e';
    else if (level >= 25) color = '§2';

    let barStr = color;
    for (let i = 0; i < filled; i++) barStr += '|';
    barStr += '§8';
    for (let j = 0; j < empty; j++) barStr += '.';

    return `§8[${barStr}§8] ${color}${level}§7/${OD_MAX}`;
}

function sendOdActionBar(player) {
    let level = getOdLevel(player);
    let active = isOdActive(player);

    if (active) {
        player.setStatusMessage(Text.of(`§4§l☠ OVERDOSE §8[${level}/${OD_MAX}] §c- Prenez de la Naloxone !`));
    } else if (level > 0) {
        let prefix = level >= 75 ? '§c⚠ Toxicité Critique' : (level >= 50 ? '§e⚠ Toxicité Élevée' : '§7Toxicité');
        player.setStatusMessage(Text.of(`${prefix} ${buildProgressBar(level, false)}`));
    } else {
        player.setStatusMessage(Text.of(''));
    }
}

// ========================================================
// 3. APPLICATION DE L'OVERDOSE & GUÉRISON
// ========================================================

function addOverdose(player, amount, sourceLabel) {
    if (!player || amount <= 0) return;
    if (player.isCreative() || player.isSpectator()) return;
    if (isOdImmune(player)) return;

    let oldLevel = getOdLevel(player);
    let wasActive = isOdActive(player);
    let newLevel = Math.min(OD_MAX, oldLevel + amount);
    let nowActive = wasActive || (newLevel >= OD_MAX);

    setOdData(player, newLevel, nowActive);

    if (!wasActive && nowActive) {
        // Déclenchement de l'état d'overdose !
        player.tell(Text.of('§4§l[OVERDOSE] §cVous avez atteint §4100/100 §cde toxicité ! Votre corps ne peut plus éliminer les substances seul.'));
        player.tell(Text.of('§7Utilisez un §bAuto-Injecteur de Naloxone §7d\'urgence pour stopper l\'overdose !'));
        try {
            player.playSound('minecraft:entity.elder_guardian.curse', 0.9, 0.7);
        } catch (e) {}
        applyOverdoseSymptoms(player, true);
    } else if (wasActive) {
        // Déjà en overdose : reprendre des soins aggrave la crise !
        player.tell(Text.of(`§4[Overdose] §cVous êtes déjà en overdose (${sourceLabel}) ! Prendre d'autres soins aggrave votre état !`));
        try {
            player.attack(2.0);
        } catch (e) {}
    } else {
        // Montée normale
        let color = newLevel >= 75 ? '§c' : (newLevel >= 50 ? '§e' : '§a');
        player.tell(Text.of(`§8[§cSoins§8] §7${sourceLabel} : ${color}+${amount} §7toxicité (${color}${newLevel}§7/${OD_MAX}).`));

        if (oldLevel < 50 && newLevel >= 50) {
            player.tell(Text.of('§e⚠ Attention : Votre niveau de toxicité est élevé (50+). Espacez vos soins !'));
        } else if (oldLevel < 75 && newLevel >= 75) {
            player.tell(Text.of('§c⚠ DANGER : Toxicité critique (75+) ! Risque imminent d\'overdose à 100 !'));
            try {
                player.playSound('minecraft:entity.player.breath', 0.8, 0.6);
            } catch (e) {}
        }
    }

    sendOdActionBar(player);
}

function cureOverdose(targetPlayer, healerPlayer) {
    if (!targetPlayer) return false;

    let level = getOdLevel(targetPlayer);
    let active = isOdActive(targetPlayer);

    if (!active && level <= 0) {
        if (healerPlayer) {
            healerPlayer.tell(Text.of('§8[§bNaloxone§8] §7Aucune toxicité détectée, injection inutile.'));
        }
        return false;
    }

    setOdData(targetPlayer, 0, false);

    // Retrait des effets négatifs liés à l'overdose
    clearOdEffects(targetPlayer);

    try {
        targetPlayer.playSound('minecraft:item.honey_bottle.drink', 1.0, 1.2);
    } catch (e) {}

    if (healerPlayer && healerPlayer.uuid !== targetPlayer.uuid) {
        healerPlayer.tell(Text.of(`§8[§bNaloxone§8] §aVous avez administré la Naloxone à §e${targetPlayer.username}§a. L'overdose est stoppée !`));
        targetPlayer.tell(Text.of(`§8[§bNaloxone§8] §a${healerPlayer.username} vous a injecté de la Naloxone ! Votre overdose est stoppée (0/${OD_MAX}).`));
    } else {
        targetPlayer.tell(Text.of(`§8[§bNaloxone§8] §aInjection réussie ! L'overdose est stoppée et votre toxicité est retombée à §e0/${OD_MAX}§a.`));
    }

    sendOdActionBar(targetPlayer);
    return true;
}

function applyOverdoseSymptoms(player, initialTrigger) {
    let level = getOdLevel(player);
    let active = isOdActive(player);

    if (active) {
        player.potionEffects.add('minecraft:nausea', 100, 0, false, false);
        player.potionEffects.add('minecraft:weakness', 80, 1, false, false);
        player.potionEffects.add('minecraft:slowness', 80, 1, false, false);
        player.potionEffects.add('minecraft:mining_fatigue', 80, 0, false, false);
        if (initialTrigger || Math.random() < 0.25) {
            player.potionEffects.add('minecraft:blindness', 45, 0, false, false);
        }
    } else if (level >= 75) {
        player.potionEffects.add('minecraft:nausea', 60, 0, false, false);
        player.potionEffects.add('minecraft:weakness', 60, 0, false, false);
    }
}

// ========================================================
// 4. DÉTECTION DES SOINS & UTILISATION DE LA NALOXONE
// ========================================================

// A. Items standards avec durée d'utilisation (zmodfood, lrtactical, marbledsfirstaid)
global.onOverdoseUseItemFinish = event => {
    try {
        let entity = event.entity;
        if (!entity || !entity.isPlayer()) return;
        let player = entity;
        if (player.level.isClientSide()) return;

        let item = event.item;
        if (!item || item.isEmpty()) return;
        let itemId = String(item.id);

        // 1. Antidote marbledsfirstaid
        if (itemId === 'marbledsfirstaid:antidote') {
            cureOverdose(player, player);
            return;
        }

        // 2. Consommables lrtactical (via NBT ConsumableId)
        if (itemId === 'lrtactical:consumable' && item.nbt && item.nbt.contains('ConsumableId')) {
            let consId = String(item.nbt.getString('ConsumableId'));
            if (OD_LRTACTICAL[consId]) {
                let info = OD_LRTACTICAL[consId];
                addOverdose(player, info.amount, info.label);
                return;
            }
        }

        // 3. Items médicaux standards
        if (OD_STANDARD_ITEMS[itemId]) {
            let info = OD_STANDARD_ITEMS[itemId];
            addOverdose(player, info.amount, info.label);
        }
    } catch (e) {
        console.error('[Overdose] Erreur LivingEntityUseItemEvent$Finish : ' + e);
    }
};

// B. Utilisation instantanée de l'Auto-Injecteur de Naloxone (clic droit sur soi)
ItemEvents.rightClicked('medicalmod:syringe', event => {
    let player = event.player;
    let item = event.item;
    if (!player || player.level.isClientSide()) return;
    if (!isNaloxoneItem(item)) return;

    event.cancel();
    if (cureOverdose(player, player)) {
        if (!player.isCreative()) {
            item.count = item.count - 1;
        }
    }
});

// C. Utilisation de la Naloxone sur un autre joueur (clic droit sur joueur)
ItemEvents.entityInteracted('medicalmod:syringe', event => {
    let player = event.player;
    let target = event.target;
    let item = event.item;
    if (!player || !target || player.level.isClientSide()) return;
    if (!target.isPlayer()) return;
    if (!isNaloxoneItem(item)) return;

    event.cancel();
    if (cureOverdose(target, player)) {
        if (!player.isCreative()) {
            item.count = item.count - 1;
        }
    }
});

// ========================================================
// 5. BOUCLE TICK : SUIVI APOCALY_SOIN, DESCENTE & EFFETS
// ========================================================

PlayerEvents.tick(event => {
    let player = event.player;
    if (!player || player.level.isClientSide()) return;

    let uuid = String(player.uuid);
    let pData = player.persistentData;

    // --- 1. Détection de fin d'utilisation des items apocaly_soin ---
    try {
        let counter = pData.contains('counter') ? pData.getDouble('counter') : 0;
        let toggle = pData.contains('toggle') ? pData.getBoolean('toggle') : false;
        let tracker = apocalyUseTracker[uuid];

        if (counter > 0 || toggle) {
            let main = player.mainHandItem;
            let off = player.offHandItem;
            let usedHand = null;
            let usedStack = null;

            if (main && !main.isEmpty() && OD_APOCALY_SOIN[String(main.id)]) {
                usedHand = 'main';
                usedStack = main;
            } else if (off && !off.isEmpty() && OD_APOCALY_SOIN[String(off.id)]) {
                usedHand = 'off';
                usedStack = off;
            }

            if (usedStack) {
                let uses = (usedStack.nbt && usedStack.nbt.contains('number_of_uses'))
                    ? usedStack.nbt.getDouble('number_of_uses')
                    : 1.0;

                apocalyUseTracker[uuid] = {
                    active: true,
                    hand: usedHand,
                    itemId: String(usedStack.id),
                    count: usedStack.count,
                    uses: uses
                };
            }
        } else if (tracker && tracker.active) {
            // Le compteur vient de retomber à 0 : vérifier si l'item a bien été consommé
            let currentStack = tracker.hand === 'main' ? player.mainHandItem : player.offHandItem;
            let curId = (currentStack && !currentStack.isEmpty()) ? String(currentStack.id) : '';
            let curCount = (currentStack && !currentStack.isEmpty()) ? currentStack.count : 0;
            let curUses = (currentStack && !currentStack.isEmpty() && currentStack.nbt && currentStack.nbt.contains('number_of_uses'))
                ? currentStack.nbt.getDouble('number_of_uses')
                : 0;

            let consumed = false;
            if (curId !== tracker.itemId) {
                // L'item a disparu (dernier exemplaire consommé)
                consumed = true;
            } else if (curCount < tracker.count) {
                consumed = true;
            } else if (curUses < tracker.uses) {
                consumed = true;
            }

            apocalyUseTracker[uuid] = null;

            if (consumed && OD_APOCALY_SOIN[tracker.itemId]) {
                let info = OD_APOCALY_SOIN[tracker.itemId];
                addOverdose(player, info.amount, info.label);
            }
        }
    } catch (e) {
        console.error('[Overdose] Erreur suivi apocaly_soin : ' + e);
    }

    // --- 2. Descente naturelle & Effets ---
    if (isOdImmune(player)) return;

    let age = player.age;
    let level = getOdLevel(player);
    let active = isOdActive(player);

    // Descente naturelle UNIQUEMENT si pas en overdose
    if (!active && level > 0 && age % OD_DECAY_INTERVAL_TICKS === 0) {
        let next = Math.max(0, level - OD_DECAY_AMOUNT);
        setOdData(player, next, false);
        level = next;
    }

    // Application des effets négatifs
    if ((active || level >= 75) && age % OD_EFFECT_INTERVAL_TICKS === 0) {
        applyOverdoseSymptoms(player, false);
    }

    // Dégâts périodiques en état d'overdose
    if (active && age % OD_DAMAGE_INTERVAL_TICKS === 0) {
        if (!player.isCreative() && !player.isSpectator()) {
            try {
                player.attack(OD_DAMAGE_AMOUNT);
            } catch (e) {}
        }
    }

    // Mise à jour de la barre d'action
    if ((active || level > 0) && age % OD_ACTIONBAR_INTERVAL_TICKS === 0) {
        sendOdActionBar(player);
    }
});

// Nettoyage à la déconnexion & remise à 0 à la mort/respawn
PlayerEvents.loggedOut(event => {
    if (event.player) {
        delete apocalyUseTracker[String(event.player.uuid)];
    }
});

PlayerEvents.respawned(event => {
    let player = event.player;
    if (!player) return;
    // Conserver l'immunité à l'overdose après la mort
    try {
        if (event.oldPlayer && event.oldPlayer.persistentData && event.oldPlayer.persistentData.contains('od_immune')) {
            player.persistentData.putBoolean('od_immune', event.oldPlayer.persistentData.getBoolean('od_immune'));
        }
    } catch (e) {}
    setOdData(player, 0, false);
    delete apocalyUseTracker[String(player.uuid)];
});

// ========================================================
// 6. RECETTE DE FABRICATION DE LA NALOXONE
// ========================================================

ServerEvents.recipes(event => {
    event.shapeless(createNaloxoneItem(1), [
        'medicalmod:syringe',
        'zmodfood:antiradin',
        'minecraft:sugar'
    ]);
});

// ========================================================
// 7. COMMANDES (/overdose & /od)
// ========================================================

ServerEvents.commandRegistry(event => {
    const { commands: Commands, arguments: Arguments } = event;

    function showSelfStatus(ctx) {
        let player = ctx.source.player;
        if (!player) {
            ctx.source.sendFailure(Text.of('Cette commande doit être exécutée par un joueur.'));
            return 0;
        }
        let level = getOdLevel(player);
        let active = isOdActive(player);
        let immune = isOdImmune(player);
        player.tell(Text.of('§8§m----------------------------------------'));
        player.tell(Text.of('§c§lÉTAT D\'OVERDOSE MÉDICALE'));
        if (immune) {
            player.tell(Text.of('§b§lStatut : IMMUNISÉ §7(vous ne pouvez pas faire d\'overdose)'));
        } else {
            player.tell(Text.of(`§7Niveau actuel : ${buildProgressBar(level, active)}`));
            if (active) {
                player.tell(Text.of('§4§lStatut : OVERDOSE ACTIVE §c(ne redescend plus seule !)'));
                player.tell(Text.of('§7Remède : Utilisez un §bAuto-Injecteur de Naloxone§7.'));
            } else if (level >= 75) {
                player.tell(Text.of('§cStatut : Danger Critique §7(proche de l\'overdose !)'));
            } else if (level >= 50) {
                player.tell(Text.of('§eStatut : Élevé §7(redescend naturellement)'));
            } else {
                player.tell(Text.of('§aStatut : Normal §7(redescend naturellement)'));
            }
        }
        player.tell(Text.of('§8Astuce : §7/overdose list §8pour voir les taux par soin.'));
        player.tell(Text.of('§8§m----------------------------------------'));
        return 1;
    }

    function showRatesList(ctx) {
        let src = ctx.source;
        src.sendSuccess(Text.of('§8§m----------------------------------------'), false);
        src.sendSuccess(Text.of('§c§lTAUX D\'OVERDOSE PAR TYPE DE SOIN'), false);
        src.sendSuccess(Text.of('§a• Soins légers (Pansements, Bandages, Baumes) : §e+2 à +5'), false);
        src.sendSuccess(Text.of('§e• Médicaments / Trousses (Aspirine, AI-2, Carfak, CMS) : §6+10 à +20'), false);
        src.sendSuccess(Text.of('§c• Stimulants / Morphine / Sérums lourds : §4+30 à +45'), false);
        src.sendSuccess(Text.of('§b• Médicament spécial : §fAuto-Injecteur de Naloxone §7(stoppe l\'overdose)'), false);
        src.sendSuccess(Text.of('§8§m----------------------------------------'), false);
        return 1;
    }

    function registerOdCommand(cmdName) {
        event.register(
            Commands.literal(cmdName)
                .executes(ctx => showSelfStatus(ctx))
                .then(Commands.literal('list')
                    .executes(ctx => showRatesList(ctx))
                )
                .then(Commands.literal('check')
                    .requires(src => src.hasPermission(2))
                    .then(Commands.argument('cible', Arguments.PLAYER.create(event))
                        .executes(ctx => {
                            let target = Arguments.PLAYER.getResult(ctx, 'cible');
                            let level = getOdLevel(target);
                            let active = isOdActive(target);
                            let immune = isOdImmune(target);
                            let tag = immune ? '§b[IMMUNISÉ]' : (active ? '§4[OVERDOSE]' : '');
                            ctx.source.sendSuccess(Text.of(`§8[§cOverdose§8] §e${target.username} §7: ${buildProgressBar(level, active)} ${tag}`), false);
                            return 1;
                        })
                    )
                )
                .then(Commands.literal('set')
                    .requires(src => src.hasPermission(2))
                    .then(Commands.argument('cible', Arguments.PLAYER.create(event))
                        .then(Commands.argument('valeur', Arguments.INTEGER.create(event))
                            .executes(ctx => {
                                let target = Arguments.PLAYER.getResult(ctx, 'cible');
                                let val = Arguments.INTEGER.getResult(ctx, 'valeur');
                                let clamped = Math.max(0, Math.min(OD_MAX, val));
                                let active = clamped >= OD_MAX;
                                setOdData(target, clamped, active);
                                sendOdActionBar(target);
                                ctx.source.sendSuccess(Text.of(`§8[§cOverdose§8] §aNiveau de §e${target.username} §adéfini à §e${clamped}/${OD_MAX}${active ? ' §4(OVERDOSE)' : ''}§a.`), true);
                                return 1;
                            })
                        )
                    )
                )
                .then(Commands.literal('cure')
                    .requires(src => src.hasPermission(2))
                    .then(Commands.argument('cible', Arguments.PLAYER.create(event))
                        .executes(ctx => {
                            let target = Arguments.PLAYER.getResult(ctx, 'cible');
                            setOdData(target, 0, false);
                            clearOdEffects(target);
                            sendOdActionBar(target);
                            target.tell(Text.of('§8[§bOverdose§8] §aVotre overdose a été soignée par un administrateur.'));
                            ctx.source.sendSuccess(Text.of(`§8[§bOverdose§8] §aOverdose de §e${target.username} §asupprimée.`), true);
                            return 1;
                        })
                    )
                )
                .then(Commands.literal('immune')
                    .requires(src => src.hasPermission(2))
                    .then(Commands.argument('cible', Arguments.PLAYER.create(event))
                        .executes(ctx => {
                            let target = Arguments.PLAYER.getResult(ctx, 'cible');
                            let newState = !isOdImmune(target);
                            setOdImmune(target, newState);
                            if (newState) {
                                target.tell(Text.of('§8[§bOverdose§8] §bVous êtes désormais immunisé contre l\'overdose.'));
                                ctx.source.sendSuccess(Text.of(`§8[§bOverdose§8] §b${target.username} §aest maintenant §bimmunisé §acontre l'overdose.`), true);
                            } else {
                                target.tell(Text.of('§8[§bOverdose§8] §eVotre immunité à l\'overdose a été retirée.'));
                                ctx.source.sendSuccess(Text.of(`§8[§bOverdose§8] §eImmunité à l'overdose retirée pour §b${target.username}§e.`), true);
                            }
                            return 1;
                        })
                        .then(Commands.literal('on')
                            .executes(ctx => {
                                let target = Arguments.PLAYER.getResult(ctx, 'cible');
                                setOdImmune(target, true);
                                target.tell(Text.of('§8[§bOverdose§8] §bVous êtes désormais immunisé contre l\'overdose.'));
                                ctx.source.sendSuccess(Text.of(`§8[§bOverdose§8] §b${target.username} §aest maintenant §bimmunisé §acontre l'overdose.`), true);
                                return 1;
                            })
                        )
                        .then(Commands.literal('off')
                            .executes(ctx => {
                                let target = Arguments.PLAYER.getResult(ctx, 'cible');
                                setOdImmune(target, false);
                                target.tell(Text.of('§8[§bOverdose§8] §eVotre immunité à l\'overdose a été retirée.'));
                                ctx.source.sendSuccess(Text.of(`§8[§bOverdose§8] §eImmunité à l'overdose retirée pour §b${target.username}§e.`), true);
                                return 1;
                            })
                        )
                    )
                )
                .then(Commands.literal('give')
                    .requires(src => src.hasPermission(2))
                    .then(Commands.argument('cible', Arguments.PLAYER.create(event))
                        .executes(ctx => {
                            let target = Arguments.PLAYER.getResult(ctx, 'cible');
                            target.give(createNaloxoneItem(1));
                            ctx.source.sendSuccess(Text.of(`§8[§bOverdose§8] §a1x Auto-Injecteur de Naloxone donné à §e${target.username}§a.`), true);
                            return 1;
                        })
                        .then(Commands.argument('quantite', Arguments.INTEGER.create(event))
                            .executes(ctx => {
                                let target = Arguments.PLAYER.getResult(ctx, 'cible');
                                let qty = Math.max(1, Math.min(64, Arguments.INTEGER.getResult(ctx, 'quantite')));
                                target.give(createNaloxoneItem(qty));
                                ctx.source.sendSuccess(Text.of(`§8[§bOverdose§8] §a${qty}x Auto-Injecteur de Naloxone donné(s) à §e${target.username}§a.`), true);
                                return 1;
                            })
                        )
                    )
                )
        );
    }

    registerOdCommand('overdose');
    registerOdCommand('od');
});

console.info('[KubeJS] Système d\'Overdose Médicale initialisé (/overdose, /od) !');
