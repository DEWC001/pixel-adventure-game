import { clamp } from './math.js';

/**
 * 跟随相机：水平前瞻、垂直死区、线性插值、关卡边界与震屏。
 * px/py 记录上一帧位置用于渲染插值。
 */
export function createCamera(viewW, viewH, tuning) {
    const cam = {
        x: 0,
        y: 0,
        px: 0,
        py: 0,
        viewW,
        viewH,
        bounds: { x: 0, y: 0, w: viewW, h: viewH },
        look: 0,
        shakeMag: 0,
        shakeFrames: 0,
        shakeMaxFrames: 1,
        offsetX: 0,
        offsetY: 0,
        locked: false,

        setBounds(x, y, w, h) {
            cam.bounds = { x, y, w, h };
            cam.clampSelf();
        },
        snapTo(targetX, targetY) {
            cam.look = 0;
            cam.x = targetX - viewW / 2;
            cam.y = targetY - viewH / 2;
            cam.clampSelf();
            cam.px = cam.x;
            cam.py = cam.y;
        },
        clampSelf() {
            const b = cam.bounds;
            cam.x = clamp(cam.x, b.x, Math.max(b.x, b.x + b.w - viewW));
            cam.y = clamp(cam.y, b.y, Math.max(b.y, b.y + b.h - viewH));
        },
        /**
         * @param {{x:number,y:number,w:number,h:number,facing:number}} target
         * @param {{snap?:boolean}} options
         */
        update(target, options = {}) {
            cam.px = cam.x;
            cam.py = cam.y;

            const desiredLook = target.facing * tuning.lookAhead;
            cam.look += (desiredLook - cam.look) * tuning.lookLerp;

            const cx = target.x + target.w / 2;
            const cy = target.y + target.h / 2;
            const goalX = cx + cam.look - viewW / 2;

            if (options.snap) {
                cam.snapTo(cx, cy);
                return;
            }

            cam.x += (goalX - cam.x) * tuning.lerpX;

            // 垂直死区：玩家越过死区边界才移动相机
            const top = cam.y + viewH / 2 - tuning.deadZoneY;
            const bottom = cam.y + viewH / 2 + tuning.deadZoneY;
            if (cy < top) cam.y += (cy - top) * tuning.lerpY;
            else if (cy > bottom) cam.y += (cy - bottom) * tuning.lerpY;

            cam.clampSelf();

            if (cam.shakeFrames > 0) {
                const ratio = cam.shakeFrames / cam.shakeMaxFrames;
                const mag = cam.shakeMag * ratio;
                cam.offsetX = (Math.random() * 2 - 1) * mag;
                cam.offsetY = (Math.random() * 2 - 1) * mag;
                cam.shakeFrames--;
            } else {
                cam.offsetX = 0;
                cam.offsetY = 0;
            }
        },
        shake(magnitude, frames) {
            if (magnitude >= cam.shakeMag * (cam.shakeFrames / Math.max(1, cam.shakeMaxFrames))) {
                cam.shakeMag = magnitude;
                cam.shakeFrames = frames;
                cam.shakeMaxFrames = frames;
            }
        },
        /** 渲染用：按插值系数 alpha 得到相机位置 */
        renderX(alpha) {
            return cam.px + (cam.x - cam.px) * alpha + cam.offsetX;
        },
        renderY(alpha) {
            return cam.py + (cam.y - cam.py) * alpha + cam.offsetY;
        }
    };
    return cam;
}
