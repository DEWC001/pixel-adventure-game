// Boss 程序化像素绘制：岩石巨像 / 遗迹守卫者 / 暗影领主
import { pixelCanvas } from './atlas.js';

const cache = new Map();

function keyOf(boss, pose) {
    return `${boss.type}:${pose}:${boss.phase >= 2 ? 2 : 1}`;
}

function roundedBody(rect, x, y, w, h, color, outline, r = 3) {
    rect(x + r, y, w - r * 2, h, color);
    rect(x, y + r, w, h - r * 2, color);
    rect(x + 1, y + 1, w - 2, h - 2, color);
    rect(x + r, y - 1, w - r * 2, 1, outline);
    rect(x + r, y + h, w - r * 2, 1, outline);
    rect(x - 1, y + r, 1, h - r * 2, outline);
    rect(x + w, y + r, 1, h - r * 2, outline);
    rect(x + 1, y, 1, 1, outline);
    rect(x + w - 2, y, 1, 1, outline);
    rect(x + 1, y + h - 1, 1, 1, outline);
    rect(x + w - 2, y + h - 1, 1, 1, outline);
}

function paintGolem(rect, boss, pose, white) {
    const stone = white || '#6c757d';
    const stoneDark = white || '#495057';
    const stoneLight = white || '#adb5bd';
    const moss = white || '#52b788';
    const mossLight = white || '#b7e4c7';
    const outline = white || '#1a1a2e';
    const eye = white || (boss.phase >= 2 ? '#ff4d4d' : '#7ff7ff');

    // 腿
    rect(6, 54, 10, 6, stoneDark);
    rect(30, 54, 10, 6, stoneDark);
    // 身体
    roundedBody(rect, 4, 18, 38, 36, stone, outline, 4);
    rect(8, 24, 30, 6, stoneDark);
    rect(6, 20, 34, 4, moss);
    rect(10, 18, 8, 2, mossLight);
    rect(28, 19, 6, 2, mossLight);
    rect(12, 36, 4, 4, stoneDark);
    rect(28, 40, 5, 3, stoneDark);
    rect(18, 30, 6, 2, stoneLight);
    // 头：熊猫人巨石（黑耳朵、黑眼圈、咧嘴笑）
    roundedBody(rect, 12, 6, 24, 16, white || '#f8f9fa', outline, 3);
    rect(12, 4, 6, 4, white || '#1a1a2e');
    rect(30, 4, 6, 4, white || '#1a1a2e');
    rect(14, 6, 3, 3, white || '#2b2d42');
    rect(31, 6, 3, 3, white || '#2b2d42');
    rect(16, 10, 6, 5, white || '#2b2d42');
    rect(26, 10, 6, 5, white || '#2b2d42');
    rect(17, 11, 2, 2, white || '#f8f9fa');
    rect(27, 11, 2, 2, white || '#f8f9fa');
    rect(18, 17, 12, 3, white || '#1a1a2e');
    rect(19, 17, 10, 1, white || '#ffffff');
    rect(20, 19, 8, 1, white || '#f8f9fa');
    const f = boss.facing;
    void f;
    void eye;
    // 手臂
    let la = [0, 24];
    let ra = [38, 24];
    if (pose === 'windup') {
        la = [-2, 10];
        ra = [36, 10];
    } else if (pose === 'swipe') {
        if (f > 0) ra = [40, 22];
        else la = [-12, 22];
    } else if (pose === 'slam') {
        la = [-4, 4];
        ra = [36, 4];
    } else if (pose === 'stagger') {
        la = [-6, 30];
        ra = [38, 30];
    }
    roundedBody(rect, la[0], la[1], 10, 20, stoneDark, outline, 3);
    roundedBody(rect, ra[0], ra[1], 10, 20, stoneDark, outline, 3);
    rect(la[0] + 2, la[1] + 2, 6, 3, stone);
    rect(ra[0] + 2, ra[1] + 2, 6, 3, stone);
}

function paintGuardian(rect, boss, pose, white) {
    const stone = white || '#d9a066';
    const dark = white || '#a26a1b';
    const light = white || '#e9c46a';
    const glow = white || (boss.phase >= 2 ? '#ff4d4d' : '#ffd166');
    const outline = white || '#1a1a2e';
    // 基座
    rect(2, 48, 32, 6, dark);
    // 躯干
    roundedBody(rect, 8, 20, 20, 28, stone, outline, 3);
    rect(10, 26, 16, 2, dark);
    rect(10, 38, 16, 2, dark);
    rect(12, 22, 4, 24, light);
    // 头：金馆长笑（眯眼 + 咧到耳根的大嘴）
    roundedBody(rect, 10, 6, 16, 14, stone, outline, 3);
    rect(12, 6, 12, 2, light);
    rect(12, 10, 4, 1, outline);
    rect(20, 10, 4, 1, outline);
    rect(13, 11, 2, 1, glow);
    rect(21, 11, 2, 1, glow);
    rect(12, 13, 12, 5, white || '#1a1a2e');
    rect(12, 13, 12, 2, white || '#f8f9fa');
    rect(13, 16, 10, 1, white || '#f8f9fa');
    rect(14, 17, 8, 1, white || '#1a1a2e');
    // 肩甲
    roundedBody(rect, 2, 18, 10, 8, dark, outline, 2);
    roundedBody(rect, 24, 18, 10, 8, dark, outline, 2);
    // 手臂
    let arm = [26, 24];
    let armW = 8;
    if (pose === 'windup') arm = [28, 10];
    else if (pose === 'charge') arm = [boss.facing > 0 ? 30 : -2, 26];
    else if (pose === 'stunned') arm = [28, 36];
    else if (pose === 'stagger') arm = [30, 36];
    roundedBody(rect, arm[0], arm[1], armW, 18, stone, outline, 2);
    roundedBody(rect, boss.facing > 0 ? 2 : 26, 24, 8, 16, stone, outline, 2);
}

