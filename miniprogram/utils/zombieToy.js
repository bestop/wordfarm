'use strict';
// utils/zombieToy.js - 僵尸「玩具」造型（塑料玩具质感，与毛绒套可切换）
// 由网页版 src/game/painters/zombieToy.ts 同源移植（tsc 转译 + safeRoundRect 内联），改造型先改 TS 再同步
// safeRoundRect 内联（与 zombiePainter.js 同款）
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
// 饱和塑料肤色（绿调微差区分五型）
const SKIN = {
    bucket: { light: '#E4F7BC', mid: '#A8D86A', dark: '#74A83E' },
    imp: { light: '#CFF7D8', mid: '#7FE0A8', dark: '#43B578' },
    football: { light: '#F2F7B0', mid: '#C4D84E', dark: '#8FA82E' },
    dancer: { light: '#DCFBD0', mid: '#8FE88A', dark: '#52B85E' },
    king: { light: '#D8F2A0', mid: '#96CC4E', dark: '#5E9628' },
};
const SUIT = {
    bucket: { light: '#6FB3F2', mid: '#2E7CD6', dark: '#1B549E' },
    imp: { light: '#4FE0D2', mid: '#00B8A9', dark: '#00857A' },
    football: { light: '#FF8A70', mid: '#E63B2E', dark: '#B01E14' },
    dancer: { light: '#B07FF2', mid: '#7B3FD4', dark: '#52249E' },
    king: { light: '#FFD25E', mid: '#F5A623', dark: '#C47A08' },
};
const GOLD = { light: '#FFEFA8', mid: '#FFC61A', dark: '#D18F00' };
const RED = { light: '#FF9A8A', mid: '#EE3324', dark: '#B01E14' };
const WHITE = { light: '#FFFFFF', mid: '#F2F5F9', dark: '#C4CFDC' };
/** 塑料球/椭球：径向渐变 + 强高光斑 + 底部反光 + 细描边 */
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
    // 主高光斑（塑料光泽标志）
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.beginPath();
    ctx.ellipse(-rx * 0.4, -ry * 0.48, rx * 0.34, ry * 0.17, -0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath();
    ctx.ellipse(-rx * 0.52, -ry * 0.58, rx * 0.11, ry * 0.07, -0.55, 0, Math.PI * 2);
    ctx.fill();
    // 底部环境反光
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = Math.max(1, ry * 0.07);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.ellipse(0, 0, rx * 0.86, ry * 0.86, 0, Math.PI * 0.22, Math.PI * 0.62);
    ctx.stroke();
    ctx.restore();
}
/** 球形关节：圆球 + 模塑接缝圈 + 中心小凹点 */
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
/** 胶囊肢段（两点之间，塑料圆头） */
function limb(ctx, x1, y1, x2, y2, w, pal) {
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    const len = Math.hypot(x2 - x1, y2 - y1);
    const ang = Math.atan2(y2 - y1, x2 - x1);
    plastic(ctx, mx, my, len / 2 + w * 0.32, w / 2, pal, ang);
}
/** 印刷式大眼睛：白眼球 + 彩虹膜 + 瞳孔 + 双高光 + 上眼线 */
function printedEye(ctx, x, y, r, lookX = 0, lookY = 0, iris = '#5A3A1E') {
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
    // 上眼线（印刷描边）
    ctx.save();
    ctx.strokeStyle = '#3A2E22';
    ctx.lineWidth = r * 0.11;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.ellipse(x, y, r * 0.84, r * 1.0, 0, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();
    ctx.restore();
}
function browLine(ctx, x1, y1, x2, y2, w) {
    ctx.save();
    ctx.strokeStyle = '#3E5228';
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo((x1 + x2) / 2, Math.min(y1, y2) - w * 0.7, x2, y2);
    ctx.stroke();
    ctx.restore();
}
/** 布料缝线（只给布偶配件：围巾/披风/背包翻盖） */
function fabricStitch(ctx, x1, y1, x2, y2, color, w) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.setLineDash([w * 2.2, w * 1.7]);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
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
function drawZombieToy(ctx, type, pose, U) {
    ctx.save();
    ctx.translate(0, U * 1.05);
    ctx.rotate((pose === 0 ? -1 : 1) * (type === 'imp' ? 0.04 : 0.022));
    ctx.translate(0, -U * 1.05);
    const skin = SKIN[type];
    const suit = SUIT[type];
    const bodyW = (type === 'football' ? 0.66 : type === 'king' ? 0.64 : type === 'imp' ? 0.42 : type === 'dancer' ? 0.5 : 0.55) * U;
    const bodyCY = U * 0.42;
    const headR = (type === 'imp' ? 0.58 : type === 'king' ? 0.65 : 0.62) * U;
    const headCY = -U * 0.52;
    // ---- 身后配件 ----
    if (type === 'king') {
        // 布披风（缝线下摆 + 光滑白毛边球串）
        const cape = { light: '#B07FF2', mid: '#7B3FD4', dark: '#4E1E96' };
        for (const s of [-1, 1]) {
            plastic(ctx, s * U * 0.58, U * 0.46, U * 0.37, U * 0.72, cape, s * 0.08);
            fabricStitch(ctx, s * U * 0.86, U * -0.05, s * U * 0.78, U * 1.05, 'rgba(255,220,255,0.75)', U * 0.035);
            for (let i = 0; i < 4; i++) {
                plastic(ctx, s * U * (0.84 - i * 0.03), U * (0.0 + i * 0.3), U * 0.13, U * 0.14, WHITE);
            }
        }
    }
    if (type === 'dancer') {
        const tail = { light: '#8A52D4', mid: '#5E2AA8', dark: '#3C1778' };
        const sway = pose === 0 ? 0.06 : -0.06;
        for (const s of [-1, 1]) {
            ctx.save();
            ctx.translate(s * U * 0.3, U * 0.62);
            ctx.rotate(s * (0.32 + sway));
            plastic(ctx, 0, U * 0.3, U * 0.2, U * 0.42, tail);
            fabricStitch(ctx, 0, U * 0.02, 0, U * 0.6, 'rgba(230,210,255,0.7)', U * 0.035);
            ctx.restore();
        }
    }
    if (type === 'imp') {
        // 布围巾飘带（缝线+穗）
        const sway = pose === 0 ? -0.18 : 0.1;
        ctx.save();
        ctx.translate(-U * 0.34, U * 0.02);
        ctx.rotate(0.5 + sway);
        plastic(ctx, -U * 0.36, U * 0.04, U * 0.4, U * 0.11, RED);
        fabricStitch(ctx, -U * 0.68, U * 0.1, -U * 0.05, U * 0.1, 'rgba(255,225,210,0.85)', U * 0.035);
        for (let i = -1; i <= 1; i++) {
            fabricStitch(ctx, -U * 0.74, U * (0.1 + i * 0.08), -U * 0.87, U * (0.12 + i * 0.1), '#EE3324', U * 0.045);
        }
        ctx.restore();
        // 塑料大背包（翻盖布缝线 + 印刷星星）
        ctx.save();
        ctx.translate(-U * 0.72, U * 0.42);
        ctx.rotate(-0.2);
        plastic(ctx, 0, 0, U * 0.38, U * 0.46, { light: '#FFD25E', mid: '#F5A623', dark: '#C47A08' });
        plastic(ctx, 0, -U * 0.3, U * 0.36, U * 0.2, RED);
        fabricStitch(ctx, -U * 0.3, -U * 0.16, U * 0.3, -U * 0.16, 'rgba(255,235,220,0.9)', U * 0.035);
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
            const r = i % 2 === 0 ? U * 0.17 : U * 0.075;
            const a = -Math.PI / 2 + (i * Math.PI) / 5;
            const x = Math.cos(a) * r;
            const y = U * 0.1 + Math.sin(a) * r;
            if (i === 0)
                ctx.moveTo(x, y);
            else
                ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }
    // ---- 腿：髋关节球 + 大腿 + 膝关节 + 光泽鞋 ----
    const spread = pose === 0 ? 0.27 : 0.16;
    const liftSide = pose === 0 ? -1 : 1;
    const pants = type === 'king'
        ? { light: '#B07FF2', mid: '#7B3FD4', dark: '#52249E' }
        : type === 'bucket' ? suit
            : type === 'football' ? WHITE
                : { light: '#8A7FA8', mid: '#5E5480', dark: '#3E3660' };
    const shoe = type === 'imp' ? WHITE
        : type === 'dancer' ? { light: '#5A5A78', mid: '#2E2E44', dark: '#161624' }
            : type === 'king' ? { light: '#B07FF2', mid: '#7B3FD4', dark: '#52249E' }
                : { light: '#B07A4E', mid: '#7A4A26', dark: '#4E2C12' };
    const shoeRX = type === 'imp' ? 0.3 : type === 'bucket' ? 0.25 : 0.22;
    for (const s of [-1, 1]) {
        const lift = s === liftSide ? U * 0.07 : 0;
        const hipX = s * U * spread * 0.8;
        const kneeX = s * U * spread;
        limb(ctx, hipX, U * 0.72 - lift * 0.4, kneeX, U * 0.92 - lift, U * 0.27, pants);
        joint(ctx, hipX, U * 0.72 - lift * 0.4, U * 0.13, pants);
        joint(ctx, kneeX, U * 0.92 - lift, U * 0.105, skin);
        plastic(ctx, s * U * (spread + 0.04), U * 1.05 - lift, U * shoeRX, U * 0.14, shoe);
        // 鞋底白边（玩具鞋印刷感）
        ctx.save();
        ctx.strokeStyle = 'rgba(255,255,255,0.9)';
        ctx.lineWidth = U * 0.045;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(s * U * (spread + 0.04) - U * shoeRX * 0.72, U * 1.13 - lift);
        ctx.lineTo(s * U * (spread + 0.04) + U * shoeRX * 0.72, U * 1.13 - lift);
        ctx.stroke();
        ctx.restore();
        if (type === 'imp') {
            ctx.save();
            ctx.strokeStyle = '#EE3324';
            ctx.lineWidth = U * 0.07;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(s * U * (spread + 0.04) - U * 0.2, U * 0.99 - lift);
            ctx.lineTo(s * U * (spread + 0.04) + U * 0.2, U * 0.99 - lift);
            ctx.stroke();
            ctx.restore();
        }
        if (type === 'football') {
            ctx.fillStyle = '#2E2E44';
            for (const dx of [-0.14, 0, 0.14]) {
                ctx.beginPath();
                ctx.moveTo(s * U * (spread + 0.04) + U * dx - U * 0.035, U * 1.15 - lift);
                ctx.lineTo(s * U * (spread + 0.04) + U * dx + U * 0.035, U * 1.15 - lift);
                ctx.lineTo(s * U * (spread + 0.04) + U * dx, U * 1.23 - lift);
                ctx.closePath();
                ctx.fill();
            }
        }
        if (type === 'king')
            plastic(ctx, s * U * (spread + 0.04), U * 0.98 - lift, U * 0.07, U * 0.055, GOLD);
    }
    // ---- 身体（塑料躯干 + 模塑腰线接缝）----
    plastic(ctx, 0, bodyCY, bodyW, U * 0.56, suit);
    ctx.save();
    ctx.strokeStyle = suit.dark;
    ctx.globalAlpha = 0.4;
    ctx.lineWidth = U * 0.03;
    ctx.beginPath();
    ctx.ellipse(0, bodyCY + U * 0.3, bodyW * 0.92, U * 0.2, 0, Math.PI * 0.12, Math.PI * 0.88);
    ctx.stroke();
    ctx.restore();
    // 胸前印刷/模塑细节
    if (type === 'bucket') {
        // 格子衬衫（印刷格纹）+ 背带 + 铜扣
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(-U * 0.34, bodyCY - U * 0.5);
        ctx.lineTo(U * 0.34, bodyCY - U * 0.5);
        ctx.lineTo(U * 0.3, bodyCY - U * 0.08);
        ctx.lineTo(-U * 0.3, bodyCY - U * 0.08);
        ctx.closePath();
        ctx.clip();
        ctx.fillStyle = '#FFC61A';
        ctx.fillRect(-U * 0.36, bodyCY - U * 0.52, U * 0.72, U * 0.46);
        ctx.strokeStyle = 'rgba(238,51,36,0.65)';
        ctx.lineWidth = U * 0.035;
        for (const dx of [-0.22, -0.08, 0.08, 0.22]) {
            ctx.beginPath();
            ctx.moveTo(dx * U, bodyCY - U * 0.52);
            ctx.lineTo(dx * U, bodyCY - U * 0.06);
            ctx.stroke();
        }
        for (const dy of [-0.38, -0.22]) {
            ctx.beginPath();
            ctx.moveTo(-U * 0.36, bodyCY + dy * U);
            ctx.lineTo(U * 0.36, bodyCY + dy * U);
            ctx.stroke();
        }
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.beginPath();
        ctx.ellipse(-U * 0.16, bodyCY - U * 0.4, U * 0.16, U * 0.07, -0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        for (const s of [-1, 1]) {
            ctx.fillStyle = suit.dark;
            ctx.fillRect(s * U * 0.3 - U * 0.07, bodyCY - U * 0.52, U * 0.14, U * 0.42);
            plastic(ctx, s * U * 0.3, bodyCY - U * 0.12, U * 0.06, U * 0.06, GOLD);
        }
        // 胸前口袋 + 铅笔
        ctx.save();
        ctx.fillStyle = '#1B549E';
        ctx.beginPath();
        safeRoundRect(ctx, -U * 0.18, bodyCY + U * 0.01, U * 0.36, U * 0.3, U * 0.05);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,235,200,0.9)';
        ctx.lineWidth = U * 0.03;
        ctx.setLineDash([U * 0.05, U * 0.04]);
        ctx.stroke();
        ctx.restore();
        ctx.save();
        ctx.strokeStyle = '#EE3324';
        ctx.lineWidth = U * 0.055;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(U * 0.08, bodyCY + U * 0.02);
        ctx.lineTo(U * 0.12, bodyCY - U * 0.12);
        ctx.stroke();
        ctx.restore();
        // 工具腰带 + 扳手
        ctx.fillStyle = '#8A5A2E';
        ctx.beginPath();
        safeRoundRect(ctx, -bodyW * 0.94, bodyCY + U * 0.36, bodyW * 1.88, U * 0.15, U * 0.05);
        ctx.fill();
        plastic(ctx, 0, bodyCY + U * 0.435, U * 0.1, U * 0.065, { light: '#E8EEF6', mid: '#B8C4D4', dark: '#7E8EA4' });
        ctx.save();
        ctx.translate(bodyW * 0.78, bodyCY + U * 0.44);
        ctx.rotate(0.5);
        ctx.fillStyle = '#A8B6C8';
        ctx.fillRect(-U * 0.035, -U * 0.05, U * 0.07, U * 0.3);
        ctx.beginPath();
        ctx.arc(0, -U * 0.08, U * 0.085, Math.PI * 0.75, Math.PI * 2.1);
        ctx.lineTo(0, -U * 0.08);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }
    if (type === 'football') {
        ctx.save();
        ctx.strokeStyle = 'rgba(255,255,255,0.95)';
        ctx.lineWidth = U * 0.07;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-bodyW * 0.8, bodyCY - U * 0.34);
        ctx.lineTo(bodyW * 0.8, bodyCY - U * 0.34);
        ctx.stroke();
        ctx.restore();
        // 印刷号码牌
        ctx.save();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        safeRoundRect(ctx, -U * 0.25, bodyCY - U * 0.17, U * 0.5, U * 0.5, U * 0.09);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.beginPath();
        ctx.ellipse(-U * 0.1, bodyCY - U * 0.08, U * 0.13, U * 0.06, -0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#D81E10';
        ctx.font = `900 ${U * 0.5}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('7', 0, bodyCY + U * 0.1);
        ctx.restore();
    }
    if (type === 'dancer') {
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.moveTo(-U * 0.2, bodyCY - U * 0.44);
        ctx.lineTo(U * 0.2, bodyCY - U * 0.44);
        ctx.lineTo(0, bodyCY + U * 0.16);
        ctx.closePath();
        ctx.fill();
        for (const s of [-1, 1]) {
            plastic(ctx, s * U * 0.15, bodyCY - U * 0.34, U * 0.15, U * 0.11, RED, s * 0.35);
        }
        plastic(ctx, 0, bodyCY - U * 0.36, U * 0.06, U * 0.06, RED);
        plastic(ctx, 0, bodyCY - U * 0.14, U * 0.04, U * 0.04, GOLD);
        plastic(ctx, 0, bodyCY + U * 0.02, U * 0.04, U * 0.04, GOLD);
        // 印刷音符
        ctx.fillStyle = '#FFC61A';
        ctx.beginPath();
        ctx.ellipse(-U * 0.34, bodyCY + U * 0.22, U * 0.09, U * 0.07, -0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(-U * 0.27, bodyCY - U * 0.02, U * 0.045, U * 0.24);
        ctx.beginPath();
        ctx.moveTo(-U * 0.27, bodyCY - U * 0.02);
        ctx.quadraticCurveTo(-U * 0.12, bodyCY + U * 0.02, -U * 0.16, bodyCY + U * 0.14);
        ctx.quadraticCurveTo(-U * 0.2, bodyCY + U * 0.05, -U * 0.27, bodyCY + U * 0.06);
        ctx.closePath();
        ctx.fill();
        // 口袋巾
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.moveTo(U * 0.28, bodyCY - U * 0.2);
        ctx.lineTo(U * 0.42, bodyCY - U * 0.2);
        ctx.lineTo(U * 0.35, bodyCY - U * 0.35);
        ctx.closePath();
        ctx.fill();
    }
    if (type === 'king') {
        const gemPals = [
            { light: '#A8F2FF', mid: '#22B8E6', dark: '#0E7AA8' },
            { light: '#FFB0A0', mid: '#EE3324', dark: '#B01E14' },
            { light: '#B8FFC8', mid: '#2ED65E', dark: '#149644' },
        ];
        for (let i = -2; i <= 2; i++) {
            const a = Math.PI * (0.5 + i * 0.16);
            plastic(ctx, Math.cos(a) * U * 0.4, bodyCY - U * 0.42 + Math.sin(a) * U * 0.22, U * 0.07, U * 0.07, gemPals[Math.abs(i) % 3]);
        }
        for (const s of [-1, 1]) {
            ctx.fillStyle = '#EE3324';
            ctx.beginPath();
            ctx.moveTo(s * U * 0.05, bodyCY - U * 0.08);
            ctx.lineTo(s * U * 0.2, bodyCY - U * 0.3);
            ctx.lineTo(s * U * 0.24, bodyCY - U * 0.04);
            ctx.closePath();
            ctx.fill();
        }
        plastic(ctx, 0, bodyCY + U * 0.08, U * 0.2, U * 0.2, GOLD);
        plastic(ctx, 0, bodyCY + U * 0.08, U * 0.09, U * 0.09, RED);
        sparkle(ctx, U * 0.13, bodyCY - U * 0.04, U * 0.07);
        ctx.fillStyle = '#7B3FD4';
        ctx.beginPath();
        safeRoundRect(ctx, -bodyW * 0.92, bodyCY + U * 0.36, bodyW * 1.84, U * 0.16, U * 0.06);
        ctx.fill();
        plastic(ctx, 0, bodyCY + U * 0.44, U * 0.11, U * 0.11, RED);
    }
    if (type === 'imp') {
        // 袋鼠兜 + 抽绳
        ctx.save();
        ctx.fillStyle = '#00857A';
        ctx.beginPath();
        safeRoundRect(ctx, -U * 0.22, bodyCY + U * 0.11, U * 0.44, U * 0.3, U * 0.08);
        ctx.fill();
        ctx.strokeStyle = 'rgba(230,255,250,0.85)';
        ctx.lineWidth = U * 0.03;
        ctx.setLineDash([U * 0.05, U * 0.04]);
        ctx.stroke();
        ctx.restore();
        for (const s of [-1, 1]) {
            ctx.save();
            ctx.strokeStyle = '#FFFFFF';
            ctx.lineWidth = U * 0.05;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(s * U * 0.12, bodyCY - U * 0.42);
            ctx.lineTo(s * U * 0.16, bodyCY - U * 0.18);
            ctx.stroke();
            ctx.restore();
            plastic(ctx, s * U * 0.16, bodyCY - U * 0.15, U * 0.045, U * 0.045, GOLD);
        }
        plastic(ctx, 0, bodyCY - U * 0.5, U * 0.34, U * 0.14, RED);
        fabricStitch(ctx, -U * 0.28, bodyCY - U * 0.46, U * 0.28, bodyCY - U * 0.46, 'rgba(255,225,210,0.85)', U * 0.032);
    }
    // ---- 手臂：肩关节球 + 上臂 + 肘关节 + 前臂 + 塑料手 ----
    const handPos = [];
    for (const s of [-1, 1]) {
        const swing = (s === 1) === (pose === 0) ? 0.34 : -0.12;
        const ang = s * (0.55 + swing);
        const shX = s * bodyW * 0.92;
        const shY = bodyCY - U * 0.2;
        const elX = shX + Math.sin(ang) * U * 0.3;
        const elY = shY + Math.cos(ang) * U * 0.3;
        const hx = shX + Math.sin(ang) * U * 0.52;
        const hy = shY + Math.cos(ang) * U * 0.52;
        const armW = type === 'football' ? 0.3 : type === 'imp' ? 0.2 : 0.24;
        limb(ctx, shX, shY, elX, elY, U * armW, suit);
        limb(ctx, elX, elY, hx, hy, U * armW * 0.82, skin);
        joint(ctx, shX, shY, U * (type === 'football' ? 0.17 : 0.14), suit);
        joint(ctx, elX, elY, U * 0.105, skin);
        if (type === 'football') {
            ctx.save();
            ctx.strokeStyle = 'rgba(255,255,255,0.95)';
            ctx.lineWidth = U * 0.06;
            ctx.lineCap = 'round';
            const cx = shX + Math.sin(ang) * U * 0.22;
            const cy = shY + Math.cos(ang) * U * 0.22;
            ctx.beginPath();
            ctx.moveTo(cx - Math.cos(ang) * U * 0.13, cy + Math.sin(ang) * U * 0.13);
            ctx.lineTo(cx + Math.cos(ang) * U * 0.13, cy - Math.sin(ang) * U * 0.13);
            ctx.stroke();
            ctx.restore();
        }
        plastic(ctx, hx, hy, U * 0.16, U * 0.15, skin);
        // 手指模塑线
        ctx.save();
        ctx.strokeStyle = skin.dark;
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = U * 0.03;
        ctx.lineCap = 'round';
        for (const dx of [-0.06, 0.04]) {
            ctx.beginPath();
            ctx.moveTo(hx + U * dx, hy + U * 0.05);
            ctx.lineTo(hx + U * dx, hy + U * 0.13);
            ctx.stroke();
        }
        ctx.restore();
        handPos.push({ x: hx, y: hy });
    }
    // 橄榄球宽肩垫（光泽大垫）
    if (type === 'football') {
        for (const s of [-1, 1]) {
            plastic(ctx, s * U * 0.7, bodyCY - U * 0.38, U * 0.37, U * 0.28, suit, s * -0.12);
            ctx.save();
            ctx.strokeStyle = 'rgba(255,255,255,0.9)';
            ctx.lineWidth = U * 0.055;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(s * U * 0.45, bodyCY - U * 0.5);
            ctx.lineTo(s * U * 0.95, bodyCY - U * 0.5);
            ctx.stroke();
            ctx.restore();
        }
    }
    // ---- 头：塑料球 + 模塑中缝 + 耳朵 + 鼻子 ----
    ctx.save();
    ctx.fillStyle = 'rgba(70,90,55,0.2)';
    ctx.beginPath();
    ctx.ellipse(0, headCY + headR * 0.94, headR * 0.6, U * 0.12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    if (type !== 'imp') {
        for (const s of [-1, 1]) {
            plastic(ctx, s * headR * 1.0, headCY + U * 0.08, U * 0.13, U * 0.17, skin);
            ctx.save();
            ctx.fillStyle = 'rgba(255,150,170,0.75)';
            ctx.beginPath();
            ctx.ellipse(s * headR * 1.0, headCY + U * 0.08, U * 0.06, U * 0.1, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    }
    plastic(ctx, 0, headCY, headR, headR * 0.96, skin);
    // 模塑合模线（头侧一圈细线，玩具感）
    ctx.save();
    ctx.strokeStyle = skin.dark;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = U * 0.028;
    ctx.beginPath();
    ctx.ellipse(0, headCY, headR * 0.97, headR * 0.93, 0, Math.PI * 0.62, Math.PI * 1.38);
    ctx.stroke();
    ctx.restore();
    // 小鼻子
    plastic(ctx, 0, headCY + U * 0.14, U * 0.075, U * 0.065, skin);
    drawToyHeadgear(ctx, type, U, headCY, headR);
    drawToyFace(ctx, type, U, headCY, headR);
    if (type === 'king') {
        // 模塑白胡须（光滑波浪块）
        for (const [dx, dy, rx, ry] of [[-0.2, 0.46, 0.18, 0.15], [0.2, 0.46, 0.18, 0.15], [0, 0.58, 0.2, 0.18]]) {
            plastic(ctx, dx * U, headCY + dy * U, rx * U, ry * U, WHITE);
        }
        ctx.save();
        ctx.strokeStyle = 'rgba(160,175,195,0.8)';
        ctx.lineWidth = U * 0.03;
        ctx.lineCap = 'round';
        for (const s of [-1, 1]) {
            ctx.beginPath();
            ctx.arc(s * U * 0.16, headCY + U * 0.54, U * 0.1, Math.PI * 0.15, Math.PI * 0.85);
            ctx.stroke();
        }
        ctx.restore();
    }
    if (type === 'dancer') {
        const cx0 = U * 0.95;
        ctx.save();
        ctx.strokeStyle = '#3A2415';
        ctx.lineWidth = U * 0.07;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx0, U * 0.08);
        ctx.lineTo(cx0 + U * 0.05, U * 1.06);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.lineWidth = U * 0.025;
        ctx.beginPath();
        ctx.moveTo(cx0 - U * 0.02, U * 0.14);
        ctx.lineTo(cx0 + U * 0.03, U * 1.0);
        ctx.stroke();
        ctx.restore();
        plastic(ctx, cx0, 0, U * 0.12, U * 0.12, GOLD);
        sparkle(ctx, cx0 + U * 0.09, -U * 0.09, U * 0.06);
    }
    if (type === 'king') {
        const hand = handPos[1];
        const topX = hand.x + U * 0.16;
        const topY = hand.y - U * 0.62;
        ctx.save();
        ctx.strokeStyle = '#D18F00';
        ctx.lineWidth = U * 0.075;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(hand.x + U * 0.02, hand.y + U * 0.34);
        ctx.lineTo(topX, topY + U * 0.14);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.55)';
        ctx.lineWidth = U * 0.028;
        ctx.beginPath();
        ctx.moveTo(hand.x, hand.y + U * 0.3);
        ctx.lineTo(topX - U * 0.02, topY + U * 0.18);
        ctx.stroke();
        ctx.restore();
        plastic(ctx, topX, topY, U * 0.17, U * 0.17, RED);
        for (const dx of [-0.11, 0, 0.11]) {
            ctx.fillStyle = '#FFC61A';
            ctx.beginPath();
            ctx.moveTo(topX + U * (dx - 0.05), topY - U * 0.13);
            ctx.lineTo(topX + U * (dx + 0.05), topY - U * 0.13);
            ctx.lineTo(topX + U * dx, topY - U * 0.28);
            ctx.closePath();
            ctx.fill();
        }
        sparkle(ctx, topX + U * 0.13, topY - U * 0.12, U * 0.07);
        plastic(ctx, hand.x, hand.y, U * 0.15, U * 0.14, skin);
    }
    ctx.restore();
}
function drawToyFace(ctx, type, U, headCY, headR) {
    const eyeDX = headR * 0.38;
    const eyeY = headCY - U * 0.08;
    const mouth = '#7A3A22';
    // 印刷腮红（扁平粉圆）
    for (const s of [-1, 1]) {
        ctx.save();
        ctx.fillStyle = 'rgba(255,120,150,0.55)';
        ctx.beginPath();
        ctx.ellipse(s * headR * 0.72, headCY + U * 0.24, U * 0.16, U * 0.11, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
    const grin = (cx, cy, r, a0 = 0.1, a1 = 0.9) => {
        ctx.save();
        ctx.strokeStyle = mouth;
        ctx.lineWidth = U * 0.055;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(cx, cy, r, Math.PI * a0, Math.PI * a1);
        ctx.stroke();
        ctx.restore();
    };
    if (type === 'bucket') {
        browLine(ctx, -eyeDX - U * 0.18, eyeY - U * 0.36, -eyeDX + U * 0.14, eyeY - U * 0.32, U * 0.06);
        browLine(ctx, eyeDX - U * 0.12, eyeY - U * 0.24, eyeDX + U * 0.18, eyeY - U * 0.3, U * 0.06);
        printedEye(ctx, -eyeDX, eyeY, U * 0.19, 0.22, 0.1); // 斗鸡眼瞟向鼻子
        printedEye(ctx, eyeDX, eyeY + U * 0.03, U * 0.145, -0.25, 0.1);
        ctx.fillStyle = 'rgba(170,110,60,0.85)'; // 印刷雀斑
        for (const [fx, fy] of [[-0.52, 0.14], [-0.42, 0.2], [0.46, 0.16], [0.56, 0.1]]) {
            ctx.beginPath();
            ctx.arc(fx * U, headCY + fy * U, U * 0.03, 0, Math.PI * 2);
            ctx.fill();
        }
        grin(U * 0.03, headCY + U * 0.16, U * 0.3, 0.08, 0.85);
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.moveTo(-U * 0.05, headCY + U * 0.4);
        ctx.lineTo(U * 0.11, headCY + U * 0.4);
        ctx.lineTo(U * 0.03, headCY + U * 0.58);
        ctx.closePath();
        ctx.fill();
    }
    else if (type === 'imp') {
        browLine(ctx, -eyeDX - U * 0.2, eyeY - U * 0.27, -eyeDX + U * 0.16, eyeY - U * 0.38, U * 0.065);
        browLine(ctx, eyeDX - U * 0.16, eyeY - U * 0.38, eyeDX + U * 0.2, eyeY - U * 0.27, U * 0.065);
        printedEye(ctx, -eyeDX, eyeY, U * 0.175, 0.3, 0, '#0E7A6E');
        printedEye(ctx, eyeDX, eyeY, U * 0.175, 0.3, 0, '#0E7A6E');
        grin(U * 0.06, headCY + U * 0.22, U * 0.26, 0.15, 0.95);
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.moveTo(U * 0.2, headCY + U * 0.34);
        ctx.lineTo(U * 0.34, headCY + U * 0.3);
        ctx.lineTo(U * 0.27, headCY + U * 0.52);
        ctx.closePath();
        ctx.fill();
    }
    else if (type === 'football') {
        browLine(ctx, -eyeDX - U * 0.22, eyeY - U * 0.36, -eyeDX + U * 0.16, eyeY - U * 0.16, U * 0.075);
        browLine(ctx, eyeDX + U * 0.22, eyeY - U * 0.36, eyeDX - U * 0.16, eyeY - U * 0.16, U * 0.075);
        printedEye(ctx, -eyeDX, eyeY + U * 0.02, U * 0.14, 0, 0.15);
        printedEye(ctx, eyeDX, eyeY + U * 0.02, U * 0.14, 0, 0.15);
        ctx.save();
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = mouth;
        ctx.lineWidth = U * 0.04;
        ctx.beginPath();
        safeRoundRect(ctx, -U * 0.24, headCY + U * 0.3, U * 0.48, U * 0.17, U * 0.06);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = 'rgba(140,100,80,0.85)';
        ctx.lineWidth = U * 0.03;
        for (const dx of [-0.12, 0, 0.12]) {
            ctx.beginPath();
            ctx.moveTo(dx * U, headCY + U * 0.31);
            ctx.lineTo(dx * U, headCY + U * 0.46);
            ctx.stroke();
        }
        ctx.beginPath();
        ctx.moveTo(-U * 0.23, headCY + U * 0.385);
        ctx.lineTo(U * 0.23, headCY + U * 0.385);
        ctx.stroke();
        ctx.restore();
    }
    else if (type === 'dancer') {
        // 左眼印刷眨眼弧 + 右眼大眼
        ctx.save();
        ctx.strokeStyle = '#3A2E22';
        ctx.lineWidth = U * 0.06;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(-eyeDX, eyeY - U * 0.04, U * 0.15, Math.PI * 1.08, Math.PI * 1.92);
        ctx.stroke();
        ctx.restore();
        browLine(ctx, eyeDX - U * 0.14, eyeY - U * 0.33, eyeDX + U * 0.2, eyeY - U * 0.39, U * 0.06);
        printedEye(ctx, eyeDX, eyeY, U * 0.175, -0.15, -0.1, '#52249E');
        grin(0, headCY + U * 0.18, U * 0.28, 0.08, 0.92);
        plastic(ctx, U * 0.18, headCY + U * 0.48, U * 0.12, U * 0.17, { light: '#FFC2CC', mid: '#FF7A92', dark: '#E04A68' });
    }
    else {
        browLine(ctx, -eyeDX - U * 0.22, eyeY - U * 0.33, -eyeDX + U * 0.18, eyeY - U * 0.23, U * 0.08);
        browLine(ctx, eyeDX + U * 0.22, eyeY - U * 0.33, eyeDX - U * 0.18, eyeY - U * 0.23, U * 0.08);
        printedEye(ctx, -eyeDX, eyeY + U * 0.03, U * 0.15, 0, 0.2);
        printedEye(ctx, eyeDX, eyeY + U * 0.03, U * 0.15, 0, 0.2);
        grin(0, headCY + U * 0.34, U * 0.16, 0.2, 0.8);
    }
}
function drawToyHeadgear(ctx, type, U, headCY, headR) {
    if (type === 'bucket') {
        // 亮面塑料/金属桶：强高光带 + 警示条印刷 + 铆钉
        ctx.save();
        ctx.translate(U * 0.04, headCY - headR * 0.98);
        ctx.rotate(-0.14);
        ctx.save();
        ctx.strokeStyle = '#8EA2BC';
        ctx.lineWidth = U * 0.05;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, -U * 0.34, U * 0.42, Math.PI * 1.12, Math.PI * 1.88);
        ctx.stroke();
        ctx.restore();
        const g = ctx.createLinearGradient(-U * 0.7, 0, U * 0.7, 0);
        g.addColorStop(0, '#F2F6FC');
        g.addColorStop(0.32, '#C2D2E6');
        g.addColorStop(0.55, '#8EA6C2');
        g.addColorStop(0.8, '#C9D8EA');
        g.addColorStop(1, '#6E84A2');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(-U * 0.7, U * 0.3);
        ctx.lineTo(-U * 0.57, -U * 0.42);
        ctx.quadraticCurveTo(0, -U * 0.57, U * 0.57, -U * 0.42);
        ctx.lineTo(U * 0.7, U * 0.3);
        ctx.quadraticCurveTo(0, U * 0.45, -U * 0.7, U * 0.3);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(90,110,140,0.5)';
        ctx.lineWidth = U * 0.03;
        ctx.stroke();
        // 警示条
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(-U * 0.7, U * 0.3);
        ctx.lineTo(-U * 0.665, U * 0.1);
        ctx.quadraticCurveTo(0, U * 0.24, U * 0.665, U * 0.1);
        ctx.lineTo(U * 0.7, U * 0.3);
        ctx.quadraticCurveTo(0, U * 0.45, -U * 0.7, U * 0.3);
        ctx.closePath();
        ctx.clip();
        ctx.fillStyle = '#FFC61A';
        ctx.fillRect(-U * 0.72, U * 0.05, U * 1.44, U * 0.42);
        ctx.fillStyle = '#2E2E3A';
        for (let i = -4; i < 5; i++) {
            ctx.save();
            ctx.translate(i * U * 0.19, U * 0.26);
            ctx.rotate(0.6);
            ctx.fillRect(-U * 0.045, -U * 0.22, U * 0.09, U * 0.44);
            ctx.restore();
        }
        ctx.restore();
        // 竖直高光带 + 铆钉
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        ctx.beginPath();
        ctx.ellipse(-U * 0.34, -U * 0.14, U * 0.1, U * 0.3, 0.18, 0, Math.PI * 2);
        ctx.fill();
        for (const dx of [-0.5, -0.25, 0, 0.25, 0.5]) {
            plastic(ctx, dx * U, -U * 0.36, U * 0.04, U * 0.04, { light: '#E8EEF6', mid: '#A8B8CC', dark: '#6E84A2' });
        }
        ctx.restore();
    }
    else if (type === 'imp') {
        // 模塑尖耳兜帽（光滑塑料帽 + 粉内耳 + 帽尖球）
        const hood = SUIT.imp;
        for (const s of [-1, 1]) {
            ctx.fillStyle = hood.mid;
            ctx.beginPath();
            ctx.moveTo(s * headR * 0.62, headCY - headR * 0.78);
            ctx.lineTo(s * headR * 1.06, headCY - headR * 0.52);
            ctx.lineTo(s * headR * 0.98, headCY - headR * 1.3);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#FF9AB8';
            ctx.beginPath();
            ctx.moveTo(s * headR * 0.78, headCY - headR * 0.74);
            ctx.lineTo(s * headR * 0.98, headCY - headR * 0.6);
            ctx.lineTo(s * headR * 0.94, headCY - headR * 1.1);
            ctx.closePath();
            ctx.fill();
        }
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(0, headCY - U * 0.1, headR * 1.14, headR * 1.04, 0, Math.PI * 1.02, Math.PI * 1.98);
        ctx.quadraticCurveTo(headR * 0.92, headCY - headR * 0.2, headR * 0.88, headCY + U * 0.12);
        ctx.quadraticCurveTo(0, headCY - headR * 0.54, -headR * 0.88, headCY + U * 0.12);
        ctx.quadraticCurveTo(-headR * 0.92, headCY - headR * 0.2, -headR * 1.14, headCY - U * 0.1);
        ctx.closePath();
        const g = ctx.createRadialGradient(-headR * 0.45, headCY - headR * 0.95, 4, 0, headCY - U * 0.2, headR * 1.55);
        g.addColorStop(0, hood.light);
        g.addColorStop(0.55, hood.mid);
        g.addColorStop(1, hood.dark);
        ctx.fillStyle = g;
        ctx.fill();
        ctx.restore();
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.beginPath();
        ctx.ellipse(-headR * 0.48, headCY - headR * 0.82, headR * 0.3, headR * 0.13, -0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.save();
        ctx.strokeStyle = 'rgba(255,255,255,0.92)';
        ctx.lineWidth = U * 0.06;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.ellipse(0, headCY - U * 0.06, headR * 0.94, headR * 0.88, 0, Math.PI * 1.14, Math.PI * 1.86);
        ctx.stroke();
        ctx.restore();
        plastic(ctx, U * 0.34, headCY - headR * 1.18, U * 0.14, U * 0.14, RED);
    }
    else if (type === 'football') {
        const helmet = SUIT.football;
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(0, headCY - U * 0.06, headR * 1.12, headR * 1.04, 0, Math.PI, Math.PI * 2);
        ctx.quadraticCurveTo(0, headCY - headR * 0.42, -headR * 1.12, headCY - U * 0.06);
        ctx.closePath();
        const g = ctx.createRadialGradient(-headR * 0.48, headCY - headR * 0.98, 4, 0, headCY - U * 0.2, headR * 1.6);
        g.addColorStop(0, helmet.light);
        g.addColorStop(0.55, helmet.mid);
        g.addColorStop(1, helmet.dark);
        ctx.fillStyle = g;
        ctx.fill();
        ctx.restore();
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        ctx.beginPath();
        ctx.ellipse(-headR * 0.52, headCY - headR * 0.8, headR * 0.3, headR * 0.13, -0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.ellipse(0, headCY - headR * 0.9, U * 0.12, headR * 0.38, 0, 0, Math.PI * 2);
        ctx.fill();
        for (const s of [-1, 1]) {
            plastic(ctx, s * headR * 1.04, headCY + U * 0.04, U * 0.16, U * 0.22, helmet);
            ctx.fillStyle = 'rgba(120,30,20,0.9)';
            ctx.beginPath();
            ctx.arc(s * headR * 1.04, headCY + U * 0.04, U * 0.055, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.save();
        ctx.strokeStyle = 'rgba(245,248,252,0.97)';
        ctx.lineWidth = U * 0.06;
        ctx.lineCap = 'round';
        for (const dx of [-0.3, 0.3]) {
            ctx.beginPath();
            ctx.moveTo(dx * U, headCY + U * 0.3);
            ctx.lineTo(dx * U, headCY + U * 0.56);
            ctx.stroke();
        }
        ctx.beginPath();
        ctx.moveTo(-U * 0.38, headCY + U * 0.56);
        ctx.lineTo(U * 0.38, headCY + U * 0.56);
        ctx.stroke();
        ctx.restore();
    }
    else if (type === 'dancer') {
        const hat = { light: '#6E6E8E', mid: '#34344A', dark: '#1A1A2A' };
        ctx.save();
        ctx.translate(U * 0.08, headCY - headR * 0.84);
        ctx.rotate(0.15);
        const g = ctx.createLinearGradient(-U * 0.44, 0, U * 0.44, 0);
        g.addColorStop(0, hat.light);
        g.addColorStop(0.45, hat.mid);
        g.addColorStop(1, hat.dark);
        ctx.fillStyle = g;
        ctx.beginPath();
        safeRoundRect(ctx, -U * 0.44, -U * 0.7, U * 0.88, U * 0.76, U * 0.1);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.beginPath();
        ctx.ellipse(-U * 0.24, -U * 0.42, U * 0.09, U * 0.26, 0.12, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#EE3324';
        ctx.fillRect(-U * 0.44, -U * 0.18, U * 0.88, U * 0.17);
        ctx.fillStyle = '#FFC61A';
        ctx.beginPath();
        ctx.ellipse(U * 0.26, -U * 0.08, U * 0.07, U * 0.055, -0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(U * 0.31, -U * 0.3, U * 0.04, U * 0.22);
        plastic(ctx, 0, U * 0.1, U * 0.74, U * 0.15, hat);
        ctx.restore();
    }
    else if (type === 'king') {
        ctx.save();
        ctx.translate(0, headCY - headR * 0.9);
        ctx.rotate(-0.05);
        const g = ctx.createLinearGradient(-U * 0.62, 0, U * 0.62, 0);
        g.addColorStop(0, GOLD.light);
        g.addColorStop(0.45, GOLD.mid);
        g.addColorStop(1, GOLD.dark);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(-U * 0.62, U * 0.18);
        ctx.lineTo(-U * 0.62, -U * 0.36);
        ctx.lineTo(-U * 0.34, -U * 0.1);
        ctx.lineTo(-U * 0.16, -U * 0.52);
        ctx.lineTo(0, -U * 0.14);
        ctx.lineTo(U * 0.16, -U * 0.52);
        ctx.lineTo(U * 0.34, -U * 0.1);
        ctx.lineTo(U * 0.62, -U * 0.36);
        ctx.lineTo(U * 0.62, U * 0.18);
        ctx.quadraticCurveTo(0, U * 0.32, -U * 0.62, U * 0.18);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(160,110,0,0.55)';
        ctx.lineWidth = U * 0.03;
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.beginPath();
        ctx.ellipse(-U * 0.34, -U * 0.16, U * 0.09, U * 0.24, 0.2, 0, Math.PI * 2);
        ctx.fill();
        for (const [dx, dy] of [[-0.62, -0.42], [-0.16, -0.58], [0.16, -0.58], [0.62, -0.42]]) {
            plastic(ctx, dx * U, dy * U, U * 0.075, U * 0.075, GOLD);
        }
        const gemPals = [
            { light: '#B8FFC8', mid: '#2ED65E', dark: '#149644' },
            { light: '#A8F2FF', mid: '#22B8E6', dark: '#0E7AA8' },
            { light: '#FFB0A0', mid: '#EE3324', dark: '#B01E14' },
            { light: '#A8F2FF', mid: '#22B8E6', dark: '#0E7AA8' },
            { light: '#B8FFC8', mid: '#2ED65E', dark: '#149644' },
        ];
        gemPals.forEach((gem, i) => {
            const r = i === 2 ? 0.11 : 0.08;
            plastic(ctx, (i - 2) * U * 0.26, -U * 0.1, U * r, U * r * 1.15, gem);
        });
        sparkle(ctx, U * 0.34, -U * 0.34, U * 0.08);
        for (let i = -3; i <= 3; i++) {
            plastic(ctx, i * U * 0.18, U * 0.2, U * 0.11, U * 0.1, WHITE);
        }
        ctx.restore();
    }
}

module.exports = { drawZombieToy };
