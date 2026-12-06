// ========================================================
// SYSTÈME DE RÉCOLTE DES RESSOURCES MÉDICALES
// Serveur EternalZ (Forge 1.20.1 - KubeJS)
// - Aucune destruction de bloc (tout par clic droit)
// - Aucun loot au kill sauf sur les vaches (Albumine & Cuir)
// - Points de récolte RP configurables (/recolte set <zone>)
// ========================================================

function rollDrop(chance) {
    return Math.random() < chance;
}

function randRange(minCount, maxCount) {
    if (maxCount <= minCount) return minCount;
    return minCount + Math.floor(Math.random() * (maxCount - minCount + 1));
}

function getBlockKey(block) {
    let dim = String(block.level.dimension);
    return `${dim}|${block.x}|${block.y}|${block.z}`;
}

// ========================================================
// 1. RÉCOLTE AU KILL (UNIQUEMENT LES VACHES)
// ========================================================
EntityEvents.death(event => {
    let entity = event.entity;
    let source = event.source;
    if (!entity || entity.level.isClientSide()) return;
    if (!source || !source.player) return;

    let typeId = String(entity.type);
    if (typeId === 'minecraft:cow' || typeId === 'minecraft:mooshroom') {
        let block = entity.block;
        if (rollDrop(0.85)) {
            block.popItem(Item.of('minecraft:beef', randRange(1, 2)));
        }
        if (rollDrop(0.75)) {
            block.popItem(Item.of('minecraft:leather', randRange(1, 2)));
        }
    }
});

// ========================================================
// 2. TABLES DE FOUILLE RP (/recolte set) & NATURELLE (CLIC DROIT)
// ========================================================
const RECOLTE_ZONES = {
    herboristerie: {
        label: '§aHerboristerie & Champs',
        cooldownSec: 45,
        rolls: 2,
        loot: [
            { id: 'minecraft:poppy', min: 1, max: 3, weight: 20 },
            { id: 'minecraft:dandelion', min: 1, max: 3, weight: 20 },
            { id: 'minecraft:wheat', min: 1, max: 3, weight: 18 },
            { id: 'minecraft:sugar', min: 1, max: 3, weight: 18 },
            { id: 'minecraft:string', min: 1, max: 3, weight: 15 },
            { id: 'minecraft:stick', min: 1, max: 3, weight: 12 },
            { id: 'minecraft:paper', min: 1, max: 2, weight: 12 }
        ]
    },
    ruche: {
        label: '§6Rucher Médical',
        cooldownSec: 60,
        rolls: 2,
        loot: [
            { id: 'minecraft:honeycomb', min: 1, max: 3, weight: 40 },
            { id: 'minecraft:honey_bottle', min: 1, max: 2, weight: 40 },
            { id: 'minecraft:sugar', min: 1, max: 2, weight: 20 }
        ]
    },
    carriere: {
        label: '§eCarrière & Minéraux',
        cooldownSec: 45,
        rolls: 2,
        loot: [
            { id: 'minecraft:sand', min: 2, max: 4, weight: 25 },
            { id: 'minecraft:clay_ball', min: 2, max: 4, weight: 25 },
            { id: 'minecraft:charcoal', min: 2, max: 4, weight: 25 },
            { id: 'minecraft:gunpowder', min: 1, max: 2, weight: 15 }
        ]
    },
    ferraille: {
        label: '§7Ferraille & Métaux',
        cooldownSec: 60,
        rolls: 2,
        loot: [
            { id: 'minecraft:iron_ingot', min: 1, max: 2, weight: 25 },
            { id: 'minecraft:iron_nugget', min: 2, max: 5, weight: 30 },
            { id: 'minecraft:copper_ingot', min: 1, max: 2, weight: 25 },
            { id: 'minecraft:shears', min: 1, max: 1, weight: 10 },
            { id: 'minecraft:gunpowder', min: 1, max: 2, weight: 10 }
        ]
    },
    infirmerie: {
        label: '§bStock d\'Infirmerie',
        cooldownSec: 75,
        rolls: 2,
        loot: [
            { id: 'minecraft:glass_bottle', min: 1, max: 3, weight: 30 },
            { id: 'minecraft:paper', min: 2, max: 4, weight: 25 },
            { id: 'minecraft:string', min: 2, max: 4, weight: 25 },
            { id: 'minecraft:shears', min: 1, max: 1, weight: 10 },
            { id: 'minecraft:stick', min: 1, max: 3, weight: 10 }
        ]
    },
    elevage: {
        label: '§cRéserve Animale (Albumine & Cuir)',
        cooldownSec: 60,
        rolls: 2,
        loot: [
            { id: 'minecraft:beef', min: 1, max: 3, weight: 50 },
            { id: 'minecraft:leather', min: 1, max: 3, weight: 50 }
        ]
    }
};

