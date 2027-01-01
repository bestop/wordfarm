// src/game/renderer.ts - Canvas 2D 渲染器（v108 场景美术大升级）
//   · 场景：棋盘割草纹 + 草叶/花丛纹理 + 右侧土路 + 左侧小屋立面 + 树篱远景
//   · 角色：僵尸按格高放大与植物同体量、行走双帧摆臂迈步；植物呼吸挤压动画
//   · 氛围：漂移云朵 / 蝴蝶 / 花粉光点 / 暖阳辉光（动态层，背景仍离屏缓存）
// 移植自微信小程序端 renderer.js + zombiePainter.js 的核心策略:
//   · 背景离屏缓存（尺寸变化才重建）  · 僵尸离屏精灵（每类型一次绘制，超采样高清化）
//   · 植物/僵尸阵营区分：植物白描边亮高光 vs 僵尸暗描边哑光
//   · 类型受击特效（星芒火花/锈屑/尘土/漆屑/音符）· 受击弹跳 / 死亡渐隐 / 摇摆动画
//   · 整帧 try-catch + 逐实体隔离

import { GRID, ZOMBIE_TYPES, PLANT_TYPES, type ZombieType } from './constants'
import type { EnginePlant, EngineZombie, GameEngine, SunOrb } from './engine'
import { Pen, starShape, type Ctx2D } from './painters/tokens'
import { renderZombieToOffscreen, type ZombieSprite } from './painters/zombiePainter'
import { drawPlantArt, drawCuteFace } from './painters/plantPainter'
import { plushBall, stitchEllipse, plushSeed } from './painters/plush'
import { currentZombieSkin } from './zombieSkin'

// ============ 马卡龙色板 ============
const C = {
  skyTop: '#7FD4F2',
  skyBottom: '#DFF6FE',
  hillFar: '#A8D97E',
  hillNear: '#8CCB5E',
  stripeA: '#A9DE74', // 棋盘割草·亮格
  stripeB: '#93D15F', // 棋盘割草·暗格
  gridLine: 'rgba(255,255,255,0.20)',
  dirt: '#DCBE8E',
  dirtDark: '#C4A26E',
  hedgeDark: '#5FA84C',
  hedgeLight: '#7CC45F',
}

