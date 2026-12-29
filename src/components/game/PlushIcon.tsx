// src/components/game/PlushIcon.tsx - 3D 毛绒风 UI 图标（v114 首页毛绒化）
//   · 与游戏角色同一套 plush 原语：绒毛边缘 + 布面颗粒 + 缝线 + 纽扣眼
//   · Canvas 绘制，确定性种子，替代首页 emoji 图标
'use client'

import { useEffect, useRef } from 'react'
import {
  plushSeed, plushBall, stitchEllipse, stitchArc, stitchLine,
  buttonEye, feltBlush, feltPatch, feltTriangle, type PlushPalette,
} from '@/game/painters/plush'
import type { Ctx2D } from '@/game/painters/tokens'

export type PlushIconName =
  | 'trophy' | 'gamepad' | 'book' | 'review' | 'sound' | 'mute'
  | 'sprout' | 'leaf' | 'tree' | 'grad' | 'tophat' | 'box'
  | 'gift' | 'chart' | 'joystick' | 'sun' | 'target' | 'heart'
  | 'clock' | 'zombie' | 'check'

const P = {
  gold: { light: '#FFE9A3', mid: '#FFCB47', dark: '#C08A0D', stitch: 'rgba(180,135,40,0.65)' },
  green: { light: '#C9EF9E', mid: '#7CC45F', dark: '#4E9438', stitch: 'rgba(70,130,50,0.6)' },
  deepGreen: { light: '#A8DE8A', mid: '#57AA4A', dark: '#35742C', stitch: 'rgba(55,115,45,0.6)' },
  pink: { light: '#FFC9D6', mid: '#F28BA8', dark: '#D4566F', stitch: 'rgba(190,90,120,0.6)' },
  blue: { light: '#B8E2F5', mid: '#6FB6DC', dark: '#3E84B0', stitch: 'rgba(70,140,185,0.6)' },
  purple: { light: '#DCC2F2', mid: '#A98BD4', dark: '#7E5FB0', stitch: 'rgba(115,85,165,0.6)' },
  cream: { light: '#FFF9EC', mid: '#F3E4C0', dark: '#D8BE8E', stitch: 'rgba(190,160,110,0.65)' },
  brown: { light: '#EBC79E', mid: '#C08A54', dark: '#96683A', stitch: 'rgba(120,80,45,0.6)' },
  red: { light: '#FFB3A3', mid: '#F0524A', dark: '#B92E2E', stitch: 'rgba(150,45,45,0.6)' },
  dark: { light: '#6E6E82', mid: '#43434F', dark: '#26262F', stitch: 'rgba(140,140,165,0.6)' },
  skin: { light: '#DFF2BC', mid: '#B5D68F', dark: '#84A862', stitch: 'rgba(95,130,70,0.55)' },
  orange: { light: '#FFD9A3', mid: '#F58A3C', dark: '#D85E1E', stitch: 'rgba(165,85,30,0.6)' },
} satisfies Record<string, PlushPalette>

const SEEDS: Record<PlushIconName, number> = {
  trophy: 101, gamepad: 202, book: 303, review: 404, sound: 505, mute: 606,
  sprout: 707, leaf: 808, tree: 909, grad: 1010, tophat: 1111, box: 1212,
  gift: 1313, chart: 1414, joystick: 1515, sun: 1616, target: 1717, heart: 1818,
  clock: 1919, zombie: 2020, check: 2121,
}

