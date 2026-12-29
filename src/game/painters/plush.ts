// src/game/painters/plush.ts - 3D 毛绒风绘制原语（v110 全角色毛绒化）
//   · 绒毛边缘（沿轮廓的短绒毛描边）+ 布面颗粒 + 径向体积光
//   · 缝线（虚线刺绣）/ 纽扣眼 / 毛毡腮红 / 刺绣嘴型 / 补丁贴片
//   · 确定性种子随机：同一角色每次渲染纹理一致，适合离屏精灵缓存
import type { Ctx2D } from './tokens'

export interface PlushPalette {
  light: string
  mid: string
  dark: string
  stitch: string
}

let seed = 1
export function plushSeed(s: number) {
  seed = (s % 2147483646) + 1
}
function rand() {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}

/** 沿椭圆轮廓的绒毛边缘 */
export function furEdge(
  ctx: Ctx2D, cx: number, cy: number, rx: number, ry: number,
  color: string, len: number, count = 80,
) {
  // v111 柔和化：绒毛更短更淡更粗，贴着轮廓像短绒面而非炸毛
  const softLen = len * 0.52
  ctx.save()
  ctx.strokeStyle = color
  ctx.lineCap = 'round'
  ctx.lineWidth = Math.max(1.8, rx * 0.075)
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + rand() * 0.06
    const x = cx + Math.cos(a) * rx
    const y = cy + Math.sin(a) * ry
    const l = softLen * (0.5 + rand() * 0.7)
    ctx.globalAlpha = 0.16 + rand() * 0.26
    ctx.beginPath()
    ctx.moveTo(x - Math.cos(a) * 5, y - Math.sin(a) * 5)
    ctx.lineTo(
      x + Math.cos(a) * l + (rand() - 0.5) * softLen * 0.35,
      y + Math.sin(a) * l + (rand() - 0.5) * softLen * 0.35,
    )
    ctx.stroke()
  }
  ctx.restore()
}

/** 毛绒球体：绒边 + 体积渐变 + 布面颗粒 + 左上绒面高光 */
export function plushBall(
  ctx: Ctx2D, cx: number, cy: number, rx: number, ry: number,
  pal: PlushPalette, opts: { fur?: number; shadow?: boolean } = {},
) {
  if (opts.shadow) {
    ctx.save()
    ctx.fillStyle = 'rgba(60,100,50,0.26)'
    ctx.beginPath()
    ctx.ellipse(cx, cy + ry * 1.1, rx * 0.94, ry * 0.2, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }
  furEdge(ctx, cx, cy, rx, ry, pal.mid, opts.fur ?? rx * 0.13)
  const g = ctx.createRadialGradient(cx - rx * 0.42, cy - ry * 0.48, rx * 0.08, cx, cy, rx * 1.38)
  g.addColorStop(0, pal.light)
  g.addColorStop(0.55, pal.mid)
  g.addColorStop(1, pal.dark)
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2)
  ctx.fill()

  ctx.save()
  ctx.beginPath()
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2)
  ctx.clip()
  // 布面颗粒
  const grains = Math.round(rx * 2.6)
  ctx.lineWidth = Math.max(1, rx * 0.028)
  ctx.lineCap = 'round'
  for (let i = 0; i < grains; i++) {
    const a = rand() * Math.PI * 2
    const d = Math.sqrt(rand())
    const x = cx + Math.cos(a) * rx * d
    const y = cy + Math.sin(a) * ry * d
    ctx.strokeStyle = rand() > 0.5 ? 'rgba(255,255,255,0.13)' : 'rgba(0,0,0,0.05)'
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + (rand() - 0.5) * rx * 0.12, y - rx * (0.03 + rand() * 0.06))
    ctx.stroke()
  }
  // 左上绒面高光
  const hl = ctx.createRadialGradient(cx - rx * 0.45, cy - ry * 0.55, 2, cx - rx * 0.45, cy - ry * 0.55, rx * 0.9)
  hl.addColorStop(0, 'rgba(255,255,255,0.48)')
  hl.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = hl
  ctx.fillRect(cx - rx, cy - ry, rx * 2, ry * 2)
  // 右下环境暗部
  const sh = ctx.createRadialGradient(cx + rx * 0.75, cy + ry * 0.8, 2, cx + rx * 0.75, cy + ry * 0.8, rx * 1.05)
  sh.addColorStop(0, 'rgba(60,50,30,0.20)')
  sh.addColorStop(1, 'rgba(60,50,30,0)')
  ctx.fillStyle = sh
  ctx.fillRect(cx - rx, cy - ry, rx * 2, ry * 2)
  ctx.restore()
}