function pickWeightedLoot(lootTable) {
    let total = 0;
    for (let entry of lootTable) total += entry.weight;
    let r = Math.random() * total;
    for (let entry of lootTable) {
        r -= entry.weight;
        if (r <= 0) return entry;
    }
    return lootTable[0];
}

// Détermine la table naturelle d'un bloc du monde (sans le casser)
function getNaturalBlockZone(block) {
    let id = String(block.id);

    // Herbes, fougères & fleurs
    if (id === 'minecraft:grass' || id === 'minecraft:tall_grass' || id === 'minecraft:fern' || id === 'minecraft:large_fern' || id === 'minecraft:poppy' || id === 'minecraft:dandelion') {
        return {
            label: '§aPlantes & Herbes',
            cooldownSec: 30,
            drops: [
                { id: 'minecraft:string', chance: 0.45, min: 1, max: 2 },
                { id: 'minecraft:wheat', chance: 0.30, min: 1, max: 2 },
                { id: 'minecraft:sugar', chance: 0.25, min: 1, max: 2 },
                { id: 'minecraft:poppy', chance: 0.25, min: 1, max: 1 },
                { id: 'minecraft:dandelion', chance: 0.25, min: 1, max: 1 }
            ]
        };
    }

    // Feuillages & Bûches
    if (block.hasTag('minecraft:leaves') || block.hasTag('minecraft:logs')) {
        return {
            label: '§2Arbre & Écorce',
            cooldownSec: 30,
            drops: [
                { id: 'minecraft:stick', chance: 0.45, min: 1, max: 2 },
                { id: 'minecraft:paper', chance: 0.30, min: 1, max: 2 },
                { id: 'minecraft:charcoal', chance: 0.30, min: 1, max: 2 },
                { id: 'minecraft:honeycomb', chance: 0.12, min: 1, max: 1 },
                { id: 'minecraft:honey_bottle', chance: 0.08, min: 1, max: 1 }
            ]
        };
    }

    // Ruches & Nids d'abeilles
    if (id === 'minecraft:beehive' || id === 'minecraft:bee_nest') {
        return {
            label: '§6Ruche',
            cooldownSec: 45,
            drops: [
                { id: 'minecraft:honeycomb', chance: 0.70, min: 1, max: 2 },
                { id: 'minecraft:honey_bottle', chance: 0.55, min: 1, max: 2 }
            ]
        };
    }

    // Sable, Gravier & Argile
    if (id === 'minecraft:sand' || id === 'minecraft:red_sand' || id === 'minecraft:gravel' || id === 'minecraft:clay') {
        return {
            label: '§eSable & Minéraux',
            cooldownSec: 30,
            drops: [
                { id: 'minecraft:sand', chance: 0.50, min: 1, max: 3 },
                { id: 'minecraft:clay_ball', chance: 0.40, min: 1, max: 2 },
                { id: 'minecraft:iron_nugget', chance: 0.25, min: 1, max: 3 },
                { id: 'minecraft:copper_ingot', chance: 0.15, min: 1, max: 1 },
                { id: 'minecraft:gunpowder', chance: 0.15, min: 1, max: 1 },
                { id: 'minecraft:glass_bottle', chance: 0.10, min: 1, max: 1 }
            ]
        };
    }

    // Ferraille urbaine & Minerais
    if (id === 'minecraft:iron_bars' || id === 'minecraft:rail' || id === 'minecraft:powered_rail' || id === 'minecraft:detector_rail' || id === 'minecraft:activator_rail' || id === 'minecraft:chain' || id === 'minecraft:iron_ore' || id === 'minecraft:deepslate_iron_ore' || id === 'minecraft:copper_ore' || id === 'minecraft:deepslate_copper_ore') {
        return {
            label: '§7Ferraille & Minerai',
            cooldownSec: 40,
            drops: [
                { id: 'minecraft:iron_nugget', chance: 0.60, min: 2, max: 4 },
                { id: 'minecraft:iron_ingot', chance: 0.30, min: 1, max: 2 },
                { id: 'minecraft:copper_ingot', chance: 0.30, min: 1, max: 2 },
                { id: 'minecraft:shears', chance: 0.08, min: 1, max: 1 },
                { id: 'minecraft:gunpowder', chance: 0.10, min: 1, max: 1 }
            ]
        };
    }

    return null;
}

