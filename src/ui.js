// 页面布局与交互模块

import { config } from './config.js';
import { UPGRADE_RULES, getUpgradeCost, isUpgradeMaxed } from './upgrades.js';
import { weaponPrices } from './weapons.js';
import { POTION_PRICE, POTION_HEALING } from './potions.js';

// UI状态
let showMenu = false; // 菜单显示状态
let showShop = false; // 商城显示状态
let showWelcome = true; // 欢迎页面显示状态
let showRankings = false; // 排行榜显示状态

// 玩家名称
let playerName = '';

// 提示系统
let notifications = [];

const FONT_STACK = '"PingFang SC", "Microsoft YaHei", Arial, sans-serif';
const UPGRADE_KEYS = ['speed', 'jump', 'attack', 'maxHealth'];

function font(size, bold = false) {
    return `${bold ? 'bold ' : ''}${size}px ${FONT_STACK}`;
}

function pointInRect(x, y, rect) {
    return x >= rect.x && x <= rect.x + rect.width && y >= rect.y && y <= rect.y + rect.height;
}

function drawPanel(ctx, rect) {
    ctx.fillStyle = 'rgba(9, 14, 24, 0.88)';
    ctx.fillRect(rect.x, rect.y, rect.width, rect.height);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.lineWidth = 1;
    ctx.strokeRect(rect.x + 0.5, rect.y + 0.5, rect.width - 1, rect.height - 1);
}

function drawButton(ctx, rect, label, color, options = {}) {
    const { fontSize = 16, disabled = false } = options;

    ctx.save();
    ctx.fillStyle = disabled ? '#4c535f' : color;
    ctx.fillRect(rect.x, rect.y, rect.width, rect.height);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = 1;
    ctx.strokeRect(rect.x + 0.5, rect.y + 0.5, rect.width - 1, rect.height - 1);

    ctx.fillStyle = disabled ? '#b9c0cb' : '#ffffff';
    ctx.font = font(fontSize, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, rect.x + rect.width / 2, rect.y + rect.height / 2 + 1);
    ctx.restore();
}

function drawOutlinedText(ctx, text, x, y, fillStyle, lineWidth = 4) {
    ctx.lineWidth = lineWidth;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.72)';
    ctx.strokeText(text, x, y);
    ctx.fillStyle = fillStyle;
    ctx.fillText(text, x, y);
}

// 添加提示
function addNotification(message) {
    notifications.push({
        message: message,
        timestamp: Date.now(),
        duration: 2200
    });
    if (notifications.length > 5) {
        notifications.shift();
    }
}

function clearNotifications() {
    notifications = [];
}

// 更新提示
function updateNotifications() {
    const now = Date.now();
    notifications = notifications.filter(notification => {
        return now - notification.timestamp < notification.duration;
    });
}

// 绘制提示
function drawNotifications(ctx, canvas) {
    if (notifications.length === 0 || showRankings) return;

    ctx.save();
    // 面板打开时只显示最新一条并放到面板下方，避免遮挡关闭按钮；
    // 正常游玩时最多同时显示最近 3 条。
    const panelOpen = showShop || showMenu;
    const visible = panelOpen ? notifications.slice(-1) : notifications.slice(-3);
    let y = panelOpen ? canvas.height - 88 : canvas.height - 96;

    for (let i = visible.length - 1; i >= 0; i--) {
        const notification = visible[i];
        const elapsed = Date.now() - notification.timestamp;
        const alpha = Math.max(0, 1 - elapsed / notification.duration);

        ctx.font = font(15);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const boxWidth = Math.min(440, Math.max(230, ctx.measureText(notification.message).width + 36));

        ctx.fillStyle = `rgba(0, 0, 0, ${alpha * 0.78})`;
        ctx.fillRect(canvas.width / 2 - boxWidth / 2, y, boxWidth, 38);
        ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
        ctx.fillText(notification.message, canvas.width / 2, y + 20);

        y -= 46;
    }
    ctx.restore();
}