/** 缝线椭圆（虚线刺绣） */
export function stitchEllipse(
  ctx: Ctx2D, cx: number, cy: number, rx: number, ry: number,
  color: string, lineW: number,
) {
  ctx.save()
  ctx.strokeStyle = color
  ctx.lineWidth = lineW
  ctx.setLineDash([lineW * 2.4, lineW * 2.1])
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2)
  ctx.stroke()
  ctx.restore()
}

/** 缝线弧（刺绣嘴/眉） */
export function stitchArc(
  ctx: Ctx2D, cx: number, cy: number, r: number,
  start: number, end: number, color: string, lineW: number,
) {
  ctx.save()
  ctx.strokeStyle = color
  ctx.lineWidth = lineW
  ctx.setLineDash([lineW * 2.2, lineW * 1.9])
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.arc(cx, cy, r, start, end)
  ctx.stroke()
  ctx.restore()
}

/** 缝线直线 */
export function stitchLine(
  ctx: Ctx2D, x0: number, y0: number, x1: number, y1: number,
  color: string, lineW: number,
) {
  ctx.save()
  ctx.strokeStyle = color
  ctx.lineWidth = lineW
  ctx.setLineDash([lineW * 2.4, lineW * 2.1])
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(x0, y0)
  ctx.lineTo(x1, y1)
  ctx.stroke()
  ctx.restore()
}

/** 纽扣眼（ glossy 黑纽扣 + 双高光） */
export function buttonEye(ctx: Ctx2D, x: number, y: number, r: number) {
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r)
  g.addColorStop(0, '#5A4A42')
  g.addColorStop(0.5, '#2E2420')
  g.addColorStop(1, '#171110')
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = 'rgba(255,255,255,0.95)'
  ctx.beginPath()
  ctx.arc(x - r * 0.34, y - r * 0.4, r * 0.3, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.arc(x + r * 0.3, y + r * 0.36, r * 0.14, 0, Math.PI * 2)
  ctx.fill()
}

/** 毛毡腮红 */
export function feltBlush(ctx: Ctx2D, x: number, y: number, r: number, color = '255,150,170') {
  const g = ctx.createRadialGradient(x, y, 1, x, y, r)
  g.addColorStop(0, `rgba(${color},0.82)`)
  g.addColorStop(1, `rgba(${color},0)`)
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.ellipse(x, y, r, r * 0.62, 0, 0, Math.PI * 2)
  ctx.fill()
}

/** 补丁贴片（圆角方布 + 四边缝线） */
export function feltPatch(
  ctx: Ctx2D, cx: number, cy: number, w: number, h: number,
  fill: string, stitch: string, rot = 0,
) {
  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate(rot)
  ctx.fillStyle = fill
  ctx.beginPath()
  const r = Math.min(w, h) * 0.22
  ctx.moveTo(-w / 2 + r, -h / 2)
  ctx.arcTo(w / 2, -h / 2, w / 2, h / 2, r)
  ctx.arcTo(w / 2, h / 2, -w / 2, h / 2, r)
  ctx.arcTo(-w / 2, h / 2, -w / 2, -h / 2, r)
  ctx.arcTo(-w / 2, -h / 2, w / 2, -h / 2, r)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = stitch
  ctx.lineWidth = Math.max(1.2, w * 0.05)
  ctx.setLineDash([w * 0.14, w * 0.12])
  ctx.lineCap = 'round'
  ctx.stroke()
  ctx.restore()
}

/** 毛毡三角（牙齿/冰晶/火焰瓣等，带柔边） */
export function feltTriangle(
  ctx: Ctx2D, x0: number, y0: number, x1: number, y1: number, x2: number, y2: number,
  pal: PlushPalette,
) {
  const cx = (x0 + x1 + x2) / 3
  const cy = (y0 + y1 + y2) / 3
  const g = ctx.createRadialGradient(cx, cy - 4, 2, cx, cy, Math.max(Math.abs(x1 - x0), Math.abs(y2 - y0)))
  g.addColorStop(0, pal.light)
  g.addColorStop(0.6, pal.mid)
  g.addColorStop(1, pal.dark)
  ctx.save()
  ctx.lineJoin = 'round'
  ctx.strokeStyle = pal.dark
  ctx.lineWidth = 3
  ctx.globalAlpha = 0.3
  ctx.beginPath()
  ctx.moveTo(x0, y0)
  ctx.lineTo(x1, y1)
  ctx.lineTo(x2, y2)
  ctx.closePath()
  ctx.stroke()
  ctx.globalAlpha = 1
  ctx.fillStyle = g
  ctx.fill()
  ctx.restore()
}
