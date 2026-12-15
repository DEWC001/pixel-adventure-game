// 入口：搭建画布、图集、背景、音频、场景栈与主循环
import { VIEW_W, VIEW_H } from './core/constants.js';
import { createLoop } from './core/loop.js';
import { createInput } from './core/input.js';
import { createSceneManager } from './core/scene.js';
import { loadProgress, saveProgress } from './game/progress.js';
import { createAudio } from './engine/audio.js';
import { buildAtlas } from './render/atlas.js';
import { buildBackground } from './render/background.js';
import { PLAYER_SHEET } from './data/sprites/player.js';
import { ENEMY_SPRITES } from './data/sprites/enemies.js';
import { ITEM_SPRITES } from './data/sprites/items.js';
import { TILE_SPRITES, DECOR_SPRITES } from './data/sprites/tiles.js';
import { WEAPON_SPRITES } from './data/sprites/weapons.js';
import { THEMES, THEME_ORDER } from './data/themes.js';
import { createTitleScene } from './scenes/title.js';
import { applyCheat } from './game/cheats.js';
import { createTouchController, drawTouchControls } from './ui/touch.js';
import { drawBoss } from './render/boss.js';
import { createBoss } from './game/bosses.js';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const world = document.createElement('canvas');
world.width = VIEW_W;
world.height = VIEW_H;
const wctx = world.getContext('2d');

const debug = new URLSearchParams(window.location.search).has('debug');

function resize() {
    const dpr = window.devicePixelRatio || 1;
    const fit = Math.min((window.innerWidth * 0.98) / VIEW_W, (window.innerHeight * 0.98) / VIEW_H);
    // 手机横屏空间小：允许小数缩放铺满；桌面保持整数倍
    const s = fit >= 2 ? Math.floor(fit) : Math.max(0.5, fit);
    canvas.style.width = `${VIEW_W * s}px`;
    canvas.style.height = `${VIEW_H * s}px`;
    canvas.width = Math.round(VIEW_W * s * dpr);
    canvas.height = Math.round(VIEW_H * s * dpr);
    // 触屏设备竖屏时盖一层“请横屏”提示
    if (document.body) document.body.classList.toggle('portrait-block', touchState.active && window.innerHeight > window.innerWidth * 1.15);
}

window.addEventListener('resize', resize);

const progress = loadProgress(window.localStorage);
const audio = createAudio();
audio.setSettings(progress.settings);
const input = createInput(window);
const pointer = { x: 0, y: 0, clicked: false, down: false };
const startParams = new URLSearchParams(window.location.search);
const touchParam = startParams.get('touch');
const touchDetected = ('ontouchstart' in window) || (navigator.maxTouchPoints || 0) > 0;
const touchState = { active: touchParam === '1' ? true : touchParam === '0' ? false : touchDetected };
const touchController = createTouchController(input);
resize();


function playerFrames() {
    const frames = {};
    for (const [name, rows] of Object.entries(PLAYER_SHEET.frames)) {
        frames[name] = { w: PLAYER_SHEET.w, h: PLAYER_SHEET.h, rows };
    }
    return frames;
}

const sheets = {
    player: buildAtlas(playerFrames()),
    enemies: Object.fromEntries(Object.entries(ENEMY_SPRITES).map(([id, s]) => [id, { ...buildAtlas(Object.fromEntries(Object.entries(s.frames).map(([k, rows]) => [k, { w: s.w, h: s.h, rows }]))), w: s.w, h: s.h }])),
    items: buildAtlas(ITEM_SPRITES.frames),
    tiles: Object.fromEntries(THEME_ORDER.map(id => [id, buildAtlas(TILE_SPRITES.frames, THEMES[id].remap)])),
    decor: Object.fromEntries(THEME_ORDER.map(id => [id, buildAtlas(DECOR_SPRITES.frames, THEMES[id].remap)])),
    weapons: Object.fromEntries(Object.entries(WEAPON_SPRITES).map(([id, s]) => [id, { ...buildAtlas({ [id]: { w: s.w, h: s.h, rows: s.rows } }), pivot: s.pivot }]))
};
const backgrounds = Object.fromEntries(THEME_ORDER.map((id, i) => [id, buildBackground(THEMES[id], i * 17 + 3)]));

const scenes = createSceneManager();
const g = {
    W: VIEW_W,
    H: VIEW_H,
    world: wctx,
    ui: ctx,
    sheets,
    backgrounds,
    pointer,
    input,
    progress,
    audio,
    scenes,
    save: () => saveProgress(progress, window.localStorage),
    alpha: 0,
    debug,
    touch: {
        get active() {
            return touchState.active;
        },
        controller: touchController
    },
    debugHitboxes: debug && new URLSearchParams(window.location.search).has('boxes'),
    time: 0
};

canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) * VIEW_W) / rect.width;
    pointer.y = ((event.clientY - rect.top) * VIEW_H) / rect.height;
});
canvas.addEventListener('mousedown', (event) => {
    if (event.button !== 0) return;
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) * VIEW_W) / rect.width;
    pointer.y = ((event.clientY - rect.top) * VIEW_H) / rect.height;
    pointer.down = true;
    pointer.clicked = true;
    audio.init();
});
window.addEventListener('mouseup', () => {
    pointer.down = false;
});

// ---------- 触屏：虚拟按键 + 菜单点按 ----------
function overlayOnTop() {
    const top = scenes.top;
    return Boolean(top && top.overlay);
}

/** 当前是否在关卡内（非遮罩层）——只有这时才显示/响应虚拟按键 */
function gameplayOnTop() {
    const top = scenes.top;
    return Boolean(top && typeof top.getLevel === 'function' && !top.overlay);
}

function touchToView(t) {
    const rect = canvas.getBoundingClientRect();
    return {
        x: ((t.clientX - rect.left) * VIEW_W) / rect.width,
        y: ((t.clientY - rect.top) * VIEW_H) / rect.height
    };
}

canvas.addEventListener('touchstart', (event) => {
    event.preventDefault();
    audio.init();
    touchState.active = true;
    for (const t of event.changedTouches) {
        const p = touchToView(t);
        pointer.x = p.x;
        pointer.y = p.y;
        pointer.clicked = true;
        pointer.down = true;
        if (gameplayOnTop()) touchController.start(t.identifier, p.x, p.y);
    }
}, { passive: false });

canvas.addEventListener('touchmove', (event) => {
    event.preventDefault();
    if (overlayOnTop()) return;
    for (const t of event.changedTouches) {
        const p = touchToView(t);
        touchController.move(t.identifier, p.x, p.y);
    }
}, { passive: false });

function endTouch(event) {
    event.preventDefault();
    for (const t of event.changedTouches) touchController.end(t.identifier);
    if (event.touches.length === 0) pointer.down = false;
}
canvas.addEventListener('touchend', endTouch, { passive: false });
canvas.addEventListener('touchcancel', endTouch, { passive: false });
window.addEventListener('keydown', (event) => {
    audio.init();
    const top = scenes.top;
    if (top && top.onKeyDown) top.onKeyDown(event);
});
document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
        touchController.cancelAll();
        input.clear();
    }
});

scenes.push(createTitleScene(g));

const loop = createLoop();

let lastTop = null;
function update() {
    g.time++;
    const top = scenes.top;
    if (top !== lastTop || overlayOnTop()) {
        touchController.cancelAll();
        lastTop = top;
    }
    scenes.update(g);
    input.tick();
    pointer.clicked = false;
}

function render(alpha) {
    g.alpha = alpha;
    if (debug && new URLSearchParams(window.location.search).has('sprites')) {
        drawSpriteReview();
        return;
    }
    wctx.setTransform(1, 0, 0, 1, 0, 0);
    wctx.imageSmoothingEnabled = false;
    scenes.drawWorld(g);

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (g.zoom > 0) {
        ctx.save();
        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.scale(1 + g.zoom * 0.012, 1 + g.zoom * 0.012);
        ctx.translate(-canvas.width / 2, -canvas.height / 2);
    }
    ctx.drawImage(world, 0, 0, canvas.width, canvas.height);
    if (g.zoom > 0) ctx.restore();
    ctx.setTransform(canvas.width / VIEW_W, 0, 0, canvas.height / VIEW_H, 0, 0);
    scenes.drawUI(g);
    if (g.touch.active && gameplayOnTop()) drawTouchControls(ctx, touchController);
}