function paintShadowlord(rect, boss, pose, white) {
    const body = white || '#1d1a2e';
    const armor = white || '#3a2a55';
    const trim = white || '#9b5de5';
    const glow = white || (boss.phase >= 3 ? '#ff006e' : '#c77dff');
    const outline = white || '#0d0d14';
    const f = boss.facing;
    // 披风
    rect(4, 10, 14, 28, body);
    rect(4, 10, 2, 28, trim);
    // 腿
    rect(8, 32, 4, 6, body);
    rect(14, 32, 4, 6, body);
    // 躯干
    roundedBody(rect, 6, 16, 14, 18, armor, outline, 2);
    rect(10, 18, 6, 2, trim);
    // 头
    roundedBody(rect, 7, 4, 12, 12, body, outline, 2);
    rect(9, 8, 3, 1, glow);
    rect(10, 9, 3, 1, glow);
    rect(15, 8, 3, 1, glow);
    rect(14, 9, 3, 1, glow);
    rect(f > 0 ? 16 : 9, 9, 1, 1, white || '#ffffff');
    rect(11, 13, 4, 1, trim);
    rect(15, 12, 2, 1, trim);
    // 剑
    let sx = 20;
    let sy = 20;
    let len = 26;
    if (pose === 'windup') {
        sx = 4;
        sy = 2;
    } else if (pose === 'combo') {
        sx = 20;
        sy = 22;
        len = 34;
    } else if (pose === 'teleport') {
        len = 0;
    }
    if (len > 0) {
        rect(f > 0 ? sx : 22 - sx - 2, sy, 2, len, white || '#cfe8ff');
        rect(f > 0 ? sx : 22 - sx - 2, sy + len - 3, 2, 3, glow);
        rect(f > 0 ? sx - 2 : 22 - sx, sy + 20, 6, 2, trim);
    }
}

function getBossSprite(boss, pose) {
    const key = keyOf(boss, pose);
    if (cache.has(key)) return cache.get(key);
    const sizes = { golem: [50, 60], guardian: [38, 54], shadowlord: [34, 44] };
    const [w, h] = sizes[boss.type] || [40, 40];
    const canvas = pixelCanvas(w, h, (ctx, px, rect) => {
        if (boss.type === 'golem') paintGolem(rect, boss, pose, null);
        else if (boss.type === 'guardian') paintGuardian(rect, boss, pose, null);
        else paintShadowlord(rect, boss, pose, null);
        void px;
        void ctx;
    });
    cache.set(key, canvas);
    return canvas;
}

function getBossWhite(boss, pose) {
    const key = keyOf(boss, pose) + ':white';
    if (cache.has(key)) return cache.get(key);
    const sizes = { golem: [50, 60], guardian: [38, 54], shadowlord: [34, 44] };
    const [w, h] = sizes[boss.type] || [40, 40];
    const canvas = pixelCanvas(w, h, (ctx, px, rect) => {
        if (boss.type === 'golem') paintGolem(rect, boss, pose, '#ffffff');
        else if (boss.type === 'guardian') paintGuardian(rect, boss, pose, '#ffffff');
        else paintShadowlord(rect, boss, pose, '#ffffff');
        void px;
        void ctx;
    });
    cache.set(key, canvas);
    return canvas;
}

export function bossPose(boss) {
    if (boss.dead) return 'stagger';
    switch (boss.state) {
        case 'windup': return 'windup';
        case 'swipe':
        case 'combo':
        case 'slashWave': return 'swipe';
        case 'slamJump': return 'slam';
        case 'charge': return 'charge';
        case 'stunned':
        case 'stagger': return 'stagger';
        case 'teleport': return 'teleport';
        default: return 'idle';
    }
}

export function drawBoss(ctx, boss, camX, camY, alpha, time) {
    if (!boss) return;
    const b = boss.body;
    const x = Math.round(b.px + (b.x - b.px) * alpha - camX);
    const y = Math.round(b.py + (b.y - b.py) * alpha - camY);
    const pose = bossPose(boss);
    const sprite = getBossSprite(boss, pose);
    const flip = boss.facing > 0;
    let alphaMul = 1;
    if (boss.dead) alphaMul = Math.max(0, 1 - boss.deathTimer / 90);
    if (boss.state === 'teleport') alphaMul = boss.timer < 14 ? 0.3 : 1;
    const bob = boss.state === 'idle' ? Math.round(Math.sin(time * 0.08) * 1.5) : 0;
    ctx.save();
    ctx.globalAlpha = alphaMul;
    ctx.translate(x + b.w / 2, y + b.h + bob);
    if (flip) ctx.scale(-1, 1);
    ctx.drawImage(sprite, -Math.round(sprite.width / 2), -sprite.height);
    if (boss.flash > 0 && !boss.dead) {
        ctx.globalAlpha = 0.85;
        ctx.drawImage(getBossWhite(boss, pose), -Math.round(sprite.width / 2), -sprite.height);
    }
    ctx.restore();
}
