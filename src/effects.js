// 战斗飘字等轻量特效

const floatingTexts = [];

export function addFloatingText(text, x, y, color = '#ffffff') {
    if (floatingTexts.length >= 40) {
        floatingTexts.shift();
    }
    floatingTexts.push({
        text: String(text),
        x,
        y,
        color,
        life: 45,
        maxLife: 45
    });
}

export function updateEffects() {
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
        const effect = floatingTexts[i];
        effect.life--;
        effect.y -= 0.8;
        if (effect.life <= 0) {
            floatingTexts.splice(i, 1);
        }
    }
}

export function drawEffects(ctx, camera) {
    if (floatingTexts.length === 0) return;

    ctx.save();
    ctx.font = 'bold 18px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.85)';

    for (const effect of floatingTexts) {
        const progress = 1 - effect.life / effect.maxLife;
        const alpha = Math.max(0, 1 - progress * progress);
        const x = effect.x - camera.x;
        const y = effect.y - camera.y;

        ctx.globalAlpha = alpha;
        ctx.strokeText(effect.text, x, y);
        ctx.fillStyle = effect.color;
        ctx.fillText(effect.text, x, y);
    }

    ctx.restore();
}

export function clearEffects() {
    floatingTexts.length = 0;
}
