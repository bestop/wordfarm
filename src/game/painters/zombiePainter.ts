// src/game/painters/zombiePainter.ts - 僵尸 3D 毛绒风离屏精灵（v110 毛绒化，v119 造型特点化）
//   · 毛绒玩偶僵尸：柔和绒毛 + 缝线 + 纽扣眼 + 毛毡道具
//   · 五型剪影/配色/表情/道具各不同，小尺寸可辨：
//     铁桶=歪桶+工装背带裤+工具腰带+憨厚斗鸡眼（灰绿皮）
//     小鬼=尖耳连帽衫+大背包+红围巾+坏笑虎牙+大运动鞋（青皮）
//     橄榄球=宽肩垫+头盔面罩+大号码+钉鞋+咬牙（橄榄皮）
//     舞王=歪礼帽+红领结+燕尾服+手杖+踢踏鞋+眨眼吐舌（薄荷皮）
//     僵尸王=大皇冠+毛皮边披风+白胡须+奖章项链+权杖（深绿皮）
//   · 行走双帧：摆臂 + 迈步交替（pose 0/1 两张精灵）
import type { ZombieType } from '../constants'
import { COLORS, OFFSCREEN, safeRoundRect, type Ctx2D } from './tokens'
import { drawZombieToy } from './zombieToy'
import {
  plushSeed, plushBall, stitchEllipse, stitchArc, stitchLine,
  buttonEye, feltBlush, feltPatch, feltTriangle, furEdge, type PlushPalette,
} from './plush'

export interface ZombieSprite {
  canvas: OffscreenCanvas | HTMLCanvasElement
  size: number // 逻辑尺寸（css px，僵尸居中）
}

const UNIT = 50

// 肤色微差：灰绿 / 青 / 橄榄 / 薄荷 / 深绿
const SKIN: Record<ZombieType, PlushPalette> = {
  bucket: { light: '#DCE8C6', mid: '#AEC294', dark: '#7E9466', stitch: 'rgba(95,120,70,0.55)' },
  imp: { light: '#CFF0DC', mid: '#93D8B4', dark: '#5FA883', stitch: 'rgba(70,140,105,0.55)' },
  football: { light: '#E0EAAA', mid: '#B6C76E', dark: '#87984A', stitch: 'rgba(110,130,60,0.55)' },
  dancer: { light: '#DCF7D4', mid: '#A8E4AB', dark: '#6FC07F', stitch: 'rgba(80,150,95,0.55)' },
  king: { light: '#C6E9A2', mid: '#90C55F', dark: '#5E9438', stitch: 'rgba(80,135,50,0.55)' },
}

const SUIT: Record<ZombieType, PlushPalette> = {
  bucket: { light: '#8FB0DC', mid: '#5B84C4', dark: '#3E5E94', stitch: 'rgba(45,75,125,0.6)' },
  imp: { light: '#5FC4BA', mid: '#2FA8A0', dark: '#1E7A74', stitch: 'rgba(30,115,110,0.6)' },
  football: { light: '#F28A72', mid: '#E0523C', dark: '#B03324', stitch: 'rgba(150,50,38,0.6)' },
  dancer: { light: '#B88AD4', mid: '#8A52B8', dark: '#62388A', stitch: 'rgba(95,60,140,0.6)' },
  king: { light: '#F2C86B', mid: '#DFA83C', dark: '#B07E24', stitch: 'rgba(150,110,40,0.6)' },
}

const SEED: Record<ZombieType, number> = {
  bucket: 1201, imp: 2302, football: 3403, dancer: 4504, king: 5605,
}

function makeCanvas(w: number, h: number): OffscreenCanvas | HTMLCanvasElement | null {
  if (typeof OffscreenCanvas !== 'undefined') {
    try {
      return new OffscreenCanvas(w, h)
    } catch { /* fallback */ }
  }
  if (typeof document === 'undefined') return null
  const el = document.createElement('canvas')
  el.width = w
  el.height = h
  return el
}

/** 离屏渲染总入口 */
export type ZombieStyle = 'plush' | 'toy'

export function renderZombieToOffscreen(
  type: ZombieType, dpr: number, skin: string, pose: 0 | 1 = 0, style: ZombieStyle = 'plush',
): ZombieSprite | null {
  void skin
  const ss = Math.max(0.5, dpr) * OFFSCREEN.SUPERSAMPLE
  const size = UNIT * 3.6
  const canvas = makeCanvas(Math.round(size * ss), Math.round(size * ss))
  if (!canvas) return null
  const ctx = canvas.getContext('2d') as Ctx2D | null
  if (!ctx) return null
  ctx.scale(ss, ss)
  ctx.translate(size / 2, size / 2)
  plushSeed(SEED[type] + pose * 77)

  const U = UNIT
  // 地面阴影
  ctx.fillStyle = COLORS.SHADOW
  ctx.beginPath()
  ctx.ellipse(0, U * 1.12, U * 0.78, U * 0.2, 0, 0, Math.PI * 2)
  ctx.fill()

  if (style === 'toy') drawZombieToy(ctx, type, pose, U)
  else drawZombiePlush(ctx, type, pose, U)
  return { canvas, size }
}

