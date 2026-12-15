// 简单帧动画播放器：帧名列表 + 帧率 + 是否循环
export function createAnimator(animDefs, initial = null) {
    const animator = {
        defs: animDefs,
        name: initial,
        t: 0,
        frame: 0,
        done: false
    };

    animator.play = (name, restart = false) => {
        if (animator.name === name && !restart) return;
        animator.name = name;
        animator.t = 0;
        animator.frame = 0;
        animator.done = false;
    };

    animator.update = () => {
        const def = animDefs[animator.name];
        if (!def) return;
        animator.t++;
        const frameFloat = (animator.t * def.fps) / 60;
        if (def.loop) {
            animator.frame = Math.floor(frameFloat) % def.frames.length;
        } else {
            const f = Math.floor(frameFloat);
            animator.frame = Math.min(f, def.frames.length - 1);
            if (f >= def.frames.length) animator.done = true;
        }
    };

    Object.defineProperty(animator, 'current', {
        get() {
            const def = animDefs[animator.name];
            return def ? def.frames[animator.frame] : null;
        }
    });

    return animator;
}
