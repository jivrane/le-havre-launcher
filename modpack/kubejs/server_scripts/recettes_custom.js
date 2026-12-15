// ========================================================
// KubeJS : recettes du serveur Le Havre (EternalZ)
// ========================================================
// Les fabrications du serveur passent par le mod `lehavre` :
//   - Table Médicale (config/lehavre/table_medecine.json) : médicaments, par palier de médecin
//   - Laboratoire (config/lehavre/laboratoire.json) : composants (tissu, caoutchouc, seringues…)
//   - Fonderie (config/lehavre/fonderie.json) : métaux et alliages
//   - Récolte au clic droit (config/lehavre/minage.json, bucheronnage.json) : matières premières
//
// Ici on retire seulement les recettes d'établi d'autres mods qui donnaient
// directement les médicaments de la Table Médicale (sinon les paliers ne servent à rien).
// Les anciennes recettes d'exemple (épée en diamant, bâton de blaze…) ont été supprimées.

ServerEvents.recipes(event => {
    [
        'lrtactical:consumable/ai2',
        'lrtactical:consumable/carfak',
        'lrtactical:consumable/cms',
        'lrtactical:consumable/blood_pack',
        'lrtactical:consumable/surv12',
        'lrtactical:consumable/vaseline',
        'zmodfood:antiradcraft'
    ].forEach(id => event.remove({ id: id }))

    // Les lingots ne sortent que de la Fonderie (4 minerais bruts = 1 lingot) :
    // plus de fonte des minerais au four / haut fourneau.
    ;[
        'minecraft:iron_ingot',
        'minecraft:copper_ingot',
        'minecraft:gold_ingot',
        'zombie_extreme:ignotlead',
        'zombie_extreme:ignot_tin',
        'zombie_extreme:ignot_aluminum',
        'zombie_extreme:ignotsteel'
    ].forEach(lingot => {
        event.remove({ type: 'minecraft:smelting', output: lingot })
        event.remove({ type: 'minecraft:blasting', output: lingot })
    })
    // L'acier ne vient que de la Fonderie (4 fer + 1 charbon) : plus d'acier « infecté » à l'acide.
    event.remove({ id: 'zombie_extreme:ignot_infected_steel_acid' })
})