// ========================================================
// 3. RÉCOLTE PAR CLIC DROIT (SANS CASSER DE BLOC)
// ========================================================
BlockEvents.rightClicked(event => {
    let player = event.player;
    let block = event.block;
    if (!player || !block || player.level.isClientSide()) return;
    if (String(event.hand) !== 'MAIN_HAND') return;

    let server = event.server || event.level.server;
    if (!server || !server.persistentData) return;

    let key = getBlockKey(block);
    let nowSec = Math.floor(Date.now() / 1000);
    let cdCompound = player.persistentData.getCompound('recolte_cd');

    // A. Priorité aux Points de Récolte RP enregistrés via /recolte set
    let points = server.persistentData.getCompound('recolte_points');
    if (points.contains(key)) {
        let zoneKey = String(points.getString(key));
        let zone = RECOLTE_ZONES[zoneKey];
        if (!zone) return;

        event.cancel();

        let lastTime = cdCompound.contains(key) ? cdCompound.getInt(key) : 0;
        let remaining = (lastTime + zone.cooldownSec) - nowSec;
        if (remaining > 0) {
            player.tell(`§e[Récolte] §7Ce point (${zone.label}§7) est vide. Reviens dans §c${remaining}s§7.`);
            return;
        }

        cdCompound.putInt(key, nowSec);
        player.persistentData.put('recolte_cd', cdCompound);

        let gained = [];
        for (let i = 0; i < zone.rolls; i++) {
            let entry = pickWeightedLoot(zone.loot);
            let qty = randRange(entry.min, entry.max);
            player.give(Item.of(entry.id, qty));
            gained.push(`§a+${qty}x §f${entry.id.replace('minecraft:', '')}`);
        }

        player.level.playSound(null, block.x, block.y, block.z, 'minecraft:entity.item.pickup', 'players', 0.6, 1.1);
        player.tell(`§6[Récolte - ${zone.label}§6] §7Vous récupérez : ${gained.join('§7, ')}`);
        return;
    }

    // B. Récolte naturelle par clic droit sur les blocs du monde (sans casser)
    let natZone = getNaturalBlockZone(block);
    if (!natZone) return;

    event.cancel();

    let lastNat = cdCompound.contains(key) ? cdCompound.getInt(key) : 0;
    let remNat = (lastNat + natZone.cooldownSec) - nowSec;
    if (remNat > 0) {
        player.tell(`§e[Récolte] §7Rien à récupérer ici pour l'instant (§c${remNat}s§7).`);
        return;
    }

    cdCompound.putInt(key, nowSec);
    player.persistentData.put('recolte_cd', cdCompound);

    let gainedNat = [];
    for (let d of natZone.drops) {
        if (rollDrop(d.chance)) {
            let qty = randRange(d.min, d.max);
            player.give(Item.of(d.id, qty));
            gainedNat.push(`§a+${qty}x §f${d.id.replace('minecraft:', '')}`);
        }
    }

    // Garantit au moins 1 objet du premier drop si aucun jet n'a réussi
    if (gainedNat.length === 0) {
        let fallback = natZone.drops[0];
        let qty = randRange(fallback.min, fallback.max);
        player.give(Item.of(fallback.id, qty));
        gainedNat.push(`§a+${qty}x §f${fallback.id.replace('minecraft:', '')}`);
    }

    player.level.playSound(null, block.x, block.y, block.z, 'minecraft:entity.item.pickup', 'players', 0.6, 1.1);
    player.tell(`§6[Récolte - ${natZone.label}§6] §7Vous récupérez : ${gainedNat.join('§7, ')}`);
});

