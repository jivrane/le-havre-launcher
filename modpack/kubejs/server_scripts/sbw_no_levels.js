// Désactive le système de niveaux de Superb Warfare pour certaines armes.
// Le mod n'a pas d'option pour ça : on remet régulièrement à zéro le niveau et l'expérience
// stockés dans l'item (tag GunData). Les « Upgrade Points » sont calculés à partir du niveau,
// ils tombent donc aussi à 0. Les perks déjà améliorées sont ramenées au niveau 1.

const SBW_NO_LEVEL_GUNS = ['superbwarfare:bocek']

function sbwStripLevels(stack) {
  if (stack.isEmpty() || SBW_NO_LEVEL_GUNS.indexOf(String(stack.id)) < 0) return false
  const tag = stack.getTag()
  if (!tag) return false
  let changed = false

  if (tag.contains('GunData')) {
    const gun = tag.getCompound('GunData')
    if (gun.getInt('Level') !== 0) { gun.putInt('Level', 0); changed = true }
    if (gun.getDouble('Exp') !== 0) { gun.putDouble('Exp', 0); changed = true }
  }

  if (tag.contains('Perks')) {
    const perks = tag.getCompound('Perks')
    const keys = perks.getAllKeys().toArray()
    for (let k = 0; k < keys.length; k++) {
      const type = keys[k]
      // Format actuel : liste de {Name, Level} (id 9) ; ancien format : un seul compound (id 10)
      if (perks.contains(type, 9)) {
        const list = perks.getList(type, 10)
        for (let i = 0; i < list.size(); i++) {
          const p = list.getCompound(i)
          if (p.getShort('Level') > 1) { p.putShort('Level', 1); changed = true }
        }
      } else if (perks.contains(type, 10)) {
        const p = perks.getCompound(type)
        if (p.getShort('Level') > 1) { p.putShort('Level', 1); changed = true }
      }
    }
  }
  return changed
}

PlayerEvents.tick(event => {
  const player = event.player
  if (!player || player.age % 10 !== 0) return
  const inv = player.inventory
  let changed = false
  for (let i = 0; i < inv.getContainerSize(); i++) {
    if (sbwStripLevels(inv.getItem(i))) changed = true
  }
  if (changed) inv.setChanged()
})