// 处理名称输入
function handleKeyboardInput(e) {
    if (!showWelcome) return;

    if (e.key === 'Backspace') {
        playerName = Array.from(playerName).slice(0, -1).join('');
        e.preventDefault();
    } else if (e.key === 'Enter') {
        if (playerName.trim()) {
            playerName = playerName.trim();
            showWelcome = false;
        }
        e.preventDefault();
    } else if (e.key.length === 1 && /[a-zA-Z0-9_\u4e00-\u9fa5]/.test(e.key)) {
        if (Array.from(playerName).length < 10) {
            playerName += e.key;
        }
    }
}

function getWelcomeRects(canvas) {
    const cx = canvas.width / 2;
    return {
        input: { x: cx - 150, y: 350, width: 300, height: 42 },
        start: { x: cx - 100, y: 415, width: 200, height: 56 }
    };
}

// 绘制欢迎页面
function drawWelcome(ctx, canvas) {
    if (!showWelcome) return false;

    const cx = canvas.width / 2;
    const rects = getWelcomeRects(canvas);

    ctx.save();

    // 天空背景
    const sky = ctx.createLinearGradient(0, 0, 0, canvas.height);
    sky.addColorStop(0, '#8dd2ef');
    sky.addColorStop(1, '#3f7fa8');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 标题
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = font(48, true);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.fillText('像素勇者：遗失的水晶', cx + 3, 143);
    ctx.fillStyle = '#FFD700';
    ctx.fillText('像素勇者：遗失的水晶', cx, 140);

    // 目标
    ctx.font = font(22, true);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`找到并收集 ${config.diamondCount} 颗钻石即可通关`, cx, 203);

    // 操作说明
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.fillRect(cx - 330, 228, 660, 104);
    ctx.font = font(17);
    ctx.fillStyle = '#f4fbff';
    ctx.fillText('A / D 或 ← / →：移动　　W / ↑：跳跃（支持二段跳）', cx, 252);
    ctx.fillText('空格：攻击（按住可连续攻击）　　Esc / P：暂停或关闭面板', cx, 280);
    ctx.fillText('金币可在商城升级属性、购买武器和药水，小心炸弹与 Boss', cx, 308);

    // 名称输入框
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(rects.input.x, rects.input.y, rects.input.width, rects.input.height);
    ctx.strokeStyle = '#FFD700';
    ctx.lineWidth = 2;
    ctx.strokeRect(rects.input.x + 1, rects.input.y + 1, rects.input.width - 2, rects.input.height - 2);

    ctx.font = font(20);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    if (playerName) {
        ctx.fillStyle = '#111111';
        ctx.fillText(playerName, rects.input.x + 14, rects.input.y + rects.input.height / 2 + 1);
        // 闪烁光标
        if (Math.floor(Date.now() / 500) % 2 === 0) {
            const textWidth = ctx.measureText(playerName).width;
            ctx.fillStyle = '#333333';
            ctx.fillRect(rects.input.x + 16 + textWidth, rects.input.y + 9, 2, 24);
        }
    } else {
        ctx.fillStyle = '#9a9a9a';
        ctx.fillText('请输入名称（最多10个字符）', rects.input.x + 14, rects.input.y + rects.input.height / 2 + 1);
    }

    // 开始按钮
    const canStart = Boolean(playerName.trim());
    drawButton(ctx, rects.start, '开始游戏', '#4CAF50', { fontSize: 24, disabled: !canStart });

    // 底部提示
    ctx.font = font(15);
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.86)';
    ctx.fillText('按 Enter 也可以开始游戏', cx, 508);

    ctx.restore();
    return true;
}

function getNavRects(canvas) {
    return {
        menu: { x: canvas.width - 100, y: 20, width: 80, height: 40 },
        shop: { x: canvas.width - 200, y: 20, width: 80, height: 40 },
        rankings: { x: canvas.width - 110, y: canvas.height - 60, width: 100, height: 40 }
    };
}

// 绘制菜单按钮
function drawMenuButton(ctx, canvas) {
    const rect = getNavRects(canvas).menu;
    drawButton(ctx, rect, '菜单', '#4CAF50', { fontSize: 16 });
}