// ========================================================
// 4. COMMANDES (/recolte)
// ========================================================
ServerEvents.commandRegistry(event => {
    const { commands: Commands, arguments: Arguments } = event;

    let recolteCmd = Commands.literal('recolte')
        .executes(ctx => {
            showRecolteInfo(ctx.source);
            return 1;
        })
        .then(Commands.literal('info').executes(ctx => {
            showRecolteInfo(ctx.source);
            return 1;
        }))
        .then(Commands.literal('set')
            .requires(src => src.hasPermission(2))
            .then(Commands.argument('zone', Arguments.WORD.create(event))
                .suggests((ctx, builder) => {
                    Object.keys(RECOLTE_ZONES).forEach(z => builder.suggest(z));
                    return builder.buildFuture();
                })
                .executes(ctx => {
                    let source = ctx.source;
                    let player = source.player;
                    if (!player) {
                        source.sendFailure(Text.of('§cCommande joueur uniquement.'));
                        return 0;
                    }
                    let zoneKey = String(Arguments.WORD.getResult(ctx, 'zone')).toLowerCase();
                    if (!RECOLTE_ZONES[zoneKey]) {
                        source.sendFailure(Text.of(`§cZone inconnue. Choix : ${Object.keys(RECOLTE_ZONES).join(', ')}`));
                        return 0;
                    }
                    let hit = player.rayTrace(5, false);
                    if (!hit || !hit.block) {
                        source.sendFailure(Text.of('§cRegardez un bloc à moins de 5 mètres.'));
                        return 0;
                    }
                    let block = hit.block;
                    let key = getBlockKey(block);
                    let points = source.server.persistentData.getCompound('recolte_points');
                    points.putString(key, zoneKey);
                    source.server.persistentData.put('recolte_points', points);
                    source.sendSuccess(Text.of(`§a[Récolte] Point §e${RECOLTE_ZONES[zoneKey].label} §aenregistré sur (${block.x}, ${block.y}, ${block.z}).`), false);
                    return 1;
                })
            )
        )
        .then(Commands.literal('remove')
            .requires(src => src.hasPermission(2))
            .executes(ctx => {
                let source = ctx.source;
                let player = source.player;
                if (!player) {
                    source.sendFailure(Text.of('§cCommande joueur uniquement.'));
                    return 0;
                }
                let hit = player.rayTrace(5, false);
                if (!hit || !hit.block) {
                    source.sendFailure(Text.of('§cRegardez un bloc à moins de 5 mètres.'));
                    return 0;
                }
                let block = hit.block;
                let key = getBlockKey(block);
                let points = source.server.persistentData.getCompound('recolte_points');
                if (points.contains(key)) {
                    points.remove(key);
                    source.server.persistentData.put('recolte_points', points);
                    source.sendSuccess(Text.of(`§a[Récolte] Point supprimé en (${block.x}, ${block.y}, ${block.z}).`), false);
                } else {
                    source.sendFailure(Text.of('§cAucun point de récolte enregistré sur ce bloc.'));
                }
                return 1;
            })
        )
        .then(Commands.literal('list')
            .requires(src => src.hasPermission(2))
            .executes(ctx => {
                let source = ctx.source;
                let points = source.server.persistentData.getCompound('recolte_points');
                let keys = points.getAllKeys();
                source.sendSuccess(Text.of(`§6=== Points de Récolte RP (${keys.size()}) ===`), false);
                keys.forEach(k => {
                    let z = points.getString(k);
                    source.sendSuccess(Text.of(`§7- §f${k} §8-> §e${z}`), false);
                });
                return 1;
            })
        );

    event.register(recolteCmd);
});

function showRecolteInfo(source) {
    source.sendSuccess(Text.of('§8========== §a§lGUIDE DE RÉCOLTE MÉDICALE §8=========='), false);
    source.sendSuccess(Text.of('§7Tout se récolte par §eCLIC DROIT §7(sans casser de bloc) :'), false);
    source.sendSuccess(Text.of('§a• Herbes, Fougères & Fleurs : §fFicelle, Blé, Sucre, Coquelicot, Pissenlit'), false);
    source.sendSuccess(Text.of('§2• Arbres (Feuillages / Bûches) : §fBâtons, Papier, Charbon actif, Cire, Miel'), false);
    source.sendSuccess(Text.of('§6• Ruches : §fRayons de cire, Fioles de miel'), false);
    source.sendSuccess(Text.of('§e• Sable, Gravier & Argile : §fSable, Argile, Fer, Cuivre, Poudre, Fioles'), false);
    source.sendSuccess(Text.of('§7• Ferraille (Barreaux, Rails, Minerais) : §fFer, Cuivre, Ciseaux, Poudre'), false);
    source.sendSuccess(Text.of('§c• Vaches (seul loot au kill) : §fBœuf cru (Albumine), Cuir traité'), false);
    source.sendSuccess(Text.of('§b• Points RP (/recolte set <zone>) : §fPoints de fouille personnalisés'), false);
}

console.log('[KubeJS] Système de Récolte Médicale (clic droit + vaches) initialisé !');
