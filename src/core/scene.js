// 场景栈：底部场景照常绘制（可被透明覆盖层压住），只有栈顶场景接收更新
export function createSceneManager() {
    const stack = [];

    const manager = {
        stack,
        get top() {
            return stack[stack.length - 1] || null;
        },
        get size() {
            return stack.length;
        },
        push(scene, params) {
            stack.push(scene);
            if (scene.enter) scene.enter(params);
        },
        pop(result) {
            const leaving = stack.pop();
            if (leaving && leaving.exit) leaving.exit();
            const top = manager.top;
            if (top && top.resume) top.resume(result);
            return result;
        },
        replace(scene, params) {
            const old = stack.pop();
            if (old && old.exit) old.exit();
            stack.push(scene);
            if (scene.enter) scene.enter(params);
        },
        update(context) {
            const top = manager.top;
            if (top && top.update) top.update(context);
        },
        draw(graphics) {
            for (const scene of stack) {
                if (scene.draw) scene.draw(graphics);
            }
        },
        drawWorld(graphics) {
            for (const scene of stack) {
                if (scene.drawWorld) scene.drawWorld(graphics);
            }
        },
        drawUI(graphics) {
            for (const scene of stack) {
                if (scene.drawUI) scene.drawUI(graphics);
            }
        }
    };

    return manager;
}
