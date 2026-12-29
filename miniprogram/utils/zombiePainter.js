'use strict';
// tokens 内联（网页版 painters/tokens.ts 中本文件用到的常量）
const COLORS = { SHADOW: 'rgba(0,0,0,0.14)' };
const OFFSCREEN = { SUPERSAMPLE: 2 };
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
const UNIT = 50;
const SKIN = {
    bucket: { light: '#DFF2BC', mid: '#B5D68F', dark: '#84A862', stitch: 'rgba(95,130,70,0.55)' },
    imp: { light: '#EAF6CC', mid: '#C4E2A0', dark: '#93B878', stitch: 'rgba(105,145,80,0.55)' },
    football: { light: '#D2ECB2', mid: '#A3CC7E', dark: '#74985A', stitch: 'rgba(90,125,70,0.55)' },
    dancer: { light: '#E2F4BE', mid: '#BADB96', dark: '#8AB06C', stitch: 'rgba(100,140,75,0.55)' },
    king: { light: '#D8F0B4', mid: '#ACD488', dark: '#7EA45E', stitch: 'rgba(95,135,70,0.55)' },
};
const SUIT = {
    bucket: { light: '#8FB0DC', mid: '#5B84C4', dark: '#3E5E94', stitch: 'rgba(45,75,125,0.6)' },
    imp: { light: '#9A8F82', mid: '#6E6357', dark: '#4A4238', stitch: 'rgba(70,60,50,0.6)' },
    football: { light: '#F28A72', mid: '#E0523C', dark: '#B03324', stitch: 'rgba(150,50,38,0.6)' },
    dancer: { light: '#B88AD4', mid: '#8A52B8', dark: '#62388A', stitch: 'rgba(95,60,140,0.6)' },
    king: { light: '#F2C86B', mid: '#DFA83C', dark: '#B07E24', stitch: 'rgba(150,110,40,0.6)' },
};
const SEED = {
    bucket: 1201, imp: 2302, football: 3403, dancer: 4504, king: 5605,
};
function makeCanvas(w, h) {
    // 小程序离屏画布
    if (typeof wx !== 'undefined' && wx.createOffscreenCanvas) {
        try {
            return wx.createOffscreenCanvas({ type: '2d', width: w, height: h });
        } catch (e) { /* fallback */ }
    }
    // Node 验证环境回退
    if (typeof OffscreenCanvas !== 'undefined') {
        try {
            return new OffscreenCanvas(w, h);
        } catch (e) { /* fallback */ }
    }
    return null;
}
/** 离屏渲染总入口 */
function renderZombieToOffscreen(type, dpr, pose = 0) {
    const ss = Math.max(0.5, dpr) * OFFSCREEN.SUPERSAMPLE;
    const size = UNIT * 3.6;
    const canvas = makeCanvas(Math.round(size * ss), Math.round(size * ss));
    if (!canvas)
        return null;
    const ctx = canvas.getContext('2d');
    if (!ctx)
        return null;
    ctx.scale(ss, ss);
    ctx.translate(size / 2, size / 2);
    (0, plush_1.plushSeed)(SEED[type] + pose * 77);
    const U = UNIT;
    // 地面阴影
    ctx.fillStyle = COLORS.SHADOW;
    ctx.beginPath();
    ctx.ellipse(0, U * 1.12, U * 0.78, U * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
    drawZombiePlush(ctx, type, pose, U);
    return { canvas, size };
}
function drawZombiePlush(ctx, type, pose, U) {
    ctx.save();
    ctx.translate(0, U * 1.05);
    ctx.rotate((pose === 0 ? -1 : 1) * 0.022);
    ctx.translate(0, -U * 1.05);
    const skin = SKIN[type];
    const suit = SUIT[type];
    const big = type === 'football' || type === 'king';
    const bodyW = (big ? 0.62 : type === 'imp' ? 0.44 : 0.54) * U;
    const bodyCY = U * 0.42;
    const headR = (type === 'imp' ? 0.56 : 0.64) * U;
    const headCY = -U * 0.52;
    // 僵尸王披风（身体之后）
    if (type === 'king') {
        const cape = { light: '#9A6BC4', mid: '#7143A3', dark: '#4C2B78', stitch: 'rgba(90,55,140,0.6)' };
        (0, plush_1.plushBall)(ctx, -U * 0.52, U * 0.42, U * 0.34, U * 0.66, cape);
        (0, plush_1.plushBall)(ctx, U * 0.52, U * 0.42, U * 0.34, U * 0.66, cape);
    }
    // 小鬼麻袋（身体之后，肩侧）
    if (type === 'imp') {
        const sack = { light: '#E8D09E', mid: '#D2AF6B', dark: '#9A7A44', stitch: 'rgba(140,110,65,0.65)' };
        ctx.save();
        ctx.translate(-U * 0.58, U * 0.30);
        ctx.rotate(-0.25);
        (0, plush_1.plushBall)(ctx, 0, 0, U * 0.34, U * 0.40, sack);
        (0, plush_1.stitchEllipse)(ctx, 0, 0, U * 0.25, U * 0.31, sack.stitch, U * 0.04);
        (0, plush_1.feltPatch)(ctx, U * 0.05, U * 0.14, U * 0.24, U * 0.2, '#B8945A', 'rgba(130,100,60,0.8)', 0.2);
        ctx.restore();
        // 束口绳
        (0, plush_1.stitchLine)(ctx, -U * 0.72, -U * 0.02, -U * 0.46, U * 0.06, '#8A6B3A', U * 0.055);
    }
    // 腿 + 鞋（行走双帧：开合 + 抬脚交替）
    const spread = pose === 0 ? 0.27 : 0.16;
    const liftSide = pose === 0 ? -1 : 1;
    const pants = type === 'king'
        ? { light: '#8A5FB8', mid: '#62388A', dark: '#42245E', stitch: 'rgba(90,60,135,0.6)' }
        : { light: '#6B6274', mid: '#4E4257', dark: '#332A3A', stitch: 'rgba(70,60,85,0.6)' };
    const shoe = { light: '#8A6B52', mid: '#5C4033', dark: '#3A281E', stitch: 'rgba(90,65,50,0.6)' };
    for (const s of [-1, 1]) {
        const lift = s === liftSide ? U * 0.07 : 0;
        (0, plush_1.plushBall)(ctx, s * U * spread, U * 0.86 - lift, U * 0.16, U * 0.24, pants);
        (0, plush_1.plushBall)(ctx, s * U * (spread + 0.04), U * 1.03 - lift, U * 0.22, U * 0.13, shoe);
        (0, plush_1.stitchLine)(ctx, s * U * (spread + 0.04) - U * 0.15, U * 1.09 - lift, s * U * (spread + 0.04) + U * 0.15, U * 1.09 - lift, 'rgba(240,220,195,0.75)', U * 0.035);
    }
    // 身体
    (0, plush_1.plushBall)(ctx, 0, bodyCY, bodyW, U * 0.56, suit);
    (0, plush_1.stitchEllipse)(ctx, 0, bodyCY, bodyW * 0.82, U * 0.45, suit.stitch, U * 0.042);
    // 肚皮浅色毛毡贴片
    if (type !== 'king' && type !== 'imp') {
        ctx.save();
        ctx.globalAlpha = 0.5;
        ctx.fillStyle = '#FFF6E3';
        ctx.beginPath();
        ctx.ellipse(0, bodyCY + U * 0.3, bodyW * 0.52, U * 0.24, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
    // 胸前细节
    if (type === 'bucket' || type === 'dancer') {
        // 衬衫 V + 领带/领结毛毡贴片
        ctx.fillStyle = '#FFF6E3';
        ctx.beginPath();
        ctx.moveTo(-U * 0.2, bodyCY - U * 0.44);
        ctx.lineTo(U * 0.2, bodyCY - U * 0.44);
        ctx.lineTo(0, bodyCY + U * 0.14);
        ctx.closePath();
        ctx.fill();
        if (type === 'bucket') {
            ctx.fillStyle = '#E05252';
            ctx.beginPath();
            ctx.moveTo(-U * 0.07, bodyCY - U * 0.42);
            ctx.lineTo(U * 0.07, bodyCY - U * 0.42);
            ctx.lineTo(U * 0.045, bodyCY + U * 0.2);
            ctx.lineTo(-U * 0.045, bodyCY + U * 0.2);
            ctx.closePath();
            ctx.fill();
        }
        else {
            // 舞王领结
            for (const s of [-1, 1]) {
                (0, plush_1.feltTriangle)(ctx, 0, bodyCY - U * 0.36, s * U * 0.2, bodyCY - U * 0.46, s * U * 0.2, bodyCY - U * 0.26, { light: '#5E2A5E', mid: '#4A2460', dark: '#33184A', stitch: 'rgba(70,40,100,0.6)' });
            }
            (0, plush_1.buttonEye)(ctx, 0, bodyCY - U * 0.36, U * 0.05);
        }
    }
    if (type === 'football') {
        // 球衣号码贴片
        (0, plush_1.feltPatch)(ctx, 0, bodyCY + U * 0.05, U * 0.42, U * 0.42, '#FFF6E3', 'rgba(180,70,55,0.8)', 0);
        ctx.fillStyle = '#C13A2A';
        ctx.font = `900 ${U * 0.42}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('7', 0, bodyCY + U * 0.07);
    }
    if (type === 'king') {
        // 腰带 + 宝石
        ctx.fillStyle = '#7143A3';
        ctx.beginPath();
        (0, safeRoundRect)(ctx, -bodyW * 0.92, bodyCY + U * 0.3, bodyW * 1.84, U * 0.16, U * 0.06);
        ctx.fill();
        const gem = { light: '#FF9A8A', mid: '#E53935', dark: '#B71C1C', stitch: 'rgba(170,50,50,0.6)' };
        (0, plush_1.plushBall)(ctx, 0, bodyCY + U * 0.38, U * 0.11, U * 0.11, gem, { fur: U * 0.03 });
    }
    if (type === 'imp') {
        (0, plush_1.feltPatch)(ctx, U * 0.14, bodyCY + U * 0.18, U * 0.3, U * 0.26, '#A79C8D', 'rgba(120,110,95,0.8)', 0.25);
    }
    // 手臂（行走摆臂：pose 决定哪侧抬起）+ 毛绒手
    for (const s of [-1, 1]) {
        const swing = ((s === 1) === (pose === 0) ? 0.34 : -0.12);
        const armX = s * (bodyW * 0.94);
        const armY = bodyCY - U * 0.18;
        ctx.save();
        ctx.translate(armX, armY);
        ctx.rotate(s * (0.55 + swing));
        (0, plush_1.plushBall)(ctx, 0, U * 0.24, U * 0.20, U * 0.33, suit);
        ctx.restore();
        const hx = armX + Math.sin(s * (0.55 + swing)) * U * 0.44;
        const hy = armY + Math.cos(s * (0.55 + swing)) * U * 0.44;
        // 袖口奶油圈（手臂与手衔接更自然）
        (0, plush_1.plushBall)(ctx, armX + Math.sin(s * (0.55 + swing)) * U * 0.36, armY + Math.cos(s * (0.55 + swing)) * U * 0.36, U * 0.17, U * 0.15, { light: '#FFF9EC', mid: '#F3E4C0', dark: '#D8BE8E', stitch: 'rgba(190,160,110,0.6)' }, { fur: U * 0.04 });
        (0, plush_1.plushBall)(ctx, hx, hy, U * 0.17, U * 0.16, skin);
        // 手指缝线
        (0, plush_1.stitchLine)(ctx, hx - U * 0.07, hy + U * 0.05, hx - U * 0.07, hy + U * 0.13, skin.stitch, U * 0.035);
        (0, plush_1.stitchLine)(ctx, hx + U * 0.05, hy + U * 0.06, hx + U * 0.05, hy + U * 0.14, skin.stitch, U * 0.035);
    }
    // 橄榄球护肩
    if (type === 'football') {
        for (const s of [-1, 1]) {
            (0, plush_1.plushBall)(ctx, s * U * 0.62, bodyCY - U * 0.34, U * 0.3, U * 0.24, suit);
            (0, plush_1.stitchEllipse)(ctx, s * U * 0.62, bodyCY - U * 0.34, U * 0.21, U * 0.16, suit.stitch, U * 0.04);
        }
    }
    // 颈影（头与身体衔接）
    ctx.save();
    ctx.fillStyle = 'rgba(70,90,55,0.22)';
    ctx.beginPath();
    ctx.ellipse(0, headCY + headR * 0.92, headR * 0.62, U * 0.13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // 头
    (0, plush_1.plushBall)(ctx, 0, headCY, headR, headR * 0.96, skin);
    (0, plush_1.stitchEllipse)(ctx, 0, headCY, headR * 0.84, headR * 0.8, skin.stitch, U * 0.042);
    // 耳朵
    (0, plush_1.plushBall)(ctx, -headR * 1.0, headCY + U * 0.08, U * 0.13, U * 0.17, skin);
    (0, plush_1.plushBall)(ctx, headR * 1.0, headCY + U * 0.08, U * 0.13, U * 0.17, skin);
    (0, plush_1.feltBlush)(ctx, -headR * 1.0, headCY + U * 0.08, U * 0.07, '255,170,185');
    (0, plush_1.feltBlush)(ctx, headR * 1.0, headCY + U * 0.08, U * 0.07, '255,170,185');
    // 脸颊小补丁（玩偶缝补感，位置按类型错开）
    if (type === 'bucket' || type === 'football') {
        (0, plush_1.feltPatch)(ctx, -headR * 0.66, headCY - U * 0.3, U * 0.2, U * 0.17, '#F2D8B8', 'rgba(170,135,90,0.8)', -0.3);
    }
    // 头饰（在脸之前画帽檐下沿，脸之后补细节）
    drawHeadgear(ctx, type, U, headCY, headR);
    // 脸：纽扣眼 + 腮红 + 刺绣咧嘴 + 毛毡牙
    const eyeDX = headR * 0.38;
    const eyeY = headCY - U * 0.08;
    // 凶眉（刺绣）
    (0, plush_1.stitchLine)(ctx, -eyeDX - U * 0.2, eyeY - U * 0.3, -eyeDX + U * 0.16, eyeY - U * 0.16, '#4A5A3A', U * 0.055);
    (0, plush_1.stitchLine)(ctx, eyeDX + U * 0.2, eyeY - U * 0.3, eyeDX - U * 0.16, eyeY - U * 0.16, '#4A5A3A', U * 0.055);
    (0, plush_1.buttonEye)(ctx, -eyeDX, eyeY, U * 0.135);
    (0, plush_1.buttonEye)(ctx, eyeDX, eyeY, U * 0.135);
    (0, plush_1.feltBlush)(ctx, -headR * 0.72, headCY + U * 0.24, U * 0.17);
    (0, plush_1.feltBlush)(ctx, headR * 0.72, headCY + U * 0.24, U * 0.17);
    if (type === 'dancer') {
        // 舞王吐舌笑
        (0, plush_1.stitchArc)(ctx, 0, headCY + U * 0.2, U * 0.26, Math.PI * 0.1, Math.PI * 0.9, '#5A3A2A', U * 0.05);
        const tongue = { light: '#FFB3B8', mid: '#FF7A85', dark: '#E05262', stitch: 'rgba(210,90,105,0.6)' };
        (0, plush_1.plushBall)(ctx, U * 0.1, headCY + U * 0.48, U * 0.13, U * 0.17, tongue, { fur: U * 0.04 });
    }
    else {
        (0, plush_1.stitchArc)(ctx, 0, headCY + U * 0.18, U * 0.28, Math.PI * 0.12, Math.PI * 0.88, '#5A3A2A', U * 0.05);
        const tooth = { light: '#FFFFFF', mid: '#FFF6E3', dark: '#E8D8B8', stitch: 'rgba(180,160,120,0.6)' };
        (0, plush_1.feltTriangle)(ctx, -U * 0.16, headCY + U * 0.38, -U * 0.02, headCY + U * 0.4, -U * 0.09, headCY + U * 0.56, tooth);
        (0, plush_1.feltTriangle)(ctx, U * 0.06, headCY + U * 0.4, U * 0.2, headCY + U * 0.38, U * 0.13, headCY + U * 0.54, tooth);
    }
    // 僵尸王毛毡胡须
    if (type === 'king') {
        const beard = { light: '#FFFFFF', mid: '#EDE6DA', dark: '#C9BCA6', stitch: 'rgba(180,165,145,0.6)' };
        (0, plush_1.plushBall)(ctx, -U * 0.18, headCY + U * 0.5, U * 0.17, U * 0.15, beard);
        (0, plush_1.plushBall)(ctx, U * 0.18, headCY + U * 0.5, U * 0.17, U * 0.15, beard);
        (0, plush_1.plushBall)(ctx, 0, headCY + U * 0.58, U * 0.19, U * 0.17, beard);
    }
    // 舞王手杖
    if (type === 'dancer') {
        const cx0 = U * 0.92;
        ctx.save();
        ctx.strokeStyle = '#4A3423';
        ctx.lineWidth = U * 0.07;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx0, U * 0.1);
        ctx.lineTo(cx0 + U * 0.04, U * 1.06);
        ctx.stroke();
        ctx.restore();
        const gold = { light: '#FFE9A3', mid: '#FFCB47', dark: '#C08A0D', stitch: 'rgba(180,135,40,0.6)' };
        (0, plush_1.plushBall)(ctx, cx0, U * 0.04, U * 0.11, U * 0.11, gold, { fur: U * 0.03 });
    }
    ctx.restore();
}
function drawHeadgear(ctx, type, U, headCY, headR) {
    if (type === 'bucket') {
        // 毛毡铁桶（紫色绒面梯形 + 缝线圈 + 补丁）
        const bucket = { light: '#D9C8F2', mid: '#A98BD4', dark: '#7E5FB0', stitch: 'rgba(90,60,140,0.65)' };
        ctx.save();
        ctx.translate(0, headCY - headR * 0.78);
        ctx.rotate(-0.05);
        (0, plush_1.furEdge)(ctx, 0, -U * 0.1, U * 0.66, U * 0.42, bucket.mid, U * 0.09);
        const g = ctx.createLinearGradient(-U * 0.66, 0, U * 0.66, 0);
        g.addColorStop(0, bucket.light);
        g.addColorStop(0.5, bucket.mid);
        g.addColorStop(1, bucket.dark);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(-U * 0.68, U * 0.3);
        ctx.lineTo(-U * 0.56, -U * 0.42);
        ctx.quadraticCurveTo(0, -U * 0.56, U * 0.56, -U * 0.42);
        ctx.lineTo(U * 0.68, U * 0.3);
        ctx.quadraticCurveTo(0, U * 0.44, -U * 0.68, U * 0.3);
        ctx.closePath();
        ctx.fill();
        (0, plush_1.stitchLine)(ctx, -U * 0.64, U * 0.14, U * 0.64, U * 0.14, bucket.stitch, U * 0.045);
        (0, plush_1.stitchLine)(ctx, -U * 0.58, -U * 0.3, U * 0.58, -U * 0.3, bucket.stitch, U * 0.045);
        (0, plush_1.feltPatch)(ctx, U * 0.3, -U * 0.08, U * 0.3, U * 0.26, '#C8B2E8', 'rgba(110,80,165,0.8)', 0.2);
        ctx.fillStyle = 'rgba(255,255,255,0.32)';
        ctx.beginPath();
        ctx.ellipse(-U * 0.34, -U * 0.1, U * 0.14, U * 0.3, 0.22, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
    else if (type === 'imp') {
        // 兜帽（毛绒帽兜 + 帽尖小球）
        const hood = { light: '#B8AEA2', mid: '#857A6E', dark: '#5A5046', stitch: 'rgba(90,80,70,0.65)' };
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(0, headCY - U * 0.1, headR * 1.12, headR * 1.02, 0, Math.PI * 1.02, Math.PI * 1.98);
        ctx.quadraticCurveTo(headR * 0.9, headCY - headR * 0.2, headR * 0.86, headCY + U * 0.1);
        ctx.quadraticCurveTo(0, headCY - headR * 0.52, -headR * 0.86, headCY + U * 0.1);
        ctx.quadraticCurveTo(-headR * 0.9, headCY - headR * 0.2, -headR * 1.12, headCY - U * 0.1);
        ctx.closePath();
        const g = ctx.createRadialGradient(-headR * 0.4, headCY - headR * 0.9, 4, 0, headCY - U * 0.2, headR * 1.5);
        g.addColorStop(0, hood.light);
        g.addColorStop(0.6, hood.mid);
        g.addColorStop(1, hood.dark);
        ctx.fillStyle = g;
        ctx.fill();
        ctx.restore();
        (0, plush_1.furEdge)(ctx, 0, headCY - U * 0.34, headR * 1.06, headR * 0.72, hood.mid, U * 0.08, 56);
        (0, plush_1.plushBall)(ctx, U * 0.3, headCY - headR * 1.14, U * 0.13, U * 0.13, { light: '#F2D8B8', mid: '#D2AF6B', dark: '#9A7A44', stitch: 'rgba(140,110,65,0.6)' }, { fur: U * 0.05 });
    }
    else if (type === 'football') {
        // 毛毡头盔（红盔 + 白中线 + 面罩缝线）
        const helmet = { light: '#F28A72', mid: '#E0523C', dark: '#B03324', stitch: 'rgba(150,50,38,0.65)' };
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(0, headCY - U * 0.06, headR * 1.1, headR * 1.02, 0, Math.PI * 1.0, Math.PI * 2.0);
        ctx.quadraticCurveTo(0, headCY - headR * 0.42, -headR * 1.1, headCY - U * 0.06);
        ctx.closePath();
        const g = ctx.createRadialGradient(-headR * 0.45, headCY - headR * 0.95, 4, 0, headCY - U * 0.2, headR * 1.55);
        g.addColorStop(0, helmet.light);
        g.addColorStop(0.6, helmet.mid);
        g.addColorStop(1, helmet.dark);
        ctx.fillStyle = g;
        ctx.fill();
        ctx.restore();
        (0, plush_1.furEdge)(ctx, 0, headCY - U * 0.42, headR * 1.05, headR * 0.66, helmet.mid, U * 0.08, 56);
        // 白中线贴片
        ctx.fillStyle = '#FFF6E3';
        ctx.beginPath();
        ctx.ellipse(0, headCY - headR * 0.92, U * 0.09, headR * 0.34, 0, 0, Math.PI * 2);
        ctx.fill();
        // 耳罩
        (0, plush_1.plushBall)(ctx, -headR * 1.02, headCY + U * 0.02, U * 0.15, U * 0.2, helmet);
        (0, plush_1.plushBall)(ctx, headR * 1.02, headCY + U * 0.02, U * 0.15, U * 0.2, helmet);
        // 面罩（浅色缝线格栅，嘴前）
        ctx.save();
        ctx.strokeStyle = 'rgba(240,235,220,0.92)';
        ctx.lineWidth = U * 0.045;
        ctx.lineCap = 'round';
        for (const dx of [-0.3, 0, 0.3]) {
            ctx.beginPath();
            ctx.moveTo(dx * U, headCY + U * 0.38);
            ctx.lineTo(dx * U, headCY + U * 0.66);
            ctx.stroke();
        }
        ctx.beginPath();
        ctx.moveTo(-U * 0.42, headCY + U * 0.52);
        ctx.lineTo(U * 0.42, headCY + U * 0.52);
        ctx.stroke();
        ctx.restore();
    }
    else if (type === 'dancer') {
        // 礼帽（毛毡高帽 + 帽带 + 帽檐）
        const hat = { light: '#5A5A6E', mid: '#34343F', dark: '#1C1C24', stitch: 'rgba(120,120,145,0.65)' };
        ctx.save();
        ctx.translate(U * 0.06, headCY - headR * 0.86);
        ctx.rotate(0.07);
        (0, plush_1.furEdge)(ctx, 0, -U * 0.3, U * 0.44, U * 0.42, hat.mid, U * 0.07, 56);
        const g = ctx.createLinearGradient(-U * 0.44, 0, U * 0.44, 0);
        g.addColorStop(0, hat.light);
        g.addColorStop(0.5, hat.mid);
        g.addColorStop(1, hat.dark);
        ctx.fillStyle = g;
        ctx.beginPath();
        (0, safeRoundRect)(ctx, -U * 0.44, -U * 0.72, U * 0.88, U * 0.78, U * 0.1);
        ctx.fill();
        // 紫帽带
        ctx.fillStyle = '#8A52B8';
        ctx.fillRect(-U * 0.44, -U * 0.2, U * 0.88, U * 0.17);
        (0, plush_1.stitchLine)(ctx, -U * 0.44, -U * 0.12, U * 0.44, -U * 0.12, 'rgba(200,160,240,0.8)', U * 0.04);
        // 帽檐
        (0, plush_1.plushBall)(ctx, 0, U * 0.1, U * 0.72, U * 0.15, hat, { fur: U * 0.05 });
        ctx.restore();
    }
    else if (type === 'king') {
        // 皇冠（毛毡金冠 + 宝石）
        const gold = { light: '#FFE9A3', mid: '#FFCB47', dark: '#C08A0D', stitch: 'rgba(180,135,40,0.65)' };
        ctx.save();
        ctx.translate(0, headCY - headR * 0.92);
        ctx.rotate(-0.04);
        (0, plush_1.furEdge)(ctx, 0, -U * 0.18, U * 0.56, U * 0.3, gold.mid, U * 0.07, 56);
        const g = ctx.createLinearGradient(-U * 0.56, 0, U * 0.56, 0);
        g.addColorStop(0, gold.light);
        g.addColorStop(0.5, gold.mid);
        g.addColorStop(1, gold.dark);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(-U * 0.56, U * 0.16);
        ctx.lineTo(-U * 0.56, -U * 0.3);
        ctx.lineTo(-U * 0.3, -U * 0.08);
        ctx.lineTo(-U * 0.14, -U * 0.44);
        ctx.lineTo(0, -U * 0.12);
        ctx.lineTo(U * 0.14, -U * 0.44);
        ctx.lineTo(U * 0.3, -U * 0.08);
        ctx.lineTo(U * 0.56, -U * 0.3);
        ctx.lineTo(U * 0.56, U * 0.16);
        ctx.quadraticCurveTo(0, U * 0.28, -U * 0.56, U * 0.16);
        ctx.closePath();
        ctx.fill();
        (0, plush_1.stitchLine)(ctx, -U * 0.52, U * 0.05, U * 0.52, U * 0.05, gold.stitch, U * 0.04);
        const gems = [
            { light: '#FF9A8A', mid: '#E53935', dark: '#B71C1C', stitch: 'rgba(170,50,50,0.6)' },
            { light: '#9ADCF2', mid: '#42A5D4', dark: '#2478A8', stitch: 'rgba(60,140,190,0.6)' },
            { light: '#FF9A8A', mid: '#E53935', dark: '#B71C1C', stitch: 'rgba(170,50,50,0.6)' },
        ];
        gems.forEach((gem, i) => {
            (0, plush_1.plushBall)(ctx, (i - 1) * U * 0.3, -U * 0.08, U * 0.09, U * 0.09, gem, { fur: U * 0.025 });
        });
        ctx.restore();
    }
}

module.exports = { renderZombieToOffscreen };
