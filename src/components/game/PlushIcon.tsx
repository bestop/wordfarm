// src/components/game/PlushIcon.tsx - 首页 UI 图标（v115 改版）
//   · 干净优雅扁平风：柔和渐变圆角徽章（squircle）+ 白色简洁图形
//   · 取代 v114 毛绒图标（绒毛/缝线/纽扣眼），与毛绒角色形成「角色可爱、UI 克制」的层级
//   · Canvas 绘制，替代首页 emoji；组件 API 与 v114 一致
'use client'

import { useEffect, useRef } from 'react'
import type { Ctx2D } from '@/game/painters/tokens'

export type PlushIconName =
  | 'trophy' | 'gamepad' | 'book' | 'review' | 'sound' | 'mute'
  | 'sprout' | 'leaf' | 'tree' | 'grad' | 'tophat' | 'box'
  | 'gift' | 'chart' | 'joystick' | 'sun' | 'target' | 'heart'
  | 'clock' | 'zombie' | 'check'

/** 徽章渐变（上浅下深）+ 图形内细节色（镂空/次级元素） */
const BADGE: Record<PlushIconName, { from: string; to: string; detail: string }> = {
  trophy: { from: '#FFC94D', to: '#F59E0B', detail: '#F59E0B' },
  gamepad: { from: '#A78BFA', to: '#7C5CD6', detail: '#7C5CD6' },
  book: { from: '#5FB4E5', to: '#2F7FC1', detail: '#2F7FC1' },
  review: { from: '#FFB26B', to: '#F07F2E', detail: '#F07F2E' },
  sound: { from: '#4FC3C7', to: '#1E9AA8', detail: '#1E9AA8' },
  mute: { from: '#A8B3C7', to: '#71809C', detail: '#71809C' },
  sprout: { from: '#9BD95C', to: '#5DA83C', detail: '#5DA83C' },
  leaf: { from: '#6FCF97', to: '#2F9E63', detail: '#2F9E63' },
  tree: { from: '#4CAF7D', to: '#1F7A4D', detail: '#1F7A4D' },
  grad: { from: '#7C8CF8', to: '#4A5BD7', detail: '#4A5BD7' },
  tophat: { from: '#B388D9', to: '#7E4FA3', detail: '#7E4FA3' },
  box: { from: '#E0A96D', to: '#B97A3C', detail: '#B97A3C' },
  gift: { from: '#F78FB3', to: '#E0527E', detail: '#E0527E' },
  chart: { from: '#64B5F6', to: '#2E7CD6', detail: '#2E7CD6' },
  joystick: { from: '#F28B82', to: '#D64541', detail: '#D64541' },
  sun: { from: '#FFD54F', to: '#FB8C00', detail: '#FB8C00' },
  target: { from: '#FF8A65', to: '#E64A2E', detail: '#E64A2E' },
  heart: { from: '#F48FB1', to: '#D81B60', detail: '#D81B60' },
  clock: { from: '#81D4FA', to: '#0288D1', detail: '#0288D1' },
  zombie: { from: '#AED581', to: '#689F38', detail: '#689F38' },
  check: { from: '#81C784', to: '#2E9E4F', detail: '#2E9E4F' },
}

const WHITE = '#FFFDF7'
const SOFT = 'rgba(255,253,247,0.62)'

function rr(ctx: Ctx2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.arcTo(x + w, y, x + w, y + r, r)
  ctx.lineTo(x + w, y + h - r)
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r)
  ctx.lineTo(x + r, y + h)
  ctx.arcTo(x, y + h, x, y + h - r, r)
  ctx.lineTo(x, y + r)
  ctx.arcTo(x, y, x + r, y, r)
  ctx.closePath()
}

function circle(ctx: Ctx2D, x: number, y: number, r: number, fill: string) {
  ctx.fillStyle = fill
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fill()
}

function line(ctx: Ctx2D, x1: number, y1: number, x2: number, y2: number, w: number, color = WHITE) {
  ctx.save()
  ctx.strokeStyle = color
  ctx.lineWidth = w
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.moveTo(x1, y1)
  ctx.lineTo(x2, y2)
  ctx.stroke()
  ctx.restore()
}

