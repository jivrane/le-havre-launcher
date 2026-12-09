// Enregistrement du bloc Table de Médecine (bureau médical sur 2 blocs)
// Modèle 3D : projets/modeles-3d/medicine_table (node generate.mjs)
//  - kubejs:medicine_table       : moitié gauche (vue de face) = bloc principal, celui qu'on pose
//  - kubejs:medicine_table_right : moitié droite (tiroirs), posée/cassée automatiquement
//    par server_scripts/medicine_table.js (section « TABLE SUR 2 BLOCS »)
// 'cardinal' : le bureau s'oriente face au joueur.
StartupEvents.registry('block', event => {
    event.create('medicine_table', 'cardinal')
        .displayName('Table de Médecine')
        .defaultCutout()
        .soundType('wood')
        .hardness(2.5)
        .resistance(3.0)
        .tagBlock('minecraft:mineable/axe')

    event.create('medicine_table_right', 'cardinal')
        .displayName('Table de Médecine')
        .defaultCutout()
        .soundType('wood')
        .hardness(2.5)
        .resistance(3.0)
        .tagBlock('minecraft:mineable/axe')
        .noItem()
        .noDrops()
})
