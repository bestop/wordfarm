// utils/plushIcons.js - UI 图标（v116 扁平优雅风，与网页版同步）
//   · 渐变圆角徽章（squircle）+ 白色简洁图形，柔和粉彩渐变底、轻高光柔影
//   · 去掉 v114 毛绒风的绒毛/缝线/纽扣眼/脸；文件名与导出 API 保持不变
//   · drawPlushIcon(ctx, name)：100×100 坐标系（原点中心）
//   · buildIconDataURL(name, size)：离屏渲染输出 dataURL 供 <image> 使用（失败返回 ''）

// 每图标一组粉彩渐变 [浅, 深]；深色同时用作图形镂空细节色
const BADGE = {
  trophy: ['#FFD873', '#F5A623'], gamepad: ['#B79CED', '#7E5FB0'],
  book: ['#7FC4EC', '#3E84B0'], review: ['#6FD3B8', '#2BA47E'],
  sound: ['#8AD0F5', '#3E9BD8'], mute: ['#B9BEC9', '#7C8494'],
  sprout: ['#A8E86A', '#57AA4A'], leaf: ['#8FE0A0', '#3FA65A'],
  tree: ['#6FD08C', '#2E8B57'], grad: ['#8FA8E8', '#4A5FA5'],
  tophat: ['#9B8BD4', '#5B4A8A'], box: ['#E8B98A', '#B07B45'],
  gift: ['#FFA8C5', '#E85D8A'], chart: ['#7FC4EC', '#3572B8'],
  joystick: ['#F2A0B5', '#D4566F'], sun: ['#FFD95E', '#F59E0B'],
  target: ['#FF9E8A', '#E0524A'], heart: ['#FFA8C5', '#E5487C'],
  clock: ['#A8C8EC', '#5B84C4'], zombie: ['#A8D89A', '#5E9455'],
  check: ['#8FE08A', '#3FA64A'], bolt: ['#FFD95E', '#F59E0B'],
  flame: ['#FFB25C', '#F06423'], shield: ['#7FC4EC', '#3572B8'],
  person: ['#F2B8A0', '#D47A55'],
};

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawPlushIcon(ctx, name) {
  const c = BADGE[name];
  if (!c) return;
  const cut = c[1]; // 镂空细节色
  ctx.save();
  // 柔影
  ctx.fillStyle = 'rgba(120,90,60,0.16)';
  rr(ctx, -40, -36, 80, 80, 26); ctx.fill();
  // 徽章底：粉彩渐变 squircle + 细白描边
  const g = ctx.createLinearGradient(0, -42, 0, 42);
  g.addColorStop(0, c[0]); g.addColorStop(1, c[1]);
  ctx.fillStyle = g;
  rr(ctx, -42, -42, 84, 84, 27); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2.5;
  rr(ctx, -42, -42, 84, 84, 27); ctx.stroke();
  // 顶部轻高光
  ctx.fillStyle = 'rgba(255,255,255,0.20)';
  ctx.beginPath();
  ctx.ellipse(0, -27, 30, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // 白色简洁图形
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 6.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const line = (pts) => {
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.stroke();
  };
  const dot = (x, y, r, col) => {
    ctx.fillStyle = col || '#FFFFFF';
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FFFFFF';
  };

  switch (name) {
    case 'trophy':
      ctx.beginPath();
      ctx.arc(-19, -12, 8, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();
      ctx.beginPath();
      ctx.arc(19, -12, 8, Math.PI * 1.5, Math.PI * 0.5); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-17, -22); ctx.lineTo(17, -22); ctx.lineTo(15, -2);
      ctx.quadraticCurveTo(14, 9, 0, 10);
      ctx.quadraticCurveTo(-14, 9, -15, -2); ctx.closePath(); ctx.fill();
      ctx.fillRect(-3.5, 10, 7, 8);
      rr(ctx, -14, 18, 28, 7, 3.5); ctx.fill();
      break;
    case 'gamepad':
      rr(ctx, -26, -14, 52, 30, 15); ctx.fill();
      ctx.fillStyle = cut;
      ctx.fillRect(-19, -3, 14, 5); ctx.fillRect(-14.5, -7.5, 5, 14);
      dot(11, -5, 3.6, cut); dot(19, 3, 3.6, cut);
      break;
    case 'book':
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.quadraticCurveTo(-12, -23, -24, -19); ctx.lineTo(-24, 17);
      ctx.quadraticCurveTo(-12, 13, 0, 19);
      ctx.quadraticCurveTo(12, 13, 24, 17); ctx.lineTo(24, -19);
      ctx.quadraticCurveTo(12, -23, 0, -16); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = cut; ctx.lineWidth = 3.5;
      line([[0, -16], [0, 19]]);
      ctx.lineWidth = 3;
      line([[-18, -8], [-7, -10]]); line([[-18, 1], [-7, -1]]);
      line([[7, -10], [18, -8]]); line([[7, -1], [18, 1]]);
      break;
    case 'review':
      ctx.lineWidth = 7;
      ctx.beginPath(); ctx.arc(0, 1, 19, Math.PI * 0.35, Math.PI * 1.85); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(20, -19); ctx.lineTo(9, -17); ctx.lineTo(17, -7); ctx.closePath(); ctx.fill();
      break;
    case 'sound':
    case 'mute':
      ctx.beginPath();
      ctx.moveTo(-22, -6); ctx.lineTo(-12, -6); ctx.lineTo(2, -18);
      ctx.lineTo(2, 18); ctx.lineTo(-12, 6); ctx.lineTo(-22, 6); ctx.closePath(); ctx.fill();
      if (name === 'sound') {
        ctx.lineWidth = 5.5;
        ctx.beginPath(); ctx.arc(6, 0, 11, -Math.PI * 0.35, Math.PI * 0.35); ctx.stroke();
        ctx.beginPath(); ctx.arc(6, 0, 19, -Math.PI * 0.35, Math.PI * 0.35); ctx.stroke();
      } else {
        line([[10, -10], [24, 10]]); line([[24, -10], [10, 10]]);
      }
      break;
    case 'sprout':
      ctx.lineWidth = 6;
      line([[0, 24], [0, 2]]);
      ctx.beginPath();
      ctx.moveTo(0, 4); ctx.quadraticCurveTo(-20, 2, -22, -16);
      ctx.quadraticCurveTo(-6, -16, 0, 4); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, -2); ctx.quadraticCurveTo(4, -20, 22, -22);
      ctx.quadraticCurveTo(22, -4, 0, -2); ctx.fill();
      break;
    case 'leaf':
      ctx.beginPath();
      ctx.moveTo(-18, 20); ctx.quadraticCurveTo(-20, -14, 20, -20);
      ctx.quadraticCurveTo(20, 16, -18, 20); ctx.fill();
      ctx.strokeStyle = cut; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-15, 17);
      ctx.quadraticCurveTo(0, 2, 16, -15); ctx.stroke();
      break;
    case 'tree':
      ctx.beginPath();
      ctx.moveTo(0, -26); ctx.lineTo(17, -4); ctx.lineTo(9, -4);
      ctx.lineTo(20, 12); ctx.lineTo(-20, 12); ctx.lineTo(-9, -4);
      ctx.lineTo(-17, -4); ctx.closePath(); ctx.fill();
      ctx.fillRect(-3.5, 12, 7, 12);
      break;
    case 'grad':
      ctx.beginPath();
      ctx.moveTo(0, -18); ctx.lineTo(28, -6); ctx.lineTo(0, 6);
      ctx.lineTo(-28, -6); ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-15, 0); ctx.lineTo(-15, 13);
      ctx.quadraticCurveTo(0, 21, 15, 13); ctx.lineTo(15, 0);
      ctx.quadraticCurveTo(0, 8, -15, 0); ctx.fill();
      ctx.lineWidth = 4.5; line([[28, -6], [28, 10]]);
      dot(28, 14, 4);
      break;
    case 'tophat':
      rr(ctx, -26, 12, 52, 8, 4); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-16, 12); ctx.lineTo(-14, -22);
      ctx.quadraticCurveTo(0, -27, 14, -22); ctx.lineTo(16, 12); ctx.closePath(); ctx.fill();
      ctx.fillStyle = cut; ctx.fillRect(-15.4, 2, 30.8, 7);
      break;
    case 'box':
      ctx.beginPath();
      ctx.moveTo(0, -24); ctx.lineTo(22, -12); ctx.lineTo(22, 14);
      ctx.lineTo(0, 25); ctx.lineTo(-22, 14); ctx.lineTo(-22, -12); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = cut; ctx.lineWidth = 4;
      line([[-22, -12], [0, 0], [22, -12]]);
      line([[0, 0], [0, 25]]);
      break;
    case 'gift':
      rr(ctx, -19, -4, 38, 28, 5); ctx.fill();
      rr(ctx, -23, -14, 46, 11, 5); ctx.fill();
      ctx.fillStyle = cut; ctx.fillRect(-3.5, -14, 7, 38);
      ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 5.5;
      ctx.beginPath(); ctx.ellipse(-9, -21, 8, 6, -0.5, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(9, -21, 8, 6, 0.5, 0, Math.PI * 2); ctx.stroke();
      break;
    case 'chart':
      rr(ctx, -22, 2, 11, 20, 4); ctx.fill();
      rr(ctx, -5.5, -10, 11, 32, 4); ctx.fill();
      rr(ctx, 11, -21, 11, 43, 4); ctx.fill();
      break;
    case 'joystick':
      ctx.lineWidth = 7; line([[0, 8], [0, -12]]);
      dot(0, -17, 9.5);
      ctx.beginPath();
      ctx.moveTo(-22, 22); ctx.quadraticCurveTo(-22, 6, 0, 6);
      ctx.quadraticCurveTo(22, 6, 22, 22); ctx.closePath(); ctx.fill();
      dot(-11, 16, 3, cut); dot(11, 16, 3, cut);
      break;
    case 'sun':
      dot(0, 0, 14);
      ctx.lineWidth = 6;
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        line([[Math.cos(a) * 20, Math.sin(a) * 20],
              [Math.cos(a) * 27, Math.sin(a) * 27]]);
      }
      break;
    case 'target':
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.stroke();
      dot(0, 0, 4.5);
      break;
    case 'heart':
      ctx.beginPath();
      ctx.moveTo(0, 22);
      ctx.bezierCurveTo(-30, 2, -24, -22, -11, -22);
      ctx.bezierCurveTo(-4, -22, 0, -16, 0, -12);
      ctx.bezierCurveTo(0, -16, 4, -22, 11, -22);
      ctx.bezierCurveTo(24, -22, 30, 2, 0, 22);
      ctx.fill();
      break;
    case 'clock':
      ctx.lineWidth = 6.5;
      ctx.beginPath(); ctx.arc(0, 0, 23, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 6;
      line([[0, 0], [0, -14]]); line([[0, 0], [11, 5]]);
      break;
    case 'zombie':
      rr(ctx, -19, -22, 38, 42, 14); ctx.fill();
      dot(-8, -6, 4.2, cut); dot(8, -6, 4.2, cut);
      ctx.strokeStyle = cut; ctx.lineWidth = 4;
      line([[-8, 10], [8, 10]]);
      ctx.lineWidth = 3;
      line([[-4, 6], [-4, 14]]); line([[4, 6], [4, 14]]);
      break;
    case 'check':
      ctx.lineWidth = 10;
      line([[-19, 1], [-6, 15], [20, -16]]);
      break;
    case 'bolt':
      ctx.beginPath();
      ctx.moveTo(6, -27); ctx.lineTo(-15, 4); ctx.lineTo(-2, 4);
      ctx.lineTo(-7, 27); ctx.lineTo(16, -5); ctx.lineTo(2, -5); ctx.closePath(); ctx.fill();
      break;
    case 'flame':
      ctx.beginPath();
      ctx.moveTo(0, -27);
      ctx.bezierCurveTo(14, -10, 21, 0, 21, 9);
      ctx.bezierCurveTo(21, 21, 12, 27, 0, 27);
      ctx.bezierCurveTo(-12, 27, -21, 21, -21, 9);
      ctx.bezierCurveTo(-21, -2, -12, -8, -7, -16);
      ctx.bezierCurveTo(-4, -10, -1, -8, 2, -8);
      ctx.bezierCurveTo(1, -16, -1, -22, 0, -27);
      ctx.fill();
      break;
    case 'shield':
      ctx.beginPath();
      ctx.moveTo(0, -25); ctx.lineTo(20, -17); ctx.lineTo(20, 2);
      ctx.quadraticCurveTo(20, 18, 0, 26);
      ctx.quadraticCurveTo(-20, 18, -20, 2); ctx.lineTo(-20, -17);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = cut; ctx.lineWidth = 6.5;
      line([[-10, 0], [-3, 8], [11, -9]]);
      break;
    case 'person':
      dot(0, -12, 11);
      ctx.beginPath();
      ctx.moveTo(-20, 24); ctx.quadraticCurveTo(-20, 4, 0, 4);
      ctx.quadraticCurveTo(20, 4, 20, 24); ctx.closePath(); ctx.fill();
      break;
    default:
      break;
  }
  ctx.restore();
}

/**
 * 离屏渲染单个图标为 dataURL
 * @param {string} name - 图标名
 * @param {number} [size] - 逻辑边长（默认 96，@2x 超采样）
 * @returns {string} dataURL（失败返回 ''，调用方回退 emoji）
 */
function buildIconDataURL(name, size) {
  try {
    if (typeof wx === 'undefined' || !wx.createOffscreenCanvas) return '';
    const S = size || 96;
    const SS = 2;
    const canvas = wx.createOffscreenCanvas({ type: '2d', width: S * SS, height: S * SS });
    if (!canvas || typeof canvas.toDataURL !== 'function') return '';
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';
    ctx.scale(SS, SS);
    ctx.translate(S / 2, S / 2);
    ctx.scale(S / 100, S / 100);
    drawPlushIcon(ctx, name);
    return canvas.toDataURL('image/png', 1.0);
  } catch (e) {
    return '';
  }
}

/** 批量生成图标 dataURL { [name]: dataURL } */
function buildIconDataURLs(names, size) {
  const out = {};
  (names || []).forEach(n => { out[n] = buildIconDataURL(n, size); });
  return out;
}

module.exports = { drawPlushIcon, buildIconDataURL, buildIconDataURLs };
