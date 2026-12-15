// 动画效果模块

const WEAPON_SLASH_COLORS = {
    fist: '#ffe8a3',
    knife: '#d8e7ff',
    greatsword: '#ffd27a',
    spear: '#c7f2ff'
};

/**
 * 绘制玩家攻击挥砍动画
 */
function drawPlayerAttack(ctx, player, camera, assets) {
    if (!player.isAttacking || !player.currentWeapon) return;

    const weapon = player.currentWeapon;
    const duration = Math.max(1, weapon.swingDuration || 10);
    const progress = Math.min(1, player.attackTimer / duration);
    const alpha = Math.max(0, 1 - progress);

    const direction = player.facingLeft ? -1 : 1;
    const centerX = player.x + player.width / 2 - camera.x;
    const centerY = player.y + player.height / 2 - camera.y;
    const radius = player.width / 2 + weapon.range;

    const startAngle = direction > 0 ? -0.85 : Math.PI - 0.85;
    const endAngle = direction > 0 ? 0.85 : Math.PI + 0.85;

    ctx.save();

    // 扇形范围提示，透明度随挥砍结束而降低
    ctx.globalAlpha = 0.12 + alpha * 0.22;
    ctx.fillStyle = WEAPON_SLASH_COLORS[weapon.type] || '#ffffff';
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.arc(centerX, centerY, radius, startAngle, endAngle);
    ctx.closePath();
    ctx.fill();

    // 明亮的外沿弧线，制造挥砍残影
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = '#f4fdff';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    const sweepStart = startAngle + (endAngle - startAngle) * 0.08;
    const sweepEnd = startAngle + (endAngle - startAngle) * (0.35 + progress * 0.65);
    ctx.arc(centerX, centerY, radius - 2, sweepStart, sweepEnd);
    ctx.stroke();

    ctx.restore();
}

/**
 * 绘制 Boss（包含血条、受击高亮和死亡闪烁）
 */
function drawBossEntity(ctx, boss, camera, assets) {
    const isBoss2 = boss.kind === 'boss2';
    const image = assets.loaded ? (isBoss2 ? assets.boss2 : assets.boss) : null;
    const drawX = boss.x - camera.x;
    const drawY = boss.y - camera.y;

    ctx.save();

    if (boss.isDying) {
        // 死亡动画：闪烁并逐渐淡出
        const blink = Math.floor(boss.deathTimer / 4) % 2 === 0;
        ctx.globalAlpha = blink ? 0.9 : 0.35;
    }

    if (image) {
        ctx.drawImage(image, drawX, drawY, boss.width, boss.height);
    } else {
        ctx.fillStyle = isBoss2 ? '#FF6600' : '#FF00FF';
        ctx.fillRect(drawX, drawY, boss.width, boss.height);
    }

    // 受击高亮
    if (!boss.isDying && boss.hitFlash > 0 && image) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = Math.min(0.75, boss.hitFlash / 12);
        ctx.drawImage(image, drawX, drawY, boss.width, boss.height);
        ctx.restore();
    }

    ctx.restore();

    if (boss.isDying) return;

    // 血条
    const barWidth = 64;
    const barHeight = 6;
    const barX = drawX + (boss.width - barWidth) / 2;
    const barY = drawY - 14;
    const healthRatio = Math.max(0, Math.min(1, boss.health / boss.maxHealth));

    ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
    ctx.fillRect(barX - 1, barY - 1, barWidth + 2, barHeight + 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.fillRect(barX, barY, barWidth, barHeight);
    ctx.fillStyle = isBoss2 ? '#ff9f43' : '#ff4d4d';
    ctx.fillRect(barX, barY, barWidth * healthRatio, barHeight);
}

export { drawPlayerAttack, drawBossEntity };