// 绘制商城按钮
function drawShopButton(ctx, canvas) {
    const rect = getNavRects(canvas).shop;
    drawButton(ctx, rect, '商城', '#FF9800', { fontSize: 16 });
}

// 绘制排行榜按钮
function drawRankingsButton(ctx, canvas) {
    const rect = getNavRects(canvas).rankings;
    drawButton(ctx, rect, '排行榜', '#9C27B0', { fontSize: 16 });
}

function getMenuRects(canvas) {
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    return {
        panel: { x: cx - 140, y: cy - 130, width: 280, height: 260 },
        resume: { x: cx - 95, y: cy - 55, width: 190, height: 42 },
        restart: { x: cx - 95, y: cy - 5, width: 190, height: 42 },
        exit: { x: cx - 95, y: cy + 45, width: 190, height: 42 }
    };
}

// 绘制菜单
function drawMenu(ctx, canvas) {
    if (!showMenu) return;

    const rects = getMenuRects(canvas);
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;

    ctx.save();
    drawPanel(ctx, rects.panel);
    ctx.font = font(22, true);
    ctx.fillStyle = '#FFD700';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('游戏暂停', cx, cy - 92);

    drawButton(ctx, rects.resume, '继续游戏', '#2196F3');
    drawButton(ctx, rects.restart, '重新开始', '#4CAF50');
    drawButton(ctx, rects.exit, '退出游戏', '#f44336');

    ctx.font = font(13);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.fillText('按 Esc 也可以继续', cx, cy + 108);
    ctx.restore();
}

function getShopRects(canvas) {
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    const rowTops = [cy - 92, cy - 44, cy + 4, cy + 52];

    return {
        panel: { x: cx - 235, y: cy - 200, width: 470, height: 400 },
        upgrades: UPGRADE_KEYS.map((type, index) => ({
            type,
            rect: { x: cx - 215, y: rowTops[index], width: 200, height: 38 }
        })),
        weapons: [
            { type: 'knife', rect: { x: cx + 15, y: rowTops[0], width: 200, height: 38 } },
            { type: 'greatsword', rect: { x: cx + 15, y: rowTops[1], width: 200, height: 38 } },
            { type: 'spear', rect: { x: cx + 15, y: rowTops[2], width: 200, height: 38 } },
            { type: 'potion', rect: { x: cx + 15, y: rowTops[3], width: 200, height: 38 } }
        ],
        close: { x: cx - 60, y: cy + 135, width: 120, height: 40 }
    };
}

const SHOP_ITEM_TITLES = {
    knife: '小刀',
    greatsword: '大刀',
    spear: '长枪',
    potion: `恢复药水 +${POTION_HEALING}`
};

// 绘制商城
function drawShop(ctx, canvas, score, upgradeLevels = {}) {
    if (!showShop) return;

    const rects = getShopRects(canvas);
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;

    ctx.save();
    drawPanel(ctx, rects.panel);

    // 标题与金币
    ctx.font = font(24, true);
    ctx.fillStyle = '#FF9800';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('商城', cx, cy - 170);

    ctx.font = font(16, true);
    ctx.fillStyle = '#FFE066';
    ctx.textAlign = 'right';
    ctx.fillText(`金币: ${score}`, cx + 215, cy - 168);

    // 分栏标题
    ctx.font = font(17, true);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#64b5f6';
    ctx.fillText('属性升级', cx - 115, cy - 127);
    ctx.fillStyle = '#ffb74d';
    ctx.fillText('武器与补给', cx + 115, cy - 127);

    // 属性升级按钮
    const upgradeColors = {
        speed: '#2196F3',
        jump: '#9C27B0',
        attack: '#E65100',
        maxHealth: '#4CAF50'
    };
    for (const item of rects.upgrades) {
        const rule = UPGRADE_RULES[item.type];
        const maxed = isUpgradeMaxed(item.type, upgradeLevels);
        const label = maxed
            ? `${rule.label} 已满级`
            : `${rule.label} (${getUpgradeCost(item.type, upgradeLevels)}金币)`;
        drawButton(ctx, item.rect, label, upgradeColors[item.type], {
            fontSize: 14,
            disabled: maxed
        });
    }

    // 武器与补给按钮
    const itemColors = {
        knife: '#FFC107',
        greatsword: '#FF9800',
        spear: '#F44336',
        potion: '#4CAF50'
    };
    for (const item of rects.weapons) {
        const title = SHOP_ITEM_TITLES[item.type];
        const price = item.type === 'potion' ? POTION_PRICE : weaponPrices[item.type];
        drawButton(ctx, item.rect, `${title} (${price}金币)`, itemColors[item.type], { fontSize: 14 });
    }

    // 关闭按钮
    drawButton(ctx, rects.close, '关闭', '#f44336', { fontSize: 16 });
    ctx.restore();
}

