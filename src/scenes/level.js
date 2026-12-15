// 关卡场景：运行关卡、驱动相机、把运行时事件接到音效与画面反馈上
import { VIEW_W, VIEW_H, TILE } from '../core/constants.js';
import { CAMERA } from '../data/tuning.js';
import { THEMES } from '../data/themes.js';
import { LEVELS, getLevelById, getLevelIndex } from '../data/levels/index.js';
import { UI } from '../data/palette.js';
import { createCamera } from '../core/camera.js';
import { createLevelRuntime } from '../game/level.js';
import { recordLevelClear } from '../game/progress.js';
import { getCheatEffects } from '../game/cheats.js';
import { applyCheatStats } from '../game/player.js';
import { drawLayer, getVignette, createAmbientParticles, updateAmbientParticles, drawAmbientParticles } from '../render/background.js';
import { drawDecor, drawTiles } from '../render/tiles.js';
import { drawPlayer, drawPlayerGhost, drawEnemies, drawPickups, drawObjects, drawProjectiles, drawDebugBoxes } from '../render/entities.js';
import { drawBoss } from '../render/boss.js';
import { drawVfx, drawBladeTrail } from '../game/vfx.js';
import { drawHUD } from '../ui/hud.js';
import { shadowText } from '../ui/theme.js';
import { createPauseOverlay, createResultsOverlay } from './overlays.js';

