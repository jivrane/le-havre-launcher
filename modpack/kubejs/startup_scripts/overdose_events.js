// ========================================================
// PONT FORGE EVENTS -> OVERDOSE SYSTEM (startup_scripts)
// ForgeEvents n'est disponible que dans startup_scripts sous KubeJS 1.20.1
// ========================================================

ForgeEvents.onEvent('net.minecraftforge.event.entity.living.LivingEntityUseItemEvent$Finish', event => {
    if (global.onOverdoseUseItemFinish) {
        global.onOverdoseUseItemFinish(event);
    }
});
