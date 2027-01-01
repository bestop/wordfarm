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
let zombieToy = null;
try { zombieToy = require('./zombieToy.js'); } catch (e) { zombieToy = null; }
const UNIT = 50;
// v118 肤色微差拉开辨识: 铁桶灰绿 / 小鬼偏青 / 橄榄球橄榄 / 舞王薄荷 / 王深绿
const SKIN = {
    bucket: { light: '#D8E4C4', mid: '#A9BC92', dark: '#77875F', stitch: 'rgba(100,118,80,0.55)' },
    imp: { light: '#CFF2DC', mid: '#8FD8B4', dark: '#5CA982', stitch: 'rgba(70,150,110,0.55)' },
    football: { light: '#E4E8AC', mid: '#BCC46E', dark: '#8A9246', stitch: 'rgba(120,130,60,0.55)' },
    dancer: { light: '#D6F6D8', mid: '#A2E4AC', dark: '#6CB87C', stitch: 'rgba(85,165,105,0.55)' },
    king: { light: '#BFE3A0', mid: '#84BE62', dark: '#55853A', stitch: 'rgba(75,125,55,0.55)' },
};
const SUIT = {
    bucket: { light: '#8FB0DC', mid: '#5B84C4', dark: '#3E5E94', stitch: 'rgba(45,75,125,0.6)' },
    imp: { light: '#6FC3D8', mid: '#3E97B4', dark: '#276B84', stitch: 'rgba(45,110,140,0.6)' },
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
function renderZombieToOffscreen(type, dpr, pose = 0, style = 'plush') {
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
    if (style === 'toy' && zombieToy) zombieToy.drawZombieToy(ctx, type, pose, U);
    else drawZombiePlush(ctx, type, pose, U);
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
    const bodyW = (type === 'football' ? 0.70 : type === 'king' ? 0.64 : type === 'imp' ? 0.44 : 0.54) * U;
    const bodyCY = U * 0.42;
    const headR = (type === 'imp' ? 0.56 : 0.64) * U;
    const headCY = -U * 0.52;
    // 僵尸王披风（身体之后）
    if (type === 'king') {
        const cape = { light: '#9A6BC4', mid: '#7143A3', dark: '#4C2B78', stitch: 'rgba(90,55,140,0.6)' };
        (0, plush_1.plushBall)(ctx, -U * 0.56, U * 0.46, U * 0.36, U * 0.70, cape);
        (0, plush_1.plushBall)(ctx, U * 0.56, U * 0.46, U * 0.36, U * 0.70, cape);
        // 毛皮白边（披风外缘一圈奶油绒）
        const furTrim = { light: '#FFFFFF', mid: '#F3EAD8', dark: '#D8C8AC', stitch: 'rgba(190,170,140,0.6)' };
        for (const sd of [-1, 1]) {
            for (let i = 0; i < 5; i++) {
                (0, plush_1.plushBall)(ctx, sd * U * (0.84 - i * 0.035), U * (0.02 + i * 0.24), U * 0.13, U * 0.13, furTrim, { fur: U * 0.05 });
            }
        }
    }
    // 舞王燕尾服下摆（身体之后，两片燕尾）
    if (type === 'dancer') {
        const tail = { light: '#6E3A9E', mid: '#4E2780', dark: '#33185C', stitch: 'rgba(110,70,170,0.6)' };
        for (const sd of [-1, 1]) {
            ctx.save();
            ctx.translate(sd * U * 0.34, U * 0.72);
            ctx.rotate(sd * 0.18);
            (0, plush_1.plushBall)(ctx, 0, U * 0.22, U * 0.20, U * 0.38, tail);
            (0, plush_1.stitchLine)(ctx, 0, -U * 0.05, 0, U * 0.5, tail.stitch, U * 0.04);
            ctx.restore();
        }
    }
    // 小鬼大背包/布袋（身体之后，肩侧，更醒目）
    if (type === 'imp') {
        const sack = { light: '#E8D09E', mid: '#D2AF6B', dark: '#9A7A44', stitch: 'rgba(140,110,65,0.65)' };
        ctx.save();
        ctx.translate(-U * 0.62, U * 0.26);
        ctx.rotate(-0.25);
        (0, plush_1.plushBall)(ctx, 0, 0, U * 0.40, U * 0.47, sack);
        (0, plush_1.stitchEllipse)(ctx, 0, 0, U * 0.30, U * 0.37, sack.stitch, U * 0.04);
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
    const shoe = type === 'imp'
        ? { light: '#FF9A8A', mid: '#E8524A', dark: '#B03328', stitch: 'rgba(180,70,60,0.6)' }
        : type === 'dancer'
            ? { light: '#5A5A6E', mid: '#2E2E3A', dark: '#17171F', stitch: 'rgba(140,140,165,0.6)' }
            : { light: '#8A6B52', mid: '#5C4033', dark: '#3A281E', stitch: 'rgba(90,65,50,0.6)' };
    const shoeRX = type === 'imp' ? 0.30 : type === 'football' ? 0.26 : 0.22;
    const shoeRY = type === 'imp' ? 0.16 : 0.13;
    for (const s of [-1, 1]) {
        const lift = s === liftSide ? U * 0.07 : 0;
        (0, plush_1.plushBall)(ctx, s * U * spread, U * 0.86 - lift, U * 0.16, U * 0.24, pants);
        (0, plush_1.plushBall)(ctx, s * U * (spread + 0.04), U * 1.03 - lift, U * shoeRX, U * shoeRY, shoe);
        // 鞋底缝线 / 运动鞋白底边 / 踢踏鞋银掌 / 钉鞋鞋钉
        (0, plush_1.stitchLine)(ctx, s * U * (spread + 0.04) - U * (shoeRX - 0.07), U * 1.09 - lift, s * U * (spread + 0.04) + U * (shoeRX - 0.07), U * 1.09 - lift, type === 'imp' ? 'rgba(255,255,255,0.95)' : 'rgba(240,220,195,0.75)', U * 0.04);
        if (type === 'football') {
            ctx.fillStyle = '#E8E2D2';
            for (const dx of [-0.14, 0, 0.14]) {
                ctx.beginPath();
                ctx.moveTo(s * U * (spread + 0.04) + dx * U - U * 0.035, U * 1.13 - lift);
                ctx.lineTo(s * U * (spread + 0.04) + dx * U + U * 0.035, U * 1.13 - lift);
                ctx.lineTo(s * U * (spread + 0.04) + dx * U, U * 1.20 - lift);
                ctx.closePath(); ctx.fill();
            }
        }
        if (type === 'dancer') {
            ctx.fillStyle = 'rgba(220,228,240,0.9)';
            ctx.beginPath();
            ctx.ellipse(s * U * (spread + 0.04), U * 1.13 - lift, U * 0.16, U * 0.035, 0, 0, Math.PI * 2);
            ctx.fill();
        }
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
    if (type === 'dancer') {
        // 衬衫 V + 领带/领结毛毡贴片
        ctx.fillStyle = '#FFF6E3';
        ctx.beginPath();
        ctx.moveTo(-U * 0.2, bodyCY - U * 0.44);
        ctx.lineTo(U * 0.2, bodyCY - U * 0.44);
        ctx.lineTo(0, bodyCY + U * 0.14);
        ctx.closePath();
        ctx.fill();
        // 舞王红领结（醒目）
        for (const s of [-1, 1]) {
            (0, plush_1.feltTriangle)(ctx, 0, bodyCY - U * 0.28, s * U * 0.27, bodyCY - U * 0.42, s * U * 0.27, bodyCY - U * 0.14, { light: '#FF8A7A', mid: '#E03A2E', dark: '#A82418', stitch: 'rgba(190,60,50,0.6)' });
        }
        (0, plush_1.buttonEye)(ctx, 0, bodyCY - U * 0.28, U * 0.06);
        // 衣服音符补丁
        ctx.save();
        ctx.fillStyle = '#FFD84D';
        ctx.font = `900 ${U * 0.34}px system-ui, sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('♪', U * 0.30, bodyCY + U * 0.22);
        ctx.fillStyle = '#8ADCF2';
        ctx.fillText('♫', -U * 0.32, bodyCY + U * 0.38);
        ctx.restore();
    }
    if (type === 'bucket') {
        // 工装背带裤：背带 + 铜扣 + 胸前口袋 + 工具腰带
        ctx.fillStyle = '#3E5E94';
        ctx.fillRect(-U * 0.34, bodyCY - U * 0.52, U * 0.16, U * 0.62);
        ctx.fillRect(U * 0.18, bodyCY - U * 0.52, U * 0.16, U * 0.62);
        (0, plush_1.stitchLine)(ctx, -U * 0.26, bodyCY - U * 0.5, -U * 0.26, bodyCY + U * 0.05, 'rgba(255,205,90,0.85)', U * 0.04);
        (0, plush_1.stitchLine)(ctx, U * 0.26, bodyCY - U * 0.5, U * 0.26, bodyCY + U * 0.05, 'rgba(255,205,90,0.85)', U * 0.04);
        const brass = { light: '#FFE9A3', mid: '#E8B83E', dark: '#B07E24', stitch: 'rgba(170,125,45,0.6)' };
        (0, plush_1.plushBall)(ctx, -U * 0.26, bodyCY + U * 0.02, U * 0.06, U * 0.06, brass, { fur: U * 0.02 });
        (0, plush_1.plushBall)(ctx, U * 0.26, bodyCY + U * 0.02, U * 0.06, U * 0.06, brass, { fur: U * 0.02 });
        (0, plush_1.feltPatch)(ctx, 0, bodyCY + U * 0.20, U * 0.34, U * 0.26, '#4E74B8', 'rgba(255,205,90,0.8)', 0);
        // 工具腰带 + 扳手挂件
        ctx.fillStyle = '#6E4A2A';
        ctx.beginPath();
        (0, safeRoundRect)(ctx, -bodyW * 0.94, bodyCY + U * 0.38, bodyW * 1.88, U * 0.15, U * 0.05);
        ctx.fill();
        (0, plush_1.feltPatch)(ctx, 0, bodyCY + U * 0.455, U * 0.2, U * 0.13, '#E8B83E', 'rgba(150,110,40,0.85)', 0);
        ctx.save();
        ctx.strokeStyle = '#C9D2DC'; ctx.lineWidth = U * 0.055; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(U * 0.40, bodyCY + U * 0.46); ctx.lineTo(U * 0.48, bodyCY + U * 0.68); ctx.stroke();
        ctx.beginPath(); ctx.arc(U * 0.40, bodyCY + U * 0.44, U * 0.07, 0.6, 5.2); ctx.stroke();
        ctx.restore();
    }
    if (type === 'football') {
        // 球衣号码贴片（更大）
        (0, plush_1.feltPatch)(ctx, 0, bodyCY + U * 0.08, U * 0.56, U * 0.5, '#FFF6E3', 'rgba(180,70,55,0.8)', 0);
        ctx.fillStyle = '#C13A2A';
        ctx.font = `900 ${U * 0.52}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('7', 0, bodyCY + U * 0.10);
    }
    if (type === 'king') {
        // 腰带 + 宝石
        ctx.fillStyle = '#7143A3';
        ctx.beginPath();
        (0, safeRoundRect)(ctx, -bodyW * 0.92, bodyCY + U * 0.3, bodyW * 1.84, U * 0.16, U * 0.06);
        ctx.fill();
        const gem = { light: '#FF9A8A', mid: '#E53935', dark: '#B71C1C', stitch: 'rgba(170,50,50,0.6)' };
        (0, plush_1.plushBall)(ctx, 0, bodyCY + U * 0.38, U * 0.11, U * 0.11, gem, { fur: U * 0.03 });
        // 宝石项链 + 胸前大奖章
        const chainGems = ['#42A5D4', '#E53935', '#FFCB47', '#E53935', '#42A5D4'];
        chainGems.forEach((c, i) => {
            const a = Math.PI * (0.22 + i * 0.14);
            ctx.fillStyle = c;
            ctx.beginPath();
            ctx.arc(Math.cos(a) * U * 0.34, bodyCY - U * 0.34 + Math.sin(a) * U * 0.30, U * 0.055, 0, Math.PI * 2);
            ctx.fill();
        });
        const medal = { light: '#FFE9A3', mid: '#FFCB47', dark: '#C08A0D', stitch: 'rgba(180,135,40,0.65)' };
        (0, plush_1.plushBall)(ctx, 0, bodyCY + U * 0.10, U * 0.17, U * 0.17, medal, { fur: U * 0.03 });
        (0, plush_1.plushBall)(ctx, 0, bodyCY + U * 0.10, U * 0.085, U * 0.085, gem, { fur: U * 0.02 });
    }
    if (type === 'imp') {
        // 卫衣口袋 + 抽绳
        (0, plush_1.feltPatch)(ctx, 0, bodyCY + U * 0.30, U * 0.4, U * 0.26, '#3588A6', 'rgba(200,240,250,0.75)', 0);
        (0, plush_1.stitchLine)(ctx, -U * 0.1, bodyCY - U * 0.30, -U * 0.14, bodyCY - U * 0.08, '#FFF3D0', U * 0.045);
        (0, plush_1.stitchLine)(ctx, U * 0.1, bodyCY - U * 0.30, U * 0.14, bodyCY - U * 0.08, '#FFF3D0', U * 0.045);
        // 橙围巾：脖圈 + 飘带（pose 摆动，动作感）
        const scarf = { light: '#FFB35C', mid: '#F2852E', dark: '#C25E14', stitch: 'rgba(190,100,35,0.6)' };
        const sway = pose === 0 ? 0.10 : -0.06;
        ctx.save();
        ctx.translate(U * 0.30, bodyCY - U * 0.34);
        ctx.rotate(0.5 + sway);
        (0, plush_1.plushBall)(ctx, 0, U * 0.26, U * 0.13, U * 0.30, scarf);
        (0, plush_1.stitchLine)(ctx, -U * 0.09, U * 0.44, U * 0.09, U * 0.44, '#FFE3B8', U * 0.04);
        ctx.restore();
        (0, plush_1.plushBall)(ctx, 0, bodyCY - U * 0.36, U * 0.40, U * 0.18, scarf);
        (0, plush_1.stitchEllipse)(ctx, 0, bodyCY - U * 0.36, U * 0.31, U * 0.11, scarf.stitch, U * 0.04);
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
            (0, plush_1.plushBall)(ctx, s * U * 0.68, bodyCY - U * 0.38, U * 0.36, U * 0.28, suit);
            (0, plush_1.stitchEllipse)(ctx, s * U * 0.68, bodyCY - U * 0.38, U * 0.26, U * 0.19, suit.stitch, U * 0.04);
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
    // 脸：每僵尸专属表情（v118）
    const eyeDX = headR * 0.38;
    const eyeY = headCY - U * 0.08;
    const brow = '#4A5A3A';
    if (type === 'bucket') {
        // 憨厚：一眼大一眼小 + 高低眉 + 小圆嘴（呆萌）
        (0, plush_1.stitchLine)(ctx, -eyeDX - U * 0.18, eyeY - U * 0.34, -eyeDX + U * 0.14, eyeY - U * 0.38, brow, U * 0.055);
        (0, plush_1.stitchLine)(ctx, eyeDX - U * 0.12, eyeY - U * 0.24, eyeDX + U * 0.16, eyeY - U * 0.20, brow, U * 0.055);
        (0, plush_1.buttonEye)(ctx, -eyeDX, eyeY, U * 0.16);
        (0, plush_1.buttonEye)(ctx, eyeDX, eyeY + U * 0.03, U * 0.095);
        ctx.strokeStyle = '#5A3A2A'; ctx.lineWidth = U * 0.06;
        ctx.beginPath(); ctx.arc(U * 0.04, headCY + U * 0.34, U * 0.10, 0, Math.PI * 2); ctx.stroke();
    } else if (type === 'imp') {
        // 坏笑：斜挑眉 + 眯眯眼 + 露小虎牙的歪嘴笑
        (0, plush_1.stitchLine)(ctx, -eyeDX - U * 0.2, eyeY - U * 0.22, -eyeDX + U * 0.16, eyeY - U * 0.36, brow, U * 0.055);
        (0, plush_1.stitchLine)(ctx, eyeDX + U * 0.2, eyeY - U * 0.22, eyeDX - U * 0.16, eyeY - U * 0.36, brow, U * 0.055);
        (0, plush_1.buttonEye)(ctx, -eyeDX, eyeY, U * 0.125);
        (0, plush_1.buttonEye)(ctx, eyeDX, eyeY, U * 0.125);
        (0, plush_1.stitchArc)(ctx, U * 0.05, headCY + U * 0.16, U * 0.30, Math.PI * 0.05, Math.PI * 0.95, '#5A3A2A', U * 0.055);
        const fang = { light: '#FFFFFF', mid: '#FFF6E3', dark: '#E8D8B8', stitch: 'rgba(180,160,120,0.6)' };
        (0, plush_1.feltTriangle)(ctx, U * 0.16, headCY + U * 0.36, U * 0.30, headCY + U * 0.32, U * 0.24, headCY + U * 0.52, fang);
    } else if (type === 'football') {
        // 咬牙用力：倒八凶眉 + 瞪眼 + 龇牙格子嘴
        (0, plush_1.stitchLine)(ctx, -eyeDX - U * 0.22, eyeY - U * 0.34, -eyeDX + U * 0.18, eyeY - U * 0.14, brow, U * 0.07);
        (0, plush_1.stitchLine)(ctx, eyeDX + U * 0.22, eyeY - U * 0.34, eyeDX - U * 0.18, eyeY - U * 0.14, brow, U * 0.07);
        (0, plush_1.buttonEye)(ctx, -eyeDX, eyeY + U * 0.02, U * 0.14);
        (0, plush_1.buttonEye)(ctx, eyeDX, eyeY + U * 0.02, U * 0.14);
        ctx.save();
        ctx.fillStyle = '#FFF6E3';
        ctx.beginPath();
        (0, safeRoundRect)(ctx, -U * 0.24, headCY + U * 0.30, U * 0.48, U * 0.20, U * 0.06);
        ctx.fill();
        ctx.strokeStyle = 'rgba(120,90,60,0.8)'; ctx.lineWidth = U * 0.035;
        for (const dx of [-0.12, 0, 0.12]) {
            ctx.beginPath(); ctx.moveTo(dx * U, headCY + U * 0.30); ctx.lineTo(dx * U, headCY + U * 0.50); ctx.stroke();
        }
        ctx.beginPath(); ctx.moveTo(-U * 0.24, headCY + U * 0.40); ctx.lineTo(U * 0.24, headCY + U * 0.40); ctx.stroke();
        ctx.restore();
    } else if (type === 'dancer') {
        // 陶醉：眨眼 + 吐舌笑 + 弯弯眉
        (0, plush_1.stitchArc)(ctx, -eyeDX, eyeY - U * 0.20, U * 0.17, Math.PI * 1.15, Math.PI * 1.85, brow, U * 0.05);
        (0, plush_1.stitchArc)(ctx, eyeDX, eyeY - U * 0.20, U * 0.17, Math.PI * 1.15, Math.PI * 1.85, brow, U * 0.05);
        (0, plush_1.buttonEye)(ctx, -eyeDX, eyeY, U * 0.135);
        (0, plush_1.stitchArc)(ctx, eyeDX, eyeY + U * 0.04, U * 0.15, Math.PI * 1.1, Math.PI * 1.9, '#33302A', U * 0.06);
        (0, plush_1.stitchArc)(ctx, 0, headCY + U * 0.18, U * 0.27, Math.PI * 0.1, Math.PI * 0.9, '#5A3A2A', U * 0.05);
        const tongue = { light: '#FFB3B8', mid: '#FF7A85', dark: '#E05262', stitch: 'rgba(210,90,105,0.6)' };
        (0, plush_1.plushBall)(ctx, U * 0.1, headCY + U * 0.48, U * 0.13, U * 0.17, tongue, { fur: U * 0.04 });
    } else {
        // 王：威严又萌——平直粗眉 + 大眼 + 自信微笑（胡须在下方）
        (0, plush_1.stitchLine)(ctx, -eyeDX - U * 0.2, eyeY - U * 0.30, -eyeDX + U * 0.18, eyeY - U * 0.24, brow, U * 0.07);
        (0, plush_1.stitchLine)(ctx, eyeDX + U * 0.2, eyeY - U * 0.30, eyeDX - U * 0.18, eyeY - U * 0.24, brow, U * 0.07);
        (0, plush_1.buttonEye)(ctx, -eyeDX, eyeY, U * 0.145);
        (0, plush_1.buttonEye)(ctx, eyeDX, eyeY, U * 0.145);
        (0, plush_1.stitchArc)(ctx, 0, headCY + U * 0.20, U * 0.22, Math.PI * 0.15, Math.PI * 0.85, '#5A3A2A', U * 0.05);
    }
    (0, plush_1.feltBlush)(ctx, -headR * 0.72, headCY + U * 0.24, U * 0.17);
    (0, plush_1.feltBlush)(ctx, headR * 0.72, headCY + U * 0.24, U * 0.17);
    // 僵尸王毛毡胡须
    if (type === 'king') {
        const beard = { light: '#FFFFFF', mid: '#EDE6DA', dark: '#C9BCA6', stitch: 'rgba(180,165,145,0.6)' };
        (0, plush_1.plushBall)(ctx, -U * 0.18, headCY + U * 0.5, U * 0.17, U * 0.15, beard);
        (0, plush_1.plushBall)(ctx, U * 0.18, headCY + U * 0.5, U * 0.17, U * 0.15, beard);
        (0, plush_1.plushBall)(ctx, 0, headCY + U * 0.58, U * 0.19, U * 0.17, beard);
    }
    // 僵尸王权杖（右手侧，金球+红宝石）
    if (type === 'king') {
        const cx0 = U * 0.98;
        ctx.save();
        ctx.strokeStyle = '#8A6420';
        ctx.lineWidth = U * 0.07;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx0, -U * 0.28);
        ctx.lineTo(cx0 + U * 0.05, U * 1.04);
        ctx.stroke();
        ctx.restore();
        const gold = { light: '#FFE9A3', mid: '#FFCB47', dark: '#C08A0D', stitch: 'rgba(180,135,40,0.6)' };
        (0, plush_1.plushBall)(ctx, cx0, -U * 0.40, U * 0.16, U * 0.16, gold, { fur: U * 0.03 });
        (0, plush_1.plushBall)(ctx, cx0, -U * 0.40, U * 0.08, U * 0.08, { light: '#FF9A8A', mid: '#E53935', dark: '#B71C1C', stitch: 'rgba(170,50,50,0.6)' }, { fur: U * 0.02 });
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
        ctx.rotate(-0.17);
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
        // 黄黑警示条（桶身下沿斜纹带）
        ctx.save();
        ctx.beginPath();
        ctx.rect(-U * 0.68, U * 0.10, U * 1.36, U * 0.20);
        ctx.clip();
        ctx.fillStyle = '#FFC93E';
        ctx.fillRect(-U * 0.68, U * 0.10, U * 1.36, U * 0.20);
        ctx.fillStyle = '#33302A';
        for (let i = -4; i < 5; i++) {
            ctx.save();
            ctx.translate(i * U * 0.22, U * 0.20);
            ctx.rotate(0.7);
            ctx.fillRect(-U * 0.05, -U * 0.16, U * 0.10, U * 0.32);
            ctx.restore();
        }
        ctx.restore();
        // 铆钉 + 凹痕
        ctx.fillStyle = 'rgba(70,45,110,0.75)';
        for (const dx of [-0.52, -0.18, 0.18, 0.52]) {
            ctx.beginPath(); ctx.arc(dx * U, -U * 0.30, U * 0.035, 0, Math.PI * 2); ctx.fill();
        }
        ctx.strokeStyle = 'rgba(90,60,140,0.55)'; ctx.lineWidth = U * 0.04;
        ctx.beginPath(); ctx.arc(U * 0.34, -U * 0.14, U * 0.13, 0.4, 2.4); ctx.stroke();
        ctx.beginPath(); ctx.arc(-U * 0.40, U * 0.0, U * 0.09, 2.8, 5.4); ctx.stroke();
        // 提手（半圆铁丝，歪向一侧）
        ctx.strokeStyle = '#6E5A8E'; ctx.lineWidth = U * 0.05; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(U * 0.10, -U * 0.44, U * 0.42, Math.PI * 1.05, Math.PI * 1.92);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.32)';
        ctx.beginPath();
        ctx.ellipse(-U * 0.34, -U * 0.1, U * 0.14, U * 0.3, 0.22, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
    else if (type === 'imp') {
        // 兜帽（毛绒帽兜 + 帽尖小球）
        const hood = { light: '#6FC3D8', mid: '#3E97B4', dark: '#276B84', stitch: 'rgba(45,110,140,0.65)' };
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
        // 连帽尖耳（大耳朵帽，剪影特点）+ 粉内耳
        for (const sd of [-1, 1]) {
            (0, plush_1.feltTriangle)(ctx, sd * headR * 0.62, headCY - headR * 0.78, sd * headR * 1.28, headCY - headR * 1.52, sd * headR * 1.02, headCY - headR * 0.42, hood);
            (0, plush_1.feltTriangle)(ctx, sd * headR * 0.82, headCY - headR * 0.80, sd * headR * 1.16, headCY - headR * 1.30, sd * headR * 1.0, headCY - headR * 0.58, { light: '#FFC9D4', mid: '#FF9FB2', dark: '#E87A92', stitch: 'rgba(220,130,155,0.6)' });
        }
        (0, plush_1.plushBall)(ctx, U * 0.3, headCY - headR * 1.14, U * 0.13, U * 0.13, { light: '#F2D8B8', mid: '#D2AF6B', dark: '#9A7A44', stitch: 'rgba(140,110,65,0.6)' }, { fur: U * 0.05 });
    }
    else if (type === 'football') {
        // 毛毡头盔（红盔 + 白中线 + 面罩缝线）
        const helmet = { light: '#F28A72', mid: '#E0523C', dark: '#B03324', stitch: 'rgba(150,50,38,0.65)' };
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(0, headCY - U * 0.06, headR * 1.16, headR * 1.06, 0, Math.PI * 1.0, Math.PI * 2.0);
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
        ctx.ellipse(0, headCY - headR * 0.92, U * 0.14, headR * 0.36, 0, 0, Math.PI * 2);
        ctx.fill();
        // 耳罩
        (0, plush_1.plushBall)(ctx, -headR * 1.02, headCY + U * 0.02, U * 0.15, U * 0.2, helmet);
        (0, plush_1.plushBall)(ctx, headR * 1.02, headCY + U * 0.02, U * 0.15, U * 0.2, helmet);
        // 面罩（浅色缝线格栅，嘴前）
        ctx.save();
        ctx.strokeStyle = 'rgba(240,235,220,0.92)';
        ctx.lineWidth = U * 0.045;
        ctx.lineCap = 'round';
        for (const dx of [-0.42, 0.42]) {
            ctx.beginPath();
            ctx.moveTo(dx * U, headCY + U * 0.20);
            ctx.lineTo(dx * U, headCY + U * 0.62);
            ctx.stroke();
        }
        ctx.beginPath();
        ctx.moveTo(-U * 0.42, headCY + U * 0.62);
        ctx.lineTo(U * 0.42, headCY + U * 0.62);
        ctx.stroke();
        ctx.restore();
    }
    else if (type === 'dancer') {
        // 礼帽（毛毡高帽 + 帽带 + 帽檐）
        const hat = { light: '#5A5A6E', mid: '#34343F', dark: '#1C1C24', stitch: 'rgba(120,120,145,0.65)' };
        ctx.save();
        ctx.translate(U * 0.14, headCY - headR * 0.84);
        ctx.rotate(0.16);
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
        ctx.translate(0, headCY - headR * 0.96);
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
            (0, plush_1.plushBall)(ctx, (i - 1) * U * 0.3, -U * 0.08, U * 0.10, U * 0.10, gem, { fur: U * 0.025 });
        });
        // 冠尖金球 + 两侧小宝石
        for (const dx of [-0.56, -0.14, 0.14, 0.56]) {
            const ty = Math.abs(dx) > 0.3 ? -U * 0.34 : -U * 0.48;
            (0, plush_1.plushBall)(ctx, dx * U, ty, U * 0.07, U * 0.07, gold, { fur: U * 0.02 });
        }
        (0, plush_1.plushBall)(ctx, -U * 0.45, -U * 0.02, U * 0.06, U * 0.06, gems[1], { fur: U * 0.02 });
        (0, plush_1.plushBall)(ctx, U * 0.45, -U * 0.02, U * 0.06, U * 0.06, gems[1], { fur: U * 0.02 });
        ctx.restore();
    }
}

module.exports = { renderZombieToOffscreen };