function arcLine(ctx: Ctx2D, x: number, y: number, r: number, a0: number, a1: number, w: number, color = WHITE) {
  ctx.save()
  ctx.strokeStyle = color
  ctx.lineWidth = w
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.arc(x, y, r, a0, a1)
  ctx.stroke()
  ctx.restore()
}

/** 徽章底：柔影 + 渐变 squircle + 顶部内高光 + 细白描边 */
function badge(ctx: Ctx2D, name: PlushIconName) {
  const b = BADGE[name]
  ctx.save()
  // 柔和投影
  ctx.fillStyle = 'rgba(93,64,55,0.20)'
  rr(ctx, -41, -37, 84, 84, 27)
  ctx.fill()
  // 渐变主体
  const g = ctx.createLinearGradient(-42, -42, 42, 42)
  g.addColorStop(0, b.from)
  g.addColorStop(1, b.to)
  ctx.fillStyle = g
  rr(ctx, -42, -42, 84, 84, 27)
  ctx.fill()
  // 顶部内高光（裁剪在徽章内）
  rr(ctx, -42, -42, 84, 84, 27)
  ctx.clip()
  const hl = ctx.createLinearGradient(0, -42, 0, 6)
  hl.addColorStop(0, 'rgba(255,255,255,0.38)')
  hl.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = hl
  ctx.fillRect(-42, -42, 84, 48)
  ctx.restore()
  // 细白描边收边
  ctx.save()
  ctx.strokeStyle = 'rgba(255,255,255,0.65)'
  ctx.lineWidth = 2
  rr(ctx, -41, -41, 82, 82, 26)
  ctx.stroke()
  ctx.restore()
}