// 绘制分数和生命值
function drawHUD(ctx, canvas, score, playerHealth, maxHealth, attackPower, currentWeapon, assets, diamondsCollected) {
    ctx.save();
    ctx.textBaseline = 'middle';

    // 钻石进度（居中）
    const diamondText = `${diamondsCollected}/${config.diamondCount}`;
    ctx.font = font(28, true);
    const diamondTextWidth = ctx.measureText(diamondText).width;
    const iconSize = 32;
    const totalWidth = iconSize + 8 + diamondTextWidth;
    const diamondStartX = canvas.width / 2 - totalWidth / 2;
    if (assets.loaded && assets.diamond) {
        ctx.drawImage(assets.diamond, diamondStartX, 8, iconSize, iconSize);
    }
    ctx.textAlign = 'left';
    drawOutlinedText(ctx, diamondText, diamondStartX + iconSize + 8, 26, '#7ff7ff');

    // 金币
    ctx.font = font(28, true);
    ctx.textAlign = 'left';
    drawOutlinedText(ctx, `金币: ${score}`, 20, 28, '#FFE066');

    // 当前武器
    if (currentWeapon) {
        if (assets.loaded && assets[currentWeapon.type]) {
            ctx.drawImage(assets[currentWeapon.type], 20, 58, 44, 44);
        }
        const durability = Number.isFinite(currentWeapon.durability) ? currentWeapon.durability : '∞';
        ctx.font = font(20, true);
        drawOutlinedText(ctx, `${currentWeapon.name} (${durability})`, 72, 81, '#ffffff');
    } else {
        ctx.font = font(20, true);
        drawOutlinedText(ctx, '空手', 20, 81, '#ffffff');
    }

    // 攻击力（基础 + 武器）
    ctx.font = font(26, true);
    drawOutlinedText(ctx, `攻击力: ${attackPower}`, 20, 126, '#FFEE58');

    // 生命值
    ctx.font = font(26, true);
    if (assets.loaded && assets.hp) {
        ctx.drawImage(assets.hp, 20, 146, 44, 44);
        drawOutlinedText(ctx, `生命值: ${playerHealth}/${maxHealth}`, 72, 168, '#ff8a80');
    } else {
        drawOutlinedText(ctx, `生命值: ${playerHealth}/${maxHealth}`, 20, 168, '#ff8a80');
    }

    ctx.restore();
}

function getGameOverButtonRect(canvas, isGameWon) {
    return {
        x: canvas.width / 2 - 100,
        y: canvas.height / 2 + (isGameWon ? 200 : 80),
        width: 200,
        height: 60
    };
}