/** 确定性伪随机（背景纹理每次重建一致，不闪烁） */
function seeded(seed: number) {
  let a = seed >>> 0
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

interface BgCache {
  canvas: OffscreenCanvas | HTMLCanvasElement
  key: string
}

let bgCache: BgCache | null = null

function makeCanvas(w: number, h: number): OffscreenCanvas | HTMLCanvasElement {
  if (typeof OffscreenCanvas !== 'undefined') {
    try {
      return new OffscreenCanvas(w, h)
    } catch { /* fallback */ }
  }
  const el = document.createElement('canvas')
  el.width = w
  el.height = h
  return el
}

// ============ 僵尸离屏精灵缓存（每类型 × dpr 一次绘制） ============
const spriteCache = new Map<string, ZombieSprite>()

function getZombieSprite(type: ZombieType, dpr: number, pose: 0 | 1 = 0): ZombieSprite | null {
  const style = currentZombieSkin()
  const key = `${type}@${Math.max(1, Math.round(dpr * 2))}p${pose}-${style}`
  const hit = spriteCache.get(key)
  if (hit) return hit
  const spr = renderZombieToOffscreen(type, dpr, ZOMBIE_TYPES[type].color, pose, style)
  if (!spr) return null
  spriteCache.set(key, spr)
  return spr
}

// ============ 背景离屏缓存（v108 农场场景） ============
function buildBackground(engine: GameEngine, dpr: number) {
  const W = engine.layout.left + engine.layout.width + 10
  const H = engine.layout.top + engine.layout.height + 10
  const key = `${Math.round(W)}x${Math.round(H)}x${dpr}`
  if (bgCache && bgCache.key === key) return bgCache.canvas
  const cv = makeCanvas(Math.ceil(W * dpr), Math.ceil(H * dpr))
  const ctx = cv.getContext('2d') as Ctx2D | null
  if (!ctx) return null
  ctx.scale(dpr, dpr)
  const { left, top, width, height, cellW, cellH } = engine.layout
  const rand = seeded(20261229)

  // ---- 天空（顶部条带 + 向草坪过渡）----
  const sky = ctx.createLinearGradient(0, 0, 0, top + 46)
  sky.addColorStop(0, C.skyTop)
  sky.addColorStop(1, C.skyBottom)
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, W, top + 46)

  // 太阳 + 暖辉（右上）
  const sunX = W - 64
  const sunY = Math.max(26, top * 0.9)
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 130)
  glow.addColorStop(0, 'rgba(255,236,160,0.85)')
  glow.addColorStop(0.35, 'rgba(255,224,130,0.35)')
  glow.addColorStop(1, 'rgba(255,224,130,0)')
  ctx.fillStyle = glow
  ctx.fillRect(sunX - 130, sunY - 130, 260, 260)
  ctx.fillStyle = '#FFE082'
  ctx.beginPath()
  ctx.arc(sunX, sunY, 21, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = 'rgba(255,193,7,0.75)'
  ctx.lineWidth = 3
  ctx.lineCap = 'round'
  for (let i = 0; i < 8; i++) {
    const a = (Math.PI * 2 * i) / 8 + 0.4
    ctx.beginPath()
    ctx.moveTo(sunX + Math.cos(a) * 27, sunY + Math.sin(a) * 27)
    ctx.lineTo(sunX + Math.cos(a) * 35, sunY + Math.sin(a) * 35)
    ctx.stroke()
  }
  ctx.lineCap = 'butt'

  // ---- 远山 + 树篱远景（压在草坪顶边，营造景深）----
  ctx.fillStyle = C.hillFar
  ctx.beginPath()
  ctx.moveTo(0, top + 16)
  ctx.quadraticCurveTo(W * 0.22, top - 12, W * 0.48, top + 10)
  ctx.quadraticCurveTo(W * 0.74, top - 8, W, top + 14)
  ctx.lineTo(W, top + 34)
  ctx.lineTo(0, top + 34)
  ctx.fill()

  // ---- 草坪棋盘割草纹（双向棋盘 + 车道景深明暗）----
  for (let lane = 0; lane < GRID.ROWS; lane++) {
    for (let col = 0; col < GRID.COLS; col++) {
      ctx.fillStyle = (lane + col) % 2 === 0 ? C.stripeA : C.stripeB
      ctx.fillRect(left + col * cellW, top + lane * cellH, cellW + 1, cellH + 1)
    }
    // 车道景深：上行偏冷暗、下行偏暖亮
    ctx.fillStyle = lane === 0 ? 'rgba(46,110,60,0.10)' : lane === GRID.ROWS - 1 ? 'rgba(255,240,170,0.10)' : 'rgba(255,255,255,0)'
    ctx.fillRect(left, top + lane * cellH, width, cellH)
    // 每行顶部柔和投影（行间层次）
    const laneShade = ctx.createLinearGradient(0, top + lane * cellH, 0, top + lane * cellH + 14)
    laneShade.addColorStop(0, 'rgba(56,120,50,0.16)')
    laneShade.addColorStop(1, 'rgba(56,120,50,0)')
    ctx.fillStyle = laneShade
    ctx.fillRect(left, top + lane * cellH, width, 14)
  }
  // 左侧小屋前草地 + 底部草地
  ctx.fillStyle = C.hillNear
  ctx.fillRect(0, top + 18, left, height)
  ctx.fillRect(0, top + height, W, H - top - height)

  // ---- 右侧土路（僵尸来向：踩出的土道 + 石子 + 脚印）----
  const roadW = Math.min(cellW * 0.62, 110)
  const roadX = left + width - roadW
  const roadGrad = ctx.createLinearGradient(roadX, 0, left + width, 0)
  roadGrad.addColorStop(0, 'rgba(220,190,142,0)')
  roadGrad.addColorStop(0.35, 'rgba(220,190,142,0.62)')
  roadGrad.addColorStop(1, C.dirt)
  ctx.fillStyle = roadGrad
  ctx.beginPath()
  ctx.moveTo(roadX + 14, top)
  for (let y = top; y <= top + height; y += 26) {
    ctx.lineTo(roadX + 10 + Math.sin(y * 0.05) * 7, y)
  }
  ctx.lineTo(left + width, top + height)
  ctx.lineTo(left + width, top)
  ctx.closePath()
  ctx.fill()
  // 每条车道向左延伸的踩踏痕
  for (let lane = 0; lane < GRID.ROWS; lane++) {
    const cy = top + lane * cellH + cellH * 0.72
    const streak = ctx.createLinearGradient(left + width - cellW * 1.6, 0, left + width, 0)
    streak.addColorStop(0, 'rgba(196,162,110,0)')
    streak.addColorStop(1, 'rgba(196,162,110,0.30)')
    ctx.fillStyle = streak
    ctx.beginPath()
    ctx.ellipse(left + width - cellW * 0.8, cy, cellW * 0.8, cellH * 0.16, 0, 0, Math.PI * 2)
    ctx.fill()
  }
  // 土路左缘草簇侵入（过渡自然）
  ctx.strokeStyle = 'rgba(95,168,76,0.75)'
  ctx.lineWidth = 1.8
  ctx.lineCap = 'round'
  for (let i = 0; i < 26; i++) {
    const gy = top + rand() * height
    const gx = roadX + 6 + rand() * 22
    for (const dx of [-3, 0, 3]) {
      ctx.beginPath()
      ctx.moveTo(gx, gy)
      ctx.quadraticCurveTo(gx + dx * 0.6, gy - 4, gx + dx, gy - 6 - rand() * 4)
      ctx.stroke()
    }
  }
  ctx.lineCap = 'butt'
  // 石子与脚印
  for (let i = 0; i < 46; i++) {
    const sx = roadX + 18 + rand() * (roadW - 24)
    const sy = top + rand() * height
    ctx.fillStyle = rand() > 0.5 ? 'rgba(160,130,90,0.55)' : 'rgba(240,222,185,0.8)'
    ctx.beginPath()
    ctx.ellipse(sx, sy, 2 + rand() * 3.4, 1.4 + rand() * 2, rand() * 3, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.fillStyle = 'rgba(150,118,78,0.35)'
  for (let lane = 0; lane < GRID.ROWS; lane++) {
    for (let i = 0; i < 3; i++) {
      const fx = left + width - 16 - i * 26 - rand() * 8
      const fy = top + lane * cellH + cellH * 0.72 + (i % 2 === 0 ? -7 : 7)
      ctx.beginPath()
      ctx.ellipse(fx, fy, 6, 3.4, -0.25, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  // ---- 草叶纹理 + 花丛（种子随机，避开土路）----
  ctx.lineCap = 'round'
  for (let i = 0; i < 65; i++) {
    const gx = left + rand() * (width - roadW * 0.7)
    const gy = top + 8 + rand() * (height - 12)
    ctx.strokeStyle = rand() > 0.5 ? 'rgba(84,160,64,0.30)' : 'rgba(190,238,145,0.32)'
    ctx.lineWidth = 1.5
    for (const dx of [-3, 0, 3]) {
      const gl = 3.5 + rand() * 4
      ctx.beginPath()
      ctx.moveTo(gx + dx * 0.5, gy)
      ctx.quadraticCurveTo(gx + dx * 0.7, gy - gl * 0.6, gx + dx, gy - gl)
      ctx.stroke()
    }
  }
  ctx.lineCap = 'butt'
  const petalColors = ['#FFD54F', '#F8BBD0', '#FFFFFF', '#FFAB91']
  for (let i = 0; i < 5; i++) {
    const fx = left + 12 + rand() * (width - roadW - 24)
    const fy = top + 14 + rand() * (height - 24)
    const petal = petalColors[Math.floor(rand() * petalColors.length)]
    const s = 0.55 + rand() * 0.5
    ctx.fillStyle = petal
    for (let k = 0; k < 5; k++) {
      const a = (Math.PI * 2 * k) / 5
      ctx.beginPath()
      ctx.arc(fx + Math.cos(a) * 3.4 * s, fy + Math.sin(a) * 3.4 * s, 2.3 * s, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.fillStyle = '#FFB300'
    ctx.beginPath()
    ctx.arc(fx, fy, 1.9 * s, 0, Math.PI * 2)
    ctx.fill()
  }

  // ---- 柔和网格（弱化白线，靠棋盘纹分格）----
  ctx.strokeStyle = C.gridLine
  ctx.lineWidth = 1.5
  for (let lane = 0; lane <= GRID.ROWS; lane++) {
    ctx.beginPath()
    ctx.moveTo(left, top + lane * cellH)
    ctx.lineTo(left + width, top + lane * cellH)
    ctx.stroke()
  }
  for (let col = 0; col <= GRID.COLS; col++) {
    ctx.beginPath()
    ctx.moveTo(left + col * cellW, top)
    ctx.lineTo(left + col * cellW, top + height)
    ctx.stroke()
  }

  // ---- 树篱 + 圆树（顶边远景，压住草坪上沿）----
  const hedgeDarkPal = { light: '#8FCB74', mid: '#5FA34E', dark: '#40763A', stitch: '#35632F' }
  const hedgeLightPal = { light: '#C4ECA4', mid: '#8FD06B', dark: '#63AC4E', stitch: '#4E8A3E' }
  const bush = (bx: number, by: number, br: number, dark: boolean) => {
    const pal = dark ? hedgeDarkPal : hedgeLightPal
    plushSeed(2000 + Math.round(bx * 3 + by))
    for (const [ox, oy, orr] of [[-0.55, 0.12, 0.62], [0, -0.18, 0.78], [0.55, 0.12, 0.62], [0, 0.22, 0.7]] as const) {
      plushBall(ctx, bx + ox * br, by + oy * br, orr * br, orr * br * 0.92, pal, { fur: br * 0.1 })
    }
  }
  for (let x = left + 20; x < W - 6; x += 44 + rand() * 30) {
    bush(x, top + 4 + rand() * 9, 17 + rand() * 13, rand() > 0.5)
    if (rand() > 0.55) {
      ctx.fillStyle = rand() > 0.5 ? '#F8BBD0' : '#FFF59D'
      ctx.beginPath()
      ctx.arc(x + (rand() - 0.5) * 26, top + 2 + rand() * 12, 2.4, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  // 两棵圆树（左右角，树干 + 三层树冠 + 苹果点缀）
  const tree = (tx: number, ty: number, ts: number) => {
    ctx.fillStyle = '#8A6244'
    roundRect(ctx, tx - 4 * ts, ty - 26 * ts, 8 * ts, 30 * ts, 3 * ts)
    ctx.fill()
    bush(tx, ty - 44 * ts, 30 * ts, false)
    bush(tx - 16 * ts, ty - 30 * ts, 19 * ts, true)
    bush(tx + 16 * ts, ty - 30 * ts, 19 * ts, false)
    ctx.fillStyle = '#EF5350'
    for (let i = 0; i < 6; i++) {
      ctx.beginPath()
      ctx.arc(tx + (rand() - 0.5) * 44 * ts, ty - (26 + rand() * 34) * ts, 2.6 * ts, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  tree(W - 34, top + 26, 0.92)
  tree(left + 30, top + 22, 0.78)

  // ---- 左侧小屋立面静态部分（门叶由 render 每帧动态绘制）----
  drawHouseFrame(ctx, left, top, height, cellH)

  // ---- 奶油圆头篱笆（v112 与小屋饰边/毛绒风同色系：奶油桩 + 鼠尾草绿横梁 + 圆球柱头）----
  const picketRun = (y0: number, len: number) => {
    const ph = Math.min(27, cellH * 0.24)
    // 地面柔影
    ctx.fillStyle = 'rgba(80,120,60,0.18)'
    ctx.beginPath()
    ctx.ellipse(left + len / 2, y0 + ph + 3, len / 2, 4.5, 0, 0, Math.PI * 2)
    ctx.fill()
    // 横梁 ×2（鼠尾草绿，圆角）
    ctx.fillStyle = '#B7D3A8'
    roundRect(ctx, left - 4, y0 + ph * 0.32, len, 4.5, 2.25)
    ctx.fill()
    roundRect(ctx, left - 4, y0 + ph * 0.70, len, 4.5, 2.25)
    ctx.fill()
    // 圆头桩（奶油色，与小屋转角立柱同色；间距放宽更透气）
    for (let x = left + 2; x < left + len - 10; x += 24) {
      const pw = 12
      const grad = ctx.createLinearGradient(x, 0, x + pw, 0)
      grad.addColorStop(0, '#FFF9EC')
      grad.addColorStop(0.65, '#FBEED3')
      grad.addColorStop(1, '#EDD6AE')
      ctx.fillStyle = grad
      ctx.beginPath()
      ctx.moveTo(x, y0 + ph)
      ctx.lineTo(x, y0 + pw / 2)
      ctx.arc(x + pw / 2, y0 + pw / 2, pw / 2, Math.PI, 0)
      ctx.lineTo(x + pw, y0 + ph)
      ctx.closePath()
      ctx.fill()
      ctx.strokeStyle = 'rgba(190,155,105,0.28)'
      ctx.lineWidth = 1
      ctx.stroke()
    }
    // 末端立柱 + 圆球柱头（收尾不突兀）
    const postX = left + len - 9
    const postGrad = ctx.createLinearGradient(postX, 0, postX + 13, 0)
    postGrad.addColorStop(0, '#FFF9EC')
    postGrad.addColorStop(1, '#E8CEA4')
    ctx.fillStyle = postGrad
    roundRect(ctx, postX, y0 - 3, 13, ph + 3, 4)
    ctx.fill()
    ctx.strokeStyle = 'rgba(190,155,105,0.5)'
    ctx.lineWidth = 1
    roundRect(ctx, postX, y0 - 3, 13, ph + 3, 4)
    ctx.stroke()
    ctx.fillStyle = '#F28B82'
    ctx.beginPath()
    ctx.arc(postX + 6.5, y0 - 6, 5.5, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,0.55)'
    ctx.beginPath()
    ctx.arc(postX + 4.5, y0 - 8, 1.8, 0, Math.PI * 2)
    ctx.fill()
  }
  picketRun(top + 4, Math.min(cellW * 1.15, 190))
  picketRun(top + height - Math.min(27, cellH * 0.24) - 4, Math.min(cellW * 1.15, 190))

  // ---- 门前石板路（从木门踏入草坪）----
  const { gy: gateTopY, gateH: gateHH } = gateGeom(top, height, cellH)
  const pathY = gateTopY + gateHH * 0.82
  for (let i = 0; i < 3; i++) {
    const sx = left + 14 + i * (cellW * 0.24)
    const sy = pathY + Math.sin(i * 1.4) * 5
    const sr = 15 - i * 1.6
    ctx.fillStyle = 'rgba(90,110,70,0.25)'
    ctx.beginPath()
    ctx.ellipse(sx, sy + 3, sr, sr * 0.42, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#E7DFCE'
    ctx.beginPath()
    ctx.ellipse(sx, sy, sr, sr * 0.44, 0, 0, Math.PI * 2)
    ctx.fill()
  }

  // ---- 屋前花坛（小屋右缘土壤带 + 花丛）----
  const bedCols = ['#F48FB1', '#FFD54F', '#EF5350', '#BA68C8', '#FFFFFF']
  for (let i = 0; i < 5; i++) {
    const bx = left - 4 + (rand() - 0.5) * 7
    const by = top + height * 0.12 + rand() * height * 0.76
    ctx.fillStyle = '#6FB457'
    ctx.beginPath()
    ctx.arc(bx, by, 4.6, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = bedCols[Math.floor(rand() * bedCols.length)]
    ctx.beginPath()
    ctx.arc(bx, by - 2, 2.8, 0, Math.PI * 2)
    ctx.fill()
  }

  // ---- 右侧土路入口灌木丛（每车道洞口，僵尸从灌木里钻出）----
  for (let lane = 0; lane < GRID.ROWS; lane++) {
    const laneTop = top + lane * cellH
    const laneBot = laneTop + cellH
    const holeW = Math.min(cellW * 0.42, 58)
    const holeH = Math.min(cellH * 0.78, 96)
    const cx = left + width - holeW * 0.32
    const yBot = laneBot - 3
    const yTop = yBot - holeH
    // 地面柔影
    ctx.fillStyle = 'rgba(70,120,55,0.20)'
    ctx.beginPath()
    ctx.ellipse(cx - 6, yBot + 3, holeW * 0.85, 7, 0, 0, Math.PI * 2)
    ctx.fill()
    // 后层深绿大球（洞口背后，半出画）
    plushSeed(3000 + lane * 17)
    plushBall(ctx, cx + holeW * 0.42, yTop + holeH * 0.34, holeW * 0.62, holeH * 0.42, hedgeDarkPal, { fur: 5 })
    plushBall(ctx, cx + holeW * 0.3, yBot - holeH * 0.18, holeW * 0.55, holeH * 0.3, hedgeDarkPal, { fur: 5 })
    // 洞口（深绿拱形 + 土路微光）
    const hg = ctx.createLinearGradient(0, yTop, 0, yBot)
    hg.addColorStop(0, '#386E42')
    hg.addColorStop(0.7, '#2C5A34')
    hg.addColorStop(1, '#4A7040')
    ctx.fillStyle = hg
    ctx.beginPath()
    ctx.moveTo(cx - holeW / 2, yBot)
    ctx.lineTo(cx - holeW / 2, yTop + holeW / 2)
    ctx.arc(cx, yTop + holeW / 2, holeW / 2, Math.PI, 0)
    ctx.lineTo(cx + holeW / 2, yBot)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = 'rgba(220,190,142,0.38)'
    ctx.beginPath()
    ctx.ellipse(cx, yBot - 4, holeW * 0.34, 5.5, 0, 0, Math.PI * 2)
    ctx.fill()
    // 边缘叶簇框住拱门 + 两侧浅绿球
    plushSeed(3100 + lane * 23)
    const rim: Array<[number, number, number]> = [
      [-0.54, 0.74, 0.24], [-0.57, 0.4, 0.26], [-0.44, 0.1, 0.24], [-0.12, -0.04, 0.26],
      [0.24, 0.02, 0.24], [0.5, 0.24, 0.25], [0.55, 0.58, 0.24],
    ]
    for (const [fx, fy, fr] of rim) {
      const r = holeW * fr
      plushBall(ctx, cx + fx * holeW, yTop + fy * holeH, r, r * 0.92, hedgeLightPal, { fur: r * 0.18 })
    }
    // 点缀小花/浆果（每洞 1-2 处，克制）
    ctx.fillStyle = lane % 2 === 0 ? '#F8BBD0' : '#FFF59D'
    const fx2 = cx - holeW * 0.52, fy2 = yTop + holeH * 0.3
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2
      ctx.beginPath()
      ctx.arc(fx2 + Math.cos(a) * 3.2, fy2 + Math.sin(a) * 3.2, 2.2, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.fillStyle = '#FFB300'
    ctx.beginPath()
    ctx.arc(fx2, fy2, 1.8, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#EF5350'
    for (let k = 0; k < 3; k++) {
      ctx.beginPath()
      ctx.arc(cx + holeW * (0.34 + rand() * 0.22), yTop + holeH * (0.12 + rand() * 0.3), 2.7, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  // ---- 前景草 fringe（底边）+ 暖阳氛围 + 暗角 ----
  ctx.strokeStyle = 'rgba(70,150,60,0.55)'
  ctx.lineWidth = 1.8
  ctx.lineCap = 'round'
  for (let x = 4; x < W; x += 17) {
    const gl = 5 + rand() * 6
    ctx.beginPath()
    ctx.moveTo(x, H)
    ctx.quadraticCurveTo(x + 2, H - gl * 0.6, x + (rand() - 0.5) * 7, H - gl)
    ctx.stroke()
  }
  ctx.lineCap = 'butt'
  const warm = ctx.createRadialGradient(W * 0.82, -40, 60, W * 0.82, -40, W * 0.95)
  warm.addColorStop(0, 'rgba(255,240,180,0.20)')
  warm.addColorStop(1, 'rgba(255,240,180,0)')
  ctx.fillStyle = warm
  ctx.fillRect(0, 0, W, H)
  const vig = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42, W / 2, H / 2, Math.max(W, H) * 0.78)
  vig.addColorStop(0, 'rgba(40,80,40,0)')
  vig.addColorStop(1, 'rgba(40,80,40,0.14)')
  ctx.fillStyle = vig
  ctx.fillRect(0, 0, W, H)

  bgCache = { canvas: cv, key }
  return cv
}

/**
 * 左侧小屋立面（静态，入背景缓存）· v120 简洁可爱版：
 * 奶油纯色墙 + 圆润珊瑚屋顶 + 大圆窗 + 圆灯笼；中段篱笆门由 drawGateLeaf 动态绘制
 */
function drawHouseFrame(ctx: Ctx2D, x: number, top: number, height: number, cellH: number) {
  const fw = Math.max(30, x - 10)
  const fx = 4
  const fy = top + height * 0.02
  const fh = height * 0.96
  const { gy, gEnd } = gateGeom(top, height, cellH)
  ctx.save()

  // 墙面：奶油纯色大面 + 柔和描边（无挂板线条）
  const wall = ctx.createLinearGradient(fx, 0, fx + fw, 0)
  wall.addColorStop(0, '#FFF3DA')
  wall.addColorStop(1, '#FBE7C6')
  ctx.fillStyle = wall
  roundRect(ctx, fx, fy, fw, fh, 16)
  ctx.fill()
  ctx.strokeStyle = 'rgba(190,150,105,0.30)'
  ctx.lineWidth = 1.5
  roundRect(ctx, fx, fy, fw, fh, 16)
  ctx.stroke()
  // 底部鼠尾草色裙边（替代石基纹理，一条柔和色带收尾）
  ctx.fillStyle = '#C4DDB4'
  roundRect(ctx, fx + 3, fy + fh - 14, fw - 6, 11, 5.5)
  ctx.fill()

  // 屋顶：圆润饱满的珊瑚色大面 + 奶油檐边（无鱼鳞瓦纹）
  const roof = ctx.createLinearGradient(0, fy - 16, 0, fy + 30)
  roof.addColorStop(0, '#FFA08C')
  roof.addColorStop(1, '#F27662')
  ctx.fillStyle = roof
  ctx.beginPath()
  ctx.moveTo(fx - 5, fy + 25)
  ctx.quadraticCurveTo(fx + fw * 0.18, fy - 8, fx + fw * 0.5, fy - 13)
  ctx.quadraticCurveTo(fx + fw * 0.82, fy - 8, fx + fw + 7, fy + 25)
  ctx.quadraticCurveTo(fx + fw * 0.5, fy + 33, fx - 5, fy + 25)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = '#FFF6E3'
  roundRect(ctx, fx - 5, fy + 23, fw + 12, 7, 3.5)
  ctx.fill()

  // 烟囱：圆润小烟囱（无砖纹，炊烟在动态层）
  const chX = fx + fw * 0.74
  const chTop = Math.max(2, fy - 31) // 窄屏顶部不裁切
  ctx.fillStyle = '#EE9B84'
  roundRect(ctx, chX - 7.5, chTop + 4, 15, fy + 11 - chTop, 6)
  ctx.fill()
  ctx.fillStyle = '#F28B82'
  roundRect(ctx, chX - 9.5, chTop, 19, 7, 3.5)
  ctx.fill()

  // 圆窗 ×2（门上下）：白框大圆窗 + 简单十字框 + 小花箱三朵花
  const win = (wy: number) => {
    const cx = fx + fw / 2
    const wr = Math.min(fw * 0.33, 20)
    ctx.fillStyle = '#FFFFFF'
    ctx.beginPath()
    ctx.arc(cx, wy, wr + 4, 0, Math.PI * 2)
    ctx.fill()
    const glass = ctx.createRadialGradient(cx - wr * 0.4, wy - wr * 0.4, 2, cx, wy, wr)
    glass.addColorStop(0, '#E3F7FE')
    glass.addColorStop(1, '#A5DCF2')
    ctx.fillStyle = glass
    ctx.beginPath()
    ctx.arc(cx, wy, wr, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#FFFFFF'
    ctx.lineWidth = 3
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(cx - wr + 2, wy)
    ctx.lineTo(cx + wr - 2, wy)
    ctx.moveTo(cx, wy - wr + 2)
    ctx.lineTo(cx, wy + wr - 2)
    ctx.stroke()
    ctx.lineCap = 'butt'
    // 小花箱
    ctx.fillStyle = '#A9C79B'
    roundRect(ctx, cx - wr - 1, wy + wr + 3, (wr + 1) * 2, 8, 4)
    ctx.fill()
    const cols = ['#F48FB1', '#FFD54F', '#F28B82']
    cols.forEach((c, i) => {
      ctx.fillStyle = c
      ctx.beginPath()
      ctx.arc(cx + (i - 1) * wr * 0.62, wy + wr + 2, 3.6, 0, Math.PI * 2)
      ctx.fill()
    })
  }
  const upperSpace = gy - (fy + 34)
  if (upperSpace > 56) win(fy + 34 + upperSpace / 2)
  const lowerSpace = fy + fh - 18 - gEnd
  if (lowerSpace > 56) win(gEnd + lowerSpace / 2)

  // 门侧圆灯笼：一盏圆润小灯（暖辉在动态层呼吸）
  const lampCx = fx + fw - 4
  const lampCy = gy + 11
  ctx.strokeStyle = '#A9C79B'
  ctx.lineWidth = 2.6
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(lampCx - 10, lampCy - 15)
  ctx.quadraticCurveTo(lampCx + 2, lampCy - 18, lampCx, lampCy - 9)
  ctx.stroke()
  ctx.lineCap = 'butt'
  ctx.fillStyle = '#FFF0BE'
  ctx.beginPath()
  ctx.arc(lampCx, lampCy, 9.5, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#F28B82'
  roundRect(ctx, lampCx - 5, lampCy - 11, 10, 4.5, 2.25)
  ctx.fill()

  // 门框上下压边（鼠尾草圆角条，与篱笆横梁同色）
  ctx.fillStyle = '#B7D3A8'
  roundRect(ctx, fx - 1, gy - 6, fw + 4, 7, 3.5)
  ctx.fill()
  roundRect(ctx, fx - 1, gEnd - 1, fw + 4, 7, 3.5)
  ctx.fill()
  ctx.restore()
}

/** 篱笆门几何（静态门框与动态门叶共用） */
function gateGeom(top: number, height: number, cellH: number) {
  const fh = height * 0.9
  const gateH = Math.min(cellH * 1.15, fh * 0.42)
  const gy = top + height / 2 - gateH / 2
  return { fh, gateH, gy, gEnd: gy + gateH }
}

/** 门叶裂纹折线（u,v 坐标）：防线 2 → 前 1 道；防线 1 → 全部 3 道 + 右缘缺角 */
const GATE_CRACKS: Array<Array<[number, number]>> = [
  [[0.3, 0.1], [0.37, 0.27], [0.27, 0.44], [0.35, 0.6], [0.29, 0.74]],
  [[0.66, 0.16], [0.58, 0.34], [0.69, 0.52], [0.61, 0.7], [0.67, 0.86]],
  [[0.15, 0.38], [0.23, 0.5], [0.17, 0.64]],
]

/**
 * 农场篱笆门叶（每帧动态绘制）· v4 受击反馈：
 * 门叶绕左门轴向僵尸来向（屏幕右侧）微旋（右缘梯形放大近端）；
 * 僵尸破防线时（engine.gateHitAt）门叶绕门轴衰减晃动 650ms + 白闪 150ms；
 * 裂纹随剩余防线递减：3 完好 / 2 一道裂纹 / 1 三道裂纹 + 右缘缺角
 */
function drawGateLeaf(ctx: Ctx2D, engine: GameEngine, t: number) {
  const { left, top, height, cellH } = engine.layout
  const fw = Math.max(30, left - 10)
  const fx = 4
  const { gateH, gy, gEnd } = gateGeom(top, height, cellH)
  const woodB = '#EFD9AC'
  const woodDark = '#C9A877'
  const woodDeep = '#8A6B48'
  const sage = '#9DBE8C'
  const sageDark = '#87AC74'
  const gxx = fx + 1
  const gww = fw - 2
  const tilt = gateH * 0.1 // 右缘（近僵尸侧）离相机更近 → 上下各外扩 tilt
  const KP = 0.22 // 透视强度：等宽门板近端投影更宽，门叶朝草坪旋出感
  const up = (s: number) => (s + KP * s * s) / (1 + KP)
  const GX = (s: number) => gxx + gww * up(s)
  const arch = Math.min(18, gateH * 0.11) // 圆拱顶：两侧低、中央高
  const gTop = (s: number) => gy - tilt * up(s) + arch * (1 - Math.pow(Math.sin(Math.PI * up(s)), 0.7))
  const gBot = (s: number) => gEnd + tilt * up(s)
  const gH = (s: number) => gBot(s) - gTop(s)
  // 梯形四边形路径（u: 横向 0~1, v: 纵向 0~1）
  const quadUV = (u0: number, v0: number, u1: number, v1: number) => {
    ctx.beginPath()
    const steps = 14
    for (let i = 0; i <= steps; i++) {
      const u = u0 + ((u1 - u0) * i) / steps
      const px = GX(u)
      const py = gTop(u) + gH(u) * v0
      if (i === 0) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    }
    for (let i = steps; i >= 0; i--) {
      const u = u0 + ((u1 - u0) * i) / steps
      ctx.lineTo(GX(u), gTop(u) + gH(u) * v1)
    }
    ctx.closePath()
  }

  ctx.save()

  // ---- 受击晃动（绕左门轴中点衰减摇摆，像门在合页上哐当）----
  const HIT_MS = 650
  const since = t - engine.gateHitAt
  if (since >= 0 && since < HIT_MS) {
    const k = (1 - since / HIT_MS) ** 2
    const ang = Math.sin(since * 0.05) * 0.085 * k
    ctx.translate(gxx, gy + gateH / 2)
    ctx.rotate(ang)
    ctx.translate(-gxx, -(gy + gateH / 2))
  }

  // 左侧厚度侧面（门轴侧看到门板厚度，深色 → 门面朝右侧）
  ctx.fillStyle = woodDeep
  ctx.beginPath()
  ctx.moveTo(gxx - 6, gy + 2)
  ctx.lineTo(gxx, gy)
  ctx.lineTo(gxx, gEnd)
  ctx.lineTo(gxx - 5, gEnd - 2)
  ctx.closePath()
  ctx.fill()
  // 门叶（梯形填充，上亮下暗，受光与场景太阳一致）
  const gGrad = ctx.createLinearGradient(0, gy, 0, gEnd + tilt)
  gGrad.addColorStop(0, '#FBF0D2')
  gGrad.addColorStop(1, woodB)
  ctx.fillStyle = gGrad
  quadUV(0, 0, 1, 1)
  ctx.fill()
  // 竖板门芯（与篱笆板条同向，经典农场门）
  const pn = 3 // 三块宽板，简洁大面
  const gu = 2 / gww
  const pu = (1 - (pn - 1) * gu) / pn
  for (let i = 0; i < pn; i++) {
    const u0 = i * (pu + gu)
    ctx.fillStyle = i % 2 === 0 ? '#F8E7BE' : '#F0D8A6'
    quadUV(u0, 0.05, u0 + pu, 0.95)
    ctx.fill()
  }
  // 两道鼠尾草横梁（替代 Z 撑，更简洁）
  ctx.strokeStyle = sage
  ctx.lineWidth = Math.max(4.5, gww * 0.075)
  ctx.lineCap = 'round'
  for (const v of [0.2, 0.8]) {
    ctx.beginPath()
    ctx.moveTo(GX(0.08), gTop(0.08) + gH(0.08) * v)
    ctx.lineTo(GX(0.92), gTop(0.92) + gH(0.92) * v)
    ctx.stroke()
  }
  ctx.lineCap = 'butt'
  // 门框描边
  ctx.strokeStyle = woodDark
  ctx.lineWidth = 1.6
  quadUV(0, 0, 1, 1)
  ctx.stroke()
  // 右缘受光高光（太阳在右上，门面朝僵尸来向）
  ctx.strokeStyle = 'rgba(255,255,255,0.45)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(GX(1) - 1.5, gTop(1) + 4)
  ctx.lineTo(GX(1) - 1.5, gBot(1) - 4)
  ctx.stroke()
  // 合页（深色金属 + 铆钉，左侧门轴探出）
  for (const hy of [0.17, 0.77]) {
    const y0 = gy + gateH * hy
    ctx.fillStyle = sageDark
    roundRect(ctx, gxx - 2, y0, gww * 0.17, gateH * 0.055, 3)
    ctx.fill()
  }
  // 把手 + 金色把手（全在右缘 = 朝向僵尸来向的操作面）
  // 圆环把手（金环垂挂）
  const ringX = GX(0.928)
  const ringY = gTop(0.928) + gH(0.928) * 0.51
  ctx.fillStyle = '#8A6244'
  ctx.beginPath()
  ctx.arc(ringX, ringY - 6, 3.2, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#E8B93C'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.arc(ringX, ringY + 2, 6.5, 0, Math.PI * 2)
  ctx.stroke()
  ctx.strokeStyle = 'rgba(255,240,180,0.85)'
  ctx.lineWidth = 1.2
  ctx.beginPath()
  ctx.arc(ringX, ringY + 2, 6.5, Math.PI * 1.05, Math.PI * 1.55)
  ctx.stroke()
  // 毛毡爱心补丁（Z 撑上三角留白处：粉心 + 虚线缝边，呼应毛绒角色）
  const heartX = GX(0.46)
  const heartY = gTop(0.46) + gH(0.46) * 0.47
  ctx.fillStyle = '#F28BA8'
  heart(ctx, heartX, heartY, 16)
  ctx.save()
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'
  ctx.lineWidth = 1.4
  ctx.setLineDash([3, 2.6])
  ctx.lineCap = 'round'
  heart(ctx, heartX, heartY, 12.5)
  ctx.stroke()
  ctx.restore()
  ctx.fillStyle = 'rgba(255,255,255,0.5)'
  ctx.beginPath()
  ctx.ellipse(heartX - 3.4, heartY - 3.6, 2.6, 1.7, -0.5, 0, Math.PI * 2)
  ctx.fill()

  // ---- 裂纹（深缝 + 亮芯，随剩余防线递减）----
  const crackCount = engine.defenseLines >= 3 ? 0 : engine.defenseLines === 2 ? 1 : 3
  if (crackCount > 0) {
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    for (let c = 0; c < crackCount; c++) {
      const pts = GATE_CRACKS[c]
      ctx.beginPath()
      pts.forEach(([u, v], i) => {
        const cx = GX(u)
        const cy = gTop(u) + gH(u) * v
        if (i === 0) ctx.moveTo(cx, cy)
        else ctx.lineTo(cx, cy)
      })
      ctx.strokeStyle = 'rgba(111,78,55,0.85)'
      ctx.lineWidth = 2.6
      ctx.stroke()
      ctx.strokeStyle = 'rgba(255,255,255,0.28)'
      ctx.lineWidth = 1
      ctx.stroke()
    }
    ctx.lineCap = 'butt'
  }
  // 右缘缺角（防线 1：近僵尸侧被撞掉一块木板，露出深色缺口 + 木刺）
  if (engine.defenseLines <= 1) {
    ctx.fillStyle = 'rgba(111,78,55,0.92)'
    ctx.beginPath()
    ctx.moveTo(GX(1), gTop(1))
    ctx.lineTo(GX(1), gTop(1) + gH(1) * 0.13)
    ctx.lineTo(GX(0.87), gTop(0.87) + gH(0.87) * 0.05)
    ctx.closePath()
    ctx.fill()
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'
    ctx.lineWidth = 1.2
    ctx.beginPath()
    ctx.moveTo(GX(0.87), gTop(0.87) + gH(0.87) * 0.05)
    ctx.lineTo(GX(0.92), gTop(0.92) + gH(0.92) * 0.02)
    ctx.stroke()
  }

  // ---- 受击白闪（前 150ms 覆盖门叶）----
  if (since >= 0 && since < 150) {
    ctx.globalAlpha = 0.4 * (1 - since / 150)
    ctx.fillStyle = '#FFFFFF'
    quadUV(0, 0, 1, 1)
    ctx.fill()
    ctx.globalAlpha = 1
  }
  ctx.restore()
}

function heart(ctx: Ctx2D, x: number, y: number, s: number) {
  ctx.save()
  ctx.beginPath()
  ctx.moveTo(x, y + s * 0.6)
  ctx.bezierCurveTo(x - s, y - s * 0.4, x - s * 0.4, y - s, x, y - s * 0.3)
  ctx.bezierCurveTo(x + s * 0.4, y - s, x + s, y - s * 0.4, x, y + s * 0.6)
  ctx.fill()
  ctx.restore()
}

function roundRect(ctx: Ctx2D, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + rr, y)
  ctx.arcTo(x + w, y, x + w, y + h, rr)
  ctx.arcTo(x + w, y + h, x, y + h, rr)
  ctx.arcTo(x, y + h, x, y, rr)
  ctx.arcTo(x, y, x + w, y, rr)
  ctx.closePath()
}

// ============ 植物绘制（v110 毛绒精灵缓存 + 摇摆挤压 + 受击闪烁） ============
const plantPen = new Pen()
const PLANT_SPRITE_R = 90
const PLANT_SPRITE_SIZE = PLANT_SPRITE_R * 3.6
const plantSpriteCache = new Map<string, OffscreenCanvas | HTMLCanvasElement>()

function getPlantSprite(p: EnginePlant, dpr: number) {
  const hpBucket = p.health < p.maxHealth ? Math.round((p.health / Math.max(1, p.maxHealth)) * 10) : 10
  const variant = p.type === 'chomper' ? p.chomperState : p.type === 'cherry' ? (p.fuseTimer > 0 ? 'fuse' : 'idle') : 'idle'
  const key = `${p.type}-${p.skin}-${variant}-${hpBucket}@${Math.max(1, Math.round(dpr * 2))}`
  const hit = plantSpriteCache.get(key)
  if (hit) return hit
  const ss = Math.max(0.5, dpr) * 2
  const cv = makeCanvas(Math.ceil(PLANT_SPRITE_SIZE * ss), Math.ceil(PLANT_SPRITE_SIZE * ss))
  const c = cv.getContext('2d') as Ctx2D | null
  if (!c) return null
  c.scale(ss, ss)
  c.translate(PLANT_SPRITE_SIZE / 2, PLANT_SPRITE_SIZE * 0.56)
  try {
    drawPlantArt(c, plantPen, {
      type: p.type,
      color: PLANT_TYPES[p.type].color,
      wobble: 0,
      t: 0,
      health: p.health,
      maxHealth: p.maxHealth,
      fuseTimer: p.fuseTimer,
      chomperState: p.chomperState,
      stateTimer: p.stateTimer,
      skin: p.skin,
    }, PLANT_SPRITE_R)
  } catch { /* 逐实体隔离 */ }
  plantSpriteCache.set(key, cv)
  return cv
}

function drawPlant(ctx: Ctx2D, p: EnginePlant, x: number, y: number, cellR: number, t: number, dpr: number) {
  ctx.save()
  // 向日葵暖辉（呼吸脉动）
  if (p.type === 'sunflower') {
    const pulse = 0.16 + 0.07 * Math.sin(t * 0.003 + p.wobbleSeed)
    const glow = ctx.createRadialGradient(x, y - cellR * 0.2, cellR * 0.3, x, y - cellR * 0.2, cellR * 1.9)
    glow.addColorStop(0, `rgba(255,224,120,${pulse})`)
    glow.addColorStop(1, 'rgba(255,224,120,0)')
    ctx.fillStyle = glow
    ctx.fillRect(x - cellR * 1.9, y - cellR * 2.1, cellR * 3.8, cellR * 3.8)
  }
  // 樱桃引信警示圈（收缩 + 闪烁，爆炸前兆）
  if (p.type === 'cherry' && p.fuseTimer > 0) {
    const k = Math.max(0, Math.min(1, p.fuseTimer / 2000))
    ctx.strokeStyle = `rgba(244,67,54,${0.35 + 0.4 * Math.sin(t * 0.02)})`
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.ellipse(x, y + cellR * 0.55, cellR * (0.7 + k * 0.9), cellR * (0.28 + k * 0.36), 0, 0, Math.PI * 2)
    ctx.stroke()
  }
  // 摇摆 + 呼吸挤压（以根部为支点，squash & stretch）
  const wob = Math.sin(p.wobble + p.wobbleSeed) * 0.045
  const breathe = Math.sin(p.wobble * 1.6 + p.wobbleSeed * 2)
  const baseY = y + cellR * 1.02
  ctx.translate(x, baseY)
  ctx.rotate(wob)
  ctx.scale(1 + breathe * 0.022, 1 - breathe * 0.03)
  ctx.translate(-x, -baseY)
  // 受击闪烁（整体透明度振荡，miniprogram 同款）
  if (p.hitFlash > 0) {
    ctx.globalAlpha = 0.5 + 0.5 * Math.sin(p.hitFlash / 20)
  }
  // 毛绒精灵贴图（樱桃引信时额外震动）
  if (p.type === 'cherry' && p.fuseTimer > 0) {
    const shake = (1 - Math.max(0, Math.min(1, p.fuseTimer / 2000))) * cellR * 0.05
    ctx.translate((Math.random() - 0.5) * shake * 2, (Math.random() - 0.5) * shake * 2)
  }
  const spr = getPlantSprite(p, dpr)
  if (spr) {
    const drawSize = (PLANT_SPRITE_SIZE / PLANT_SPRITE_R) * cellR
    ctx.drawImage(
      spr as CanvasImageSource,
      x - drawSize / 2,
      y - drawSize * 0.56,
      drawSize,
      drawSize,
    )
  }
  ctx.restore()
}

// ============ 僵尸绘制（离屏精灵 + 弹跳/闪烁/死亡渐隐 + 类型受击特效） ============
const HIT_FLASH_MS = 200

function drawZombie(ctx: Ctx2D, z: EngineZombie, x: number, y: number, t: number, laneScale: number, dpr: number, cellR: number) {
  const def = ZOMBIE_TYPES[z.type]
  // v108 体量对齐植物：按格高定身高（旧版按 radius 画，僵尸只有植物一半高）
  const heightRatio = z.type === 'king' ? 1.28 : z.type === 'football' ? 1.1 : z.type === 'imp' ? 0.84 : z.type === 'dancer' ? 1.04 : 1.0
  // 以植物基准半径 cellR 定高，宽屏/窄屏与植物体量比例一致
  const targetH = cellR * 3.35 * heightRatio * laneScale
  const drawSize = targetH / 0.62 // 角色占精灵画布高度约 62%
  const r = targetH * 0.42 // 特效/音符/血条的基准半径
  const groundY = y + cellR * 1.18
  const cy = groundY - drawSize * 0.283 // 精灵中心 → 脚底对齐地面线
  ctx.save()

  // 死亡渐隐 + 放大
  if (z.state === 'dying') {
    const ratio = Math.max(0, z.dyingTimer / 400)
    ctx.globalAlpha = ratio
    const grow = 1 + (1 - ratio) * 0.5
    ctx.translate(x, cy)
    ctx.scale(grow, grow)
    ctx.translate(-x, -cy)
  }

  // 受击弹跳（体轻弹得更高 / 重甲几乎不动，miniprogram 同款体感）
  if (z.hitFlash > 0 && z.state !== 'dying') {
    const hp = Math.max(0, Math.min(1, 1 - z.hitFlash / HIT_FLASH_MS))
    const bounce = z.type === 'imp' ? 0.2
      : z.type === 'football' ? 0.08
      : z.type === 'dancer' ? 0.1
      : z.type === 'king' ? 0.06 : 0.12
    ctx.translate(0, -r * bounce * Math.sin(Math.PI * hp))
  }

  // 受击闪烁
  if (z.hitFlash > 0) {
    ctx.globalAlpha *= 0.5 + 0.5 * Math.sin(z.hitFlash / 20)
  }

  // 行进颠簸 + 摇摆（啃食时更激烈）
  const bob = Math.sin(z.wobble * 2 + z.wobbleSeed) * r * 0.055
  const wob = Math.sin(z.wobble + z.wobbleSeed) * (z.state === 'walking' ? 0.05 : 0.09)
  ctx.translate(x, cy + bob)
  ctx.rotate(wob)

  // 减速光环（被寒冰射手命中）
  if (z.slowTimer > 0) {
    ctx.strokeStyle = 'rgba(79,195,247,0.7)'
    ctx.lineWidth = Math.max(2, r * 0.08)
    ctx.beginPath()
    ctx.ellipse(0, 0, r * 1.02, r * 1.18, 0, 0, Math.PI * 2)
    ctx.stroke()
    // 冰晶点缀
    ctx.fillStyle = 'rgba(179,229,252,0.9)'
    for (let i = 0; i < 5; i++) {
      const a = (Math.PI * 2 * i) / 5 + t * 0.002
      ctx.beginPath()
      ctx.arc(Math.cos(a) * r * 1.02, Math.sin(a) * r * 1.18, r * 0.07, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  // v121 金僵尸: 金色光晕 + 环绕闪光（精灵之下, 明显区别于普通僵尸）
  if (z.golden && z.state !== 'dying') {
    const pulse = 0.75 + Math.sin(t * 0.008 + z.wobbleSeed) * 0.25
    const halo = ctx.createRadialGradient(0, -r * 0.1, r * 0.3, 0, -r * 0.1, r * 1.55)
    halo.addColorStop(0, `rgba(255,215,64,${0.5 * pulse})`)
    halo.addColorStop(0.6, `rgba(255,193,7,${0.28 * pulse})`)
    halo.addColorStop(1, 'rgba(255,193,7,0)')
    ctx.fillStyle = halo
    ctx.beginPath()
    ctx.arc(0, -r * 0.1, r * 1.55, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#FFE082'
    for (let i = 0; i < 6; i++) {
      const a = t * 0.003 + (Math.PI * 2 * i) / 6 + z.wobbleSeed
      const sx = Math.cos(a) * r * 0.95
      const sy = -r * 0.1 + Math.sin(a) * r * 1.05
      starShape(ctx, sx, sy, r * 0.13, 4, 0.35)
      ctx.fill()
    }
  }

  // 离屏精灵贴图（行走双帧交替：摆臂 + 迈步）
  const pose = (Math.floor((z.wobble + z.wobbleSeed) / (Math.PI / 2)) % 2) as 0 | 1
  const spr = getZombieSprite(z.type, dpr, z.state === 'walking' ? pose : 0)
  if (spr) {
    ctx.drawImage(spr.canvas as CanvasImageSource, -drawSize / 2, -drawSize / 2, drawSize, drawSize)
  } else {
    ctx.fillStyle = def.color
    ctx.beginPath()
    ctx.arc(0, 0, r, 0, Math.PI * 2)
    ctx.fill()
  }

  // v121 金僵尸: 头顶小皇冠标记（随颠簸, 一眼可辨的优先目标）
  if (z.golden && z.state !== 'dying') {
    const cw2 = r * 0.62
    const ch2 = r * 0.42
    const cyTop = -targetH * 0.56
    ctx.save()
    ctx.translate(0, cyTop)
    ctx.rotate(Math.sin(t * 0.006 + z.wobbleSeed) * 0.08)
    ctx.beginPath()
    ctx.moveTo(-cw2 / 2, 0)
    ctx.lineTo(-cw2 / 2, -ch2 * 0.75)
    ctx.lineTo(-cw2 * 0.22, -ch2 * 0.3)
    ctx.lineTo(0, -ch2)
    ctx.lineTo(cw2 * 0.22, -ch2 * 0.3)
    ctx.lineTo(cw2 / 2, -ch2 * 0.75)
    ctx.lineTo(cw2 / 2, 0)
    ctx.closePath()
    const cg = ctx.createLinearGradient(0, -ch2, 0, 0)
    cg.addColorStop(0, '#FFE082')
    cg.addColorStop(1, '#F9A825')
    ctx.fillStyle = cg
    ctx.fill()
    ctx.strokeStyle = 'rgba(190,125,25,0.8)'
    ctx.lineWidth = Math.max(1, r * 0.035)
    ctx.stroke()
    ctx.fillStyle = '#E91E63'
    ctx.beginPath()
    ctx.arc(0, -ch2 * 0.32, r * 0.07, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }
  ctx.restore()

  // 脚下尘土（行走时周期性扬起）
  if (z.state === 'walking') {
    const dustK = (Math.sin(z.wobble * 2 + z.wobbleSeed) + 1) / 2
    ctx.save()
    ctx.globalAlpha = 0.16 + dustK * 0.14
    ctx.fillStyle = '#D8C9A3'
    ctx.beginPath()
    ctx.ellipse(x + r * 0.34, groundY + 2, r * (0.3 + dustK * 0.22), r * 0.11, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  // 舞王巡场音符（常态识别符号：头部两侧八分音符随步伐律动）
  if (z.type === 'dancer' && z.state === 'walking') {
    const bobL = Math.sin(z.wobble * 2) * r * 0.09
    const bobR = Math.sin(z.wobble * 2 + Math.PI) * r * 0.09
    const sway = Math.cos(z.wobble) * r * 0.05
    ctx.save()
    ctx.globalAlpha = 0.85
    const drawNote = (px: number, py: number, ns: number, c: string) => {
      ctx.strokeStyle = c
      ctx.lineWidth = Math.max(1, r * 0.045)
      ctx.fillStyle = c
      ctx.beginPath()
      ctx.ellipse(px, py, ns * 0.42, ns * 0.3, -0.35, 0, Math.PI * 2)
      ctx.fill()
      ctx.beginPath()
      ctx.moveTo(px + ns * 0.36, py - ns * 0.14)
      ctx.lineTo(px + ns * 0.36, py - ns * 1.05)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(px + ns * 0.36, py - ns * 1.05)
      ctx.quadraticCurveTo(px + ns * 0.74, py - ns * 0.9, px + ns * 0.68, py - ns * 0.6)
      ctx.stroke()
    }
    drawNote(x - r * 0.98 + sway, cy - r * 1.02 + bobL, r * 0.18, '#6B3D74')
    drawNote(x + r * 1.0 - sway, cy - r * 1.18 + bobR, r * 0.17, '#6B3D74')
    ctx.restore()
  }

  // 类型受击特效（miniprogram 移植：星芒火花/锈屑/尘土/漆屑）
  if (z.hitFlash > 0 && z.state !== 'dying') {
    drawZombieHitEffect(ctx, z, x, cy, r)
  }

  // 血条（受伤时显示，头顶上方）
  if (z.health < z.maxHealth && z.state !== 'dying') {
    const barW = r * 1.5
    const barH = 7
    const barX = x - barW / 2
    const barY = cy - targetH * 0.60
    const ratio = Math.max(0, z.health / z.maxHealth)
    ctx.fillStyle = 'rgba(0,0,0,0.32)'
    roundRect(ctx, barX, barY, barW, barH, 3.5)
    ctx.fill()
    ctx.fillStyle = ratio > 0.5 ? '#66BB6A' : ratio > 0.25 ? '#FFB74D' : '#E57373'
    if (ratio > 0) {
      roundRect(ctx, barX, barY, Math.max(barH, barW * ratio), barH, 3.5)
      ctx.fill()
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'
    ctx.lineWidth = 1
    roundRect(ctx, barX, barY, barW, barH, 3.5)
    ctx.stroke()
  }
}

/** 类型受击特效（参照设定图状态图标：铁桶星芒+锈屑 / 小鬼尘土 / 橄榄球漆屑 / 舞王音符） */
function drawZombieHitEffect(ctx: Ctx2D, z: EngineZombie, x: number, y: number, r: number) {
  const hp = Math.max(0, Math.min(1, 1 - z.hitFlash / HIT_FLASH_MS))
  ctx.save()
  if (z.type === 'bucket' || z.type === 'football') {
    // 星芒火花（头饰左上，随受击进度旋转）
    ctx.save()
    ctx.translate(x - r * 0.52, y - r * 1.12)
    ctx.rotate(hp * 0.8)
    starShape(ctx, 0, 0, r * 0.3, 4, 0.3)
    ctx.fillStyle = '#FFF9C4'
    ctx.fill()
    ctx.strokeStyle = '#FFEB3B'
    ctx.lineWidth = Math.max(1, r * 0.045)
    ctx.stroke()
    ctx.restore()
  }
  if (z.type === 'bucket') {
    // 锈屑 ×3（棕褐小方块，向外上方飞散）
    ctx.fillStyle = '#8B5A2B'
    const debris = [
      { x: -0.6, y: -0.95, dx: -0.55, dy: -0.55, s: 0.15 },
      { x: 0.58, y: -0.9, dx: 0.55, dy: -0.6, s: 0.12 },
      { x: 0.1, y: -1.18, dx: 0.18, dy: -0.7, s: 0.1 },
    ]
    for (const d of debris) {
      const px = (d.x + d.dx * hp) * r
      const py = (d.y + d.dy * hp) * r
      ctx.fillRect(x + px - (d.s * r) / 2, y + py - (d.s * r) / 2, d.s * r, d.s * r)
    }
  }
  if (z.type === 'football') {
    // 红漆屑 ×3（护肩掉漆）
    ctx.fillStyle = '#D03A29'
    const chips = [
      { x: -0.6, y: -0.95, dx: -0.55, dy: -0.55, s: 0.14 },
      { x: 0.58, y: -0.9, dx: 0.55, dy: -0.6, s: 0.11 },
      { x: 0.1, y: -1.18, dx: 0.18, dy: -0.7, s: 0.09 },
    ]
    for (const d of chips) {
      const px = (d.x + d.dx * hp) * r
      const py = (d.y + d.dy * hp) * r
      ctx.fillRect(x + px - (d.s * r) / 2, y + py - (d.s * r) / 2, d.s * r, d.s * r)
    }
  }
  if (z.type === 'imp') {
    // 尘土 ×3（脚下飞扬，渐散）
    const dust = [
      { x: -0.62, y: 0.92, dx: -0.42, dy: -0.18, s: 0.2 },
      { x: 0.62, y: 0.94, dx: 0.42, dy: -0.16, s: 0.17 },
      { x: 0.05, y: 1.02, dx: 0.1, dy: -0.3, s: 0.24 },
    ]
    ctx.fillStyle = '#D8C9A3'
    for (const d of dust) {
      const px = (d.x + d.dx * hp) * r
      const py = (d.y + d.dy * hp) * r
      ctx.globalAlpha = (1 - hp) * 0.85
      ctx.beginPath()
      ctx.arc(x + px, y + py, d.s * r * (0.6 + 0.7 * hp), 0, Math.PI * 2)
      ctx.fill()
    }
  }
  if (z.type === 'dancer') {
    // 音符飞散（被打断演出的滑稽感）
    const notes = [
      { x: -0.85, y: -1.05, dx: -0.5, dy: -0.55, s: 0.2 },
      { x: 0.8, y: -0.95, dx: 0.45, dy: -0.65, s: 0.17 },
      { x: 0.15, y: -1.35, dx: 0.15, dy: -0.6, s: 0.15 },
    ]
    for (const n of notes) {
      const px = x + (n.x + n.dx * hp) * r
      const py = y + (n.y + n.dy * hp) * r
      const ns = n.s * r
      ctx.globalAlpha = (1 - hp) * 0.9
      ctx.strokeStyle = '#6B3D74'
      ctx.lineWidth = Math.max(1, r * 0.05)
      ctx.fillStyle = '#6B3D74'
      ctx.beginPath()
      ctx.ellipse(px, py, ns * 0.42, ns * 0.3, -0.35, 0, Math.PI * 2)
      ctx.fill()
      ctx.beginPath()
      ctx.moveTo(px + ns * 0.36, py - ns * 0.14)
      ctx.lineTo(px + ns * 0.36, py - ns * 1.05)
      ctx.stroke()
    }
  }
  ctx.restore()
}


// ============ 氛围动态层（v108：漂移云 / 花粉光点 / 蝴蝶） ============
function drawAmbientBack(ctx: Ctx2D, engine: GameEngine, t: number, cw: number) {
  const { top } = engine.layout
  ctx.save()
  // 漂移云朵（树篱上方缓行）
  const cloud = (cx: number, cy: number, sc: number, alpha: number) => {
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.fillStyle = '#FFFFFF'
    ctx.beginPath()
    ctx.arc(cx, cy, 13 * sc, 0, Math.PI * 2)
    ctx.arc(cx + 15 * sc, cy - 6 * sc, 10 * sc, 0, Math.PI * 2)
    ctx.arc(cx + 28 * sc, cy, 11 * sc, 0, Math.PI * 2)
    ctx.arc(cx + 14 * sc, cy + 5 * sc, 11 * sc, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }
  const drift1 = ((t * 0.008) % (cw + 220)) - 110
  const drift2 = ((t * 0.005 + cw * 0.55) % (cw + 220)) - 110
  cloud(drift1, Math.max(14, top * 0.55), 0.9, 0.92)
  cloud(drift2, Math.max(10, top * 0.4), 0.62, 0.75)
  // 烟囱炊烟（小屋屋顶，袅袅上升）
  const { left: hLeft, height: hHeight } = engine.layout
  const fw = Math.max(30, hLeft - 10)
  const chX = 4 + fw * 0.74
  const chY = Math.max(6, top + hHeight * 0.02 - 30)
  for (let i = 0; i < 5; i++) {
    const k = ((t * 0.00016 + i / 5) % 1)
    const px = chX + Math.sin(k * 6 + i) * 5 + k * 16
    const py = chY - k * 44
    ctx.globalAlpha = (1 - k) * 0.42
    ctx.fillStyle = '#FFFFFF'
    ctx.beginPath()
    ctx.arc(px, py, 3.5 + k * 8, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1
  // 花粉光点（阳光下浮尘，种子定位 + 正弦漂移）
  const { left, width, height } = engine.layout
  for (let i = 0; i < 12; i++) {
    const seedX = ((i * 137.5) % 100) / 100
    const seedY = ((i * 89.3) % 100) / 100
    const px = left + seedX * width + Math.sin(t * 0.0006 + i * 1.7) * 16
    const py = top + seedY * height + Math.cos(t * 0.0008 + i * 2.3) * 10
    const tw = 0.25 + 0.55 * Math.abs(Math.sin(t * 0.0016 + i * 2.1))
    ctx.globalAlpha = tw * 0.5
    ctx.fillStyle = '#FFF6C9'
    ctx.beginPath()
    ctx.arc(px, py, 1.8, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

function drawAmbientFront(ctx: Ctx2D, engine: GameEngine, t: number) {
  const { left, top, width, height, cellH } = engine.layout
  ctx.save()
  // 门侧灯笼暖辉（呼吸闪烁）
  const { gy } = gateGeom(top, height, cellH)
  const lampX = left - 10
  const lampY = gy + 11
  const flick = 0.30 + 0.08 * Math.sin(t * 0.006) + 0.04 * Math.sin(t * 0.017)
  const lampGlow = ctx.createRadialGradient(lampX, lampY, 2, lampX, lampY, 46)
  lampGlow.addColorStop(0, `rgba(255,214,120,${flick})`)
  lampGlow.addColorStop(1, 'rgba(255,214,120,0)')
  ctx.fillStyle = lampGlow
  ctx.fillRect(lampX - 46, lampY - 46, 92, 92)
  // 蝴蝶 ×2（李萨如轨迹 + 翅膀扇动）
  const butterfly = (phase: number, color: string, scale: number) => {
    const bx = left + width * (0.5 + 0.36 * Math.sin(t * 0.00021 + phase))
    const by = top + height * (0.42 + 0.3 * Math.sin(t * 0.00037 + phase * 2))
    const flap = Math.abs(Math.sin(t * 0.02 + phase)) * 0.85 + 0.15
    ctx.save()
    ctx.translate(bx, by + Math.sin(t * 0.004 + phase) * 4)
    ctx.rotate(Math.cos(t * 0.00021 + phase) * 0.35)
    ctx.fillStyle = color
    for (const side of [-1, 1]) {
      ctx.save()
      ctx.scale(side * flap, 1)
      ctx.beginPath()
      ctx.ellipse(6 * scale, -3 * scale, 6.5 * scale, 4.2 * scale, -0.5, 0, Math.PI * 2)
      ctx.ellipse(5 * scale, 3.4 * scale, 5 * scale, 3.4 * scale, 0.5, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }
    ctx.fillStyle = '#5D4037'
    ctx.beginPath()
    ctx.ellipse(0, 0, 1.8 * scale, 5 * scale, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }
  butterfly(0, 'rgba(244,143,177,0.92)', 1)
  butterfly(2.6, 'rgba(129,212,250,0.92)', 0.8)
  ctx.restore()
}

// ============ 主渲染 ============
export function render(ctx: CanvasRenderingContext2D, engine: GameEngine, dpr: number) {
  const { width: cw, height: ch } = cssSize(engine)
  ctx.save()
  try {
    // 屏幕震动
    if (engine.shakeUntil > Date.now()) {
      const k = engine.shakeIntensity
      ctx.translate((Math.random() - 0.5) * k * 2, (Math.random() - 0.5) * k * 2)
    }

    // 背景（离屏缓存）
    const bg = buildBackground(engine, dpr)
    if (bg) {
      ctx.drawImage(bg as CanvasImageSource, 0, 0, cw, ch)
    } else {
      ctx.fillStyle = C.stripeA
      ctx.fillRect(0, 0, cw, ch)
    }

    const t = Date.now()
    const cellR = Math.min(engine.layout.cellW, engine.layout.cellH) * 0.3

    // 氛围后层（云/花粉，在角色之下）
    drawAmbientBack(ctx, engine, t, cw)

    // 篱笆门叶（动态：受击晃动/裂纹/白闪）
    drawGateLeaf(ctx, engine, t)

    // 植物
    for (const p of engine.plants) {
      const pos = plantPos(engine, p)
      if (!pos) continue
      try {
        drawPlant(ctx, p, pos.x, pos.y, cellR, t, dpr)
      } catch { /* 逐实体隔离 */ }
    }

    // 投射物
    for (const pr of engine.projectiles) {
      try {
        ctx.save()
        // 拖尾（火=火星 / 冰=寒气 / 豌豆=叶影）
        for (let k = 1; k <= 4; k++) {
          ctx.globalAlpha = 0.30 / k
          ctx.fillStyle = pr.kind === 'fire' ? '#FF8A65' : pr.kind === 'ice' ? '#B3E5FC' : '#AED581'
          ctx.beginPath()
          ctx.arc(pr.x - k * 8, pr.y + Math.sin(t * 0.02 + k) * 1.6, Math.max(1.5, pr.radius - k * 1.4), 0, Math.PI * 2)
          ctx.fill()
        }
        ctx.globalAlpha = 1
        // 光晕
        const halo = ctx.createRadialGradient(pr.x, pr.y, 1, pr.x, pr.y, pr.radius * 2.1)
        halo.addColorStop(0, pr.kind === 'fire' ? 'rgba(255,160,80,0.45)' : pr.kind === 'ice' ? 'rgba(140,220,255,0.45)' : 'rgba(170,230,130,0.40)')
        halo.addColorStop(1, 'rgba(255,255,255,0)')
        ctx.fillStyle = halo
        ctx.fillRect(pr.x - pr.radius * 2.1, pr.y - pr.radius * 2.1, pr.radius * 4.2, pr.radius * 4.2)
        plushSeed(9900 + pr.id)
        plushBall(ctx, pr.x, pr.y, pr.radius * 1.08, pr.radius,
          pr.kind === 'ice'
            ? { light: '#EAFBFF', mid: '#8ADCF2', dark: '#3E9AB8', stitch: 'rgba(70,150,185,0.6)' }
            : pr.kind === 'fire'
              ? { light: '#FFD9A3', mid: '#F58A3C', dark: '#C94A1A', stitch: 'rgba(180,85,35,0.6)' }
              : { light: '#D2F2A8', mid: '#7ED957', dark: '#4C9A34', stitch: 'rgba(62,120,40,0.6)' },
          { fur: pr.radius * 0.22 })
        stitchEllipse(ctx, pr.x, pr.y, pr.radius * 0.8, pr.radius * 0.72,
          pr.kind === 'ice' ? 'rgba(70,150,185,0.55)' : pr.kind === 'fire' ? 'rgba(180,85,35,0.55)' : 'rgba(62,120,40,0.55)',
          Math.max(1, pr.radius * 0.09))
        if (pr.kind === 'ice') {
          ctx.strokeStyle = 'rgba(255,255,255,0.9)'
          ctx.lineWidth = 1.2
          for (let i = 0; i < 3; i++) {
            const a = (Math.PI * 2 * i) / 3 + t * 0.008
            ctx.beginPath()
            ctx.moveTo(pr.x + Math.cos(a) * pr.radius * 0.4, pr.y + Math.sin(a) * pr.radius * 0.4)
            ctx.lineTo(pr.x + Math.cos(a) * pr.radius * 1.5, pr.y + Math.sin(a) * pr.radius * 1.5)
            ctx.stroke()
          }
        }
        ctx.restore()
      } catch { /* ignore */ }
    }

    // 僵尸（按 progress 降序绘制：左侧(大 progress)先画, 右侧覆盖其上, 模拟行进遮挡）
    const sorted = [...engine.zombies].sort((a, b) => b.progress - a.progress)
    for (const z of sorted) {
      const pos = zombiePos(engine, z)
      try {
        drawZombie(ctx, z, pos.x, pos.y, t, pos.scale, dpr, cellR)
      } catch { /* 逐实体隔离 */ }
    }

    // 氛围前层（蝴蝶，在角色之上）
    drawAmbientFront(ctx, engine, t)

    // 阳光
    for (const s of engine.suns) {
      try {
        drawSun(ctx, s, engine, t)
      } catch { /* ignore */ }
    }

    // 粒子
    for (const p of engine.particles) {
      try {
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife)
        ctx.fillStyle = p.color
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2)
        ctx.fill()
      } catch { /* ignore */ }
    }
    ctx.globalAlpha = 1

    // 浮动文字
    for (const f of engine.floats) {
      try {
        ctx.globalAlpha = Math.max(0, f.life / f.maxLife)
        ctx.font = `bold ${f.size}px system-ui, sans-serif`
        ctx.textAlign = 'center'
        ctx.strokeStyle = 'rgba(255,255,255,0.9)'
        ctx.lineWidth = 3
        ctx.strokeText(f.text, f.x, f.y)
        ctx.fillStyle = f.color
        ctx.fillText(f.text, f.x, f.y)
      } catch { /* ignore */ }
    }
    ctx.globalAlpha = 1
    ctx.textAlign = 'start'

    // v121 狂热时刻: 全屏暖色光晕（边缘暖橙渐晕 + 呼吸脉动, 不遮挡战场中心）
    if (engine.feverTimer > 0) {
      const pulse = 0.16 + Math.sin(t * 0.01) * 0.05
      const vg = ctx.createRadialGradient(cw / 2, ch / 2, Math.min(cw, ch) * 0.32, cw / 2, ch / 2, Math.max(cw, ch) * 0.72)
      vg.addColorStop(0, 'rgba(255,150,40,0)')
      vg.addColorStop(1, `rgba(255,110,30,${pulse + 0.14})`)
      ctx.fillStyle = vg
      ctx.fillRect(0, 0, cw, ch)
      ctx.strokeStyle = `rgba(255,150,40,${pulse + 0.35})`
      ctx.lineWidth = 5
      ctx.strokeRect(2.5, 2.5, cw - 5, ch - 5)
    }

    // 关卡横幅
    drawBanner(ctx, engine, cw, ch)
  } catch {
    // 整帧失败静默（下一帧重试）
  }
  ctx.restore()
}

function drawBanner(ctx: Ctx2D, engine: GameEngine, cw: number, ch: number) {
  const b = engine.banner
  if (!b || b.until <= Date.now()) return
  const remain = b.until - Date.now()
  const life = 2200
  const elapsed = life - remain
  const scaleIn = Math.min(1, elapsed / 220)
  const fadeOut = remain < 300 ? remain / 300 : 1
  ctx.save()
  ctx.globalAlpha = fadeOut
  ctx.translate(cw / 2, ch * 0.32)
  ctx.scale(scaleIn, scaleIn)
  ctx.fillStyle = 'rgba(255,255,255,0.92)'
  roundRect(ctx, -cw * 0.3, -34, cw * 0.6, 68, 18)
  ctx.fill()
  ctx.strokeStyle = '#F6B8C6'
  ctx.lineWidth = 3
  roundRect(ctx, -cw * 0.3, -34, cw * 0.6, 68, 18)
  ctx.stroke()
  ctx.textAlign = 'center'
  ctx.fillStyle = '#E91E63'
  ctx.font = `bold 26px system-ui, sans-serif`
  ctx.fillText(b.text, 0, -2)
  ctx.fillStyle = '#8D6E63'
  ctx.font = '14px system-ui, sans-serif'
  ctx.fillText(b.sub, 0, 22)
  ctx.restore()
}

function drawSun(ctx: Ctx2D, s: SunOrb, engine: GameEngine, t: number) {
  let x = s.x
  let y = s.y
  let scale = 1
  if (s.state === 'idle') {
    // 出现动画 + 悬浮呼吸
    const appear = Math.min(1, s.age / 260)
    scale = 0.4 + 0.6 * appear + Math.sin(t * 0.004 + s.id) * 0.04
    y += Math.sin(t * 0.003 + s.id) * 2
  } else {
    // 收集动画: 飘向 HUD（左上）
    const progress = Math.min(1, s.collectT / 320)
    const tx = engine.layout.left + 26
    const ty = Math.max(14, engine.layout.top - 10)
    x = s.fromX + (tx - s.fromX) * progress
    y = s.fromY + (ty - s.fromY) * progress
    scale = 1 - progress * 0.6
  }
  const r = 17 * scale
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(Math.sin(t * 0.002 + s.id) * 0.08)
  // 暖辉
  const glow = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 2.2)
  glow.addColorStop(0, 'rgba(255,230,140,0.55)')
  glow.addColorStop(1, 'rgba(255,230,140,0)')
  ctx.fillStyle = glow
  ctx.fillRect(-r * 2.2, -r * 2.2, r * 4.4, r * 4.4)
  // 毛毡光芒瓣（缓转）
  plushSeed(8800 + s.id)
  for (let i = 0; i < 8; i++) {
    const a = (Math.PI * 2 * i) / 8 + t * 0.0006
    ctx.save()
    ctx.translate(Math.cos(a) * r * 1.18, Math.sin(a) * r * 1.18)
    ctx.rotate(a)
    plushBall(ctx, 0, 0, r * 0.34, r * 0.17,
      { light: '#FFEFA8', mid: '#FFC93C', dark: '#E89B1C', stitch: 'rgba(190,125,25,0.55)' },
      { fur: r * 0.07 })
    ctx.restore()
  }
  // 绒球本体 + 缝线 + 纽扣眼笑脸
  plushBall(ctx, 0, 0, r, r * 0.96,
    { light: '#FFF3B0', mid: '#FFD93C', dark: '#F0A81C', stitch: 'rgba(190,135,30,0.6)' },
    { fur: r * 0.12 })
  stitchEllipse(ctx, 0, 0, r * 0.82, r * 0.78, 'rgba(190,135,30,0.55)', Math.max(1.2, r * 0.06))
  drawCuteFace(ctx, sunPen, r * 0.92, 0, { mouth: 'smile', wobblePhase: t * 0.003 + s.id })
  ctx.restore()
}

const sunPen = new Pen()

// ---- 位置换算（renderer 侧独立实现, 避免访问 engine 私有方法） ----
function cssSize(engine: GameEngine) {
  return {
    width: engine.layout.left + engine.layout.width + 10,
    height: engine.layout.top + engine.layout.height + 10,
  }
}
function plantPos(engine: GameEngine, p: EnginePlant) {
  const { left, top, cellW, cellH } = engine.layout
  return { x: left + p.col * cellW + cellW / 2, y: top + p.lane * cellH + cellH / 2 }
}
function zombiePos(engine: GameEngine, z: EngineZombie) {
  const { left, top, width, cellH } = engine.layout
  const laneDepth = 0.86 + z.lane * 0.14 // 车道伪景深
  return {
    x: left + width * (1 - z.progress),
    y: top + z.lane * cellH + cellH / 2,
    scale: laneDepth,
  }
}

// 导出类型供外部使用
export type { EngineZombie, ZombieType }
