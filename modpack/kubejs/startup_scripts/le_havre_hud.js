// ========================================================
// LE HAVRE // HUD TACTIQUE UNIVERSEL POUR TOUTES LES TABLES
// Palette et ergonomie inspirées de "LE HAVRE B.A.S.E. v1.0.0"
// Client-side rendering via ForgeEvents (KubeJS Startup)
// ========================================================

if (Platform.isClientEnvironment()) {
    (function initLeHavreTableHud() {
        const Minecraft = Java.loadClass('net.minecraft.client.Minecraft');
        const ResourceLocation = Java.loadClass('net.minecraft.resources.ResourceLocation');
        const Component = Java.loadClass('net.minecraft.network.chat.Component');
        const Style = Java.loadClass('net.minecraft.network.chat.Style');
        const RenderSystem = Java.loadClass('com.mojang.blaze3d.systems.RenderSystem');
        const GuiGraphicsClass = Java.loadClass('net.minecraft.client.gui.GuiGraphics');
        const FontClass = Java.loadClass('net.minecraft.client.gui.Font');
        const FormattedTextClass = Java.loadClass('net.minecraft.network.chat.FormattedText');
        const JInteger = Java.loadClass('java.lang.Integer');
        const JBoolean = Java.loadClass('java.lang.Boolean');

        function resolveMethod(cls, names, paramTypes) {
            for (let i = 0; i < names.length; i++) {
                try {
                    return cls.__javaObject__.getMethod(names[i], paramTypes);
                } catch (e) {}
            }
            return null;
        }

        const DRAW_STRING_METHOD = resolveMethod(
            GuiGraphicsClass,
            ['m_280614_', 'drawString'],
            [FontClass.__javaObject__, Component.__javaObject__, JInteger.TYPE, JInteger.TYPE, JInteger.TYPE, JBoolean.TYPE]
        );
        const FONT_WIDTH_METHOD = resolveMethod(
            FontClass,
            ['m_92852_', 'width'],
            [FormattedTextClass.__javaObject__]
        );

        const TEX_PANEL_MAIN     = new ResourceLocation('lehavre', 'textures/gui/panel_main.png');
        const TEX_PANEL_CARD     = new ResourceLocation('lehavre', 'textures/gui/panel_card.png');
        const TEX_PANEL_EMERALD  = new ResourceLocation('lehavre', 'textures/gui/panel_card_emerald.png');
        const TEX_SLOT_SOCKET    = new ResourceLocation('lehavre', 'textures/gui/slot_socket.png');
        const TEX_SLOT_HOVER     = new ResourceLocation('lehavre', 'textures/gui/slot_hover.png');
        const TEX_BADGE_EMERALD  = new ResourceLocation('lehavre', 'textures/gui/badge_emerald.png');
        const TEX_BADGE_AMBER    = new ResourceLocation('lehavre', 'textures/gui/badge_amber.png');
        const TEX_HEADER_BAR     = new ResourceLocation('lehavre', 'textures/gui/header_bar.png');

        const FONT_HUD  = new ResourceLocation('lehavre', 'hud');
        const FONT_MONO = new ResourceLocation('lehavre', 'mono');

        function argb(a, r, g, b) {
            return ((a & 0xFF) << 24) | ((r & 0xFF) << 16) | ((g & 0xFF) << 8) | (b & 0xFF);
        }

        // Palette officielle du Launcher Le Havre (src/index.css & App.jsx)
        const C_OUTER_BG      = argb(242, 8, 11, 15);     // #080b0f
        const C_PANEL_TOP     = argb(255, 24, 30, 39);    // #181e27
        const C_PANEL_BOT     = argb(255, 17, 21, 28);    // #11151c
        const C_HEADER_BAR    = argb(255, 13, 18, 26);    // #0d121a
        const C_SUBCARD       = argb(255, 11, 15, 21);    // #0b0f15
        const C_BORDER        = argb(255, 41, 52, 68);    // #293444
        const C_BORDER_SUB    = argb(255, 30, 39, 54);    // #1e2736

        const C_AMBER         = argb(255, 245, 158, 11);  // #f59e0b
        const C_AMBER_LIGHT   = argb(255, 251, 191, 36);  // #fbbf24
        const C_AMBER_BG      = argb(46, 245, 158, 11);   // rgba(245,158,11,0.18)
        const C_AMBER_GLOW    = argb(28, 245, 158, 11);   // halo subtil
        const C_AMBER_BD      = argb(255, 146, 64, 14);   // #92400e

        const C_EMERALD       = argb(255, 16, 185, 129);  // #10b981
        const C_EMERALD_TXT   = argb(255, 52, 211, 153);  // #34d399
        const C_EMERALD_BG    = argb(255, 6, 46, 34);     // #062e22
        const C_EMERALD_BD    = argb(255, 6, 95, 70);     // #065f46

        const C_RED_TXT       = argb(255, 248, 113, 113); // #f87171
        const C_RED_BG        = argb(255, 69, 18, 18);    // #451212
        const C_RED_BD        = argb(255, 153, 27, 27);   // #991b1b

        const C_TEXT          = argb(255, 229, 231, 235); // #e5e7eb
        const C_TEXT_MUTED    = argb(255, 156, 163, 175); // #9ca3af
        const C_TEXT_DIM      = argb(255, 107, 114, 128); // #6b7280
        const C_TINT_WORK     = argb(115, 8, 11, 15);     // Voile sombre pour tables vanilla à animations
        const C_RADAR_GRID    = argb(14, 245, 158, 11);   // Grille radar subtile du launcher
        const C_SCANLINE      = argb(22, 0, 0, 0);        // Lignes CRT subtiles
        const C_METAL_SPEC    = argb(18, 255, 255, 255);  // Biseau haut métallique (.panel-metal)

        let loggedBgError = false;
        let loggedFgError = false;

        function fillRect(g, x, y, w, h, color) {
            if (w <= 0 || h <= 0) return;
            g.fill(x | 0, y | 0, (x + w) | 0, (y + h) | 0, color);
        }

        function drawBorder(g, x, y, w, h, color) {
            if (w <= 1 || h <= 1) return;
            fillRect(g, x, y, w, 1, color);
            fillRect(g, x, y + h - 1, w, 1, color);
            fillRect(g, x, y, 1, h, color);
            fillRect(g, x + w - 1, y, 1, h, color);
        }

        function drawChamferBorder(g, x, y, w, h, color) {
            if (w <= 3 || h <= 3) return;
            fillRect(g, x + 1, y, w - 2, 1, color);
            fillRect(g, x + 1, y + h - 1, w - 2, 1, color);
            fillRect(g, x, y + 1, 1, h - 2, color);
            fillRect(g, x + w - 1, y + 1, 1, h - 2, color);
        }

        function drawTechPattern(g, x, y, w, h) {
            // Grille radar 16px + scanlines 4px inspirées de index.css
            for (let gx = x + 12; gx < x + w - 2; gx += 16) {
                fillRect(g, gx, y + 1, 1, h - 2, C_RADAR_GRID);
            }
            for (let gy = y + 12; gy < y + h - 2; gy += 16) {
                fillRect(g, x + 1, gy, w - 2, 1, C_RADAR_GRID);
            }
            for (let sy = y + 2; sy < y + h - 2; sy += 4) {
                fillRect(g, x + 1, sy, w - 2, 1, C_SCANLINE);
            }
        }

        function drawHazardBar(g, x, y, w) {
            for (let hx = x; hx < x + w - 2; hx += 8) {
                let seg = Math.min(4, (x + w) - hx);
                fillRect(g, hx, y, seg, 2, C_AMBER);
            }
        }

        function blitTex(g, tex, x, y, w, h, texW, texH) {
            RenderSystem.enableBlend();
            RenderSystem.defaultBlendFunc();
            g.blit(tex, x | 0, y | 0, w | 0, h | 0, 0.0, 0.0, texW, texH, texW, texH);
        }

        function makeText(text, fontLoc) {
            let str = String(text == null ? '' : text);
            try {
                let targetFont = fontLoc || FONT_HUD;
                return Component.literal(str).withStyle(Style.EMPTY.withFont(targetFont));
            } catch (e) {
                return Component.literal(str);
            }
        }

        function drawCard(g, x, y, w, h, amberTopGlow) {
            blitTex(g, TEX_PANEL_CARD, x - 3, y - 3, w + 6, h + 6, 320, 256);
            if (amberTopGlow) {
                let glowW = Math.max(12, (w * 0.58) | 0);
                let glowX = (x + ((w - glowW) / 2)) | 0;
                fillRect(g, glowX, y, glowW, 1, C_AMBER);
            }
        }

        function drawComponentString(g, font, comp, x, y, color, shadow) {
            if (DRAW_STRING_METHOD) {
                DRAW_STRING_METHOD.invoke(g, [font, comp, JInteger.valueOf(x | 0), JInteger.valueOf(y | 0), JInteger.valueOf(color | 0), JBoolean.valueOf(!!shadow)]);
            }
        }

        function fontWidth(font, comp) {
            if (!comp) return 0;
            if (FONT_WIDTH_METHOD) {
                return Number(FONT_WIDTH_METHOD.invoke(font, [comp]));
            }
            return String(comp.getString()).length * 6;
        }

        function drawScaledText(g, font, text, x, y, scale, color, shadow, fontLoc) {
            let pose = g.pose();
            pose.pushPose();
            try {
                pose.translate(x, y, 0);
                pose.scale(scale, scale, 1.0);
                drawComponentString(g, font, makeText(text, fontLoc), 0, 0, color | 0, !!shadow);
            } finally {
                pose.popPose();
            }
        }

        function drawBadge(g, font, label, x, y, bgCol, bdCol, txtCol, scale, customH) {
            let sc = scale || 0.72;
            let comp = makeText(label, FONT_MONO);
            let tw = Math.ceil(fontWidth(font, comp) * sc);
            let bw = tw + 10;
            let bh = customH || 11;
            let tex = (bdCol === C_EMERALD_BD) ? TEX_BADGE_EMERALD : TEX_BADGE_AMBER;
            blitTex(g, tex, x - 1, y - 1, bw + 2, bh + 2, 160, 44);
            drawScaledText(g, font, label, x + 5, y + 2, sc, txtCol, false, FONT_MONO);
            return bw;
        }

        function getBadgeWidth(font, label, scale) {
            return Math.ceil(fontWidth(font, makeText(label, FONT_MONO)) * (scale || 0.72)) + 10;
        }

        function stripColors(str) {
            return String(str || '').replace(/\u00a7./g, '').trim();
        }

        function getTableProfile(screen) {
            let cls = String(screen.getClass().getName());
            let rawTitle = screen.getTitle() ? String(screen.getTitle().getString()) : '';
            let cleanTitle = stripColors(rawTitle);

            // 1. Tables personnalisées du serveur Le Havre (ContainerScreen / KubeJSScreen)
            if (cls.endsWith('.ContainerScreen') || cls.endsWith('.KubeJSScreen')) {
                if (cleanTitle.indexOf('Table Médicale') !== -1) {
                    let match = cleanTitle.match(/\((\d+\/\d+)\)/);
                    return {
                        mode: 'custom_full',
                        kind: 'medicine',
                        header: 'TABLE MÉDICALE',
                        sub: match ? 'TIER ' + match[1] : 'SOINS RP',
                        status: 'EN LIGNE',
                        badge: 'MÉDICAL',
                        directives: [
                            { tag: 'URGENT', bg: C_RED_BG, bd: C_RED_BD, txt: C_RED_TXT, title: 'Accréditation RP requise', desc: 'Tiers 1 à 5 selon formation.' },
                            { tag: 'DIRECTIVE', bg: C_AMBER_BG, bd: C_AMBER_BD, txt: C_AMBER_LIGHT, title: 'Synthèse & Composants', desc: 'Utilisez Labo ou Armoire.' },
                            { tag: 'SYSTÈME', bg: C_EMERALD_BG, bd: C_EMERALD_BD, txt: C_EMERALD_TXT, title: 'Dossier médical actif', desc: 'Cliquez pour fabriquer.' }
                        ]
                    };
                }
                if (cleanTitle.indexOf('Laboratoire') !== -1) {
                    let match = cleanTitle.match(/\((\d+\/\d+)\)/);
                    return {
                        mode: 'custom_full',
                        kind: 'lab',
                        header: 'LABORATOIRE',
                        sub: match ? 'UNITÉ ' + match[1] : 'SYNTHÈSE',
                        status: 'OPÉRATIONNEL',
                        badge: 'CHIMIE',
                        directives: [
                            { tag: 'URGENT', bg: C_RED_BG, bd: C_RED_BD, txt: C_RED_TXT, title: 'Manipulation stérile', desc: 'Transformez vos matériaux.' },
                            { tag: 'DIRECTIVE', bg: C_AMBER_BG, bd: C_AMBER_BD, txt: C_AMBER_LIGHT, title: '3 Modules actifs', desc: 'Synthèse, Chimie, Seringues.' },
                            { tag: 'SYSTÈME', bg: C_EMERALD_BG, bd: C_EMERALD_BD, txt: C_EMERALD_TXT, title: 'Pack matériaux prêt', desc: 'Accès rapide en haut.' }
                        ]
                    };
                }
                if (cleanTitle.indexOf('Armoire') !== -1) {
                    let match = cleanTitle.match(/\((\d+\/\d+)\)/);
                    return {
                        mode: 'custom_full',
                        kind: 'armoire',
                        header: 'ARMOIRE MÉDICALE',
                        sub: match ? 'LOT ' + match[1] : 'RÉSERVE',
                        status: 'OUVERT',
                        badge: 'STOCK',
                        directives: [
                            { tag: 'DIRECTIVE', bg: C_AMBER_BG, bd: C_AMBER_BD, txt: C_AMBER_LIGHT, title: 'Réserve de composants', desc: 'Clic pour obtenir un lot.' },
                            { tag: 'SYSTÈME', bg: C_EMERALD_BG, bd: C_EMERALD_BD, txt: C_EMERALD_TXT, title: 'Ravitaillement libre', desc: '2 sections disponibles.' }
                        ]
                    };
                }
                if (cleanTitle.indexOf('Table Magique') !== -1) {
                    return {
                        mode: 'custom_full',
                        kind: 'magic',
                        header: 'TABLE MAGIQUE',
                        sub: 'FORGE SPÉCIALE',
                        status: 'ACTIF',
                        badge: 'FORGE',
                        directives: [
                            { tag: 'DIRECTIVE', bg: C_AMBER_BG, bd: C_AMBER_BD, txt: C_AMBER_LIGHT, title: 'Recette Acier Flamboyant', desc: '1 Fer + 1 Poudre de Blaze.' },
                            { tag: 'SYSTÈME', bg: C_EMERALD_BG, bd: C_EMERALD_BD, txt: C_EMERALD_TXT, title: 'Matrice prête', desc: 'Cliquez le résultat à droite.' }
                        ]
                    };
                }
                if (cleanTitle.indexOf('[LE HAVRE]') !== -1) {
                    return {
                        mode: 'custom_full',
                        kind: 'generic_lh',
                        header: cleanTitle.replace('[LE HAVRE]', '').trim().slice(0, 18).toUpperCase() || 'TERMINAL',
                        sub: 'TERMINAL',
                        status: 'EN LIGNE',
                        badge: 'SYSTÈME',
                        directives: [
                            { tag: 'SYSTÈME', bg: C_EMERALD_BG, bd: C_EMERALD_BD, txt: C_EMERALD_TXT, title: 'Console Le Havre', desc: 'Interface synchronisée.' }
                        ]
                    };
                }
                return null;
            }

            // 2. Toutes les tables vanilla / moddées (Établi, Forge, Enclume, Alambic, etc.)
            const WORKTABLES = {
                'net.minecraft.client.gui.screens.inventory.CraftingScreen': {
                    mode: 'crafting_full', kind: 'crafting', header: 'ÉTABLI // ATELIER', sub: 'ASSEMBLAGE', status: 'ACTIF', badge: 'ATELIER'
                },
                'net.minecraft.client.gui.screens.inventory.SmithingScreen': {
                    mode: 'worktable_framed', kind: 'smithing', header: 'TABLE DE FORGERON', sub: 'ALLIAGES', status: 'ACTIF', badge: 'FORGE'
                },
                'net.minecraft.client.gui.screens.inventory.AnvilScreen': {
                    mode: 'worktable_framed', kind: 'anvil', header: 'ENCLUME // RÉPARATION', sub: 'OUTILLAGE', status: 'ACTIF', badge: 'FORGE'
                },
                'net.minecraft.client.gui.screens.inventory.BrewingStandScreen': {
                    mode: 'worktable_framed', kind: 'brewing', header: 'ALAMBIC // ALCHIMIE', sub: 'DISTILLATION', status: 'ACTIF', badge: 'CHIMIE'
                },
                'net.minecraft.client.gui.screens.inventory.EnchantmentScreen': {
                    mode: 'worktable_framed', kind: 'enchant', header: 'TABLE D\'ENCHANTEMENT', sub: 'RUNES', status: 'ACTIF', badge: 'ARCANE'
                },
                'net.minecraft.client.gui.screens.inventory.StonecutterScreen': {
                    mode: 'worktable_framed', kind: 'stonecutter', header: 'TAILLEUR DE PIERRE', sub: 'USINAGE', status: 'ACTIF', badge: 'ATELIER'
                },
                'net.minecraft.client.gui.screens.inventory.CartographyTableScreen': {
                    mode: 'worktable_framed', kind: 'cartography', header: 'TABLE DE CARTOGRAPHIE', sub: 'RELEVÉS', status: 'ACTIF', badge: 'CARTE'
                },
                'net.minecraft.client.gui.screens.inventory.LoomScreen': {
                    mode: 'worktable_framed', kind: 'loom', header: 'MÉTIER À TISSER', sub: 'TEXTILE', status: 'ACTIF', badge: 'ATELIER'
                },
                'net.minecraft.client.gui.screens.inventory.GrindstoneScreen': {
                    mode: 'worktable_framed', kind: 'grindstone', header: 'MEULE // ENTRETIEN', sub: 'AFFÛTAGE', status: 'ACTIF', badge: 'FORGE'
                },
                'net.minecraft.client.gui.screens.inventory.FurnaceScreen': {
                    mode: 'worktable_framed', kind: 'furnace', header: 'FOURNEAU // FUSION', sub: 'THERMIQUE', status: 'ACTIF', badge: 'FOUR'
                },
                'net.minecraft.client.gui.screens.inventory.BlastFurnaceScreen': {
                    mode: 'worktable_framed', kind: 'blast', header: 'HAUT-FOURNEAU', sub: 'MÉTALLURGIE', status: 'ACTIF', badge: 'FOUR'
                },
                'net.minecraft.client.gui.screens.inventory.SmokerScreen': {
                    mode: 'worktable_framed', kind: 'smoker', header: 'FUMOIR // RATIONS', sub: 'VIVRES', status: 'ACTIF', badge: 'CUISINE'
                },
                'vectorwing.farmersdelight.client.gui.CookingPotScreen': {
                    mode: 'worktable_framed', kind: 'cooking', header: 'MARMITE // RATIONS', sub: 'VIVRES', status: 'ACTIF', badge: 'CUISINE'
                }
            };

            let wt = WORKTABLES[cls];
            if (!wt) return null;
            return {
                mode: wt.mode,
                kind: wt.kind,
                header: wt.header,
                sub: wt.sub,
                status: wt.status,
                badge: wt.badge,
                directives: [
                    { tag: 'DIRECTIVE', bg: C_AMBER_BG, bd: C_AMBER_BD, txt: C_AMBER_LIGHT, title: wt.header, desc: 'Poste de travail actif.' },
                    { tag: 'SYSTÈME', bg: C_EMERALD_BG, bd: C_EMERALD_BD, txt: C_EMERALD_TXT, title: 'Accès Laboratoire', desc: 'Shift+Clic sur Établi/Enclume.' }
                ]
            };
        }

        function drawLeftWing(g, font, mc, profile, x, y, h) {
            let w = 126;
            // Carte 1 : LIAISON DU REFUGE // LE HAVRE
            let c1H = 78;
            drawCard(g, x, y, w, c1H, true);
            fillRect(g, x + 6, y + 6, 4, 4, C_AMBER);
            drawScaledText(g, font, 'LIAISON DU REFUGE', x + 13, y + 5, 0.72, C_TEXT, false);
            drawScaledText(g, font, '[SYNC]', x + w - 28, y + 5, 0.68, C_TEXT_MUTED, false);
            fillRect(g, x + 5, y + 15, w - 10, 1, C_BORDER_SUB);

            // Sous-boîte Signal Réseau
            let pingMs = 1;
            let onlineCount = 1;
            try {
                let conn = mc.getConnection();
                if (conn) {
                    onlineCount = conn.getListedOnlinePlayers().size();
                    if (mc.player) {
                        let pInfo = conn.getPlayerInfo(mc.player.getUUID());
                        if (pInfo) pingMs = Math.max(1, pInfo.getLatency());
                    }
                }
            } catch (e) {}

            fillRect(g, x + 6, y + 19, w - 12, 22, C_SUBCARD);
            drawBorder(g, x + 6, y + 19, w - 12, 22, C_BORDER_SUB);
            fillRect(g, x + 10, y + 25, 10, 10, C_EMERALD_BG);
            drawBorder(g, x + 10, y + 25, 10, 10, C_EMERALD_BD);
            fillRect(g, x + 13, y + 28, 4, 4, C_EMERALD);
            drawScaledText(g, font, 'SIGNAL RÉSEAU', x + 24, y + 23, 0.65, C_TEXT_MUTED, false);
            drawScaledText(g, font, 'EN LIGNE (' + pingMs + ' ms)', x + 24, y + 31, 0.68, C_EMERALD_TXT, false);

            // Sous-boîte Population / Poste
            fillRect(g, x + 6, y + 44, w - 12, 22, C_SUBCARD);
            drawBorder(g, x + 6, y + 44, w - 12, 22, C_BORDER_SUB);
            fillRect(g, x + 10, y + 50, 10, 10, C_AMBER_BG);
            drawBorder(g, x + 10, y + 50, 10, 10, C_AMBER_BD);
            fillRect(g, x + 13, y + 53, 4, 4, C_AMBER);
            drawScaledText(g, font, 'POPULATION', x + 24, y + 48, 0.65, C_TEXT_MUTED, false);
            drawScaledText(g, font, onlineCount + ' / 50 SURVIVANTS', x + 24, y + 56, 0.68, C_AMBER_LIGHT, false);

            drawScaledText(g, font, 'FORGE 1.20.1', x + w - 48, y + c1H - 9, 0.62, C_AMBER, false);
            drawScaledText(g, font, 'FRÉQ: 142.85 MHz', x + 6, y + c1H - 9, 0.62, C_TEXT_DIM, false);

            // Carte 2 : JOURNAL / DIRECTIVES (si hauteur suffisante)
            let c2Y = y + c1H + 6;
            let c2H = h - c1H - 6;
            if (c2H >= 64) {
                drawCard(g, x, c2Y, w, c2H, false);
                fillRect(g, x + 6, c2Y + 6, 4, 4, C_AMBER);
                drawScaledText(g, font, 'DIRECTIVES // LOG', x + 13, c2Y + 5, 0.72, C_TEXT, false);
                fillRect(g, x + 5, c2Y + 15, w - 10, 1, C_BORDER_SUB);

                let dirs = profile.directives || [];
                let dy = c2Y + 19;
                for (let i = 0; i < dirs.length; i++) {
                    if (dy + 31 > c2Y + c2H - 4) break;
                    let d = dirs[i];
                    fillRect(g, x + 6, dy, w - 12, 29, C_SUBCARD);
                    drawBorder(g, x + 6, dy, w - 12, 29, C_BORDER_SUB);
                    drawBadge(g, font, d.tag, x + 9, dy + 3, d.bg, d.bd, d.txt, 0.60);
                    drawScaledText(g, font, d.title.slice(0, 23), x + 9, dy + 15, 0.64, C_TEXT, false);
                    drawScaledText(g, font, d.desc.slice(0, 25), x + 9, dy + 22, 0.58, C_TEXT_MUTED, false);
                    dy += 32;
                }
            }
        }

        function drawRightWing(g, font, mc, profile, x, y, h) {
            let w = 126;
            // Carte 1 : MATRICULE DU SURVIVANT
            let c1H = 82;
            drawCard(g, x, y, w, c1H, true);
            fillRect(g, x + 6, y + 6, 4, 4, C_AMBER);
            drawScaledText(g, font, 'MATRICULE', x + 13, y + 5, 0.72, C_TEXT, false);
            let verifW = getBadgeWidth(font, '✔ VÉRIFIÉ', 0.62);
            drawBadge(g, font, '✔ VÉRIFIÉ', x + w - verifW - 4, y + 3, C_EMERALD_BG, C_EMERALD_BD, C_EMERALD_TXT, 0.62, 9);
            fillRect(g, x + 5, y + 16, w - 10, 1, C_BORDER_SUB);

            // Tête du joueur + infos
            let pName = mc.player ? String(mc.player.getName().getString()) : 'Survivant';
            fillRect(g, x + 7, y + 21, 24, 24, C_SUBCARD);
            drawBorder(g, x + 7, y + 21, 24, 24, C_AMBER_BD);
            try {
                if (mc.player) {
                    let skin = mc.player.getSkinTextureLocation();
                    g.blit(skin, (x + 9) | 0, (y + 23) | 0, 20, 20, 8.0, 8.0, 8, 8, 64, 64);
                    g.blit(skin, (x + 9) | 0, (y + 23) | 0, 20, 20, 40.0, 8.0, 8, 8, 64, 64);
                }
            } catch (e) {}

            // Point vert en ligne sur l'avatar
            fillRect(g, x + 27, y + 41, 5, 5, C_EMERALD);

            drawScaledText(g, font, pName.slice(0, 15), x + 36, y + 22, 0.80, C_TEXT, false);
            drawScaledText(g, font, 'POSTE: ' + profile.badge, x + 36, y + 32, 0.64, C_AMBER_LIGHT, false);

            // Barre de santé du survivant
            let hp = 20;
            let maxHp = 20;
            try {
                if (mc.player) {
                    hp = Math.round(mc.player.getHealth());
                    maxHp = Math.max(1, Math.round(mc.player.getMaxHealth()));
                }
            } catch (e) {}
            let ratio = Math.max(0, Math.min(1, hp / maxHp));
            drawScaledText(g, font, 'SANTÉ: ' + hp + ' / ' + maxHp + ' PV', x + 7, y + 51, 0.65, C_TEXT_MUTED, false);
            fillRect(g, x + 7, y + 60, w - 14, 6, C_SUBCARD);
            drawBorder(g, x + 7, y + 60, w - 14, 6, C_BORDER_SUB);
            let barCol = ratio > 0.5 ? C_EMERALD : (ratio > 0.25 ? C_AMBER : C_RED_TXT);
            fillRect(g, x + 8, y + 61, Math.max(0, ((w - 16) * ratio) | 0), 4, barCol);

            drawScaledText(g, font, 'ZONE: RETRANCHEMENT', x + 7, y + 70, 0.60, C_TEXT_DIM, false);

            // Carte 2 : DÉPLOIEMENT & STATUT (bas droite comme dans le launcher)
            let c2Y = y + c1H + 6;
            let c2H = h - c1H - 6;
            if (c2H >= 48) {
                drawCard(g, x, c2Y, w, c2H, true);
                fillRect(g, x + 6, c2Y + 6, 4, 4, C_AMBER);
                drawScaledText(g, font, 'STATUT TERMINAL', x + 13, c2Y + 5, 0.70, C_TEXT, false);
                fillRect(g, x + 5, c2Y + 15, w - 10, 1, C_BORDER_SUB);

                // Bannière verte style "SURVIVANT DÉPLOYÉ SUR LE HAVRE"
                let boxH = Math.min(34, c2H - 24);
                let boxY = c2Y + 20;
                blitTex(g, TEX_PANEL_EMERALD, x + 5, boxY - 2, w - 10, boxH + 4, 320, 128);
                drawScaledText(g, font, 'SURVIVANT DÉPLOYÉ', x + 14, boxY + 6, 0.68, C_EMERALD_TXT, false);
                if (boxH >= 26) {
                    drawScaledText(g, font, 'SUR LE HAVRE', x + 26, boxY + 16, 0.68, C_EMERALD_TXT, false);
                }
                if (c2H >= 74) {
                    drawScaledText(g, font, 'MODULE: ' + profile.header.slice(0, 16), x + 7, c2Y + c2H - 12, 0.60, C_TEXT_MUTED, false);
                }
            }
        }

        function drawSlotSocket(g, sx, sy, isHovered, accentCol) {
            blitTex(g, isHovered ? TEX_SLOT_HOVER : TEX_SLOT_SOCKET, sx - 2, sy - 2, 20, 20, 64, 64);
            if (!isHovered && accentCol && accentCol !== C_BORDER) {
                drawBorder(g, sx - 1, sy - 1, 18, 18, accentCol);
            }
        }

        function drawCustomTableInterior(g, screen, profile, gx, gy, gw, gh) {
            let menu = screen.getMenu();
            let hovered = screen.getSlotUnderMouse();
            let slots = menu.slots;
            let invBorderY = gh - 84;

            // Remplace le fond gris vanilla (generic_54.png) par la carte métal Le Havre (100% opaque)
            fillRect(g, gx, gy, gw, gh, argb(255, 14, 18, 25));
            drawCard(g, gx, gy, gw, gh, true);

            // Zone carte supérieure des crafts / commandes
            fillRect(g, gx + 5, gy + 16, gw - 10, invBorderY - 28, C_SUBCARD);
            drawBorder(g, gx + 5, gy + 16, gw - 10, invBorderY - 28, C_BORDER_SUB);

            // Zone carte basse de l'inventaire du joueur
            fillRect(g, gx + 5, gy + invBorderY - 1, gw - 10, gh - invBorderY - 4, C_SUBCARD);
            drawBorder(g, gx + 5, gy + invBorderY - 1, gw - 10, gh - invBorderY - 4, C_BORDER_SUB);

            // Ligne de séparation au-dessus de la hotbar
            fillRect(g, gx + 8, gy + gh - 27, gw - 16, 1, C_BORDER_SUB);

            // Dessiner les alvéoles des slots
            for (let i = 0; i < slots.size(); i++) {
                let s = slots.get(i);
                let sx = gx + s.x;
                let sy = gy + s.y;
                let isPlayerSlot = s.y >= invBorderY;
                let isHovered = (hovered === s);

                if (!isPlayerSlot && !s.hasItem()) {
                    // Les slots décoratifs vides restent fondus dans la carte sombre
                    continue;
                }

                let tabFill = null;
                let tabBorder = null;
                if (!isPlayerSlot && s.hasItem()) {
                    let itemName = '';
                    try {
                        itemName = String(s.getItem().getDisplayName().getString());
                    } catch (e) {}

                    // Onglets Tiers / Pages actifs (▶) ou débloqués (✔)
                    if (itemName.indexOf('▶') !== -1 && (profile.kind === 'medicine' || profile.kind === 'lab' || profile.kind === 'armoire') && (s.y === 36 || s.y === 108)) {
                        tabFill = C_AMBER_BG;
                        tabBorder = C_AMBER;
                    } else if (itemName.indexOf('✔') !== -1 && (s.y === 36 || s.y === 108)) {
                        tabFill = C_EMERALD_BG;
                        tabBorder = C_EMERALD_BD;
                    } else if (profile.kind === 'magic' && i === 14) {
                        tabBorder = C_AMBER;
                    }
                }

                if (tabFill) {
                    fillRect(g, sx - 1, sy - 1, 18, 18, tabFill);
                    drawBorder(g, sx - 1, sy - 1, 18, 18, isHovered ? C_AMBER : tabBorder);
                } else {
                    drawSlotSocket(g, sx, sy, isHovered, tabBorder);
                }
            }
        }

        function drawCraftingFullInterior(g, font, screen, gx, gy, gw, gh) {
            let menu = screen.getMenu();
            let hovered = screen.getSlotUnderMouse();
            let slots = menu.slots;
            let invBorderY = gh - 84;

            fillRect(g, gx, gy, gw, gh, argb(255, 14, 18, 25));
            drawCard(g, gx, gy, gw, gh, true);

            // Carte zone craft
            fillRect(g, gx + 5, gy + 15, gw - 10, invBorderY - 26, C_SUBCARD);
            drawBorder(g, gx + 5, gy + 15, gw - 10, invBorderY - 26, C_BORDER_SUB);

            // Carte inventaire
            fillRect(g, gx + 5, gy + invBorderY - 1, gw - 10, gh - invBorderY - 4, C_SUBCARD);
            drawBorder(g, gx + 5, gy + invBorderY - 1, gw - 10, gh - invBorderY - 4, C_BORDER_SUB);
            fillRect(g, gx + 8, gy + gh - 27, gw - 16, 1, C_BORDER_SUB);

            for (let i = 0; i < slots.size(); i++) {
                let s = slots.get(i);
                let isResult = (i === 0);
                drawSlotSocket(g, gx + s.x, gy + s.y, hovered === s, isResult ? C_AMBER : C_BORDER);
            }

            // Flèche ambre stylisée entre la grille 3x3 et le résultat
            let ax = gx + 91;
            let ay = gy + 39;
            fillRect(g, ax, ay + 3, 14, 2, C_AMBER);
            fillRect(g, ax + 11, ay + 1, 3, 6, C_AMBER);
            fillRect(g, ax + 14, ay + 3, 2, 2, C_AMBER_LIGHT);
        }

        function drawWorktableFramedInterior(g, screen, gx, gy, gw, gh) {
            let menu = screen.getMenu();
            let hovered = screen.getSlotUnderMouse();
            let slots = menu.slots;

            // Assombrit la surface grise vanilla tout en préservant les flammes/flèches/champs
            fillRect(g, gx, gy, gw, gh, C_TINT_WORK);
            drawBorder(g, gx, gy, gw, gh, C_BORDER);
            fillRect(g, gx + 20, gy, gw - 40, 1, C_AMBER);

            for (let i = 0; i < slots.size(); i++) {
                let s = slots.get(i);
                let sx = gx + s.x;
                let sy = gy + s.y;
                let bd = (hovered === s) ? C_AMBER : C_BORDER;
                drawBorder(g, sx - 1, sy - 1, 18, 18, bd);
                if (hovered === s) {
                    fillRect(g, sx, sy, 16, 16, C_AMBER_BG);
                }
            }
        }

        // ==========================================
        // EVENT 1 : ARRIÈRE-PLAN HUD (AVANT ITEMS)
        // ==========================================
        ForgeEvents.onEvent('net.minecraftforge.client.event.ContainerScreenEvent$Render$Background', event => {
            try {
                let screen = event.getContainerScreen();
                let profile = getTableProfile(screen);
                if (!profile) return;
                try { screen.slotColor = 0; } catch (e) {}

                let g = event.getGuiGraphics();
                let mc = Minecraft.getInstance();
                let font = mc.font;

                let gx = screen.getGuiLeft();
                let gy = screen.getGuiTop();
                let gw = screen.getXSize();
                let gh = screen.getYSize();
                let sw = screen.width;
                let sh = screen.height;

                // 1. Châssis extérieur du terminal Le Havre (texture HD + ombre douce)
                let hasTopBar = gy >= 22;
                let outerX = gx - 8;
                let outerY = hasTopBar ? (gy - 21) : (gy - 6);
                let outerW = gw + 16;
                let outerH = (hasTopBar ? (gh + 27) : (gh + 12)) + ((gy + gh + 16 <= sh) ? 10 : 0);

                blitTex(g, TEX_PANEL_MAIN, outerX - 5, outerY - 5, outerW + 10, outerH + 10, 512, 512);

                // Barre supérieure style "LE HAVRE B.A.S.E. v1.0.0"
                if (hasTopBar) {
                    blitTex(g, TEX_HEADER_BAR, outerX, outerY, outerW, 17, 512, 64);
                    let pulse = (Math.sin(Date.now() / 420) > 0) ? C_AMBER : C_AMBER_LIGHT;
                    fillRect(g, outerX + 6, outerY + 6, 4, 4, pulse);
                    drawScaledText(g, font, 'LE HAVRE', outerX + 14, outerY + 5, 0.78, C_AMBER, false, FONT_HUD);
                    drawScaledText(g, font, 'B.A.S.E. v1.0.0', outerX + 56, outerY + 6, 0.65, C_TEXT_MUTED, false, FONT_MONO);
                    let statusW = getBadgeWidth(font, profile.status, 0.60);
                    drawBadge(g, font, profile.status, outerX + outerW - statusW - 5, outerY + 4, C_EMERALD_BG, C_EMERALD_BD, C_EMERALD_TXT, 0.60, 9);
                }

                // 2. Ailes latérales tactiques (si l'écran est assez large)
                let wingW = 126;
                if (gx >= wingW + 14) {
                    drawLeftWing(g, font, mc, profile, outerX - wingW - 6, outerY, outerH);
                }
                if (outerX + outerW + 6 + wingW + 4 <= sw) {
                    drawRightWing(g, font, mc, profile, outerX + outerW + 6, outerY, outerH);
                }

                // 3. Intérieur de la table
                if (profile.mode === 'custom_full') {
                    drawCustomTableInterior(g, screen, profile, gx, gy, gw, gh);
                } else if (profile.mode === 'crafting_full') {
                    drawCraftingFullInterior(g, font, screen, gx, gy, gw, gh);
                } else {
                    drawWorktableFramedInterior(g, screen, gx, gy, gw, gh);
                }

                // 4. Pied de page du terminal
                if (gy + gh + 16 <= sh) {
                    let footY = gy + gh + 2;
                    drawScaledText(g, font, 'CONSOLE OPÉRATIONNELLE // ' + profile.sub, gx, footY + 1, 0.64, C_TEXT_DIM, false);
                    let ledCol = (Math.sin(Date.now() / 500) > 0) ? C_EMERALD : C_EMERALD_TXT;
                    fillRect(g, gx + gw - 28, footY + 2, 3, 3, ledCol);
                    drawScaledText(g, font, 'SYNC', gx + gw - 22, footY + 1, 0.64, C_EMERALD, false);
                }
            } catch (err) {
                if (!loggedBgError) {
                    loggedBgError = true;
                    console.error('[Le Havre HUD] Erreur rendu Background: ' + err);
                }
            }
        });

        // ==========================================
        // EVENT 2 : EN-TÊTES PROPRES (APRÈS LABELS VANILLA, AVANT TOOLTIPS)
        // ==========================================
        ForgeEvents.onEvent('net.minecraftforge.client.event.ContainerScreenEvent$Render$Foreground', event => {
            try {
                let screen = event.getContainerScreen();
                let profile = getTableProfile(screen);
                if (!profile) return;
                try { screen.slotColor = 0; } catch (e) {}

                let g = event.getGuiGraphics();
                let mc = Minecraft.getInstance();
                let font = mc.font;
                let gw = screen.getXSize();
                let gh = screen.getYSize();

                // NB : Dans ContainerScreenEvent.Render.Foreground, la matrice est déjà translatée à (leftPos, topPos).
                // 1. Recouvrir proprement le titre vanilla (y compris les titres longs comme "• Soins")
                let headerH = (profile.mode === 'worktable_framed') ? 12 : 14;
                let vanillaTitleW = screen.getTitle() ? (fontWidth(font, screen.getTitle()) + 14) : (gw - 4);
                let coverW = Math.max(gw - 4, vanillaTitleW);
                fillRect(g, 2, 1, coverW, headerH + 2, C_OUTER_BG);
                blitTex(g, TEX_HEADER_BAR, 2, 1, gw - 4, headerH + 2, 512, 64);
                fillRect(g, 5, 4, 2, headerH - 4, C_AMBER);

                drawScaledText(g, font, profile.header, 10, 4, 0.76, C_TEXT, false, FONT_HUD);
                let subW = getBadgeWidth(font, profile.sub, 0.60);
                drawBadge(g, font, profile.sub, gw - subW - 4, 3, C_AMBER_BG, C_AMBER_BD, C_AMBER_LIGHT, 0.60, (headerH === 12) ? 9 : 10);

                // 2. Recouvrir proprement le label "Inventaire" (inventoryLabelY = gh - 94)
                let invBarY = gh - 95;
                fillRect(g, 4, invBarY - 1, gw - 8, 12, C_OUTER_BG);
                blitTex(g, TEX_HEADER_BAR, 4, invBarY - 1, gw - 8, 12, 512, 64);
                fillRect(g, 8, invBarY + 3, 3, 4, C_AMBER);
                drawScaledText(g, font, 'INVENTAIRE DU SURVIVANT', 14, invBarY + 2, 0.64, C_TEXT_MUTED, false, FONT_MONO);
            } catch (err) {
                if (!loggedFgError) {
                    loggedFgError = true;
                    console.error('[Le Havre HUD] Erreur rendu Foreground: ' + err);
                }
            }
        });

        console.log('[Le Havre HUD] Interface tactique chargee pour toutes les tables !');
    })();
}
