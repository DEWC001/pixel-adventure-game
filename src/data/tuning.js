// 所有可调数值集中在这里。单位：像素 / 帧（60 帧 = 1 秒），与帧率解耦
export const PLAYER = {
    hitboxW: 10,
    hitboxH: 24,
    crouchH: 14, // 蹲姿碰撞盒高度：可通过 16px（一格）低洞
    crouchSpeedMul: 0.55,

    // 水平移动
    runSpeed: 1.6667, // 100 px/s
    accel: 0.3, // 地面加速（约 6 帧到全速）
    decel: 0.5, // 地面刹车（约 4 帧停下）
    turnDecel: 0.9, // 转身刹车（约 2 帧）
    airAccel: 0.3, // 空中同向加速
    airDecel: 0.22, // 空中松手减速
    airTurnAccel: 0.65, // 空中反向（约 5 帧甩回，随时可转向）

    // 跳跃：单跳顶点约 56px（3.5 格），上升 21 帧
    jumpVel: 5.33,
    doubleJumpVel: 4.6,
    gravity: 0.254,
    fallGravity: 0.34, // 下落更重，落地更干脆
    maxFall: 5.2,
    apexWindow: 1.2, // |vy| 小于此值视为顶点
    apexGravityScale: 0.55, // 顶点滞留：按住跳跃时重力减半
    jumpCut: 0.45, // 松开跳跃键时的上升速度截断
    coyoteFrames: 5,
    dashSpeed: 5.3, // 10 帧冲刺约 53px（3.3 格）
    dashFrames: 10,
    dashIFrames: 8,
    dashCooldown: 24,
    dashEndLag: 2,

    // 受击
    hurtInvuln: 45,
    hurtStun: 14,
    hurtKbX: 2.6,
    hurtKbY: -3,
    deathFrames: 50,

    // 成长
    maxHealthBase: 10,
    speedPerLevel: 0.08,
    jumpPerLevel: 0.035
};

export const CAMERA = {
    lookAhead: 36,
    lookLerp: 0.06,
    deadZoneY: 28,
    lerpX: 0.14,
    lerpY: 0.12
};

export const ECONOMY = {
    potionPrice: 100,
    potionHeal: 3,
    checkpointRefill: 0.5, // 检查点回复武器耐久的比例
    coinValue: 10
};

export const SPRING = { bounceVel: 8.6 };
export const SPIKE = { damage: 2, respawnDelay: 24 };
