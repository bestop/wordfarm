'use strict';
// tokens 内联（网页版 painters/tokens.ts 中本文件用到的常量）
const COLORS = { SHADOW: 'rgba(0,0,0,0.14)' };
const SHADOW = { RX: 0.9, RY: 0.22, Y: 1.05 };
function safeRoundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.lineTo(x, y + h - rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.lineTo(x, y + rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
}
const plush_1 = require('./plush.js');
const { drawPlantToyBody } = require('./plantToy.js'); // 玩具造型（整局统一，p.skin==='toy'）
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const PAL = {
    leaf: { light: '#C9EF9E', mid: '#7CC45F', dark: '#4E9438', stitch: 'rgba(70,130,50,0.6)' },
    stem: '#5FA84C',
    shooter: { light: '#D2F2A8', mid: '#7ED957', dark: '#4C9A34', stitch: 'rgba(62,120,40,0.6)' },
    freezer: { light: '#D6F6FC', mid: '#7ED3E8', dark: '#3E9AB8', stitch: 'rgba(50,125,155,0.6)' },
    crystal: { light: '#FFFFFF', mid: '#C8F2FA', dark: '#8AD4E8', stitch: 'rgba(90,170,200,0.6)' },
    sunflowerFace: { light: '#FFDE96', mid: '#F5A83C', dark: '#D67E1E', stitch: 'rgba(160,95,25,0.6)' },
    petal: { light: '#FFEFA8', mid: '#FFC93C', dark: '#E89B1C', stitch: 'rgba(190,125,25,0.55)' },
    wall: { light: '#EBC79E', mid: '#C08A54', dark: '#96683A', stitch: 'rgba(120,80,45,0.6)' },
    cherry: { light: '#FFB3A3', mid: '#F0524A', dark: '#B92E2E', stitch: 'rgba(150,45,45,0.6)' },
    chomper: { light: '#E3B8F2', mid: '#A55FD4', dark: '#7138A8', stitch: 'rgba(105,60,160,0.6)' },
    chomperMouth: { light: '#8A4A7A', mid: '#5E2A5E', dark: '#3E1A42', stitch: 'rgba(90,50,110,0.6)' },
    fire: { light: '#FFD9A3', mid: '#F58A3C', dark: '#D85E1E', stitch: 'rgba(165,85,30,0.6)' },
    flameOuter: { light: '#FFB37A', mid: '#F56A2E', dark: '#C94A1A', stitch: 'rgba(180,80,35,0.55)' },
    flameInner: { light: '#FFF3B0', mid: '#FFD93C', dark: '#F5A81C', stitch: 'rgba(200,140,30,0.55)' },
};
const SEED = {
    sunflower: 1101, shooter: 2202, wall: 3303, freezer: 4404,
    cherry: 5505, chomper: 6606, fire: 7707,
};
/** 叶座 + 茎（射手类共用） */
function leafBase(ctx, r, stemTopY) {
    ctx.save();
    ctx.strokeStyle = PAL.stem;
    ctx.lineWidth = r * 0.20;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, r * 0.98);
    ctx.quadraticCurveTo(-r * 0.05, r * 0.55, 0, stemTopY);
    ctx.stroke();
    ctx.restore();
    for (const s of [-1, 1]) {
        ctx.save();
        ctx.translate(s * r * 0.52, r * 0.94);
        ctx.rotate(s * 0.42);
        (0, plush_1.plushBall)(ctx, 0, 0, r * 0.58, r * 0.27, PAL.leaf);
        (0, plush_1.stitchLine)(ctx, -r * 0.42, 0, r * 0.42, 0, PAL.leaf.stitch, r * 0.045);
        ctx.restore();
    }
}
/** 毛绒炮筒（朝右微仰） */
function cannon(ctx, r, cx, cy, pal, inner) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.16);
    (0, plush_1.plushBall)(ctx, 0, 0, r * 0.52, r * 0.38, pal);
    ctx.fillStyle = inner;
    ctx.beginPath();
    ctx.ellipse(r * 0.38, 0, r * 0.19, r * 0.25, 0, 0, Math.PI * 2);
    ctx.fill();
    (0, plush_1.stitchEllipse)(ctx, r * 0.30, 0, r * 0.22, r * 0.28, pal.stitch, r * 0.045);
    ctx.restore();
}
function brows(ctx, r, cx, cy, dx, color, kind) {
    const w = r * 0.055;
    if (kind === 'angry') {
        (0, plush_1.stitchLine)(ctx, cx - dx - r * 0.20, cy - r * 0.10, cx - dx + r * 0.16, cy + r * 0.06, color, w);
        (0, plush_1.stitchLine)(ctx, cx + dx + r * 0.20, cy - r * 0.10, cx + dx - r * 0.16, cy + r * 0.06, color, w);
    }
    else {
        (0, plush_1.stitchLine)(ctx, cx - dx - r * 0.18, cy + r * 0.05, cx - dx + r * 0.16, cy - r * 0.10, color, w);
        (0, plush_1.stitchLine)(ctx, cx + dx + r * 0.18, cy + r * 0.05, cx + dx - r * 0.16, cy - r * 0.10, color, w);
    }
}
/** 总入口：ctx 已平移至植物中心（0,0）。含阴影 / 主体 / 血条 */
function drawPlantArt(ctx, p, r) {
    (0, plush_1.plushSeed)(SEED[p.type] ?? 999);
    ctx.fillStyle = COLORS.SHADOW;
    ctx.beginPath();
    ctx.ellipse(0, r * SHADOW.Y, r * SHADOW.RX, r * SHADOW.RY, 0, 0, Math.PI * 2);
    ctx.fill();
    if (p.skin === 'toy') {
        drawPlantToyBody(ctx, p, r);
    }
    else switch (p.type) {
        case 'shooter':
            drawShooter(ctx, r);
            break;
        case 'wall':
            drawWall(ctx, p, r);
            break;
        case 'freezer':
            drawFreezer(ctx, r);
            break;
        case 'cherry':
            drawCherry(ctx, p, r);
            break;
        case 'chomper':
            drawChomper(ctx, p, r);
            break;
        case 'sunflower':
            drawSunflower(ctx, r);
            break;
        case 'fire':
            drawFire(ctx, r);
            break;
        default:
            drawWall(ctx, p, r);
            break;
    }
    // 血条（受伤时显示）
    if (p.maxHealth > 1 && p.health < p.maxHealth) {
        const hpRatio = clamp01(p.health / p.maxHealth);
        const barW = r * 1.8;
        const barH = Math.max(4, r * 0.12);
        const barY = -r * 1.62;
        ctx.globalAlpha = 1;
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.beginPath();
        (0, safeRoundRect)(ctx, -barW / 2, barY, barW, barH, barH / 2);
        ctx.fill();
        ctx.fillStyle = hpRatio > 0.5 ? '#7CB342' : hpRatio > 0.25 ? '#F5B301' : '#E53935';
        ctx.beginPath();
        (0, safeRoundRect)(ctx, -barW / 2, barY, Math.max(barH, barW * hpRatio), barH, barH / 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.65)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        (0, safeRoundRect)(ctx, -barW / 2, barY, barW, barH, barH / 2);
        ctx.stroke();
    }
}
function drawShooter(ctx, r) {
    leafBase(ctx, r, r * 0.30);
    const cy = -r * 0.28;
    (0, plush_1.plushBall)(ctx, 0, cy, r * 0.94, r * 0.90, PAL.shooter);
    (0, plush_1.stitchEllipse)(ctx, 0, cy, r * 0.79, r * 0.75, PAL.shooter.stitch, r * 0.045);
    cannon(ctx, r, r * 0.82, cy - r * 0.20, PAL.shooter, '#2F6B1E');
    // 头顶小芽
    ctx.save();
    ctx.strokeStyle = PAL.stem;
    ctx.lineWidth = r * 0.07;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-r * 0.08, cy - r * 0.86);
    ctx.quadraticCurveTo(-r * 0.14, cy - r * 1.06, -r * 0.30, cy - r * 1.10);
    ctx.stroke();
    ctx.translate(-r * 0.42, cy - r * 1.12);
    ctx.rotate(-0.55);
    (0, plush_1.plushBall)(ctx, 0, 0, r * 0.26, r * 0.14, PAL.leaf);
    ctx.restore();
    (0, plush_1.buttonEye)(ctx, -r * 0.34, cy - r * 0.14, r * 0.145);
    (0, plush_1.buttonEye)(ctx, r * 0.28, cy - r * 0.16, r * 0.145);
    (0, plush_1.feltBlush)(ctx, -r * 0.60, cy + r * 0.26, r * 0.21);
    (0, plush_1.stitchArc)(ctx, -r * 0.04, cy + r * 0.18, r * 0.27, Math.PI * 0.18, Math.PI * 0.72, '#3E6B28', r * 0.05);
}
function drawFreezer(ctx, r) {
    leafBase(ctx, r, r * 0.30);
    const cy = -r * 0.28;
    (0, plush_1.plushBall)(ctx, 0, cy, r * 0.94, r * 0.90, PAL.freezer);
    (0, plush_1.stitchEllipse)(ctx, 0, cy, r * 0.79, r * 0.75, PAL.freezer.stitch, r * 0.045);
    cannon(ctx, r, r * 0.82, cy - r * 0.20, PAL.freezer, '#1E6B7A');
    // 头顶冰晶（毛毡三角簇）
    const cry = PAL.crystal;
    (0, plush_1.feltTriangle)(ctx, -r * 0.30, cy - r * 0.78, -r * 0.06, cy - r * 0.80, -r * 0.20, cy - r * 1.28, cry);
    (0, plush_1.feltTriangle)(ctx, -r * 0.02, cy - r * 0.84, r * 0.26, cy - r * 0.80, r * 0.10, cy - r * 1.44, cry);
    (0, plush_1.feltTriangle)(ctx, r * 0.22, cy - r * 0.76, r * 0.44, cy - r * 0.70, r * 0.38, cy - r * 1.12, cry);
    // 雪花贴片
    (0, plush_1.feltPatch)(ctx, -r * 0.52, cy + r * 0.42, r * 0.34, r * 0.34, '#EAFBFF', 'rgba(90,170,200,0.7)', 0.3);
    brows(ctx, r, 0, cy - r * 0.38, r * 0.32, '#2A6B84', 'angry');
    (0, plush_1.buttonEye)(ctx, -r * 0.34, cy - r * 0.12, r * 0.145);
    (0, plush_1.buttonEye)(ctx, r * 0.28, cy - r * 0.14, r * 0.145);
    (0, plush_1.feltBlush)(ctx, -r * 0.60, cy + r * 0.26, r * 0.21, '140,210,245');
    (0, plush_1.stitchLine)(ctx, -r * 0.16, cy + r * 0.34, r * 0.14, cy + r * 0.34, '#2A6B84', r * 0.05);
}
function drawSunflower(ctx, r) {
    leafBase(ctx, r, r * 0.34);
    const cy = -r * 0.30;
    // 花瓣两层毛毡瓣
    for (let layer = 0; layer < 2; layer++) {
        const n = layer === 0 ? 14 : 12;
        const dist = layer === 0 ? r * 0.92 : r * 0.78;
        for (let i = 0; i < n; i++) {
            const a = (i / n) * Math.PI * 2 + layer * 0.24;
            ctx.save();
            ctx.translate(Math.cos(a) * dist, cy + Math.sin(a) * dist);
            ctx.rotate(a);
            (0, plush_1.plushBall)(ctx, 0, 0, layer === 0 ? r * 0.38 : r * 0.32, r * 0.19, PAL.petal, { fur: r * 0.07 });
            ctx.restore();
        }
    }
    (0, plush_1.plushBall)(ctx, 0, cy, r * 0.74, r * 0.71, PAL.sunflowerFace);
    (0, plush_1.stitchEllipse)(ctx, 0, cy, r * 0.60, r * 0.57, PAL.sunflowerFace.stitch, r * 0.045);
    (0, plush_1.buttonEye)(ctx, -r * 0.26, cy - r * 0.10, r * 0.13);
    (0, plush_1.buttonEye)(ctx, r * 0.26, cy - r * 0.10, r * 0.13);
    (0, plush_1.feltBlush)(ctx, -r * 0.46, cy + r * 0.20, r * 0.19);
    (0, plush_1.feltBlush)(ctx, r * 0.46, cy + r * 0.20, r * 0.19);
    (0, plush_1.stitchArc)(ctx, 0, cy + r * 0.10, r * 0.30, Math.PI * 0.15, Math.PI * 0.85, '#8A5514', r * 0.055);
}
function drawWall(ctx, p, r) {
    const cy = -r * 0.05;
    // 小脚
    (0, plush_1.plushBall)(ctx, -r * 0.38, r * 1.0, r * 0.26, r * 0.14, PAL.wall);
    (0, plush_1.plushBall)(ctx, r * 0.38, r * 1.0, r * 0.26, r * 0.14, PAL.wall);
    (0, plush_1.plushBall)(ctx, 0, cy, r * 0.84, r * 1.02, PAL.wall);
    (0, plush_1.stitchEllipse)(ctx, 0, cy, r * 0.69, r * 0.87, PAL.wall.stitch, r * 0.045);
    // 坚果纹刺绣弧
    ctx.save();
    ctx.strokeStyle = 'rgba(140,95,55,0.45)';
    ctx.lineWidth = r * 0.045;
    ctx.setLineDash([r * 0.11, r * 0.1]);
    ctx.lineCap = 'round';
    for (const dx of [-0.38, 0.38]) {
        ctx.beginPath();
        ctx.ellipse(dx * r, cy, r * 0.2, r * 0.74, 0, Math.PI * 0.6, Math.PI * 1.4);
        ctx.stroke();
    }
    ctx.restore();
    // 头顶小芽
    ctx.save();
    ctx.translate(0, cy - r * 1.08);
    ctx.rotate(0.3);
    (0, plush_1.plushBall)(ctx, 0, 0, r * 0.23, r * 0.13, PAL.leaf);
    ctx.restore();
    // 受伤补丁（血量越低补丁越多，像被缝补过的玩偶）
    const hp = p.maxHealth > 0 ? p.health / p.maxHealth : 1;
    if (hp < 0.75)
        (0, plush_1.feltPatch)(ctx, -r * 0.48, cy + r * 0.48, r * 0.42, r * 0.36, '#F2D8B8', 'rgba(150,100,60,0.8)', -0.25);
    if (hp < 0.45)
        (0, plush_1.feltPatch)(ctx, r * 0.5, cy - r * 0.42, r * 0.38, r * 0.34, '#E8B8C8', 'rgba(170,100,130,0.8)', 0.3);
    if (hp < 0.22)
        (0, plush_1.feltPatch)(ctx, r * 0.12, cy + r * 0.72, r * 0.36, r * 0.3, '#B8D8E8', 'rgba(100,140,170,0.8)', 0.15);
    brows(ctx, r, 0, cy - r * 0.42, r * 0.30, '#6B4525', 'worried');
    (0, plush_1.buttonEye)(ctx, -r * 0.30, cy - r * 0.18, r * 0.15);
    (0, plush_1.buttonEye)(ctx, r * 0.30, cy - r * 0.18, r * 0.15);
    (0, plush_1.feltBlush)(ctx, -r * 0.54, cy + r * 0.18, r * 0.19);
    (0, plush_1.feltBlush)(ctx, r * 0.54, cy + r * 0.18, r * 0.19);
    (0, plush_1.stitchArc)(ctx, 0, cy + r * 0.44, r * 0.23, Math.PI * 1.15, Math.PI * 1.85, '#6B4525', r * 0.05);
}
function drawCherry(ctx, p, r) {
    // 茎 + 叶
    ctx.save();
    ctx.strokeStyle = '#5E8A3C';
    ctx.lineWidth = r * 0.09;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-r * 0.34, -r * 0.52);
    ctx.quadraticCurveTo(-r * 0.1, -r * 1.05, r * 0.22, -r * 1.12);
    ctx.moveTo(r * 0.44, -r * 0.34);
    ctx.quadraticCurveTo(r * 0.36, -r * 0.85, r * 0.22, -r * 1.12);
    ctx.stroke();
    ctx.translate(r * 0.38, -r * 1.16);
    ctx.rotate(0.35);
    (0, plush_1.plushBall)(ctx, 0, 0, r * 0.34, r * 0.17, PAL.leaf);
    ctx.restore();
    // 双果
    (0, plush_1.plushBall)(ctx, -r * 0.36, r * 0.18, r * 0.66, r * 0.64, PAL.cherry);
    (0, plush_1.plushBall)(ctx, r * 0.46, r * 0.34, r * 0.56, r * 0.54, PAL.cherry);
    (0, plush_1.stitchEllipse)(ctx, -r * 0.36, r * 0.18, r * 0.52, r * 0.5, PAL.cherry.stitch, r * 0.042);
    (0, plush_1.stitchEllipse)(ctx, r * 0.46, r * 0.34, r * 0.43, r * 0.41, PAL.cherry.stitch, r * 0.042);
    // 大果怒脸 / 小果惊脸
    brows(ctx, r, -r * 0.36, -r * 0.16, r * 0.24, '#7A1E1E', 'angry');
    (0, plush_1.buttonEye)(ctx, -r * 0.58, r * 0.06, r * 0.125);
    (0, plush_1.buttonEye)(ctx, -r * 0.14, r * 0.06, r * 0.125);
    (0, plush_1.feltBlush)(ctx, -r * 0.78, r * 0.34, r * 0.17);
    (0, plush_1.stitchArc)(ctx, -r * 0.36, r * 0.52, r * 0.17, Math.PI * 1.12, Math.PI * 1.88, '#7A1E1E', r * 0.048);
    (0, plush_1.buttonEye)(ctx, r * 0.34, r * 0.24, r * 0.11);
    (0, plush_1.buttonEye)(ctx, r * 0.60, r * 0.24, r * 0.11);
    (0, plush_1.feltBlush)(ctx, r * 0.72, r * 0.48, r * 0.15);
    ctx.save();
    ctx.strokeStyle = '#7A1E1E';
    ctx.lineWidth = r * 0.045;
    ctx.setLineDash([r * 0.09, r * 0.08]);
    ctx.beginPath();
    ctx.arc(r * 0.47, r * 0.52, r * 0.1, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    // 引信火花（蓄力时）
    if (p.fuseTimer > 0) {
        const k = clamp01(p.fuseTimer / 2000);
        const sx = r * 0.22;
        const sy = -r * 1.18;
        ctx.save();
        ctx.fillStyle = '#FFD93C';
        ctx.strokeStyle = '#F5A81C';
        ctx.lineWidth = r * 0.04;
        ctx.beginPath();
        const spikes = 8;
        const outer = r * (0.16 + (1 - k) * 0.14);
        for (let i = 0; i < spikes * 2; i++) {
            const a = (i / (spikes * 2)) * Math.PI * 2;
            const rad = i % 2 === 0 ? outer : outer * 0.45;
            const x = sx + Math.cos(a) * rad;
            const y = sy + Math.sin(a) * rad;
            if (i === 0)
                ctx.moveTo(x, y);
            else
                ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
    }
}
function drawChomper(ctx, p, r) {
    leafBase(ctx, r, r * 0.42);
    const cy = -r * 0.34;
    const snap = p.chomperState === 'snap';
    const swallow = p.chomperState === 'swallow';
    const jawOpen = snap ? 0.06 : swallow ? 0.22 : 0.5;
    // 下颚
    ctx.save();
    ctx.translate(r * 0.1, cy + r * 0.52);
    ctx.rotate(jawOpen * 0.55);
    (0, plush_1.plushBall)(ctx, r * 0.18, r * 0.16, r * 0.72, r * 0.34, PAL.chomper);
    ctx.restore();
    // 口腔（张嘴时露出的深色毛毡内衬）
    if (!snap) {
        (0, plush_1.plushBall)(ctx, r * 0.34, cy + r * 0.34, r * 0.56, r * (0.18 + jawOpen * 0.34), PAL.chomperMouth, { fur: r * 0.05 });
    }
    // 上头
    (0, plush_1.plushBall)(ctx, 0, cy, r * 0.92, r * 0.82, PAL.chomper);
    (0, plush_1.stitchEllipse)(ctx, 0, cy, r * 0.77, r * 0.68, PAL.chomper.stitch, r * 0.045);
    // 斑点贴片
    (0, plush_1.feltPatch)(ctx, -r * 0.52, cy - r * 0.34, r * 0.3, r * 0.26, '#C89AE8', 'rgba(120,70,170,0.8)', -0.4);
    (0, plush_1.feltPatch)(ctx, r * 0.18, cy - r * 0.58, r * 0.26, r * 0.22, '#E8B8D8', 'rgba(170,100,150,0.8)', 0.3);
    // 毛毡尖牙（上排向下）
    const tooth = { light: '#FFFFFF', mid: '#FFF6E3', dark: '#E8D8B8', stitch: 'rgba(180,160,120,0.6)' };
    for (let i = 0; i < 5; i++) {
        const tx = -r * 0.28 + i * r * 0.3;
        const ty = cy + r * (0.52 - Math.abs(i - 2) * 0.05);
        (0, plush_1.feltTriangle)(ctx, tx, ty, tx + r * 0.2, ty, tx + r * 0.1, ty + r * (snap ? 0.16 : 0.26), tooth);
    }
    if (!snap) {
        for (let i = 0; i < 4; i++) {
            const tx = -r * 0.12 + i * r * 0.3;
            const ty = cy + r * (0.78 + jawOpen * 0.3);
            (0, plush_1.feltTriangle)(ctx, tx, ty, tx + r * 0.18, ty, tx + r * 0.09, ty - r * 0.2, tooth);
        }
    }
    brows(ctx, r, -r * 0.1, cy - r * 0.46, r * 0.3, '#4A2370', 'angry');
    (0, plush_1.buttonEye)(ctx, -r * 0.42, cy - r * 0.22, r * 0.14);
    (0, plush_1.buttonEye)(ctx, r * 0.2, cy - r * 0.24, r * 0.14);
    (0, plush_1.feltBlush)(ctx, -r * 0.66, cy + r * 0.14, r * 0.19, '220,150,240');
}
function drawFire(ctx, r) {
    leafBase(ctx, r, r * 0.30);
    const cy = -r * 0.28;
    (0, plush_1.plushBall)(ctx, 0, cy, r * 0.94, r * 0.90, PAL.fire);
    (0, plush_1.stitchEllipse)(ctx, 0, cy, r * 0.79, r * 0.75, PAL.fire.stitch, r * 0.045);
    cannon(ctx, r, r * 0.82, cy - r * 0.20, PAL.fire, '#7A2E10');
    // 头顶毛毡火焰（三瓣外焰 + 内焰）
    const fo = PAL.flameOuter;
    const fi = PAL.flameInner;
    (0, plush_1.feltTriangle)(ctx, -r * 0.52, cy - r * 0.66, -r * 0.08, cy - r * 0.78, -r * 0.38, cy - r * 1.3, fo);
    (0, plush_1.feltTriangle)(ctx, -r * 0.14, cy - r * 0.82, r * 0.34, cy - r * 0.8, r * 0.06, cy - r * 1.52, fo);
    (0, plush_1.feltTriangle)(ctx, r * 0.26, cy - r * 0.72, r * 0.62, cy - r * 0.6, r * 0.52, cy - r * 1.18, fo);
    (0, plush_1.feltTriangle)(ctx, -r * 0.12, cy - r * 0.8, r * 0.24, cy - r * 0.78, r * 0.05, cy - r * 1.24, fi);
    brows(ctx, r, 0, cy - r * 0.38, r * 0.32, '#8A3A14', 'angry');
    (0, plush_1.buttonEye)(ctx, -r * 0.34, cy - r * 0.12, r * 0.145);
    (0, plush_1.buttonEye)(ctx, r * 0.28, cy - r * 0.14, r * 0.145);
    (0, plush_1.feltBlush)(ctx, -r * 0.60, cy + r * 0.26, r * 0.21, '255,160,110');
    // 咬牙刺绣嘴
    ctx.save();
    ctx.fillStyle = '#FFF6E3';
    ctx.beginPath();
    (0, safeRoundRect)(ctx, -r * 0.2, cy + r * 0.3, r * 0.36, r * 0.18, r * 0.06);
    ctx.fill();
    ctx.strokeStyle = '#8A3A14';
    ctx.lineWidth = r * 0.04;
    ctx.setLineDash([r * 0.08, r * 0.07]);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-r * 0.02, cy + r * 0.3);
    ctx.lineTo(-r * 0.02, cy + r * 0.48);
    ctx.stroke();
    ctx.restore();
}
/** 毛绒笑脸（阳光球专用：纽扣眼 + 刺绣微笑） */
function drawCuteFace(ctx, r, cy) {
    (0, plush_1.buttonEye)(ctx, -r * 0.34, cy - r * 0.08, r * 0.15);
    (0, plush_1.buttonEye)(ctx, r * 0.34, cy - r * 0.08, r * 0.15);
    (0, plush_1.feltBlush)(ctx, -r * 0.58, cy + r * 0.28, r * 0.22);
    (0, plush_1.feltBlush)(ctx, r * 0.58, cy + r * 0.28, r * 0.22);
    (0, plush_1.stitchArc)(ctx, 0, cy + r * 0.14, r * 0.34, Math.PI * 0.18, Math.PI * 0.82, '#A86A14', Math.max(1.6, r * 0.07));
}

module.exports = { drawPlantArt, drawCuteFace };