/** 在 100×100 坐标系绘制（原点中心，u = size/100） */
export function drawPlushIcon(ctx: Ctx2D, name: PlushIconName) {
  badge(ctx, name)
  const d = BADGE[name].detail
  ctx.save()
  ctx.fillStyle = WHITE
  ctx.strokeStyle = WHITE
  switch (name) {
    case 'trophy': {
      // 双耳环
      arcLine(ctx, -19, -13, 8.5, Math.PI * 0.45, Math.PI * 1.65, 5.5)
      arcLine(ctx, 19, -13, 8.5, -Math.PI * 0.65, Math.PI * 0.55, 5.5)
      // 杯身
      ctx.beginPath()
      ctx.moveTo(-19, -24)
      ctx.lineTo(19, -24)
      ctx.bezierCurveTo(19, -4, 11, 6, 0, 6)
      ctx.bezierCurveTo(-11, 6, -19, -4, -19, -24)
      ctx.closePath()
      ctx.fill()
      // 星形镂空
      ctx.save()
      ctx.fillStyle = d
      ctx.translate(0, -12)
      ctx.beginPath()
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? 7.5 : 3.2
        const a = -Math.PI / 2 + (i * Math.PI) / 5
        const x = Math.cos(a) * r
        const y = Math.sin(a) * r
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.closePath()
      ctx.fill()
      ctx.restore()
      // 柄 + 底座
      ctx.fillRect(-3.5, 6, 7, 9)
      rr(ctx, -14, 15, 28, 7, 3.5)
      ctx.fill()
      break
    }
    case 'gamepad': {
      // 机身
      rr(ctx, -27, -15, 54, 31, 15)
      ctx.fill()
      // 十字键（镂空色）
      ctx.fillStyle = d
      rr(ctx, -20, -6, 15, 6, 3); ctx.fill()
      rr(ctx, -15.5, -10.5, 6, 15, 3); ctx.fill()
      // 按钮
      circle(ctx, 13, -6, 4.2, d)
      circle(ctx, 21, 3, 4.2, d)
      break
    }
    case 'book': {
      // 打开的书：左右页 + 中缝
      ctx.beginPath()
      ctx.moveTo(0, -17)
      ctx.bezierCurveTo(-8, -23, -18, -23, -25, -20)
      ctx.lineTo(-25, 19)
      ctx.bezierCurveTo(-18, 16, -8, 16, 0, 21)
      ctx.bezierCurveTo(8, 16, 18, 16, 25, 19)
      ctx.lineTo(25, -20)
      ctx.bezierCurveTo(18, -23, 8, -23, 0, -17)
      ctx.closePath()
      ctx.fill()
      line(ctx, 0, -16, 0, 20, 3.5, d)
      // 文字行
      for (const y of [-9, -1, 7]) {
        line(ctx, -19, y, -6, y + 1.5, 3.2, 'rgba(47,127,193,0.45)')
        line(ctx, 6, y + 1.5, 19, y, 3.2, 'rgba(47,127,193,0.45)')
      }
      break
    }
    case 'review': {
      // 循环箭头
      arcLine(ctx, 0, 1, 19, Math.PI * 0.72, Math.PI * 2.32, 8)
      // 箭头
      ctx.beginPath()
      ctx.moveTo(24, -20)
      ctx.lineTo(25, -3)
      ctx.lineTo(9, -12)
      ctx.closePath()
      ctx.fill()
      break
    }
    case 'sound':
    case 'mute': {
      // 喇叭
      ctx.beginPath()
      ctx.moveTo(-24, -7)
      ctx.lineTo(-13, -7)
      ctx.lineTo(2, -20)
      ctx.lineTo(2, 20)
      ctx.lineTo(-13, 7)
      ctx.lineTo(-24, 7)
      ctx.closePath()
      ctx.fill()
      if (name === 'sound') {
        arcLine(ctx, 8, 0, 11, -Math.PI * 0.36, Math.PI * 0.36, 5.5)
        arcLine(ctx, 8, 0, 20, -Math.PI * 0.36, Math.PI * 0.36, 5.5, SOFT)
      } else {
        line(ctx, 11, -10, 26, 10, 6)
        line(ctx, 26, -10, 11, 10, 6)
      }
      break
    }
    case 'sprout': {
      // 茎
      ctx.save()
      ctx.strokeStyle = WHITE
      ctx.lineWidth = 6
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(0, 24)
      ctx.quadraticCurveTo(1, 8, 0, -4)
      ctx.stroke()
      ctx.restore()
      // 双叶
      ctx.beginPath()
      ctx.moveTo(0, -4)
      ctx.bezierCurveTo(-4, -20, -14, -25, -24, -24)
      ctx.bezierCurveTo(-23, -12, -14, -4, 0, -4)
      ctx.closePath()
      ctx.fill()
      ctx.beginPath()
      ctx.moveTo(0, -8)
      ctx.bezierCurveTo(3, -24, 13, -30, 24, -29)
      ctx.bezierCurveTo(23, -16, 13, -8, 0, -8)
      ctx.closePath()
      ctx.fill()
      // 土丘
      ctx.beginPath()
      ctx.moveTo(-22, 26)
      ctx.quadraticCurveTo(0, 15, 22, 26)
      ctx.closePath()
      ctx.fill()
      break
    }
    case 'leaf': {
      ctx.save()
      ctx.rotate(-0.5)
      ctx.beginPath()
      ctx.moveTo(-26, 14)
      ctx.bezierCurveTo(-26, -14, -4, -26, 26, -20)
      ctx.bezierCurveTo(26, 10, 4, 22, -26, 14)
      ctx.closePath()
      ctx.fill()
      // 叶脉
      ctx.save()
      ctx.strokeStyle = d
      ctx.lineWidth = 3.6
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(-21, 11)
      ctx.quadraticCurveTo(0, 0, 21, -16)
      ctx.stroke()
      ctx.restore()
      ctx.restore()
      // 叶柄
      line(ctx, -20, 20, -13, 13, 5)
      break
    }
    case 'tree': {
      // 树冠三圆
      circle(ctx, -14, 2, 15, WHITE)
      circle(ctx, 14, 2, 15, WHITE)
      circle(ctx, 0, -14, 17, WHITE)
      // 树干
      ctx.beginPath()
      ctx.moveTo(-4, 8)
      ctx.lineTo(4, 8)
      ctx.lineTo(6, 26)
      ctx.lineTo(-6, 26)
      ctx.closePath()
      ctx.fill()
      // 苹果点（徽章色）
      circle(ctx, -13, -4, 3.6, d)
      circle(ctx, 11, -16, 3.6, d)
      circle(ctx, 15, 6, 3.6, d)
      break
    }
    case 'grad': {
      // 帽板菱形
      ctx.beginPath()
      ctx.moveTo(-30, -8)
      ctx.lineTo(0, -22)
      ctx.lineTo(30, -8)
      ctx.lineTo(0, 6)
      ctx.closePath()
      ctx.fill()
      // 帽身
      ctx.beginPath()
      ctx.moveTo(-16, 0)
      ctx.lineTo(-16, 14)
      ctx.bezierCurveTo(-16, 22, 16, 22, 16, 14)
      ctx.lineTo(16, 0)
      ctx.bezierCurveTo(6, 5, -6, 5, -16, 0)
      ctx.closePath()
      ctx.fill()
      // 流苏
      line(ctx, 30, -8, 30, 12, 4.5)
      circle(ctx, 30, 17, 5, WHITE)
      break
    }
    case 'tophat': {
      // 帽檐
      ctx.beginPath()
      ctx.ellipse(0, 18, 29, 7.5, 0, 0, Math.PI * 2)
      ctx.fill()
      // 帽身
      ctx.beginPath()
      ctx.moveTo(-18, 18)
      ctx.lineTo(-15, -24)
      ctx.quadraticCurveTo(0, -29, 15, -24)
      ctx.lineTo(18, 18)
      ctx.quadraticCurveTo(0, 23, -18, 18)
      ctx.closePath()
      ctx.fill()
      // 帽带（徽章色）
      ctx.fillStyle = d
      ctx.fillRect(-17.2, 6, 34.4, 8)
      break
    }
    case 'box': {
      // 箱体（等距）
      ctx.beginPath()
      ctx.moveTo(0, -24)
      ctx.lineTo(25, -12)
      ctx.lineTo(25, 15)
      ctx.lineTo(0, 27)
      ctx.lineTo(-25, 15)
      ctx.lineTo(-25, -12)
      ctx.closePath()
      ctx.fill()
      // 棱线
      line(ctx, -25, -12, 0, 0, 3.6, d)
      line(ctx, 25, -12, 0, 0, 3.6, d)
      line(ctx, 0, 0, 0, 27, 3.6, d)
      // 胶带
      line(ctx, 0, -24, 0, 0, 6, SOFT)
      break
    }
    case 'gift': {
      // 盒身
      rr(ctx, -21, -4, 42, 30, 5)
      ctx.fill()
      // 盒盖
      rr(ctx, -25, -16, 50, 13, 5)
      ctx.fill()
      // 缎带（徽章色）
      ctx.fillStyle = d
      ctx.fillRect(-4, -16, 8, 42)
      // 蝴蝶结
      ctx.strokeStyle = WHITE
      ctx.lineWidth = 5.5
      ctx.beginPath()
      ctx.ellipse(-11, -24, 10, 6.5, -0.5, 0, Math.PI * 2)
      ctx.stroke()
      ctx.beginPath()
      ctx.ellipse(11, -24, 10, 6.5, 0.5, 0, Math.PI * 2)
      ctx.stroke()
      break
    }
    case 'chart': {
      // 坐标轴
      line(ctx, -24, -24, -24, 24, 6)
      line(ctx, -24, 24, 26, 24, 6)
      // 柱条
      rr(ctx, -15, 6, 10, 18, 4); ctx.fill()
      rr(ctx, -1, -6, 10, 30, 4); ctx.fill()
      rr(ctx, 13, -18, 10, 42, 4); ctx.fill()
      break
    }
    case 'joystick': {
      // 底座
      ctx.beginPath()
      ctx.moveTo(-26, 24)
      ctx.lineTo(26, 24)
      ctx.lineTo(20, 10)
      ctx.lineTo(-20, 10)
      ctx.closePath()
      ctx.fill()
      // 摇杆
      line(ctx, 0, 12, 7, -14, 8)
      circle(ctx, 8, -20, 11, WHITE)
      circle(ctx, 4.5, -24, 3.6, SOFT)
      // 底座按钮点
      circle(ctx, -13, 18, 3.4, d)
      circle(ctx, 13, 18, 3.4, d)
      break
    }
    case 'sun': {
      // 光芒
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2
        line(
          ctx,
          Math.cos(a) * 20, Math.sin(a) * 20,
          Math.cos(a) * 28, Math.sin(a) * 28,
          6,
        )
      }
      circle(ctx, 0, 0, 15, WHITE)
      circle(ctx, -4.5, -4.5, 4.5, SOFT)
      break
    }
    case 'target': {
      circle(ctx, 0, 2, 26, WHITE)
      circle(ctx, 0, 2, 18, d)
      circle(ctx, 0, 2, 11, WHITE)
      circle(ctx, 0, 2, 5, d)
      // 箭
      line(ctx, 26, -26, 4, -2, 5.5)
      ctx.beginPath()
      ctx.moveTo(28, -28)
      ctx.lineTo(15, -27)
      ctx.lineTo(27, -15)
      ctx.closePath()
      ctx.fill()
      break
    }
    case 'heart': {
      ctx.beginPath()
      ctx.moveTo(0, 25)
      ctx.bezierCurveTo(-32, 4, -27, -22, -13, -23)
      ctx.bezierCurveTo(-5, -24, 0, -18, 0, -12)
      ctx.bezierCurveTo(0, -18, 5, -24, 13, -23)
      ctx.bezierCurveTo(27, -22, 32, 4, 0, 25)
      ctx.closePath()
      ctx.fill()
      // 高光
      ctx.save()
      ctx.translate(-12, -12)
      ctx.rotate(-0.6)
      ctx.fillStyle = SOFT
      ctx.beginPath()
      ctx.ellipse(0, 0, 7, 4, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
      break
    }
    case 'clock': {
      circle(ctx, 0, 0, 27, WHITE)
      circle(ctx, 0, 0, 21.5, d)
      // 刻度
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2
        circle(ctx, Math.cos(a) * 16.5, Math.sin(a) * 16.5, 2.2, SOFT)
      }
      // 指针
      line(ctx, 0, 0, 0, -13, 6)
      line(ctx, 0, 0, 10, 5, 6)
      circle(ctx, 0, 0, 3.6, WHITE)
      break
    }
    case 'zombie': {
      // 头（圆角方）+ 小桶帽
      rr(ctx, -19, -8, 38, 36, 13)
      ctx.fill()
      ctx.beginPath()
      ctx.moveTo(-21, -12)
      ctx.lineTo(-16, -27)
      ctx.quadraticCurveTo(0, -31, 16, -27)
      ctx.lineTo(21, -12)
      ctx.quadraticCurveTo(0, -7, -21, -12)
      ctx.closePath()
      ctx.fill()
      // 眼睛（徽章色圆点，一大一小呆萌）
      circle(ctx, -8, 6, 3.8, d)
      circle(ctx, 9, 6, 3.8, d)
      // 嘴 + 小牙
      arcLine(ctx, 0, 12, 9, Math.PI * 0.2, Math.PI * 0.8, 4, d)
      ctx.fillStyle = WHITE
      ctx.beginPath()
      ctx.moveTo(-5, 19.5)
      ctx.lineTo(0, 20.5)
      ctx.lineTo(-2.5, 25)
      ctx.closePath()
      ctx.fill()
      break
    }
    case 'check': {
      // 白圆 + 对勾
      circle(ctx, 0, 0, 26, WHITE)
      ctx.save()
      ctx.strokeStyle = d
      ctx.lineWidth = 8.5
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.beginPath()
      ctx.moveTo(-13, 0)
      ctx.lineTo(-4, 10)
      ctx.lineTo(14, -11)
      ctx.stroke()
      ctx.restore()
      break
    }
  }
  ctx.restore()
}

interface Props {
  name: PlushIconName
  /** CSS 像素边长 */
  size?: number
  className?: string
}

export default function PlushIcon({ name, size = 24, className }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const cv = ref.current
    if (!cv) return
    const dpr = Math.min(3, (typeof window !== 'undefined' && window.devicePixelRatio) || 1)
    cv.width = Math.round(size * dpr)
    cv.height = Math.round(size * dpr)
    const ctx = cv.getContext('2d') as Ctx2D | null
    if (!ctx) return
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, size, size)
    ctx.translate(size / 2, size / 2)
    ctx.scale(size / 100, size / 100)
    try {
      drawPlushIcon(ctx, name)
    } catch {
      /* 图标绘制失败静默 */
    }
  }, [name, size])

  return (
    <canvas
      ref={ref}
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className={className}
      aria-hidden
    />
  )
}