function drawZombiePlush(ctx: Ctx2D, type: ZombieType, pose: 0 | 1, U: number) {
  ctx.save()
  ctx.translate(0, U * 1.05)
  ctx.rotate((pose === 0 ? -1 : 1) * (type === 'imp' ? 0.04 : 0.022))
  ctx.translate(0, -U * 1.05)
  const skin = SKIN[type]
  const suit = SUIT[type]
  // 剪影梯度：橄榄球最壮宽肩、王最大、小鬼最小头身比最大
  const bodyW = (type === 'football' ? 0.68 : type === 'king' ? 0.66 : type === 'imp' ? 0.42 : type === 'dancer' ? 0.5 : 0.56) * U
  const bodyCY = U * 0.42
  const headR = (type === 'imp' ? 0.58 : type === 'king' ? 0.66 : type === 'football' || type === 'dancer' ? 0.62 : 0.64) * U
  const headCY = -U * 0.52

  // 僵尸王披风（身体之后，毛皮白边）
  if (type === 'king') {
    const cape: PlushPalette = { light: '#9A6BC4', mid: '#7143A3', dark: '#4C2B78', stitch: 'rgba(90,55,140,0.6)' }
    const furTrim: PlushPalette = { light: '#FFFFFF', mid: '#EDE6DA', dark: '#C9BCA6', stitch: 'rgba(180,165,145,0.6)' }
    plushBall(ctx, -U * 0.56, U * 0.44, U * 0.36, U * 0.7, cape)
    plushBall(ctx, U * 0.56, U * 0.44, U * 0.36, U * 0.7, cape)
    // 披风毛皮边（外侧一串白绒球）
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        plushBall(ctx, s * U * (0.82 - i * 0.03), U * (-0.02 + i * 0.3), U * 0.13, U * 0.15, furTrim, { fur: U * 0.06 })
      }
    }
  }
  // 舞王燕尾服下摆（身体之后，两片燕尾）
  if (type === 'dancer') {
    const tail: PlushPalette = { light: '#8A52B8', mid: '#62388A', dark: '#42245E', stitch: 'rgba(95,60,140,0.6)' }
    const sway = pose === 0 ? 0.06 : -0.06
    for (const s of [-1, 1]) {
      ctx.save()
      ctx.translate(s * U * 0.3, U * 0.62)
      ctx.rotate(s * (0.32 + sway))
      plushBall(ctx, 0, U * 0.3, U * 0.2, U * 0.42, tail)
      stitchLine(ctx, 0, U * 0.02, 0, U * 0.6, tail.stitch, U * 0.04)
      ctx.restore()
    }
  }
  // 小鬼红围巾飘带（身体之后，随步伐飘）
  if (type === 'imp') {
    const scarf: PlushPalette = { light: '#FF9A8A', mid: '#E05252', dark: '#B03333', stitch: 'rgba(170,60,60,0.6)' }
    const sway = pose === 0 ? -0.18 : 0.1
    ctx.save()
    ctx.translate(-U * 0.34, U * 0.02)
    ctx.rotate(0.5 + sway)
    plushBall(ctx, -U * 0.36, U * 0.04, U * 0.4, U * 0.11, scarf)
    stitchLine(ctx, -U * 0.68, U * 0.1, -U * 0.05, U * 0.1, scarf.stitch, U * 0.04)
    // 围巾穗
    for (let i = -1; i <= 1; i++) {
      stitchLine(ctx, -U * 0.74, U * (0.1 + i * 0.08), -U * 0.86, U * (0.12 + i * 0.1), '#E05252', U * 0.045)
    }
    ctx.restore()
  }
  // 小鬼大背包（身体之后，肩侧醒目，带翻盖与星星贴片）
  if (type === 'imp') {
    const pack: PlushPalette = { light: '#F2C86B', mid: '#E0A83C', dark: '#B07E24', stitch: 'rgba(150,110,40,0.65)' }
    ctx.save()
    ctx.translate(-U * 0.72, U * 0.42)
    ctx.rotate(-0.2)
    plushBall(ctx, 0, 0, U * 0.38, U * 0.46, pack)
    // 翻盖
    plushBall(ctx, 0, -U * 0.3, U * 0.36, U * 0.2, { light: '#E05252', mid: '#C13A3A', dark: '#962828', stitch: 'rgba(150,50,50,0.6)' })
    stitchEllipse(ctx, 0, U * 0.05, U * 0.28, U * 0.34, pack.stitch, U * 0.04)
    // 星星贴片
    ctx.fillStyle = '#FFF6E3'
    ctx.beginPath()
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? U * 0.16 : U * 0.07
      const a = -Math.PI / 2 + (i * Math.PI) / 5
      const x = Math.cos(a) * r
      const y = U * 0.08 + Math.sin(a) * r
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y)
    }
    ctx.closePath()
    ctx.fill()
    ctx.restore()
  }

  // 腿 + 鞋（行走双帧：开合 + 抬脚交替；鞋型按角色区分）
  const spread = pose === 0 ? 0.27 : 0.16
  const liftSide = pose === 0 ? -1 : 1
  const pants: PlushPalette = type === 'king'
    ? { light: '#8A5FB8', mid: '#62388A', dark: '#42245E', stitch: 'rgba(90,60,135,0.6)' }
    : type === 'bucket'
      ? suit // 工装背带裤与上衣同为牛仔蓝
      : type === 'football'
        ? { light: '#FFFFFF', mid: '#F0EAD8', dark: '#C9BFA4', stitch: 'rgba(170,160,135,0.6)' } // 白球裤
        : { light: '#6B6274', mid: '#4E4257', dark: '#332A3A', stitch: 'rgba(70,60,85,0.6)' }
  const shoe: PlushPalette =
    type === 'imp' ? { light: '#FFFFFF', mid: '#F2E8DC', dark: '#C9B8A4', stitch: 'rgba(170,150,125,0.6)' }
    : type === 'dancer' ? { light: '#5A5A6E', mid: '#2E2E3A', dark: '#17171F', stitch: 'rgba(120,120,145,0.6)' }
    : type === 'king' ? { light: '#8A5FB8', mid: '#62388A', dark: '#42245E', stitch: 'rgba(90,60,135,0.6)' }
    : { light: '#8A6B52', mid: '#5C4033', dark: '#3A281E', stitch: 'rgba(90,65,50,0.6)' }
  const shoeRX = type === 'imp' ? 0.3 : type === 'bucket' ? 0.25 : 0.22
  const shoeRY = type === 'imp' ? 0.17 : 0.13
  for (const s of [-1, 1]) {
    const lift = s === liftSide ? U * 0.07 : 0
    plushBall(ctx, s * U * spread, U * 0.86 - lift, U * 0.16, U * 0.24, pants)
    plushBall(ctx, s * U * (spread + 0.04), U * 1.03 - lift, U * shoeRX, U * shoeRY, shoe)
    stitchLine(ctx, s * U * (spread + 0.04) - U * shoeRX * 0.7, U * 1.09 - lift, s * U * (spread + 0.04) + U * shoeRX * 0.7, U * 1.09 - lift, 'rgba(240,220,195,0.75)', U * 0.035)
    if (type === 'imp') {
      // 运动鞋红条纹 + 白鞋头
      stitchLine(ctx, s * U * (spread + 0.04) - U * 0.2, U * 0.98 - lift, s * U * (spread + 0.04) + U * 0.2, U * 0.98 - lift, '#E05252', U * 0.07)
    }
    if (type === 'football') {
      // 钉鞋鞋钉
      ctx.fillStyle = '#3A3A44'
      for (const dx of [-0.14, 0, 0.14]) {
        ctx.beginPath()
        ctx.moveTo(s * U * (spread + 0.04) + U * dx - U * 0.035, U * 1.13 - lift)
        ctx.lineTo(s * U * (spread + 0.04) + U * dx + U * 0.035, U * 1.13 - lift)
        ctx.lineTo(s * U * (spread + 0.04) + U * dx, U * 1.21 - lift)
        ctx.closePath()
        ctx.fill()
      }
    }
    if (type === 'dancer') {
      // 踢踏鞋白鞋套 + 高光
      ctx.fillStyle = 'rgba(255,255,255,0.85)'
      ctx.beginPath()
      ctx.ellipse(s * U * (spread + 0.04), U * 0.95 - lift, U * 0.17, U * 0.06, 0, Math.PI, Math.PI * 2)
      ctx.fill()
    }
    if (type === 'king') {
      // 王鞋金扣
      plushBall(ctx, s * U * (spread + 0.04), U * 0.97 - lift, U * 0.07, U * 0.055,
        { light: '#FFE9A3', mid: '#FFCB47', dark: '#C08A0D', stitch: 'rgba(180,135,40,0.6)' }, { fur: U * 0.02 })
    }
  }

  // 身体
  plushBall(ctx, 0, bodyCY, bodyW, U * 0.56, suit)
  stitchEllipse(ctx, 0, bodyCY, bodyW * 0.82, U * 0.45, suit.stitch, U * 0.042)

  // 肚皮浅色毛毡贴片（橄榄球/舞王保留，铁桶是背带裤、小鬼是卫衣袋鼠兜、王是奖章）
  if (type === 'football' || type === 'dancer') {
    ctx.save()
    ctx.globalAlpha = 0.5
    ctx.fillStyle = '#FFF6E3'
    ctx.beginPath()
    ctx.ellipse(0, bodyCY + U * 0.34, bodyW * 0.52, U * 0.22, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }
  // 胸前细节（按角色）
  if (type === 'bucket') {
    // 工装背带裤：格子衬衫胸口 + 背带 + 铜扣 + 胸前口袋
    ctx.fillStyle = '#E8B04B'
    ctx.beginPath()
    ctx.moveTo(-U * 0.34, bodyCY - U * 0.5)
    ctx.lineTo(U * 0.34, bodyCY - U * 0.5)
    ctx.lineTo(U * 0.3, bodyCY - U * 0.08)
    ctx.lineTo(-U * 0.3, bodyCY - U * 0.08)
    ctx.closePath()
    ctx.fill()
    stitchLine(ctx, -U * 0.17, bodyCY - U * 0.5, -U * 0.15, bodyCY - U * 0.08, 'rgba(180,110,40,0.7)', U * 0.04)
    stitchLine(ctx, U * 0.17, bodyCY - U * 0.5, U * 0.15, bodyCY - U * 0.08, 'rgba(180,110,40,0.7)', U * 0.04)
    // 背带
    for (const s of [-1, 1]) {
      ctx.fillStyle = suit.dark
      ctx.fillRect(s * U * 0.3 - U * 0.07, bodyCY - U * 0.52, U * 0.14, U * 0.42)
      plushBall(ctx, s * U * 0.3, bodyCY - U * 0.12, U * 0.06, U * 0.06,
        { light: '#FFE9A3', mid: '#FFCB47', dark: '#C08A0D', stitch: 'rgba(180,135,40,0.6)' }, { fur: U * 0.02 })
    }
    // 胸前口袋 + 铅笔
    feltPatch(ctx, 0, bodyCY + U * 0.16, U * 0.36, U * 0.3, '#4A72B0', 'rgba(240,220,180,0.85)', 0)
    stitchLine(ctx, U * 0.08, bodyCY + U * 0.02, U * 0.12, bodyCY - U * 0.12, '#E05252', U * 0.055)
    // 工具腰带 + 扳手
    ctx.fillStyle = '#7A5230'
    ctx.beginPath()
    safeRoundRect(ctx, -bodyW * 0.94, bodyCY + U * 0.36, bodyW * 1.88, U * 0.15, U * 0.05)
    ctx.fill()
    ctx.fillStyle = '#C9CFD8'
    ctx.beginPath()
    safeRoundRect(ctx, -U * 0.09, bodyCY + U * 0.38, U * 0.18, U * 0.11, U * 0.03)
    ctx.fill()
    ctx.save()
    ctx.translate(bodyW * 0.78, bodyCY + U * 0.44)
    ctx.rotate(0.5)
    ctx.fillStyle = '#9AA3B2'
    ctx.fillRect(-U * 0.035, -U * 0.05, U * 0.07, U * 0.3)
    ctx.beginPath()
    ctx.arc(0, -U * 0.08, U * 0.085, Math.PI * 0.75, Math.PI * 2.1)
    ctx.lineTo(0, -U * 0.08)
    ctx.closePath()
    ctx.fill()
    ctx.restore()
  }
  if (type === 'dancer') {
    // 燕尾服白衬衫 V + 红领结 + 音符补丁 + 口袋巾
    ctx.fillStyle = '#FFF6E3'
    ctx.beginPath()
    ctx.moveTo(-U * 0.2, bodyCY - U * 0.44)
    ctx.lineTo(U * 0.2, bodyCY - U * 0.44)
    ctx.lineTo(0, bodyCY + U * 0.16)
    ctx.closePath()
    ctx.fill()
    for (const s of [-1, 1]) {
      feltTriangle(ctx, 0, bodyCY - U * 0.34, s * U * 0.26, bodyCY - U * 0.47, s * U * 0.26, bodyCY - U * 0.21,
        { light: '#FF8A7A', mid: '#E05252', dark: '#B03333', stitch: 'rgba(170,60,60,0.6)' })
    }
    buttonEye(ctx, 0, bodyCY - U * 0.36, U * 0.055)
    // 衬衫纽扣
    buttonEye(ctx, 0, bodyCY - U * 0.14, U * 0.04)
    buttonEye(ctx, 0, bodyCY + U * 0.02, U * 0.04)
    // 音符补丁（胸侧）
    ctx.fillStyle = '#FFCB47'
    ctx.beginPath()
    ctx.ellipse(-U * 0.34, bodyCY + U * 0.22, U * 0.09, U * 0.07, -0.3, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillRect(-U * 0.27, bodyCY - U * 0.02, U * 0.045, U * 0.24)
    ctx.beginPath()
    ctx.moveTo(-U * 0.27, bodyCY - U * 0.02)
    ctx.quadraticCurveTo(-U * 0.12, bodyCY + U * 0.02, -U * 0.16, bodyCY + U * 0.14)
    ctx.quadraticCurveTo(-U * 0.2, bodyCY + U * 0.05, -U * 0.27, bodyCY + U * 0.06)
    ctx.closePath()
    ctx.fill()
    // 口袋巾
    feltTriangle(ctx, U * 0.28, bodyCY - U * 0.2, U * 0.42, bodyCY - U * 0.2, U * 0.35, bodyCY - U * 0.34,
      { light: '#FFFFFF', mid: '#FFF6E3', dark: '#E8D8B8', stitch: 'rgba(180,160,120,0.6)' })
  }
  if (type === 'football') {
    // 球衣大号码牌 + 胸前条纹
    stitchLine(ctx, -bodyW * 0.8, bodyCY - U * 0.34, bodyW * 0.8, bodyCY - U * 0.34, 'rgba(255,246,227,0.9)', U * 0.07)
    feltPatch(ctx, 0, bodyCY + U * 0.08, U * 0.5, U * 0.5, '#FFF6E3', 'rgba(180,70,55,0.8)', 0)
    ctx.fillStyle = '#C13A2A'
    ctx.font = `900 ${U * 0.5}px system-ui, sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('7', 0, bodyCY + U * 0.1)
  }
  if (type === 'king') {
    // 宝石项链
    const gemCols: PlushPalette[] = [
      { light: '#9ADCF2', mid: '#42A5D4', dark: '#2478A8', stitch: 'rgba(60,140,190,0.6)' },
      { light: '#FF9A8A', mid: '#E53935', dark: '#B71C1C', stitch: 'rgba(170,50,50,0.6)' },
      { light: '#B8F0C0', mid: '#4CAF6E', dark: '#2E7D4F', stitch: 'rgba(70,150,100,0.6)' },
    ]
    for (let i = -2; i <= 2; i++) {
      const a = Math.PI * (0.5 + i * 0.16)
      plushBall(ctx, Math.cos(a) * U * 0.4, bodyCY - U * 0.42 + Math.sin(a) * U * 0.22, U * 0.065, U * 0.065,
        gemCols[Math.abs(i) % 3], { fur: U * 0.02 })
    }
    // 大奖章（缎带 + 金章 + 红宝石心）
    for (const s of [-1, 1]) {
      feltTriangle(ctx, s * U * 0.05, bodyCY - U * 0.08, s * U * 0.2, bodyCY - U * 0.3, s * U * 0.24, bodyCY - U * 0.04,
        { light: '#FF8A7A', mid: '#E05252', dark: '#B03333', stitch: 'rgba(170,60,60,0.6)' })
    }
    const gold: PlushPalette = { light: '#FFE9A3', mid: '#FFCB47', dark: '#C08A0D', stitch: 'rgba(180,135,40,0.6)' }
    plushBall(ctx, 0, bodyCY + U * 0.08, U * 0.19, U * 0.19, gold, { fur: U * 0.04 })
    stitchEllipse(ctx, 0, bodyCY + U * 0.08, U * 0.13, U * 0.13, gold.stitch, U * 0.035)
    plushBall(ctx, 0, bodyCY + U * 0.08, U * 0.08, U * 0.08,
      { light: '#FF9A8A', mid: '#E53935', dark: '#B71C1C', stitch: 'rgba(170,50,50,0.6)' }, { fur: U * 0.02 })
    // 腰带 + 宝石扣
    ctx.fillStyle = '#7143A3'
    ctx.beginPath()
    safeRoundRect(ctx, -bodyW * 0.92, bodyCY + U * 0.36, bodyW * 1.84, U * 0.16, U * 0.06)
    ctx.fill()
    plushBall(ctx, 0, bodyCY + U * 0.44, U * 0.11, U * 0.11,
      { light: '#FF9A8A', mid: '#E53935', dark: '#B71C1C', stitch: 'rgba(170,50,50,0.6)' }, { fur: U * 0.03 })
  }
  if (type === 'imp') {
    // 连帽衫袋鼠兜 + 抽绳
    feltPatch(ctx, 0, bodyCY + U * 0.26, U * 0.44, U * 0.3, '#24938B', 'rgba(240,255,250,0.75)', 0)
    for (const s of [-1, 1]) {
      stitchLine(ctx, s * U * 0.12, bodyCY - U * 0.42, s * U * 0.16, bodyCY - U * 0.18, '#FFF6E3', U * 0.05)
      plushBall(ctx, s * U * 0.16, bodyCY - U * 0.15, U * 0.045, U * 0.045,
        { light: '#FFE9A3', mid: '#FFCB47', dark: '#C08A0D', stitch: 'rgba(180,135,40,0.6)' }, { fur: U * 0.015 })
    }
    // 围巾圈（脖子一圈红）
    plushBall(ctx, 0, bodyCY - U * 0.5, U * 0.34, U * 0.14,
      { light: '#FF9A8A', mid: '#E05252', dark: '#B03333', stitch: 'rgba(170,60,60,0.6)' })
  }

  // 手臂（行走摆臂：pose 决定哪侧抬起）+ 毛绒手；粗细按体型
  const armRX = type === 'football' ? 0.25 : type === 'imp' ? 0.16 : 0.2
  const handPos: { x: number; y: number }[] = []
  for (const s of [-1, 1]) {
    const swing = ((s === 1) === (pose === 0) ? 0.34 : -0.12)
    const armX = s * (bodyW * 0.94)
    const armY = bodyCY - U * 0.18
    ctx.save()
    ctx.translate(armX, armY)
    ctx.rotate(s * (0.55 + swing))
    plushBall(ctx, 0, U * 0.24, U * armRX, U * 0.33, suit)
    if (type === 'football') {
      // 袖口白条纹
      stitchLine(ctx, -U * armRX * 0.8, U * 0.4, U * armRX * 0.8, U * 0.4, 'rgba(255,246,227,0.95)', U * 0.07)
    }
    ctx.restore()
    const hx = armX + Math.sin(s * (0.55 + swing)) * U * 0.44
    const hy = armY + Math.cos(s * (0.55 + swing)) * U * 0.44
    handPos.push({ x: hx, y: hy })
    // 袖口奶油圈（手臂与手衔接更自然）
    plushBall(ctx, armX + Math.sin(s * (0.55 + swing)) * U * 0.36, armY + Math.cos(s * (0.55 + swing)) * U * 0.36,
      U * 0.17, U * 0.15, { light: '#FFF9EC', mid: '#F3E4C0', dark: '#D8BE8E', stitch: 'rgba(190,160,110,0.6)' }, { fur: U * 0.04 })
    plushBall(ctx, hx, hy, U * 0.17, U * 0.16, skin)
    // 手指缝线
    stitchLine(ctx, hx - U * 0.07, hy + U * 0.05, hx - U * 0.07, hy + U * 0.13, skin.stitch, U * 0.035)
    stitchLine(ctx, hx + U * 0.05, hy + U * 0.06, hx + U * 0.05, hy + U * 0.14, skin.stitch, U * 0.035)
  }

  // 橄榄球宽肩垫（最壮剪影）
  if (type === 'football') {
    for (const s of [-1, 1]) {
      plushBall(ctx, s * U * 0.7, bodyCY - U * 0.36, U * 0.36, U * 0.27, suit)
      stitchEllipse(ctx, s * U * 0.7, bodyCY - U * 0.36, U * 0.26, U * 0.18, suit.stitch, U * 0.04)
      stitchLine(ctx, s * U * 0.46, bodyCY - U * 0.48, s * U * 0.94, bodyCY - U * 0.48, 'rgba(255,246,227,0.9)', U * 0.06)
    }
  }

  // 颈影（头与身体衔接）
  ctx.save()
  ctx.fillStyle = 'rgba(70,90,55,0.22)'
  ctx.beginPath()
  ctx.ellipse(0, headCY + headR * 0.92, headR * 0.62, U * 0.13, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
  // 头
  plushBall(ctx, 0, headCY, headR, headR * 0.96, skin)
  stitchEllipse(ctx, 0, headCY, headR * 0.84, headR * 0.8, skin.stitch, U * 0.042)
  // 耳朵（小鬼是帽子尖耳，头本身不露耳）
  if (type !== 'imp') {
    plushBall(ctx, -headR * 1.0, headCY + U * 0.08, U * 0.13, U * 0.17, skin)
    plushBall(ctx, headR * 1.0, headCY + U * 0.08, U * 0.13, U * 0.17, skin)
    feltBlush(ctx, -headR * 1.0, headCY + U * 0.08, U * 0.07, '255,170,185')
    feltBlush(ctx, headR * 1.0, headCY + U * 0.08, U * 0.07, '255,170,185')
  }
  // 脸颊小补丁（玩偶缝补感）
  if (type === 'bucket') {
    feltPatch(ctx, -headR * 0.66, headCY - U * 0.3, U * 0.2, U * 0.17, '#F2D8B8', 'rgba(170,135,90,0.8)', -0.3)
  }

  // 头饰（在脸之前画，道具不遮脸）
  drawHeadgear(ctx, type, U, headCY, headR)

  // 脸：每型专属表情
  drawFace(ctx, type, U, headCY, headR)

  // 僵尸王毛毡胡须（嘴下大白胡须）
  if (type === 'king') {
    const beard: PlushPalette = { light: '#FFFFFF', mid: '#EDE6DA', dark: '#C9BCA6', stitch: 'rgba(180,165,145,0.6)' }
    plushBall(ctx, -U * 0.2, headCY + U * 0.46, U * 0.17, U * 0.15, beard)
    plushBall(ctx, U * 0.2, headCY + U * 0.46, U * 0.17, U * 0.15, beard)
    plushBall(ctx, 0, headCY + U * 0.56, U * 0.19, U * 0.17, beard)
    stitchLine(ctx, -U * 0.3, headCY + U * 0.52, -U * 0.08, headCY + U * 0.66, beard.stitch, U * 0.035)
    stitchLine(ctx, U * 0.3, headCY + U * 0.52, U * 0.08, headCY + U * 0.66, beard.stitch, U * 0.035)
  }
  // 舞王手杖（金球头）
  if (type === 'dancer') {
    const cx0 = U * 0.95
    ctx.save()
    ctx.strokeStyle = '#4A3423'
    ctx.lineWidth = U * 0.07
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(cx0, U * 0.08)
    ctx.lineTo(cx0 + U * 0.05, U * 1.06)
    ctx.stroke()
    ctx.restore()
    plushBall(ctx, cx0, U * 0.0, U * 0.12, U * 0.12,
      { light: '#FFE9A3', mid: '#FFCB47', dark: '#C08A0D', stitch: 'rgba(180,135,40,0.6)' }, { fur: U * 0.03 })
    stitchLine(ctx, cx0 - U * 0.05, U * 0.2, cx0 + U * 0.07, U * 0.2, '#E05252', U * 0.05)
  }
  // 僵尸王权杖（右手侧，金杆红宝石球）
  if (type === 'king') {
    const hand = handPos[1]
    const topX = hand.x + U * 0.16
    const topY = hand.y - U * 0.62
    ctx.save()
    ctx.strokeStyle = '#C08A0D'
    ctx.lineWidth = U * 0.075
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(hand.x + U * 0.02, hand.y + U * 0.34)
    ctx.lineTo(topX, topY + U * 0.14)
    ctx.stroke()
    ctx.restore()
    plushBall(ctx, topX, topY, U * 0.17, U * 0.17,
      { light: '#FF9A8A', mid: '#E53935', dark: '#B71C1C', stitch: 'rgba(170,50,50,0.6)' }, { fur: U * 0.04 })
    // 权杖小皇冠尖
    const gold: PlushPalette = { light: '#FFE9A3', mid: '#FFCB47', dark: '#C08A0D', stitch: 'rgba(180,135,40,0.6)' }
    for (const dx of [-0.11, 0, 0.11]) {
      feltTriangle(ctx, topX + U * (dx - 0.05), topY - U * 0.13, topX + U * (dx + 0.05), topY - U * 0.13, topX + U * dx, topY - U * 0.27, gold)
    }
    plushBall(ctx, hand.x, hand.y, U * 0.15, U * 0.14, skin) // 手握住杖杆
  }
  ctx.restore()
}

/** 每型专属表情：眉形 / 眼睛 / 嘴 / 腮红各不同 */
function drawFace(ctx: Ctx2D, type: ZombieType, U: number, headCY: number, headR: number) {
  const eyeDX = headR * 0.38
  const eyeY = headCY - U * 0.08
  const brow = '#4A5A3A'
  const mouth = '#5A3A2A'
  const tooth = { light: '#FFFFFF', mid: '#FFF6E3', dark: '#E8D8B8', stitch: 'rgba(180,160,120,0.6)' }
  feltBlush(ctx, -headR * 0.72, headCY + U * 0.24, U * 0.17)
  feltBlush(ctx, headR * 0.72, headCY + U * 0.24, U * 0.17)

  if (type === 'bucket') {
    // 憨厚斗鸡眼：一眼大一眼小，眉毛一高一低，咧嘴单牙 + 雀斑
    stitchLine(ctx, -eyeDX - U * 0.18, eyeY - U * 0.34, -eyeDX + U * 0.14, eyeY - U * 0.3, brow, U * 0.055)
    stitchLine(ctx, eyeDX - U * 0.12, eyeY - U * 0.22, eyeDX + U * 0.18, eyeY - U * 0.28, brow, U * 0.055)
    buttonEye(ctx, -eyeDX, eyeY, U * 0.16)
    buttonEye(ctx, eyeDX, eyeY + U * 0.03, U * 0.105)
    ctx.fillStyle = 'rgba(150,110,70,0.75)'
    for (const [fx, fy] of [[-0.52, 0.14], [-0.42, 0.2], [0.46, 0.16], [0.56, 0.1]] as const) {
      ctx.beginPath()
      ctx.arc(fx * U, headCY + fy * U, U * 0.028, 0, Math.PI * 2)
      ctx.fill()
    }
    stitchArc(ctx, U * 0.03, headCY + U * 0.16, U * 0.3, Math.PI * 0.08, Math.PI * 0.85, mouth, U * 0.055)
    feltTriangle(ctx, -U * 0.05, headCY + U * 0.4, U * 0.11, headCY + U * 0.4, U * 0.03, headCY + U * 0.58, tooth)
  } else if (type === 'imp') {
    // 坏笑：斜挑眉、眼神瞟向一侧、歪嘴露小虎牙
    stitchLine(ctx, -eyeDX - U * 0.2, eyeY - U * 0.24, -eyeDX + U * 0.16, eyeY - U * 0.36, brow, U * 0.06)
    stitchLine(ctx, eyeDX - U * 0.16, eyeY - U * 0.36, eyeDX + U * 0.2, eyeY - U * 0.24, brow, U * 0.06)
    buttonEye(ctx, -eyeDX + U * 0.04, eyeY, U * 0.145)
    buttonEye(ctx, eyeDX + U * 0.04, eyeY, U * 0.145)
    ctx.save()
    ctx.strokeStyle = mouth
    ctx.lineWidth = U * 0.055
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.arc(U * 0.06, headCY + U * 0.22, U * 0.26, Math.PI * 0.15, Math.PI * 0.95)
    ctx.stroke()
    ctx.restore()
    // 小虎牙（嘴角下垂尖牙）
    feltTriangle(ctx, U * 0.2, headCY + U * 0.34, U * 0.34, headCY + U * 0.3, U * 0.27, headCY + U * 0.52, tooth)
  } else if (type === 'football') {
    // 咬牙用力：陡凶眉、小眼、龇牙格栅嘴
    stitchLine(ctx, -eyeDX - U * 0.22, eyeY - U * 0.34, -eyeDX + U * 0.16, eyeY - U * 0.13, brow, U * 0.07)
    stitchLine(ctx, eyeDX + U * 0.22, eyeY - U * 0.34, eyeDX - U * 0.16, eyeY - U * 0.13, brow, U * 0.07)
    buttonEye(ctx, -eyeDX, eyeY + U * 0.02, U * 0.115)
    buttonEye(ctx, eyeDX, eyeY + U * 0.02, U * 0.115)
    // 龇牙嘴（白牙排 + 竖缝）
    ctx.save()
    ctx.fillStyle = '#FFF6E3'
    ctx.strokeStyle = mouth
    ctx.lineWidth = U * 0.04
    ctx.beginPath()
    safeRoundRect(ctx, -U * 0.24, headCY + U * 0.3, U * 0.48, U * 0.17, U * 0.06)
    ctx.fill()
    ctx.stroke()
    ctx.strokeStyle = 'rgba(120,90,70,0.8)'
    ctx.lineWidth = U * 0.03
    for (const dx of [-0.12, 0, 0.12]) {
      ctx.beginPath()
      ctx.moveTo(dx * U, headCY + U * 0.31)
      ctx.lineTo(dx * U, headCY + U * 0.46)
      ctx.stroke()
    }
    ctx.beginPath()
    ctx.moveTo(-U * 0.23, headCY + U * 0.385)
    ctx.lineTo(U * 0.23, headCY + U * 0.385)
    ctx.stroke()
    ctx.restore()
  } else if (type === 'dancer') {
    // 眨眼吐舌：左眼眨成弧、右眼纽扣、陶醉笑 + 舌头
    stitchArc(ctx, -eyeDX, eyeY - U * 0.02, U * 0.15, Math.PI * 1.08, Math.PI * 1.92, brow, U * 0.06)
    stitchLine(ctx, eyeDX - U * 0.14, eyeY - U * 0.3, eyeDX + U * 0.2, eyeY - U * 0.36, brow, U * 0.055)
    buttonEye(ctx, eyeDX, eyeY, U * 0.145)
    stitchArc(ctx, 0, headCY + U * 0.18, U * 0.28, Math.PI * 0.08, Math.PI * 0.92, mouth, U * 0.055)
    const tongue: PlushPalette = { light: '#FFB3B8', mid: '#FF7A85', dark: '#E05262', stitch: 'rgba(210,90,105,0.6)' }
    plushBall(ctx, U * 0.18, headCY + U * 0.48, U * 0.12, U * 0.17, tongue, { fur: U * 0.04 })
    stitchLine(ctx, U * 0.18, headCY + U * 0.4, U * 0.18, headCY + U * 0.58, 'rgba(210,90,105,0.8)', U * 0.035)
  } else {
    // 僵尸王：威严又萌——浓眉压眼、眼皮半垂、小嘴紧抿（胡须在嘴下另画）
    stitchLine(ctx, -eyeDX - U * 0.22, eyeY - U * 0.3, -eyeDX + U * 0.18, eyeY - U * 0.2, '#3A4A2A', U * 0.075)
    stitchLine(ctx, eyeDX + U * 0.22, eyeY - U * 0.3, eyeDX - U * 0.18, eyeY - U * 0.2, '#3A4A2A', U * 0.075)
    buttonEye(ctx, -eyeDX, eyeY + U * 0.03, U * 0.125)
    buttonEye(ctx, eyeDX, eyeY + U * 0.03, U * 0.125)
    // 半垂眼皮（肤色弧盖住眼睛上缘）
    ctx.save()
    ctx.fillStyle = SKIN.king.mid
    for (const s of [-1, 1]) {
      ctx.beginPath()
      ctx.ellipse(s * eyeDX, eyeY - U * 0.045, U * 0.14, U * 0.07, 0, Math.PI, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
    stitchArc(ctx, 0, headCY + U * 0.34, U * 0.16, Math.PI * 0.2, Math.PI * 0.8, mouth, U * 0.055)
  }
}

function drawHeadgear(ctx: Ctx2D, type: ZombieType, U: number, headCY: number, headR: number) {
  if (type === 'bucket') {
    // 铁桶歪戴：倾斜 + 提手 + 铆钉 + 凹痕 + 黄黑警示条
    const bucket: PlushPalette = { light: '#D8DEE8', mid: '#9AA8BC', dark: '#66788E', stitch: 'rgba(90,105,130,0.65)' }
    ctx.save()
    ctx.translate(U * 0.04, headCY - headR * 0.98)
    ctx.rotate(-0.14)
    // 提手（桶顶弧形铁丝）
    ctx.save()
    ctx.strokeStyle = '#7A889C'
    ctx.lineWidth = U * 0.05
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.arc(0, -U * 0.34, U * 0.42, Math.PI * 1.12, Math.PI * 1.88)
    ctx.stroke()
    ctx.restore()
    furEdge(ctx, 0, -U * 0.08, U * 0.68, U * 0.42, bucket.mid, U * 0.08)
    const g = ctx.createLinearGradient(-U * 0.68, 0, U * 0.68, 0)
    g.addColorStop(0, bucket.light)
    g.addColorStop(0.5, bucket.mid)
    g.addColorStop(1, bucket.dark)
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.moveTo(-U * 0.7, U * 0.3)
    ctx.lineTo(-U * 0.57, -U * 0.42)
    ctx.quadraticCurveTo(0, -U * 0.57, U * 0.57, -U * 0.42)
    ctx.lineTo(U * 0.7, U * 0.3)
    ctx.quadraticCurveTo(0, U * 0.45, -U * 0.7, U * 0.3)
    ctx.closePath()
    ctx.fill()
    // 黄黑警示条（桶口一圈斜纹）
    ctx.save()
    ctx.beginPath()
    ctx.moveTo(-U * 0.7, U * 0.3)
    ctx.lineTo(-U * 0.665, U * 0.1)
    ctx.quadraticCurveTo(0, U * 0.24, U * 0.665, U * 0.1)
    ctx.lineTo(U * 0.7, U * 0.3)
    ctx.quadraticCurveTo(0, U * 0.45, -U * 0.7, U * 0.3)
    ctx.closePath()
    ctx.clip()
    ctx.fillStyle = '#FFCB47'
    ctx.fillRect(-U * 0.72, U * 0.05, U * 1.44, U * 0.42)
    ctx.fillStyle = '#34343F'
    for (let i = -4; i < 5; i++) {
      ctx.save()
      ctx.translate(i * U * 0.19, U * 0.26)
      ctx.rotate(0.6)
      ctx.fillRect(-U * 0.045, -U * 0.22, U * 0.09, U * 0.44)
      ctx.restore()
    }
    ctx.restore()
    stitchLine(ctx, -U * 0.6, -U * 0.28, U * 0.6, -U * 0.28, bucket.stitch, U * 0.045)
    // 铆钉
    ctx.fillStyle = '#5A6A80'
    for (const dx of [-0.5, -0.25, 0, 0.25, 0.5]) {
      ctx.beginPath()
      ctx.arc(dx * U, -U * 0.36, U * 0.035, 0, Math.PI * 2)
      ctx.fill()
    }
    // 凹痕（暗椭圆 + 缝线）
    ctx.fillStyle = 'rgba(90,105,130,0.45)'
    ctx.beginPath()
    ctx.ellipse(U * 0.32, -U * 0.1, U * 0.17, U * 0.12, 0.4, 0, Math.PI * 2)
    ctx.fill()
    stitchEllipse(ctx, U * 0.32, -U * 0.1, U * 0.17, U * 0.12, bucket.stitch, U * 0.035)
    ctx.fillStyle = 'rgba(255,255,255,0.4)'
    ctx.beginPath()
    ctx.ellipse(-U * 0.36, -U * 0.12, U * 0.13, U * 0.3, 0.22, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  } else if (type === 'imp') {
    // 尖耳连帽衫帽兜：两只尖耳 + 粉内耳 + 帽尖绒球
    const hood: PlushPalette = { light: '#5FC4BA', mid: '#2FA8A0', dark: '#1E7A74', stitch: 'rgba(30,115,110,0.65)' }
    // 尖耳（帽兜之后探出）
    for (const s of [-1, 1]) {
      feltTriangle(ctx, s * headR * 0.62, headCY - headR * 0.78, s * headR * 1.06, headCY - headR * 0.52, s * headR * 0.98, headCY - headR * 1.28, hood)
      feltTriangle(ctx, s * headR * 0.78, headCY - headR * 0.74, s * headR * 0.98, headCY - headR * 0.6, s * headR * 0.94, headCY - headR * 1.08,
        { light: '#FFC9D4', mid: '#FF9AB0', dark: '#E0527A', stitch: 'rgba(210,100,135,0.6)' })
    }
    ctx.save()
    ctx.beginPath()
    ctx.ellipse(0, headCY - U * 0.1, headR * 1.14, headR * 1.04, 0, Math.PI * 1.02, Math.PI * 1.98)
    ctx.quadraticCurveTo(headR * 0.92, headCY - headR * 0.2, headR * 0.88, headCY + U * 0.12)
    ctx.quadraticCurveTo(0, headCY - headR * 0.54, -headR * 0.88, headCY + U * 0.12)
    ctx.quadraticCurveTo(-headR * 0.92, headCY - headR * 0.2, -headR * 1.14, headCY - U * 0.1)
    ctx.closePath()
    const g = ctx.createRadialGradient(-headR * 0.4, headCY - headR * 0.9, 4, 0, headCY - U * 0.2, headR * 1.5)
    g.addColorStop(0, hood.light)
    g.addColorStop(0.6, hood.mid)
    g.addColorStop(1, hood.dark)
    ctx.fillStyle = g
    ctx.fill()
    ctx.restore()
    furEdge(ctx, 0, headCY - U * 0.34, headR * 1.08, headR * 0.72, hood.mid, U * 0.08, 56)
    // 帽沿奶油滚边
    stitchArc(ctx, 0, headCY - U * 0.06, headR * 0.94, Math.PI * 1.12, Math.PI * 1.88, 'rgba(255,246,227,0.9)', U * 0.06)
    plushBall(ctx, U * 0.34, headCY - headR * 1.16, U * 0.14, U * 0.14,
      { light: '#FF9A8A', mid: '#E05252', dark: '#B03333', stitch: 'rgba(170,60,60,0.6)' }, { fur: U * 0.06 })
  } else if (type === 'football') {
    // 头盔：中线条纹 + 耳罩孔 + 面罩格栅 + 下巴带
    const helmet: PlushPalette = { light: '#F28A72', mid: '#E0523C', dark: '#B03324', stitch: 'rgba(150,50,38,0.65)' }
    ctx.save()
    ctx.beginPath()
    ctx.ellipse(0, headCY - U * 0.06, headR * 1.12, headR * 1.04, 0, Math.PI * 1.0, Math.PI * 2.0)
    ctx.quadraticCurveTo(0, headCY - headR * 0.42, -headR * 1.12, headCY - U * 0.06)
    ctx.closePath()
    const g = ctx.createRadialGradient(-headR * 0.45, headCY - headR * 0.95, 4, 0, headCY - U * 0.2, headR * 1.55)
    g.addColorStop(0, helmet.light)
    g.addColorStop(0.6, helmet.mid)
    g.addColorStop(1, helmet.dark)
    ctx.fillStyle = g
    ctx.fill()
    ctx.restore()
    furEdge(ctx, 0, headCY - U * 0.42, headR * 1.07, headR * 0.66, helmet.mid, U * 0.08, 56)
    // 白中线贴片（更宽更醒目）+ 两侧细线
    ctx.fillStyle = '#FFF6E3'
    ctx.beginPath()
    ctx.ellipse(0, headCY - headR * 0.9, U * 0.12, headR * 0.38, 0, 0, Math.PI * 2)
    ctx.fill()
    stitchLine(ctx, -U * 0.2, headCY - headR * 1.02, -U * 0.24, headCY - headR * 0.6, 'rgba(255,246,227,0.85)', U * 0.05)
    stitchLine(ctx, U * 0.2, headCY - headR * 1.02, U * 0.24, headCY - headR * 0.6, 'rgba(255,246,227,0.85)', U * 0.05)
    // 耳罩 + 耳孔
    for (const s of [-1, 1]) {
      plushBall(ctx, s * headR * 1.04, headCY + U * 0.04, U * 0.16, U * 0.22, helmet)
      ctx.fillStyle = 'rgba(120,40,30,0.85)'
      ctx.beginPath()
      ctx.arc(s * headR * 1.04, headCY + U * 0.04, U * 0.055, 0, Math.PI * 2)
      ctx.fill()
    }
    // 面罩（粗格栅，嘴前不遮眼）
    ctx.save()
    ctx.strokeStyle = 'rgba(240,235,220,0.95)'
    ctx.lineWidth = U * 0.06
    ctx.lineCap = 'round'
    for (const dx of [-0.3, 0.3]) {
      ctx.beginPath()
      ctx.moveTo(dx * U, headCY + U * 0.3)
      ctx.lineTo(dx * U, headCY + U * 0.56)
      ctx.stroke()
    }
    ctx.beginPath()
    ctx.moveTo(-U * 0.38, headCY + U * 0.56)
    ctx.lineTo(U * 0.38, headCY + U * 0.56)
    ctx.stroke()
    ctx.restore()
    // 下巴带
    stitchArc(ctx, 0, headCY + U * 0.18, headR * 0.82, Math.PI * 0.25, Math.PI * 0.75, 'rgba(255,246,227,0.9)', U * 0.05)
  } else if (type === 'dancer') {
    // 礼帽歪戴：紫帽带 + 音符帽针 + 帽檐
    const hat: PlushPalette = { light: '#5A5A6E', mid: '#34343F', dark: '#1C1C24', stitch: 'rgba(120,120,145,0.65)' }
    ctx.save()
    ctx.translate(U * 0.08, headCY - headR * 0.84)
    ctx.rotate(0.15)
    furEdge(ctx, 0, -U * 0.28, U * 0.44, U * 0.4, hat.mid, U * 0.07, 56)
    const g = ctx.createLinearGradient(-U * 0.44, 0, U * 0.44, 0)
    g.addColorStop(0, hat.light)
    g.addColorStop(0.5, hat.mid)
    g.addColorStop(1, hat.dark)
    ctx.fillStyle = g
    ctx.beginPath()
    safeRoundRect(ctx, -U * 0.44, -U * 0.7, U * 0.88, U * 0.76, U * 0.1)
    ctx.fill()
    // 帽顶高光
    ctx.fillStyle = 'rgba(255,255,255,0.18)'
    ctx.beginPath()
    ctx.ellipse(-U * 0.18, -U * 0.42, U * 0.12, U * 0.24, 0.15, 0, Math.PI * 2)
    ctx.fill()
    // 红帽带（与领结呼应）
    ctx.fillStyle = '#E05252'
    ctx.fillRect(-U * 0.44, -U * 0.18, U * 0.88, U * 0.17)
    stitchLine(ctx, -U * 0.44, -U * 0.1, U * 0.44, -U * 0.1, 'rgba(255,220,200,0.85)', U * 0.04)
    // 音符帽针
    ctx.fillStyle = '#FFCB47'
    ctx.beginPath()
    ctx.ellipse(U * 0.26, -U * 0.08, U * 0.07, U * 0.055, -0.3, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillRect(U * 0.31, -U * 0.3, U * 0.04, U * 0.22)
    // 帽檐
    plushBall(ctx, 0, U * 0.1, U * 0.74, U * 0.15, hat, { fur: U * 0.05 })
    ctx.restore()
  } else if (type === 'king') {
    // 大皇冠：高尖 + 尖顶金球 + 五宝石 + 白毛皮冠基
    const gold: PlushPalette = { light: '#FFE9A3', mid: '#FFCB47', dark: '#C08A0D', stitch: 'rgba(180,135,40,0.65)' }
    ctx.save()
    ctx.translate(0, headCY - headR * 0.9)
    ctx.rotate(-0.05)
    furEdge(ctx, 0, -U * 0.2, U * 0.62, U * 0.34, gold.mid, U * 0.07, 56)
    const g = ctx.createLinearGradient(-U * 0.62, 0, U * 0.62, 0)
    g.addColorStop(0, gold.light)
    g.addColorStop(0.5, gold.mid)
    g.addColorStop(1, gold.dark)
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.moveTo(-U * 0.62, U * 0.18)
    ctx.lineTo(-U * 0.62, -U * 0.36)
    ctx.lineTo(-U * 0.34, -U * 0.1)
    ctx.lineTo(-U * 0.16, -U * 0.52)
    ctx.lineTo(0, -U * 0.14)
    ctx.lineTo(U * 0.16, -U * 0.52)
    ctx.lineTo(U * 0.34, -U * 0.1)
    ctx.lineTo(U * 0.62, -U * 0.36)
    ctx.lineTo(U * 0.62, U * 0.18)
    ctx.quadraticCurveTo(0, U * 0.32, -U * 0.62, U * 0.18)
    ctx.closePath()
    ctx.fill()
    // 尖顶金球
    for (const [dx, dy] of [[-0.62, -0.42], [-0.16, -0.58], [0.16, -0.58], [0.62, -0.42]] as const) {
      plushBall(ctx, dx * U, dy * U, U * 0.075, U * 0.075, gold, { fur: U * 0.025 })
    }
    stitchLine(ctx, -U * 0.58, U * 0.02, U * 0.58, U * 0.02, gold.stitch, U * 0.04)
    const gems: PlushPalette[] = [
      { light: '#B8F0C0', mid: '#4CAF6E', dark: '#2E7D4F', stitch: 'rgba(70,150,100,0.6)' },
      { light: '#9ADCF2', mid: '#42A5D4', dark: '#2478A8', stitch: 'rgba(60,140,190,0.6)' },
      { light: '#FF9A8A', mid: '#E53935', dark: '#B71C1C', stitch: 'rgba(170,50,50,0.6)' },
      { light: '#9ADCF2', mid: '#42A5D4', dark: '#2478A8', stitch: 'rgba(60,140,190,0.6)' },
      { light: '#B8F0C0', mid: '#4CAF6E', dark: '#2E7D4F', stitch: 'rgba(70,150,100,0.6)' },
    ]
    gems.forEach((gem, i) => {
      const r = i === 2 ? 0.11 : 0.08
      plushBall(ctx, (i - 2) * U * 0.26, -U * 0.1, U * r, U * r, gem, { fur: U * 0.025 })
    })
    // 白毛皮冠基（与披风毛边呼应）
    const furTrim: PlushPalette = { light: '#FFFFFF', mid: '#EDE6DA', dark: '#C9BCA6', stitch: 'rgba(180,165,145,0.6)' }
    for (let i = -3; i <= 3; i++) {
      plushBall(ctx, i * U * 0.18, U * 0.2, U * 0.11, U * 0.1, furTrim, { fur: U * 0.05 })
    }
    ctx.restore()
  }
}