// 排行榜表格（游戏结束界面与排行榜界面共用）
function drawRankingTable(ctx, canvas, rankings, options = {}) {
    const {
        topY,
        maxRows = 5,
        rowHeight = 26,
        fontSize = 15,
        emptyText = '暂无排行榜数据'
    } = options;
    const cx = canvas.width / 2;
    const columns = [
        { label: '排名', x: cx - 160 },
        { label: '玩家', x: cx - 65 },
        { label: '时间', x: cx + 50 },
        { label: '金币', x: cx + 150 }
    ];

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (!rankings || rankings.length === 0) {
        ctx.font = font(fontSize);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.fillText(emptyText, cx, topY + 26);
        return;
    }

    ctx.font = font(fontSize, true);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    for (const column of columns) {
        ctx.fillText(column.label, column.x, topY);
    }

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - 195, topY + 12);
    ctx.lineTo(cx + 195, topY + 12);
    ctx.stroke();

    ctx.font = font(fontSize);
    const count = Math.min(rankings.length, maxRows);
    for (let i = 0; i < count; i++) {
        const ranking = rankings[i];
        const y = topY + 30 + i * rowHeight;
        ctx.fillStyle = i === 0 ? '#FFD700' : '#ffffff';
        ctx.fillText(`${i + 1}`, columns[0].x, y);
        ctx.fillText(ranking.name, columns[1].x, y);
        ctx.fillText(formatTime(ranking.time), columns[2].x, y);
        ctx.fillText(String(ranking.score), columns[3].x, y);
    }
}

// 绘制游戏结束界面
function drawGameOver(ctx, canvas, score, isGameWon, gameTime, rankings, diamondsCollected = 0) {
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;

    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.82)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (isGameWon) {
        ctx.fillStyle = '#66FF8A';
        ctx.font = font(52, true);
        ctx.fillText('恭喜通关!', cx, cy - 165);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = font(19);
        ctx.fillText('你成功收集了所有钻石，完成了冒险！', cx, cy - 124);

        ctx.fillStyle = '#FFE066';
        ctx.font = font(18, true);
        ctx.fillText(`通关时间 ${formatTime(gameTime)}　金币 ${score}　钻石 ${diamondsCollected}/${config.diamondCount}`, cx, cy - 94);

        ctx.fillStyle = '#FFD700';
        ctx.font = font(22, true);
        ctx.fillText('排行榜', cx, cy - 60);

        drawRankingTable(ctx, canvas, rankings, {
            topY: cy - 36,
            maxRows: 5,
            rowHeight: 25,
            fontSize: 14
        });

        drawButton(ctx, getGameOverButtonRect(canvas, true), '下一把', '#4CAF50', { fontSize: 24 });
    } else {
        ctx.fillStyle = '#FF5A5A';
        ctx.font = font(52, true);
        ctx.fillText('游戏结束!', cx, cy - 84);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = font(28, true);
        ctx.fillText(`最终金币: ${score}`, cx, cy - 24);

        ctx.fillStyle = '#FFE066';
        ctx.font = font(19);
        ctx.fillText(`坚持时间 ${formatTime(gameTime)}　钻石 ${diamondsCollected}/${config.diamondCount}`, cx, cy + 18);

        ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.font = font(15);
        ctx.fillText('注意躲避炸弹和 Boss，再来一次挑战更高分吧！', cx, cy + 50);

        drawButton(ctx, getGameOverButtonRect(canvas, false), '下一把', '#4CAF50', { fontSize: 24 });
    }

    ctx.restore();
}

