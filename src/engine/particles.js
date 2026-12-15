// 粒子（像素方块）与飘字，对象池实现，避免战斗高峰期频繁分配
export function createParticles(max = 600) {
    const pool = [];
    for (let i = 0; i < max; i++) {
        pool.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, t: 0, life: 1, size: 1, color: '#fff', gravity: 0, drag: 1, fade: true });
    }
    const texts = [];

    function spawn(opts) {
        const p = pool.find(item => !item.active);
        if (!p) return null;
        p.active = true;
        p.x = opts.x;
        p.y = opts.y;
        p.vx = opts.vx || 0;
        p.vy = opts.vy || 0;
        p.t = 0;
        p.life = opts.life || 20;
        p.size = opts.size || 1;
        p.color = opts.color || '#fff';
        p.gravity = opts.gravity || 0;
        p.drag = opts.drag ?? 1;
        p.fade = opts.fade ?? true;
        return p;
    }

    function burst(x, y, count, opts = {}) {
        const {
            speed = 2,
            speedVar = speed,
            life = 18,
            lifeVar = 8,
            size = 1,
            sizeVar = 0,
            colors = ['#fff'],
            gravity = 0,
            drag = 1,
            angle = 0,
            spread = Math.PI * 2,
            dirX = 0,
            dirY = 0
        } = opts;
        for (let i = 0; i < count; i++) {
            const a = angle + (Math.random() - 0.5) * spread;
            const s = speed + Math.random() * speedVar;
            spawn({
                x, y,
                vx: Math.cos(a) * s + dirX,
                vy: Math.sin(a) * s + dirY,
                life: life + Math.random() * lifeVar,
                size: size + Math.floor(Math.random() * (sizeVar + 1)),
                color: colors[Math.floor(Math.random() * colors.length)],
                gravity,
                drag
            });
        }
    }

    function addText(text, x, y, opts = {}) {
        if (texts.length > 40) texts.shift();
        texts.push({
            text: String(text),
            x, y,
            vy: opts.vy ?? -0.7,
            t: 0,
            life: opts.life || 40,
            color: opts.color || '#fff',
            size: opts.size || 7,
            vx: opts.vx || 0
        });
    }

    return {
        pool,
        texts,
        spawn,
        burst,
        addText,
        update() {
            for (const p of pool) {
                if (!p.active) continue;
                p.t++;
                p.x += p.vx;
                p.y += p.vy;
                p.vy += p.gravity;
                p.vx *= p.drag;
                p.vy *= p.drag;
                if (p.t >= p.life) p.active = false;
            }
            for (let i = texts.length - 1; i >= 0; i--) {
                const t = texts[i];
                t.t++;
                t.y += t.vy;
                t.x += t.vx;
                t.vy *= 0.94;
                if (t.t >= t.life) texts.splice(i, 1);
            }
        },
        draw(ctx, camX, camY) {
            for (const p of pool) {
                if (!p.active) continue;
                const ratio = p.t / p.life;
                if (p.fade) ctx.globalAlpha = 1 - ratio * ratio;
                ctx.fillStyle = p.color;
                const s = Math.max(1, Math.round(p.size * (1 - ratio * 0.5)));
                ctx.fillRect(Math.round(p.x - camX), Math.round(p.y - camY), s, s);
            }
            ctx.globalAlpha = 1;
        },
        drawTexts(ctx, camX, camY) {
            ctx.save();
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            for (const t of texts) {
                const ratio = t.t / t.life;
                ctx.globalAlpha = ratio < 0.7 ? 1 : 1 - (ratio - 0.7) / 0.3;
                ctx.font = `bold ${t.size}px "Courier New", monospace`;
                ctx.lineWidth = 2;
                ctx.strokeStyle = '#1a1a2e';
                const x = Math.round(t.x - camX);
                const y = Math.round(t.y - camY);
                ctx.strokeText(t.text, x, y);
                ctx.fillStyle = t.color;
                ctx.fillText(t.text, x, y);
            }
            ctx.restore();
        },
        clear() {
            for (const p of pool) p.active = false;
            texts.length = 0;
        },
        get activeCount() {
            let n = 0;
            for (const p of pool) if (p.active) n++;
            return n;
        }
    };
}