let errorCount = 0;
function frame(now) {
    try {
        loop.frame(now, update, render);
    } catch (error) {
        errorCount++;
        if (errorCount <= 5) console.error('帧更新出错（已跳过该帧）', error.stack || error);
        else if (errorCount === 6) console.error('同局帧错误超过 5 次，后续不再重复打印');
    }
    requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// 供调试接口与自动化脚本使用的工厂
const internals = { createLevelScene: null, createCampScene: null, LEVELS: null };
import('./scenes/level.js')
    .then(m => {
        internals.createLevelScene = m.createLevelScene;
        return import('./scenes/camp.js');
    })
    .then(c => {
        internals.createCampScene = c.createCampScene;
        return import('./data/levels/index.js');
    })
    .then(l => {
        internals.LEVELS = l.LEVELS;
        if (debug) {
            window.__pixelAdventureInternals = internals;
            applyDebugParams();
        }
    });

// 调试用：?scene=camp | ?scene=level&level=1-1 | &sim=帧数&demo=walk|attack|dash|up|down
function applyDebugParams() {
    const params = new URLSearchParams(window.location.search);
    const sceneParam = params.get('scene');
    const levels = internals.LEVELS || [];
    if (params.get('coins')) progress.coins = Number(params.get('coins'));
    if (params.get('unlock')) progress.unlocked = Number(params.get('unlock'));
    if (sceneParam === 'camp' && internals.createCampScene) {
        scenes.replace(internals.createCampScene(g));
    } else if (sceneParam === 'level' && internals.createLevelScene) {
        const id = params.get('level') || levels[0]?.id;
        if (params.get('weapon')) progress.weapon = params.get('weapon');
        scenes.replace(internals.createLevelScene(g), { levelId: id });
    }
    const cheatParam = params.get('cheat');
    if (cheatParam) {
        for (const code of cheatParam.split(',')) {
            const ls = scenes.stack.find(sc => typeof sc.getLevel === 'function');
            applyCheat(code, { progress, level: ls ? ls.getLevel() : null, levelCount: levels.length });
        }
        const ls = scenes.stack.find(sc => typeof sc.getLevel === 'function');
        if (ls && ls.resume) ls.resume();
        saveProgress(progress, window.localStorage);
    }
    const sim = Number(params.get('sim')) || 0;
    const demo = params.get('demo');
    const joy = params.get('joy');
    if (joy) {
        const [dx, dy] = joy.split(',').map(Number);
        touchState.active = true;
        lastTop = scenes.top;
        touchController.debugJoystick(dx, dy);
    }
    const hold = params.get('hold');
    if (hold) {
        touchState.active = true;
        lastTop = scenes.top;
        for (const id of hold.split(',')) touchController.debugPress(id);
    }
    const clickAtRaw = params.get('clickAt');
    let clickAt = null;
    if (clickAtRaw) {
        const [f, cx, cy] = clickAtRaw.split(',').map(Number);
        clickAt = { f, x: cx, y: cy };
    }
    const click = params.get('click');
    if (click) {
        const [cx, cy] = click.split(',').map(Number);
        pointer.x = cx;
        pointer.y = cy;
        pointer.clicked = true;
        update();
    }
    const tx = params.get('tp');
    if (tx !== null) {
        const levelScene = scenes.stack.find(sc => sc.getLevel);
        const Lv = levelScene.getLevel();
        const b = Lv.player.body;
        const col = Number(tx);
        // 从底部向上找到地面顶行
        let ground = Lv.map.rows;
        for (let ty = Lv.map.rows - 1; ty >= 0; ty--) {
            const v = Lv.map.data[ty * Lv.map.cols + col];
            if (v === 0 || v === 2 || v === 3) { ground = ty + 1; break; }
        }
        b.x = col * 16 + 3; b.y = ground * 16 - 24; b.px = b.x; b.py = b.y; b.vx = 0; b.vy = 0;
        if (params.has('god')) Lv.player.god = true;
    }
    for (let i = 0; i < sim; i++) {
        if (clickAt && i === clickAt.f) {
            pointer.x = clickAt.x;
            pointer.y = clickAt.y;
            pointer.clicked = true;
        }
        applyDemo(demo, i);
        update();
    }
}

function applyDemo(demo, i) {
    if (!demo) return;
    if (demo.includes('walk') || demo === 'attack' || demo === 'dash') input.keydown('KeyD');
    if (demo === 'walk' && i % 70 === 0) input.keydown('KeyK');
    if (demo === 'walk' && i % 70 === 14) input.keyup('KeyK');
    if (demo === 'attack' && i % 12 === 0) { input.keydown('Space'); input.keyup('Space'); }
    if (demo === 'dash' && i % 40 === 0) { input.keydown('KeyL'); input.keyup('KeyL'); }
    if (demo === 'up') { input.keydown('ArrowUp'); if (i % 12 === 0) { input.keydown('Space'); input.keyup('Space'); } }
    if (demo === 'down') { input.keydown('KeyS'); if (i % 12 === 0) { input.keydown('Space'); input.keyup('Space'); } }
    if (demo === 'crouch') { input.keydown('KeyD'); input.keydown('KeyS'); }
    if (demo === 'left') input.keydown('KeyA');
    if (demo === 'pause' && i === 5) input.keydown('Escape');
    if (demo === 'pause' && i === 7) input.keyup('Escape');
    if (demo === 'jump') { if (i === 0) { input.keydown('KeyK'); } if (i === 12) { input.keyup('KeyK'); input.keydown('KeyK'); input.keyup('KeyK'); } }
}

function drawSpriteReview() {
    const w = wctx;
    w.setTransform(1, 0, 0, 1, 0, 0);
    w.imageSmoothingEnabled = false;
    w.fillStyle = '#14181f';
    w.fillRect(0, 0, VIEW_W, VIEW_H);
    w.font = '6px monospace';
    const Z = 2;
    const drawRow = (id, atlas, x, y, only = null) => {
        let xx = x;
        w.fillStyle = '#9ad2f0';
        w.fillText(id, x, y);
        let rowH = 0;
        for (const name of (only || atlas.names)) {
            const p = atlas.get(name);
            w.drawImage(atlas.canvas, p.sx, p.sy, p.w, p.h, xx, y + 8, p.w * Z, p.h * Z);
            w.fillStyle = '#6a7585';
            w.fillText(name, xx, y + 8 + p.h * Z + 6);
            xx += p.w * Z + 12;
            rowH = Math.max(rowH, p.h * Z + 16);
        }
        return rowH;
    };
    let y1 = 8;
    y1 += drawRow('slime', sheets.enemies.slime, 8, y1);
    y1 += drawRow('bat', sheets.enemies.bat, 8, y1);
    y1 += drawRow('skeleton', sheets.enemies.skeleton, 8, y1);
    let y2 = 8;
    y2 += drawRow('thrower', sheets.enemies.thrower, 252, y2);
    y2 += drawRow('plant', sheets.enemies.plant, 252, y2);
    y2 += drawRow('charger', sheets.enemies.charger, 252, y2);
    const yp = Math.max(y1, y2) + 10;
    drawRow('player', sheets.player, 8, yp, ['idle', 'crouch', 'jump', 'dash', 'windup', 'strike']);
    // Boss 三种形态
    for (const [i, type] of ['golem', 'guardian', 'shadowlord'].entries()) {
        const boss = createBoss(type, 0, 0);
        boss.active = true;
        boss.facing = 1;
        boss.state = 'idle';
        w.fillStyle = '#9ad2f0';
        w.fillText(type, 252 + i * 76, yp);
        drawBoss(w, boss, -(252 + i * 76), -(yp + 8 + 62), 1, 0);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(world, 0, 0, canvas.width, canvas.height);
}

// ---------- 调试接口（仅 ?debug=1） ----------
if (debug) {
    window.__pixelAdventure = {
        getState() {
            const levelScene = scenes.stack.find(s => s.getLevel);
            const L = levelScene ? levelScene.getLevel() : null;
            const base = { scene: scenes.top?.constructor?.name ?? null, sceneCount: scenes.size, progress: JSON.parse(JSON.stringify(progress)) };
            if (!L) return base;
            const p = L.player;
            return {
                ...base,
                levelId: L.def.id,
                state: L.state,
                time: L.time,
                coins: L.coins,
                crystals: L.crystals,
                deaths: L.deaths,
                hitstop: L.hitstop,
                player: { x: p.body.x, y: p.body.y, vx: p.body.vx, vy: p.body.vy, hp: p.hp, state: p.state, onGround: p.body.onGround, weapon: p.weapon, durability: p.durability, facing: p.facing },
                enemies: L.enemies.filter(e => !e.dead).map(e => ({ type: e.type, x: e.body.x, y: e.body.y, hp: e.hp, state: e.state })),
                boss: L.boss ? { hp: L.boss.hp, phase: L.boss.phase, state: L.boss.state, x: L.boss.body.x } : null,
                camera: scenes.stack.length ? { x: levelScene.cameraX, y: levelScene.cameraY } : null
            };
        },
        startLevel(id) {
            if (internals.createLevelScene) scenes.push(internals.createLevelScene(g), { levelId: id });
        },
        gotoCamp() {
            if (internals.createCampScene) scenes.replace(internals.createCampScene(g));
        },
        addCoins(n) {
            progress.coins += n;
            g.save();
        },
        unlockAll() {
            progress.unlocked = 99;
            g.save();
        },
        setGod(on = true) {
            const levelScene = scenes.stack.find(s => s.getLevel);
            if (levelScene) levelScene.getLevel().player.god = on;
        },
        hitboxes(on = true) {
            g.debugHitboxes = on;
        },
        teleport(x, y) {
            const levelScene = scenes.stack.find(s => s.getLevel);
            if (!levelScene) return false;
            const b = levelScene.getLevel().player.body;
            b.x = x; b.y = y; b.px = x; b.py = y; b.vx = 0; b.vy = 0;
            return true;
        },
        internals
    };
}