// 格式化时间为 MM:SS 格式
function formatTime(seconds) {
    const totalSeconds = Math.max(0, Math.floor(seconds || 0));
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

function getRankingsCloseRect(canvas) {
    return {
        x: canvas.width / 2 - 60,
        y: canvas.height / 2 + 150,
        width: 120,
        height: 40
    };
}

// 绘制排行榜界面
function drawRankings(ctx, canvas, rankings) {
    if (!showRankings) return;

    const cx = canvas.width / 2;
    const cy = canvas.height / 2;

    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.84)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#FFD700';
    ctx.font = font(42, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('排行榜', cx, cy - 178);

    drawRankingTable(ctx, canvas, rankings, {
        topY: cy - 124,
        maxRows: 8,
        rowHeight: 29,
        fontSize: 16,
        emptyText: '暂无排行榜数据，先去通关一次吧！'
    });

    drawButton(ctx, getRankingsCloseRect(canvas), '关闭', '#f44336', { fontSize: 16 });
    ctx.restore();
}

// 处理点击事件
function handleClick(mouseX, mouseY, canvas, state = {}) {
    const {
        gameOver = false,
        isGameWon = false,
        score = 0,
        playerHealth = 0,
        maxHealth = 1,
        upgradeLevels = {}
    } = state;

    // 欢迎页面
    if (showWelcome) {
        const rects = getWelcomeRects(canvas);
        if (pointInRect(mouseX, mouseY, rects.start) && playerName.trim()) {
            playerName = playerName.trim();
            showWelcome = false;
        }
        return null;
    }

    // 游戏结束界面
    if (gameOver) {
        if (pointInRect(mouseX, mouseY, getGameOverButtonRect(canvas, isGameWon))) {
            return { action: 'restart' };
        }
        return null;
    }

    // 排行榜界面
    if (showRankings) {
        if (pointInRect(mouseX, mouseY, getRankingsCloseRect(canvas))) {
            showRankings = false;
        }
        return null;
    }

    const nav = getNavRects(canvas);

    // 顶部/底部导航按钮
    if (pointInRect(mouseX, mouseY, nav.menu)) {
        showMenu = !showMenu;
        showShop = false;
        return null;
    }
    if (pointInRect(mouseX, mouseY, nav.shop)) {
        showShop = !showShop;
        showMenu = false;
        return null;
    }
    if (pointInRect(mouseX, mouseY, nav.rankings)) {
        showRankings = true;
        showMenu = false;
        showShop = false;
        return null;
    }

    // 暂停菜单
    if (showMenu) {
        const rects = getMenuRects(canvas);
        if (pointInRect(mouseX, mouseY, rects.resume)) {
            showMenu = false;
            return null;
        }
        if (pointInRect(mouseX, mouseY, rects.restart)) {
            showMenu = false;
            return { action: 'restart' };
        }
        if (pointInRect(mouseX, mouseY, rects.exit)) {
            location.reload();
            return null;
        }
        return null;
    }

    // 商城
    if (showShop) {
        const rects = getShopRects(canvas);

        if (pointInRect(mouseX, mouseY, rects.close)) {
            showShop = false;
            return null;
        }

        for (const item of rects.upgrades) {
            if (!pointInRect(mouseX, mouseY, item.rect)) continue;

            const rule = UPGRADE_RULES[item.type];
            if (isUpgradeMaxed(item.type, upgradeLevels)) {
                addNotification(`${rule.label} 已达到最高等级`);
                return null;
            }

            const cost = getUpgradeCost(item.type, upgradeLevels);
            if (score < cost) {
                addNotification(`金币不足，需要 ${cost} 金币`);
                return null;
            }
            return { action: 'upgrade', upgradeType: item.type, cost };
        }

        for (const item of rects.weapons) {
            if (!pointInRect(mouseX, mouseY, item.rect)) continue;

            if (item.type === 'potion') {
                if (playerHealth >= maxHealth) {
                    addNotification('生命值已满，不需要恢复药水');
                    return null;
                }
                if (score < POTION_PRICE) {
                    addNotification(`金币不足，需要 ${POTION_PRICE} 金币`);
                    return null;
                }
                return { action: 'buyPotion', cost: POTION_PRICE };
            }

            const cost = weaponPrices[item.type];
            if (score < cost) {
                addNotification(`金币不足，需要 ${cost} 金币`);
                return null;
            }
            return { action: 'buyWeapon', weaponType: item.type, cost };
        }

        return null;
    }

    return null;
}

function closePanels() {
    showMenu = false;
    showShop = false;
    showRankings = false;
}

// Esc 键：优先关闭已打开的面板，否则打开/关闭暂停菜单
function togglePauseMenu() {
    if (showRankings || showShop) {
        showRankings = false;
        showShop = false;
        return;
    }
    showMenu = !showMenu;
}

export {
    showMenu,
    showShop,
    showWelcome,
    showRankings,
    drawWelcome,
    drawMenuButton,
    drawShopButton,
    drawRankingsButton,
    drawMenu,
    drawShop,
    drawRankings,
    drawHUD,
    drawGameOver,
    handleClick,
    addNotification,
    updateNotifications,
    drawNotifications,
    handleKeyboardInput,
    closePanels,
    togglePauseMenu,
    clearNotifications,
    playerName
};