/** 在 100×100 坐标系绘制（原点中心，u = size/100） */
export function drawPlushIcon(ctx: Ctx2D, name: PlushIconName) {
  plushSeed(SEEDS[name])
  switch (name) {
    case 'trophy': {
      // 双耳 + 杯身 + 底座
      plushBall(ctx, -30, -14, 14, 17, P.gold)
      plushBall(ctx, 30, -14, 14, 17, P.gold)
      plushBall(ctx, 0, -12, 30, 32, P.gold)
      stitchEllipse(ctx, 0, -12, 21, 23, P.gold.stitch, 3)
      buttonEye(ctx, -10, -16, 4.6)
      buttonEye(ctx, 10, -16, 4.6)
      feltBlush(ctx, -19, -4, 7)
      feltBlush(ctx, 19, -4, 7)
      stitchArc(ctx, 0, -8, 11, Math.PI * 0.18, Math.PI * 0.82, '#8A5E10', 3.2)
      plushBall(ctx, 0, 24, 11, 13, P.gold)
      plushBall(ctx, 0, 40, 24, 9, P.brown)
      break
    }
    case 'gamepad': {
      plushBall(ctx, 0, 6, 42, 28, P.purple)
      stitchEllipse(ctx, 0, 6, 33, 20, P.purple.stitch, 3)
      // 十字键
      ctx.fillStyle = '#FFF6E3'
      ctx.fillRect(-30, -2, 20, 7)
      ctx.fillRect(-23.5, -8.5, 7, 20)
      // 按钮
      plushBall(ctx, 20, -2, 7, 7, P.pink, { fur: 2 })
      plushBall(ctx, 32, 9, 7, 7, P.gold, { fur: 2 })
      buttonEye(ctx, -4, -6, 4)
      buttonEye(ctx, 8, -6, 4)
      break
    }
    case 'book': {
      // 书脊 + 双页
      plushBall(ctx, -19, 2, 21, 32, P.blue)
      plushBall(ctx, 19, 2, 21, 32, P.cream)
      stitchLine(ctx, 0, -28, 0, 32, P.blue.stitch, 3)
      for (const y of [-16, -4, 8]) {
        stitchLine(ctx, 8, y, 30, y - 2, 'rgba(150,130,100,0.7)', 3)
        stitchLine(ctx, -30, y - 2, -9, y, 'rgba(255,255,255,0.75)', 3)
      }
      feltPatch(ctx, -19, 18, 18, 14, '#F28BA8', 'rgba(190,90,120,0.8)', -0.2)
      break
    }
    case 'review': {
      // 循环箭头绒环
      ctx.save()
      ctx.strokeStyle = P.orange.mid
      ctx.lineWidth = 15
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.arc(0, 2, 27, Math.PI * 0.75, Math.PI * 2.18)
      ctx.stroke()
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'
      ctx.lineWidth = 5
      ctx.beginPath()
      ctx.arc(0, 2, 31, Math.PI * 0.9, Math.PI * 1.7)
      ctx.stroke()
      ctx.restore()
      feltTriangle(ctx, 18, -34, 40, -16, 12, -8, P.orange)
      buttonEye(ctx, -9, -2, 4.6)
      buttonEye(ctx, 10, -2, 4.6)
      stitchArc(ctx, 0, 4, 11, Math.PI * 0.2, Math.PI * 0.8, '#8A4A14', 3.2)
      break
    }
    case 'sound':
    case 'mute': {
      // 喇叭毛毡
      feltTriangle(ctx, -34, -10, -34, 14, -12, 14, P.blue)
      feltTriangle(ctx, -34, -10, -12, 14, -12, -10, P.blue)
      feltTriangle(ctx, -14, -24, 16, -38, 16, 38, P.blue)
      feltTriangle(ctx, -14, 24, 16, 38, -14, -24, P.blue)
      if (name === 'sound') {
        stitchArc(ctx, 20, 0, 16, -Math.PI * 0.38, Math.PI * 0.38, P.blue.dark, 4.5)
        stitchArc(ctx, 20, 0, 28, -Math.PI * 0.38, Math.PI * 0.38, P.blue.mid, 4.5)
      } else {
        stitchLine(ctx, 22, -14, 42, 14, P.red.mid, 6)
        stitchLine(ctx, 42, -14, 22, 14, P.red.mid, 6)
      }
      break
    }
    case 'sprout': {
      plushBall(ctx, 0, 34, 30, 14, P.brown)
      ctx.save()
      ctx.strokeStyle = P.deepGreen.mid
      ctx.lineWidth = 8
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(0, 30)
      ctx.quadraticCurveTo(2, 8, 0, -8)
      ctx.stroke()
      ctx.restore()
      ctx.save(); ctx.translate(-17, -16); ctx.rotate(-0.55)
      plushBall(ctx, 0, 0, 21, 12, P.green); ctx.restore()
      ctx.save(); ctx.translate(17, -22); ctx.rotate(0.5)
      plushBall(ctx, 0, 0, 23, 13, P.green); ctx.restore()
      buttonEye(ctx, -4, 32, 3.6)
      buttonEye(ctx, 7, 32, 3.6)
      break
    }
    case 'leaf': {
      ctx.save(); ctx.rotate(-0.6)
      plushBall(ctx, 0, 0, 40, 24, P.green)
      stitchLine(ctx, -34, 0, 36, 0, P.green.stitch, 3.4)
      for (const x of [-18, -2, 14]) {
        stitchLine(ctx, x, 0, x + 10, -12, P.green.stitch, 2.6)
        stitchLine(ctx, x, 0, x + 10, 12, P.green.stitch, 2.6)
      }
      ctx.restore()
      buttonEye(ctx, -10, -8, 4.2)
      buttonEye(ctx, 8, -2, 4.2)
      feltBlush(ctx, -2, 12, 8)
      break
    }
    case 'tree': {
      plushBall(ctx, 0, 34, 13, 18, P.brown)
      plushBall(ctx, -22, -6, 24, 24, P.deepGreen)
      plushBall(ctx, 22, -6, 24, 24, P.deepGreen)
      plushBall(ctx, 0, -26, 28, 27, P.green)
      stitchEllipse(ctx, 0, -26, 19, 18, P.green.stitch, 3)
      // 苹果贴片
      plushBall(ctx, -26, 2, 7, 7, P.red, { fur: 2 })
      plushBall(ctx, 27, -14, 7, 7, P.red, { fur: 2 })
      buttonEye(ctx, -9, -30, 4.4)
      buttonEye(ctx, 9, -30, 4.4)
      stitchArc(ctx, 0, -22, 10, Math.PI * 0.2, Math.PI * 0.8, '#2F5E28', 3)
      break
    }
    case 'grad': {
      // 学士帽：帽板 + 帽身 + 流苏
      plushBall(ctx, 0, 16, 27, 22, P.dark)
      ctx.save()
      ctx.translate(0, -12)
      ctx.rotate(-0.06)
      const g = ctx.createLinearGradient(-46, 0, 46, 0)
      g.addColorStop(0, P.dark.light); g.addColorStop(0.5, P.dark.mid); g.addColorStop(1, P.dark.dark)
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.moveTo(-46, 0); ctx.lineTo(0, -18); ctx.lineTo(46, 0); ctx.lineTo(0, 18)
      ctx.closePath(); ctx.fill()
      ctx.strokeStyle = P.dark.stitch
      ctx.lineWidth = 2.6
      ctx.setLineDash([5, 5])
      ctx.stroke()
      ctx.setLineDash([])
      ctx.restore()
      stitchLine(ctx, 40, -10, 40, 22, P.gold.mid, 5)
      plushBall(ctx, 40, 30, 8, 11, P.gold, { fur: 2.5 })
      buttonEye(ctx, -10, 12, 4.4)
      buttonEye(ctx, 10, 12, 4.4)
      feltBlush(ctx, -19, 24, 7)
      feltBlush(ctx, 19, 24, 7)
      break
    }
    case 'tophat': {
      plushBall(ctx, 0, 28, 44, 13, P.dark)
      const g = ctx.createLinearGradient(-28, 0, 28, 0)
      g.addColorStop(0, P.dark.light); g.addColorStop(0.5, P.dark.mid); g.addColorStop(1, P.dark.dark)
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.moveTo(-28, 28); ctx.lineTo(-24, -34)
      ctx.quadraticCurveTo(0, -44, 24, -34)
      ctx.lineTo(28, 28)
      ctx.quadraticCurveTo(0, 38, -28, 28)
      ctx.closePath(); ctx.fill()
      ctx.fillStyle = P.purple.mid
      ctx.fillRect(-27, 8, 54, 15)
      stitchLine(ctx, -27, 15, 27, 15, 'rgba(220,195,245,0.85)', 3)
      buttonEye(ctx, -10, -14, 4.4)
      buttonEye(ctx, 10, -14, 4.4)
      stitchArc(ctx, 0, -6, 10, Math.PI * 0.2, Math.PI * 0.8, '#C9C9D8', 3)
      break
    }
    case 'box': {
      plushBall(ctx, 0, 10, 38, 30, P.brown)
      stitchEllipse(ctx, 0, 10, 29, 21, P.brown.stitch, 3)
      // 箱盖翻边
      ctx.save(); ctx.translate(-24, -20); ctx.rotate(-0.35)
      plushBall(ctx, 0, 0, 24, 11, P.cream); ctx.restore()
      ctx.save(); ctx.translate(24, -20); ctx.rotate(0.35)
      plushBall(ctx, 0, 0, 24, 11, P.cream); ctx.restore()
      stitchLine(ctx, 0, -18, 0, 38, P.brown.stitch, 3.4)
      buttonEye(ctx, -13, 6, 4.4)
      buttonEye(ctx, 13, 6, 4.4)
      feltBlush(ctx, -23, 18, 7)
      feltBlush(ctx, 23, 18, 7)
      break
    }
    case 'gift': {
      plushBall(ctx, 0, 14, 34, 28, P.pink)
      stitchEllipse(ctx, 0, 14, 25, 19, P.pink.stitch, 3)
      plushBall(ctx, 0, -14, 38, 13, P.red)
      stitchLine(ctx, 0, -26, 0, 40, '#FFF0F4', 7)
      // 蝴蝶结
      ctx.save(); ctx.translate(-16, -32); ctx.rotate(-0.5)
      plushBall(ctx, 0, 0, 17, 10, P.gold); ctx.restore()
      ctx.save(); ctx.translate(16, -32); ctx.rotate(0.5)
      plushBall(ctx, 0, 0, 17, 10, P.gold); ctx.restore()
      buttonEye(ctx, -11, 10, 4.4)
      buttonEye(ctx, 11, 10, 4.4)
      stitchArc(ctx, 0, 16, 10, Math.PI * 0.2, Math.PI * 0.8, '#8A2E44', 3)
      break
    }
    case 'chart': {
      plushBall(ctx, 0, 4, 40, 36, P.cream)
      stitchEllipse(ctx, 0, 4, 31, 27, P.cream.stitch, 3)
      // 柱状条
      plushBall(ctx, -20, 18, 8, 13, P.blue, { fur: 2 })
      plushBall(ctx, 0, 10, 8, 21, P.green, { fur: 2 })
      plushBall(ctx, 20, 0, 8, 31, P.orange, { fur: 2 })
      stitchLine(ctx, -30, 32, 30, 32, 'rgba(150,130,100,0.8)', 3.4)
      break
    }
    case 'joystick': {
      plushBall(ctx, 0, 30, 36, 16, P.blue)
      stitchEllipse(ctx, 0, 30, 27, 9, P.blue.stitch, 3)
      ctx.save()
      ctx.strokeStyle = P.dark.mid
      ctx.lineWidth = 10
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(0, 24)
      ctx.quadraticCurveTo(4, 2, 8, -16)
      ctx.stroke()
      ctx.restore()
      plushBall(ctx, 10, -26, 17, 17, P.red)
      stitchEllipse(ctx, 10, -26, 11, 11, P.red.stitch, 2.6)
      buttonEye(ctx, 4, -30, 3.8)
      buttonEye(ctx, 17, -30, 3.8)
      plushBall(ctx, -20, 28, 6, 6, P.gold, { fur: 2 })
      break
    }
    case 'sun': {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2
        ctx.save()
        ctx.translate(Math.cos(a) * 33, Math.sin(a) * 33)
        ctx.rotate(a)
        plushBall(ctx, 0, 0, 13, 7.5, P.gold, { fur: 2.5 })
        ctx.restore()
      }
      plushBall(ctx, 0, 0, 27, 26, P.gold)
      stitchEllipse(ctx, 0, 0, 19, 18, P.gold.stitch, 2.8)
      buttonEye(ctx, -9, -4, 4.4)
      buttonEye(ctx, 9, -4, 4.4)
      feltBlush(ctx, -16, 7, 7)
      feltBlush(ctx, 16, 7, 7)
      stitchArc(ctx, 0, 2, 10, Math.PI * 0.2, Math.PI * 0.8, '#8A5E10', 3)
      break
    }
    case 'target': {
      plushBall(ctx, 0, 0, 40, 40, P.cream)
      plushBall(ctx, 0, 0, 30, 30, P.red)
      plushBall(ctx, 0, 0, 20, 20, P.cream)
      plushBall(ctx, 0, 0, 11, 11, P.red)
      stitchEllipse(ctx, 0, 0, 35, 35, P.cream.stitch, 2.8)
      // 箭
      stitchLine(ctx, 34, -38, 6, -8, P.brown.dark, 5)
      feltTriangle(ctx, 34, -38, 22, -40, 36, -26, P.blue)
      break
    }
    case 'heart': {
      ctx.save()
      const g = ctx.createRadialGradient(-12, -16, 4, 0, 0, 52)
      g.addColorStop(0, P.pink.light); g.addColorStop(0.6, P.pink.mid); g.addColorStop(1, P.pink.dark)
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.moveTo(0, 38)
      ctx.bezierCurveTo(-48, 8, -40, -30, -18, -32)
      ctx.bezierCurveTo(-6, -33, 0, -24, 0, -16)
      ctx.bezierCurveTo(0, -24, 6, -33, 18, -32)
      ctx.bezierCurveTo(40, -30, 48, 8, 0, 38)
      ctx.fill()
      ctx.strokeStyle = 'rgba(255,255,255,0.9)'
      ctx.lineWidth = 3
      ctx.setLineDash([6, 5])
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(0, 30)
      ctx.bezierCurveTo(-38, 5, -32, -23, -15, -25)
      ctx.bezierCurveTo(-5, -26, 0, -18, 0, -12)
      ctx.bezierCurveTo(0, -18, 5, -26, 15, -25)
      ctx.bezierCurveTo(32, -23, 38, 5, 0, 30)
      ctx.stroke()
      ctx.restore()
      buttonEye(ctx, -11, -8, 4.4)
      buttonEye(ctx, 11, -8, 4.4)
      stitchArc(ctx, 0, 0, 10, Math.PI * 0.2, Math.PI * 0.8, '#8A2E44', 3)
      break
    }
    case 'clock': {
      plushBall(ctx, 0, 0, 38, 38, P.blue)
      plushBall(ctx, 0, 0, 29, 29, P.cream)
      stitchEllipse(ctx, 0, 0, 23, 23, P.cream.stitch, 2.8)
      stitchLine(ctx, 0, 0, 0, -18, P.dark.mid, 5.5)
      stitchLine(ctx, 0, 0, 14, 7, P.dark.mid, 5.5)
      buttonEye(ctx, 0, 0, 4)
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2
        plushBall(ctx, Math.cos(a) * 33, Math.sin(a) * 33, 3.6, 3.6, P.gold, { fur: 1.5 })
      }
      break
    }
    case 'zombie': {
      plushBall(ctx, 0, 4, 34, 32, P.skin)
      stitchEllipse(ctx, 0, 4, 26, 24, P.skin.stitch, 3)
      // 毛毡小桶
      ctx.save()
      ctx.translate(0, -30)
      ctx.rotate(-0.06)
      const g = ctx.createLinearGradient(-30, 0, 30, 0)
      g.addColorStop(0, P.purple.light); g.addColorStop(0.5, P.purple.mid); g.addColorStop(1, P.purple.dark)
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.moveTo(-31, 12); ctx.lineTo(-25, -16)
      ctx.quadraticCurveTo(0, -22, 25, -16)
      ctx.lineTo(31, 12)
      ctx.quadraticCurveTo(0, 19, -31, 12)
      ctx.closePath(); ctx.fill()
      stitchLine(ctx, -28, 4, 28, 4, P.purple.stitch, 3)
      ctx.restore()
      buttonEye(ctx, -12, 0, 5)
      buttonEye(ctx, 12, 0, 5)
      feltBlush(ctx, -22, 14, 8)
      feltBlush(ctx, 22, 14, 8)
      stitchArc(ctx, 0, 10, 13, Math.PI * 0.15, Math.PI * 0.85, '#5A3A2A', 3.2)
      feltTriangle(ctx, -8, 19, 0, 20, -4, 29, P.cream)
      feltTriangle(ctx, 3, 20, 11, 19, 7, 28, P.cream)
      break
    }
    case 'check': {
      plushBall(ctx, 0, 0, 38, 38, P.green)
      stitchEllipse(ctx, 0, 0, 30, 30, 'rgba(255,255,255,0.75)', 3)
      ctx.save()
      ctx.strokeStyle = '#FFFFFF'
      ctx.lineWidth = 11
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.beginPath()
      ctx.moveTo(-18, 1)
      ctx.lineTo(-5, 15)
      ctx.lineTo(20, -15)
      ctx.stroke()
      ctx.restore()
      break
    }
  }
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
