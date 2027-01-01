'use strict';
// utils/plantToy.js - 植物「玩具」造型（塑料玩具质感，每株种下随机毛绒/玩具混搭）
// 由网页版 src/game/painters/plantToy.ts 同源移植（tsc 转译 + safeRoundRect 内联），改造型先改 TS 再同步
// safeRoundRect 内联（与 plantPainter.js 同款）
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
const tokens_1 = { safeRoundRect };
// src/game/painters/plantToy.ts - 植物「玩具」造型（塑料玩具质感，与毛绒套每株随机混搭）
//   · 设计语言与僵尸玩具套一致：光滑塑料光泽（强高光斑+饱和配色）/ 球形关节+接缝圈
//     / 模塑叶片花瓣 / 印刷式大眼睛、腮红与雀斑 / 受伤=塑料划痕裂纹（非毛绒补丁）
//   · 七型保持毛绒套的剪影与功能辨识（炮筒/冰晶/双樱桃/尖牙/火瓣），几何坐标对齐
//   · 阴影与血条由 plantPainter.drawPlantArt 统一绘制，本文件只画主体
const clamp01 = (v) => Math.max(0, Math.min(1, v));
// 饱和塑料配色（比毛绒套更鲜艳）
const PAL = {
    leaf: { light: '#B8F28A', mid: '#5FC93E', dark: '#37942A' },
    stem: { light: '#9BE86A', mid: '#4FB832', dark: '#2E7D1E' },
    shooter: { light: '#CFF79A', mid: '#6FE04A', dark: '#3FA82A' },
    freezer: { light: '#D8FAFF', mid: '#5ED4F2', dark: '#2196C4' },
    crystal: { light: '#FFFFFF', mid: '#BFF2FF', dark: '#5EC8E8' },
    sunflowerFace: { light: '#FFE29A', mid: '#FFB02E', dark: '#E07E0E' },
    petal: { light: '#FFF3A0', mid: '#FFD21A', dark: '#F29A00' },
    wall: { light: '#F5D9A8', mid: '#D99A52', dark: '#A86A2E' },
    cherry: { light: '#FFB0A0', mid: '#FF3B30', dark: '#C41E1E' },
    chomper: { light: '#E8B8FF', mid: '#B45FE8', dark: '#7E34B8' },
    chomperMouth: { light: '#9A4A8A', mid: '#6E2A6E', dark: '#47184E' },
    tongue: { light: '#FFB8D0', mid: '#FF7FA8', dark: '#E0527E' },
    fire: { light: '#FFD9A3', mid: '#FF8A2E', dark: '#DE5E0E' },
    flameOuter: { light: '#FFC37A', mid: '#FF6A1A', dark: '#D64508' },
    flameInner: { light: '#FFF6B0', mid: '#FFDE2E', dark: '#F5A800' },
    tooth: { light: '#FFFFFF', mid: '#FFF6E3', dark: '#D8C49A' },
};
/** 塑料球/椭球：径向渐变 + 强高光斑 + 底部反光 + 细描边（与 zombieToy 同款） */
function plastic(ctx, x, y, rx, ry, pal, rot = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    const g = ctx.createRadialGradient(-rx * 0.38, -ry * 0.42, Math.min(rx, ry) * 0.12, 0, 0, Math.max(rx, ry) * 1.18);
    g.addColorStop(0, pal.light);
    g.addColorStop(0.52, pal.mid);
    g.addColorStop(1, pal.dark);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = pal.dark;
    ctx.globalAlpha = 0.38;
    ctx.lineWidth = Math.max(1, rx * 0.045);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.beginPath();
    ctx.ellipse(-rx * 0.4, -ry * 0.48, rx * 0.34, ry * 0.17, -0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath();
    ctx.ellipse(-rx * 0.52, -ry * 0.58, rx * 0.11, ry * 0.07, -0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = Math.max(1, ry * 0.07);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.ellipse(0, 0, rx * 0.86, ry * 0.86, 0, Math.PI * 0.22, Math.PI * 0.62);
    ctx.stroke();
    ctx.restore();
}
/** 球形关节：圆球 + 模塑接缝圈 + 中心小凹点（与 zombieToy 同款） */
function joint(ctx, x, y, r, pal) {
    plastic(ctx, x, y, r, r, pal);
    ctx.save();
    ctx.strokeStyle = pal.dark;
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = Math.max(1, r * 0.09);
    ctx.beginPath();
    ctx.ellipse(x, y, r * 0.78, r * 0.78, 0, Math.PI * 0.15, Math.PI * 1.15);
    ctx.stroke();
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = pal.dark;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}
/** 胶囊肢段（茎/樱桃梗，塑料圆头） */
function limb(ctx, x1, y1, x2, y2, w, pal) {
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    const len = Math.hypot(x2 - x1, y2 - y1);
    const ang = Math.atan2(y2 - y1, x2 - x1);
    plastic(ctx, mx, my, len / 2 + w * 0.32, w / 2, pal, ang);
}
/** 印刷式大眼睛：白眼球 + 彩虹膜 + 瞳孔 + 双高光 + 上眼线（与 zombieToy 同款） */
function printedEye(ctx, x, y, r, lookX = 0, lookY = 0, iris = '#4A6B1E') {
    ctx.save();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(x, y, r * 0.82, r, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(60,50,40,0.35)';
    ctx.lineWidth = r * 0.07;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(x, y, r * 0.82, r, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = iris;
    ctx.beginPath();
    ctx.arc(x + lookX * r, y + lookY * r, r * 0.46, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#241A12';
    ctx.beginPath();
    ctx.arc(x + lookX * r, y + lookY * r, r * 0.26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(x + lookX * r - r * 0.14, y + lookY * r - r * 0.16, r * 0.13, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + lookX * r + r * 0.16, y + lookY * r + r * 0.14, r * 0.07, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.strokeStyle = '#3A2E22';
    ctx.lineWidth = r * 0.11;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.ellipse(x, y, r * 0.84, r * 1.0, 0, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();
    ctx.restore();
}
/** 印刷腮红 + 雀斑点 */
function printedBlush(ctx, x, y, r, rgb = '255,120,150') {
    ctx.save();
    ctx.fillStyle = `rgba(${rgb},0.5)`;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.62, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(190,110,60,0.55)';
    for (const [dx, dy] of [[-0.35, -0.1], [0.05, -0.28], [0.42, -0.05]]) {
        ctx.beginPath();
        ctx.arc(x + dx * r, y + dy * r, Math.max(1, r * 0.09), 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();
}
/** 模塑合模线：沿身体侧面的细弧线 */
function moldSeam(ctx, x, y, rx, ry, color, w) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, Math.PI * 0.72, Math.PI * 1.28);
    ctx.stroke();
    ctx.restore();
}
/** 印刷眉毛（实线，非刺绣虚线） */
function brows(ctx, r, cx, cy, dx, color, kind) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = r * 0.07;
    ctx.lineCap = 'round';
    const seg = (x1, y1, x2, y2) => {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.quadraticCurveTo((x1 + x2) / 2, Math.min(y1, y2) - r * 0.04, x2, y2);
        ctx.stroke();
    };
    if (kind === 'angry') {
        seg(cx - dx - r * 0.2, cy - r * 0.1, cx - dx + r * 0.16, cy + r * 0.06);
        seg(cx + dx + r * 0.2, cy - r * 0.1, cx + dx - r * 0.16, cy + r * 0.06);
    }
    else {
        seg(cx - dx - r * 0.18, cy + r * 0.05, cx - dx + r * 0.16, cy - r * 0.1);
        seg(cx + dx + r * 0.18, cy + r * 0.05, cx + dx - r * 0.16, cy - r * 0.1);
    }
    ctx.restore();
}
/** 印刷嘴弧（实线） */
function mouthArc(ctx, x, y, r, a0, a1, color, w) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(x, y, r, a0, a1);
    ctx.stroke();
    ctx.restore();
}
/** 模塑叶片：塑料椭圆 + 中央叶脉凹线 */
function toyLeaf(ctx, x, y, rx, ry, rot) {
    plastic(ctx, x, y, rx, ry, PAL.leaf, rot);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.strokeStyle = PAL.leaf.dark;
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = Math.max(1, ry * 0.14);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-rx * 0.72, 0);
    ctx.quadraticCurveTo(0, -ry * 0.18, rx * 0.78, 0);
    ctx.stroke();
    ctx.restore();
}
/** 叶座 + 茎（射手类共用）：茎胶囊 + 根部球关节 + 模塑双叶 */
function leafBase(ctx, r, stemTopY) {
    limb(ctx, 0, r * 0.98, 0, stemTopY, r * 0.24, PAL.stem);
    joint(ctx, 0, r * 0.92, r * 0.17, PAL.stem);
    for (const s of [-1, 1]) {
        toyLeaf(ctx, s * r * 0.52, r * 0.94, r * 0.58, r * 0.27, s * 0.42);
    }
}
/** 塑料炮筒（朝右微仰）：筒身 + 根部关节环 + 炮口环 + 深色炮口 */
function cannon(ctx, r, cx, cy, pal, inner) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.16);
    joint(ctx, -r * 0.34, 0, r * 0.24, pal);
    plastic(ctx, 0, 0, r * 0.52, r * 0.38, pal);
    // 炮口环（模塑凸环）
    ctx.save();
    ctx.strokeStyle = pal.dark;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = r * 0.07;
    ctx.beginPath();
    ctx.ellipse(r * 0.3, 0, r * 0.2, r * 0.3, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = inner;
    ctx.beginPath();
    ctx.ellipse(r * 0.38, 0, r * 0.19, r * 0.25, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath();
    ctx.ellipse(r * 0.33, -r * 0.12, r * 0.06, r * 0.09, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}
/** 塑料三角片（冰晶/火焰/尖牙）：渐变填充 + 高光边 */
function toyTriangle(ctx, x1, y1, x2, y2, x3, y3, pal) {
    ctx.save();
    const minY = Math.min(y1, y2, y3);
    const maxY = Math.max(y1, y2, y3);
    const g = ctx.createLinearGradient(0, minY, 0, maxY);
    g.addColorStop(0, pal.light);
    g.addColorStop(0.55, pal.mid);
    g.addColorStop(1, pal.dark);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.lineTo(x3, y3);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = pal.dark;
    ctx.globalAlpha = 0.4;
    ctx.lineWidth = Math.max(1, (maxY - minY) * 0.05);
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.globalAlpha = 0.75;
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.moveTo(x1 + (x3 - x1) * 0.18, y1 + (y3 - y1) * 0.18);
    ctx.lineTo(x3, y3);
    ctx.stroke();
    ctx.restore();
}
function sparkle(ctx, x, y, r) {
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.quadraticCurveTo(x, y, x, y + r);
    ctx.quadraticCurveTo(x, y, x - r, y);
    ctx.quadraticCurveTo(x, y, x, y - r);
    ctx.fill();
    ctx.restore();
}
/** 塑料划痕（受伤）：浅色细线 + 暗边 */
function scratch(ctx, x, y, len, ang, r) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(90,55,25,0.55)';
    ctx.lineWidth = r * 0.045;
    ctx.beginPath();
    ctx.moveTo(-len / 2, r * 0.02);
    ctx.lineTo(len / 2, r * 0.02);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,250,235,0.9)';
    ctx.lineWidth = r * 0.035;
    ctx.beginPath();
    ctx.moveTo(-len / 2, -r * 0.015);
    ctx.lineTo(len / 2, -r * 0.015);
    ctx.stroke();
    ctx.restore();
}
/** 塑料裂纹（重伤）：锯齿折线 */
function crack(ctx, x, y, r, seed) {
    ctx.save();
    ctx.strokeStyle = 'rgba(80,48,20,0.75)';
    ctx.lineWidth = r * 0.04;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    let px = x;
    let py = y;
    ctx.moveTo(px, py);
    for (let i = 0; i < 4; i++) {
        px += r * (0.1 + ((seed >> i) & 1) * 0.08);
        py += r * 0.14;
        ctx.lineTo(px, py);
        px -= r * 0.06;
        py += r * 0.1;
        ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();
}
/** 总入口：ctx 已平移至植物中心（0,0），只画主体（阴影/血条在 plantPainter） */
function drawPlantToyBody(ctx, p, r) {
    switch (p.type) {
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
}
function drawShooter(ctx, r) {
    leafBase(ctx, r, r * 0.3);
    const cy = -r * 0.28;
    plastic(ctx, 0, cy, r * 0.94, r * 0.9, PAL.shooter);
    moldSeam(ctx, 0, cy, r * 0.88, r * 0.84, PAL.shooter.dark, r * 0.035);
    cannon(ctx, r, r * 0.82, cy - r * 0.2, PAL.shooter, '#1E5B12');
    // 头顶模塑小芽
    limb(ctx, -r * 0.08, cy - r * 0.84, -r * 0.3, cy - r * 1.08, r * 0.09, PAL.stem);
    toyLeaf(ctx, -r * 0.44, cy - r * 1.12, r * 0.27, r * 0.15, -0.55);
    printedEye(ctx, -r * 0.34, cy - r * 0.14, r * 0.17, 0.18, 0);
    printedEye(ctx, r * 0.28, cy - r * 0.16, r * 0.17, 0.18, 0);
    printedBlush(ctx, -r * 0.6, cy + r * 0.26, r * 0.2);
    mouthArc(ctx, -r * 0.04, cy + r * 0.18, r * 0.27, Math.PI * 0.18, Math.PI * 0.72, '#2E6B1A', r * 0.055);
}
function drawFreezer(ctx, r) {
    leafBase(ctx, r, r * 0.3);
    const cy = -r * 0.28;
    plastic(ctx, 0, cy, r * 0.94, r * 0.9, PAL.freezer);
    moldSeam(ctx, 0, cy, r * 0.88, r * 0.84, PAL.freezer.dark, r * 0.035);
    cannon(ctx, r, r * 0.82, cy - r * 0.2, PAL.freezer, '#0E5B74');
    // 头顶模塑冰晶簇
    toyTriangle(ctx, -r * 0.3, cy - r * 0.78, -r * 0.06, cy - r * 0.8, -r * 0.2, cy - r * 1.28, PAL.crystal);
    toyTriangle(ctx, -r * 0.02, cy - r * 0.84, r * 0.26, cy - r * 0.8, r * 0.1, cy - r * 1.44, PAL.crystal);
    toyTriangle(ctx, r * 0.22, cy - r * 0.76, r * 0.44, cy - r * 0.7, r * 0.38, cy - r * 1.12, PAL.crystal);
    sparkle(ctx, r * 0.1, cy - r * 1.3, r * 0.11);
    // 印刷雪花
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = r * 0.045;
    ctx.lineCap = 'round';
    const sx = -r * 0.52;
    const sy = cy + r * 0.42;
    for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI + 0.3;
        ctx.beginPath();
        ctx.moveTo(sx - Math.cos(a) * r * 0.16, sy - Math.sin(a) * r * 0.16);
        ctx.lineTo(sx + Math.cos(a) * r * 0.16, sy + Math.sin(a) * r * 0.16);
        ctx.stroke();
    }
    ctx.restore();
    brows(ctx, r, 0, cy - r * 0.38, r * 0.32, '#146B8A', 'angry');
    printedEye(ctx, -r * 0.34, cy - r * 0.12, r * 0.17, 0.18, 0, '#1E7FA8');
    printedEye(ctx, r * 0.28, cy - r * 0.14, r * 0.17, 0.18, 0, '#1E7FA8');
    printedBlush(ctx, -r * 0.6, cy + r * 0.26, r * 0.2, '120,200,250');
    mouthArc(ctx, -r * 0.01, cy + r * 0.34, r * 0.15, Math.PI * 0.08, Math.PI * 0.92, '#146B8A', r * 0.05);
}
function drawSunflower(ctx, r) {
    leafBase(ctx, r, r * 0.34);
    const cy = -r * 0.3;
    // 模塑花瓣两层（塑料瓣 + 中央凹线）
    for (let layer = 0; layer < 2; layer++) {
        const n = layer === 0 ? 14 : 12;
        const dist = layer === 0 ? r * 0.92 : r * 0.78;
        for (let i = 0; i < n; i++) {
            const a = (i / n) * Math.PI * 2 + layer * 0.24;
            const px = Math.cos(a) * dist;
            const py = cy + Math.sin(a) * dist;
            const prx = layer === 0 ? r * 0.38 : r * 0.32;
            plastic(ctx, px, py, prx, r * 0.19, PAL.petal, a);
            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(a);
            ctx.strokeStyle = PAL.petal.dark;
            ctx.globalAlpha = 0.45;
            ctx.lineWidth = r * 0.03;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(-prx * 0.6, 0);
            ctx.lineTo(prx * 0.7, 0);
            ctx.stroke();
            ctx.restore();
        }
    }
    plastic(ctx, 0, cy, r * 0.74, r * 0.71, PAL.sunflowerFace);
    // 印刷籽点（确定性点阵，避开五官区）
    ctx.save();
    ctx.fillStyle = 'rgba(150,85,20,0.5)';
    for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2 + 0.22;
        const dx = Math.cos(a) * r * 0.58;
        const dy = Math.sin(a) * r * 0.55;
        if (Math.abs(dx) < r * 0.42 && dy > -r * 0.3 && dy < r * 0.42)
            continue;
        ctx.beginPath();
        ctx.arc(dx, cy + dy, r * 0.045, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();
    printedEye(ctx, -r * 0.26, cy - r * 0.1, r * 0.155, 0, 0, '#8A5514');
    printedEye(ctx, r * 0.26, cy - r * 0.1, r * 0.155, 0, 0, '#8A5514');
    printedBlush(ctx, -r * 0.46, cy + r * 0.2, r * 0.18);
    printedBlush(ctx, r * 0.46, cy + r * 0.2, r * 0.18);
    mouthArc(ctx, 0, cy + r * 0.1, r * 0.3, Math.PI * 0.15, Math.PI * 0.85, '#8A5514', r * 0.06);
}
function drawWall(ctx, p, r) {
    const cy = -r * 0.05;
    // 塑料小脚（球关节感）
    plastic(ctx, -r * 0.38, r * 1.0, r * 0.27, r * 0.15, PAL.wall);
    plastic(ctx, r * 0.38, r * 1.0, r * 0.27, r * 0.15, PAL.wall);
    plastic(ctx, 0, cy, r * 0.84, r * 1.02, PAL.wall);
    moldSeam(ctx, 0, cy, r * 0.78, r * 0.96, PAL.wall.dark, r * 0.035);
    // 模塑坚果纹（实线凹弧）
    ctx.save();
    ctx.strokeStyle = 'rgba(140,95,55,0.5)';
    ctx.lineWidth = r * 0.04;
    ctx.lineCap = 'round';
    for (const dx of [-0.38, 0.38]) {
        ctx.beginPath();
        ctx.ellipse(dx * r, cy, r * 0.2, r * 0.74, 0, Math.PI * 0.6, Math.PI * 1.4);
        ctx.stroke();
    }
    ctx.restore();
    toyLeaf(ctx, 0, cy - r * 1.08, r * 0.24, r * 0.14, 0.3);
    // 受伤：塑料划痕 / 裂纹（血量越低越多）
    const hp = p.maxHealth > 0 ? p.health / p.maxHealth : 1;
    if (hp < 0.75) {
        scratch(ctx, -r * 0.48, cy + r * 0.48, r * 0.4, -0.5, r);
        scratch(ctx, -r * 0.42, cy + r * 0.58, r * 0.32, -0.5, r);
    }
    if (hp < 0.45) {
        scratch(ctx, r * 0.5, cy - r * 0.42, r * 0.36, 0.6, r);
        crack(ctx, r * 0.34, cy - r * 0.62, r, 0b1010);
    }
    if (hp < 0.22) {
        crack(ctx, -r * 0.1, cy + r * 0.55, r, 0b0101);
        scratch(ctx, r * 0.12, cy + r * 0.78, r * 0.34, 0.2, r);
    }
    brows(ctx, r, 0, cy - r * 0.42, r * 0.3, '#6B4525', 'worried');
    printedEye(ctx, -r * 0.3, cy - r * 0.18, r * 0.175, 0, -0.1, '#6B4525');
    printedEye(ctx, r * 0.3, cy - r * 0.18, r * 0.175, 0, -0.1, '#6B4525');
    printedBlush(ctx, -r * 0.54, cy + r * 0.18, r * 0.18);
    printedBlush(ctx, r * 0.54, cy + r * 0.18, r * 0.18);
    mouthArc(ctx, 0, cy + r * 0.44, r * 0.23, Math.PI * 1.15, Math.PI * 1.85, '#6B4525', r * 0.055);
}
function drawCherry(ctx, p, r) {
    // 塑料梗 + 模塑叶 + 梗顶关节球
    limb(ctx, -r * 0.34, -r * 0.52, r * 0.22, -r * 1.12, r * 0.11, PAL.stem);
    limb(ctx, r * 0.44, -r * 0.34, r * 0.22, -r * 1.12, r * 0.11, PAL.stem);
    joint(ctx, r * 0.22, -r * 1.12, r * 0.11, PAL.stem);
    toyLeaf(ctx, r * 0.42, -r * 1.18, r * 0.35, r * 0.18, 0.35);
    // 双果（高光泽塑料）
    plastic(ctx, -r * 0.36, r * 0.18, r * 0.66, r * 0.64, PAL.cherry);
    plastic(ctx, r * 0.46, r * 0.34, r * 0.56, r * 0.54, PAL.cherry);
    moldSeam(ctx, -r * 0.36, r * 0.18, r * 0.6, r * 0.58, PAL.cherry.dark, r * 0.03);
    // 大果怒脸 / 小果惊脸
    brows(ctx, r, -r * 0.36, -r * 0.16, r * 0.24, '#7A1E1E', 'angry');
    printedEye(ctx, -r * 0.58, r * 0.06, r * 0.15, 0.15, 0, '#7A1E1E');
    printedEye(ctx, -r * 0.14, r * 0.06, r * 0.15, 0.15, 0, '#7A1E1E');
    printedBlush(ctx, -r * 0.78, r * 0.34, r * 0.16);
    mouthArc(ctx, -r * 0.36, r * 0.52, r * 0.17, Math.PI * 1.12, Math.PI * 1.88, '#7A1E1E', r * 0.05);
    printedEye(ctx, r * 0.34, r * 0.24, r * 0.13, 0, -0.15, '#7A1E1E');
    printedEye(ctx, r * 0.6, r * 0.24, r * 0.13, 0, -0.15, '#7A1E1E');
    printedBlush(ctx, r * 0.72, r * 0.48, r * 0.14);
    ctx.save();
    ctx.fillStyle = '#7A1E1E';
    ctx.beginPath();
    ctx.ellipse(r * 0.47, r * 0.52, r * 0.09, r * 0.11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // 引信火花（蓄力时，塑料星芒）
    if (p.fuseTimer > 0) {
        const k = clamp01(p.fuseTimer / 2000);
        const sx = r * 0.22;
        const sy = -r * 1.2;
        ctx.save();
        ctx.fillStyle = '#FFD93C';
        ctx.strokeStyle = '#F5A81C';
        ctx.lineWidth = r * 0.04;
        ctx.lineJoin = 'round';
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
        sparkle(ctx, sx, sy, r * 0.09);
    }
}
function drawChomper(ctx, p, r) {
    leafBase(ctx, r, r * 0.42);
    const cy = -r * 0.34;
    const snap = p.chomperState === 'snap';
    const swallow = p.chomperState === 'swallow';
    const jawOpen = snap ? 0.06 : swallow ? 0.22 : 0.5;
    // 下颚（塑料 + 铰链关节球）
    ctx.save();
    ctx.translate(r * 0.1, cy + r * 0.52);
    ctx.rotate(jawOpen * 0.55);
    plastic(ctx, r * 0.18, r * 0.16, r * 0.72, r * 0.34, PAL.chomper);
    ctx.restore();
    joint(ctx, -r * 0.52, cy + r * 0.5, r * 0.14, PAL.chomper);
    // 口腔（光泽深色内衬 + 塑料舌头）
    if (!snap) {
        plastic(ctx, r * 0.34, cy + r * 0.34, r * 0.56, r * (0.18 + jawOpen * 0.34), PAL.chomperMouth);
        plastic(ctx, r * 0.4, cy + r * (0.44 + jawOpen * 0.22), r * 0.34, r * 0.13, PAL.tongue);
    }
    // 上头
    plastic(ctx, 0, cy, r * 0.92, r * 0.82, PAL.chomper);
    moldSeam(ctx, 0, cy, r * 0.86, r * 0.76, PAL.chomper.dark, r * 0.035);
    // 印刷斑点（扁平浅色椭圆，无缝线）
    ctx.save();
    ctx.fillStyle = 'rgba(232,184,255,0.75)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.52, cy - r * 0.34, r * 0.16, r * 0.13, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,184,216,0.75)';
    ctx.beginPath();
    ctx.ellipse(r * 0.18, cy - r * 0.58, r * 0.14, r * 0.11, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // 塑料尖牙（上排向下）
    for (let i = 0; i < 5; i++) {
        const tx = -r * 0.28 + i * r * 0.3;
        const ty = cy + r * (0.52 - Math.abs(i - 2) * 0.05);
        toyTriangle(ctx, tx, ty, tx + r * 0.2, ty, tx + r * 0.1, ty + r * (snap ? 0.16 : 0.26), PAL.tooth);
    }
    if (!snap) {
        for (let i = 0; i < 4; i++) {
            const tx = -r * 0.12 + i * r * 0.3;
            const ty = cy + r * (0.78 + jawOpen * 0.3);
            toyTriangle(ctx, tx, ty, tx + r * 0.18, ty, tx + r * 0.09, ty - r * 0.2, PAL.tooth);
        }
    }
    brows(ctx, r, -r * 0.1, cy - r * 0.46, r * 0.3, '#4A2370', 'angry');
    printedEye(ctx, -r * 0.42, cy - r * 0.22, r * 0.165, 0.15, 0.1, '#5E2AA8');
    printedEye(ctx, r * 0.2, cy - r * 0.24, r * 0.165, 0.15, 0.1, '#5E2AA8');
    printedBlush(ctx, -r * 0.66, cy + r * 0.14, r * 0.18, '230,150,255');
}
function drawFire(ctx, r) {
    leafBase(ctx, r, r * 0.3);
    const cy = -r * 0.28;
    plastic(ctx, 0, cy, r * 0.94, r * 0.9, PAL.fire);
    moldSeam(ctx, 0, cy, r * 0.88, r * 0.84, PAL.fire.dark, r * 0.035);
    cannon(ctx, r, r * 0.82, cy - r * 0.2, PAL.fire, '#7A2E10');
    // 头顶模塑火焰（三瓣外焰 + 内焰，塑料渐变）
    toyTriangle(ctx, -r * 0.52, cy - r * 0.66, -r * 0.08, cy - r * 0.78, -r * 0.38, cy - r * 1.3, PAL.flameOuter);
    toyTriangle(ctx, -r * 0.14, cy - r * 0.82, r * 0.34, cy - r * 0.8, r * 0.06, cy - r * 1.52, PAL.flameOuter);
    toyTriangle(ctx, r * 0.26, cy - r * 0.72, r * 0.62, cy - r * 0.6, r * 0.52, cy - r * 1.18, PAL.flameOuter);
    toyTriangle(ctx, -r * 0.12, cy - r * 0.8, r * 0.24, cy - r * 0.78, r * 0.05, cy - r * 1.24, PAL.flameInner);
    sparkle(ctx, r * 0.06, cy - r * 1.38, r * 0.1);
    brows(ctx, r, 0, cy - r * 0.38, r * 0.32, '#8A3A14', 'angry');
    printedEye(ctx, -r * 0.34, cy - r * 0.12, r * 0.17, 0.18, 0, '#A84A0E');
    printedEye(ctx, r * 0.28, cy - r * 0.14, r * 0.17, 0.18, 0, '#A84A0E');
    printedBlush(ctx, -r * 0.6, cy + r * 0.26, r * 0.2, '255,150,90');
    // 印刷咬牙嘴
    ctx.save();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    (0, tokens_1.safeRoundRect)(ctx, -r * 0.2, cy + r * 0.3, r * 0.36, r * 0.18, r * 0.06);
    ctx.fill();
    ctx.strokeStyle = '#8A3A14';
    ctx.lineWidth = r * 0.04;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-r * 0.02, cy + r * 0.3);
    ctx.lineTo(-r * 0.02, cy + r * 0.48);
    ctx.moveTo(-r * 0.2, cy + r * 0.39);
    ctx.lineTo(r * 0.16, cy + r * 0.39);
    ctx.stroke();
    ctx.restore();
}

module.exports = { drawPlantToyBody };
