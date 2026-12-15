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
        /**
         * 替换。覆盖层只替换栈顶；完整场景会清空整个栈再压入，
         * 保证"结算 → 回营地 / 下一关"不会把旧关卡残留在栈底。
         */
        replace(scene, params) {
            if (scene.overlay) {
                const old = stack.pop();
                if (old && old.exit) old.exit();
                stack.push(scene);
                if (scene.enter) scene.enter(params);
                return;
            }
            while (stack.length) {
                const old = stack.pop();
                if (old && old.exit) old.exit();
            }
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
        /** 只绘制最上面的完整场景及其之上的覆盖层（overlay: true 的暂停、结算等） */
        drawWorld(graphics) {
            for (let i = manager.drawStart(); i < stack.length; i++) {
                if (stack[i].drawWorld) stack[i].drawWorld(graphics);
            }
        },
        drawUI(graphics) {
            for (let i = manager.drawStart(); i < stack.length; i++) {
                if (stack[i].drawUI) stack[i].drawUI(graphics);
            }
        },
        /** 最上面的非覆盖层场景下标 */
        drawStart() {
            let index = 0;
            for (let i = 0; i < stack.length; i++) {
                if (!stack[i].overlay) index = i;
            }
            return index;
        }
    };

    return manager;
}
