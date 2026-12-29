// utils/avatarPainter.js - 角色真实形象头像生成（v114 毛绒风）
// 目标：商店栏头像与游戏内 Canvas 毛绒角色 1:1 同源 ——
//   直接复用 plantPainter.drawPlantArt（与网页版 PlantAvatar 同一套毛绒绘制），
//   离屏渲染后输出 dataURL 供 <image> 使用。
// 设计规格（与网页版 PlantAvatar 一致）：
//   · 96×96 逻辑像素（@2x 超采样输出 192×192 PNG）
//   · 圆形头像盘 = 本命柔色底 + 左上柔光 + 白描边环
//   · 角色按标准待机姿态绘制（满血无血条 / 无引信火花）
// 兜底：任一环节失败返回 ''，商店栏回退旧 CSS 头像（game.wxml wx:else）
const { PLANT_TYPES } = require('./constants.js');
const { drawPlantArt } = require('./plantPainter.js');

// 头像盘底色（与网页版 PlantAvatar AVATAR_BG 同源，本命色系柔化）
const AVATAR_BG = {
  sunflower: '#FFF3C4',
  shooter: '#E7F6D2',
  wall: '#F3E4D3',
  freezer: '#DFF6F4',
  cherry: '#FDE2DE',
  chomper: '#F0DFF7',
  fire: '#FFE4D1'
};

const SIZE = 96;      // 头像逻辑边长
const CHAR_R = 24;    // 角色基准半径（与网页版 size*0.25 一致）

function makeCanvas(w, h) {
  if (typeof wx !== 'undefined' && wx.createOffscreenCanvas) {
    try {
      return wx.createOffscreenCanvas({ type: '2d', width: w, height: h });
    } catch (e) { /* fallback */ }
  }
  if (typeof OffscreenCanvas !== 'undefined') {
    try {
      return new OffscreenCanvas(w, h);
    } catch (e) { /* fallback */ }
  }
  return null;
}

/**
 * 生成单个植物头像 dataURL
 * @param {string} type - PLANT_TYPES 键
 * @returns {string} dataURL（失败返回 ''）
 */
function buildPlantAvatar(type) {
  try {
    const def = PLANT_TYPES[type];
    if (!def) return '';
    const SS = 2;
    const canvas = makeCanvas(SIZE * SS, SIZE * SS);
    if (!canvas || !canvas.getContext || typeof canvas.toDataURL !== 'function') return '';
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';
    ctx.scale(SS, SS);

    const r = SIZE / 2;

    // ===== 1) 头像盘：本命柔色圆底 + 左上柔光（clip 保证角色收容在盘内）=====
    ctx.save();
    ctx.beginPath();
    ctx.arc(r, r, r - 1, 0, Math.PI * 2);
    ctx.fillStyle = AVATAR_BG[type] || '#E8F5E9';
    ctx.fill();
    const shine = ctx.createRadialGradient(r * 0.7, r * 0.6, r * 0.1, r, r, r);
    shine.addColorStop(0, 'rgba(255,255,255,0.55)');
    shine.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = shine;
    ctx.fill();
    ctx.clip();

    // ===== 2) 毛绒角色：drawPlantArt 原点 = 植物中心（满血无血条）=====
    ctx.save();
    ctx.translate(r, r + 1);
    try {
      drawPlantArt(ctx, {
        type: type,
        health: def.health,
        maxHealth: def.health,
        fuseTimer: 0,
        chomperState: 'idle'
      }, CHAR_R);
    } catch (e) {
      console.warn('[avatarPainter] 植物头像绘制失败:', type, e);
    }
    ctx.restore();
    ctx.restore();             // 收起 clip

    // ===== 3) 白描边环（clip 外补画，盘缘干净利落）=====
    ctx.beginPath();
    ctx.arc(r, r, r - 1, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = 2;
    ctx.stroke();

    return canvas.toDataURL('image/png', 1.0);
  } catch (e) {
    console.warn('[avatarPainter] 头像生成失败:', type, e);
    return '';
  }
}

/**
 * 批量生成植物头像（商店栏一次全部缓存）
 * @param {string[]} order - PLANT_ORDER
 * @returns {Object} { [type]: dataURL | '' }
 */
function buildPlantAvatars(order) {
  const out = {};
  (order || []).forEach(t => { out[t] = buildPlantAvatar(t); });
  return out;
}

module.exports = { buildPlantAvatar, buildPlantAvatars, AVATAR_BG };