export function createLevelScene(g) {
    let L = null;
    let camera = null;
    let theme = null;
    let time = 0;
    let first = true;
    let clearDelay = 0;
    let result = null;
    let flash = 0;
    let flashColor = '#ffffff';
    let deadFade = 0;
    let ambient = [];

    const hooks = {
        jump: ({ double }) => g.audio.sfx(double ? 'doubleJump' : 'jump'),
        land: () => g.audio.sfx('land'),
        dash: () => g.audio.sfx('dash'),
        swing: (a) => g.audio.sfx(a.def.sfx),
        hit: ({ heavy, result }) => {
            const combo = L.player.comboHits || 0;
            const pitch = 1 + Math.min(0.5, combo * 0.04);
            if (heavy) {
                g.audio.sfx('crit', { pitch, volume: 1.2 });
                g.zoom = Math.min(5, (g.zoom || 0) + 3);
            } else {
                g.audio.sfx('hit', { pitch });
            }
            flash = heavy ? 4 : 2;
            flashColor = '#ffffff';
            void result;
        },
        block: () => g.audio.sfx('block'),
        kill: () => g.audio.sfx('kill'),
        hurt: () => {
            g.audio.sfx('hurt');
            flash = 4;
            flashColor = '#ff4d4d';
        },
        death: () => g.audio.sfx('death'),
        coin: () => g.audio.sfx('coin'),
        potion: () => g.audio.sfx('potion'),
        drink: () => g.audio.sfx('drink'),
        checkpoint: () => g.audio.sfx('checkpoint'),
        crystal: () => g.audio.sfx('crystal'),
        spring: () => g.audio.sfx('spring'),
        break: () => g.audio.sfx('break'),
        explode: () => g.audio.sfx('explode'),
        spike: () => {
            g.audio.sfx('spike');
            flash = 4;
            flashColor = '#ff4d4d';
        },
        pogo: () => g.audio.sfx('pogo'),
        weaponBreak: () => g.audio.sfx('weaponBreak'),
        enemyAttack: () => g.audio.sfx('enemyAttack'),
        enemyStunned: () => g.audio.sfx('bossStunned'),
        shake: (mag) => camera.shake(mag, 8),
        respawn: () => {
            first = true;
        },
        bossStart: () => {
            camera.shake(5, 12);
            g.audio.sfx('bossRoar');
            g.audio.playBgm('boss');
            camera.setBounds(L.arena.left, 0, L.arena.right - L.arena.left, Math.max(VIEW_H, L.pixelHeight));
        },
        bossSlam: () => g.audio.sfx('bossSlam'),
        bossStunned: () => g.audio.sfx('bossStunned'),
        bossTeleport: () => g.audio.sfx('bossTeleport'),
        bossKilled: () => {
            g.audio.sfx('clear');
            g.audio.stopBgm();
            camera.setBounds(0, 0, L.pixelWidth, Math.max(VIEW_H, L.pixelHeight));
        },
        clear: () => onClear()
    };

    function onClear() {
        const index = getLevelIndex(L.def.id);
        const seconds = L.time / 60;
        const rec = recordLevelClear(g.progress, {
            levelId: L.def.id,
            time: seconds,
            coins: L.coins,
            crystals: L.crystals,
            deaths: L.deaths,
            levelIndex: index,
            name: g.progress.name
        });
        g.progress.potions = L.potions;
        g.save();
        result = {
            level: L.def,
            time: seconds,
            coins: L.coins,
            crystals: L.crystals.slice(),
            deaths: L.deaths,
            newBest: rec.newBest,
            best: rec.best,
            rank: rec.rank,
            nextIndex: index + 1
        };
        clearDelay = 100;
        if (!L.data.boss) g.audio.sfx('clear');
    }

    const scene = {
        enter({ levelId }) {
            const def = getLevelById(levelId) || LEVELS[0];
            const pr = g.progress;
            const cheatFx = getCheatEffects(pr.cheats);
            const stats = {
                speedLevel: pr.upgrades.speed,
                jumpLevel: pr.upgrades.jump,
                attackLevel: pr.upgrades.attack,
                maxHealthLevel: pr.upgrades.maxHealth,
                weapon: pr.weapon,
                cheats: pr.cheats
            };
            camera = createCamera(VIEW_W, VIEW_H, CAMERA);
            L = createLevelRuntime(def, { stats, potions: pr.potions, shake: pr.settings.shake, on: hooks, cheats: pr.cheats, damageMul: cheatFx.damageMul });
            L.hintTimer = def.id === '1-1' ? 420 : 0;
            camera.setBounds(0, 0, L.pixelWidth, Math.max(VIEW_H, L.pixelHeight));
            camera.snapTo(L.player.body.x + 5, L.player.body.y);
            theme = THEMES[def.theme];
            ambient = createAmbientParticles(theme);
            time = 0;
            first = true;
            clearDelay = 0;
            result = null;
            flash = 0;
            deadFade = 0;
            g.input.setTextMode(false);
            g.audio.playBgm(def.theme);
        },

        restart() {
            scene.enter({ levelId: L.def.id });
        },

        /** 覆盖层（暂停 / 作弊码）关闭后回到这里：把作弊开关同步到当前关卡 --  */
        resume() {
            if (!L) return;
            const cheats = g.progress.cheats || {};
            applyCheatStats(L.player, cheats);
            L.damageMul = getCheatEffects(cheats).damageMul;
            L.cheats = cheats;
        },

        getLevel() {
            return L;
        },

        update() {
            const input = g.input;
            time++;
            if (L.hintTimer > 0) L.hintTimer--;
            if (flash > 0) flash--;
            if (L.springAnim) L.springAnim.t++;

            if (input.wasPressed('pause') && L.state === 'playing' && !result) {
                g.audio.sfx('select');
                g.scenes.push(createPauseOverlay(g, scene));
                return;
            }
            if (input.wasPressed('restart') && g.debug) {
                scene.restart();
                return;
            }

            // 终结慢镜头：每 3 帧推进一次世界，画面仍在渲染
            if (L.slowTimer > 0) {
                L.slowTimer--;
                if (L.slowTimer % 3 === 0) L.update(input);
                else {
                    L.particles.update();
                    L.vfx.update();
                }
            } else {
                L.update(input);
            }
            if (g.zoom) g.zoom = Math.max(0, g.zoom - 0.4);
            deadFade = L.player.dead ? Math.min(1, deadFade + 0.04) : Math.max(0, deadFade - 0.08);

            const p = L.player;
            const b = p.body;
            let target = { x: b.x, y: b.y, w: b.w, h: b.h, facing: p.facing };
            if (L.boss && L.boss.active && !L.boss.dead) {
                const bx = L.boss.body.x + L.boss.body.w / 2;
                const px = b.x + b.w / 2;
                target = { x: px * 0.65 + bx * 0.35 - b.w / 2, y: b.y, w: b.w, h: b.h, facing: 0 };
            }
            camera.update(target, { snap: first });
            first = false;

            if (clearDelay > 0) {
                clearDelay--;
                if (clearDelay === 0) g.scenes.push(createResultsOverlay(g, result));
            }
        },

        drawWorld(g2) {
            const w = g2.world;
            const alpha = g.alpha;
            const camX = camera.renderX(alpha);
            const camY = camera.renderY(alpha);
            const bg = g.backgrounds[L.def.theme];
            w.fillStyle = '#000';
            w.fillRect(0, 0, VIEW_W, VIEW_H);
            w.drawImage(bg.sky, 0, 0);
            drawLayer(w, bg.sun, camX, 0, 0.03, 0);
            drawLayer(w, bg.far, camX, camY, 0.12, 0.05, 0);
            drawLayer(w, bg.mid, camX, camY, 0.3, 0.15, 0);
            // 斜射光束：缓慢漂移 + 呼吸
            w.globalAlpha = 0.55 + Math.sin(time * 0.008) * 0.2;
            w.drawImage(bg.rays, Math.round(-((camX * 0.2 + time * 0.12) % VIEW_W)), 0);
            w.globalAlpha = 1;
            drawLayer(w, bg.near, camX, camY, 0.55, 0.3, 0);
            drawLayer(w, bg.hazeLayer, camX, camY, 0.45, 0.2, 150);

            const tiles = g.sheets.tiles[L.def.theme];
            const decor = g.sheets.decor[L.def.theme];
            drawDecor(w, L, camX, camY, theme, decor, time);
            drawTiles(w, L, camX, camY, theme, tiles);
            drawObjects(w, g.sheets, L, camX, camY, time, alpha, tiles);
            drawPickups(w, g.sheets, L, camX, camY, time);
            drawEnemies(w, g.sheets, L, camX, camY, alpha, time);
            drawBoss(w, L.boss, camX, camY, alpha, time);
            drawProjectiles(w, g.sheets, L, camX, camY, time, tiles);

            // 封印屏障：Boss 战期间竞技场左缘的紫色光幕
            if (L.boss && L.boss.active && !L.boss.dead && L.arena) {
                const bx = Math.round(L.arena.left - camX);
                w.fillStyle = 'rgba(155, 93, 229, 0.5)';
                w.fillRect(bx - 2, 0, 4, VIEW_H);
                w.fillStyle = 'rgba(255, 255, 255, 0.55)';
                for (let y = (Math.floor(time * 1.5) % 16) - 4; y < VIEW_H; y += 16) {
                    w.fillRect(bx - 1, Math.round(y), 2, 5);
                }
                w.fillStyle = 'rgba(199, 125, 255, 0.35)';
                w.fillRect(bx, 0, 6, VIEW_H);
            }

            // 残影在玩家身后
            drawVfx(w, L.vfx, camX, camY, (ghost) => drawPlayerGhost(w, g.sheets, ghost, camX, camY), e => e.type === 'ghost');
            const hitFlash = L.hitstop > 2 ? '#ffffff' : null;
            drawPlayer(w, g.sheets, L.player, camX, camY, alpha, time, hitFlash);
            drawVfx(w, L.vfx, camX, camY, (ghost) => drawPlayerGhost(w, g.sheets, ghost, camX, camY), e => e.type !== 'ghost');
            drawBladeTrail(w, L.tipTrail, camX, camY);
            L.particles.draw(w, camX, camY);
            L.particles.drawTexts(w, camX, camY);
            // 氛围粒子（飘叶 / 浮尘 / 余烬）与渐晕
            updateAmbientParticles(ambient, camX, camY);
            drawAmbientParticles(w, ambient, camX, camY, theme, time);
            w.drawImage(getVignette(), 0, 0);

            if (g.debug && g.debugHitboxes) drawDebugBoxes(w, L, camX, camY);
        },

        drawUI(g2) {
            const ctx = g2.ui;
            drawHUD(ctx, g, L, g.progress);
            if (flash > 0) {
                ctx.globalAlpha = (flash / 4) * 0.3;
                ctx.fillStyle = flashColor;
                ctx.fillRect(0, 0, VIEW_W, VIEW_H);
                ctx.globalAlpha = 1;
            }
            if (deadFade > 0) {
                ctx.globalAlpha = deadFade * 0.55;
                ctx.fillStyle = '#000000';
                ctx.fillRect(0, 0, VIEW_W, VIEW_H);
                ctx.globalAlpha = 1;
            }
            if (clearDelay > 0) {
                const t = 1 - clearDelay / 100;
                shadowText(ctx, L.data.boss ? 'Boss 击败!' : '关卡完成!', VIEW_W / 2, 100 + Math.round((1 - Math.min(1, t * 3)) * -20), 18, UI.gold, 'center', true, 2);
            }
        }
    };

    return scene;
}
